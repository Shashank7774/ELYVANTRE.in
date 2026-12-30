import type { Metadata } from "next";

import InfoPageLayout from "@/components/common/InfoPageLayout";

export const metadata: Metadata = {
  title: "Returns & Refunds | ELYVANTRE",
  description: "Easy returns, size exchanges, and refund details at ELYVANTRE.",
};

export default function ReturnsPage() {
  return (
    <InfoPageLayout
      eyebrow="Customer Care"
      title="Returns & Refunds"
      subtitle="Shop with confidence knowing returns and size replacements are simple and transparent."
    >
      <div className="space-y-6 text-sm leading-7 text-muted">
        <div>
          <h2 className="text-base font-semibold text-[#201e1b]">
            Return Eligibility
          </h2>
          <p className="mt-2">
            Unworn, unwashed clothing with original tags intact may be requested
            for return or replacement from your order history page after
            delivery.
          </p>
        </div>

        <div>
          <h2 className="text-base font-semibold text-[#201e1b]">
            Size Replacements
          </h2>
          <p className="mt-2">
            Need a different size? Request a replacement directly from{" "}
            <strong className="text-[#201e1b]">Account → My Orders</strong>{" "}
            and track every update right in your account.
          </p>
        </div>

        <div>
          <h2 className="text-base font-semibold text-[#201e1b]">
            Refund Processing
          </h2>
          <p className="mt-2">
            Once your returned item passes inspection, refunds are processed
            back to your original payment method within 5–7 business days.
          </p>
        </div>
      </div>
    </InfoPageLayout>
  );
}
