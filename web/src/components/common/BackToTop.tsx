"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUp } from "lucide-react";

import MagneticWrap from "@/components/common/MagneticWrap";

export default function BackToTop() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const isProductPage = pathname.startsWith("/products/");

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 480);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`fixed right-4 z-40 lg:bottom-6 lg:right-6 ${
        isProductPage
          ? "bottom-[calc(9.25rem+env(safe-area-inset-bottom))]"
          : "bottom-[calc(5rem+env(safe-area-inset-bottom))]"
      }`}
    >
      <MagneticWrap strength={0.28}>
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Back to top"
          className="btn-gloss animate-fade-in flex h-11 w-11 items-center justify-center rounded-full border border-[#c6a77a]/35 bg-[#171717]/95 text-[#f3e6cc] shadow-xl shadow-black/20 backdrop-blur transition hover:-translate-y-0.5 hover:bg-[#2a251f]"
        >
          <ArrowUp size={18} />
        </button>
      </MagneticWrap>
    </div>
  );
}
