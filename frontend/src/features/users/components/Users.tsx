import { ScrollArea, Stack } from "@mantine/core";
import { useState } from "react";
import ConfirmationDialog from "../../../shared/components/ConfirmationDialog";
import EmptyState from "../../../shared/components/EmptyState";
import globalStore from "../../../shared/stores/GlobalStore";
import { adminController } from "../../admin/api/adminController";
import AdminListFooter from "../../admin/components/AdminListFooter";
import AdminListToolbar from "../../admin/components/AdminListToolbar";
import { useAdminList } from "../../admin/hooks/useAdminList";
import { AdminUserDto } from "../../admin/types/AdminUserDto";
import { usersController } from "../api/usersController";
import UserCard from "./UserCard";
import UserRolesFormDialog from "./UserRolesFormDialog";

enum OpenDialogType {
    EditRoles,
    ConfirmMail,
    Delete,
}

const filterOptions = [
    { value: "unconfirmed", label: "Mail not confirmed" },
    { value: "admins", label: "Admins" },
    { value: "inactive", label: "Inactive 30+ days" },
];

const sortOptions = [
    { value: "name", label: "Name" },
    { value: "newest", label: "Newest" },
    { value: "lastSeen", label: "Last seen" },
    { value: "entries", label: "Most entries" },
];

export default function Users() {
    const list = useAdminList(adminController.getUsers, "name");
    const [selectedUser, setSelectedUser] = useState<AdminUserDto>();
    const [openDialogType, setOpenDialogType] = useState<OpenDialogType>();
    const load = list.reload;

    const handleEditRoles = (user: AdminUserDto) => {
        setSelectedUser(user);
        setOpenDialogType(OpenDialogType.EditRoles);
    };

    const handleConfirmMail = (user: AdminUserDto) => {
        setSelectedUser(user);
        setOpenDialogType(OpenDialogType.ConfirmMail);
    };

    const handleDelete = (user: AdminUserDto) => {
        setSelectedUser(user);
        setOpenDialogType(OpenDialogType.Delete);
    };

    const closeDialog = () => {
        setSelectedUser(undefined);
        setOpenDialogType(undefined);
    };

    return (
        <>
            <Stack h="100%" gap="md">
                <AdminListToolbar
                    search={list.search}
                    onSearchChange={list.setSearch}
                    searchPlaceholder="Search by name or email"
                    filter={list.filter}
                    onFilterChange={list.setFilter}
                    filterOptions={filterOptions}
                    sort={list.sort}
                    onSortChange={list.setSort}
                    sortOptions={sortOptions}
                />
                {/* The global request loader already covers the first fetch, so this stays
                empty until the users arrive. */}
                <ScrollArea flex={1} mih={0}>
                    {!list.loaded ? null : list.items.length === 0 ? (
                        list.isFiltered ? (
                            <EmptyState title="No matching users" />
                        ) : (
                            <EmptyState
                                title="No users yet"
                                hint="Registered users will appear here."
                            />
                        )
                    ) : (
                        <Stack gap="md" pb="md">
                            {list.items.map((user) => (
                                <UserCard
                                    key={user.id}
                                    user={user}
                                    isCurrentUser={
                                        user.id === globalStore.currentUser?.id
                                    }
                                    onEditRoles={handleEditRoles}
                                    onConfirmMail={handleConfirmMail}
                                    onDelete={handleDelete}
                                />
                            ))}
                        </Stack>
                    )}
                </ScrollArea>
                {list.loaded && list.totalCount > 0 && (
                    <AdminListFooter
                        page={list.page}
                        totalPages={list.totalPages}
                        totalCount={list.totalCount}
                        noun={["user", "users"]}
                        onPageChange={list.setPage}
                    />
                )}
            </Stack>

            {openDialogType === OpenDialogType.EditRoles && selectedUser && (
                <UserRolesFormDialog
                    user={selectedUser}
                    onClose={closeDialog}
                    onRoleChange={load}
                />
            )}
            {openDialogType === OpenDialogType.ConfirmMail && selectedUser && (
                <ConfirmationDialog
                    isOpen
                    onClose={closeDialog}
                    onConfirm={async () => {
                        await usersController.cnofirmEmail(selectedUser.id);
                        await load();
                        closeDialog();
                    }}
                    title="Confirm mail"
                    message={`Set mail as confirmed for user ${selectedUser.userName}?`}
                />
            )}
            {openDialogType === OpenDialogType.Delete && selectedUser && (
                <ConfirmationDialog
                    isOpen
                    severity="warning"
                    onClose={closeDialog}
                    onConfirm={async () => {
                        await usersController.deleteUser(selectedUser.id);
                        await load();
                        closeDialog();
                    }}
                    title="Delete user"
                    confirmLabel="Delete user"
                    message={`Permanently delete ${selectedUser.userName} and every tracker they own? This cannot be undone.`}
                />
            )}
        </>
    );
}
