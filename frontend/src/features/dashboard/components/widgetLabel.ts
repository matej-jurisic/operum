import { IconType } from "react-icons";
import { MdOutlineHorizontalRule } from "react-icons/md";
import {
    TbAdjustmentsHorizontal,
    TbChartHistogram,
    TbHeading,
    TbNote,
    TbPlus,
    TbTable,
} from "react-icons/tb";
import {
    DashboardWidgetDto,
    parseTextWidgetConfig,
    WidgetTypes,
} from "../types/DashboardDto";

function textSnippet(widget: DashboardWidgetDto): string | undefined {
    const text = parseTextWidgetConfig(widget.config)?.text ?? "";
    const line = text
        .split("\n")
        .map((l) => l.replace(/^[#>*\-\s]+/, "").trim())
        .find((l) => l.length > 0);
    return line || undefined;
}

/** A short, human-readable identifier for a widget, for lists where its own card isn't
    shown (the group picker, a group's member menu). */
export function widgetLabel(widget: DashboardWidgetDto): string {
    switch (widget.type) {
        case WidgetTypes.Analytic:
            return widget.analytic?.name || "Untitled chart";
        case WidgetTypes.Entries:
            return (
                widget.entriesWidget?.rawName ||
                widget.entriesWidget?.trackerName ||
                "Entries"
            );
        case WidgetTypes.Header:
            return textSnippet(widget) ?? "Header";
        case WidgetTypes.Divider:
            return "Divider";
        case WidgetTypes.Note:
            return textSnippet(widget) ?? "Note";
        case WidgetTypes.Filter:
            return "Filter";
        case WidgetTypes.QuickAdd:
            return widget.quickAddTracker?.name
                ? `Add ${widget.quickAddTracker.name}`
                : "Quick-add button";
        case WidgetTypes.TabsContainer:
            return "Tabs";
        default:
            return "Widget";
    }
}

/** Secondary line for widgetLabel: the widget's kind, plus its source where the label
    doesn't already name it. */
export function widgetDetail(widget: DashboardWidgetDto): string {
    switch (widget.type) {
        case WidgetTypes.Analytic:
            return widget.analytic?.resultType ?? "Chart";
        case WidgetTypes.Entries: {
            const tracker = widget.entriesWidget?.trackerName;
            return widget.entriesWidget?.rawName && tracker
                ? `Entries table · ${tracker}`
                : "Entries table";
        }
        case WidgetTypes.Header:
            return "Header";
        case WidgetTypes.Divider:
            return "Divider";
        case WidgetTypes.Note:
            return "Note";
        case WidgetTypes.Filter: {
            const count = widget.filter?.clauses.length ?? 0;
            return count === 1 ? "Filter · 1 condition" : `Filter · ${count} conditions`;
        }
        case WidgetTypes.QuickAdd:
            return "Quick-add button";
        case WidgetTypes.TabsContainer:
            return "Tabs";
        default:
            return "Widget";
    }
}

export function widgetIcon(widget: DashboardWidgetDto): IconType {
    switch (widget.type) {
        case WidgetTypes.Entries:
            return TbTable;
        case WidgetTypes.Header:
            return TbHeading;
        case WidgetTypes.Divider:
            return MdOutlineHorizontalRule;
        case WidgetTypes.Note:
            return TbNote;
        case WidgetTypes.Filter:
            return TbAdjustmentsHorizontal;
        case WidgetTypes.QuickAdd:
            return TbPlus;
        default:
            return TbChartHistogram;
    }
}
