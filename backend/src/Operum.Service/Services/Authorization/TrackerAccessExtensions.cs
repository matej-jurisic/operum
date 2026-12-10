using Operum.Model.Constants;
using Operum.Model.Models;
using Operum.Service.Interfaces;

namespace Operum.Service.Services.Authorization
{
    public static class TrackerAccessExtensions
    {
        public static bool IsAdmin(this ICurrentUserService currentUserService) =>
            currentUserService.GetCurrentUserRoles().Contains(RoleNames.Admin);

        // Templates are managed by every admin, not only the account that owns them.
        public static bool ManagesTracker(this ICurrentUserService currentUserService, Tracker? tracker) =>
            tracker != null &&
            (tracker.OwnerId == currentUserService.GetCurrentUser().Id ||
             (tracker.TrackerTypeId != null && currentUserService.IsAdmin()));

        // Requires ApplicationUserTrackers to be loaded.
        public static bool CanReadTracker(this ICurrentUserService currentUserService, Tracker? tracker)
        {
            if (tracker == null) return false;
            var userId = currentUserService.GetCurrentUser().Id;
            return currentUserService.ManagesTracker(tracker) ||
                   tracker.ApplicationUserTrackers.Any(x => x.ApplicationUserId == userId);
        }

        // Requires ApplicationUserTrackers to be loaded.
        public static bool CanEditTrackerData(this ICurrentUserService currentUserService, Tracker? tracker)
        {
            if (tracker == null) return false;
            var userId = currentUserService.GetCurrentUser().Id;
            return currentUserService.ManagesTracker(tracker) ||
                   tracker.ApplicationUserTrackers.Any(x => x.ApplicationUserId == userId && x.CanEditData);
        }
    }
}
