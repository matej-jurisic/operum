using Microsoft.EntityFrameworkCore;
using System.Text.Json;
using Operum.Model;
using Operum.Model.Common;
using Operum.Model.Constants;
using Operum.Model.DTOs.Admin;
using Operum.Model.DTOs.Admin.Requests;
using Operum.Model.DTOs.Dashboard;
using Operum.Model.DTOs.Entries;
using Operum.Model.Enums;
using Operum.Model.Models;
using Operum.Service.Interfaces;
using Operum.Service.Mappings.Mapper;
using static Operum.Model.Constants.AdminListOptions;

namespace Operum.Service.Services.Admin
{
    public class AdminService(OperumContext db, IMapper mapper) : IAdminService
    {
        public async Task<Result<AdminStatsDto>> GetStats()
        {
            var cutoff = DateTime.UtcNow.AddDays(-30);

            var stats = new AdminStatsDto
            {
                TotalUsers = await db.Users.CountAsync(),
                TotalTrackers = await db.Trackers.CountAsync(t => t.TrackerTypeId == null),
                TotalEntries = await db.Entries.CountAsync(),
                EntriesLast30Days = await db.Entries.CountAsync(e => e.CreatedAt >= cutoff),
            };

            return Result.Success(stats);
        }

        public async Task<Result<PagedResult<AdminUserDto>>> GetUsers(AdminListQueryDto query)
        {
            var (page, pageSize) = Normalize(query);
            var cutoff = DateTime.UtcNow.AddDays(-InactiveDays);
            IQueryable<User> users = db.Users;

            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var search = query.Search.Trim().ToUpper();
                users = users.Where(u =>
                    (u.NormalizedUserName != null && u.NormalizedUserName.Contains(search)) ||
                    (u.NormalizedEmail != null && u.NormalizedEmail.Contains(search)));
            }

            users = query.Filter switch
            {
                UserFilters.Unconfirmed => users.Where(u => !u.EmailConfirmed),
                UserFilters.Admins => users.Where(u => db.UserRoles.Any(ur =>
                    ur.UserId == u.Id && db.Roles.Any(r => r.Id == ur.RoleId && r.Name == RoleNames.Admin))),
                UserFilters.Inactive => users.Where(u => u.LastSeenAt == null || u.LastSeenAt < cutoff),
                _ => users,
            };

            var totalCount = await users.CountAsync();

            IOrderedQueryable<User> ordered = query.Sort switch
            {
                UserSorts.Newest => users.OrderByDescending(u => u.CreatedAt != null).ThenByDescending(u => u.CreatedAt),
                UserSorts.LastSeen => users.OrderByDescending(u => u.LastSeenAt != null).ThenByDescending(u => u.LastSeenAt),
                UserSorts.Entries => users.OrderByDescending(u =>
                    db.Entries.Count(e => db.Trackers.Any(t => t.Id == e.TrackerId && t.OwnerId == u.Id))),
                _ => users.OrderBy(u => u.UserName),
            };

            var items = await ordered
                .ThenBy(u => u.Id)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(u => new AdminUserDto
                {
                    Id = u.Id,
                    UserName = u.UserName,
                    Email = u.Email,
                    MailConfirmed = u.EmailConfirmed,
                    CreatedAt = u.CreatedAt,
                    LastSeenAt = u.LastSeenAt,
                    Roles = db.UserRoles
                        .Where(ur => ur.UserId == u.Id)
                        .Join(db.Roles, ur => ur.RoleId, r => r.Id, (ur, r) => r.Name!)
                        .ToArray(),
                    TrackerCount = db.Trackers.Count(t => t.OwnerId == u.Id && t.TrackerTypeId == null),
                    EntryCount = db.Entries.Count(e => db.Trackers.Any(t => t.Id == e.TrackerId && t.OwnerId == u.Id)),
                })
                .ToListAsync();

            return Result.Success(Paged(items, totalCount, page, pageSize));
        }

