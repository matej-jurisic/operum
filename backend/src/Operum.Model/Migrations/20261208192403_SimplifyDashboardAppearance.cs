using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Operum.Model.Migrations
{
    /// <inheritdoc />
    public partial class SimplifyDashboardAppearance : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Background 3 was Glow, removed; 0 is Dots.
            migrationBuilder.Sql("UPDATE \"Dashboards\" SET \"Background\" = 0 WHERE \"Background\" = 3;");

            migrationBuilder.DropColumn(
                name: "ColorScheme",
                table: "Dashboards");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "ColorScheme",
                table: "Dashboards",
                type: "integer",
                nullable: false,
                defaultValue: 0);
        }
    }
}
