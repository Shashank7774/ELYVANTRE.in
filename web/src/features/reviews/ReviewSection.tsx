
"use client";

import { useEffect, useState } from "react";
import {
  Star,
  Send,
  LoaderCircle,
  MessageSquare,
  ShieldCheck,
  Camera,
  Upload,
  X,
} from "lucide-react";

const API_BASE_URL = `${
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081"
}/api`;

type Review = {
  id: number;
  productId: number;
  customerName: string;
  rating: number;
  title: string | null;
  comment: string;
  imageUrl?: string | null;
  fitFeedback?: "RUNS_SMALL" | "TRUE_TO_SIZE" | "RUNS_LARGE" | null;
  verifiedPurchase: boolean;
  status: string;
  createdAt: string;
};

type ReviewSummary = {
  productId: number;
  averageRating: number;
  totalReviews: number;
  ratingDistribution: Record<string, number>;
  fitDistribution?: Record<string, number>;
};

type Props = {
  productId: number;
};

export default function ReviewSection({ productId }: Props) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [summary, setSummary] = useState<ReviewSummary | null>(null);

  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [fitFeedback, setFitFeedback] = useState<string>("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadReviews() {
    try {
      setLoading(true);

      const [reviewResponse, summaryResponse] = await Promise.all([
        fetch(
          `${API_BASE_URL}/reviews/product/${productId}`,
          {
            credentials: "include",
            cache: "no-store",
          }
        ),
        fetch(
          `${API_BASE_URL}/reviews/product/${productId}/summary`,
          {
            credentials: "include",
            cache: "no-store",
          }
        ),
      ]);

      if (!reviewResponse.ok || !summaryResponse.ok) {
        throw new Error("Unable to load product reviews.");
      }

      const reviewData = await reviewResponse.json();
      const summaryData = await summaryResponse.json();

      setReviews(reviewData.content || []);
      setSummary(summaryData);
    } catch (err) {
      console.error("Review loading error:", err);
      setError("Unable to load reviews. Please refresh the page.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReviews();
  }, [productId]);

  function getXsrfToken() {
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

  async function handlePhotoUpload(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError("");
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setError("Please upload a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Photo must be 5 MB or smaller.");
      return;
    }

    try {
      setUploadingPhoto(true);
      const csrfResponse = await fetch(`${API_BASE_URL}/auth/csrf`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      if (!csrfResponse.ok) {
        throw new Error("Unable to initialize security.");
      }

      const csrfToken = getXsrfToken();
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(`${API_BASE_URL}/reviews/upload-photo`, {
        method: "POST",
        headers: {
          "X-XSRF-TOKEN": csrfToken,
        },
        credentials: "include",
        body: formData,
      });

      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.imageUrl) {
        throw new Error(
          data?.message ||
            (response.status === 401
              ? "Please login to upload a review photo."
              : "Unable to upload photo right now.")
        );
      }

      setImageUrl(data.imageUrl);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Photo upload failed. Please try again."
      );
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (rating < 1 || rating > 5) {
      setError("Please select a valid rating.");
      return;
    }

    if (comment.trim().length < 5) {
      setError("Review must contain at least 5 characters.");
      return;
    }

    if (comment.trim().length > 2000) {
      setError("Review cannot exceed 2000 characters.");
      return;
    }

    try {
      setSubmitting(true);

      // Initialize CSRF protection.
      const csrfResponse = await fetch(
        `${API_BASE_URL}/auth/csrf`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }
      );

      if (!csrfResponse.ok) {
        throw new Error("Unable to initialize security.");
      }

      const csrfToken = getXsrfToken();

      const response = await fetch(
        `${API_BASE_URL}/reviews`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-XSRF-TOKEN": csrfToken,
          },
          credentials: "include",
          cache: "no-store",
          body: JSON.stringify({
            productId,
            rating,
            title: title.trim() || null,
            comment: comment.trim(),
            imageUrl: imageUrl.trim() || null,
            fitFeedback: fitFeedback || null,
          }),
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message ||
            (response.status === 401
              ? "Please login to submit a review."
              : response.status === 403
                ? "Security validation failed. Refresh and try again."
                : "Unable to submit your review.")
        );
      }

      setSuccess(
        "Your review has been submitted successfully. It is awaiting admin approval."
      );

      setRating(5);
      setTitle("");
      setComment("");
      setImageUrl("");
      setFitFeedback("");

      await loadReviews();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mt-20 border-t border-border pt-12">
      <div className="mb-10">
        <p className="text-sm font-semibold uppercase tracking-[0.15em] text-muted">
          Customer Feedback
        </p>

        <h2 className="mt-2 text-3xl font-semibold tracking-tight">
          Reviews & Ratings
        </h2>

        <p className="mt-2 text-sm text-muted">
          Genuine feedback from our customers.
        </p>
      </div>

      {/* Rating Summary */}
      <div className="grid gap-8 rounded-3xl border border-border bg-white p-6 sm:grid-cols-2 sm:p-8">
        <div>
          <div className="flex items-center gap-3">
            <span className="text-5xl font-semibold">
              {summary?.averageRating?.toFixed(1) || "0.0"}
            </span>

            <div>
              <div className="flex text-amber-400">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={17}
                    fill={
                      star <= Math.round(
                        summary?.averageRating || 0
                      )
                        ? "currentColor"
                        : "none"
                    }
                  />
                ))}
              </div>

              <p className="mt-1 text-xs text-muted">
                {summary?.totalReviews || 0} verified reviews
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          {[5, 4, 3, 2, 1].map((star) => {
            const count =
              summary?.ratingDistribution?.[String(star)] || 0;

            const total = summary?.totalReviews || 0;

            const percentage =
              total > 0 ? (count / total) * 100 : 0;

            return (
              <div
                key={star}
                className="flex items-center gap-3 text-xs"
              >
                <span className="w-5">{star} ★</span>

                <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-amber-400"
                    style={{ width: `${percentage}%` }}
                  />
                </div>

                <span className="w-6 text-right text-muted">
                  {count}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Customer Fit Meter */}
      {(() => {
        const small = summary?.fitDistribution?.RUNS_SMALL || 0;
        const trueFit = summary?.fitDistribution?.TRUE_TO_SIZE || 0;
        const large = summary?.fitDistribution?.RUNS_LARGE || 0;
        const totalFit = small + trueFit + large;
        if (totalFit === 0) return null;
        return (
          <div className="mt-6 rounded-3xl border border-[#e7e1d7] bg-[#faf8f4] p-5 sm:p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6f5838]">
                Customer Fit Feedback
              </p>
              <span className="text-xs text-muted">
                Based on {totalFit} buyer{totalFit === 1 ? "" : "s"}
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { label: "Runs Small", count: small },
                { label: "True to Size", count: trueFit },
                { label: "Runs Large", count: large },
              ].map((item) => {
                const pct = Math.round((item.count / totalFit) * 100);
                return (
                  <div key={item.label} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span>{item.label}</span>
                      <span className="text-muted">{pct}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-white">
                      <div
                        className="h-full rounded-full bg-[#9a8060]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* Write Review */}
      <div className="mt-10 rounded-3xl border border-border bg-white p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-100">
            <MessageSquare size={20} />
          </div>

          <div>
            <h3 className="text-xl font-semibold">
              Write a Review
            </h3>

            <p className="text-sm text-muted">
              Share your experience with this product.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-3 block text-sm font-medium">
              Your Rating
            </label>

            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="transition hover:scale-110"
                  aria-label={`Rate ${star} stars`}
                >
                  <Star
                    size={30}
                    className={
                      star <= rating
                        ? "text-amber-400"
                        : "text-gray-300"
                    }
                    fill={
                      star <= rating
                        ? "currentColor"
                        : "none"
                    }
                  />
                </button>
              ))}
            </div>

            <p className="mt-2 text-xs text-muted">
              {rating} out of 5 stars
            </p>
          </div>

          <div>
            <label
              htmlFor="review-title"
              className="mb-2 block text-sm font-medium"
            >
              Review Title (Optional)
            </label>

            <input
              id="review-title"
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Give your review a title"
              className="w-full rounded-xl border border-border px-4 py-3 text-sm outline-none transition focus:border-black"
            />
          </div>

          <div>
            <label
              htmlFor="review-comment"
              className="mb-2 block text-sm font-medium"
            >
              Your Review
            </label>

            <textarea
              id="review-comment"
              required
              minLength={5}
              maxLength={2000}
              rows={5}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Tell us what you liked or disliked..."
              className="w-full resize-y rounded-xl border border-border px-4 py-3 text-sm outline-none transition focus:border-black"
            />

            <p className="mt-1 text-right text-xs text-muted">
              {comment.length}/2000
            </p>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm leading-6 text-green-800">
              <ShieldCheck
                size={18}
                className="mb-1 inline mr-2"
              />
              {success}
            </div>
          )}

          {/* Optional Photo Upload or URL */}
          <div className="space-y-3">
            <label className="flex items-center gap-1.5 text-sm font-medium">
              <Camera size={15} className="text-[#9a8060]" />
              Add a photo <span className="font-normal text-muted">(optional)</span>
            </label>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-[#dfd8cc] bg-[#faf8f4] px-5 text-xs font-semibold text-[#171717] transition hover:border-[#9a8060] hover:bg-[#f4efe7]">
                {uploadingPhoto ? (
                  <>
                    <LoaderCircle size={15} className="animate-spin text-[#9a8060]" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload size={15} className="text-[#9a8060]" />
                    Upload Photo
                  </>
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoUpload}
                  disabled={uploadingPhoto || submitting}
                  className="hidden"
                />
              </label>

              <span className="text-xs text-muted">
                JPG, PNG or WebP (max 5 MB)
              </span>
            </div>

            {imageUrl && (
              <div className="relative inline-block">
                <img
                  src={
                    imageUrl.startsWith("/") && process.env.NEXT_PUBLIC_API_URL
                      ? `${process.env.NEXT_PUBLIC_API_URL}${imageUrl}`
                      : imageUrl
                  }
                  alt="Review preview"
                  className="h-24 w-24 rounded-2xl border border-[#e7e1d7] object-cover shadow-sm"
                />
                <button
                  type="button"
                  onClick={() => setImageUrl("")}
                  aria-label="Remove uploaded photo"
                  className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#171717] text-white shadow transition hover:bg-red-600"
                >
                  <X size={13} />
                </button>
              </div>
            )}

            <input
              type="text"
              inputMode="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Or paste an image link (https://...)"
              className="h-12 w-full rounded-xl border border-border bg-white px-4 text-sm outline-none transition focus:border-black"
            />
          </div>

          {/* Optional Fit Poll */}
          <div>
            <p className="mb-2.5 text-sm font-medium">
              How did it fit? <span className="font-normal text-muted">(optional)</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {[
                { key: "RUNS_SMALL", label: "Runs Small" },
                { key: "TRUE_TO_SIZE", label: "True to Size" },
                { key: "RUNS_LARGE", label: "Runs Large" },
              ].map((option) => {
                const active = fitFeedback === option.key;
                return (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() =>
                      setFitFeedback((prev) => (prev === option.key ? "" : option.key))
                    }
                    className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
                      active
                        ? "border-[#171717] bg-[#171717] text-white"
                        : "border-border bg-white text-foreground hover:border-[#9a8060]"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-black px-7 py-4 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {submitting ? (
              <>
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                />
                Submitting...
              </>
            ) : (
              <>
                <Send size={16} />
                Submit Review
              </>
            )}
          </button>

          <p className="text-xs text-muted">
            Reviews are published only after admin approval.
            You must have a delivered purchase to submit a review.
          </p>
        </form>
      </div>

      {/* Customer Style Gallery */}
      {reviews.some((r) => r.imageUrl) && (
        <div className="mt-12 rounded-3xl border border-[#e7e1d7] bg-[#faf8f4] p-6">
          <div className="mb-4 flex items-center gap-2">
            <Camera size={17} className="text-[#9a8060]" />
            <h3 className="text-base font-semibold text-[#171717]">
              Customer Style Gallery
            </h3>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {reviews
              .filter((r) => r.imageUrl)
              .map((r) => (
                <button
                  key={`gallery-${r.id}`}
                  type="button"
                  onClick={() => setLightboxUrl(r.imageUrl || null)}
                  className="group relative h-28 w-24 shrink-0 overflow-hidden rounded-2xl border border-[#e7e1d7] bg-white shadow-sm"
                >
                  <img
                    src={r.imageUrl || ""}
                    alt={`Photo by ${r.customerName}`}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </button>
              ))}
          </div>
        </div>
      )}

      {/* Approved Reviews */}
      <div className="mt-12">
        <h3 className="mb-6 text-xl font-semibold">
          Customer Reviews ({summary?.totalReviews || 0})
        </h3>

        {loading ? (
          <div className="flex items-center gap-2 py-8 text-sm text-muted">
            <LoaderCircle size={18} className="animate-spin" />
            Loading reviews...
          </div>
        ) : reviews.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border py-12 text-center">
            <MessageSquare
              size={30}
              className="mx-auto text-muted"
            />

            <p className="mt-3 font-medium">
              No reviews yet
            </p>

            <p className="mt-1 text-sm text-muted">
              Be the first to share your experience.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {reviews.map((review) => (
              <article
                key={review.id}
                className="rounded-2xl border border-border bg-white p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h4 className="font-semibold">
                      {review.customerName}
                    </h4>

                    <p className="mt-1 text-xs text-muted">
                      {new Date(
                        review.createdAt
                      ).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </p>
                  </div>

                  {review.verifiedPurchase && (
                    <span className="flex items-center gap-1 rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
                      <ShieldCheck size={14} />
                      Verified Purchase
                    </span>
                  )}
                  {review.fitFeedback && (
                    <span className="rounded-full bg-[#f4efe7] px-3 py-1 text-xs font-medium text-[#6f5838]">
                      Fit:{" "}
                      {review.fitFeedback === "RUNS_SMALL"
                        ? "Runs Small"
                        : review.fitFeedback === "RUNS_LARGE"
                        ? "Runs Large"
                        : "True to Size"}
                    </span>
                  )}
                </div>

                <div className="mt-4 flex gap-1 text-amber-400">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      size={16}
                      fill={
                        star <= review.rating
                          ? "currentColor"
                          : "none"
                      }
                    />
                  ))}
                </div>

                {review.title && (
                  <h5 className="mt-3 font-semibold">
                    {review.title}
                  </h5>
                )}

                <p className="mt-2 text-sm leading-7 text-muted">
                  {review.comment}
                </p>

                {review.imageUrl && (
                  <button
                    type="button"
                    onClick={() => setLightboxUrl(review.imageUrl || null)}
                    className="mt-4 block overflow-hidden rounded-2xl border border-border"
                  >
                    <img
                      src={review.imageUrl}
                      alt={`Review photo by ${review.customerName}`}
                      className="h-36 w-28 object-cover transition hover:scale-105"
                    />
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </div>

      {lightboxUrl && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setLightboxUrl(null)}
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            aria-label="Close image preview"
            className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <X size={20} />
          </button>
          <img
            src={lightboxUrl}
            alt="Customer review photo"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-full rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}
    </section>
  );
}
