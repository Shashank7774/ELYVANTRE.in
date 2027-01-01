import type { Metadata } from "next";
import { Mail, MapPin, Clock } from "lucide-react";

import InfoPageLayout from "@/components/common/InfoPageLayout";
import ContactForm from "./ContactForm";

export const metadata: Metadata = {
  title: "Contact Us | ELYVANTRE",
  description: "Get in touch with the ELYVANTRE support team.",
};

export default function ContactPage() {
  const email = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@elyvantre.com";

  return (
    <InfoPageLayout
      eyebrow="Customer Care"
      title="Contact Us"
      subtitle="Have a question about an order, sizing, or returns? Our support team is here to help."
    >
      <div className="grid gap-6 sm:grid-cols-3">
        <div className="rounded-2xl bg-[#faf9f7] p-5">
          <Mail size={19} className="text-[#9a8060]" />
          <h2 className="mt-3 text-sm font-semibold">Email Support</h2>
          <a
            href={`mailto:${email}`}
            className="mt-1 block break-all text-xs text-muted underline underline-offset-4 hover:text-black"
          >
            {email}
          </a>
        </div>

        <div className="rounded-2xl bg-[#faf9f7] p-5">
          <Clock size={19} className="text-[#9a8060]" />
          <h2 className="mt-3 text-sm font-semibold">Support Hours</h2>
          <p className="mt-1 text-xs leading-5 text-muted">
            Monday – Saturday
            <br />
            10:00 AM – 7:00 PM IST
          </p>
        </div>

        <div className="rounded-2xl bg-[#faf9f7] p-5">
          <MapPin size={19} className="text-[#9a8060]" />
          <h2 className="mt-3 text-sm font-semibold">Location</h2>
          <p className="mt-1 text-xs leading-5 text-muted">
            India
            <br />
            Nationwide shipping
          </p>
        </div>
      </div>

      <p className="mt-8 text-sm leading-7 text-muted">
        For faster resolution regarding an existing order, please include your{" "}
        <span className="font-semibold text-[#201e1b]">order number</span> in
        the form below.
      </p>

      <ContactForm />
    </InfoPageLayout>
  );
}
