"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  LoaderCircle,
  RefreshCw,
  UserRound,
} from "lucide-react";

import {
  ADMIN_NAVIGATION_SECTIONS,
  type AdminNavigationItem,
  type AdminNavigationSection,
} from "@/components/navigation/admin-navigation";
import { adminsApi } from "@/services/api/admins.api";
import { employeesApi } from "@/services/api/employees.api";
import {
  userPermissionsApi,
  type ManagedUserType,
  type UserMenuPermissionEffect,
  type UserMenuPermissionOverride,
  type UserMenuPermissionSnapshot,
} from "@/services/api/user-permissions.api";
import { permissionMatches } from "@/lib/permissions/permission";
import type { Admin } from "@/types/admin";
import type {
  Employee,
} from "@/features/employees/employee.types";

type OverrideEffect = Exclude<UserMenuPermissionEffect, "INHERIT">;

interface LoadedSnapshot {
  readonly key: string;
  readonly data?: UserMenuPermissionSnapshot;
  readonly error?: string;
}

interface AccountOption {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly roleId: string;
  readonly roleName: string;
  readonly status: string;
}

function getId(value: unknown): string {
  if (typeof value === "string") {
    return value;
  }

  if (value && typeof value === "object") {
    const item = value as { id?: string; _id?: string };
    return item.id ?? item._id ?? "";
  }

  return "";
}

function getAdminAccount(admin: Admin): AccountOption {
  const user = typeof admin.userId === "object" ? admin.userId : null;
  const role = typeof admin.roleId === "object" ? admin.roleId : null;

  return {
    id: getId(admin),
    name: user?.name ?? "Unnamed administrator",
    email: user?.email ?? "",
    roleId: getId(admin.roleId),
    roleName: role?.name ?? "Role unavailable",
    status: admin.status,
  };
}

function getEmployeeAccount(employee: Employee): AccountOption {
  const user =
    typeof employee.userId === "object"
      ? employee.userId
      : null;
  const role =
    typeof employee.roleId === "object"
      ? employee.roleId
      : null;

  return {
    id: employee._id,
    name: user?.name ?? employee.employeeCode,
    email: user?.email ?? "",
    roleId: getId(employee.roleId),
    roleName: role?.name ?? "Role unavailable",
    status: employee.status,
  };
}

function getApiErrorMessage(error: unknown): string {
  if (error && typeof error === "object" && "response" in error) {
    const response = error.response;

    if (
      response &&
      typeof response === "object" &&
      "data" in response &&
      response.data &&
      typeof response.data === "object" &&
      "message" in response.data &&
      typeof response.data.message === "string"
    ) {
      return response.data.message;
    }
  }

  return error instanceof Error
    ? error.message
    : "Unable to load permission data.";
}

function makeOverrideMap(
  overrides: readonly UserMenuPermissionOverride[],
): Record<string, OverrideEffect> {
  return Object.fromEntries(
    overrides.map((override) => [override.menuId, override.effect]),
  );
}

function areOverrideMapsEqual(
  first: Readonly<Record<string, OverrideEffect>>,
  second: Readonly<Record<string, OverrideEffect>>,
): boolean {
  const firstKeys = Object.keys(first);
  const secondKeys = Object.keys(second);

  return (
    firstKeys.length === secondKeys.length &&
    firstKeys.every((key) => first[key] === second[key])
  );
}

const menuEntries = ADMIN_NAVIGATION_SECTIONS.flatMap((section) =>
  section.ownerOnly
    ? []
    : section.items
        .filter((item) => !item.ownerOnly)
        .map((item) => ({ section, item })),
);

