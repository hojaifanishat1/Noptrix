"use client";

import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import type { ReactNode } from "react";

interface ModalProps {
    open: boolean;
    onClose: () => void;
    title?: string;
    description?: string;
    children: ReactNode;
    footer?: ReactNode;
    size?: "sm" | "md" | "lg" | "xl";
    closeOnOverlayClick?: boolean;
    closeOnEscape?: boolean;
    showCloseButton?: boolean;
}

const sizeClasses = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-xl",
};

export function Modal({
    open,
    onClose,
    title,
    description,
    children,
    footer,
    size = "md",
    closeOnOverlayClick = true,
    closeOnEscape = true,
    showCloseButton = true,
}: ModalProps) {
    const titleId = useId();
    const descriptionId = useId();
    const dialogRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;

        const previousOverflow = document.body.style.overflow;
        const previousPaddingRight = document.body.style.paddingRight;
        const activeElement = document.activeElement as HTMLElement | null;

        const scrollbarWidth =
            window.innerWidth - document.documentElement.clientWidth;

        document.body.style.overflow = "hidden";

        if (scrollbarWidth > 0) {
            document.body.style.paddingRight = `${scrollbarWidth}px`;
        }

        dialogRef.current?.focus();

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape" && closeOnEscape) {
                event.preventDefault();
                onClose();
            }
        };

        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            document.body.style.overflow = previousOverflow;
            document.body.style.paddingRight = previousPaddingRight;
            activeElement?.focus?.();
        };
    }, [open, closeOnEscape, onClose]);

    if (!open) return null;

    return (
        <div
            className="
                fixed inset-0 z-[100]
                flex items-center justify-center
                overflow-y-auto overscroll-contain
                bg-black/50 p-2 backdrop-blur-sm
                sm:p-4
            "
            onMouseDown={(event) => {
                if (
                    closeOnOverlayClick &&
                    event.target === event.currentTarget
                ) {
                    onClose();
                }
            }}
        >
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={title ? titleId : undefined}
                aria-describedby={description ? descriptionId : undefined}
                tabIndex={-1}
                className={`
                    relative z-10
                    flex w-full min-w-0 flex-col
                    max-h-[calc(100dvh-1rem)]
                    overflow-hidden overscroll-contain
                    rounded-xl border border-border
                    bg-card text-card-foreground shadow-2xl
                    outline-none
                    sm:max-h-[calc(100dvh-2rem)] sm:rounded-2xl
                    ${sizeClasses[size]}
                `}
            >
                {(title || description || showCloseButton) && (
                    <header
                        className="
                            sticky top-0 z-20
                            flex shrink-0 items-start justify-between gap-3
                            border-b border-border
                            bg-card px-4 py-3
                            sm:px-5 sm:py-4
                        "
                    >
                        <div className="min-w-0">
                            {title && (
                                <h2
                                    id={titleId}
                                    className="break-words text-base font-semibold text-foreground sm:text-lg"
                                >
                                    {title}
                                </h2>
                            )}

                            {description && (
                                <p
                                    id={descriptionId}
                                    className="mt-1 break-words text-sm text-muted-foreground"
                                >
                                    {description}
                                </p>
                            )}
                        </div>

                        {showCloseButton && (
                            <button
                                type="button"
                                onClick={onClose}
                                aria-label="Close modal"
                                className="
                                    shrink-0 rounded-lg p-2
                                    text-muted-foreground
                                    transition-colors
                                    hover:bg-muted hover:text-foreground
                                    focus-visible:outline-none
                                    focus-visible:ring-2
                                    focus-visible:ring-primary/40
                                "
                            >
                                <X className="h-4 w-4" />
                            </button>
                        )}
                    </header>
                )}

                <div
                    className="
                        min-h-0 flex-1 overflow-x-hidden overflow-y-auto
                        overscroll-contain px-4 py-4
                        sm:px-5 sm:py-5
                    "
                >
                    {children}
                </div>

                {footer && (
                    <footer
                        className="
                            sticky bottom-0 z-20 shrink-0
                            border-t border-border
                            bg-card px-4 py-3
                            sm:px-5 sm:py-4
                        "
                    >
                        {footer}
                    </footer>
                )}
            </div>
        </div>
    );
}
