import type { Metadata } from "next";

import InfoPageLayout from "@/components/common/InfoPageLayout";

export const metadata: Metadata = {
  title: "Privacy Policy | ELYVANTRE",
  description: "How ELYVANTRE collects, uses, and protects your personal information.",
};

export default function PrivacyPage() {
  return (
    <InfoPageLayout
      eyebrow="Company"
      title="Privacy Policy"
      subtitle="Your privacy matters to us. Here is a clear overview of how your information is handled."
    >
      <div className="space-y-6 text-sm leading-7 text-muted">
        <div>
          <h2 className="text-base font-semibold text-[#201e1b]">
            Information We Collect
          </h2>
          <p className="mt-2">
            When you create an account, place an order, or save items to your
            wishlist, we collect only the details required to fulfill your
            orders and improve your shopping experience.
          </p>
        </div>

        <div>
          <h2 className="text-base font-semibold text-[#201e1b]">
            Security & Cookies
          </h2>
          <p className="mt-2">
            We use secure session authentication and CSRF protection to safeguard
            your account. We never sell your personal information to third
            parties.
          </p>
        </div>
      </div>
    </InfoPageLayout>
  );
}
