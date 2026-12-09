namespace Operum.Model.DTOs.Admin
{
    public class AdminDashboardDetailsDto : AdminDashboardDto
    {
        public List<AdminDashboardWidgetDto> Widgets { get; set; } = [];
    }

    public class AdminDashboardWidgetDto
    {
        public string Id { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty;
        public string? Name { get; set; }
        public string? ResultType { get; set; }
        public List<string> Trackers { get; set; } = [];
    }
}
