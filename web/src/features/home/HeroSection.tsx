"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles, MoveUpRight } from "lucide-react";

import MagneticWrap from "@/components/common/MagneticWrap";

type StorefrontBanner = {
  id: number;
  eyebrow?: string | null;
  title: string;
  highlightWord?: string | null;
  subtitle?: string | null;
  imageUrl: string;
  ctaLabel?: string | null;
  ctaHref?: string | null;
  secondaryCtaLabel?: string | null;
  secondaryCtaHref?: string | null;
};

const DEFAULT_BANNER: StorefrontBanner = {
  id: 0,
  eyebrow: "The new season edit",
  title: "Made for your",
  highlightWord: "everyday.",
  subtitle:
    "Find the pieces that feel like you. Explore thoughtfully curated clothing for men, women, boys, girls, and little ones — all in one place.",
  imageUrl:
    "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=900&q=85",
  ctaLabel: "Shop new season",
  ctaHref: "/mens-wear",
  secondaryCtaLabel: "View collection",
  secondaryCtaHref: "/shop",
};

function resolveBannerImage(url: string): string {
  if (url.startsWith("/") && process.env.NEXT_PUBLIC_API_URL) {
    return `${process.env.NEXT_PUBLIC_API_URL}${url}`;
  }
  return url;
}