export default function UserPermissionsPanel() {
  const searchParams = useSearchParams();
  const requestedType = searchParams.get("type");
  const requestedTargetId = searchParams.get("userId") ?? "";
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [userType, setUserType] = useState<ManagedUserType>(() =>
    requestedType === "EMPLOYEE" ? "EMPLOYEE" : "ADMIN",
  );
  const [selectedByType, setSelectedByType] = useState<
    Record<ManagedUserType, string>
  >({ ADMIN: "", EMPLOYEE: "" });
  const [loadedSnapshot, setLoadedSnapshot] =
    useState<LoadedSnapshot | null>(null);
  const [draftsByAccount, setDraftsByAccount] = useState<
    Record<string, Record<string, OverrideEffect>>
  >({});
  const [expandedSections, setExpandedSections] = useState<
    Record<string, boolean>
  >({});
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [saving, setSaving] = useState(false);
  const [accountsError, setAccountsError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [notice, setNotice] = useState("");

  const fetchAccounts = useCallback(
    () => Promise.all([adminsApi.getAll(), employeesApi.getAll()] as const),
    [],
  );

  const loadAccounts = useCallback(async () => {
    setLoadingAccounts(true);
    setAccountsError("");

    try {
      const [loadedAdmins, loadedEmployees] = await fetchAccounts();

      setAdmins(loadedAdmins);
      setEmployees(loadedEmployees);
    } catch (loadError) {
      setAccountsError(getApiErrorMessage(loadError));
    } finally {
      setLoadingAccounts(false);
    }
  }, [fetchAccounts]);

  useEffect(() => {
    let active = true;

    void fetchAccounts()
      .then(([loadedAdmins, loadedEmployees]) => {
        if (active) {
          setAdmins(loadedAdmins);
          setEmployees(loadedEmployees);
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setAccountsError(getApiErrorMessage(loadError));
        }
      })
      .finally(() => {
        if (active) {
          setLoadingAccounts(false);
        }
      });

    return () => {
      active = false;
    };
  }, [fetchAccounts]);

  const accountOptions = useMemo(
    () =>
      userType === "ADMIN"
        ? admins
            .map(getAdminAccount)
            .filter((account) => account.roleName.toLowerCase() !== "owner")
        : employees.map(getEmployeeAccount),
    [admins, employees, userType],
  );

  const savedAccountId = selectedByType[userType];
  const selectedAccountId =
    (accountOptions.some((account) => account.id === savedAccountId)
      ? savedAccountId
      : "") ||
    (userType === (requestedType === "EMPLOYEE" ? "EMPLOYEE" : "ADMIN") &&
    accountOptions.some((account) => account.id === requestedTargetId)
      ? requestedTargetId
      : "") ||
    accountOptions[0]?.id ||
    "";

  const selectedAccount =
    accountOptions.find((account) => account.id === selectedAccountId) ?? null;
  const snapshotKey = `${userType}:${selectedAccountId}`;
  const currentSnapshot =
    loadedSnapshot?.key === snapshotKey ? loadedSnapshot : null;
  const loadingPermissions = Boolean(selectedAccountId) && !currentSnapshot;
  const rolePermissionKeys = useMemo(
    () => currentSnapshot?.data?.rolePermissionKeys ?? [],
    [currentSnapshot],
  );
  const savedOverrides = useMemo(
    () => makeOverrideMap(currentSnapshot?.data?.overrides ?? []),
    [currentSnapshot],
  );
  const draftOverrides = draftsByAccount[snapshotKey] ?? savedOverrides;
  const error =
    accountsError || currentSnapshot?.error || saveError;

  useEffect(() => {
    if (!selectedAccountId) {
      return;
    }

    let active = true;

    void userPermissionsApi
      .get(userType, selectedAccountId)
      .then((snapshot: UserMenuPermissionSnapshot) => {
        if (!active) {
          return;
        }

        setLoadedSnapshot({ key: snapshotKey, data: snapshot });
      })
      .catch((loadError: unknown) => {
        if (active) {
          setLoadedSnapshot({
            key: snapshotKey,
            error: getApiErrorMessage(loadError),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [selectedAccountId, snapshotKey, userType]);

  const roleDefaultFor = useCallback(
    (item: AdminNavigationItem): boolean => {
      const permission = item.permission;

      if (!permission) {
        return true;
      }

      return rolePermissionKeys.some((key) =>
        permissionMatches(key, permission),
      );
    },
    [rolePermissionKeys],
  );

  const isEnabled = useCallback(
    (item: AdminNavigationItem): boolean => {
      const effect = draftOverrides[item.id];

      if (effect === "ALLOW") {
        return true;
      }

      if (effect === "DENY") {
        return false;
      }

      return roleDefaultFor(item);
    },
    [draftOverrides, roleDefaultFor],
  );

  const enabledCount = menuEntries.filter(({ item }) => isEnabled(item)).length;
  const dirty = !areOverrideMapsEqual(savedOverrides, draftOverrides);
  const updateDraftOverrides = (
    update: (
      current: Record<string, OverrideEffect>,
    ) => Record<string, OverrideEffect>,
  ) => {
    setDraftsByAccount((current) => ({
      ...current,
      [snapshotKey]: update(current[snapshotKey] ?? savedOverrides),
    }));
  };

  const setMenuEnabled = (item: AdminNavigationItem, enabled: boolean) => {
    const linkedItems = item.permission
      ? menuEntries
          .filter((entry) => entry.item.permission === item.permission)
          .map((entry) => entry.item)
      : [item];

    updateDraftOverrides((current) => {
      const next = { ...current };

      for (const linkedItem of linkedItems) {
        if (roleDefaultFor(linkedItem) === enabled) {
          delete next[linkedItem.id];
        } else {
          next[linkedItem.id] = enabled ? "ALLOW" : "DENY";
        }
      }

      return next;
    });
    setNotice("");
  };

  const setSectionEnabled = (
    section: AdminNavigationSection,
    enabled: boolean,
  ) => {
    const sectionItems = new Map<string, AdminNavigationItem>();

    for (const entry of menuEntries) {
      if (entry.section.id !== section.id) {
        continue;
      }

      const linkedItems = entry.item.permission
        ? menuEntries
            .filter(
              (candidate) =>
                candidate.item.permission === entry.item.permission,
            )
            .map((candidate) => candidate.item)
        : [entry.item];

      for (const item of linkedItems) {
        sectionItems.set(item.id, item);
      }
    }

    updateDraftOverrides((current) => {
      const next = { ...current };

      for (const item of sectionItems.values()) {
        if (roleDefaultFor(item) === enabled) {
          delete next[item.id];
        } else {
          next[item.id] = enabled ? "ALLOW" : "DENY";
        }
      }

      return next;
    });
    setNotice("");
  };

  const setAllMenusEnabled = (enabled: boolean) => {
    updateDraftOverrides((current) => {
      const next = { ...current };

      for (const { item } of menuEntries) {
        if (roleDefaultFor(item) === enabled) {
          delete next[item.id];
        } else {
          next[item.id] = enabled ? "ALLOW" : "DENY";
        }
      }

      return next;
    });
    setNotice("");
  };

  const savePermissions = async () => {
    if (
      !selectedAccount ||
      !currentSnapshot?.data ||
      saving ||
      loadingPermissions ||
      !dirty
    ) {
      return;
    }

    setSaving(true);
    setSaveError("");
    setNotice("");

    try {
      const overrides = Object.entries(draftOverrides).map(
        ([menuId, effect]) => ({
          menuId,
          ...(menuEntries.find((entry) => entry.item.id === menuId)?.item
            .permission
            ? {
                permissionKey: menuEntries.find(
                  (entry) => entry.item.id === menuId,
                )?.item.permission,
              }
            : {}),
          effect,
        }),
      );

      const snapshot = await userPermissionsApi.replace(
        userType,
        selectedAccount.id,
        { overrides },
      );
      setLoadedSnapshot({ key: snapshotKey, data: snapshot });
      setDraftsByAccount((current) => {
        const next = { ...current };
        delete next[snapshotKey];
        return next;
      });
      setNotice("User menu permissions saved successfully.");
    } catch (saveError) {
      setSaveError(getApiErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  };

  const toggleSectionExpanded = (sectionId: string) => {
    setExpandedSections((current) => ({
      ...current,
      [sectionId]: !(current[sectionId] ?? true),
    }));
  };

  const sections = useMemo(
    () =>
      ADMIN_NAVIGATION_SECTIONS.filter((section) => !section.ownerOnly)
        .map((section) => ({
          ...section,
          items: section.items.filter((item) => !item.ownerOnly),
        }))
        .filter((section) => section.items.length > 0),
    [],
  );

  return (
    <section className="space-y-5">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{notice}</p>
        </div>
      )}

      <div className="grid gap-4 rounded-xl border border-border bg-card p-4 text-card-foreground sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-foreground">
            Select User Type
          </span>
          <select
            value={userType}
            onChange={(event) => {
              setUserType(event.target.value as ManagedUserType);
              setNotice("");
              setSaveError("");
            }}
            disabled={loadingAccounts}
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <option value="ADMIN">Administrator</option>
            <option value="EMPLOYEE">Employee</option>
          </select>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-foreground">
            Select Account
          </span>
          <select
            value={selectedAccountId}
            onChange={(event) => {
              setSelectedByType((current) => ({
                ...current,
                [userType]: event.target.value,
              }));
              setNotice("");
              setSaveError("");
            }}
            disabled={loadingAccounts || accountOptions.length === 0}
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <option value="">
              {loadingAccounts ? "Loading accounts..." : "Select an account"}
            </option>
            {accountOptions.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
                {account.email ? ` · ${account.email}` : ""}
              </option>
            ))}
          </select>
        </label>
      </div>

      {selectedAccount && (
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 text-card-foreground sm:flex-row sm:items-center">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <UserRound className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-sm font-semibold text-foreground">
              {selectedAccount.name}
            </h2>
            <p className="truncate text-sm text-muted-foreground">
              {selectedAccount.email || "Email unavailable"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-full border border-border px-2.5 py-1 text-muted-foreground">
              {selectedAccount.roleName}
            </span>
            <span className="rounded-full border border-border px-2.5 py-1 text-muted-foreground">
              {selectedAccount.status}
            </span>
            <span className="rounded-full border border-border px-2.5 py-1 text-muted-foreground">
              {!currentSnapshot?.data ? "—" : enabledCount} of{" "}
              {menuEntries.length} menus enabled
            </span>
          </div>
          <button
            type="button"
            onClick={() => void loadAccounts()}
            disabled={loadingAccounts}
            aria-label="Refresh user accounts"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-muted-foreground transition hover:bg-muted disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${loadingAccounts ? "animate-spin" : ""}`}
            />
          </button>
        </div>
      )}

      {!loadingAccounts && accountOptions.length === 0 && (
        <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          No {userType === "ADMIN" ? "Administrator" : "Employee"} accounts were
          found.
        </div>
      )}

      {selectedAccount && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Sidebar Menu Access
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Menu overrides are separate from role CRUD and action
                permissions.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setAllMenusEnabled(true)}
                disabled={
                  !currentSnapshot?.data || loadingPermissions || saving
                }
                className="rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground transition hover:bg-muted disabled:opacity-50"
              >
                Enable All
              </button>
              <button
                type="button"
                onClick={() => setAllMenusEnabled(false)}
                disabled={
                  !currentSnapshot?.data || loadingPermissions || saving
                }
                className="rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground transition hover:bg-muted disabled:opacity-50"
              >
                Disable All
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraftsByAccount((current) => ({
                    ...current,
                    [snapshotKey]: {},
                  }));
                  setNotice("");
                }}
                disabled={
                  !currentSnapshot?.data ||
                  loadingPermissions ||
                  saving ||
                  Object.keys(draftOverrides).length === 0
                }
                className="rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground transition hover:bg-muted disabled:opacity-50"
              >
                Reset to Role Default
              </button>
            </div>
          </div>

          {loadingPermissions ? (
            <div className="flex min-h-56 items-center justify-center gap-2 text-sm text-muted-foreground">
              <LoaderCircle className="h-5 w-5 animate-spin" />
              Loading effective menu permissions...
            </div>
          ) : currentSnapshot?.error ? (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
            >
              Unable to display permissions until the account data loads.
            </div>
          ) : (
            <div className="space-y-3">
              {sections.map((section) => {
                const SectionIcon = section.icon;
                const expanded = expandedSections[section.id] ?? true;
                const sectionItems = section.items;
                const sectionEnabled = sectionItems.every((item) =>
                  isEnabled(item),
                );

                return (
                  <section
                    key={section.id}
                    className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground"
                  >
                    <div className="flex items-center gap-3 border-b border-border px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleSectionExpanded(section.id)}
                        aria-expanded={expanded}
                        aria-label={`${expanded ? "Collapse" : "Expand"} ${section.label}`}
                        className="rounded-md p-1 text-muted-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                      >
                        <ChevronDown
                          className={`h-4 w-4 transition-transform motion-reduce:transition-none ${
                            expanded ? "" : "-rotate-90"
                          }`}
                        />
                      </button>
                      <SectionIcon className="h-4 w-4 text-primary" />
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-semibold text-foreground">
                          {section.label}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          {sectionItems.length} menu items
                        </p>
                      </div>
                      <MenuSwitch
                        label={`${sectionEnabled ? "Disable" : "Enable"} all ${section.label} menu items`}
                        enabled={sectionEnabled}
                        disabled={
                          !currentSnapshot?.data || saving || loadingPermissions
                        }
                        onChange={(enabled) =>
                          setSectionEnabled(section, enabled)
                        }
                      />
                    </div>

                    {expanded && (
                      <div className="grid gap-px bg-border md:grid-cols-2">
                        {sectionItems.map((item) => {
                          const Icon = item.icon;
                          const enabled = isEnabled(item);

                          return (
                            <div
                              key={item.id}
                              className="flex min-w-0 items-center gap-3 bg-card px-4 py-3"
                            >
                              <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-foreground">
                                  {item.label}
                                </p>
                                <p className="truncate text-xs text-muted-foreground">
                                  Access the {item.label.toLowerCase()} area.
                                </p>
                                <p className="text-[10px] text-muted-foreground">
                                  {draftOverrides[item.id]
                                    ? `Override: ${draftOverrides[item.id].toLowerCase()}`
                                    : "Inherits role default"}
                                </p>
                              </div>
                              <MenuSwitch
                                label={`${enabled ? "Disable" : "Enable"} ${item.label}`}
                                enabled={enabled}
                                disabled={
                                  !currentSnapshot?.data ||
                                  saving ||
                                  loadingPermissions
                                }
                                onChange={(value) =>
                                  setMenuEnabled(item, value)
                                }
                              />
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}

          <div className="sticky bottom-3 z-10 flex flex-col gap-3 rounded-xl border border-border bg-background/95 p-3 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between">
            <p
              role="status"
              className="text-sm text-muted-foreground"
              aria-live="polite"
            >
              {dirty
                ? "You have unsaved changes."
                : "All changes are saved."}
            </p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => {
                  setDraftsByAccount((current) => {
                    const next = { ...current };
                    delete next[snapshotKey];
                    return next;
                  });
                  setNotice("");
                }}
                disabled={!dirty || saving}
                className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
              >
                Discard Changes
              </button>
              <button
                type="button"
                onClick={() => void savePermissions()}
                disabled={
                  !currentSnapshot?.data ||
                  !dirty ||
                  saving ||
                  loadingPermissions
                }
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
              >
                {saving && <LoaderCircle className="h-4 w-4 animate-spin" />}
                {saving ? "Saving..." : "Save Permissions"}
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

function MenuSwitch({
  label,
  enabled,
  disabled,
  onChange,
}: {
  readonly label: string;
  readonly enabled: boolean;
  readonly disabled: boolean;
  readonly onChange: (enabled: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!enabled)}
      className="inline-flex shrink-0 items-center gap-2 rounded-md p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span className="min-w-7 text-right text-[10px] font-semibold uppercase text-muted-foreground">
        {enabled ? "On" : "Off"}
      </span>
      <span
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors motion-reduce:transition-none ${
          enabled ? "bg-primary" : "bg-muted-foreground/30"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform motion-reduce:transition-none ${
            enabled ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </span>
    </button>
  );
}
