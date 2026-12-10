using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Operum.Model;
using Operum.Model.Constants;
using Operum.Model.Constants.Fields;
using Operum.Model.DTOs.Queries;
using Operum.Model.Enums;
using Operum.Model.Models;
using Operum.Service.Domain.Queries;

namespace Operum.API.Seed
{
    // Seeds public templates owned by the admin user. A template is matched by name, so one
    // that already exists (or was deliberately renamed by an admin) is never touched again.
    public static class TemplateTrackerSeeder
    {
        private record FieldSpec(
            string Name,
            string Type,
            bool Required = false,
            string[]? Options = null,
            string? Formula = null,
            string? DefaultValue = null,
            string? Description = null,
            (string Field, string Operator, string Value)? VisibleWhen = null);

        private record ConstantSpec(
            string Name,
            string Type,
            string Value,
            (string Value, string Field, string Operator, string FilterValue)[]? Conditions = null);

        private record ClauseSpec(string Field, string Kind, string? Operator = null, string? Value = null, bool Descending = false);

        private record ViewSpec(string Name, ClauseSpec[] Clauses);

        private record TemplateSpec(
            string Name,
            string Description,
            string Color,
            string Icon,
            FieldSpec[] Fields,
            ViewSpec[] Views,
            ConstantSpec[]? Constants = null);

        private static ClauseSpec Filter(string field, string op, string value) => new(field, QueryKinds.Filter, op, value);
        private static ClauseSpec Sort(string field, bool descending = true) => new(field, QueryKinds.Sort, Descending: descending);

