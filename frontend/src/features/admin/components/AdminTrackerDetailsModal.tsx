import {
    Badge,
    Button,
    Divider,
    Group,
    Modal,
    Select,
    SimpleGrid,
    Stack,
    Text,
} from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { useCallback, useEffect, useState } from "react";
import ConfirmationDialog from "../../../shared/components/ConfirmationDialog";
import { formatRelativeTime } from "../../../shared/utils/formatters/TypeFormatter";
import { trackersController } from "../../trackers/api/trackersController";
import { adminController } from "../api/adminController";
import { AdminTrackerDetailsDto } from "../types/AdminTrackerDetailsDto";
import AdminTrackerEntriesModal from "./AdminTrackerEntriesModal";

interface Props {
    trackerId: string;
    onClose: () => void;
    onChanged: () => void;
}

type PendingAction = "transfer" | "delete" | "entries";

const accessOf = (canEditData: boolean, canEditSchema: boolean) =>
    canEditSchema && canEditData
        ? "Data and schema"
        : canEditSchema
          ? "Schema"
          : canEditData
            ? "Data"
            : "Read only";

function Stat({ label, value }: { label: string; value: string }) {
    return (
        <Stack gap={0}>
            <Text size="xs" c="dimmed" fw={600} tt="uppercase">
                {label}
            </Text>
            <Text fw={600}>{value}</Text>
        </Stack>
    );
}

