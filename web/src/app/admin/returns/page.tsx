
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  RotateCcw,
  PackageCheck,
  Eye,
  CheckCircle,
  XCircle,
  Clock,
  X,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from "lucide-react";

import {
  returnService,
  ReturnRequest,
} from "@/services/returnService";

const statusStyles: Record<string, string> = {
  REQUESTED: "bg-amber-100 text-amber-700",
  APPROVED: "bg-blue-100 text-blue-700",
  REJECTED: "bg-red-100 text-red-700",
  RECEIVED: "bg-emerald-100 text-emerald-700",
  REFUNDED: "bg-purple-100 text-purple-700",
};

const money = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount || 0);

const formatDate = (date: string) =>
  new Date(date).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

export default function ReturnsPage() {
  const [returns, setReturns] = useState<ReturnRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const [selected, setSelected] = useState<ReturnRequest | null>(null);
  const [rejectNote, setRejectNote] = useState("");

  const [receiveQuantities, setReceiveQuantities] = useState<
    Record<number, number>
  >({});

  const [saleableQuantities, setSaleableQuantities] = useState<
    Record<number, number>
  >({});

  const loadReturns = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await returnService.getReturns(page, 10);

      setReturns(result.content || []);
      setTotalPages(result.totalPages || 0);
      setTotalElements(result.totalElements || 0);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load returns."
      );
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadReturns();
  }, [loadReturns]);

  const filteredReturns = useMemo(() => {
    return returns.filter((item) => {
      const matchesSearch =
        item.returnNumber.toLowerCase().includes(search.toLowerCase()) ||
        String(item.orderId).includes(search);

      const matchesStatus =
        statusFilter === "ALL" || item.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [returns, search, statusFilter]);

  const stats = useMemo(
    () => ({
      total: totalElements,
      requested: returns.filter((r) => r.status === "REQUESTED").length,
      approved: returns.filter((r) => r.status === "APPROVED").length,
      received: returns.filter((r) => r.status === "RECEIVED").length,
    }),
    [returns, totalElements]
  );

  async function refreshSelected(id: number) {
    const updated = await returnService.getReturnById(id);
    setSelected(updated);
    await loadReturns();
  }

  function openDetails(item: ReturnRequest) {
    setSelected(item);
    setRejectNote("");
    setReceiveQuantities({});
    setSaleableQuantities({});
  }

  function closeModal() {
    setSelected(null);
    setRejectNote("");
    setReceiveQuantities({});
    setSaleableQuantities({});
  }

  async function handleApprove(id: number) {
    if (!window.confirm("Approve this return request?")) return;

    try {
      setActionLoading(true);
      setError("");
      setSuccess("");

      await returnService.approveReturn(id);

      setSuccess("Return request approved successfully.");

      await loadReturns();

      if (selected?.id === id) {
        const updated = await returnService.getReturnById(id);
        setSelected(updated);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Approval failed.");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleReject(id: number) {
    if (!window.confirm("Reject this return request?")) return;

    try {
      setActionLoading(true);
      setError("");
      setSuccess("");

      await returnService.rejectReturn(id, rejectNote);

      setSuccess("Return request rejected.");

      setRejectNote("");
      await loadReturns();

      if (selected?.id === id) {
        const updated = await returnService.getReturnById(id);
        setSelected(updated);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Rejection failed.");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleReceive(item: ReturnRequest) {
    const receiveItems = item.items
      .map((product) => ({
        productId: product.productId,
        receivedQuantity: receiveQuantities[product.id] || 0,
        saleableQuantity: saleableQuantities[product.id] || 0,
      }))
      .filter((product) => product.receivedQuantity > 0);

    if (!receiveItems.length) {
      setError("Enter at least one received quantity.");
      return;
    }

    const invalidItem = receiveItems.find(
      (product) =>
        product.saleableQuantity > product.receivedQuantity
    );

    if (invalidItem) {
      setError(
        "Saleable quantity cannot exceed received quantity."
      );
      return;
    }

    try {
      setActionLoading(true);
      setError("");
      setSuccess("");

      await returnService.receiveReturn(item.id, receiveItems);

      setSuccess(
        "Returned products received. Saleable items have been added to inventory."
      );

      setReceiveQuantities({});
      setSaleableQuantities({});

      await refreshSelected(item.id);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Receiving operation failed."
      );
    } finally {
      setActionLoading(false);
    }
  }

  function updateReceivedQuantity(
    itemId: number,
    value: number,
    remaining: number
  ) {
    const safeValue = Math.max(0, Math.min(remaining, value || 0));

    setReceiveQuantities((previous) => ({
      ...previous,
      [itemId]: safeValue,
    }));

    setSaleableQuantities((previous) => ({
      ...previous,
      [itemId]: Math.min(previous[itemId] || 0, safeValue),
    }));
  }

  function updateSaleableQuantity(itemId: number, value: number) {
    const receivedNow = receiveQuantities[itemId] || 0;
    const safeValue = Math.max(0, Math.min(receivedNow, value || 0));

    setSaleableQuantities((previous) => ({
      ...previous,
      [itemId]: safeValue,
    }));
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <span>Admin</span>
              <span>/</span>
              <span className="text-slate-800">Returns</span>
            </div>

            <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
              Returns Management
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Manage customer return requests and inventory receiving.
            </p>
          </div>

          <button
            onClick={loadReturns}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-100 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* Alerts */}
        {error && (
          <div className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <span>{error}</span>
            <button onClick={() => setError("")}>
              <X size={16} />
            </button>
          </div>
        )}

        {success && (
          <div className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            <span>{success}</span>
            <button onClick={() => setSuccess("")}>
              <X size={16} />
            </button>
          </div>
        )}

        {/* Statistics */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            {
              label: "Total Returns",
              value: stats.total,
              icon: RotateCcw,
              color: "text-slate-700",
              bg: "bg-slate-100",
            },
            {
              label: "Requested",
              value: stats.requested,
              icon: Clock,
              color: "text-amber-700",
              bg: "bg-amber-100",
            },
            {
              label: "Approved",
              value: stats.approved,
              icon: PackageCheck,
              color: "text-blue-700",
              bg: "bg-blue-100",
            },
            {
              label: "Received",
              value: stats.received,
              icon: CheckCircle,
              color: "text-emerald-700",
              bg: "bg-emerald-100",
            },
          ].map((card) => {
            const Icon = card.icon;

            return (
              <div
                key={card.label}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-500">
                    {card.label}
                  </span>

                  <span
                    className={`rounded-xl p-2 ${card.bg} ${card.color}`}
                  >
                    <Icon size={19} />
                  </span>
                </div>

                <p className="mt-3 text-2xl font-bold text-slate-900">
                  {card.value}
                </p>
              </div>
            );
          })}
        </div>

        {/* Search and Filter */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search return number or order ID..."
                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
            >
              <option value="ALL">All Statuses</option>
              <option value="REQUESTED">Requested</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
              <option value="RECEIVED">Received</option>
              <option value="REFUNDED">Refunded</option>
            </select>
          </div>
        </div>

        {/* Returns Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="font-semibold text-slate-900">
              Return Requests
            </h2>

            <span className="text-xs text-slate-500">
              {totalElements} total records
            </span>
          </div>

          {loading ? (
            <div className="flex min-h-64 items-center justify-center gap-3 text-slate-500">
              <Loader2 className="animate-spin" size={22} />
              Loading returns...
            </div>
          ) : filteredReturns.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-4 text-center">
              <RotateCcw size={38} className="text-slate-300" />

              <h3 className="mt-3 font-semibold text-slate-800">
                No return requests found
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Return requests will appear here when customers submit them.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-4">Return</th>
                      <th className="px-5 py-4">Order ID</th>
                      <th className="px-5 py-4">Items</th>
                      <th className="px-5 py-4">Refund Amount</th>
                      <th className="px-5 py-4">Date</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredReturns.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50"
                      >
                        <td className="px-5 py-4 font-semibold text-slate-900">
                          {item.returnNumber}
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          #{item.orderId}
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {item.items.length} products
                        </td>

                        <td className="px-5 py-4 font-medium text-slate-900">
                          {money(item.refundAmount)}
                        </td>

                        <td className="px-5 py-4 text-slate-500">
                          {formatDate(item.requestedAt)}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              statusStyles[item.status] ||
                              "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <button
                            onClick={() => openDetails(item)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Eye size={14} />
                            Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="divide-y divide-slate-100 md:hidden">
                {filteredReturns.map((item) => (
                  <div
                    key={item.id}
                    className="space-y-3 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">
                        {item.returnNumber}
                      </span>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          statusStyles[item.status] ||
                          "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-xs text-slate-500">
                          Order ID
                        </p>
                        <p className="mt-1 font-medium">
                          #{item.orderId}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          Refund Amount
                        </p>
                        <p className="mt-1 font-medium">
                          {money(item.refundAmount)}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => openDetails(item)}
                      className="w-full rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700"
                    >
                      View Details
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Pagination */}
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-4 sm:px-5">
            <p className="text-xs text-slate-500">
              Page {totalPages === 0 ? 0 : page + 1} of {totalPages}
            </p>

            <div className="flex gap-2">
              <button
                disabled={page === 0 || loading}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"
              >
                <ChevronLeft size={18} />
              </button>

              <button
                disabled={page + 1 >= totalPages || loading}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Return Details Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-6">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">

            {/* Modal Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Return Details
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  {selected.returnNumber}
                </p>
              </div>

              <button
                onClick={closeModal}
                className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-5">

              {/* Basic Information */}
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-slate-500">
                    Order ID
                  </p>
                  <p className="mt-1 font-semibold">
                    #{selected.orderId}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Return Status
                  </p>

                  <span
                    className={`mt-1 inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                      statusStyles[selected.status] ||
                      "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {selected.status}
                  </span>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Refund Status
                  </p>

                  <p className="mt-1 text-sm font-semibold">
                    {selected.refundStatus}
                  </p>
                </div>
              </div>

              {/* Customer Reason */}
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Customer Reason
                </p>

                <p className="mt-2 text-sm text-slate-800">
                  {selected.reason}
                </p>
              </div>

              {/* Returned Products */}
              <div>
                <h3 className="mb-3 font-semibold text-slate-900">
                  Returned Products
                </h3>

                <div className="space-y-3">
                  {selected.items.map((item) => {
                    const received = item.receivedQuantity || 0;
                    const saleable = item.saleableQuantity || 0;
                    const remaining = Math.max(
                      0,
                      item.quantity - received
                    );

                    const receivedNow =
                      receiveQuantities[item.id] || 0;

                    return (
                      <div
                        key={item.id}
                        className="rounded-xl border border-slate-200 p-4"
                      >
                        <div className="flex flex-col justify-between gap-3 sm:flex-row">
                          <div>
                            <p className="font-semibold text-slate-900">
                              {item.productName}
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                              Product ID: {item.productId}
                            </p>
                          </div>

                          <p className="font-semibold text-slate-900">
                            {money(item.refundAmount)}
                          </p>
                        </div>

                        {/* Quantity Statistics */}
                        <div className="mt-3 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
                          <div className="rounded-lg bg-slate-50 p-2">
                            <p className="text-xs text-slate-500">
                              Requested
                            </p>
                            <p className="mt-1 font-bold">
                              {item.quantity}
                            </p>
                          </div>

                          <div className="rounded-lg bg-emerald-50 p-2">
                            <p className="text-xs text-emerald-700">
                              Received
                            </p>
                            <p className="mt-1 font-bold text-emerald-700">
                              {received}
                            </p>
                          </div>

                          <div className="rounded-lg bg-blue-50 p-2">
                            <p className="text-xs text-blue-700">
                              Saleable
                            </p>
                            <p className="mt-1 font-bold text-blue-700">
                              {saleable}
                            </p>
                          </div>

                          <div className="rounded-lg bg-amber-50 p-2">
                            <p className="text-xs text-amber-700">
                              Remaining
                            </p>
                            <p className="mt-1 font-bold text-amber-700">
                              {remaining}
                            </p>
                          </div>
                        </div>

                        {/* Receive and Saleable Inputs */}
                        {selected.status === "APPROVED" &&
                          remaining > 0 && (
                            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">

                              <div>
                                <label className="text-xs font-semibold text-slate-600">
                                  Quantity received now
                                </label>

                                <input
                                  type="number"
                                  min={0}
                                  max={remaining}
                                  value={
                                    receiveQuantities[item.id] ?? ""
                                  }
                                  onChange={(e) =>
                                    updateReceivedQuantity(
                                      item.id,
                                      Number(e.target.value),
                                      remaining
                                    )
                                  }
                                  placeholder={`0 to ${remaining}`}
                                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                                />
                              </div>

                              <div>
                                <label className="text-xs font-semibold text-slate-600">
                                  Saleable quantity
                                </label>

                                <input
                                  type="number"
                                  min={0}
                                  max={receivedNow}
                                  value={
                                    saleableQuantities[item.id] ?? ""
                                  }
                                  onChange={(e) =>
                                    updateSaleableQuantity(
                                      item.id,
                                      Number(e.target.value)
                                    )
                                  }
                                  placeholder={`0 to ${receivedNow}`}
                                  disabled={receivedNow === 0}
                                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:bg-slate-100"
                                />
                              </div>

                              <p className="text-xs text-slate-500 sm:col-span-2">
                                Only saleable products will be added
                                back to inventory. Damaged or
                                unsaleable products will not increase
                                stock.
                              </p>
                            </div>
                          )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Refund Amount */}
              <div className="flex items-center justify-between rounded-xl bg-blue-50 p-4">
                <span className="text-sm font-medium text-blue-800">
                  Total Refund Amount
                </span>

                <span className="text-lg font-bold text-blue-900">
                  {money(selected.refundAmount)}
                </span>
              </div>

              {/* Approve / Reject */}
              {selected.status === "REQUESTED" && (
                <div className="space-y-3 border-t border-slate-100 pt-4">
                  <label className="block text-sm font-semibold text-slate-700">
                    Admin Note (optional)
                  </label>

                  <textarea
                    value={rejectNote}
                    onChange={(e) => setRejectNote(e.target.value)}
                    rows={2}
                    placeholder="Reason for rejection, if applicable..."
                    className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-blue-500"
                  />

                  <div className="flex flex-col gap-3 sm:flex-row">
                    <button
                      disabled={actionLoading}
                      onClick={() => handleApprove(selected.id)}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <CheckCircle size={17} />
                      Approve Return
                    </button>

                    <button
                      disabled={actionLoading}
                      onClick={() => handleReject(selected.id)}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                    >
                      <XCircle size={17} />
                      Reject Return
                    </button>
                  </div>
                </div>
              )}

              {/* Receive Items */}
              {selected.status === "APPROVED" &&
                selected.items.some(
                  (item) => item.receivedQuantity < item.quantity
                ) && (
                  <button
                    disabled={actionLoading}
                    onClick={() => handleReceive(selected)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {actionLoading ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <PackageCheck size={18} />
                    )}

                    Receive Items & Update Stock
                  </button>
                )}

              {/* Admin Note */}
              {selected.adminNote && (
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold text-slate-500">
                    Admin Note
                  </p>

                  <p className="mt-1 text-sm text-slate-800">
                    {selected.adminNote}
                  </p>
                </div>
              )}

              {/* Timeline */}
              <div className="text-xs text-slate-400">
                Requested: {formatDate(selected.requestedAt)}

                {selected.approvedAt && (
                  <p className="mt-1">
                    Approved: {formatDate(selected.approvedAt)}
                  </p>
                )}

                {selected.receivedAt && (
                  <p className="mt-1">
                    Received: {formatDate(selected.receivedAt)}
                  </p>
                )}

                {selected.refundedAt && (
                  <p className="mt-1">
                    Refunded: {formatDate(selected.refundedAt)}
                  </p>
                )}
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}
