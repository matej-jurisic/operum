using Operum.Model.Enums;
using System.ComponentModel.DataAnnotations;

namespace Operum.Model.DTOs.Dashboard.Requests
{
    public class UpdateDashboardDto
    {
        [Required]
        public string Name { get; set; } = string.Empty;
        public string? Color { get; set; }
        public string? Icon { get; set; }
        public bool FreeLayout { get; set; }
        public DashboardWidth Width { get; set; }
    }
}
