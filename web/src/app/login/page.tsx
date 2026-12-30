import { Suspense } from "react";
import type { Metadata } from "next";

import LoginForm from "./LoginForm";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your ELYVANTRE account to track orders and shop.",
};

function LoginLoading() {
  return (
    <main className="min-h-[calc(100vh-5rem)] bg-[#faf9f6] px-5 py-12 sm:px-8 lg:px-10">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[2rem] border border-[#e7e1d7] bg-white shadow-sm lg:grid-cols-2">
        <div className="skeleton-shimmer hidden min-h-[560px] lg:block" />
        <div className="space-y-5 p-8 sm:p-12">
          <div className="skeleton-shimmer h-10 w-36 rounded-full" />
          <div className="skeleton-shimmer h-8 w-52 rounded-full" />
          <div className="skeleton-shimmer h-12 w-full rounded-xl" />
          <div className="skeleton-shimmer h-12 w-full rounded-xl" />
          <div className="skeleton-shimmer h-12 w-full rounded-full" />
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginLoading />}>
      <LoginForm />
    </Suspense>
  );
}
