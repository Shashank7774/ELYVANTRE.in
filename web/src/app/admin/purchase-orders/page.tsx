
"use client";

import { useEffect, useMemo, useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Package,
  Plus,
  Search,
  RefreshCw,
  Truck,
  CheckCircle2,
  Clock,
  X,
  Trash2,
  Loader2,
  ShoppingBag,
  IndianRupee,
  CalendarDays,
  Eye,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";

import {
  getPurchaseOrders,
  getPurchaseOrderSuppliers,
  getPurchaseOrderProducts,
  createPurchaseOrder,
  markPurchaseOrderOrdered,
  receivePurchaseOrder,
  PurchaseOrder,
  SupplierOption,
  ProductOption,
  PurchaseOrderItemRequest,
} from "@/services/purchaseOrderService";

const PAGE_SIZE = 10;

type DraftItem = {
  productId: string;
  quantity: string;
  unitCost: string;
};

const emptyItem: DraftItem = {
  productId: "",
  quantity: "1",
  unitCost: "",
};

function money(value: number) {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function dateFormat(value?: string) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function statusStyle(status: string) {
  switch (status) {
    case "DRAFT":
      return "bg-slate-100 text-slate-700 border-slate-200";
    case "ORDERED":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "RECEIVED":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "CANCELLED":
      return "bg-red-50 text-red-700 border-red-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
}

function paymentStyle(status: string) {
  switch (status) {
    case "PAID":
      return "bg-emerald-50 text-emerald-700";
    case "PARTIAL":
      return "bg-amber-50 text-amber-700";
    default:
      return "bg-red-50 text-red-700";
  }
}

export default function PurchaseOrdersPage() {
  const router = useRouter();

  const { user, isLoading: authLoading } = useAuth();

  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierOption[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState<number | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<PurchaseOrder | null>(null);

  const [supplierId, setSupplierId] = useState("");
  const [paidAmount, setPaidAmount] = useState("0");
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<DraftItem[]>([{ ...emptyItem }]);

  const [initializing, setInitializing] = useState(true);

  // ---------------------------------------------
  // AUTHORIZATION
  // ---------------------------------------------

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      router.replace("/login?redirect=%2Fadmin%2Fpurchase-orders");
      return;
    }

    if (user.role !== "ADMIN") {
      router.replace("/");
      return;
    }

    setInitializing(false);
  }, [authLoading, user, router]);

  // ---------------------------------------------
  // LOAD DATA
  // ---------------------------------------------

  async function loadOrders(requestedPage = page) {
    try {
      setLoading(true);
      setError("");

      const response = await getPurchaseOrders(
        requestedPage,
        PAGE_SIZE
      );

      setOrders(response.content || []);
      setPage(response.number ?? requestedPage);
      setTotalPages(response.totalPages ?? 0);
      setTotalElements(response.totalElements ?? 0);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load purchase orders."
      );
    } finally {
      setLoading(false);
    }
  }

  async function loadFormOptions() {
    try {
      const [supplierData, productData] = await Promise.all([
        getPurchaseOrderSuppliers(),
        getPurchaseOrderProducts(),
      ]);

      setSuppliers(supplierData);
      setProducts(productData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load suppliers and products."
      );
    }
  }

  useEffect(() => {
    if (!initializing && user?.role === "ADMIN") {
      loadOrders(0);
      loadFormOptions();
    }
  }, [initializing, user]);

  // ---------------------------------------------
  // SUMMARY
  // ---------------------------------------------

  const summary = useMemo(() => {
    return {
      total: totalElements,
      draft: orders.filter((o) => o.status === "DRAFT").length,
      ordered: orders.filter((o) => o.status === "ORDERED").length,
      received: orders.filter((o) => o.status === "RECEIVED").length,
    };
  }, [orders, totalElements]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesSearch =
        !query ||
        order.poNumber?.toLowerCase().includes(query) ||
        order.supplierName?.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "ALL" || order.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, search, statusFilter]);

  // ---------------------------------------------
  // CREATE FORM HELPERS
  // ---------------------------------------------

  function openCreateModal() {
    setSupplierId("");
    setPaidAmount("0");
    setExpectedDeliveryDate("");
    setNotes("");
    setItems([{ ...emptyItem }]);
    setError("");
    setShowCreateModal(true);
  }

  function updateItem(index: number, field: keyof DraftItem, value: string) {
    setItems((previous) =>
      previous.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  }

  function selectProduct(index: number, value: string) {
    const product = products.find((p) => String(p.id) === value);

    setItems((previous) =>
      previous.map((item, i) =>
        i === index
          ? {
              ...item,
              productId: value,
              unitCost: product ? String(product.price || "") : "",
            }
          : item
      )
    );
  }

  function addItem() {
    setItems((previous) => [...previous, { ...emptyItem }]);
  }

  function removeItem(index: number) {
    setItems((previous) => previous.filter((_, i) => i !== index));
  }

  const estimatedTotal = items.reduce((total, item) => {
    return total + Number(item.quantity || 0) * Number(item.unitCost || 0);
  }, 0);

  // ---------------------------------------------
  // CREATE PURCHASE ORDER
  // ---------------------------------------------

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!supplierId) {
      setError("Please select a supplier.");
      return;
    }

    if (items.length === 0) {
      setError("Add at least one product.");
      return;
    }

    const validItems: PurchaseOrderItemRequest[] = [];

    for (const item of items) {
      const productId = Number(item.productId);
      const quantity = Number(item.quantity);
      const unitCost = Number(item.unitCost);

      if (!productId || !Number.isInteger(productId)) {
        setError("Please select a valid product for every item.");
        return;
      }

      if (!Number.isInteger(quantity) || quantity < 1) {
        setError("Product quantity must be at least 1.");
        return;
      }

      if (!Number.isFinite(unitCost) || unitCost <= 0) {
        setError("Enter a valid purchase unit cost.");
        return;
      }

      validItems.push({ productId, quantity, unitCost });
    }

    const payment = Number(paidAmount);

    if (!Number.isFinite(payment) || payment < 0) {
      setError("Enter a valid paid amount.");
      return;
    }

    if (payment > estimatedTotal) {
      setError("Paid amount cannot exceed the purchase total.");
      return;
    }

    try {
      setSaving(true);

      await createPurchaseOrder({
        supplierId: Number(supplierId),
        items: validItems,
        paidAmount: payment,
        expectedDeliveryDate: expectedDeliveryDate || undefined,
        notes: notes.trim() || undefined,
      });

      setShowCreateModal(false);
      setSuccess("Purchase order created successfully. Stock has not changed.");
      await loadOrders(0);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create purchase order."
      );
    } finally {
      setSaving(false);
    }
  }

  // ---------------------------------------------
  // ORDER ACTIONS
  // ---------------------------------------------

  async function handleOrderAction(
    order: PurchaseOrder,
    action: "ORDER" | "RECEIVE"
  ) {
    const message =
      action === "ORDER"
        ? `Mark ${order.poNumber} as ORDERED?`
        : `Confirm receipt of ${order.poNumber}? This will increase product stock.`;

    if (!window.confirm(message)) return;

    try {
      setActionId(order.id);
      setError("");
      setSuccess("");

      if (action === "ORDER") {
        await markPurchaseOrderOrdered(order.id);
        setSuccess(`${order.poNumber} marked as ORDERED.`);
      } else {
        await receivePurchaseOrder(order.id);
        setSuccess(`${order.poNumber} received. Product stock has been updated.`);
      }

      await loadOrders(page);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update purchase order."
      );
    } finally {
      setActionId(null);
    }
  }

  // ---------------------------------------------
  // LOADING / ACCESS
  // ---------------------------------------------

  if (authLoading || initializing || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-slate-700" />
      </main>
    );
  }

  if (user.role !== "ADMIN") return null;

  // ---------------------------------------------
  // MAIN UI
  // ---------------------------------------------

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">

        {/* HEADER */}

        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-sm">
              <ShoppingBag className="h-6 w-6" />
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Purchase Orders
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Manage suppliers, purchases and incoming stock.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => loadOrders(page)}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>

            <button
              onClick={openCreateModal}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              Create Purchase Order
            </button>
          </div>
        </div>

        {/* ALERTS */}

        {error && (
          <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
            <button onClick={() => setError("")} className="ml-auto">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {success && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {success}
            <button onClick={() => setSuccess("")} className="ml-auto">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* SUMMARY CARDS */}

        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <SummaryCard
            title="Total Orders"
            value={summary.total}
            icon={<Package className="h-5 w-5" />}
            color="slate"
          />
          <SummaryCard
            title="Draft"
            value={summary.draft}
            icon={<Clock className="h-5 w-5" />}
            color="amber"
          />
          <SummaryCard
            title="Ordered"
            value={summary.ordered}
            icon={<Truck className="h-5 w-5" />}
            color="blue"
          />
          <SummaryCard
            title="Received"
            value={summary.received}
            icon={<CheckCircle2 className="h-5 w-5" />}
            color="emerald"
          />
        </div>

        {/* TOOLBAR */}

        <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative w-full md:max-w-md">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search PO number or supplier..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-slate-400 focus:bg-white focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-slate-400"
            >
              <option value="ALL">All statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="ORDERED">Ordered</option>
              <option value="RECEIVED">Received</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        </div>

        {/* ORDER TABLE */}

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="font-semibold text-slate-900">Purchase order records</h2>
              <p className="mt-1 text-xs text-slate-500">
                {totalElements} total records
              </p>
            </div>
            <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
              Page {page + 1} of {Math.max(totalPages, 1)}
            </span>
          </div>

          {loading ? (
            <div className="flex min-h-[260px] items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-slate-500" />
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="flex min-h-[260px] flex-col items-center justify-center px-6 text-center">
              <Package className="mb-3 h-10 w-10 text-slate-300" />
              <h3 className="font-semibold text-slate-800">No purchase orders found</h3>
              <p className="mt-1 text-sm text-slate-500">
                Create your first purchase order to get started.
              </p>
            </div>
          ) : (
            <>
              {/* DESKTOP TABLE */}

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-4">PO Number</th>
                      <th className="px-5 py-4">Supplier</th>
                      <th className="px-5 py-4">Date</th>
                      <th className="px-5 py-4">Total</th>
                      <th className="px-5 py-4">Payment</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredOrders.map((order) => (
                      <tr key={order.id} className="transition hover:bg-slate-50/70">
                        <td className="px-5 py-4">
                          <span className="font-semibold text-slate-900">
                            {order.poNumber}
                          </span>
                          <p className="mt-1 text-xs text-slate-400">
                            {order.items?.length || 0} items
                          </p>
                        </td>

                        <td className="px-5 py-4 font-medium text-slate-700">
                          {order.supplierName}
                        </td>

                        <td className="px-5 py-4 text-slate-500">
                          {dateFormat(order.orderDate)}
                        </td>

                        <td className="px-5 py-4 font-semibold text-slate-900">
                          {money(order.grandTotal)}
                        </td>

                        <td className="px-5 py-4">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${paymentStyle(order.paymentStatus)}`}>
                            {order.paymentStatus}
                          </span>
                          <p className="mt-1 text-xs text-slate-400">
                            Paid {money(order.paidAmount)}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusStyle(order.status)}`}>
                            {order.status}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              onClick={() => setSelectedOrder(order)}
                              title="View details"
                              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                            >
                              <Eye className="h-4 w-4" />
                            </button>

                            {order.status === "DRAFT" && (
                              <button
                                disabled={actionId === order.id}
                                onClick={() => handleOrderAction(order, "ORDER")}
                                className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                              >
                                {actionId === order.id ? "Please wait..." : "Order"}
                              </button>
                            )}

                            {order.status === "ORDERED" && (
                              <button
                                disabled={actionId === order.id}
                                onClick={() => handleOrderAction(order, "RECEIVE")}
                                className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                              >
                                {actionId === order.id ? "Please wait..." : "Receive"}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* MOBILE CARDS */}

              <div className="grid gap-3 p-3 md:hidden">
                {filteredOrders.map((order) => (
                  <article
                    key={order.id}
                    className="rounded-xl border border-slate-200 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-bold text-slate-900">{order.poNumber}</p>
                        <p className="mt-1 text-sm text-slate-500">{order.supplierName}</p>
                      </div>
                      <span className={`rounded-full border px-2 py-1 text-[10px] font-bold ${statusStyle(order.status)}`}>
                        {order.status}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-xs text-slate-400">Order date</p>
                        <p className="mt-1 font-medium text-slate-700">{dateFormat(order.orderDate)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400">Grand total</p>
                        <p className="mt-1 font-semibold text-slate-900">{money(order.grandTotal)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400">Payment</p>
                        <p className="mt-1 font-medium text-slate-700">{order.paymentStatus}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400">Items</p>
                        <p className="mt-1 font-medium text-slate-700">{order.items?.length || 0}</p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                      <button
                        onClick={() => setSelectedOrder(order)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Details
                      </button>

                      {order.status === "DRAFT" && (
                        <button
                          disabled={actionId === order.id}
                          onClick={() => handleOrderAction(order, "ORDER")}
                          className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                        >
                          Mark Ordered
                        </button>
                      )}

                      {order.status === "ORDERED" && (
                        <button
                          disabled={actionId === order.id}
                          onClick={() => handleOrderAction(order, "RECEIVE")}
                          className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                        >
                          Receive Stock
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>

              {/* PAGINATION */}

              <div className="flex items-center justify-between border-t border-slate-100 px-4 py-4 sm:px-5">
                <p className="text-xs text-slate-500">
                  Showing page {page + 1} of {Math.max(totalPages, 1)}
                </p>

                <div className="flex gap-2">
                  <button
                    disabled={page <= 0}
                    onClick={() => loadOrders(page - 1)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>

                  <button
                    disabled={page + 1 >= totalPages}
                    onClick={() => loadOrders(page + 1)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* CREATE MODAL */}

        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6">
            <div className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">

              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4 sm:px-6">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Create Purchase Order
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Add supplier and purchase items.
                  </p>
                </div>

                <button
                  onClick={() => setShowCreateModal(false)}
                  disabled={saving}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleCreate} className="space-y-6 p-5 sm:p-6">

                {/* SUPPLIER */}

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Select Supplier *
                  </label>

                  <select
                    required
                    value={supplierId}
                    onChange={(e) => setSupplierId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                  >
                    <option value="">Choose a supplier</option>
                    {suppliers.map((supplier) => (
                      <option key={supplier.id} value={supplier.id}>
                        {supplier.name}
                        {supplier.companyName ? ` — ${supplier.companyName}` : ""}
                      </option>
                    ))}
                  </select>

                  {suppliers.length === 0 && (
                    <p className="mt-2 text-xs text-amber-600">
                      No active suppliers found. Add a supplier first.
                    </p>
                  )}
                </div>

                {/* ITEMS */}

                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">
                      Purchase Items
                    </h3>

                    <button
                      type="button"
                      onClick={addItem}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Product
                    </button>
                  </div>

                  <div className="space-y-3">
                    {items.map((item, index) => {
                      const lineTotal =
                        Number(item.quantity || 0) *
                        Number(item.unitCost || 0);

                      return (
                        <div
                          key={index}
                          className="rounded-xl border border-slate-200 bg-slate-50 p-3 sm:p-4"
                        >
                          <div className="mb-3 flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                              Item {index + 1}
                            </span>

                            {items.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeItem(index)}
                                className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>

                          <div className="grid gap-3 sm:grid-cols-3">
                            <div className="sm:col-span-3">
                              <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                                Product *
                              </label>

                              <select
                                required
                                value={item.productId}
                                onChange={(e) =>
                                  selectProduct(index, e.target.value)
                                }
                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-slate-400"
                              >
                                <option value="">Select product</option>
                                {products.map((product) => (
                                  <option key={product.id} value={product.id}>
                                    {product.name} — Current stock: {product.stock ?? 0}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                                Quantity *
                              </label>
                              <input
                                type="number"
                                min="1"
                                step="1"
                                required
                                value={item.quantity}
                                onChange={(e) =>
                                  updateItem(index, "quantity", e.target.value)
                                }
                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-slate-400"
                              />
                            </div>

                            <div>
                              <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                                Unit Cost (₹) *
                              </label>
                              <input
                                type="number"
                                min="0.01"
                                step="0.01"
                                required
                                value={item.unitCost}
                                onChange={(e) =>
                                  updateItem(index, "unitCost", e.target.value)
                                }
                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-slate-400"
                              />
                            </div>

                            <div>
                              <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                                Line Total
                              </label>
                              <div className="flex h-[42px] items-center rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold text-slate-900">
                                {money(lineTotal)}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {products.length === 0 && (
                    <p className="mt-2 text-xs text-amber-600">
                      No products available. Add products before creating a PO.
                    </p>
                  )}
                </div>

                {/* PAYMENT AND DATE */}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Paid Amount (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={paidAmount}
                      onChange={(e) => setPaidAmount(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-400"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Expected Delivery
                    </label>
                    <input
                      type="date"
                      value={expectedDeliveryDate}
                      onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-400"
                    />
                  </div>
                </div>

                {/* NOTES */}

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Notes
                  </label>
                  <textarea
                    rows={3}
                    maxLength={1000}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Add purchase notes, terms or details..."
                    className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-400"
                  />
                </div>

                {/* TOTALS */}

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500">Purchase total</span>
                    <span className="text-xl font-bold text-slate-900">
                      {money(estimatedTotal)}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center justify-between text-sm">
                    <span className="text-slate-500">Balance due</span>
                    <span className="font-semibold text-amber-700">
                      {money(Math.max(0, estimatedTotal - Number(paidAmount || 0)))}
                    </span>
                  </div>

                  <p className="mt-3 text-xs text-slate-500">
                    Creating this PO will not increase product stock. Stock changes only after receiving the order.
                  </p>
                </div>

                {/* FORM ERROR */}

                {error && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                  </div>
                )}

                {/* BUTTONS */}

                <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setShowCreateModal(false)}
                    className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={
                      saving ||
                      suppliers.length === 0 ||
                      products.length === 0
                    }
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4" />
                        Create Purchase Order
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ORDER DETAILS MODAL */}

        {selectedOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6">
            <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">

              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <div>
                  <h2 className="font-bold text-slate-900">
                    {selectedOrder.poNumber}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Purchase order details
                  </p>
                </div>

                <button
                  onClick={() => setSelectedOrder(null)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-5 p-5">

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  <DetailField label="Supplier" value={selectedOrder.supplierName} />
                  <DetailField label="Order Date" value={dateFormat(selectedOrder.orderDate)} />
                  <DetailField label="Expected Delivery" value={dateFormat(selectedOrder.expectedDeliveryDate)} />
                  <DetailField label="Status" value={selectedOrder.status} />
                  <DetailField label="Payment" value={selectedOrder.paymentStatus} />
                  <DetailField label="Received Date" value={dateFormat(selectedOrder.receivedDate)} />
                </div>

                <div>
                  <h3 className="mb-3 text-sm font-bold text-slate-900">
                    Products
                  </h3>

                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 text-xs text-slate-500">
                        <tr>
                          <th className="px-3 py-3 text-left">Product</th>
                          <th className="px-3 py-3 text-right">Qty</th>
                          <th className="px-3 py-3 text-right">Unit Cost</th>
                          <th className="px-3 py-3 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedOrder.items?.map((item) => (
                          <tr key={item.id}>
                            <td className="px-3 py-3 font-medium text-slate-800">
                              {item.productName}
                            </td>
                            <td className="px-3 py-3 text-right text-slate-600">
                              {item.quantity}
                            </td>
                            <td className="px-3 py-3 text-right text-slate-600">
                              {money(item.unitCost)}
                            </td>
                            <td className="px-3 py-3 text-right font-semibold text-slate-900">
                              {money(item.lineTotal)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Subtotal</span>
                    <span className="font-semibold text-slate-900">{money(selectedOrder.subtotal)}</span>
                  </div>
                  <div className="mt-2 flex justify-between text-sm">
                    <span className="text-slate-500">Paid amount</span>
                    <span className="font-semibold text-emerald-700">{money(selectedOrder.paidAmount)}</span>
                  </div>
                  <div className="mt-2 flex justify-between text-sm">
                    <span className="text-slate-500">Balance due</span>
                    <span className="font-semibold text-amber-700">{money(selectedOrder.balanceAmount)}</span>
                  </div>
                  <div className="mt-3 flex justify-between border-t border-slate-200 pt-3">
                    <span className="font-bold text-slate-900">Grand Total</span>
                    <span className="text-lg font-bold text-slate-900">{money(selectedOrder.grandTotal)}</span>
                  </div>
                </div>

                {selectedOrder.notes && (
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-400">Notes</p>
                    <p className="mt-1 text-sm text-slate-700">{selectedOrder.notes}</p>
                  </div>
                )}

                <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
                  {selectedOrder.status === "DRAFT" && (
                    <button
                      disabled={actionId === selectedOrder.id}
                      onClick={async () => {
                        await handleOrderAction(selectedOrder, "ORDER");
                        setSelectedOrder(null);
                      }}
                      className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      Mark Ordered
                    </button>
                  )}

                  {selectedOrder.status === "ORDERED" && (
                    <button
                      disabled={actionId === selectedOrder.id}
                      onClick={async () => {
                        await handleOrderAction(selectedOrder, "RECEIVE");
                        setSelectedOrder(null);
                      }}
                      className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      Receive Stock
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </main>
  );
}

// ---------------------------------------------
// SUMMARY CARD
// ---------------------------------------------

function SummaryCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: "slate" | "amber" | "blue" | "emerald";
}) {
  const colors = {
    slate: "bg-slate-100 text-slate-700",
    amber: "bg-amber-50 text-amber-700",
    blue: "bg-blue-50 text-blue-700",
    emerald: "bg-emerald-50 text-emerald-700",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-slate-500 sm:text-sm">
          {title}
        </p>
        <div className={`rounded-xl p-2 ${colors[color]}`}>
          {icon}
        </div>
      </div>
      <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
        {value}
      </p>
    </div>
  );
}

// ---------------------------------------------
// DETAIL FIELD
// ---------------------------------------------

function DetailField({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="mt-1 break-words text-sm font-semibold text-slate-800">
        {value}
      </p>
    </div>
  );
}
