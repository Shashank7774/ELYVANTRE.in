"use client";

import { useEffect, useState } from "react";
import ProductCard, { type Product } from "@/features/products/ProductCard";

const STORAGE_KEY = "elyvantre_recently_viewed";
const MAX_STORED = 8;

type RecentlyViewedProps = {
  currentProduct: Product;
};

export default function RecentlyViewed({ currentProduct }: RecentlyViewedProps) {
  const [recentItems, setRecentItems] = useState<Product[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const parsed: Product[] = raw ? JSON.parse(raw) : [];
      const valid = Array.isArray(parsed) ? parsed : [];

      // Show previously viewed items (excluding current)
      const others = valid
        .filter((item) => item && typeof item.id === "number" && item.id !== currentProduct.id)
        .slice(0, 4);

      const timer = window.setTimeout(() => {
        setRecentItems(others);
      }, 0);

      // Persist current product at front of history
      const updated = [
        currentProduct,
        ...valid.filter((item) => item && item.id !== currentProduct.id),
      ].slice(0, MAX_STORED);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

      return () => window.clearTimeout(timer);
    } catch {
      // Ignore storage quota/privacy mode errors
      return undefined;
    }
  }, [currentProduct]);

  if (recentItems.length === 0) return null;

  return (
    <section className="mt-16 border-t border-border pt-14">
      <div className="mb-8">
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#9a8060]">
          Your browsing history
        </p>
        <h2 className="text-2xl font-medium tracking-[-0.04em] text-[#201e1b] sm:text-3xl">
          Recently{" "}
          <span className="font-serif font-normal italic text-[#9a8060]">
            viewed.
          </span>
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
        {recentItems.map((item) => (
          <ProductCard key={item.id} product={item} />
        ))}
      </div>
    </section>
  );
}
