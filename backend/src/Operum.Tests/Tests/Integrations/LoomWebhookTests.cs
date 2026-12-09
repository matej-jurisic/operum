using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Operum.Model;
using Operum.Model.Constants;
using Operum.Model.Constants.Fields;
using Operum.Model.Constants.Integrations;
using Operum.Model.DTOs.Fields.Requests;
using Operum.Model.DTOs.Integrations;
using Operum.Model.DTOs.Integrations.Requests;
using Operum.Model.DTOs.Trackers.Requests;
using Operum.Model.Models;
using Operum.Service.Integrations;
using Operum.Service.Integrations.Loom;
using Operum.Tests.Util;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;

namespace Operum.Tests.Tests.Integrations
{
    /// <summary>The Loom push path end to end, with the secret Operum generates.</summary>
    public class LoomWebhookTests(IntegrationsEnabledFactory factory) : IClassFixture<IntegrationsEnabledFactory>
    {
        private static int _userCounter;

        private readonly IntegrationsEnabledFactory _factory = factory;

        private static async Task<JsonElement> Data(HttpResponseMessage response)
        {
            var body = await response.Content.ReadAsStringAsync();
            var json = JsonDocument.Parse(body).RootElement;
            if (!json.TryGetProperty("data", out var data))
                throw new Exception($"Response had no 'data' property. Status: {response.StatusCode}. Body: {body}");
            return data;
        }

        private async Task<(string TrackerId, string Token, string Secret, Dictionary<string, string> Fields)> Wire(
            string trackerName,
            Func<HttpClient, string, Task<List<FieldRuleDto>>>? rules = null)
        {
            var client = await _factory.NewUserClient($"lw{Interlocked.Increment(ref _userCounter)}", admin: true);

            var trackerId = (await Data(await client.PostAsJsonAsync("trackers", new CreateTrackerDto { Name = trackerName })))
                .GetProperty("id").GetString()!;

            await client.PostAsJsonAsync($"trackers/{trackerId}/fields",
                new CreateFieldDto { Name = "Activity", Type = DataTypes.String });
            await client.PostAsJsonAsync($"trackers/{trackerId}/fields",
                new CreateFieldDto { Name = "Duration", Type = DataTypes.TimeSpan });
            await client.PostAsJsonAsync($"trackers/{trackerId}/fields",
                new CreateFieldDto { Name = "Start", Type = DataTypes.DateTime });

            var extraRules = rules == null ? [] : await rules(client, trackerId);

            var fields = (await Data(await client.GetAsync($"trackers/{trackerId}/fields"))).EnumerateArray().ToDictionary(
                f => f.GetProperty("name").GetString()!,
                f => f.GetProperty("id").GetString()!);

            var integrationId = (await Data(await client.PostAsJsonAsync("integrations",
                new ConnectIntegrationDto { Provider = LoomProvider.ProviderKey })))
                .GetProperty("id").GetString()!;

            var target = await Data(await client.PostAsJsonAsync($"integrations/{integrationId}/targets",
                new SaveIntegrationTargetDto
                {
                    TrackerId = trackerId,
                    ResourceType = LoomOccurrenceCatalog.ResourceType,
                    Mappings =
                    [
                        new FieldMappingDto { SourceKey = LoomOccurrenceCatalog.ActivityKey, FieldId = fields["Activity"] },
                        new FieldMappingDto { SourceKey = LoomOccurrenceCatalog.DurationKey, FieldId = fields["Duration"] },
                        new FieldMappingDto { SourceKey = LoomOccurrenceCatalog.StartKey, FieldId = fields["Start"] },
                    ],
                    Rules = extraRules,
                }));

            var token = target.GetProperty("webhookUrl").GetString()!.Split('/')[^1];
            var secret = target.GetProperty("webhookSecret").GetString()!;

            return (trackerId, token, secret, fields);
        }

