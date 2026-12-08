using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Operum.Model.Migrations
{
    /// <inheritdoc />
    public partial class AddDashboardLayoutVariants : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "FreeLayout",
                table: "Dashboards",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<int>(
                name: "Width",
                table: "Dashboards",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<bool>(
                name: "AutoHeight",
                table: "DashboardItems",
                type: "boolean",
                nullable: false,
                defaultValue: false);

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

            // Seeds the tablet layout from desktop at half the columns. The tablet grid is flat,
            // so a TabsContainer child's panel-relative Y is moved onto the board.
            migrationBuilder.Sql(@"
UPDATE ""DashboardItems"" SET
    ""TabletDisplayMode"" = ""DisplayMode"",
    ""TabletY"" = ""Y"",
    ""TabletH"" = ""H"",
    ""TabletW"" = CASE WHEN ""W"" = 0 THEN 0 WHEN (""W"" + 1) / 2 < 2 THEN 2 ELSE (""W"" + 1) / 2 END;

UPDATE ""DashboardItems"" SET
    ""TabletX"" = CASE WHEN ""X"" / 2 + ""TabletW"" > 12 THEN 12 - ""TabletW"" ELSE ""X"" / 2 END;

UPDATE ""DashboardItems"" SET
    ""TabletY"" = ""Y"" + (SELECT p.""Y"" FROM ""DashboardItems"" p WHERE p.""Id"" = ""DashboardItems"".""ParentItemId"")
WHERE ""ParentItemId"" IN (SELECT ""Id"" FROM ""DashboardItems"" WHERE ""Type"" = 'tabsContainer');
");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "FreeLayout",
                table: "Dashboards");

            migrationBuilder.DropColumn(
                name: "Width",
                table: "Dashboards");

            migrationBuilder.DropColumn(
                name: "AutoHeight",
                table: "DashboardItems");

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
    }
}
