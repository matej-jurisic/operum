import { memo, useMemo } from "react";
import { TbChartHistogram, TbTable } from "react-icons/tb";
import { AnalyticCard } from "../../analytics/components/AnalyticCard";
import {
    WidgetSurface,
    WidgetSurfaceContext,
} from "../../analytics/components/widgetSurface";
import {
    DashboardItemDisplayMode,
    DashboardItemSurface,
    DashboardWidgetDto,
    LayoutVariant,
    parseQuickAddConfig,
    parseTextWidgetConfig,
    WidgetTypes,
} from "../types/DashboardDto";
import { AutoHeightContext } from "./autoHeight";
import { placementOf } from "./dashboardGridLayout";
import { DividerWidgetCard } from "./DividerWidgetCard";
import { EntriesWidgetCard } from "./EntriesWidgetCard";
import { ExpandableWidgetCard } from "./ExpandableWidgetCard";
import { HeaderWidgetCard } from "./HeaderWidgetCard";
import { NoteWidgetCard } from "./NoteWidgetCard";
import { FilterWidgetCard } from "./FilterWidgetCard";
import { QuickAddWidgetCard } from "./QuickAddWidgetCard";
import { UnknownWidgetCard } from "./UnknownWidgetCard";

interface Props {
    widget: DashboardWidgetDto;
    /** Which layout's display mode an Analytic/Entries widget reads. */
    variant: LayoutVariant;
    color: string | undefined;
    isConfiguring: boolean;
    /** Inside a container, whose own shape already reads as the group's border: sheds
        the widget's own border/background in read mode so the two don't double up. */
    flat?: boolean;
    onRemove?: (itemId: string) => void;
    /** QuickAdd's tracker is fixed at add time and Divider has nothing to edit, so neither
        uses this. */
    onEdit?: (itemId: string) => void;
    onEntryClick?: (entryId: string) => void;
    onPin?: (itemId: string) => void;
    onContentHeight?: (itemId: string, px: number) => void;
    onFilterSetValues?: (
        itemId: string,
        values: Record<string, string | null>,
    ) => void;
}

// Only Analytic/Entries widgets carry a display mode; Hidden is filtered upstream (see
// DashboardGrid), so the switch below only ever sees Full or Expandable in practice.
const displayModeHere = (
    widget: DashboardWidgetDto,
    variant: LayoutVariant,
): DashboardItemDisplayMode => placementOf(widget, variant).displayMode;

const SURFACES: Record<DashboardItemSurface, WidgetSurface> = {
    [DashboardItemSurface.Panel]: "panel",
    [DashboardItemSurface.Bare]: "bare",
    [DashboardItemSurface.Emphasized]: "emphasized",
};

/** Renders one cell of the dashboard grid; the card below is sized by its cell. */
export const DashboardWidget = memo(function DashboardWidget(props: Props) {
    const { widget, onContentHeight } = props;
    const hasSurface =
        widget.type === WidgetTypes.Analytic || widget.type === WidgetTypes.Entries;
    const reportHeight = useMemo(
        () =>
            widget.autoHeight && onContentHeight
                ? (px: number) => onContentHeight(widget.id, px)
                : null,
        [widget.autoHeight, widget.id, onContentHeight],
    );
    return (
        <WidgetSurfaceContext.Provider
            value={hasSurface ? (SURFACES[widget.surface] ?? "panel") : "panel"}
        >
            <AutoHeightContext.Provider value={reportHeight}>
                <DashboardWidgetCard {...props} />
            </AutoHeightContext.Provider>
        </WidgetSurfaceContext.Provider>
    );
});

