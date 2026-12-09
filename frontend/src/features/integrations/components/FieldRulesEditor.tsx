import {
    ActionIcon,
    Button,
    Group,
    Paper,
    Select,
    Stack,
    Text,
    Tooltip,
} from "@mantine/core";
import { FiPlus } from "react-icons/fi";
import { MdDelete } from "react-icons/md";
import { FieldTypes } from "../../../shared/constants/DataTypes";
import { operatorsForFieldType } from "../../../shared/constants/DataTypesForSelect";
import { ConstantValueInput } from "../../constants/components/ConstantFormDialog";
import { FieldDto } from "../../fields/types/FieldDto";
import {
    FieldRuleCaseDto,
    FieldRuleDto,
    FieldRuleFilterDto,
    SourceFieldDto,
} from "../types/IntegrationDto";

const MAX_CASES = 6;
const MAX_FILTERS = 6;

// Dates and references have no compact value input here.
const SETTABLE_TYPES: string[] = [
    FieldTypes.String,
    FieldTypes.Number,
    FieldTypes.Bool,
    FieldTypes.TimeSpan,
];

const emptyFilter = (): FieldRuleFilterDto => ({
    sourceKey: "",
    operator: "",
    value: "",
});

interface FieldRulesEditorProps {
    providerName: string;
    rules: FieldRuleDto[];
    onChange: (rules: FieldRuleDto[]) => void;
    sourceFields: SourceFieldDto[];
    writableFields: FieldDto[];
    /** Fields already fed by a mapping. */
    mappedFieldIds: Set<string>;
}

