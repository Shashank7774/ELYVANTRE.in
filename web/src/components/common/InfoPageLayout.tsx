import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

type InfoPageLayoutProps = {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: ReactNode;
};

export default function InfoPageLayout({
  eyebrow,
  title,
  subtitle,
  children,
}: InfoPageLayoutProps) {
  return (
    <main className="min-h-screen bg-background px-5 py-12 sm:px-8 lg:px-10 lg:py-16">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted transition hover:text-black"
        >
          <ArrowLeft size={14} />
          Back to home
        </Link>

        <header className="animate-fade-up rounded-[2rem] border border-[#e7e1d7] bg-white px-7 py-10 shadow-sm sm:px-12 sm:py-12">
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#9a8060]">
            {eyebrow}
          </p>
          <h1 className="mt-3 text-4xl font-medium tracking-[-0.05em] text-[#201e1b] sm:text-5xl">
            {title}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-[#6d665c] sm:text-base">
            {subtitle}
          </p>
        </header>

        <section className="animate-fade-up delay-150 mt-8 rounded-[2rem] border border-border bg-white p-7 shadow-sm sm:p-12">
          {children}
        </section>
      </div>
    </main>
  );
}
