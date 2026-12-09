export interface AdminDashboardDto {
    id: string;
    name: string;
    color?: string;
    icon?: string;
    ownerId: string;
    ownerName?: string;
    widgetCount: number;
}

export interface AdminDashboardWidgetDto {
    id: string;
    type: string;
    name?: string;
    resultType?: string;
    trackers: string[];
}

export interface AdminDashboardDetailsDto extends AdminDashboardDto {
    widgets: AdminDashboardWidgetDto[];
}
