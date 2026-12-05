"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { KeyRound, LoaderCircle, RefreshCw, ShieldCheck } from "lucide-react";
import { Suspense } from "react";

import { rolesApi } from "@/services/api/roles.api";
import type { Role } from "@/types/role";
import UserPermissionsPanel from "@/features/permissions/user-permissions-panel";

export default function OwnerRolePermissionsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center text-muted-foreground">
          <LoaderCircle className="h-6 w-6 animate-spin" />
        </main>
      }
    >
      <OwnerRolePermissionsContent />
    </Suspense>
  );
}

function OwnerRolePermissionsContent() {
  const searchParams = useSearchParams();
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"roles" | "users">(() =>
    searchParams.get("tab") === "users" ? "users" : "roles",
  );

  const fetchRoles = useCallback(async () => {
    return rolesApi.getAll();
  }, []);

  const loadRoles = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setRoles(await fetchRoles());
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Failed to load roles.",
      );
    } finally {
      setLoading(false);
    }
  }, [fetchRoles]);

  useEffect(() => {
    let active = true;

    void fetchRoles()
      .then((loadedRoles) => {
        if (active) {
          setRoles(loadedRoles);
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Failed to load roles.",
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [fetchRoles]);

  const assignableRoles = roles.filter(
    (role) => role.slug.trim().toLowerCase() !== "owner",
  );

  return (
    <main className="min-h-screen p-6 lg:p-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="h-4 w-4" />
              Owner Administration
            </div>
            <h1 className="text-2xl font-bold text-foreground">
              Permission Management
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage roles and individual user access.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadRoles()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Permission management sections"
          className="mb-5 flex w-fit gap-1 rounded-xl border border-border bg-muted/50 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "roles"}
            onClick={() => setActiveTab("roles")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition motion-reduce:transition-none ${
              activeTab === "roles"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Role Permissions
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "users"}
            onClick={() => setActiveTab("users")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition motion-reduce:transition-none ${
              activeTab === "users"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            User Permissions
          </button>
        </div>

        {activeTab === "users" ? (
          <UserPermissionsPanel />
        ) : (
          <>
            {error && (
              <div
                role="alert"
                className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
              >
                {error}
              </div>
            )}

            <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
              {loading ? (
                <div className="flex min-h-48 items-center justify-center">
                  <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : assignableRoles.length === 0 ? (
                <div className="flex min-h-48 flex-col items-center justify-center px-6 text-center">
                  <KeyRound className="mb-3 h-9 w-9 text-muted-foreground" />
                  <h2 className="text-sm font-semibold text-foreground">
                    No assignable roles
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Create a role before managing its permissions.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {assignableRoles.map((role) => (
                    <li
                      key={role.id}
                      className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <h2 className="font-medium text-foreground">{role.name}</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {role.slug} · {role.status.toLowerCase()}
                        </p>
                      </div>

                      <Link
                        href={`/owner/roles/${role.id}/permissions`}
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition hover:bg-muted"
                      >
                        <KeyRound className="h-4 w-4" />
                        Manage permissions
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
