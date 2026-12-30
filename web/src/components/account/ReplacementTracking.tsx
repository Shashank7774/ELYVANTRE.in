
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Package,
  Truck,
  CheckCircle2,
  Clock,
  XCircle,
  RefreshCw,
  ExternalLink,
  LoaderCircle,
  AlertCircle,
  PackageCheck,
} from "lucide-react";

import {
  replacementService,
  type ReplacementResponse,
} from "@/services/replacementService";

const statusStyles: Record<string, string> = {
  REQUESTED: "bg-amber-100 text-amber-800",
  APPROVED: "bg-blue-100 text-blue-800",
  REJECTED: "bg-red-100 text-red-800",
  DISPATCHED: "bg-indigo-100 text-indigo-800",
  DELIVERED: "bg-emerald-100 text-emerald-800",
};

function formatStatus(status: string) {
  return status
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(date?: string | null) {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "Not available";
  }

  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function safeTrackingUrl(url?: string | null) {
  if (!url) return null;

  try {
    const parsed = new URL(url);

    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }

    return null;
  } catch {
    return null;
  }
}

function ReplacementCard({
  replacement,
}: {
  replacement: ReplacementResponse;
}) {
  const status = replacement.status;
  const trackingUrl = safeTrackingUrl(replacement.trackingUrl);

  const timeline = [
    {
      label: "Request submitted",
      date: replacement.requestedAt,
      completed: true,
      icon: Clock,
    },
    {
      label: "Replacement approved",
      date: replacement.approvedAt,
      completed: Boolean(replacement.approvedAt),
      icon: CheckCircle2,
    },
    {
      label: "Replacement dispatched",
      date: replacement.dispatchedAt,
      completed: Boolean(replacement.dispatchedAt),
      icon: Truck,
    },
    {
      label: "Replacement delivered",
      date: replacement.deliveredAt,
      completed: Boolean(replacement.deliveredAt),
      icon: PackageCheck,
    },
  ];

  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex flex-col gap-4 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            Replacement Request
          </p>

          <h3 className="mt-1 text-lg font-bold">
            {replacement.replacementNumber}
          </h3>

          <p className="mt-1 text-sm text-muted">
            Order #{replacement.orderId}
          </p>
        </div>

        <span
          className={`w-fit rounded-full px-3 py-1.5 text-xs font-semibold ${
            statusStyles[status] || "bg-gray-100 text-gray-700"
          }`}
        >
          {formatStatus(status)}
        </span>
      </div>

      <div className="space-y-6 p-5">
        {/* Replacement Products */}

        <div>
          <h4 className="mb-3 text-sm font-semibold">
            Replacement Products
          </h4>

          <div className="space-y-2">
            {(replacement.items || []).map((item, index) => (
              <div
                key={item.id ?? `${item.productId}-${index}`}
                className="flex items-center justify-between gap-3 rounded-xl bg-secondary/50 p-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-background">
                    <Package size={19} />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {item.productName}
                    </p>

                    <p className="text-xs text-muted">
                      Product ID: {item.productId}
                    </p>
                  </div>
                </div>

                <span className="shrink-0 text-sm font-semibold">
                  Qty: {item.quantity}
                </span>
              </div>
            ))}

            {(!replacement.items || replacement.items.length === 0) && (
              <p className="text-sm text-muted">
                Product details are not available.
              </p>
            )}
          </div>
        </div>

        {/* Tracking Details */}

        {status === "DISPATCHED" || status === "DELIVERED" ? (
          <div className="rounded-xl border border-border p-4">
            <div className="mb-4 flex items-center gap-2">
              <Truck size={19} />
              <h4 className="text-sm font-semibold">
                Shipment Details
              </h4>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted">Courier Partner</p>
                <p className="mt-1 text-sm font-semibold">
                  {replacement.courierName || "Not provided"}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted">Tracking Number</p>
                <p className="mt-1 break-all text-sm font-semibold">
                  {replacement.trackingNumber || "Not provided"}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted">Dispatch Date</p>
                <p className="mt-1 text-sm font-medium">
                  {formatDate(replacement.dispatchedAt)}
                </p>
              </div>
            </div>

            {trackingUrl && (
              <a
                href={trackingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-black px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-800"
              >
                Track Shipment
                <ExternalLink size={15} />
              </a>
            )}
          </div>
        ) : null}

        {/* Rejection Information */}

        {status === "REJECTED" && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4">
            <div className="flex items-center gap-2 text-red-700">
              <XCircle size={18} />
              <p className="text-sm font-semibold">
                Replacement request rejected
              </p>
            </div>

            {replacement.adminNote && (
              <p className="mt-2 text-sm text-red-700">
                {replacement.adminNote}
              </p>
            )}
          </div>
        )}

        {/* Admin Note */}

        {replacement.adminNote && status !== "REJECTED" && (
          <div className="rounded-xl bg-secondary/50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Admin Update
            </p>

            <p className="mt-2 text-sm">
              {replacement.adminNote}
            </p>
          </div>
        )}

        {/* Replacement Timeline */}

        <div>
          <h4 className="mb-4 text-sm font-semibold">
            Replacement Timeline
          </h4>

          <div className="space-y-4">
            {timeline.map((step, index) => {
              const Icon = step.icon;

              return (
                <div
                  key={step.label}
                  className="flex items-start gap-3"
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                      step.completed
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-secondary text-muted"
                    }`}
                  >
                    <Icon size={16} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-medium ${
                        step.completed ? "text-foreground" : "text-muted"
                      }`}
                    >
                      {step.label}
                    </p>

                    <p className="mt-1 text-xs text-muted">
                      {step.completed
                        ? formatDate(step.date)
                        : "Waiting for update"}
                    </p>
                  </div>

                  {step.completed && (
                    <CheckCircle2
                      size={17}
                      className="shrink-0 text-emerald-600"
                    />
                  )}
                </div>
              );
            })}

            {status === "REJECTED" && (
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-red-100 text-red-700">
                  <XCircle size={16} />
                </div>

                <div>
                  <p className="text-sm font-medium text-red-700">
                    Request rejected
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {formatDate(replacement.rejectedAt)}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-border pt-4">
          <p className="text-xs text-muted">
            Requested on: {formatDate(replacement.requestedAt)}
          </p>
        </div>
      </div>
    </article>
  );
}

