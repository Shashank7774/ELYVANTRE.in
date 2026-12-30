
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  ArrowLeft,
  Star,
  RefreshCw,
  Search,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Trash2,
  MessageSquare,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Clock3,
  Filter,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8081";

const PAGE_SIZE = 10;

type ReviewStatus = "PENDING" | "APPROVED" | "REJECTED";

type Review = {
  id: number;
  productId: number;
  customerName: string;
  rating: number;
  title: string | null;
  comment: string;
  verifiedPurchase: boolean;
  status: ReviewStatus;
  createdAt: string;
  updatedAt: string;
};

type PageResponse<T> = {
  content: T[];
  number: number;
  totalPages: number;
  totalElements: number;
};

type ReviewFilter = "ALL" | ReviewStatus;

function getStatusClasses(status: ReviewStatus) {
  switch (status) {
    case "PENDING":
      return "border-amber-200 bg-amber-50 text-amber-700";

    case "APPROVED":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";

    case "REJECTED":
      return "border-red-200 bg-red-50 text-red-700";
  }
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getXsrfToken(): string {
  const cookie = document.cookie
    .split(";")
    .find((item) =>
      item.trim().startsWith("XSRF-TOKEN=")
    );

  if (!cookie) {
    throw new Error(
      "Security token missing. Please refresh the page."
    );
  }

  return decodeURIComponent(
    cookie.trim().substring("XSRF-TOKEN=".length)
  );
}

async function getErrorMessage(response: Response) {
  const data = await response.json().catch(() => null);

  if (response.status === 401) {
    return "Your session has expired. Please sign in again.";
  }

  if (response.status === 403) {
    return "You do not have permission to manage reviews.";
  }

  return (
    data?.message ||
    data?.error ||
    `Request failed with status ${response.status}.`
  );
}

export default function AdminReviewsPage() {
  const router = useRouter();

  const {
    user,
    isLoading: authLoading,
  } = useAuth();

  const [reviews, setReviews] = useState<Review[]>([]);

  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const [filter, setFilter] = useState<ReviewFilter>("ALL");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // --------------------------------------------------
  // LOAD REVIEWS
  // --------------------------------------------------

  async function loadReviews(
    requestedPage = page,
    requestedFilter = filter
  ) {
    try {
      setLoading(true);
      setError("");

      const query = new URLSearchParams({
        page: String(requestedPage),
        size: String(PAGE_SIZE),
      });

      if (requestedFilter !== "ALL") {
        query.set("status", requestedFilter);
      }

      const response = await fetch(
        `${API_BASE_URL}/api/admin/reviews?${query.toString()}`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }
      );

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      const data: PageResponse<Review> =
        await response.json();

      setReviews(data.content || []);
      setPage(data.number ?? requestedPage);
      setTotalPages(data.totalPages ?? 0);
      setTotalElements(data.totalElements ?? 0);

    } catch (err) {
      console.error("Review loading failed:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load reviews."
      );
    } finally {
      setLoading(false);
    }
  }

  // --------------------------------------------------
  // AUTHORIZATION
  // --------------------------------------------------

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      router.replace(
        "/login?redirect=%2Fadmin%2Freviews"
      );
      return;
    }

    if (user.role !== "ADMIN") {
      router.replace("/");
      return;
    }

    loadReviews(0, "ALL");

  }, [authLoading, user, router]);

  // --------------------------------------------------
  // SEARCH
  // --------------------------------------------------

  const filteredReviews = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return reviews;

    return reviews.filter((review) => {
      return (
        review.customerName.toLowerCase().includes(query) ||
        (review.title || "").toLowerCase().includes(query) ||
        review.comment.toLowerCase().includes(query) ||
        String(review.productId).includes(query)
      );
    });
  }, [reviews, search]);

  // --------------------------------------------------
  // INITIALIZE CSRF
  // --------------------------------------------------

  async function initializeCsrf() {
    const response = await fetch(
      `${API_BASE_URL}/api/auth/csrf`,
      {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      }
    );

    if (!response.ok) {
      throw new Error("Unable to initialize security.");
    }

    return getXsrfToken();
  }

  // --------------------------------------------------
  // UPDATE REVIEW STATUS
  // --------------------------------------------------

  async function handleStatusUpdate(
    review: Review,
    newStatus: ReviewStatus
  ) {
    if (review.status === newStatus) return;

    const action =
      newStatus === "APPROVED"
        ? "approve"
        : "reject";

    if (
      !window.confirm(
        `Are you sure you want to ${action} this review?`
      )
    ) {
      return;
    }

    try {
      setUpdatingId(review.id);
      setError("");
      setSuccess("");

      const csrfToken = await initializeCsrf();

      const response = await fetch(
        `${API_BASE_URL}/api/admin/reviews/${review.id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "X-XSRF-TOKEN": csrfToken,
          },
          credentials: "include",
          cache: "no-store",
          body: JSON.stringify({
            status: newStatus,
          }),
        }
      );

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      setSuccess(
        `Review #${review.id} ${action}d successfully.`
      );

      await loadReviews(page, filter);

    } catch (err) {
      console.error("Review status update failed:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to update review."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  // --------------------------------------------------
  // DELETE REVIEW
  // --------------------------------------------------

  async function handleDelete(review: Review) {
    const confirmed = window.confirm(
      `Permanently delete review #${review.id}? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setUpdatingId(review.id);
      setError("");
      setSuccess("");

      const csrfToken = await initializeCsrf();

      const response = await fetch(
        `${API_BASE_URL}/api/admin/reviews/${review.id}`,
        {
          method: "DELETE",
          headers: {
            "X-XSRF-TOKEN": csrfToken,
          },
          credentials: "include",
          cache: "no-store",
        }
      );

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      setSuccess(
        `Review #${review.id} deleted successfully.`
      );

      await loadReviews(page, filter);

    } catch (err) {
      console.error("Review deletion failed:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete review."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  // --------------------------------------------------
  // LOADING SCREEN
  // --------------------------------------------------

  if (authLoading || !user || user.role !== "ADMIN") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-slate-700" />
      </main>
    );
  }

  // --------------------------------------------------
  // MAIN UI
  // --------------------------------------------------

  return (
    <main className="min-h-screen bg-slate-50">

      {/* HEADER */}

      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-6 py-6">

          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">

            <div>
              <button
                type="button"
                onClick={() => router.push("/admin")}
                className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-900"
              >
                <ArrowLeft size={16} />
                Dashboard
              </button>

              <div className="flex items-center gap-3">

                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white">
                  <MessageSquare size={22} />
                </div>

                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                    Reviews & Ratings
                  </h1>

                  <p className="mt-1 text-sm text-slate-500">
                    Review customer feedback and manage approvals.
                  </p>
                </div>

              </div>
            </div>

            <button
              type="button"
              onClick={() => loadReviews(page, filter)}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>

          </div>
        </div>
      </section>

      {/* CONTENT */}

      <section className="mx-auto max-w-7xl px-6 py-8">

        {/* SUCCESS */}

        {success && (
          <div className="mb-6 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
            <CheckCircle2 size={18} />
            {success}
          </div>
        )}

        {/* ERROR */}

        {error && (
          <div className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            <div className="flex items-center gap-2">
              <ShieldAlert size={18} />
              {error}
            </div>

            <button
              type="button"
              onClick={() => setError("")}
            >
              <XCircle size={18} />
            </button>
          </div>
        )}

        {/* FILTER TABS */}

        <div className="mb-6 flex flex-wrap gap-2">

          {(
            [
              "ALL",
              "PENDING",
              "APPROVED",
              "REJECTED",
            ] as ReviewFilter[]
          ).map((status) => (

            <button
              key={status}
              type="button"
              onClick={() => {
                setFilter(status);
                setSearch("");
                loadReviews(0, status);
              }}
              className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                filter === status
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
              }`}
            >
              {status === "ALL"
                ? "All Reviews"
                : status.charAt(0) + status.slice(1).toLowerCase()}
            </button>

          ))}

        </div>

        {/* SEARCH + TOTAL */}

        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

            <div className="relative flex-1 sm:max-w-xl">
              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search customer, product ID or review..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none focus:border-slate-400 focus:bg-white"
              />
            </div>

            <div className="flex items-center gap-3 text-sm text-slate-500">
              <div className="rounded-xl bg-slate-100 p-3">
                <Filter size={18} />
              </div>

              <div>
                <p className="font-bold text-slate-900">
                  {totalElements}
                </p>
                <p>Total Reviews</p>
              </div>
            </div>

          </div>
        </div>

        {/* REVIEW LIST */}

        {loading ? (

          <div className="flex min-h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white">
            <div className="text-center">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-slate-700" />
              <p className="mt-3 text-sm text-slate-500">
                Loading reviews...
              </p>
            </div>
          </div>

        ) : filteredReviews.length === 0 ? (

          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">

            <MessageSquare
              size={38}
              className="mx-auto text-slate-300"
            />

            <h3 className="mt-4 text-lg font-bold text-slate-900">
              No reviews found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              There are no reviews available for this filter.
            </p>

          </div>

        ) : (

          <div className="space-y-4">

            {filteredReviews.map((review) => (

              <article
                key={review.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
              >

                <div className="flex flex-col justify-between gap-4 sm:flex-row">

                  {/* CUSTOMER DETAILS */}

                  <div className="flex items-start gap-3">

                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                      <MessageSquare size={20} />
                    </div>

                    <div>
                      <h3 className="font-bold text-slate-900">
                        {review.customerName}
                      </h3>

                      <p className="mt-1 text-xs text-slate-500">
                        Review #{review.id} · Product ID: {review.productId}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {formatDate(review.createdAt)}
                      </p>
                    </div>

                  </div>

                  {/* STATUS */}

                  <div className="flex items-center gap-2">

                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold ${getStatusClasses(review.status)}`}
                    >
                      {review.status === "PENDING" && <Clock3 size={13} />}
                      {review.status === "APPROVED" && <CheckCircle2 size={13} />}
                      {review.status === "REJECTED" && <XCircle size={13} />}

                      {review.status}
                    </span>

                  </div>

                </div>

                {/* RATING */}

                <div className="mt-5 flex items-center gap-1 text-amber-400">

                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      size={18}
                      fill={
                        star <= review.rating
                          ? "currentColor"
                          : "none"
                      }
                    />
                  ))}

                  <span className="ml-2 text-sm font-semibold text-slate-700">
                    {review.rating}/5
                  </span>

                </div>

                {/* REVIEW TEXT */}

                {review.title && (
                  <h4 className="mt-4 font-bold text-slate-900">
                    {review.title}
                  </h4>
                )}

                <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                  {review.comment}
                </p>

                {/* VERIFIED PURCHASE */}

                {review.verifiedPurchase && (
                  <div className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                    <ShieldCheck size={15} />
                    Verified Purchase
                  </div>
                )}

                {/* ACTIONS */}

                <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-100 pt-5">

                  {review.status !== "APPROVED" && (
                    <button
                      type="button"
                      disabled={updatingId === review.id}
                      onClick={() =>
                        handleStatusUpdate(review, "APPROVED")
                      }
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <CheckCircle2 size={16} />
                      Approve
                    </button>
                  )}

                  {review.status !== "REJECTED" && (
                    <button
                      type="button"
                      disabled={updatingId === review.id}
                      onClick={() =>
                        handleStatusUpdate(review, "REJECTED")
                      }
                      className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                    >
                      <XCircle size={16} />
                      Reject
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={updatingId === review.id}
                    onClick={() => handleDelete(review)}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                  >
                    {updatingId === review.id ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Trash2 size={16} />
                    )}
                    Delete
                  </button>

                </div>

              </article>

            ))}

          </div>

        )}

        {/* PAGINATION */}

        {!loading && totalPages > 1 && (

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4">

            <p className="text-sm text-slate-500">
              Page {page + 1} of {totalPages}
            </p>

            <div className="flex gap-2">

              <button
                type="button"
                disabled={page === 0}
                onClick={() => loadReviews(page - 1, filter)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={16} />
                Previous
              </button>

              <button
                type="button"
                disabled={page >= totalPages - 1}
                onClick={() => loadReviews(page + 1, filter)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight size={16} />
              </button>

            </div>

          </div>

        )}

      </section>

    </main>
  );
}
