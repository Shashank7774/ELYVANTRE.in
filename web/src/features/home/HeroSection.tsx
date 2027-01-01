"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles, MoveUpRight } from "lucide-react";

import MagneticWrap from "@/components/common/MagneticWrap";

export default function HeroSection() {
  const frameRef = useRef<HTMLDivElement | null>(null);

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

  return (
    <section className="banner-sheen relative isolate overflow-hidden bg-[#f0ece5]">
      <div className="pointer-events-none absolute -left-36 top-16 h-80 w-80 rounded-full border border-[#c6a77a]/30" />
      <div className="pointer-events-none absolute -left-20 top-32 h-64 w-64 rounded-full border border-[#c6a77a]/25" />

      <div className="relative z-10 mx-auto grid min-h-[540px] max-w-7xl items-center gap-8 px-4 py-10 sm:min-h-[640px] sm:gap-10 sm:px-8 sm:py-14 lg:grid-cols-[1.02fr_.98fr] lg:gap-6 lg:px-10 lg:py-16">
        {/* Left Editorial Copy (Staggered Entrance) */}
        <div className="relative z-10 max-w-2xl py-4 lg:py-10">
          <div className="animate-fade-up mb-7 inline-flex items-center gap-2 rounded-full border border-[#b49a75]/35 bg-white/75 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#6f604e] shadow-sm backdrop-blur">
            <Sparkles size={13} className="text-[#b69362]" /> The new season edit
          </div>

          <p className="animate-fade-up delay-75 mb-4 text-[11px] font-semibold uppercase tracking-[0.32em] text-[#927b5d]">
            ELYVANTRE · STYLE, YOUR WAY
          </p>

          <h1 className="animate-fade-up delay-150 max-w-xl text-[2.65rem] font-medium leading-[1.02] tracking-[-0.06em] text-[#1b1a18] sm:text-7xl sm:leading-[.98] sm:tracking-[-0.07em] lg:text-[5.5rem]">
            Made for your{" "}
            <span className="text-gold-shimmer font-serif font-normal italic tracking-[-0.02em]">
              everyday.
            </span>
          </h1>

          <p className="animate-fade-up delay-225 mt-7 max-w-md text-sm leading-7 text-[#625d55] sm:text-base">
            Find the pieces that feel like you. Explore thoughtfully curated
            clothing for men, women, boys, girls, and little ones — all in one
            place.
          </p>

          <div className="animate-fade-up delay-300 mt-9 flex flex-wrap items-center gap-3">
            <MagneticWrap>
              <Link
                href="/mens-wear"
                className="btn-gloss-auto group inline-flex items-center gap-4 rounded-full bg-[#1c1b19] px-7 py-4 text-xs font-semibold uppercase tracking-[0.12em] text-white shadow-xl shadow-black/15 transition duration-300 hover:-translate-y-0.5 hover:bg-[#39342d]"
              >
                Shop new season
                <ArrowRight
                  size={16}
                  className="transition-transform duration-300 group-hover:translate-x-1"
                />
              </Link>
            </MagneticWrap>
            <Link
              href="/shop"
              className="btn-gloss inline-flex items-center gap-2 rounded-full border border-[#8c806f]/35 bg-white/60 px-6 py-4 text-xs font-semibold uppercase tracking-[0.1em] text-[#292722] backdrop-blur transition duration-300 hover:-translate-y-0.5 hover:bg-white"
            >
              View collection <MoveUpRight size={15} />
            </Link>
          </div>

          <div className="animate-fade-up delay-300 mt-12 flex flex-wrap gap-x-8 gap-y-3 border-t border-[#a99a86]/30 pt-5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#777064]">
            <span>Free delivery over ₹999</span>
            <span>For every generation</span>
            <span>Easy returns</span>
          </div>
        </div>

        {/* Right Editorial Fashion Frame with Subtle Desktop-Only Parallax */}
        <div
          ref={frameRef}
          className="animate-fade-in delay-150 relative mx-auto flex min-h-[380px] w-full max-w-[560px] items-center justify-center sm:min-h-[530px] lg:min-h-[580px]"
        >
          <div className="absolute right-[8%] top-[7%] h-28 w-28 rounded-full bg-[#d8c7ad]/55 blur-xl sm:h-44 sm:w-44 sm:blur-2xl" />
          <div className="absolute bottom-[7%] left-[4%] h-32 w-32 rounded-full bg-[#c6b9a7]/35 blur-2xl sm:h-40 sm:w-40 sm:blur-3xl" />

          <div className="card-sheen group relative h-[350px] w-[min(86%,340px)] overflow-hidden rounded-t-[48%] rounded-b-[2rem] border-[6px] border-white/80 bg-[linear-gradient(150deg,#d9d0c3_0%,#b6a592_48%,#8f8174_100%)] shadow-[0_25px_60px_rgba(73,59,43,.2)] sm:h-[490px] sm:w-[375px] sm:border-[8px] sm:shadow-[0_35px_80px_rgba(73,59,43,.22)]">
            <img
              src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=900&q=85"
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
