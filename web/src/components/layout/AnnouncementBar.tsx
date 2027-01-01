"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Sparkles, X } from "lucide-react";

type Slide = {
  text: string;
  href: string;
  cta: string;
};

const DEFAULT_SLIDES: Slide[] = [
  { text: "Free delivery on orders above ₹999", href: "/shop", cta: "Shop now" },
  {
    text: "New season collections for Men, Women, Boys, Girls & Baby",
    href: "/mens-wear",
    cta: "Explore",
  },
  {
    text: "Up to 30% off selected styles in Deals & Offers",
    href: "/deals",
    cta: "View deals",
  },
];

type StoreSettings = {
  announcementEnabled?: boolean;
  announcementText1?: string | null;
  announcementHref1?: string | null;
  announcementCta1?: string | null;
  announcementText2?: string | null;
  announcementHref2?: string | null;
  announcementCta2?: string | null;
  announcementText3?: string | null;
  announcementHref3?: string | null;
  announcementCta3?: string | null;
  maintenanceBannerEnabled?: boolean;
  maintenanceMessage?: string | null;
};

export default function AnnouncementBar() {
  const [slides, setSlides] = useState<Slide[]>(DEFAULT_SLIDES);
  const [enabled, setEnabled] = useState(true);
  const [notice, setNotice] = useState("");
  const [index, setIndex] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const apiBase = `${
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081"
    }/api`;

    fetch(`${apiBase}/settings`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: StoreSettings | null) => {
        if (cancelled || !data) return;

        if (typeof data.announcementEnabled === "boolean") {
          setEnabled(data.announcementEnabled);
        }

        const loaded: Slide[] = [
          {
            text: data.announcementText1 || "",
            href: data.announcementHref1 || "/shop",
            cta: data.announcementCta1 || "Shop now",
          },
          {
            text: data.announcementText2 || "",
            href: data.announcementHref2 || "/mens-wear",
            cta: data.announcementCta2 || "Explore",
          },
          {
            text: data.announcementText3 || "",
            href: data.announcementHref3 || "/deals",
            cta: data.announcementCta3 || "View deals",
          },
        ].filter((s) => s.text.trim().length > 0);

        if (loaded.length > 0) {
          setSlides(loaded);
          setIndex(0);
        }

        if (data.maintenanceBannerEnabled && data.maintenanceMessage?.trim()) {
          setNotice(data.maintenanceMessage.trim());
        } else {
          setNotice("");
        }
      })
      .catch(() => {
        // Keep default slides gracefully
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (dismissed || !enabled || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [dismissed, enabled, slides.length]);

  const current = slides[index] || slides[0];

  return (
    <>
      {enabled && !dismissed && current && (
        <div className="relative bg-[#171717] text-white">
          <div className="mx-auto flex h-9 max-w-7xl items-center justify-center gap-2 px-10 text-center text-[11px] font-medium tracking-[0.04em]">
            <Sparkles size={12} className="shrink-0 text-[#d2b991]" />
            <p key={index} className="animate-fade-in truncate text-white/90">
              {current.text}{" "}
              {current.cta && (
                <Link
                  href={current.href || "/shop"}
                  className="ml-1 font-semibold text-[#e9dfd0] underline underline-offset-4 transition hover:text-white"
                >
                  {current.cta}
                </Link>
              )}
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
      )}

      {notice && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-900">
          <AlertTriangle size={13} className="mr-1.5 inline -mt-0.5 text-amber-700" />
          {notice}
        </div>
      )}
    </>
  );
}
