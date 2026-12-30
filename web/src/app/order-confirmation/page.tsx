"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  CreditCard,
  MapPin,
  Package,
  Printer,
  ShoppingBag,
  Truck,
  XCircle,
  ArrowRight,
  ImageOff,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import {
  getOrderByOrderNumber,
  type OrderResponse,
} from "@/services/orderService";
import { resolveProductImageUrl } from "@/lib/imageUtils";

const moneyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatMoney(value: number) {
  return moneyFormatter.format(Number.isFinite(value) ? value : 0);
}

function formatStatus(status: string): string {
  return status
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/^./, (c) => c.toUpperCase());
}

function formatCityState(city?: string, state?: string): string {
  const rawParts = [city, state]
    .filter(Boolean)
    .flatMap((part) => String(part).split(","))
    .map((p) => p.trim())
    .filter(Boolean);

  const seen = new Set<string>();
  const deduped: string[] = [];
  for (const part of rawParts) {
    const key = part.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push(part);
    }
  }
  return deduped.join(", ");
}

const ORDER_STEPS = [
  { key: "PLACED", label: "Order Placed", icon: CheckCircle2 },
  { key: "CONFIRMED", label: "Confirmed", icon: ClipboardCheck },
  { key: "SHIPPED", label: "Shipped", icon: Truck },
  { key: "DELIVERED", label: "Delivered", icon: Package },
] as const;

function OrderItemThumb({
  imageUrl,
  alt,
}: {
  imageUrl: string;
  alt: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = resolveProductImageUrl(imageUrl);

  if (!src || failed) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#f1efeb] text-neutral-400">
        <ImageOff size={20} strokeWidth={1.5} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
    />
  );
}

