"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  Check,
  Minus,
  Plus,
  Ruler,
  Share2,
  ShoppingBag,
  Zap,
} from "lucide-react";
import { useRouter } from "next/navigation";

import type { Product } from "@/features/products/ProductCard";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { getProductVariants, type ProductVariant } from "@/services/productService";
import { subscribeStockAlert } from "@/services/stockAlertService";
import { getColorSwatchHex, isLightSwatch } from "@/lib/imageUtils";
import SizeGuideModal from "@/features/products/SizeGuideModal";
import PincodeChecker from "@/features/products/PincodeChecker";

type ProductActionsProps = { product: Product };

export default function ProductActions({ product }: ProductActionsProps) {
  const [quantity, setQuantity] = useState(1);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [loadingVariants, setLoadingVariants] = useState(true);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [added, setAdded] = useState(false);
  const [error, setError] = useState("");

  // Conversion UI states
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const mainButtonsRef = useRef<HTMLDivElement | null>(null);

  // Back-in-stock alert state
  const [notifyEmail, setNotifyEmail] = useState("");
  const [notifyBusy, setNotifyBusy] = useState(false);
  const [notifyStatus, setNotifyStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const { addToCart, openCartDrawer } = useCart();
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user?.email && !notifyEmail) {
      setNotifyEmail(user.email);
    }
  }, [user, notifyEmail]);

  useEffect(() => {
    let active = true;
    getProductVariants(product.slug)
      .then((data) => {
        if (!active) return;
        const activeVariants = data.filter((v) => v.active);
        setVariants(activeVariants);
        const firstInStock =
          activeVariants.find((v) => v.stock > 0) ?? activeVariants[0];
        setSelectedSize(firstInStock?.size ?? "");
        setSelectedColor(firstInStock?.color ?? "");
      })
      .catch((err) => {
        console.error(err);
        if (active) {
          setError("Unable to load size and color options. Please refresh.");
        }
      })
      .finally(() => {
        if (active) setLoadingVariants(false);
      });
    return () => {
      active = false;
    };
  }, [product.slug]);

  // Show sticky mobile Add-to-Cart bar once main action buttons scroll out of view.
  useEffect(() => {
    const target = mainButtonsRef.current;
    if (!target || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickyBar(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { threshold: 0 }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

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
  const price = selectedVariant?.priceOverride ?? product.price;
  const isOutOfStock =
    !loadingVariants &&
    ((variants.length > 0 && (!selectedVariant || stock <= 0)) ||
      (variants.length === 0 && stock <= 0));

  const addSelection = (openDrawer = true) => {
    setError("");
    if (loadingVariants) return;
    if (variants.length && !selectedVariant) {
      setError("This size and color combination is not available.");
      return;
    }
    if (stock <= 0) {
      setError("This selection is currently out of stock.");
      return;
    }
    if (quantity > stock) {
      setError(`Only ${stock} units are available.`);
      return;
    }
    addToCart(product, selectedVariant, quantity);
    setAdded(true);
    if (openDrawer) openCartDrawer();
    window.setTimeout(() => setAdded(false), 1500);
  };

  const buyNow = () => {
    addSelection(false);
    if (!variants.length || selectedVariant) router.push("/cart");
  };

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${product.name} | ELYVANTRE`,
          text: `Check out ${product.name} by ${product.brand} on ELYVANTRE`,
          url,
        });
        return;
      }
    } catch {
      // User cancelled share sheet or API unsupported; fall back to copy.
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleNotifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotifyStatus(null);
    const email = notifyEmail.trim();
    if (!email || !email.includes("@")) {
      setNotifyStatus({ type: "error", message: "Enter a valid email address." });
      return;
    }
    try {
      setNotifyBusy(true);
      await subscribeStockAlert({
        productId: product.id,
        variantId: selectedVariant?.id ?? null,
        size: selectedSize || null,
        color: selectedColor || null,
        email,
      });
      setNotifyStatus({
        type: "success",
        message: "We'll notify you as soon as this piece is back in stock.",
      });
    } catch (err) {
      setNotifyStatus({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Unable to subscribe right now.",
      });
    } finally {
      setNotifyBusy(false);
    }
  };

  return (
    <div className="mt-8 space-y-5">
      {loadingVariants ? (
        <p className="text-sm text-muted">Loading available options...</p>
      ) : variants.length > 0 ? (
        <>
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-sm font-semibold">
                Select size
                {selectedSize && (
                  <span className="ml-2 font-normal text-muted">
                    {selectedSize}
                  </span>
                )}
              </p>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9a8060] underline-offset-4 transition hover:text-[#171717] hover:underline"
              >
                <Ruler size={13} /> Size Guide
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {sizes.map((size) => {
                const match = variants.find(
                  (v) => v.size === size && v.color === selectedColor
                );
                const enabled = Boolean(match && match.stock > 0);
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => {
                      setSelectedSize(size);
                      setQuantity(1);
                      setNotifyStatus(null);
                    }}
                    className={`min-w-12 rounded-xl border px-4 py-2 text-sm font-medium transition ${
                      selectedSize === size
                        ? "border-black bg-black text-white shadow-sm"
                        : enabled
                        ? "border-border bg-white hover:border-black"
                        : "border-dashed border-neutral-300 bg-neutral-50 text-neutral-400"
                    }`}
                    title={enabled ? size : `${size} (Out of stock)`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold">
              Select color
              {selectedColor && (
                <span className="ml-2 font-normal text-muted">
                  {selectedColor}
                </span>
              )}
            </p>
            <div className="flex flex-wrap gap-2.5">
              {colors.map((color) => {
                const swatch = getColorSwatchHex(color);
                const light = isLightSwatch(swatch);
                const match = variants.find(
                  (v) => v.color === color && v.size === selectedSize
                );
                const available = Boolean(match && match.stock > 0);
                const isSelected = selectedColor === color;

                return (
                  <button
                    key={color}
                    type="button"
                    onClick={() => {
                      setSelectedColor(color);
                      setQuantity(1);
                      setNotifyStatus(null);
                    }}
                    className={`inline-flex items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3.5 text-xs font-medium transition ${
                      isSelected
                        ? "border-black bg-[#faf6ef] text-[#171717] ring-1 ring-black/20"
                        : available
                        ? "border-border bg-white hover:border-black"
                        : "border-dashed border-neutral-300 text-neutral-400"
                    }`}
                  >
                    <span
                      className={`inline-flex h-5 w-5 items-center justify-center rounded-full ${
                        light ? "border border-neutral-300" : ""
                      }`}
                      style={{ backgroundColor: swatch }}
                    >
                      {isSelected && (
                        <Check
                          size={11}
                          className={light ? "text-black" : "text-white"}
                        />
                      )}
                    </span>
                    {color}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="text-sm">
            <span className="font-semibold">Selected price: </span>₹
            {Number(price).toLocaleString("en-IN")}
            <span
              className={`ml-3 text-xs font-medium ${
                stock > 0
                  ? stock <= 5
                    ? "text-amber-700"
                    : "text-emerald-700"
                  : "text-red-600"
              }`}
            >
              {stock > 0
                ? stock <= 5
                  ? `Hurry, only ${stock} left!`
                  : `${stock} available`
                : "Out of stock"}
            </span>
          </div>
        </>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-muted">
            Standard sizing • Ready to dispatch
          </p>
          <button
            type="button"
            onClick={() => setSizeGuideOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9a8060] underline-offset-4 hover:underline"
          >
            <Ruler size={13} /> Size Guide
          </button>
        </div>
      )}

      {/* Quantity + Share Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-medium">Quantity</p>
          <div className="flex h-12 w-fit items-center overflow-hidden rounded-full border border-border">
            <button
              type="button"
              onClick={() => setQuantity((v) => Math.max(1, v - 1))}
              className="flex h-12 w-12 items-center justify-center hover:bg-secondary"
              aria-label="Decrease quantity"
            >
              <Minus size={17} />
            </button>
            <span className="flex w-12 justify-center text-sm font-semibold">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() =>
                setQuantity((v) => Math.min(v + 1, stock || product.stock || 1))
              }
              className="flex h-12 w-12 items-center justify-center hover:bg-secondary"
              aria-label="Increase quantity"
            >
              <Plus size={17} />
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleShare()}
          className="inline-flex h-11 items-center gap-2 rounded-full border border-border px-4 text-xs font-semibold text-neutral-700 transition hover:border-black hover:text-black"
        >
          {copiedLink ? (
            <>
              <Check size={14} className="text-emerald-600" />
              Link copied
            </>
          ) : (
            <>
              <Share2 size={14} />
              Share
            </>
          )}
        </button>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      {/* Main CTA Buttons */}
      <div ref={mainButtonsRef} className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => addSelection(true)}
          disabled={loadingVariants || isOutOfStock}
          className="btn-gloss flex h-14 items-center justify-center gap-2 rounded-full bg-black px-6 text-sm font-semibold text-white shadow-lg shadow-black/15 transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ShoppingBag size={19} />
          {isOutOfStock
            ? "Out of stock"
            : added
            ? "Added to cart ✓"
            : "Add to cart"}
        </button>
        <button
          type="button"
          onClick={buyNow}
          disabled={loadingVariants || isOutOfStock}
          className="btn-gloss flex h-14 items-center justify-center gap-2 rounded-full border border-black px-6 text-sm font-semibold transition hover:bg-black hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Zap size={18} />
          Buy now
        </button>
      </div>

      {/* Out-of-Stock Notify Me Form */}
      {isOutOfStock && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-amber-900">
            <Bell size={14} />
            Notify me when back in stock
          </p>
          <form onSubmit={handleNotifySubmit} className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              type="email"
              required
              value={notifyEmail}
              onChange={(e) => setNotifyEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-10 flex-1 rounded-full border border-amber-200 bg-white px-4 text-sm outline-none focus:border-black"
            />
            <button
              type="submit"
              disabled={notifyBusy}
              className="btn-gloss h-10 shrink-0 rounded-full bg-[#171717] px-5 text-xs font-semibold uppercase tracking-[0.1em] text-white disabled:opacity-60"
            >
              {notifyBusy ? "Saving..." : "Notify me"}
            </button>
          </form>
          {notifyStatus && (
            <p
              className={`mt-2 text-xs font-medium ${
                notifyStatus.type === "success"
                  ? "text-emerald-700"
                  : "text-red-600"
              }`}
            >
              {notifyStatus.message}
            </p>
          )}
        </div>
      )}

      {/* Pincode Delivery ETA & COD Checker */}
      <PincodeChecker />

      {/* Size Guide Modal */}
      <SizeGuideModal
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        gender={product.gender}
      />

      {/* Sticky Mobile Add-to-Cart Bar */}
      {showStickyBar && (
        <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 border-t border-[#e7e1d7] bg-white/95 px-4 py-2.5 shadow-2xl backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#171717]">
                {product.name}
              </p>
              <p className="text-sm font-bold text-[#171717]">
                ₹{Number(price).toLocaleString("en-IN")}
                {selectedSize ? (
                  <span className="ml-2 text-xs font-normal text-muted">
                    Size {selectedSize}
                  </span>
                ) : null}
              </p>
            </div>
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={() => addSelection(true)}
              className="btn-gloss inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-[#171717] px-5 text-xs font-semibold uppercase tracking-[0.1em] text-white disabled:opacity-50"
            >
              <ShoppingBag size={14} />
              {isOutOfStock ? "Sold out" : added ? "Added" : "Add to bag"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