export default function ReplacementTracking() {
  const [replacements, setReplacements] = useState<
    ReplacementResponse[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReplacements = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response =
        await replacementService.getMyReplacements(0, 50);

      setReplacements(response.content || []);
    } catch (err) {
      console.error("Replacement tracking error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load replacement tracking."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReplacements();
  }, [loadReplacements]);

  return (
    <section className="mb-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted">Order Support</p>

          <h2 className="mt-1 text-xl font-bold">
            My Replacements
          </h2>
        </div>

        <button
          type="button"
          onClick={loadReplacements}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-medium transition hover:bg-secondary disabled:opacity-50"
        >
          <RefreshCw
            size={15}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-border bg-card py-10">
          <LoaderCircle size={24} className="animate-spin" />
          <span className="ml-3 text-sm text-muted">
            Loading replacement requests...
          </span>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
          <div className="flex items-center gap-2 text-red-700">
            <AlertCircle size={19} />
            <p className="text-sm font-semibold">
              Unable to load replacement tracking
            </p>
          </div>

          <p className="mt-2 text-sm text-red-700">{error}</p>

          <button
            type="button"
            onClick={loadReplacements}
            className="mt-4 rounded-xl bg-black px-4 py-2 text-sm font-semibold text-white"
          >
            Try again
          </button>
        </div>
      ) : replacements.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card px-5 py-9 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-secondary">
            <RefreshCw size={21} />
          </div>

          <h3 className="mt-4 text-base font-semibold">
            No replacement requests
          </h3>

          <p className="mt-2 text-sm text-muted">
            Your replacement requests and shipment updates will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {replacements.map((replacement) => (
            <ReplacementCard
              key={replacement.id}
              replacement={replacement}
            />
          ))}
        </div>
      )}
    </section>
  );
}
