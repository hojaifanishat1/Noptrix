import { Search, X } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui";

export interface FilterToolbarProps {
  children?: ReactNode;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  searchLabel?: string;
  actions?: ReactNode;
  onReset?: () => void;
  resetLabel?: string;
  className?: string;
}

export function FilterToolbar({
  children,
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search...",
  searchLabel = "Search records",
  actions,
  onReset,
  resetLabel = "Reset filters",
  className = "",
}: FilterToolbarProps) {
  return (
    <div
      className={`flex flex-col gap-3 rounded-xl border border-border bg-card p-3 sm:flex-row sm:flex-wrap sm:items-end sm:p-4 ${className}`}
    >
      {onSearchChange && (
        <label className="min-w-0 flex-1 sm:min-w-64">
          <span className="sr-only">{searchLabel}</span>
          <span className="relative block">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            />
            <input
              type="search"
              value={searchValue ?? ""}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchLabel}
              className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-9 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15"
            />
            {searchValue && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            )}
          </span>
        </label>
      )}

      {children && (
        <div className="flex min-w-0 flex-1 flex-wrap items-end gap-3">
          {children}
        </div>
      )}

      {onReset && (
        <Button type="button" variant="outline" onClick={onReset}>
          {resetLabel}
        </Button>
      )}
      {actions && (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      )}
    </div>
  );
}
