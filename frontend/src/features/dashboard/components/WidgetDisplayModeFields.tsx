import { Group, SegmentedControl, Stack, Text } from "@mantine/core";
import {
    DashboardItemDisplayMode,
    DashboardItemSurface,
    LayoutVariant,
    LayoutVariants,
} from "../types/DashboardDto";

type Modes = Record<LayoutVariant, DashboardItemDisplayMode>;

interface Props {
    modes: Modes;
    onModeChange: (variant: LayoutVariant, value: DashboardItemDisplayMode) => void;
    /** While creating: only the layout the widget is added to gets a row, without Hidden. */
    onlyVariant?: LayoutVariant;
    /** Omit both surface props to leave the row out. */
    surface?: DashboardItemSurface;
    onSurfaceChange?: (value: DashboardItemSurface) => void;
}

const SURFACE_OPTIONS = [
    { label: "Panel", value: String(DashboardItemSurface.Panel) },
    { label: "None", value: String(DashboardItemSurface.Bare) },
    { label: "Tinted", value: String(DashboardItemSurface.Emphasized) },
];

const OPTIONS = [
    { label: "Show", value: String(DashboardItemDisplayMode.Full) },
    { label: "Button", value: String(DashboardItemDisplayMode.Expandable) },
    { label: "Hidden", value: String(DashboardItemDisplayMode.Hidden) },
];

const VARIANT_ROWS: { variant: LayoutVariant; label: string }[] = [
    { variant: LayoutVariants.Desktop, label: "Desktop" },
    { variant: LayoutVariants.Tablet, label: "Tablet" },
    { variant: LayoutVariants.Mobile, label: "Mobile" },
];

function ModeRow<T extends number>({
    label,
    value,
    options = OPTIONS,
    onChange,
}: {
    label: string;
    value: T;
    options?: { label: string; value: string }[];
    onChange: (value: T) => void;
}) {
    return (
        <Group justify="space-between" wrap="nowrap">
            <Text size="sm">{label}</Text>
            <SegmentedControl
                size="xs"
                data={options}
                value={String(value)}
                onChange={(next) => onChange(Number(next) as T)}
            />
        </Group>
    );
}

export function WidgetDisplayModeFields({
    modes,
    onModeChange,
    onlyVariant,
    surface,
    onSurfaceChange,
}: Props) {
    return (
        <Stack gap="xs">
            <Text size="sm" fw={500}>
                Display
            </Text>
            {onlyVariant ? (
                <ModeRow
                    label="Show as"
                    value={modes[onlyVariant]}
                    options={[
                        { label: "Widget", value: String(DashboardItemDisplayMode.Full) },
                        { label: "Button", value: String(DashboardItemDisplayMode.Expandable) },
                    ]}
                    onChange={(value: DashboardItemDisplayMode) =>
                        onModeChange(onlyVariant, value)
                    }
                />
            ) : (
                VARIANT_ROWS.map(({ variant, label }) => (
                    <ModeRow
                        key={variant}
                        label={label}
                        value={modes[variant]}
                        onChange={(value: DashboardItemDisplayMode) =>
                            onModeChange(variant, value)
                        }
                    />
                ))
            )}
            {surface !== undefined && onSurfaceChange && (
                <ModeRow
                    label="Background"
                    value={surface}
                    options={SURFACE_OPTIONS}
                    onChange={onSurfaceChange}
                />
            )}
        </Stack>
    );
}
