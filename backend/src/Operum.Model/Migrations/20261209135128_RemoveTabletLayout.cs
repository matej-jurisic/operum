using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Operum.Model.Migrations
{
    /// <inheritdoc />
    public partial class RemoveTabletLayout : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "TabletDisplayMode",
                table: "DashboardItems");

            migrationBuilder.DropColumn(
                name: "TabletH",
                table: "DashboardItems");

            migrationBuilder.DropColumn(
                name: "TabletW",
                table: "DashboardItems");

            migrationBuilder.DropColumn(
                name: "TabletX",
                table: "DashboardItems");

            migrationBuilder.DropColumn(
                name: "TabletY",
                table: "DashboardItems");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "TabletDisplayMode",
                table: "DashboardItems",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "TabletH",
                table: "DashboardItems",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "TabletW",
                table: "DashboardItems",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "TabletX",
                table: "DashboardItems",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "TabletY",
                table: "DashboardItems",
                type: "integer",
                nullable: false,
                defaultValue: 0);
        }
    }
}
