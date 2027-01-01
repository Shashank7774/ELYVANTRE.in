"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";

import ProductCard, { type Product } from "@/features/products/ProductCard";
import ProductGridSkeleton from "@/components/common/ProductGridSkeleton";
import {
  getProductsPage,
  type ProductFacetsResponse,
} from "@/services/productService";
import CollectionHero from "@/features/collections/CollectionHero";
import CollectionSubcategoryGrid from "@/features/collections/CollectionSubcategoryGrid";
import {
  COLLECTION_PAGE_SIZE,
  COLLECTIONS,
  PRICE_PRESETS,
  getSubcategoryByName,
  type CollectionKey,
} from "@/features/collections/collectionConfig";
import { getColorSwatchHex, isLightSwatch } from "@/lib/imageUtils";

export type CollectionSortOption =
  | "featured"
  | "price-low"
  | "price-high"
  | "rating"
  | "discount";

export type CollectionInitialFilters = {
  search: string;
  subcategory: string;
  productSize: string;
  color: string;
  brand: string;
  fit: string;
  minDiscount: string;
  minRating: string;
  maxPrice: string;
  sort: CollectionSortOption;
  page: number;
};

const DISCOUNT_PRESETS = [
  { label: "Any Discount", value: "" },
  { label: "10% & above", value: "10" },
  { label: "20% & above", value: "20" },
  { label: "30% & above", value: "30" },
  { label: "40% & above", value: "40" },
  { label: "50% & above", value: "50" },
];

const RATING_PRESETS = [
  { label: "Any Rating", value: "" },
  { label: "4★ & above", value: "4" },
  { label: "3★ & above", value: "3" },
];

type CollectionCatalogProps = {
  collectionKey: CollectionKey;
  initialProducts: Product[];
  initialTotalElements: number;
  initialTotalPages: number;
  facets: ProductFacetsResponse;
  initialFilters: CollectionInitialFilters;
};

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

