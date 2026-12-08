using Operum.Model.Enums;

namespace Operum.Model.Models
{
    public interface IDashboardAppearance
    {
        DashboardColorScheme ColorScheme { get; set; }
        DashboardCardStyle CardStyle { get; set; }
        DashboardRadius Radius { get; set; }
        DashboardDensity Density { get; set; }
        DashboardFont Font { get; set; }
        DashboardBackground Background { get; set; }
    }

    public static class DashboardAppearance
    {
        public static bool IsValid(IDashboardAppearance a) =>
            Enum.IsDefined(a.ColorScheme)
            && Enum.IsDefined(a.CardStyle)
            && Enum.IsDefined(a.Radius)
            && Enum.IsDefined(a.Density)
            && Enum.IsDefined(a.Font)
            && Enum.IsDefined(a.Background);

        public static void CopyTo(this IDashboardAppearance from, IDashboardAppearance to)
        {
            to.ColorScheme = from.ColorScheme;
            to.CardStyle = from.CardStyle;
            to.Radius = from.Radius;
            to.Density = from.Density;
            to.Font = from.Font;
            to.Background = from.Background;
        }
    }
}
