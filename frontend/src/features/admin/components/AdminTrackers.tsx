import { ScrollArea, Stack } from "@mantine/core";
import { useState } from "react";
import EmptyState from "../../../shared/components/EmptyState";
import { adminController } from "../api/adminController";
import { useAdminList } from "../hooks/useAdminList";
import AdminListFooter from "./AdminListFooter";
import AdminListToolbar from "./AdminListToolbar";
import AdminTrackerCard from "./AdminTrackerCard";
import AdminTrackerDetailsModal from "./AdminTrackerDetailsModal";

const filterOptions = [
    { value: "empty", label: "No entries" },
    { value: "inactive", label: "Inactive 30+ days" },
];

const sortOptions = [
    { value: "name", label: "Name" },
    { value: "owner", label: "Owner" },
    { value: "entries", label: "Most entries" },
    { value: "updated", label: "Recently updated" },
];

export default function AdminTrackers() {
    const list = useAdminList(adminController.getTrackers, "name");
    const [selectedId, setSelectedId] = useState<string>();

    return (
        <>
            <Stack h="100%" gap="md">
                <AdminListToolbar
                    search={list.search}
                    onSearchChange={list.setSearch}
                    searchPlaceholder="Search by name or owner"
                    filter={list.filter}
                    onFilterChange={list.setFilter}
                    filterOptions={filterOptions}
                    sort={list.sort}
                    onSortChange={list.setSort}
                    sortOptions={sortOptions}
                />
                {/* The global request loader already covers the first fetch, so this
                    stays empty until the trackers arrive. */}
                <ScrollArea flex={1} mih={0}>
                    {!list.loaded ? null : list.items.length === 0 ? (
                        list.isFiltered ? (
                            <EmptyState title="No matching trackers" />
                        ) : (
                            <EmptyState
                                title="No trackers yet"
                                hint="Trackers created by any user will appear here."
                            />
                        )
                    ) : (
                        <Stack gap="md" pb="md">
                            {list.items.map((tracker) => (
                                <AdminTrackerCard
                                    key={tracker.id}
                                    tracker={tracker}
                                    onOpen={() => setSelectedId(tracker.id)}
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
                        noun={["tracker", "trackers"]}
                        onPageChange={list.setPage}
                    />
                )}
            </Stack>

            {selectedId && (
                <AdminTrackerDetailsModal
                    trackerId={selectedId}
                    onClose={() => setSelectedId(undefined)}
                    onChanged={list.reload}
                />
            )}
        </>
    );
}
