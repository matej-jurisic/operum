import {
  DashboardItemDisplayMode,
  DashboardLayoutItemDto,
  DashboardWidgetDto,
  DashboardWidgetLayoutDto,
  LayoutVariant,
  LayoutVariants,
  SaveTabsContainerDto,
  WidgetTypes,
  parseTextWidgetConfig,
} from "../types/DashboardDto";
import type { Layout, LayoutItem } from "@snapgridjs/react";
import { noCompactor, verticalCompactor } from "@snapgridjs/react";
import type { ShapeRect } from "./containerShape";

/** Kept in step with DashboardGrid.Columns on the backend: a stored x/w is in these. */
export const DASHBOARD_GRID_COLUMNS = 24;

/** Kept in step with DashboardGrid.TabletColumns. */
export const DASHBOARD_TABLET_GRID_COLUMNS = 12;

/** Kept in step with DashboardGrid.MobileColumns. */
export const DASHBOARD_MOBILE_GRID_COLUMNS = 4;

/** The outer width of the frame the board is boxed into when the mobile layout is arranged
    from a desktop-width screen. Well inside the 900px narrow breakpoint; the grid itself
    renders a 16px inset narrower, matching a real phone. */
export const MOBILE_PREVIEW_WIDTH = 400;

/** Same idea for the tablet layout; inside the tablet breakpoint range. */
export const TABLET_PREVIEW_WIDTH = 800;

// Effective snap step is rowHeight + margin (18px). See migration HalveDashboardGridRowHeight,
// which doubled every stored y/h to keep existing boards on the same pixels.
export const ROW_HEIGHT = 2;
const MIN_WIDTH = 2;
const MIN_HEIGHT = 2;
const FALLBACK_HEIGHT = 24;

export const DRAG_HANDLE_CLASS = "dashboard-drag-handle";

// Everything a user can press inside a card stays pressable while the board is arranged.
export const DRAG_CANCEL_SELECTOR =
  "button, a, input, .mantine-ActionIcon-root";

// Must match VARIANTS[Desktop].margin, not just look reasonable: with a 2px row height a
// smaller gap here would render a dragged-in widget at a fraction of its board height.
export const CONTAINER_MARGIN: [number, number] = [16, 16];

// Matches CONTAINER_MARGIN and the board's margin so the gap is the same everywhere.
// Applied as the grid's own padding, not CSS, so the measured width matches what renders.
export const CONTAINER_PADDING: [number, number] = [16, 16];

/** The key a grid's pending layout is stashed under while a save is being assembled: a
    container's id, or this for the board itself. */
export const ROOT_KEY = "__root__";

// Breakpoint names double as the variant an arrangement is stored under, so the grid
// reported here is also the grid a placement gets saved to.
const BREAKPOINTS: Record<LayoutVariant, number> = {
  [LayoutVariants.Desktop]: 900,
  [LayoutVariants.Tablet]: 600,
  [LayoutVariants.Mobile]: 0,
};

export const COLS: Record<LayoutVariant, number> = {
  [LayoutVariants.Desktop]: DASHBOARD_GRID_COLUMNS,
  [LayoutVariants.Tablet]: DASHBOARD_TABLET_GRID_COLUMNS,
  [LayoutVariants.Mobile]: DASHBOARD_MOBILE_GRID_COLUMNS,
};

/** Everything else the two grids do differently. */
export interface VariantConfig {
  /** Gap between cells. A phone cannot spare 16px of it beside every widget. */
  margin: [number, number];
  /** Width of a widget with no placement yet (added before the board was ever arranged). */
  fallbackWidth: number;
  /** Selector for the only part of a widget a drag may start from. The narrow grid needs
      one so a touch-drag doesn't swallow the board's scroll gesture. */
  dragHandle?: string;
}

