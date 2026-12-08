import React, {
    createContext,
    useCallback,
    useContext,
    useMemo,
    useState,
} from "react";
import { dashboardController } from "../api/dashboardController";
import {
    FilterFollowLinks,
    filterWidgetIndexBySlotId,
    filterWidgetToSaveDto,
    toFollowerLink,
} from "../components/filterLinkUtils";
import {
    AddDashboardHeaderItemDto,
    AddDashboardNoteItemDto,
    AddDashboardQuickAddItemDto,
    CreateAndPlaceEntriesWidgetDto,
    CreateAndPlaceWidgetDto,
    DashboardItemDto,
    DashboardLayoutItemDto,
    DashboardWidgetDto,
    GoalConditionalTargetDto,
    LayoutVariant,
    LayoutVariants,
    parseFilterWidgetConfig,
    SaveFilterItemDto,
    SaveTabsContainerDto,
    UpdateDashboardEntriesItemDto,
    UpdateDashboardItemAppearanceDto,
    UpdateDashboardItemDto,
    WidgetTypes,
} from "../types/DashboardDto";

type DashboardContextType = {
    /** The board these widgets belong to, for anything that needs to read it back. */
    dashboardId: string;
    widgets: DashboardWidgetDto[];
    isLoading: boolean;
    refreshWidgets: () => Promise<void>;
    /** The layout on screen (or being previewed). Anything added goes onto this one only. */
    activeVariant: LayoutVariant;
    setActiveVariant: (variant: LayoutVariant) => void;
    /** Puts a widget on, or takes it off, one layout; deleting is removeItem. */
    setVisibility: (itemId: string, variant: LayoutVariant, visible: boolean) => Promise<void>;
    /** followFilters links the new widget's tracker(s) to existing filter widgets in the
        same step, so it never loads unfiltered first. See FilterFollowChecklist. */
    createAndPlaceWidget: (
        dto: CreateAndPlaceWidgetDto,
        followFilters?: FilterFollowLinks[],
        goalConditionalTargets?: GoalConditionalTargetDto[],
    ) => Promise<DashboardItemDto | undefined>;
    addQuickAddItem: (dto: AddDashboardQuickAddItemDto) => Promise<void>;
    addFilterItem: (dto: SaveFilterItemDto) => Promise<void>;
    createAndPlaceEntriesWidget: (
        dto: CreateAndPlaceEntriesWidgetDto,
        followFilters?: FilterFollowLinks,
    ) => Promise<DashboardItemDto | undefined>;
    addHeaderItem: (dto: AddDashboardHeaderItemDto) => Promise<void>;
    addDividerItem: () => Promise<void>;
    addNoteItem: (dto: AddDashboardNoteItemDto) => Promise<void>;
    /** Creates a container and tags every named widget as its member in one step. */
    groupItems: (itemIds: string[]) => Promise<void>;
    addTabsContainerItem: () => Promise<void>;
    saveTabsContainer: (itemId: string, dto: SaveTabsContainerDto) => Promise<void>;
    updateItem: (itemId: string, dto: UpdateDashboardItemDto) => Promise<void>;
    updateEntriesItem: (itemId: string, dto: UpdateDashboardEntriesItemDto) => Promise<void>;
    setFilterValues: (
        itemId: string,
        values: Record<string, string | null>
    ) => Promise<void>;
    updateFilterItem: (itemId: string, dto: SaveFilterItemDto) => Promise<void>;
    /** Replaces every filter-follow link this item holds, across every filter widget on the
        board, with exactly what `sources` describes now -- including dropping a link to a
        filter no longer followed. See FilterFollowChecklist. */
    syncFilterFollows: (itemId: string, sources: FilterFollowLinks[]) => Promise<void>;
    setTextContent: (itemId: string, text: string) => Promise<void>;
    updateAppearance: (itemId: string, dto: UpdateDashboardItemAppearanceDto) => Promise<void>;
    removeItem: (itemId: string) => Promise<void>;
    saveLayout: (
        variant: LayoutVariant,
        layout: DashboardLayoutItemDto[]
    ) => Promise<void>;
    /** Reconciles an existing group's membership to exactly this set of widget ids. */
    updateGroupMembers: (groupId: string, memberIds: string[]) => Promise<void>;
};

