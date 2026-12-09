import api from "../../../shared/api/api";
import { ApiResponse } from "../../../shared/types/ApiResponse";
import { PagedResult } from "../../../shared/types/PagedResult";
import { AdminListQuery } from "../types/AdminListQuery";
import { AdminStatsDto } from "../types/AdminStatsDto";
import { AdminTrackerDetailsDto } from "../types/AdminTrackerDetailsDto";
import { AdminTrackerDto } from "../types/AdminTrackerDto";
import { AdminUserDto } from "../types/AdminUserDto";

const toParams = (query: AdminListQuery) => {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
        if (value !== undefined && value !== "") {
            params.append(key, String(value));
        }
    });
    return params.toString();
};

export const adminController = {
    getStats: async (): Promise<ApiResponse<AdminStatsDto>> => {
        return await api.get("/admin/stats");
    },
    getUsers: async (
        query: AdminListQuery,
    ): Promise<ApiResponse<PagedResult<AdminUserDto>>> => {
        return await api.get(`/admin/users?${toParams(query)}`);
    },
    getTrackers: async (
        query: AdminListQuery,
    ): Promise<ApiResponse<PagedResult<AdminTrackerDto>>> => {
        return await api.get(`/admin/trackers?${toParams(query)}`);
    },
    getTracker: async (
        id: string,
    ): Promise<ApiResponse<AdminTrackerDetailsDto>> => {
        return await api.get(`/admin/trackers/${id}`);
    },
    deleteTracker: async (id: string): Promise<ApiResponse> => {
        return await api.delete(`/admin/trackers/${id}`);
    },
    transferTracker: async (
        id: string,
        newOwnerId: string,
    ): Promise<ApiResponse> => {
        return await api.post(`/admin/trackers/${id}/transfer`, { newOwnerId });
    },
};
