"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Save,
} from "lucide-react";

import { categoriesApi, type Category } from "@/services/api/categories.api";
import {
  sellerProductsApi,
  type SellerProduct,
  type SellerProductSubmission,
  type SellerProductUpdateInput,
  type SellerDeliveryMethodOption,
} from "@/services/api/seller-products.api";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/15 dark:border-slate-700 dark:bg-slate-900 dark:text-white";

const labelClass =
  "mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300";

function getCategoryId(
  value: SellerProduct["categoryId"],
): string {
  if (typeof value === "string") return value;
  return value?._id ?? "";
}

export default function EditSellerProductPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const productId = params.id;

  const [product, setProduct] = useState<SellerProduct | null>(null);
  const [submission, setSubmission] =
    useState<SellerProductSubmission | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);

  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [price, setPrice] = useState("");
  const [type, setType] =
    useState<NonNullable<SellerProductUpdateInput["type"]>>("SIMPLE");
  const [sku, setSku] = useState("");
  const [description, setDescription] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [trackInventory, setTrackInventory] = useState(true);
  const [stockQuantity, setStockQuantity] = useState("0");
  const [requiresShipping, setRequiresShipping] = useState(true);
  const [deliveryMethods, setDeliveryMethods] = useState<SellerDeliveryMethodOption[]>([]);
  const [deliveryMethodsLoading, setDeliveryMethodsLoading] = useState(true);
  const [requestedDeliveryMethodIds, setRequestedDeliveryMethodIds] = useState<string[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadProduct = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [result, categoryResult] = await Promise.all([
        sellerProductsApi.getById(productId),
        categoriesApi.listActive(),
      ]);

      const current = result.product;
      const existingRequests = result.submission?.deliveryMethodRequests ?? [];
      setRequestedDeliveryMethodIds(
        existingRequests
          .filter((request) => request.status === "PENDING" || request.status === "APPROVED")
          .map((request) => typeof request.methodId === "string" ? request.methodId : request.methodId._id),
      );

      setProduct(current);
      setSubmission(result.submission);
      setCategories(categoryResult.data ?? []);

      setName(current.name ?? "");
      setCategoryId(getCategoryId(current.categoryId));
      setPrice(String(current.price ?? ""));
      setType(current.type ?? "SIMPLE");
      setSku(current.sku ?? "");
      setDescription(current.description ?? "");
      setShortDescription(current.shortDescription ?? "");
      setTrackInventory(current.trackInventory ?? true);
      setStockQuantity(String(current.stockQuantity ?? 0));
      setRequiresShipping(current.requiresShipping ?? true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Product could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    void loadProduct();
  }, [loadProduct]);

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

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
    shouldResubmit: boolean,
  ) {
    event.preventDefault();
    setError("");
    setNotice("");

    const numericPrice = Number(price);
    const numericStock = Number(stockQuantity);

    if (name.trim().length < 2) {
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

    if (shouldResubmit && submission?.status !== "REJECTED") {
      setError("Only rejected products can be resubmitted.");
      return;
    }

    const payload: SellerProductUpdateInput = {
      name: name.trim(),
      categoryId,
      price: numericPrice,
      type,
      description,
      shortDescription,
      trackInventory,
      requiresShipping: type === "DIGITAL" ? false : requiresShipping,
      requestedDeliveryMethodIds: type === "DIGITAL" ? [] : requestedDeliveryMethodIds,
      ...(sku.trim() ? { sku: sku.trim() } : {}),
      ...(trackInventory ? { stockQuantity: numericStock } : {}),
    };

    try {
      setSaving(true);

      const updated = await sellerProductsApi.update(productId, payload);
      setProduct(updated.product);
      setSubmission(updated.submission);

      if (shouldResubmit) {
        const result = await sellerProductsApi.resubmit(productId);
        setProduct(result.product);
        setSubmission(result.submission);
        setNotice("Product updated and resubmitted for admin review.");
      } else {
        setNotice("Product changes saved successfully.");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Product could not be saved.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center text-slate-500">
        <Loader2 className="mr-2 animate-spin" size={20} />
        Loading product...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-red-200 bg-red-50 p-6 dark:border-red-900 dark:bg-red-950/30">
        <p className="font-semibold text-red-700 dark:text-red-300">
          Product could not be opened.
        </p>
        <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>
        <Link
          href="/seller-panel/products"
          className="mt-4 inline-flex text-sm font-semibold text-violet-700 dark:text-violet-300"
        >
          Back to products
        </Link>
      </div>
    );
  }

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 pb-10">
      <div className="flex items-center gap-3">
        <Link
          href="/seller-panel/products"
          aria-label="Back to products"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
        >
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Edit Product
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Update {product.name}
          </p>
        </div>
      </div>

      {submission?.status && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm dark:border-slate-800 dark:bg-slate-950">
          <span className="text-slate-500 dark:text-slate-400">
            Review status:{" "}
          </span>
          <strong className="text-slate-900 dark:text-white">
            {submission.status}
          </strong>
          {submission.status === "REJECTED" &&
            submission.rejectionReason && (
              <p className="mt-2 text-red-600 dark:text-red-400">
                Reason: {submission.rejectionReason}
              </p>
            )}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
        >
          <AlertCircle size={18} className="shrink-0" />
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="flex gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"
        >
          <CheckCircle2 size={18} className="shrink-0" />
          {notice}
        </div>
      )}

      <form
        onSubmit={(event) => handleSubmit(event, false)}
        className="space-y-6"
      >
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950 sm:p-7">
          <h2 className="font-semibold text-slate-900 dark:text-white">
            Basic information
          </h2>

          <div>
            <label className={labelClass} htmlFor="edit-name">
              Product name *
            </label>
            <input
              id="edit-name"
              className={inputClass}
              value={name}
              onChange={(event) => setName(event.target.value)}
              minLength={2}
              maxLength={180}
              required
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="edit-category">
                Category *
              </label>
              <select
                id="edit-category"
                className={inputClass}
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                required
              >
                <option value="">Select category</option>
                {categories.map((category) => (
                  <option key={category._id} value={category._id}>
                    {category.name}
                  </option>
                ))}
                {categoryId &&
                  !categories.some((item) => item._id === categoryId) && (
                    <option value={categoryId}>Current category</option>
                  )}
              </select>
            </div>

            <div>
              <label className={labelClass} htmlFor="edit-type">
                Product type
              </label>
              <select
                id="edit-type"
                className={inputClass}
                value={type}
                onChange={(event) => {
                  const nextType = event.target.value as typeof type;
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
          </div>

          <div>
            <label className={labelClass} htmlFor="edit-short-description">
              Short description
            </label>
            <input
              id="edit-short-description"
              className={inputClass}
              value={shortDescription}
              onChange={(event) => setShortDescription(event.target.value)}
              maxLength={500}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="edit-description">
              Description
            </label>
            <textarea
              id="edit-description"
              className={`${inputClass} min-h-32 resize-y`}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={30000}
            />
          </div>
        </section>

        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950 sm:p-7">
          <h2 className="font-semibold text-slate-900 dark:text-white">
            Pricing and inventory
          </h2>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="edit-price">
                Price *
              </label>
              <input
                id="edit-price"
                className={inputClass}
                type="number"
                min="0"
                step="0.01"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                required
              />
            </div>

            <div>
              <label className={labelClass} htmlFor="edit-sku">
                SKU
              </label>
              <input
                id="edit-sku"
                className={inputClass}
                value={sku}
                onChange={(event) => setSku(event.target.value)}
                maxLength={100}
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
                <span className="text-sm font-medium text-slate-900 dark:text-white">
                  Track inventory
                </span>
              </label>
            </div>

            {trackInventory && (
              <div>
                <label className={labelClass} htmlFor="edit-stock">
                  Stock quantity
                </label>
                <input
                  id="edit-stock"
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
                  <span className="text-sm font-medium text-slate-900 dark:text-white">
                    This product requires shipping
                  </span>
                </label>
              </div>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950 sm:p-7">
          <h2 className="font-semibold text-slate-900 dark:text-white">Minutes Delivery options</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            New selections require Admin approval. Previously approved or pending requests cannot be removed here.
          </p>
          {type === "DIGITAL" ? (
            <p className="mt-4 text-sm text-slate-500">Digital products cannot request physical delivery.</p>
          ) : deliveryMethodsLoading ? (
            <p className="mt-4 text-sm text-slate-500">Loading active delivery methods...</p>
          ) : deliveryMethods.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No active delivery methods are currently available.</p>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {deliveryMethods.map((method) => {
                const existing = submission?.deliveryMethodRequests?.find((request) =>
                  (typeof request.methodId === "string" ? request.methodId : request.methodId._id) === method._id
                );
                const locked = existing?.status === "PENDING" || existing?.status === "APPROVED";
                return (
                  <label key={method._id} className="flex items-start gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                    <input
                      type="checkbox"
                      checked={requestedDeliveryMethodIds.includes(method._id)}
                      disabled={locked}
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
                        {existing ? ` · ${existing.status}` : ""}
                      </span>
                      {existing?.status === "REJECTED" && existing.rejectionReason && (
                        <span className="mt-1 block text-xs text-red-600">Rejected: {existing.rejectionReason}</span>
                      )}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link
            href="/seller-panel/products"
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
          >
            Back to products
          </Link>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Save size={17} />
            )}
            Save changes
          </button>
        </div>
      </form>

      {submission?.status === "REJECTED" && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900/60 dark:bg-amber-950/20">
          <h2 className="font-semibold text-amber-900 dark:text-amber-200">
            Resubmit for review
          </h2>
          <p className="mt-1 text-sm text-amber-800 dark:text-amber-300">
            After saving your corrections, submit this rejected product again
            for admin review.
          </p>
          <button
            type="button"
            disabled={saving}
            onClick={(event) => {
              const form = event.currentTarget.closest("main")?.querySelector("form");
              if (form) {
                form.requestSubmit();
                setNotice(
                  "Save your changes first, then use the resubmit action again.",
                );
              }
            }}
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-amber-300 px-5 py-3 text-sm font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:text-amber-200 dark:hover:bg-amber-900/30"
          >
            Save changes first
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={async () => {
              setError("");
              setNotice("");

              const numericPrice = Number(price);
              const numericStock = Number(stockQuantity);

              if (
                name.trim().length < 2 ||
                !categoryId ||
                !price.trim() ||
                !Number.isFinite(numericPrice) ||
                numericPrice < 0 ||
                (trackInventory &&
                  (!Number.isInteger(numericStock) || numericStock < 0))
              ) {
                setError("Please correct the product fields before resubmitting.");
                return;
              }

              const payload: SellerProductUpdateInput = {
                name: name.trim(),
                categoryId,
                price: numericPrice,
                type,
                description,
                shortDescription,
                trackInventory,
                requiresShipping: type === "DIGITAL" ? false : requiresShipping,
                ...(sku.trim() ? { sku: sku.trim() } : {}),
                ...(trackInventory ? { stockQuantity: numericStock } : {}),
              };

              try {
                setSaving(true);
                await sellerProductsApi.update(productId, payload);
                const result = await sellerProductsApi.resubmit(productId);
                setProduct(result.product);
                setSubmission(result.submission);
                setNotice("Product successfully resubmitted for admin review.");
              } catch (err) {
                setError(
                  err instanceof Error
                    ? err.message
                    : "Product could not be resubmitted.",
                );
              } finally {
                setSaving(false);
              }
            }}
            className="mt-4 ml-2 inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-3 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <CheckCircle2 size={17} />
            )}
            Save &amp; resubmit
          </button>
        </section>
      )}
    </main>
  );
}
