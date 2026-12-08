using Operum.Model.Enums;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Operum.Model.Models
{
    public class Dashboard : IDashboardAppearance
    {
        [Key]
        public string Id { get; set; } = Guid.NewGuid().ToString();
        public string Name { get; set; } = string.Empty;
        public string? Color { get; set; }
        public string? Icon { get; set; }

        // Widgets stay where they are dropped instead of floating up to close gaps.
        public bool FreeLayout { get; set; }

        public DashboardWidth Width { get; set; }

        public DashboardColorScheme ColorScheme { get; set; }
        public DashboardCardStyle CardStyle { get; set; }
        public DashboardRadius Radius { get; set; }
        public DashboardDensity Density { get; set; }
        public DashboardFont Font { get; set; }
        public DashboardBackground Background { get; set; }

        /// Position in the user's dashboard list / sidebar. Lower comes first.
        public int Order { get; set; }

        public string UserId { get; set; } = string.Empty;
        [ForeignKey(nameof(UserId))]
        public virtual User User { get; set; } = null!;

        public virtual List<DashboardItem> Items { get; set; } = [];
    }
}
