import Link from "next/link";
import type { Metadata } from "next";
import { ChevronRight } from "lucide-react";

import DealProducts from "@/features/products/DealProducts";

export const metadata: Metadata = {
  title: "Deals & Offers | ELYVANTRE",
  description:
    "Save 20% or more on selected fashion styles across ELYVANTRE.",
};

export default function DealsPage() {
  return (
    <main className="min-h-screen bg-background px-5 py-10 sm:px-8 lg:px-10 lg:py-14">
      <div className="mx-auto max-w-7xl space-y-8">
        <section className="banner-sheen animate-fade-up relative overflow-hidden rounded-[2rem] bg-[#211f1c] px-6 py-10 text-white shadow-xl shadow-black/10 sm:px-10 sm:py-14 lg:px-14">
          <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full border border-[#c6a77a]/25" />
          <div className="pointer-events-none absolute -bottom-24 right-24 h-64 w-64 rounded-full bg-[#c6a77a]/10 blur-3xl" />

          <div className="relative z-10 max-w-2xl">
            <nav
              aria-label="Breadcrumb"
              className="mb-5 flex items-center gap-1.5 text-xs font-medium text-white/60"
            >
              <Link href="/" className="transition hover:text-white">
                Home
              </Link>
              <ChevronRight size={13} />
              <span className="font-semibold text-white">Deals & Offers</span>
            </nav>

            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#d2b991]">
              Limited time offers
            </p>

            <h1 className="text-4xl font-semibold tracking-[-0.05em] sm:text-5xl">
              Deals &{" "}
              <span className="text-gold-shimmer-dark font-serif font-normal italic">
                Offers.
              </span>
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-6 text-white/70 sm:text-base">
              Save more on styles with 20% or more discount — updated directly
              from our live catalog.
            </p>
          </div>
        </section>

        <DealProducts />
      </div>
    </main>
  );
}
