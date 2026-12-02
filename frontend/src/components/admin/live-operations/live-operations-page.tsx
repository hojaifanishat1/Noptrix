"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Bike,
  CreditCard,
  Radio,
  RefreshCw,
  ShoppingCart,
  Store,
  Truck,
  Users,
} from "lucide-react";

import {
  ErrorState,
  FilterToolbar,
  PageContainer,
  PageHeader,
  StatsCards,
  StatusBadge,
} from "@/components/admin/ui";
import { Button } from "@/components/ui";
import { DataTable, type DataTableColumn } from "@/components/tables";
import apiClient from "@/services/api/client";
import { ordersAdminApi } from "@/services/api/orders-admin.api";
import { paymentsAdminApi } from "@/services/api/payments-admin.api";
import { customersApi } from "@/services/api/customers.api";
import { sellersApi } from "@/services/api/sellers.api";
import { ridersApi } from "@/services/api/riders.api";
import { systemLogsApi } from "@/services/api/system-logs.api";
import type { ApiResponse } from "@/types/api";

type LiveSection =
  | "orders"
  | "deliveries"
  | "payments"
  | "customers"
  | "sellers"
  | "riders"
  | "events";

type Row = Record<string, unknown>;

interface SectionConfig {
  title: string;
  description: string;
  icon: typeof Activity;
  columns: { label: string; keys: string[] }[];
}

const CONFIG: Record<LiveSection, SectionConfig> = {
  orders: {
    title: "Live Orders",
    description: "Monitor recent orders and their current status.",
    icon: ShoppingCart,
    columns: [
      { label: "Order", keys: ["orderNumber", "_id"] },
      { label: "Customer", keys: ["shippingAddress.fullName", "userId"] },
      { label: "Amount", keys: ["totals.totalAmount"] },
      { label: "Payment", keys: ["paymentStatus"] },
      { label: "Status", keys: ["status"] },
      { label: "Created", keys: ["createdAt"] },
    ],
  },
  deliveries: {
    title: "Live Deliveries",
    description: "Monitor delivery tracking, rider assignments and latest GPS updates.",
    icon: Truck,
    columns: [
      { label: "Order", keys: ["orderId.orderNumber", "orderId._id", "orderId"] },
      { label: "Rider", keys: ["riderId.name", "riderId.riderCode", "riderId"] },
      { label: "Status", keys: ["status"] },
      { label: "Address", keys: ["currentAddress"] },
      { label: "Latitude", keys: ["currentLatitude"] },
      { label: "Longitude", keys: ["currentLongitude"] },
      { label: "Last GPS", keys: ["lastLocationAt"] },
    ],
  },
  payments: {
    title: "Live Payments",
    description: "Monitor payment transactions, providers and payment status.",
    icon: CreditCard,
    columns: [
      { label: "Transaction", keys: ["transactionId", "_id"] },
      { label: "Order", keys: ["orderId"] },
      { label: "Amount", keys: ["amount"] },
      { label: "Method", keys: ["method"] },
      { label: "Provider", keys: ["provider"] },
      { label: "Status", keys: ["status"] },
      { label: "Created", keys: ["createdAt"] },
    ],
  },
  customers: {
    title: "Live Customers",
    description: "Monitor customer accounts and recent activity.",
    icon: Users,
    columns: [
      { label: "Customer", keys: ["name"] },
      { label: "Email", keys: ["email"] },
      { label: "Phone", keys: ["phone"] },
      { label: "Status", keys: ["status"] },
      { label: "Orders", keys: ["totalOrders"] },
      { label: "Joined", keys: ["createdAt"] },
    ],
  },
  sellers: {
    title: "Live Sellers",
    description: "Monitor seller accounts and business status.",
    icon: Store,
    columns: [
      { label: "Business", keys: ["businessName"] },
      { label: "Seller Code", keys: ["sellerCode"] },
      { label: "Email", keys: ["email"] },
      { label: "Phone", keys: ["phone"] },
      { label: "Type", keys: ["type"] },
      { label: "Status", keys: ["status"] },
      { label: "Created", keys: ["createdAt"] },
    ],
  },
  riders: {
    title: "Live Riders",
    description: "Monitor rider availability, onboarding and last reported GPS.",
    icon: Bike,
    columns: [
      { label: "Rider", keys: ["name"] },
      { label: "Rider Code", keys: ["riderCode"] },
      { label: "Phone", keys: ["phone"] },
      { label: "Account", keys: ["status"] },
      { label: "Availability", keys: ["isAvailable"] },
      { label: "Onboarding", keys: ["onboardingStatus"] },
      { label: "Last GPS", keys: ["lastLocationAt"] },
    ],
  },
  events: {
    title: "System Events",
    description: "Monitor application logs, errors and system activity.",
    icon: Activity,
    columns: [
      { label: "Level", keys: ["level"] },
      { label: "Source", keys: ["source"] },
      { label: "Message", keys: ["message"] },
      { label: "Method", keys: ["method"] },
      { label: "Path", keys: ["path"] },
      { label: "Time", keys: ["createdAt"] },
    ],
  },
};

