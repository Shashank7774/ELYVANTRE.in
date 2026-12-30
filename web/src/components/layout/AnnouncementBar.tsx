"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles, X } from "lucide-react";

const ANNOUNCEMENTS = [
  { text: "Free delivery on orders above ₹999", href: "/shop", cta: "Shop now" },
  { text: "New season collections for Men, Women, Boys, Girls & Baby", href: "/mens-wear", cta: "Explore" },
  { text: "Up to 30% off selected styles in Deals & Offers", href: "/deals", cta: "View deals" },
];

export default function AnnouncementBar() {
  const [index, setIndex] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (dismissed) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % ANNOUNCEMENTS.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [dismissed]);

  if (dismissed) return null;

  const current = ANNOUNCEMENTS[index];

  return (
    <div className="relative bg-[#171717] text-white">
      <div className="mx-auto flex h-9 max-w-7xl items-center justify-center gap-2 px-10 text-center text-[11px] font-medium tracking-[0.04em]">
        <Sparkles size={12} className="shrink-0 text-[#d2b991]" />
        <p key={index} className="animate-fade-in truncate text-white/90">
          {current.text}{" "}
          <Link
            href={current.href}
            className="ml-1 font-semibold text-[#e9dfd0] underline underline-offset-4 transition hover:text-white"
          >
            {current.cta}
          </Link>
        </p>

        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss announcement"
          className="absolute right-3 flex h-6 w-6 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
        >
          <X size={13} />
        </button>
      </div>
    </div>
  );
}
