"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Loader2,
  Package,
  Search,
  Truck,
  XCircle,
} from "lucide-react";

import { resolveProductImageUrl } from "@/lib/imageUtils";

const API_BASE_URL = `${
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081"
}/api`;

type TrackOrderItem = {
  productName: string;
  productSlug: string;
  productImageUrl: string;
  variantSize?: string | null;
  variantColor?: string | null;
  unitPrice: number;
  quantity: number;
};

type TrackOrderResult = {
  orderNumber: string;
  status: string;
  trackingId?: string | null;
  city: string;
  state: string;
  paymentMethod: string;
  total: number;
  createdAt: string;
  updatedAt: string;
  deliveredAt?: string | null;
  items: TrackOrderItem[];
};

const STEPS = [
  { key: "PLACED", label: "Order Placed" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "PROCESSING", label: "Packed" },
  { key: "SHIPPED", label: "Shipped" },
  { key: "OUT_FOR_DELIVERY", label: "Out for Delivery" },
  { key: "DELIVERED", label: "Delivered" },
];

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<TrackOrderResult | null>(null);

  const handleTrack = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setOrder(null);

    try {
      setLoading(true);
      const csrfRes = await fetch(`${API_BASE_URL}/auth/csrf`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      if (!csrfRes.ok) throw new Error("Unable to initialize security.");
      const cookie = document.cookie
        .split(";")
        .find((c) => c.trim().startsWith("XSRF-TOKEN="));
      const csrfHeaders: Record<string, string> = cookie
        ? {
            "X-XSRF-TOKEN": decodeURIComponent(
              cookie.split("=").slice(1).join("=").trim()
            ),
          }
        : {};

      const res = await fetch(`${API_BASE_URL}/orders/track`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", ...csrfHeaders },
        body: JSON.stringify({
          orderNumber: orderNumber.trim(),
          email: email.trim().toLowerCase(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          data?.message || "No order found matching those details."
        );
      }
      setOrder(data as TrackOrderResult);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to track your order."
      );
    } finally {
      setLoading(false);
    }
  };

  const activeStepIndex = order
    ? STEPS.findIndex((s) => s.key === order.status)
    : -1;
  const isCancelled = order?.status === "CANCELLED";

  return (
    <main className="min-h-[75vh] bg-[#faf9f7] px-4 py-12 sm:px-8 lg:py-16">
      <div className="mx-auto max-w-3xl space-y-8">
        <div className="text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#9a8060]">
            ELYVANTRE ORDER LOOKUP
          </p>
          <h1 className="mt-2 font-serif text-4xl font-normal italic text-[#171717] sm:text-5xl">
            Track Your Order
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm text-muted">
            Enter your Order Number and checkout Email to check your live order
            status without signing in.
          </p>
        </div>

        <form
          onSubmit={handleTrack}
          className="rounded-3xl border border-[#e7e1d7] bg-white p-6 shadow-sm sm:p-8"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="track-order-number"
                className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted"
              >
                Order Number
              </label>
              <input
                id="track-order-number"
                type="text"
                required
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="e.g. ORD-20270101-..."
                className="h-12 w-full rounded-xl border border-[#dfd8cc] bg-[#fcfbf9] px-4 text-sm outline-none focus:border-[#9a8060] focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="track-email"
                className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-muted"
              >
                Email Address
              </label>
              <input
                id="track-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-12 w-full rounded-xl border border-[#dfd8cc] bg-[#fcfbf9] px-4 text-sm outline-none focus:border-[#9a8060] focus:bg-white"
              />
            </div>
          </div>

          {error && (
            <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#171717] px-8 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-[#2c2a27] disabled:opacity-60 sm:w-auto"
          >
            {loading ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <Search size={15} />
            )}
            {loading ? "Checking..." : "Track Order"}
          </button>
        </form>

        {order && (
          <section className="space-y-6 rounded-3xl border border-[#e7e1d7] bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/70 pb-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                  Order Number
                </p>
                <h2 className="mt-1 font-mono text-lg font-bold text-[#171717]">
                  {order.orderNumber}
                </h2>
                <p className="mt-1 text-xs text-muted">
                  Placed on{" "}
                  {new Date(order.createdAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}{" "}
                  • Delivering to {order.city}, {order.state}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                    isCancelled
                      ? "bg-red-100 text-red-700"
                      : order.status === "DELIVERED"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-[#f4efe7] text-[#6f5838]"
                  }`}
                >
                  {isCancelled ? <XCircle size={14} /> : <Truck size={14} />}
                  {order.status.replaceAll("_", " ")}
                </span>
                {order.trackingId && (
                  <p className="mt-2 font-mono text-xs text-neutral-600">
                    AWB / Tracking: {order.trackingId}
                  </p>
                )}
              </div>
            </div>

            {!isCancelled && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
                {STEPS.map((step, idx) => {
                  const done =
                    activeStepIndex >= 0
                      ? idx <= activeStepIndex
                      : order.status === "RETURN_REQUESTED" ||
                        order.status === "RETURNED" ||
                        order.status === "REFUNDED";
                  return (
                    <div
                      key={step.key}
                      className={`rounded-2xl border p-3 text-center transition ${
                        done
                          ? "border-[#c6a77a] bg-[#faf6ef] text-[#171717]"
                          : "border-border bg-white text-muted"
                      }`}
                    >
                      <CheckCircle2
                        size={18}
                        className={`mx-auto mb-1.5 ${
                          done ? "text-[#9a8060]" : "text-neutral-300"
                        }`}
                      />
                      <p className="text-[11px] font-semibold leading-tight">
                        {step.label}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="space-y-3">
              <h3 className="flex items-center gap-2 text-sm font-bold text-[#171717]">
                <Package size={16} className="text-[#9a8060]" /> Items in Order
              </h3>
              <div className="divide-y divide-border/70">
                {order.items.map((item, idx) => (
                  <div
                    key={`${item.productSlug}-${idx}`}
                    className="flex items-center gap-3 py-3"
                  >
                    <img
                      src={resolveProductImageUrl(item.productImageUrl)}
                      alt={item.productName}
                      className="h-14 w-12 shrink-0 rounded-xl border border-border object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/products/${item.productSlug}`}
                        className="truncate text-sm font-semibold text-[#171717] hover:underline"
                      >
                        {item.productName}
                      </Link>
                      <p className="text-xs text-muted">
                        Qty {item.quantity}
                        {item.variantSize ? ` • Size ${item.variantSize}` : ""}
                        {item.variantColor ? ` • ${item.variantColor}` : ""}
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-semibold text-[#171717]">
                      ₹{(item.unitPrice * item.quantity).toLocaleString("en-IN")}
                    </p>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between border-t border-border/70 pt-4 text-sm font-bold">
                <span>Total ({order.paymentMethod})</span>
                <span>₹{order.total.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
