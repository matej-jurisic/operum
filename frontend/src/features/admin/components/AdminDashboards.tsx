import { ScrollArea, Stack } from "@mantine/core";
import { useState } from "react";
import EmptyState from "../../../shared/components/EmptyState";
import { adminController } from "../api/adminController";
import { useAdminList } from "../hooks/useAdminList";
import AdminDashboardCard from "./AdminDashboardCard";
import AdminDashboardDetailsModal from "./AdminDashboardDetailsModal";
import AdminListFooter from "./AdminListFooter";
import AdminListToolbar from "./AdminListToolbar";

const sortOptions = [
    { value: "name", label: "Name" },
    { value: "owner", label: "Owner" },
    { value: "widgets", label: "Most widgets" },
];

export default function AdminDashboards() {
    const list = useAdminList(adminController.getDashboards, "name");
    const [selectedId, setSelectedId] = useState<string>();

    return (
        <>
            <Stack h="100%" gap="md">
                <AdminListToolbar
                    search={list.search}
                    onSearchChange={list.setSearch}
                    searchPlaceholder="Search by name or owner"
                    sort={list.sort}
                    onSortChange={list.setSort}
                    sortOptions={sortOptions}
                />
                <ScrollArea flex={1} mih={0}>
                    {!list.loaded ? null : list.items.length === 0 ? (
                        <EmptyState
                            title={
                                list.isFiltered
                                    ? "No matching dashboards"
                                    : "No dashboards yet"
                            }
                        />
                    ) : (
                        <Stack gap="md" pb="md">
                            {list.items.map((dashboard) => (
                                <AdminDashboardCard
                                    key={dashboard.id}
                                    dashboard={dashboard}
                                    onOpen={() => setSelectedId(dashboard.id)}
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
                        noun={["dashboard", "dashboards"]}
                        onPageChange={list.setPage}
                    />
                )}
            </Stack>

            {selectedId && (
                <AdminDashboardDetailsModal
                    dashboardId={selectedId}
                    onClose={() => setSelectedId(undefined)}
                />
            )}
        </>
    );
}
