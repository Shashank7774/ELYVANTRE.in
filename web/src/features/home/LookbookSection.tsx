"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

type Hotspot = {
  id: string;
  x: number;
  y: number;
  label: string;
  subtitle: string;
  priceHint: string;
  href: string;
};

type Look = {
  id: string;
  title: string;
  season: string;
  description: string;
  gradient: string;
  href: string;
  hotspots: Hotspot[];
};

const LOOKS: Look[] = [
  {
    id: "refined-tailoring",
    title: "The Modern Tailored Edit",
    season: "Men's Editorial",
    description:
      "Crisp breathable shirts layered with structured outerwear for effortless day-to-evening poise.",
    gradient: "from-[#201e1b] via-[#3d342a] to-[#8a704f]",
    href: "/mens-wear",
    hotspots: [
      {
        id: "m1",
        x: 34,
        y: 36,
        label: "Signature Linen Shirt",
        subtitle: "Breathable everyday tailoring",
        priceHint: "From ₹1,299",
        href: "/mens-wear/shirts",
      },
      {
        id: "m2",
        x: 62,
        y: 62,
        label: "Slim Tapered Trousers",
        subtitle: "Crisp stretch-cotton weave",
        priceHint: "From ₹1,499",
        href: "/mens-wear/trousers",
      },
      {
        id: "m3",
        x: 46,
        y: 22,
        label: "Structured Jacket",
        subtitle: "Layer-ready minimalist cut",
        priceHint: "From ₹2,499",
        href: "/mens-wear/jackets",
      },
    ],
  },
  {
    id: "timeless-grace",
    title: "Effortless Festive Grace",
    season: "Women's Editorial",
    description:
      "Soft drape kurtis, artisanal co-ord sets, and occasion silhouettes designed to move with you.",
    gradient: "from-[#3a2a24] via-[#6e4f3e] to-[#c6a77a]",
    href: "/womens-wear",
    hotspots: [
      {
        id: "w1",
        x: 38,
        y: 34,
        label: "Artisanal Kurti",
        subtitle: "Delicate weave & flattering fit",
        priceHint: "From ₹1,199",
        href: "/womens-wear/kurtis",
      },
      {
        id: "w2",
        x: 65,
        y: 48,
        label: "Statement Dress",
        subtitle: "Fluid silhouette for evenings",
        priceHint: "From ₹1,799",
        href: "/womens-wear/dresses",
      },
      {
        id: "w3",
        x: 30,
        y: 68,
        label: "Co-ord Set",
        subtitle: "Matched polish in one look",
        priceHint: "From ₹1,599",
        href: "/womens-wear/co-ord-sets",
      },
    ],
  },
];

