using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Operum.API.Controllers.Base;
using Operum.Model.DTOs.Admin.Requests;
using Operum.Service.Interfaces;

namespace Operum.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "Admin")]
    public class AdminController(IAdminService adminService) : BaseController
    {
        [HttpGet("stats")]
        public async Task<IActionResult> GetStats()
        {
            return GetApiResponse(await adminService.GetStats());
        }

        [HttpGet("users")]
        public async Task<IActionResult> GetUsers([FromQuery] AdminListQueryDto query)
        {
            return GetApiResponse(await adminService.GetUsers(query));
        }

        [HttpGet("trackers")]
        public async Task<IActionResult> GetTrackers([FromQuery] AdminListQueryDto query)
        {
            return GetApiResponse(await adminService.GetTrackers(query));
        }

        [HttpGet("trackers/{id}")]
        public async Task<IActionResult> GetTracker([FromRoute] string id)
        {
            return GetApiResponse(await adminService.GetTracker(id));
        }

        [HttpGet("trackers/{id}/entries")]
        public async Task<IActionResult> GetTrackerEntries([FromRoute] string id, [FromQuery] AdminListQueryDto query)
        {
            return GetApiResponse(await adminService.GetTrackerEntries(id, query));
        }

        [HttpGet("dashboards")]
        public async Task<IActionResult> GetDashboards([FromQuery] AdminListQueryDto query)
        {
            return GetApiResponse(await adminService.GetDashboards(query));
        }

        [HttpGet("dashboards/{id}")]
        public async Task<IActionResult> GetDashboard([FromRoute] string id)
        {
            return GetApiResponse(await adminService.GetDashboard(id));
        }

        [HttpDelete("trackers/{id}")]
        public async Task<IActionResult> DeleteTracker([FromRoute] string id)
        {
            return GetApiResponse(await adminService.DeleteTracker(id));
        }

        [HttpPost("trackers/{id}/transfer")]
        public async Task<IActionResult> TransferTracker([FromRoute] string id, [FromBody] TransferTrackerDto request)
        {
            return GetApiResponse(await adminService.TransferTracker(id, request));
        }
    }
}
