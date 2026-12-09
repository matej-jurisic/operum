using Operum.Model.Common;
using Operum.Model.DTOs.Admin;
using Operum.Model.DTOs.Admin.Requests;
using Operum.Model.DTOs.Entries;

namespace Operum.Service.Interfaces
{
    public interface IAdminService
    {
        Task<Result<AdminStatsDto>> GetStats();
        Task<Result<PagedResult<AdminUserDto>>> GetUsers(AdminListQueryDto query);
        Task<Result<PagedResult<AdminTrackerDto>>> GetTrackers(AdminListQueryDto query);
        Task<Result<AdminTrackerDetailsDto>> GetTracker(string id);
        Task<Result<PagedResult<EntryDto>>> GetTrackerEntries(string id, AdminListQueryDto query);
        Task<Result<PagedResult<AdminDashboardDto>>> GetDashboards(AdminListQueryDto query);
        Task<Result<AdminDashboardDetailsDto>> GetDashboard(string id);
        Task<Result> DeleteTracker(string id);
        Task<Result> TransferTracker(string id, TransferTrackerDto request);
    }
}
