import { ActionIcon } from "@mantine/core";
import { TbPin } from "react-icons/tb";

/** Arrange-mode header action that moves a widget into the board toolbar. */
export function PinActionIcon({
    itemId,
    color,
    onPin,
}: {
    itemId: string;
    color: string | undefined;
    onPin: (itemId: string) => void;
}) {
    return (
        <ActionIcon
            size="md"
            color={color}
            variant="outline"
            style={{ pointerEvents: "auto" }}
            aria-label="Pin to toolbar"
            title="Pin to toolbar"
            onClick={() => onPin(itemId)}
        >
            <TbPin size={18} />
        </ActionIcon>
    );
}
