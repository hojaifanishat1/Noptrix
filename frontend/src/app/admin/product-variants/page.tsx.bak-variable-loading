"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { DataTable } from "@/components/tables";
import {
  AlertCircle,
  Boxes,
  ChevronLeft,
  ChevronRight,
  Edit,
  ImageIcon,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Warehouse,
  X,
} from "lucide-react";

import { inventoryAdminApi } from "@/services/api/inventory-admin.api";
import { productVariantsAdminApi } from "@/services/api/product-variants-admin.api";
import VariantImageManager from "@/components/admin/products/VariantImageManager";

import type {
  Inventory,
  ProductStockCapacity,
  WarehouseOption,
} from "@/features/inventory/inventory.types";
import type {
  ProductVariant,
  VariantInput,
  VariantStatus,
  VariableProduct,
} from "@/features/product-variants/variant.types";

const PAGE_SIZE = 20;

const inputClass =
  "mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

function getErrorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (
      error as {
        response?: {
          data?: {
            message?: string;
            errors?: Array<{ field?: string; message?: string }>;
          };
        };
      }
    ).response;

    const data = response?.data;

    if (data?.errors?.length) {
      return data.errors
        .map((item) => `${item.field ?? "Field"}: ${item.message ?? ""}`)
        .join(" | ");
    }

    if (data?.message) return data.message;
  }

  return error instanceof Error ? error.message : "Something went wrong.";
}

const emptyForm = {
  title: "",
  sku: "",
  barcode: "",
  options: '{\n  "Color": "Black"\n}',
  price: "",
  compareAtPrice: "",
  costPrice: "",
  trackInventory: true,
  lowStockThreshold: "5",
  status: "ACTIVE" as VariantStatus,
  sortOrder: "0",
};

