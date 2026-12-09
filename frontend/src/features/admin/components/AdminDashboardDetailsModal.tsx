import { Badge, Divider, Group, Modal, Stack, Text } from "@mantine/core";
import { useEffect, useState } from "react";
import { adminController } from "../api/adminController";
import {
    AdminDashboardDetailsDto,
    AdminDashboardWidgetDto,
} from "../types/AdminDashboardDto";

interface Props {
    dashboardId: string;
    onClose: () => void;
}

const typeLabels: Record<string, string> = {
    analytic: "Chart",
    entries: "Entries table",
    quickAdd: "Quick-add button",
    filter: "Filter",
    header: "Header",
    divider: "Divider",
    note: "Note",
};

const widgetName = (widget: AdminDashboardWidgetDto) =>
    widget.name ?? widget.trackers[0] ?? typeLabels[widget.type] ?? widget.type;

const widgetKind = (widget: AdminDashboardWidgetDto) =>
    widget.resultType ?? typeLabels[widget.type] ?? widget.type;

export default function AdminDashboardDetailsModal({
    dashboardId,
    onClose,
}: Props) {
    const [dashboard, setDashboard] = useState<AdminDashboardDetailsDto>();

    useEffect(() => {
        adminController
            .getDashboard(dashboardId)
            .then((response) => setDashboard(response.data));
    }, [dashboardId]);

    if (!dashboard) {
        return null;
    }

    return (
        <Modal
            opened
            onClose={onClose}
            title={dashboard.name}
            size="lg"
            centered
        >
            <Stack gap="md">
                <Group gap="xs">
                    <Badge variant="outline">
                        Owned by: {dashboard.ownerName}
                    </Badge>
                </Group>

                <Divider label="Widgets" labelPosition="left" />
                {dashboard.widgets.length === 0 ? (
                    <Text size="sm" c="dimmed">
                        No widgets
                    </Text>
                ) : (
                    <Stack gap={8}>
                        {dashboard.widgets.map((widget) => (
                            <Group
                                key={widget.id}
                                gap="xs"
                                wrap="nowrap"
                                align="flex-start"
                            >
                                <Stack gap={0} flex={1} style={{ minWidth: 0 }}>
                                    <Text
                                        size="sm"
                                        lineClamp={1}
                                        className="wrapped-text"
                                    >
                                        {widgetName(widget)}
                                    </Text>
                                    {widget.trackers.length > 0 && (
                                        <Text
                                            size="xs"
                                            c="dimmed"
                                            lineClamp={1}
                                        >
                                            {widget.trackers.join(", ")}
                                        </Text>
                                    )}
                                </Stack>
                                <Badge size="xs" variant="light">
                                    {widgetKind(widget)}
                                </Badge>
                            </Group>
                        ))}
                    </Stack>
                )}
            </Stack>
        </Modal>
    );
}
