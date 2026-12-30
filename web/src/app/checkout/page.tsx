"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Lock,
  LoaderCircle,
  MapPin,
  TicketPercent,
} from "lucide-react";
import { useRouter } from "next/navigation";

import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import {
  ApiError,
  createOrder,
  createOrderRequestFromCart,
  validateCoupon,
} from "@/services/orderService";
import type { Order } from "@/types/order";
import { resolveProductImageUrl } from "@/lib/imageUtils";
import { getSavedAddresses, type SavedAddress } from "@/services/addressService";
import CouponPickerDrawer from "@/components/common/CouponPickerDrawer";

export default function CheckoutPage() {
  const {
    items,
    subtotal,
    clearCart,
  } = useCart();

  const {
    user,
    isLoading: isAuthLoading,
    isAuthenticated,
  } = useAuth();

  const router = useRouter();

  const [paymentMethod, setPaymentMethod] =
    useState<"cod" | "online">("cod");

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
  });

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [error, setError] = useState("");

  // Coupon states
const [couponCode, setCouponCode] = useState("");
const [appliedCoupon, setAppliedCoupon] = useState<{
  code: string;
  discountAmount: number;
  payableAmount: number;
} | null>(null);

const [isApplyingCoupon, setIsApplyingCoupon] =
  useState(false);

const [couponMessage, setCouponMessage] = useState("");
const [couponMessageType, setCouponMessageType] =
  useState<"success" | "error" | "">("");
const [couponDrawerOpen, setCouponDrawerOpen] = useState(false);
const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);

  // ==========================================
  // Redirect unauthenticated users
  // ==========================================

  useEffect(() => {
    if (
      !isAuthLoading &&
      !isAuthenticated
    ) {
      router.replace(
        "/login?redirect=%2Fcheckout"
      );
    }
  }, [
    isAuthLoading,
    isAuthenticated,
    router,
  ]);

  // ==========================================
  // Prefill authenticated user information
  // ==========================================

  useEffect(() => {
    if (!user) {
      return;
    }

    setFormData((current) => ({
      ...current,
      firstName:
        current.firstName || user.firstName,
      lastName:
        current.lastName || user.lastName,
      email:
        current.email || user.email,
      phone:
        current.phone || user.phone,
    }));

    let cancelled = false;
    getSavedAddresses()
      .then((list) => {
        if (cancelled) return;
        setSavedAddresses(list);
        const preferred = list.find((a) => a.isDefault) ?? list[0];
        if (preferred) {
          setSelectedAddressId(preferred.id);
          setFormData((current) => ({
            ...current,
            phone: current.phone || preferred.phone,
            address: current.address || preferred.addressLine,
            city: current.city || preferred.city,
            state: current.state || preferred.state,
            pincode: current.pincode || preferred.pincode,
          }));
        }
      })
      .catch(() => {
        // Non-blocking fallback to manual entry
      });

    try {
      const pending = window.sessionStorage.getItem("elyvantre-pending-coupon");
      if (pending) {
        setCouponCode(pending.toUpperCase());
        window.sessionStorage.removeItem("elyvantre-pending-coupon");
      }
    } catch {
      // Ignore storage restrictions
    }

    return () => {
      cancelled = true;
    };
  }, [user]);

  // ==========================================
  // Pricing
  // ==========================================

  const deliveryCharge =
    subtotal >= 999 ? 0 : 49;

    const discountAmount =
    appliedCoupon?.discountAmount ?? 0;

  const total = Math.max(
    0,
    subtotal + deliveryCharge - discountAmount
  );

  // ==========================================
  // Form Change
  // ==========================================

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));

    if (error) {
      setError("");
    }
  };

  // ==========================================
// Apply Coupon
// ==========================================

