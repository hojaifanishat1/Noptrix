"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
    ArrowDown,
    ArrowUp,
    ArrowUpDown,
    Search,
    SlidersHorizontal,
    X,
} from "lucide-react";

export interface DataTableColumn<T> {
    key: string;
    header: string;
    cell: (row: T, index: number) => ReactNode;
    className?: string;
    headerClassName?: string;
    width?: string;
    sortable?: boolean;
    sortValue?: (row: T) => string | number | null | undefined;
}

type Density = "comfortable" | "compact";
type SortDirection = "asc" | "desc";

interface DataTableProps<T> {
    columns: DataTableColumn<T>[];
    data: T[];
    getRowKey?: (row: T, index: number) => string;
    onRowClick?: (row: T, index: number) => void;
    loading?: boolean;
    emptyMessage?: string;
    loadingRows?: number;
    className?: string;

    title?: string;
    description?: string;
    searchable?: boolean;
    searchPlaceholder?: string;
    searchValue?: (row: T) => string;

    enableSelection?: boolean;
    onSelectionChange?: (rows: T[]) => void;

    defaultDensity?: Density;
    stickyHeader?: boolean;
}

export function DataTable<T>({
    columns,
    data,
    getRowKey,
    onRowClick,
    loading = false,
    emptyMessage = "No records found.",
    loadingRows = 6,
    className = "",
    title,
    description,
    searchable = false,
    searchPlaceholder = "Search records...",
    searchValue,
    enableSelection = false,
    onSelectionChange,
    defaultDensity = "comfortable",
    stickyHeader = true,
}: DataTableProps<T>) {
    const [query, setQuery] = useState("");
    const [sortKey, setSortKey] = useState<string | null>(null);
    const [sortDirection, setSortDirection] =
        useState<SortDirection>("asc");
    const [density, setDensity] = useState<Density>(defaultDensity);
    const [selectedKeys, setSelectedKeys] = useState<Set<string>>(
        () => new Set(),
    );

    const getKey = (row: T, index: number) =>
        getRowKey ? getRowKey(row, index) : String(index);

    const visibleRows = useMemo(() => {
        let rows = data.map((row, index) => ({
            row,
            index,
        }));

        if (searchable && searchValue && query.trim()) {
            const term = query.trim().toLowerCase();

            rows = rows.filter(({ row }) =>
                searchValue(row).toLowerCase().includes(term),
            );
        }

        if (sortKey) {
            const column = columns.find(
                (item) => item.key === sortKey,
            );

            if (column?.sortValue) {
                rows.sort((a, b) => {
                    const first = column.sortValue!(a.row);
                    const second = column.sortValue!(b.row);

                    let result = 0;

                    if (
                        typeof first === "number" &&
                        typeof second === "number"
                    ) {
                        result = first - second;
                    } else {
                        result = String(first ?? "").localeCompare(
                            String(second ?? ""),
                            undefined,
                            {
                                numeric: true,
                                sensitivity: "base",
                            },
                        );
                    }

                    return sortDirection === "asc"
                        ? result
                        : -result;
                });
            }
        }

        return rows;
    }, [
        data,
        columns,
        searchable,
        searchValue,
        query,
        sortKey,
        sortDirection,
    ]);

    const visibleKeys = visibleRows.map(({ row, index }) =>
        getKey(row, index),
    );

    const allSelected =
        visibleKeys.length > 0 &&
        visibleKeys.every((key) => selectedKeys.has(key));

    const selectedCount = selectedKeys.size;

    const notifySelection = (next: Set<string>) => {
        setSelectedKeys(next);

        onSelectionChange?.(
            data.filter((row, index) =>
                next.has(getKey(row, index)),
            ),
        );
    };

    const toggleAll = () => {
        const next = new Set(selectedKeys);

        if (allSelected) {
            visibleKeys.forEach((key) => next.delete(key));
        } else {
            visibleKeys.forEach((key) => next.add(key));
        }

        notifySelection(next);
    };

    const toggleRow = (row: T, index: number) => {
        const key = getKey(row, index);
        const next = new Set(selectedKeys);

        if (next.has(key)) {
            next.delete(key);
        } else {
            next.add(key);
        }

        notifySelection(next);
    };

    const toggleSort = (column: DataTableColumn<T>) => {
        if (!column.sortable || !column.sortValue) return;

        if (sortKey === column.key) {
            setSortDirection((current) =>
                current === "asc" ? "desc" : "asc",
            );
        } else {
            setSortKey(column.key);
            setSortDirection("asc");
        }
    };

    const cellPadding =
        density === "compact"
            ? "px-4 py-2.5"
            : "px-4 py-4";

    return (
        <section
            className={`
                overflow-hidden rounded-2xl
                border border-border bg-card
                shadow-sm transition-shadow duration-300
                ${className}
            `}
        >
            {(title || description || searchable) && (
                <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        {title && (
                            <h3 className="text-sm font-semibold text-foreground">
                                {title}
                            </h3>
                        )}

                        {description && (
                            <p className="mt-1 text-xs text-muted-foreground">
                                {description}
                            </p>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {searchable && searchValue && (
                            <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
                                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                                <input
                                    value={query}
                                    onChange={(event) =>
                                        setQuery(event.target.value)
                                    }
                                    placeholder={searchPlaceholder}
                                    aria-label="Search table"
                                    className="h-9 w-full rounded-lg border border-border bg-background pl-9 pr-9 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10"
                                />

                                {query && (
                                    <button
                                        type="button"
                                        onClick={() => setQuery("")}
                                        aria-label="Clear search"
                                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                )}
                            </div>
                        )}

                        <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/40 p-1">
                            <SlidersHorizontal className="mx-1 h-3.5 w-3.5 text-muted-foreground" />

                            <button
                                type="button"
                                onClick={() => setDensity("comfortable")}
                                aria-pressed={density === "comfortable"}
                                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                                    density === "comfortable"
                                        ? "bg-background text-foreground shadow-sm"
                                        : "text-muted-foreground hover:text-foreground"
                                }`}
                            >
                                Comfortable
                            </button>

                            <button
                                type="button"
                                onClick={() => setDensity("compact")}
                                aria-pressed={density === "compact"}
                                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                                    density === "compact"
                                        ? "bg-background text-foreground shadow-sm"
                                        : "text-muted-foreground hover:text-foreground"
                                }`}
                            >
                                Compact
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {enableSelection && selectedCount > 0 && (
                <div className="flex items-center justify-between border-b border-border bg-primary/5 px-4 py-2.5">
                    <span className="text-xs font-semibold text-foreground">
                        {selectedCount} row(s) selected
                    </span>

                    <button
                        type="button"
                        onClick={() => notifySelection(new Set())}
                        className="text-xs font-semibold text-primary hover:underline"
                    >
                        Clear selection
                    </button>
                </div>
            )}

            <div className="max-h-[75vh] w-full overflow-auto">
                <table className="w-full min-w-[640px] border-separate border-spacing-0">
                    <thead
                        className={
                            stickyHeader
                                ? "sticky top-0 z-10"
                                : undefined
                        }
                    >
                        <tr className="bg-muted/80 backdrop-blur-md">
                            {enableSelection && (
                                <th className={`${cellPadding} w-12 border-b border-border`}>
                                    <input
                                        type="checkbox"
                                        checked={allSelected}
                                        onChange={toggleAll}
                                        aria-label="Select all visible rows"
                                        className="h-4 w-4 cursor-pointer rounded accent-primary"
                                    />
                                </th>
                            )}

                            {columns.map((column) => {
                                const active = sortKey === column.key;

                                return (
                                    <th
                                        key={column.key}
                                        scope="col"
                                        style={{ width: column.width }}
                                        aria-sort={
                                            active
                                                ? sortDirection === "asc"
                                                    ? "ascending"
                                                    : "descending"
                                                : "none"
                                        }
                                        className={`
                                            ${cellPadding}
                                            border-b border-border
                                            text-left text-[11px]
                                            font-bold uppercase tracking-wider
                                            text-muted-foreground
                                            ${column.headerClassName || ""}
                                        `}
                                    >
                                        {column.sortable && column.sortValue ? (
                                            <button
                                                type="button"
                                                onClick={() => toggleSort(column)}
                                                className="inline-flex items-center gap-2 transition-colors hover:text-foreground"
                                            >
                                                {column.header}

                                                {active ? (
                                                    sortDirection === "asc" ? (
                                                        <ArrowUp className="h-3.5 w-3.5" />
                                                    ) : (
                                                        <ArrowDown className="h-3.5 w-3.5" />
                                                    )
                                                ) : (
                                                    <ArrowUpDown className="h-3.5 w-3.5 opacity-50" />
                                                )}
                                            </button>
                                        ) : (
                                            column.header
                                        )}
                                    </th>
                                );
                            })}
                        </tr>
                    </thead>

                    <tbody>
                        {loading ? (
                            Array.from({ length: loadingRows }).map(
                                (_, rowIndex) => (
                                    <tr key={`skeleton-${rowIndex}`}>
                                        {enableSelection && (
                                            <td className="border-b border-border px-4 py-4">
                                                <div className="h-4 w-4 animate-pulse rounded bg-muted" />
                                            </td>
                                        )}

                                        {columns.map((column, columnIndex) => (
                                            <td
                                                key={column.key}
                                                className={`${cellPadding} border-b border-border/70`}
                                            >
                                                <div
                                                    className="h-4 animate-pulse rounded-md bg-muted"
                                                    style={{
                                                        width:
                                                            `${45 + ((rowIndex + columnIndex) % 4) * 12}%`,
                                                    }}
                                                />
                                            </td>
                                        ))}
                                    </tr>
                                ),
                            )
                        ) : visibleRows.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={
                                        columns.length +
                                        (enableSelection ? 1 : 0)
                                    }
                                    className="px-4 py-16 text-center"
                                >
                                    <div className="mx-auto flex max-w-sm flex-col items-center">
                                        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted">
                                            <Search className="h-5 w-5 text-muted-foreground" />
                                        </div>

                                        <p className="text-sm font-semibold text-foreground">
                                            {query.trim()
                                                ? "No matching records"
                                                : "Nothing to display"}
                                        </p>

                                        <p className="mt-1 text-xs text-muted-foreground">
                                            {query.trim()
                                                ? "Try another search term."
                                                : emptyMessage}
                                        </p>

                                        {query.trim() && (
                                            <button
                                                type="button"
                                                onClick={() => setQuery("")}
                                                className="mt-3 text-xs font-semibold text-primary hover:underline"
                                            >
                                                Clear search
                                            </button>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            visibleRows.map(({ row, index }) => {
                                const key = getKey(row, index);
                                const selected = selectedKeys.has(key);

                                return (
                                    <tr
                                        key={key}
                                        onClick={
                                            onRowClick
                                                ? () => onRowClick(row, index)
                                                : undefined
                                        }
                                        className={`
                                            group transition-colors duration-200
                                            ${selected ? "bg-primary/5" : "bg-card"}
                                            ${onRowClick ? "cursor-pointer" : ""}
                                            hover:bg-muted/50
                                        `}
                                    >
                                        {enableSelection && (
                                            <td
                                                className={`${cellPadding} border-b border-border/70`}
                                                onClick={(event) =>
                                                    event.stopPropagation()
                                                }
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={selected}
                                                    onChange={() =>
                                                        toggleRow(row, index)
                                                    }
                                                    aria-label={`Select row ${index + 1}`}
                                                    className="h-4 w-4 cursor-pointer rounded accent-primary"
                                                />
                                            </td>
                                        )}

                                        {columns.map((column) => (
                                            <td
                                                key={column.key}
                                                className={`
                                                    ${cellPadding}
                                                    border-b border-border/70
                                                    text-sm text-foreground
                                                    ${column.className || ""}
                                                `}
                                            >
                                                {column.cell(row, index)}
                                            </td>
                                        ))}
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>

            {!loading && (
                <div className="flex flex-col gap-2 border-t border-border bg-muted/20 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-muted-foreground">
                        Showing{" "}
                        <span className="font-semibold text-foreground">
                            {visibleRows.length}
                        </span>{" "}
                        of{" "}
                        <span className="font-semibold text-foreground">
                            {data.length}
                        </span>{" "}
                        records
                    </p>

                    {enableSelection && (
                        <p className="text-xs text-muted-foreground">
                            {selectedCount} selected
                        </p>
                    )}
                </div>
            )}
        </section>
    );
}
