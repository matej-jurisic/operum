import { Group, Select, TextInput } from "@mantine/core";
import { CiSearch } from "react-icons/ci";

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
    return (
        <Group gap="sm" wrap="wrap">
            <TextInput
                flex={1}
                miw={200}
                placeholder={props.searchPlaceholder}
                leftSection={<CiSearch size={18} />}
                value={props.search}
                onChange={(e) => props.onSearchChange(e.currentTarget.value)}
            />
            {props.filterOptions && (
                <Select
                    w={180}
                    aria-label="Filter"
                    data={[{ value: "", label: "All" }, ...props.filterOptions]}
                    value={props.filter}
                    onChange={(value) => props.onFilterChange?.(value ?? "")}
                    allowDeselect={false}
                />
            )}
            <Select
                w={180}
                aria-label="Sort"
                data={props.sortOptions}
                value={props.sort}
                onChange={(value) => value && props.onSortChange(value)}
                allowDeselect={false}
            />
        </Group>
    );
}