export default function HeroSection() {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [banners, setBanners] = useState<StorefrontBanner[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const apiBase = `${
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081"
    }/api`;

    fetch(`${apiBase}/banners?placement=HERO`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : []))
      .then((data: unknown) => {
        if (!cancelled && Array.isArray(data) && data.length > 0) {
          setBanners(data as StorefrontBanner[]);
          setActiveIndex(0);
        }
      })
      .catch(() => {
        // Keep default luxury static hero gracefully
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % banners.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [banners.length]);

  useEffect(() => {
    const canParallax = window.matchMedia(
      "(min-width: 1024px) and (hover: hover)"
    ).matches;
    if (!canParallax) return;

    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        if (!frameRef.current) return;
        const y = Math.min(window.scrollY, 700) * 0.08;
        frameRef.current.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const current = banners[activeIndex] || DEFAULT_BANNER;

  return (
    <section className="banner-sheen relative isolate overflow-hidden bg-[#f0ece5]">
      <div className="pointer-events-none absolute -left-36 top-16 h-80 w-80 rounded-full border border-[#c6a77a]/30" />
      <div className="pointer-events-none absolute -left-20 top-32 h-64 w-64 rounded-full border border-[#c6a77a]/25" />

      <div className="relative z-10 mx-auto grid min-h-0 max-w-7xl items-center gap-6 px-4 py-8 sm:min-h-[640px] sm:gap-10 sm:px-8 sm:py-14 lg:grid-cols-[1.02fr_.98fr] lg:gap-6 lg:px-10 lg:py-16">
        {/* Left Editorial Copy */}
        <div className="relative z-10 max-w-2xl py-2 lg:py-10">
          {current.eyebrow && (
            <div className="animate-fade-up mb-4 inline-flex items-center gap-2 rounded-full border border-[#b49a75]/35 bg-white/75 px-3.5 py-1.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#6f604e] shadow-sm backdrop-blur sm:mb-7 sm:px-4 sm:py-2 sm:text-[10px] sm:tracking-[0.22em]">
              <Sparkles size={12} className="text-[#b69362]" /> {current.eyebrow}
            </div>
          )}

          <p className="animate-fade-up delay-75 mb-2.5 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#927b5d] sm:mb-4 sm:text-[11px] sm:tracking-[0.32em]">
            ELYVANTRE · STYLE, YOUR WAY
          </p>

          <h1 className="animate-fade-up delay-150 max-w-xl text-[2.45rem] font-medium leading-[1.02] tracking-[-0.055em] text-[#1b1a18] sm:text-7xl sm:leading-[.98] sm:tracking-[-0.07em] lg:text-[5.5rem]">
            {current.title}{" "}
            {current.highlightWord && (
              <span className="text-gold-shimmer font-serif font-normal italic tracking-[-0.02em]">
                {current.highlightWord}
              </span>
            )}
          </h1>

          {current.subtitle && (
            <p className="animate-fade-up delay-225 mt-4 max-w-md text-[13px] leading-6 text-[#625d55] sm:mt-7 sm:text-base sm:leading-7">
              {current.subtitle}
            </p>
          )}

          <div className="animate-fade-up delay-300 mt-6 flex flex-wrap items-center gap-2.5 sm:mt-9 sm:gap-3">
            {current.ctaLabel && (
              <MagneticWrap>
                <Link
                  href={current.ctaHref || "/shop"}
                  className="btn-gloss-auto group inline-flex items-center gap-3 rounded-full bg-[#1c1b19] px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-white shadow-xl shadow-black/15 transition duration-300 hover:-translate-y-0.5 hover:bg-[#39342d] sm:gap-4 sm:px-7 sm:py-4 sm:text-xs"
                >
                  {current.ctaLabel}
                  <ArrowRight
                    size={15}
                    className="transition-transform duration-300 group-hover:translate-x-1"
                  />
                </Link>
              </MagneticWrap>
            )}
            {current.secondaryCtaLabel && (
              <Link
                href={current.secondaryCtaHref || "/shop"}
                className="btn-gloss inline-flex items-center gap-1.5 rounded-full border border-[#8c806f]/35 bg-white/60 px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#292722] backdrop-blur transition duration-300 hover:-translate-y-0.5 hover:bg-white sm:gap-2 sm:px-6 sm:py-4 sm:text-xs"
              >
                {current.secondaryCtaLabel} <MoveUpRight size={14} />
              </Link>
            )}
          </div>

          {banners.length > 1 && (
            <div className="mt-5 flex items-center gap-2" aria-label="Banner slides">
              {banners.map((b, idx) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Show banner ${idx + 1}`}
                  className={`h-2 rounded-full transition-all ${
                    idx === activeIndex
                      ? "w-7 bg-[#171717]"
                      : "w-2 bg-[#b49a75]/50 hover:bg-[#9a8060]"
                  }`}
                />
              ))}
            </div>
          )}

          <div className="animate-fade-up delay-300 mt-7 flex flex-wrap gap-x-5 gap-y-2 border-t border-[#a99a86]/30 pt-4 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#777064] sm:mt-12 sm:gap-x-8 sm:gap-y-3 sm:pt-5 sm:text-[10px] sm:tracking-[0.16em]">
            <span>Free delivery over ₹999</span>
            <span>For every generation</span>
            <span>Easy returns</span>
          </div>
        </div>

        {/* Right Editorial Fashion Frame */}
        <div
          ref={frameRef}
          className="animate-fade-in delay-150 relative mx-auto flex min-h-[300px] w-full max-w-[560px] items-center justify-center sm:min-h-[530px] lg:min-h-[580px]"
        >
          <div className="absolute right-[8%] top-[7%] h-24 w-24 rounded-full bg-[#d8c7ad]/50 blur-xl sm:h-44 sm:w-44 sm:blur-2xl" />
          <div className="absolute bottom-[7%] left-[4%] h-28 w-28 rounded-full bg-[#c6b9a7]/30 blur-xl sm:h-40 sm:w-40 sm:blur-3xl" />

          <div className="card-sheen group relative h-[285px] w-[min(80%,290px)] overflow-hidden rounded-t-[48%] rounded-b-[1.75rem] border-[5px] border-white/80 bg-[linear-gradient(150deg,#d9d0c3_0%,#b6a592_48%,#8f8174_100%)] shadow-[0_20px_50px_rgba(73,59,43,.18)] sm:h-[490px] sm:w-[375px] sm:rounded-b-[2rem] sm:border-[8px] sm:shadow-[0_35px_80px_rgba(73,59,43,.22)]">
            <img
              src={resolveBannerImage(current.imageUrl)}
              alt="ELYVANTRE everyday clothing collection"
              className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-105"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1f1b17]/75 via-[#1f1b17]/10 to-transparent" />
            <div className="absolute bottom-[7%] left-[8%] right-[8%] border-t border-white/40 pt-4 text-white">
              <p className="text-[9px] font-semibold uppercase tracking-[.3em] text-white/80">
                The everyday collection
              </p>
              <p className="mt-1 font-serif text-3xl italic tracking-tight sm:text-4xl">
                A little more you.
              </p>
            </div>
          </div>

          <div className="animate-float-slow absolute right-1 top-[8%] rounded-2xl border border-white/80 bg-white/92 px-3 py-2.5 shadow-lg shadow-black/8 backdrop-blur-md sm:right-2 sm:top-[14%] sm:px-4 sm:py-3.5 sm:shadow-xl">
            <p className="text-[8px] font-semibold uppercase tracking-[.2em] text-[#8c795e] sm:text-[9px] sm:tracking-[.22em]">
              Style note
            </p>
            <p className="mt-0.5 font-serif text-base italic text-[#28241f] sm:text-xl">
              Wear it your way
            </p>
          </div>

          <Link
            href="/womens-wear"
            className="btn-gloss group absolute bottom-[4%] left-1 flex items-center gap-1.5 rounded-full border border-[#a18c70]/35 bg-[#f7f3ec]/95 px-3.5 py-2 text-[9px] font-semibold uppercase tracking-[.14em] text-[#645744] shadow-lg backdrop-blur transition hover:-translate-y-0.5 hover:bg-white sm:bottom-[7%] sm:left-2 sm:gap-2 sm:px-4 sm:py-2.5 sm:text-[10px] sm:tracking-[.18em]"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#c6a77a]" />
            5 Collections · Explore
            <ArrowRight
              size={12}
              className="transition-transform group-hover:translate-x-0.5"
            />
          </Link>

          <div className="pointer-events-none absolute right-[5%] top-[2%] h-16 w-16 rounded-full border border-[#a58e6e]/35" />
        </div>
      </div>
    </section>
  );
}
