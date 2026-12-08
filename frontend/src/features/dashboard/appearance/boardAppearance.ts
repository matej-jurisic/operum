import { CSSProperties } from "react";
import {
    DashboardAppearance,
    DashboardBackground,
    DashboardCardStyle,
    DashboardColorScheme,
    DashboardDensity,
    DashboardFont,
    DashboardRadius,
} from "../types/DashboardDto";

export const DEFAULT_APPEARANCE: DashboardAppearance = {
    colorScheme: DashboardColorScheme.Auto,
    cardStyle: DashboardCardStyle.Soft,
    radius: DashboardRadius.Default,
    density: DashboardDensity.Comfortable,
    font: DashboardFont.Sans,
    background: DashboardBackground.Dots,
};

export interface AppearancePreset {
    id: string;
    name: string;
    appearance: DashboardAppearance;
}

export const APPEARANCE_PRESETS: AppearancePreset[] = [
    { id: "default", name: "Default", appearance: DEFAULT_APPEARANCE },
    {
        id: "terminal",
        name: "Terminal",
        appearance: {
            colorScheme: DashboardColorScheme.Dark,
            cardStyle: DashboardCardStyle.Outlined,
            radius: DashboardRadius.Square,
            density: DashboardDensity.Compact,
            font: DashboardFont.Mono,
            background: DashboardBackground.Grid,
        },
    },
    {
        id: "notebook",
        name: "Notebook",
        appearance: {
            colorScheme: DashboardColorScheme.Light,
            cardStyle: DashboardCardStyle.Flat,
            radius: DashboardRadius.Default,
            density: DashboardDensity.Spacious,
            font: DashboardFont.Serif,
            background: DashboardBackground.Plain,
        },
    },
    {
        id: "cockpit",
        name: "Cockpit",
        appearance: {
            colorScheme: DashboardColorScheme.Dark,
            cardStyle: DashboardCardStyle.Filled,
            radius: DashboardRadius.Rounded,
            density: DashboardDensity.Compact,
            font: DashboardFont.Sans,
            background: DashboardBackground.Glow,
        },
    },
    {
        id: "pastel",
        name: "Pastel",
        appearance: {
            colorScheme: DashboardColorScheme.Light,
            cardStyle: DashboardCardStyle.Filled,
            radius: DashboardRadius.Rounded,
            density: DashboardDensity.Spacious,
            font: DashboardFont.Sans,
            background: DashboardBackground.Glow,
        },
    },
];

export const pickAppearance = (source: DashboardAppearance): DashboardAppearance => ({
    colorScheme: source.colorScheme ?? DEFAULT_APPEARANCE.colorScheme,
    cardStyle: source.cardStyle ?? DEFAULT_APPEARANCE.cardStyle,
    radius: source.radius ?? DEFAULT_APPEARANCE.radius,
    density: source.density ?? DEFAULT_APPEARANCE.density,
    font: source.font ?? DEFAULT_APPEARANCE.font,
    background: source.background ?? DEFAULT_APPEARANCE.background,
});

const sameAppearance = (a: DashboardAppearance, b: DashboardAppearance) =>
    (Object.keys(DEFAULT_APPEARANCE) as (keyof DashboardAppearance)[]).every(
        (key) => a[key] === b[key],
    );

/** The preset the appearance matches exactly, or undefined once any setting was tweaked. */
export const matchingPreset = (appearance: DashboardAppearance) =>
    APPEARANCE_PRESETS.find((p) => sameAppearance(p.appearance, appearance));

type Option<T> = { label: string; value: T };

export const COLOR_SCHEME_OPTIONS: Option<DashboardColorScheme>[] = [
    { label: "Follow app", value: DashboardColorScheme.Auto },
    { label: "Light", value: DashboardColorScheme.Light },
    { label: "Dark", value: DashboardColorScheme.Dark },
];

export const CARD_STYLE_OPTIONS: Option<DashboardCardStyle>[] = [
    { label: "Soft", value: DashboardCardStyle.Soft },
    { label: "Outlined", value: DashboardCardStyle.Outlined },
    { label: "Filled", value: DashboardCardStyle.Filled },
    { label: "Flat", value: DashboardCardStyle.Flat },
];