function DashboardWidgetCard({
    widget,
    variant,
    color,
    isConfiguring,
    flat,
    onRemove,
    onEdit,
    onEntryClick,
    onFilterSetValues,
    onPin,
}: Props) {
    switch (widget.type) {
        case WidgetTypes.Analytic: {
            if (!widget.analytic) return null;

            // Filtered out of the grid upstream; the null is a guard, not the real path.
            if (displayModeHere(widget, variant) === DashboardItemDisplayMode.Hidden)
                return null;

            // Precedence: placement override (single-source only) > tracker color > board color.
            const chartColor = widget.color ?? widget.trackerColor ?? color;

            if (
                displayModeHere(widget, variant) ===
                DashboardItemDisplayMode.Expandable
            ) {
                return (
                    <ExpandableWidgetCard
                        widgetId={widget.id}
                        title={widget.analytic.name || "Untitled chart"}
                        icon={TbChartHistogram}
                        color={chartColor}
                        isConfiguring={isConfiguring}
                        flat={flat}
                        onRemove={onRemove}
                        onEdit={onEdit}
                        renderExpanded={() => (
                            <AnalyticCard
                                analytic={widget.analytic!}
                                color={chartColor}
                                isConfiguring={false}
                                onEntryClick={onEntryClick}
                            />
                        )}
                    />
                );
            }

            return (
                <AnalyticCard
                    analytic={widget.analytic}
                    color={chartColor}
                    isConfiguring={isConfiguring}
                    fillHeight
                    flat={flat}
                    onRemove={onRemove}
                    onEdit={onEdit}
                    onEntryClick={onEntryClick}
                />
            );
        }
        case WidgetTypes.QuickAdd: {
            const config = parseQuickAddConfig(widget.config);
            return config ? (
                <QuickAddWidgetCard
                    widgetId={widget.id}
                    config={config}
                    tracker={widget.quickAddTracker}
                    color={color}
                    colorOverride={widget.color}
                    isConfiguring={isConfiguring}
                    flat={flat}
                    onRemove={onRemove}
                    onPin={onPin}
                />
            ) : null;
        }
        case WidgetTypes.Filter:
            return (
                <FilterWidgetCard
                    widgetId={widget.id}
                    filter={widget.filter}
                    color={color}
                    isConfiguring={isConfiguring}
                    flat={flat}
                    onRemove={onRemove}
                    onEdit={onEdit}
                    onSetValues={onFilterSetValues ?? (() => {})}
                    onPin={onPin}
                />
            );
        case WidgetTypes.Entries: {
            if (displayModeHere(widget, variant) === DashboardItemDisplayMode.Hidden)
                return null;

            const entriesColor = widget.color ?? widget.entriesWidget?.color ?? color;

            if (
                displayModeHere(widget, variant) ===
                DashboardItemDisplayMode.Expandable
            ) {
                return (
                    <ExpandableWidgetCard
                        widgetId={widget.id}
                        title={widget.entriesWidget?.trackerName ?? "Entries"}
                        icon={TbTable}
                        color={entriesColor}
                        isConfiguring={isConfiguring}
                        flat={flat}
                        onRemove={onRemove}
                        onEdit={onEdit}
                        renderExpanded={() => (
                            // EntriesWidgetCard fills its container's height; the grid cell
                            // normally supplies that, so the modal must here.
                            <div style={{ height: "70vh" }}>
                                <EntriesWidgetCard
                                    widgetId={widget.id}
                                    entriesWidget={widget.entriesWidget}
                                    color={entriesColor}
                                    isConfiguring={false}
                                />
                            </div>
                        )}
                    />
                );
            }

            return (
                <EntriesWidgetCard
                    widgetId={widget.id}
                    entriesWidget={widget.entriesWidget}
                    color={color}
                    isConfiguring={isConfiguring}
                    flat={flat}
                    onRemove={onRemove}
                    onEdit={onEdit}
                />
            );
        }
        case WidgetTypes.Header:
            return (
                <HeaderWidgetCard
                    widgetId={widget.id}
                    config={parseTextWidgetConfig(widget.config)}
                    color={color}
                    isConfiguring={isConfiguring}
                    flat={flat}
                    onRemove={onRemove}
                    onEdit={onEdit}
                />
            );
        case WidgetTypes.Divider:
            return (
                <DividerWidgetCard
                    widgetId={widget.id}
                    color={color}
                    isConfiguring={isConfiguring}
                    flat={flat}
                    onRemove={onRemove}
                />
            );
        case WidgetTypes.Container:
        case WidgetTypes.TabsContainer:
            // Container: drawn as a DashboardGroupOverlay behind its members instead of a
            // tile of its own. TabsContainer: drawn by TabsContainerTile instead.
            return null;
        case WidgetTypes.Note:
            return (
                <NoteWidgetCard
                    widgetId={widget.id}
                    config={parseTextWidgetConfig(widget.config)}
                    color={color}
                    isConfiguring={isConfiguring}
                    flat={flat}
                    onRemove={onRemove}
                    onEdit={onEdit}
                />
            );
        default:
            return (
                <UnknownWidgetCard
                    widgetId={widget.id}
                    color={color}
                    isConfiguring={isConfiguring}
                    flat={flat}
                    onRemove={onRemove}
                />
            );
    }
}
