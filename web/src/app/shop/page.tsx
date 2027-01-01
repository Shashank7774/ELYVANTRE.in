import Link from "next/link";
import type { Metadata } from "next";
import { ChevronRight } from "lucide-react";

import ProductFilters, {
  type CatalogSortOption,
} from "@/features/products/ProductFilters";
import {
  getProductFacets,
  getProductsPage,
} from "@/services/productService";

export const metadata: Metadata = {
  title: "Shop All | ELYVANTRE",
  description:
    "Browse the full ELYVANTRE collection across Men’s Wear, Women’s Wear, Boys Wear, Girls Wear, and Baby Wear.",
};

type SearchParamValue = string | string[] | undefined;

type ShopPageProps = {
  searchParams: Promise<{
    search?: SearchParamValue;
    gender?: SearchParamValue;
    category?: SearchParamValue;
    productSize?: SearchParamValue;
    color?: SearchParamValue;
    brand?: SearchParamValue;
    fit?: SearchParamValue;
    minDiscount?: SearchParamValue;
    minRating?: SearchParamValue;
    maxPrice?: SearchParamValue;
    sort?: SearchParamValue;
    page?: SearchParamValue;
  }>;
};

const PAGE_SIZE = 12;

function readParam(value: SearchParamValue): string {
  return Array.isArray(value) ? value[0]?.trim() || "" : value?.trim() || "";
}

function parseSort(value: string): CatalogSortOption {
  if (
    value === "price-low" ||
    value === "price-high" ||
    value === "rating" ||
    value === "discount"
  ) {
    return value;
  }
  return "featured";
}

function mapSortToApi(sort: CatalogSortOption): string | undefined {
  switch (sort) {
    case "price-low":
      return "price,asc";
    case "price-high":
      return "price,desc";
    case "rating":
      return "rating,desc";
    case "discount":
      return "discount,desc";
    default:
      return undefined;
  }
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const params = await searchParams;

  const search = readParam(params.search);
  const gender = readParam(params.gender);
  const category = readParam(params.category);
  const productSize = readParam(params.productSize);
  const color = readParam(params.color);
  const brand = readParam(params.brand);
  const fit = readParam(params.fit);
  const minDiscount = readParam(params.minDiscount);
  const minRating = readParam(params.minRating);
  const maxPrice = readParam(params.maxPrice);
  const sort = parseSort(readParam(params.sort));
  const rawPage = Number(readParam(params.page));
  const page = Number.isInteger(rawPage) && rawPage >= 0 ? rawPage : 0;

  let productPage = {
    content: [] as Awaited<ReturnType<typeof getProductsPage>>["content"],
    totalElements: 0,
    totalPages: 0,
    size: PAGE_SIZE,
    number: page,
  };
  let facets = { subcategories: [], sizes: [], colors: [] } as Awaited<
    ReturnType<typeof getProductFacets>
  >;

  try {
    const [pageRes, facetsRes] = await Promise.all([
      getProductsPage({
        search: search || undefined,
        gender: gender || undefined,
        category: category || undefined,
        productSize: productSize || undefined,
        color: color || undefined,
        brand: brand || undefined,
        fit: fit || undefined,
        minDiscount: minDiscount ? Number(minDiscount) : undefined,
        minRating: minRating ? Number(minRating) : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        sort: mapSortToApi(sort),
        page,
        size: PAGE_SIZE,
      }),
      getProductFacets(gender || undefined).catch(() => ({
        subcategories: [],
        sizes: [],
        colors: [],
        brands: [],
        fits: [],
      })),
    ]);
    productPage = pageRes;
    facets = facetsRes;
  } catch (error) {
    console.error("Failed to load Shop page:", error);
  }

  return (
    <main className="min-h-screen bg-background px-5 py-10 sm:px-8 lg:px-10 lg:py-14">
      <div className="mx-auto max-w-7xl space-y-8">
        <section className="banner-sheen animate-fade-up relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#f0ece5] via-[#e6dfd3] to-[#d6cbb9] px-6 py-10 shadow-sm sm:px-10 sm:py-14 lg:px-14">
          <div className="pointer-events-none absolute -right-14 -top-14 h-64 w-64 rounded-full border border-white/35" />
          <div className="pointer-events-none absolute -right-4 top-20 h-44 w-44 rounded-full border-[22px] border-white/15" />

          <div className="relative z-10 max-w-2xl">
            <nav
              aria-label="Breadcrumb"
              className="mb-5 flex items-center gap-1.5 text-xs font-medium text-black/60"
            >
              <Link href="/" className="transition hover:text-black">
                Home
              </Link>
              <ChevronRight size={13} />
              <span className="font-semibold text-black">Shop</span>
            </nav>

            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-black/55">
              Explore our collection
            </p>

            <h1 className="text-4xl font-semibold tracking-[-0.05em] text-[#201e1b] sm:text-5xl">
              {search ? (
                <>
                  Results for{" "}
                  <span className="text-gold-shimmer font-serif font-normal italic">
                    “{search}”
                  </span>
                </>
              ) : (
                <>
                  Shop{" "}
                  <span className="text-gold-shimmer font-serif font-normal italic">
                    everything.
                  </span>
                </>
              )}
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-6 text-black/70 sm:text-base">
              Discover products selected for your everyday style across all
              departments.
            </p>

            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/50 bg-white/50 px-4 py-1.5 text-xs font-semibold text-[#201e1b] backdrop-blur">
              <span>{productPage.totalElements}</span>
              <span>
                {productPage.totalElements === 1
                  ? "style available"
                  : "styles available"}
              </span>
            </div>
          </div>
        </section>

        <ProductFilters
          routeBase="/shop"
          products={productPage.content}
          initialTotalElements={productPage.totalElements}
          initialTotalPages={productPage.totalPages}
          initialFacets={facets}
          initialSearch={search}
          initialGender={gender}
          initialCategory={category}
          initialProductSize={productSize}
          initialColor={color}
          initialBrand={brand}
          initialFit={fit}
          initialMinDiscount={minDiscount}
          initialMinRating={minRating}
          initialMaxPrice={maxPrice}
          initialSort={sort}
          initialPage={page}
        />
      </div>
    </main>
  );
}