export default function AdminTrackerDetailsModal(props: Props) {
    const [tracker, setTracker] = useState<AdminTrackerDetailsDto>();
    const [search, setSearch] = useState("");
    const [debouncedSearch] = useDebouncedValue(search, 300);
    const [userOptions, setUserOptions] = useState<
        { value: string; label: string }[]
    >([]);
    const [newOwnerId, setNewOwnerId] = useState<string | null>(null);
    const [pending, setPending] = useState<PendingAction>();

    const load = useCallback(async () => {
        const response = await adminController.getTracker(props.trackerId);
        setTracker(response.data);
    }, [props.trackerId]);

    useEffect(() => {
        load();
    }, [load]);

    useEffect(() => {
        const term = debouncedSearch.trim();
        if (term.length < 2) {
            return;
        }
        const fetchUsers = async () => {
            const response = await trackersController.searchUsers(term);
            setUserOptions(
                (response.data ?? [])
                    .filter((u) => u.id !== tracker?.ownerId)
                    .map((u) => ({ value: u.id, label: u.userName })),
            );
        };
        fetchUsers();
    }, [debouncedSearch, tracker?.ownerId]);

    if (!tracker) {
        return null;
    }

    const newOwnerName = userOptions.find((o) => o.value === newOwnerId)?.label;

    const transfer = async () => {
        if (!newOwnerId) return;
        await adminController.transferTracker(tracker.id, newOwnerId);
        setPending(undefined);
        setNewOwnerId(null);
        setSearch("");
        props.onChanged();
        await load();
    };

    const remove = async () => {
        await adminController.deleteTracker(tracker.id);
        props.onChanged();
        props.onClose();
    };

    return (
        <>
            <Modal
                opened={pending === undefined}
                onClose={props.onClose}
                title={tracker.name}
                size="lg"
                centered
            >
                <Stack gap="md">
                    <Group gap="xs">
                        <Badge variant="outline">
                            Owned by: {tracker.ownerName}
                        </Badge>
                    </Group>
                    {tracker.description && (
                        <Text size="sm" c="dimmed" className="wrapped-text">
                            {tracker.description}
                        </Text>
                    )}
                    <SimpleGrid cols={{ base: 2, sm: 4 }}>
                        <Stat
                            label="Entries"
                            value={tracker.entryCount.toLocaleString()}
                        />
                        <Stat
                            label="Last 30 days"
                            value={tracker.entriesLast30Days.toLocaleString()}
                        />
                        <Stat
                            label="Fields"
                            value={tracker.fieldCount.toLocaleString()}
                        />
                        <Stat
                            label="Last entry"
                            value={
                                tracker.lastEntryAt
                                    ? formatRelativeTime(tracker.lastEntryAt)
                                    : "Never"
                            }
                        />
                    </SimpleGrid>
                    <Group>
                        <Button
                            variant="light"
                            disabled={tracker.entryCount === 0}
                            onClick={() => setPending("entries")}
                        >
                            View entries
                        </Button>
                    </Group>

                    <Divider label="Fields" labelPosition="left" />
                    {tracker.fields.length === 0 ? (
                        <Text size="sm" c="dimmed">
                            No fields
                        </Text>
                    ) : (
                        <Stack gap={6}>
                            {tracker.fields.map((field) => (
                                <Group key={field.id} gap="xs" wrap="nowrap">
                                    <Text
                                        size="sm"
                                        flex={1}
                                        lineClamp={1}
                                        className="wrapped-text"
                                    >
                                        {field.name}
                                    </Text>
                                    {field.required && (
                                        <Badge
                                            size="xs"
                                            variant="light"
                                            color="gray"
                                        >
                                            Required
                                        </Badge>
                                    )}
                                    {field.isCalculated && (
                                        <Badge
                                            size="xs"
                                            variant="light"
                                            color="gray"
                                        >
                                            Calculated
                                        </Badge>
                                    )}
                                    <Badge size="xs" variant="light">
                                        {field.type}
                                    </Badge>
                                </Group>
                            ))}
                        </Stack>
                    )}

                    <Divider label="Collaborators" labelPosition="left" />
                    {tracker.collaborators.length === 0 ? (
                        <Text size="sm" c="dimmed">
                            Not shared
                        </Text>
                    ) : (
                        <Stack gap={6}>
                            {tracker.collaborators.map((c) => (
                                <Group key={c.userId} gap="xs" wrap="nowrap">
                                    <Text
                                        size="sm"
                                        flex={1}
                                        lineClamp={1}
                                        className="wrapped-text"
                                    >
                                        {c.userName}
                                    </Text>
                                    <Badge
                                        size="xs"
                                        variant="light"
                                        color="gray"
                                    >
                                        {accessOf(
                                            c.canEditData,
                                            c.canEditSchema,
                                        )}
                                    </Badge>
                                </Group>
                            ))}
                        </Stack>
                    )}

                    <Divider label="Transfer ownership" labelPosition="left" />
                    <Group gap="sm" align="flex-end" wrap="nowrap">
                        <Select
                            flex={1}
                            placeholder="Search username"
                            searchable
                            searchValue={search}
                            onSearchChange={setSearch}
                            data={userOptions}
                            value={newOwnerId}
                            onChange={setNewOwnerId}
                            nothingFoundMessage={
                                search.trim().length >= 2
                                    ? "No users found"
                                    : undefined
                            }
                        />
                        <Button
                            variant="outline"
                            disabled={!newOwnerId}
                            onClick={() => setPending("transfer")}
                        >
                            Transfer
                        </Button>
                    </Group>

                    <Group justify="flex-end">
                        <Button
                            color="red"
                            variant="outline"
                            onClick={() => setPending("delete")}
                        >
                            Delete tracker
                        </Button>
                    </Group>
                </Stack>
            </Modal>

            {pending === "entries" && (
                <AdminTrackerEntriesModal
                    tracker={tracker}
                    onClose={() => setPending(undefined)}
                />
            )}
            {pending === "transfer" && (
                <ConfirmationDialog
                    isOpen
                    onClose={() => setPending(undefined)}
                    onConfirm={transfer}
                    title="Transfer ownership"
                    confirmLabel="Transfer"
                    message={`Make ${newOwnerName} the owner of ${tracker.name}? ${tracker.ownerName} keeps full edit access as a collaborator.`}
                />
            )}
            {pending === "delete" && (
                <ConfirmationDialog
                    isOpen
                    severity="warning"
                    onClose={() => setPending(undefined)}
                    onConfirm={remove}
                    title="Delete tracker"
                    confirmLabel="Delete tracker"
                    message={`Permanently delete ${tracker.name} and all ${tracker.entryCount.toLocaleString()} of its entries? This cannot be undone.`}
                />
            )}
        </>
    );
}
