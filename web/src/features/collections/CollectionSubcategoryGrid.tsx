"use client";

import {
  Baby,
  Layers,
  LayoutGrid,
  Moon,
  Scissors,
  Shirt,
  Sparkles,
  Tag,
} from "lucide-react";

import type { SubcategoryFacet } from "@/services/productService";
import type { CollectionConfig } from "@/features/collections/collectionConfig";

type CollectionSubcategoryGridProps = {
  collection: CollectionConfig;
  selectedSubcategory: string;
  subcategoryCounts: SubcategoryFacet[];
  totalCollectionCount: number;
  onSelect: (subcategory: string) => void;
};

function getSubcategoryIcon(name: string) {
  const normalized = name.toLowerCase();
  if (normalized.includes("sleep")) return Moon;
  if (normalized.includes("romper") || normalized.includes("baby")) return Baby;
  if (normalized.includes("jacket") || normalized.includes("co-ord")) return Layers;
  if (
    normalized.includes("ethnic") ||
    normalized.includes("saree") ||
    normalized.includes("frock") ||
    normalized.includes("dress") ||
    normalized.includes("kurti")
  ) {
    return Sparkles;
  }
  if (
    normalized.includes("jean") ||
    normalized.includes("trouser") ||
    normalized.includes("short") ||
    normalized.includes("skirt") ||
    normalized.includes("legging")
  ) {
    return Scissors;
  }
  if (normalized.includes("polo")) return Tag;
  return Shirt;
}

export default function CollectionSubcategoryGrid({
  collection,
  selectedSubcategory,
  subcategoryCounts,
  totalCollectionCount,
  onSelect,
}: CollectionSubcategoryGridProps) {
  const countMap = new Map<string, number>();
  for (const facet of subcategoryCounts) {
    countMap.set(facet.name.trim().toLowerCase(), facet.count);
  }

  // Merge configured subcategories with any additional subcategories created in Admin.
  const configuredNames = new Set(
    collection.subcategories.map((item) => item.name.toLowerCase())
  );

  const items = [
    ...collection.subcategories.map((item) => ({
      name: item.name,
      description: item.description,
      count: countMap.get(item.name.toLowerCase()) ?? 0,
    })),
    ...subcategoryCounts
      .filter((facet) => !configuredNames.has(facet.name.trim().toLowerCase()))
      .map((facet) => ({
        name: facet.name,
        description: `More ${collection.label.toLowerCase()} styles`,
        count: facet.count,
      })),
  ];

  const isAllSelected = !selectedSubcategory;

  return (
    <section
      aria-label={`${collection.label} Subcategories`}
      className="mt-5 sm:mt-8"
    >
      <div className="mb-3 flex items-center justify-between sm:mb-4">
        <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-muted sm:text-sm sm:tracking-[0.18em]">
          Shop by subcategory
        </h2>
        {selectedSubcategory && (
          <button
            type="button"
            onClick={() => onSelect("")}
            className="text-xs font-semibold underline underline-offset-4 transition hover:text-muted"
          >
            Show all
          </button>
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 sm:gap-3 lg:grid lg:grid-cols-4 lg:overflow-visible xl:grid-cols-6">
        {/* All items in this collection */}
        <button
          type="button"
          onClick={() => onSelect("")}
          className={`group flex min-w-[106px] shrink-0 flex-col items-start justify-between rounded-xl border p-3 text-left transition sm:min-w-[140px] sm:rounded-2xl sm:p-4 lg:min-w-0 ${
            isAllSelected
              ? "border-black bg-black text-white shadow-sm"
              : "border-border bg-white text-foreground hover:border-black/40 hover:bg-secondary/60"
          }`}
          aria-pressed={isAllSelected}
        >
          <span
            className={`mb-2 flex h-7 w-7 items-center justify-center rounded-full sm:mb-3 sm:h-9 sm:w-9 ${
              isAllSelected
                ? "bg-white/15 text-white"
                : "bg-secondary text-foreground"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5 sm:h-[17px] sm:w-[17px]" strokeWidth={1.7} />
          </span>
          <div>
            <p className="text-xs font-semibold leading-tight sm:text-sm">
              {collection.allLabel}
            </p>
            <p
              className={`mt-0.5 text-[10px] sm:mt-1 sm:text-[11px] ${
                isAllSelected ? "text-white/70" : "text-muted"
              }`}
            >
              {totalCollectionCount} {totalCollectionCount === 1 ? "item" : "items"}
            </p>
          </div>
        </button>

        {items.map((item) => {
          const Icon = getSubcategoryIcon(item.name);
          const isActive =
            selectedSubcategory.trim().toLowerCase() === item.name.toLowerCase();

          return (
            <button
              key={item.name}
              type="button"
              onClick={() => onSelect(isActive ? "" : item.name)}
              title={item.description}
              className={`group flex min-w-[106px] shrink-0 flex-col items-start justify-between rounded-xl border p-3 text-left transition sm:min-w-[140px] sm:rounded-2xl sm:p-4 lg:min-w-0 ${
                isActive
                  ? "border-black bg-black text-white shadow-sm"
                  : "border-border bg-white text-foreground hover:border-black/40 hover:bg-secondary/60"
              }`}
              aria-pressed={isActive}
            >
              <span
                className={`mb-2 flex h-7 w-7 items-center justify-center rounded-full sm:mb-3 sm:h-9 sm:w-9 ${
                  isActive
                    ? "bg-white/15 text-white"
                    : "bg-secondary text-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5 sm:h-[17px] sm:w-[17px]" strokeWidth={1.7} />
              </span>
              <div>
                <p className="text-xs font-semibold leading-tight sm:text-sm">{item.name}</p>
                <p
                  className={`mt-0.5 text-[10px] sm:mt-1 sm:text-[11px] ${
                    isActive ? "text-white/70" : "text-muted"
                  }`}
                >
                  {item.count} {item.count === 1 ? "item" : "items"}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
