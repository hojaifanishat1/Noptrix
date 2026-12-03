import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui";

export interface StatsCardItem {
  id: string;
  label: string;
  value: ReactNode;
  description?: ReactNode;
  icon?: LucideIcon;
  trend?: ReactNode;
}

export interface StatsCardsProps {
  items: readonly StatsCardItem[];
  loading?: boolean;
  loadingCount?: number;
  columns?: 3 | 4 | 5;
  className?: string;
}

const columnClasses = {
  3: "xl:grid-cols-3",
  4: "xl:grid-cols-4",
  5: "xl:grid-cols-5",
} as const;

export function StatsCards({
  items,
  loading = false,
  loadingCount = 4,
  columns = 4,
  className = "",
}: StatsCardsProps) {
  const gridClassName = `grid gap-3 sm:grid-cols-2 ${columnClasses[columns]} ${className}`;

  if (loading) {
    return (
      <div
        className={gridClassName}
        role="status"
        aria-label="Loading summary statistics"
        aria-busy="true"
      >
        {Array.from({ length: Math.max(1, loadingCount) }, (_, index) => (
          <Card key={index} className="p-5">
            <div className="h-3 w-24 animate-pulse rounded bg-muted" />
            <div className="mt-4 h-8 w-32 animate-pulse rounded bg-muted" />
            <div className="mt-3 h-3 w-40 animate-pulse rounded bg-muted" />
          </Card>
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return null;
  }

  return (
    <div className={gridClassName}>
      {items.map(({ id, label, value, description, icon: Icon, trend }) => (
        <Card key={id} className="min-w-0 p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-muted-foreground">
                {label}
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums text-foreground">
                {value}
              </p>
            </div>
            {Icon && (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon aria-hidden="true" className="h-5 w-5" />
              </span>
            )}
          </div>
          {(description || trend) && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              {description && (
                <span className="text-muted-foreground">{description}</span>
              )}
              {trend && <span className="font-medium">{trend}</span>}
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}
