namespace Operum.Model.Integrations
{
    /// <param name="FallbackValue">Written when no case matches; null leaves the field alone.</param>
    public sealed record FieldRule(
        string FieldId,
        string? FallbackValue,
        IReadOnlyList<FieldRuleCase> Cases);

    /// <param name="Filters">All must match (AND).</param>
    public sealed record FieldRuleCase(
        int Priority,
        string Value,
        IReadOnlyList<FieldRuleFilter> Filters);

    public sealed record FieldRuleFilter(
        string SourceKey,
        string Operator,
        string? Value);
}
