"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, HelpCircle, LoaderCircle, Send } from "lucide-react";

const API_BASE_URL = `${
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081"
}/api`;

type QuestionItem = {
  id: number;
  askerName: string;
  question: string;
  answer: string | null;
  answeredAt: string | null;
  createdAt: string;
};

export default function ProductQaSection({ productId }: { productId: number }) {
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [askerName, setAskerName] = useState("");
  const [askerEmail, setAskerEmail] = useState("");
  const [question, setQuestion] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`${API_BASE_URL}/questions/product/${productId}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!cancelled && Array.isArray(data)) {
          setQuestions(data as QuestionItem[]);
        }
      })
      .catch(() => {
        if (!cancelled) setQuestions([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [productId]);

  const handleAsk = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!askerName.trim() || question.trim().length < 6) {
      setError("Please enter your name and a question (at least 6 characters).");
      return;
    }

    try {
      setSubmitting(true);
      const csrfRes = await fetch(`${API_BASE_URL}/auth/csrf`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      if (!csrfRes.ok) throw new Error("Unable to initialize security.");
      const cookie = document.cookie
        .split(";")
        .find((c) => c.trim().startsWith("XSRF-TOKEN="));
      const csrfHeaders: Record<string, string> = cookie
        ? {
            "X-XSRF-TOKEN": decodeURIComponent(
              cookie.split("=").slice(1).join("=").trim()
            ),
          }
        : {};

      const res = await fetch(`${API_BASE_URL}/questions`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", ...csrfHeaders },
        body: JSON.stringify({
          productId,
          askerName: askerName.trim(),
          askerEmail: askerEmail.trim() || null,
          question: question.trim(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || "Unable to submit your question.");
      }

      setSuccess(
        data?.message || "Question submitted! Our team will answer it shortly."
      );
      setAskerName("");
      setAskerEmail("");
      setQuestion("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to submit your question."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mt-16 border-t border-border pt-12">
      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f4efe7] text-[#9a8060]">
          <HelpCircle size={20} />
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9a8060]">
            Ask About Fit & Fabric
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-[#171717]">
            Questions & Answers ({questions.length})
          </h2>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.2fr_.8fr]">
        {/* Published Q&A List */}
        <div className="space-y-4">
          {loading ? (
            <div className="flex items-center gap-2 py-8 text-sm text-muted">
              <LoaderCircle size={18} className="animate-spin" /> Loading questions...
            </div>
          ) : questions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-white p-8 text-center">
              <p className="text-sm font-medium text-[#171717]">
                No questions answered yet
              </p>
              <p className="mt-1 text-xs text-muted">
                Have a doubt about sizing, material, or wash care? Ask us!
              </p>
            </div>
          ) : (
            questions.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-[#e7e1d7] bg-white p-5 shadow-sm"
              >
                <p className="text-sm font-semibold text-[#171717]">
                  Q: {item.question}
                </p>
                <p className="mt-1 text-[11px] text-muted">
                  Asked by {item.askerName}
                </p>
                {item.answer && (
                  <div className="mt-3 rounded-xl border border-[#eee7dc] bg-[#faf8f4] p-3.5 text-sm leading-6 text-neutral-700">
                    <span className="font-semibold text-[#6f5838]">A: </span>
                    {item.answer}
                  </div>
                )}
              </article>
            ))
          )}
        </div>

        {/* Ask Form */}
        <form
          onSubmit={handleAsk}
          className="h-fit space-y-4 rounded-3xl border border-[#e7e1d7] bg-white p-6 shadow-sm"
        >
          <h3 className="text-base font-bold text-[#171717]">Ask a Question</h3>
          <div>
            <label className="mb-1.5 block text-xs font-semibold">Your Name *</label>
            <input
              type="text"
              required
              maxLength={100}
              value={askerName}
              onChange={(e) => setAskerName(e.target.value)}
              placeholder="e.g. Riya Sharma"
              className="h-11 w-full rounded-xl border border-border px-3.5 text-sm outline-none focus:border-[#9a8060]"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold">
              Email <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              type="email"
              maxLength={255}
              value={askerEmail}
              onChange={(e) => setAskerEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-11 w-full rounded-xl border border-border px-3.5 text-sm outline-none focus:border-[#9a8060]"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold">
              Your Question *
            </label>
            <textarea
              rows={3}
              required
              minLength={6}
              maxLength={600}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Does this run true to size? Is the fabric breathable?"
              className="w-full rounded-xl border border-border p-3 text-sm outline-none focus:border-[#9a8060]"
            />
          </div>

          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}
          {success && (
            <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              <CheckCircle2 size={14} className="shrink-0" /> {success}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#171717] px-5 text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-[#2c2a27] disabled:opacity-60"
          >
            {submitting ? (
              <LoaderCircle size={15} className="animate-spin" />
            ) : (
              <Send size={14} />
            )}
            {submitting ? "Sending..." : "Post Question"}
          </button>
        </form>
      </div>
    </section>
  );
}
