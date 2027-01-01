import Link from "next/link";
import { ChevronRight } from "lucide-react";

import type { CollectionConfig } from "@/features/collections/collectionConfig";

type CollectionHeroProps = {
  collection: CollectionConfig;
  activeSubcategory?: string;
  activeSubcategoryDescription?: string;
  totalProducts: number;
};

export default function CollectionHero({
  collection,
  activeSubcategory,
  activeSubcategoryDescription,
  totalProducts,
}: CollectionHeroProps) {
  return (
    <section
      className={`banner-sheen relative overflow-hidden rounded-2xl bg-gradient-to-br ${collection.heroGradientClass} px-4 py-6 shadow-sm sm:rounded-[2rem] sm:px-10 sm:py-14 lg:px-14`}
    >
      <div className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full border border-white/35 sm:h-64 sm:w-64" />
      <div className="pointer-events-none absolute -right-4 top-16 h-28 w-28 rounded-full border-[14px] border-white/15 sm:top-20 sm:h-44 sm:w-44 sm:border-[22px]" />

      <div className="relative max-w-2xl">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-3 flex flex-wrap items-center gap-1 text-[11px] font-medium text-black/60 sm:mb-5 sm:gap-1.5 sm:text-xs"
        >
          <Link href="/" className="transition hover:text-black">
            Home
          </Link>
          <ChevronRight size={13} />
          {activeSubcategory ? (
            <>
              <Link
                href={collection.route}
                className="transition hover:text-black"
              >
                {collection.label}
              </Link>
              <ChevronRight size={13} />
              <span className="font-semibold text-black">{activeSubcategory}</span>
            </>
          ) : (
            <span className="font-semibold text-black">{collection.label}</span>
          )}
        </nav>

        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-black/55">
          {collection.eyebrow}
        </p>

        <h1 className="text-[1.75rem] font-semibold leading-tight tracking-[-0.045em] text-[#201e1b] sm:text-5xl sm:tracking-[-0.05em]">
          {activeSubcategory
            ? `${collection.label} · ${activeSubcategory}`
            : collection.heroTitle}
        </h1>

        <p className="mt-2 max-w-xl text-xs leading-5 text-black/70 sm:mt-3 sm:text-base sm:leading-6">
          {activeSubcategoryDescription || collection.heroDescription}
        </p>

        <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/50 bg-white/45 px-3 py-1 text-[11px] font-semibold text-[#201e1b] backdrop-blur sm:mt-6 sm:px-4 sm:py-1.5 sm:text-xs">
          <span>{totalProducts}</span>
          <span>{totalProducts === 1 ? "style available" : "styles available"}</span>
        </div>
      </div>
    </section>
  );
}
