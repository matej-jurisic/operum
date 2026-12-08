using Operum.Model.Constants;
using Operum.Model.Enums;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Operum.Model.Models
{
    public class DashboardItem
    {
        [Key]
        public string Id { get; set; } = Guid.NewGuid().ToString();

        // Reading order of the board (top-left to bottom-right), derived from the grid
        // placement whenever the layout is saved.
        public int Order { get; set; }

        public string Type { get; set; } = DashboardWidgetTypes.Analytic;

        // Null for Analytic; for Entries, the column list and view (EntriesWidgetConfigDto).
        public string? Config { get; set; }

        // In DashboardGrid.Columns columns. A zero width means the item predates layouts and
        // the client places it itself -- also true, permanently, of a Container: it owns no
        // placement of its own (X=Y=W=H=0), just a ParentItemId tag on its members, who carry
        // ordinary board-relative coordinates like any other top-level item. A TabsContainer is
        // still a real positioned tile whose children's X/Y are relative to ITS origin, not the
        // board's -- the one place left where that distinction matters.
        public int X { get; set; }
        public int Y { get; set; }
        public int W { get; set; }
        public int H { get; set; }

        // In DashboardGrid.MobileColumns columns; kept apart from the desktop placement so
        // arranging on one doesn't overwrite the other.
        public int MobileX { get; set; }
        public int MobileY { get; set; }
        public int MobileW { get; set; }
        public int MobileH { get; set; }

        // In DashboardGrid.TabletColumns columns. Like the mobile grid it is flat: always
        // board-relative, even for a TabsContainer child.
        public int TabletX { get; set; }
        public int TabletY { get; set; }
        public int TabletW { get; set; }
        public int TabletH { get; set; }

        // Hidden means the item is not on that layout. Expandable is Analytic/Entries only.
        public DashboardItemDisplayMode DisplayMode { get; set; }
        public DashboardItemDisplayMode TabletDisplayMode { get; set; }
        public DashboardItemDisplayMode MobileDisplayMode { get; set; }

        // Line chart widgets only; ignored by every other widget type.
        public bool YAxisFromZero { get; set; } = true;

        // Goal widgets only: ordered JSON list of GoalConditionalTargetDto. Board-scoped
        // (names this board's pooled query ids). Null or "[]" means the default always applies.
        public string? GoalConditionalTargets { get; set; }

        // Mantine color name; null means no override. Placement-scoped like YAxisFromZero.
        // Ignored for a combined (multi-source) widget.
        public string? Color { get; set; }

        // Single-source SingleValue/Goal placements only.
        public bool ShowTrend { get; set; } = true;

        // Calendar placements only; a CalendarStartMonths value, null for automatic.
        public string? CalendarStartMonth { get; set; }

        // Analytic/Entries placements only.
        public DashboardItemSurface Surface { get; set; }

        // Filter/QuickAdd only: shown in the board's toolbar instead of on either grid.
        public bool Pinned { get; set; }

        // Container only: draws dividers between members inside the group's shape.
        public bool Dividers { get; set; }

        // Note/Entries only: the client grows the cell to fit the content instead of using H.
        public bool AutoHeight { get; set; }

        public string DashboardId { get; set; } = string.Empty;
        [ForeignKey(nameof(DashboardId))]
        public virtual Dashboard Dashboard { get; set; } = null!;

        // Only one level deep. On container delete, children are reparented to the board
        // (ParentItemId nulled) rather than deleted -- see DashboardService.RemoveDashboardItem
        // and the SetNull behavior in OperumContext.
        public string? ParentItemId { get; set; }
        [ForeignKey(nameof(ParentItemId))]
        public virtual DashboardItem? ParentItem { get; set; }
        public virtual List<DashboardItem> Children { get; set; } = [];

        // Names a tab id in the parent's Config (TabsContainerConfigDto.Tabs), not a row, so
        // there is no FK. Deleting a tab repoints its children to the first surviving tab.
        public string? ParentTabId { get; set; }

        // Deleting the Widget takes every placement of it with it (see OperumContext).
        public string? WidgetId { get; set; }
        [ForeignKey(nameof(WidgetId))]
        public virtual Widget? Widget { get; set; }

        public string? EntriesWidgetId { get; set; }
        [ForeignKey(nameof(EntriesWidgetId))]
        public virtual EntriesWidget? EntriesWidget { get; set; }

        public virtual List<DashboardItemSource> Sources { get; set; } = [];
    }
}