export const VARIANTS: Record<LayoutVariant, VariantConfig> = {
  [LayoutVariants.Desktop]: {
    margin: [16, 16],
    fallbackWidth: 12,
  },
  // Desktop's vertical gap, so a height carried over from desktop renders the same.
  [LayoutVariants.Tablet]: {
    margin: [16, 16],
    fallbackWidth: 6,
    dragHandle: `.${DRAG_HANDLE_CLASS}`,
  },
  [LayoutVariants.Mobile]: {
    margin: [8, 8],
    fallbackWidth: DASHBOARD_MOBILE_GRID_COLUMNS,
    dragHandle: `.${DRAG_HANDLE_CLASS}`,
  },
};

/** Picks the widest breakpoint whose floor the width clears. */
export const variantForWidth = (width: number): LayoutVariant => {
  const byWidest = (
    Object.entries(BREAKPOINTS) as [LayoutVariant, number][]
  ).sort(([, a], [, b]) => b - a);
  const match = byWidest.find(([, floor]) => width >= floor);
  return (match ?? byWidest[byWidest.length - 1])[0];
};

export const placementOf = (
  widget: DashboardWidgetDto,
  variant: LayoutVariant,
): DashboardWidgetLayoutDto =>
  variant === LayoutVariants.Mobile
    ? widget.mobileLayout
    : variant === LayoutVariants.Tablet
      ? widget.tabletLayout
      : widget.layout;

export const isShownOn = (widget: DashboardWidgetDto, variant: LayoutVariant) =>
  placementOf(widget, variant)?.displayMode !== DashboardItemDisplayMode.Hidden;

const LAYOUT_NAMES: Record<LayoutVariant, string> = {
  [LayoutVariants.Desktop]: "desktop",
  [LayoutVariants.Tablet]: "tablet",
  [LayoutVariants.Mobile]: "mobile",
};

export const layoutName = (variant: LayoutVariant) => LAYOUT_NAMES[variant];

/** A group owns no placement, so it is never listed. */
export const notOnLayout = (widgets: DashboardWidgetDto[], variant: LayoutVariant) =>
  widgets.filter((w) => w.type !== WidgetTypes.Container && !isShownOn(w, variant));

/** A single mode applied to every layout, for a widget being created. */
export const sameModeEverywhere = (mode: DashboardItemDisplayMode) => ({
  displayMode: mode,
  tabletDisplayMode: mode,
  mobileDisplayMode: mode,
});

/** `variant` decides which stored placement is read. `height` overrides the stored h, for
    a widget sized to its content. */
export const toLayoutItem = (
  widget: DashboardWidgetDto,
  index: number,
  variant: LayoutVariant,
  cols: number,
  height?: number,
): LayoutItem => {
  const placement = placementOf(widget, variant);
  const placed = placement && placement.w > 0 && placement.h > 0;

  const fallbackWidth = Math.min(VARIANTS[variant].fallbackWidth, cols);
  const perRow = Math.max(1, Math.floor(cols / fallbackWidth));

  return {
    i: widget.id,
    x: placed ? placement.x : (index % perRow) * fallbackWidth,
    y: placed ? placement.y : Math.floor(index / perRow) * FALLBACK_HEIGHT,
    w: placed ? Math.min(placement.w, cols) : fallbackWidth,
    h: height ?? (placed ? placement.h : FALLBACK_HEIGHT),
    minW: Math.min(MIN_WIDTH, cols),
    minH: MIN_HEIGHT,
  };
};

/** The grid's compactor: a free layout keeps every widget where it was dropped. */
export const compactorFor = (free: boolean) =>
  free ? noCompactor : verticalCompactor;

const overlaps = (a: LayoutItem, b: LayoutItem) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Leaves gaps alone, only moving a widget down far enough to clear one above it. */
function pushDownOverlaps(items: Layout, cols: number): Layout {
  const placed: LayoutItem[] = [];
  const ordered = [...items].sort((a, b) => a.y - b.y || a.x - b.x);
  for (const source of ordered) {
    const item = { ...source, x: Math.max(0, Math.min(source.x, cols - source.w)) };
    let blocker = placed.find((p) => overlaps(p, item));
    while (blocker) {
      item.y = blocker.y + blocker.h;
      blocker = placed.find((p) => overlaps(p, item));
    }
    placed.push(item);
  }
  const byId = new Map(placed.map((it) => [it.i, it]));
  return items.map((it) => byId.get(it.i) ?? it);
}

