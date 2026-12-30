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
      className={`banner-sheen relative overflow-hidden rounded-[2rem] bg-gradient-to-br ${collection.heroGradientClass} px-6 py-10 shadow-sm sm:px-10 sm:py-14 lg:px-14`}
    >
      <div className="pointer-events-none absolute -right-14 -top-14 h-64 w-64 rounded-full border border-white/35" />
      <div className="pointer-events-none absolute -right-4 top-20 h-44 w-44 rounded-full border-[22px] border-white/15" />

      <div className="relative max-w-2xl">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-5 flex flex-wrap items-center gap-1.5 text-xs font-medium text-black/60"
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

        <h1 className="text-4xl font-semibold tracking-[-0.05em] text-[#201e1b] sm:text-5xl">
          {activeSubcategory
            ? `${collection.label} · ${activeSubcategory}`
            : collection.heroTitle}
        </h1>

        <p className="mt-3 max-w-xl text-sm leading-6 text-black/70 sm:text-base">
          {activeSubcategoryDescription || collection.heroDescription}
        </p>

        <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/50 bg-white/45 px-4 py-1.5 text-xs font-semibold text-[#201e1b] backdrop-blur">
          <span>{totalProducts}</span>
          <span>{totalProducts === 1 ? "style available" : "styles available"}</span>
        </div>
      </div>
    </section>
  );
}
