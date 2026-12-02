"use client";

import { useEffect, useState, type ReactNode } from "react";
import AdminSidebar from "./AdminSidebar";
import AdminHeader from "./AdminHeader";
import { useTheme } from "@/providers/ThemeProvider";

interface AdminShellProps {
    readonly children: ReactNode;
    readonly owner?: boolean;
}

export default function AdminShell({
    children,
    owner = false,
}: AdminShellProps) {
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const { accent, isDark } = useTheme();

    useEffect(() => {
        const media = window.matchMedia("(max-width: 767px)");
        const updateViewport = () => {
            setIsMobile(media.matches);
            if (!media.matches) {
                setMobileMenuOpen(false);
            }
        };

        updateViewport();
        media.addEventListener("change", updateViewport);
        return () => media.removeEventListener("change", updateViewport);
    }, []);

    useEffect(() => {
        if (!mobileMenuOpen) {
            return;
        }

        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setMobileMenuOpen(false);
            }
        };

        window.addEventListener("keydown", closeOnEscape);
        return () => window.removeEventListener("keydown", closeOnEscape);
    }, [mobileMenuOpen]);

    const toggleSidebar = () => {
        if (isMobile) {
            setMobileMenuOpen((open) => !open);
            return;
        }

        setSidebarCollapsed((collapsed) => !collapsed);
    };

    return (
        <div
            className={["admin-shell admin-theme", isDark && "dark"].filter(Boolean).join(" ")}
            data-accent={accent}
            data-theme={isDark ? "dark" : "light"}
        >
            <AdminHeader
                sidebarCollapsed={sidebarCollapsed}
                isMobile={isMobile}
                mobileMenuOpen={mobileMenuOpen}
                onToggleSidebar={toggleSidebar}
                onCloseMobileMenu={() => setMobileMenuOpen(false)}
            />
            <div className="admin-shell__body">
                <AdminSidebar
                    collapsed={sidebarCollapsed}
                    isMobile={isMobile}
                    mobileMenuOpen={mobileMenuOpen}
                    onCollapsedChange={setSidebarCollapsed}
                    onMobileClose={() => setMobileMenuOpen(false)}
                />
                {isMobile && mobileMenuOpen && (
                    <button
                        type="button"
                        aria-label="Close navigation"
                        className="admin-shell__backdrop absolute inset-0 z-40 touch-none bg-slate-950/35 backdrop-blur-[1px] md:hidden"
                        onClick={() => setMobileMenuOpen(false)}
                    />
                )}
                <main
                    className={[
                        "admin-shell__main noptrix-admin-main",
                        "admin-workspace min-w-0 flex-1",
                        "motion-reduce:transition-none",
                        owner ? "bg-gray-50 dark:bg-black" : "bg-gray-50",
                    ].join(" ")}
                    aria-hidden={isMobile && mobileMenuOpen}
                    inert={isMobile && mobileMenuOpen}
                >
                    {children}
                </main>
            </div>
        </div>
    );
}
