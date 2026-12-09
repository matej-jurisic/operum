import {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { MdDragIndicator } from "react-icons/md";
import { DragDropProvider } from "@dnd-kit/react";
import { DragDropManager } from "@dnd-kit/dom";
import {
  GridLayout,
  Layout,
  LayoutItem,
  useContainerWidth,
  useGridContainer,
  useGridItem,
  useGridPlaceholder,
  useGridResizeHandle,
} from "@snapgridjs/react";
import {
  DashboardItemDisplayMode,
  DashboardLayoutItemDto,
  DashboardWidgetDto,
  LayoutVariant,
  LayoutVariants,
  WidgetTypes,
} from "../types/DashboardDto";
import {
  COLS,
  CONTAINER_PADDING,
  DASHBOARD_GRID_COLUMNS,
  DRAG_CANCEL_SELECTOR,
  DRAG_HANDLE_CLASS,
  DashboardTileCallbacks,
  ROOT_KEY,
  ROW_HEIGHT,
  VARIANTS,
  GroupHeaderSlot,
  compactLayout,
  compactorFor,
  distributeEvenly,
  groupHeaderKey,
  groupHeaderRows,
  hasGroupHeader,
  isShownOn,
  layoutFor,
  rowsForPixels,
  toLayoutDto,
  toLayoutItem,
  variantForWidth,
  withGroupHeaders,
  withoutGroupHeaders,
} from "./dashboardGridLayout";
import "./DashboardGrid.css";
import { DashboardWidget } from "./DashboardWidget";
import { DashboardGroupHeader, DashboardGroupHug } from "./DashboardGroupOverlay";
import { TabsContainerTile } from "./TabsContainerTile";

interface Props extends DashboardTileCallbacks {
  widgets: DashboardWidgetDto[];
  color: string | undefined;
  isConfiguring: boolean;
  /** Arrange mode only: off renders group headers as they read, so the layout matches. */
  showGroupActions: boolean;
  /** Widgets stay where they are dropped instead of floating up. */
  freeLayout: boolean;
  /** Boxes the board to a device-width frame so that layout renders and drags save to it,
      whatever the real viewport is. Arrange mode only. */
  preview?: LayoutVariant | null;
  /** The layout actually rendered, as the board's width or the preview decides it. */
  onVariantChange?: (variant: LayoutVariant) => void;
  onLayoutSave: (
    variant: LayoutVariant,
    layout: DashboardLayoutItemDto[],
  ) => void;
}

interface BoardGridSettings {
  free: boolean;
  /** Grid rows for every auto-height widget whose content has been measured. */
  heights: ReadonlyMap<string, number>;
}

const BoardGridContext = createContext<BoardGridSettings>({
  free: false,
  heights: new Map(),
});

export function DashboardGrid({
  widgets: allWidgets,
  color,
  isConfiguring,
  showGroupActions,
  freeLayout,
  preview = null,
  onVariantChange,
  onLayoutSave,
  ...callbacks
}: Props) {
  // Renders only once `mounted`, so it never lays out at the hook's default width first.
  const { width, containerRef, mounted } = useContainerWidth();
  // Pinned widgets live in the board toolbar, on no grid.
  const widgets = useMemo(
    () => allWidgets.filter((w) => !w.pinned),
    [allWidgets],
  );
  const variant = preview ?? variantForWidth(width);

  useEffect(() => {
    if (mounted) onVariantChange?.(variant);
  }, [mounted, variant, onVariantChange]);

  const [contentPx, setContentPx] = useState<ReadonlyMap<string, number>>(
    () => new Map(),
  );
  const onContentHeight = useCallback((itemId: string, px: number) => {
    setContentPx((current) =>
      Math.abs((current.get(itemId) ?? -1) - px) < 1
        ? current
        : new Map(current).set(itemId, px),
    );
  }, []);

  const settings = useMemo<BoardGridSettings>(() => {
    const heights = new Map<string, number>();
    for (const w of widgets) {
      const px = contentPx.get(w.id);
      if (w.autoHeight && px !== undefined)
        heights.set(w.id, rowsForPixels(px, variant));
    }
    return { free: freeLayout, heights };
  }, [widgets, contentPx, variant, freeLayout]);

  const boardProps = {
    widgets,
    width,
    color,
    isConfiguring,
    groupActions: isConfiguring && showGroupActions,
    onLayoutSave,
    ...callbacks,
    onContentHeight,
  };

  const board = (
    <div ref={containerRef}>
      {mounted && (
        <BoardGridContext.Provider value={settings}>
          {variant === LayoutVariants.Desktop ? (
            <NestedBoard {...boardProps} />
          ) : (
            <FlatBoard variant={variant} {...boardProps} />
          )}
        </BoardGridContext.Provider>
      )}
    </div>
  );

  // The measured element stays padding-free so the width the grid is handed matches what
  // it renders into; the frame carries the border and inset instead.
  if (preview === LayoutVariants.Mobile)
    return <div className="dashboard-mobile-frame">{board}</div>;
  return board;
}

interface BoardProps extends DashboardTileCallbacks {
  widgets: DashboardWidgetDto[];
  width: number;
  color: string | undefined;
  isConfiguring: boolean;
  groupActions: boolean;
  onLayoutSave: (
    variant: LayoutVariant,
    layout: DashboardLayoutItemDto[],
  ) => void;
}

/** Groups that show a header and still have members on this grid. */
function groupsWithHeaders(
  groups: DashboardWidgetDto[],
  childrenByGroup: ReadonlyMap<string, DashboardWidgetDto[]>,
  isConfiguring: boolean,
): GroupHeaderSlot[] {
  return groups
    .filter((group) => hasGroupHeader(group, isConfiguring))
    .flatMap((group) => {
      const members = childrenByGroup.get(group.id) ?? [];
      return members.length === 0
        ? []
        : [{ groupId: group.id, memberIds: new Set(members.map((m) => m.id)) }];
    });
}

/** A group's members evened out, in stored coordinates (without the header rows). */
function distributedInStoredRows(displayed: Layout, members: Layout): Layout {
  const ids = new Set(members.map((m) => m.i));
  const evened = new Map(distributeEvenly(members).map((m) => [m.i, m]));
  return withoutGroupHeaders(displayed.map((it) => evened.get(it.i) ?? it)).filter(
    (it) => ids.has(it.i),
  );
}

// -- The narrow grids -------------------------------------------------------------------
// A phone flattens containers away: every widget sits on one grid in reading
// order. A TabsContainer's tab structure has no flat equivalent, so its children just join
// the flow with no trace of the tabs left. A Container is different: it owns no placement
// of its own on any grid, so its members already flow here independently via their own
// mobileLayout -- only the hug shape around them is drawn in, the same grouping tag as desktop.

function FlatBoard({
  variant,
  widgets,
  width,
  color,
  isConfiguring,
  groupActions,
  onLayoutSave,
  ...callbacks
}: BoardProps & { variant: LayoutVariant }) {
  const config = VARIANTS[variant];
  const cols = COLS[variant];
  const { free, heights } = useContext(BoardGridContext);

  // Containers and tabs containers are flattened away (children join the flow); widgets
  // not on this layout are dropped.
  const shown = useMemo(
    () =>
      widgets.filter(
        (w) =>
          w.type !== WidgetTypes.Container &&
          w.type !== WidgetTypes.TabsContainer &&
          isShownOn(w, variant),
      ),
    [widgets, variant],
  );

  const groupIds = useMemo(
    () =>
      new Set(
        widgets.filter((w) => w.type === WidgetTypes.Container).map((w) => w.id),
      ),
    [widgets],
  );

  const { groups, childrenByGroup, groupMemberIds } = useMemo(() => {
    const groupList = widgets.filter((w) => w.type === WidgetTypes.Container);
    const byGroup = new Map<string, DashboardWidgetDto[]>();
    const memberIds = new Set<string>();
    for (const w of shown) {
      if (!w.parentItemId || !groupIds.has(w.parentItemId)) continue;
      const list = byGroup.get(w.parentItemId) ?? [];
      list.push(w);
      byGroup.set(w.parentItemId, list);
      memberIds.add(w.id);
    }
    return { groups: groupList, childrenByGroup: byGroup, groupMemberIds: memberIds };
  }, [widgets, shown, groupIds]);

  const headerGroups = useMemo(
    () => groupsWithHeaders(groups, childrenByGroup, groupActions),
    [groups, childrenByGroup, groupActions],
  );

  // The stored y is never recompacted server-side when the wide grid's container tree
  // changes, so a widget moved into a container there can leave a hole here. compactLayout closes it.
  const layout = useMemo(
    () =>
      withGroupHeaders(
        layoutFor(shown, variant, cols, free, heights),
        headerGroups,
        groupHeaderRows(variant, groupActions),
        cols,
        free,
      ),
    [shown, variant, cols, free, heights, headerGroups, groupActions],
  );

  const layoutById = useMemo(
    () => new Map(layout.map((item) => [item.i, item])),
    [layout],
  );
  const layoutForGroup = (groupId: string): Layout =>
    (childrenByGroup.get(groupId) ?? [])
      .map((member) => layoutById.get(member.id))
      .filter((item): item is LayoutItem => item != null);

  const handleArranged = (newLayout: Layout) => {
    if (!isConfiguring) return;
    onLayoutSave(variant, toLayoutDto(withoutGroupHeaders(newLayout), null));
  };

  const distributeGroup = (groupId: string) =>
    onLayoutSave(
      variant,
      toLayoutDto(distributedInStoredRows(layout, layoutForGroup(groupId)), null),
    );

  return (
    <div className="dashboard-root-grid">
      {groups.map((group) => (
        <DashboardGroupHug
          key={group.id}
          layout={layoutForGroup(group.id)}
          width={width}
          variant={variant}
          showDividers={group.dividers}
        />
      ))}
      <GridLayout
        className={`dashboard-grid${isConfiguring ? " is-editing" : ""}`}
        width={width}
        layout={layout}
        gridConfig={{
          cols,
          rowHeight: ROW_HEIGHT,
          margin: config.margin,
          containerPadding: [0, 0],
        }}
        compactor={compactorFor(free)}
        isDraggable={isConfiguring}
        isResizable={isConfiguring}
        dragConfig={{
          enabled: isConfiguring,
          bounded: true,
          handle: config.dragHandle,
          cancel: DRAG_CANCEL_SELECTOR,
        }}
        resizeConfig={{ enabled: isConfiguring }}
        onLayoutChange={handleArranged}
      >
        {groups
          .filter((group) => headerGroups.some((h) => h.groupId === group.id))
          .map((group) => (
            <div key={groupHeaderKey(group.id)}>
              <DashboardGroupHeader
                group={group}
                memberCount={childrenByGroup.get(group.id)?.length ?? 0}
                isConfiguring={groupActions}
                color={color}
                {...callbacks}
                onDistributeGroup={distributeGroup}
              />
            </div>
          ))}
        {shown.map((widget) => (
          <div key={widget.id} className="dashboard-widget">
            {isConfiguring && config.dragHandle && (
              <div className={DRAG_HANDLE_CLASS} aria-hidden="true">
                <MdDragIndicator size={18} />
              </div>
            )}
            <DashboardWidget
              widget={widget}
              variant={variant}
              color={color}
              isConfiguring={isConfiguring}
              flat={groupMemberIds.has(widget.id)}
              {...callbacks}
            />
          </div>
        ))}
      </GridLayout>
    </div>
  );
}

// -- The wide grid ---------------------------------------------------------------------
// Every grid on the board (root + one per container) shares a single dnd-kit provider,
// which lets a widget be dragged from one into another.

function NestedBoard({
  widgets,
  width,
  color,
  isConfiguring,
  groupActions,
  onLayoutSave,
  ...callbacks
}: BoardProps) {
  // A TabsContainer still owns its own nested per-tab grids -- a real tile with real
  // coordinate space, unlike a Container (see below).
  const tabsContainerIds = useMemo(
    () =>
      new Set(
        widgets
          .filter((w) => w.type === WidgetTypes.TabsContainer)
          .map((w) => w.id),
      ),
    [widgets],
  );

  // A Container owns no tile or coordinate space of its own anymore: it's a grouping tag
  // on widgets that render directly on the root grid, drawn as a hug-shape overlay behind
  // them (DashboardGroupOverlay) instead of a bordered tile around a nested sub-grid.
  const groupIds = useMemo(
    () =>
      new Set(
        widgets.filter((w) => w.type === WidgetTypes.Container).map((w) => w.id),
      ),
    [widgets],
  );

  const {
    topWidgets,
    groups,
    childrenByTabsContainer,
    childrenByGroup,
    groupMemberIds,
    groupOf,
  } = useMemo(() => {
    // A stale tabs-container parent (deleted out from under it) falls back to the board.
    const tabsParentOf = (w: DashboardWidgetDto) =>
      w.parentItemId && tabsContainerIds.has(w.parentItemId)
        ? w.parentItemId
        : null;

    const top: DashboardWidgetDto[] = [];
    const groupList: DashboardWidgetDto[] = [];
    const byTabsContainer = new Map<string, DashboardWidgetDto[]>();
    const byGroup = new Map<string, DashboardWidgetDto[]>();
    const memberIds = new Set<string>();
    // A root-grid item's current group tag, so an ordinary arrange save (which reports the
    // grid's whole layout, not just the moved item) can carry every item's tag forward
    // unchanged instead of the save's own single parentItemId clobbering all of them.
    const groupById = new Map<string, string | null>();

    for (const w of widgets) {
      // A Container owns no tile of its own -- drawn as an overlay instead, never a grid item.
      if (w.type === WidgetTypes.Container) {
        groupList.push(w);
        continue;
      }

      const tabsParent = tabsParentOf(w);

      // Hidden widgets are dropped entirely; reached from the board's hidden-widgets list.
      if (w.layout.displayMode === DashboardItemDisplayMode.Hidden) continue;

      if (tabsParent !== null) {
        const list = byTabsContainer.get(tabsParent) ?? [];
        list.push(w);
        byTabsContainer.set(tabsParent, list);
        continue;
      }

      // Not inside a TabsContainer -- a real root-grid tile, whether or not it also
      // carries a Container group tag (the tag never changes which grid it's on).
      top.push(w);
      const group = w.parentItemId && groupIds.has(w.parentItemId) ? w.parentItemId : null;
      groupById.set(w.id, group);
      if (group) {
        const list = byGroup.get(group) ?? [];
        list.push(w);
        byGroup.set(group, list);
        memberIds.add(w.id);
      }
    }
    return {
      topWidgets: top,
      groups: groupList,
      childrenByTabsContainer: byTabsContainer,
      childrenByGroup: byGroup,
      groupMemberIds: memberIds,
      groupOf: groupById,
    };
  }, [widgets, tabsContainerIds, groupIds]);

  // The root grid's own packed layout, computed exactly once here and reused for every
  // group's hug shape below -- recomputing a group's geometry from just its members in
  // isolation (as DASHBOARD_GRID_COLUMNS-wide compaction) would pack them as if nothing
  // else on the board existed, drifting from where BoardSubGrid actually renders them
  // alongside every other top-level widget.
  const { free, heights } = useContext(BoardGridContext);
  const headerGroups = useMemo(
    () => groupsWithHeaders(groups, childrenByGroup, groupActions),
    [groups, childrenByGroup, groupActions],
  );
  // The drop target follows the pointer, so a widget dragged toward a tabs container
  // would push it away on the root grid before the pointer ever reaches its body. Tabs
  // containers are pinned (static) from pointerdown, before the drag snapshots the layout,
  // except the one whose own header or resize handle was pressed.
  const [pinTabsExcept, setPinTabsExcept] = useState<string | null | undefined>();
  const onBoardPointerDown = (event: React.PointerEvent) => {
    if (!isConfiguring || tabsContainerIds.size === 0) return;
    const target = event.target as Element;
    const ownHandle =
      target.closest(".tabs-container-header") ??
      target.closest(".snapgrid-resize-handle")?.parentElement;
    const own = ownHandle?.closest(".tabs-container") ?? ownHandle?.querySelector(".tabs-container");
    setPinTabsExcept(own?.getAttribute("data-tabs-id") ?? null);
  };
  useEffect(() => {
    if (pinTabsExcept === undefined) return;
    const release = () => setPinTabsExcept(undefined);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, [pinTabsExcept]);

  const rootLayout = useMemo(() => {
    const layout = withGroupHeaders(
      layoutFor(topWidgets, LayoutVariants.Desktop, DASHBOARD_GRID_COLUMNS, free, heights),
      headerGroups,
      groupHeaderRows(LayoutVariants.Desktop, groupActions),
      DASHBOARD_GRID_COLUMNS,
      free,
    );
    if (pinTabsExcept === undefined) return layout;
    return layout.map((item) =>
      tabsContainerIds.has(item.i) && item.i !== pinTabsExcept
        ? { ...item, static: true }
        : item,
    );
  }, [topWidgets, free, heights, headerGroups, groupActions, pinTabsExcept, tabsContainerIds]);
  const rootLayoutById = useMemo(
    () => new Map(rootLayout.map((item) => [item.i, item])),
    [rootLayout],
  );
  const layoutForGroup = (groupId: string): Layout =>
    (childrenByGroup.get(groupId) ?? [])
      .map((member) => rootLayoutById.get(member.id))
      .filter((item): item is LayoutItem => item != null);

  // Each grid's measured inner width, so a widget crossing grids can be rescaled to keep
  // its on-screen size. Board width is known directly; containers report on mount.
  const gridWidths = useRef(new Map<string, number>());
  const reportGridWidth = useCallback((id: string, w: number) => {
    gridWidths.current.set(id, w);
  }, []);

  // Pixel span of one column-plus-gap on the grid with this key (null if not measured yet).
  const colStepOf = (gridKey: string): number | null => {
    const margin = VARIANTS[LayoutVariants.Desktop].margin[0];
    if (gridKey === ROOT_KEY) return (width + margin) / DASHBOARD_GRID_COLUMNS;
    const bodyWidth = gridWidths.current.get(gridKey.split(":")[0]);
    if (!bodyWidth) return null;
    return (
      (bodyWidth + margin - CONTAINER_PADDING[0] * 2) / DASHBOARD_GRID_COLUMNS
    );
  };
  const colStepRef = useRef(colStepOf);
  colStepRef.current = colStepOf;

  // snapgrid sizes a tile entering another grid by its column count in the source grid,
  // and tab grids have narrower columns, so the drag payload is rescaled to the hovered
  // grid. Listeners are registered at creation so they run before snapgrid's engine.
  const [manager] = useState(() => {
    const m = new DragDropManager();
    let original: Record<string, unknown> | null = null;
    m.monitor.addEventListener("dragstart", (event) => {
      const source = event.operation.source;
      original = source?.data?.snapGrid ? source.data : null;
    });
    m.monitor.addEventListener("dragmove", (event) => {
      const { source, target } = event.operation;
      const move = original?.snapGrid as
        | { kind: string; item: LayoutItem; group: string }
        | undefined;
      if (!source || !original || move?.kind !== "move") return;
      const fromStep = colStepRef.current(move.group);
      const toStep =
        target?.id != null ? colStepRef.current(String(target.id)) : null;
      const w =
        fromStep && toStep && String(target?.id) !== move.group
          ? Math.max(
              1,
              Math.min(
                DASHBOARD_GRID_COLUMNS,
                Math.round((move.item.w * fromStep) / toStep),
              ),
            )
          : move.item.w;
      const current = (source.data as { snapGrid?: { item: LayoutItem } })
        .snapGrid;
      if (current?.item.w === w) return;
      source.data = {
        ...original,
        snapGrid: { ...move, item: { ...move.item, w } },
      };
    });
    m.monitor.addEventListener("dragend", (event) => {
      const source = event.operation.source;
      if (source && original) source.data = original;
      original = null;
    });
    return m;
  });

  // A cross-grid drop fires two synchronous layout changes (leaving + joining); each grid
  // queues its latest layout here and a microtask later assembles one whole-board save.
  // Keyed by grid: ROOT_KEY, a container id, or `${containerId}:${tabId}` for a tab.
  const pending = useRef(
    new Map<
      string,
      { parentItemId: string | null; parentTabId: string | null; layout: Layout }
    >(),
  );
  const flushQueued = useRef(false);

  const queueSave = (
    key: string,
    layout: Layout,
    parentItemId: string | null = null,
    parentTabId: string | null = null,
  ) => {
    if (!isConfiguring) return;
    pending.current.set(key, { parentItemId, parentTabId, layout });
    if (flushQueued.current) return;
    flushQueued.current = true;
    queueMicrotask(() => {
      flushQueued.current = false;
      const items: DashboardLayoutItemDto[] = [];
      for (const [gridKey, { parentItemId, parentTabId, layout }] of pending.current) {
        if (gridKey === ROOT_KEY) {
          // The root grid's own arrange reports its whole layout, not just the item that
          // moved -- Container members live here too now, so this must carry each item's
          // existing group tag forward untouched rather than stamping one shared
          // parentItemId (null) over every item and silently ungrouping them all.
          items.push(
            ...layout.map((item) => ({
              itemId: item.i,
              parentItemId: groupOf.get(item.i) ?? null,
              parentTabId: null,
              x: item.x,
              y: item.y,
              w: item.w,
              h: item.h,
            })),
          );
        } else {
          items.push(...toLayoutDto(layout, parentItemId, parentTabId));
        }
      }
      pending.current.clear();
      if (items.length > 0) onLayoutSave(LayoutVariants.Desktop, items);
    });
  };

  return (
    <DragDropProvider manager={manager}>
      {/* DragDropProvider renders no DOM element of its own, so this wrapper is what the
          group overlays position themselves against -- it sizes to exactly the root
          grid's own box (no fixed height), same coordinate space the pixel rects below
          are computed in. */}
      <div className="dashboard-root-grid" onPointerDownCapture={onBoardPointerDown}>
        {/* Painted before the grid's own tiles, so an opaque hug shape sits behind their
            content instead of covering it (DOM order is paint order here). */}
        {groups.map((group) => (
          <DashboardGroupHug
            key={group.id}
            layout={layoutForGroup(group.id)}
            width={width}
            variant={LayoutVariants.Desktop}
            showDividers={group.dividers}
          />
        ))}
        <BoardSubGrid
          gridKey={ROOT_KEY}
          width={width}
          widgets={topWidgets}
          margin={VARIANTS[LayoutVariants.Desktop].margin}
          isConfiguring={isConfiguring}
          layout={rootLayout}
          staticTiles={groups
            .filter((group) => headerGroups.some((h) => h.groupId === group.id))
            .map((group) => ({
              id: groupHeaderKey(group.id),
              node: (
                <DashboardGroupHeader
                  group={group}
                  memberCount={childrenByGroup.get(group.id)?.length ?? 0}
                  isConfiguring={groupActions}
                  color={color}
                  {...callbacks}
                  onDistributeGroup={(groupId) =>
                    onLayoutSave(
                      LayoutVariants.Desktop,
                      toLayoutDto(
                        distributedInStoredRows(rootLayout, layoutForGroup(groupId)),
                        groupId,
                      ),
                    )
                  }
                />
              ),
            }))}
          onArranged={(layout) => queueSave(ROOT_KEY, withoutGroupHeaders(layout))}
          renderContent={(widget, handleRef) =>
            widget.type === WidgetTypes.TabsContainer ? (
              <TabsContainerTile
                widget={widget}
                handleRef={handleRef}
                childWidgets={childrenByTabsContainer.get(widget.id) ?? []}
                color={color}
                isConfiguring={isConfiguring}
                onChildrenArranged={(tabId, layout) =>
                  queueSave(`${widget.id}:${tabId}`, layout, widget.id, tabId)
                }
                onBodyWidth={(w) => reportGridWidth(widget.id, w)}
                onSaveTabs={(dto) =>
                  callbacks.onSaveTabsContainer?.(widget.id, dto)
                }
                {...callbacks}
              />
            ) : (
              <DashboardWidget
                widget={widget}
                variant={LayoutVariants.Desktop}
                color={color}
                isConfiguring={isConfiguring}
                flat={groupMemberIds.has(widget.id)}
                {...callbacks}
              />
            )
          }
        />
      </div>
    </DragDropProvider>
  );
}

// -- One grid surface, headless ------------------------------------------------------

interface BoardSubGridProps {
  gridKey: string;
  width: number;
  widgets: DashboardWidgetDto[];
  margin: [number, number];
  isConfiguring: boolean;
  onArranged: (layout: Layout) => void;
  /** `handleRef`, when attached to an element, restricts a pointer drag of the tile to
      that element. */
  renderContent: (
    widget: DashboardWidgetDto,
    handleRef: (element: Element | null) => void,
  ) => ReactNode;
  /** Floor on the surface's height, so an empty grid still offers an area a widget can
      be dragged onto. */
  minHeight?: number;
  /** Grid's own padding, not CSS padding on the wrapper, so measured width matches the
      box it renders into. */
  containerPadding?: [number, number];
  /** Rendered as the grid's first child, so it shares the same positioned box the tiles
      lay out into (and paints behind them, tiles being later in the DOM). Used to draw a
      container's shape behind its widgets. */
  background?: ReactNode;
  /** Overrides the layout computed from `widgets`, e.g. one with group header rows. */
  layout?: Layout;
  /** Non-widget tiles placed by static items in `layout`. */
  staticTiles?: { id: string; node: ReactNode }[];
}

export function BoardSubGrid({
  gridKey,
  width,
  widgets,
  margin,
  isConfiguring,
  onArranged,
  renderContent,
  minHeight,
  containerPadding = [0, 0],
  background,
  layout: layoutOverride,
  staticTiles,
}: BoardSubGridProps) {
  const { free, heights } = useContext(BoardGridContext);
  const computedLayout = useMemo(
    () => compactLayout(
      widgets.map((widget, index) =>
        toLayoutItem(
          widget,
          index,
          LayoutVariants.Desktop,
          DASHBOARD_GRID_COLUMNS,
          heights.get(widget.id),
        ),
      ),
      DASHBOARD_GRID_COLUMNS,
      free,
    ),
    [widgets, free, heights],
  );
  const layout = layoutOverride ?? computedLayout;

  const { containerProps, group } = useGridContainer({
    id: gridKey,
    width,
    layout,
    onLayoutChange: onArranged,
    gridConfig: {
      cols: DASHBOARD_GRID_COLUMNS,
      rowHeight: ROW_HEIGHT,
      margin,
      containerPadding,
    },
    compactor: compactorFor(free),
    isDraggable: isConfiguring,
    isResizable: isConfiguring,
    dragConfig: {
      enabled: isConfiguring,
      bounded: true,
      cancel: DRAG_CANCEL_SELECTOR,
    },
    resizeConfig: { enabled: isConfiguring },
  });

  return (
    <div
      {...containerProps}
      style={
        minHeight
          ? { ...containerProps.style, minHeight }
          : containerProps.style
      }
      className={`dashboard-grid${isConfiguring ? " is-editing" : ""}`}
    >
      {background}
      {staticTiles?.map((tile) => (
        <StaticTile key={tile.id} id={tile.id} group={group}>
          {tile.node}
        </StaticTile>
      ))}
      {widgets.map((widget) => (
        <BoardTile
          key={widget.id}
          id={widget.id}
          group={group}
          isConfiguring={isConfiguring}
        >
          {(handleRef) => renderContent(widget, handleRef)}
        </BoardTile>
      ))}
      <BoardPlaceholder group={group} />
    </div>
  );
}

function BoardTile({
  id,
  group,
  isConfiguring,
  children,
}: {
  id: string;
  group: string;
  isConfiguring: boolean;
  children: (handleRef: (element: Element | null) => void) => ReactNode;
}) {
  const { ref, handleRef, style, isDragging } = useGridItem({ id, group });

  return (
    <div
      ref={ref}
      style={style}
      className={`snapgrid-item${isDragging ? " is-dragging" : ""}`}
    >
      <div className="dashboard-widget">
        {children(handleRef)}
      </div>
      {isConfiguring && <ResizeHandle id={id} group={group} />}
    </div>
  );
}

function StaticTile({
  id,
  group,
  children,
}: {
  id: string;
  group: string;
  children: ReactNode;
}) {
  const { ref, style } = useGridItem({ id, group });
  return (
    <div ref={ref} style={style} className="snapgrid-item">
      {children}
    </div>
  );
}

function ResizeHandle({ id, group }: { id: string; group: string }) {
  const { ref, handleProps } = useGridResizeHandle({
    id,
    handle: "se",
    group,
  });
  return (
    <span
      ref={ref}
      {...handleProps}
      aria-hidden="true"
      className="snapgrid-resize-handle snapgrid-resize-handle--se"
    />
  );
}

function BoardPlaceholder({ group }: { group: string }) {
  const placeholder = useGridPlaceholder(group);
  if (!placeholder) return null;
  return (
    <div
      aria-hidden="true"
      className="snapgrid-placeholder"
      style={placeholder.style}
    />
  );
}
