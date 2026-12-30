"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Plus, Save, Trash2, X } from "lucide-react";
import {
  type AdminProduct,
  type AdminProductVariant,
  type ProductVariantRequest,
  getAdminProductVariants,
  createAdminProductVariant,
  updateAdminProductVariant,
  deleteAdminProductVariant,
} from "@/services/adminProductService";
import { getColorSwatchHex, isLightSwatch } from "@/lib/imageUtils";

type Props = { product: AdminProduct; onClose: () => void };

type Draft = {
  sku: string;
  size: string;
  color: string;
  stock: string;
  priceOverride: string;
  active: boolean;
};

function getPresetSizes(product: AdminProduct): string[] {
  const cat = (product.category || "").toLowerCase();
  const gender = (product.gender || "").toLowerCase();
  if (cat.includes("kid") || gender.includes("boy") || gender.includes("girl") || gender.includes("baby")) {
    return ["0-3M", "3-6M", "6-12M", "1-2Y", "2-3Y", "3-4Y", "5-6Y", "7-8Y", "9-10Y", "11-12Y"];
  }
  return ["XS", "S", "M", "L", "XL", "XXL", "3XL"];
}

const emptyDraft = (defaultSize: string): Draft => ({
  sku: "",
  size: defaultSize,
  color: "Black",
  stock: "0",
  priceOverride: "",
  active: true,
});

function toRequest(draft: Draft): ProductVariantRequest {
  return {
    sku: draft.sku.trim(),
    size: draft.size.trim(),
    color: draft.color.trim(),
    stock: Number(draft.stock),
    priceOverride: draft.priceOverride.trim() ? Number(draft.priceOverride) : null,
    active: draft.active,
  };
}

