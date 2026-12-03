"use client";

import { useRef, type ReactNode } from "react";
import { MoreHorizontal } from "lucide-react";

export interface ActionMenuProps {
  label?: string;
  children: ReactNode;
  className?: string;
}

export function ActionMenu({
  label = "Row actions",
  children,
  className = "",
}: ActionMenuProps) {
  const menuRef = useRef<HTMLDetailsElement>(null);

  return (
    <details
      ref={menuRef}
      className={`group relative inline-block ${className}`}
    >
      <summary
        aria-label={label}
        className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:border-primary/25 hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 [&::-webkit-details-marker]:hidden"
      >
        <MoreHorizontal aria-hidden="true" className="h-4 w-4" />
      </summary>
      <div
        onClick={(event) => {
          if (
            event.target instanceof Element &&
            event.target.closest("button")
          ) {
            menuRef.current?.removeAttribute("open");
          }
        }}
        className="absolute right-0 z-30 mt-1 min-w-44 rounded-lg border border-border bg-card p-1 shadow-xl"
      >
        {children}
      </div>
    </details>
  );
}
