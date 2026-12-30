"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Clock,
  ImageOff,
  LoaderCircle,
  Package,
  RotateCcw,
  Search,
  Send,
  ShoppingBag,
  X,
} from "lucide-react";

import ReplacementTracking from "@/components/account/ReplacementTracking";
import ProtectedRoute from "@/components/common/ProtectedRoute";
import {
  cancelOrder,
  getMyOrders,
  type OrderResponse,
} from "@/services/orderService";
import {
  returnService,
  type ReturnRequest,
} from "@/services/returnService";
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

const STATUS_TABS = [
  { key: "ALL", label: "All Orders" },
  { key: "PLACED", label: "Placed" },
  { key: "CONFIRMED", label: "Confirmed" },
  { key: "SHIPPED", label: "Shipped" },
  { key: "DELIVERED", label: "Delivered" },
  { key: "CANCELLED", label: "Cancelled" },
] as const;

function OrderThumb({
  imageUrl,
  alt,
  className = "h-full w-full object-cover",
}: {
  imageUrl: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = resolveProductImageUrl(imageUrl);

  if (!src || failed) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#f1efeb] text-neutral-400">
        <ImageOff size={18} strokeWidth={1.5} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export default function MyOrdersPage() {
  return (
    <ProtectedRoute>
      <MyOrdersContent />
    </ProtectedRoute>
  );
}

function MyOrdersContent() {
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [returnRequests, setReturnRequests] = useState<ReturnRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  useEffect(() => {
    let cancelled = false;

    async function loadOrders() {
      try {
        setIsLoading(true);
        setError("");

        const response = await getMyOrders(0, 20);

        let customerReturns: ReturnRequest[] = [];
        try {
          const returnsResponse = await returnService.getMyReturns(0, 50);
          customerReturns = returnsResponse.content || [];
        } catch (returnError) {
          console.error("Failed to load return requests:", returnError);
        }

        if (!cancelled) {
          setOrders(response.content || []);
          setReturnRequests(customerReturns);
        }
      } catch (err) {
        console.error("Failed to load orders:", err);
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load your orders. Please try again."
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void loadOrders();

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesStatus =
        statusFilter === "ALL" ||
        order.status.toUpperCase() === statusFilter;
      const matchesSearch =
        !query ||
        order.orderNumber.toLowerCase().includes(query) ||
        order.items.some((item) =>
          item.productName.toLowerCase().includes(query)
        );
      return matchesStatus && matchesSearch;
    });
  }, [orders, search, statusFilter]);

  function handleReturnUpdated(updatedReturn: ReturnRequest) {
    setReturnRequests((current) => {
      const exists = current.some((item) => item.id === updatedReturn.id);
      if (exists) {
        return current.map((item) =>
          item.id === updatedReturn.id ? updatedReturn : item
        );
      }
      return [updatedReturn, ...current];
    });
  }

  function handleOrderCancelled(updatedOrder: OrderResponse) {
    setOrders((current) =>
      current.map((order) =>
        order.id === updatedOrder.id ? updatedOrder : order
      )
    );
  }

  if (isLoading) {
    return (
      <main className="min-h-[calc(100vh-5rem)] bg-background px-5 py-10 sm:px-8 lg:px-10 lg:py-14">
        <div className="mx-auto max-w-5xl space-y-6">
          <div className="skeleton-shimmer h-44 w-full rounded-[2rem]" />
          <div className="skeleton-shimmer h-16 w-full rounded-2xl" />
          <div className="skeleton-shimmer h-56 w-full rounded-3xl" />
          <div className="skeleton-shimmer h-56 w-full rounded-3xl" />
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-[calc(100vh-5rem)] bg-background px-5 py-10 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-5xl space-y-6">
          <Link
            href="/account"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-muted transition hover:text-black"
          >
            Back to account
          </Link>

          <div className="rounded-3xl border border-red-200 bg-red-50 p-8">
            <h1 className="text-lg font-semibold text-red-700">
              Unable to load orders
            </h1>
            <p className="mt-2 text-sm text-red-600">{error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-gloss mt-5 rounded-full bg-[#171717] px-6 py-2.5 text-xs font-semibold text-white"
            >
              Try again
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-5rem)] bg-background px-5 py-10 sm:px-8 lg:px-10 lg:py-14">
      <div className="mx-auto max-w-5xl space-y-8">
        {/* Glossy Charcoal Editorial Hero */}
        <section className="banner-sheen animate-fade-up relative overflow-hidden rounded-[2rem] bg-[#171717] px-6 py-10 text-white shadow-xl shadow-black/15 sm:px-10">
          <div className="pointer-events-none absolute -right-14 -top-20 h-64 w-64 rounded-full border border-[#c6a77a]/25" />
          <div className="pointer-events-none absolute -bottom-24 right-20 h-56 w-56 rounded-full bg-[#c6a77a]/10 blur-3xl" />

          <div className="relative z-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <nav
                aria-label="Breadcrumb"
                className="mb-4 flex items-center gap-1.5 text-xs font-medium text-white/55"
              >
                <Link href="/" className="transition hover:text-white">
                  Home
                </Link>
                <ChevronRight size={13} />
                <Link href="/account" className="transition hover:text-white">
                  Account
                </Link>
                <ChevronRight size={13} />
                <span className="font-semibold text-[#e0c69a]">My Orders</span>
              </nav>

              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#d2b991]">
                ELYVANTRE · Order History
              </p>

              <h1 className="mt-2 text-4xl font-semibold tracking-[-0.05em] sm:text-5xl">
                My{" "}
                <span className="text-gold-shimmer-dark font-serif font-normal italic">
                  Orders.
                </span>
              </h1>

              <p className="mt-2 text-sm text-white/65">
                Track deliveries, cancel eligible orders, and manage returns or replacements.
              </p>
            </div>

            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-4 py-2 text-xs font-semibold text-[#f3e6cc] backdrop-blur">
              <Package size={14} />
              {orders.length} {orders.length === 1 ? "order" : "orders"}
            </span>
          </div>
        </section>

        {orders.length === 0 ? (
          <section className="flex min-h-[380px] flex-col items-center justify-center rounded-[2rem] border border-dashed border-[#d9d0c3] bg-white px-6 py-16 text-center shadow-sm">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#f4efe7] text-[#9a8060]">
              <Package size={32} strokeWidth={1.6} />
            </div>
            <h2 className="mt-5 font-serif text-3xl italic text-[#201e1b]">
              No orders yet.
            </h2>
            <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
              Start exploring our collections and every order you place will appear right here.
            </p>
            <Link
              href="/shop"
              className="btn-gloss-auto mt-7 inline-flex items-center gap-2 rounded-full bg-[#171717] px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#f3e6cc] shadow-lg"
            >
              <ShoppingBag size={15} />
              Start Shopping
            </Link>
          </section>
        ) : (
          <>
            <ReplacementTracking />

            {/* Status Tabs + Search */}
            <div className="space-y-4">
              <div className="flex gap-2 overflow-x-auto pb-1">
                {STATUS_TABS.map((tab) => {
                  const active = statusFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setStatusFilter(tab.key)}
                      className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                        active
                          ? "border-black bg-[#171717] text-[#f3e6cc] shadow-sm"
                          : "border-[#e5dfd5] bg-white text-[#201e1b] hover:border-[#c6a77a]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2.5 rounded-2xl border border-[#e7e1d7] bg-white px-4 py-3 shadow-sm focus-within:border-[#9a8060]">
                <Search size={16} className="shrink-0 text-muted" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by order number or product name..."
                  className="w-full bg-transparent text-sm outline-none placeholder:text-muted"
                />
              </div>
            </div>

            {/* Order Cards */}
            {filteredOrders.length === 0 ? (
              <div className="rounded-3xl border border-border bg-white px-6 py-16 text-center">
                <p className="text-base font-semibold text-[#201e1b]">
                  No matching orders found
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("ALL");
                  }}
                  className="mt-4 rounded-full bg-[#171717] px-5 py-2 text-xs font-semibold text-white"
                >
                  Show all orders
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                {filteredOrders.map((order, index) => (
                  <div
                    key={order.id}
                    className="animate-fade-up"
                    style={{ animationDelay: `${Math.min(index, 5) * 60}ms` }}
                  >
                    <OrderCard
                      order={order}
                      returnRequest={returnRequests.find(
                        (request) => request.orderId === order.id
                      )}
                      onCancelled={handleOrderCancelled}
                      onReturnUpdated={handleReturnUpdated}
                    />
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}

function OrderCard({
  order,
  returnRequest,
  onCancelled,
  onReturnUpdated,
}: {
  order: OrderResponse;
  returnRequest?: ReturnRequest;
  onCancelled: (updatedOrder: OrderResponse) => void;
  onReturnUpdated: (updatedReturn: ReturnRequest) => void;
}) {
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [actionError, setActionError] = useState("");

  const [showReturnForm, setShowReturnForm] = useState(false);
  const [returnReason, setReturnReason] = useState("");
  const [returnQuantities, setReturnQuantities] = useState<Record<number, number>>({});
  const [isSubmittingReturn, setIsSubmittingReturn] = useState(false);
  const [returnSuccess, setReturnSuccess] = useState("");

  const formattedDate = formatDate(order.createdAt);
  const statusClass = getStatusClass(order.status);

  const canCancel = ["PLACED", "CONFIRMED", "PROCESSING"].includes(
    order.status.toUpperCase()
  );
  const isDelivered = order.status.toUpperCase() === "DELIVERED";

  async function handleCancelOrder() {
    try {
      setIsCancelling(true);
      setActionError("");
      const updatedOrder = await cancelOrder(order.orderNumber);
      setConfirmCancel(false);
      onCancelled(updatedOrder);
    } catch (err) {
      console.error("Order cancellation failed:", err);
      setActionError(
        err instanceof Error
          ? err.message
          : "Unable to cancel this order. Please try again."
      );
    } finally {
      setIsCancelling(false);
    }
  }

  function updateReturnQuantity(productId: number, quantity: number) {
    const safeQty = Number.isFinite(quantity) ? Math.floor(quantity) : 0;
    setReturnQuantities((current) => ({
      ...current,
      [productId]: safeQty,
    }));
  }

  async function handleReturnSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!returnReason.trim()) {
      setActionError("Please enter a return reason.");
      return;
    }

    const seen = new Set<number>();
    const selectedItems = order.items
      .filter((item) => {
        if (seen.has(item.productId)) return false;
        seen.add(item.productId);
        return true;
      })
      .map((item) => ({
        productId: item.productId,
        quantity: returnQuantities[item.productId] || 0,
      }))
      .filter((item) => item.quantity > 0);

    if (selectedItems.length === 0) {
      setActionError("Please select at least one product quantity.");
      return;
    }

    try {
      setIsSubmittingReturn(true);
      setActionError("");
      setReturnSuccess("");

      const createdReturn = await returnService.createReturn({
        orderId: order.id,
        reason: returnReason.trim(),
        items: selectedItems,
      });

      onReturnUpdated(createdReturn);
      setReturnSuccess("Your return request has been submitted successfully.");
      setShowReturnForm(false);
      setReturnReason("");
      setReturnQuantities({});
    } catch (err) {
      console.error("Return request failed:", err);
      setActionError(
        err instanceof Error
          ? err.message
          : "Unable to submit return request."
      );
    } finally {
      setIsSubmittingReturn(false);
    }
  }

  return (
    <div className="rounded-3xl border border-[#e7e1d7] bg-white p-5 shadow-sm transition hover:border-[#c6a77a]/60 hover:shadow-md sm:p-6">
      {/* Order Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9a8060]">
            Order ID
          </p>
          <p className="mt-1 font-mono text-sm font-bold text-[#171717]">
            {order.orderNumber}
          </p>
          <p className="mt-1 text-xs text-muted">Placed on {formattedDate}</p>
        </div>

        <span
          className={`w-fit rounded-full border px-3.5 py-1.5 text-[11px] font-semibold ${statusClass}`}
        >
          {formatStatus(order.status)}
        </span>
      </div>

      {/* Product Thumbnails (uses resolveProductImageUrl + fallback!) */}
      <div className="mt-5 flex gap-3 overflow-hidden">
        {order.items.slice(0, 4).map((item, idx) => (
          <div
            key={`${order.id}-${item.productId}-${idx}`}
            className="h-22 w-18 shrink-0 overflow-hidden rounded-2xl bg-[#f1efeb] shadow-sm"
          >
            <OrderThumb
              imageUrl={item.productImageUrl}
              alt={item.productName}
            />
          </div>
        ))}

        {order.items.length > 4 && (
          <div className="flex h-22 w-18 shrink-0 items-center justify-center rounded-2xl bg-[#f4efe7] text-xs font-bold text-[#6f5838]">
            +{order.items.length - 4}
          </div>
        )}
      </div>

      {/* Order Summary Strip */}
      <div className="mt-5 flex flex-col gap-4 border-t border-border/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-6 text-sm">
          <div>
            <p className="text-[11px] text-muted">Items</p>
            <p className="mt-0.5 font-semibold text-[#171717]">
              {getTotalQuantity(order)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted">Payment</p>
            <p className="mt-0.5 font-semibold text-[#171717]">
              {order.paymentMethod === "COD" ? "Cash on Delivery" : order.paymentMethod}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted">Total</p>
            <p className="mt-0.5 text-base font-bold text-[#171717]">
              {formatMoney(order.total)}
            </p>
          </div>
        </div>

        <Link
          href={`/order-confirmation?orderId=${encodeURIComponent(
            order.orderNumber
          )}`}
          className="btn-gloss inline-flex w-fit items-center gap-1.5 rounded-full bg-[#171717] px-5 py-2.5 text-xs font-semibold text-[#f3e6cc] transition hover:bg-[#2d2720]"
        >
          View details
          <ChevronRight size={15} />
        </Link>
      </div>

      {actionError && (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {actionError}
        </p>
      )}

      {returnSuccess && (
        <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          {returnSuccess}
        </p>
      )}

      {returnRequest && <ReturnTrackingCard returnRequest={returnRequest} />}

      {/* Cancel Order with Inline Confirmation (no window.confirm) */}
      {canCancel && (
        <div className="mt-5 border-t border-border/70 pt-4">
          {confirmCancel ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-medium text-muted">
                Cancel order {order.orderNumber}?
              </span>
              <button
                type="button"
                onClick={() => void handleCancelOrder()}
                disabled={isCancelling}
                className="rounded-full bg-red-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                {isCancelling ? "Cancelling..." : "Confirm cancel"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmCancel(false)}
                disabled={isCancelling}
                className="rounded-full border border-border px-4 py-2 text-xs font-semibold transition hover:border-black"
              >
                Keep order
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="rounded-full border border-red-200 px-4 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
              >
                Cancel Order
              </button>
              <p className="text-xs text-muted">
                Available only before shipment.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Return Request */}
      {isDelivered && !returnRequest && (
        <div className="mt-5 border-t border-border/70 pt-4">
          {!showReturnForm ? (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setActionError("");
                  setReturnSuccess("");
                  setShowReturnForm(true);
                }}
                className="inline-flex items-center gap-2 rounded-full border border-[#c6a77a]/60 bg-[#faf9f7] px-4 py-2 text-xs font-semibold text-[#6f5838] transition hover:bg-[#f4efe7]"
              >
                <RotateCcw size={14} />
                Request Return
              </button>
              <p className="text-xs text-muted">
                Eligible within 7 days of delivery.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#e7e1d7] bg-[#faf9f7] p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-[#171717]">
                    Request a Return
                  </h3>
                  <p className="mt-0.5 text-xs text-muted">
                    Select products and quantities to return.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowReturnForm(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-neutral-600 hover:bg-black hover:text-white"
                  aria-label="Close return form"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleReturnSubmit} className="mt-4 space-y-4">
                <div className="space-y-2.5">
                  {order.items.map((item, idx) => (
                    <div
                      key={`${item.productId}-${idx}`}
                      className="flex items-center gap-3 rounded-xl border border-border bg-white p-3"
                    >
                      <div className="h-14 w-12 shrink-0 overflow-hidden rounded-lg bg-[#f1efeb]">
                        <OrderThumb
                          imageUrl={item.productImageUrl}
                          alt={item.productName}
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#201e1b]">
                          {item.productName}
                        </p>
                        <p className="mt-0.5 text-xs text-muted">
                          Ordered qty: {item.quantity}
                        </p>
                      </div>

                      <div className="w-24 shrink-0">
                        <label className="mb-1 block text-[11px] font-medium text-muted">
                          Return Qty
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={item.quantity}
                          step={1}
                          value={returnQuantities[item.productId] || 0}
                          onChange={(event) => {
                            const val = Number(event.target.value);
                            updateReturnQuantity(
                              item.productId,
                              Math.min(
                                item.quantity,
                                Math.max(0, Number.isFinite(val) ? val : 0)
                              )
                            );
                          }}
                          className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-sm outline-none focus:border-[#9a8060]"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#171717]">
                    Reason for Return
                  </label>
                  <textarea
                    value={returnReason}
                    onChange={(event) => setReturnReason(event.target.value)}
                    rows={3}
                    required
                    maxLength={500}
                    placeholder="Tell us why you want to return this product..."
                    className="w-full resize-none rounded-xl border border-border bg-white p-3 text-sm outline-none focus:border-[#9a8060]"
                  />
                  <p className="mt-1 text-right text-[11px] text-muted">
                    {returnReason.length}/500
                  </p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <button
                    type="submit"
                    disabled={isSubmittingReturn}
                    className="btn-gloss inline-flex items-center justify-center gap-2 rounded-full bg-[#171717] px-6 py-2.5 text-xs font-semibold text-[#f3e6cc] disabled:opacity-50"
                  >
                    {isSubmittingReturn ? (
                      <>
                        <LoaderCircle size={14} className="animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Send size={14} />
                        Submit Return Request
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowReturnForm(false)}
                    disabled={isSubmittingReturn}
                    className="rounded-full border border-border bg-white px-5 py-2.5 text-xs font-semibold hover:border-black"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ReturnTrackingCard({ returnRequest }: { returnRequest: ReturnRequest }) {
  const status = returnRequest.status;
  return (
    <div className="mt-5 rounded-2xl border border-[#e7e1d7] bg-[#faf9f7] p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <RotateCcw size={16} className="text-[#9a8060]" />
            <h3 className="text-sm font-bold text-[#171717]">Return Tracking</h3>
          </div>
          <p className="mt-1 font-mono text-xs text-muted">
            {returnRequest.returnNumber}
          </p>
        </div>

        <span
          className={`w-fit rounded-full border px-3 py-1 text-[11px] font-semibold ${getReturnStatusClass(
            status
          )}`}
        >
          {formatStatus(status)}
        </span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <TrackingDate label="Requested" date={returnRequest.requestedAt} />
        <TrackingDate label="Approved" date={returnRequest.approvedAt} />
        <TrackingDate label="Received by store" date={returnRequest.receivedAt} />
        <TrackingDate label="Refund completed" date={returnRequest.refundedAt} />
      </div>

      <div className="mt-4 rounded-xl border border-border bg-white p-3.5">
        <p className="text-[11px] text-muted">Refund amount</p>
        <p className="mt-0.5 text-lg font-bold text-[#171717]">
          {formatMoney(Number(returnRequest.refundAmount || 0))}
        </p>
        <p className="mt-1 text-xs text-muted">
          Status:{" "}
          <span className="font-semibold text-[#171717]">
            {formatStatus(returnRequest.refundStatus)}
          </span>
        </p>
      </div>

      {returnRequest.items?.length > 0 && (
        <div className="mt-4 space-y-2">
          <p className="text-xs font-semibold text-[#171717]">Returned products</p>
          {returnRequest.items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-1 rounded-xl border border-border bg-white p-3 text-xs sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="font-semibold text-[#201e1b]">
                {item.productName}
              </span>
              <span className="text-muted">
                Requested: {item.quantity} · Received: {item.receivedQuantity} · Saleable:{" "}
                {item.saleableQuantity}
              </span>
            </div>
          ))}
        </div>
      )}

      {returnRequest.adminNote && (
        <div className="mt-4 rounded-xl bg-white p-3 text-xs">
          <p className="font-semibold text-[#171717]">Admin note</p>
          <p className="mt-1 text-muted">{returnRequest.adminNote}</p>
        </div>
      )}

      {status === "REQUESTED" && (
        <p className="mt-3 flex items-center gap-2 text-xs text-muted">
          <Clock size={14} /> Your request is waiting for admin review.
        </p>
      )}
      {status === "APPROVED" && (
        <p className="mt-3 flex items-center gap-2 text-xs text-emerald-700">
          <CheckCircle2 size={14} /> Approved — awaiting store inspection.
        </p>
      )}
      {status === "REJECTED" && (
        <p className="mt-3 flex items-center gap-2 text-xs text-red-600">
          <AlertCircle size={14} /> Your return request was rejected.
        </p>
      )}
      {status === "RECEIVED" && (
        <p className="mt-3 flex items-center gap-2 text-xs text-emerald-700">
          <CheckCircle2 size={14} /> Returned product received by the store.
        </p>
      )}
    </div>
  );
}

function TrackingDate({ label, date }: { label: string; date: string | null }) {
  return (
    <div className="rounded-xl border border-border bg-white p-3">
      <p className="text-[11px] text-muted">{label}</p>
      <p className="mt-0.5 text-xs font-semibold text-[#171717]">
        {date ? formatDate(date) : "Not updated yet"}
      </p>
    </div>
  );
}

function getTotalQuantity(order: OrderResponse): number {
  return order.items.reduce((total, item) => total + item.quantity, 0);
}

function formatDate(date: string): string {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatStatus(status: string): string {
  return status
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/^./, (character) => character.toUpperCase());
}

function getStatusClass(status: string): string {
  switch (status.toUpperCase()) {
    case "DELIVERED":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "CANCELLED":
      return "border-red-200 bg-red-50 text-red-700";
    case "SHIPPED":
    case "OUT_FOR_DELIVERY":
      return "border-violet-200 bg-violet-50 text-violet-700";
    case "CONFIRMED":
      return "border-blue-200 bg-blue-50 text-blue-700";
    case "PLACED":
    case "PROCESSING":
      return "border-amber-200 bg-amber-50 text-amber-700";
    default:
      return "border-border bg-secondary text-foreground";
  }
}

function getReturnStatusClass(status: string): string {
  switch (status) {
    case "APPROVED":
    case "RECEIVED":
    case "REFUNDED":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "REJECTED":
      return "border-red-200 bg-red-50 text-red-700";
    default:
      return "border-amber-200 bg-amber-50 text-amber-700";
  }
}
