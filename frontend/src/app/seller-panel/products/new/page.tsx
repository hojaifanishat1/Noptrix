"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Loader2,
  PackagePlus,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

import { categoriesApi, type Category } from "@/services/api/categories.api";
import {
  sellerProductsApi,
  type SellerProductCreateInput,
  type SellerDeliveryMethodOption,
} from "@/services/api/seller-products.api";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/15 dark:border-slate-700 dark:bg-slate-900 dark:text-white";

const labelClass =
  "mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300";

export default function NewSellerProductPage() {
  const router = useRouter();

  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState("");

  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [price, setPrice] = useState("");
  const [type, setType] =
    useState<NonNullable<SellerProductCreateInput["type"]>>("SIMPLE");
  const [sku, setSku] = useState("");
  const [description, setDescription] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [trackInventory, setTrackInventory] = useState(true);
  const [stockQuantity, setStockQuantity] = useState("0");
  const [requiresShipping, setRequiresShipping] = useState(true);
  const [deliveryMethods, setDeliveryMethods] = useState<SellerDeliveryMethodOption[]>([]);
  const [deliveryMethodsLoading, setDeliveryMethodsLoading] = useState(true);
  const [requestedDeliveryMethodIds, setRequestedDeliveryMethodIds] = useState<string[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadCategories() {
      try {
        setCategoriesLoading(true);
        setCategoriesError("");

        const response = await categoriesApi.listActive();

        if (!response.success) {
          throw new Error(response.message || "Could not load categories.");
        }

        if (mounted) {
          setCategories(response.data ?? []);
        }
      } catch (err) {
        if (mounted) {
          setCategoriesError(
            err instanceof Error ? err.message : "Could not load categories.",
          );
        }
      } finally {
        if (mounted) setCategoriesLoading(false);
      }
    }

    void loadCategories();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    sellerProductsApi.deliveryMethodOptions()
      .then((methods) => {
        if (mounted) setDeliveryMethods(methods);
      })
      .catch((err: unknown) => {
        if (mounted) {
          setError(err instanceof Error ? err.message : "Delivery methods could not be loaded.");
        }
      })
      .finally(() => {
        if (mounted) setDeliveryMethodsLoading(false);
      });
    return () => { mounted = false; };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const numericPrice = Number(price);
    const numericStock = Number(stockQuantity);

    if (!name.trim() || name.trim().length < 2) {
      setError("Product name must contain at least 2 characters.");
      return;
    }

    if (!categoryId) {
      setError("Please select a category.");
      return;
    }

    if (!price.trim() || !Number.isFinite(numericPrice) || numericPrice < 0) {
      setError("Enter a valid product price.");
      return;
    }

    if (
      trackInventory &&
      (!Number.isInteger(numericStock) || numericStock < 0)
    ) {
      setError("Stock quantity must be a valid non-negative whole number.");
      return;
    }

    const payload: SellerProductCreateInput = {
      name: name.trim(),
      categoryId,
      price: numericPrice,
      type,
      requiresShipping: type === "DIGITAL" ? false : requiresShipping,
      requestedDeliveryMethodIds: type === "DIGITAL" ? [] : requestedDeliveryMethodIds,
      trackInventory,
      ...(sku.trim() ? { sku: sku.trim() } : {}),
      ...(description.trim() ? { description: description.trim() } : {}),
      ...(shortDescription.trim()
        ? { shortDescription: shortDescription.trim() }
        : {}),
      ...(trackInventory ? { stockQuantity: numericStock } : {}),
    };

    try {
      setSubmitting(true);
      await sellerProductsApi.create(payload);
      router.push("/seller-panel/products?created=1");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Product could not be submitted.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 pb-10">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/seller-panel/products"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="Back to products"
        >
          <ArrowLeft size={18} />
        </Link>

        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Add Product
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Add your product details and submit it for review.
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {categoriesError && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <div className="flex-1">
            <p>{categoriesError}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-2 font-semibold underline"
            >
              Reload categories
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950 sm:p-7">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
              <PackagePlus size={20} />
            </div>
            <div>
              <h2 className="font-semibold text-slate-900 dark:text-white">
                Basic information
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Product name, category and description
              </p>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className={labelClass} htmlFor="product-name">
                Product name <span className="text-red-500">*</span>
              </label>
              <input
                id="product-name"
                className={inputClass}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Enter product name"
                minLength={2}
                maxLength={180}
                required
              />
            </div>

            <div>
              <label className={labelClass} htmlFor="product-category">
                Category <span className="text-red-500">*</span>
              </label>
              <select
                id="product-category"
                className={inputClass}
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                disabled={categoriesLoading || categories.length === 0}
                required
              >
                <option value="">
                  {categoriesLoading
                    ? "Loading categories..."
                    : categories.length === 0
                      ? "No active categories available"
                      : "Select a category"}
                </option>
                {categories.map((category) => (
                  <option key={category._id} value={category._id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass} htmlFor="product-type">
                Product type
              </label>
              <select
                id="product-type"
                className={inputClass}
                value={type}
                onChange={(event) => {
                  const nextType =
                    event.target.value as NonNullable<
                      SellerProductCreateInput["type"]
                    >;
                  setType(nextType);
                  if (nextType === "DIGITAL") setRequiresShipping(false);
                }}
              >
                <option value="SIMPLE">Simple</option>
                <option value="VARIABLE">Variable</option>
                <option value="DIGITAL">Digital</option>
                <option value="SERVICE">Service</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className={labelClass} htmlFor="short-description">
                Short description
              </label>
              <input
                id="short-description"
                className={inputClass}
                value={shortDescription}
                onChange={(event) => setShortDescription(event.target.value)}
                placeholder="A short summary of your product"
                maxLength={500}
              />
            </div>

            <div className="sm:col-span-2">
              <label className={labelClass} htmlFor="description">
                Full description
              </label>
              <textarea
                id="description"
                className={`${inputClass} min-h-32 resize-y`}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Describe your product..."
                maxLength={30000}
              />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950 sm:p-7">
          <h2 className="mb-1 font-semibold text-slate-900 dark:text-white">
            Pricing and inventory
          </h2>
          <p className="mb-6 text-xs text-slate-500 dark:text-slate-400">
            Set your selling price and available stock.
          </p>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="product-price">
                Price <span className="text-red-500">*</span>
              </label>
              <input
                id="product-price"
                className={inputClass}
                type="number"
                min="0"
                step="0.01"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                placeholder="0.00"
                required
              />
            </div>

            <div>
              <label className={labelClass} htmlFor="product-sku">
                SKU
              </label>
              <input
                id="product-sku"
                className={inputClass}
                value={sku}
                onChange={(event) => setSku(event.target.value)}
                placeholder="e.g. PROD-001"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                <input
                  type="checkbox"
                  checked={trackInventory}
                  onChange={(event) => setTrackInventory(event.target.checked)}
                  className="h-4 w-4 accent-violet-600"
                />
                <span>
                  <span className="block text-sm font-medium text-slate-900 dark:text-white">
                    Track inventory
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Keep track of available product quantity.
                  </span>
                </span>
              </label>
            </div>

            {trackInventory && (
              <div>
                <label className={labelClass} htmlFor="stock-quantity">
                  Stock quantity
                </label>
                <input
                  id="stock-quantity"
                  className={inputClass}
                  type="number"
                  min="0"
                  step="1"
                  value={stockQuantity}
                  onChange={(event) => setStockQuantity(event.target.value)}
                />
              </div>
            )}

            {type !== "DIGITAL" && (
              <div className="sm:col-span-2">
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                  <input
                    type="checkbox"
                    checked={requiresShipping}
                    onChange={(event) =>
                      setRequiresShipping(event.target.checked)
                    }
                    className="h-4 w-4 accent-violet-600"
                  />
                  <span>
                    <span className="block text-sm font-medium text-slate-900 dark:text-white">
                      This product requires shipping
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Turn off for products that do not need physical delivery.
                    </span>
                  </span>
                </label>
              </div>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950 sm:p-7">
          <h2 className="font-semibold text-slate-900 dark:text-white">Minutes Delivery options</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Select active delivery methods to request Admin approval. They will not become available until approved.
          </p>
          {type === "DIGITAL" ? (
            <p className="mt-4 text-sm text-slate-500">Digital products cannot request physical delivery.</p>
          ) : deliveryMethodsLoading ? (
            <p className="mt-4 text-sm text-slate-500">Loading active delivery methods...</p>
          ) : deliveryMethods.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No active delivery methods are currently available.</p>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {deliveryMethods.map((method) => (
                <label key={method._id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                  <input
                    type="checkbox"
                    checked={requestedDeliveryMethodIds.includes(method._id)}
                    onChange={(event) => setRequestedDeliveryMethodIds((current) =>
                      event.target.checked
                        ? [...current, method._id]
                        : current.filter((id) => id !== method._id)
                    )}
                    className="mt-1 h-4 w-4 accent-violet-600"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-slate-900 dark:text-white">{method.name} ({method.code})</span>
                    <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
                      Estimated {method.estimatedMinMinutes}–{method.estimatedMaxMinutes} minutes
                    </span>
                    {method.description && <span className="mt-1 block text-xs text-slate-500">{method.description}</span>}
                  </span>
                </label>
              ))}
            </div>
          )}
        </section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link
            href="/seller-panel/products"
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={
              submitting ||
              categoriesLoading ||
              categories.length === 0 ||
              !categoryId
            }
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                <CheckCircle2 size={17} />
                Submit for review
              </>
            )}
          </button>
        </div>

        <p className="text-center text-xs text-slate-500 dark:text-slate-400">
          Your product will be submitted for admin review before it becomes
          available in the store.
        </p>
      </form>
    </div>
  );
}