        public async Task<Result<PagedResult<AdminTrackerDto>>> GetTrackers(AdminListQueryDto query)
        {
            var (page, pageSize) = Normalize(query);
            var cutoff = DateTime.UtcNow.AddDays(-InactiveDays);
            var trackers = db.Trackers.Where(t => t.TrackerTypeId == null);

            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var search = query.Search.Trim().ToLower();
                var upperSearch = search.ToUpper();
                trackers = trackers.Where(t =>
                    t.Name.ToLower().Contains(search) ||
                    (t.Owner.NormalizedUserName != null && t.Owner.NormalizedUserName.Contains(upperSearch)));
            }

            trackers = query.Filter switch
            {
                TrackerListFilters.Empty => trackers.Where(t => !db.Entries.Any(e => e.TrackerId == t.Id)),
                TrackerListFilters.Inactive => trackers.Where(t => !db.Entries.Any(e => e.TrackerId == t.Id && e.CreatedAt >= cutoff)),
                _ => trackers,
            };

            var totalCount = await trackers.CountAsync();

            var ordered = query.Sort switch
            {
                TrackerListSorts.Owner => trackers.OrderBy(t => t.Owner.UserName).ThenBy(t => t.Name),
                TrackerListSorts.Entries => trackers.OrderByDescending(t => db.Entries.Count(e => e.TrackerId == t.Id)),
                TrackerListSorts.Updated => trackers
                    .OrderByDescending(t => db.Entries.Any(e => e.TrackerId == t.Id))
                    .ThenByDescending(t => db.Entries.Where(e => e.TrackerId == t.Id).Max(e => (DateTime?)e.CreatedAt)),
                _ => trackers.OrderBy(t => t.Name),
            };

            var items = await ordered
                .ThenBy(t => t.Id)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(t => new AdminTrackerDto
                {
                    Id = t.Id,
                    Name = t.Name,
                    Description = t.Description,
                    Color = t.Color,
                    Icon = t.Icon,
                    OwnerId = t.OwnerId,
                    OwnerName = t.Owner.UserName,
                    FieldCount = t.Fields.Count,
                    CollaboratorCount = t.ApplicationUserTrackers.Count,
                    EntryCount = db.Entries.Count(e => e.TrackerId == t.Id),
                    LastEntryAt = db.Entries
                        .Where(e => e.TrackerId == t.Id)
                        .Max(e => (DateTime?)e.CreatedAt),
                })
                .ToListAsync();

