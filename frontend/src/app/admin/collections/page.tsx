"use client";

import { DataTable } from "@/components/tables";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import {
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  Package,
  Star,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from "lucide-react";

import { collectionsAdminApi } from "@/services/api/collections-admin.api";

import type {
  Collection,
  CollectionStatus,
  ProductOption,
} from "@/features/collections/collection.types";


function getErrorMessage(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error
  ) {
    const response = (error as {
      response?: {
        data?: {
          message?: string;
        };
      };
    }).response;

    return response?.data?.message ?? "Something went wrong.";
  }

  return error instanceof Error ? error.message : "Something went wrong.";
}

export default function CollectionsPage() {
  const router = useRouter();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | CollectionStatus>("");
  const [featuredFilter, setFeaturedFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);


  const [selectedCollection, setSelectedCollection] =
    useState<Collection | null>(null);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [productSearch, setProductSearch] = useState("");
  const [productSaving, setProductSaving] = useState(false);

  const loadCollections = useCallback(async () => {
    setLoading(true);

    try {
      const result = await collectionsAdminApi.list({
        page,
        limit: 10,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        isFeatured:
          featuredFilter === ""
            ? undefined
            : featuredFilter === "true",
        sortBy: "sortOrder",
        sortOrder: "asc",
      });

      setCollections(result.items ?? []);
      setTotal(result.pagination?.total ?? 0);
      setTotalPages(Math.max(1, result.pagination?.totalPages ?? 1));
    } catch (error) {
      alert(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, featuredFilter]);

  const loadProducts = useCallback(async () => {
    try {
      const result = await collectionsAdminApi.getProducts();
      setProducts(result);
    } catch (error) {
      console.error("Failed to load products:", error);
    }
  }, []);

  useEffect(() => {
    void loadCollections();
  }, [loadCollections]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const filteredProducts = useMemo(() => {
    const query = productSearch.trim().toLowerCase();

    return products.filter((product) =>
      product.name.toLowerCase().includes(query),
    );
  }, [products, productSearch]);

  function openCreateForm() {
    router.push("/admin/collections/new");
  }

  function openEditForm(collection: Collection) {
    router.push(`/admin/collections/${collection._id}/edit`);
  }



  async function handleDelete(collection: Collection) {
    if (
      !window.confirm(
        `Delete collection "${collection.name}"? This action cannot be undone.`,
      )
    ) {
      return;
    }

    try {
      await collectionsAdminApi.delete(collection._id);

      if (selectedCollection?._id === collection._id) {
        setSelectedCollection(null);
      }

      alert("Collection deleted successfully.");
      await loadCollections();
    } catch (error) {
      alert(getErrorMessage(error));
    }
  }

  function openProductManager(collection: Collection) {
    setSelectedCollection(collection);
    setSelectedProductIds([]);
    setProductSearch("");
  }

  function toggleProductSelection(productId: string) {
    setSelectedProductIds((previous) =>
      previous.includes(productId)
        ? previous.filter((id) => id !== productId)
        : [...previous, productId],
    );
  }

  async function handleAddProducts() {
    if (!selectedCollection || selectedProductIds.length === 0) return;

    setProductSaving(true);

    try {
      const updated = await collectionsAdminApi.addProducts(
        selectedCollection._id,
        selectedProductIds,
      );

      setSelectedCollection(updated);
      setSelectedProductIds([]);
      await loadCollections();
      alert("Products added successfully.");
    } catch (error) {
      alert(getErrorMessage(error));
    } finally {
      setProductSaving(false);
    }
  }

  async function handleRemoveProduct(productId: string) {
    if (!selectedCollection) return;

    if (!window.confirm("Remove this product from the collection?")) return;

    setProductSaving(true);

    try {
      const updated = await collectionsAdminApi.removeProducts(
        selectedCollection._id,
        [productId],
      );

      setSelectedCollection(updated);
      await loadCollections();
    } catch (error) {
      alert(getErrorMessage(error));
    } finally {
      setProductSaving(false);
    }
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Collections
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage storefront collections and their products.
          </p>
        </div>

        <button
          onClick={openCreateForm}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          <Plus size={18} />
          Create Collection
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
          <p className="text-sm text-gray-500">Total Collections</p>
          <p className="mt-1 text-2xl font-bold">{total}</p>
        </div>

        <div className="rounded-xl border bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
          <p className="text-sm text-gray-500">Loaded Collections</p>
          <p className="mt-1 text-2xl font-bold">{collections.length}</p>
        </div>

        <div className="rounded-xl border bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
          <p className="text-sm text-gray-500">Featured on This Page</p>
          <p className="mt-1 text-2xl font-bold">
            {collections.filter((item) => item.isFeatured).length}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border bg-white p-4 dark:border-gray-700 dark:bg-gray-900 md:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search name, slug or description..."
            className="w-full rounded-lg border py-2.5 pl-10 pr-3 dark:border-gray-700 dark:bg-gray-800"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value as "" | CollectionStatus);
            setPage(1);
          }}
          className="rounded-lg border px-3 py-2.5 dark:border-gray-700 dark:bg-gray-800"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>

        <select
          value={featuredFilter}
          onChange={(event) => {
            setFeaturedFilter(event.target.value);
            setPage(1);
          }}
          className="rounded-lg border px-3 py-2.5 dark:border-gray-700 dark:bg-gray-800"
        >
          <option value="">All Collections</option>
          <option value="true">Featured</option>
          <option value="false">Not Featured</option>
        </select>

        <button
          onClick={() => void loadCollections()}
          className="inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border bg-white dark:border-gray-700 dark:bg-gray-900">
        {loading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-gray-500">
            <Loader2 className="animate-spin" size={20} />
            Loading collections...
          </div>
        ) : collections.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <Package className="mx-auto mb-3" size={36} />
            <p className="font-medium">No collections found</p>
            <p className="mt-1 text-sm">
              Create a collection or change your filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <DataTable
              columns={[
                {
                  key: "collection",
                  header: "Collection",
                  className: "px-5 py-4",
                  headerClassName: "px-5 py-4",
                  cell: (collection) => {
                    return (
                      <>
                        <div className="flex items-center gap-3">
                          {collection.image ? (
                            <img
                              src={collection.image}
                              alt={collection.name}
                              className="h-12 w-12 rounded-lg border object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-800">
                              <ImageIcon size={20} className="text-gray-400" />
                            </div>
                          )}

                          <div>
                            <p className="font-semibold text-gray-900 dark:text-white">
                              {collection.name}
                            </p>
                            <p className="text-xs text-gray-500">
                              /{collection.slug}
                            </p>
                          </div>
                        </div>
                      </>
                    );
                  },
                },
                {
                  key: "products",
                  header: "Products",
                  className: "px-5 py-4",
                  headerClassName: "px-5 py-4",
                  cell: (collection) => {
                    return (
                      <>
                        <button
                          onClick={() => openProductManager(collection)}
                          className="inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-800"
                        >
                          <Package size={15} />
                          {collection.products?.length ?? 0} Products
                        </button>
                      </>
                    );
                  },
                },
                {
                  key: "status",
                  header: "Status",
                  className: "px-5 py-4",
                  headerClassName: "px-5 py-4",
                  cell: (collection) => {
                    return (
                      <>
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            collection.status === "ACTIVE"
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {collection.status}
                        </span>
                      </>
                    );
                  },
                },
                {
                  key: "featured",
                  header: "Featured",
                  className: "px-5 py-4",
                  headerClassName: "px-5 py-4",
                  cell: (collection) => {
                    return (
                      <>
                        {collection.isFeatured ? (
                          <span className="inline-flex items-center gap-1 text-amber-600">
                            <Star size={15} fill="currentColor" />
                            Featured
                          </span>
                        ) : (
                          <span className="text-gray-400">No</span>
                        )}
                      </>
                    );
                  },
                },
                {
                  key: "sort-order",
                  header: "Sort Order",
                  className: "px-5 py-4",
                  headerClassName: "px-5 py-4",
                  cell: (collection) => {
                    return <>{collection.sortOrder}</>;
                  },
                },
                {
                  key: "actions",
                  header: "Actions",
                  className: "px-5 py-4",
                  headerClassName: "px-5 py-4 text-right",
                  cell: (collection) => {
                    return (
                      <>
                        <div className="flex justify-end gap-2">
                          <button
                            title="Manage products"
                            onClick={() => openProductManager(collection)}
                            className="rounded-lg border p-2 hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-800"
                          >
                            <Package size={16} />
                          </button>

                          <button
                            title="Edit collection"
                            onClick={() => openEditForm(collection)}
                            className="rounded-lg border p-2 hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-800"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            title="Delete collection"
                            onClick={() => void handleDelete(collection)}
                            className="rounded-lg border p-2 text-red-600 hover:bg-red-50 dark:border-gray-700 dark:hover:bg-red-950"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </>
                    );
                  },
                },
              ]}
              data={collections}
              getRowKey={(row, index) =>
                String(
                  (
                    row as {
                      _id?: unknown;
                      id?: unknown;
                      orderItemId?: unknown;
                    }
                  )._id ??
                    (
                      row as {
                        _id?: unknown;
                        id?: unknown;
                        orderItemId?: unknown;
                      }
                    ).id ??
                    (
                      row as {
                        _id?: unknown;
                        id?: unknown;
                        orderItemId?: unknown;
                      }
                    ).orderItemId ??
                    index,
                )
              }

              emptyMessage="No records found."
            />
          </div>
        )}

        <div className="flex flex-col items-center justify-between gap-3 border-t p-4 dark:border-gray-800 sm:flex-row">
          <p className="text-sm text-gray-500">
            Total: {total} collections · Page {page} of {totalPages}
          </p>

          <div className="flex gap-2">
            <button
              disabled={page <= 1 || loading}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              className="rounded-lg border p-2 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              disabled={page >= totalPages || loading}
              onClick={() =>
                setPage((value) => Math.min(totalPages, value + 1))
              }
              className="rounded-lg border p-2 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {selectedCollection &&
        createPortal(
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-5"
          onClick={(event) => {
            if (event.target === event.currentTarget && !productSaving) {
              setSelectedCollection(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="manage-products-title"
            className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Package size={19} className="shrink-0 text-primary" />
                  <h2
                    id="manage-products-title"
                    className="text-lg font-bold text-foreground"
                  >
                    Manage Products
                  </h2>
                </div>
                <p className="mt-1 truncate text-sm text-muted-foreground">
                  {selectedCollection.name}
                </p>
              </div>

              <button
                type="button"
                disabled={productSaving}
                onClick={() => setSelectedCollection(null)}
                aria-label="Close product manager"
                className="shrink-0 rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-50"
              >
                <X size={19} />
              </button>
            </div>

            {/* Content */}
            <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4 sm:p-6">
              {/* Assigned products */}
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-foreground">
                      Assigned Products
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Products currently included in this collection
                    </p>
                  </div>
                  <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-foreground">
                    {selectedCollection.products.length} assigned
                  </span>
                </div>

                {selectedCollection.products.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border px-4 py-8 text-center">
                    <Package size={25} className="mb-2 text-muted-foreground" />
                    <p className="text-sm font-medium text-foreground">
                      No products assigned yet
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Select products below to add them to this collection.
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {selectedCollection.products.map((product) => {
                      const image =
                        product.image ||
                        product.images?.find(
                          (item) => item.url || item.imageUrl,
                        )?.url ||
                        product.images?.find((item) => item.imageUrl)
                          ?.imageUrl;

                      return (
                        <div
                          key={product._id}
                          className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-card p-3"
                        >
                          {image ? (
                            <img
                              src={image}
                              alt={product.name}
                              className="h-12 w-12 shrink-0 rounded-lg border border-border object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                              <ImageIcon size={19} />
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-foreground">
                              {product.name}
                            </p>
                            {product.sku && (
                              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                SKU: {product.sku}
                              </p>
                            )}
                          </div>

                          <button
                            type="button"
                            disabled={productSaving}
                            onClick={() =>
                              void handleRemoveProduct(product._id)
                            }
                            title="Remove product"
                            aria-label={`Remove ${product.name}`}
                            className="shrink-0 rounded-lg p-2 text-muted-foreground transition hover:bg-red-50 hover:text-red-600 disabled:opacity-40 dark:hover:bg-red-950/40"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <div className="border-t border-border" />

              {/* Available products */}
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-foreground">
                      Add Products
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Search and select products to add
                    </p>
                  </div>
                  <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-foreground">
                    {selectedProductIds.length} selected
                  </span>
                </div>

                <div className="relative">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  />
                  <input
                    type="search"
                    value={productSearch}
                    onChange={(event) => setProductSearch(event.target.value)}
                    placeholder="Search by product name..."
                    aria-label="Search available products"
                    className="w-full rounded-xl border border-border bg-background py-3 pl-10 pr-4 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15"
                  />
                </div>

                {selectedProductIds.length > 0 && (
                  <div className="flex items-center justify-between gap-3 rounded-lg bg-primary/5 px-3 py-2">
                    <p className="text-xs font-medium text-foreground">
                      {selectedProductIds.length} product(s) selected
                    </p>
                    <button
                      type="button"
                      onClick={() => setSelectedProductIds([])}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      Clear selection
                    </button>
                  </div>
                )}

                {(() => {
                  const availableProducts = filteredProducts.filter(
                    (product) =>
                      !selectedCollection.products.some(
                        (assigned) => assigned._id === product._id,
                      ),
                  );

                  return availableProducts.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border px-4 py-9 text-center">
                      <Search
                        size={23}
                        className="mx-auto mb-2 text-muted-foreground"
                      />
                      <p className="text-sm font-medium text-foreground">
                        {products.length === 0
                          ? "No products available"
                          : productSearch.trim()
                            ? "No matching available products"
                            : "All products are already assigned"}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Try another search or check the assigned products above.
                      </p>
                    </div>
                  ) : (
                    <div className="max-h-72 space-y-1 overflow-y-auto rounded-xl border border-border p-2">
                      {availableProducts.map((product) => {
                        const selected = selectedProductIds.includes(
                          product._id,
                        );

                        return (
                          <label
                            key={product._id}
                            className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition ${
                              selected
                                ? "border-primary/40 bg-primary/5"
                                : "border-transparent hover:bg-muted"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={selected}
                              disabled={productSaving}
                              onChange={() =>
                                toggleProductSelection(product._id)
                              }
                              className="h-4 w-4 shrink-0 accent-primary"
                            />

                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-medium text-foreground">
                                {product.name}
                              </span>
                              {product.slug && (
                                <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                                  {product.slug}
                                </span>
                              )}
                            </span>

                            {selected && (
                              <span className="shrink-0 text-xs font-semibold text-primary">
                                Selected
                              </span>
                            )}
                          </label>
                        );
                      })}
                    </div>
                  );
                })()}
              </section>
            </div>

            {/* Footer */}
            <div className="flex flex-col-reverse gap-3 border-t border-border bg-card px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="text-xs text-muted-foreground">
                {selectedCollection.products.length} assigned ·{" "}
                {selectedProductIds.length} ready to add
              </p>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={productSaving}
                  onClick={() => setSelectedCollection(null)}
                  className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-muted disabled:opacity-50"
                >
                  Close
                </button>

                <button
                  type="button"
                  disabled={
                    productSaving || selectedProductIds.length === 0
                  }
                  onClick={() => void handleAddProducts()}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {productSaving ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Plus size={16} />
                  )}
                  Add Selected Products
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