        [Fact]
        public async Task NonAdmin_CannotSeeOrConnectLoom()
        {
            var client = await _factory.NewUserClient($"lw{Interlocked.Increment(ref _userCounter)}");

            var providers = await Data(await client.GetAsync("integrations/providers"));
            Assert.DoesNotContain(providers.EnumerateArray(), p => p.GetProperty("key").GetString() == LoomProvider.ProviderKey);

            var connect = await client.PostAsJsonAsync("integrations",
                new ConnectIntegrationDto { Provider = LoomProvider.ProviderKey });
            Assert.Equal(HttpStatusCode.BadRequest, connect.StatusCode);
        }

        [Fact]
        public async Task Admin_SeesLoom()
        {
            var client = await _factory.NewUserClient($"lw{Interlocked.Increment(ref _userCounter)}", admin: true);

            var providers = await Data(await client.GetAsync("integrations/providers"));
            Assert.Contains(providers.EnumerateArray(), p => p.GetProperty("key").GetString() == LoomProvider.ProviderKey);
        }

        private async Task<HttpResponseMessage> Deliver(string token, string body, string secret)
        {
            var timestamp = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
            var request = new HttpRequestMessage(HttpMethod.Post, $"integrations/webhooks/{LoomProvider.ProviderKey}/{token}")
            {
                Content = new StringContent(body, Encoding.UTF8),
            };
            request.Content.Headers.ContentType = new MediaTypeHeaderValue("application/json");
            request.Headers.TryAddWithoutValidation(WebhookSignature.HeaderName,
                $"t={timestamp},v1={LoomSignature.ComputeHex(timestamp, body, secret)}");

            return await _factory.CreateClient().SendAsync(request);
        }

        private static string Done(string id, string activity = "Running", int minutes = 45, string tags = "") => $$"""
            {"id":"{{id}}","activityId":"a1","title":"{{activity}}","activity":"{{activity}}","label":null,"category":null,
             "goals":[],"tags":[{{tags}}],"start":"2026-12-01T06:00:00Z","end":null,"isAllDay":false,"durationMinutes":{{minutes}},
             "status":"done","subtasksDone":0,"subtasksTotal":0,"completedAt":"2026-12-01T07:00:00Z"}
            """;

        private static string Deleted(string id) => $$"""{"id":"{{id}}","deleted":true,"at":"2026-12-02T10:00:00Z"}""";

        private static string Batch(params string[] items) => $$"""{"occurrences":[{{string.Join(",", items)}}]}""";

        private async Task<List<Entry>> StoredEntries(string trackerId)
        {
            using var scope = _factory.Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<OperumContext>();
            return await db.Entries.Include(e => e.FieldValues)
                .Where(e => e.TrackerId == trackerId).ToListAsync();
        }

        [Fact]
        public async Task Delivery_CreatesEntriesWithMappedValues()
        {
            var (trackerId, token, secret, fields) = await Wire("Loom create");

            var response = await Deliver(token, Batch(Done("o1"), Done("o2", "Gym", 60)), secret);

            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            var entries = await StoredEntries(trackerId);
            Assert.Equal(2, entries.Count);
            Assert.Equal(TimeSpan.FromMinutes(60), entries.Single(e => e.ExternalId == "o2")
                .FieldValues.Single(fv => fv.FieldId == fields["Duration"]).TimeSpanValue);
        }

        [Fact]
        public async Task Redelivery_UpdatesRatherThanDuplicating()
        {
            var (trackerId, token, secret, _) = await Wire("Loom redelivery");

            await Deliver(token, Batch(Done("o1")), secret);
            var response = await Deliver(token, Batch(Done("o1")), secret);

            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            Assert.Single(await StoredEntries(trackerId));
        }

        [Fact]
        public async Task Delete_RemovesTheEntry_AndAnUnknownIdIsFine()
        {
            var (trackerId, token, secret, _) = await Wire("Loom delete");

            await Deliver(token, Batch(Done("o1")), secret);
            var response = await Deliver(token, Batch(Deleted("o1"), Deleted("never-sent")), secret);

            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            Assert.Empty(await StoredEntries(trackerId));
        }

        [Fact]
        public async Task UncompleteThenRecomplete_InOneBatch_KeepsTheEntry()
        {
            var (trackerId, token, secret, _) = await Wire("Loom recomplete");

            await Deliver(token, Batch(Done("o1")), secret);
            await Deliver(token, Batch(Deleted("o1"), Done("o1", "Running", 50)), secret);

            Assert.Single(await StoredEntries(trackerId));
        }

