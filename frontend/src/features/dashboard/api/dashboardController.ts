import api from "../../../shared/api/api";
import { ApiResponse } from "../../../shared/types/ApiResponse";
import {
    AddDashboardHeaderItemDto,
    AddDashboardNoteItemDto,
    AddDashboardQuickAddItemDto,
    CreateAndPlaceEntriesWidgetDto,
    CreateAndPlaceWidgetDto,
    CreateDashboardDto,
    DashboardDto,
    DashboardItemDto,
    DashboardViewDto,
    DashboardWidgetDto,
    GroupDashboardItemsDto,
    ReorderDashboardViewsDto,
    SaveDashboardViewDto,
    SaveFilterItemDto,
    SaveTabsContainerDto,
    SetFilterValuesDto,
    SetTextWidgetContentDto,
    UpdateDashboardDto,
    UpdateDashboardEntriesItemDto,
    UpdateDashboardItemAppearanceDto,
    UpdateDashboardItemDto,
    UpdateDashboardLayoutDto,
    LayoutVariant,
    SetDashboardItemVisibilityDto,
} from "../types/DashboardDto";

export const dashboardController = {
    getDashboards: async (): Promise<ApiResponse<DashboardDto[]>> => {
        return await api.get("/dashboard");
    },

    getDashboard: async (dashboardId: string): Promise<ApiResponse<DashboardDto>> => {
        return await api.get(`/dashboard/${dashboardId}`);
    },

    getDashboardWidgets: async (
        dashboardId: string
    ): Promise<ApiResponse<DashboardWidgetDto[]>> => {
        return await api.get(`/dashboard/${dashboardId}/widgets`);
    },

    createDashboard: async (dto: CreateDashboardDto): Promise<ApiResponse<DashboardDto>> => {
        return await api.post("/dashboard", dto);
    },

    updateDashboard: async (
        dashboardId: string,
        dto: UpdateDashboardDto
    ): Promise<ApiResponse<DashboardDto>> => {
        return await api.put(`/dashboard/${dashboardId}`, dto);
    },

    deleteDashboard: async (dashboardId: string): Promise<ApiResponse> => {
        return await api.delete(`/dashboard/${dashboardId}`);
    },

    reorderDashboards: async (
        dashboardIds: string[],
    ): Promise<ApiResponse> => {
        return await api.put("/dashboard/reorder", { dashboardIds });
    },

    createAndPlaceWidget: async (
        dashboardId: string,
        dto: CreateAndPlaceWidgetDto,
        onlyIn?: LayoutVariant,
    ): Promise<ApiResponse<DashboardItemDto>> => {
        return await api.post(`/dashboard/${dashboardId}/items`, dto, { params: { onlyIn } });
    },

    addQuickAddItem: async (
        dashboardId: string,
        dto: AddDashboardQuickAddItemDto,
        onlyIn?: LayoutVariant,
    ): Promise<ApiResponse<DashboardItemDto>> => {
        return await api.post(`/dashboard/${dashboardId}/items/quick-add`, dto, { params: { onlyIn } });
    },

    addFilterItem: async (
        dashboardId: string,
        dto: SaveFilterItemDto,
        onlyIn?: LayoutVariant,
    ): Promise<ApiResponse<DashboardItemDto>> => {
        return await api.post(`/dashboard/${dashboardId}/items/filter`, dto, { params: { onlyIn } });
    },

    getDashboardViews: async (
        dashboardId: string
    ): Promise<ApiResponse<DashboardViewDto[]>> => {
        return await api.get(`/dashboard/${dashboardId}/views`);
    },

    addDashboardView: async (
        dashboardId: string,
        dto: SaveDashboardViewDto
    ): Promise<ApiResponse<DashboardViewDto>> => {
        return await api.post(`/dashboard/${dashboardId}/views`, dto);
    },

    updateDashboardView: async (
        dashboardId: string,
        viewId: string,
        dto: SaveDashboardViewDto
    ): Promise<ApiResponse<DashboardViewDto>> => {
        return await api.put(`/dashboard/${dashboardId}/views/${viewId}`, dto);
    },

    deleteDashboardView: async (
        dashboardId: string,
        viewId: string
    ): Promise<ApiResponse> => {
        return await api.delete(`/dashboard/${dashboardId}/views/${viewId}`);
    },

    reorderDashboardViews: async (
        dashboardId: string,
        dto: ReorderDashboardViewsDto
    ): Promise<ApiResponse> => {
        return await api.put(`/dashboard/${dashboardId}/views/reorder`, dto);
    },

    createAndPlaceEntriesWidget: async (
        dashboardId: string,
        dto: CreateAndPlaceEntriesWidgetDto,
        onlyIn?: LayoutVariant,
    ): Promise<ApiResponse<DashboardItemDto>> => {
        return await api.post(`/dashboard/${dashboardId}/items/entries`, dto, { params: { onlyIn } });
    },

    addHeaderItem: async (
        dashboardId: string,
        dto: AddDashboardHeaderItemDto,
        onlyIn?: LayoutVariant,
    ): Promise<ApiResponse<DashboardItemDto>> => {
        return await api.post(`/dashboard/${dashboardId}/items/header`, dto, { params: { onlyIn } });
    },

    addDividerItem: async (
        dashboardId: string,
        onlyIn?: LayoutVariant,
    ): Promise<ApiResponse<DashboardItemDto>> => {
        return await api.post(`/dashboard/${dashboardId}/items/divider`, undefined, { params: { onlyIn } });
    },

    addNoteItem: async (
        dashboardId: string,
        dto: AddDashboardNoteItemDto,
        onlyIn?: LayoutVariant,
    ): Promise<ApiResponse<DashboardItemDto>> => {
        return await api.post(`/dashboard/${dashboardId}/items/note`, dto, { params: { onlyIn } });
    },

    addTabsContainerItem: async (
        dashboardId: string,
        onlyIn?: LayoutVariant,
    ): Promise<ApiResponse<DashboardItemDto>> => {
        return await api.post(`/dashboard/${dashboardId}/items/tabs-container`, undefined, { params: { onlyIn } });
    },

    groupItems: async (
        dashboardId: string,
        dto: GroupDashboardItemsDto
    ): Promise<ApiResponse<DashboardWidgetDto[]>> => {
        return await api.post(`/dashboard/${dashboardId}/items/container/group`, dto);
    },

    saveTabsContainer: async (
        dashboardId: string,
        itemId: string,
        dto: SaveTabsContainerDto
    ): Promise<ApiResponse<DashboardWidgetDto[]>> => {
        return await api.put(
            `/dashboard/${dashboardId}/items/${itemId}/tabs-container`,
            dto
        );
    },

    updateDashboardItem: async (
        dashboardId: string,
        itemId: string,
        dto: UpdateDashboardItemDto
    ): Promise<ApiResponse<DashboardWidgetDto[]>> => {
        return await api.put(`/dashboard/${dashboardId}/items/${itemId}`, dto);
    },

    updateEntriesItem: async (
        dashboardId: string,
        itemId: string,
        dto: UpdateDashboardEntriesItemDto
    ): Promise<ApiResponse<DashboardWidgetDto[]>> => {
        return await api.put(`/dashboard/${dashboardId}/items/${itemId}/entries`, dto);
    },

    setFilterValues: async (
        dashboardId: string,
        itemId: string,
        dto: SetFilterValuesDto
    ): Promise<ApiResponse<DashboardWidgetDto[]>> => {
        return await api.put(
            `/dashboard/${dashboardId}/items/${itemId}/filter-values`,
            dto
        );
    },

    updateFilterItem: async (
        dashboardId: string,
        itemId: string,
        dto: SaveFilterItemDto
    ): Promise<ApiResponse<DashboardWidgetDto[]>> => {
        return await api.put(`/dashboard/${dashboardId}/items/${itemId}/filter`, dto);
    },

    setTextWidgetContent: async (
        dashboardId: string,
        itemId: string,
        dto: SetTextWidgetContentDto
    ): Promise<ApiResponse<DashboardItemDto>> => {
        return await api.put(`/dashboard/${dashboardId}/items/${itemId}/text`, dto);
    },

    setItemVisibility: async (
        dashboardId: string,
        itemId: string,
        dto: SetDashboardItemVisibilityDto,
    ): Promise<ApiResponse<DashboardWidgetDto[]>> => {
        return await api.put(`/dashboard/${dashboardId}/items/${itemId}/visibility`, dto);
    },

    updateItemAppearance: async (
        dashboardId: string,
        itemId: string,
        dto: UpdateDashboardItemAppearanceDto
    ): Promise<ApiResponse<DashboardWidgetDto[]>> => {
        return await api.put(`/dashboard/${dashboardId}/items/${itemId}/appearance`, dto);
    },

    removeDashboardItem: async (
        dashboardId: string,
        itemId: string
    ): Promise<ApiResponse> => {
        return await api.delete(`/dashboard/${dashboardId}/items/${itemId}`);
    },

    updateDashboardLayout: async (
        dashboardId: string,
        dto: UpdateDashboardLayoutDto
    ): Promise<ApiResponse> => {
        return await api.put(`/dashboard/${dashboardId}/layout`, dto);
    },
};
