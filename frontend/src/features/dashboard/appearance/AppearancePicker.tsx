import {
    Box,
    Button,
    Collapse,
    Group,
    SegmentedControl,
    SimpleGrid,
    Stack,
    Text,
    UnstyledButton,
    useComputedColorScheme,
} from "@mantine/core";
import { CSSProperties, useState } from "react";
import { TbChevronDown } from "react-icons/tb";
import {
    DashboardAppearance,
    DashboardBackground,
    DashboardCardStyle,
    DashboardColorScheme,
    DashboardRadius,
} from "../types/DashboardDto";
import {
    APPEARANCE_PRESETS,
    BACKGROUND_OPTIONS,
    CARD_STYLE_OPTIONS,
    COLOR_SCHEME_OPTIONS,
    DENSITY_OPTIONS,
    FONT_OPTIONS,
    FONT_STACKS,
    RADIUS_OPTIONS,
    matchingPreset,
    pageBackground,
} from "./boardAppearance";
import "./BoardTheme.css";

interface Props {
    value: DashboardAppearance;
    color: string;
    onChange: (value: DashboardAppearance) => void;
}

export function AppearancePicker({ value, color, onChange }: Props) {
    const active = matchingPreset(value);
    const [customizing, setCustomizing] = useState(!active);

    const field = <K extends keyof DashboardAppearance>(
        key: K,
        label: string,
        options: { label: string; value: DashboardAppearance[K] }[],
    ) => (
        <Stack gap={4}>
            <Text size="xs" fw={500} c="dimmed">
                {label}
            </Text>
            <SegmentedControl
                size="xs"
                fullWidth
                color={color}
                data={options.map((o) => ({ label: o.label, value: String(o.value) }))}
                value={String(value[key])}
                onChange={(v) =>
                    onChange({ ...value, [key]: Number(v) as DashboardAppearance[K] })
                }
            />
        </Stack>
    );

    return (
        <Stack gap="xs">
            <Group justify="space-between">
                <Text size="sm" fw={500}>
                    Look
                </Text>
                <Button
                    size="compact-xs"
                    variant="subtle"
                    color="gray"
                    rightSection={
                        <TbChevronDown
                            size={14}
                            style={{
                                transform: customizing ? "rotate(180deg)" : undefined,
                                transition: "transform 150ms",
                            }}
                        />
                    }
                    onClick={() => setCustomizing((c) => !c)}
                >
                    {active ? "Customize" : "Custom"}
                </Button>
            </Group>
            <SimpleGrid cols={{ base: 3, xs: 5 }} spacing="xs">
                {APPEARANCE_PRESETS.map((preset) => (
                    <UnstyledButton
                        key={preset.id}
                        onClick={() => onChange(preset.appearance)}
                        aria-pressed={active?.id === preset.id}
                    >
                        <Stack gap={4} align="center">
                            <PresetPreview
                                appearance={preset.appearance}
                                color={color}
                                selected={active?.id === preset.id}
                            />
                            <Text size="xs" fw={active?.id === preset.id ? 600 : 400}>
                                {preset.name}
                            </Text>
                        </Stack>
                    </UnstyledButton>
                ))}
            </SimpleGrid>
            <Collapse expanded={customizing}>
                <Stack gap="xs" pt="xs">
                    {field("colorScheme", "Theme", COLOR_SCHEME_OPTIONS)}
                    {field("cardStyle", "Cards", CARD_STYLE_OPTIONS)}
                    {field("radius", "Corners", RADIUS_OPTIONS)}
                    {field("density", "Density", DENSITY_OPTIONS)}
                    {field("font", "Font", FONT_OPTIONS)}
                    {field("background", "Background", BACKGROUND_OPTIONS)}
                </Stack>
            </Collapse>
        </Stack>
    );
}

const PREVIEW_RADIUS: Record<DashboardRadius, number> = {
    [DashboardRadius.Square]: 0,
    [DashboardRadius.Default]: 4,
    [DashboardRadius.Rounded]: 8,
};

function PresetPreview({
    appearance,
    color,
    selected,
}: {
    appearance: DashboardAppearance;
    color: string;
    selected: boolean;
}) {
    const appScheme = useComputedColorScheme("light");
    const dark =
        appearance.colorScheme === DashboardColorScheme.Dark ||
        (appearance.colorScheme === DashboardColorScheme.Auto && appScheme === "dark");
    const body = dark ? "var(--mantine-color-dark-7)" : "var(--mantine-color-white)";
    const ink = dark ? "var(--mantine-color-dark-0)" : "var(--mantine-color-black)";
    const hairline = dark ? "rgba(255,255,255,0.15)" : "rgba(17,20,38,0.1)";
    const tint = `var(--mantine-color-${color}-6)`;
    const radius = PREVIEW_RADIUS[appearance.radius] ?? 4;

    const card: CSSProperties = {
        flex: 1,
        borderRadius: radius,
        padding: 4,
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        gap: 2,
        ...(appearance.cardStyle === DashboardCardStyle.Outlined
            ? { border: `1px solid ${dark ? "rgba(255,255,255,0.3)" : "rgba(17,20,38,0.25)"}`, background: body }
            : appearance.cardStyle === DashboardCardStyle.Filled
              ? { background: `color-mix(in srgb, ${tint} ${dark ? 18 : 12}%, ${body})` }
              : appearance.cardStyle === DashboardCardStyle.Flat
                ? {}
                : {
                      border: `1px solid ${hairline}`,
                      background: body,
                      boxShadow: "0 1px 2px rgba(17,20,38,0.08)",
                  }),
    };
    const bar = (width: string, opacity: number) => (
        <Box h={3} w={width} style={{ borderRadius: 2, background: ink, opacity }} />
    );

    return (
        <Box
            w="100%"
            h={64}
            p={6}
            style={{
                backgroundColor: body,
                ...pageBackground(appearance.background, dark ? "dark" : "light", color),
                backgroundSize:
                    appearance.background === DashboardBackground.Dots ||
                    appearance.background === DashboardBackground.Grid
                        ? "8px 8px"
                        : undefined,
                borderRadius: 8,
                outline: selected ? `2px solid ${tint}` : `1px solid ${hairline}`,
                outlineOffset: selected ? 1 : 0,
                display: "flex",
                flexDirection: "column",
                gap: 4,
                color: ink,
                overflow: "hidden",
            }}
        >
            <Text
                fz={12}
                fw={600}
                lh={1}
                c="inherit"
                style={{ fontFamily: FONT_STACKS[appearance.font] }}
            >
                Aa
            </Text>
            <Box style={{ flex: 1, display: "flex", gap: 4 }}>
                <div style={card}>
                    <Box h={10} w="60%" style={{ borderRadius: 2, background: tint, opacity: 0.8 }} />
                    {bar("80%", 0.35)}
                </div>
                <div style={card}>
                    {bar("70%", 0.35)}
                    {bar("50%", 0.35)}
                </div>
            </Box>
        </Box>
    );
}
