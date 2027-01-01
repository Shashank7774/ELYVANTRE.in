"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Save, Settings } from "lucide-react";

const API_BASE_URL = `${
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081"
}/api`;

type SettingsForm = {
  announcementEnabled: boolean;
  announcementText1: string;
  announcementHref1: string;
  announcementCta1: string;
  announcementText2: string;
  announcementHref2: string;
  announcementCta2: string;
  announcementText3: string;
  announcementHref3: string;
  announcementCta3: string;
  freeShippingThreshold: string;
  supportEmail: string;
  whatsappNumber: string;
  maintenanceBannerEnabled: boolean;
  maintenanceMessage: string;
};

const DEFAULT_FORM: SettingsForm = {
  announcementEnabled: true,
  announcementText1: "Free delivery on orders above ₹999",
  announcementHref1: "/shop",
  announcementCta1: "Shop now",
  announcementText2: "New season collections for Men, Women, Boys, Girls & Baby",
  announcementHref2: "/mens-wear",
  announcementCta2: "Explore",
  announcementText3: "Up to 30% off selected styles in Deals & Offers",
  announcementHref3: "/deals",
  announcementCta3: "View deals",
  freeShippingThreshold: "999",
  supportEmail: "",
  whatsappNumber: "",
  maintenanceBannerEnabled: false,
  maintenanceMessage: "",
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

export default function AdminSettingsPage() {
  const [form, setForm] = useState<SettingsForm>(DEFAULT_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    fetch(`${API_BASE_URL}/settings`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        setForm({
          announcementEnabled: data.announcementEnabled ?? true,
          announcementText1: data.announcementText1 || "",
          announcementHref1: data.announcementHref1 || "",
          announcementCta1: data.announcementCta1 || "",
          announcementText2: data.announcementText2 || "",
          announcementHref2: data.announcementHref2 || "",
          announcementCta2: data.announcementCta2 || "",
          announcementText3: data.announcementText3 || "",
          announcementHref3: data.announcementHref3 || "",
          announcementCta3: data.announcementCta3 || "",
          freeShippingThreshold: String(data.freeShippingThreshold ?? 999),
          supportEmail: data.supportEmail || "",
          whatsappNumber: data.whatsappNumber || "",
          maintenanceBannerEnabled: Boolean(data.maintenanceBannerEnabled),
          maintenanceMessage: data.maintenanceMessage || "",
        });
      })
      .catch(() => setError("Unable to load store settings."))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      setSaving(true);
      const csrf = await getCsrfHeaders();
      const res = await fetch(`${API_BASE_URL}/admin/settings`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json", ...csrf },
        body: JSON.stringify({
          ...form,
          freeShippingThreshold: Number.parseInt(form.freeShippingThreshold, 10) || 0,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || "Unable to save settings.");
      }
      setSuccess("Store settings updated! Refresh the storefront to see live changes.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <section className="rounded-2xl border border-[#e7e1d7] bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f4efe7] text-[#9a8060]">
              <Settings size={20} />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9a8060]">
                Storefront Configuration
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-[#171717]">
                Store Settings & Announcements
              </h1>
            </div>
          </div>
        </section>

        {loading ? (
          <div className="flex items-center gap-2 rounded-2xl border border-[#e7e1d7] bg-white p-10 text-sm text-muted">
            <Loader2 size={18} className="animate-spin" /> Loading settings...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Announcement Bar Slides */}
            <section className="rounded-2xl border border-[#e7e1d7] bg-white p-6 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-[#171717]">
                    Top Announcement Bar
                  </h2>
                  <p className="text-xs text-muted">
                    Rotating promo strip shown above the header.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={form.announcementEnabled}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, announcementEnabled: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[#171717]"
                  />
                  Enabled
                </label>
              </div>

              {[1, 2, 3].map((num) => {
                const textKey = `announcementText${num}` as keyof SettingsForm;
                const ctaKey = `announcementCta${num}` as keyof SettingsForm;
                const hrefKey = `announcementHref${num}` as keyof SettingsForm;
                return (
                  <div
                    key={num}
                    className="grid gap-3 rounded-xl border border-[#eee7dc] bg-[#faf9f7] p-4 sm:grid-cols-3"
                  >
                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted">
                        Slide {num} Message
                      </label>
                      <input
                        type="text"
                        value={String(form[textKey])}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, [textKey]: e.target.value }))
                        }
                        className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm outline-none focus:border-[#9a8060]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-muted">
                        Button Text
                      </label>
                      <input
                        type="text"
                        value={String(form[ctaKey])}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, [ctaKey]: e.target.value }))
                        }
                        className="h-10 w-full rounded-lg border border-border bg-white px-3 text-xs outline-none focus:border-[#9a8060]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-semibold text-muted">
                        Link Path
                      </label>
                      <input
                        type="text"
                        value={String(form[hrefKey])}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, [hrefKey]: e.target.value }))
                        }
                        placeholder="/shop"
                        className="h-10 w-full rounded-lg border border-border bg-white px-3 text-xs outline-none focus:border-[#9a8060]"
                      />
                    </div>
                  </div>
                );
              })}
            </section>

            {/* General Store Details */}
            <section className="rounded-2xl border border-[#e7e1d7] bg-white p-6 shadow-sm space-y-4">
              <h2 className="text-base font-bold text-[#171717]">
                General Store Info
              </h2>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">
                    Free Shipping Threshold (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.freeShippingThreshold}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, freeShippingThreshold: e.target.value }))
                    }
                    className="h-11 w-full rounded-xl border border-border px-3.5 text-sm outline-none focus:border-[#9a8060]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">
                    Support Email
                  </label>
                  <input
                    type="email"
                    value={form.supportEmail}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, supportEmail: e.target.value }))
                    }
                    placeholder="support@elyvantre.in"
                    className="h-11 w-full rounded-xl border border-border px-3.5 text-sm outline-none focus:border-[#9a8060]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">
                    WhatsApp Number
                  </label>
                  <input
                    type="text"
                    value={form.whatsappNumber}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, whatsappNumber: e.target.value }))
                    }
                    placeholder="919876543210"
                    className="h-11 w-full rounded-xl border border-border px-3.5 text-sm outline-none focus:border-[#9a8060]"
                  />
                </div>
              </div>
            </section>

            {/* Holiday / Maintenance Banner */}
            <section className="rounded-2xl border border-[#e7e1d7] bg-white p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-[#171717]">
                    Holiday / Maintenance Notice
                  </h2>
                  <p className="text-xs text-muted">
                    Shows a subtle amber alert strip across the storefront.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={form.maintenanceBannerEnabled}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        maintenanceBannerEnabled: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-[#171717]"
                  />
                  Show Notice
                </label>
              </div>
              <input
                type="text"
                value={form.maintenanceMessage}
                onChange={(e) =>
                  setForm((p) => ({ ...p, maintenanceMessage: e.target.value }))
                }
                placeholder="e.g. Festive orders placed today dispatch within 48 hours."
                className="h-11 w-full rounded-xl border border-border px-3.5 text-sm outline-none focus:border-[#9a8060]"
              />
            </section>

            {error && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                {error}
              </p>
            )}
            {success && (
              <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
                <CheckCircle2 size={14} /> {success}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-[#171717] px-7 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-[#2c2a27] disabled:opacity-60"
            >
              {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
