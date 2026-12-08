using Operum.Model.Enums;
using Operum.Model.Models;

namespace Operum.Model.DTOs.Dashboard
{
    public class DashboardDto : IDashboardAppearance
    {
        public string Id { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string? Color { get; set; }
        public string? Icon { get; set; }
        public bool FreeLayout { get; set; }
        public DashboardWidth Width { get; set; }
        public DashboardColorScheme ColorScheme { get; set; }
        public DashboardCardStyle CardStyle { get; set; }
        public DashboardRadius Radius { get; set; }
        public DashboardDensity Density { get; set; }
        public DashboardFont Font { get; set; }
        public DashboardBackground Background { get; set; }
        public List<DashboardItemDto> Items { get; set; } = [];
    }
}
