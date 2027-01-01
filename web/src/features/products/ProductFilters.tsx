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
  getProductFacets,
  getProductsPage,
  type ProductFacetsResponse,
} from "@/services/productService";
import {
  COLLECTIONS,
  PRICE_PRESETS,
  type CollectionKey,
} from "@/features/collections/collectionConfig";
import { getColorSwatchHex, isLightSwatch } from "@/lib/imageUtils";

export type CatalogSortOption =
  | "featured"
  | "price-low"
  | "price-high"
  | "rating"
  | "discount";

export type ProductFiltersProps = {
  products: Product[];
  routeBase?: string;
  initialTotalElements?: number;
  initialTotalPages?: number;
  initialFacets?: ProductFacetsResponse;
  initialSearch?: string;
  initialGender?: string;
  initialCategory?: string;
  initialProductSize?: string;
  initialColor?: string;
  initialBrand?: string;
  initialFit?: string;
  initialMinDiscount?: string;
  initialMinRating?: string;
  initialMaxPrice?: string;
  initialSort?: CatalogSortOption;
  initialPage?: number;
};

const PAGE_SIZE = 12;

const DEPARTMENT_TABS: { label: string; gender: string }[] = [
  { label: "All Clothing", gender: "" },
  ...(Object.keys(COLLECTIONS) as CollectionKey[]).map((key) => ({
    label: COLLECTIONS[key].label,
    gender: COLLECTIONS[key].gender,
  })),
];

const FALLBACK_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "3XL"];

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

