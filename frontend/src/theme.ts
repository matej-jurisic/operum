import {
    Autocomplete,
    createTheme,
    MantineColorsTuple,
    MultiSelect,
    rem,
    Select,
    TagsInput,
} from "@mantine/core";
import { DateInput, DatePickerInput, DateTimePicker, TimePicker } from "@mantine/dates";

// Portaled + fixed so dropdowns never clip against a modal's own overflow or
// transform, and z-index 500 clears every modal in the app (the highest is 400,
// used by nested "add from template" dialogs).
const floatingDefaults = {
    withinPortal: true,
    floatingStrategy: "fixed" as const,
    zIndex: 500,
};

// Tailwind's indigo ramp; index 6 is the filled/primary shade Mantine expects.
const brand: MantineColorsTuple = [
    "#eef2ff",
    "#e0e7ff",
    "#c7d2fe",
    "#a5b4fc",
    "#818cf8",
    "#6366f1",
    "#4f46e5",
    "#4338ca",
    "#3730a3",
    "#312e81",
];

const sansFontStack =
    '"Inter Variable", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

export const theme = createTheme({
    primaryColor: "brand",
    defaultRadius: "sm",
    colors: { brand },

    fontFamily: sansFontStack,
    fontFamilyMonospace:
        'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',

    headings: {
        fontFamily: sansFontStack,
        fontWeight: "600",
        sizes: {
            h1: { fontSize: rem(30), lineHeight: "1.2", fontWeight: "700" },
            h2: { fontSize: rem(23), lineHeight: "1.25", fontWeight: "650" },
            h3: { fontSize: rem(18), lineHeight: "1.3", fontWeight: "600" },
            h4: { fontSize: rem(16), lineHeight: "1.35", fontWeight: "600" },
            h5: { fontSize: rem(14), lineHeight: "1.4", fontWeight: "600" },
            h6: { fontSize: rem(12), lineHeight: "1.4", fontWeight: "600" },
        },
    },

    shadows: {
        xs: "0 1px 3px rgba(17, 20, 38, 0.08), 0 1px 2px rgba(17, 20, 38, 0.05)",
        sm: "0 2px 8px rgba(17, 20, 38, 0.08), 0 1px 3px rgba(17, 20, 38, 0.05)",
        md: "0 8px 24px rgba(17, 20, 38, 0.1), 0 3px 8px rgba(17, 20, 38, 0.07)",
        lg: "0 14px 36px rgba(17, 20, 38, 0.13), 0 5px 12px rgba(17, 20, 38, 0.08)",
        xl: "0 24px 52px rgba(17, 20, 38, 0.17), 0 9px 20px rgba(17, 20, 38, 0.1)",
    },

    components: {
        Select: Select.extend({
            defaultProps: { comboboxProps: floatingDefaults },
        }),
        MultiSelect: MultiSelect.extend({
            defaultProps: { comboboxProps: floatingDefaults },
        }),
        TagsInput: TagsInput.extend({
            defaultProps: { comboboxProps: floatingDefaults },
        }),
        Autocomplete: Autocomplete.extend({
            defaultProps: { comboboxProps: floatingDefaults },
        }),
        DatePickerInput: DatePickerInput.extend({
            defaultProps: { popoverProps: floatingDefaults },
        }),
        DateInput: DateInput.extend({
            defaultProps: { popoverProps: floatingDefaults },
        }),
        DateTimePicker: DateTimePicker.extend({
            defaultProps: { popoverProps: floatingDefaults },
        }),
        TimePicker: TimePicker.extend({
            defaultProps: { popoverProps: floatingDefaults },
        }),
    },
});
