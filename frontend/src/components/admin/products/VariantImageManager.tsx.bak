"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ImagePlus,
  Loader2,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";

import { productImagesAdminApi } from "@/services/api/product-images-admin.api";
import type { ProductImage } from "@/features/product-images/image.types";

interface Props {
  productId: string;
  variantId: string;
  variantTitle: string;
  onClose: () => void;
}

export default function VariantImageManager({
  productId,
  variantId,
  variantTitle,
  onClose,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [images, setImages] = useState<ProductImage[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [primaryIndex, setPrimaryIndex] = useState(0);
  const [alt, setAlt] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [actionId, setActionId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadImages = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await productImagesAdminApi.getAll(
        productId,
        1,
        20,
        variantId,
      );
      setImages(result.items);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load variant images.",
      );
    } finally {
      setLoading(false);
    }
  }, [productId, variantId]);

  useEffect(() => {
    void loadImages();
  }, [loadImages]);

  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);

  const handleFiles = (selected: FileList | null) => {
    if (!selected) return;

    const incoming = Array.from(selected);
    const combined = [...files, ...incoming];

    if (combined.length > 20) {
      setError("You can select a maximum of 20 images at a time.");
      return;
    }

    const invalid = incoming.find(
      (file) =>
        !file.type.startsWith("image/") ||
        file.size > 10 * 1024 * 1024,
    );

    if (invalid) {
      setError("Only image files up to 10 MB are accepted.");
      return;
    }

    setError("");
    setFiles(combined);
  };

  const uploadImages = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (!files.length) return;

    setUploading(true);
    setError("");
    setNotice("");

    try {
      await productImagesAdminApi.upload(productId, {
        files,
        variantId,
        alt: alt.trim(),
        primaryIndex,
      });

      setFiles([]);
      setAlt("");
      setPrimaryIndex(0);
      setNotice("Variant images uploaded successfully.");
      await loadImages();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Image upload failed.",
      );
    } finally {
      setUploading(false);
    }
  };

  const setPrimary = async (image: ProductImage) => {
    setActionId(image._id);
    setError("");

    try {
      await productImagesAdminApi.update(productId, image._id, {
        isPrimary: true,
      });
      await loadImages();
      setNotice("Primary image updated.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update primary image.",
      );
    } finally {
      setActionId("");
    }
  };

  const deleteImage = async (image: ProductImage) => {
    if (!window.confirm("Delete this variant image?")) return;

    setActionId(image._id);
    setError("");

    try {
      await productImagesAdminApi.delete(productId, image._id);
      await loadImages();
      setNotice("Image deleted.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete image.",
      );
    } finally {
      setActionId("");
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-3 sm:p-6">
      <section className="my-4 max-h-[95vh] w-full max-w-5xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Variant images
            </h2>
            <p className="mt-1 text-sm text-slate-500">{variantTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="space-y-5 p-5">
          {error && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {notice && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
              {notice}
            </div>
          )}

          <form onSubmit={uploadImages} className="space-y-4 rounded-xl border border-slate-200 p-4">
            <div>
              <h3 className="font-semibold text-slate-900">Upload images</h3>
              <p className="mt-1 text-xs text-slate-500">
                Maximum 20 images, 10 MB per image.
              </p>
            </div>

            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="flex min-h-28 w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-5 text-sm font-semibold text-slate-600 hover:border-blue-400 hover:bg-blue-50"
            >
              <ImagePlus className="mb-2 h-7 w-7" />
              Select variant images
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(event) => {
                handleFiles(event.target.files);
                event.target.value = "";
              }}
            />

            {files.length > 0 && (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {files.map((file, index) => (
                    <div key={`${file.name}-${file.size}-${index}`} className="overflow-hidden rounded-lg border border-slate-200">
                      <div className="relative aspect-square">
                        <img src={previews[index]} alt={file.name} className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => {
                            setFiles((current) => current.filter((_, i) => i !== index));
                            if (primaryIndex === index) setPrimaryIndex(0);
                            else if (primaryIndex > index) setPrimaryIndex((current) => current - 1);
                          }}
                          className="absolute right-2 top-2 rounded-full bg-black/70 p-1.5 text-white"
                          aria-label="Remove selected image"
                        >
                          <X className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPrimaryIndex(index)}
                          className={`absolute bottom-2 left-2 rounded-full px-2 py-1 text-xs font-bold ${
                            primaryIndex === index
                              ? "bg-amber-400 text-amber-950"
                              : "bg-black/70 text-white"
                          }`}
                        >
                          {primaryIndex === index ? "Primary" : "Set primary"}
                        </button>
                      </div>
                      <p className="truncate p-2 text-xs">{file.name}</p>
                    </div>
                  ))}
                </div>

                <label className="block text-sm font-medium text-slate-700">
                  Alt text
                  <input
                    value={alt}
                    maxLength={250}
                    onChange={(event) => setAlt(event.target.value)}
                    placeholder="Describe these variant images"
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3"
                  />
                </label>

                <button
                  type="submit"
                  disabled={uploading}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  {uploading ? "Uploading..." : `Upload ${files.length} image(s)`}
                </button>
              </>
            )}
          </form>

          <section>
            <h3 className="mb-3 font-semibold text-slate-900">Variant gallery</h3>

            {loading ? (
              <div className="py-10 text-center text-sm text-slate-500">Loading images...</div>
            ) : images.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 py-10 text-center">
                <ImagePlus className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-2 text-sm text-slate-500">No images uploaded for this variant.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                {images.map((image) => (
                  <article key={image._id} className="overflow-hidden rounded-xl border border-slate-200">
                    <div className="relative aspect-square bg-slate-100">
                      <img src={image.url} alt={image.alt || variantTitle} className="h-full w-full object-cover" />
                      {image.isPrimary && (
                        <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-1 text-xs font-bold text-amber-950">
                          <Star className="h-3 w-3 fill-current" />
                          Primary
                        </span>
                      )}
                    </div>
                    <div className="space-y-2 p-3">
                      <p className="truncate text-xs text-slate-500">{image.alt || "No alt text"}</p>
                      <div className="flex flex-wrap gap-3">
                        {!image.isPrimary && (
                          <button
                            type="button"
                            disabled={actionId === image._id}
                            onClick={() => void setPrimary(image)}
                            className="text-xs font-semibold text-amber-700 hover:underline disabled:opacity-50"
                          >
                            Set primary
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={actionId === image._id}
                          onClick={() => void deleteImage(image)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </section>
    </div>
  );
}
