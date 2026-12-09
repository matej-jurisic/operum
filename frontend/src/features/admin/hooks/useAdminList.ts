import { useDebouncedValue } from "@mantine/hooks";
import { useCallback, useEffect, useState } from "react";
import { ApiResponse } from "../../../shared/types/ApiResponse";
import { PagedResult } from "../../../shared/types/PagedResult";
import { AdminListQuery } from "../types/AdminListQuery";

const PAGE_SIZE = 25;

export function useAdminList<T>(
    fetchPage: (query: AdminListQuery) => Promise<ApiResponse<PagedResult<T>>>,
    defaultSort: string,
) {
    const [search, setSearch] = useState("");
    const [debouncedSearch] = useDebouncedValue(search.trim(), 300);
    const [filter, setFilter] = useState("");
    const [sort, setSort] = useState(defaultSort);
    const [page, setPage] = useState(1);
    const [result, setResult] = useState<PagedResult<T>>();

    const reload = useCallback(async () => {
        const response = await fetchPage({
            search: debouncedSearch,
            filter,
            sort,
            page,
            pageSize: PAGE_SIZE,
        });
        setResult(response.data);
    }, [fetchPage, debouncedSearch, filter, sort, page]);

    useEffect(() => {
        reload();
    }, [reload]);

    const totalPages = result
        ? Math.max(1, Math.ceil(result.totalCount / result.pageSize))
        : 1;

    const resetting =
        <V>(set: (value: V) => void) =>
        (value: V) => {
            set(value);
            setPage(1);
        };

    return {
        search,
        setSearch: resetting(setSearch),
        filter,
        setFilter: resetting(setFilter),
        sort,
        setSort: resetting(setSort),
        page,
        setPage,
        totalPages,
        items: result?.items ?? [],
        totalCount: result?.totalCount ?? 0,
        loaded: result !== undefined,
        isFiltered: debouncedSearch !== "" || filter !== "",
        reload,
    };
}
