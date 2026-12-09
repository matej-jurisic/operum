import { FieldRuleDto } from "../types/IntegrationDto";

/** Whether every part of a rule is filled in enough for the server to accept it. */
export function isRuleComplete(rule: FieldRuleDto): boolean {
    if (!rule.fieldId) return false;
    if (rule.cases.length === 0 && !rule.fallbackValue) return false;
    return rule.cases.every(
        (c) =>
            c.value !== "" &&
            c.filters.length > 0 &&
            c.filters.every((f) => f.sourceKey && f.operator),
    );
}