        [Fact]
        public async Task TestPing_Returns2xx()
        {
            var (trackerId, token, secret, _) = await Wire("Loom test ping");

            var response = await Deliver(token, """{"test":true,"occurrences":[]}""", secret);

            Assert.True(response.IsSuccessStatusCode);
            Assert.Empty(await StoredEntries(trackerId));
        }

        private static async Task<List<FieldRuleDto>> WorkLocationRules(HttpClient client, string trackerId)
        {
            var remoteId = await TestApi.CreateField(client, trackerId, "Remote", DataTypes.Bool);
            var interventionsId = await TestApi.CreateField(client, trackerId, "Interventions", DataTypes.Bool, required: true);

            return
            [
                new FieldRuleDto
                {
                    FieldId = remoteId,
                    Cases =
                    [
                        new FieldRuleCaseDto
                        {
                            Priority = 1,
                            Value = "true",
                            Filters = [new FieldRuleFilterDto { SourceKey = LoomOccurrenceCatalog.TagsKey, Operator = OperatorTypes.Contains, Value = "Remote" }],
                        },
                        new FieldRuleCaseDto
                        {
                            Priority = 2,
                            Value = "false",
                            Filters = [new FieldRuleFilterDto { SourceKey = LoomOccurrenceCatalog.TagsKey, Operator = OperatorTypes.Contains, Value = "Office" }],
                        },
                    ],
                },
                new FieldRuleDto { FieldId = interventionsId, FallbackValue = "false" },
            ];
        }

        private static bool? Bool(Entry entry, string fieldId) =>
            entry.FieldValues.SingleOrDefault(fv => fv.FieldId == fieldId)?.BooleanValue;

        [Fact]
        public async Task Rules_SetFieldsFromTags_AndFixedValues()
        {
            var (trackerId, token, secret, fields) = await Wire("Loom rules", WorkLocationRules);

            var response = await Deliver(token, Batch(
                Done("remote", tags: "\"Deep work\",\"Remote\""),
                Done("office", tags: "\"Office\""),
                Done("untagged")), secret);

            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            var entries = await StoredEntries(trackerId);
            Assert.Equal(3, entries.Count);

            var remote = entries.Single(e => e.ExternalId == "remote");
            var office = entries.Single(e => e.ExternalId == "office");
            var untagged = entries.Single(e => e.ExternalId == "untagged");
            Assert.True(Bool(remote, fields["Remote"]));
            Assert.False(Bool(office, fields["Remote"]));
            Assert.Null(Bool(untagged, fields["Remote"]));
            Assert.All(entries, e => Assert.False(Bool(e, fields["Interventions"])));
        }

        [Fact]
        public async Task Rules_FollowTagChangesOnRedelivery()
        {
            var (trackerId, token, secret, fields) = await Wire("Loom rules redelivery", WorkLocationRules);

            await Deliver(token, Batch(Done("o1", tags: "\"Office\"")), secret);
            await Deliver(token, Batch(Done("o1", tags: "\"Remote\"")), secret);

            var entry = Assert.Single(await StoredEntries(trackerId));
            Assert.True(Bool(entry, fields["Remote"]));
        }

        [Fact]
        public async Task Rules_RoundTripThroughTheApi()
        {
            HttpClient? client = null;
            var (_, _, _, fields) = await Wire("Loom rules roundtrip", (c, trackerId) =>
            {
                client = c;
                return WorkLocationRules(c, trackerId);
            });

            var integrations = await Data(await client!.GetAsync("integrations"));
            var target = integrations.EnumerateArray().SelectMany(i => i.GetProperty("targets").EnumerateArray()).Single();
            var rules = target.GetProperty("rules").EnumerateArray().ToList();

            Assert.Equal(2, rules.Count);
            var remote = rules.Single(r => r.GetProperty("fieldId").GetString() == fields["Remote"]);
            Assert.Equal(2, remote.GetProperty("cases").GetArrayLength());
            Assert.Equal("Remote", remote.GetProperty("cases")[0].GetProperty("filters")[0].GetProperty("value").GetString());
        }
    }
}
