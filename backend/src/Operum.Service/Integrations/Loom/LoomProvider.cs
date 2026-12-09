using Microsoft.Extensions.Logging;
using Operum.Model.Common;
using Operum.Model.Constants.Integrations;
using Operum.Model.Enums;
using Operum.Model.Integrations;
using System.Globalization;
using System.Text.Json;

namespace Operum.Service.Integrations.Loom
{
    // Completed Loom occurrences, delivered by webhook in batches of up to 50, oldest first.
    // Loom retries a failed batch whole, so a delivery must be safe to apply twice.
    public class LoomProvider(ILogger<LoomProvider> logger) : IPushIntegrationProvider
    {
        public const string ProviderKey = "loom";

        public string Key => ProviderKey;
        public string DisplayName => "Loom";
        public IntegrationCapabilities Capabilities => IntegrationCapabilities.Push;

        public bool RequiresBaseUrl => false;

        public bool AdminOnly => true;

        public bool ProviderSuppliesSecret => false;

        public IReadOnlyList<string> ResourceTypes => [LoomOccurrenceCatalog.ResourceType];

        public IReadOnlyList<SourceField> Catalog(string resourceType) =>
            resourceType == LoomOccurrenceCatalog.ResourceType
                ? LoomOccurrenceCatalog.Fields
                : [];

        public Result<IReadOnlyList<SourceRecord>> VerifyAndParse(
            string resourceType,
            string secret,
            string rawBody,
            IReadOnlyDictionary<string, string> headers)
        {
            if (resourceType != LoomOccurrenceCatalog.ResourceType)
                return Result.Failure(ResultStatusCodes.BadRequest, "Unsupported resource type.");

            headers.TryGetValue(WebhookSignature.HeaderName, out var signature);

            var outcome = LoomSignature.Verify(signature, rawBody, secret, DateTime.UtcNow);
            if (outcome != WebhookSignature.Outcome.Valid)
            {
                logger.LogWarning("Rejected a Loom webhook delivery: {Outcome}", outcome);
                return Result.Failure(ResultStatusCodes.Forbidden, "Signature verification failed.");
            }

            JsonElement payload;
            try
            {
                payload = JsonDocument.Parse(rawBody).RootElement;
            }
            catch (JsonException ex)
            {
                logger.LogWarning(ex, "Loom delivered a body that is not JSON");
                return Result.Failure(ResultStatusCodes.BadRequest, "The delivery was not valid JSON.");
            }

            if (payload.ValueKind != JsonValueKind.Object ||
                !payload.TryGetProperty("occurrences", out var occurrences) ||
                occurrences.ValueKind != JsonValueKind.Array)
            {
                return Result.Success<IReadOnlyList<SourceRecord>>([]);
            }

            var records = new List<SourceRecord>();

            foreach (var item in occurrences.EnumerateArray())
            {
                if (item.ValueKind != JsonValueKind.Object)
                    continue;

                var id = Text(item, "id");
                if (string.IsNullOrWhiteSpace(id))
                {
                    logger.LogWarning("Skipped a Loom occurrence with no id");
                    continue;
                }

                if (item.TryGetProperty("deleted", out var deleted) && deleted.ValueKind == JsonValueKind.True)
                {
                    records.Add(SourceRecord.Deleted(id, ParseDate(Text(item, "at"))));
                    continue;
                }

                records.Add(new SourceRecord(
                    id,
                    SourceOperation.Upsert,
                    ParseDate(Text(item, "completedAt")),
                    ReadValues(item, id)));
            }

            return Result.Success<IReadOnlyList<SourceRecord>>(records);
        }

        private static Dictionary<string, string?> ReadValues(JsonElement item, string id)
        {
            var minutes = item.TryGetProperty("durationMinutes", out var d) && d.ValueKind == JsonValueKind.Number
                ? d.GetDouble()
                : (double?)null;

            return new Dictionary<string, string?>
            {
                [LoomOccurrenceCatalog.IdKey] = id,
                [LoomOccurrenceCatalog.ActivityIdKey] = Text(item, "activityId"),
                [LoomOccurrenceCatalog.TitleKey] = Text(item, "title"),
                [LoomOccurrenceCatalog.ActivityKey] = Text(item, "activity"),
                [LoomOccurrenceCatalog.LabelKey] = Text(item, "label"),
                [LoomOccurrenceCatalog.CategoryKey] = Text(item, "category"),
                [LoomOccurrenceCatalog.GoalsKey] = Join(item, "goals"),
                [LoomOccurrenceCatalog.TagsKey] = Join(item, "tags"),
                [LoomOccurrenceCatalog.StartKey] = Text(item, "start"),
                [LoomOccurrenceCatalog.EndKey] = Text(item, "end"),
                [LoomOccurrenceCatalog.IsAllDayKey] = Text(item, "isAllDay"),
                [LoomOccurrenceCatalog.DurationKey] = minutes.HasValue ? TimeSpan.FromMinutes(minutes.Value).ToString() : null,
                [LoomOccurrenceCatalog.SubtasksDoneKey] = Text(item, "subtasksDone"),
                [LoomOccurrenceCatalog.SubtasksTotalKey] = Text(item, "subtasksTotal"),
                [LoomOccurrenceCatalog.CompletedAtKey] = Text(item, "completedAt"),
            };
        }

        private static string? Join(JsonElement item, string property)
        {
            if (!item.TryGetProperty(property, out var list) || list.ValueKind != JsonValueKind.Array)
                return null;

            var joined = string.Join(", ", list.EnumerateArray()
                .Select(t => t.ValueKind == JsonValueKind.String ? t.GetString() : null)
                .Where(t => !string.IsNullOrWhiteSpace(t)));

            return string.IsNullOrEmpty(joined) ? null : joined;
        }

        private static string? Text(JsonElement element, string property) =>
            element.TryGetProperty(property, out var value) ? AsText(value) : null;

        private static string? AsText(JsonElement element) => element.ValueKind switch
        {
            JsonValueKind.String => element.GetString(),
            JsonValueKind.Number => element.GetDouble().ToString(CultureInfo.InvariantCulture),
            JsonValueKind.True or JsonValueKind.False => element.GetBoolean().ToString(),
            _ => null,
        };

        private static DateTime? ParseDate(string? value) =>
            DateTime.TryParse(value, CultureInfo.InvariantCulture,
                DateTimeStyles.AdjustToUniversal | DateTimeStyles.AssumeUniversal, out var parsed)
                ? parsed
                : null;
    }
}
