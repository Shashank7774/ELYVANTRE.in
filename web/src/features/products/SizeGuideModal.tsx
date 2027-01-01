"use client";

import { useEffect, useState } from "react";
import { Ruler, X } from "lucide-react";

type ChartKey = "men" | "women" | "kids" | "baby";

const CHARTS: Record<
  ChartKey,
  {
    label: string;
    headers: string[];
    rowsCm: string[][];
    rowsIn: string[][];
  }
> = {
  men: {
    label: "Men's Wear",
    headers: ["Size", "Chest", "Waist", "Shoulder", "Length"],
    rowsCm: [
      ["S", "91–96", "76–81", "44", "70"],
      ["M", "97–102", "82–87", "46", "72"],
      ["L", "103–108", "88–93", "48", "74"],
      ["XL", "109–114", "94–99", "50", "76"],
      ["XXL", "115–122", "100–107", "52", "78"],
    ],
    rowsIn: [
      ["S", "36–38", "30–32", "17.3", "27.5"],
      ["M", "38–40", "32–34", "18.1", "28.3"],
      ["L", "40–42", "35–37", "18.9", "29.1"],
      ["XL", "43–45", "37–39", "19.7", "29.9"],
      ["XXL", "45–48", "39–42", "20.5", "30.7"],
    ],
  },
  women: {
    label: "Women's Wear",
    headers: ["Size", "Bust", "Waist", "Hip", "Length"],
    rowsCm: [
      ["XS", "81–84", "63–66", "89–92", "60"],
      ["S", "85–89", "67–71", "93–97", "62"],
      ["M", "90–95", "72–77", "98–103", "64"],
      ["L", "96–102", "78–84", "104–110", "66"],
      ["XL", "103–109", "85–91", "111–117", "68"],
    ],
    rowsIn: [
      ["XS", "32–33", "25–26", "35–36", "23.6"],
      ["S", "33–35", "26–28", "37–38", "24.4"],
      ["M", "35–37", "28–30", "39–41", "25.2"],
      ["L", "38–40", "31–33", "41–43", "26.0"],
      ["XL", "41–43", "33–36", "44–46", "26.8"],
    ],
  },
  kids: {
    label: "Boys & Girls",
    headers: ["Age", "Height", "Chest", "Waist"],
    rowsCm: [
      ["3–4Y", "98–104", "55", "53"],
      ["5–6Y", "110–116", "59", "55"],
      ["7–8Y", "122–128", "64", "58"],
      ["9–10Y", "134–140", "70", "62"],
      ["11–12Y", "146–152", "76", "66"],
    ],
    rowsIn: [
      ["3–4Y", "39–41", "21.5", "20.8"],
      ["5–6Y", "43–46", "23.2", "21.6"],
      ["7–8Y", "48–50", "25.2", "22.8"],
      ["9–10Y", "53–55", "27.5", "24.4"],
      ["11–12Y", "57–60", "29.9", "26.0"],
    ],
  },
  baby: {
    label: "Baby Wear",
    headers: ["Size", "Height", "Weight (kg)", "Chest"],
    rowsCm: [
      ["0–3M", "56–62", "4–6", "41"],
      ["3–6M", "62–68", "6–8", "44"],
      ["6–12M", "68–76", "8–10", "47"],
      ["12–18M", "76–84", "10–12", "49"],
      ["18–24M", "84–90", "12–14", "51"],
    ],
    rowsIn: [
      ["0–3M", "22–24", "4–6", "16.1"],
      ["3–6M", "24–27", "6–8", "17.3"],
      ["6–12M", "27–30", "8–10", "18.5"],
      ["12–18M", "30–33", "10–12", "19.3"],
      ["18–24M", "33–35", "12–14", "20.1"],
    ],
  },
};

function resolveInitialTab(gender?: string | null): ChartKey {
  const g = (gender || "").toLowerCase();
  if (g.includes("women") || g.includes("female")) return "women";
  if (g.includes("baby") || g.includes("infant")) return "baby";
  if (g.includes("boy") || g.includes("girl") || g.includes("kid")) return "kids";
  return "men";
}

export default function SizeGuideModal({
  open,
  onClose,
  gender,
}: {
  open: boolean;
  onClose: () => void;
  gender?: string | null;
}) {
  const [tab, setTab] = useState<ChartKey>(() => resolveInitialTab(gender));
  const [unit, setUnit] = useState<"cm" | "in">("cm");

  useEffect(() => {
    setTab(resolveInitialTab(gender));
  }, [gender]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const activeChart = CHARTS[tab];
  const rows = unit === "cm" ? activeChart.rowsCm : activeChart.rowsIn;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-label="Size guide"
      onClick={onClose}
    >
      <div
        className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-[1.75rem] bg-white shadow-2xl sm:rounded-[2rem]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-5">
          <div className="flex items-center gap-2.5">
            <Ruler size={19} className="text-[#9a8060]" />
            <div>
              <h2 className="text-base font-semibold tracking-tight">
                ELYVANTRE Size Guide
              </h2>
              <p className="text-xs text-muted">
                All measurements are garment-body reference guidelines
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close size guide"
            className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-secondary"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(CHARTS) as ChartKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    tab === key
                      ? "bg-[#171717] text-white"
                      : "bg-secondary text-neutral-700 hover:bg-[#e8e2d8]"
                  }`}
                >
                  {CHARTS[key].label}
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-full border border-border p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setUnit("cm")}
                className={`rounded-full px-3 py-1 transition ${
                  unit === "cm" ? "bg-[#171717] text-white" : "text-muted"
                }`}
              >
                cm
              </button>
              <button
                type="button"
                onClick={() => setUnit("in")}
                className={`rounded-full px-3 py-1 transition ${
                  unit === "in" ? "bg-[#171717] text-white" : "text-muted"
                }`}
              >
                in
              </button>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto rounded-2xl border border-border">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#faf8f4] text-xs uppercase tracking-[0.1em] text-[#777168]">
                <tr>
                  {activeChart.headers.map((h) => (
                    <th key={h} className="px-4 py-3 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {rows.map((row) => (
                  <tr key={row[0]} className="hover:bg-[#faf8f4]/60">
                    {row.map((cell, idx) => (
                      <td
                        key={`${row[0]}-${idx}`}
                        className={`px-4 py-3 ${
                          idx === 0 ? "font-semibold text-[#171717]" : "text-neutral-600"
                        }`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-4 text-xs leading-5 text-muted">
            Between sizes? For a relaxed editorial drape, size up. For a
            tailored silhouette, choose your true measurement.
          </p>
        </div>
      </div>
    </div>
  );
}
