import { ActionIcon, Group, Text } from "@mantine/core";
import { ReactNode } from "react";
import { MdDelete, MdEdit } from "react-icons/md";
import { CardLayout, CARD_HEADER_CLASS } from "./cardSizing";

interface Props {
  title: string;
  layout: CardLayout;
  color: string | undefined;
  isConfiguring: boolean;
  analyticId: string;
  onRemove?: (analyticId: string) => void;
  onEdit?: (analyticId: string) => void;
  titleAdornment?: ReactNode;
  actions?: ReactNode;
  compact?: boolean;
}

export function AnalyticCardHeader({
  title,
  layout,
  color,
  isConfiguring,
  analyticId,
  onRemove,
  onEdit,
  titleAdornment,
  actions,
  compact,
}: Props) {
  return (
    <Group
      className={CARD_HEADER_CLASS}
      justify={compact ? "flex-end" : "space-between"}
      align="flex-start"
      wrap="nowrap"
      w="100%"
      h={compact ? "100%" : "auto"}
      gap="xs"
      pos={compact ? "absolute" : "inherit"}
      top={compact ? 0 : undefined}
      left={compact ? 0 : undefined}
      style={{
        zIndex: compact && isConfiguring ? 10 : "auto",
        // Disabled here so the empty compact header doesn't block taps to what's under it; icons opt back in below.
        pointerEvents: compact ? "none" : undefined,
        padding: compact ? 4 : undefined,
      }}
    >
      {!compact && (
        <Group
          align="flex-start"
          gap="xs"
          wrap="nowrap"
          miw={0}
          style={{ flex: 1 }}
        >
          <Text
            size="sm"
            truncate="end"
            mb={layout.isCompact ? 0 : "sm"}
            // minWidth: 0 is required for the ellipsis truncation to work with flex: 1.
            style={{ flex: 1, minWidth: 0 }}
            title={title}
          >
            {title}
          </Text>
          {titleAdornment}
        </Group>
      )}
      <Group gap="xs" wrap="nowrap" align="center" style={{ flexShrink: 0 }}>
        {actions}
        {isConfiguring && onEdit && (
          <ActionIcon
            size="md"
            color={color}
            variant="outline"
            style={{ pointerEvents: "auto" }}
            onClick={() => onEdit(analyticId)}
            aria-label="Edit widget"
          >
            <MdEdit size={18} />
          </ActionIcon>
        )}
        {isConfiguring && onRemove && (
          <ActionIcon
            size="md"
            color={color}
            variant="outline"
            style={{ pointerEvents: "auto" }}
            onClick={() => onRemove(analyticId)}
            aria-label="Remove widget"
          >
            <MdDelete size={18} />
          </ActionIcon>
        )}
      </Group>
    </Group>
  );
}
