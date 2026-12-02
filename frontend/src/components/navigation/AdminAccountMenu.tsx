"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ChevronDown,
  LogOut,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { useAuthStore } from "@/stores/auth.store";
import { adminProfileApi } from "@/services/api/admin-profile.api";
import { ownerProfileApi } from "@/services/api/owner-profile.api";
import { adminAuthApi } from "@/services/api/admin-auth.api";
import { employeeAuthApi } from "@/services/api/employee-auth.api";
import { ownerAuthApi } from "@/services/api/owner-auth.api";
import { authStorage } from "@/lib/auth/auth-storage";
import { tokenStorage } from "@/lib/auth/token-storage";

interface AdminAccountMenuProps {
  readonly onNavigate?: () => void;
}

function getInitial(name?: string, email?: string): string {
  return (name?.trim() || email?.trim() || "A").charAt(0).toUpperCase();
}

function getAccountLabel(accountType?: string): string {
  switch (accountType) {
    case "OWNER":
      return "Owner";
    case "ADMIN":
      return "Administrator";
    case "EMPLOYEE":
      return "Employee";
    default:
      return accountType || "Account";
  }
}

export default function AdminAccountMenu({
  onNavigate,
}: AdminAccountMenuProps) {
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement>(null);
  const user = useAuthStore((state) => state.user);
  const updateUser = useAuthStore((state) => state.updateUser);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const [open, setOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const accountType = user?.accountType;

  useEffect(() => {
    if (
      user?.avatarUrl ||
      (accountType !== "OWNER" &&
        accountType !== "ADMIN" &&
        accountType !== "EMPLOYEE")
    ) {
      return;
    }

    let mounted = true;

    const loadProfile = async () => {
      try {
        const profile =
          accountType === "OWNER"
            ? await ownerProfileApi.getMyProfile()
            : await adminProfileApi.getMyProfile();

        if (mounted) {
          updateUser({
            name: profile.name,
            phone: profile.phone,
            avatarUrl: profile.avatarUrl,
            ...(profile.email ? { email: profile.email } : {}),
          });
        }
      } catch (error) {
        console.error("Unable to load account profile details.", error);
      }
    };

    void loadProfile();
    return () => {
      mounted = false;
    };
  }, [accountType, updateUser, user?.avatarUrl]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !menuRef.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (!user) {
    return null;
  }

  const accountLabel = getAccountLabel(user.accountType);
  const profileHref =
    user.accountType === "OWNER" ? "/owner/profile" : "/admin/profile";

  const handleLogout = async () => {
    if (isLoggingOut) {
      return;
    }

    setIsLoggingOut(true);

    try {
      if (user.accountType === "OWNER") {
        await ownerAuthApi.logout();
      } else if (user.accountType === "EMPLOYEE") {
        await employeeAuthApi.logout();
      } else if (user.accountType === "ADMIN") {
        await adminAuthApi.logout();
      }
    } catch {
      // Local authentication state must still be cleared if logout fails.
    } finally {
      tokenStorage.clear();
      authStorage.clear();
      clearAuth();
      router.replace(
        user.accountType === "OWNER" ? "/owner/login" : "/admin/login",
      );
    }
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        id="admin-account-trigger"
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={`Account menu: ${user.name || accountLabel}`}
        aria-expanded={open}
        aria-controls="admin-account-menu"
        className="inline-flex h-10 max-w-48 items-center gap-2 rounded-xl border border-transparent px-1.5 text-foreground transition-colors hover:border-border hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:px-2"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary/10 text-sm font-semibold text-primary ring-1 ring-primary/15">
          {user.avatarUrl ? (
            <Image
              src={user.avatarUrl}
              alt=""
              width={32}
              height={32}
              unoptimized
              className="h-full w-full object-cover"
            />
          ) : (
            getInitial(user.name, user.email)
          )}
        </span>
        <span className="hidden min-w-0 text-left sm:block">
          <span className="block truncate text-xs font-semibold">
            {user.name || accountLabel}
          </span>
          <span className="block truncate text-[10px] text-muted-foreground">
            {accountLabel}
          </span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`hidden h-4 w-4 text-muted-foreground transition-transform sm:block ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <section
          id="admin-account-menu"
          aria-labelledby="admin-account-trigger"
          className="absolute right-0 top-full z-[70] mt-2 w-[min(19rem,calc(100vw-1.5rem))] rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-xl"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-primary/10 text-base font-semibold text-primary ring-1 ring-primary/15">
              {user.avatarUrl ? (
                <Image
                  src={user.avatarUrl}
                  alt=""
                  width={44}
                  height={44}
                  unoptimized
                  className="h-full w-full object-cover"
                />
              ) : (
                getInitial(user.name, user.email)
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex min-w-0 items-center gap-1.5 text-sm font-semibold">
                <span className="truncate">{user.name || accountLabel}</span>
                {user.isVerified && (
                  <CheckCircle2
                    aria-label="Verified account"
                    className="h-3.5 w-3.5 shrink-0 text-emerald-500"
                  />
                )}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {accountLabel}
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-2 border-t border-border pt-3 text-xs text-muted-foreground">
            <p className="flex min-w-0 items-center gap-2">
              <UserRound aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{user.email}</span>
            </p>
            {user.phone && (
              <p className="flex min-w-0 items-center gap-2">
                <span aria-hidden="true" className="w-3.5 shrink-0 text-center">
                  ☎
                </span>
                <span className="truncate">{user.phone}</span>
              </p>
            )}
            {user.role && (
              <p className="flex min-w-0 items-center gap-2">
                <ShieldCheck
                  aria-hidden="true"
                  className="h-3.5 w-3.5 shrink-0"
                />
                <span className="truncate">{user.role}</span>
              </p>
            )}
            {user.accountType === "OWNER" && user.secretVerified && (
              <p className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-2.5 py-2 font-medium text-emerald-600 dark:text-emerald-400">
                <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
                Secret verified
              </p>
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-border pt-3">
            <Link
              href={profileHref}
              onClick={() => {
                setOpen(false);
                onNavigate?.();
              }}
              className="inline-flex min-h-10 items-center justify-center rounded-xl border border-border px-3 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              Profile
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={isLoggingOut}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-border px-3 text-sm font-medium text-destructive transition-colors hover:bg-destructive/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive/40 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LogOut aria-hidden="true" className="h-4 w-4" />
              {isLoggingOut ? "Logging out..." : "Log out"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