export default function CollectionCatalog({
  collectionKey,
  initialProducts,
  initialTotalElements,
  initialTotalPages,
  facets,
  initialFilters,
}: CollectionCatalogProps) {
  const router = useRouter();
  const collection = COLLECTIONS[collectionKey];

  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [totalElements, setTotalElements] = useState(initialTotalElements);
  const [totalPages, setTotalPages] = useState(initialTotalPages);

  const [searchInput, setSearchInput] = useState(initialFilters.search);
  const [debouncedSearch, setDebouncedSearch] = useState(initialFilters.search);
  const [subcategory, setSubcategory] = useState(initialFilters.subcategory);
  const [productSize, setProductSize] = useState(initialFilters.productSize);
  const [color, setColor] = useState(initialFilters.color);
  const [brand, setBrand] = useState(initialFilters.brand);
  const [fit, setFit] = useState(initialFilters.fit);
  const [minDiscount, setMinDiscount] = useState(initialFilters.minDiscount);
  const [minRating, setMinRating] = useState(initialFilters.minRating);
  const [maxPrice, setMaxPrice] = useState(initialFilters.maxPrice);
  const [sort, setSort] = useState<CollectionSortOption>(initialFilters.sort);
  const [page, setPage] = useState(initialFilters.page);

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isFirstFetchRef = useRef(true);

  const totalCollectionCount = useMemo(
    () => facets.subcategories.reduce((sum, item) => sum + item.count, 0),
    [facets.subcategories]
  );

  const availableSizes = useMemo(
    () => (facets.sizes.length > 0 ? facets.sizes : collection.defaultSizes),
    [facets.sizes, collection.defaultSizes]
  );

  const activeSubcategoryMeta = subcategory
    ? getSubcategoryByName(collection, subcategory)
    : undefined;

  // Lock background scroll while mobile filter drawer is open
  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileDrawerOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [mobileDrawerOpen]);

  // Debounce search input only so dropdowns and chips feel instant.
  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchInput.trim();
      setDebouncedSearch((current) => {
        if (current !== trimmed) {
          setPage(0);
        }
        return trimmed;
      });
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);

  // Fetch filtered collection products & keep URL query params in sync.
  useEffect(() => {
    if (isFirstFetchRef.current) {
      isFirstFetchRef.current = false;
      return;
    }

    let cancelled = false;

    const params = new URLSearchParams();
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (subcategory) params.set("subcategory", subcategory);
    if (productSize) params.set("productSize", productSize);
    if (color) params.set("color", color);
    if (brand) params.set("brand", brand);
    if (fit) params.set("fit", fit);
    if (minDiscount) params.set("minDiscount", minDiscount);
    if (minRating) params.set("minRating", minRating);
    if (maxPrice) params.set("maxPrice", maxPrice);
    if (sort !== "featured") params.set("sort", sort);
    if (page > 0) params.set("page", String(page));

    const query = params.toString();
    const targetUrl = query ? `${collection.route}?${query}` : collection.route;
    router.replace(targetUrl, { scroll: false });

    const loadProducts = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getProductsPage({
          gender: collection.gender,
          search: debouncedSearch || undefined,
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
        });

        if (cancelled) return;
        setProducts(data.content);
        setTotalElements(data.totalElements);
        setTotalPages(data.totalPages);
      } catch (err) {
        if (cancelled) return;
        console.error(`Failed to fetch ${collection.label} products:`, err);
        setError(
          `Unable to load ${collection.label} products right now. Please try again.`
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadProducts();

    return () => {
      cancelled = true;
    };
  }, [
    collection.gender,
    collection.label,
    collection.route,
    debouncedSearch,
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
    router,
  ]);

  const handleSubcategorySelect = (value: string) => {
    setSubcategory(value);
    setPage(0);
  };

  const handleSizeToggle = (value: string) => {
    setProductSize((prev) => (prev === value ? "" : value));
    setPage(0);
  };

  const handleColorToggle = (value: string) => {
    setColor((prev) => (prev === value ? "" : value));
    setPage(0);
  };

  const handleMaxPriceChange = (value: string) => {
    setMaxPrice(value);
    setPage(0);
  };

  const handleSortChange = (value: CollectionSortOption) => {
    setSort(value);
    setPage(0);
  };

  const clearAllFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setSubcategory("");
    setProductSize("");
    setColor("");
    setBrand("");
    setFit("");
    setMinDiscount("");
    setMinRating("");
    setMaxPrice("");
    setSort("featured");
    setPage(0);
  };

  const activeFilters = [
    debouncedSearch
      ? {
          key: "search",
          label: `Search: "${debouncedSearch}"`,
          onRemove: () => {
            setSearchInput("");
            setDebouncedSearch("");
            setPage(0);
          },
        }
      : null,
    subcategory
      ? {
          key: "subcategory",
          label: subcategory,
          onRemove: () => handleSubcategorySelect(""),
        }
      : null,
    productSize
      ? {
          key: "size",
          label: `Size: ${productSize}`,
          onRemove: () => handleSizeToggle(productSize),
        }
      : null,
    color
      ? {
          key: "color",
          label: `Color: ${color}`,
          onRemove: () => handleColorToggle(color),
        }
      : null,
    brand
      ? {
          key: "brand",
          label: `Brand: ${brand}`,
          onRemove: () => {
            setBrand("");
            setPage(0);
          },
        }
      : null,
    fit
      ? {
          key: "fit",
          label: `Fit: ${fit}`,
          onRemove: () => {
            setFit("");
            setPage(0);
          },
        }
      : null,
    minDiscount
      ? {
          key: "minDiscount",
          label: `${minDiscount}%+ Off`,
          onRemove: () => {
            setMinDiscount("");
            setPage(0);
          },
        }
      : null,
    minRating
      ? {
          key: "minRating",
          label: `${minRating}★ & up`,
          onRemove: () => {
            setMinRating("");
            setPage(0);
          },
        }
      : null,
    maxPrice
      ? {
          key: "maxPrice",
          label: `Under ₹${Number(maxPrice).toLocaleString("en-IN")}`,
          onRemove: () => handleMaxPriceChange(""),
        }
      : null,
  ].filter((item): item is NonNullable<typeof item> => item !== null);

  const getPageNumbers = () => {
    const pages: number[] = [];
    const start = Math.max(0, page - 2);
    const end = Math.min(totalPages - 1, page + 2);
    for (let current = start; current <= end; current++) {
      pages.push(current);
    }
    return pages;
  };

  const searchInputId = `${collection.key}-search`;
  const priceSelectId = `${collection.key}-max-price`;
  const sortSelectId = `${collection.key}-sort`;

  const renderColorSwatches = () => {
    if (facets.colors.length === 0) return null;
    return (
      <div>
        <p className="mb-2.5 text-xs font-semibold">Color</p>
        <div className="flex flex-wrap gap-2">
          {facets.colors.map((colorOption) => {
            const hex = getColorSwatchHex(colorOption);
            const light = isLightSwatch(hex);
            const isSelected = color === colorOption;
            return (
              <button
                key={colorOption}
                type="button"
                onClick={() => handleColorToggle(colorOption)}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                  isSelected
                    ? "border-black bg-black text-white"
                    : "border-border bg-white text-foreground hover:border-black/50"
                }`}
                aria-pressed={isSelected}
              >
                <span
                  className={`flex h-3.5 w-3.5 items-center justify-center rounded-full ${
                    light ? "border border-neutral-300" : ""
                  }`}
                  style={{ backgroundColor: hex }}
                >
                  {isSelected && (
                    <Check
                      size={9}
                      strokeWidth={3}
                      className={light ? "text-black" : "text-white"}
                    />
                  )}
                </span>
                <span>{colorOption}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="animate-fade-up space-y-8">
      <CollectionHero
        collection={collection}
        activeSubcategory={subcategory || undefined}
        activeSubcategoryDescription={activeSubcategoryMeta?.description}
        totalProducts={totalElements}
      />

      <CollectionSubcategoryGrid
        collection={collection}
        selectedSubcategory={subcategory}
        subcategoryCounts={facets.subcategories}
        totalCollectionCount={totalCollectionCount || totalElements}
        onSelect={handleSubcategorySelect}
      />

      {/* Mobile Compact Filter + Sort Bar */}
      <div className="sticky top-[76px] z-30 -mx-5 flex items-center justify-between gap-3 border-y border-border bg-background/95 px-5 py-3 backdrop-blur-md lg:hidden">
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-white px-4 text-xs font-semibold text-[#201e1b] shadow-sm transition active:scale-95"
        >
          <SlidersHorizontal size={15} />
          Filters
          {activeFilters.length > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-black px-1 text-[10px] font-bold text-white">
              {activeFilters.length}
            </span>
          )}
        </button>

        <select
          aria-label="Sort products"
          value={sort}
          onChange={(event) =>
            handleSortChange(event.target.value as CollectionSortOption)
          }
          className="h-10 rounded-full border border-border bg-white px-4 text-xs font-semibold outline-none"
        >
          <option value="featured">Sort: Featured</option>
          <option value="price-low">Price: Low → High</option>
          <option value="price-high">Price: High → Low</option>
          <option value="rating">Highest Rated</option>
          <option value="discount">Biggest Discount</option>
        </select>
      </div>

      {/* Desktop Inline Search & Filter Panel */}
      <section className="hidden rounded-2xl border border-[#e7e1d7] bg-white p-5 shadow-sm lg:block">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal size={18} className="text-[#9a8060]" />
            <h2 className="text-sm font-semibold">Search & Filter</h2>
          </div>

          {activeFilters.length > 0 && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs font-semibold underline underline-offset-4 transition hover:text-muted"
            >
              Clear all
            </button>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <label htmlFor={searchInputId} className="mb-2 block text-xs font-semibold">
              Search {collection.label}
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-border px-3.5 py-2.5 transition focus-within:border-[#9a8060]">
              <Search size={16} className="shrink-0 text-muted" />
              <input
                id={searchInputId}
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder={collection.searchPlaceholder}
                className="w-full bg-transparent text-sm outline-none placeholder:text-muted"
              />
            </div>
          </div>

          <div>
            <label htmlFor={priceSelectId} className="mb-2 block text-xs font-semibold">
              Maximum price
            </label>
            <select
              id={priceSelectId}
              value={maxPrice}
              onChange={(event) => handleMaxPriceChange(event.target.value)}
              className="h-11 w-full rounded-xl border border-border bg-white px-3 text-sm outline-none focus:border-[#9a8060]"
            >
              {PRICE_PRESETS.map((preset) => (
                <option key={preset.label} value={preset.value}>
                  {preset.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={sortSelectId} className="mb-2 block text-xs font-semibold">
              Sort by
            </label>
            <select
              id={sortSelectId}
              value={sort}
              onChange={(event) =>
                handleSortChange(event.target.value as CollectionSortOption)
              }
              className="h-11 w-full rounded-xl border border-border bg-white px-3 text-sm outline-none focus:border-[#9a8060]"
            >
              <option value="featured">Featured</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
              <option value="discount">Biggest Discount</option>
            </select>
          </div>
        </div>

        {/* Size chips & Color Swatches */}
        <div className="mt-5 grid gap-5 border-t border-border/70 pt-5 xl:grid-cols-2">
          <div>
            <p className="mb-2.5 text-xs font-semibold">Size</p>
            <div className="flex flex-wrap gap-2">
              {availableSizes.map((sizeOption) => {
                const isSelected = productSize === sizeOption;
                return (
                  <button
                    key={sizeOption}
                    type="button"
                    onClick={() => handleSizeToggle(sizeOption)}
                    className={`h-9 min-w-11 rounded-full border px-3 text-xs font-semibold transition ${
                      isSelected
                        ? "border-black bg-black text-white shadow-sm"
                        : "border-border bg-white text-foreground hover:border-black"
                    }`}
                    aria-pressed={isSelected}
                  >
                    {sizeOption}
                  </button>
                );
              })}
            </div>
          </div>

          {renderColorSwatches()}
        </div>

        {/* Advanced Filters: Brand, Fit, Discount, Rating */}
        <div className="mt-5 grid gap-4 border-t border-border/70 pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor={`${collection.key}-brand`} className="mb-1.5 block text-xs font-semibold">
              Brand
            </label>
            <select
              id={`${collection.key}-brand`}
              value={brand}
              onChange={(event) => {
                setBrand(event.target.value);
                setPage(0);
              }}
              className="h-10 w-full rounded-xl border border-border bg-white px-3 text-xs font-medium outline-none focus:border-[#9a8060]"
            >
              <option value="">All Brands</option>
              {(facets.brands || []).map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={`${collection.key}-fit`} className="mb-1.5 block text-xs font-semibold">
              Fit
            </label>
            <select
              id={`${collection.key}-fit`}
              value={fit}
              onChange={(event) => {
                setFit(event.target.value);
                setPage(0);
              }}
              className="h-10 w-full rounded-xl border border-border bg-white px-3 text-xs font-medium outline-none focus:border-[#9a8060]"
            >
              <option value="">All Fits</option>
              {(facets.fits || []).map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={`${collection.key}-discount`} className="mb-1.5 block text-xs font-semibold">
              Discount
            </label>
            <select
              id={`${collection.key}-discount`}
              value={minDiscount}
              onChange={(event) => {
                setMinDiscount(event.target.value);
                setPage(0);
              }}
              className="h-10 w-full rounded-xl border border-border bg-white px-3 text-xs font-medium outline-none focus:border-[#9a8060]"
            >
              {DISCOUNT_PRESETS.map((d) => (
                <option key={d.label} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={`${collection.key}-rating`} className="mb-1.5 block text-xs font-semibold">
              Customer Rating
            </label>
            <select
              id={`${collection.key}-rating`}
              value={minRating}
              onChange={(event) => {
                setMinRating(event.target.value);
                setPage(0);
              }}
              className="h-10 w-full rounded-xl border border-border bg-white px-3 text-xs font-medium outline-none focus:border-[#9a8060]"
            >
              {RATING_PRESETS.map((r) => (
                <option key={r.label} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Active filter pills */}
        {activeFilters.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-border/70 pt-4">
            {activeFilters.map((filter) => (
              <button
                key={filter.key}
                type="button"
                onClick={filter.onRemove}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#f1efeb] px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-black hover:text-white"
              >
                <span>{filter.label}</span>
                <X size={13} />
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Active Filter Pills on Mobile */}
      {activeFilters.length > 0 && (
        <div className="flex flex-wrap gap-2 lg:hidden">
          {activeFilters.map((filter) => (
            <button
              key={filter.key}
              type="button"
              onClick={filter.onRemove}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#f1efeb] px-3 py-1.5 text-xs font-medium text-foreground"
            >
              <span>{filter.label}</span>
              <X size={13} />
            </button>
          ))}
        </div>
      )}

      {/* Result header */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">
          {loading
            ? "Finding matching styles..."
            : `Showing ${products.length} of ${totalElements} products`}
        </p>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Shimmer Skeletons While Loading, Otherwise Product Grid */}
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
          <h3 className="text-xl font-semibold">{collection.emptyHeading}</h3>
          <p className="mt-2 text-sm text-muted">
            Try a different subcategory, size, color, or search term.
          </p>
          <button
            type="button"
            onClick={clearAllFilters}
            className="mt-6 rounded-full bg-black px-6 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800"
          >
            Reset all filters
          </button>
        </div>
      )}

      {/* Pagination */}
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

      {/* Mobile Slide-Up Filter Bottom Sheet Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-[85] flex flex-col justify-end bg-black/45 backdrop-blur-[2px] lg:hidden">
          <div
            className="flex-1"
            onClick={() => setMobileDrawerOpen(false)}
            aria-hidden="true"
          />
          <div className="animate-sheet-up max-h-[86dvh] overflow-y-auto overscroll-contain rounded-t-[2rem] bg-white px-5 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-4 shadow-2xl">
            <div className="mx-auto mb-4 h-1 w-12 rounded-full bg-neutral-200" />
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SlidersHorizontal size={18} className="text-[#9a8060]" />
                <h2 className="text-base font-semibold">Filters</h2>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close filters"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-6">
              {/* Mobile Search */}
              <div>
                <label className="mb-2 block text-xs font-semibold">
                  Search {collection.label}
                </label>
                <div className="flex items-center gap-2 rounded-xl border border-border px-3.5 py-2.5">
                  <Search size={16} className="shrink-0 text-muted" />
                  <input
                    type="search"
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    placeholder={collection.searchPlaceholder}
                    className="w-full bg-transparent text-sm outline-none"
                  />
                </div>
              </div>

              {/* Mobile Price */}
              <div>
                <label className="mb-2 block text-xs font-semibold">
                  Maximum price
                </label>
                <select
                  value={maxPrice}
                  onChange={(event) => handleMaxPriceChange(event.target.value)}
                  className="h-11 w-full rounded-xl border border-border bg-white px-3 text-sm outline-none"
                >
                  {PRICE_PRESETS.map((preset) => (
                    <option key={preset.label} value={preset.value}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Mobile Sizes */}
              <div>
                <p className="mb-2.5 text-xs font-semibold">Size</p>
                <div className="flex flex-wrap gap-2">
                  {availableSizes.map((sizeOption) => {
                    const isSelected = productSize === sizeOption;
                    return (
                      <button
                        key={sizeOption}
                        type="button"
                        onClick={() => handleSizeToggle(sizeOption)}
                        className={`h-9 min-w-11 rounded-full border px-3 text-xs font-semibold transition ${
                          isSelected
                            ? "border-black bg-black text-white"
                            : "border-border bg-white text-foreground"
                        }`}
                      >
                        {sizeOption}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mobile Color Swatches */}
              {renderColorSwatches()}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">Brand</label>
                  <select
                    value={brand}
                    onChange={(event) => {
                      setBrand(event.target.value);
                      setPage(0);
                    }}
                    className="h-11 w-full rounded-xl border border-border bg-white px-2.5 text-xs outline-none"
                  >
                    <option value="">All Brands</option>
                    {(facets.brands || []).map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold">Fit</label>
                  <select
                    value={fit}
                    onChange={(event) => {
                      setFit(event.target.value);
                      setPage(0);
                    }}
                    className="h-11 w-full rounded-xl border border-border bg-white px-2.5 text-xs outline-none"
                  >
                    <option value="">All Fits</option>
                    {(facets.fits || []).map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold">Discount</label>
                  <select
                    value={minDiscount}
                    onChange={(event) => {
                      setMinDiscount(event.target.value);
                      setPage(0);
                    }}
                    className="h-11 w-full rounded-xl border border-border bg-white px-2.5 text-xs outline-none"
                  >
                    {DISCOUNT_PRESETS.map((d) => (
                      <option key={d.label} value={d.value}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold">Rating</label>
                  <select
                    value={minRating}
                    onChange={(event) => {
                      setMinRating(event.target.value);
                      setPage(0);
                    }}
                    className="h-11 w-full rounded-xl border border-border bg-white px-2.5 text-xs outline-none"
                  >
                    {RATING_PRESETS.map((r) => (
                      <option key={r.label} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-7 flex gap-3 border-t border-border pt-4">
              <button
                type="button"
                onClick={clearAllFilters}
                className="flex-1 rounded-full border border-border py-3 text-sm font-semibold"
              >
                Clear all
              </button>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="flex-[1.6] rounded-full bg-black py-3 text-sm font-semibold text-white"
              >
                Show {totalElements} results
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
