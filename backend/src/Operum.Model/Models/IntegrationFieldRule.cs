using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Operum.Model.Models
{
    /// <summary>
    /// Fills a tracker field the provider has no value for, from conditions on the values it
    /// does send. A rule with no cases always writes its fallback. Projects onto
    /// <c>Operum.Model.Integrations.FieldRule</c>.
    /// </summary>
    public class IntegrationFieldRule
    {
        [Key]
        public string Id { get; set; } = Guid.NewGuid().ToString();

        /// <summary>Written when no case matches; null leaves the field alone.</summary>
        public string? FallbackValue { get; set; }

        public string TargetId { get; set; } = string.Empty;
        [ForeignKey(nameof(TargetId))]
        public virtual IntegrationTarget Target { get; set; } = null!;

        public string FieldId { get; set; } = string.Empty;
        [ForeignKey(nameof(FieldId))]
        public virtual Field Field { get; set; } = null!;

        public virtual List<IntegrationFieldRuleCase> Cases { get; set; } = [];
    }

    public class IntegrationFieldRuleCase
    {
        [Key]
        public string Id { get; set; } = Guid.NewGuid().ToString();
        public int Priority { get; set; }
        public string Value { get; set; } = string.Empty;

        public string RuleId { get; set; } = string.Empty;
        [ForeignKey(nameof(RuleId))]
        public virtual IntegrationFieldRule Rule { get; set; } = null!;

        public virtual List<IntegrationFieldRuleFilter> Filters { get; set; } = [];
    }

    public class IntegrationFieldRuleFilter
    {
        [Key]
        public string Id { get; set; } = Guid.NewGuid().ToString();

        /// <summary>A <c>SourceField.Key</c> from the provider's catalog for the target's resource.</summary>
        public string SourceKey { get; set; } = string.Empty;
        public string Operator { get; set; } = string.Empty;
        public string? Value { get; set; }

        public string CaseId { get; set; } = string.Empty;
        [ForeignKey(nameof(CaseId))]
        public virtual IntegrationFieldRuleCase Case { get; set; } = null!;
    }
}