export default function LookbookSection() {
  const [activeLookIdx, setActiveLookIdx] = useState(0);
  const [activeSpotId, setActiveSpotId] = useState(LOOKS[0].hotspots[0].id);

  const look = LOOKS[activeLookIdx];
  const activeSpot =
    look.hotspots.find((h) => h.id === activeSpotId) ?? look.hotspots[0];

  const handleSelectLook = (idx: number) => {
    setActiveLookIdx(idx);
    setActiveSpotId(LOOKS[idx].hotspots[0].id);
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-8 sm:py-16 lg:px-10 lg:py-20">
      <div className="mb-5 flex flex-col justify-between gap-3 sm:mb-8 sm:flex-row sm:items-end sm:gap-4">
        <div>
          <p className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9a8060] sm:text-[11px]">
            <Sparkles size={12} />
            Shop The Look
          </p>
          <h2 className="mt-1.5 font-serif text-[1.8rem] font-normal italic leading-tight tracking-tight text-[#171717] sm:mt-2 sm:text-4xl">
            Curated Editorial Silhouettes
          </h2>
        </div>

        <div className="flex gap-2">
          {LOOKS.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectLook(idx)}
              className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] transition sm:px-4 sm:py-2 sm:text-xs ${
                activeLookIdx === idx
                  ? "bg-[#171717] text-white"
                  : "border border-border bg-white text-neutral-700 hover:border-black"
              }`}
            >
              {item.season.replace(" Editorial", "")}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-12">
        {/* Interactive Hotspot Canvas */}
        <div
          className={`banner-sheen relative flex min-h-0 flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br ${look.gradient} p-5 text-white shadow-xl shadow-black/12 sm:min-h-[380px] sm:rounded-[2rem] sm:p-8 sm:shadow-2xl lg:col-span-8 lg:min-h-[460px]`}
        >
          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border border-white/15" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 h-60 w-60 rounded-full bg-white/5 blur-xl sm:h-72 sm:w-72 sm:blur-2xl" />

          <div className="relative z-10 max-w-md">
            <span className="inline-block rounded-full border border-[#e0c69a]/40 bg-black/25 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#f3e6cc] backdrop-blur">
              {look.season}
            </span>
            <h3 className="mt-3 font-serif text-2xl italic sm:mt-4 sm:text-4xl">
              {look.title}
            </h3>
            <p className="mt-1.5 text-xs leading-5 text-white/80 sm:mt-2.5 sm:text-sm sm:leading-6">
              {look.description}
            </p>
          </div>

          {/* Mobile Hotspot Strip (never overlaps text) */}
          <div className="relative z-10 mt-6 flex flex-wrap gap-2 sm:hidden">
            {look.hotspots.map((spot, idx) => {
              const selected = spot.id === activeSpot.id;
              return (
                <button
                  key={`m-${spot.id}`}
                  type="button"
                  onClick={() => setActiveSpotId(spot.id)}
                  className={`flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                    selected
                      ? "bg-white text-[#171717] shadow-lg"
                      : "bg-black/40 text-white ring-1 ring-white/40 backdrop-blur"
                  }`}
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#c6a77a] text-[10px] font-bold text-[#171717]">
                    {idx + 1}
                  </span>
                  {spot.label}
                </button>
              );
            })}
          </div>

          {/* Desktop/Tablet Clickable Hotspots */}
          {look.hotspots.map((spot, idx) => {
            const selected = spot.id === activeSpot.id;
            return (
              <button
                key={spot.id}
                type="button"
                onClick={() => setActiveSpotId(spot.id)}
                style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                aria-label={`Inspect ${spot.label}`}
                className={`absolute z-20 hidden -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold transition-all sm:flex ${
                  selected
                    ? "scale-105 bg-white text-[#171717] shadow-xl ring-4 ring-[#e0c69a]/50"
                    : "bg-black/45 text-white ring-2 ring-white/50 backdrop-blur hover:scale-105 hover:bg-white hover:text-[#171717]"
                }`}
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#c6a77a] text-[10px] font-bold text-[#171717]">
                  {idx + 1}
                </span>
                <span>{spot.label}</span>
              </button>
            );
          })}

          <div className="relative z-10 mt-4 hidden items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-white/65 sm:flex">
            Tap numbered pins to explore pieces
          </div>
        </div>

        {/* Selected Hotspot Detail Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#e7e1d7] bg-white p-5 shadow-sm sm:rounded-[2rem] sm:p-8 lg:col-span-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9a8060] sm:text-[11px]">
              Featured Piece
            </p>
            <h4 className="mt-2 font-serif text-2xl italic text-[#171717] sm:mt-3 sm:text-3xl">
              {activeSpot.label}
            </h4>
            <p className="mt-1 text-xs text-muted sm:mt-2 sm:text-sm">{activeSpot.subtitle}</p>
            <p className="mt-2.5 text-base font-semibold text-[#171717] sm:mt-4 sm:text-lg">
              {activeSpot.priceHint}
            </p>

            <div className="mt-4 space-y-1.5 border-t border-border pt-4 sm:mt-6 sm:space-y-2 sm:pt-5">
              {look.hotspots.map((spot, idx) => (
                <button
                  key={spot.id}
                  type="button"
                  onClick={() => setActiveSpotId(spot.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs transition ${
                    spot.id === activeSpot.id
                      ? "bg-[#faf6ef] font-semibold text-[#171717] ring-1 ring-[#c6a77a]/50"
                      : "text-neutral-600 hover:bg-secondary/70"
                  }`}
                >
                  <span>
                    {idx + 1}. {spot.label}
                  </span>
                  <span className="text-[#9a8060]">{spot.priceHint}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <Link
              href={activeSpot.href}
              className="btn-gloss inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#171717] px-6 text-xs font-semibold uppercase tracking-[0.12em] text-white"
            >
              Shop this piece <ArrowRight size={14} />
            </Link>
            <Link
              href={look.href}
              className="inline-flex h-11 items-center justify-center rounded-full border border-border text-xs font-semibold uppercase tracking-[0.12em] text-[#171717] transition hover:border-black"
            >
              View full {look.season.replace(" Editorial", "")} edit
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
