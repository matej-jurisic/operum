using Microsoft.Extensions.Logging.Abstractions;
using Operum.Model.Constants.Integrations;
using Operum.Model.Enums;
using Operum.Model.Integrations;
using Operum.Service.Integrations;
using Operum.Service.Integrations.Firefly;
using Operum.Service.Integrations.Loom;

namespace Operum.Tests.Tests.Integrations
{
    public class LoomProviderTests
    {
        private const string Secret = "loom-secret";

        private static LoomProvider Provider() => new(NullLogger<LoomProvider>.Instance);

        private static Dictionary<string, string> SignedHeaders(string body, DateTime? at = null, string? secret = null)
        {
            var timestamp = new DateTimeOffset(at ?? DateTime.UtcNow).ToUnixTimeSeconds();
            return new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
            {
                [WebhookSignature.HeaderName] = $"t={timestamp},v1={LoomSignature.ComputeHex(timestamp, body, secret ?? Secret)}",
            };
        }

        private static Model.Common.Result<IReadOnlyList<SourceRecord>> Parse(string body, Dictionary<string, string>? headers = null) =>
            Provider().VerifyAndParse(LoomOccurrenceCatalog.ResourceType, Secret, body, headers ?? SignedHeaders(body));

        private const string Done = """
            {
              "id": "11111111-1111-1111-1111-111111111111",
              "activityId": "22222222-2222-2222-2222-222222222222",
              "title": "Morning run",
              "activity": "Running",
              "label": null,
              "category": "Fitness",
              "goals": ["Marathon", "Health"],
              "tags": [],
              "start": "2026-12-01T06:00:00Z",
              "end": "2026-12-01T07:30:00Z",
              "isAllDay": false,
              "durationMinutes": 90,
              "status": "done",
              "subtasksDone": 1,
              "subtasksTotal": 3,
              "completedAt": "2026-12-01T07:31:00Z"
            }
            """;

        [Fact]
        public void Upsert_MapsEveryField()
        {
            var result = Parse($$"""{"occurrences":[{{Done}}]}""");

            Assert.True(result.IsSuccess);
            var record = Assert.Single(result.Data);
            Assert.Equal("11111111-1111-1111-1111-111111111111", record.ExternalId);
            Assert.Equal(SourceOperation.Upsert, record.Operation);
            Assert.Equal(new DateTime(2026, 12, 1, 7, 31, 0, DateTimeKind.Utc), record.UpdatedAt);

            var v = record.ValuesBySourceKey;
            Assert.Equal("Morning run", v[LoomOccurrenceCatalog.TitleKey]);
            Assert.Equal("Running", v[LoomOccurrenceCatalog.ActivityKey]);
            Assert.Null(v[LoomOccurrenceCatalog.LabelKey]);
            Assert.Equal("Fitness", v[LoomOccurrenceCatalog.CategoryKey]);
            Assert.Equal("Marathon, Health", v[LoomOccurrenceCatalog.GoalsKey]);
            Assert.Null(v[LoomOccurrenceCatalog.TagsKey]);
            Assert.Equal("01:30:00", v[LoomOccurrenceCatalog.DurationKey]);
            Assert.Equal("False", v[LoomOccurrenceCatalog.IsAllDayKey]);
            Assert.Equal("1", v[LoomOccurrenceCatalog.SubtasksDoneKey]);
            Assert.Equal("3", v[LoomOccurrenceCatalog.SubtasksTotalKey]);
        }

        [Fact]
        public void Delete_ProducesADeleteRecord()
        {
            var result = Parse("""{"occurrences":[{"id":"abc","deleted":true,"at":"2026-12-02T10:00:00Z"}]}""");

            var record = Assert.Single(result.Data);
            Assert.Equal("abc", record.ExternalId);
            Assert.Equal(SourceOperation.Delete, record.Operation);
        }

        [Fact]
        public void Batch_KeepsDeliveryOrder()
        {
            var result = Parse($$"""{"occurrences":[{{Done}},{"id":"11111111-1111-1111-1111-111111111111","deleted":true,"at":"2026-12-02T10:00:00Z"}]}""");

            Assert.Equal([SourceOperation.Upsert, SourceOperation.Delete], result.Data.Select(r => r.Operation));
        }

        [Fact]
        public void TestPing_IsAcceptedWithNothingToApply()
        {
            var result = Parse("""{"test":true,"occurrences":[]}""");

            Assert.True(result.IsSuccess);
            Assert.Empty(result.Data);
        }

        [Fact]
        public void UntimedOccurrence_HasNoDuration()
        {
            var body = """{"occurrences":[{"id":"x","isAllDay":true,"durationMinutes":null,"start":"2026-12-01T00:00:00Z","completedAt":"2026-12-01T20:00:00Z"}]}""";

            var record = Assert.Single(Parse(body).Data);
            Assert.Null(record.ValuesBySourceKey[LoomOccurrenceCatalog.DurationKey]);
        }

        [Fact]
        public void WrongSecret_IsForbidden()
        {
            var body = """{"occurrences":[]}""";

            var result = Parse(body, SignedHeaders(body, secret: "other"));

            Assert.True(result.IsFailure);
            Assert.Equal(ResultStatusCodes.Forbidden, result.StatusCode);
        }

        [Fact]
        public void Sha3Signature_IsRejected()
        {
            var body = """{"occurrences":[]}""";
            var timestamp = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
            var headers = new Dictionary<string, string>
            {
                [WebhookSignature.HeaderName] = $"t={timestamp},v1={FireflySignature.ComputeHex(timestamp, body, Secret)}",
            };

            Assert.Equal(ResultStatusCodes.Forbidden, Parse(body, headers).StatusCode);
        }

        [Fact]
        public void ExpiredSignature_IsForbidden()
        {
            var body = """{"occurrences":[]}""";
            var old = DateTime.UtcNow - WebhookSignature.MaxAge - TimeSpan.FromMinutes(1);

            Assert.Equal(ResultStatusCodes.Forbidden, Parse(body, SignedHeaders(body, old)).StatusCode);
        }

        [Fact]
        public void NotJson_IsBadRequest()
        {
            Assert.Equal(ResultStatusCodes.BadRequest, Parse("not json").StatusCode);
        }
    }
}
