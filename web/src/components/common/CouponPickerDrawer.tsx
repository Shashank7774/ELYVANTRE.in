"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, Sparkles, Tag, TicketPercent, X } from "lucide-react";

import {
  getAvailableCoupons,
  type CouponResponse,
} from "@/services/couponService";

type CouponPickerDrawerProps = {
  open: boolean;
  onClose: () => void;
  subtotal: number;
  appliedCode?: string | null;
  onApply: (code: string) => void;
};

export default function CouponPickerDrawer({
  open,
  onClose,
  subtotal,
  appliedCode,
  onApply,
}: CouponPickerDrawerProps) {
  const [coupons, setCoupons] = useState<CouponResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);

    let cancelled = false;
    setLoading(true);
    setError("");
    getAvailableCoupons(0, 20)
      .then((page) => {
        if (!cancelled) setCoupons(page.content ?? []);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to load offers."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex justify-end bg-black/45 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-label="Available coupons"
    >
      <div className="flex-1" onClick={onClose} aria-hidden="true" />
      <aside className="animate-drawer-in flex h-[100dvh] w-full max-w-md flex-col border-l border-white/60 bg-white pb-[env(safe-area-inset-bottom)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-5">
          <div className="flex items-center gap-2.5">
            <TicketPercent size={20} className="text-[#9a8060]" />
            <div>
              <h2 className="text-base font-semibold tracking-tight">
                Available Coupons
              </h2>
              <p className="text-xs text-muted">
                Tap apply to save instantly on your order
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close coupons drawer"
            className="flex h-9 w-9 items-center justify-center rounded-full transition hover:bg-secondary"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted">
              <Loader2 size={18} className="animate-spin" /> Loading offers...
            </div>
          ) : error ? (
            <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          ) : coupons.length === 0 ? (
            <div className="py-16 text-center">
              <Tag size={28} className="mx-auto text-[#c6a77a]" />
              <p className="mt-3 font-serif text-2xl italic text-[#171717]">
                No active coupons right now
              </p>
              <p className="mt-1 text-xs text-muted">
                Check back soon for seasonal offers and member exclusives.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {coupons.map((coupon) => {
                const eligible = subtotal >= Number(coupon.minimumOrderAmount || 0);
                const shortfall = Math.max(
                  0,
                  Number(coupon.minimumOrderAmount || 0) - subtotal
                );
                const isApplied =
                  appliedCode?.toUpperCase() === coupon.code.toUpperCase();
                const benefit =
                  coupon.type === "PERCENTAGE"
                    ? `${coupon.discountValue}% OFF${
                        coupon.maximumDiscount
                          ? ` (up to ₹${Number(coupon.maximumDiscount).toLocaleString("en-IN")})`
                          : ""
                      }`
                    : `₹${Number(coupon.discountValue).toLocaleString("en-IN")} OFF`;

                return (
                  <div
                    key={coupon.id}
                    className={`rounded-2xl border p-4 transition ${
                      isApplied
                        ? "border-[#c6a77a] bg-[#faf6ef]"
                        : eligible
                        ? "border-border bg-white hover:border-[#c6a77a]/70"
                        : "border-border/70 bg-neutral-50/80 opacity-80"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[#c6a77a] bg-[#faf6ef] px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-[#171717]">
                            <Sparkles size={11} className="text-[#9a8060]" />
                            {coupon.code}
                          </span>
                          <span className="text-xs font-semibold text-emerald-700">
                            {benefit}
                          </span>
                        </div>
                        {coupon.description && (
                          <p className="mt-2 text-xs leading-5 text-muted">
                            {coupon.description}
                          </p>
                        )}
                        <p className="mt-2 text-[11px] text-neutral-500">
                          Min order: ₹
                          {Number(coupon.minimumOrderAmount || 0).toLocaleString(
                            "en-IN"
                          )}{" "}
                          • Expires{" "}
                          {new Date(coupon.expiresAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </p>
                        {!eligible && (
                          <p className="mt-1.5 text-[11px] font-medium text-amber-700">
                            Add ₹{shortfall.toLocaleString("en-IN")} more to unlock
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={!eligible || isApplied}
                        onClick={() => {
                          onApply(coupon.code);
                          onClose();
                        }}
                        className={`shrink-0 rounded-full px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] transition ${
                          isApplied
                            ? "bg-emerald-600 text-white"
                            : eligible
                            ? "btn-gloss bg-[#171717] text-white hover:bg-black"
                            : "cursor-not-allowed bg-neutral-200 text-neutral-500"
                        }`}
                      >
                        {isApplied ? (
                          <span className="inline-flex items-center gap-1">
                            <Check size={12} /> Applied
                          </span>
                        ) : (
                          "Apply"
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
