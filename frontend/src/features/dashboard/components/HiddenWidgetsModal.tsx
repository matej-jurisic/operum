import { Button, Group, Modal, Stack, Text, ThemeIcon } from "@mantine/core";
import { createElement, useState } from "react";
import {
    DashboardWidgetDto,
    LayoutVariant,
} from "../types/DashboardDto";
import { layoutName, notOnLayout } from "./dashboardGridLayout";
import { widgetIcon, widgetLabel } from "./widgetLabel";

interface Props {
    widgets: DashboardWidgetDto[];
    variant: LayoutVariant;
    color: string;
    onShow: (itemId: string) => Promise<void>;
    onClose: () => void;
}

export function HiddenWidgetsModal({ widgets, variant, color, onShow, onClose }: Props) {
    const [showingId, setShowingId] = useState<string>();
    const hidden = notOnLayout(widgets, variant);

    const show = async (itemId: string) => {
        setShowingId(itemId);
        try {
            await onShow(itemId);
        } finally {
            setShowingId(undefined);
        }
    };

    return (
        <Modal
            opened
            onClose={onClose}
            title={`Not on the ${layoutName(variant)} layout`}
            size="md"
            centered
        >
            {hidden.length === 0 ? (
                <Text size="sm" c="dimmed">
                    Every widget is on this layout.
                </Text>
            ) : (
                <Stack gap="xs">
                    {hidden.map((widget) => (
                        <Group
                            key={widget.id}
                            justify="space-between"
                            wrap="nowrap"
                            gap="sm"
                        >
                            <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
                                <ThemeIcon variant="light" color={color} radius="md">
                                    {createElement(widgetIcon(widget), { size: 16 })}
                                </ThemeIcon>
                                <Text size="sm" fw={500} lineClamp={1}>
                                    {widgetLabel(widget)}
                                </Text>
                            </Group>
                            <Button
                                size="xs"
                                variant="light"
                                color={color}
                                style={{ flexShrink: 0 }}
                                loading={showingId === widget.id}
                                onClick={() => show(widget.id)}
                            >
                                Add here
                            </Button>
                        </Group>
                    ))}
                </Stack>
            )}
        </Modal>
    );
}
