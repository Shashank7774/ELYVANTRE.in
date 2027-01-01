"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Heart,
  Search,
  ShoppingBag,
  Sparkles,
} from "lucide-react";

import ProductCard from "@/features/products/ProductCard";
import ProductGridSkeleton from "@/components/common/ProductGridSkeleton";
import { useWishlist } from "@/context/WishlistContext";

type WishlistSort = "recent" | "price-low" | "price-high" | "discount";

const QUICK_COLLECTIONS = [
  { label: "Men’s Wear", href: "/mens-wear" },
  { label: "Women’s Wear", href: "/womens-wear" },
  { label: "Boys Wear", href: "/boys-wear" },
  { label: "Girls Wear", href: "/girls-wear" },
  { label: "Baby Wear", href: "/baby-wear" },
];

export default function WishlistPage() {
  const { items, isLoading, error } = useWishlist();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<WishlistSort>("recent");

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = items.filter((product) => {
      if (!query) return true;
      return (
        product.name.toLowerCase().includes(query) ||
        product.brand.toLowerCase().includes(query) ||
        (product.subcategory || "").toLowerCase().includes(query)
      );
    });

    if (sort === "price-low") {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sort === "price-high") {
      return [...list].sort((a, b) => b.price - a.price);
    }
    if (sort === "discount") {
      const pct = (p: typeof list[number]) =>
        p.originalPrice > 0 ? (p.originalPrice - p.price) / p.originalPrice : 0;
      return [...list].sort((a, b) => pct(b) - pct(a));
    }
    return list;
  }, [items, search, sort]);

  if (isLoading) {
    return (
      <main className="min-h-[70vh] bg-background px-4 py-6 sm:px-8 sm:py-10 lg:px-10 lg:py-14">
        <div className="mx-auto max-w-7xl space-y-5 sm:space-y-8">
          <div className="skeleton-shimmer h-32 w-full rounded-2xl sm:h-44 sm:rounded-[2rem]" />
          <ProductGridSkeleton count={4} />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[75vh] bg-background px-4 py-6 sm:px-8 sm:py-10 lg:px-10 lg:py-14">
      <div className="mx-auto max-w-7xl space-y-5 sm:space-y-8">
        {/* Glossy Editorial Hero */}
        <section className="banner-sheen animate-fade-up relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#eadbd6] via-[#e2cfc9] to-[#cbb1a8] px-5 py-6 shadow-sm sm:rounded-[2rem] sm:px-10 sm:py-12 lg:px-14">
          <div className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full border border-white/35 sm:h-64 sm:w-64" />
          <div className="pointer-events-none absolute -right-4 top-16 h-28 w-28 rounded-full border-[14px] border-white/15 sm:top-20 sm:h-44 sm:w-44 sm:border-[22px]" />

          <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end sm:gap-6">
            <div className="max-w-2xl">
              <nav
                aria-label="Breadcrumb"
                className="mb-3 flex items-center gap-1.5 text-[11px] font-medium text-black/60 sm:mb-5 sm:text-xs"
              >
                <Link href="/" className="transition hover:text-black">
                  Home
                </Link>
                <ChevronRight size={13} />
                <span className="font-semibold text-black">Wishlist</span>
              </nav>

              <p className="mb-2 inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.28em] text-black/60">
                <Heart size={11} className="fill-[#9a5c5c] text-[#9a5c5c]" />
                Your Saved Edit
              </p>

              <h1 className="text-[1.9rem] font-semibold tracking-[-0.045em] text-[#201e1b] sm:text-5xl sm:tracking-[-0.05em]">
                My{" "}
                <span className="text-gold-shimmer font-serif font-normal italic">
                  Wishlist.
                </span>
              </h1>

              <p className="mt-2 max-w-lg text-xs leading-5 text-black/70 sm:mt-3 sm:text-base sm:leading-6">
                Keep the styles you love in one curated place and move them to
                your bag whenever you’re ready.
              </p>
            </div>

            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/55 bg-white/55 px-4 py-2 text-xs font-semibold text-[#201e1b] backdrop-blur">
              <Heart size={14} className="fill-[#9a5c5c] text-[#9a5c5c]" />
              <span>
                {items.length} {items.length === 1 ? "saved item" : "saved items"}
              </span>
            </div>
          </div>
        </section>

        {/* Error */}
        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Empty Wishlist */}
        {items.length === 0 ? (
          <section className="animate-fade-up delay-150 flex min-h-[380px] flex-col items-center justify-center rounded-[2rem] border border-dashed border-[#d9d0c3] bg-white px-6 py-16 text-center shadow-sm">
            <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-[#f5eeeb] text-[#9a6b62]">
              <Heart size={32} strokeWidth={1.6} />
            </div>

            <h2 className="font-serif text-3xl italic text-[#201e1b]">
              Your wishlist is waiting.
            </h2>

            <p className="mt-2.5 max-w-sm text-sm leading-6 text-muted">
              Tap the heart icon on any piece you love to save it here for later.
            </p>

            <Link
              href="/shop"
              className="btn-gloss-auto mt-7 inline-flex items-center gap-2 rounded-full bg-[#171717] px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#f3e6cc] shadow-lg shadow-black/15 transition hover:-translate-y-0.5 hover:bg-[#2d2720]"
            >
              <ShoppingBag size={15} />
              Explore Collection
              <ArrowRight size={14} />
            </Link>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
              {QUICK_COLLECTIONS.map((col) => (
                <Link
                  key={col.href}
                  href={col.href}
                  className="rounded-full border border-[#e5dfd5] bg-[#faf9f7] px-4 py-1.5 text-xs font-semibold text-[#201e1b] transition hover:border-[#c6a77a] hover:bg-white"
                >
                  {col.label}
                </Link>
              ))}
            </div>
          </section>
        ) : (
          <>
            {/* Search & Sort Bar */}
            <section className="flex flex-col gap-3 rounded-2xl border border-[#e7e1d7] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-1 items-center gap-2.5 rounded-xl border border-border px-3.5 py-2.5 transition focus-within:border-[#9a8060]">
                <Search size={16} className="shrink-0 text-muted" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search saved items..."
                  className="w-full bg-transparent text-sm outline-none placeholder:text-muted"
                />
              </div>

              <div className="flex items-center gap-3">
                <select
                  aria-label="Sort saved items"
                  value={sort}
                  onChange={(event) =>
                    setSort(event.target.value as WishlistSort)
                  }
                  className="h-11 rounded-xl border border-border bg-white px-4 text-xs font-semibold outline-none focus:border-[#9a8060]"
                >
                  <option value="recent">Sort: Saved</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="discount">Biggest Discount</option>
                </select>
              </div>
            </section>

            {/* Wishlist Grid */}
            {filteredItems.length > 0 ? (
              <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
                {filteredItems.map((product, index) => (
                  <div
                    key={product.id}
                    className="animate-fade-up"
                    style={{ animationDelay: `${Math.min(index, 7) * 55}ms` }}
                  >
                    <ProductCard product={product} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-border bg-white px-6 py-16 text-center">
                <p className="text-base font-semibold text-[#201e1b]">
                  No saved items match “{search.trim()}”
                </p>
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="mt-4 rounded-full bg-[#171717] px-5 py-2 text-xs font-semibold text-white"
                >
                  Clear search
                </button>
              </div>
            )}

            {/* Footer CTA */}
            <div className="flex flex-col items-center justify-center gap-4 border-t border-border pt-10 text-center">
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
                <Sparkles size={13} className="text-[#c6a77a]" />
                Looking for more everyday styles?
              </p>
              <Link
                href="/shop"
                className="btn-gloss inline-flex items-center gap-2 rounded-full border border-[#171717] bg-white px-7 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-[#171717] transition hover:bg-[#171717] hover:text-[#f3e6cc]"
              >
                Continue Shopping
                <ArrowRight size={14} />
              </Link>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
