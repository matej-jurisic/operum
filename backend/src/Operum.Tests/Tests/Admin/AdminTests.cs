using Operum.Model.Constants;
using Operum.Model.Constants.Fields;
using Operum.Model.DTOs.Admin.Requests;
using Operum.Model.DTOs.Dashboard.Requests;
using Operum.Model.DTOs.Trackers.Requests;
using Operum.Tests.Util;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace Operum.Tests.Tests.Admin
{
    public class AdminTests(CustomWebApplicationFactory factory) : IClassFixture<CustomWebApplicationFactory>
    {
        private readonly CustomWebApplicationFactory _factory = factory;

        private Task<HttpClient> AdminClient() => _factory.AuthenticatedClient(DefaultUsers.AdminUserData);

        private static async Task<string> IdOfMe(HttpClient client) =>
            (await TestApi.Data(await client.GetAsync("users/me"))).GetProperty("id").GetString()!;

        private static List<JsonElement> Items(JsonElement page) => page.GetProperty("items").EnumerateArray().ToList();

        [Fact]
        public async Task GetUsers_SearchMatchesTheNameAndCarriesActivity()
        {
            var admin = await AdminClient();
            var (user, userName) = await _factory.AuthenticatedClientForNewUser("adminlisted");
            var trackerId = await TestApi.CreateTracker(user, "Counted");
            await TestApi.CreateField(user, trackerId, "Note", DataTypes.String);
            await TestApi.CreateEntry(user, trackerId, new() { ["Note"] = "one" });

            var page = await TestApi.Data(await admin.GetAsync($"admin/users?search={userName.ToUpper()}"));

            var listed = Assert.Single(Items(page));
            Assert.Equal(1, page.GetProperty("totalCount").GetInt32());
            Assert.Equal(userName, listed.GetProperty("userName").GetString());
            Assert.Equal(1, listed.GetProperty("trackerCount").GetInt32());
            Assert.Equal(1, listed.GetProperty("entryCount").GetInt32());
            Assert.Equal([RoleNames.User], listed.GetProperty("roles").EnumerateArray().Select(r => r.GetString()));
            Assert.NotEqual(JsonValueKind.Null, listed.GetProperty("createdAt").ValueKind);
            Assert.NotEqual(JsonValueKind.Null, listed.GetProperty("lastSeenAt").ValueKind);
        }

        [Fact]
        public async Task GetUsers_AdminsFilter_ListsOnlyAdmins()
        {
            var admin = await AdminClient();
            await _factory.NewUserClient("plainuser");

            var page = await TestApi.Data(await admin.GetAsync($"admin/users?filter={AdminListOptions.UserFilters.Admins}&pageSize=100"));

            Assert.NotEmpty(Items(page));
            Assert.All(Items(page), u =>
                Assert.Contains(RoleNames.Admin, u.GetProperty("roles").EnumerateArray().Select(r => r.GetString())));
        }

        [Fact]
        public async Task GetUsers_PagesTheResults()
        {
            var admin = await AdminClient();
            await _factory.NewUserClient("paged");
            await _factory.NewUserClient("paged");

            var page = await TestApi.Data(await admin.GetAsync("admin/users?pageSize=1&page=2"));

            Assert.Single(Items(page));
            Assert.Equal(2, page.GetProperty("page").GetInt32());
            Assert.True(page.GetProperty("totalCount").GetInt32() >= 3);
        }

        [Fact]
        public async Task GetTrackers_SearchMatchesTheOwner()
        {
            var admin = await AdminClient();
            var (owner, ownerName) = await _factory.AuthenticatedClientForNewUser("trackerowner");
            await TestApi.CreateTracker(owner, "First");
            await TestApi.CreateTracker(owner, "Second");

            var page = await TestApi.Data(await admin.GetAsync($"admin/trackers?search={ownerName}&sort={AdminListOptions.TrackerListSorts.Name}"));

            Assert.Equal(["First", "Second"], Items(page).Select(t => t.GetProperty("name").GetString()));
        }

        [Fact]
        public async Task GetTrackers_EmptyFilter_SkipsTrackersWithEntries()
        {
            var admin = await AdminClient();
            var (owner, ownerName) = await _factory.AuthenticatedClientForNewUser("emptyfilter");
            await TestApi.CreateTracker(owner, "Empty");
            var used = await TestApi.CreateTracker(owner, "Used");
            await TestApi.CreateField(owner, used, "Note", DataTypes.String);
            await TestApi.CreateEntry(owner, used, new() { ["Note"] = "x" });

            var page = await TestApi.Data(await admin.GetAsync($"admin/trackers?search={ownerName}&filter={AdminListOptions.TrackerListFilters.Empty}"));

            Assert.Equal(["Empty"], Items(page).Select(t => t.GetProperty("name").GetString()));
        }

        [Fact]
        public async Task GetTracker_ReturnsFieldsAndCollaborators()
        {
            var admin = await AdminClient();
            var owner = await _factory.NewUserClient("detailowner");
            var (_, collaboratorName) = await _factory.AuthenticatedClientForNewUser("detailcollab");
            var trackerId = await TestApi.CreateTracker(owner, "Detailed");
            await TestApi.CreateField(owner, trackerId, "Note", DataTypes.String);
            await owner.PostAsJsonAsync($"trackers/{trackerId}/users",
                new AddUserToTrackerDto { Username = collaboratorName, CanEditData = true });

            var tracker = await TestApi.Data(await admin.GetAsync($"admin/trackers/{trackerId}"));

            Assert.Equal(["Note"], tracker.GetProperty("fields").EnumerateArray().Select(f => f.GetProperty("name").GetString()));
            var collaborator = Assert.Single(tracker.GetProperty("collaborators").EnumerateArray());
            Assert.Equal(collaboratorName, collaborator.GetProperty("userName").GetString());
            Assert.True(collaborator.GetProperty("canEditData").GetBoolean());
        }

        [Fact]
        public async Task DeleteTracker_RemovesAnotherUsersTracker()
        {
            var admin = await AdminClient();
            var owner = await _factory.NewUserClient("deleteowner");
            var trackerId = await TestApi.CreateTracker(owner, "Doomed");

            Assert.Equal(HttpStatusCode.OK, (await admin.DeleteAsync($"admin/trackers/{trackerId}")).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await owner.GetAsync($"trackers/{trackerId}")).StatusCode);
        }

        [Fact]
        public async Task TransferTracker_MovesOwnershipAndKeepsThePreviousOwnerAsAnEditor()
        {
            var admin = await AdminClient();
            var oldOwner = await _factory.NewUserClient("oldowner");
            var newOwner = await _factory.NewUserClient("newowner");
            var oldOwnerId = await IdOfMe(oldOwner);
            var newOwnerId = await IdOfMe(newOwner);
            var trackerId = await TestApi.CreateTracker(oldOwner, "Moved");

            var response = await admin.PostAsJsonAsync($"admin/trackers/{trackerId}/transfer", new TransferTrackerDto { NewOwnerId = newOwnerId });

            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            var tracker = await TestApi.Data(await admin.GetAsync($"admin/trackers/{trackerId}"));
            Assert.Equal(newOwnerId, tracker.GetProperty("ownerId").GetString());
            var collaborator = Assert.Single(tracker.GetProperty("collaborators").EnumerateArray());
            Assert.Equal(oldOwnerId, collaborator.GetProperty("userId").GetString());
            Assert.True(collaborator.GetProperty("canEditSchema").GetBoolean());
        }

        [Fact]
        public async Task TransferTracker_ToACollaborator_DropsTheirShare()
        {
            var admin = await AdminClient();
            var owner = await _factory.NewUserClient("sharingowner");
            var (collaborator, collaboratorName) = await _factory.AuthenticatedClientForNewUser("becomesowner");
            var collaboratorId = await IdOfMe(collaborator);
            var trackerId = await TestApi.CreateTracker(owner, "Handed over");
            await owner.PostAsJsonAsync($"trackers/{trackerId}/users", new AddUserToTrackerDto { Username = collaboratorName });

            await admin.PostAsJsonAsync($"admin/trackers/{trackerId}/transfer", new TransferTrackerDto { NewOwnerId = collaboratorId });

            var tracker = await TestApi.Data(await admin.GetAsync($"admin/trackers/{trackerId}"));
            Assert.DoesNotContain(collaboratorId,
                tracker.GetProperty("collaborators").EnumerateArray().Select(c => c.GetProperty("userId").GetString()));
        }

        [Fact]
        public async Task TransferTracker_ToTheCurrentOwner_ReturnsBadRequest()
        {
            var admin = await AdminClient();
            var owner = await _factory.NewUserClient("sameowner");
            var trackerId = await TestApi.CreateTracker(owner, "Stays");

            var response = await admin.PostAsJsonAsync($"admin/trackers/{trackerId}/transfer", new TransferTrackerDto { NewOwnerId = await IdOfMe(owner) });

            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        }

        [Fact]
        public async Task GetTrackerEntries_ReturnsAnotherUsersEntriesNewestFirst()
        {
            var admin = await AdminClient();
            var owner = await _factory.NewUserClient("entriesowner");
            var trackerId = await TestApi.CreateTracker(owner, "Private");
            await TestApi.CreateField(owner, trackerId, "Note", DataTypes.String);
            await TestApi.CreateEntry(owner, trackerId, new() { ["Note"] = "first" });
            await TestApi.CreateEntry(owner, trackerId, new() { ["Note"] = "second" });

            var page = await TestApi.Data(await admin.GetAsync($"admin/trackers/{trackerId}/entries?pageSize=1"));

            var entry = Assert.Single(Items(page));
            Assert.Equal(2, page.GetProperty("totalCount").GetInt32());
            Assert.Equal("second", entry.GetProperty("fieldValues")[0].GetProperty("value").GetString());
        }

        [Fact]
        public async Task GetDashboards_SearchMatchesTheOwnerAndDetailsListWidgets()
        {
            var admin = await AdminClient();
            var (owner, ownerName) = await _factory.AuthenticatedClientForNewUser("boardowner");
            var trackerId = await TestApi.CreateTracker(owner, "Habits");
            var dashboard = await TestApi.Data(await owner.PostAsJsonAsync("dashboard", new CreateDashboardDto { Name = "Daily" }));
            var dashboardId = dashboard.GetProperty("id").GetString()!;
            await TestApi.Data(await owner.PostAsJsonAsync($"dashboard/{dashboardId}/items/quick-add",
                new AddDashboardQuickAddItemDto { TrackerId = trackerId }));

            var page = await TestApi.Data(await admin.GetAsync($"admin/dashboards?search={ownerName}"));

            var listed = Assert.Single(Items(page));
            Assert.Equal("Daily", listed.GetProperty("name").GetString());
            Assert.Equal(1, listed.GetProperty("widgetCount").GetInt32());

            var details = await TestApi.Data(await admin.GetAsync($"admin/dashboards/{dashboardId}"));
            var widget = Assert.Single(details.GetProperty("widgets").EnumerateArray());
            Assert.Equal(DashboardWidgetTypes.QuickAdd, widget.GetProperty("type").GetString());
            Assert.Equal(["Habits"], widget.GetProperty("trackers").EnumerateArray().Select(t => t.GetString()));
        }

        [Fact]
        public async Task AdminTrackerEndpoints_AsANormalUser_ReturnForbidden()
        {
            var client = await _factory.NewUserClient("notadmin");
            var trackerId = await TestApi.CreateTracker(client, "Mine");

            Assert.Equal(HttpStatusCode.Forbidden, (await client.GetAsync("admin/users")).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await client.GetAsync($"admin/trackers/{trackerId}")).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await client.GetAsync($"admin/trackers/{trackerId}/entries")).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await client.GetAsync("admin/dashboards")).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await client.DeleteAsync($"admin/trackers/{trackerId}")).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden,
                (await client.PostAsJsonAsync($"admin/trackers/{trackerId}/transfer", new TransferTrackerDto { NewOwnerId = "x" })).StatusCode);
        }
    }
}
