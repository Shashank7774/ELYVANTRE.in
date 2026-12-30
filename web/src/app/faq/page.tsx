import type { Metadata } from "next";

import InfoPageLayout from "@/components/common/InfoPageLayout";

export const metadata: Metadata = {
  title: "FAQs | ELYVANTRE",
  description: "Frequently asked questions about shopping on ELYVANTRE.",
};

const FAQS = [
  {
    q: "How do I find the right size?",
    a: "Every apparel product lets you select available size and color variants directly on the product page. You can also filter any collection by your size.",
  },
  {
    q: "When do I get free delivery?",
    a: "Orders with a subtotal of ₹999 or more automatically unlock FREE delivery — track your progress right inside your cart.",
  },
  {
    q: "Can I track my order after placing it?",
    a: "Yes. Log in to your account and visit My Orders to view current status, shipment details, returns, or replacements.",
  },
  {
    q: "How do I return or exchange an item?",
    a: "Open the delivered order inside My Orders to initiate a return or replacement request as long as the item is unworn with tags attached.",
  },
];

export default function FaqPage() {
  return (
    <InfoPageLayout
      eyebrow="Customer Care"
      title="Frequently Asked Questions"
      subtitle="Quick answers to the most common questions about orders, sizing, shipping, and returns."
    >
      <div className="divide-y divide-border">
        {FAQS.map((item) => (
          <div key={item.q} className="py-5 first:pt-0 last:pb-0">
            <h2 className="text-base font-semibold text-[#201e1b]">{item.q}</h2>
            <p className="mt-2 text-sm leading-7 text-muted">{item.a}</p>
          </div>
        ))}
      </div>
    </InfoPageLayout>
  );
}
