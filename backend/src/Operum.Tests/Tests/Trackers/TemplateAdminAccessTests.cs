using Operum.Model.Constants.Fields;
using Operum.Model.DTOs.Trackers.Requests;
using Operum.Model.Enums;
using Operum.Tests.Util;
using System.Net;
using System.Net.Http.Json;

namespace Operum.Tests.Tests.Trackers
{
    public class TemplateAdminAccessTests(CustomWebApplicationFactory factory) : IClassFixture<CustomWebApplicationFactory>
    {
        private readonly CustomWebApplicationFactory _factory = factory;

        private async Task<string> CreateTemplate(HttpClient admin, string name, PublicityEnum publicity = PublicityEnum.Draft)
        {
            var response = await admin.PostAsJsonAsync("trackers", new CreateTrackerDto { Name = name, TrackerTypeId = (int)publicity });
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            return await TestApi.IdOf(response);
        }

        [Fact]
        public async Task OtherAdmin_CanOpenAndEditATemplateTheyDoNotOwn()
        {
            var (author, _) = await _factory.AuthenticatedClientForNewUser("author", admin: true);
            var (otherAdmin, _) = await _factory.AuthenticatedClientForNewUser("admin2", admin: true);

            var templateId = await CreateTemplate(author, "Shared template");
            await TestApi.CreateField(author, templateId, "Note", DataTypes.String);

            Assert.Equal(HttpStatusCode.OK, (await otherAdmin.GetAsync($"trackers/{templateId}")).StatusCode);
            Assert.Equal(HttpStatusCode.OK, (await otherAdmin.GetAsync($"trackers/{templateId}/fields")).StatusCode);
            Assert.Equal(HttpStatusCode.OK, (await otherAdmin.GetAsync($"trackers/{templateId}/views")).StatusCode);

            await TestApi.CreateField(otherAdmin, templateId, "Amount", DataTypes.Number);

            var update = await otherAdmin.PutAsJsonAsync($"trackers/{templateId}",
                new UpdateTrackerDto { Name = "Renamed template", TrackerTypeId = (int)PublicityEnum.Public });
            Assert.Equal(HttpStatusCode.OK, update.StatusCode);

            Assert.Equal(HttpStatusCode.OK, (await otherAdmin.DeleteAsync($"trackers/{templateId}")).StatusCode);
        }

        [Fact]
        public async Task OtherAdmin_CannotOpenARegularTrackerTheyDoNotOwn()
        {
            var owner = await _factory.NewUserClient("owner");
            var (admin, _) = await _factory.AuthenticatedClientForNewUser("admin3", admin: true);

            var trackerId = await TestApi.CreateTracker(owner, "Private tracker");

            Assert.Equal(HttpStatusCode.Forbidden, (await admin.GetAsync($"trackers/{trackerId}")).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await admin.GetAsync($"trackers/{trackerId}/fields")).StatusCode);
        }

        [Fact]
        public async Task NonAdmin_CannotOpenADraftTemplate()
        {
            var (author, _) = await _factory.AuthenticatedClientForNewUser("author2", admin: true);
            var user = await _factory.NewUserClient("plain");

            var templateId = await CreateTemplate(author, "Draft template");

            Assert.Equal(HttpStatusCode.Forbidden, (await user.GetAsync($"trackers/{templateId}")).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await user.GetAsync($"trackers/{templateId}/views")).StatusCode);
        }
    }
}