export default function AdminProductVariantsPage() {
  const [products, setProducts] = useState<VariableProduct[]>([]);
  const [parentProductId, setParentProductId] = useState("");
  const [childProducts, setChildProducts] = useState<VariableProduct[]>([]);
  const [productId, setProductId] = useState("");

  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 0,
  });

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [actionId, setActionId] = useState("");

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingVariant, setEditingVariant] = useState<ProductVariant | null>(
    null,
  );
  const [form, setForm] = useState(emptyForm);
  const [optionRows, setOptionRows] = useState<
    Array<{ key: string; value: string }>
  >([{ key: "Color", value: "Black" }]);
  const [saving, setSaving] = useState(false);
  const [stockEditorVariant, setStockEditorVariant] =
    useState<ProductVariant | null>(null);
  const [stockWarehouses, setStockWarehouses] = useState<WarehouseOption[]>([]);
  const [stockInventory, setStockInventory] = useState<Inventory[]>([]);
  const [stockCapacity, setStockCapacity] =
    useState<ProductStockCapacity | null>(null);
  const [stockWarehouseId, setStockWarehouseId] = useState("");
  const [stockTargetQuantity, setStockTargetQuantity] = useState("");
  const [stockLoading, setStockLoading] = useState(false);
  const [stockSaving, setStockSaving] = useState(false);
  const [stockError, setStockError] = useState("");
  const [imageManagerOpen, setImageManagerOpen] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoadingProducts(true);
    setError("");

    try {
      const result = await productVariantsAdminApi.getParentProducts();
      setProducts(result.items);

      setParentProductId((current) => {
        if (current && result.items.some((item) => item._id === current)) {
          return current;
        }
        return result.items[0]?._id ?? "";
      });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  const loadChildProducts = useCallback(async () => {
    if (!parentProductId) {
      setChildProducts([]);
      setProductId("");
      return;
    }

    setLoadingProducts(true);
    setError("");

    try {
      const result =
        await productVariantsAdminApi.getChildProducts(parentProductId);

      setChildProducts(result.items);
      setProductId((current) => {
        if (current && result.items.some((item) => item._id === current)) {
          return current;
        }
        return result.items[0]?._id ?? "";
      });
    } catch (requestError) {
      setChildProducts([]);
      setProductId("");
      setError(getErrorMessage(requestError));
    } finally {
      setLoadingProducts(false);
    }
  }, [parentProductId]);

  useEffect(() => {
    void Promise.resolve().then(loadProducts);
  }, [loadProducts]);

  useEffect(() => {
    void Promise.resolve().then(loadChildProducts);
  }, [loadChildProducts]);

  const loadVariants = useCallback(async () => {
    if (!productId) {
      setVariants([]);
      setPagination({
        page: 1,
        limit: PAGE_SIZE,
        total: 0,
        totalPages: 0,
      });
      return;
    }

    setLoading(true);
    setError("");

    try {
      const result = await productVariantsAdminApi.getAll(productId, {
        page,
        limit: PAGE_SIZE,
        sortBy: "sortOrder",
        sortOrder: "asc",
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(status ? { status: status as VariantStatus } : {}),
      });

      setVariants(result.items);
      setPagination(result.pagination);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      setVariants([]);
    } finally {
      setLoading(false);
    }
  }, [productId, page, search, status]);

  useEffect(() => {
    void Promise.resolve().then(loadVariants);
  }, [loadVariants, refreshKey]);

  const openCreate = () => {
    setEditingVariant(null);
    setForm({ ...emptyForm });
    setOptionRows([{ key: "Color", value: "Black" }]);
    setEditorOpen(true);
  };

  const openEdit = async (variant: ProductVariant) => {
    setSaving(true);

    try {
      const fullVariant = await productVariantsAdminApi.getById(
        productId,
        variant._id,
      );

      setEditingVariant(fullVariant);

      setForm({
        title: fullVariant.title,
        sku: fullVariant.sku ?? "",
        barcode: fullVariant.barcode ?? "",
        options: JSON.stringify(fullVariant.options ?? {}, null, 2),
        price: fullVariant.price?.toString() ?? "",
        compareAtPrice: fullVariant.compareAtPrice?.toString() ?? "",
        costPrice: fullVariant.costPrice?.toString() ?? "",
        trackInventory: fullVariant.trackInventory,
        lowStockThreshold: String(fullVariant.lowStockThreshold ?? 5),
        status: fullVariant.status,
        sortOrder: String(fullVariant.sortOrder ?? 0),
      });

      setOptionRows(
        Object.entries(fullVariant.options ?? {}).map(([key, value]) => ({
          key,
          value,
        })),
      );
      setEditorOpen(true);
    } catch (requestError) {
      window.alert(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const saveVariant = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!productId) {
      window.alert("Select a VARIABLE product first.");
      return;
    }

    const options: Record<string, string> = {};

    if (optionRows.length === 0) {
      window.alert("Add at least one variant option.");
      return;
    }

    if (optionRows.length > 20) {
      window.alert("A variant cannot have more than 20 options.");
      return;
    }

    for (const row of optionRows) {
      const key = row.key.trim();
      const value = row.value.trim();

      if (!key || !value) {
        window.alert("Every option must have a name and a value.");
        return;
      }

      if (
        Object.keys(options).some(
          (existingKey) => existingKey.toLowerCase() === key.toLowerCase(),
        )
      ) {
        window.alert(`Duplicate option name: ${key}`);
        return;
      }

      options[key] = value;
    }

    const price = form.price.trim() ? Number(form.price) : undefined;
    const compareAtPrice = form.compareAtPrice.trim()
      ? Number(form.compareAtPrice)
      : undefined;
    const costPrice = form.costPrice.trim()
      ? Number(form.costPrice)
      : undefined;

    const lowStockThreshold = Number(form.lowStockThreshold);
    const sortOrder = Number(form.sortOrder);

    const numericValues = [
      price,
      compareAtPrice,
      costPrice,
      lowStockThreshold,
      sortOrder,
    ];

    if (
      numericValues.some(
        (value) =>
          value !== undefined && (!Number.isFinite(value) || value < 0),
      )
    ) {
      window.alert("Numeric values must be valid non-negative numbers.");
      return;
    }

    if (!Number.isInteger(lowStockThreshold) || !Number.isInteger(sortOrder)) {
      window.alert("Low stock threshold and sort order must be integers.");
      return;
    }

    if (
      price !== undefined &&
      compareAtPrice !== undefined &&
      compareAtPrice < price
    ) {
      window.alert("Compare-at price must be greater than or equal to price.");
      return;
    }

    const payload: VariantInput = {
      title: form.title.trim(),
      options,
      trackInventory: form.trackInventory,
      lowStockThreshold,
      status: form.status,
      sortOrder,
      ...(form.sku.trim() ? { sku: form.sku.trim() } : {}),
      ...(form.barcode.trim() ? { barcode: form.barcode.trim() } : {}),
      ...(price !== undefined ? { price } : {}),
      ...(compareAtPrice !== undefined ? { compareAtPrice } : {}),
      ...(costPrice !== undefined ? { costPrice } : {}),
    };

    if (!payload.title) {
      window.alert("Variant title is required.");
      return;
    }

    setSaving(true);

    try {
      if (editingVariant) {
        await productVariantsAdminApi.update(
          productId,
          editingVariant._id,
          payload,
        );
      } else {
        await productVariantsAdminApi.create(productId, payload);
      }

      setEditorOpen(false);
      setEditingVariant(null);
      setForm({ ...emptyForm });

      await loadVariants();
    } catch (requestError) {
      window.alert(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const deactivateVariant = async (variant: ProductVariant) => {
    if (
      !window.confirm(
        `Deactivate "${variant.title}"?\n\nThe variant will be preserved for historical records.`,
      )
    ) {
      return;
    }

    setActionId(variant._id);

    try {
      await productVariantsAdminApi.deactivate(productId, variant._id);
      await loadVariants();
    } catch (requestError) {
      window.alert(getErrorMessage(requestError));
    } finally {
      setActionId("");
    }
  };

  const openStockEditor = async (variant: ProductVariant) => {
    setStockEditorVariant(variant);
    setStockLoading(true);
    setStockError("");
    setStockWarehouses([]);
    setStockInventory([]);
    setStockCapacity(null);
    setStockWarehouseId("");
    setStockTargetQuantity("");

    try {
      const [warehouses, inventory, capacity] = await Promise.all([
        inventoryAdminApi.warehouses(),
        inventoryAdminApi.list({
          page: 1,
          limit: 100,
          variantId: variant._id,
          sortBy: "updatedAt",
          sortOrder: "desc",
        }),
        inventoryAdminApi.getProductStockCapacity(productId),
      ]);

      setStockWarehouses(warehouses);
      setStockInventory(inventory.items);
      setStockCapacity(capacity);

      const firstAvailableInventory = inventory.items.find((item) => {
        const warehouseId =
          typeof item.warehouseId === "string"
            ? item.warehouseId
            : item.warehouseId._id;
        return warehouses.some((warehouse) => warehouse._id === warehouseId);
      });
      const initialWarehouseId = firstAvailableInventory
        ? typeof firstAvailableInventory.warehouseId === "string"
          ? firstAvailableInventory.warehouseId
          : firstAvailableInventory.warehouseId._id
        : (warehouses.find((warehouse) => warehouse.isDefault)?._id ??
          warehouses[0]?._id ??
          "");
      setStockWarehouseId(initialWarehouseId);

      const initialInventory = inventory.items.find(
        (item) =>
          (typeof item.warehouseId === "string"
            ? item.warehouseId
            : item.warehouseId._id) === initialWarehouseId,
      );
      setStockTargetQuantity(String(initialInventory?.quantity ?? 0));
    } catch (requestError) {
      setStockError(getErrorMessage(requestError));
    } finally {
      setStockLoading(false);
    }
  };

  const changeStockWarehouse = (warehouseId: string) => {
    setStockWarehouseId(warehouseId);
    const inventory = stockInventory.find(
      (item) =>
        (typeof item.warehouseId === "string"
          ? item.warehouseId
          : item.warehouseId._id) === warehouseId,
    );
    setStockTargetQuantity(String(inventory?.quantity ?? 0));
  };

  const saveVariantStock = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!stockEditorVariant || !stockWarehouseId) {
      setStockError("Select an active warehouse.");
      return;
    }

    if (!stockTargetQuantity.trim()) {
      setStockError("Enter the counted stock quantity.");
      return;
    }

    const targetQuantity = Number(stockTargetQuantity);
    if (!Number.isSafeInteger(targetQuantity) || targetQuantity < 0) {
      setStockError("Stock quantity must be a non-negative whole number.");
      return;
    }

    const inventory = stockInventory.find(
      (item) =>
        (typeof item.warehouseId === "string"
          ? item.warehouseId
          : item.warehouseId._id) === stockWarehouseId,
    );
    if (!inventory) {
      setStockError(
        "No received inventory exists for this variant in the selected warehouse. Receive or transfer stock there first.",
      );
      return;
    }

    const currentQuantity = inventory?.quantity ?? 0;
    const reservedQuantity = inventory?.reservedQuantity ?? 0;
    const maxWarehouseQuantity =
      currentQuantity + (stockCapacity?.availableToAllocate ?? 0);

    if (targetQuantity < reservedQuantity) {
      setStockError(
        `Stock cannot be lower than the ${reservedQuantity} reserved units.`,
      );
      return;
    }

    if (targetQuantity > maxWarehouseQuantity) {
      setStockError(
        `All variant stock cannot exceed the product's received stock limit. Maximum for this warehouse: ${maxWarehouseQuantity}.`,
      );
      return;
    }

    const quantityChange = targetQuantity - currentQuantity;
    if (quantityChange === 0) {
      setStockEditorVariant(null);
      return;
    }

    setStockSaving(true);
    setStockError("");

    try {
      await inventoryAdminApi.adjust(inventory._id, {
        quantityChange,
        reason: "Variant stock count adjustment",
        reference: "Product variants page",
      });

      setStockEditorVariant(null);
      await loadVariants();
    } catch (requestError) {
      setStockError(getErrorMessage(requestError));
    } finally {
      setStockSaving(false);
    }
  };

  const selectedProduct = childProducts.find((product) => product._id === productId);
  const selectedStockInventory = stockInventory.find(
    (item) =>
      (typeof item.warehouseId === "string"
        ? item.warehouseId
        : item.warehouseId._id) === stockWarehouseId,
  );

  const totalPages = Math.max(1, pagination.totalPages);

  return (
    <main className="min-h-full bg-slate-50 p-4 text-slate-900 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white">
              <Boxes className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Product Variants
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Manage product options, pricing and warehouse-level variant
                stock.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setRefreshKey((key) => key + 1)}
              disabled={loading}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>

            {productId && (
              <button
                type="button"
                onClick={openCreate}
                disabled={loadingProducts}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                Add Variant
              </button>
            )}
          </div>
        </header>

        <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <label className="block text-sm font-medium text-slate-700">
            Select Parent Product
            <select
              value={parentProductId}
              disabled={loadingProducts}
              onChange={(event) => {
                setParentProductId(event.target.value);
                setProductId("");
                setPage(1);
                setSearch("");
                setStatus("");
                setImageManagerOpen(false);
              }}
              className={inputClass}
            >
              <option value="">
                {loadingProducts ? "Loading parent products..." : "Select a parent product"}
              </option>
              {products.map((product) => (
                <option key={product._id} value={product._id}>
                  {product.name}{product.sku ? ` — ${product.sku}` : ""}
                </option>
              ))}
            </select>
          </label>

          {parentProductId && (
            <div>
              <div className="mb-3">
                <h2 className="font-semibold text-slate-900">Color Child Products</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Select a color to manage its size variants and shared image gallery.
                </p>
              </div>

              {loadingProducts ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  Loading color products...
                </p>
              ) : childProducts.length === 0 ? (
                <p className="rounded-lg bg-slate-50 p-5 text-sm text-slate-500">
                  No Color Child Products found under this parent.
                </p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {childProducts.map((child) => {
                    const colorValue =
                      child.attributes?.color ??
                      child.attributes?.Color ??
                      child.name;

                    const selected = child._id === productId;

                    return (
                      <div
                        key={child._id}
                        className={`rounded-xl border p-4 ${
                          selected
                            ? "border-blue-500 bg-blue-50/50"
                            : "border-slate-200 bg-white"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setProductId(child._id);
                            setPage(1);
                            setSearch("");
                            setStatus("");
                            setImageManagerOpen(false);
                          }}
                          className="w-full text-left"
                        >
                          <p className="font-semibold text-slate-900">{child.name}</p>
                          <p className="mt-1 text-sm text-slate-500">
                            Color: {String(colorValue)}
                          </p>
                          {child.sku && (
                            <p className="mt-1 text-xs text-slate-400">
                              SKU: {child.sku}
                            </p>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setProductId(child._id);
                            setImageManagerOpen(true);
                          }}
                          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-violet-200 px-3 py-2 text-sm font-semibold text-violet-700 hover:bg-violet-50"
                        >
                          <ImageIcon className="h-4 w-4" />
                          Manage Images
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <span className="flex-1">{error}</span>
            <button
              type="button"
              onClick={() => setRefreshKey((key) => key + 1)}
              className="font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {!loadingProducts && products.length === 0 && (
          <section className="rounded-xl border border-amber-200 bg-amber-50 p-6">
            <h2 className="font-semibold text-amber-900">
              No Parent Products found
            </h2>
            <p className="mt-1 text-sm text-amber-800">
              Create a Parent Product in Catalog → Products, then add Color Child Products under it.
            </p>
          </section>
        )}

        {productId && (
          <>
            <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium text-slate-700">
                  Search variants
                  <span className="relative mt-1.5 block">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="search"
                      value={search}
                      onChange={(event) => {
                        setSearch(event.target.value);
                        setPage(1);
                      }}
                      placeholder="Title, SKU or barcode"
                      className={`${inputClass} mt-0 pl-9`}
                    />
                  </span>
                </label>

                <label className="text-sm font-medium text-slate-700">
                  Status
                  <select
                    value={status}
                    onChange={(event) => {
                      setStatus(event.target.value);
                      setPage(1);
                    }}
                    className={inputClass}
                  >
                    <option value="">All statuses</option>
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>
                </label>
              </div>
            </section>

            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-4 sm:px-5">
                <div>
                  <h2 className="font-semibold">Variant directory</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {loading
                      ? "Loading variants..."
                      : `${pagination.total.toLocaleString()} variant${pagination.total === 1 ? "" : "s"} found`}
                  </p>
                </div>
              </div>

              {loading ? (
                <div className="p-12 text-center text-sm text-slate-500">
                  Loading variants...
                </div>
              ) : variants.length === 0 ? (
                <div className="p-12 text-center">
                  <Boxes className="mx-auto h-10 w-10 text-slate-300" />
                  <h3 className="mt-3 font-semibold">No variants found</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Add a variant or change your search filters.
                  </p>
                  <button
                    type="button"
                    onClick={openCreate}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white"
                  >
                    <Plus className="h-4 w-4" />
                    Add Variant
                  </button>
                </div>
              ) : (
                <DataTable
                  className="min-w-[1050px]"
                  data={variants}
                  getRowKey={(variant, index) => String(variant._id ?? index)}
                  columns={[
                    {
                      key: "variant",
                      header: "Variant",
                      cell: (variant) => (
                        <>
                          <p className="font-semibold">{variant.title}</p>
                          <p className="mt-1 text-xs text-slate-400">
                            Order: {variant.sortOrder}
                          </p>
                        </>
                      ),
                    },
                    {
                      key: "options",
                      header: "Options",
                      cell: (variant) => (
                        <div className="flex max-w-64 flex-wrap gap-1.5">
                          {Object.entries(variant.options ?? {}).map(
                            ([key, value]) => (
                              <span
                                key={key}
                                className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-700"
                              >
                                {key}: {value}
                              </span>
                            ),
                          )}
                        </div>
                      ),
                    },
                    {
                      key: "sku",
                      header: "SKU / Barcode",
                      cell: (variant) => (
                        <>
                          <p>{variant.sku || "—"}</p>
                          <p className="mt-1 text-xs text-slate-400">
                            {variant.barcode || "No barcode"}
                          </p>
                        </>
                      ),
                    },
                    {
                      key: "price",
                      header: "Price",
                      cell: (variant) => (
                        <>
                          <p className="font-semibold">
                            {variant.price !== undefined
                              ? variant.price.toLocaleString()
                              : "—"}
                          </p>
                          {variant.compareAtPrice !== undefined && (
                            <p className="text-xs text-slate-400">
                              Compare: {variant.compareAtPrice.toLocaleString()}
                            </p>
                          )}
                        </>
                      ),
                    },
                    {
                      key: "inventory",
                      header: "Inventory",
                      cell: (variant) =>
                        variant.trackInventory ? (
                          <>
                            <p className="font-semibold">
                              {variant.stockQuantity} units total
                            </p>
                            <p className="text-xs text-slate-500">
                              Low stock: {variant.lowStockThreshold}
                            </p>
                            <button
                              type="button"
                              disabled={
                                variant.status !== "ACTIVE" ||
                                actionId === variant._id
                              }
                              onClick={() => void openStockEditor(variant)}
                              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline disabled:opacity-50"
                            >
                              <Warehouse className="h-3.5 w-3.5" />
                              Update stock
                            </button>
                          </>
                        ) : (
                          <span className="text-slate-500">Not tracked</span>
                        ),
                    },
                    {
                      key: "status",
                      header: "Status",
                      cell: (variant) => (
                        <span
                          className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                            variant.status === "ACTIVE"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {variant.status}
                        </span>
                      ),
                    },
                    {
                      key: "actions",
                      header: "Actions",
                      cell: (variant) => (
                        <div className="flex items-center gap-3">

                          <button
                            type="button"
                            disabled={saving || actionId === variant._id}
                            onClick={() => void openEdit(variant)}
                            className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline disabled:opacity-50"
                          >
                            <Edit className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          {variant.status === "ACTIVE" && (
                            <button
                              type="button"
                              disabled={actionId === variant._id}
                              onClick={() => void deactivateVariant(variant)}
                              className="inline-flex items-center gap-1 font-medium text-red-600 hover:underline disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Deactivate
                            </button>
                          )}
                        </div>
                      ),
                    },
                  ]}
                />
              )}

              <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 sm:px-5">
                <p className="text-sm text-slate-500">
                  Page {pagination.page} of {totalPages}
                </p>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1 || loading}
                    onClick={() =>
                      setPage((current) => Math.max(1, current - 1))
                    }
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-sm disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </button>

                  <button
                    type="button"
                    disabled={page >= totalPages || loading}
                    onClick={() => setPage((current) => current + 1)}
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-sm disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </footer>
            </section>
          </>
        )}
      </div>

      {editorOpen && createPortal((
        <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-slate-950/50 p-3 sm:p-5">
          <section className="my-2 w-full max-w-[1200px] overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
            <header className="flex items-center justify-between gap-3 border-b border-border bg-muted/20 px-4 py-5 sm:px-6 lg:px-8">
              <div>
                <h2 className="text-lg font-bold">
                  {editingVariant ? "Edit variant" : "Create variant"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {selectedProduct?.name}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                aria-label="Close editor"
              >
                <X className="h-5 w-5" />
              </button>
            </header>

            <form onSubmit={saveVariant} className="space-y-5 p-4 sm:p-6 lg:p-8">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium text-slate-700">
                  Variant title *
                  <input
                    required
                    maxLength={160}
                    value={form.title}
                    onChange={(event) =>
                      setForm({ ...form, title: event.target.value })
                    }
                    placeholder="Black / Large"
                    className={inputClass}
                  />
                </label>

                <label className="text-sm font-medium text-slate-700">
                  SKU
                  <input
                    maxLength={100}
                    value={form.sku}
                    onChange={(event) =>
                      setForm({ ...form, sku: event.target.value })
                    }
                    placeholder="PRODUCT-BLK-L"
                    className={inputClass}
                  />
                </label>

                <label className="text-sm font-medium text-slate-700">
                  Barcode
                  <input
                    maxLength={100}
                    value={form.barcode}
                    onChange={(event) =>
                      setForm({ ...form, barcode: event.target.value })
                    }
                    className={inputClass}
                  />
                </label>

                <label className="text-sm font-medium text-slate-700">
                  Status
                  <select
                    value={form.status}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        status: event.target.value as VariantStatus,
                      })
                    }
                    className={inputClass}
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>
                </label>
              </div>

              <section className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">
                      Variant options *
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Add attributes such as Color, Size or Material.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={optionRows.length >= 20}
                    onClick={() =>
                      setOptionRows((rows) => [...rows, { key: "", value: "" }])
                    }
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add option
                  </button>
                </div>

                <div className="mt-4 space-y-3">
                  {optionRows.map((row, index) => (
                    <div
                      key={index}
                      className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]"
                    >
                      <label className="text-xs font-medium text-slate-600">
                        Option name
                        <input
                          value={row.key}
                          maxLength={60}
                          onChange={(event) =>
                            setOptionRows((rows) =>
                              rows.map((item, rowIndex) =>
                                rowIndex === index
                                  ? { ...item, key: event.target.value }
                                  : item,
                              ),
                            )
                          }
                          placeholder="Color"
                          className={inputClass}
                        />
                      </label>

                      <label className="text-xs font-medium text-slate-600">
                        Option value
                        <input
                          value={row.value}
                          maxLength={100}
                          onChange={(event) =>
                            setOptionRows((rows) =>
                              rows.map((item, rowIndex) =>
                                rowIndex === index
                                  ? { ...item, value: event.target.value }
                                  : item,
                              ),
                            )
                          }
                          placeholder="Black"
                          className={inputClass}
                        />
                      </label>

                      <div className="flex items-end">
                        <button
                          type="button"
                          disabled={optionRows.length <= 1}
                          onClick={() =>
                            setOptionRows((rows) =>
                              rows.filter((_, rowIndex) => rowIndex !== index),
                            )
                          }
                          aria-label={`Remove option ${index + 1}`}
                          className="mb-0.5 inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <p className="mt-3 text-xs text-slate-500">
                  {optionRows.length} of 20 options. Each option name must be
                  unique.
                </p>
              </section>

              <div className="grid gap-4 sm:grid-cols-3">
                <label className="text-sm font-medium text-slate-700">
                  Price
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={(event) =>
                      setForm({ ...form, price: event.target.value })
                    }
                    className={inputClass}
                  />
                </label>

                <label className="text-sm font-medium text-slate-700">
                  Compare-at price
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.compareAtPrice}
                    onChange={(event) =>
                      setForm({ ...form, compareAtPrice: event.target.value })
                    }
                    className={inputClass}
                  />
                </label>

                <label className="text-sm font-medium text-slate-700">
                  Cost price
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.costPrice}
                    onChange={(event) =>
                      setForm({ ...form, costPrice: event.target.value })
                    }
                    className={inputClass}
                  />
                </label>
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <label className="flex cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={form.trackInventory}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        trackInventory: event.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  <span>
                    <span className="block text-sm font-semibold">
                      Track inventory
                    </span>
                    <span className="block text-xs text-slate-500">
                      Track stock quantity for this variant.
                    </span>
                  </span>
                </label>

                {form.trackInventory && (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div className="text-sm text-slate-600 sm:col-span-2">
                      Variant stock is managed by warehouse in the{" "}
                      <a
                        className="font-semibold text-blue-600 underline"
                        href="/admin/inventory"
                      >
                        Inventory page
                      </a>
                      .
                    </div>
                    <label className="text-sm font-medium text-slate-700">
                      Low stock threshold
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={form.lowStockThreshold}
                        onChange={(event) =>
                          setForm({
                            ...form,
                            lowStockThreshold: event.target.value,
                          })
                        }
                        className={inputClass}
                      />
                    </label>

                    <label className="text-sm font-medium text-slate-700">
                      Sort order
                      <input
                        type="number"
                        step="1"
                        value={form.sortOrder}
                        onChange={(event) =>
                          setForm({ ...form, sortOrder: event.target.value })
                        }
                        className={inputClass}
                      />
                    </label>
                  </div>
                )}
              </div>

              {!form.trackInventory && (
                <label className="block text-sm font-medium text-slate-700">
                  Sort order
                  <input
                    type="number"
                    step="1"
                    value={form.sortOrder}
                    onChange={(event) =>
                      setForm({ ...form, sortOrder: event.target.value })
                    }
                    className={inputClass}
                  />
                </label>
              )}

              <footer className="sticky bottom-0 -mx-4 flex flex-col-reverse justify-end gap-3 border-t border-border bg-card/95 px-4 py-4 backdrop-blur sm:-mx-6 sm:flex-row sm:items-center sm:px-6 lg:-mx-8 lg:px-8">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  disabled={saving}
                  className="h-11 rounded-lg border border-slate-200 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="h-11 rounded-lg bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingVariant
                      ? "Save changes"
                      : "Create variant"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      ), document.body)}

      {imageManagerOpen && productId && selectedProduct && (
        <VariantImageManager
          productId={productId}
          productTitle={selectedProduct.name}
          onClose={() => setImageManagerOpen(false)}
        />
      )}

      {stockEditorVariant && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/50 p-4 sm:items-center">
          <section className="my-4 w-full max-w-lg rounded-2xl bg-white shadow-2xl">
            <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="text-lg font-bold">Update variant stock</h2>
                <p className="mt-1 text-xs text-slate-500">
                  {selectedProduct?.name} — {stockEditorVariant.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStockEditorVariant(null)}
                disabled={stockSaving}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
                aria-label="Close stock editor"
              >
                <X className="h-5 w-5" />
              </button>
            </header>

            <form onSubmit={saveVariantStock} className="space-y-4 p-5">
              {stockError && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                  {stockError}
                </p>
              )}

              {stockLoading ? (
                <p className="text-sm text-slate-500">
                  Loading warehouse stock...
                </p>
              ) : (
                <>
                  <label className="block text-sm font-medium text-slate-700">
                    Warehouse
                    <select
                      required
                      value={stockWarehouseId}
                      onChange={(event) =>
                        changeStockWarehouse(event.target.value)
                      }
                      className={inputClass}
                    >
                      <option value="">Select a warehouse</option>
                      {stockWarehouses.map((warehouse) => (
                        <option key={warehouse._id} value={warehouse._id}>
                          {warehouse.name} ({warehouse.code})
                        </option>
                      ))}
                    </select>
                  </label>

                  {stockWarehouses.length === 0 && (
                    <p className="text-sm text-amber-700">
                      No active warehouse is available for stock tracking.
                    </p>
                  )}

                  <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                    Current stock: {selectedStockInventory?.quantity ?? 0}
                    {" · "}Reserved:{" "}
                    {selectedStockInventory?.reservedQuantity ?? 0}
                    {" · "}Available:{" "}
                    {selectedStockInventory
                      ? selectedStockInventory.quantity -
                        selectedStockInventory.reservedQuantity
                      : 0}
                  </div>

                  <div className="rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm text-blue-800">
                    Product received stock:{" "}
                    {stockCapacity?.totalStockLimit ?? "—"}
                    {" · "}Allocated to variants:{" "}
                    {stockCapacity?.allocatedQuantity ?? "—"}
                    {" · "}Available to allocate:{" "}
                    {stockCapacity?.availableToAllocate ?? "—"}
                  </div>

                  <label className="block text-sm font-medium text-slate-700">
                    Counted stock in this warehouse
                    <input
                      required
                      type="number"
                      min={selectedStockInventory?.reservedQuantity ?? 0}
                      max={
                        (selectedStockInventory?.quantity ?? 0) +
                        (stockCapacity?.availableToAllocate ?? 0)
                      }
                      step="1"
                      value={stockTargetQuantity}
                      onChange={(event) =>
                        setStockTargetQuantity(event.target.value)
                      }
                      className={inputClass}
                    />
                  </label>

                  <p className="text-xs text-slate-500">
                    All variant quantities together cannot exceed the
                    product&apos;s net received quantity. Reserved units cannot
                    be reduced.
                  </p>
                </>
              )}

              <footer className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setStockEditorVariant(null)}
                  disabled={stockSaving}
                  className="h-11 rounded-lg border border-slate-200 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    stockLoading ||
                    stockSaving ||
                    !stockWarehouseId ||
                    stockWarehouses.length === 0
                  }
                  className="h-11 rounded-lg bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
                >
                  {stockSaving ? "Saving..." : "Save stock"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
