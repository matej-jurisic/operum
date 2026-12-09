using Operum.Model.Constants.Fields;
using Operum.Model.Integrations;

namespace Operum.Model.Constants.Integrations
{
    /// <summary>
    /// One entry per completed Loom occurrence, keyed on its id. Loom only sends an occurrence
    /// when it is completed and a delete when it stops being done, so later edits to a done
    /// occurrence never reach Operum.
    /// </summary>
    public static class LoomOccurrenceCatalog
    {
        public const string ResourceType = "occurrences";

        public const string IdKey = "id";
        public const string ActivityIdKey = "activity_id";
        public const string TitleKey = "title";
        public const string ActivityKey = "activity";
        public const string LabelKey = "label";
        public const string CategoryKey = "category";
        public const string GoalsKey = "goals";
        public const string TagsKey = "tags";
        public const string StartKey = "start";
        public const string EndKey = "end";
        public const string IsAllDayKey = "is_all_day";
        public const string DurationKey = "duration";
        public const string SubtasksDoneKey = "subtasks_done";
        public const string SubtasksTotalKey = "subtasks_total";
        public const string CompletedAtKey = "completed_at";

        public static readonly IReadOnlyList<SourceField> Fields =
        [
            new(IdKey, DataTypes.String, "Occurrence ID"),
            new(ActivityIdKey, DataTypes.String, "Activity ID"),

            new(TitleKey, DataTypes.String, "Title", "The occurrence's own title, or its activity's."),
            new(ActivityKey, DataTypes.String, "Activity"),
            new(LabelKey, DataTypes.String, "Short label"),
            new(CategoryKey, DataTypes.String, "Category"),
            new(GoalsKey, DataTypes.String, "Goals", "Joined with commas; a list has no field type of its own."),
            new(TagsKey, DataTypes.String, "Tags", "Joined with commas; a list has no field type of its own."),

            new(StartKey, DataTypes.DateTime, "Start"),
            new(EndKey, DataTypes.DateTime, "End"),
            new(IsAllDayKey, DataTypes.Bool, "All day"),
            new(DurationKey, DataTypes.TimeSpan, "Duration", "Empty for all-day and untimed occurrences."),

            new(SubtasksDoneKey, DataTypes.Number, "Subtasks done"),
            new(SubtasksTotalKey, DataTypes.Number, "Subtasks total"),
            new(CompletedAtKey, DataTypes.DateTime, "Completed at"),
        ];
    }
}
