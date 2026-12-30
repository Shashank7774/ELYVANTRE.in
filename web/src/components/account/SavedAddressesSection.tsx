"use client";

import { useEffect, useState } from "react";
import {
  Check,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Star,
  Trash2,
  X,
} from "lucide-react";

import {
  createAddress,
  deleteAddress,
  getSavedAddresses,
  setDefaultAddress,
  updateAddress,
  type AddressPayload,
  type SavedAddress,
} from "@/services/addressService";

const EMPTY_FORM: AddressPayload = {
  label: "Home",
  recipientName: "",
  phone: "",
  addressLine: "",
  city: "",
  state: "",
  pincode: "",
  isDefault: false,
};

export default function SavedAddressesSection() {
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<AddressPayload>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  const loadAddresses = async () => {
    try {
      setLoading(true);
      setError("");
      setAddresses(await getSavedAddresses());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load saved addresses."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAddresses();
  }, []);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
    setShowForm(true);
  };

  const openEdit = (addr: SavedAddress) => {
    setEditingId(addr.id);
    setForm({
      label: addr.label,
      recipientName: addr.recipientName,
      phone: addr.phone,
      addressLine: addr.addressLine,
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
      isDefault: addr.isDefault,
    });
    setError("");
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      setSaving(true);
      if (editingId != null) {
        await updateAddress(editingId, form);
      } else {
        await createAddress(form);
      }
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      await loadAddresses();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save address.");
    } finally {
      setSaving(false);
    }
  };

  const handleDefault = async (id: number) => {
    try {
      setBusyId(id);
      await setDefaultAddress(id);
      await loadAddresses();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to set default address."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      setBusyId(id);
      await deleteAddress(id);
      await loadAddresses();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete address."
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="rounded-[2rem] border border-[#e7e1d7] bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f4efe7] text-[#9a8060]">
            <MapPin size={20} />
          </div>
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-[#171717]">
              Saved Addresses
            </h2>
            <p className="text-xs text-muted">
              Manage delivery addresses for faster one-tap checkout
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="btn-gloss inline-flex h-10 items-center gap-2 rounded-full bg-[#171717] px-5 text-xs font-semibold uppercase tracking-[0.1em] text-white"
        >
          <Plus size={14} /> Add address
        </button>
      </div>

      {error && (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
          {error}
        </p>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mt-5 rounded-2xl border border-[#c6a77a]/40 bg-[#faf8f4] p-5"
        >
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#171717]">
              {editingId != null ? "Edit Address" : "New Delivery Address"}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-full p-1 text-muted hover:bg-white hover:text-black"
              aria-label="Close address form"
            >
              <X size={16} />
            </button>
          </div>

          <div className="mb-4 flex flex-wrap gap-2">
            {["Home", "Work", "Other"].map((label) => (
              <button
                key={label}
                type="button"
                onClick={() => setForm((f) => ({ ...f, label }))}
                className={`rounded-full border px-4 py-1.5 text-xs font-medium transition ${
                  form.label === label
                    ? "border-[#171717] bg-[#171717] text-white"
                    : "border-border bg-white text-[#171717] hover:border-[#c6a77a]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <input
              required
              placeholder="Recipient full name"
              value={form.recipientName}
              onChange={(e) =>
                setForm((f) => ({ ...f, recipientName: e.target.value }))
              }
              className="h-11 rounded-xl border border-border bg-white px-4 text-sm outline-none focus:border-black"
            />
            <input
              required
              placeholder="Phone number"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              className="h-11 rounded-xl border border-border bg-white px-4 text-sm outline-none focus:border-black"
            />
            <input
              required
              placeholder="House / flat, street, landmark"
              value={form.addressLine}
              onChange={(e) =>
                setForm((f) => ({ ...f, addressLine: e.target.value }))
              }
              className="h-11 rounded-xl border border-border bg-white px-4 text-sm outline-none focus:border-black sm:col-span-2"
            />
            <input
              required
              placeholder="City"
              value={form.city}
              onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
              className="h-11 rounded-xl border border-border bg-white px-4 text-sm outline-none focus:border-black"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                placeholder="State"
                value={form.state}
                onChange={(e) =>
                  setForm((f) => ({ ...f, state: e.target.value }))
                }
                className="h-11 rounded-xl border border-border bg-white px-4 text-sm outline-none focus:border-black"
              />
              <input
                required
                maxLength={6}
                inputMode="numeric"
                placeholder="Pincode"
                value={form.pincode}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    pincode: e.target.value.replace(/\D/g, "").slice(0, 6),
                  }))
                }
                className="h-11 rounded-xl border border-border bg-white px-4 text-sm outline-none focus:border-black"
              />
            </div>
          </div>

          <label className="mt-4 flex cursor-pointer items-center gap-2 text-xs font-medium text-neutral-700">
            <input
              type="checkbox"
              checked={Boolean(form.isDefault)}
              onChange={(e) =>
                setForm((f) => ({ ...f, isDefault: e.target.checked }))
              }
              className="rounded border-border"
            />
            Set as default delivery address
          </label>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              type="submit"
              disabled={saving}
              className="btn-gloss inline-flex h-10 items-center gap-2 rounded-full bg-[#171717] px-6 text-xs font-semibold uppercase tracking-[0.1em] text-white disabled:opacity-60"
            >
              {saving ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Check size={14} />
              )}
              {editingId != null ? "Update address" : "Save address"}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="h-10 rounded-full border border-border bg-white px-5 text-xs font-medium transition hover:border-black"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-8 text-sm text-muted">
          <Loader2 size={16} className="animate-spin" /> Loading saved addresses...
        </div>
      ) : addresses.length === 0 ? (
        <div className="py-10 text-center">
          <p className="font-serif text-xl italic text-[#171717]">
            No saved addresses yet
          </p>
          <p className="mt-1 text-xs text-muted">
            Add your home or work address for quick checkout.
          </p>
        </div>
      ) : (
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className={`rounded-2xl border p-5 transition ${
                addr.isDefault
                  ? "border-[#c6a77a] bg-[#faf6ef]/70"
                  : "border-border bg-white"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#171717] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-white">
                    {addr.label}
                  </span>
                  {addr.isDefault && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#e9dfcf] px-2.5 py-0.5 text-[10px] font-semibold text-[#6f5838]">
                      <Star size={10} className="fill-[#9a8060] text-[#9a8060]" />
                      Default
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(addr)}
                    className="rounded-full p-1.5 text-muted transition hover:bg-secondary hover:text-black"
                    aria-label="Edit address"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    disabled={busyId === addr.id}
                    onClick={() => void handleDelete(addr.id)}
                    className="rounded-full p-1.5 text-muted transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                    aria-label="Delete address"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <p className="mt-3 text-sm font-semibold text-[#171717]">
                {addr.recipientName}
              </p>
              <p className="mt-1 text-xs leading-5 text-neutral-600">
                {addr.addressLine}
              </p>
              <p className="text-xs text-neutral-600">
                {addr.city}, {addr.state} — {addr.pincode}
              </p>
              <p className="mt-1.5 text-xs font-medium text-muted">
                +91 {addr.phone}
              </p>

              {!addr.isDefault && (
                <button
                  type="button"
                  disabled={busyId === addr.id}
                  onClick={() => void handleDefault(addr.id)}
                  className="mt-3 text-xs font-semibold text-[#9a8060] underline-offset-4 transition hover:underline disabled:opacity-50"
                >
                  Set as default
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
