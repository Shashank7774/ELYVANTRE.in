"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { CheckCircle2, ShoppingBag, X } from "lucide-react";

import { useCart } from "@/context/CartContext";

export default function GlobalCartToast() {
  const pathname = usePathname();
  const { cartNotice, clearCartNotice, openCartDrawer } = useCart();

  useEffect(() => {
    if (!cartNotice) return;
    const timer = window.setTimeout(() => {
      clearCartNotice();
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [cartNotice, clearCartNotice]);

  // Cart page already renders its own dedicated toast
  if (!cartNotice || pathname === "/cart") return null;

  const isProductPage = pathname.startsWith("/products/");

  return (
    <div
      className={`animate-toast-in fixed left-1/2 z-[90] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 lg:bottom-6 lg:left-auto lg:right-6 lg:translate-x-0 ${
        isProductPage
          ? "bottom-[calc(9.5rem+env(safe-area-inset-bottom))]"
          : "bottom-[calc(5rem+env(safe-area-inset-bottom))]"
      }`}
      role="status"
      aria-live="polite"
    >
      <div className="banner-sheen flex items-center gap-3 rounded-2xl border border-[#c6a77a]/35 bg-[#171717]/95 px-4 py-3.5 text-white shadow-2xl shadow-black/30 backdrop-blur-xl">
        <CheckCircle2 size={18} className="shrink-0 text-[#e0c69a]" />
        <p className="min-w-0 flex-1 truncate text-xs font-medium text-white/95">
          {cartNotice}
        </p>
        <button
          type="button"
          onClick={() => {
            clearCartNotice();
            openCartDrawer();
          }}
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#e9dfd0] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#171717] transition hover:bg-white"
        >
          <ShoppingBag size={11} />
          Bag
        </button>
        <button
          type="button"
          onClick={clearCartNotice}
          aria-label="Dismiss notification"
          className="shrink-0 rounded-full p-1 text-white/50 transition hover:text-white"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
