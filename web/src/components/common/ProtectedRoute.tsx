"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/context/AuthContext";

type ProtectedRouteProps = {
  children: React.ReactNode;
};

export default function ProtectedRoute({
  children,
}: ProtectedRouteProps) {
  const router = useRouter();

  const {
    isLoading,
    isAuthenticated,
  } = useAuth();

  useEffect(() => {
    if (
      !isLoading &&
      !isAuthenticated
    ) {
      router.replace("/login");
    }
  }, [
    isLoading,
    isAuthenticated,
    router,
  ]);

  // ==========================================
  // Loading State
  // ==========================================

  if (isLoading) {
    return (
      <main className="flex min-h-[calc(100vh-5rem)] items-center justify-center px-5">

        <div className="flex flex-col items-center">

          <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-black" />

          <p className="mt-4 text-sm text-muted">
            Checking your account...
          </p>

        </div>

      </main>
    );
  }

  // ==========================================
  // Unauthenticated
  // ==========================================

  if (!isAuthenticated) {
    return null;
  }

  // ==========================================
  // Authenticated
  // ==========================================

  return <>{children}</>;
}