import { ActionIcon, Group } from "@mantine/core";
import { MdDelete, MdEdit } from "react-icons/md";
import { TbPinnedOff } from "react-icons/tb";

interface Props {
    itemId: string;
    color: string | undefined;
    onEdit?: (itemId: string) => void;
    onUnpin?: (itemId: string) => void;
    onRemove?: (itemId: string) => void;
}

/** Arrange-mode icons for a widget pinned to the board toolbar. */
export function ToolbarItemControls({ itemId, color, onEdit, onUnpin, onRemove }: Props) {
    return (
        <Group gap={4} wrap="nowrap" style={{ flexShrink: 0 }}>
            {onEdit && (
                <ActionIcon
                    size="sm"
                    color={color}
                    variant="subtle"
                    aria-label="Edit widget"
                    onClick={() => onEdit(itemId)}
                >
                    <MdEdit size={16} />
                </ActionIcon>
            )}
            {onUnpin && (
                <ActionIcon
                    size="sm"
                    color={color}
                    variant="subtle"
                    aria-label="Move to board"
                    title="Move to board"
                    onClick={() => onUnpin(itemId)}
                >
                    <TbPinnedOff size={16} />
                </ActionIcon>
            )}
            {onRemove && (
                <ActionIcon
                    size="sm"
                    color={color}
                    variant="subtle"
                    aria-label="Remove widget"
                    onClick={() => onRemove(itemId)}
                >
                    <MdDelete size={16} />
                </ActionIcon>
            )}
        </Group>
    );
}
