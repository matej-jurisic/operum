namespace Operum.Model.DTOs.Admin
{
    public class AdminTrackerDetailsDto : AdminTrackerDto
    {
        public int EntriesLast30Days { get; set; }
        public List<AdminTrackerFieldDto> Fields { get; set; } = [];
        public List<AdminTrackerCollaboratorDto> Collaborators { get; set; } = [];
    }

    public class AdminTrackerFieldDto
    {
        public string Id { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty;
        public bool Required { get; set; }
        public bool IsCalculated { get; set; }
    }

    public class AdminTrackerCollaboratorDto
    {
        public string UserId { get; set; } = string.Empty;
        public string? UserName { get; set; }
        public bool CanEditData { get; set; }
        public bool CanEditSchema { get; set; }
    }
}