const handleApplyCoupon = async (overrideCode?: string) => {
  const normalizedCode = (overrideCode ?? couponCode).trim().toUpperCase();

  if (!normalizedCode) {
    setCouponMessage("Please enter a coupon code.");
    setCouponMessageType("error");
    return;
  }

  if (subtotal <= 0) {
    setCouponMessage("Your cart is empty.");
    setCouponMessageType("error");
    return;
  }

  try {
    setIsApplyingCoupon(true);
    setCouponMessage("");
    setCouponMessageType("");

    const response = await validateCoupon(
      normalizedCode,
      subtotal
    );

    if (!response.valid) {
      setAppliedCoupon(null);
      setCouponMessage(
        response.message || "This coupon is not valid."
      );
      setCouponMessageType("error");
      return;
    }

    setAppliedCoupon({
      code: response.code,
      discountAmount: Number(response.discountAmount),
      payableAmount: Number(response.payableAmount),
    });

    setCouponCode(response.code);

    setCouponMessage(
      response.message || "Coupon applied successfully!"
    );

    setCouponMessageType("success");
  } catch (err) {
    setAppliedCoupon(null);

    setCouponMessage(
      err instanceof Error
        ? err.message
        : "Unable to validate coupon."
    );

    setCouponMessageType("error");
  } finally {
    setIsApplyingCoupon(false);
  }
};

// ==========================================
// Remove Coupon
// ==========================================

