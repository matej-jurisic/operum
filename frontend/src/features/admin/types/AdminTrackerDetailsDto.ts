import { AdminTrackerDto } from "./AdminTrackerDto";

export interface AdminTrackerFieldDto {
    id: string;
    name: string;
    type: string;
    required: boolean;
    isCalculated: boolean;
}

export interface AdminTrackerCollaboratorDto {
    userId: string;
    userName?: string;
    canEditData: boolean;
    canEditSchema: boolean;
}

export interface AdminTrackerDetailsDto extends AdminTrackerDto {
    entriesLast30Days: number;
    fields: AdminTrackerFieldDto[];
    collaborators: AdminTrackerCollaboratorDto[];
}
