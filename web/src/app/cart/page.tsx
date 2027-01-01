"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
  Truck,
  TicketPercent,
} from "lucide-react";
import { useEffect, useState } from "react";

import { useCart } from "@/context/CartContext";
import { resolveProductImageUrl } from "@/lib/imageUtils";
import CouponPickerDrawer from "@/components/common/CouponPickerDrawer";

export default function CartPage() {
  const {
    items,
    subtotal,
    updateQuantity,
    removeFromCart,
    cartNotice,
    clearCartNotice,
  } = useCart();
  const [couponDrawerOpen, setCouponDrawerOpen] = useState(false);

  /*
   * Automatically hide cart notification
   * after 3.5 seconds.
   */
  useEffect(() => {
    if (!cartNotice) {
      return;
    }

    const timer = window.setTimeout(() => {
      clearCartNotice();
    }, 3500);

    return () => {
      window.clearTimeout(timer);
    };
  }, [cartNotice, clearCartNotice]);

  const FREE_DELIVERY_THRESHOLD = 999;

  const delivery =
    subtotal >= FREE_DELIVERY_THRESHOLD || subtotal === 0
      ? 0
      : 49;

  const remainingForFreeDelivery = Math.max(
    0,
    FREE_DELIVERY_THRESHOLD - subtotal
  );

  const freeDeliveryProgress = Math.min(
    100,
    Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100)
  );

  const total = subtotal + delivery;

  if (items.length === 0) {
    return (
      <main className="min-h-[70vh] bg-background">
        <div className="mx-auto flex min-h-[70vh] max-w-7xl flex-col items-center justify-center px-5 py-16 text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-secondary">
            <ShoppingBag
              size={30}
              strokeWidth={1.5}
            />
          </div>

          <h1 className="mt-6 text-3xl font-semibold tracking-tight">
            Your cart is empty
          </h1>

          <p className="mt-3 max-w-md text-sm leading-6 text-muted">
            Looks like you haven't added anything
            to your cart yet. Discover something you
            love and add it here.
          </p>

          <Link
            href="/shop"
            className="mt-7 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:opacity-85"
          >
            Continue shopping
          </Link>
        </div>

        {/* Toast */}
        {cartNotice && (
          <CartToast
            message={cartNotice}
            onClose={clearCartNotice}
          />
        )}
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-8 sm:py-12 lg:px-10 lg:py-16">

        {/* Header */}
        <div className="mb-6 sm:mb-10">
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-foreground"
          >
            <ArrowLeft size={16} />
            Continue shopping
          </Link>

          <h1 className="mt-6 text-4xl font-semibold tracking-[-0.05em] sm:text-5xl">
            Your cart
          </h1>
        </div>

        <div className="grid gap-10 lg:grid-cols-[1fr_380px]">

          {/* Cart Items */}
          <div className="space-y-4">
            {items.map((item) => {
              const itemStock = Number(item.variant?.stock ?? item.product.stock);
              const itemPrice = Number(item.variant?.priceOverride ?? item.product.price);
              const isOutOfStock = itemStock <= 0;

              const reachedStockLimit =
                item.quantity >= itemStock;

              return (
                <div
                  key={item.cartKey}
                  className="flex gap-4 rounded-2xl border border-border bg-white p-4 sm:gap-6"
                >
                  {/* Product Image */}
                  <div className="relative shrink-0">
                    <img
                      src={resolveProductImageUrl(item.product.imageUrl)}
                      alt={item.product.name}
                      className={`h-28 w-24 rounded-xl object-cover sm:h-36 sm:w-28 ${
                        isOutOfStock
                          ? "opacity-50"
                          : ""
                      }`}
                    />

                    {isOutOfStock && (
                      <span className="absolute inset-x-1 bottom-1 rounded-md bg-black/80 px-1 py-1 text-center text-[10px] font-semibold text-white">
                        Out of stock
                      </span>
                    )}
                  </div>

                  {/* Product Information */}
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <p className="text-xs uppercase tracking-wider text-muted">
                        {item.product.brand}
                      </p>

                      <h2 className="mt-1 truncate text-sm font-semibold sm:text-base">
                        {item.product.name}
                      </h2>

                      <p className="mt-2 text-sm font-semibold">
                        ₹
                        {itemPrice.toLocaleString(
                          "en-IN"
                        )}
                      </p>

                      {item.variant && (
                        <p className="mt-1 text-xs text-muted">Size: {item.variant.size} · Color: {item.variant.color}</p>
                      )}

                      {/* Stock information */}
                      {!isOutOfStock && (
                        <p
                          className={`mt-1 text-xs ${
                            reachedStockLimit
                              ? "font-medium text-danger"
                              : "text-muted"
                          }`}
                        >
                          {reachedStockLimit
                            ? `Maximum available quantity: ${itemStock}`
                            : `${itemStock} available`}
                        </p>
                      )}
                    </div>

                    {/* Quantity + Remove */}
                    <div className="mt-4 flex items-center justify-between">

                      {/* Quantity Controls */}
                      <div
                        className={`flex h-9 items-center rounded-full border border-border ${
                          isOutOfStock
                            ? "opacity-50"
                            : ""
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(
                              item.cartKey,
                              item.quantity - 1
                            )
                          }
                          disabled={isOutOfStock}
                          className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-secondary disabled:cursor-not-allowed"
                          aria-label="Decrease quantity"
                        >
                          <Minus size={14} />
                        </button>

                        <span className="w-8 text-center text-xs font-semibold">
                          {item.quantity}
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(
                              item.cartKey,
                              item.quantity + 1
                            )
                          }
                          disabled={
                            isOutOfStock ||
                            reachedStockLimit
                          }
                          className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label="Increase quantity"
                        >
                          <Plus size={14} />
                        </button>
                      </div>

                      {/* Remove */}
                      <button
                        type="button"
                        onClick={() =>
                          removeFromCart(
                            item.cartKey
                          )
                        }
                        className="flex items-center gap-2 text-xs font-medium text-danger"
                      >
                        <Trash2 size={15} />

                        <span className="hidden sm:inline">
                          Remove
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Order Summary */}
          <aside className="h-fit rounded-2xl border border-[#e7e1d7] bg-white p-6 shadow-sm lg:sticky lg:top-28">
            {/* Free Delivery Progress Bar */}
            <div className="mb-6 rounded-xl bg-[#faf9f7] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#201e1b]">
                <Truck
                  size={15}
                  className={
                    remainingForFreeDelivery === 0
                      ? "text-green-600"
                      : "text-[#9a8060]"
                  }
                />
                {remainingForFreeDelivery === 0 ? (
                  <span className="text-green-700">
                    You’ve unlocked FREE delivery!
                  </span>
                ) : (
                  <span>
                    Add ₹{remainingForFreeDelivery.toLocaleString("en-IN")} more
                    for <span className="text-[#9a8060]">FREE delivery</span>
                  </span>
                )}
              </div>

              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#e9e3d8]">
                <div
                  className={`progress-gloss h-full rounded-full transition-all duration-500 ease-out ${
                    remainingForFreeDelivery === 0
                      ? "bg-green-600"
                      : "bg-[#c6a77a]"
                  }`}
                  style={{ width: `${freeDeliveryProgress}%` }}
                />
              </div>
            </div>

            <h2 className="text-lg font-semibold">
              Order summary
            </h2>

            <div className="mt-6 space-y-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted">
                  Subtotal
                </span>

                <span className="font-medium">
                  ₹
                  {subtotal.toLocaleString(
                    "en-IN"
                  )}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-muted">
                  Delivery
                </span>

                <span className="font-medium">
                  {delivery === 0
                    ? "FREE"
                    : `₹${delivery}`}
                </span>
              </div>
            </div>

            <div className="my-6 border-t border-border" />

            <div className="flex justify-between">
              <span className="font-semibold">
                Total
              </span>

              <span className="text-lg font-semibold">
                ₹
                {total.toLocaleString(
                  "en-IN"
                )}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setCouponDrawerOpen(true)}
              className="mt-5 flex w-full items-center justify-between rounded-2xl border border-dashed border-[#c6a77a] bg-[#faf6ef] px-4 py-3 text-left text-xs font-semibold text-[#171717] transition hover:border-black"
            >
              <span className="inline-flex items-center gap-2">
                <TicketPercent size={15} className="text-[#9a8060]" />
                View available coupons
              </span>
              <span className="text-[#9a8060]">Browse →</span>
            </button>

            <Link
              href="/checkout"
              className="btn-gloss-auto mt-4 flex h-12 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white shadow-lg shadow-black/15 transition hover:opacity-90"
            >
              Proceed to checkout
            </Link>

            <p className="mt-4 text-center text-xs leading-5 text-muted">
              Secure checkout and protected payment
              processing.
            </p>
          </aside>
        </div>
      </div>

      {/* Cart Toast */}
      {cartNotice && (
        <CartToast
          message={cartNotice}
          onClose={clearCartNotice}
        />
      )}

      <CouponPickerDrawer
        open={couponDrawerOpen}
        onClose={() => setCouponDrawerOpen(false)}
        subtotal={subtotal}
        onApply={(code) => {
          window.sessionStorage.setItem("elyvantre-pending-coupon", code);
        }}
      />
    </main>
  );
}

/*
 * Premium cart notification.
 */
function CartToast({
  message,
  onClose,
}: {
  message: string;
  onClose: () => void;
}) {
  const isWarning =
    message.toLowerCase().includes(
      "only"
    ) ||
    message.toLowerCase().includes(
      "out of stock"
    ) ||
    message.toLowerCase().includes(
      "maximum"
    );

  return (
    <div
      className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] left-1/2 z-[100] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 lg:bottom-7"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-start gap-3 rounded-2xl border border-border bg-white/95 p-4 shadow-2xl backdrop-blur-xl">

        {/* Icon */}
        <div
          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
            isWarning
              ? "bg-red-50 text-red-600"
              : "bg-green-50 text-green-600"
          }`}
        >
          {isWarning ? (
            <AlertCircle size={19} />
          ) : (
            <CheckCircle2 size={19} />
          )}
        </div>

        {/* Message */}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground">
            {isWarning
              ? "Stock limit"
              : "Cart updated"}
          </p>

          <p className="mt-0.5 text-xs leading-5 text-muted">
            {message}
          </p>
        </div>

        {/* Close */}
        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-secondary hover:text-foreground"
          aria-label="Close notification"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}