            return Result.Success(Paged(items, totalCount, page, pageSize));
        }

        public async Task<Result<AdminTrackerDetailsDto>> GetTracker(string id)
        {
            var cutoff = DateTime.UtcNow.AddDays(-30);

            var tracker = await db.Trackers
                .Where(t => t.Id == id && t.TrackerTypeId == null)
                .Select(t => new AdminTrackerDetailsDto
                {
                    Id = t.Id,
                    Name = t.Name,
                    Description = t.Description,
                    Color = t.Color,
                    Icon = t.Icon,
                    OwnerId = t.OwnerId,
                    OwnerName = t.Owner.UserName,
                    FieldCount = t.Fields.Count,
                    CollaboratorCount = t.ApplicationUserTrackers.Count,
                    EntryCount = db.Entries.Count(e => e.TrackerId == t.Id),
                    EntriesLast30Days = db.Entries.Count(e => e.TrackerId == t.Id && e.CreatedAt >= cutoff),
                    LastEntryAt = db.Entries
                        .Where(e => e.TrackerId == t.Id)
                        .Max(e => (DateTime?)e.CreatedAt),
                    Fields = t.Fields
                        .OrderBy(f => f.Order)
                        .Select(f => new AdminTrackerFieldDto
                        {
                            Id = f.Id,
                            Name = f.Name,
                            Type = f.Type,
                            Required = f.Required,
                            IsCalculated = f.IsCalculated,
                        })
                        .ToList(),
                    Collaborators = t.ApplicationUserTrackers
                        .OrderBy(ut => ut.ApplicationUser.UserName)
                        .Select(ut => new AdminTrackerCollaboratorDto
                        {
                            UserId = ut.ApplicationUserId,
                            UserName = ut.ApplicationUser.UserName,
                            CanEditData = ut.CanEditData,
                            CanEditSchema = ut.CanEditSchema,
                        })
                        .ToList(),
                })
                .FirstOrDefaultAsync();

            if (tracker == null)
            {
                return Result.Failure(ResultStatusCodes.NotFound, Messages.ItemNotFound("tracker"));
            }

            return Result.Success(tracker);
        }

        public async Task<Result<PagedResult<EntryDto>>> GetTrackerEntries(string id, AdminListQueryDto query)
        {
            var (page, pageSize) = Normalize(query);

            if (!await db.Trackers.AnyAsync(t => t.Id == id && t.TrackerTypeId == null))
            {
                return Result.Failure(ResultStatusCodes.NotFound, Messages.ItemNotFound("tracker"));
            }

            var entriesQuery = db.Entries.Where(e => e.TrackerId == id);
            var totalCount = await entriesQuery.CountAsync();
            var entries = await entriesQuery
                .Include(e => e.FieldValues)
                .ThenInclude(fv => fv.Field)
                .OrderByDescending(e => e.CreatedAt)
                .ThenBy(e => e.Id)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            return Result.Success(Paged(mapper.Map<List<Entry>, List<EntryDto>>(entries), totalCount, page, pageSize));
        }

        public async Task<Result<PagedResult<AdminDashboardDto>>> GetDashboards(AdminListQueryDto query)
        {
            var (page, pageSize) = Normalize(query);
            IQueryable<Dashboard> dashboards = db.Dashboards;

            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var search = query.Search.Trim().ToLower();
                var upperSearch = search.ToUpper();
                dashboards = dashboards.Where(d =>
                    d.Name.ToLower().Contains(search) ||
                    (d.User.NormalizedUserName != null && d.User.NormalizedUserName.Contains(upperSearch)));
            }

            var totalCount = await dashboards.CountAsync();

            var ordered = query.Sort switch
            {
                DashboardListSorts.Owner => dashboards.OrderBy(d => d.User.UserName).ThenBy(d => d.Name),
                DashboardListSorts.Widgets => dashboards.OrderByDescending(d => d.Items.Count(i => !ContainerTypes.Contains(i.Type))),
                _ => dashboards.OrderBy(d => d.Name),
            };

            var items = await ordered
                .ThenBy(d => d.Id)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(d => new AdminDashboardDto
                {
                    Id = d.Id,
                    Name = d.Name,
                    Color = d.Color,
                    Icon = d.Icon,
                    OwnerId = d.UserId,
                    OwnerName = d.User.UserName,
                    WidgetCount = d.Items.Count(i => !ContainerTypes.Contains(i.Type)),
                })
                .ToListAsync();

            return Result.Success(Paged(items, totalCount, page, pageSize));
        }

        public async Task<Result<AdminDashboardDetailsDto>> GetDashboard(string id)
        {
            var dashboard = await db.Dashboards
                .Include(d => d.User)
                .Include(d => d.Items).ThenInclude(i => i.Widget!).ThenInclude(w => w.Sources).ThenInclude(s => s.Tracker)
                .Include(d => d.Items).ThenInclude(i => i.EntriesWidget!).ThenInclude(e => e.Tracker)
                .AsSplitQuery()
                .FirstOrDefaultAsync(d => d.Id == id);

            if (dashboard == null)
            {
                return Result.Failure(ResultStatusCodes.NotFound, Messages.ItemNotFound("dashboard"));
            }

            var quickAddTrackerIds = dashboard.Items
                .Where(i => i.Type == DashboardWidgetTypes.QuickAdd)
                .Select(i => QuickAddTrackerId(i.Config))
                .OfType<string>()
                .Distinct()
                .ToList();
            var quickAddTrackerNames = await db.Trackers
                .Where(t => quickAddTrackerIds.Contains(t.Id))
                .ToDictionaryAsync(t => t.Id, t => t.Name);

            var widgets = dashboard.Items
                .Where(i => !ContainerTypes.Contains(i.Type))
                .OrderBy(i => i.Order)
                .Select(i =>
                {
                    var widget = new AdminDashboardWidgetDto { Id = i.Id, Type = i.Type };
                    switch (i.Type)
                    {
                        case DashboardWidgetTypes.Analytic when i.Widget != null:
                            widget.Name = i.Widget.Name;
                            widget.ResultType = i.Widget.ResultType;
                            widget.Trackers = i.Widget.Sources.OrderBy(s => s.Order).Select(s => s.Tracker.Name).Distinct().ToList();
                            break;
                        case DashboardWidgetTypes.Entries when i.EntriesWidget != null:
                            widget.Name = string.IsNullOrEmpty(i.EntriesWidget.Name) ? null : i.EntriesWidget.Name;
                            widget.Trackers = [i.EntriesWidget.Tracker.Name];
                            break;
                        case DashboardWidgetTypes.QuickAdd:
                            var trackerId = QuickAddTrackerId(i.Config);
                            if (trackerId != null && quickAddTrackerNames.TryGetValue(trackerId, out var name))
                                widget.Trackers = [name];
                            break;
                    }
                    return widget;
                })
                .ToList();

            return Result.Success(new AdminDashboardDetailsDto
            {
                Id = dashboard.Id,
                Name = dashboard.Name,
                Color = dashboard.Color,
                Icon = dashboard.Icon,
                OwnerId = dashboard.UserId,
                OwnerName = dashboard.User.UserName,
                WidgetCount = widgets.Count,
                Widgets = widgets,
            });
        }

        private static readonly JsonSerializerOptions ConfigJsonOptions = new(JsonSerializerDefaults.Web);

        private static readonly string[] ContainerTypes = [DashboardWidgetTypes.Container, DashboardWidgetTypes.TabsContainer];

        private static string? QuickAddTrackerId(string? config)
        {
            if (string.IsNullOrEmpty(config)) return null;
            try
            {
                return JsonSerializer.Deserialize<QuickAddWidgetConfigDto>(config, ConfigJsonOptions)?.TrackerId;
            }
            catch (JsonException)
            {
                return null;
            }
        }

        public async Task<Result> DeleteTracker(string id)
        {
            var tracker = await db.Trackers.AsTracking().FirstOrDefaultAsync(t => t.Id == id && t.TrackerTypeId == null);
            if (tracker == null)
            {
                return Result.Failure(ResultStatusCodes.NotFound, Messages.ItemNotFound("tracker"));
            }

            db.Trackers.Remove(tracker);
            await db.SaveChangesAsync();
            return Result.Success(Messages.Success);
        }

        public async Task<Result> TransferTracker(string id, TransferTrackerDto request)
        {
            var tracker = await db.Trackers
                .AsTracking()
                .Include(t => t.ApplicationUserTrackers)
                .FirstOrDefaultAsync(t => t.Id == id && t.TrackerTypeId == null);
            if (tracker == null)
            {
                return Result.Failure(ResultStatusCodes.NotFound, Messages.ItemNotFound("tracker"));
            }

            if (tracker.OwnerId == request.NewOwnerId)
            {
                return Result.Failure(ResultStatusCodes.BadRequest, Messages.Invalid("new owner"));
            }

            if (!await db.Users.AnyAsync(u => u.Id == request.NewOwnerId))
            {
                return Result.Failure(ResultStatusCodes.NotFound, Messages.ItemNotFound("user"));
            }

            var newOwnerShare = tracker.ApplicationUserTrackers.FirstOrDefault(ut => ut.ApplicationUserId == request.NewOwnerId);
            if (newOwnerShare != null)
            {
                db.UserTrackers.Remove(newOwnerShare);
            }

            // The previous owner keeps full access so their dashboards and widgets on it keep working.
            db.UserTrackers.Add(new UserTracker
            {
                ApplicationUserId = tracker.OwnerId,
                TrackerId = tracker.Id,
                CanEditData = true,
                CanEditSchema = true,
            });

            tracker.OwnerId = request.NewOwnerId;
            tracker.Order = null;
            await db.SaveChangesAsync();

            return Result.Success(Messages.Success);
        }

        private static (int Page, int PageSize) Normalize(AdminListQueryDto query) =>
            (Math.Max(1, query.Page), Math.Clamp(query.PageSize, 1, MaxPageSize));

        private static PagedResult<T> Paged<T>(List<T> items, int totalCount, int page, int pageSize) => new()
        {
            Items = items,
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize,
        };
    }
}