const handleRemoveCoupon = () => {
  setAppliedCoupon(null);
  setCouponCode("");
  setCouponMessage("Coupon removed.");
  setCouponMessageType("success");
};

  // ==========================================
  // Submit Order
  // ==========================================

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    // ----------------------------------------
    // Authentication check
    // ----------------------------------------

    if (!isAuthenticated || !user) {
      router.replace(
        "/login?redirect=%2Fcheckout"
      );
      return;
    }

    // ----------------------------------------
    // Cart validation
    // ----------------------------------------

    if (items.length === 0) {
      setError(
        "Your cart is empty. Please add products before checkout."
      );

      return;
    }

    // ----------------------------------------
    // Basic checkout validation
    // ----------------------------------------

    const normalizedFirstName =
      formData.firstName.trim();

    const normalizedLastName =
      formData.lastName.trim();

    const normalizedEmail =
      formData.email.trim().toLowerCase();

    const normalizedPhone =
      formData.phone.trim();

    const normalizedAddress =
      formData.address.trim();

    const normalizedCity =
      formData.city.trim();

    const normalizedState =
      formData.state.trim();

    const normalizedPincode =
      formData.pincode.trim();

    if (!normalizedFirstName) {
      setError("Please enter your first name.");
      return;
    }

    if (!normalizedLastName) {
      setError("Please enter your last name.");
      return;
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        normalizedEmail
      )
    ) {
      setError(
        "Please enter a valid email address."
      );
      return;
    }

    if (
      !/^[6-9][0-9]{9}$/.test(
        normalizedPhone
      )
    ) {
      setError(
        "Please enter a valid 10-digit Indian mobile number."
      );
      return;
    }

    if (!normalizedAddress) {
      setError("Please enter your delivery address.");
      return;
    }

    if (!normalizedCity) {
      setError("Please enter your city.");
      return;
    }

    if (!normalizedState) {
      setError("Please enter your state.");
      return;
    }

    if (!/^[0-9]{6}$/.test(normalizedPincode)) {
      setError(
        "Please enter a valid 6-digit pincode."
      );
      return;
    }

    try {
      setIsSubmitting(true);
      setError("");

      // ----------------------------------------
      // Convert payment method to backend enum
      // ----------------------------------------

      const backendPaymentMethod =
        paymentMethod === "online"
          ? "ONLINE"
          : "COD";

      // ----------------------------------------
      // Build backend request
      // ----------------------------------------

      const request =
        createOrderRequestFromCart(
          {
            firstName:
              normalizedFirstName,

            lastName:
              normalizedLastName,

            email:
              normalizedEmail,

            phone:
              normalizedPhone,

            address:
              normalizedAddress,

            city:
              normalizedCity,

            state:
              normalizedState,

            pincode:
              normalizedPincode,
          },
          backendPaymentMethod,
          items
        );


        if (appliedCoupon) {
  request.couponCode = appliedCoupon.code;
}

      // ----------------------------------------
      // Create order
      // ----------------------------------------

      const response =
        await createOrder(request);

      // ----------------------------------------
      // Convert backend response to frontend
      // order structure
      // ----------------------------------------

      const frontendOrder: Order = {
  id: response.id,

  orderNumber:
    response.orderNumber,

  createdAt:
    response.createdAt,

  customer: {
    firstName:
      response.firstName,

    lastName:
      response.lastName,

    email:
      response.email,

    phone:
      response.phone,

    address:
      response.address,

    city:
      response.city,

    state:
      response.state,

    pincode:
      response.pincode,
  },

  items: response.items.map(
    (item) => ({
      productId:
        item.productId,

      productName:
        item.productName,

      productSlug:
        item.productSlug,

      productImageUrl:
        item.productImageUrl,

      unitPrice:
        item.unitPrice,

      quantity:
        item.quantity,

      lineTotal:
        item.lineTotal,
    })
  ),

  subtotal:
    response.subtotal,

  deliveryCharge:
    response.deliveryCharge,

  couponCode:
    response.couponCode,

  discountAmount:
    response.discountAmount,

  total:
    response.total,

  paymentMethod:
    response.paymentMethod,

  status:
    response.status as Order["status"],
};

      // ----------------------------------------
      // Save latest order for confirmation page
      // ----------------------------------------

      localStorage.setItem(
        "elyvantre-last-order",
        JSON.stringify(
          frontendOrder
        )
      );

      // ----------------------------------------
      // Clear cart
      // ----------------------------------------

      clearCart();

      // ----------------------------------------
      // Redirect to confirmation
      // ----------------------------------------

      router.push(
        `/order-confirmation?orderId=${encodeURIComponent(
          response.orderNumber
        )}`
      );

    }  catch (err) {
  console.error(
    "Failed to place order:",
    err
  );

  // ========================================
  // Exact stock conflict
  // ========================================

  if (
    err instanceof ApiError &&
    err.code === "INSUFFICIENT_STOCK"
  ) {
    const productName =
      err.productName ||
      "A product";

    const available =
      err.availableQuantity;

    const requested =
      err.requestedQuantity;

    if (
      typeof available === "number" &&
      typeof requested === "number"
    ) {
      if (available <= 0) {
        setError(
          `${productName} is now out of stock. Please remove it from your cart and try again.`
        );
      } else {
        setError(
          `Stock changed for ${productName}. You requested ${requested}, but only ${available} ${available === 1 ? "unit" : "units"} are currently available. Please go back to your cart and update the quantity.`
        );
      }
    } else {
      setError(
        `${productName} is no longer available in the requested quantity. Please update your cart and try again.`
      );
    }

    return;
  }

  // ========================================
  // Authentication error
  // ========================================

  if (
    err instanceof ApiError &&
    err.status === 401
  ) {
    setError(
      "Your session has expired. Please sign in again."
    );

    return;
  }

  // ========================================
  // Forbidden / CSRF error
  // ========================================

  if (
    err instanceof ApiError &&
    err.status === 403
  ) {
    setError(
      "Security validation failed. Please refresh the page and try again."
    );

    return;
  }

  // ========================================
  // Generic API error
  // ========================================

  if (
    err instanceof Error &&
    err.message
  ) {
    setError(err.message);

    return;
  }

  // ========================================
  // Unknown error
  // ========================================

  setError(
    "Unable to place your order. Please try again."
  );
} finally {
      setIsSubmitting(false);
    }
  };

  // ==========================================
  // Authentication Loading
  // ==========================================

  if (isAuthLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-5">
        <div className="flex flex-col items-center">

          <LoaderCircle
            size={30}
            className="animate-spin"
          />

          <p className="mt-4 text-sm text-muted">
            Checking your account...
          </p>

        </div>
      </main>
    );
  }

  // ==========================================
  // Redirecting to Login
  // ==========================================

  if (!isAuthenticated || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-5">
        <div className="text-center">

          <Lock
            size={30}
            className="mx-auto"
          />

          <h1 className="mt-4 text-xl font-semibold">
            Login required
          </h1>

          <p className="mt-2 text-sm text-muted">
            Please sign in to continue to checkout.
          </p>

          <Link
            href="/login?redirect=%2Fcheckout"
            className="mt-6 inline-flex rounded-full bg-black px-6 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800"
          >
            Sign in
          </Link>

        </div>
      </main>
    );
  }

  // ==========================================
  // Empty Cart
  // ==========================================

  if (items.length === 0) {
    return (
      <main className="min-h-screen bg-background px-5 py-20 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-2xl text-center">

          <h1 className="text-3xl font-semibold tracking-[-0.04em]">
            Your cart is empty
          </h1>

          <p className="mt-3 text-sm text-muted">
            Add some products before proceeding
            to checkout.
          </p>

          <Link
            href="/shop"
            className="mt-8 inline-flex rounded-full bg-black px-7 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800"
          >
            Continue shopping
          </Link>

        </div>
      </main>
    );
  }

  // ==========================================
  // Checkout UI
  // ==========================================

  return (
    <main className="min-h-screen bg-background">

      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-10 lg:py-16">

        {/* Header */}

        <div className="mb-10">

          <Link
            href="/cart"
            className="mb-5 inline-flex items-center gap-2 text-sm text-muted transition hover:text-black"
          >
            <ArrowLeft size={16} />
            Back to cart
          </Link>

          <h1 className="text-4xl font-semibold tracking-[-0.05em] sm:text-5xl">
            Checkout
          </h1>

          <div className="mt-4 flex items-center gap-2 text-sm text-muted">
            <Lock size={15} />
            Secure checkout
          </div>

        </div>

        {/* Error */}

        {error && (
          <div
            role="alert"
            className="mb-8 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <p className="font-semibold">
              Unable to place order
            </p>

            <p className="mt-1">
              {error}
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit}>

          <div className="grid gap-10 lg:grid-cols-[1fr_400px]">

            {/* ================================== */}
            {/* LEFT SIDE */}
            {/* ================================== */}

            <div className="space-y-8">

              {/* Contact */}

              <section className="rounded-3xl border border-border bg-white p-6 sm:p-8">

                <div className="mb-6">

                  <h2 className="text-xl font-semibold">
                    Contact information
                  </h2>

                  <p className="mt-1 text-sm text-muted">
                    We will use this information
                    for order updates.
                  </p>

                </div>

                <div className="grid gap-5 sm:grid-cols-2">

                  {/* First Name */}

                  <div>

                    <label
                      htmlFor="firstName"
                      className="mb-2 block text-sm font-medium"
                    >
                      First name
                    </label>

                    <input
                      required
                      id="firstName"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleChange}
                      placeholder="First name"
                      disabled={isSubmitting}
                      autoComplete="given-name"
                      className="h-12 w-full rounded-xl border border-border px-4 text-sm outline-none transition focus:border-black disabled:cursor-not-allowed disabled:bg-secondary"
                    />

                  </div>

                  {/* Last Name */}

                  <div>

                    <label
                      htmlFor="lastName"
                      className="mb-2 block text-sm font-medium"
                    >
                      Last name
                    </label>

                    <input
                      required
                      id="lastName"
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleChange}
                      placeholder="Last name"
                      disabled={isSubmitting}
                      autoComplete="family-name"
                      className="h-12 w-full rounded-xl border border-border px-4 text-sm outline-none transition focus:border-black disabled:cursor-not-allowed disabled:bg-secondary"
                    />

                  </div>

                  {/* Email */}

                  <div>

                    <label
                      htmlFor="email"
                      className="mb-2 block text-sm font-medium"
                    >
                      Email
                    </label>

                    <input
                      required
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="you@example.com"
                      disabled={isSubmitting}
                      autoComplete="email"
                      className="h-12 w-full rounded-xl border border-border px-4 text-sm outline-none transition focus:border-black disabled:cursor-not-allowed disabled:bg-secondary"
                    />

                  </div>

                  {/* Phone */}

                  <div>

                    <label
                      htmlFor="phone"
                      className="mb-2 block text-sm font-medium"
                    >
                      Phone
                    </label>

                    <input
                      required
                      type="tel"
                      id="phone"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="10-digit mobile number"
                      inputMode="numeric"
                      maxLength={10}
                      disabled={isSubmitting}
                      autoComplete="tel"
                      className="h-12 w-full rounded-xl border border-border px-4 text-sm outline-none transition focus:border-black disabled:cursor-not-allowed disabled:bg-secondary"
                    />

                  </div>

                </div>

              </section>

              {/* Address */}

              <section className="rounded-3xl border border-border bg-white p-6 sm:p-8">

                <div className="mb-6">

                  <h2 className="text-xl font-semibold">
                    Delivery address
                  </h2>

                  <p className="mt-1 text-sm text-muted">
                    Where should we deliver your
                    order?
                  </p>

                </div>

                {savedAddresses.length > 0 && (
                  <div className="mb-6">
                    <p className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#9a8060]">
                      <MapPin size={13} />
                      Saved addresses
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {savedAddresses.map((addr) => {
                        const selected = selectedAddressId === addr.id;
                        return (
                          <button
                            key={addr.id}
                            type="button"
                            onClick={() => {
                              setSelectedAddressId(addr.id);
                              setFormData((prev) => ({
                                ...prev,
                                phone: addr.phone || prev.phone,
                                address: addr.addressLine,
                                city: addr.city,
                                state: addr.state,
                                pincode: addr.pincode,
                              }));
                            }}
                            className={`rounded-2xl border p-3.5 text-left transition ${
                              selected
                                ? "border-black bg-[#faf6ef] ring-1 ring-black/20"
                                : "border-border bg-white hover:border-[#c6a77a]"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="rounded-full bg-[#171717] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-white">
                                {addr.label}
                              </span>
                              {addr.isDefault && (
                                <span className="text-[10px] font-semibold text-[#9a8060]">
                                  Default
                                </span>
                              )}
                            </div>
                            <p className="mt-2 text-xs font-semibold text-[#171717]">
                              {addr.recipientName}
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-xs text-muted">
                              {addr.addressLine}, {addr.city}, {addr.state} — {addr.pincode}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="space-y-5">

                  <div>

                    <label
                      htmlFor="address"
                      className="mb-2 block text-sm font-medium"
                    >
                      Address
                    </label>

                    <input
                      required
                      id="address"
                      name="address"
                      value={formData.address}
                      onChange={handleChange}
                      placeholder="House no., street, area"
                      disabled={isSubmitting}
                      autoComplete="street-address"
                      className="h-12 w-full rounded-xl border border-border px-4 text-sm outline-none transition focus:border-black disabled:cursor-not-allowed disabled:bg-secondary"
                    />

                  </div>

                  <div className="grid gap-5 sm:grid-cols-3">

                    {/* City */}

                    <div>

                      <label
                        htmlFor="city"
                        className="mb-2 block text-sm font-medium"
                      >
                        City
                      </label>

                      <input
                        required
                        id="city"
                        name="city"
                        value={formData.city}
                        onChange={handleChange}
                        placeholder="City"
                        disabled={isSubmitting}
                        autoComplete="address-level2"
                        className="h-12 w-full rounded-xl border border-border px-4 text-sm outline-none transition focus:border-black disabled:cursor-not-allowed disabled:bg-secondary"
                      />

                    </div>

                    {/* State */}

                    <div>

                      <label
                        htmlFor="state"
                        className="mb-2 block text-sm font-medium"
                      >
                        State
                      </label>

                      <input
                        required
                        id="state"
                        name="state"
                        value={formData.state}
                        onChange={handleChange}
                        placeholder="State"
                        disabled={isSubmitting}
                        autoComplete="address-level1"
                        className="h-12 w-full rounded-xl border border-border px-4 text-sm outline-none transition focus:border-black disabled:cursor-not-allowed disabled:bg-secondary"
                      />

                    </div>

                    {/* Pincode */}

                    <div>

                      <label
                        htmlFor="pincode"
                        className="mb-2 block text-sm font-medium"
                      >
                        Pincode
                      </label>

                      <input
                        required
                        id="pincode"
                        inputMode="numeric"
                        name="pincode"
                        value={formData.pincode}
                        onChange={handleChange}
                        placeholder="Pincode"
                        maxLength={6}
                        disabled={isSubmitting}
                        autoComplete="postal-code"
                        className="h-12 w-full rounded-xl border border-border px-4 text-sm outline-none transition focus:border-black disabled:cursor-not-allowed disabled:bg-secondary"
                      />

                    </div>

                  </div>

                </div>

              </section>

              {/* Payment */}

              <section className="rounded-3xl border border-border bg-white p-6 sm:p-8">

                <div className="mb-6">

                  <h2 className="text-xl font-semibold">
                    Payment method
                  </h2>

                  <p className="mt-1 text-sm text-muted">
                    Choose how you want to pay.
                  </p>

                </div>

                <div className="space-y-3">

                  {/* COD */}

                  <label
                    className={`flex cursor-pointer items-center gap-4 rounded-2xl border p-4 transition ${
                      paymentMethod === "cod"
                        ? "border-black"
                        : "border-border"
                    }`}
                  >

                    <input
                      type="radio"
                      name="payment"
                      value="cod"
                      checked={
                        paymentMethod === "cod"
                      }
                      onChange={() =>
                        setPaymentMethod("cod")
                      }
                      disabled={isSubmitting}
                    />

                    <div>

                      <p className="text-sm font-semibold">
                        Cash on Delivery
                      </p>

                      <p className="mt-1 text-xs text-muted">
                        Pay when your order arrives.
                      </p>

                    </div>

                  </label>

                  {/* Online */}

                  <label
                    className={`flex cursor-pointer items-center gap-4 rounded-2xl border p-4 transition ${
                      paymentMethod === "online"
                        ? "border-black"
                        : "border-border"
                    }`}
                  >

                    <input
                      type="radio"
                      name="payment"
                      value="online"
                      checked={
                        paymentMethod === "online"
                      }
                      onChange={() =>
                        setPaymentMethod("online")
                      }
                      disabled={isSubmitting}
                    />

                    <div>

                      <p className="text-sm font-semibold">
                        Online Payment
                      </p>

                      <p className="mt-1 text-xs text-muted">
                        UPI, cards and other
                        supported methods.
                      </p>

                    </div>

                  </label>

                </div>

              </section>

            </div>

            {/* ================================== */}
            {/* RIGHT SIDE */}
            {/* ================================== */}

            <aside className="lg:sticky lg:top-28 lg:h-fit">

              <div className="rounded-3xl border border-border bg-white p-6 sm:p-8">

                <h2 className="text-xl font-semibold">
                  Order summary
                </h2>

                {/* ================================== */}
{/* Coupon Section */}
{/* ================================== */}

<div className="mt-6 rounded-2xl border border-border bg-secondary/40 p-4">

  <div className="flex items-center justify-between gap-2">
    <h3 className="text-sm font-semibold">
      Apply Coupon
    </h3>
    <button
      type="button"
      onClick={() => setCouponDrawerOpen(true)}
      className="inline-flex items-center gap-1 text-xs font-semibold text-[#9a8060] hover:underline"
    >
      <TicketPercent size={13} />
      View offers
    </button>
  </div>

  {!appliedCoupon ? (
    <>
      <div className="mt-3 flex gap-2">

        <input
          type="text"
          value={couponCode}
          onChange={(e) => {
            setCouponCode(e.target.value.toUpperCase());
            setCouponMessage("");
            setCouponMessageType("");
          }}
          placeholder="Enter coupon code"
          disabled={isApplyingCoupon || isSubmitting}
          className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-white px-3 text-sm uppercase outline-none focus:border-black disabled:opacity-60"
        />

        <button
          type="button"
          onClick={() => void handleApplyCoupon()}
          disabled={isApplyingCoupon || isSubmitting}
          className="rounded-xl bg-black px-4 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-60"
        >
          {isApplyingCoupon ? "Checking..." : "Apply"}
        </button>

      </div>
    </>
  ) : (
    <div className="mt-3 flex items-center justify-between gap-3">

      <div>
        <p className="text-sm font-semibold text-green-700">
          {appliedCoupon.code} Applied
        </p>

        <p className="mt-1 text-xs text-muted">
          You saved ₹
          {discountAmount.toLocaleString("en-IN")}
        </p>
      </div>

      <button
        type="button"
        onClick={handleRemoveCoupon}
        disabled={isSubmitting}
        className="text-xs font-semibold text-red-600 hover:underline"
      >
        Remove
      </button>

    </div>
  )}

  {couponMessage && (
    <p
      className={`mt-3 text-xs ${
        couponMessageType === "success"
          ? "text-green-700"
          : "text-red-600"
      }`}
    >
      {couponMessage}
    </p>
  )}

</div>

                <div className="mt-6 space-y-5">

                  {items.map((item) => (

                    <div
                      key={item.cartKey}
                      className="flex gap-4"
                    >

                      <div className="h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-secondary">

                        <img
                          src={resolveProductImageUrl(item.product.imageUrl)}
                          alt={item.product.name}
                          className="h-full w-full object-cover"
                        />

                      </div>

                      <div className="min-w-0 flex-1">

                        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                          {item.product.brand}
                        </p>

                        <p className="mt-1 truncate text-sm font-medium">
                          {item.product.name}
                        </p>

                        <p className="mt-1 text-xs text-muted">
                          Qty: {item.quantity}
                          {item.variant
                            ? ` · ${item.variant.size} / ${item.variant.color}`
                            : ""}
                        </p>

                      </div>

                      <p className="text-sm font-semibold">
                        ₹
                        {(
                          item.product.price *
                          item.quantity
                        ).toLocaleString("en-IN")}
                      </p>

                    </div>

                  ))}

                </div>

                <div className="my-6 border-t border-border" />

                <div className="space-y-3 text-sm">

                  <div className="flex justify-between">

                    <span className="text-muted">
                      Subtotal
                    </span>

                    <span>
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

                    <span>
                      {deliveryCharge === 0
                        ? "FREE"
                        : `₹${deliveryCharge}`}
                    </span>

                  </div>

                </div>

                {appliedCoupon && (
  <div className="flex justify-between text-sm">

    <span className="text-green-700">
      Coupon Discount ({appliedCoupon.code})
    </span>

    <span className="font-semibold text-green-700">
      -₹
      {discountAmount.toLocaleString("en-IN")}
    </span>

  </div>
)}

                <div className="my-6 border-t border-border" />

                <div className="flex items-center justify-between">

                  <span className="text-base font-semibold">
                    Total
                  </span>

                  <span className="text-xl font-bold">
                    ₹
                    {total.toLocaleString(
                      "en-IN"
                    )}
                  </span>

                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-6 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-black text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
                >

                  {isSubmitting ? (
                    <>
                      <LoaderCircle
                        size={18}
                        className="animate-spin"
                      />
                      Placing order...
                    </>
                  ) : (
                    "Place order"
                  )}

                </button>

                <p className="mt-4 text-center text-xs leading-5 text-muted">
                  By placing your order, you agree
                  to our terms and conditions.
                </p>

              </div>

            </aside>

          </div>

        </form>

      </div>

      <CouponPickerDrawer
        open={couponDrawerOpen}
        onClose={() => setCouponDrawerOpen(false)}
        subtotal={subtotal}
        appliedCode={appliedCoupon?.code ?? null}
        onApply={(code) => {
          setCouponCode(code);
          void handleApplyCoupon(code);
        }}
      />

    </main>
  );
}