const DashboardContext = createContext<DashboardContextType | undefined>(undefined);

export const DashboardProvider: React.FC<{
    dashboardId: string;
    children: React.ReactNode;
}> = ({ dashboardId, children }) => {
    const [widgets, setWidgets] = useState<DashboardWidgetDto[]>([]);
    // Only the first load counts: a later refetch keeps the board mounted, since unmounting
    // it would rebuild every chart from scratch.
    const [isLoading, setIsLoading] = useState(true);
    const [activeVariant, setActiveVariant] = useState<LayoutVariant>(LayoutVariants.Desktop);

    const refreshWidgets = useCallback(async () => {
        try {
            const res = await dashboardController.getDashboardWidgets(dashboardId);
            setWidgets(res.data ?? []);
        } finally {
            setIsLoading(false);
        }
    }, [dashboardId]);

    // Every write below hands back only the widgets it could have changed (see
    // DashboardService.BuildWidgets), so its response is patched in by id: a widget the write
    // did not touch keeps the data it already has and never re-renders. An item not already
    // in state (a brand new one, e.g. the container GroupItems creates) is appended rather
    // than dropped.
    const patchWidgets = useCallback((changed: DashboardWidgetDto[] | undefined) => {
        if (!changed?.length) return;

        const byId = new Map(changed.map((w) => [w.id, w]));
        setWidgets((current) => {
            const currentIds = new Set(current.map((w) => w.id));
            const next = current.map((w) => byId.get(w.id) ?? w);
            const added = changed.filter((w) => !currentIds.has(w.id));
            return added.length > 0 ? [...next, ...added] : next;
        });
    }, []);

    // Resubmits each affected filter widget once, even when more than one source follows it.
    // A full resync rather than an append: also touches a filter the item used to follow but
    // isn't in `sources` anymore, so an edit can drop a follow, not just add one. At creation
    // there's nothing to drop yet, so this behaves like a plain append there.
    const syncFilterFollows = useCallback(async (itemId: string, sources: FilterFollowLinks[]) => {
        const byFilter = new Map<
            string,
            { trackerId: string; fieldBySlotId: Record<string, string> }[]
        >();
        for (const { trackerId, links } of sources) {
            for (const [filterItemId, fieldBySlotId] of Object.entries(links)) {
                if (Object.keys(fieldBySlotId).length === 0) continue;
                const list = byFilter.get(filterItemId) ?? [];
                list.push({ trackerId, fieldBySlotId });
                byFilter.set(filterItemId, list);
            }
        }

        for (const widget of widgets) {
            if (widget.type !== WidgetTypes.Filter) continue;
            const hadLink = (parseFilterWidgetConfig(widget.config)?.links ?? []).some(
                (l) => l.itemId === itemId,
            );
            const followers = byFilter.get(widget.id) ?? [];
            if (!hadLink && followers.length === 0) continue;

            const indexBySlotId = filterWidgetIndexBySlotId(widget);
            const dto = filterWidgetToSaveDto(widget);
            dto.links = [
                ...dto.links.filter((l) => l.itemId !== itemId),
                ...followers.map((f) => toFollowerLink(indexBySlotId, { itemId, ...f })),
            ];
            const res = await dashboardController.updateFilterItem(dashboardId, widget.id, dto);
            patchWidgets(res.data);
        }
    }, [dashboardId, widgets, patchWidgets]);

    // Targets are validated against the filter clauses followed, so both add paths apply
    // the follow links first, then send targets through the normal item-update endpoint.
    const saveGoalConditionalTargets = useCallback(async (
        item: DashboardItemDto,
        goalConditionalTargets: GoalConditionalTargetDto[],
    ) => {
        await dashboardController.updateDashboardItem(dashboardId, item.id, {
            // Name and matchedValuesOnly are whole-value replaces on this endpoint (see
            // UpdateDashboardItemDto), so the item's current values must ride along here too,
            // or this follow-up call would blank them right after creation set them.
            name: item.rawName ?? "",
            displayMode: item.layout.displayMode,
            mobileDisplayMode: item.mobileLayout.displayMode,
            yAxisFromZero: item.yAxisFromZero,
            matchedValuesOnly: item.matchedValuesOnly,
            goalTarget: item.goalTarget,
            goalDirection: item.goalDirection,
            goalConditionalTargets,
            color: item.color,
            showTrend: item.showTrend,
            calendarStartMonth: item.calendarStartMonth ?? null,
            sources: item.sources.map((s) => ({
                sourceId: s.id,
                label: s.label ?? null,
                viewId: s.viewId ?? null,
            })),
        });
    }, [dashboardId]);

    const createAndPlaceWidget = useCallback(async (
        dto: CreateAndPlaceWidgetDto,
        followFilters?: FilterFollowLinks[],
        goalConditionalTargets?: GoalConditionalTargetDto[],
    ) => {
        const res = await dashboardController.createAndPlaceWidget(dashboardId, dto, activeVariant);
        if (res.data && followFilters?.length) {
            await syncFilterFollows(res.data.id, followFilters);
        }
        if (res.data && goalConditionalTargets?.length) {
            await saveGoalConditionalTargets(res.data, goalConditionalTargets);
        }
        await refreshWidgets();
        return res.data;
    }, [dashboardId, activeVariant, syncFilterFollows, saveGoalConditionalTargets, refreshWidgets]);

    const addQuickAddItem = useCallback(async (dto: AddDashboardQuickAddItemDto) => {
        await dashboardController.addQuickAddItem(dashboardId, dto, activeVariant);
        await refreshWidgets();
    }, [dashboardId, activeVariant, refreshWidgets]);

    const addFilterItem = useCallback(async (dto: SaveFilterItemDto) => {
        await dashboardController.addFilterItem(dashboardId, dto, activeVariant);
        await refreshWidgets();
    }, [dashboardId, activeVariant, refreshWidgets]);

    const createAndPlaceEntriesWidget = useCallback(async (
        dto: CreateAndPlaceEntriesWidgetDto,
        followFilters?: FilterFollowLinks,
    ) => {
        const res = await dashboardController.createAndPlaceEntriesWidget(dashboardId, dto, activeVariant);
        if (res.data && followFilters) {
            await syncFilterFollows(res.data.id, [followFilters]);
        }
        await refreshWidgets();
        return res.data;
    }, [dashboardId, activeVariant, syncFilterFollows, refreshWidgets]);

    const addHeaderItem = useCallback(async (dto: AddDashboardHeaderItemDto) => {
        await dashboardController.addHeaderItem(dashboardId, dto, activeVariant);
        await refreshWidgets();
    }, [dashboardId, activeVariant, refreshWidgets]);

    const addDividerItem = useCallback(async () => {
        await dashboardController.addDividerItem(dashboardId, activeVariant);
        await refreshWidgets();
    }, [dashboardId, activeVariant, refreshWidgets]);

    const addNoteItem = useCallback(async (dto: AddDashboardNoteItemDto) => {
        await dashboardController.addNoteItem(dashboardId, dto, activeVariant);
        await refreshWidgets();
    }, [dashboardId, activeVariant, refreshWidgets]);

    const groupItems = useCallback(async (itemIds: string[]) => {
        const res = await dashboardController.groupItems(dashboardId, { itemIds });
        patchWidgets(res.data);
    }, [dashboardId, patchWidgets]);

    const addTabsContainerItem = useCallback(async () => {
        await dashboardController.addTabsContainerItem(dashboardId, activeVariant);
        await refreshWidgets();
    }, [dashboardId, activeVariant, refreshWidgets]);

    // Removing a tab moves its child widgets to the first remaining tab, so the panel and
    // every child come back recalculated rather than the client guessing what moved.
    const saveTabsContainer = useCallback(async (itemId: string, dto: SaveTabsContainerDto) => {
        const res = await dashboardController.saveTabsContainer(dashboardId, itemId, dto);
        patchWidgets(res.data);
    }, [dashboardId, patchWidgets]);

    // The view a source reads through, a goal's targets and the axis are all recalculated server-side. Only this placement comes back.
    const updateItem = useCallback(async (itemId: string, dto: UpdateDashboardItemDto) => {
        const res = await dashboardController.updateDashboardItem(
            dashboardId,
            itemId,
            dto
        );
        patchWidgets(res.data);
    }, [dashboardId, patchWidgets]);

    // A changed column set still changes what the table shows, so the table comes back recomputed.
    const updateEntriesItem = useCallback(async (itemId: string, dto: UpdateDashboardEntriesItemDto) => {
        const res = await dashboardController.updateEntriesItem(dashboardId, itemId, dto);
        patchWidgets(res.data);
    }, [dashboardId, patchWidgets]);

    // The widget and every widget its clauses link come back re-filtered, so a filter only redraws what it actually narrows.
    const setFilterValues = useCallback(async (
        itemId: string,
        values: Record<string, string | null>
    ) => {
        const res = await dashboardController.setFilterValues(dashboardId, itemId, {
            values,
        });
        patchWidgets(res.data);
    }, [dashboardId, patchWidgets]);

    // Comes back with the widget and every follower it gained or lost -- one that stopped
    // following it has to be redrawn unfiltered.
    const updateFilterItem = useCallback(async (itemId: string, dto: SaveFilterItemDto) => {
        const res = await dashboardController.updateFilterItem(dashboardId, itemId, dto);
        patchWidgets(res.data);
    }, [dashboardId, patchWidgets]);

    // Nothing else on the board depends on a text widget's content, so only that item is patched in.
    const setTextContent = useCallback(async (itemId: string, text: string) => {
        const res = await dashboardController.setTextWidgetContent(dashboardId, itemId, {
            text,
        });
        if (!res.data) return;

        const config = res.data.config;
        setWidgets((current) =>
            current.map((widget) => (widget.id === itemId ? { ...widget, config } : widget))
        );
    }, [dashboardId]);

    // Pinning can delete a group it emptied, which a patch can't express, so it refetches.
    const updateAppearance = useCallback(async (itemId: string, dto: UpdateDashboardItemAppearanceDto) => {
        const res = await dashboardController.updateItemAppearance(dashboardId, itemId, dto);
        if (dto.pinned !== undefined) await refreshWidgets();
        else patchWidgets(res.data);
    }, [dashboardId, refreshWidgets, patchWidgets]);

    const setVisibility = useCallback(async (
        itemId: string,
        variant: LayoutVariant,
        visible: boolean,
    ) => {
        const res = await dashboardController.setItemVisibility(dashboardId, itemId, {
            variant,
            visible,
        });
        patchWidgets(res.data);
    }, [dashboardId, patchWidgets]);

    const removeItem = useCallback(async (itemId: string) => {
        await dashboardController.removeDashboardItem(dashboardId, itemId);
        await refreshWidgets();
    }, [dashboardId, refreshWidgets]);

    // Kept local rather than re-fetched: re-reading the board would recalculate every chart
    // just to redraw them where they already are. Only the grid actually arranged is touched.
    const saveLayout = useCallback(async (
        variant: LayoutVariant,
        layout: DashboardLayoutItemDto[]
    ) => {
        // Only the desktop grid nests; the others leave the container tree alone.
        const isFlat = variant !== LayoutVariants.Desktop;
        const key =
            variant === LayoutVariants.Mobile
                ? "mobileLayout"
                : variant === LayoutVariants.Tablet
                  ? "tabletLayout"
                  : "layout";

        setWidgets((current) =>
            current.map((widget) => {
                const placement = layout.find((l) => l.itemId === widget.id);
                if (!placement) return widget;

                return {
                    ...widget,
                    parentItemId: isFlat
                        ? widget.parentItemId
                        : (placement.parentItemId ?? undefined),
                    parentTabId: isFlat
                        ? widget.parentTabId
                        : (placement.parentTabId ?? undefined),
                    [key]: {
                        ...widget[key],
                        x: placement.x,
                        y: placement.y,
                        w: placement.w,
                        h: placement.h,
                    },
                };
            })
        );

        await dashboardController.updateDashboardLayout(dashboardId, {
            variant,
            items: layout,
        });
    }, [dashboardId]);

    // Reconciles an existing group's membership to exactly `memberIds`: added widgets are
    // tagged with the group, dropped ones are cleared -- everyone keeps their own x/y/w/h,
    // the same layout-save path a normal drag commits through, just batched into one call.
    const updateGroupMembers = useCallback(async (groupId: string, memberIds: string[]) => {
        const wantSet = new Set(memberIds);
        const currentMembers = widgets.filter((w) => w.parentItemId === groupId);
        const currentIds = new Set(currentMembers.map((w) => w.id));
        const toAdd = memberIds
            .filter((id) => !currentIds.has(id))
            .map((id) => widgets.find((w) => w.id === id))
            .filter((w): w is DashboardWidgetDto => w != null);
        const toRemove = currentMembers.filter((w) => !wantSet.has(w.id));

        const items = [...toAdd, ...toRemove].map((widget) => ({
            itemId: widget.id,
            parentItemId: toAdd.includes(widget) ? groupId : null,
            parentTabId: null,
            x: widget.layout.x,
            y: widget.layout.y,
            w: widget.layout.w,
            h: widget.layout.h,
        }));
        if (items.length === 0) return;
        await saveLayout(LayoutVariants.Desktop, items);
    }, [widgets, saveLayout]);

    const value = useMemo<DashboardContextType>(
        () => ({
            dashboardId,
            widgets,
            isLoading,
            refreshWidgets,
            activeVariant,
            setActiveVariant,
            setVisibility,
            createAndPlaceWidget,
            addQuickAddItem,
            addFilterItem,
            createAndPlaceEntriesWidget,
            addHeaderItem,
            addDividerItem,
            addNoteItem,
            groupItems,
            addTabsContainerItem,
            saveTabsContainer,
            updateItem,
            updateEntriesItem,
            setFilterValues,
            updateFilterItem,
            syncFilterFollows,
            setTextContent,
            updateAppearance,
            removeItem,
            saveLayout,
            updateGroupMembers,
        }),
        [
            dashboardId,
            widgets,
            isLoading,
            refreshWidgets,
            activeVariant,
            setActiveVariant,
            setVisibility,
            createAndPlaceWidget,
            addQuickAddItem,
            addFilterItem,
            createAndPlaceEntriesWidget,
            addHeaderItem,
            addDividerItem,
            addNoteItem,
            groupItems,
            addTabsContainerItem,
            saveTabsContainer,
            updateItem,
            updateEntriesItem,
            setFilterValues,
            updateFilterItem,
            syncFilterFollows,
            setTextContent,
            updateAppearance,
            removeItem,
            saveLayout,
            updateGroupMembers,
        ],
    );

    return (
        <DashboardContext.Provider
            value={value}
        >
            {children}
        </DashboardContext.Provider>
    );
};

export const useDashboard = () => {
    const ctx = useContext(DashboardContext);
    if (!ctx) throw new Error("useDashboard must be used within DashboardProvider");
    return ctx;
};
