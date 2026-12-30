
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, Boxes, Package, AlertTriangle, XCircle,
  CheckCircle2, RefreshCw, Search, Plus, Minus,
  History, X, ChevronLeft, ChevronRight, SlidersHorizontal,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import VariantInventoryManager from "./VariantInventoryManager";
import {
  getInventoryStats,
  getInventoryProducts,
  getStockMovements,
  adjustProductStock,
  type InventoryStats,
  type InventoryProduct,
  type StockMovement,
} from "@/services/inventoryService";

const PAGE_SIZE = 10;

const FASHION_AUDIENCES = [
  { value: "men", label: "Men's Wear" },
  { value: "women", label: "Women's Wear" },
  { value: "boys", label: "Boys Wear" },
  { value: "girls", label: "Girls Wear" },
  { value: "baby", label: "Baby Wear" },
] as const;

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value ?? 0);

function stockStyle(stock: number) {
  if (stock <= 0) return "bg-red-50 text-red-700 border-red-200";
  if (stock <= 5) return "bg-amber-50 text-amber-700 border-amber-200";
  return "bg-emerald-50 text-emerald-700 border-emerald-200";
}

function stockLabel(stock: number) {
  if (stock <= 0) return "Out of stock";
  if (stock <= 5) return "Low stock";
  return "In stock";
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
}

