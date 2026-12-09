import {
  Button,
  Center,
  Group,
  Indicator,
  Stack,
  Text,
  ThemeIcon,
} from "@mantine/core";
import { createElement, useState } from "react";
import { TbPlus } from "react-icons/tb";
import {
  useCardLayout,
  useSyncedElementSize,
} from "../../analytics/components/cardSizing";
import { WidgetShell } from "../../analytics/components/WidgetShell";
import { resolveTrackerIcon } from "../../../shared/constants/TrackerIcons";
import { PinActionIcon } from "./PinActionIcon";
import { ToolbarItemControls } from "./ToolbarItemControls";
import QuickAddEntryDialog from "../../entries/components/QuickAddEntryDialog";
import { trackersController } from "../../trackers/api/trackersController";
import { TrackerDto } from "../../trackers/types/TrackerDto";
import { useDashboard } from "../context/DashboardContext";
import {
  QuickAddTrackerDto,
  QuickAddWidgetConfig,
} from "../types/DashboardDto";

interface Props {
  widgetId: string;
  config: QuickAddWidgetConfig;
  /** The name/color/icon to render the button with, resolved by the board itself —
        the card never fetches this just to draw its own button. */
  tracker: QuickAddTrackerDto | undefined;
  /** The board's color, used only if the tracker carries none of its own. */
  color: string | undefined;
  /** A placement-level override (EditWidgetModal), beating both the tracker's own color
        and the board's. */
  colorOverride?: string | null;
  isConfiguring: boolean;
  flat?: boolean;
  onRemove?: (itemId: string) => void;
  onPin?: (itemId: string) => void;
  /** Renders as a button in the board toolbar instead of a grid tile. */
  toolbar?: boolean;
  onUnpin?: (itemId: string) => void;
}

/** The dialog's fields are only fetched once the button is actually pressed. */
export function QuickAddWidgetCard({
  widgetId,
  config,
  tracker,
  color,
  colorOverride,
  isConfiguring,
  flat,
  onRemove,
  onPin,
  toolbar,
  onUnpin,
}: Props) {
  const layout = useCardLayout(true);
  const buttonBox = useSyncedElementSize<HTMLDivElement>(true);
  const [dialogTracker, setDialogTracker] = useState<TrackerDto>();
  const { refreshWidgets } = useDashboard();

  const trackerColor = colorOverride || tracker?.color || color;

  // As the widget shrinks: icon gives up room first, then its "+" badge, then the name
  // drops to one line.
  const measured = buttonBox.width > 0 && buttonBox.height > 0;
  const iconSize = measured
    ? Math.max(0, Math.min(40, buttonBox.height * 0.4, buttonBox.width * 0.55))
    : 40;
  const showIcon = !measured || iconSize >= 22;
  const showBadge = !measured || iconSize >= 34;
  const stackGap = iconSize >= 34 ? 6 : 4;
  const nameLines = measured && buttonBox.height < 48 ? 1 : 2;

  const handleOpen = async () => {
    const res = await trackersController.getTracker(config.trackerId);
    setDialogTracker(res.data);
  };

  // The shell's own border already disappears for an accent widget like this one in read
  // mode, but the button underneath always drew its own outline regardless -- inside a
  // group that outline just sits on top of the group's shared background instead of
  // blending into it. Arranging still gets the normal outline, matching every other widget.
  const flatRead = flat && !isConfiguring;

  const dialog = dialogTracker && (
    <QuickAddEntryDialog
      tracker={dialogTracker}
      onClose={() => setDialogTracker(undefined)}
      onCreated={refreshWidgets}
    />
  );

  if (toolbar) {
    return (
      <Group className="board-toolbar-item" gap={4} wrap="nowrap">
        <Button
          color={trackerColor}
          variant="light"
          radius="md"
          size="sm"
          disabled={!tracker}
          tabIndex={isConfiguring ? -1 : undefined}
          style={isConfiguring ? { pointerEvents: "none" } : undefined}
          leftSection={
            tracker && createElement(resolveTrackerIcon(tracker.icon), { size: 16 })
          }
          rightSection={<TbPlus size={14} />}
          onClick={handleOpen}
          title={tracker?.name ?? "Quick add"}
          aria-label={tracker?.name ?? "Quick add"}
        >
          <span className="board-toolbar-quickadd-label">
            {tracker?.name ?? "Quick add"}
          </span>
        </Button>
        {isConfiguring && (
          <ToolbarItemControls
            itemId={widgetId}
            color={trackerColor}
            onUnpin={onUnpin}
            onRemove={onRemove}
          />
        )}
        {dialog}
      </Group>
    );
  }

  return (
    <WidgetShell
      layout={layout}
      fillHeight
      flat={flat}
      isConfiguring={isConfiguring}
      color={trackerColor}
      itemId={widgetId}
      onRemove={onRemove}
      title={tracker?.name ?? "Quick add"}
      compactHeader
      accent
      padding={0}
      bodyProps={{
        justify: "center",
        h: "100%",
        style: { position: "relative" },
      }}
      headerActions={
        isConfiguring &&
        onPin && (
          <PinActionIcon itemId={widgetId} color={trackerColor} onPin={onPin} />
        )
      }
      after={dialog}
    >
      <Center
        ref={buttonBox.ref}
        style={{ flex: 1, minHeight: 0, width: "100%", zIndex: 1 }}
      >
        {tracker ? (
          <Button
            color={trackerColor}
            disabled={isConfiguring}
            variant={flatRead ? "subtle" : "outline"}
            radius="md"
            w={"100%"}
            h={"100%"}
            p={8}
            style={{
              pointerEvents: isConfiguring ? "none" : "all",
            }}
            onClick={handleOpen}
          >
            <Stack align="center" gap={stackGap} maw="100%">
              {showIcon &&
                (showBadge ? (
                  <Indicator
                    label={<TbPlus size={10} />}
                    color={trackerColor}
                    size={16}
                    offset={2}
                  >
                    <ThemeIcon
                      size={iconSize}
                      radius="xl"
                      variant="light"
                      color={trackerColor}
                    >
                      {createElement(resolveTrackerIcon(tracker.icon), {
                        size: iconSize * 0.5,
                      })}
                    </ThemeIcon>
                  </Indicator>
                ) : (
                  <ThemeIcon
                    size={iconSize}
                    radius="xl"
                    variant="light"
                    color={trackerColor}
                  >
                    {createElement(resolveTrackerIcon(tracker.icon), {
                      size: iconSize * 0.5,
                    })}
                  </ThemeIcon>
                ))}
              <Text
                fw={500}
                size="sm"
                ta="center"
                lineClamp={nameLines}
                style={{ lineHeight: 1.3, maxWidth: "100%" }}
              >
                {tracker.name}
              </Text>
            </Stack>
          </Button>
        ) : (
          <Text size="sm" c="dimmed" ta="center">
            This tracker is no longer available.
          </Text>
        )}
      </Center>
    </WidgetShell>
  );
}
