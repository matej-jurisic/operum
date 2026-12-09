export interface AdminUserDto {
    id: string;
    userName: string;
    email?: string;
    roles: string[];
    mailConfirmed: boolean;
    createdAt?: string;
    lastSeenAt?: string;
    trackerCount: number;
    entryCount: number;
}