function getNestedValue(row: Row, path: string): unknown {
  return path.split(".").reduce<unknown>((value, key) => {
    if (!value || typeof value !== "object") return undefined;
    return (value as Record<string, unknown>)[key];
  }, row);
}

function getCell(row: Row, keys: string[]): unknown {
  for (const key of keys) {
    const value = getNestedValue(row, key);
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return "—";
}

function displayValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";

  if (typeof value === "boolean") return value ? "Available" : "Unavailable";

  if (typeof value === "number") return value.toLocaleString();

  if (typeof value === "object") {
    const item = value as Record<string, unknown>;
    return String(item.name ?? item.orderNumber ?? item.riderCode ?? item._id ?? "—");
  }

  const text = String(value);

  if (
    /^\d{4}-\d{2}-\d{2}T/.test(text) ||
    /^\d{4}-\d{2}-\d{2}$/.test(text)
  ) {
    const date = new Date(text);
    return Number.isNaN(date.getTime()) ? text : date.toLocaleString();
  }

  return text;
}

function getError(error: unknown): string {
  const value = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };

  return (
    value.response?.data?.message ||
    value.message ||
    "Unable to load live operation data."
  );
}

async function loadSection(section: LiveSection): Promise<Row[]> {
  switch (section) {
    case "orders": {
      const result = await ordersAdminApi.list({
        page: 1,
        limit: 100,
        sort: "newest",
      });
      return result.items as unknown as Row[];
    }

    case "deliveries": {
      const response = await apiClient.get<
        ApiResponse<{ trackings?: Row[]; items?: Row[] }>
      >("/tracking", { params: { page: 1, limit: 100 } });

      const data = response.data.data;
      return data?.trackings ?? data?.items ?? [];
    }

    case "payments": {
      const result = await paymentsAdminApi.list({
        page: 1,
        limit: 100,
        sort: "newest",
      });
      return result.items as unknown as Row[];
    }

    case "customers": {
      const result = await customersApi.getAll({ page: 1, limit: 100 });
      return result.items as unknown as Row[];
    }

    case "sellers": {
      const result = await sellersApi.list({ page: 1, limit: 100 });
      return result.sellers as unknown as Row[];
    }

    case "riders": {
      const result = await ridersApi.list({ page: 1, limit: 100 });
      return result.riders as unknown as Row[];
    }

    case "events": {
      const result = await systemLogsApi.getAll({ page: 1, limit: 100 });
      return result.items as unknown as Row[];
    }
  }
}