export default function OrderConfirmationPage() {
  const router = useRouter();
  const { isLoading: isAuthLoading, isAuthenticated } = useAuth();

  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isAuthLoading) return;

    if (!isAuthenticated) {
      router.replace("/login?redirect=%2Faccount%2Forders");
      return;
    }

    let cancelled = false;

    async function loadOrder() {
      const params = new URLSearchParams(window.location.search);
      const requestedOrderNumber = params.get("orderId")?.trim() || "";

      if (!requestedOrderNumber) {
        if (!cancelled) {
          setError("Order ID is missing.");
          setIsLoading(false);
        }
        return;
      }

      try {
        if (!cancelled) {
          setIsLoading(true);
          setError("");
        }

        const response = await getOrderByOrderNumber(requestedOrderNumber);
        if (!cancelled) setOrder(response);
      } catch (err) {
        console.error("Failed to load order:", err);
        if (!cancelled) {
          setError(
            err instanceof Error && err.message
              ? err.message
              : "Unable to load your order."
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void loadOrder();

    return () => {
      cancelled = true;
    };
  }, [isAuthLoading, isAuthenticated, router]);

  async function handleCopyOrderId(orderNumber: string) {
    try {
      await navigator.clipboard.writeText(orderNumber);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  }

  if (isAuthLoading || isLoading) {
    return (
      <main className="min-h-[75vh] bg-background px-5 py-10 sm:px-8 lg:px-10 lg:py-14">
        <div className="mx-auto max-w-5xl space-y-6">
          <div className="skeleton-shimmer h-64 w-full rounded-[2rem]" />
          <div className="skeleton-shimmer h-28 w-full rounded-3xl" />
          <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
            <div className="skeleton-shimmer h-64 rounded-3xl" />
            <div className="skeleton-shimmer h-80 rounded-3xl" />
          </div>
        </div>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="grid min-h-[70vh] place-items-center bg-background px-5">
        <div className="rounded-[2rem] border border-[#e7e1d7] bg-white p-10 text-center shadow-sm">
          <Package size={38} className="mx-auto text-[#9a8060]" />
          <h1 className="mt-4 text-2xl font-semibold">Login required</h1>
          <p className="mt-2 text-sm text-muted">
            Please sign in to view your order details.
          </p>
        </div>
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="grid min-h-[70vh] place-items-center bg-background px-5 py-16">
        <div className="w-full max-w-lg rounded-[2rem] border border-[#e7e1d7] bg-white p-10 text-center shadow-sm">
          <Package size={44} className="mx-auto text-[#9a8060]" />
          <h1 className="mt-5 font-serif text-3xl italic text-[#201e1b]">
            Order not found
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted">
            {error || "We couldn't find this order in your account."}
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/account/orders"
              className="btn-gloss inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#171717] px-6 text-xs font-semibold uppercase tracking-[0.1em] text-[#f3e6cc]"
            >
              <Package size={15} />
              My Orders
            </Link>
            <Link
              href="/shop"
              className="inline-flex h-11 items-center justify-center rounded-full border border-border bg-white px-6 text-xs font-semibold uppercase tracking-[0.1em] transition hover:border-black"
            >
              Continue shopping
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const formattedDate = new Date(order.createdAt).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const normalizedStatus = (order.status || "PLACED").toUpperCase();
  const isCancelled = normalizedStatus === "CANCELLED";
  const currentStepIdx = ORDER_STEPS.findIndex((s) => s.key === normalizedStatus);
  const activeStep = currentStepIdx >= 0 ? currentStepIdx : 0;
  const progressWidth =
    ORDER_STEPS.length > 1 ? (activeStep / (ORDER_STEPS.length - 1)) * 100 : 0;

  const formattedCityState = formatCityState(order.city, order.state);
  const totalQuantity = order.items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <main className="min-h-screen bg-background px-5 py-10 sm:px-8 lg:px-10 lg:py-14">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Luxury Glossy Confirmation Hero */}
        <section className="banner-sheen animate-fade-up relative overflow-hidden rounded-[2rem] bg-[#171717] px-6 py-12 text-center text-white shadow-2xl shadow-black/15 sm:px-12 sm:py-14">
          <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border border-[#c6a77a]/25" />
          <div className="pointer-events-none absolute -bottom-28 left-10 h-64 w-64 rounded-full bg-[#c6a77a]/10 blur-3xl" />

          <div className="relative z-10 flex flex-col items-center">
            <div
              className={`flex h-16 w-16 items-center justify-center rounded-full shadow-lg ${
                isCancelled
                  ? "bg-red-500/20 text-red-300 ring-1 ring-red-400/40"
                  : "bg-[#c6a77a]/20 text-[#f3e6cc] ring-1 ring-[#c6a77a]/50"
              }`}
            >
              {isCancelled ? (
                <XCircle size={32} strokeWidth={1.7} />
              ) : (
                <CheckCircle2 size={32} strokeWidth={1.7} />
              )}
            </div>

            <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#d2b991]">
              {isCancelled ? "Order Cancelled" : "Order Confirmed"}
            </p>

            <h1 className="mt-2.5 text-4xl font-semibold tracking-[-0.05em] sm:text-5xl">
              {isCancelled ? (
                "This order was cancelled."
              ) : (
                <>
                  Thank you for your{" "}
                  <span className="text-gold-shimmer-dark font-serif font-normal italic">
                    order.
                  </span>
                </>
              )}
            </h1>

            <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-white/65">
              {isCancelled
                ? "If you have questions about refunds or replacements, visit your orders page."
                : "Your order has been placed successfully. We’ll keep you updated at every step until it reaches your doorstep."}
            </p>

            {/* Copyable Order Number Pill */}
            <button
              type="button"
              onClick={() => void handleCopyOrderId(order.orderNumber)}
              title="Click to copy order number"
              className="mt-6 inline-flex items-center gap-3 rounded-full border border-white/15 bg-white/[0.08] px-5 py-2.5 text-xs backdrop-blur transition hover:border-[#c6a77a]/60 hover:bg-white/[0.12]"
            >
              <span className="text-white/55">Order ID</span>
              <span className="font-mono text-sm font-semibold tracking-wide text-[#f3e6cc]">
                {order.orderNumber}
              </span>
              {copied ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  <Check size={11} /> Copied
                </span>
              ) : (
                <Copy size={14} className="text-white/55" />
              )}
            </button>

            <p className="mt-3 text-[11px] text-white/45">
              Placed on {formattedDate}
            </p>
          </div>
        </section>

        {/* Visual Order Progress Stepper */}
        {!isCancelled && (
          <section className="animate-fade-up delay-75 rounded-3xl border border-[#e7e1d7] bg-white px-5 py-6 shadow-sm sm:px-8">
            <div className="relative">
              <div className="absolute left-6 right-6 top-5 hidden h-0.5 bg-[#ebe6de] sm:block">
                <div
                  className="progress-gloss h-full bg-[#c6a77a] transition-all duration-700"
                  style={{ width: `${progressWidth}%` }}
                />
              </div>

              <div className="relative grid grid-cols-2 gap-5 sm:grid-cols-4">
                {ORDER_STEPS.map((step, idx) => {
                  const Icon = step.icon;
                  const completed = idx <= activeStep;
                  return (
                    <div
                      key={step.key}
                      className="flex flex-col items-center text-center"
                    >
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition ${
                          completed
                            ? "border-[#c6a77a] bg-[#171717] text-[#f3e6cc] shadow-sm"
                            : "border-[#e5dfd5] bg-[#faf9f7] text-neutral-400"
                        }`}
                      >
                        <Icon size={17} />
                      </span>
                      <p
                        className={`mt-2.5 text-xs font-semibold ${
                          completed ? "text-[#171717]" : "text-muted"
                        }`}
                      >
                        {step.label}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Main 2-Column Content (items-start eliminates giant empty white box!) */}
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
          {/* Order Items */}
          <section className="animate-fade-up delay-150 rounded-3xl border border-[#e7e1d7] bg-white p-6 shadow-sm sm:p-8">
            <div className="flex items-center justify-between gap-3 border-b border-border/70 pb-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f4efe7] text-[#9a8060]">
                  <ShoppingBag size={17} />
                </span>
                <div>
                  <h2 className="text-lg font-semibold text-[#171717]">
                    Order items
                  </h2>
                  <p className="text-xs text-muted">
                    {totalQuantity} {totalQuantity === 1 ? "item" : "items"} in this order
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="hidden items-center gap-1.5 rounded-full border border-border bg-[#faf9f7] px-3.5 py-1.5 text-xs font-semibold text-[#201e1b] transition hover:border-[#c6a77a] print:hidden sm:inline-flex"
              >
                <Printer size={13} />
                Print receipt
              </button>
            </div>

            <div className="divide-y divide-border/70">
              {order.items.map((item) => (
                <div
                  key={`${item.productId}-${item.productSlug}`}
                  className="group flex gap-4 py-5 last:pb-0 sm:gap-5"
                >
                  <Link
                    href={`/products/${item.productSlug}`}
                    className="h-28 w-22 shrink-0 overflow-hidden rounded-2xl bg-[#f1efeb] shadow-sm"
                  >
                    <OrderItemThumb
                      imageUrl={item.productImageUrl}
                      alt={item.productName}
                    />
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9a8060]">
                        ELYVANTRE
                      </p>
                      <Link
                        href={`/products/${item.productSlug}`}
                        className="mt-0.5 block text-sm font-semibold text-[#201e1b] hover:underline sm:text-base"
                      >
                        {item.productName}
                      </Link>
                      <p className="mt-1.5 text-xs text-muted">
                        Quantity:{" "}
                        <span className="font-semibold text-[#201e1b]">
                          {item.quantity}
                        </span>
                        <span className="mx-2 text-neutral-300">·</span>
                        Unit price: {formatMoney(item.unitPrice)}
                      </p>
                    </div>

                    <p className="mt-3 text-base font-bold text-[#171717]">
                      {formatMoney(item.lineTotal)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Right Summary Sidebar */}
          <aside className="animate-fade-up delay-225 space-y-5 lg:sticky lg:top-24">
            {/* Price Summary */}
            <section className="rounded-3xl border border-[#e7e1d7] bg-white p-6 shadow-sm">
              <h2 className="text-base font-bold text-[#171717]">
                Order summary
              </h2>

              <div className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted">Subtotal</span>
                  <span className="font-medium text-[#201e1b]">
                    {formatMoney(order.subtotal)}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-muted">Delivery</span>
                  <span
                    className={`font-medium ${
                      order.deliveryCharge === 0
                        ? "text-emerald-700"
                        : "text-[#201e1b]"
                    }`}
                  >
                    {order.deliveryCharge === 0
                      ? "FREE"
                      : formatMoney(order.deliveryCharge)}
                  </span>
                </div>

                {order.couponCode && order.discountAmount > 0 && (
                  <div className="flex justify-between gap-3">
                    <span className="text-emerald-700">
                      Coupon ({order.couponCode})
                    </span>
                    <span className="font-semibold text-emerald-700">
                      -{formatMoney(order.discountAmount)}
                    </span>
                  </div>
                )}
              </div>

              <div className="my-5 border-t border-border" />

              <div className="flex items-baseline justify-between">
                <span className="text-sm font-semibold text-[#201e1b]">
                  Total
                </span>
                <span className="text-2xl font-bold text-[#171717]">
                  {formatMoney(order.total)}
                </span>
              </div>

              <div className="mt-5 flex items-center gap-3 rounded-2xl bg-[#faf9f7] p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f1e9dc] text-[#8c704c]">
                  <CreditCard size={16} />
                </span>
                <div>
                  <p className="text-[11px] font-medium text-muted">
                    Payment method
                  </p>
                  <p className="text-sm font-semibold text-[#171717]">
                    {order.paymentMethod === "COD"
                      ? "Cash on Delivery"
                      : "Online Payment"}
                  </p>
                </div>
              </div>
            </section>

            {/* Delivery Address */}
            <section className="rounded-3xl border border-[#e7e1d7] bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f4efe7] text-[#9a8060]">
                  <MapPin size={15} />
                </span>
                <h2 className="text-base font-bold text-[#171717]">
                  Delivery address
                </h2>
              </div>

              <div className="mt-4 text-sm leading-6">
                <p className="font-semibold text-[#201e1b]">
                  {order.firstName} {order.lastName}
                </p>
                <p className="mt-1.5 text-muted">
                  {order.address}
                  <br />
                  {formattedCityState}
                  <br />
                  PIN: {order.pincode}
                </p>
                <div className="mt-3 space-y-0.5 border-t border-border/70 pt-3 text-xs text-muted">
                  <p>{order.phone}</p>
                  <p className="break-all">{order.email}</p>
                </div>
              </div>
            </section>

            {/* Current Status Chip */}
            <section className="rounded-3xl border border-[#e7e1d7] bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                  Current status
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    isCancelled
                      ? "bg-red-50 text-red-700"
                      : "bg-[#f4efe7] text-[#6f5838]"
                  }`}
                >
                  {formatStatus(order.status)}
                </span>
              </div>
            </section>
          </aside>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col justify-center gap-3 pt-4 print:hidden sm:flex-row">
          <Link
            href="/account/orders"
            className="btn-gloss-auto inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#171717] px-8 text-xs font-semibold uppercase tracking-[0.12em] text-[#f3e6cc] shadow-lg shadow-black/15 transition hover:-translate-y-0.5 hover:bg-[#2d2720]"
          >
            <Package size={15} />
            Track My Orders
          </Link>

          <Link
            href="/shop"
            className="btn-gloss inline-flex h-12 items-center justify-center gap-2 rounded-full border border-[#171717] bg-white px-8 text-xs font-semibold uppercase tracking-[0.12em] text-[#171717] transition hover:bg-[#171717] hover:text-[#f3e6cc]"
          >
            Continue Shopping
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </main>
  );
}
