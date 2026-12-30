import Link from "next/link";
import { ArrowUpRight, Baby, Flower2, Shirt, Sparkles, UserRound } from "lucide-react";

import ScrollReveal from "@/components/common/ScrollReveal";
import SpotlightCard from "@/components/common/SpotlightCard";

const categories = [
  { name: "Men’s Wear", href: "/mens-wear", description: "Everyday essentials and modern classics", number: "01", tone: "from-[#ded5c8] to-[#b9aa98]", span: "lg:col-span-3", icon: UserRound },
  { name: "Women’s Wear", href: "/womens-wear", description: "Expressive pieces for every moment", number: "02", tone: "from-[#eadbd6] to-[#c7a9a0]", span: "lg:col-span-3", icon: Flower2 },
  { name: "Boys Wear", href: "/boys-wear", description: "Comfort made for big little days", number: "03", tone: "from-[#dce3dc] to-[#aebcaf]", span: "lg:col-span-2", icon: Shirt },
  { name: "Girls Wear", href: "/girls-wear", description: "Playful looks with their own charm", number: "04", tone: "from-[#e9dfd0] to-[#cbb99e]", span: "lg:col-span-2", icon: Sparkles },
  { name: "Baby Wear", href: "/baby-wear", description: "Soft-feeling styles for tiny moments", number: "05", tone: "from-[#dce3e8] to-[#aebdc8]", span: "lg:col-span-2", icon: Baby },
];

export default function CategorySection() {
  return (
    <section className="bg-[#faf9f7] px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
      <div className="mx-auto max-w-7xl">
        <ScrollReveal>
          <div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end lg:mb-12">
            <div>
              <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#9a8060]">
                Find your fit
              </p>
              <h2 className="text-3xl font-medium tracking-[-0.055em] text-[#201e1b] sm:text-4xl lg:text-5xl">
                A collection for{" "}
                <span className="text-gold-shimmer font-serif font-normal italic tracking-tight">
                  everyone.
                </span>
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-6 text-[#777168]">
              Explore the ELYVANTRE wardrobe, thoughtfully arranged for every age and every kind of day.
            </p>
          </div>
        </ScrollReveal>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {categories.map(({ name, href, description, number, tone, span, icon: Icon }, idx) => (
            <ScrollReveal key={name} delayMs={idx * 70} className={span}>
              <SpotlightCard
                spotlightColor="rgba(255, 255, 255, 0.38)"
                className="h-full rounded-[1.6rem] shadow-sm transition-shadow duration-500 hover:shadow-2xl hover:shadow-black/10"
              >
                <Link
                  href={href}
                  className={`card-sheen group relative block h-full min-h-[260px] overflow-hidden rounded-[1.6rem] bg-gradient-to-br ${tone} p-6 sm:min-h-[300px]`}
                >
                  <div className="absolute -right-10 -top-10 h-44 w-44 rounded-full border border-white/35 transition duration-700 group-hover:scale-125" />
                  <div className="absolute -right-3 top-16 h-32 w-32 rounded-full border-[18px] border-white/15 transition duration-700 group-hover:rotate-12" />
                  <div className="relative z-10 flex h-full min-h-[210px] flex-col justify-between sm:min-h-[250px]">
                    <div className="flex items-start justify-between">
                      <span className="text-[10px] font-semibold tracking-[.2em] text-black/45">
                        COLLECTION {number}
                      </span>
                      <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/45 bg-white/35 text-black/75 backdrop-blur transition duration-300 group-hover:rotate-12 group-hover:bg-white/80">
                        <Icon size={19} strokeWidth={1.5} />
                      </span>
                    </div>
                    <div>
                      <p className="mb-2 max-w-[220px] text-xs leading-5 text-black/60">
                        {description}
                      </p>
                      <div className="flex items-end justify-between gap-2">
                        <h3 className="text-2xl font-medium tracking-[-0.05em] text-[#24211d] sm:text-3xl">
                          {name}
                        </h3>
                        <ArrowUpRight
                          size={21}
                          className="mb-1 shrink-0 text-black/65 transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1"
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
