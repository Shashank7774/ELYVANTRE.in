"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Check,
  Copy,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  TicketPercent,
  Trash2,
  X,
} from "lucide-react";

import {
  createAdminCoupon,
  deleteAdminCoupon,
  getAdminCoupons,
  toggleAdminCouponStatus,
  updateAdminCoupon,
  type CouponPayload,
  type CouponResponse,
  type CouponType,
} from "@/services/couponService";

type CouponForm = {
  code: string;
  description: string;
  type: CouponType;
  discountValue: string;
  maximumDiscount: string;
  minimumOrderAmount: string;
  totalUsageLimit: string;
  perCustomerUsageLimit: string;
  startAt: string;
  expiresAt: string;
  active: boolean;
};

function toLocalDateTimeInput(iso?: string): string {
  if (!iso) return "";
  return iso.slice(0, 16);
}

function defaultForm(): CouponForm {
  const now = new Date();
  const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const fmt = (d: Date) =>
    new Date(d.getTime() - d.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
  return {
    code: "",
    description: "",
    type: "PERCENTAGE",
    discountValue: "10",
    maximumDiscount: "500",
    minimumOrderAmount: "999",
    totalUsageLimit: "100",
    perCustomerUsageLimit: "1",
    startAt: fmt(now),
    expiresAt: fmt(nextMonth),
    active: true,
  };
}

function toApiDateTime(localValue: string): string {
  return localValue.length === 16 ? `${localValue}:00` : localValue;
}

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<CouponResponse[]>([]);
  const [filter, setFilter] = useState<"all" | "active" | "inactive">("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [form, setForm] = useState<CouponForm>(defaultForm);

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const activeParam =
        filter === "all" ? undefined : filter === "active";
      const data = await getAdminCoupons(0, 50, activeParam);
      setCoupons(data.content ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load coupons.");
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void loadCoupons();
  }, [loadCoupons]);

  function openCreate() {
    setEditingId(null);
    setForm(defaultForm());
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function openEdit(coupon: CouponResponse) {
    setEditingId(coupon.id);
    setForm({
      code: coupon.code,
      description: coupon.description || "",
      type: coupon.type,
      discountValue: String(coupon.discountValue),
      maximumDiscount:
        coupon.maximumDiscount == null ? "" : String(coupon.maximumDiscount),
      minimumOrderAmount: String(coupon.minimumOrderAmount),
      totalUsageLimit: String(coupon.totalUsageLimit),
      perCustomerUsageLimit: String(coupon.perCustomerUsageLimit),
      startAt: toLocalDateTimeInput(coupon.startAt),
      expiresAt: toLocalDateTimeInput(coupon.expiresAt),
      active: coupon.active,
    });
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const code = form.code.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{2,50}$/.test(code)) {
      setError("Coupon code must be 2–50 letters, numbers, - or _.");
      return;
    }
    const discountValue = Number(form.discountValue);
    if (!Number.isFinite(discountValue) || discountValue <= 0) {
      setError("Discount value must be greater than 0.");
      return;
    }
    if (form.type === "PERCENTAGE" && discountValue > 100) {
      setError("Percentage discount cannot exceed 100%.");
      return;
    }
    if (!form.startAt || !form.expiresAt || form.expiresAt <= form.startAt) {
      setError("Expiry date must be later than start date.");
      return;
    }

    const payload: CouponPayload = {
      code,
      description: form.description.trim() || undefined,
      type: form.type,
      discountValue,
      maximumDiscount: form.maximumDiscount.trim()
        ? Number(form.maximumDiscount)
        : null,
      minimumOrderAmount: Number(form.minimumOrderAmount) || 0,
      totalUsageLimit: Math.max(1, Math.floor(Number(form.totalUsageLimit) || 1)),
      perCustomerUsageLimit: Math.max(
        1,
        Math.floor(Number(form.perCustomerUsageLimit) || 1)
      ),
      startAt: toApiDateTime(form.startAt),
      expiresAt: toApiDateTime(form.expiresAt),
      active: form.active,
    };

    setSaving(true);
    try {
      if (editingId !== null) {
        await updateAdminCoupon(editingId, payload);
        setSuccess(`Coupon ${code} updated.`);
      } else {
        await createAdminCoupon(payload);
        setSuccess(`Coupon ${code} created.`);
      }
      setShowForm(false);
      setEditingId(null);
      await loadCoupons();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save coupon.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(coupon: CouponResponse) {
    setError("");
    setSuccess("");
    try {
      await toggleAdminCouponStatus(coupon.id, !coupon.active);
      setSuccess(
        `Coupon ${coupon.code} ${!coupon.active ? "activated" : "deactivated"}.`
      );
      await loadCoupons();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status update failed.");
    }
  }

  async function handleDelete(coupon: CouponResponse) {
    setError("");
    setSuccess("");
    try {
      await deleteAdminCoupon(coupon.id);
      setConfirmDeleteId(null);
      setSuccess(`Coupon ${coupon.code} deleted.`);
      await loadCoupons();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    }
  }

  async function copyCode(coupon: CouponResponse) {
    try {
      await navigator.clipboard.writeText(coupon.code);
      setCopiedId(coupon.id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Ignore clipboard error
    }
  }

  return (
    <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Glossy Header */}
        <section className="banner-sheen animate-fade-up flex flex-col justify-between gap-5 rounded-[2rem] bg-[#171717] px-6 py-8 text-white shadow-xl sm:flex-row sm:items-center sm:px-9">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#d2b991]">
              ELYVANTRE · Promotions
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
              Manage{" "}
              <span className="text-gold-shimmer-dark font-serif font-normal italic">
                Coupons.
              </span>
            </h1>
            <p className="mt-2 text-sm text-white/60">
              Create percentage or flat discount codes, set limits, and control
              availability.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={openCreate}
              className="btn-gloss-auto inline-flex items-center gap-2 rounded-full bg-[#e9dfd0] px-5 py-3 text-xs font-semibold uppercase tracking-[0.1em] text-[#171717] shadow-md transition hover:bg-white"
            >
              <Plus size={15} />
              New Coupon
            </button>
            <button
              type="button"
              onClick={() => void loadCoupons()}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-4 py-3 text-xs font-semibold text-white transition hover:bg-white/15"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>
        </section>

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}
        {success && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            {success}
          </div>
        )}

        {/* Filter Pills */}
        <div className="flex flex-wrap gap-2">
          {(["all", "active", "inactive"] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilter(status)}
              className={`rounded-full border px-4 py-2 text-xs font-semibold capitalize transition ${
                filter === status
                  ? "border-black bg-[#171717] text-[#f3e6cc]"
                  : "border-[#e5dfd5] bg-white text-[#201e1b] hover:border-[#c6a77a]"
              }`}
            >
              {status} coupons
            </button>
          ))}
        </div>

        {/* Coupons List */}
        {loading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="skeleton-shimmer h-52 rounded-2xl" />
            ))}
          </div>
        ) : coupons.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#d9d0c3] bg-white px-6 py-16 text-center">
            <TicketPercent size={34} className="mx-auto text-[#9a8060]" />
            <h2 className="mt-4 font-serif text-2xl italic text-[#201e1b]">
              No coupons found
            </h2>
            <p className="mt-1.5 text-sm text-muted">
              Create your first promo code to boost checkout conversions.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="btn-gloss mt-6 inline-flex items-center gap-2 rounded-full bg-[#171717] px-6 py-2.5 text-xs font-semibold text-[#f3e6cc]"
            >
              <Plus size={14} /> Create Coupon
            </button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {coupons.map((coupon) => {
              const usagePct = Math.min(
                100,
                Math.round(
                  (coupon.usedCount / Math.max(1, coupon.totalUsageLimit)) * 100
                )
              );
              const isExpired = new Date(coupon.expiresAt).getTime() < Date.now();
              return (
                <div
                  key={coupon.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#e7e1d7] bg-white p-5 shadow-sm transition hover:border-[#c6a77a]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => void copyCode(coupon)}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#f4efe7] px-3 py-1.5 font-mono text-sm font-bold text-[#171717] transition hover:bg-[#e9dfd0]"
                        title="Click to copy code"
                      >
                        {coupon.code}
                        {copiedId === coupon.id ? (
                          <Check size={13} className="text-emerald-700" />
                        ) : (
                          <Copy size={13} className="text-[#8c6b3f]" />
                        )}
                      </button>

                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] ${
                          isExpired
                            ? "bg-neutral-100 text-neutral-500"
                            : coupon.active
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {isExpired ? "Expired" : coupon.active ? "Active" : "Paused"}
                      </span>
                    </div>

                    <p className="mt-3 text-xl font-bold text-[#171717]">
                      {coupon.type === "PERCENTAGE"
                        ? `${coupon.discountValue}% OFF`
                        : `₹${coupon.discountValue} OFF`}
                    </p>
                    {coupon.description && (
                      <p className="mt-1 text-xs text-muted">{coupon.description}</p>
                    )}

                    <div className="mt-3 space-y-1 text-xs text-muted">
                      <p>Min order: ₹{coupon.minimumOrderAmount.toLocaleString("en-IN")}</p>
                      {coupon.maximumDiscount != null && (
                        <p>
                          Max discount: ₹{coupon.maximumDiscount.toLocaleString("en-IN")}
                        </p>
                      )}
                      <p>
                        Expires:{" "}
                        {new Date(coupon.expiresAt).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                    </div>

                    <div className="mt-4">
                      <div className="flex justify-between text-[11px] font-medium text-muted">
                        <span>Usage</span>
                        <span>
                          {coupon.usedCount} / {coupon.totalUsageLimit}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#f1efeb]">
                        <div
                          className="progress-gloss h-full rounded-full bg-[#c6a77a]"
                          style={{ width: `${usagePct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border/70 pt-4">
                    <button
                      type="button"
                      onClick={() => openEdit(coupon)}
                      className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:border-black"
                    >
                      <Pencil size={12} /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleToggle(coupon)}
                      className="rounded-full border border-[#c6a77a]/60 bg-[#faf9f7] px-3 py-1.5 text-xs font-semibold text-[#6f5838] hover:bg-[#f4efe7]"
                    >
                      {coupon.active ? "Pause" : "Activate"}
                    </button>
                    {confirmDeleteId === coupon.id ? (
                      <button
                        type="button"
                        onClick={() => void handleDelete(coupon)}
                        className="ml-auto rounded-full bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(coupon.id)}
                        aria-label={`Delete ${coupon.code}`}
                        className="ml-auto rounded-full border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {showForm && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={() => setShowForm(false)}
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-in max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[2rem] bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold text-[#171717]">
                {editingId !== null ? "Edit Coupon" : "Create New Coupon"}
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f1efeb]"
                aria-label="Close modal"
              >
                <X size={17} />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-semibold">
                Code *
                <input
                  required
                  value={form.code}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      code: e.target.value.toUpperCase(),
                    }))
                  }
                  placeholder="WELCOME20"
                  className="mt-1.5 w-full rounded-xl border border-border px-3.5 py-2.5 font-mono text-sm outline-none focus:border-[#9a8060]"
                />
              </label>

              <label className="text-xs font-semibold">
                Discount Type *
                <select
                  value={form.type}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      type: e.target.value as CouponType,
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#9a8060]"
                >
                  <option value="PERCENTAGE">Percentage (%)</option>
                  <option value="FIXED">Flat Amount (₹)</option>
                </select>
              </label>

              <label className="text-xs font-semibold">
                Discount Value ({form.type === "PERCENTAGE" ? "%" : "₹"}) *
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={form.discountValue}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, discountValue: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-border px-3.5 py-2.5 text-sm outline-none focus:border-[#9a8060]"
                />
              </label>

              <label className="text-xs font-semibold">
                Max Discount (₹, optional)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.maximumDiscount}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, maximumDiscount: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-border px-3.5 py-2.5 text-sm outline-none focus:border-[#9a8060]"
                />
              </label>

              <label className="text-xs font-semibold">
                Minimum Order (₹) *
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={form.minimumOrderAmount}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      minimumOrderAmount: e.target.value,
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-border px-3.5 py-2.5 text-sm outline-none focus:border-[#9a8060]"
                />
              </label>

              <label className="text-xs font-semibold">
                Total Usage Limit *
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={form.totalUsageLimit}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, totalUsageLimit: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-border px-3.5 py-2.5 text-sm outline-none focus:border-[#9a8060]"
                />
              </label>

              <label className="text-xs font-semibold">
                Per-Customer Limit *
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={form.perCustomerUsageLimit}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      perCustomerUsageLimit: e.target.value,
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-border px-3.5 py-2.5 text-sm outline-none focus:border-[#9a8060]"
                />
              </label>

              <label className="flex items-center gap-2 self-end pb-2.5 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, active: e.target.checked }))
                  }
                />
                Active immediately
              </label>

              <label className="text-xs font-semibold">
                Start Date & Time *
                <input
                  type="datetime-local"
                  required
                  value={form.startAt}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, startAt: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-border px-3.5 py-2.5 text-sm outline-none focus:border-[#9a8060]"
                />
              </label>

              <label className="text-xs font-semibold">
                Expiry Date & Time *
                <input
                  type="datetime-local"
                  required
                  value={form.expiresAt}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, expiresAt: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-border px-3.5 py-2.5 text-sm outline-none focus:border-[#9a8060]"
                />
              </label>

              <label className="text-xs font-semibold sm:col-span-2">
                Description (optional)
                <input
                  value={form.description}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="20% off on orders above ₹999"
                  maxLength={500}
                  className="mt-1.5 w-full rounded-xl border border-border px-3.5 py-2.5 text-sm outline-none focus:border-[#9a8060]"
                />
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-2.5 border-t border-border pt-4">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-full border border-border px-5 py-2.5 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn-gloss inline-flex items-center gap-2 rounded-full bg-[#171717] px-6 py-2.5 text-xs font-semibold text-[#f3e6cc] disabled:opacity-50"
              >
                {saving && <Loader2 size={14} className="animate-spin" />}
                {editingId !== null ? "Save Changes" : "Create Coupon"}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