export default function LiveOperationsPage({
  section,
}: {
  section: LiveSection;
}) {
  const config = CONFIG[section];

  const [rows, setRows] = useState<Row[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);

    try {
      const result = await loadSection(section);
      setRows(result);
      setError("");
      setLastUpdated(new Date());
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [section]);

  useEffect(() => {
    void load();

    const timer = window.setInterval(() => {
      void load(true);
    }, 15000);

    return () => window.clearInterval(timer);
  }, [load]);

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return rows;

    return rows.filter((row) =>
      Object.values(row).some((value) =>
        displayValue(value).toLowerCase().includes(query),
      ),
    );
  }, [rows, search]);

  const activeCount = rows.filter((row) => {
    const status = String(row.status ?? "").toLowerCase();
    return [
      "pending",
      "created",
      "processing",
      "confirmed",
      "assigned",
      "picked_up",
      "in_transit",
      "out_for_delivery",
      "success",
      "active",
    ].includes(status);
  }).length;

  const errorCount = rows.filter((row) =>
    ["failed", "blocked", "suspended", "error"].includes(
      String(row.status ?? row.level ?? "").toLowerCase(),
    ),
  ).length;

  const columns: DataTableColumn<Row>[] = config.columns.map((column) => ({
    key: column.label,
    header: column.label,
    width: column.label === "Message" || column.label === "Address" ? "260px" : "150px",
    cell: (row) => {
      const text = displayValue(getCell(row, column.keys));
      const isStatus = [
        "Status",
        "Payment",
        "Account",
        "Availability",
        "Level",
      ].includes(column.label);
      const normalizedStatus = text.toLowerCase();
      const tone = ["failed", "blocked", "suspended", "error"].includes(
        normalizedStatus,
      )
        ? "danger"
        : ["success", "delivered", "active", "available"].includes(
              normalizedStatus,
            )
          ? "success"
          : "info";

      return isStatus ? (
        <StatusBadge status={text} tone={tone}>
          {text.replaceAll("_", " ")}
        </StatusBadge>
      ) : (
        <span className="break-words">{text}</span>
      );
    },
  }));

  return (
    <main className="min-h-full bg-background">
      <PageContainer className="space-y-6">
        <PageHeader
          title={config.title}
          description={config.description}
          eyebrow="Live Operations"
          icon={config.icon}
          actions={
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <Radio aria-hidden="true" className="h-3 w-3" />
                LIVE
              </span>
              <Button
                type="button"
                variant="outline"
                onClick={() => void load()}
                disabled={loading || refreshing}
              >
                <RefreshCw
                  className={`h-4 w-4 ${loading || refreshing ? "animate-spin" : ""}`}
                />
                Refresh
              </Button>
            </>
          }
        />
        <p className="-mt-5 text-xs text-muted-foreground">
          Auto refresh: 15 seconds
          {lastUpdated
            ? ` · Last updated ${lastUpdated.toLocaleTimeString()}`
            : ""}
        </p>

      {error && (
        <ErrorState
          title="Unable to load live operation data"
          description={error}
          onRetry={() => void load()}
          className="py-6"
        />
      )}

      <StatsCards
        columns={3}
        items={[
          { id: "total", label: "Total records loaded", value: rows.length },
          { id: "active", label: "Active / In progress", value: activeCount },
          { id: "attention", label: "Failed / Attention", value: errorCount },
        ]}
      />

      <FilterToolbar
        searchValue={search}
        onSearchChange={setSearch}
        searchLabel={`Search ${config.title.toLowerCase()}`}
        searchPlaceholder={`Search ${config.title.toLowerCase()}...`}
      >
        <span className="self-center text-xs text-muted-foreground">
          Showing {filteredRows.length} records
        </span>
      </FilterToolbar>

      <DataTable
        columns={columns}
        data={filteredRows}
        getRowKey={(row, index) =>
          String(row._id ?? row.id ?? row.transactionId ?? row.orderNumber ?? index)
        }
        loading={loading}
        emptyMessage="No matching records are currently available."
        defaultDensity="compact"
      />

      <p className="text-xs text-muted-foreground">
        Data is loaded from NOPTRIX backend APIs. Automatic refresh is polling-based; this page does not claim a WebSocket connection.
      </p>
      </PageContainer>
    </main>
  );
}
