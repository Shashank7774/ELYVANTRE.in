"use client";

import { useState } from "react";
import { ChevronDown, ShieldCheck, Shirt, Sparkles, Waves } from "lucide-react";

type ProductDetailsAccordionProps = {
  description?: string | null;
  fabric?: string | null;
  fit?: string | null;
  washCare?: string | null;
  occasion?: string | null;
  modelInfo?: string | null;
  brand: string;
  category: string;
  subcategory?: string | null;
};

type Section = {
  id: string;
  title: string;
  icon: React.ElementType;
  content: React.ReactNode;
};

export default function ProductDetailsAccordion({
  description,
  fabric,
  fit,
  washCare,
  occasion,
  modelInfo,
  brand,
  category,
  subcategory,
}: ProductDetailsAccordionProps) {
  const [openId, setOpenId] = useState<string>("overview");

  const specs = [
    { label: "Brand", value: brand },
    { label: "Category", value: category },
    subcategory ? { label: "Style", value: subcategory } : null,
    fabric ? { label: "Fabric / Material", value: fabric } : null,
    fit ? { label: "Fit", value: fit } : null,
    occasion ? { label: "Occasion", value: occasion } : null,
    modelInfo ? { label: "Model Info", value: modelInfo } : null,
  ].filter(Boolean) as Array<{ label: string; value: string }>;

  const sections: Section[] = [
    {
      id: "overview",
      title: "Description & Highlights",
      icon: Sparkles,
      content: (
        <div className="space-y-3 text-sm leading-6 text-neutral-600">
          <p>
            {description && description.trim()
              ? description
              : `Thoughtfully designed by ${brand}, this ${
                  subcategory || category
                } piece balances everyday comfort with refined ELYVANTRE styling for effortless dressing.`}
          </p>
          <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs sm:grid-cols-3">
            {specs.map((spec) => (
              <div
                key={spec.label}
                className="rounded-xl border border-[#ece6dc] bg-[#faf8f4] px-3 py-2.5"
              >
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9a8060]">
                  {spec.label}
                </p>
                <p className="mt-1 font-medium text-[#171717]">{spec.value}</p>
              </div>
            ))}
          </div>
        </div>
      ),
    },
    ...(fabric || washCare
      ? [
          {
            id: "care",
            title: "Fabric & Wash Care",
            icon: Waves,
            content: (
              <ul className="space-y-1.5 text-sm leading-6 text-neutral-600">
                {fabric && (
                  <li>
                    <span className="font-semibold text-[#171717]">
                      Material:
                    </span>{" "}
                    {fabric}
                  </li>
                )}
                <li>
                  <span className="font-semibold text-[#171717]">Care:</span>{" "}
                  {washCare || "Gentle machine wash cold. Do not bleach. Dry in shade."}
                </li>
              </ul>
            ),
          },
        ]
      : []),
    ...(fit || modelInfo
      ? [
          {
            id: "fit",
            title: "Fit & Size Notes",
            icon: Shirt,
            content: (
              <ul className="space-y-1.5 text-sm leading-6 text-neutral-600">
                {fit && (
                  <li>
                    <span className="font-semibold text-[#171717]">Fit:</span>{" "}
                    {fit}
                  </li>
                )}
                {modelInfo && (
                  <li>
                    <span className="font-semibold text-[#171717]">
                      Model Reference:
                    </span>{" "}
                    {modelInfo}
                  </li>
                )}
              </ul>
            ),
          },
        ]
      : []),
    {
      id: "assurance",
      title: "Authenticity & Easy Returns",
      icon: ShieldCheck,
      content: (
        <ul className="space-y-1.5 text-sm leading-6 text-neutral-600">
          <li>100% genuine ELYVANTRE quality-checked garment.</li>
          <li>Easy returns & size exchanges on eligible delivered orders.</li>
          <li>Dedicated support via our Contact Us page.</li>
        </ul>
      ),
    },
  ];

  return (
    <div className="mt-7 divide-y divide-[#e7e1d7] rounded-2xl border border-[#e7e1d7] bg-white">
      {sections.map((section) => {
        const Icon = section.icon;
        const isOpen = openId === section.id;
        return (
          <div key={section.id}>
            <button
              type="button"
              onClick={() => setOpenId(isOpen ? "" : section.id)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-[#faf8f4]/70 sm:px-5 sm:py-4"
            >
              <span className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#171717] sm:text-[13px]">
                <Icon size={15} className="text-[#9a8060]" />
                {section.title}
              </span>
              <ChevronDown
                size={16}
                className={`shrink-0 text-muted transition-transform duration-200 ${
                  isOpen ? "rotate-180 text-[#9a8060]" : ""
                }`}
              />
            </button>

            {isOpen && (
              <div className="px-4 pb-4 pt-1 sm:px-5 sm:pb-5">
                {section.content}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
