using Operum.Model.Common;
using Operum.Model.DTOs.Admin;
using Operum.Model.DTOs.Admin.Requests;

namespace Operum.Service.Interfaces
{
    public interface IAdminService
    {
        Task<Result<AdminStatsDto>> GetStats();
        Task<Result<PagedResult<AdminUserDto>>> GetUsers(AdminListQueryDto query);
        Task<Result<PagedResult<AdminTrackerDto>>> GetTrackers(AdminListQueryDto query);
        Task<Result<AdminTrackerDetailsDto>> GetTracker(string id);
        Task<Result> DeleteTracker(string id);
        Task<Result> TransferTracker(string id, TransferTrackerDto request);
    }
}
