import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Heart, Shirt, Sparkles } from "lucide-react";

import BrandLogo from "@/components/brand/BrandLogo";
import ScrollReveal from "@/components/common/ScrollReveal";
import SpotlightCard from "@/components/common/SpotlightCard";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about ELYVANTRE, a fashion destination for men, women, boys, girls and little ones.",
};

const collections = [
  { label: "Men’s Wear", href: "/mens-wear" },
  { label: "Women’s Wear", href: "/womens-wear" },
  { label: "Boys Wear", href: "/boys-wear" },
  { label: "Girls Wear", href: "/girls-wear" },
  { label: "Baby Wear", href: "/baby-wear" },
];

export default function AboutPage() {
  return (
    <main className="bg-background">
      {/* Glossy Editorial Hero */}
      <section className="banner-sheen relative overflow-hidden border-b border-[#e5dfd5] bg-gradient-to-br from-[#f0ece5] via-[#e7dfd2] to-[#d6c9b5] px-5 py-16 sm:px-8 sm:py-24 lg:px-10">
        <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full border border-white/35" />
        <div className="relative z-10 mx-auto max-w-7xl">
          <p className="animate-fade-up text-[10px] font-semibold uppercase tracking-[0.28em] text-[#7c6648]">
            The story behind the style
          </p>
          <h1 className="animate-fade-up delay-75 mt-5 max-w-3xl text-4xl font-medium leading-[1.02] tracking-[-0.055em] text-[#1c1b19] sm:text-6xl">
            Everyday fashion.
            <br />
            <span className="text-gold-shimmer font-serif font-normal italic">
              A style of your own.
            </span>
          </h1>
          <p className="animate-fade-up delay-150 mt-6 max-w-2xl text-sm leading-7 text-[#5e564b] sm:text-base">
            ELYVANTRE is a clothing destination created to make exploring
            everyday style effortless. Discover curated collections for the
            whole family — from daily essentials to looks for special moments.
          </p>
          <div className="animate-fade-up delay-225 mt-8 flex flex-wrap gap-3">
            <Link
              href="/mens-wear"
              className="btn-gloss-auto inline-flex items-center gap-2.5 rounded-full bg-[#171717] px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#f3e6cc] shadow-lg transition hover:-translate-y-0.5 hover:bg-[#2d2720]"
            >
              Explore Collections <ArrowRight size={15} />
            </Link>
            <Link
              href="/shop"
              className="btn-gloss inline-flex items-center gap-2 rounded-full border border-[#8c806f]/35 bg-white/60 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#201e1b] backdrop-blur transition hover:bg-white"
            >
              Shop All
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[.8fr_1.2fr] lg:px-10 lg:py-24">
        <ScrollReveal>
          <BrandLogo />
          <p className="mt-6 text-sm leading-7 text-muted">
            Style should feel personal, comfortable, and easy to discover. That
            simple philosophy shapes every ELYVANTRE collection — from fabrics
            to fit.
          </p>
        </ScrollReveal>

        <div className="grid gap-5 sm:grid-cols-2">
          <ScrollReveal delayMs={0}>
            <SpotlightCard
              spotlightColor="rgba(198, 167, 122, 0.16)"
              className="h-full rounded-3xl border border-[#e7e1d7] bg-white p-7 shadow-sm"
            >
              <div className="relative z-10">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f4efe7] text-[#9a8060]">
                  <Shirt size={21} />
                </div>
                <h2 className="mt-5 text-xl font-semibold tracking-tight text-[#171717]">
                  Clothing-led collections
                </h2>
                <p className="mt-2 text-sm leading-6 text-muted">
                  A focused destination to browse dedicated wardrobes across
                  every age and everyday occasion.
                </p>
              </div>
            </SpotlightCard>
          </ScrollReveal>

          <ScrollReveal delayMs={80}>
            <SpotlightCard
              spotlightColor="rgba(198, 167, 122, 0.16)"
              className="h-full rounded-3xl border border-[#e7e1d7] bg-white p-7 shadow-sm"
            >
              <div className="relative z-10">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f5eeeb] text-[#9a5c5c]">
                  <Heart size={21} />
                </div>
                <h2 className="mt-5 text-xl font-semibold tracking-tight text-[#171717]">
                  Made to feel yours
                </h2>
                <p className="mt-2 text-sm leading-6 text-muted">
                  Find pieces that fit your preferences, your plans, and your
                  personal sense of style.
                </p>
              </div>
            </SpotlightCard>
          </ScrollReveal>
        </div>
      </section>

      {/* Direct Links to All 5 Dedicated Collection Pages */}
      <section className="banner-sheen relative overflow-hidden bg-[#171717] px-5 py-16 text-white sm:px-8 lg:px-10 lg:py-20">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full border border-[#c6a77a]/25" />
        <div className="relative z-10 mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#d2b991]">
                Find your fit
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
                Shop every{" "}
                <span className="text-gold-shimmer-dark font-serif font-normal italic">
                  collection.
                </span>
              </h2>
            </div>
            <Sparkles className="text-[#c6a77a]" size={26} />
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            {collections.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="btn-gloss rounded-full border border-white/20 bg-white/[0.06] px-5 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-white/90 backdrop-blur transition hover:border-[#c6a77a] hover:bg-[#e9dfd0] hover:text-[#171717]"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
