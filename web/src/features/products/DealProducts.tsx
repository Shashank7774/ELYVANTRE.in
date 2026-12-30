"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import ProductCard from "@/features/products/ProductCard";
import ProductGridSkeleton from "@/components/common/ProductGridSkeleton";
import {
  getDealProducts,
  type ProductPageResponse,
} from "@/services/productService";

const PAGE_SIZE = 12;
const MINIMUM_DISCOUNT = 20;

export default function DealProducts() {
  const [data, setData] = useState<ProductPageResponse | null>(null);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const fetchDeals = async () => {
      try {
        setLoading(true);
        setError("");
        const response = await getDealProducts(
          MINIMUM_DISCOUNT,
          page,
          PAGE_SIZE
        );
        if (!cancelled) setData(response);
      } catch (err) {
        if (cancelled) return;
        console.error("Failed to fetch deals:", err);
        setError("Unable to load deals right now. Please try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void fetchDeals();

    return () => {
      cancelled = true;
    };
  }, [page]);

  const totalPages = data?.totalPages ?? 0;
  const products = data?.content ?? [];

  const getPageNumbers = () => {
    const pages: number[] = [];
    const start = Math.max(0, page - 2);
    const end = Math.min(totalPages - 1, page + 2);
    for (let current = start; current <= end; current++) {
      pages.push(current);
    }
    return pages;
  };

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">
          {loading
            ? "Loading latest offers..."
            : `${data?.totalElements ?? 0} deals available`}
        </p>
      </div>

      {loading ? (
        <ProductGridSkeleton count={8} />
      ) : products.length > 0 ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
          {products.map((product, index) => (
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
        <div className="rounded-2xl border border-border bg-white px-6 py-20 text-center">
          <h2 className="text-xl font-semibold">No deals available</h2>
          <p className="mt-2 text-sm text-muted">
            Check back later for new offers.
          </p>
        </div>
      )}

      {!loading && products.length > 0 && totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-2 pt-6">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-border transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Previous page"
          >
            <ChevronLeft size={18} />
          </button>

          {getPageNumbers().map((pageNumber) => (
            <button
              key={pageNumber}
              type="button"
              onClick={() => setPage(pageNumber)}
              className={`flex h-10 min-w-10 items-center justify-center rounded-full px-3 text-sm font-semibold transition ${
                pageNumber === page
                  ? "bg-black text-white"
                  : "border border-border hover:bg-secondary"
              }`}
            >
              {pageNumber + 1}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={page >= totalPages - 1}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-border transition hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Next page"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
