"use client";

import {
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
} from "lucide-react";

interface TablePaginationProps {
    page: number;
    totalPages: number;
    totalItems?: number;
    pageSize?: number;
    onPageChange: (page: number) => void;
    disabled?: boolean;
    className?: string;

    pageSizeOptions?: number[];
    onPageSizeChange?: (size: number) => void;
}

export function TablePagination({
    page,
    totalPages,
    totalItems,
    pageSize,
    onPageChange,
    disabled = false,
    className = "",
    pageSizeOptions = [10, 20, 50, 100],
    onPageSizeChange,
}: TablePaginationProps) {
    const safeTotalPages = Math.max(1, totalPages);
    const safePage = Math.min(
        Math.max(1, page),
        safeTotalPages,
    );

    const canPrevious = safePage > 1;
    const canNext = safePage < safeTotalPages;

    const startItem =
        totalItems !== undefined && pageSize
            ? totalItems === 0
                ? 0
                : (safePage - 1) * pageSize + 1
            : undefined;

    const endItem =
        totalItems !== undefined && pageSize
            ? Math.min(safePage * pageSize, totalItems)
            : undefined;

    const pages = Array.from(
        new Set([
            1,
            safePage - 1,
            safePage,
            safePage + 1,
            safeTotalPages,
        ]),
    )
        .filter((value) => value >= 1 && value <= safeTotalPages)
        .sort((a, b) => a - b);

    const buttonClass =
        "inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary/25 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none";

    return (
        <div
            className={`
                flex flex-col gap-3 border-t border-border
                bg-card px-4 py-3
                sm:flex-row sm:items-center sm:justify-between
                ${className}
            `}
        >
            <div className="flex flex-wrap items-center gap-3">
                <p className="text-xs text-muted-foreground">
                    {startItem !== undefined && endItem !== undefined ? (
                        <>
                            Showing{" "}
                            <span className="font-semibold text-foreground">
                                {startItem}–{endItem}
                            </span>{" "}
                            of{" "}
                            <span className="font-semibold text-foreground">
                                {totalItems}
                            </span>
                        </>
                    ) : (
                        <>
                            Page{" "}
                            <span className="font-semibold text-foreground">
                                {safePage}
                            </span>{" "}
                            of{" "}
                            <span className="font-semibold text-foreground">
                                {safeTotalPages}
                            </span>
                        </>
                    )}
                </p>

                {onPageSizeChange && pageSize && (
                    <label className="flex items-center gap-2 text-xs text-muted-foreground">
                        Rows per page

                        <select
                            value={pageSize}
                            disabled={disabled}
                            onChange={(event) =>
                                onPageSizeChange(Number(event.target.value))
                            }
                            className="h-8 rounded-lg border border-border bg-background px-2 text-xs text-foreground outline-none focus:border-primary"
                        >
                            {pageSizeOptions.map((size) => (
                                <option key={size} value={size}>
                                    {size}
                                </option>
                            ))}
                        </select>
                    </label>
                )}
            </div>

            <nav
                aria-label="Table pagination"
                className="flex flex-wrap items-center gap-1.5"
            >
                <button
                    type="button"
                    className={buttonClass}
                    disabled={disabled || !canPrevious}
                    onClick={() => onPageChange(1)}
                    aria-label="First page"
                >
                    <ChevronsLeft className="h-4 w-4" />
                </button>

                <button
                    type="button"
                    className={buttonClass}
                    disabled={disabled || !canPrevious}
                    onClick={() => onPageChange(safePage - 1)}
                    aria-label="Previous page"
                >
                    <ChevronLeft className="h-4 w-4" />
                    <span className="hidden sm:inline">Previous</span>
                </button>

                {pages.map((pageNumber, index) => {
                    const previous = pages[index - 1];
                    const hasGap =
                        previous !== undefined &&
                        pageNumber - previous > 1;

                    return (
                        <span
                            key={pageNumber}
                            className="contents"
                        >
                            {hasGap && (
                                <span className="px-1 text-xs text-muted-foreground">
                                    …
                                </span>
                            )}

                            <button
                                type="button"
                                disabled={disabled}
                                onClick={() => onPageChange(pageNumber)}
                                aria-label={`Page ${pageNumber}`}
                                aria-current={
                                    pageNumber === safePage
                                        ? "page"
                                        : undefined
                                }
                                className={`
                                    h-9 min-w-9 rounded-lg border px-2.5
                                    text-xs font-semibold transition-all
                                    focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40
                                    disabled:pointer-events-none disabled:opacity-40
                                    ${
                                        pageNumber === safePage
                                            ? "border-primary bg-primary text-primary-foreground shadow-sm"
                                            : "border-border bg-background text-foreground hover:bg-muted"
                                    }
                                `}
                            >
                                {pageNumber}
                            </button>
                        </span>
                    );
                })}

                <button
                    type="button"
                    className={buttonClass}
                    disabled={disabled || !canNext}
                    onClick={() => onPageChange(safePage + 1)}
                    aria-label="Next page"
                >
                    <span className="hidden sm:inline">Next</span>
                    <ChevronRight className="h-4 w-4" />
                </button>

                <button
                    type="button"
                    className={buttonClass}
                    disabled={disabled || !canNext}
                    onClick={() => onPageChange(safeTotalPages)}
                    aria-label="Last page"
                >
                    <ChevronsRight className="h-4 w-4" />
                </button>
            </nav>
        </div>
    );
}