export default function AdminInventoryPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();

  const [stats, setStats] = useState<InventoryStats | null>(null);
  const [products, setProducts] = useState<InventoryProduct[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);

  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");

  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [selectedProduct, setSelectedProduct] =
    useState<InventoryProduct | null>(null);
  const [action, setAction] = useState<"ADD" | "REMOVE" | "SET">("ADD");
  const [quantity, setQuantity] = useState("1");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  const [showHistory, setShowHistory] = useState(false);
  const [variantProduct, setVariantProduct] = useState<InventoryProduct | null>(null);
  const [historyProductId, setHistoryProductId] =
    useState<number | undefined>(undefined);


  const loadStats = useCallback(async () => {
    const result = await getInventoryStats();
    setStats(result);
  }, []);

  const loadProducts = useCallback(async (requestedPage: number) => {
  setLoading(true);
  setError("");

  try {
    const result = await getInventoryProducts({
      page: requestedPage,
      size: PAGE_SIZE,
      search: search.trim(),
      category,
      status,
    });

    setProducts(result.content);
    setPage(result.number);
    setTotalPages(result.totalPages);
    setTotalElements(result.totalElements);
  } catch (err) {
    setError(
      err instanceof Error ? err.message : "Unable to load inventory."
    );
  } finally {
    setLoading(false);
  }
}, [search, category, status]);

  const loadMovements = useCallback(async () => {
    setHistoryLoading(true);

    try {
      const result = await getStockMovements({
        page: 0,
        size: 20,
        productId: historyProductId,
      });
      setMovements(result.content);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load stock history."
      );
    } finally {
      setHistoryLoading(false);
    }
  }, [historyProductId]);

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      router.replace("/login?redirect=%2Fadmin%2Finventory");
      return;
    }

    if (user.role !== "ADMIN") {
      router.replace("/");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!authLoading && user?.role === "ADMIN") {
      void loadStats();
    }
  }, [authLoading, user, loadStats]);

  useEffect(() => {
    if (!authLoading && user?.role === "ADMIN") {
      void loadProducts(0);
    }
  }, [authLoading, user, loadProducts]);

  useEffect(() => {
    if (showHistory) void loadMovements();
  }, [showHistory, loadMovements]);

  async function handleAdjustment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedProduct) return;

    const amount = Number(quantity);

    if (!Number.isInteger(amount) || amount < 0) {
      setError("Enter a valid whole number.");
      return;
    }

    if (action !== "SET" && amount < 1) {
      setError("Add and Remove quantity must be at least 1.");
      return;
    }

    if (action === "REMOVE" && amount > selectedProduct.stock) {
      setError("You cannot remove more stock than currently available.");
      return;
    }

    if (!reason.trim()) {
      setError("Please enter a reason for this stock adjustment.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await adjustProductStock(selectedProduct.id, {
        quantity: amount,
        action,
        reason: reason.trim(),
      });

      setSuccess(`Stock updated successfully for ${selectedProduct.name}.`);
      setSelectedProduct(null);
      setQuantity("1");
      setReason("");

      await Promise.all([
        loadStats(),
        loadProducts(page),
      ]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Stock adjustment failed."
      );
    } finally {
      setSaving(false);
    }
  }

  if (authLoading || (loading && !stats && !error)) {
    return (
      <main className="min-h-screen bg-slate-50 p-6">
        <div className="mx-auto max-w-7xl animate-pulse space-y-5">
          <div className="h-10 w-64 rounded-xl bg-slate-200" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 rounded-2xl bg-white" />
            ))}
          </div>
          <div className="h-96 rounded-2xl bg-white" />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <Link
              href="/admin"
              className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-900"
            >
              <ArrowLeft size={16} /> Dashboard
            </Link>

            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white">
                <Boxes size={23} />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                  Inventory Management
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Monitor stock levels and manage product inventory.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                void loadStats();
                void loadProducts(page);
              }}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>

            <button
              onClick={() => {
                setHistoryProductId(undefined);
                setShowHistory(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <History size={16} /> Stock History
            </button>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl space-y-6 px-4 py-7 sm:px-6">
        {error && (
          <div className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <span>{error}</span>
            <button onClick={() => setError("")} aria-label="Dismiss error">
              <X size={17} />
            </button>
          </div>
        )}

        {success && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            <span>{success}</span>
            <button onClick={() => setSuccess("")} aria-label="Dismiss success">
              <X size={17} />
            </button>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Total Products",
              value: stats?.totalProducts ?? 0,
              detail: "Products in catalogue",
              icon: Package,
              color: "bg-indigo-50 text-indigo-600",
            },
            {
              label: "Total Stock Units",
              value: stats?.totalStockUnits ?? 0,
              detail: "Combined available units",
              icon: Boxes,
              color: "bg-cyan-50 text-cyan-600",
            },
            {
              label: "Low Stock",
              value: stats?.lowStockProducts ?? 0,
              detail: "Products with 1–5 units",
              icon: AlertTriangle,
              color: "bg-amber-50 text-amber-600",
            },
            {
              label: "Out of Stock",
              value: stats?.outOfStockProducts ?? 0,
              detail: "Products with zero units",
              icon: XCircle,
              color: "bg-red-50 text-red-600",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-500">
                      {item.label}
                    </p>
                    <p className="mt-3 text-3xl font-bold text-slate-900">
                      {item.value.toLocaleString("en-IN")}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">{item.detail}</p>
                  </div>
                  <div className={`rounded-xl p-3 ${item.color}`}>
                    <Icon size={22} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 p-4 sm:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Product Stock
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {totalElements} products found
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:flex">
                <div className="relative">
                  <Search
                    size={17}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search products..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-indigo-400 focus:bg-white sm:w-64"
                  />
                </div>

                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-400"
                >
                  <option value="">All Fashion Categories</option>
                  {FASHION_AUDIENCES.map((item) => (
                    <option key={item.value} value={item.value}>{item.label}</option>
                  ))}
                </select>

                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-400"
                >
                  <option value="">All stock status</option>
                  <option value="IN_STOCK">In stock</option>
                  <option value="LOW_STOCK">Low stock</option>
                  <option value="OUT_OF_STOCK">Out of stock</option>
                </select>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex h-52 items-center justify-center text-sm text-slate-500">
              <RefreshCw size={18} className="mr-2 animate-spin" />
              Loading inventory...
            </div>
          ) : products.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <Package size={34} className="mx-auto text-slate-300" />
              <h3 className="mt-4 font-bold text-slate-800">No products found</h3>
              <p className="mt-1 text-sm text-slate-500">
                Try changing your search or filters.
              </p>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[850px] text-left">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-4">Product</th>
                      <th className="px-5 py-4">Category</th>
                      <th className="px-5 py-4">Price</th>
                      <th className="px-5 py-4">Available Stock</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {products.map((product) => (
                      <tr key={product.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-900">
                            {product.name}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {product.brand || "ELYVANTRE"}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-600">
                          {product.audienceLabel || product.category || "—"}{product.subcategory ? ` · ${product.subcategory}` : ""}
                        </td>
                        <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                          {money(product.price)}
                        </td>
                        <td className="px-5 py-4">
                          <span className="font-bold text-slate-900">
                            {product.stock}
                          </span>
                          <span className="ml-1 text-xs text-slate-500">units</span>
                        </td>
                        <td className="px-5 py-4">
                          <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${stockStyle(product.stock)}`}>
                            {stockLabel(product.stock)}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            {!product.hasVariants && <>
                              <button onClick={() => { setSelectedProduct(product); setAction("ADD"); setQuantity("1"); }} className="rounded-lg bg-emerald-50 p-2 text-emerald-700 hover:bg-emerald-100" title="Add stock"><Plus size={17} /></button>
                              <button onClick={() => { setSelectedProduct(product); setAction("REMOVE"); setQuantity("1"); }} className="rounded-lg bg-amber-50 p-2 text-amber-700 hover:bg-amber-100" title="Remove stock"><Minus size={17} /></button>
                            </>}
                            <button
                              onClick={() => setVariantProduct(product)}
                              className="rounded-lg bg-indigo-50 p-2 text-indigo-700 hover:bg-indigo-100"
                              title="Manage size/color stock"
                            >
                              <Boxes size={17} />
                            </button>
                            <button
                              onClick={() => {
                                setHistoryProductId(product.id);
                                setShowHistory(true);
                              }}
                              className="rounded-lg bg-slate-100 p-2 text-slate-700 hover:bg-slate-200"
                              title="View history"
                            >
                              <History size={17} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-slate-100 md:hidden">
                {products.map((product) => (
                  <article key={product.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-bold text-slate-900">{product.name}</h3>
                        <p className="mt-1 text-xs text-slate-500">
                          {product.audienceLabel || product.category || "Fashion"}{product.subcategory ? ` · ${product.subcategory}` : ""} · {money(product.price)}
                        </p>
                      </div>
                      <span className={`shrink-0 rounded-full border px-2 py-1 text-xs font-semibold ${stockStyle(product.stock)}`}>
                        {stockLabel(product.stock)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-slate-600">
                        Stock: <strong className="text-slate-900">{product.stock} units</strong>
                      </p>
                      <div className="flex gap-2">
                        {!product.hasVariants && <>
                          <button onClick={() => { setSelectedProduct(product); setAction("ADD"); setQuantity("1"); }} className="rounded-lg bg-emerald-50 p-2 text-emerald-700" aria-label="Add stock"><Plus size={17} /></button>
                          <button onClick={() => { setSelectedProduct(product); setAction("REMOVE"); setQuantity("1"); }} className="rounded-lg bg-amber-50 p-2 text-amber-700" aria-label="Remove stock"><Minus size={17} /></button>
                        </>}
                        <button
                          onClick={() => setVariantProduct(product)}
                          className="rounded-lg bg-indigo-50 p-2 text-indigo-700"
                          aria-label="Manage size and color stock"
                        >
                          <Boxes size={17} />
                        </button>
                        <button
                          onClick={() => {
                            setHistoryProductId(product.id);
                            setShowHistory(true);
                          }}
                          className="rounded-lg bg-slate-100 p-2 text-slate-700"
                          aria-label="View stock history"
                        >
                          <History size={17} />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500">
              Page {totalPages === 0 ? 0 : page + 1} of {totalPages}
            </p>
            <div className="flex gap-2">
              <button
                disabled={page <= 0 || loading}
                onClick={() => void loadProducts(page - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-40"
              >
                <ChevronLeft size={16} /> Previous
              </button>
              <button
                disabled={page + 1 >= totalPages || loading}
                onClick={() => void loadProducts(page + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-40"
              >
                Next <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </section>
      </section>

      {variantProduct && (
        <VariantInventoryManager
          productId={variantProduct.id}
          productName={variantProduct.name}
          onClose={() => setVariantProduct(null)}
          onUpdated={() => { void Promise.all([loadStats(), loadProducts(page)]); }}
        />
      )}

      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleAdjustment}
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
                  Inventory adjustment
                </p>
                <h2 className="mt-1 text-xl font-bold text-slate-900">
                  Update Stock
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {selectedProduct.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={19} />
              </button>
            </div>

            <div className="mt-5 rounded-xl bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Current available stock</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {selectedProduct.stock} units
              </p>
            </div>

            <label className="mt-5 block text-sm font-semibold text-slate-700">
              Adjustment type
            </label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(["ADD", "REMOVE", "SET"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setAction(item);
                    setQuantity(item === "SET" ? String(selectedProduct.stock) : "1");
                  }}
                  className={`rounded-xl border px-3 py-3 text-sm font-semibold ${
                    action === item
                      ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {item === "ADD" ? "Add" : item === "REMOVE" ? "Remove" : "Set"}
                </button>
              ))}
            </div>

            <label className="mt-4 block text-sm font-semibold text-slate-700">
              {action === "SET" ? "New total stock" : "Quantity"}
            </label>
            <input
              type="number"
              min={action === "SET" ? 0 : 1}
              step="1"
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
            />

            <label className="mt-4 block text-sm font-semibold text-slate-700">
              Reason
            </label>
            <textarea
              required
              rows={3}
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. New supplier stock received"
              className="mt-2 w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
            />

            <button
              type="submit"
              disabled={saving}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving && <RefreshCw size={16} className="animate-spin" />}
              {saving ? "Saving..." : "Save Stock Adjustment"}
            </button>
          </form>
        </div>
      )}

      {showHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-5">
          <section className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 p-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Stock Movement History
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Recent inventory changes
                </p>
              </div>
              <button
                onClick={() => setShowHistory(false)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={19} />
              </button>
            </div>

            <div className="overflow-y-auto p-5">
              {historyLoading ? (
                <div className="flex justify-center py-12 text-sm text-slate-500">
                  <RefreshCw size={18} className="mr-2 animate-spin" />
                  Loading history...
                </div>
              ) : movements.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  No stock movements recorded yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {movements.map((movement) => (
                    <article
                      key={movement.id}
                      className="rounded-xl border border-slate-200 p-4"
                    >
                      <div className="flex flex-col justify-between gap-2 sm:flex-row">
                        <div>
                          <p className="font-semibold text-slate-900">
                            {movement.productName || `Product #${movement.productId}`}
                          </p>
                          {movement.variantId && <p className="mt-1 text-xs font-medium text-indigo-600">Variant: {movement.variantSize} / {movement.variantColor} · SKU {movement.variantSku}</p>}
                          <p className="mt-1 text-xs text-slate-500">{formatDate(movement.createdAt)}</p>
                        </div>
                        <span className={`h-fit rounded-full px-3 py-1 text-xs font-semibold ${
                          movement.type === "STOCK_ADDED"
                            ? "bg-emerald-50 text-emerald-700"
                            : movement.type === "STOCK_REMOVED"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-indigo-50 text-indigo-700"
                        }`}>
                          {movement.type.replaceAll("_", " ")}
                        </span>
                      </div>
                      <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-3 text-center">
                        <div>
                          <p className="text-xs text-slate-500">Previous</p>
                          <p className="mt-1 font-bold text-slate-900">{movement.previousStock}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Change</p>
                          <p className="mt-1 font-bold text-indigo-700">{movement.quantity}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">New stock</p>
                          <p className="mt-1 font-bold text-slate-900">{movement.newStock}</p>
                        </div>
                      </div>
                      <p className="mt-3 text-sm text-slate-600">
                        <strong>Reason:</strong> {movement.reason || "—"}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Updated by: {movement.performedBy || "Admin"}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
