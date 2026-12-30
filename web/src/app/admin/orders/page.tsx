"use client";

import { useEffect, useMemo, useState } from "react";

import {
  AlertCircle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Eye,
  Loader2,
  Package,
  RefreshCw,
  Search,
  ShieldAlert,
  ShoppingBag,
  Truck,
  CheckCircle2,
  CircleCheck,
  XCircle,
  X,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { resolveProductImageUrl } from "@/lib/imageUtils";
import OrderInvoicePrintModal from "@/components/admin/OrderInvoicePrintModal";
import { Printer } from "lucide-react";

import {
  getAdminOrders,
  updateAdminOrderStatus,
  AdminApiError,
  type AdminOrder,
} from "@/services/adminService";


// ============================================================
// Constants
// ============================================================

const PAGE_SIZE = 10;


// ============================================================
// Status Helpers
// ============================================================

function getStatusLabel(
  status: AdminOrder["status"]
) {
  switch (status) {
    case "PLACED":
      return "Placed";

    case "CONFIRMED":
      return "Confirmed";

    case "SHIPPED":
      return "Shipped";

    case "DELIVERED":
      return "Delivered";

    case "CANCELLED":
      return "Cancelled";

    default:
      return status;
  }
}


function getStatusClasses(
  status: AdminOrder["status"]
) {
  switch (status) {
    case "PLACED":
      return "bg-amber-50 text-amber-700 border-amber-200";

    case "CONFIRMED":
      return "bg-blue-50 text-blue-700 border-blue-200";

    case "SHIPPED":
      return "bg-violet-50 text-violet-700 border-violet-200";

    case "DELIVERED":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";

    case "CANCELLED":
      return "bg-red-50 text-red-700 border-red-200";

    default:
      return "bg-slate-50 text-slate-700 border-slate-200";
  }
}


function getStatusIcon(
  status: AdminOrder["status"]
) {
  switch (status) {
    case "PLACED":
      return Clock3;

    case "CONFIRMED":
      return CheckCircle2;

    case "SHIPPED":
      return Truck;

    case "DELIVERED":
      return CircleCheck;

    case "CANCELLED":
      return XCircle;

    default:
      return Package;
  }
}


// ============================================================
// Valid Next Statuses
// ============================================================

function getNextStatuses(
  status: AdminOrder["status"]
): AdminOrder["status"][] {

  switch (status) {

    case "PLACED":
      return [
        "CONFIRMED",
        "CANCELLED",
      ];

    case "CONFIRMED":
      return [
        "SHIPPED",
        "CANCELLED",
      ];

    case "SHIPPED":
      return [
        "DELIVERED",
      ];

    case "DELIVERED":
      return [];

    case "CANCELLED":
      return [];

    default:
      return [];
  }
}


// ============================================================
// Date Formatter
// ============================================================

function formatDate(
  value: string
) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString(
    "en-IN",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }
  );
}


// ============================================================
// Currency Formatter
// ============================================================

function formatCurrency(
  value: number
) {
  return `₹${value.toLocaleString(
    "en-IN",
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }
  )}`;
}


// ============================================================
// Main Page
// ============================================================

