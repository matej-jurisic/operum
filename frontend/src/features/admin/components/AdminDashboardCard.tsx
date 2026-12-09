import {
    Badge,
    Card,
    Group,
    Stack,
    Text,
    ThemeIcon,
    Title,
} from "@mantine/core";
import { createElement } from "react";
import { resolveTrackerIcon } from "../../../shared/constants/TrackerIcons";
import { AdminDashboardDto } from "../types/AdminDashboardDto";

interface Props {
    dashboard: AdminDashboardDto;
    onOpen: () => void;
}

export default function AdminDashboardCard({ dashboard, onOpen }: Props) {
    const color = dashboard.color ?? "indigo";

    return (
        <Card
            withBorder
            shadow="sm"
            padding="lg"
            radius="md"
            style={{
                borderTop: `3px solid var(--mantine-color-${color}-5)`,
                cursor: "pointer",
            }}
            role="button"
            tabIndex={0}
            onClick={onOpen}
            onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onOpen();
                }
            }}
        >
            <Group gap="md" align="center" wrap="nowrap">
                <ThemeIcon
                    size={44}
                    radius="md"
                    variant="light"
                    color={color}
                    style={{ flexShrink: 0 }}
                >
                    {createElement(resolveTrackerIcon(dashboard.icon), {
                        size: 22,
                    })}
                </ThemeIcon>
                <Stack gap={4} flex={1} style={{ minWidth: 0 }}>
                    <Title order={4} lineClamp={1} className="wrapped-text">
                        {dashboard.name}
                    </Title>
                    <Text c="dimmed" size="xs">
                        {dashboard.widgetCount}{" "}
                        {dashboard.widgetCount === 1 ? "widget" : "widgets"}
                    </Text>
                    <Badge
                        variant="outline"
                        maw="100%"
                        style={{ alignSelf: "flex-start" }}
                    >
                        Owned by: {dashboard.ownerName}
                    </Badge>
                </Stack>
            </Group>
        </Card>
    );
}
