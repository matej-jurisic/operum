import {
    Center,
    Loader,
    Modal,
    ScrollArea,
    Stack,
    Table,
    Text,
} from "@mantine/core";
import { useEffect, useState } from "react";
import { PagedResult } from "../../../shared/types/PagedResult";
import { formatDateTime } from "../../../shared/utils/formatters/TypeFormatter";
import { renderValue } from "../../../shared/utils/formatters/ValueRenderer";
import { EntryDto } from "../../entries/types/EntryDto";
import { adminController } from "../api/adminController";
import { AdminTrackerDetailsDto } from "../types/AdminTrackerDetailsDto";
import AdminListFooter from "./AdminListFooter";

interface Props {
    tracker: AdminTrackerDetailsDto;
    onClose: () => void;
}

const PAGE_SIZE = 25;

export default function AdminTrackerEntriesModal({ tracker, onClose }: Props) {
    const [page, setPage] = useState(1);
    const [result, setResult] = useState<PagedResult<EntryDto>>();

    useEffect(() => {
        let cancelled = false;
        adminController
            .getTrackerEntries(tracker.id, page, PAGE_SIZE)
            .then((response) => {
                if (!cancelled) setResult(response.data);
            });
        return () => {
            cancelled = true;
        };
    }, [tracker.id, page]);

    return (
        <Modal
            opened
            onClose={onClose}
            title={`${tracker.name} entries`}
            size="xl"
            centered
        >
            {!result ? (
                <Center py="xl">
                    <Loader size="sm" />
                </Center>
            ) : result.items.length === 0 ? (
                <Text size="sm" c="dimmed">
                    No entries
                </Text>
            ) : (
                <Stack gap="md">
                    <ScrollArea type="auto">
                        <Table striped highlightOnHover verticalSpacing="xs">
                            <Table.Thead>
                                <Table.Tr>
                                    <Table.Th>
                                        <Text size="xs" fw={600}>
                                            Created
                                        </Text>
                                    </Table.Th>
                                    {tracker.fields.map((field) => (
                                        <Table.Th key={field.id}>
                                            <Text
                                                size="xs"
                                                fw={600}
                                                truncate="end"
                                            >
                                                {field.name}
                                            </Text>
                                        </Table.Th>
                                    ))}
                                </Table.Tr>
                            </Table.Thead>
                            <Table.Tbody>
                                {result.items.map((entry) => (
                                    <Table.Tr key={entry.id}>
                                        <Table.Td
                                            style={{ whiteSpace: "nowrap" }}
                                        >
                                            <Text size="xs">
                                                {formatDateTime(
                                                    String(entry.createdAt),
                                                )}
                                            </Text>
                                        </Table.Td>
                                        {tracker.fields.map((field) => {
                                            const fieldValue =
                                                entry.fieldValues.find(
                                                    (fv) =>
                                                        fv.fieldId === field.id,
                                                );
                                            return (
                                                <Table.Td
                                                    key={field.id}
                                                    maw={240}
                                                >
                                                    <Text
                                                        size="xs"
                                                        truncate="end"
                                                    >
                                                        {renderValue(
                                                            fieldValue?.fieldType,
                                                            fieldValue?.value,
                                                        )}
                                                    </Text>
                                                </Table.Td>
                                            );
                                        })}
                                    </Table.Tr>
                                ))}
                            </Table.Tbody>
                        </Table>
                    </ScrollArea>
                    <AdminListFooter
                        page={page}
                        totalPages={Math.ceil(result.totalCount / PAGE_SIZE)}
                        totalCount={result.totalCount}
                        noun={["entry", "entries"]}
                        onPageChange={setPage}
                    />
                </Stack>
            )}
        </Modal>
    );
}
