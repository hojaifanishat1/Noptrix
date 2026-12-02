import type { ReactNode } from "react";
import { Badge } from "@/components/ui";

export type StatusTone =
  "default" | "success" | "warning" | "danger" | "info" | "outline";

export interface StatusBadgeProps {
  status: string;
  tone?: StatusTone;
  children?: ReactNode;
  className?: string;
}

export function StatusBadge({
  status,
  tone = "default",
  children,
  className = "",
}: StatusBadgeProps) {
  return (
    <Badge variant={tone} className={`whitespace-nowrap ${className}`}>
      {children ?? status.replaceAll("_", " ")}
    </Badge>
  );
}
