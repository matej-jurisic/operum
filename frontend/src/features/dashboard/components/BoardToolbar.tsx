import { Group } from "@mantine/core";
import {
    DashboardWidgetDto,
    parseQuickAddConfig,
    WidgetTypes,
} from "../types/DashboardDto";
import { FilterWidgetCard } from "./FilterWidgetCard";
import { QuickAddWidgetCard } from "./QuickAddWidgetCard";
import "./BoardToolbar.css";

interface Props {
    widgets: DashboardWidgetDto[];
    color: string;
    isConfiguring: boolean;
    onEdit: (itemId: string) => void;
    onRemove: (itemId: string) => void;
    onUnpin: (itemId: string) => void;
    onFilterSetValues: (itemId: string, values: Record<string, string | null>) => void;
}

/** Filters on the left, quick add buttons on the right. */
export function BoardToolbar({
    widgets,
    color,
    isConfiguring,
    onEdit,
    onRemove,
    onUnpin,
    onFilterSetValues,
}: Props) {
    const pinned = widgets.filter((w) => w.pinned);
    if (pinned.length === 0) return null;

    const filters = pinned.filter((w) => w.type === WidgetTypes.Filter);
    const quickAdds = pinned.filter((w) => w.type === WidgetTypes.QuickAdd);

    return (
        <div className="board-toolbar">
            <Group gap="xs" className="board-toolbar-group">
                {filters.map((widget) => (
                    <FilterWidgetCard
                        key={widget.id}
                        toolbar
                        widgetId={widget.id}
                        filter={widget.filter}
                        color={color}
                        isConfiguring={isConfiguring}
                        onEdit={onEdit}
                        onRemove={onRemove}
                        onUnpin={onUnpin}
                        onSetValues={onFilterSetValues}
                    />
                ))}
            </Group>
            <Group gap="xs" className="board-toolbar-group board-toolbar-quickadds" justify="flex-end">
                {quickAdds.map((widget) => {
                    const config = parseQuickAddConfig(widget.config);
                    return config ? (
                        <QuickAddWidgetCard
                            key={widget.id}
                            toolbar
                            widgetId={widget.id}
                            config={config}
                            tracker={widget.quickAddTracker}
                            color={color}
                            colorOverride={widget.color}
                            isConfiguring={isConfiguring}
                            onRemove={onRemove}
                            onUnpin={onUnpin}
                        />
                    ) : null;
                })}
            </Group>
        </div>
    );
}
