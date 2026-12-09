using Operum.Model.Extensions;
using Operum.Model.Integrations;
using Operum.Model.Models;
using Operum.Service.Domain.Constants;

namespace Operum.Service.Domain.Integrations
{
    // Conditions test the record's source values, typed by the provider's catalog, with the same
    // operators and matching as tracker constants.
    public sealed class FieldRuleEvaluator
    {
        private readonly IReadOnlyList<FieldRule> _rules;
        private readonly Dictionary<string, Field> _sourceFieldsByKey;
        private readonly TimeZoneInfo _timeZone;

        public FieldRuleEvaluator(IReadOnlyList<FieldRule> rules, IReadOnlyList<SourceField> catalog, TimeZoneInfo timeZone)
        {
            _rules = [.. rules.Select(r => r with { Cases = [.. r.Cases.OrderBy(c => c.Priority)] })];
            _sourceFieldsByKey = catalog.ToDictionary(
                f => f.Key,
                f => new Field { Id = f.Key, Name = f.Label, Type = f.Type },
                StringComparer.OrdinalIgnoreCase);
            _timeZone = timeZone;
        }

        public static FieldRuleEvaluator For(
            IEnumerable<IntegrationFieldRule> rules,
            IReadOnlyList<SourceField> catalog,
            TimeZoneInfo timeZone) =>
            new([.. rules.Select(r => new FieldRule(
                    r.FieldId,
                    r.FallbackValue,
                    [.. r.Cases.Select(c => new FieldRuleCase(
                        c.Priority,
                        c.Value,
                        [.. c.Filters.Select(f => new FieldRuleFilter(f.SourceKey, f.Operator, f.Value))]))]))],
                catalog,
                timeZone);

        public void Apply(SourceRecord record, Dictionary<string, string?> valuesByFieldId)
        {
            if (_rules.Count == 0)
                return;

            var sourceValues = new Dictionary<string, FieldValue>(StringComparer.OrdinalIgnoreCase);
            foreach (var (key, raw) in record.ValuesBySourceKey)
            {
                if (!_sourceFieldsByKey.TryGetValue(key, out var field))
                    continue;

                var fieldValue = new FieldValue { FieldId = key };
                if (fieldValue.SetFieldValue(field, raw))
                    sourceValues[key] = fieldValue;
            }

            foreach (var rule in _rules)
            {
                var match = rule.Cases.FirstOrDefault(c => EntryFilterMatcher.Matches(
                    c.Filters.Select(f => (f.SourceKey, f.Operator, f.Value)),
                    sourceValues,
                    _sourceFieldsByKey,
                    _timeZone));

                var value = match?.Value ?? rule.FallbackValue;
                if (value != null)
                    valuesByFieldId[rule.FieldId] = value;
            }
        }
    }
}
