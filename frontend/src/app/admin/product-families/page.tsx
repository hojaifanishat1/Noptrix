"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Pencil,
  X,
  Link2,
  Package,
  Loader2,
} from "lucide-react";

import { productsAdminApi } from "@/services/api/products-admin.api";
import { productFamiliesAdminApi } from "@/services/api/product-families-admin.api";
import type { Product } from "@/features/products/product.types";
import type { ProductFamily } from "@/features/product-families/product-family.types";

function getErrorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (
      error as { response?: { data?: { message?: string } } }
    ).response;
    if (response?.data?.message) return response.data.message;
  }

  return error instanceof Error ? error.message : "Something went wrong.";
}

function productId(product: Product | string): string {
  return typeof product === "string" ? product : product._id;
}


export default function AdminProductFamiliesPage() {
  const [families, setFamilies] = useState<ProductFamily[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [activeFamilyId, setActiveFamilyId] = useState("");

  const [familyName, setFamilyName] = useState("");
  const [editingFamilyId, setEditingFamilyId] = useState("");

  const [productSearch, setProductSearch] = useState("");
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [selectedProducts, setSelectedProducts] = useState<Product[]>([]);

  const loadFamilies = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await productFamiliesAdminApi.list();
      setFamilies(result);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFamilies();
  }, [loadFamilies]);

  const activeFamily = useMemo(
    () => families.find((family) => family._id === activeFamilyId),
    [families, activeFamilyId],
  );

  const memberIds = useMemo(() => {
    return new Set(
      families.flatMap((family) => family.productIds.map(productId)),
    );
  }, [families]);

  const searchProducts = async () => {
    if (!productSearch.trim()) {
      setSearchResults([]);
      return;
    }

    setSearchLoading(true);

    try {
      const result = await productsAdminApi.list({
        search: productSearch.trim(),
        page: 1,
        limit: 30,
      });

      setSearchResults(result.items);
    } catch (requestError) {
      window.alert(getErrorMessage(requestError));
    } finally {
      setSearchLoading(false);
    }
  };

  const toggleSelectedProduct = (product: Product) => {
    setSelectedProducts((current) =>
      current.some((item) => item._id === product._id)
        ? current.filter((item) => item._id !== product._id)
        : [...current, product],
    );
  };

  const resetEditor = () => {
    setFamilyName("");
    setEditingFamilyId("");
    setActiveFamilyId("");
    setProductSearch("");
    setSearchResults([]);
    setSelectedProducts([]);
  };

  const saveFamily = async () => {
    const name = familyName.trim();

    if (name.length < 2) {
      window.alert("Family name must contain at least 2 characters.");
      return;
    }

    if (!editingFamilyId && selectedProducts.length === 0) {
      window.alert("Select at least one product for this family.");
      return;
    }

    setSaving(true);

    try {
      if (editingFamilyId) {
        await productFamiliesAdminApi.rename(editingFamilyId, name);
      } else {
        await productFamiliesAdminApi.create({
          name,
          productIds: selectedProducts.map((product) => product._id),
        });
      }

      resetEditor();
      await loadFamilies();
    } catch (requestError) {
      window.alert(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const startRename = (family: ProductFamily) => {
    setEditingFamilyId(family._id);
    setFamilyName(family.name);
    setActiveFamilyId("");
    setSelectedProducts([]);
    setSearchResults([]);
  };

  const addSelectedProducts = async () => {
    if (!activeFamily || selectedProducts.length === 0) return;

    setSaving(true);

    try {
      await productFamiliesAdminApi.addProducts(
        activeFamily._id,
        selectedProducts.map((product) => product._id),
      );

      setSelectedProducts([]);
      setProductSearch("");
      setSearchResults([]);
      await loadFamilies();
    } catch (requestError) {
      window.alert(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const removeProduct = async (family: ProductFamily, product: Product) => {
    if (
      !window.confirm(
        `Remove "${product.name}" from "${family.name}"? The product itself will not be deleted.`,
      )
    ) {
      return;
    }

    setSaving(true);

    try {
      await productFamiliesAdminApi.removeProduct(
        family._id,
        product._id,
      );
      await loadFamilies();
    } catch (requestError) {
      window.alert(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const deleteFamily = async (family: ProductFamily) => {
    if (
      !window.confirm(
        `Delete family "${family.name}"? Its products will remain in your catalog.`,
      )
    ) {
      return;
    }

    setSaving(true);

    try {
      await productFamiliesAdminApi.delete(family._id);
      if (activeFamilyId === family._id) setActiveFamilyId("");
      await loadFamilies();
    } catch (requestError) {
      window.alert(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const openAddProducts = (family: ProductFamily) => {
    setActiveFamilyId(family._id);
    setEditingFamilyId("");
    setFamilyName("");
    setSelectedProducts([]);
    setProductSearch("");
    setSearchResults([]);
  };

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Catalog / Products
          </p>
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
            Product Families
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Group independent products together without merging their prices,
            stock or product pages.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetEditor();
            setEditingFamilyId("new");
          }}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Create family
        </button>
      </header>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {(editingFamilyId || activeFamily) && (
        <section className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                {editingFamilyId === "new"
                  ? "Create Product Family"
                  : editingFamilyId
                    ? "Rename Product Family"
                    : `Add products to ${activeFamily?.name}`}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {editingFamilyId === "new"
                  ? "Choose a name and select independent products."
                  : editingFamilyId
                    ? "Change the family name."
                    : "Search the catalog and select products to link."}
              </p>
            </div>
            <button
              type="button"
              onClick={resetEditor}
              className="rounded-lg p-2 hover:bg-muted"
              aria-label="Close editor"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {editingFamilyId !== "" && editingFamilyId !== "new" ? (
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                value={familyName}
                onChange={(event) => setFamilyName(event.target.value)}
                placeholder="Family name"
                className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2.5 text-sm"
              />
              <button
                type="button"
                onClick={() => void saveFamily()}
                disabled={saving}
                className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save name"}
              </button>
            </div>
          ) : (
            <>
              {editingFamilyId === "new" && (
                <input
                  value={familyName}
                  onChange={(event) => setFamilyName(event.target.value)}
                  placeholder="Family name (e.g. Classic T-Shirt)"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm"
                />
              )}

              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  value={productSearch}
                  onChange={(event) => setProductSearch(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") void searchProducts();
                  }}
                  placeholder="Search products by name or SKU..."
                  className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2.5 text-sm"
                />
                <button
                  type="button"
                  onClick={() => void searchProducts()}
                  disabled={searchLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-semibold hover:bg-muted disabled:opacity-50"
                >
                  {searchLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                  Search
                </button>
              </div>

              {searchResults.length > 0 && (
                <div className="max-h-72 overflow-y-auto rounded-xl border border-border">
                  {searchResults.map((product) => {
                    const alreadyLinked = memberIds.has(product._id);
                    const selected = selectedProducts.some(
                      (item) => item._id === product._id,
                    );

                    return (
                      <label
                        key={product._id}
                        className="flex cursor-pointer items-center gap-3 border-b border-border p-3 last:border-b-0 hover:bg-muted/50"
                      >
                        <input
                          type="checkbox"
                          checked={selected}
                          disabled={
                            alreadyLinked ||
                            (activeFamily?.productIds.some(
                              (item) => productId(item) === product._id,
                            ) ?? false)
                          }
                          onChange={() => toggleSelectedProduct(product)}
                        />
                        {product.primaryImage?.url ? (
                          <img
                            src={product.primaryImage.url}
                            alt={product.name}
                            className="h-11 w-11 rounded-lg border border-border object-cover"
                          />
                        ) : (
                          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-muted">
                            <Package className="h-5 w-5 text-muted-foreground" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {product.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            SKU: {product.sku || "—"} · Price:{" "}
                            {product.price ?? 0} {product.currency || "BDT"}
                          </p>
                        </div>
                        {alreadyLinked && (
                          <span className="text-xs text-muted-foreground">
                            Already linked
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
              )}

              {productSearch.trim() && !searchLoading && searchResults.length === 0 && (
                <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
                  No matching independent products found.
                </p>
              )}

              {selectedProducts.length > 0 && (
                <p className="text-sm text-muted-foreground">
                  {selectedProducts.length} product(s) selected
                </p>
              )}

              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={resetEditor}
                  className="rounded-lg border border-border px-4 py-2.5 text-sm font-semibold hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void (editingFamilyId === "new"
                      ? saveFamily()
                      : addSelectedProducts())
                  }
                  disabled={saving || selectedProducts.length === 0}
                  className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  {editingFamilyId === "new"
                    ? "Create family"
                    : "Add selected products"}
                </button>
              </div>
            </>
          )}
        </section>
      )}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Existing Families
            </h2>
            <p className="text-sm text-muted-foreground">
              {families.length} product family/families
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadFamilies()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
            Loading product families...
          </div>
        ) : families.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center">
            <Package className="mx-auto mb-3 h-9 w-9 text-muted-foreground" />
            <p className="font-semibold text-foreground">
              No product families yet
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Create a family and link independently created products.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {families.map((family) => (
              <article
                key={family._id}
                className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
              >
                <div className="flex items-start justify-between gap-3 border-b border-border p-4">
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold text-foreground">
                      {family.name}
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {family.productIds.length} linked product(s)
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openAddProducts(family)}
                      title="Add products"
                      className="rounded-lg p-2 hover:bg-muted"
                    >
                      <Link2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => startRename(family)}
                      title="Rename family"
                      className="rounded-lg p-2 hover:bg-muted"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteFamily(family)}
                      title="Delete family"
                      disabled={saving}
                      className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-border">
                  {family.productIds.map((product) => (
                    <div
                      key={product._id}
                      className="flex items-center gap-3 p-3"
                    >
                      {product.primaryImage?.url ? (
                        <img
                          src={product.primaryImage.url}
                          alt={product.name}
                          className="h-12 w-12 rounded-lg border border-border object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted">
                          <Package className="h-5 w-5 text-muted-foreground" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {product.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {product.sku || "No SKU"} · {product.price ?? 0}{" "}
                          {product.currency || "BDT"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void removeProduct(family, product)}
                        disabled={saving}
                        title="Remove from family"
                        className="rounded-lg p-2 text-muted-foreground hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  {family.productIds.length === 0 && (
                    <p className="p-5 text-center text-sm text-muted-foreground">
                      No products linked to this family.
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