export default function AdminOrdersPage() {

  const {
    user,
    isLoading: authLoading,
  } = useAuth();


  // ----------------------------------------------------------
  // Orders
  // ----------------------------------------------------------

  const [orders, setOrders] =
    useState<AdminOrder[]>([]);


  // ----------------------------------------------------------
  // Pagination
  // ----------------------------------------------------------

  const [page, setPage] =
    useState(0);

  const [totalPages, setTotalPages] =
    useState(0);

  const [totalElements, setTotalElements] =
    useState(0);


  // ----------------------------------------------------------
  // Loading
  // ----------------------------------------------------------

  const [loading, setLoading] =
    useState(true);


  // ----------------------------------------------------------
  // Error
  // ----------------------------------------------------------

  const [error, setError] =
    useState<string | null>(null);


  // ----------------------------------------------------------
  // Search
  // ----------------------------------------------------------

  const [search, setSearch] =
    useState("");


  // ----------------------------------------------------------
  // Selected Order
  // ----------------------------------------------------------

  const [selectedOrder, setSelectedOrder] =
    useState<AdminOrder | null>(null);
  const [printOrder, setPrintOrder] =
    useState<AdminOrder | null>(null);


  // ----------------------------------------------------------
  // Updating Order
  // ----------------------------------------------------------

  const [updatingOrderNumber, setUpdatingOrderNumber] =
    useState<string | null>(null);


  // ----------------------------------------------------------
  // Success Message
  // ----------------------------------------------------------

  const [successMessage, setSuccessMessage] =
    useState<string | null>(null);


  // ----------------------------------------------------------
  // Load Orders
  // ----------------------------------------------------------

  async function loadOrders(
    requestedPage = page
  ) {

    setLoading(true);

    setError(null);

    try {

      const data =
        await getAdminOrders(
          requestedPage,
          PAGE_SIZE
        );


      setOrders(
        data.content
      );

      setPage(
        data.number
      );

      setTotalPages(
        data.totalPages
      );

      setTotalElements(
        data.totalElements
      );

    } catch (err) {

      console.error(
        "Failed to load admin orders:",
        err
      );


      if (
        err instanceof AdminApiError &&
        err.status === 401
      ) {

        setError(
          "Your session has expired. Please sign in again."
        );

      } else if (
        err instanceof AdminApiError &&
        err.status === 403
      ) {

        setError(
          "You do not have permission to access admin orders."
        );

      } else if (
        err instanceof Error
      ) {

        setError(
          err.message
        );

      } else {

        setError(
          "Unable to load admin orders."
        );
      }

    } finally {

      setLoading(false);
    }
  }


  // ----------------------------------------------------------
  // Auth + Initial Load
  // ----------------------------------------------------------

  useEffect(() => {

    if (authLoading) {
      return;
    }


    if (!user) {

      window.location.href =
        "/login?redirect=%2Fadmin%2Forders";

      return;
    }


    if (user.role !== "ADMIN") {

      setError(
        "You do not have permission to access admin orders."
      );

      setLoading(false);

      return;
    }


    loadOrders(0);

  }, [
    user,
    authLoading,
  ]);


  // ----------------------------------------------------------
  // Search Filter
  // ----------------------------------------------------------

  const filteredOrders =
    useMemo(() => {

      const query =
        search
          .trim()
          .toLowerCase();


      if (!query) {
        return orders;
      }


      return orders.filter(
        (order) => {

          const customerName =
            `${order.firstName} ${order.lastName}`
              .toLowerCase();


          return (
            order.orderNumber
              .toLowerCase()
              .includes(query)

            ||

            customerName
              .includes(query)

            ||

            order.email
              .toLowerCase()
              .includes(query)

            ||

            order.phone
              .toLowerCase()
              .includes(query)

            ||

            order.status
              .toLowerCase()
              .includes(query)

              ||
            (order.couponCode ?? "").toLowerCase().includes(query)
          );
        }
      );

    }, [
      orders,
      search,
    ]);


  // ----------------------------------------------------------
  // Update Order Status
  // ----------------------------------------------------------

  async function handleStatusUpdate(
    order: AdminOrder,
    newStatus: AdminOrder["status"]
  ) {

    if (
      order.status === newStatus
    ) {
      return;
    }
    let trackingId: string | undefined;

    if (newStatus === "SHIPPED") {
      const enteredTrackingId = window.prompt(
        "Enter courier tracking ID for this shipment:"
      );
      if (enteredTrackingId === null) return;
      trackingId = enteredTrackingId.trim();
      if (!trackingId) {
        setError("Tracking ID is required before marking an order as shipped.");
        return;
      }
    }

    if (
      newStatus === "CANCELLED"
    ) {

      const confirmed =
        window.confirm(
          `Are you sure you want to cancel order ${order.orderNumber}?\n\nStock will be restored automatically.`
        );


      if (!confirmed) {
        return;
      }
    }


    setUpdatingOrderNumber(
      order.orderNumber
    );

    setError(null);

    setSuccessMessage(null);


    try {

      const updatedOrder =
        await updateAdminOrderStatus(
          order.orderNumber,
          newStatus,
          trackingId
        );


      setOrders(
        (currentOrders) =>
          currentOrders.map(
            (currentOrder) =>
              currentOrder.orderNumber ===
              updatedOrder.orderNumber
                ? updatedOrder
                : currentOrder
          )
      );


      setSelectedOrder(
        (currentSelected) =>
          currentSelected?.orderNumber ===
          updatedOrder.orderNumber
            ? updatedOrder
            : currentSelected
      );


      setSuccessMessage(
        `Order ${updatedOrder.orderNumber} updated to ${getStatusLabel(
          updatedOrder.status
        )}.`
      );


      window.setTimeout(() => {

        setSuccessMessage(null);

      }, 4000);

    } catch (err) {

      console.error(
        "Failed to update order status:",
        err
      );


      if (
        err instanceof AdminApiError &&
        err.status === 401
      ) {

        setError(
          "Your session has expired. Please sign in again."
        );

      } else if (
        err instanceof AdminApiError &&
        err.status === 403
      ) {

        setError(
          "You do not have permission to update this order."
        );

      } else if (
        err instanceof Error
      ) {

        setError(
          err.message
        );

      } else {

        setError(
          "Unable to update order status."
        );
      }

    } finally {

      setUpdatingOrderNumber(null);
    }
  }


  // ==========================================================
  // Loading Screen
  // ==========================================================

  if (authLoading || loading) {

    return (
      <main className="min-h-screen bg-slate-50">

        <div className="mx-auto max-w-7xl px-6 py-8">

          <div className="animate-pulse">

            <div className="h-9 w-72 rounded-xl bg-slate-200" />

            <div className="mt-3 h-5 w-96 max-w-full rounded-lg bg-slate-200" />

            <div className="mt-8 h-14 rounded-2xl bg-white" />

            <div className="mt-6 space-y-4">

              {Array.from({
                length: 6,
              }).map(
                (_, index) => (

                  <div
                    key={index}
                    className="h-28 rounded-2xl bg-white shadow-sm"
                  />

                )
              )}

            </div>

          </div>

        </div>

      </main>
    );
  }


  // ==========================================================
  // Error Screen
  // ==========================================================

  if (
    error &&
    !orders.length
  ) {

    return (
      <main className="min-h-screen bg-slate-50">

        <div className="mx-auto flex min-h-[70vh] max-w-xl items-center justify-center px-6">

          <div className="w-full rounded-3xl border border-red-100 bg-white p-8 text-center shadow-sm">

            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">

              <ShieldAlert size={28} />

            </div>


            <h1 className="mt-5 text-xl font-bold text-slate-900">

              Unable to Load Orders

            </h1>


            <p className="mt-2 text-sm leading-6 text-slate-500">

              {error}

            </p>


            <button
              type="button"
              onClick={() => loadOrders(page)}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
            >

              <RefreshCw size={16} />

              Try Again

            </button>

          </div>

        </div>

      </main>
    );
  }


  // ==========================================================
  // Main UI
  // ==========================================================

  return (
    <main className="min-h-screen bg-slate-50">


      {/* ======================================================
          Header
      ====================================================== */}

      <section className="border-b border-slate-200 bg-white">

        <div className="mx-auto max-w-7xl px-6 py-6">

          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">

            <div>

              <button
                type="button"
                onClick={() => {
                  window.location.href =
                    "/admin";
                }}
                className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-slate-900"
              >

                <ArrowLeft size={16} />

                Dashboard

              </button>


              <div className="flex items-center gap-3">

                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white">

                  <ShoppingBag size={22} />

                </div>


                <div>

                  <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">

                    Orders

                  </h1>

                  <p className="mt-1 text-sm text-slate-500">

                    Manage and process customer orders.

                  </p>

                </div>

              </div>

            </div>


            <button
              type="button"
              onClick={() => loadOrders(page)}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >

              <RefreshCw
                size={16}
                className={
                  loading
                    ? "animate-spin"
                    : ""
                }
              />

              Refresh

            </button>

          </div>

        </div>

      </section>


      {/* ======================================================
          Content
      ====================================================== */}

      <section className="mx-auto max-w-7xl px-6 py-8">


        {/* ====================================================
            Success Message
        ==================================================== */}

        {successMessage && (

          <div className="mb-6 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">

            <CheckCircle2 size={18} />

            <span>
              {successMessage}
            </span>

          </div>

        )}


        {/* ====================================================
            Error Message
        ==================================================== */}

        {error && orders.length > 0 && (

          <div className="mb-6 flex items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">

            <div className="flex items-center gap-3">

              <AlertCircle size={18} />

              <span>
                {error}
              </span>

            </div>


            <button
              type="button"
              onClick={() =>
                setError(null)
              }
              className="rounded-lg p-1 transition hover:bg-red-100"
            >

              <X size={16} />

            </button>

          </div>

        )}


        {/* ====================================================
            Search + Summary
        ==================================================== */}

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">

          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">


            {/* Search */}

            <div className="relative w-full lg:max-w-xl">

              <Search
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />


              <input
                type="text"
                value={search}
                onChange={(event) =>
                  setSearch(
                    event.target.value
                  )
                }
                placeholder="Search order number, customer, email, phone, coupon or status..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:ring-2 focus:ring-slate-100"
              />

            </div>


            {/* Total */}

            <div className="flex items-center gap-3 text-sm text-slate-500">

              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600">

                <Package size={17} />

              </div>


              <div>

                <p className="font-semibold text-slate-900">

                  {totalElements}

                </p>

                <p>
                  Total Orders
                </p>

              </div>

            </div>

          </div>

        </div>


        {/* ====================================================
            Orders Table
        ==================================================== */}

        <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">


          {/* Desktop Header */}

          <div className="hidden grid-cols-[1.2fr_1.4fr_1fr_0.9fr_1fr_1.1fr] gap-4 border-b border-slate-200 bg-slate-50 px-5 py-4 text-xs font-bold uppercase tracking-wider text-slate-500 lg:grid">

            <div>
              Order
            </div>

            <div>
              Customer
            </div>

            <div>
              Date
            </div>

            <div>
              Amount
            </div>

            <div>
              Status
            </div>

            <div>
              Action
            </div>

          </div>


          {/* Empty State */}

          {filteredOrders.length === 0 && (

            <div className="px-6 py-16 text-center">

              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">

                <Package size={27} />

              </div>


              <h2 className="mt-5 text-lg font-bold text-slate-900">

                No Orders Found

              </h2>


              <p className="mt-2 text-sm text-slate-500">

                {search
                  ? "Try a different search term."
                  : "There are no orders to display."}

              </p>

            </div>

          )}


          {/* Orders */}

          {filteredOrders.map(
            (order) => {

              const StatusIcon =
                getStatusIcon(
                  order.status
                );


              const nextStatuses =
                getNextStatuses(
                  order.status
                );


              const isUpdating =
                updatingOrderNumber ===
                order.orderNumber;


              return (

                <div
                  key={order.orderNumber}
                  className="border-b border-slate-100 last:border-b-0"
                >


                  {/* Desktop Row */}

                  <div className="hidden grid-cols-[1.2fr_1.4fr_1fr_0.9fr_1fr_1.1fr] items-center gap-4 px-5 py-5 lg:grid">


                    {/* Order */}

                    <div>

                      <p className="font-bold text-slate-900">

                        {order.orderNumber}

                      </p>

                      <p className="mt-1 text-xs text-slate-400">

                        {order.items.length}{" "}
                        {order.items.length === 1
                          ? "item"
                          : "items"}

                      </p>

                      {order.couponCode && (
  <span className="mt-2 inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
    {order.couponCode}
  </span>
)}
                      {order.discountAmount !== undefined && order.discountAmount > 0 && (
  <span className="mt-2 inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700">
    Save {formatCurrency(order.discountAmount)}
  </span>
)}

                    </div>

                    


                    {/* Customer */}

                    <div>

                      <p className="font-semibold text-slate-800">

                        {order.firstName}{" "}
                        {order.lastName}

                      </p>

                      <p className="mt-1 truncate text-xs text-slate-500">

                        {order.email}

                      </p>

                    </div>


                    {/* Date */}

                    <div className="text-sm text-slate-600">

                      {formatDate(
                        order.createdAt
                      )}

                    </div>


                    {/* Amount */}

                    <div>

                      <p className="font-bold text-slate-900">

                        {formatCurrency(
                          order.total
                        )}

                      </p>

                      <p className="mt-1 text-xs text-slate-400">

                        {order.paymentMethod}

                      </p>

                    </div>


                    {/* Status */}

                    <div>

                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${getStatusClasses(
                          order.status
                        )}`}
                      >

                        <StatusIcon
                          size={13}
                        />

                        {getStatusLabel(
                          order.status
                        )}

                      </span>

                    </div>


                    {/* Action */}

                    <div className="flex items-center gap-2">

                      <button
                        type="button"
                        onClick={() =>
                          setSelectedOrder(
                            order
                          )
                        }
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                      >

                        <Eye size={15} />

                        View

                      </button>


                      {nextStatuses.length >
                        0 && (

                        <select
                          value=""
                          disabled={isUpdating}
                          onChange={(event) => {

                            const value =
                              event.target.value as AdminOrder["status"];

                            if (value) {
                              handleStatusUpdate(
                                order,
                                value
                              );
                            }
                          }}
                          className="max-w-[130px] rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-slate-400 disabled:opacity-60"
                        >

                          <option value="">
                            {isUpdating
                              ? "Updating..."
                              : "Update"}
                          </option>


                          {nextStatuses.map(
                            (status) => (

                              <option
                                key={status}
                                value={status}
                              >
                                {getStatusLabel(
                                  status
                                )}
                              </option>

                            )
                          )}

                        </select>

                      )}

                    </div>

                  </div>


                  {/* Mobile / Tablet Card */}

                  <div className="p-5 lg:hidden">


                    <div className="flex items-start justify-between gap-4">

                      <div>

                        <p className="font-bold text-slate-900">

                          {order.orderNumber}

                        </p>

                        <p className="mt-1 text-xs text-slate-400">

                          {formatDate(
                            order.createdAt
                          )}

                        </p>

                      </div>


                      <span
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${getStatusClasses(
                          order.status
                        )}`}
                      >

                        <StatusIcon
                          size={13}
                        />

                        {getStatusLabel(
                          order.status
                        )}

                      </span>

                    </div>


                    <div className="mt-5 grid grid-cols-2 gap-4">

                      <div>

                        <p className="text-xs font-medium text-slate-400">
                          Customer
                        </p>

                        <p className="mt-1 text-sm font-semibold text-slate-800">

                          {order.firstName}{" "}
                          {order.lastName}

                        </p>

                      </div>


                      <div>

                        <p className="text-xs font-medium text-slate-400">
                          Amount
                        </p>

                        <p className="mt-1 text-sm font-bold text-slate-900">

                          {formatCurrency(
                            order.total
                          )}

                        </p>

                      </div>
                      {order.couponCode && (
  <div>
    <p className="text-xs font-medium text-slate-400">
      Coupon
    </p>

    <p className="mt-1 text-sm font-bold text-emerald-700">
      {order.couponCode}
    </p>
  </div>
)}


                      <div>

                        <p className="text-xs font-medium text-slate-400">
                          Payment
                        </p>

                        <p className="mt-1 text-sm font-semibold text-slate-700">

                          {order.paymentMethod}

                        </p>

                      </div>


                      <div>

                        <p className="text-xs font-medium text-slate-400">
                          Items
                        </p>

                        <p className="mt-1 text-sm font-semibold text-slate-700">

                          {order.items.length}

                        </p>

                      </div>

                    </div>


                    <div className="mt-5 flex flex-wrap gap-2">

                      <button
                        type="button"
                        onClick={() =>
                          setSelectedOrder(
                            order
                          )
                        }
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                      >

                        <Eye size={15} />

                        View Order

                      </button>


                      {nextStatuses.map(
                        (status) => (

                          <button
                            key={status}
                            type="button"
                            disabled={isUpdating}
                            onClick={() =>
                              handleStatusUpdate(
                                order,
                                status
                              )
                            }
                            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                          >

                            {isUpdating ? (
                              <Loader2
                                size={14}
                                className="animate-spin"
                              />
                            ) : (
                              <CheckCircle2
                                size={14}
                              />
                            )}

                            {getStatusLabel(
                              status
                            )}

                          </button>

                        )
                      )}

                    </div>

                  </div>

                </div>

              );

            }
          )}

        </div>


        {/* ====================================================
            Pagination
        ==================================================== */}

        {totalPages > 1 && (

          <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">


            <p className="text-sm text-slate-500">

              Page{" "}
              <span className="font-semibold text-slate-900">
                {page + 1}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-slate-900">
                {totalPages}
              </span>

            </p>


            <div className="flex items-center gap-2">

              <button
                type="button"
                disabled={
                  page === 0 ||
                  loading
                }
                onClick={() =>
                  loadOrders(
                    page - 1
                  )
                }
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >

                <ChevronLeft
                  size={17}
                />

                Previous

              </button>


              <button
                type="button"
                disabled={
                  page >=
                    totalPages - 1 ||
                  loading
                }
                onClick={() =>
                  loadOrders(
                    page + 1
                  )
                }
                className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
              >

                Next

                <ChevronRight
                  size={17}
                />

              </button>

            </div>

          </div>

        )}

      </section>


      {/* ======================================================
          Order Details Modal
      ====================================================== */}

      {selectedOrder && (

        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">

          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">


            {/* Modal Header */}

            <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-6">

              <div>

                <div className="flex items-center gap-3">

                  <h2 className="text-xl font-bold text-slate-900">

                    Order Details

                  </h2>


                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${getStatusClasses(
                      selectedOrder.status
                    )}`}
                  >

                    {getStatusLabel(
                      selectedOrder.status
                    )}

                  </span>

                </div>


                <p className="mt-1 text-sm text-slate-500">

                  {selectedOrder.orderNumber}

                </p>

              </div>


              <button
                type="button"
                onClick={() =>
                  setSelectedOrder(null)
                }
                className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >

                <X size={20} />

              </button>

            </div>


            {/* Modal Content */}

            <div className="overflow-y-auto p-6">


              {/* Customer */}

              <div>

                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">

                  Customer

                </h3>


                <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">

                  <div className="grid gap-4 sm:grid-cols-2">

                    <div>

                      <p className="text-xs text-slate-400">
                        Name
                      </p>

                      <p className="mt-1 text-sm font-semibold text-slate-800">

                        {selectedOrder.firstName}{" "}
                        {selectedOrder.lastName}

                      </p>

                    </div>


                    <div>

                      <p className="text-xs text-slate-400">
                        Phone
                      </p>

                      <p className="mt-1 text-sm font-semibold text-slate-800">

                        {selectedOrder.phone}

                      </p>

                    </div>


                    <div>

                      <p className="text-xs text-slate-400">
                        Email
                      </p>

                      <p className="mt-1 break-all text-sm font-semibold text-slate-800">

                        {selectedOrder.email}

                      </p>

                    </div>


                    <div>

                      <p className="text-xs text-slate-400">
                        Payment
                      </p>

                      <p className="mt-1 text-sm font-semibold text-slate-800">

                        {selectedOrder.paymentMethod}

                      </p>

                    </div>

                  </div>


                  <div className="mt-4 border-t border-slate-200 pt-4">

                    <p className="text-xs text-slate-400">
                      Delivery Address
                    </p>

                    <p className="mt-1 text-sm leading-6 font-medium text-slate-700">

                      {selectedOrder.address},{" "}
                      {selectedOrder.city},{" "}
                      {selectedOrder.state} -{" "}
                      {selectedOrder.pincode}

                    </p>

                  </div>

                </div>

              </div>


              {/* Products */}

              <div className="mt-8">

                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">

                  Products

                </h3>


                <div className="mt-3 divide-y divide-slate-100 rounded-2xl border border-slate-200">

                  {selectedOrder.items.map(
                    (item, index) => (

                      <div
                        key={`${selectedOrder.orderNumber}-${item.productId}-${index}`}
                        className="flex gap-4 p-4"
                      >

                        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100">

                          {item.productImageUrl ? (

                            <img
                              src={
                                resolveProductImageUrl(item.productImageUrl)
                              }
                              alt={
                                item.productName
                              }
                              className="h-full w-full object-cover"
                            />

                          ) : (

                            <Package
                              size={22}
                              className="text-slate-400"
                            />

                          )}

                        </div>


                        <div className="min-w-0 flex-1">

                          <p className="font-semibold text-slate-900">

                            {item.productName}

                          </p>

                          <p className="mt-1 text-xs text-slate-500">

                            Quantity:{" "}
                            {item.quantity}

                          </p>

                          <p className="mt-1 text-xs text-slate-500">

                            Unit Price:{" "}
                            {formatCurrency(
                              item.unitPrice
                            )}

                          </p>

                        </div>


                        <div className="text-right">

                          <p className="font-bold text-slate-900">

                            {formatCurrency(
                              item.lineTotal
                            )}

                          </p>

                        </div>

                      </div>

                    )
                  )}

                </div>

              </div>


              {/* Price Summary */}

              <div className="mt-8">

                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">

                  Payment Summary

                </h3>


                <div className="mt-3 rounded-2xl border border-slate-200 p-4">

                  <div className="flex justify-between gap-4 text-sm">

                    <span className="text-slate-500">
                      Subtotal
                    </span>

                    <span className="font-semibold text-slate-800">

                      {formatCurrency(
                        selectedOrder.subtotal
                      )}

                    </span>

                  </div>


                  <div className="mt-3 flex justify-between gap-4 text-sm">

                    <span className="text-slate-500">
                      Delivery
                    </span>

                    <span className="font-semibold text-slate-800">

                      {formatCurrency(
                        selectedOrder.deliveryCharge
                      )}

                    </span>

                  </div>

                  {selectedOrder.couponCode &&
  (selectedOrder.discountAmount ?? 0) > 0 && (
    <div className="mt-3 flex justify-between gap-4 text-sm">
      <span className="font-medium text-emerald-700">
        Coupon Discount ({selectedOrder.couponCode})
      </span>

      <span className="font-bold text-emerald-700">
        -{formatCurrency(
          selectedOrder.discountAmount ?? 0
        )}
      </span>
    </div>
)}


                  <div className="my-4 border-t border-slate-200" />


                  <div className="flex justify-between gap-4">

                    <span className="font-bold text-slate-900">
                      Total
                    </span>

                    <span className="text-lg font-bold text-slate-900">

                      {formatCurrency(
                        selectedOrder.total
                      )}

                    </span>

                  </div>

                </div>

              </div>


              {/* Status Actions */}

              {selectedOrder && (
                <div className="mt-8">
                  <button
                    type="button"
                    onClick={() => setPrintOrder(selectedOrder)}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:border-slate-900"
                  >
                    <Printer size={16} />
                    Print GST Invoice / Shipping Label
                  </button>
                </div>
              )}

              {getNextStatuses(
                selectedOrder.status
              ).length > 0 && (

                <div className="mt-8">

                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">

                    Update Status

                  </h3>


                  <div className="mt-3 flex flex-wrap gap-3">

                    {getNextStatuses(
                      selectedOrder.status
                    ).map(
                      (status) => (

                        <button
                          key={status}
                          type="button"
                          disabled={
                            updatingOrderNumber ===
                            selectedOrder.orderNumber
                          }
                          onClick={() =>
                            handleStatusUpdate(
                              selectedOrder,
                              status
                            )
                          }
                          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                        >

                          {updatingOrderNumber ===
                          selectedOrder.orderNumber ? (

                            <Loader2
                              size={16}
                              className="animate-spin"
                            />

                          ) : (

                            <CheckCircle2
                              size={16}
                            />

                          )}

                          {getStatusLabel(
                            status
                          )}

                        </button>

                      )
                    )}

                  </div>

                </div>

              )}

            </div>

          </div>

        </div>

      )}

      <OrderInvoicePrintModal
        order={printOrder}
        onClose={() => setPrintOrder(null)}
      />

    </main>
  );
}