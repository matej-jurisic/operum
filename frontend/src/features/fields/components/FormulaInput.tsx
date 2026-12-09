import {
    Badge,
    Combobox,
    Group,
    Stack,
    Text,
    Textarea,
    useCombobox,
} from "@mantine/core";
import { useMemo, useRef, useState } from "react";

export interface FormulaToken {
    name: string;
    type: string;
    kind: "field" | "constant";
}

interface FormulaInputProps {
    value: string;
    onChange: (value: string) => void;
    tokens: FormulaToken[];
    error?: React.ReactNode;
    maxLength?: number;
}

const TIMESPAN_PARTS = ["hours", "minutes", "seconds"];

function expandTokens(tokens: FormulaToken[]) {
    return tokens.flatMap((t) => [
        { ...t, insert: t.name },
        ...(t.type === "timespan"
            ? TIMESPAN_PARTS.map((p) => ({ ...t, insert: `${t.name}.${p}` }))
            : []),
    ]);
}

/** Returns the start index of an unclosed `{` before the caret, or -1. */
function openBraceBefore(text: string, caret: number): number {
    const open = text.lastIndexOf("{", caret - 1);
    if (open === -1) return -1;
    const close = text.lastIndexOf("}", caret - 1);
    return close > open ? -1 : open;
}

export default function FormulaInput(props: FormulaInputProps) {
    const ref = useRef<HTMLTextAreaElement>(null);
    const [caret, setCaret] = useState(() => props.value.length);
    const combobox = useCombobox();

    const options = useMemo(() => expandTokens(props.tokens), [props.tokens]);

    const openAt = openBraceBefore(props.value, caret);
    const query = openAt === -1 ? "" : props.value.slice(openAt + 1, caret).toLowerCase();
    const filtered =
        openAt === -1
            ? []
            : options.filter((o) => o.insert.toLowerCase().includes(query)).slice(0, 30);

    const syncCaret = () => {
        const el = ref.current;
        if (el) setCaret(el.selectionStart ?? 0);
    };

    const replaceRange = (start: number, end: number, text: string) => {
        const next = props.value.slice(0, start) + text + props.value.slice(end);
        if (props.maxLength && next.length > props.maxLength) return;
        props.onChange(next);
        const pos = start + text.length;
        setCaret(pos);
        requestAnimationFrame(() => {
            const el = ref.current;
            if (!el) return;
            el.focus();
            el.setSelectionRange(pos, pos);
        });
    };

    const complete = (insert: string) => {
        if (openAt === -1) return;
        const end = props.value[caret] === "}" ? caret + 1 : caret;
        replaceRange(openAt, end, `{${insert}}`);
        combobox.closeDropdown();
    };

    const insertAtCaret = (insert: string) => {
        const el = ref.current;
        const focused = el !== null && document.activeElement === el;
        const start = focused ? el.selectionStart : caret;
        const end = focused ? el.selectionEnd : caret;
        replaceRange(start, end, `{${insert}}`);
    };

    const dropdownOpen = filtered.length > 0 && combobox.dropdownOpened;

    return (
        <Stack gap={6}>
            <Combobox
                store={combobox}
                onOptionSubmit={complete}
                position="bottom-start"
                withinPortal={false}
            >
                <Combobox.Target>
                    <Textarea
                        ref={ref}
                        label="Formula"
                        placeholder="Type { to pick a field or constant"
                        autosize
                        minRows={2}
                        maxLength={props.maxLength}
                        value={props.value}
                        error={props.error}
                        onChange={(e) => {
                            props.onChange(e.currentTarget.value);
                            setCaret(e.currentTarget.selectionStart ?? 0);
                            combobox.openDropdown();
                            combobox.updateSelectedOptionIndex();
                            requestAnimationFrame(() => combobox.selectFirstOption());
                        }}
                        onClick={syncCaret}
                        onKeyUp={(e) => {
                            if (!["ArrowUp", "ArrowDown", "Enter", "Escape"].includes(e.key))
                                syncCaret();
                        }}
                        onFocus={() => combobox.openDropdown()}
                        onBlur={() => combobox.closeDropdown()}
                    />
                </Combobox.Target>
                <Combobox.Dropdown hidden={!dropdownOpen}>
                    <Combobox.Options mah={220} style={{ overflowY: "auto" }}>
                        {filtered.map((o) => (
                            <Combobox.Option
                                key={`${o.kind}:${o.insert}`}
                                value={o.insert}
                            >
                                <Group justify="space-between" wrap="nowrap" gap="xs">
                                    <Text size="sm" truncate>
                                        {o.insert}
                                    </Text>
                                    <Text size="xs" c="dimmed">
                                        {o.kind === "constant" ? "constant" : o.type}
                                    </Text>
                                </Group>
                            </Combobox.Option>
                        ))}
                    </Combobox.Options>
                </Combobox.Dropdown>
            </Combobox>

            {props.tokens.length > 0 && (
                <Group gap={6}>
                    {props.tokens.map((t) => (
                        <Badge
                            key={`${t.kind}:${t.name}`}
                            variant={t.kind === "constant" ? "outline" : "light"}
                            color="gray"
                            tt="none"
                            style={{ cursor: "pointer" }}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => insertAtCaret(t.name)}
                        >
                            {t.name}
                        </Badge>
                    ))}
                </Group>
            )}

            <Text size="xs" c="dimmed">
                Use + - * / %. Timespans also take {"{Name.hours}"}, {"{Name.minutes}"} and {"{Name.seconds}"}. Subtracting two dates gives seconds.
            </Text>
        </Stack>
    );
}
