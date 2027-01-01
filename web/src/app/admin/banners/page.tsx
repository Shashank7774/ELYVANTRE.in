"use client";

import { useEffect, useState } from "react";
import {
  Eye,
  EyeOff,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from "lucide-react";

const API_BASE_URL = `${
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081"
}/api`;

type Banner = {
  id: number;
  placement: "HERO" | "PROMO";
  eyebrow?: string | null;
  title: string;
  highlightWord?: string | null;
  subtitle?: string | null;
  imageUrl: string;
  ctaLabel?: string | null;
  ctaHref?: string | null;
  secondaryCtaLabel?: string | null;
  secondaryCtaHref?: string | null;
  displayOrder: number;
  active: boolean;
  createdAt: string;
};

type BannerForm = {
  placement: "HERO" | "PROMO";
  eyebrow: string;
  title: string;
  highlightWord: string;
  subtitle: string;
  imageUrl: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  displayOrder: string;
  active: boolean;
};

const EMPTY_FORM: BannerForm = {
  placement: "HERO",
  eyebrow: "The new season edit",
  title: "Made for your",
  highlightWord: "everyday.",
  subtitle:
    "Explore thoughtfully curated clothing for men, women, boys, girls, and little ones.",
  imageUrl: "",
  ctaLabel: "Shop new season",
  ctaHref: "/shop",
  secondaryCtaLabel: "View collection",
  secondaryCtaHref: "/mens-wear",
  displayOrder: "0",
  active: true,
};

async function getCsrfHeaders(): Promise<Record<string, string>> {
  const res = await fetch(`${API_BASE_URL}/auth/csrf`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Unable to initialize security.");
  const cookie = document.cookie
    .split(";")
    .find((entry) => entry.trim().startsWith("XSRF-TOKEN="));
  return cookie
    ? {
        "X-XSRF-TOKEN": decodeURIComponent(
          cookie.split("=").slice(1).join("=").trim()
        ),
      }
    : {};
}

function resolveImg(url: string): string {
  if (!url) return "";
  if (url.startsWith("/") && process.env.NEXT_PUBLIC_API_URL) {
    return `${process.env.NEXT_PUBLIC_API_URL}${url}`;
  }
  return url;
}

export default function AdminBannersPage() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<BannerForm>(EMPTY_FORM);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadBanners = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await fetch(`${API_BASE_URL}/admin/banners`, {
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Unable to load banners.");
      setBanners(await res.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load banners.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBanners();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
    setError("");
    setNotice("");
  };

  const openEdit = (b: Banner) => {
    setEditingId(b.id);
    setForm({
      placement: b.placement,
      eyebrow: b.eyebrow || "",
      title: b.title || "",
      highlightWord: b.highlightWord || "",
      subtitle: b.subtitle || "",
      imageUrl: b.imageUrl || "",
      ctaLabel: b.ctaLabel || "",
      ctaHref: b.ctaHref || "",
      secondaryCtaLabel: b.secondaryCtaLabel || "",
      secondaryCtaHref: b.secondaryCtaHref || "",
      displayOrder: String(b.displayOrder ?? 0),
      active: b.active,
    });
    setFormOpen(true);
    setError("");
    setNotice("");
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      setUploading(true);
      setError("");
      const csrf = await getCsrfHeaders();
      const body = new FormData();
      body.append("file", file);

      const res = await fetch(`${API_BASE_URL}/admin/banners/upload-image`, {
        method: "POST",
        credentials: "include",
        headers: csrf,
        body,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.imageUrl) {
        throw new Error(data?.message || "Banner image upload failed.");
      }
      setForm((prev) => ({ ...prev, imageUrl: data.imageUrl }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setNotice("");

    if (!form.title.trim() || !form.imageUrl.trim()) {
      setError("Title and banner image are required.");
      return;
    }

    try {
      setSaving(true);
      const csrf = await getCsrfHeaders();
      const payload = {
        placement: form.placement,
        eyebrow: form.eyebrow.trim() || null,
        title: form.title.trim(),
        highlightWord: form.highlightWord.trim() || null,
        subtitle: form.subtitle.trim() || null,
        imageUrl: form.imageUrl.trim(),
        ctaLabel: form.ctaLabel.trim() || null,
        ctaHref: form.ctaHref.trim() || null,
        secondaryCtaLabel: form.secondaryCtaLabel.trim() || null,
        secondaryCtaHref: form.secondaryCtaHref.trim() || null,
        displayOrder: Number.parseInt(form.displayOrder, 10) || 0,
        active: form.active,
      };

      const url = editingId
        ? `${API_BASE_URL}/admin/banners/${editingId}`
        : `${API_BASE_URL}/admin/banners`;

      const res = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", ...csrf },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || "Unable to save banner.");
      }

      await loadBanners();
      setFormOpen(false);
      setEditingId(null);
      setNotice(
        editingId
          ? "Banner updated successfully."
          : "Banner created and live on storefront."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  const toggleBanner = async (id: number) => {
    try {
      setBusyId(id);
      const csrf = await getCsrfHeaders();
      const res = await fetch(`${API_BASE_URL}/admin/banners/${id}/toggle`, {
        method: "PATCH",
        credentials: "include",
        headers: csrf,
      });
      if (!res.ok) throw new Error("Unable to update banner status.");
      const updated = (await res.json()) as Banner;
      setBanners((prev) => prev.map((b) => (b.id === id ? updated : b)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Toggle failed.");
    } finally {
      setBusyId(null);
    }
  };

  const deleteBanner = async (id: number) => {
    try {
      setBusyId(id);
      const csrf = await getCsrfHeaders();
      const res = await fetch(`${API_BASE_URL}/admin/banners/${id}`, {
        method: "DELETE",
        credentials: "include",
        headers: csrf,
      });
      if (!res.ok) throw new Error("Unable to delete banner.");
      setBanners((prev) => prev.filter((b) => b.id !== id));
      setNotice("Banner deleted.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e7e1d7] bg-white p-6 shadow-sm">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9a8060]">
              Storefront CMS
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#171717]">
              Homepage Banners
            </h1>
            <p className="mt-1 text-xs text-muted">
              Manage hero slides & seasonal campaign banners without redeploying code.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-[#171717] px-5 text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-[#2c2a27]"
          >
            <Plus size={15} />
            New Banner
          </button>
        </section>

        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {error}
          </p>
        )}

        {notice && (
          <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
            {notice}
          </p>
        )}

        {/* Create / Edit Form */}
        {formOpen && (
          <section className="rounded-2xl border border-[#e7e1d7] bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#171717]">
                {editingId ? "Edit Banner" : "Create New Banner"}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-full p-2 text-muted hover:bg-neutral-100"
                aria-label="Close form"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="grid gap-5 lg:grid-cols-[1.25fr_.75fr]">
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">Placement</label>
                    <select
                      value={form.placement}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          placement: e.target.value as "HERO" | "PROMO",
                        }))
                      }
                      className="h-11 w-full rounded-xl border border-border bg-white px-3 text-sm outline-none focus:border-[#9a8060]"
                    >
                      <option value="HERO">Hero Carousel</option>
                      <option value="PROMO">Promo Banner</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">Display Order</label>
                    <input
                      type="number"
                      value={form.displayOrder}
                      onChange={(e) => setForm((p) => ({ ...p, displayOrder: e.target.value }))}
                      className="h-11 w-full rounded-xl border border-border px-3.5 text-sm outline-none focus:border-[#9a8060]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold">Eyebrow Badge</label>
                  <input
                    type="text"
                    value={form.eyebrow}
                    onChange={(e) => setForm((p) => ({ ...p, eyebrow: e.target.value }))}
                    placeholder="e.g. Festive Edit 2027"
                    className="h-11 w-full rounded-xl border border-border px-3.5 text-sm outline-none focus:border-[#9a8060]"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">Headline *</label>
                    <input
                      type="text"
                      required
                      value={form.title}
                      onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                      placeholder="Made for your"
                      className="h-11 w-full rounded-xl border border-border px-3.5 text-sm outline-none focus:border-[#9a8060]"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">
                      Gold Italic Word
                    </label>
                    <input
                      type="text"
                      value={form.highlightWord}
                      onChange={(e) => setForm((p) => ({ ...p, highlightWord: e.target.value }))}
                      placeholder="everyday."
                      className="h-11 w-full rounded-xl border border-border px-3.5 text-sm outline-none focus:border-[#9a8060]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold">Subtitle</label>
                  <textarea
                    rows={2}
                    value={form.subtitle}
                    onChange={(e) => setForm((p) => ({ ...p, subtitle: e.target.value }))}
                    className="w-full rounded-xl border border-border p-3 text-sm outline-none focus:border-[#9a8060]"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold">Banner Image *</label>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-[#dfd8cc] bg-[#faf8f4] px-4 text-xs font-semibold text-[#171717] transition hover:border-[#9a8060]">
                      {uploading ? (
                        <Loader2 size={14} className="animate-spin text-[#9a8060]" />
                      ) : (
                        <Upload size={14} className="text-[#9a8060]" />
                      )}
                      {uploading ? "Uploading..." : "Upload Image"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleImageUpload}
                        disabled={uploading}
                        className="hidden"
                      />
                    </label>
                    <span className="text-xs text-muted">or paste URL below</span>
                  </div>
                  <input
                    type="text"
                    required
                    value={form.imageUrl}
                    onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))}
                    placeholder="https://... or /uploads/products/..."
                    className="h-11 w-full rounded-xl border border-border px-3.5 text-sm outline-none focus:border-[#9a8060]"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">Primary CTA Label</label>
                    <input
                      type="text"
                      value={form.ctaLabel}
                      onChange={(e) => setForm((p) => ({ ...p, ctaLabel: e.target.value }))}
                      className="h-11 w-full rounded-xl border border-border px-3.5 text-sm outline-none focus:border-[#9a8060]"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">Primary CTA Link</label>
                    <input
                      type="text"
                      value={form.ctaHref}
                      onChange={(e) => setForm((p) => ({ ...p, ctaHref: e.target.value }))}
                      placeholder="/mens-wear"
                      className="h-11 w-full rounded-xl border border-border px-3.5 text-sm outline-none focus:border-[#9a8060]"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">Secondary CTA Label</label>
                    <input
                      type="text"
                      value={form.secondaryCtaLabel}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, secondaryCtaLabel: e.target.value }))
                      }
                      className="h-11 w-full rounded-xl border border-border px-3.5 text-sm outline-none focus:border-[#9a8060]"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">Secondary CTA Link</label>
                    <input
                      type="text"
                      value={form.secondaryCtaHref}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, secondaryCtaHref: e.target.value }))
                      }
                      placeholder="/shop"
                      className="h-11 w-full rounded-xl border border-border px-3.5 text-sm outline-none focus:border-[#9a8060]"
                    />
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(e) => setForm((p) => ({ ...p, active: e.target.checked }))}
                    className="h-4 w-4 rounded accent-[#171717]"
                  />
                  Active on storefront
                </label>

                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={saving || uploading}
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-[#171717] px-6 text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-[#2c2a27] disabled:opacity-60"
                  >
                    {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                    {editingId ? "Update Banner" : "Save Banner"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormOpen(false)}
                    className="h-11 rounded-full border border-border px-5 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              </div>

              {/* Live Preview Card */}
              <div className="rounded-2xl border border-[#e7e1d7] bg-[#f0ece5] p-5">
                <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9a8060]">
                  Live Preview
                </p>
                <div className="overflow-hidden rounded-2xl border border-white/80 bg-white shadow-sm">
                  <div className="relative h-52 bg-[#e4ddd0]">
                    {form.imageUrl ? (
                      <img
                        src={resolveImg(form.imageUrl)}
                        alt="Banner preview"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-2 text-xs text-muted">
                        <ImageIcon size={24} />
                        No image selected
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
                    <div className="absolute bottom-3 left-3 right-3 text-white">
                      {form.eyebrow && (
                        <p className="text-[9px] uppercase tracking-[0.2em] text-[#f3e6cc]">
                          {form.eyebrow}
                        </p>
                      )}
                      <p className="mt-0.5 text-lg font-semibold leading-tight">
                        {form.title || "Headline"}{" "}
                        {form.highlightWord && (
                          <span className="font-serif italic text-[#e0c69a]">
                            {form.highlightWord}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="p-3.5 text-xs text-muted">
                    <p className="line-clamp-2">{form.subtitle || "Subtitle preview"}</p>
                  </div>
                </div>
              </div>
            </form>
          </section>
        )}

        {/* Banner List */}
        {loading ? (
          <div className="flex items-center gap-2 rounded-2xl border border-[#e7e1d7] bg-white p-10 text-sm text-muted">
            <Loader2 size={18} className="animate-spin" /> Loading banners...
          </div>
        ) : banners.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-white p-12 text-center">
            <ImageIcon size={32} className="mx-auto text-[#c6a77a]" />
            <h2 className="mt-3 text-base font-semibold text-[#171717]">
              No custom banners yet
            </h2>
            <p className="mt-1 text-xs text-muted">
              The storefront is currently displaying your default ELYVANTRE hero. Add a banner above to override it anytime.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {banners.map((b) => (
              <article
                key={b.id}
                className="overflow-hidden rounded-2xl border border-[#e7e1d7] bg-white shadow-sm"
              >
                <div className="relative h-44 bg-[#e4ddd0]">
                  <img
                    src={resolveImg(b.imageUrl)}
                    alt={b.title}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute left-3 top-3 flex items-center gap-2">
                    <span className="rounded-full bg-[#171717]/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#f3e6cc]">
                      {b.placement}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                        b.active
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-neutral-200 text-neutral-700"
                      }`}
                    >
                      {b.active ? "Active" : "Hidden"}
                    </span>
                  </div>
                </div>
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-bold text-[#171717]">
                        {b.title}{" "}
                        {b.highlightWord && (
                          <span className="font-serif font-normal italic text-[#9a8060]">
                            {b.highlightWord}
                          </span>
                        )}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs text-muted">
                        {b.subtitle || "No subtitle"}
                      </p>
                      <p className="mt-2 text-[11px] text-neutral-500">
                        Order: {b.displayOrder} {b.ctaHref ? `• CTA: ${b.ctaHref}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center gap-2 border-t border-border/70 pt-4">
                    <button
                      type="button"
                      onClick={() => openEdit(b)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3.5 text-xs font-semibold hover:border-black"
                    >
                      <Pencil size={13} /> Edit
                    </button>
                    <button
                      type="button"
                      disabled={busyId === b.id}
                      onClick={() => void toggleBanner(b.id)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3.5 text-xs font-semibold hover:border-black disabled:opacity-50"
                    >
                      {b.active ? <EyeOff size={13} /> : <Eye size={13} />}
                      {b.active ? "Hide" : "Show"}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === b.id}
                      onClick={() => void deleteBanner(b.id)}
                      className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded-full border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50"
                      aria-label="Delete banner"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
