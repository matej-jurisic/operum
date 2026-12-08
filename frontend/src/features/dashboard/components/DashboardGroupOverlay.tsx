import { TbLayoutColumns } from "react-icons/tb";
import { useMemo } from "react";
import { ActionIcon, Text } from "@mantine/core";
import { MdDelete, MdEdit } from "react-icons/md";
import type { Layout } from "@snapgridjs/react";
import {
  DashboardWidgetDto,
  LayoutVariant,
} from "../types/DashboardDto";
import {
  COLS,
  DashboardTileCallbacks,
  ROW_HEIGHT,
  VARIANTS,
  groupName,
  layoutToPixelRects,
} from "./dashboardGridLayout";
import { huggingShapePath, ShapeRect } from "./containerShape";
import "./DashboardGroupOverlay.css";

// A touch bigger than the widgets' own radius="md" corners (8px) so the hull reads as
// wrapping them, not competing with them.
const HUG_CORNER_RADIUS = 10;

interface GeometryProps {
  /** This group's members' own entries from the grid's own layout -- not recomputed here.
      Re-running compaction on just the members in isolation would pack them as if nothing
      else on the board existed, drifting from where they actually render (see NestedBoard/
      FlatBoard, which each compute one shared layout for every top-level widget and slice
      each group's members out of it). */
  layout: Layout;
  /** The grid's measured width -- members render on it directly now, so this overlay
      shares its coordinate space instead of measuring one of its own. */
  width: number;
  /** Which grid this group is rendered on: its column count and margin (desktop's root
      grid vs. the mobile flat board) come from this. */
  variant: LayoutVariant;
}

interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

// A line down the middle of each gap between two members that face each other across it,
// spanning only the stretch where they overlap.
function dividerSegments(rects: ShapeRect[], gap: number): Segment[] {
  const segments: Segment[] = [];
  const slack = gap + 2;
  for (const a of rects) {
    for (const b of rects) {
      if (a === b) continue;
      const dx = b.x - (a.x + a.w);
      if (dx >= 0 && dx <= slack) {
        const y1 = Math.max(a.y, b.y);
        const y2 = Math.min(a.y + a.h, b.y + b.h);
        const x = a.x + a.w + dx / 2;
        if (y2 > y1) segments.push({ x1: x, y1, x2: x, y2 });
      }
      const dy = b.y - (a.y + a.h);
      if (dy >= 0 && dy <= slack) {
        const x1 = Math.max(a.x, b.x);
        const x2 = Math.min(a.x + a.w, b.x + b.w);
        const y = a.y + a.h + dy / 2;
        if (x2 > x1) segments.push({ x1, y1: y, x2, y2: y });
      }
    }
  }
  return segments;
}

/** The pixel geometry of a group's shape, in the grid's own coordinate space. */
function useGroupHugGeometry({ layout, width, variant }: GeometryProps) {
  const margin = VARIANTS[variant].margin;

  const rects = useMemo(() => {
    if (width <= 0) return [];
    return [
      ...layoutToPixelRects(
        layout,
        width,
        COLS[variant],
        ROW_HEIGHT,
        margin,
        [0, 0],
      ).values(),
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps -- margin is derived from variant
  }, [layout, width, variant]);

  const hugPath = useMemo(
    // +2px slack absorbs layoutToPixelRects's own Math.round, so two widgets exactly one
    // grid gap apart still bridge even if rounding nudged their edges a pixel closer.
    () => huggingShapePath(rects, margin[0] + 2, HUG_CORNER_RADIUS),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- margin is derived from variant
    [rects, variant],
  );

  const dividers = useMemo(
    () => dividerSegments(rects, margin[0]),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- margin is derived from variant
    [rects, variant],
  );

  return { hugPath, dividers };
}

/** The shape that hugs a group's members (see containerShape.ts): rendered *before* the
    grid's own tiles in DOM order, so it paints behind them rather than covering their
    content (an opaque SVG fill painted after its siblings would otherwise sit on top). */
export function DashboardGroupHug({
  layout,
  width,
  variant,
  showDividers,
}: GeometryProps & { showDividers?: boolean }) {
  const { hugPath, dividers } = useGroupHugGeometry({ layout, width, variant });
  if (!hugPath) return null;

  return (
    <svg className="dashboard-group-hug" aria-hidden="true">
      <path d={hugPath} />
      {showDividers &&
        dividers.map((d, i) => (
          <line
            key={i}
            className="dashboard-group-divider"
            x1={d.x1}
            y1={d.y1}
            x2={d.x2}
            y2={d.y2}
          />
        ))}
    </svg>
  );
}

interface HeaderProps extends DashboardTileCallbacks {
  /** The Container item itself: carries the group's id/name, but no placement of its own. */
  group: DashboardWidgetDto;
  memberCount: number;
  isConfiguring: boolean;
  color: string | undefined;
}

/** The group's name/edit/remove header. Rendered as a static tile in the row the grid
    reserves above the group's members (see withGroupHeaders), so it never covers a widget.
    Renaming and membership are both handled by the edit dialog `onEdit` opens. */
export function DashboardGroupHeader({
  group,
  memberCount,
  isConfiguring,
  color,
  ...callbacks
}: HeaderProps) {
  const name = groupName(group);
  const hasName = name.length > 0;

  return (
    <div className="dashboard-group-header-tile">
      <div className="dashboard-group-header">
        <Text
          size="sm"
          fw={600}
          c={hasName ? undefined : "dimmed"}
          className="dashboard-group-title"
          title={name || "Group"}
        >
          {name || "Group"}
        </Text>
        {isConfiguring && callbacks.onDistributeGroup && memberCount > 1 && (
          <ActionIcon
            size="md"
            color={color}
            variant="outline"
            aria-label="Even out widths"
            title="Even out widths"
            onClick={() => callbacks.onDistributeGroup?.(group.id)}
          >
            <TbLayoutColumns size={18} />
          </ActionIcon>
        )}
        {isConfiguring && callbacks.onEdit && (
          <ActionIcon
            size="md"
            color={color}
            variant="outline"
            aria-label="Rename group"
            onClick={() => callbacks.onEdit?.(group.id)}
          >
            <MdEdit size={18} />
          </ActionIcon>
        )}
        {isConfiguring && callbacks.onRemove && (
          <ActionIcon
            size="md"
            color={color}
            variant="outline"
            aria-label="Remove group"
            onClick={() => callbacks.onRemove?.(group.id)}
          >
            <MdDelete size={18} />
          </ActionIcon>
        )}
      </div>
    </div>
  );
}
