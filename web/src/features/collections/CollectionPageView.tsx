import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import CollectionCatalog, {
  type CollectionSortOption,
} from "@/features/collections/CollectionCatalog";
import {
  COLLECTION_PAGE_SIZE,
  COLLECTIONS,
  getSubcategoryBySlug,
  type CollectionKey,
} from "@/features/collections/collectionConfig";
import {
  getProductFacets,
  getProductsPage,
} from "@/services/productService";

export type SearchParamValue = string | string[] | undefined;

export type CollectionSearchParams = {
  search?: SearchParamValue;
  subcategory?: SearchParamValue;
  productSize?: SearchParamValue;
  color?: SearchParamValue;
  brand?: SearchParamValue;
  fit?: SearchParamValue;
  minDiscount?: SearchParamValue;
  minRating?: SearchParamValue;
  maxPrice?: SearchParamValue;
  sort?: SearchParamValue;
  page?: SearchParamValue;
};

function readParam(value: SearchParamValue): string {
  return Array.isArray(value) ? value[0]?.trim() || "" : value?.trim() || "";
}

function parseSort(value: string): CollectionSortOption {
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

function mapSortToApi(sort: CollectionSortOption): string | undefined {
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

export async function buildSubcategoryMetadata(
  collectionKey: CollectionKey,
  slug: string
): Promise<Metadata> {
  const collection = COLLECTIONS[collectionKey];
  const matched = getSubcategoryBySlug(collection, slug);
  if (!matched) {
    return { title: collection.metaTitle };
  }
  return {
    title: `${collection.label} · ${matched.name} | ELYVANTRE`,
    description: matched.description,
  };
}

type CollectionPageViewProps = {
  collectionKey: CollectionKey;
  searchParams: CollectionSearchParams;
  subcategorySlug?: string;
};

export default async function CollectionPageView({
  collectionKey,
  searchParams,
  subcategorySlug,
}: CollectionPageViewProps) {
  const collection = COLLECTIONS[collectionKey];

  let subcategory = readParam(searchParams.subcategory);
  if (subcategorySlug) {
    const matched = getSubcategoryBySlug(collection, subcategorySlug);
    if (!matched) {
      notFound();
    }
    subcategory = matched.name;
  }

  const search = readParam(searchParams.search);
  const productSize = readParam(searchParams.productSize);
  const color = readParam(searchParams.color);
  const brand = readParam(searchParams.brand);
  const fit = readParam(searchParams.fit);
  const minDiscount = readParam(searchParams.minDiscount);
  const minRating = readParam(searchParams.minRating);
  const maxPrice = readParam(searchParams.maxPrice);
  const sort = parseSort(readParam(searchParams.sort));
  const rawPage = Number(readParam(searchParams.page));
  const page = Number.isInteger(rawPage) && rawPage >= 0 ? rawPage : 0;

  const [productPage, facets] = await Promise.all([
    getProductsPage({
      gender: collection.gender,
      search: search || undefined,
      subcategory: subcategory || undefined,
      productSize: productSize || undefined,
      color: color || undefined,
      brand: brand || undefined,
      fit: fit || undefined,
      minDiscount: minDiscount ? Number(minDiscount) : undefined,
      minRating: minRating ? Number(minRating) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      sort: mapSortToApi(sort),
      page,
      size: COLLECTION_PAGE_SIZE,
    }),
    getProductFacets(collection.gender).catch(() => ({
      subcategories: [],
      sizes: [],
      colors: [],
      brands: [],
      fits: [],
    })),
  ]);

  return (
    <main className="min-h-screen bg-background px-5 py-10 sm:px-8 lg:px-10 lg:py-14">
      <div className="mx-auto max-w-7xl">
        <Suspense
          fallback={
            <div className="py-20 text-center text-sm text-muted">
              Loading {collection.label}...
            </div>
          }
        >
          <CollectionCatalog
            collectionKey={collectionKey}
            initialProducts={productPage.content}
            initialTotalElements={productPage.totalElements}
            initialTotalPages={productPage.totalPages}
            facets={facets}
            initialFilters={{
              search,
              subcategory,
              productSize,
              color,
              brand,
              fit,
              minDiscount,
              minRating,
              maxPrice,
              sort,
              page,
            }}
          />
        </Suspense>
      </div>
    </main>
  );
}
