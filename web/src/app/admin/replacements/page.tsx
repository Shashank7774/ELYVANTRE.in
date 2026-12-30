
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import {
  ArrowLeft,
  RefreshCw,
  Search,
  PackageCheck,
  Truck,
  CheckCircle2,
  XCircle,
  Clock,
  Send,
  ExternalLink,
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081";

type ReplacementItem = {
  id: number;
  productId: number;
  productName: string;
  quantity: number;
};

type Replacement = {
  id: number;
  replacementNumber: string;
  returnRequestId: number;
  orderId: number;
  status: "REQUESTED" | "APPROVED" | "REJECTED" | "DISPATCHED" | "DELIVERED";
  customerReason?: string | null;
  adminNote?: string | null;
  courierName?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  requestedAt?: string | null;
  approvedAt?: string | null;
  rejectedAt?: string | null;
  dispatchedAt?: string | null;
  deliveredAt?: string | null;
  items: ReplacementItem[];
};

type PageResponse = {
  content: Replacement[];
  totalPages: number;
  totalElements: number;
  number: number;
};

type DispatchForm = {
  courierName: string;
  trackingNumber: string;
  trackingUrl: string;
};

const initialDispatchForm: DispatchForm = {
  courierName: "",
  trackingNumber: "",
  trackingUrl: "",
};

const statusStyles: Record<string, string> = {
  REQUESTED: "bg-amber-100 text-amber-800",
  APPROVED: "bg-blue-100 text-blue-800",
  REJECTED: "bg-red-100 text-red-800",
  DISPATCHED: "bg-violet-100 text-violet-800",
  DELIVERED: "bg-emerald-100 text-emerald-800",
};

function formatStatus(status: string) {
  return status.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDate(date?: string | null) {
  if (!date) return "Not updated";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "Not updated";
  return parsed.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

async function getCsrfToken(): Promise<string> {
  await fetch(`${API_URL}/api/auth/csrf`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  const cookie = document.cookie
    .split(";")
    .find((item) => item.trim().startsWith("XSRF-TOKEN="));

  if (!cookie) {
    throw new Error("CSRF token not found. Please sign in again.");
  }

  return decodeURIComponent(
    cookie.trim().substring("XSRF-TOKEN=".length)
  );
}

async function apiRequest<T>(
  path: string,
  method = "GET",
  body?: unknown
): Promise<T> {
  const headers: Record<string, string> = {};

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (method !== "GET") {
    headers["X-XSRF-TOKEN"] = await getCsrfToken();
  }

  const response = await fetch(`${API_URL}${path}`, {
    method,
    credentials: "include",
    cache: "no-store",
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => null);

    if (response.status === 401) {
      throw new Error("Your session has expired. Please sign in again.");
    }

    if (response.status === 403) {
      throw new Error("You do not have permission to manage replacements.");
    }

    throw new Error(
      error?.message || `Request failed with status ${response.status}.`
    );
  }

  if (response.status === 204) return undefined as T;

  return response.json() as Promise<T>;
}

export default function AdminReplacementsPage() {
  const { user, isLoading: authLoading } = useAuth();

  const [replacements, setReplacements] = useState<Replacement[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const [dispatchTarget, setDispatchTarget] = useState<Replacement | null>(null);
  const [dispatchForm, setDispatchForm] =
    useState<DispatchForm>(initialDispatchForm);
  const [adminNote, setAdminNote] = useState("");

  const loadReplacements = useCallback(async (requestedPage = page) => {
    try {
      setLoading(true);
      setError("");

      const result = await apiRequest<PageResponse>(
        `/api/admin/replacements?page=${requestedPage}&size=20&sort=requestedAt,desc`
      );

      setReplacements(result.content || []);
      setPage(result.number ?? requestedPage);
      setTotalPages(result.totalPages || 0);
      setTotalElements(result.totalElements || 0);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load replacements."
      );
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      window.location.href = "/login?redirect=%2Fadmin%2Freplacements";
      return;
    }

    if (user.role !== "ADMIN") {
      setError("You do not have permission to access this page.");
      setLoading(false);
      return;
    }

    void loadReplacements(0);
  }, [user, authLoading, loadReplacements]);

  const filteredReplacements = useMemo(() => {
    const term = search.trim().toLowerCase();

    return replacements.filter((item) => {
      const matchesSearch =
        !term ||
        item.replacementNumber?.toLowerCase().includes(term) ||
        String(item.orderId ?? "").includes(term) ||
        String(item.returnRequestId ?? "").includes(term);

      const matchesStatus =
        statusFilter === "ALL" || item.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [replacements, search, statusFilter]);

  const counts = useMemo(() => ({
    requested: replacements.filter((r) => r.status === "REQUESTED").length,
    approved: replacements.filter((r) => r.status === "APPROVED").length,
    dispatched: replacements.filter((r) => r.status === "DISPATCHED").length,
    delivered: replacements.filter((r) => r.status === "DELIVERED").length,
  }), [replacements]);

  async function handleApprove(item: Replacement) {
    const note = window.prompt("Optional admin note:", "Approved");
    if (note === null) return;

    try {
      setActionLoading(item.id);
      setError("");
      setSuccess("");

      await apiRequest(
        `/api/admin/replacements/${item.id}/approve?adminNote=${encodeURIComponent(note)}`,
        "PATCH"
      );

      setSuccess(`${item.replacementNumber} approved successfully.`);
      await loadReplacements(page);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Approval failed.");
    } finally {
      setActionLoading(null);
    }
  }

  async function handleReject(item: Replacement) {
    const note = window.prompt("Please enter the rejection reason:");
    if (note === null) return;

    try {
      setActionLoading(item.id);
      setError("");
      setSuccess("");

      await apiRequest(
        `/api/admin/replacements/${item.id}/reject?adminNote=${encodeURIComponent(note)}`,
        "PATCH"
      );

      setSuccess(`${item.replacementNumber} rejected.`);
      await loadReplacements(page);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Rejection failed.");
    } finally {
      setActionLoading(null);
    }
  }

  function openDispatchForm(item: Replacement) {
    setDispatchTarget(item);
    setDispatchForm(initialDispatchForm);
    setError("");
    setSuccess("");
  }

  async function handleDispatch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dispatchTarget) return;

    try {
      setActionLoading(dispatchTarget.id);
      setError("");
      setSuccess("");

      await apiRequest(
        `/api/admin/replacements/${dispatchTarget.id}/dispatch`,
        "POST",
        dispatchForm
      );

      setSuccess(`${dispatchTarget.replacementNumber} dispatched successfully.`);
      setDispatchTarget(null);
      setDispatchForm(initialDispatchForm);
      await loadReplacements(page);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Dispatch failed.");
    } finally {
      setActionLoading(null);
    }
  }

  async function handleDelivered(item: Replacement) {
    if (!window.confirm("Mark this replacement as delivered?")) return;

    try {
      setActionLoading(item.id);
      setError("");
      setSuccess("");

      await apiRequest(
        `/api/admin/replacements/${item.id}/delivered`,
        "PATCH"
      );

      setSuccess(`${item.replacementNumber} marked as delivered.`);
      await loadReplacements(page);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setActionLoading(null);
    }
  }

  if (authLoading || loading && !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f8fc]">
        <RefreshCw className="animate-spin text-indigo-600" size={28} />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f7f8fc] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <Link
          href="/admin"
          className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-indigo-600"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </Link>

        <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-indigo-600">Raja Fashion / Admin</p>
            <h1 className="mt-1 text-3xl font-bold text-gray-900">
              Replacement Management
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Review customer requests and manage replacement shipments.
            </p>
          </div>

          <button
            type="button"
            onClick={() => loadReplacements(page)}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mt-6 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {success}
          </div>
        )}

        <section className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Pending Requests", value: counts.requested, icon: Clock, color: "text-amber-600", bg: "bg-amber-50" },
            { label: "Approved", value: counts.approved, icon: CheckCircle2, color: "text-blue-600", bg: "bg-blue-50" },
            { label: "Dispatched", value: counts.dispatched, icon: Truck, color: "text-violet-600", bg: "bg-violet-50" },
            { label: "Delivered", value: counts.delivered, icon: PackageCheck, color: "text-green-600", bg: "bg-green-50" },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-500">{stat.label}</p>
                  <span className={`rounded-xl p-3 ${stat.bg}`}>
                    <Icon size={21} className={stat.color} />
                  </span>
                </div>
                <p className="mt-3 text-3xl font-bold text-gray-900">{stat.value}</p>
              </div>
            );
          })}
        </section>

        <section className="mt-7 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search replacement number or order ID..."
                className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-indigo-400"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-indigo-400"
            >
              <option value="ALL">All statuses</option>
              <option value="REQUESTED">Requested</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
              <option value="DISPATCHED">Dispatched</option>
              <option value="DELIVERED">Delivered</option>
            </select>
          </div>
        </section>

        <div className="mt-4 flex items-center justify-between text-sm text-gray-500">
          <span>{totalElements} replacement request(s)</span>
          <span>Page {totalPages === 0 ? 0 : page + 1} of {totalPages}</span>
        </div>

        <section className="mt-4 space-y-4">
          {loading ? (
            <div className="rounded-2xl bg-white p-12 text-center text-gray-500">
              <RefreshCw className="mx-auto animate-spin text-indigo-600" size={25} />
              <p className="mt-3 text-sm">Loading replacement requests...</p>
            </div>
          ) : filteredReplacements.length === 0 ? (
            <div className="rounded-2xl border border-gray-100 bg-white p-12 text-center">
              <PackageCheck className="mx-auto text-gray-300" size={36} />
              <h2 className="mt-3 font-semibold text-gray-800">No replacements found</h2>
              <p className="mt-1 text-sm text-gray-500">
                Customer replacement requests will appear here.
              </p>
            </div>
          ) : (
            filteredReplacements.map((item) => (
              <article key={item.id} className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
                <div className="flex flex-col justify-between gap-3 border-b border-gray-100 p-5 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-gray-400">Replacement Request</p>
                    <h2 className="mt-1 text-lg font-bold text-gray-900">{item.replacementNumber}</h2>
                    <p className="mt-1 text-xs text-gray-500">
                      Order #{item.orderId} · Return #{item.returnRequestId}
                    </p>
                  </div>

                  <span className={`w-fit rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyles[item.status] || "bg-gray-100 text-gray-700"}`}>
                    {formatStatus(item.status)}
                  </span>
                </div>

                <div className="grid gap-5 p-5 lg:grid-cols-[1fr_300px]">
                  <div>
                    <h3 className="mb-3 text-sm font-semibold text-gray-800">Replacement Products</h3>
                    <div className="space-y-2">
                      {(item.items || []).map((product) => (
                        <div key={product.id} className="flex items-center justify-between gap-3 rounded-xl bg-gray-50 p-3">
                          <div>
                            <p className="text-sm font-semibold text-gray-800">{product.productName}</p>
                            <p className="text-xs text-gray-500">Product ID: {product.productId}</p>
                          </div>
                          <span className="text-sm font-semibold text-gray-700">Qty: {product.quantity}</span>
                        </div>
                      ))}
                    </div>

                    {item.customerReason && (
                      <div className="mt-4 rounded-xl bg-gray-50 p-3">
                        <p className="text-xs font-semibold text-gray-500">Customer Reason</p>
                        <p className="mt-1 text-sm text-gray-700">{item.customerReason}</p>
                      </div>
                    )}

                    {item.adminNote && (
                      <div className="mt-3 rounded-xl bg-indigo-50 p-3">
                        <p className="text-xs font-semibold text-indigo-700">Admin Note</p>
                        <p className="mt-1 text-sm text-indigo-900">{item.adminNote}</p>
                      </div>
                    )}

                    <div className="mt-4 grid gap-2 text-xs text-gray-500 sm:grid-cols-2">
                      <p>Requested: {formatDate(item.requestedAt)}</p>
                      <p>Approved: {formatDate(item.approvedAt)}</p>
                      <p>Dispatched: {formatDate(item.dispatchedAt)}</p>
                      <p>Delivered: {formatDate(item.deliveredAt)}</p>
                    </div>
                  </div>

                  <aside className="rounded-xl border border-gray-100 p-4">
                    <h3 className="text-sm font-semibold text-gray-800">Admin Actions</h3>

                    {item.status === "REQUESTED" && (
                      <div className="mt-4 grid gap-2">
                        <button
                          type="button"
                          onClick={() => handleApprove(item)}
                          disabled={actionLoading === item.id}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                        >
                          <CheckCircle2 size={16} />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReject(item)}
                          disabled={actionLoading === item.id}
                          className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                          <XCircle size={16} />
                          Reject
                        </button>
                      </div>
                    )}

                    {item.status === "APPROVED" && (
                      <button
                        type="button"
                        onClick={() => openDispatchForm(item)}
                        disabled={actionLoading === item.id}
                        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                      >
                        <Send size={16} />
                        Dispatch Replacement
                      </button>
                    )}

                    {item.status === "DISPATCHED" && (
                      <div className="mt-4 space-y-3">
                        <div className="rounded-xl bg-gray-50 p-3 text-sm">
                          <p className="text-xs text-gray-500">Courier</p>
                          <p className="font-semibold">{item.courierName || "—"}</p>
                          <p className="mt-2 text-xs text-gray-500">Tracking Number</p>
                          <p className="font-semibold">{item.trackingNumber || "—"}</p>
                        </div>

                        {item.trackingUrl && (
                          <a
                            href={item.trackingUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:underline"
                          >
                            Track Shipment <ExternalLink size={14} />
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() => handleDelivered(item)}
                          disabled={actionLoading === item.id}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                        >
                          <PackageCheck size={16} />
                          Mark Delivered
                        </button>
                      </div>
                    )}

                    {(item.status === "DELIVERED" || item.status === "REJECTED") && (
                      <p className="mt-4 text-sm text-gray-500">
                        {item.status === "DELIVERED"
                          ? "This replacement has been delivered."
                          : "This replacement request was rejected."}
                      </p>
                    )}

                    {actionLoading === item.id && (
                      <p className="mt-3 flex items-center gap-2 text-xs text-indigo-600">
                        <RefreshCw size={13} className="animate-spin" />
                        Processing...
                      </p>
                    )}
                  </aside>
                </div>
              </article>
            ))
          )}
        </section>

        {totalPages > 1 && (
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              disabled={page <= 0 || loading}
              onClick={() => loadReplacements(page - 1)}
              className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-sm text-gray-500">{page + 1} / {totalPages}</span>
            <button
              type="button"
              disabled={page + 1 >= totalPages || loading}
              onClick={() => loadReplacements(page + 1)}
              className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}

        <footer className="mt-12 border-t border-gray-200 py-5 text-center text-xs text-gray-400">
          ELYVANTRE Admin Panel
        </footer>
      </div>

      {dispatchTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-8 w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Dispatch Replacement</h2>
                <p className="mt-1 text-xs text-gray-500">{dispatchTarget.replacementNumber}</p>
              </div>
              <button
                type="button"
                onClick={() => setDispatchTarget(null)}
                className="rounded-lg px-3 py-2 text-gray-500 hover:bg-gray-100"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleDispatch} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Courier Name *</label>
                <input
                  required
                  value={dispatchForm.courierName}
                  onChange={(e) => setDispatchForm((p) => ({ ...p, courierName: e.target.value }))}
                  placeholder="e.g. Delhivery"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-indigo-400"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Tracking Number *</label>
                <input
                  required
                  value={dispatchForm.trackingNumber}
                  onChange={(e) => setDispatchForm((p) => ({ ...p, trackingNumber: e.target.value }))}
                  placeholder="Enter tracking / AWB number"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-indigo-400"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Tracking URL</label>
                <input
                  type="url"
                  value={dispatchForm.trackingUrl}
                  onChange={(e) => setDispatchForm((p) => ({ ...p, trackingUrl: e.target.value }))}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-indigo-400"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setDispatchTarget(null)}
                  className="flex-1 rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading === dispatchTarget.id}
                  className="flex-1 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {actionLoading === dispatchTarget.id ? "Dispatching..." : "Confirm Dispatch"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
