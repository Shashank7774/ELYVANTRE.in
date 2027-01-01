"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, LoaderCircle, ShoppingBag, Star, X } from "lucide-react";

import type { Product } from "@/features/products/ProductCard";
import { useCart } from "@/context/CartContext";
import {
  getProductVariants,
  type ProductVariant,
} from "@/services/productService";
import {
  getColorSwatchHex,
  isLightSwatch,
  resolveProductImageUrl,
} from "@/lib/imageUtils";

type QuickViewModalProps = {
  product: Product;
  onClose: () => void;
};

export default function QuickViewModal({
  product,
  onClose,
}: QuickViewModalProps) {
  const { addToCart, openCartDrawer } = useCart();

  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  useEffect(() => {
    let active = true;
    getProductVariants(product.slug)
      .then((data) => {
        if (!active) return;
        const activeVariants = data.filter((v) => v.active);
        setVariants(activeVariants);
        const firstInStock =
          activeVariants.find((v) => v.stock > 0) || activeVariants[0];
        if (firstInStock) {
          setSelectedSize(firstInStock.size);
          setSelectedColor(firstInStock.color);
        }
      })
      .catch(() => {
        if (active) setError("Could not load variant options.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [product.slug]);

  const sizes = useMemo(
    () => Array.from(new Set(variants.map((v) => v.size))),
    [variants]
  );
  const colors = useMemo(
    () => Array.from(new Set(variants.map((v) => v.color))),
    [variants]
  );

  const selectedVariant = variants.find(
    (v) => v.size === selectedSize && v.color === selectedColor
  );
  const stock = variants.length
    ? Number(selectedVariant?.stock ?? 0)
    : product.stock;
  const price = Number(selectedVariant?.priceOverride ?? product.price);
  const discount =
    product.originalPrice > price
      ? Math.round(((product.originalPrice - price) / product.originalPrice) * 100)
      : 0;

  const handleAdd = () => {
    setError("");
    if (variants.length > 0 && !selectedVariant) {
      setError("Please select an available size & color.");
      return;
    }
    if (stock <= 0) {
      setError("This selection is out of stock.");
      return;
    }
    addToCart(product, selectedVariant, 1);
    onClose();
    openCartDrawer();
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view ${product.name}`}
      onClick={onClose}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="animate-modal-in relative grid max-h-[90dvh] w-full max-w-3xl overflow-y-auto overscroll-contain rounded-[1.75rem] border border-white/60 bg-white shadow-2xl sm:rounded-[2rem] md:grid-cols-2"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quick view"
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-black shadow-md transition hover:scale-105"
        >
          <X size={18} />
        </button>

        {/* Image */}
        <div className="relative aspect-[4/5] bg-[#f1efeb] md:aspect-auto md:min-h-[420px]">
          <img
            src={resolveProductImageUrl(product.imageUrl)}
            alt={product.name}
            className="h-full w-full object-cover"
          />
          {discount > 0 && (
            <span className="absolute bottom-4 left-4 rounded-full bg-[#201e1b] px-3 py-1 text-[11px] font-semibold text-[#e9dfd0]">
              -{discount}%
            </span>
          )}
        </div>

        {/* Details */}
        <div className="flex flex-col justify-between p-6 sm:p-7">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9a8060]">
              {product.brand}
            </p>
            <h2 className="mt-1.5 text-2xl font-semibold tracking-[-0.03em] text-[#201e1b]">
              {product.name}
            </h2>

            <div className="mt-2.5 flex items-center gap-2">
              {product.reviews > 0 ? (
                <>
                  <Star size={14} className="fill-[#c6a77a] text-[#c6a77a]" />
                  <span className="text-xs font-semibold">{product.rating}</span>
                  <span className="text-xs text-muted">({product.reviews})</span>
                </>
              ) : (
                <span className="rounded-full bg-[#f1efeb] px-2.5 py-0.5 text-[10px] font-semibold text-[#6f6252]">
                  New arrival
                </span>
              )}
            </div>

            <div className="mt-4 flex items-baseline gap-2.5">
              <span className="text-2xl font-semibold text-[#171717]">
                ₹{price.toLocaleString("en-IN")}
              </span>
              {product.originalPrice > price && (
                <span className="text-sm text-muted line-through">
                  ₹{product.originalPrice.toLocaleString("en-IN")}
                </span>
              )}
            </div>

            <div className="mt-5 space-y-4">
              {loading ? (
                <div className="flex items-center gap-2 text-xs text-muted">
                  <LoaderCircle size={14} className="animate-spin" />
                  Loading sizes & colors...
                </div>
              ) : variants.length > 0 ? (
                <>
                  <div>
                    <p className="mb-2 text-xs font-semibold">Size</p>
                    <div className="flex flex-wrap gap-2">
                      {sizes.map((size) => {
                        const enabled = variants.some(
                          (v) => v.size === size && v.color === selectedColor && v.stock > 0
                        );
                        return (
                          <button
                            key={size}
                            type="button"
                            disabled={!enabled}
                            onClick={() => setSelectedSize(size)}
                            className={`min-w-10 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                              selectedSize === size
                                ? "border-black bg-black text-white"
                                : "border-border hover:border-black"
                            } disabled:cursor-not-allowed disabled:opacity-30`}
                          >
                            {size}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-semibold">Color</p>
                    <div className="flex flex-wrap gap-2">
                      {colors.map((color) => {
                        const hex = getColorSwatchHex(color);
                        const light = isLightSwatch(hex);
                        const enabled = variants.some(
                          (v) => v.color === color && v.size === selectedSize && v.stock > 0
                        );
                        return (
                          <button
                            key={color}
                            type="button"
                            disabled={!enabled}
                            onClick={() => setSelectedColor(color)}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                              selectedColor === color
                                ? "border-black bg-black text-white"
                                : "border-border hover:border-black"
                            } disabled:cursor-not-allowed disabled:opacity-30`}
                          >
                            <span
                              className={`h-3 w-3 rounded-full ${
                                light ? "border border-neutral-300" : ""
                              }`}
                              style={{ backgroundColor: hex }}
                            />
                            {color}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-xs text-muted">
                  {stock > 0 ? `In stock (${stock} available)` : "Out of stock"}
                </p>
              )}

              {error && <p className="text-xs text-red-600">{error}</p>}
            </div>
          </div>

          <div className="mt-6 space-y-2.5 border-t border-border pt-4">
            <button
              type="button"
              onClick={handleAdd}
              disabled={loading || stock <= 0 || (variants.length > 0 && !selectedVariant)}
              className="btn-gloss flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#171717] text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-[#2d2720] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ShoppingBag size={16} />
              Add to Bag
            </button>

            <Link
              href={`/products/${product.slug}`}
              onClick={onClose}
              className="flex h-10 w-full items-center justify-center gap-1.5 text-xs font-semibold text-[#201e1b] underline underline-offset-4 transition hover:text-[#9a8060]"
            >
              View full product details <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
