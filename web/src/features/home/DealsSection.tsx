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
    <section className="bg-[#faf9f7] px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
      <div className="mx-auto max-w-7xl">
        <ScrollReveal>
          <SpotlightCard
            tilt={false}
            spotlightColor="rgba(210, 185, 145, 0.18)"
            className="banner-sheen relative isolate rounded-[2rem] bg-[#211f1c] px-6 py-12 text-white shadow-2xl shadow-black/15 sm:px-10 lg:px-16 lg:py-16"
          >
            <div className="pointer-events-none absolute -right-20 -top-32 h-96 w-96 rounded-full border border-[#c6a77a]/25" />
            <div className="pointer-events-none absolute -bottom-44 right-28 h-96 w-96 rounded-full border border-[#c6a77a]/20" />
            <div className="pointer-events-none absolute right-[18%] top-1/2 h-64 w-64 -translate-y-1/2 rounded-full bg-[#c6a77a]/14 blur-3xl" />

            <div className="relative z-10 grid gap-10 lg:grid-cols-[1.1fr_.9fr] lg:items-center">
              <div>
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-4 py-2 text-[10px] font-semibold uppercase tracking-[.2em] text-[#dfc9a8]">
                  <Clock3 size={13} /> The ELYVANTRE edit
                </div>
                <h2 className="max-w-xl text-4xl font-medium leading-[1.02] tracking-[-.06em] sm:text-5xl lg:text-6xl">
                  Good style.
                  <br />
                  <span className="text-gold-shimmer-dark font-serif font-normal italic tracking-tight">
                    Better finds.
                  </span>
                </h2>
                <p className="mt-5 max-w-md text-sm leading-7 text-white/60 sm:text-base">
                  Explore selected styles with 20% or more off and discover something new for your wardrobe.
                </p>
                <div className="mt-8">
                  <MagneticWrap>
                    <Link
                      href="/deals"
                      className="btn-gloss-auto group inline-flex items-center gap-3 rounded-full bg-[#e9dfd0] px-6 py-3.5 text-xs font-semibold uppercase tracking-[.12em] text-[#211f1c] shadow-lg transition duration-300 hover:-translate-y-0.5 hover:bg-white"
                    >
                      Explore deals
                      <ArrowRight
                        size={16}
                        className="transition-transform duration-300 group-hover:translate-x-1"
                      />
                    </Link>
                  </MagneticWrap>
                </div>
              </div>

              <div className="flex justify-center lg:justify-end">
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
            <div className="relative z-10 mt-12 overflow-hidden border-t border-white/10 pt-5">
              <div className="animate-marquee flex w-max gap-10 whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.26em] text-white/45">
                {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
                  <span key={`${item}-${idx}`} className="inline-flex items-center gap-10">
                    <span>{item}</span>
                    <span className="h-1 w-1 rounded-full bg-[#c6a77a]" />
                  </span>
                ))}
              </div>
            </div>
          </SpotlightCard>
        </ScrollReveal>

        <div className="mt-7 grid gap-3 sm:grid-cols-3">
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
      <div className="relative z-10 flex h-full items-start gap-4 p-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f2eee7] text-[#8d7758]">
          {icon}
        </div>
        <div>
          <h3 className="text-sm font-semibold text-[#292621]">{title}</h3>
          <p className="mt-1 text-xs leading-5 text-[#777168]">{description}</p>
        </div>
      </div>
    </SpotlightCard>
  );
}
