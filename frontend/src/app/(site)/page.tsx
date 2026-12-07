"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import SwitchHeader, {
  type StoreMode,
} from "@/components/navigation/SwitchHeader";

import apiClient from "@/services/api/client";
import { productsApi } from "@/services/api/products.api";
import { categoriesApi, type Category } from "@/services/api/categories.api";

import type { Product } from "@/features/products/product.types";
import type { ApiResponse } from "@/types/api";

type Banner = {
  _id: string;
  title: string;
  imageUrl: string;
  mobileImageUrl?: string;
  altText?: string;
  targetUrl?: string;
  placement: string;
  sortOrder: number;
};

type Promotion = {
  _id: string;
  title: string;
  slug: string;
  description?: string;
  type: "PERCENTAGE" | "FIXED_AMOUNT";
  value: number;
  currency: string;
  minOrderAmount: number;
  startsAt: string;
  endsAt: string;
};

type FlashSale = {
  _id: string;
  name: string;
  description?: string;
  startsAt: string;
  endsAt: string;
  products: {
    productId: string;
    salePrice: number;
    quantityLimit?: number | null;
    soldQuantity: number;
  }[];
};

function money(value: number, currency = "SAR") {
  try {
    return new Intl.NumberFormat("en-SA", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${value} ${currency}`;
  }
}

function ProductCard({ product }: { product: Product }) {
  const image = product.primaryImage?.url;
  const currency = product.currency || "SAR";

  return (
    <Link
      href={`/products/${product.slug}`}
      className="home-product-card"
    >
      <div className="home-product-image">
        {image ? (
          <img
            src={image}
            alt={product.primaryImage?.alt || product.name}
            loading="lazy"
          />
        ) : (
          <span className="home-image-placeholder">NOPTRIX</span>
        )}

        {product.compareAtPrice !== undefined &&
          product.compareAtPrice > product.price && (
            <span className="home-sale-badge">SALE</span>
          )}
      </div>

      <div className="home-product-info">
        <h3>{product.name}</h3>

        <div className="home-product-prices">
          <strong>{money(product.price, currency)}</strong>

          {product.compareAtPrice !== undefined &&
            product.compareAtPrice > product.price && (
              <del>{money(product.compareAtPrice, currency)}</del>
            )}
        </div>
      </div>
    </Link>
  );
}

export default function HomePage() {
  const [channel, setChannel] = useState<StoreMode>("NOPTRIX");

  const [banners, setBanners] = useState<Banner[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [flashSales, setFlashSales] = useState<FlashSale[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  const [contentLoading, setContentLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(true);

  const loadProducts = useCallback(async () => {
    setProductsLoading(true);

    try {
      const result = await productsApi.listPublic({
        channel,
        page: 1,
        limit: 12,
        sortBy: "createdAt",
        sortOrder: "desc",
      });

      setProducts(result.items ?? []);
    } catch (error) {
      console.error("[Homepage] Products could not be loaded:", error);
      setProducts([]);
    } finally {
      setProductsLoading(false);
    }
  }, [channel]);

  useEffect(() => {
    let mounted = true;

    async function loadHomepageContent() {
      setContentLoading(true);

      const results = await Promise.allSettled([
        apiClient.get<ApiResponse<Banner[]>>(
          "/marketing/banners/public",
        ),
        categoriesApi.listActive(),
        apiClient.get<ApiResponse<Promotion[]>>(
          "/promotions/public",
        ),
        apiClient.get<ApiResponse<FlashSale[]>>(
          "/flash-sales/active",
        ),
      ]);

      if (!mounted) return;

      const [bannerResult, categoryResult, promotionResult, flashResult] =
        results;

      if (bannerResult.status === "fulfilled") {
        const items = bannerResult.value.data.data ?? [];

        setBanners(
          items
            .filter((item) => item.placement === "homepage")
            .sort((a, b) => a.sortOrder - b.sortOrder),
        );
      } else {
        setBanners([]);
        console.error("[Homepage] Banners could not be loaded.");
      }

      if (categoryResult.status === "fulfilled") {
        setCategories(categoryResult.value.data ?? []);
      } else {
        setCategories([]);
        console.error("[Homepage] Categories could not be loaded.");
      }

      if (promotionResult.status === "fulfilled") {
        setPromotions(promotionResult.value.data.data ?? []);
      } else {
        setPromotions([]);
        console.error("[Homepage] Promotions could not be loaded.");
      }

      if (flashResult.status === "fulfilled") {
        setFlashSales(flashResult.value.data.data ?? []);
      } else {
        setFlashSales([]);
        console.error("[Homepage] Flash sales could not be loaded.");
      }

      setContentLoading(false);
    }

    void loadHomepageContent();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  return (
    <main className="noptrix-home">
      <style jsx global>{`
        .noptrix-home {
          min-height: 100vh;
          padding-bottom: 86px;
          color: var(--foreground);
          background: var(--background);
        }

        .home-section {
          width: 100%;
          max-width: 1440px;
          margin: 0 auto;
          padding: 28px 20px;
        }

        .home-section-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 18px;
        }

        .home-section-heading h2 {
          margin: 0;
          font-size: clamp(19px, 3vw, 25px);
          font-weight: 850;
          letter-spacing: -.035em;
        }

        .home-section-heading a {
          color: var(--primary);
          font-size: 13px;
          font-weight: 750;
          text-decoration: none;
        }

        .home-banner-list {
          display: grid;
          grid-template-columns: 1fr;
          gap: 14px;
        }

        .home-banner {
          position: relative;
          display: block;
          min-height: 180px;
          overflow: hidden;
          border-radius: 20px;
          background: var(--muted);
          color: white;
        }

        .home-banner img {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .home-banner-overlay {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: end;
          padding: 22px;
          background: linear-gradient(
            0deg,
            rgba(0, 0, 0, .58),
            transparent 75%
          );
        }

        .home-banner-overlay h2 {
          max-width: 75%;
          margin: 0;
          font-size: clamp(20px, 4vw, 34px);
          font-weight: 900;
        }

        .home-category-list {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 16px;
        }

        .home-category {
          min-width: 0;
          color: inherit;
          text-align: center;
          text-decoration: none;
        }

        .home-category-image {
          display: flex;
          align-items: center;
          justify-content: center;
          aspect-ratio: 1;
          overflow: hidden;
          border: 1px solid var(--border);
          border-radius: 18px;
          background: var(--muted);
        }

        .home-category-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .home-category-name {
          display: block;
          margin-top: 9px;
          overflow: hidden;
          font-size: 12px;
          font-weight: 750;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .home-promotion-list,
        .home-flash-list {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .home-promotion {
          min-width: 0;
          padding: 17px;
          border: 1px solid var(--border);
          border-radius: 17px;
          background: var(--card);
        }

        .home-promotion-value {
          display: inline-block;
          margin-bottom: 9px;
          color: var(--primary);
          font-size: 23px;
          font-weight: 950;
        }

        .home-promotion h3,
        .home-flash-card h3 {
          margin: 0 0 7px;
          font-size: 15px;
          font-weight: 850;
        }

        .home-promotion p,
        .home-flash-card p {
          margin: 0;
          color: var(--muted-foreground);
          font-size: 12px;
          line-height: 1.6;
        }

        .home-flash-card {
          padding: 18px;
          border: 1px solid var(--border);
          border-radius: 17px;
          background: var(--card);
        }

        .home-flash-card a {
          display: inline-block;
          margin-top: 13px;
          color: var(--primary);
          font-size: 12px;
          font-weight: 800;
          text-decoration: none;
        }

        .home-product-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .home-product-card {
          min-width: 0;
          overflow: hidden;
          border: 1px solid var(--border);
          border-radius: 16px;
          background: var(--card);
          color: inherit;
          text-decoration: none;
          transition: transform .2s ease, box-shadow .2s ease;
        }

        .home-product-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 24px rgba(0, 0, 0, .08);
        }

        .home-product-image {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          aspect-ratio: 1 / 1;
          overflow: hidden;
          background: var(--muted);
        }

        .home-product-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .home-image-placeholder {
          color: var(--muted-foreground);
          font-size: 12px;
          font-weight: 900;
          letter-spacing: .1em;
        }

        .home-sale-badge {
          position: absolute;
          top: 9px;
          left: 9px;
          padding: 5px 8px;
          border-radius: 7px;
          background: var(--primary);
          color: var(--primary-foreground);
          font-size: 10px;
          font-weight: 900;
        }

        .home-product-info {
          padding: 11px;
        }

        .home-product-info h3 {
          display: -webkit-box;
          min-height: 36px;
          margin: 0 0 9px;
          overflow: hidden;
          font-size: 13px;
          font-weight: 750;
          line-height: 1.4;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2;
        }

        .home-product-prices {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 7px;
          font-size: 13px;
        }

        .home-product-prices strong {
          font-weight: 900;
        }

        .home-product-prices del {
          color: var(--muted-foreground);
          font-size: 11px;
        }

        .home-empty {
          padding: 24px 14px;
          border: 1px dashed var(--border);
          border-radius: 15px;
          color: var(--muted-foreground);
          font-size: 13px;
          text-align: center;
        }

        .home-loading {
          padding: 24px 12px;
          color: var(--muted-foreground);
          font-size: 13px;
          text-align: center;
        }

        @media (min-width: 700px) {
          .home-section {
            padding: 36px 30px;
          }

          .home-banner {
            min-height: 300px;
          }

          .home-category-list {
            grid-template-columns: repeat(6, minmax(0, 1fr));
          }

          .home-promotion-list,
          .home-flash-list {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }

          .home-product-grid {
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 18px;
          }
        }

        @media (min-width: 1100px) {
          .home-category-list {
            grid-template-columns: repeat(8, minmax(0, 1fr));
          }

          .home-product-grid {
            grid-template-columns: repeat(5, minmax(0, 1fr));
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .home-product-card {
            transition: none;
          }
        }
      `}</style>

      <SwitchHeader
        activeMode={channel}
        onModeChange={setChannel}
      />

      {banners.length > 0 && (
        <section className="home-section" aria-label="Featured banners">
          <div className="home-banner-list">
            {banners.map((banner) => (
              <a
                key={banner._id}
                className="home-banner"
                href={banner.targetUrl || "/shop"}
              >
                <picture>
                  {banner.mobileImageUrl && (
                    <source
                      media="(max-width: 600px)"
                      srcSet={banner.mobileImageUrl}
                    />
                  )}
                  <img
                    src={banner.imageUrl}
                    alt={banner.altText || banner.title}
                  />
                </picture>

                <div className="home-banner-overlay">
                  <h2>{banner.title}</h2>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      <section className="home-section">
        <div className="home-section-heading">
          <h2>Shop by Category</h2>
          <Link href="/shop">View all</Link>
        </div>

        {contentLoading ? (
          <div className="home-loading">Loading categories...</div>
        ) : categories.length > 0 ? (
          <div className="home-category-list">
            {categories.map((category) => (
              <Link
                key={category._id}
                href={`/categories/${category.slug}`}
                className="home-category"
              >
                <div className="home-category-image">
                  {category.image?.secureUrl ? (
                    <img
                      src={category.image.secureUrl}
                      alt={category.name}
                      loading="lazy"
                    />
                  ) : (
                    <span className="home-image-placeholder">N</span>
                  )}
                </div>
                <span className="home-category-name">
                  {category.name}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="home-empty">No categories available.</div>
        )}
      </section>

      {promotions.length > 0 && (
        <section className="home-section">
          <div className="home-section-heading">
            <h2>Special Offers</h2>
          </div>

          <div className="home-promotion-list">
            {promotions.map((promotion) => (
              <article className="home-promotion" key={promotion._id}>
                <span className="home-promotion-value">
                  {promotion.type === "PERCENTAGE"
                    ? `${promotion.value}% OFF`
                    : `${money(promotion.value, promotion.currency)} OFF`}
                </span>

                <h3>{promotion.title}</h3>

                {promotion.description && (
                  <p>{promotion.description}</p>
                )}

                {promotion.minOrderAmount > 0 && (
                  <p>
                    Minimum order:{" "}
                    {money(promotion.minOrderAmount, promotion.currency)}
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {flashSales.length > 0 && (
        <section className="home-section">
          <div className="home-section-heading">
            <h2>Flash Sales</h2>
            <Link href="/shop">Shop now</Link>
          </div>

          <div className="home-flash-list">
            {flashSales.map((sale) => (
              <article className="home-flash-card" key={sale._id}>
                <h3>{sale.name}</h3>

                {sale.description && <p>{sale.description}</p>}

                <p>
                  {sale.products.length} products included
                </p>

                <a href="/shop">Explore products →</a>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="home-section">
        <div className="home-section-heading">
          <h2>Latest Products</h2>
          <Link href="/shop">View all</Link>
        </div>

        {productsLoading ? (
          <div className="home-loading">Loading products...</div>
        ) : products.length > 0 ? (
          <div className="home-product-grid">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        ) : (
          <div className="home-empty">
            No products available in this store right now.
          </div>
        )}
      </section>
    </main>
  );
}