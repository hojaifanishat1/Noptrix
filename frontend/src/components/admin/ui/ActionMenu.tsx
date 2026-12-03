"use client";

import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { MoreHorizontal } from "lucide-react";

export interface ActionMenuProps {
  label?: string;
  children: ReactNode;
  className?: string;
}

interface MenuPosition {
  top: number;
  left: number;
}

export function ActionMenu({
  label = "Row actions",
  children,
  className = "",
}: ActionMenuProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<MenuPosition | null>(null);

  useEffect(() => {
    if (!open) return;

    const updatePosition = () => {
      const trigger = triggerRef.current;
      if (!trigger) return;

      const rect = trigger.getBoundingClientRect();
      const menuWidth = 176;
      const menuHeight = Math.min(
        menuRef.current?.scrollHeight || 240,
        240,
      );
      const gap = 6;
      const viewportPadding = 8;

      const spaceBelow = window.innerHeight - rect.bottom;
      const shouldOpenAbove =
        spaceBelow < menuHeight + gap &&
        rect.top > menuHeight + gap;

      const top = shouldOpenAbove
        ? Math.max(
            viewportPadding,
            rect.top - menuHeight - gap,
          )
        : Math.min(
            window.innerHeight - menuHeight - viewportPadding,
            rect.bottom + gap,
          );

      const left = Math.max(
        viewportPadding,
        Math.min(
          window.innerWidth - menuWidth - viewportPadding,
          rect.right - menuWidth,
        ),
      );

      setPosition({ top, left });
    };

    updatePosition();

    const closeOnOutsideClick = (event: PointerEvent) => {
      const target = event.target;

      if (!(target instanceof Node)) return;

      if (
        !triggerRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleArrowNavigation = (event: KeyboardEvent) => {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;

      const menuItems = Array.from(
        menuRef.current?.querySelectorAll<HTMLElement>(
          "button:not(:disabled), [role='menuitem']:not([aria-disabled='true'])",
        ) ?? [],
      );

      if (menuItems.length === 0) return;

      event.preventDefault();
      const activeIndex = menuItems.indexOf(
        document.activeElement as HTMLElement,
      );
      const nextIndex =
        event.key === "ArrowDown"
          ? activeIndex >= 0
            ? (activeIndex + 1) % menuItems.length
            : 0
          : activeIndex >= 0
            ? (activeIndex - 1 + menuItems.length) % menuItems.length
            : menuItems.length - 1;

      menuItems[nextIndex]?.focus();
    };

    const closeOnScroll = () => setOpen(false);

    document.addEventListener(
      "pointerdown",
      closeOnOutsideClick,
      true,
    );
    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("keydown", handleArrowNavigation);
    window.addEventListener("scroll", closeOnScroll, true);
    window.addEventListener("resize", closeOnScroll);

    const focusFrame = window.requestAnimationFrame(() => {
      menuRef.current
        ?.querySelector<HTMLElement>(
          "button:not(:disabled), [role='menuitem']:not([aria-disabled='true'])",
        )
        ?.focus();
    });

    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener(
        "pointerdown",
        closeOnOutsideClick,
        true,
      );
      document.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("keydown", handleArrowNavigation);
      window.removeEventListener("scroll", closeOnScroll, true);
      window.removeEventListener("resize", closeOnScroll);
    };
  }, [open]);

  const menu =
    typeof document !== "undefined" && open && position
      ? createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label={label}
            style={{
              position: "fixed",
              top: position.top,
              left: position.left,
              width: 176,
              maxHeight: "min(240px, calc(100dvh - 16px))",
              overflowY: "auto",
              zIndex: 9999,
            }}
            onClick={(event) => {
              const target = event.target;

              if (
                target instanceof Element &&
                target.closest("button")
              ) {
                setOpen(false);
              }
            }}
            className="rounded-lg border border-border bg-card p-1 shadow-xl"
          >
            {children}
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <div className={`inline-flex ${className}`}>
        <button
          ref={triggerRef}
          type="button"
          aria-label={label}
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => {
            setPosition(null);
            setOpen((current) => !current);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setPosition(null);
              setOpen(true);
            }
          }}
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <MoreHorizontal
            aria-hidden="true"
            className="h-4 w-4"
          />
        </button>
      </div>
      {menu}
    </>
  );
}
