"use client";

import { useState } from "react";
import { CheckCircle2, LoaderCircle, Send } from "lucide-react";

const API_BASE_URL = `${
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081"
}/api`;

async function getCsrfHeaders(): Promise<Record<string, string>> {
  const res = await fetch(`${API_BASE_URL}/auth/csrf`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Unable to initialize security.");
  const cookie = document.cookie
    .split(";")
    .find((item) => item.trim().startsWith("XSRF-TOKEN="));
  return cookie
    ? {
        "X-XSRF-TOKEN": decodeURIComponent(
          cookie.split("=").slice(1).join("=").trim()
        ),
      }
    : {};
}

export default function ContactForm() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "Order Help",
    orderNumber: "",
    message: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError("");
    setSuccess("");

    if (form.message.trim().length < 10) {
      setError("Please share at least 10 characters so we can help better.");
      return;
    }

    try {
      setBusy(true);
      const csrf = await getCsrfHeaders();
      const res = await fetch(`${API_BASE_URL}/contact`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", ...csrf },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || null,
          subject: form.subject.trim(),
          orderNumber: form.orderNumber.trim() || null,
          message: form.message.trim(),
        }),
      });
      const data = (await res.json().catch(() => null)) as { message?: string } | null;
      if (!res.ok) {
        throw new Error(data?.message || "Unable to send your message right now.");
      }
      setSuccess(
        data?.message || "Thanks for reaching out! Our team will reply within 24 hours."
      );
      setForm({
        name: "",
        email: "",
        phone: "",
        subject: "Order Help",
        orderNumber: "",
        message: "",
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to send your message."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-8 rounded-2xl border border-[#e7e1d7] bg-white p-5 shadow-sm sm:rounded-3xl sm:p-8"
    >
      <h2 className="text-lg font-semibold text-[#171717] sm:text-xl">
        Send us a message
      </h2>
      <p className="mt-1 text-xs text-muted sm:text-sm">
        Share your question below and our support team will get back to you promptly.
      </p>

      {success && (
        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800 sm:text-sm">
          <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <p className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 sm:text-sm">
          {error}
        </p>
      )}

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-[#201e1b]">
            Full Name *
          </label>
          <input
            required
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="Your name"
            className="h-11 w-full rounded-xl border border-border bg-white px-4 text-sm outline-none focus:border-[#c6a77a]"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-[#201e1b]">
            Email Address *
          </label>
          <input
            required
            type="email"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            placeholder="you@example.com"
            className="h-11 w-full rounded-xl border border-border bg-white px-4 text-sm outline-none focus:border-[#c6a77a]"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-[#201e1b]">
            Phone (Optional)
          </label>
          <input
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            placeholder="+91 98XXXXXXXX"
            className="h-11 w-full rounded-xl border border-border bg-white px-4 text-sm outline-none focus:border-[#c6a77a]"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-[#201e1b]">
            Topic *
          </label>
          <select
            value={form.subject}
            onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
            className="h-11 w-full rounded-xl border border-border bg-white px-4 text-sm outline-none focus:border-[#c6a77a]"
          >
            <option>Order Help</option>
            <option>Sizing & Fit</option>
            <option>Returns & Exchange</option>
            <option>Product Enquiry</option>
            <option>Other</option>
          </select>
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-[#201e1b]">
            Order Number (Optional)
          </label>
          <input
            value={form.orderNumber}
            onChange={(e) =>
              setForm((f) => ({ ...f, orderNumber: e.target.value }))
            }
            placeholder="e.g. YS-20270101-XXXX"
            className="h-11 w-full rounded-xl border border-border bg-white px-4 text-sm outline-none focus:border-[#c6a77a]"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-[#201e1b]">
            Message *
          </label>
          <textarea
            required
            rows={4}
            minLength={10}
            value={form.message}
            onChange={(e) =>
              setForm((f) => ({ ...f, message: e.target.value }))
            }
            placeholder="Tell us how we can help..."
            className="w-full rounded-xl border border-border bg-white p-4 text-sm outline-none focus:border-[#c6a77a]"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={busy}
        className="btn-gloss-auto mt-5 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#171717] px-7 text-xs font-semibold uppercase tracking-[0.14em] text-[#f3e6cc] shadow-lg shadow-black/15 transition hover:bg-[#2d2720] disabled:opacity-60"
      >
        {busy ? (
          <>
            <LoaderCircle size={15} className="animate-spin" /> Sending...
          </>
        ) : (
          <>
            <Send size={14} /> Send message
          </>
        )}
      </button>
    </form>
  );
}