export default function ProductFilters({
  products: initialProducts,
  routeBase = "/shop",
  initialTotalElements,
  initialTotalPages = 1,
  initialFacets = { subcategories: [], sizes: [], colors: [] },
  initialSearch = "",
  initialGender = "",
  initialCategory = "",
  initialProductSize = "",
  initialColor = "",
  initialBrand = "",
  initialFit = "",
  initialMinDiscount = "",
  initialMinRating = "",
  initialMaxPrice = "",
  initialSort = "featured",
  initialPage = 0,
}: ProductFiltersProps) {
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [totalElements, setTotalElements] = useState(
    initialTotalElements ?? initialProducts.length
  );
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [facets, setFacets] = useState<ProductFacetsResponse>(initialFacets);

  const [searchInput, setSearchInput] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [gender, setGender] = useState(initialGender);
  const [category, setCategory] = useState(
    initialCategory === "All" ? "" : initialCategory
  );
  const [productSize, setProductSize] = useState(initialProductSize);
  const [color, setColor] = useState(initialColor);
  const [brand, setBrand] = useState(initialBrand);
  const [fit, setFit] = useState(initialFit);
  const [minDiscount, setMinDiscount] = useState(initialMinDiscount);
  const [minRating, setMinRating] = useState(initialMinRating);
  const [maxPrice, setMaxPrice] = useState(initialMaxPrice);
  const [sort, setSort] = useState<CatalogSortOption>(initialSort);
  const [page, setPage] = useState(initialPage);

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isFirstFetchRef = useRef(true);
  const isFirstFacetRef = useRef(true);

  const availableSizes = useMemo(
    () => (facets.sizes.length > 0 ? facets.sizes : FALLBACK_SIZES),
    [facets.sizes]
  );

  // Lock body scroll while mobile drawer is open + close on ESC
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

  // Debounce search input only so dropdowns and pills react instantly
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const trimmed = searchInput.trim();
      setDebouncedSearch((current) => {
        if (current !== trimmed) {
          setPage(0);
        }
        return trimmed;
      });
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Refresh available sizes/colors whenever department changes
  useEffect(() => {
    if (isFirstFacetRef.current) {
      isFirstFacetRef.current = false;
      return;
    }

    let cancelled = false;
    getProductFacets(gender || undefined)
      .then((data) => {
        if (!cancelled) setFacets(data);
      })
      .catch(() => {
        // Keep previous facets gracefully if request fails
      });

    return () => {
      cancelled = true;
    };
  }, [gender]);

  // Fetch filtered products & sync URL query params (skips duplicate first SSR fetch)
  useEffect(() => {
    if (isFirstFetchRef.current) {
      isFirstFetchRef.current = false;
      return;
    }

    let cancelled = false;

    const params = new URLSearchParams();
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (gender) params.set("gender", gender);
    if (category) params.set("category", category);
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
    router.replace(query ? `${routeBase}?${query}` : routeBase, {
      scroll: false,
    });

    const loadProducts = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getProductsPage({
          search: debouncedSearch || undefined,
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
        });

        if (cancelled) return;
        setProducts(data.content);
        setTotalElements(data.totalElements);
        setTotalPages(data.totalPages);
      } catch (err) {
        if (cancelled) return;
        console.error("Failed to fetch filtered products:", err);
        setError("Unable to load products right now. Please try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadProducts();

    return () => {
      cancelled = true;
    };
  }, [
    debouncedSearch,
    gender,
    category,
    productSize,
    color,
    brand,
    fit,
    minDiscount,
    minRating,
    maxPrice,
    sort,
    page,
    routeBase,
    router,
  ]);

  const handleGenderChange = (nextGender: string) => {
    setGender(nextGender);
    setCategory("");
    setProductSize("");
    setColor("");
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

  const handleSortChange = (value: CatalogSortOption) => {
    setSort(value);
    setPage(0);
  };

  const clearFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setGender("");
    setCategory("");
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
    gender
      ? {
          key: "gender",
          label:
            DEPARTMENT_TABS.find(
              (t) => t.gender.toLowerCase() === gender.toLowerCase()
            )?.label || gender,
          onRemove: () => handleGenderChange(""),
        }
      : null,
    category
      ? {
          key: "category",
          label: category,
          onRemove: () => {
            setCategory("");
            setPage(0);
          },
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
                aria-pressed={isSelected}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                  isSelected
                    ? "border-black bg-black text-white"
                    : "border-border bg-white text-foreground hover:border-black/50"
                }`}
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
    <div className="space-y-8">
      {/* Department Quick-Switch Pills */}
      <div
        role="tablist"
        aria-label="Filter by department"
        className="flex gap-2.5 overflow-x-auto pb-1"
      >
        {DEPARTMENT_TABS.map((tab) => {
          const isActive =
            gender.trim().toLowerCase() === tab.gender.toLowerCase();
          return (
            <button
              key={tab.label}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleGenderChange(tab.gender)}
              className={`btn-gloss shrink-0 rounded-full border px-5 py-2.5 text-xs font-semibold transition ${
                isActive
                  ? "border-black bg-[#171717] text-white shadow-md shadow-black/15"
                  : "border-[#e5dfd5] bg-white text-[#201e1b] hover:border-[#c6a77a]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Mobile Sticky Filter + Sort Bar */}
      <div className="sticky top-[76px] z-30 -mx-5 flex items-center justify-between gap-3 border-y border-border bg-background/95 px-5 py-3 backdrop-blur-md lg:hidden">
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-white px-4 text-xs font-semibold text-[#201e1b] shadow-sm active:scale-95"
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
            handleSortChange(event.target.value as CatalogSortOption)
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

      {/* Desktop Inline Filters */}
      <section className="hidden rounded-2xl border border-[#e7e1d7] bg-white p-5 shadow-sm lg:block">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal size={18} className="text-[#9a8060]" />
            <h2 className="text-sm font-semibold">Search & Filter</h2>
          </div>

          {activeFilters.length > 0 && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-semibold underline underline-offset-4 transition hover:text-muted"
            >
              Clear all
            </button>
          )}
        </div>

        <div className="grid gap-4 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <label
              htmlFor="catalog-search"
              className="mb-2 block text-xs font-semibold"
            >
              Search products
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-border px-3.5 py-2.5 transition focus-within:border-[#9a8060]">
              <Search size={16} className="shrink-0 text-muted" />
              <input
                id="catalog-search"
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search shirts, kurtis, jeans, rompers, brands..."
                className="w-full bg-transparent text-sm outline-none placeholder:text-muted"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="catalog-max-price"
              className="mb-2 block text-xs font-semibold"
            >
              Maximum price
            </label>
            <select
              id="catalog-max-price"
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
            <label
              htmlFor="catalog-sort"
              className="mb-2 block text-xs font-semibold"
            >
              Sort by
            </label>
            <select
              id="catalog-sort"
              value={sort}
              onChange={(event) =>
                handleSortChange(event.target.value as CatalogSortOption)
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
                    aria-pressed={isSelected}
                    className={`h-9 min-w-11 rounded-full border px-3 text-xs font-semibold transition ${
                      isSelected
                        ? "border-black bg-black text-white shadow-sm"
                        : "border-border bg-white text-foreground hover:border-black"
                    }`}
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
            <label htmlFor="catalog-brand" className="mb-1.5 block text-xs font-semibold">
              Brand
            </label>
            <select
              id="catalog-brand"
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
            <label htmlFor="catalog-fit" className="mb-1.5 block text-xs font-semibold">
              Fit
            </label>
            <select
              id="catalog-fit"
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
            <label htmlFor="catalog-discount" className="mb-1.5 block text-xs font-semibold">
              Discount
            </label>
            <select
              id="catalog-discount"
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
            <label htmlFor="catalog-rating" className="mb-1.5 block text-xs font-semibold">
              Customer Rating
            </label>
            <select
              id="catalog-rating"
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

      {/* Active pills on Mobile */}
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

      {/* Result count */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">
          {loading
            ? "Finding matching products..."
            : `Showing ${products.length} of ${totalElements} products`}
        </p>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Products or Glossy Shimmer Skeleton */}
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
          <h3 className="text-xl font-semibold">No products found</h3>
          <p className="mt-2 text-sm text-muted">
            Try changing your department, size, color, price, or search term.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="btn-gloss mt-6 rounded-full bg-black px-6 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800"
          >
            Clear all filters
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

      {/* Mobile Slide-Up Filter Bottom Sheet */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/45 backdrop-blur-[2px] lg:hidden">
          <div
            className="flex-1"
            onClick={() => setMobileDrawerOpen(false)}
            aria-hidden="true"
          />
          <div className="animate-sheet-up max-h-[85vh] overflow-y-auto rounded-t-[2rem] bg-white px-5 pb-8 pt-4 shadow-2xl">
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
              <div>
                <label className="mb-2 block text-xs font-semibold">
                  Search products
                </label>
                <div className="flex items-center gap-2 rounded-xl border border-border px-3.5 py-2.5">
                  <Search size={16} className="shrink-0 text-muted" />
                  <input
                    type="search"
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    placeholder="Search shirts, kurtis, jeans..."
                    className="w-full bg-transparent text-sm outline-none"
                  />
                </div>
              </div>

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
                onClick={clearFilters}
                className="flex-1 rounded-full border border-border py-3 text-sm font-semibold"
              >
                Clear all
              </button>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="btn-gloss flex-[1.6] rounded-full bg-black py-3 text-sm font-semibold text-white"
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