/** The stored layout is never recompacted server-side, so gaps from deleted/hidden/moved
    widgets are closed here on the way in (a free layout only resolves overlaps).
    minW/minH aren't carried through the compactor, so re-attach them. */
export function compactLayout(items: Layout, cols: number, free = false): Layout {
  if (free) return pushDownOverlaps(items, cols);
  const constraintsById = new Map(items.map((it) => [it.i, it]));
  return verticalCompactor.compact(items, cols).map((it) => {
    const src = constraintsById.get(it.i);
    return src ? { ...it, minW: src.minW, minH: src.minH } : it;
  });
}

/** The packed grid-unit layout for a set of widgets, exactly as the grid that renders
    them computes it (desktop's root grid or the mobile flat board). */
export const layoutFor = (
  widgets: DashboardWidgetDto[],
  variant: LayoutVariant,
  cols: number,
  free = false,
  heights?: ReadonlyMap<string, number>,
): Layout =>
  compactLayout(
    widgets.map((widget, index) =>
      toLayoutItem(widget, index, variant, cols, heights?.get(widget.id)),
    ),
    cols,
    free,
  );

/** Grid rows a widget needs to show `px` of content at this grid's vertical gap. */
export const rowsForPixels = (px: number, variant: LayoutVariant) => {
  const gap = VARIANTS[variant].margin[1];
  return Math.max(MIN_HEIGHT, Math.ceil((px + gap) / (ROW_HEIGHT + gap)));
};

export const groupName = (group: DashboardWidgetDto) =>
  parseTextWidgetConfig(group.config)?.text.trim() || "";

/** Whether a group shows a header at all: always while arranging, otherwise only once named. */
export const hasGroupHeader = (group: DashboardWidgetDto, isConfiguring: boolean) =>
  isConfiguring || groupName(group).length > 0;

const GROUP_HEADER_KEY_PREFIX = "group-header:";

export const groupHeaderKey = (groupId: string) =>
  `${GROUP_HEADER_KEY_PREFIX}${groupId}`;

export const isGroupHeaderKey = (key: string) =>
  key.startsWith(GROUP_HEADER_KEY_PREFIX);

// A row of buttons while arranging, just the name otherwise.
const GROUP_HEADER_PX_ARRANGING = 38;
const GROUP_HEADER_PX_READING = 32;

export const groupHeaderRows = (variant: LayoutVariant, isConfiguring: boolean) =>
  rowsForPixels(
    isConfiguring ? GROUP_HEADER_PX_ARRANGING : GROUP_HEADER_PX_READING,
    variant,
  );

export interface GroupHeaderSlot {
  groupId: string;
  memberIds: ReadonlySet<string>;
}

/** Opens a static row above each group's members for its header, so the header never
    covers another widget. Takes and returns packed layouts; undo with withoutGroupHeaders
    before saving. */
export function withGroupHeaders(
  layout: Layout,
  groups: GroupHeaderSlot[],
  rows: number,
  cols: number,
  free: boolean,
): Layout {
  const slots = groups.flatMap(({ groupId, memberIds }) => {
    const members = layout.filter((it) => memberIds.has(it.i));
    if (members.length === 0) return [];
    const x = Math.min(...members.map((it) => it.x));
    const right = Math.max(...members.map((it) => it.x + it.w));
    return [{ groupId, x, w: right - x, y: Math.min(...members.map((it) => it.y)) }];
  });
  if (slots.length === 0) return layout;

  const headersAt = (y: number, inclusive: boolean) =>
    slots.filter((s) => (inclusive ? s.y <= y : s.y < y)).length;

  const shifted = layout.map((it) => ({
    ...it,
    y: it.y + rows * headersAt(it.y, true),
  }));
  const headers: LayoutItem[] = slots.map((s) => ({
    i: groupHeaderKey(s.groupId),
    x: s.x,
    y: s.y + rows * headersAt(s.y, false),
    w: s.w,
    h: rows,
  }));

  return compactLayout([...headers, ...shifted], cols, free).map((it) =>
    isGroupHeaderKey(it.i) ? { ...it, static: true } : it,
  );
}

