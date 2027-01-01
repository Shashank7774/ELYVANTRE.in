"use client";

import { usePathname } from "next/navigation";
import { FaWhatsapp } from "react-icons/fa6";

export default function WhatsAppFloat() {
  const pathname = usePathname();
  const rawNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "";
  const phone = rawNumber.replace(/\D/g, "");

  // Do not show on admin workspace or if no WhatsApp number is configured
  if (!phone || pathname.startsWith("/admin")) {
    return null;
  }

  const isProductPage = pathname.startsWith("/products/");
  const prefilled = encodeURIComponent(
    "Hi ELYVANTRE team, I have a question about your collection."
  );
  const href = `https://wa.me/${phone}?text=${prefilled}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with ELYVANTRE on WhatsApp"
      className={`group fixed left-4 z-40 inline-flex h-11 items-center gap-2 rounded-full border border-emerald-400/40 bg-[#171717]/95 px-3.5 text-white shadow-xl shadow-black/20 backdrop-blur transition hover:-translate-y-0.5 hover:bg-[#1f2c24] lg:bottom-6 lg:left-6 ${
        isProductPage
          ? "bottom-[calc(9.25rem+env(safe-area-inset-bottom))]"
          : "bottom-[calc(5rem+env(safe-area-inset-bottom))]"
      }`}
    >
      <FaWhatsapp size={20} className="shrink-0 text-[#25D366]" />
      <span className="hidden text-xs font-semibold tracking-wide text-[#f3e6cc] sm:inline">
        Chat with us
      </span>
    </a>
  );
}
