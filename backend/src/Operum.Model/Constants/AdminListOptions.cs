namespace Operum.Model.Constants
{
    public static class AdminListOptions
    {
        public const int MaxPageSize = 100;
        public const int InactiveDays = 30;

        public static class UserFilters
        {
            public const string Unconfirmed = "unconfirmed";
            public const string Admins = "admins";
            public const string Inactive = "inactive";
        }

        public static class UserSorts
        {
            public const string Name = "name";
            public const string Newest = "newest";
            public const string LastSeen = "lastSeen";
            public const string Entries = "entries";
        }

        public static class TrackerListFilters
        {
            public const string Empty = "empty";
            public const string Inactive = "inactive";
        }

        public static class TrackerListSorts
        {
            public const string Name = "name";
            public const string Owner = "owner";
            public const string Entries = "entries";
            public const string Updated = "updated";
        }
    
        public static class DashboardListSorts
        {
            public const string Name = "name";
            public const string Owner = "owner";
            public const string Widgets = "widgets";
        }
    }
}
