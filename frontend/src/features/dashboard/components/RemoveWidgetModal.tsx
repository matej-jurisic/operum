import { Button, Group, Modal, Stack, Text } from "@mantine/core";
import { useState } from "react";
import {
    DashboardWidgetDto,
    LayoutVariant,
    LayoutVariants,
} from "../types/DashboardDto";
import { isShownOn, layoutName } from "./dashboardGridLayout";
import { widgetLabel } from "./widgetLabel";

interface Props {
    widget: DashboardWidgetDto;
    variant: LayoutVariant;
    onRemoveFromLayout: (itemId: string) => Promise<void>;
    onDelete: (itemId: string) => Promise<void>;
    onClose: () => void;
}

export function RemoveWidgetModal({
    widget,
    variant,
    onRemoveFromLayout,
    onDelete,
    onClose,
}: Props) {
    const [pending, setPending] = useState<"layout" | "delete">();
    const elsewhere = Object.values(LayoutVariants).filter(
        (v) => v !== variant && isShownOn(widget, v),
    );

    const run = async (kind: "layout" | "delete") => {
        setPending(kind);
        try {
            await (kind === "layout" ? onRemoveFromLayout : onDelete)(widget.id);
            onClose();
        } finally {
            setPending(undefined);
        }
    };

    return (
        <Modal opened onClose={onClose} title={`Remove "${widgetLabel(widget)}"`} centered>
            <Stack gap="lg">
                <Text size="sm">
                    {elsewhere.length > 0
                        ? `Also on the ${elsewhere.map(layoutName).join(" and ")} layout.`
                        : "Not on any other layout, so it can still be added back from the hidden list."}
                </Text>
                <Group justify="flex-end" gap="xs">
                    <Button
                        variant="default"
                        loading={pending === "layout"}
                        disabled={pending === "delete"}
                        onClick={() => run("layout")}
                    >
                        Remove from {layoutName(variant)}
                    </Button>
                    <Button
                        color="red"
                        loading={pending === "delete"}
                        disabled={pending === "layout"}
                        onClick={() => run("delete")}
                    >
                        Delete everywhere
                    </Button>
                </Group>
            </Stack>
        </Modal>
    );
}
