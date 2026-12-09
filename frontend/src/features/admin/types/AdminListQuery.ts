export interface AdminListQuery {
    search?: string;
    filter?: string;
    sort?: string;
    page: number;
    pageSize: number;
}
