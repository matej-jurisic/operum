using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Operum.Model.Migrations
{
    /// <inheritdoc />
    public partial class AddIntegrationFieldRules : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "IntegrationFieldRules",
                columns: table => new
                {
                    Id = table.Column<string>(type: "text", nullable: false),
                    FallbackValue = table.Column<string>(type: "text", nullable: true),
                    TargetId = table.Column<string>(type: "text", nullable: false),
                    FieldId = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_IntegrationFieldRules", x => x.Id);
                    table.ForeignKey(
                        name: "FK_IntegrationFieldRules_Fields_FieldId",
                        column: x => x.FieldId,
                        principalTable: "Fields",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_IntegrationFieldRules_IntegrationTargets_TargetId",
                        column: x => x.TargetId,
                        principalTable: "IntegrationTargets",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "IntegrationFieldRuleCases",
                columns: table => new
                {
                    Id = table.Column<string>(type: "text", nullable: false),
                    Priority = table.Column<int>(type: "integer", nullable: false),
                    Value = table.Column<string>(type: "text", nullable: false),
                    RuleId = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_IntegrationFieldRuleCases", x => x.Id);
                    table.ForeignKey(
                        name: "FK_IntegrationFieldRuleCases_IntegrationFieldRules_RuleId",
                        column: x => x.RuleId,
                        principalTable: "IntegrationFieldRules",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "IntegrationFieldRuleFilters",
                columns: table => new
                {
                    Id = table.Column<string>(type: "text", nullable: false),
                    SourceKey = table.Column<string>(type: "text", nullable: false),
                    Operator = table.Column<string>(type: "text", nullable: false),
                    Value = table.Column<string>(type: "text", nullable: true),
                    CaseId = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_IntegrationFieldRuleFilters", x => x.Id);
                    table.ForeignKey(
                        name: "FK_IntegrationFieldRuleFilters_IntegrationFieldRuleCases_CaseId",
                        column: x => x.CaseId,
                        principalTable: "IntegrationFieldRuleCases",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_IntegrationFieldRuleCases_RuleId",
                table: "IntegrationFieldRuleCases",
                column: "RuleId");

            migrationBuilder.CreateIndex(
                name: "IX_IntegrationFieldRuleFilters_CaseId",
                table: "IntegrationFieldRuleFilters",
                column: "CaseId");

            migrationBuilder.CreateIndex(
                name: "IX_IntegrationFieldRules_FieldId",
                table: "IntegrationFieldRules",
                column: "FieldId");

            migrationBuilder.CreateIndex(
                name: "IX_IntegrationFieldRules_TargetId_FieldId",
                table: "IntegrationFieldRules",
                columns: new[] { "TargetId", "FieldId" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "IntegrationFieldRuleFilters");

            migrationBuilder.DropTable(
                name: "IntegrationFieldRuleCases");

            migrationBuilder.DropTable(
                name: "IntegrationFieldRules");
        }
    }
}
