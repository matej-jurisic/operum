import { Group, Pagination, Text, useMantineTheme } from "@mantine/core";

interface Props {
    page: number;
    totalPages: number;
    totalCount: number;
    noun: [string, string];
    onPageChange: (page: number) => void;
}

export default function AdminListFooter(props: Props) {
    const theme = useMantineTheme();
    const [one, many] = props.noun;

    return (
        <Group justify="space-between" gap="sm">
            <Text size="sm" c="dimmed">
                {props.totalCount.toLocaleString()}{" "}
                {props.totalCount === 1 ? one : many}
            </Text>
            {props.totalPages > 1 && (
                <Pagination
                    siblings={0}
                    value={props.page}
                    onChange={props.onPageChange}
                    total={props.totalPages}
                    color={theme.primaryColor}
                    size="sm"
                />
            )}
        </Group>
    );
}
