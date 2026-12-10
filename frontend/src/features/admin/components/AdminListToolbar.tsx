import {
    ActionIcon,
    Group,
    Indicator,
    Popover,
    Select,
    Stack,
    TextInput,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { CiFilter, CiSearch } from "react-icons/ci";

interface Option {
    value: string;
    label: string;
}

interface Props {
    search: string;
    onSearchChange: (value: string) => void;
    searchPlaceholder: string;
    filter?: string;
    onFilterChange?: (value: string) => void;
    filterOptions?: Option[];
    sort: string;
    onSortChange: (value: string) => void;
    sortOptions: Option[];
}

export default function AdminListToolbar(props: Props) {
    const isMobile = useMediaQuery("(max-width: 48em)");

    const filterSelect = props.filterOptions && (
        <Select
            w={isMobile ? undefined : 180}
            label={isMobile ? "Filter" : undefined}
            aria-label="Filter"
            data={[{ value: "", label: "All" }, ...props.filterOptions]}
            value={props.filter}
            onChange={(value) => props.onFilterChange?.(value ?? "")}
            allowDeselect={false}
            comboboxProps={isMobile ? { withinPortal: false } : undefined}
        />
    );

    const sortSelect = (
        <Select
            w={isMobile ? undefined : 180}
            label={isMobile ? "Sort" : undefined}
            aria-label="Sort"
            data={props.sortOptions}
            value={props.sort}
            onChange={(value) => value && props.onSortChange(value)}
            allowDeselect={false}
            comboboxProps={isMobile ? { withinPortal: false } : undefined}
        />
    );

    return (
        <Group gap="sm" wrap="nowrap">
            <TextInput
                flex={1}
                miw={0}
                placeholder={props.searchPlaceholder}
                leftSection={<CiSearch size={18} />}
                value={props.search}
                onChange={(e) => props.onSearchChange(e.currentTarget.value)}
            />
            {isMobile ? (
                <Popover position="bottom-end" shadow="md" width={220}>
                    <Popover.Target>
                        <Indicator disabled={!props.filter} size={8} offset={4}>
                            <ActionIcon
                                size="input-sm"
                                variant="default"
                                aria-label="Filter and sort"
                            >
                                <CiFilter size={18} />
                            </ActionIcon>
                        </Indicator>
                    </Popover.Target>
                    <Popover.Dropdown>
                        <Stack gap="sm">
                            {filterSelect}
                            {sortSelect}
                        </Stack>
                    </Popover.Dropdown>
                </Popover>
            ) : (
                <>
                    {filterSelect}
                    {sortSelect}
                </>
            )}
        </Group>
    );
}