export default function FieldRulesEditor({
    providerName,
    rules,
    onChange,
    sourceFields,
    writableFields,
    mappedFieldIds,
}: FieldRulesEditorProps) {
    const settableFields = writableFields.filter((f) =>
        SETTABLE_TYPES.includes(f.type),
    );
    const conditionSources = sourceFields.filter((s) =>
        SETTABLE_TYPES.includes(s.type),
    );
    const sourceOptions = conditionSources.map((s) => ({
        value: s.key,
        label: s.label,
    }));

    const usedFieldIds = new Set([
        ...mappedFieldIds,
        ...rules.map((r) => r.fieldId),
    ]);
    const canAdd = settableFields.some((f) => !usedFieldIds.has(f.id));

    const setRule = (ri: number, patch: Partial<FieldRuleDto>) =>
        onChange(rules.map((r, i) => (i === ri ? { ...r, ...patch } : r)));

    // Priority follows display order.
    const setCases = (ri: number, cases: FieldRuleCaseDto[]) =>
        setRule(ri, {
            cases: cases.map((c, i) => ({ ...c, priority: i + 1 })),
        });

    const setCase = (ri: number, ci: number, patch: Partial<FieldRuleCaseDto>) =>
        setCases(
            ri,
            rules[ri].cases.map((c, i) => (i === ci ? { ...c, ...patch } : c)),
        );

    const setFilter = (
        ri: number,
        ci: number,
        fi: number,
        patch: Partial<FieldRuleFilterDto>,
    ) =>
        setCase(ri, ci, {
            filters: rules[ri].cases[ci].filters.map((f, j) =>
                j === fi ? { ...f, ...patch } : f,
            ),
        });

    const removeFilter = (ri: number, ci: number, fi: number) => {
        const filters = rules[ri].cases[ci].filters.filter((_, j) => j !== fi);
        if (filters.length === 0) {
            setCases(
                ri,
                rules[ri].cases.filter((_, i) => i !== ci),
            );
        } else {
            setCase(ri, ci, { filters });
        }
    };

    return (
        <Stack gap="xs">
            <Group justify="space-between" align="center" wrap="nowrap">
                <Text fw={500} size="sm">
                    Set values
                </Text>
                <Button
                    variant="subtle"
                    size="xs"
                    leftSection={<FiPlus size={14} />}
                    disabled={!canAdd}
                    onClick={() =>
                        onChange([
                            ...rules,
                            { fieldId: "", fallbackValue: "", cases: [] },
                        ])
                    }
                >
                    Add field
                </Button>
            </Group>

            <Text size="xs" c="dimmed">
                Fill fields {providerName} doesn't send. Conditions are checked
                top to bottom and the first match wins.
            </Text>

            {rules.map((rule, ri) => {
                const field = settableFields.find((f) => f.id === rule.fieldId);
                const fieldOptions = settableFields
                    .filter(
                        (f) => f.id === rule.fieldId || !usedFieldIds.has(f.id),
                    )
                    .map((f) => ({
                        value: f.id,
                        label: f.required ? `${f.name} (required)` : f.name,
                    }));
                const selectOnlyProps =
                    field?.type === FieldTypes.Bool
                        ? { clearable: true, allowDeselect: true }
                        : {};

                return (
                    <Paper key={ri} withBorder radius="sm" p="sm">
                        <Stack gap="sm">
                            <Group gap="xs" align="flex-end" wrap="nowrap">
                                <Select
                                    flex={1}
                                    size="xs"
                                    label="Tracker field"
                                    placeholder="Select a field"
                                    data={fieldOptions}
                                    value={rule.fieldId || null}
                                    onChange={(value) =>
                                        setRule(ri, {
                                            fieldId: value ?? "",
                                            // Values typed for the old field may not fit the new one.
                                            fallbackValue: "",
                                            cases: rule.cases.map((c) => ({
                                                ...c,
                                                value: "",
                                            })),
                                        })
                                    }
                                    searchable
                                    allowDeselect={false}
                                />
                                <Tooltip label="Remove" withArrow>
                                    <ActionIcon
                                        variant="outline"
                                        color="red"
                                        size="md"
                                        onClick={() =>
                                            onChange(
                                                rules.filter((_, i) => i !== ri),
                                            )
                                        }
                                        aria-label="Remove field"
                                    >
                                        <MdDelete size={16} />
                                    </ActionIcon>
                                </Tooltip>
                            </Group>

                            {field &&
                                rule.cases.map((ruleCase, ci) => (
                                    <Paper
                                        key={ci}
                                        withBorder
                                        radius="sm"
                                        p="xs"
                                    >
                                        <Stack gap="xs">
                                            {ruleCase.filters.map((filter, fi) => {
                                                const source =
                                                    conditionSources.find(
                                                        (s) =>
                                                            s.key ===
                                                            filter.sourceKey,
                                                    );
                                                return (
                                                    <Group
                                                        key={fi}
                                                        gap="xs"
                                                        align="center"
                                                        wrap="wrap"
                                                    >
                                                        <Text
                                                            size="xs"
                                                            c="dimmed"
                                                            w={32}
                                                        >
                                                            {fi === 0
                                                                ? "When"
                                                                : "and"}
                                                        </Text>
                                                        <Select
                                                            flex={1}
                                                            miw={120}
                                                            size="xs"
                                                            placeholder={`${providerName} value`}
                                                            data={sourceOptions}
                                                            value={
                                                                filter.sourceKey ||
                                                                null
                                                            }
                                                            onChange={(value) =>
                                                                setFilter(
                                                                    ri,
                                                                    ci,
                                                                    fi,
                                                                    {
                                                                        sourceKey:
                                                                            value ??
                                                                            "",
                                                                        operator:
                                                                            "",
                                                                        value: "",
                                                                    },
                                                                )
                                                            }
                                                            allowDeselect={false}
                                                        />
                                                        <Select
                                                            w={130}
                                                            size="xs"
                                                            placeholder="Operator"
                                                            data={operatorsForFieldType(
                                                                source?.type,
                                                            )}
                                                            value={
                                                                filter.operator ||
                                                                null
                                                            }
                                                            onChange={(value) =>
                                                                setFilter(
                                                                    ri,
                                                                    ci,
                                                                    fi,
                                                                    {
                                                                        operator:
                                                                            value ??
                                                                            "",
                                                                    },
                                                                )
                                                            }
                                                            disabled={!source}
                                                            allowDeselect={false}
                                                        />
                                                        <ConstantValueInput
                                                            type={
                                                                source?.type ??
                                                                FieldTypes.String
                                                            }
                                                            size="xs"
                                                            flex={1}
                                                            miw={100}
                                                            placeholder="Value"
                                                            value={
                                                                filter.value ??
                                                                ""
                                                            }
                                                            onChange={(value) =>
                                                                setFilter(
                                                                    ri,
                                                                    ci,
                                                                    fi,
                                                                    { value },
                                                                )
                                                            }
                                                            disabled={!source}
                                                        />
                                                        <ActionIcon
                                                            variant="subtle"
                                                            color="red"
                                                            onClick={() =>
                                                                removeFilter(
                                                                    ri,
                                                                    ci,
                                                                    fi,
                                                                )
                                                            }
                                                            aria-label="Remove condition"
                                                        >
                                                            <MdDelete size={14} />
                                                        </ActionIcon>
                                                    </Group>
                                                );
                                            })}

                                            <Group
                                                gap="xs"
                                                align="center"
                                                wrap="nowrap"
                                            >
                                                <Text size="xs" c="dimmed" w={32}>
                                                    Set
                                                </Text>
                                                <ConstantValueInput
                                                    type={field.type}
                                                    size="xs"
                                                    flex={1}
                                                    placeholder="Value"
                                                    value={ruleCase.value}
                                                    onChange={(value) =>
                                                        setCase(ri, ci, {
                                                            value,
                                                        })
                                                    }
                                                />
                                                <Button
                                                    variant="subtle"
                                                    size="xs"
                                                    leftSection={
                                                        <FiPlus size={12} />
                                                    }
                                                    disabled={
                                                        ruleCase.filters.length >=
                                                        MAX_FILTERS
                                                    }
                                                    onClick={() =>
                                                        setCase(ri, ci, {
                                                            filters: [
                                                                ...ruleCase.filters,
                                                                emptyFilter(),
                                                            ],
                                                        })
                                                    }
                                                >
                                                    And
                                                </Button>
                                            </Group>
                                        </Stack>
                                    </Paper>
                                ))}

                            {field && (
                                <Group gap="xs" align="flex-end" wrap="nowrap">
                                    <ConstantValueInput
                                        type={field.type}
                                        size="xs"
                                        flex={1}
                                        label={
                                            rule.cases.length
                                                ? "Otherwise"
                                                : "Value"
                                        }
                                        placeholder={
                                            field.required
                                                ? "Required"
                                                : "Leave unchanged"
                                        }
                                        value={rule.fallbackValue ?? ""}
                                        onChange={(value) =>
                                            setRule(ri, { fallbackValue: value })
                                        }
                                        {...selectOnlyProps}
                                    />
                                    <Button
                                        variant="subtle"
                                        size="xs"
                                        leftSection={<FiPlus size={12} />}
                                        disabled={
                                            rule.cases.length >= MAX_CASES ||
                                            sourceOptions.length === 0
                                        }
                                        onClick={() =>
                                            setCases(ri, [
                                                ...rule.cases,
                                                {
                                                    priority: 0,
                                                    value: "",
                                                    filters: [emptyFilter()],
                                                },
                                            ])
                                        }
                                    >
                                        Condition
                                    </Button>
                                </Group>
                            )}
                        </Stack>
                    </Paper>
                );
            })}
        </Stack>
    );
}
