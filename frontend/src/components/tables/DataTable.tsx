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
export type DataTableSortMode = "client" | "server";
export type DataTableSearchMode = "client" | "server";

export interface DataTableSortState {
  key: string;
  direction: SortDirection;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  getRowKey?: (row: T, index: number) => string;
  onRowClick?: (row: T, index: number) => void;
  loading?: boolean;
  emptyMessage?: string;
  loadingRows?: number;
  className?: string;
  appearance?: "default" | "premium";

  title?: string;
  description?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  searchValue?: (row: T) => string;
  searchMode?: DataTableSearchMode;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;

  sortMode?: DataTableSortMode;
  sortState?: DataTableSortState | null;
  onSortChange?: (sort: DataTableSortState) => void;

  enableSelection?: boolean;
  onSelectionChange?: (rows: T[]) => void;

  defaultDensity?: Density;
  stickyHeader?: boolean;
  showSummary?: boolean;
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
  appearance = "default",
  title,
  description,
  searchable = false,
  searchPlaceholder = "Search records...",
  searchValue,
  searchMode = "client",
  searchQuery,
  onSearchChange,
  sortMode = "client",
  sortState,
  onSortChange,
  enableSelection = false,
  onSelectionChange,
  defaultDensity = "comfortable",
  stickyHeader = true,
  showSummary = true,
}: DataTableProps<T>) {
  const [localQuery, setLocalQuery] = useState("");
  const [localSort, setLocalSort] = useState<DataTableSortState | null>(null);
  const [density, setDensity] = useState<Density>(defaultDensity);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(
    () => new Set(),
  );

  const query =
    searchMode === "server" ? (searchQuery ?? localQuery) : localQuery;
  const activeSort =
    sortMode === "server" && sortState !== undefined ? sortState : localSort;
  const sortKey = activeSort?.key ?? null;
  const sortDirection = activeSort?.direction ?? "asc";

  const getKey = (row: T, index: number) =>
    getRowKey ? getRowKey(row, index) : String(index);

  const visibleRows = useMemo(() => {
    let rows = data.map((row, index) => ({
      row,
      index,
    }));

    if (searchMode === "client" && searchable && searchValue && query.trim()) {
      const term = query.trim().toLowerCase();

      rows = rows.filter(({ row }) =>
        searchValue(row).toLowerCase().includes(term),
      );
    }

    if (sortMode === "client" && sortKey) {
      const column = columns.find((item) => item.key === sortKey);

      if (column?.sortValue) {
        rows.sort((a, b) => {
          const first = column.sortValue!(a.row);
          const second = column.sortValue!(b.row);

          let result = 0;

          if (typeof first === "number" && typeof second === "number") {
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

          return sortDirection === "asc" ? result : -result;
        });
      }
    }

    return rows;
  }, [
    data,
    columns,
    searchable,
    searchMode,
    searchValue,
    query,
    sortMode,
    sortKey,
    sortDirection,
  ]);

  const visibleKeys = visibleRows.map(({ row, index }) => getKey(row, index));

  const allSelected =
    visibleKeys.length > 0 && visibleKeys.every((key) => selectedKeys.has(key));

  const selectedCount = selectedKeys.size;

  const notifySelection = (next: Set<string>) => {
    setSelectedKeys(next);

    onSelectionChange?.(
      data.filter((row, index) => next.has(getKey(row, index))),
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

  const handleSearchChange = (value: string) => {
    setLocalQuery(value);

    if (searchMode === "server") {
      onSearchChange?.(value);
    }
  };

  const toggleSort = (column: DataTableColumn<T>) => {
    if (!column.sortable || (sortMode === "client" && !column.sortValue)) {
      return;
    }

    const nextSort: DataTableSortState = {
      key: column.key,
      direction:
        sortKey === column.key && sortDirection === "asc" ? "desc" : "asc",
    };

    setLocalSort(nextSort);
    onSortChange?.(nextSort);
  };

  const cellPadding =
    appearance === "premium"
      ? density === "compact" ? "px-2.5 py-2" : "px-2.5 py-3"
      : density === "compact" ? "px-4 py-2.5" : "px-4 py-4";

  return (
    <section
      className={`
                overflow-hidden
                ${appearance === "premium"
                  ? "rounded-2xl border border-border/80 bg-card shadow-lg shadow-black/[0.035] dark:shadow-black/20"
                  : "rounded-2xl border border-border bg-card shadow-sm transition-shadow duration-300"}
                ${className}
            `}
    >
      {(title || description || searchable) && (
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            {title && (
              <h3 className="text-sm font-semibold text-foreground">{title}</h3>
            )}

            {description && (
              <p className="mt-1 text-xs text-muted-foreground">
                {description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {searchable && (searchMode === "server" || searchValue) && (
              <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                <input
                  value={query}
                  onChange={(event) => handleSearchChange(event.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label="Search table"
                  className="h-9 w-full rounded-lg border border-border bg-background pl-9 pr-9 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10"
                />

                {query && (
                  <button
                    type="button"
                    onClick={() => handleSearchChange("")}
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

      <div className="w-full overflow-x-auto">
        <table className={`w-full border-separate border-spacing-0 ${
          appearance === "premium"
            ? "min-w-[1000px] table-fixed"
            : "min-w-[640px]"
        }`}>
          <thead className={stickyHeader ? "sticky top-0 z-10" : undefined}>
            <tr className={
              appearance === "premium"
                ? "bg-muted/70 backdrop-blur-xl"
                : "bg-muted/80 backdrop-blur-md"
            }>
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
                                            ${appearance === "premium" ? "py-5 tracking-[0.12em]" : ""}
                                            ${column.headerClassName || ""}
                                        `}
                  >
                    {column.sortable &&
                    (sortMode === "server" || column.sortValue) ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(column)}
                        aria-label={`Sort by ${column.header}${active ? `, currently ${sortDirection === "asc" ? "ascending" : "descending"}` : ""}`}
                        className="inline-flex items-center gap-2 rounded-sm transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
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
              Array.from({ length: loadingRows }).map((_, rowIndex) => (
                <tr key={`skeleton-${rowIndex}`}>
                  {enableSelection && (
                    <td className="border-b border-border px-4 py-4">
                      <div className="h-4 w-4 animate-pulse rounded bg-muted" />
                    </td>
                  )}

                  {columns.map((column, columnIndex) => (
                    <td
                      key={column.key}
                      className={`${cellPadding} border-b border-border/70 ${appearance === "premium" ? "bg-muted/10" : ""}`}
                    >
                      <div
                        className={`h-4 animate-pulse rounded-md ${
                          appearance === "premium"
                            ? "bg-gradient-to-r from-muted via-muted/60 to-muted"
                            : "bg-muted"
                        }`}
                        style={{
                          width: `${45 + ((rowIndex + columnIndex) % 4) * 12}%`,
                        }}
                      />
                    </td>
                  ))}
                </tr>
              ))
            ) : visibleRows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + (enableSelection ? 1 : 0)}
                  className="px-4 py-16 text-center"
                >
                  <div className="mx-auto flex max-w-sm flex-col items-center">
                    <div className={`mb-3 flex h-12 w-12 items-center justify-center rounded-2xl ${
                      appearance === "premium"
                        ? "border border-border bg-background shadow-sm"
                        : "bg-muted"
                    }`}>
                      <Search className="h-5 w-5 text-muted-foreground" />
                    </div>

                    <p className="text-sm font-semibold text-foreground">
                      {query.trim()
                        ? "No matching records"
                        : "Nothing to display"}
                    </p>

                    <p className="mt-1 text-xs text-muted-foreground">
                      {query.trim() ? "Try another search term." : emptyMessage}
                    </p>

                    {query.trim() && (
                      <button
                        type="button"
                        onClick={() => handleSearchChange("")}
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
                        ? (event) => {
                            const target = event.target;
                            const isInteractive =
                              target instanceof Element &&
                              target.closest(
                                "a, button, input, select, textarea, [role='button'], [contenteditable='true']",
                              );

                            if (!isInteractive) {
                              onRowClick(row, index);
                            }
                          }
                        : undefined
                    }
                    onKeyDown={
                      onRowClick
                        ? (event) => {
                            if (
                              (event.key === "Enter" || event.key === " ") &&
                              event.target === event.currentTarget
                            ) {
                              event.preventDefault();
                              onRowClick(row, index);
                            }
                          }
                        : undefined
                    }
                    tabIndex={onRowClick ? 0 : undefined}
                    aria-selected={enableSelection ? selected : undefined}
                    className={`
                                            group transition-colors duration-200
                                            ${selected ? "bg-primary/5" : "bg-card"}
                                            ${onRowClick ? "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40" : ""}
                                            ${appearance === "premium" ? "hover:bg-primary/[0.035] [&>td]:border-border/50" : "hover:bg-muted/50"}
                                        `}
                  >
                    {enableSelection && (
                      <td
                        className={`${cellPadding} border-b border-border/70`}
                        onClick={(event) => event.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => toggleRow(row, index)}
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

      {!loading && showSummary && (
        <div className="flex flex-col gap-2 border-t border-border bg-muted/20 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            Showing{" "}
            <span className="font-semibold text-foreground">
              {visibleRows.length}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-foreground">{data.length}</span>{" "}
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
