import Link from "next/link";
import { ArrowUpRight, Baby, Flower2, Shirt, Sparkles, UserRound } from "lucide-react";

import ScrollReveal from "@/components/common/ScrollReveal";
import SpotlightCard from "@/components/common/SpotlightCard";

const categories = [
  { name: "Men’s Wear", href: "/mens-wear", description: "Everyday essentials and modern classics", number: "01", tone: "from-[#ded5c8] to-[#b9aa98]", span: "col-span-1 lg:col-span-3", mobileHeight: "min-h-[152px]", icon: UserRound },
  { name: "Women’s Wear", href: "/womens-wear", description: "Expressive pieces for every moment", number: "02", tone: "from-[#eadbd6] to-[#c7a9a0]", span: "col-span-1 lg:col-span-3", mobileHeight: "min-h-[152px]", icon: Flower2 },
  { name: "Boys Wear", href: "/boys-wear", description: "Comfort made for big little days", number: "03", tone: "from-[#dce3dc] to-[#aebcaf]", span: "col-span-1 lg:col-span-2", mobileHeight: "min-h-[144px]", icon: Shirt },
  { name: "Girls Wear", href: "/girls-wear", description: "Playful looks with their own charm", number: "04", tone: "from-[#e9dfd0] to-[#cbb99e]", span: "col-span-1 lg:col-span-2", mobileHeight: "min-h-[144px]", icon: Sparkles },
  { name: "Baby Wear", href: "/baby-wear", description: "Soft-feeling styles for tiny moments", number: "05", tone: "from-[#dce3e8] to-[#aebdc8]", span: "col-span-2 lg:col-span-2", mobileHeight: "min-h-[112px]", icon: Baby },
];

export default function CategorySection() {
  return (
    <section className="bg-[#faf9f7] px-4 py-12 sm:px-8 sm:py-20 lg:px-10 lg:py-28">
      <div className="mx-auto max-w-7xl">
        <ScrollReveal>
          <div className="mb-6 flex flex-col justify-between gap-3 sm:mb-10 sm:flex-row sm:items-end sm:gap-5 lg:mb-12">
            <div>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#9a8060] sm:mb-3">
                Find your fit
              </p>
              <h2 className="text-[1.9rem] font-medium leading-[1.08] tracking-[-0.05em] text-[#201e1b] sm:text-4xl sm:tracking-[-0.055em] lg:text-5xl">
                A collection for{" "}
                <span className="text-gold-shimmer font-serif font-normal italic tracking-tight">
                  everyone.
                </span>
              </h2>
            </div>
            <p className="max-w-sm text-xs leading-5 text-[#777168] sm:text-sm sm:leading-6">
              Explore the ELYVANTRE wardrobe, thoughtfully arranged for every age and every kind of day.
            </p>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-6">
          {categories.map(({ name, href, description, number, tone, span, mobileHeight, icon: Icon }, idx) => (
            <ScrollReveal key={name} delayMs={idx * 70} className={span}>
              <SpotlightCard
                spotlightColor="rgba(255, 255, 255, 0.38)"
                className="h-full rounded-2xl shadow-sm transition-shadow duration-500 hover:shadow-2xl hover:shadow-black/10 sm:rounded-[1.6rem]"
              >
                <Link
                  href={href}
                  className={`card-sheen group relative block h-full ${mobileHeight} overflow-hidden rounded-2xl bg-gradient-to-br ${tone} p-4 sm:min-h-[300px] sm:rounded-[1.6rem] sm:p-6`}
                >
                  <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full border border-white/35 transition duration-700 group-hover:scale-125 sm:-right-10 sm:-top-10 sm:h-44 sm:w-44" />
                  <div className="absolute -right-3 top-12 h-20 w-20 rounded-full border-[12px] border-white/15 transition duration-700 group-hover:rotate-12 sm:top-16 sm:h-32 sm:w-32 sm:border-[18px]" />
                  <div className="relative z-10 flex h-full flex-col justify-between gap-4 sm:min-h-[250px] sm:gap-0">
                    <div className="flex items-start justify-between">
                      <span className="text-[9px] font-semibold tracking-[.18em] text-black/45 sm:text-[10px] sm:tracking-[.2em]">
                        <span className="hidden sm:inline">COLLECTION </span>
                        {number}
                      </span>
                      <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/45 bg-white/40 text-black/75 backdrop-blur transition duration-300 group-hover:rotate-12 group-hover:bg-white/80 sm:h-10 sm:w-10">
                        <Icon className="h-4 w-4 sm:h-[19px] sm:w-[19px]" strokeWidth={1.6} />
                      </span>
                    </div>
                    <div>
                      <p className="mb-1.5 line-clamp-2 max-w-[220px] text-[11px] leading-4 text-black/60 sm:mb-2 sm:line-clamp-none sm:text-xs sm:leading-5">
                        {description}
                      </p>
                      <div className="flex items-end justify-between gap-1.5 sm:gap-2">
                        <h3 className="text-[1.15rem] font-medium leading-tight tracking-[-0.04em] text-[#24211d] sm:text-3xl sm:tracking-[-0.05em]">
                          {name}
                        </h3>
                        <ArrowUpRight
                          className="mb-0.5 h-4 w-4 shrink-0 text-black/65 transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 sm:mb-1 sm:h-[21px] sm:w-[21px]"
                        />
                      </div>
                    </div>
                  </div>
                </Link>
              </SpotlightCard>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
