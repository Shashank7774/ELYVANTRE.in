"use client";

import { useEffect, useState } from "react";

const LETTERS = ["E", "L", "Y", "V", "A", "N", "T", "R", "E"];
const STORAGE_KEY = "elyvantre-splash-seen";

export default function BrandSplashLoader() {
  const [phase, setPhase] = useState<"idle" | "playing" | "leaving" | "done">("idle");
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(STORAGE_KEY) === "1") {
        setPhase("done");
        return;
      }
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        window.sessionStorage.setItem(STORAGE_KEY, "1");
        setPhase("done");
        return;
      }
    } catch {
      // Proceed with intro if storage is unavailable
    }

    setPhase("playing");
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const startTime = performance.now();
    const duration = 1650;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const ratio = Math.min(1, elapsed / duration);
      // Smooth ease-out progress feel
      const eased = 1 - Math.pow(1 - ratio, 2.2);
      setProgress(Math.round(eased * 100));

      if (ratio < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    const exitTimer = window.setTimeout(() => {
      setPhase("leaving");
      document.body.style.overflow = prevOverflow;
      try {
        window.sessionStorage.setItem(STORAGE_KEY, "1");
      } catch {
        // Ignore storage restrictions
      }
    }, 1820);

    const doneTimer = window.setTimeout(() => {
      setPhase("done");
    }, 2600);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  if (phase === "done" || phase === "idle") return null;

  return (
    <div
      aria-label="Loading ELYVANTRE"
      className={`fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#141312] px-6 text-white ${
        phase === "leaving" ? "animate-curtain-lift pointer-events-none" : ""
      }`}
    >
      {/* Subtle Ambient Gold Radial Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,rgba(198,167,122,0.16),transparent_56%)]"
      />

      {/* Center Luxury Brand Stage */}
      <div className="relative z-10 flex w-full max-w-md flex-col items-center text-center">
        {/* Monogram Crest */}
        <div className="relative mb-7 flex h-16 w-16 items-center justify-center sm:h-20 sm:w-20">
          <span
            aria-hidden="true"
            className="animate-pulse-ring absolute inset-0 rounded-2xl border border-[#c6a77a]/45"
          />
          <div className="flex h-full w-full items-center justify-center rounded-2xl border border-[#c6a77a]/60 bg-[#1d1a16] shadow-[0_12px_40px_rgba(198,167,122,0.18)]">
            <span className="font-serif text-3xl font-semibold italic text-[#f3e6cc] sm:text-4xl">
              E
            </span>
          </div>
        </div>

        {/* Staggered Letter-by-Letter Brand Name */}
        <h1
          aria-label="ELYVANTRE"
          className="flex items-center justify-center pl-[0.26em] text-[1.65rem] font-medium tracking-[0.26em] text-[#f7f2e8] sm:text-4xl"
        >
          {LETTERS.map((letter, idx) => (
            <span
              key={`${letter}-${idx}`}
              className="animate-letter-rise inline-block"
              style={{ animationDelay: `${120 + idx * 70}ms` }}
            >
              {letter}
            </span>
          ))}
        </h1>

        {/* Expanding Champagne-Gold Hairline Divider */}
        <div
          aria-hidden="true"
          className="animate-hairline-expand mt-5 h-px w-32 bg-gradient-to-r from-transparent via-[#c6a77a] to-transparent sm:w-44"
          style={{ animationDelay: "360ms" }}
        />

        {/* Editorial Italic Tagline */}
        <p
          className="animate-fade-up mt-3.5 font-serif text-lg italic tracking-wide text-[#d8c19b] sm:text-xl"
          style={{ animationDelay: "520ms" }}
        >
          Style, Your Way
        </p>

        {/* Sleek Gold Progress Bar + Percentage */}
        <div className="mt-10 w-52 sm:w-64">
          <div className="h-[2px] w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="progress-gloss h-full rounded-full bg-gradient-to-r from-[#9a8060] via-[#f5e6c8] to-[#c6a77a] transition-[width] duration-100 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-2.5 flex items-center justify-between text-[10px] font-medium uppercase tracking-[0.22em] text-white/45">
            <span>Curating</span>
            <span className="font-mono text-[#e0c69a]">{progress}%</span>
          </div>
        </div>
      </div>

      {/* Bottom Fine Signature */}
      <p className="absolute bottom-8 text-[10px] uppercase tracking-[0.3em] text-white/30">
        New Season Collection
      </p>
    </div>
  );
}