        private static readonly TemplateSpec[] Templates =
        [
            new("Expense log", "Track where your money goes.", "green", "TbReceipt",
                [
                    new("Date", DataTypes.Date, Required: true, DefaultValue: DynamicDateTokens.Today),
                    new("Amount", DataTypes.Number, Required: true),
                    new("Category", DataTypes.String, Required: true,
                        Options: ["Groceries", "Rent", "Utilities", "Transport", "Dining", "Entertainment", "Health", "Other"]),
                    new("Merchant", DataTypes.String),
                    new("Recurring", DataTypes.Bool),
                ],
                [
                    new("All expenses", [Sort("Date")]),
                    new("This month", [Filter("Date", OperatorTypes.GreaterThanOrEqual, DynamicDateTokens.StartOfMonth), Sort("Date")]),
                    new("By category", [Sort("Category", descending: false), Sort("Date")]),
                    new("Recurring", [Filter("Recurring", OperatorTypes.EqualsOperator, "true"), Sort("Amount")]),
                ]),

            new("Workout log", "Log sets, reps and weight per exercise.", "orange", "TbBarbell",
                [
                    new("Date", DataTypes.Date, Required: true, DefaultValue: DynamicDateTokens.Today),
                    new("Exercise", DataTypes.String, Required: true),
                    new("Sets", DataTypes.Number, Required: true),
                    new("Reps", DataTypes.Number, Required: true),
                    new("Weight", DataTypes.Number),
                    new("Volume", DataTypes.Number, Formula: "{Sets} * {Reps} * {Weight}"),
                ],
                [
                    new("All workouts", [Sort("Date")]),
                    new("Last 30 days", [Filter("Date", OperatorTypes.GreaterThanOrEqual, $"{DynamicDateTokens.LastNDays}:30"), Sort("Date")]),
                    new("Heaviest", [Sort("Weight")]),
                ]),

            new("Habit tracker", "Check off daily habits.", "violet", "TbCheckbox",
                [
                    new("Date", DataTypes.Date, Required: true, DefaultValue: DynamicDateTokens.Today),
                    new("Habit", DataTypes.String, Required: true,
                        Options: ["Exercise", "Read", "Meditate", "Drink water", "Sleep 8h"]),
                    new("Done", DataTypes.Bool, DefaultValue: "true"),
                    new("Notes", DataTypes.String),
                ],
                [
                    new("All", [Sort("Date")]),
                    new("Last 7 days", [Filter("Date", OperatorTypes.GreaterThanOrEqual, $"{DynamicDateTokens.LastNDays}:7"), Sort("Date")]),
                    new("Missed", [Filter("Done", OperatorTypes.EqualsOperator, "false"), Sort("Date")]),
                ]),

            new("Time tracking", "Log time spent per project and what it earns.", "blue", "TbClock",
                [
                    new("Project", DataTypes.String, Required: true),
                    new("Start", DataTypes.DateTime, Required: true, DefaultValue: DynamicDateTokens.Now),
                    new("End", DataTypes.DateTime, Required: true, DefaultValue: DynamicDateTokens.Now),
                    new("Duration", DataTypes.TimeSpan, Formula: "{End} - {Start}"),
                    new("Billable", DataTypes.Bool, DefaultValue: "true"),
                    new("Earnings", DataTypes.Number, Formula: "({End} - {Start}) / 3600 * {Hourly rate} * {Billable}",
                        Description: "Set the hourly rate in the tracker's constants."),
                    new("Notes", DataTypes.String),
                ],
                [
                    new("All sessions", [Sort("Start")]),
                    new("This week", [Filter("Start", OperatorTypes.GreaterThanOrEqual, DynamicDateTokens.StartOfWeek), Sort("Start")]),
                    new("Billable", [Filter("Billable", OperatorTypes.EqualsOperator, "true"), Sort("Start")]),
                ],
                [
                    new("Hourly rate", DataTypes.Number, "50"),
                ]),

            new("Reading list", "Books to read, in progress and finished.", "indigo", "TbBook",
                [
                    new("Title", DataTypes.String, Required: true),
                    new("Author", DataTypes.String),
                    new("Status", DataTypes.String, Required: true, DefaultValue: "To read",
                        Options: ["To read", "Reading", "Finished", "Abandoned"]),
                    new("Started", DataTypes.Date),
                    new("Finished", DataTypes.Date),
                    new("Rating", DataTypes.Number, VisibleWhen: ("Status", OperatorTypes.EqualsOperator, "Finished")),
                ],
                [
                    new("All books", [Sort("Title", descending: false)]),
                    new("To read", [Filter("Status", OperatorTypes.EqualsOperator, "To read"), Sort("Title", descending: false)]),
                    new("Reading", [Filter("Status", OperatorTypes.EqualsOperator, "Reading"), Sort("Started")]),
                    new("Finished", [Filter("Status", OperatorTypes.EqualsOperator, "Finished"), Sort("Finished")]),
                ]),

            new("Subscriptions", "Recurring services and what they cost per month.", "red", "TbWallet",
                [
                    new("Service", DataTypes.String, Required: true),
                    new("Cost", DataTypes.Number, Required: true),
                    new("Billing cycle", DataTypes.String, Required: true, DefaultValue: "Monthly",
                        Options: ["Monthly", "Yearly"]),
                    new("Next renewal", DataTypes.Date),
                    new("Monthly cost", DataTypes.Number, Formula: "{Cost} / {Months per cycle}"),
                    new("Active", DataTypes.Bool, DefaultValue: "true"),
                ],
                [
                    new("Active", [Filter("Active", OperatorTypes.EqualsOperator, "true"), Sort("Monthly cost")]),
                    new("Renewing this month", [
                        Filter("Next renewal", OperatorTypes.GreaterThanOrEqual, DynamicDateTokens.Today),
                        Filter("Next renewal", OperatorTypes.LessThanOrEqual, DynamicDateTokens.EndOfMonth),
                        Sort("Next renewal", descending: false)]),
                    new("All", [Sort("Service", descending: false)]),
                ],
                [
                    new("Months per cycle", DataTypes.Number, "1", [("12", "Billing cycle", OperatorTypes.EqualsOperator, "Yearly")]),
                ]),

            new("Plant care", "Keep track of when each plant was last watered.", "teal", "TbSun",
                [
                    new("Plant", DataTypes.String, Required: true),
                    new("Location", DataTypes.String),
                    new("Last watered", DataTypes.Date, DefaultValue: DynamicDateTokens.Today),
                    new("Water every (days)", DataTypes.Number),
                    new("Notes", DataTypes.String),
                ],
                [
                    new("All plants", [Sort("Plant", descending: false)]),
                    new("Not watered this week", [
                        Filter("Last watered", OperatorTypes.LessThan, $"{DynamicDateTokens.LastNDays}:7"),
                        Sort("Last watered", descending: false)]),
                ]),

            new("Job applications", "Follow each application from submission to outcome.", "cyan", "TbBriefcase",
                [
                    new("Company", DataTypes.String, Required: true),
                    new("Role", DataTypes.String, Required: true),
                    new("Applied", DataTypes.Date, DefaultValue: DynamicDateTokens.Today),
                    new("Status", DataTypes.String, Required: true, DefaultValue: "Applied",
                        Options: ["Applied", "Interview", "Offer", "Rejected", "Withdrawn"]),
                    new("Salary", DataTypes.Number),
                    new("Link", DataTypes.String),
                    new("Notes", DataTypes.String),
                ],
                [
                    new("All", [Sort("Applied")]),
                    new("Interviewing", [Filter("Status", OperatorTypes.EqualsOperator, "Interview"), Sort("Applied")]),
                    new("Offers", [Filter("Status", OperatorTypes.EqualsOperator, "Offer"), Sort("Salary")]),
                    new("Pipeline", [Sort("Status", descending: false), Sort("Applied")]),
                ]),
        ];

