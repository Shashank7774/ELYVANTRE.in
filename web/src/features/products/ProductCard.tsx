"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, Heart, ShoppingBag, Star } from "lucide-react";
import { useRef, useState } from "react";

import { useWishlist } from "@/context/WishlistContext";
import { useCart } from "@/context/CartContext";
import { getProductVariants, type ProductVariant } from "@/services/productService";
import { resolveProductImageUrl } from "@/lib/imageUtils";
import QuickViewModal from "@/features/products/QuickViewModal";

export type Product = {
  id: number;
  slug: string;
  name: string;
  brand: string;
  category: string;
  gender?: string | null;
  ageGroup?: string | null;
  subcategory?: string | null;
  description?: string | null;
  fabric?: string | null;
  fit?: string | null;
  washCare?: string | null;
  occasion?: string | null;
  modelInfo?: string | null;
  price: number;
  originalPrice: number;
  rating: number;
  reviews: number;
  imageUrl: string;
  badge?: string;
  stock: number;
};

type ProductCardProps = {
  product: Product;
};

export default function ProductCard({ product }: ProductCardProps) {
  const router = useRouter();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { addToCart, openCartDrawer } = useCart();

  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [heartPop, setHeartPop] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const [quickSizes, setQuickSizes] = useState<ProductVariant[]>([]);
  const fetchedSizesRef = useRef(false);

  const loadQuickSizes = () => {
    if (fetchedSizesRef.current) return;
    fetchedSizesRef.current = true;
    getProductVariants(product.slug)
      .then((data) => {
        const active = data.filter((v) => v.active && v.stock > 0);
        const bySize = new Map<string, ProductVariant>();
        for (const variant of active) {
          if (!bySize.has(variant.size)) bySize.set(variant.size, variant);
        }
        setQuickSizes(Array.from(bySize.values()).slice(0, 5));
      })
      .catch(() => {
        setQuickSizes([]);
      });
  };

  const isWishlisted = isInWishlist(product.id);
  const resolvedImage = resolveProductImageUrl(product.imageUrl);

  const discount =
    product.originalPrice > 0
      ? Math.round(
          ((product.originalPrice - product.price) / product.originalPrice) * 100
        )
      : 0;

  const handleWishlist = async () => {
    if (wishlistLoading) return;

    setWishlistLoading(true);
    setHeartPop(true);
    window.setTimeout(() => setHeartPop(false), 400);

    try {
      await toggleWishlist(product);
    } catch (error) {
      console.error("Wishlist update failed:", error);
    } finally {
      setWishlistLoading(false);
    }
  };

  return (
    <>
      <article className="group" onMouseEnter={loadQuickSizes}>
        <div className="relative">
          <Link
            href={`/products/${product.slug}`}
            className="card-sheen relative block aspect-[4/5] overflow-hidden rounded-2xl bg-[#f1efeb] shadow-sm transition-all duration-300 group-hover:shadow-xl group-hover:shadow-black/[0.08]"
          >
            {!imageLoaded && (
              <div className="skeleton-shimmer absolute inset-0" />
            )}

            <img
              src={resolvedImage}
              alt={product.name}
              onLoad={() => setImageLoaded(true)}
              onError={() => setImageLoaded(true)}
              className={`h-full w-full object-cover transition duration-700 ease-out group-hover:scale-105 ${
                imageLoaded ? "opacity-100" : "opacity-0"
              }`}
            />

            {product.badge && (
              <span className="absolute left-3 top-3 z-10 rounded-full border border-[#c6a77a]/35 bg-white/94 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#201e1b] shadow-sm backdrop-blur">
                {product.badge}
              </span>
            )}

            {discount > 0 && (
              <span className="absolute bottom-3 left-3 z-10 rounded-full bg-[#201e1b]/92 px-2.5 py-1 text-[10px] font-semibold tracking-[0.06em] text-[#f3e6cc] backdrop-blur transition-opacity duration-300 sm:group-hover:opacity-0">
                -{discount}%
              </span>
            )}
          </Link>

          {/* Desktop Hover Action Pills (Quick Size + Quick View) */}
          <div className="absolute inset-x-3 bottom-3 z-20 hidden translate-y-2 flex-col gap-1.5 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 sm:flex">
            {quickSizes.length > 0 && (
              <div className="flex flex-wrap justify-center gap-1 rounded-xl bg-white/95 p-1.5 shadow-md backdrop-blur">
                {quickSizes.map((variant) => (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => {
                      addToCart(product, variant, 1);
                      openCartDrawer();
                    }}
                    title={`Quick add size ${variant.size}`}
                    className="min-w-8 rounded-lg border border-border bg-white px-2 py-1 text-[10px] font-semibold text-[#171717] transition hover:border-black hover:bg-[#171717] hover:text-white"
                  >
                    {variant.size}
                  </button>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setQuickViewOpen(true)}
                className="btn-gloss flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-white/95 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#171717] shadow-md backdrop-blur transition hover:bg-[#171717] hover:text-white"
              >
                <Eye size={13} />
                Quick view
              </button>
              <button
                type="button"
                onClick={() => router.push(`/products/${product.slug}`)}
                aria-label="Open product page"
                className="btn-gloss flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#171717]/95 text-[#f3e6cc] shadow-md backdrop-blur transition hover:bg-black"
              >
                <ShoppingBag size={14} />
              </button>
            </div>
          </div>

          {/* Wishlist Heart Button with Pop Animation */}
          <button
            type="button"
            onClick={handleWishlist}
            disabled={wishlistLoading}
            aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
            aria-pressed={isWishlisted}
            className={`absolute right-2 top-2 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 shadow-md backdrop-blur transition-all duration-200 hover:scale-110 sm:right-3 sm:top-3 sm:h-10 sm:w-10 ${
              isWishlisted ? "text-red-500" : "text-neutral-700 hover:text-red-500"
            } ${wishlistLoading ? "opacity-60" : ""} ${heartPop ? "animate-heart-pop" : ""}`}
          >
            <Heart className={`h-4 w-4 sm:h-[18px] sm:w-[18px] ${isWishlisted ? "fill-red-500" : ""}`} />
          </button>

          {/* Mobile Quick View Trigger */}
          <button
            type="button"
            onClick={() => setQuickViewOpen(true)}
            className="absolute bottom-2 right-2 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[#171717] shadow-md backdrop-blur transition active:scale-95 sm:hidden"
            aria-label="Quick view product"
          >
            <ShoppingBag size={14} />
          </button>
        </div>

        <div className="pt-2.5 sm:pt-3.5">
          <div className="flex items-center justify-between gap-1.5 sm:gap-2">
            <p className="truncate text-[9px] font-semibold uppercase tracking-[0.14em] text-[#9a8060] sm:text-[10px] sm:tracking-[0.16em]">
              {product.brand}
            </p>

            {product.reviews > 0 ? (
              <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
                <Star size={11} className="fill-[#c6a77a] text-[#c6a77a]" />
                <span className="text-[10px] font-semibold text-neutral-800 sm:text-[11px]">
                  {product.rating}
                </span>
                <span className="hidden text-[10px] text-muted sm:inline">({product.reviews})</span>
              </div>
            ) : (
              <span className="shrink-0 rounded-full bg-[#f1efeb] px-1.5 py-0.5 text-[9px] font-semibold text-[#6f6252] sm:px-2 sm:text-[10px]">
                New
              </span>
            )}
          </div>

          <Link href={`/products/${product.slug}`} className="mt-1 block">
            <h3 className="line-clamp-1 text-[13px] font-medium text-[#201e1b] transition group-hover:text-[#9a8060] group-hover:underline group-hover:underline-offset-4 sm:text-sm">
              {product.name}
            </h3>
          </Link>

          <div className="mt-1 flex items-baseline gap-1.5 sm:mt-2 sm:gap-2">
            <span className="text-[13px] font-semibold text-[#171717] sm:text-sm">
              ₹{product.price.toLocaleString("en-IN")}
            </span>

            {product.originalPrice > product.price && (
              <span className="text-[11px] text-muted line-through sm:text-xs">
                ₹{product.originalPrice.toLocaleString("en-IN")}
              </span>
            )}
          </div>
        </div>
      </article>

      {quickViewOpen && (
        <QuickViewModal
          product={product}
          onClose={() => setQuickViewOpen(false)}
        />
      )}
    </>
  );
}