export const RADIUS_OPTIONS: Option<DashboardRadius>[] = [
    { label: "Square", value: DashboardRadius.Square },
    { label: "Default", value: DashboardRadius.Default },
    { label: "Rounded", value: DashboardRadius.Rounded },
];

export const DENSITY_OPTIONS: Option<DashboardDensity>[] = [
    { label: "Compact", value: DashboardDensity.Compact },
    { label: "Comfortable", value: DashboardDensity.Comfortable },
    { label: "Spacious", value: DashboardDensity.Spacious },
];

export const FONT_OPTIONS: Option<DashboardFont>[] = [
    { label: "Sans", value: DashboardFont.Sans },
    { label: "Serif", value: DashboardFont.Serif },
    { label: "Mono", value: DashboardFont.Mono },
];

export const BACKGROUND_OPTIONS: Option<DashboardBackground>[] = [
    { label: "Dots", value: DashboardBackground.Dots },
    { label: "Grid", value: DashboardBackground.Grid },
    { label: "Glow", value: DashboardBackground.Glow },
    { label: "Plain", value: DashboardBackground.Plain },
];

const CARD_STYLE_ATTR: Record<DashboardCardStyle, string> = {
    [DashboardCardStyle.Soft]: "soft",
    [DashboardCardStyle.Outlined]: "outlined",
    [DashboardCardStyle.Filled]: "filled",
    [DashboardCardStyle.Flat]: "flat",
};

const RADIUS_ATTR: Record<DashboardRadius, string> = {
    [DashboardRadius.Default]: "default",
    [DashboardRadius.Square]: "square",
    [DashboardRadius.Rounded]: "rounded",
};

const DENSITY_ATTR: Record<DashboardDensity, string> = {
    [DashboardDensity.Comfortable]: "comfortable",
    [DashboardDensity.Compact]: "compact",
    [DashboardDensity.Spacious]: "spacious",
};

const FONT_ATTR: Record<DashboardFont, string> = {
    [DashboardFont.Sans]: "sans",
    [DashboardFont.Serif]: "serif",
    [DashboardFont.Mono]: "mono",
};

export const FONT_STACKS: Record<DashboardFont, string | undefined> = {
    [DashboardFont.Sans]: undefined,
    [DashboardFont.Serif]: '"Source Serif 4 Variable", Georgia, serif',
    [DashboardFont.Mono]:
        '"JetBrains Mono Variable", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
};

/** Attributes for the board's root element; BoardTheme.css styles everything under it. */
export function boardThemeProps(appearance: DashboardAppearance, color: string) {
    return {
        className: "board-theme",
        "data-cards": CARD_STYLE_ATTR[appearance.cardStyle] ?? "soft",
        "data-radius": RADIUS_ATTR[appearance.radius] ?? "default",
        "data-density": DENSITY_ATTR[appearance.density] ?? "comfortable",
        "data-font": FONT_ATTR[appearance.font] ?? "sans",
        style: { "--board-tint": `var(--mantine-color-${color}-6)` } as CSSProperties,
    };
}

export const forcedColorScheme = (
    scheme: DashboardColorScheme,
): "light" | "dark" | undefined =>
    scheme === DashboardColorScheme.Light
        ? "light"
        : scheme === DashboardColorScheme.Dark
          ? "dark"
          : undefined;

/** The page canvas behind the app's main area. */
export function pageBackground(
    background: DashboardBackground,
    scheme: "light" | "dark",
    color: string,
): CSSProperties {
    const ink = scheme === "dark" ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.08)";
    switch (background) {
        case DashboardBackground.Plain:
            return {};
        case DashboardBackground.Grid: {
            const line = scheme === "dark" ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)";
            return {
                backgroundImage: `linear-gradient(${line} 1px, transparent 1px), linear-gradient(90deg, ${line} 1px, transparent 1px)`,
                backgroundSize: "28px 28px",
            };
        }
        case DashboardBackground.Glow: {
            const strength = scheme === "dark" ? 30 : 22;
            return {
                backgroundImage: `radial-gradient(ellipse 120% 70% at 50% -10%, color-mix(in srgb, var(--mantine-color-${color}-5) ${strength}%, transparent) 0%, transparent 70%)`,
                backgroundRepeat: "no-repeat",
            };
        }
        default:
            return {
                backgroundImage: `radial-gradient(circle, ${ink} 1px, transparent 1px)`,
                backgroundSize: "28px 28px",
            };
    }
}
