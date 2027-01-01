import Link from "next/link";
import { ArrowRight, Clock3, ShieldCheck, Truck } from "lucide-react";

import ScrollReveal from "@/components/common/ScrollReveal";
import SpotlightCard from "@/components/common/SpotlightCard";
import MagneticWrap from "@/components/common/MagneticWrap";

const MARQUEE_ITEMS = [
  "MEN’S WEAR",
  "WOMEN’S WEAR",
  "BOYS WEAR",
  "GIRLS WEAR",
  "BABY WEAR",
  "FREE SHIPPING ₹999+",
  "EASY RETURNS",
  "CURATED ESSENTIALS",
];

export default function DealsSection() {
  return (
    <section className="bg-[#faf9f7] px-4 py-10 sm:px-8 sm:py-20 lg:px-10 lg:py-28">
      <div className="mx-auto max-w-7xl">
        <ScrollReveal>
          <SpotlightCard
            tilt={false}
            spotlightColor="rgba(210, 185, 145, 0.18)"
            className="banner-sheen relative isolate rounded-2xl bg-[#211f1c] px-5 py-7 text-white shadow-xl shadow-black/15 sm:rounded-[2rem] sm:px-10 sm:py-12 sm:shadow-2xl lg:px-16 lg:py-16"
          >
            <div className="pointer-events-none absolute -right-20 -top-32 h-72 w-72 rounded-full border border-[#c6a77a]/25 sm:h-96 sm:w-96" />
            <div className="pointer-events-none absolute -bottom-44 right-28 h-72 w-72 rounded-full border border-[#c6a77a]/20 sm:h-96 sm:w-96" />
            <div className="pointer-events-none absolute right-[18%] top-1/2 hidden h-64 w-64 -translate-y-1/2 rounded-full bg-[#c6a77a]/14 blur-3xl sm:block" />

            <div className="relative z-10 grid gap-6 sm:gap-10 lg:grid-cols-[1.1fr_.9fr] lg:items-center">
              <div>
                <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[.18em] text-[#dfc9a8] sm:mb-5 sm:gap-2 sm:px-4 sm:py-2 sm:text-[10px] sm:tracking-[.2em]">
                  <Clock3 size={12} /> The ELYVANTRE edit
                </div>
                <h2 className="max-w-xl text-[1.95rem] font-medium leading-[1.06] tracking-[-.05em] sm:text-5xl sm:leading-[1.02] sm:tracking-[-.06em] lg:text-6xl">
                  Good style.
                  <br />
                  <span className="text-gold-shimmer-dark font-serif font-normal italic tracking-tight">
                    Better finds.
                  </span>
                </h2>
                <p className="mt-3 max-w-md text-xs leading-5 text-white/65 sm:mt-5 sm:text-base sm:leading-7 sm:text-white/60">
                  Explore selected styles with 20% or more off and discover something new for your wardrobe.
                </p>
                <div className="mt-5 sm:mt-8">
                  <MagneticWrap>
                    <Link
                      href="/deals"
                      className="btn-gloss-auto group inline-flex items-center gap-2.5 rounded-full bg-[#e9dfd0] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[.12em] text-[#211f1c] shadow-lg transition duration-300 hover:-translate-y-0.5 hover:bg-white sm:gap-3 sm:px-6 sm:py-3.5 sm:text-xs"
                    >
                      Explore deals
                      <ArrowRight
                        size={15}
                        className="transition-transform duration-300 group-hover:translate-x-1"
                      />
                    </Link>
                  </MagneticWrap>
                </div>
              </div>

              <div className="hidden justify-center sm:flex lg:justify-end">
                <div className="relative flex h-64 w-64 items-center justify-center rounded-full border border-[#c6a77a]/35 bg-[radial-gradient(circle,rgba(198,167,122,.22),rgba(255,255,255,.02)_68%)] sm:h-80 sm:w-80">
                  <div className="animate-spin-slow pointer-events-none absolute inset-0 rounded-full">
                    <span className="absolute -top-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-[#f3e6cc] shadow-[0_0_16px_rgba(243,230,204,0.9)]" />
                    <span className="absolute bottom-6 left-6 h-1.5 w-1.5 rounded-full bg-[#d2b991]" />
                  </div>
                  <div className="absolute inset-5 rounded-full border border-white/10" />
                  <div className="text-center">
                    <p className="text-gold-shimmer-dark font-serif text-5xl italic tracking-tight sm:text-6xl">
                      Style
                    </p>
                    <p className="mt-2 text-[10px] font-semibold uppercase tracking-[.32em] text-white/55">
                      Your way
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Subtle Endless Marquee Strip */}
            <div className="relative z-10 mt-6 overflow-hidden border-t border-white/10 pt-3.5 sm:mt-12 sm:pt-5">
              <div className="animate-marquee flex w-max gap-8 whitespace-nowrap text-[9px] font-semibold uppercase tracking-[0.22em] text-white/45 sm:gap-10 sm:text-[10px] sm:tracking-[0.26em]">
                {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
                  <span key={`${item}-${idx}`} className="inline-flex items-center gap-8 sm:gap-10">
                    <span>{item}</span>
                    <span className="h-1 w-1 rounded-full bg-[#c6a77a]" />
                  </span>
                ))}
              </div>
            </div>
          </SpotlightCard>
        </ScrollReveal>

        <div className="mt-4 grid gap-2.5 sm:mt-7 sm:grid-cols-3 sm:gap-3">
          <ScrollReveal delayMs={0}>
            <Benefit
              icon={<Truck size={19} strokeWidth={1.6} />}
              title="Delivery updates"
              description="Free delivery over ₹999 with clear tracking updates."
            />
          </ScrollReveal>
          <ScrollReveal delayMs={80}>
            <Benefit
              icon={<ShieldCheck size={19} strokeWidth={1.6} />}
              title="Secure shopping"
              description="A considered and protected checkout experience."
            />
          </ScrollReveal>
          <ScrollReveal delayMs={160}>
            <Benefit
              icon={<Clock3 size={19} strokeWidth={1.6} />}
              title="Easy returns & support"
              description="Responsive help and smooth exchanges whenever needed."
            />
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}

type BenefitProps = { icon: React.ReactNode; title: string; description: string };

function Benefit({ icon, title, description }: BenefitProps) {
  return (
    <SpotlightCard
      tilt={false}
      spotlightColor="rgba(198, 167, 122, 0.14)"
      className="h-full rounded-2xl border border-[#e9e4dc] bg-white transition duration-300 hover:-translate-y-0.5 hover:border-[#c6a77a]/55 hover:shadow-lg hover:shadow-black/[0.04]"
    >
      <div className="relative z-10 flex h-full items-center gap-3 p-3.5 sm:items-start sm:gap-4 sm:p-5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f2eee7] text-[#8d7758] sm:h-10 sm:w-10">
          {icon}
        </div>
        <div>
          <h3 className="text-[13px] font-semibold text-[#292621] sm:text-sm">{title}</h3>
          <p className="mt-0.5 text-[11px] leading-4 text-[#777168] sm:mt-1 sm:text-xs sm:leading-5">{description}</p>
        </div>
      </div>
    </SpotlightCard>
  );
}
