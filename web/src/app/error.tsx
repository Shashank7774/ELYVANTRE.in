"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("ELYVANTRE route error:", error);
  }, [error]);

  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-background px-5 py-16">
      <div className="w-full max-w-lg rounded-[2rem] border border-[#e7e1d7] bg-white p-8 text-center shadow-xl shadow-black/[0.04] sm:p-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#f4efe7] text-[#9a8060]">
          <AlertTriangle size={24} />
        </div>

        <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9a8060]">
          Something went wrong
        </p>

        <h1 className="mt-2 font-serif text-3xl italic text-[#171717]">
          We hit a momentary snag
        </h1>

        <p className="mt-3 text-sm leading-6 text-muted">
          Please try reloading this view. If the issue persists, return to the
          storefront and continue browsing.
        </p>

        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={reset}
            className="btn-gloss inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#171717] px-6 text-xs font-semibold uppercase tracking-[0.12em] text-white"
          >
            <RotateCcw size={14} /> Try again
          </button>
          <Link
            href="/"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border px-6 text-xs font-semibold uppercase tracking-[0.12em] text-[#171717] transition hover:border-black"
          >
            <Home size={14} /> Home
          </Link>
        </div>
      </div>
    </main>
  );
}
