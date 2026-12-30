"use client";

import { useState } from "react";
import { CheckCircle2, MapPin, Truck } from "lucide-react";

type DeliveryEstimate = {
  pincode: string;
  etaLabel: string;
  codAvailable: boolean;
  expressNote: string;
};

function computeEstimate(pin: string): DeliveryEstimate {
  const firstDigit = Number(pin[0]);
  const daysToAdd =
    firstDigit === 1 || firstDigit === 2
      ? 3
      : firstDigit === 3 || firstDigit === 4 || firstDigit === 5
      ? 4
      : 5;

  const eta = new Date();
  eta.setDate(eta.getDate() + daysToAdd);

  const etaLabel = eta.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

  return {
    pincode: pin,
    etaLabel,
    codAvailable: firstDigit >= 1 && firstDigit <= 8,
    expressNote:
      daysToAdd <= 3
        ? "Priority metro dispatch available"
        : "Standard insured courier dispatch",
  };
}

export default function PincodeChecker() {
  const [pincode, setPincode] = useState("");
  const [error, setError] = useState("");
  const [estimate, setEstimate] = useState<DeliveryEstimate | null>(null);

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pincode.trim();
    if (!/^[1-9][0-9]{5}$/.test(cleaned)) {
      setError("Enter a valid 6-digit Indian pincode.");
      setEstimate(null);
      return;
    }
    setError("");
    setEstimate(computeEstimate(cleaned));
  };

  return (
    <div className="mt-6 rounded-2xl border border-[#e7e1d7] bg-[#faf8f4] p-4">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#777168]">
        <MapPin size={14} className="text-[#9a8060]" />
        Check Delivery & COD
      </div>

      <form onSubmit={handleCheck} className="mt-3 flex gap-2">
        <input
          type="text"
          inputMode="numeric"
          maxLength={6}
          value={pincode}
          onChange={(e) =>
            setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))
          }
          placeholder="Enter 6-digit pincode"
          aria-label="Delivery pincode"
          className="h-10 flex-1 rounded-full border border-border bg-white px-4 text-sm outline-none transition focus:border-black"
        />
        <button
          type="submit"
          className="btn-gloss h-10 shrink-0 rounded-full bg-[#171717] px-5 text-xs font-semibold uppercase tracking-[0.1em] text-white"
        >
          Check
        </button>
      </form>

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}

      {estimate && (
        <div className="mt-3 space-y-1.5 rounded-xl bg-white px-3.5 py-3 text-xs">
          <p className="flex items-center gap-2 font-semibold text-[#171717]">
            <Truck size={14} className="text-emerald-600" />
            Deliver to {estimate.pincode} — by{" "}
            <span className="text-emerald-700">{estimate.etaLabel}</span>
          </p>
          <p className="flex items-center gap-2 text-neutral-600">
            <CheckCircle2
              size={13}
              className={
                estimate.codAvailable ? "text-emerald-600" : "text-amber-600"
              }
            />
            {estimate.codAvailable
              ? "Cash on Delivery available • Free above ₹999"
              : "Prepaid delivery only for this pincode"}
          </p>
          <p className="pl-5 text-[11px] text-muted">{estimate.expressNote}</p>
        </div>
      )}
    </div>
  );
}