        public static async Task SeedAsync(OperumContext db)
        {
            var admin = await db.Users.FirstOrDefaultAsync(x => x.NormalizedUserName == DefaultUsers.AdminUserData.UserName.ToUpperInvariant());
            if (admin == null)
                return;

            var existingNames = await db.Trackers
                .Where(x => x.OwnerId == admin.Id && x.TrackerTypeId != null)
                .Select(x => x.Name)
                .ToListAsync();

            foreach (var spec in Templates.Where(t => !existingNames.Contains(t.Name)))
            {
                await CreateTemplate(db, admin.Id, spec);
            }
        }

        private static async Task CreateTemplate(OperumContext db, string ownerId, TemplateSpec spec)
        {
            await using var transaction = await db.Database.BeginTransactionAsync();

            var tracker = new Tracker
            {
                Name = spec.Name,
                Description = spec.Description,
                Color = spec.Color,
                Icon = spec.Icon,
                TrackerTypeId = (int)PublicityEnum.Public,
                OwnerId = ownerId,
            };
            db.Trackers.Add(tracker);

            var fields = spec.Fields.Select((f, i) => new Field
            {
                Name = f.Name,
                Description = f.Description,
                Type = f.Type,
                Required = f.Required,
                Order = i,
                SelectOptions = f.Options != null ? JsonSerializer.Serialize(f.Options) : null,
                IsCalculated = f.Formula != null,
                Formula = f.Formula,
                DefaultValue = f.DefaultValue,
                TrackerId = tracker.Id,
            }).ToDictionary(f => f.Name);
            db.Fields.AddRange(fields.Values);

            foreach (var c in spec.Constants ?? [])
            {
                var constant = new TrackerConstant { Name = c.Name, Type = c.Type, Value = c.Value, TrackerId = tracker.Id };
                db.TrackerConstants.Add(constant);

                var priority = 1;
                foreach (var condition in c.Conditions ?? [])
                {
                    var value = new TrackerConstantValue { TrackerConstantId = constant.Id, Priority = priority++, Value = condition.Value };
                    db.TrackerConstantValues.Add(value);
                    db.TrackerConstantValueFilters.Add(new TrackerConstantValueFilter
                    {
                        TrackerConstantValueId = value.Id,
                        FieldId = fields[condition.Field].Id,
                        Operator = condition.Operator,
                        Value = condition.FilterValue,
                    });
                }
            }

            await db.SaveChangesAsync();

            foreach (var f in spec.Fields.Where(f => f.VisibleWhen != null))
            {
                var (field, op, value) = f.VisibleWhen!.Value;
                fields[f.Name].VisibilityFieldId = fields[field].Id;
                fields[f.Name].VisibilityOperator = op;
                fields[f.Name].VisibilityValue = value;
            }

            var views = new List<View>();
            for (var i = 0; i < spec.Views.Length; i++)
            {
                var viewSpec = spec.Views[i];
                var view = new View { Name = viewSpec.Name, Order = i + 1, TrackerId = tracker.Id };
                db.Views.Add(view);
                views.Add(view);

                for (var j = 0; j < viewSpec.Clauses.Length; j++)
                {
                    var clause = viewSpec.Clauses[j];
                    var field = fields[clause.Field];
                    var query = await QueryPool.GetOrCreate(db, ownerId, new ClauseDto
                    {
                        Kind = clause.Kind,
                        DataType = field.Type,
                        Operator = clause.Operator,
                        Value = clause.Value,
                        Descending = clause.Descending,
                    });
                    db.ViewQueries.Add(new ViewQuery { ViewId = view.Id, QueryId = query.Id, FieldId = field.Id, Order = j });
                }
            }

            await db.SaveChangesAsync();

            tracker.DefaultViewId = views[0].Id;
            await db.SaveChangesAsync();

            await transaction.CommitAsync();
        }
    }
}
