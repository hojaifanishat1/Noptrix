"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Image as ImageIcon,
  Loader2,
  Save,
  Search,
} from "lucide-react";

import { collectionsAdminApi } from "@/services/api/collections-admin.api";
import type {
  CollectionInput,
  CollectionStatus,
  ProductOption,
} from "@/features/collections/collection.types";

const initialForm: CollectionInput = {
  name: "",
  slug: "",
  description: "",
  image: "",
  products: [],
  status: "ACTIVE",
  isFeatured: false,
  sortOrder: 0,
  seoTitle: "",
  seoDescription: "",
};

function getErrorMessage(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error
  ) {
    const response = (error as {
      response?: { data?: { message?: string } };
    }).response;

    return response?.data?.message ?? "Something went wrong.";
  }

  return error instanceof Error ? error.message : "Something went wrong.";
}

interface Props {
  mode: "create" | "edit";
  collectionId?: string;
}

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-gray-700 dark:bg-gray-800 dark:text-white";

export default function CollectionFormPage({
  mode,
  collectionId,
}: Props) {
  const router = useRouter();
  const isEdit = mode === "edit";

  const [form, setForm] = useState<CollectionInput>(initialForm);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [productSearch, setProductSearch] = useState("");
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function updateForm<K extends keyof CollectionInput>(
    key: K,
    value: CollectionInput[K],
  ) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const productOptions = await collectionsAdminApi.getProducts();
        if (active) setProducts(productOptions);

        if (isEdit && collectionId) {
          const collection =
            await collectionsAdminApi.getById(collectionId);

          if (!active) return;

          setForm({
            name: collection.name,
            slug: collection.slug,
            description: collection.description ?? "",
            image: collection.image ?? "",
            products: collection.products.map((item) => item._id),
            status: collection.status,
            isFeatured: collection.isFeatured,
            sortOrder: collection.sortOrder,
            seoTitle: collection.seoTitle ?? "",
            seoDescription: collection.seoDescription ?? "",
          });
        }
      } catch (loadError) {
        if (active) setError(getErrorMessage(loadError));
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [isEdit, collectionId]);

  const visibleProducts = products.filter((product) =>
    product.name.toLowerCase().includes(productSearch.trim().toLowerCase()),
  );

  function toggleProduct(productId: string) {
    const current = form.products ?? [];
    updateForm(
      "products",
      current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId],
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (form.name.trim().length < 2) {
      setError("Collection name must contain at least 2 characters.");
      return;
    }

    const sortOrder = Number(form.sortOrder ?? 0);

    if (!Number.isFinite(sortOrder) || sortOrder < 0) {
      setError("Please enter a valid sort order.");
      return;
    }

    setSaving(true);

    try {
      const payload: CollectionInput = {
        ...form,
        name: form.name.trim(),
        slug: form.slug?.trim() || undefined,
        description: form.description?.trim() || undefined,
        image: form.image?.trim() || undefined,
        seoTitle: form.seoTitle?.trim() || undefined,
        seoDescription: form.seoDescription?.trim() || undefined,
        products: form.products ?? [],
        sortOrder,
      };

      if (isEdit && collectionId) {
        await collectionsAdminApi.update(collectionId, payload);
      } else {
        await collectionsAdminApi.create(payload);
      }

      router.push("/admin/collections");
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="animate-spin" size={20} />
        Loading collection...
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 p-4 pb-28 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => router.push("/admin/collections")}
            className="mb-3 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft size={16} />
            Back to Collections
          </button>

          <h1 className="text-2xl font-bold text-foreground">
            {isEdit ? "Edit Collection" : "Create Collection"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isEdit
              ? "Update collection details, products and SEO."
              : "Create and organize a storefront collection."}
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-semibold text-foreground">Basic Information</h2>
          <p className="mb-5 mt-1 text-sm text-muted-foreground">
            Add the collection name and storefront description.
          </p>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1.5">
              <span className="text-sm font-medium">Collection Name *</span>
              <input
                required
                minLength={2}
                maxLength={120}
                className={inputClass}
                value={form.name}
                onChange={(event) => updateForm("name", event.target.value)}
                placeholder="Summer Collection"
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-sm font-medium">Slug</span>
              <input
                maxLength={160}
                className={inputClass}
                value={form.slug ?? ""}
                onChange={(event) => updateForm("slug", event.target.value)}
                placeholder="summer-collection"
              />
            </label>
          </div>

          <label className="mt-4 block space-y-1.5">
            <span className="text-sm font-medium">Description</span>
            <textarea
              rows={4}
              maxLength={5000}
              className={inputClass}
              value={form.description ?? ""}
              onChange={(event) =>
                updateForm("description", event.target.value)
              }
              placeholder="Describe this collection..."
            />
          </label>
        </section>

        <section className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-semibold text-foreground">Collection Image</h2>
          <p className="mb-4 mt-1 text-sm text-muted-foreground">
            Provide an image URL for the storefront collection.
          </p>

          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Image URL</span>
            <input
              type="url"
              className={inputClass}
              value={form.image ?? ""}
              onChange={(event) => updateForm("image", event.target.value)}
              placeholder="https://example.com/collection.jpg"
            />
          </label>

          {form.image?.trim() ? (
            <img
              src={form.image}
              alt="Collection preview"
              className="mt-4 h-44 w-full rounded-lg border border-border object-cover sm:w-72"
            />
          ) : (
            <div className="mt-4 flex h-36 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-border text-sm text-muted-foreground sm:w-72">
              <ImageIcon size={20} />
              Image preview
            </div>
          )}
        </section>

        <section className="rounded-xl border border-border bg-card p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold text-foreground">Products</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Select products to include in this collection.
              </p>
            </div>
            <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">
              {(form.products ?? []).length} selected
            </span>
          </div>

          <div className="relative mt-4">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <input
              className={inputClass + " pl-10"}
              value={productSearch}
              onChange={(event) => setProductSearch(event.target.value)}
              placeholder="Search products..."
            />
          </div>

          <div className="mt-3 max-h-80 space-y-1 overflow-y-auto rounded-lg border border-border p-2">
            {visibleProducts.map((product) => (
              <label
                key={product._id}
                className="flex cursor-pointer items-center gap-3 rounded-lg p-3 hover:bg-muted"
              >
                <input
                  type="checkbox"
                  checked={(form.products ?? []).includes(product._id)}
                  onChange={() => toggleProduct(product._id)}
                  className="h-4 w-4 accent-blue-600"
                />
                <span className="text-sm text-foreground">
                  {product.name}
                </span>
              </label>
            ))}

            {visibleProducts.length === 0 && (
              <p className="p-5 text-center text-sm text-muted-foreground">
                No matching products found.
              </p>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-semibold text-foreground">Organization</h2>
          <p className="mb-5 mt-1 text-sm text-muted-foreground">
            Control collection visibility and ordering.
          </p>

          <div className="grid gap-4 md:grid-cols-3">
            <label className="space-y-1.5">
              <span className="text-sm font-medium">Status</span>
              <select
                className={inputClass}
                value={form.status}
                onChange={(event) =>
                  updateForm("status", event.target.value as CollectionStatus)
                }
              >
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-sm font-medium">Sort Order</span>
              <input
                type="number"
                min={0}
                max={100000}
                className={inputClass}
                value={form.sortOrder ?? 0}
                onChange={(event) =>
                  updateForm("sortOrder", Number(event.target.value))
                }
              />
            </label>

            <label className="flex items-center gap-2 self-end pb-3">
              <input
                type="checkbox"
                checked={Boolean(form.isFeatured)}
                onChange={(event) =>
                  updateForm("isFeatured", event.target.checked)
                }
                className="h-4 w-4 accent-blue-600"
              />
              <span className="text-sm font-medium">Featured Collection</span>
            </label>
          </div>
        </section>

        <section className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-semibold text-foreground">SEO Settings</h2>
          <p className="mb-5 mt-1 text-sm text-muted-foreground">
            Optimize how this collection appears in search results.
          </p>

          <label className="block space-y-1.5">
            <span className="text-sm font-medium">SEO Title</span>
            <input
              maxLength={160}
              className={inputClass}
              value={form.seoTitle ?? ""}
              onChange={(event) => updateForm("seoTitle", event.target.value)}
              placeholder="Collection SEO title"
            />
          </label>

          <label className="mt-4 block space-y-1.5">
            <span className="text-sm font-medium">SEO Description</span>
            <textarea
              rows={3}
              maxLength={320}
              className={inputClass}
              value={form.seoDescription ?? ""}
              onChange={(event) =>
                updateForm("seoDescription", event.target.value)
              }
              placeholder="Short search engine description..."
            />
          </label>
        </section>

        <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-border bg-background/95 px-4 py-3 backdrop-blur md:left-[var(--admin-sidebar-width,0px)]">
          <div className="mx-auto flex max-w-6xl justify-end gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => router.push("/admin/collections")}
              className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Save size={17} />
              )}
              {isEdit ? "Save Changes" : "Create Collection"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
