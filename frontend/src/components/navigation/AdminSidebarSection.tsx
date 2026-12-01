"use client";

import Link from "next/link";

import {
    ChevronDown,
    ChevronRight,
    Star,
} from "lucide-react";

import type {
    AdminNavigationSection,
} from "./admin-navigation";

interface AdminSidebarSectionProps {
    section: AdminNavigationSection;
    collapsed: boolean;
    active: boolean;
    open: boolean;
    favoriteItems: readonly string[];
    isItemActive: (href: string) => boolean;
    onToggleSection: (sectionId: string) => void;
    onToggleFavorite: (href: string) => void;
}

export default function AdminSidebarSection({
    section,
    collapsed,
    active,
    open,
    favoriteItems,
    isItemActive,
    onToggleSection,
    onToggleFavorite,
}: AdminSidebarSectionProps) {
    const SectionIcon = section.icon;

    if (collapsed) {
        return (
            <div className="space-y-1">
                {section.items.map((item, index) => {
                    const Icon = item.icon;

                    return (
                        <Link
                            key={item.id}
                            href={item.href}
                            title={item.label}
                            className={[
                                "group relative flex items-center justify-center overflow-hidden rounded-xl p-3",
                                "text-gray-700 transition-all duration-300 ease-out",
                                "hover:scale-105 hover:shadow-sm active:scale-95",
                                "motion-reduce:transform-none motion-reduce:transition-none",
                                "hover:bg-gray-100 hover:text-gray-900",
                                "dark:text-gray-300 dark:hover:bg-gray-900",
                                isItemActive(
                                    item.href,
                                )
                                    ? "bg-gradient-to-r from-gray-200 via-gray-100 to-white text-gray-950 shadow-[0_4px_14px_rgba(0,0,0,0.07)] dark:from-gray-800 dark:via-gray-900 dark:to-black dark:text-white dark:shadow-[0_4px_18px_rgba(255,255,255,0.04)]"
                                    : "",
                            ].join(" ")}
                            aria-current={isItemActive(item.href) ? "page" : undefined}
                        >
                            <span className="transition-transform duration-300 ease-out group-hover:scale-110 group-hover:-rotate-3">
                                <Icon size={19} strokeWidth={1.8} />
                            </span>
                        </Link>
                    );
                })}
            </div>
        );
    }

    return (
        <div>
            <button
                type="button"
                onClick={() =>
                    onToggleSection(
                        section.id,
                    )
                }
                className={[
                    "group relative flex w-full items-center overflow-hidden rounded-xl",
                    "px-3 py-2.5",
                    "text-sm font-medium",
                    "transition-all duration-300 ease-out",
                    "hover:translate-x-0.5 active:scale-[0.99]",
                    "motion-reduce:transform-none motion-reduce:transition-none",
                    "hover:bg-gray-100 hover:text-gray-900",
                    "dark:hover:bg-gray-900",
                    active
                        ? "text-gray-900 dark:text-white"
                        : "text-gray-700 dark:text-gray-300",
                ].join(" ")}
                aria-expanded={open}
                aria-controls={`admin-sidebar-section-${section.id}`}
            >
                <span
                    className={[
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                        active
                            ? "bg-gradient-to-br from-gray-950 via-gray-800 to-gray-700 text-white shadow-[0_4px_16px_rgba(0,0,0,0.22)] dark:from-white dark:via-gray-100 dark:to-gray-300 dark:text-gray-950 dark:shadow-[0_4px_18px_rgba(255,255,255,0.10)]"
                            : "bg-gray-100 text-gray-500 transition-all duration-300 group-hover:bg-gray-200 group-hover:text-gray-900 dark:bg-gray-900 dark:group-hover:bg-gray-800",
                    ].join(" ")}
                >
                    <span className="transition-all duration-500 ease-out group-hover:scale-110 group-hover:rotate-6">
                        <SectionIcon
                            size={17}
                            strokeWidth={1.8}
                        />
                    </span>
                </span>

                <span className="ml-3 flex-1 text-left">
                    {section.label}
                </span>

                <ChevronDown
                    size={16}
                    className={[
                        "transition-transform duration-300 ease-out",
                        open ? "rotate-0" : "-rotate-90",
                    ].join(" ")}
                />
            </button>

            <div
                id={`admin-sidebar-section-${section.id}`}
                className={[
                    "grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                    "motion-reduce:transition-none",
                ].join(" ")}
                aria-hidden={!open}
            >
                <div className="min-h-0 overflow-hidden">
                    <div
                        className={[
                            "ml-3 mt-1 space-y-1 border-l border-gray-200 pl-3",
                            "dark:border-gray-800",
                        ].join(" ")}
                    >
                    {section.items.map((item, index) => {
                        const Icon = item.icon;

                        const itemActive =
                            isItemActive(
                                item.href,
                            );

                        const favorite =
                            favoriteItems.includes(
                                item.href,
                            );

                        return (
                            <div
                                key={item.id}
                                className="group flex items-center transition-[opacity,transform] duration-300 ease-out"
                                style={{
                                    transitionDelay: open ? `${index * 35}ms` : "0ms",
                                    opacity: open ? 1 : 0,
                                    transform: open ? "translateY(0)" : "translateY(-5px)",
                                }}
                            >
                                <Link
                                    href={item.href}
                                    tabIndex={open ? 0 : -1}
                                    aria-current={itemActive ? "page" : undefined}
                                    className={[
                                        "relative flex min-w-0 flex-1 items-center overflow-hidden rounded-lg",
                                        "px-3 py-2",
                                        "text-sm transition-all duration-300 ease-out",
                                        "hover:translate-x-0.5 active:scale-[0.99]",
                                        "motion-reduce:transform-none motion-reduce:transition-none",
                                        itemActive
                                            ? "bg-gradient-to-r from-gray-100 via-gray-50 to-white font-semibold text-gray-950 shadow-[0_3px_12px_rgba(0,0,0,0.06)] ring-1 ring-gray-200/70 dark:from-gray-900 dark:via-gray-900 dark:to-gray-950 dark:text-white dark:shadow-[0_3px_14px_rgba(255,255,255,0.04)] dark:ring-gray-800/80"
                                            : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-900 dark:hover:text-white",
                                    ].join(" ")}
                                >
                                    <span
                                        className={[
                                            "mr-2 h-5 w-1 shrink-0 rounded-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                                            itemActive
                                                ? "scale-y-100 bg-gray-950 opacity-100 shadow-[0_0_10px_rgba(17,24,39,0.25)] dark:bg-white dark:shadow-[0_0_10px_rgba(255,255,255,0.25)]"
                                                : "scale-y-0 bg-transparent opacity-0",
                                        ].join(" ")}
                                    />

                                    <Icon
                                        size={17}
                                        strokeWidth={1.8}
                                    />

                                    <span className="ml-3 min-w-0 flex-1 truncate transition-colors duration-200">
                                        {item.label}
                                    </span>

                                    {item.badgeKey && (
                                        <span
                                            className="ml-2 hidden min-w-5 rounded-full bg-gray-900 px-1.5 py-0.5 text-center text-[10px] font-semibold text-white group-hover:inline-block dark:bg-white dark:text-gray-900"
                                            aria-label={`${item.badgeKey} notifications`}
                                        >
                                            •
                                        </span>
                                    )}
                                </Link>

                                <button
                                    type="button"
                                    onClick={() =>
                                        onToggleFavorite(
                                            item.href,
                                        )
                                    }
                                    aria-label={
                                        favorite
                                            ? `Remove ${item.label} from favorites`
                                            : `Add ${item.label} to favorites`
                                    }
                                    tabIndex={open ? 0 : -1}
                                    className={[
                                        "ml-1 rounded-md p-1.5",
                                        "text-gray-300 transition-all duration-300 hover:scale-110 hover:rotate-12 active:scale-90",
                                        "motion-reduce:transform-none motion-reduce:transition-none",
                                        "hover:bg-gray-100 hover:text-gray-900",
                                        "dark:text-gray-600 dark:hover:bg-gray-900 dark:hover:text-white",
                                        favorite
                                            ? "text-gray-900 dark:text-white"
                                            : "",
                                    ].join(" ")}
                                >
                                    <Star
                                        size={14}
                                        fill={
                                            favorite
                                                ? "currentColor"
                                                : "none"
                                        }
                                        strokeWidth={1.7}
                                    />
                                </button>
                            </div>
                        );
                    })}
                    </div>
                </div>
            </div>
        </div>
    );
}
