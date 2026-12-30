import Link from "next/link";
import { ArrowRight, Compass, Sparkles } from "lucide-react";

const TRENDING_COLLECTIONS = [
  { label: "Men's Wear", href: "/mens-wear" },
  { label: "Women's Wear", href: "/womens-wear" },
  { label: "Boys Wear", href: "/boys-wear" },
  { label: "Girls Wear", href: "/girls-wear" },
  { label: "Baby Wear", href: "/baby-wear" },
  { label: "Deals & Offers", href: "/deals" },
];

export default function NotFound() {
  return (
    <main className="min-h-[75vh] bg-background px-5 py-16 sm:px-8">
      <div className="banner-sheen mx-auto max-w-4xl overflow-hidden rounded-[2rem] bg-[#171717] px-6 py-16 text-center text-white shadow-2xl shadow-black/15 sm:px-12 sm:py-20">
        <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-[#c6a77a]/40 bg-[#c6a77a]/10 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#e0c69a]">
          <Sparkles size={13} />
          Page Not Found
        </div>

        <p className="mt-6 font-serif text-7xl font-light italic tracking-tight text-[#e0c69a] sm:text-8xl">
          404
        </p>

        <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
          This piece seems to have moved off the rack
        </h1>

        <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-white/70">
          The page you&apos;re looking for might have been renamed, retired, or
          shifted to a new collection. Explore our curated departments below.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-2.5">
          {TRENDING_COLLECTIONS.map((col) => (
            <Link
              key={col.href}
              href={col.href}
              className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-white/90 transition hover:border-[#c6a77a] hover:bg-[#c6a77a] hover:text-[#171717]"
            >
              {col.label}
            </Link>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="btn-gloss inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-7 text-xs font-semibold uppercase tracking-[0.14em] text-[#171717]"
          >
            Back to home <ArrowRight size={15} />
          </Link>
          <Link
            href="/shop"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/25 px-7 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:border-white"
          >
            <Compass size={15} /> Explore all clothing
          </Link>
        </div>
      </div>
    </main>
  );
}