/** Inverse of withGroupHeaders: drops the header rows, back to stored coordinates. */
export function withoutGroupHeaders(layout: Layout): Layout {
  const headers = layout.filter((it) => isGroupHeaderKey(it.i));
  if (headers.length === 0) return layout;
  return layout
    .filter((it) => !isGroupHeaderKey(it.i))
    .map((it) => {
      const above = headers.reduce(
        (sum, h) => (h.y + h.h <= it.y ? sum + h.h : sum),
        0,
      );
      return { ...it, y: Math.max(0, it.y - above) };
    });
}

/** Mirrors react-grid-layout's own item-positioning math (colWidth from the container
    width, then each item's top/left/width/height from its grid units) so the pixel rects
    line up exactly with what the grid actually renders. Kept in sync with
    calcGridItemPosition in react-grid-layout/core, which @snapgridjs builds on. */
export const layoutToPixelRects = (
  layout: Layout,
  containerWidth: number,
  cols: number,
  rowHeight: number,
  margin: [number, number],
  containerPadding: [number, number],
): Map<string, ShapeRect> => {
  const colWidth = (containerWidth - margin[0] * (cols - 1) - containerPadding[0] * 2) / cols;
  const map = new Map<string, ShapeRect>();
  for (const item of layout) {
    const x = Math.round((colWidth + margin[0]) * item.x + containerPadding[0]);
    const y = Math.round((rowHeight + margin[1]) * item.y + containerPadding[1]);
    const w = Math.round(colWidth * item.w + Math.max(0, item.w - 1) * margin[0]);
    const h = Math.round(rowHeight * item.h + Math.max(0, item.h - 1) * margin[1]);
    map.set(item.i, { x, y, w, h });
  }
  return map;
};

/** Splits each row of `items` (widgets sharing a top edge) into equal widths across the
    span the row already covers, and lines the row up to its tallest widget. */
export function distributeEvenly(items: Layout): Layout {
  const rows = new Map<number, LayoutItem[]>();
  for (const item of items) rows.set(item.y, [...(rows.get(item.y) ?? []), item]);

  const result: LayoutItem[] = [];
  for (const row of rows.values()) {
    const sorted = [...row].sort((a, b) => a.x - b.x);
    const start = sorted[0].x;
    const span = Math.max(...sorted.map((it) => it.x + it.w)) - start;
    const base = Math.floor(span / sorted.length);
    if (sorted.length < 2 || base < MIN_WIDTH) {
      result.push(...sorted);
      continue;
    }
    const extra = span - base * sorted.length;
    const h = Math.max(...sorted.map((it) => it.h));
    let x = start;
    sorted.forEach((it, index) => {
      const w = base + (index < extra ? 1 : 0);
      result.push({ ...it, x, w, h });
      x += w;
    });
  }
  return result;
}

export const toLayoutDto = (
  layout: Layout,
  parentItemId: string | null,
  parentTabId: string | null = null,
): DashboardLayoutItemDto[] =>
  layout.map((item) => ({
    itemId: item.i,
    parentItemId,
    parentTabId,
    x: item.x,
    y: item.y,
    w: item.w,
    h: item.h,
  }));

export interface DashboardTileCallbacks {
  onRemove?: (itemId: string) => void;
  onEdit?: (itemId: string) => void;
  onEntryClick?: (entryId: string) => void;
  onFilterSetValues?: (
    itemId: string,
    values: Record<string, string | null>,
  ) => void;
  /** Saves a tabs container's title + tab list (add / rename / reorder / delete). */
  onSaveTabsContainer?: (itemId: string, dto: SaveTabsContainerDto) => void;
  /** Filter/QuickAdd only: moves the widget into the board toolbar. */
  onPin?: (itemId: string) => void;
  /** Auto-height widgets report the pixel height their content needs. */
  onContentHeight?: (itemId: string, px: number) => void;
  /** Group only: evens out its members' widths row by row on the grid being arranged. */
  onDistributeGroup?: (groupId: string) => void;
}
