import type { Metadata } from "next";

import InfoPageLayout from "@/components/common/InfoPageLayout";

export const metadata: Metadata = {
  title: "Terms & Conditions | ELYVANTRE",
  description: "Terms governing purchases and use of the ELYVANTRE storefront.",
};

export default function TermsPage() {
  return (
    <InfoPageLayout
      eyebrow="Company"
      title="Terms & Conditions"
      subtitle="Please review these general terms for shopping and using ELYVANTRE."
    >
      <div className="space-y-6 text-sm leading-7 text-muted">
        <div>
          <h2 className="text-base font-semibold text-[#201e1b]">
            Pricing & Availability
          </h2>
          <p className="mt-2">
            All prices are displayed in Indian Rupees (INR). Product stock and
            variant availability update dynamically based on our current
            inventory.
          </p>
        </div>

        <div>
          <h2 className="text-base font-semibold text-[#201e1b]">
            Orders & Cancellations
          </h2>
          <p className="mt-2">
            Orders are confirmed once successfully placed through checkout.
            Eligible orders can be managed from your account’s order history
            before dispatch.
          </p>
        </div>
      </div>
    </InfoPageLayout>
  );
}