export default function ProductVariantsManager({ product, onClose }: Props) {
  const presetSizes = getPresetSizes(product);
  const [variants, setVariants] = useState<AdminProductVariant[]>([]);
  const [draft, setDraft] = useState<Draft>(() => emptyDraft(presetSizes.includes("M") ? "M" : presetSizes[0]));
  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setVariants(await getAdminProductVariants(product.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load variants.");
    } finally {
      setLoading(false);
    }
  }, [product.id]);

  useEffect(() => {
    void load();
  }, [load]);

  // ESC key closes modal cleanly
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  function beginEdit(variant: AdminProductVariant) {
    setEditingId(variant.id);
    setConfirmDeleteId(null);
    setDraft({
      sku: variant.sku,
      size: variant.size,
      color: variant.color,
      stock: String(variant.stock),
      priceOverride: variant.priceOverride == null ? "" : String(variant.priceOverride),
      active: variant.active,
    });
    setError("");
    setSuccess("");
  }

  function resetDraft() {
    setEditingId(null);
    setDraft(emptyDraft(presetSizes.includes("M") ? "M" : presetSizes[0]));
  }

  async function save() {
    setError("");
    setSuccess("");
    const sku = draft.sku.trim();
    const size = draft.size.trim();
    const color = draft.color.trim();
    if (!sku || !size || !color) {
      setError("SKU, size and color are required.");
      return;
    }

    const dupCombo = variants.find(
      (v) =>
        v.id !== editingId &&
        v.size.trim().toLowerCase() === size.toLowerCase() &&
        v.color.trim().toLowerCase() === color.toLowerCase()
    );
    if (dupCombo) {
      setError(`Size ${size} / Color ${color} already exists (${dupCombo.sku}).`);
      return;
    }

    const dupSku = variants.find(
      (v) => v.id !== editingId && v.sku.trim().toLowerCase() === sku.toLowerCase()
    );
    if (dupSku) {
      setError(`SKU "${sku}" is already used on this product.`);
      return;
    }

    const stock = Number(draft.stock);
    const override = draft.priceOverride.trim() ? Number(draft.priceOverride) : null;
    if (!Number.isInteger(stock) || stock < 0) {
      setError("Stock must be a non-negative whole number.");
      return;
    }
    if (override !== null && (!Number.isFinite(override) || override < 0)) {
      setError("Price override must be a valid non-negative amount.");
      return;
    }

    setSaving(true);
    try {
      const request = toRequest(draft);
      if (editingId !== null) {
        await updateAdminProductVariant(product.id, editingId, request);
        setSuccess("Variant updated successfully.");
      } else {
        await createAdminProductVariant(product.id, request);
        setSuccess("Variant added successfully.");
      }
      resetDraft();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save variant.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(variant: AdminProductVariant) {
    setError("");
    setSuccess("");
    try {
      await deleteAdminProductVariant(product.id, variant.id);
      setConfirmDeleteId(null);
      setSuccess("Variant deleted.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to delete variant.");
    }
  }

  const totalStock = variants
    .filter((v) => v.active)
    .reduce((sum, v) => sum + Math.max(0, v.stock), 0);

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Manage product variants"
    >
      <section
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-[2rem] border border-[#e7e1d7] bg-white shadow-2xl"
      >
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-white/95 px-6 py-4 backdrop-blur">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9a8060]">
              ELYVANTRE · Variant Inventory
            </p>
            <h2 className="mt-1 text-lg font-bold text-[#171717]">
              Manage variants
            </h2>
            <p className="text-xs text-muted">
              {product.name} · Active stock:{" "}
              <span className="font-semibold text-[#171717]">{totalStock}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f1efeb] text-[#171717] transition hover:bg-black hover:text-white"
            aria-label="Close variants"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="space-y-5 p-6">
          {error && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}
          {success && (
            <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              {success}
            </div>
          )}

          <div className="rounded-2xl border border-[#e7e1d7] bg-[#faf9f7] p-4">
            <h3 className="text-sm font-semibold text-[#171717]">
              {editingId === null ? "Add new variant" : "Edit variant"}
            </h3>

            {/* Quick size preset pills */}
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                Quick size:
              </span>
              {presetSizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, size: s }))}
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                    draft.size === s
                      ? "border-black bg-black text-white"
                      : "border-border bg-white text-muted hover:border-black"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <label className="text-xs font-medium text-muted">
                SKU *
                <input
                  value={draft.sku}
                  onChange={(e) => setDraft((p) => ({ ...p, sku: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-border bg-white p-2.5 text-sm text-[#171717] outline-none focus:border-[#9a8060]"
                  maxLength={80}
                />
              </label>
              <label className="text-xs font-medium text-muted">
                Size *
                <input
                  value={draft.size}
                  onChange={(e) => setDraft((p) => ({ ...p, size: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-border bg-white p-2.5 text-sm text-[#171717] outline-none focus:border-[#9a8060]"
                  maxLength={40}
                />
              </label>
              <label className="text-xs font-medium text-muted">
                Color *
                <input
                  value={draft.color}
                  onChange={(e) => setDraft((p) => ({ ...p, color: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-border bg-white p-2.5 text-sm text-[#171717] outline-none focus:border-[#9a8060]"
                  maxLength={60}
                />
              </label>
              <label className="text-xs font-medium text-muted">
                Stock
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={draft.stock}
                  onChange={(e) => setDraft((p) => ({ ...p, stock: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-border bg-white p-2.5 text-sm text-[#171717] outline-none focus:border-[#9a8060]"
                />
              </label>
              <label className="text-xs font-medium text-muted">
                Price override
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={draft.priceOverride}
                  onChange={(e) => setDraft((p) => ({ ...p, priceOverride: e.target.value }))}
                  placeholder="Optional"
                  className="mt-1 w-full rounded-xl border border-border bg-white p-2.5 text-sm text-[#171717] outline-none focus:border-[#9a8060]"
                />
              </label>
              <label className="flex items-center gap-2 self-end pb-2.5 text-xs font-semibold text-[#201e1b]">
                <input
                  type="checkbox"
                  checked={draft.active}
                  onChange={(e) => setDraft((p) => ({ ...p, active: e.target.checked }))}
                />
                Active
              </label>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => void save()}
                className="btn-gloss inline-flex items-center gap-2 rounded-full bg-[#171717] px-5 py-2.5 text-xs font-semibold text-[#f3e6cc] disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : editingId === null ? (
                  <Plus className="h-3.5 w-3.5" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                {editingId === null ? "Add variant" : "Save changes"}
              </button>
              {editingId !== null && (
                <button
                  type="button"
                  onClick={resetDraft}
                  className="rounded-full border border-border bg-white px-4 py-2.5 text-xs font-semibold"
                >
                  Cancel edit
                </button>
              )}
            </div>
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#171717]">Existing variants</h3>
              <span className="text-xs text-muted">{variants.length} total</span>
            </div>
            {loading ? (
              <div className="space-y-2.5">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="skeleton-shimmer h-12 rounded-xl" />
                ))}
              </div>
            ) : variants.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[#dfd8cc] bg-[#faf9f7] p-8 text-center text-sm text-muted">
                No variants added yet.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-[#e7e1d7]">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="bg-[#faf9f7] text-[11px] uppercase tracking-[0.12em] text-muted">
                    <tr>
                      <th className="px-4 py-3">SKU</th>
                      <th className="px-4 py-3">Size</th>
                      <th className="px-4 py-3">Color</th>
                      <th className="px-4 py-3">Stock</th>
                      <th className="px-4 py-3">Price override</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {variants.map((v) => {
                      const hex = getColorSwatchHex(v.color);
                      const light = isLightSwatch(hex);
                      return (
                        <tr key={v.id} className="hover:bg-[#faf9f7]">
                          <td className="px-4 py-3 font-semibold text-[#171717]">{v.sku}</td>
                          <td className="px-4 py-3">{v.size}</td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center gap-2">
                              <span
                                className={`h-3.5 w-3.5 rounded-full ${light ? "border border-neutral-300" : ""}`}
                                style={{ backgroundColor: hex }}
                              />
                              {v.color}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-medium tabular-nums">{v.stock}</td>
                          <td className="px-4 py-3">
                            {v.priceOverride == null
                              ? "—"
                              : `₹${v.priceOverride.toLocaleString("en-IN")}`}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                                v.active
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-neutral-100 text-neutral-600"
                              }`}
                            >
                              {v.active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => beginEdit(v)}
                                className="rounded-full border border-border bg-white px-3 py-1 text-xs font-semibold hover:border-black"
                              >
                                Edit
                              </button>
                              {confirmDeleteId === v.id ? (
                                <button
                                  type="button"
                                  onClick={() => void remove(v)}
                                  className="rounded-full bg-red-600 px-3 py-1 text-xs font-semibold text-white"
                                >
                                  Confirm
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(v.id)}
                                  className="rounded-full border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                                  aria-label={`Delete ${v.sku}`}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
