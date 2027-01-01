"use client";

import { useEffect } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from "lucide-react";

import { useCart } from "@/context/CartContext";
import { resolveProductImageUrl } from "@/lib/imageUtils";

const FREE_DELIVERY_THRESHOLD = 999;

export default function MiniCartDrawer() {
  const {
    items,
    itemCount,
    subtotal,
    isCartDrawerOpen,
    closeCartDrawer,
    updateQuantity,
    removeFromCart,
  } = useCart();

  useEffect(() => {
    if (!isCartDrawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeCartDrawer();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [isCartDrawerOpen, closeCartDrawer]);

  if (!isCartDrawerOpen) return null;

  const remaining = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const progress = Math.min(100, Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100));
  const delivery = subtotal >= FREE_DELIVERY_THRESHOLD || subtotal === 0 ? 0 : 49;
  const total = subtotal + delivery;

  return (
    <div
      className="fixed inset-0 z-[80] flex justify-end bg-black/45 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag drawer"
    >
      <div
        className="flex-1"
        onClick={closeCartDrawer}
        aria-hidden="true"
      />

      <aside className="animate-drawer-in flex h-[100dvh] w-full max-w-md flex-col border-l border-white/60 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-2xl backdrop-blur-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/80 px-6 py-5">
          <div className="flex items-center gap-2.5">
            <ShoppingBag size={19} className="text-[#9a8060]" />
            <h2 className="text-base font-semibold tracking-tight">
              Your Bag
            </h2>
            <span className="rounded-full bg-[#f1efeb] px-2.5 py-0.5 text-xs font-semibold text-[#201e1b]">
              {itemCount}
            </span>
          </div>

          <button
            type="button"
            onClick={closeCartDrawer}
            aria-label="Close bag"
            className="flex h-9 w-9 items-center justify-center rounded-full transition hover:bg-neutral-100"
          >
            <X size={19} />
          </button>
        </div>

        {/* Glossy Free Delivery Progress Bar */}
        <div className="border-b border-border/70 bg-[#faf9f7] px-6 py-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#201e1b]">
            <Truck
              size={14}
              className={remaining === 0 ? "text-green-600" : "text-[#9a8060]"}
            />
            {remaining === 0 ? (
              <span className="text-green-700">
                FREE delivery unlocked!
              </span>
            ) : (
              <span>
                Add ₹{remaining.toLocaleString("en-IN")} more for{" "}
                <span className="text-[#9a8060]">FREE delivery</span>
              </span>
            )}
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#e9e3d8]">
            <div
              className={`progress-gloss h-full rounded-full transition-all duration-500 ease-out ${
                remaining === 0 ? "bg-green-600" : "bg-[#c6a77a]"
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#f1efeb] text-[#9a8060]">
                <ShoppingBag size={26} strokeWidth={1.5} />
              </div>
              <p className="mt-4 font-serif text-2xl italic text-[#201e1b]">
                Your bag is empty
              </p>
              <p className="mt-1.5 max-w-xs text-xs leading-5 text-muted">
                Explore our new season styles and add your favourites to your bag.
              </p>
              <Link
                href="/shop"
                onClick={closeCartDrawer}
                className="btn-gloss mt-6 inline-flex items-center gap-2 rounded-full bg-[#171717] px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-white"
              >
                Start shopping <ArrowRight size={14} />
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-border/70">
              {items.map((item) => {
                const stock = Number(item.variant?.stock ?? item.product.stock);
                const price = Number(item.variant?.priceOverride ?? item.product.price);
                return (
                  <li key={item.cartKey} className="flex gap-4 py-4">
                    <Link
                      href={`/products/${item.product.slug}`}
                      onClick={closeCartDrawer}
                      className="h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-secondary"
                    >
                      <img
                        src={resolveProductImageUrl(item.product.imageUrl)}
                        alt={item.product.name}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/products/${item.product.slug}`}
                            onClick={closeCartDrawer}
                            className="line-clamp-1 text-sm font-semibold text-[#201e1b] hover:underline"
                          >
                            {item.product.name}
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.cartKey)}
                            aria-label="Remove item"
                            className="text-neutral-400 transition hover:text-red-500"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>

                        {item.variant && (
                          <p className="mt-0.5 text-[11px] text-muted">
                            {item.variant.size} · {item.variant.color}
                          </p>
                        )}
                      </div>

                      <div className="mt-2 flex items-center justify-between">
                        <div className="flex h-8 items-center rounded-full border border-border bg-white">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.cartKey, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-secondary"
                          >
                            <Minus size={12} />
                          </button>
                          <span className="w-6 text-center text-xs font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={item.quantity >= stock}
                            onClick={() => updateQuantity(item.cartKey, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-secondary disabled:opacity-35"
                          >
                            <Plus size={12} />
                          </button>
                        </div>

                        <span className="text-sm font-semibold text-[#171717]">
                          ₹{(price * item.quantity).toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-border bg-[#faf9f7] px-6 py-5">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-muted">
                <span>Subtotal</span>
                <span>₹{subtotal.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between text-muted">
                <span>Delivery</span>
                <span>{delivery === 0 ? "FREE" : `₹${delivery}`}</span>
              </div>
              <div className="flex justify-between border-t border-border pt-2.5 text-base font-semibold text-[#171717]">
                <span>Total</span>
                <span>₹{total.toLocaleString("en-IN")}</span>
              </div>
            </div>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              <Link
                href="/cart"
                onClick={closeCartDrawer}
                className="flex h-11 items-center justify-center rounded-full border border-black/20 bg-white text-xs font-semibold uppercase tracking-[0.1em] text-[#171717] transition hover:border-black"
              >
                View Cart
              </Link>
              <Link
                href="/checkout"
                onClick={closeCartDrawer}
                className="btn-gloss-auto flex h-11 items-center justify-center gap-1.5 rounded-full bg-[#171717] text-xs font-semibold uppercase tracking-[0.1em] text-white shadow-lg shadow-black/15 transition hover:bg-[#2f2922]"
              >
                Checkout <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
