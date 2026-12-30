import { Suspense } from "react";
import type { Metadata } from "next";

import RegisterForm from "./RegisterForm";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Create your ELYVANTRE account and explore curated everyday fashion.",
};

function RegisterLoading() {
  return (
    <main className="min-h-[calc(100vh-5rem)] bg-[#faf9f6] px-5 py-12 sm:px-8 lg:px-10">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[2rem] border border-[#e7e1d7] bg-white shadow-sm lg:grid-cols-2">
        <div className="skeleton-shimmer hidden min-h-[620px] lg:block" />
        <div className="space-y-4 p-8 sm:p-12">
          <div className="skeleton-shimmer h-10 w-40 rounded-full" />
          <div className="skeleton-shimmer h-12 w-full rounded-xl" />
          <div className="skeleton-shimmer h-12 w-full rounded-xl" />
          <div className="skeleton-shimmer h-12 w-full rounded-xl" />
          <div className="skeleton-shimmer h-12 w-full rounded-full" />
        </div>
      </div>
    </main>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<RegisterLoading />}>
      <RegisterForm />
    </Suspense>
  );
}
