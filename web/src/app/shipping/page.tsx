import type { Metadata } from "next";

import InfoPageLayout from "@/components/common/InfoPageLayout";

export const metadata: Metadata = {
  title: "Shipping & Delivery | ELYVANTRE",
  description: "Delivery timelines and shipping rates at ELYVANTRE.",
};

export default function ShippingPage() {
  return (
    <InfoPageLayout
      eyebrow="Customer Care"
      title="Shipping & Delivery"
      subtitle="Clear delivery timelines and free shipping on qualifying orders across India."
    >
      <div className="space-y-6 text-sm leading-7 text-muted">
        <div>
          <h2 className="text-base font-semibold text-[#201e1b]">
            Shipping Charges
          </h2>
          <p className="mt-2">
            Orders of <strong className="text-[#201e1b]">₹999 or above</strong>{" "}
            qualify for <strong className="text-[#201e1b]">FREE delivery</strong>.
            Orders below ₹999 carry a flat ₹49 shipping fee shown clearly at
            checkout.
          </p>
        </div>

        <div>
          <h2 className="text-base font-semibold text-[#201e1b]">
            Dispatch & Delivery Time
          </h2>
          <p className="mt-2">
            In-stock items are typically dispatched within 1–2 business days.
            Estimated delivery takes 3–7 business days depending on your pin
            code.
          </p>
        </div>

        <div>
          <h2 className="text-base font-semibold text-[#201e1b]">
            Order Tracking
          </h2>
          <p className="mt-2">
            You can check your live order status anytime from{" "}
            <strong className="text-[#201e1b]">Account → My Orders</strong>.
          </p>
        </div>
      </div>
    </InfoPageLayout>
  );
}
