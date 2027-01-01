"use client";

import { useEffect, useState } from "react";
import {
  BellRing,
  Download,
  Inbox,
  Loader2,
  Mail,
  Send,
  Trash2,
} from "lucide-react";

const API_BASE_URL = `${
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081"
}/api`;

type ContactMessage = {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  subject: string;
  orderNumber?: string | null;
  message: string;
  status: "NEW" | "IN_PROGRESS" | "RESOLVED";
  createdAt: string;
};

type Subscriber = {
  id: number;
  email: string;
  active: boolean;
  subscribedAt: string;
};

type StockAlert = {
  id: number;
  productId: number;
  productName: string;
  variantId?: number | null;
  size?: string | null;
  color?: string | null;
  email: string;
  notified: boolean;
  createdAt: string;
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

export default function AdminInboxPage() {
  const [tab, setTab] = useState<"messages" | "subscribers" | "alerts">("messages");
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [alerts, setAlerts] = useState<StockAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);

  const loadAll = async () => {
    try {
      setLoading(true);
      setError("");
      const [msgRes, subRes, alertRes] = await Promise.all([
        fetch(`${API_BASE_URL}/admin/contact-messages`, {
          credentials: "include",
          cache: "no-store",
        }),
        fetch(`${API_BASE_URL}/admin/newsletter`, {
          credentials: "include",
          cache: "no-store",
        }),
        fetch(`${API_BASE_URL}/admin/stock-alerts`, {
          credentials: "include",
          cache: "no-store",
        }),
      ]);
      if (!msgRes.ok || !subRes.ok || !alertRes.ok) {
        throw new Error("Unable to load inbox data.");
      }
      setMessages(await msgRes.json());
      setSubscribers(await subRes.json());
      setAlerts(await alertRes.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load inbox.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const updateStatus = async (
    id: number,
    status: ContactMessage["status"]
  ) => {
    try {
      setBusyId(id);
      const csrf = await getCsrfHeaders();
      const res = await fetch(
        `${API_BASE_URL}/admin/contact-messages/${id}/status?status=${status}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: csrf,
        }
      );
      if (!res.ok) throw new Error("Unable to update status.");
      const updated = (await res.json()) as ContactMessage;
      setMessages((prev) => prev.map((m) => (m.id === id ? updated : m)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusyId(null);
    }
  };

  const deleteMessage = async (id: number) => {
    try {
      setBusyId(id);
      const csrf = await getCsrfHeaders();
      const res = await fetch(`${API_BASE_URL}/admin/contact-messages/${id}`, {
        method: "DELETE",
        credentials: "include",
        headers: csrf,
      });
      if (!res.ok) throw new Error("Unable to delete message.");
      setMessages((prev) => prev.filter((m) => m.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setBusyId(null);
    }
  };

  const deleteSubscriber = async (id: number) => {
    try {
      setBusyId(id);
      const csrf = await getCsrfHeaders();
      const res = await fetch(`${API_BASE_URL}/admin/newsletter/${id}`, {
        method: "DELETE",
        credentials: "include",
        headers: csrf,
      });
      if (!res.ok) throw new Error("Unable to remove subscriber.");
      setSubscribers((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setBusyId(null);
    }
  };

  const notifyAlert = async (id: number) => {
    try {
      setBusyId(id);
      setError("");
      setNotice("");
      const csrf = await getCsrfHeaders();
      const res = await fetch(`${API_BASE_URL}/admin/stock-alerts/${id}/notify`, {
        method: "POST",
        credentials: "include",
        headers: csrf,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || "Unable to send back-in-stock email.");
      }
      setAlerts((prev) => prev.filter((a) => a.id !== id));
      setNotice(data?.message || "Back-in-stock email sent.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Notification failed.");
    } finally {
      setBusyId(null);
    }
  };

  const exportSubscribers = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/newsletter/export-csv`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Export failed.");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "elyvantre-subscribers.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "CSV export failed.");
    }
  };

  return (
    <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e7e1d7] bg-white p-6 shadow-sm">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9a8060]">
              Customer Care & Growth
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#171717]">
              Support Inbox & Subscribers
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTab("messages")}
              className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-xs font-semibold transition ${
                tab === "messages"
                  ? "bg-[#171717] text-white"
                  : "border border-border bg-white text-neutral-700"
              }`}
            >
              <Inbox size={14} />
              Messages ({messages.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("subscribers")}
              className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-xs font-semibold transition ${
                tab === "subscribers"
                  ? "bg-[#171717] text-white"
                  : "border border-border bg-white text-neutral-700"
              }`}
            >
              <Mail size={14} />
              Newsletter ({subscribers.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("alerts")}
              className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-xs font-semibold transition ${
                tab === "alerts"
                  ? "bg-[#171717] text-white"
                  : "border border-border bg-white text-neutral-700"
              }`}
            >
              <BellRing size={14} />
              Stock Alerts ({alerts.length})
            </button>
          </div>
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

        {loading ? (
          <div className="flex items-center gap-2 rounded-2xl border border-[#e7e1d7] bg-white p-10 text-sm text-muted">
            <Loader2 size={18} className="animate-spin" /> Loading inbox...
          </div>
        ) : tab === "messages" ? (
          messages.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-white p-12 text-center text-sm text-muted">
              No support messages yet.
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((msg) => (
                <article
                  key={msg.id}
                  className="rounded-2xl border border-[#e7e1d7] bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-bold text-[#171717]">
                          {msg.subject}
                        </h2>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                            msg.status === "RESOLVED"
                              ? "bg-emerald-100 text-emerald-700"
                              : msg.status === "IN_PROGRESS"
                              ? "bg-blue-100 text-blue-700"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {msg.status.replace("_", " ")}
                        </span>
                        {msg.orderNumber && (
                          <span className="rounded-full bg-[#f4efe7] px-2.5 py-0.5 font-mono text-[10px] text-[#6f5838]">
                            {msg.orderNumber}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        <strong className="text-neutral-700">{msg.name}</strong>{" "}
                        • {msg.email}
                        {msg.phone ? ` • ${msg.phone}` : ""} •{" "}
                        {new Date(msg.createdAt).toLocaleString("en-IN")}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={msg.status}
                        disabled={busyId === msg.id}
                        onChange={(e) =>
                          void updateStatus(
                            msg.id,
                            e.target.value as ContactMessage["status"]
                          )
                        }
                        className="h-9 rounded-lg border border-border bg-white px-2.5 text-xs font-medium outline-none"
                      >
                        <option value="NEW">New</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="RESOLVED">Resolved</option>
                      </select>
                      <button
                        type="button"
                        disabled={busyId === msg.id}
                        onClick={() => void deleteMessage(msg.id)}
                        aria-label="Delete message"
                        className="rounded-lg p-2 text-muted hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                  <p className="mt-3 whitespace-pre-line text-sm leading-6 text-neutral-700">
                    {msg.message}
                  </p>
                </article>
              ))}
            </div>
          )
        ) : tab === "alerts" ? (
          <div className="rounded-2xl border border-[#e7e1d7] bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#171717]">
                  Pending Stock Alerts
                </h2>
                <p className="text-xs text-muted">
                  Send a 1-click back-in-stock email via Brevo when inventory is restocked.
                </p>
              </div>
            </div>

            {alerts.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted">
                No pending stock alert requests right now.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border text-xs uppercase text-muted">
                    <tr>
                      <th className="py-3 pr-4">Product</th>
                      <th className="py-3 pr-4">Variant</th>
                      <th className="py-3 pr-4">Customer Email</th>
                      <th className="py-3 pr-4">Requested</th>
                      <th className="py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {alerts.map((alert) => (
                      <tr key={alert.id}>
                        <td className="py-3 pr-4 font-semibold text-[#171717]">
                          {alert.productName}
                        </td>
                        <td className="py-3 pr-4 text-xs text-neutral-700">
                          {[alert.size, alert.color].filter(Boolean).join(" • ") || "Any"}
                        </td>
                        <td className="py-3 pr-4 text-xs text-neutral-700">
                          {alert.email}
                        </td>
                        <td className="py-3 pr-4 text-xs text-muted">
                          {new Date(alert.createdAt).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            disabled={busyId === alert.id}
                            onClick={() => void notifyAlert(alert.id)}
                            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#171717] px-4 text-xs font-semibold text-white transition hover:bg-[#2c2a27] disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {busyId === alert.id ? (
                              <Loader2 size={13} className="animate-spin" />
                            ) : (
                              <Send size={13} />
                            )}
                            Notify Customer
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-[#e7e1d7] bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-base font-bold text-[#171717]">
                Newsletter Subscribers
              </h2>
              <button
                type="button"
                onClick={() => void exportSubscribers()}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#171717] px-4 text-xs font-semibold text-white"
              >
                <Download size={13} /> Export CSV
              </button>
            </div>

            {subscribers.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted">
                No newsletter subscribers yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border text-xs uppercase text-muted">
                    <tr>
                      <th className="py-3 pr-4">Email</th>
                      <th className="py-3 pr-4">Subscribed</th>
                      <th className="py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {subscribers.map((s) => (
                      <tr key={s.id}>
                        <td className="py-3 pr-4 font-medium text-[#171717]">
                          {s.email}
                        </td>
                        <td className="py-3 pr-4 text-xs text-muted">
                          {new Date(s.subscribedAt).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            disabled={busyId === s.id}
                            onClick={() => void deleteSubscriber(s.id)}
                            aria-label="Remove subscriber"
                            className="rounded-lg p-1.5 text-muted hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
