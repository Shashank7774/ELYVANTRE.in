"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import BrandLogo from "@/components/brand/BrandLogo";

function getSafeRedirect(raw: string | null): string | null {
  if (!raw) return null;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) {
    return null;
  }
  return raw;
}

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoading, isAuthenticated, login } = useAuth();

  const registered = searchParams.get("registered") === "true";
  const registeredEmail = searchParams.get("email") ?? "";
  const safeRedirectParam = getSafeRedirect(searchParams.get("redirect"));

  const [email, setEmail] = useState(registeredEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotHelp, setShowForgotHelp] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Redirect already authenticated users away from /login
  useEffect(() => {
    if (!isLoading && isAuthenticated && user) {
      const target =
        safeRedirectParam ?? (user.role === "ADMIN" ? "/admin" : "/account");
      router.replace(target);
    }
  }, [isLoading, isAuthenticated, user, safeRedirectParam, router]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    setError("");
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setError("Please enter your email address.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!password) {
      setError("Please enter your password.");
      return;
    }

    try {
      setIsSubmitting(true);
      const authenticatedUser = await login({
        email: normalizedEmail,
        password,
      });

      const defaultPath = authenticatedUser.role === "ADMIN" ? "/admin" : "/";
      router.replace(safeRedirectParam ?? defaultPath);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to sign in. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const registerHref = safeRedirectParam
    ? `/register?redirect=${encodeURIComponent(safeRedirectParam)}`
    : "/register";

  return (
    <main className="min-h-[calc(100vh-5rem)] bg-[#faf9f6] px-5 py-10 sm:px-8 lg:px-10 lg:py-14">
      <div className="animate-fade-up mx-auto grid max-w-5xl overflow-hidden rounded-[2rem] border border-[#e7e1d7] bg-white shadow-[0_30px_80px_-40px_rgba(32,30,27,0.3)] lg:grid-cols-[1.02fr_1fr]">
        {/* Left Glossy Charcoal Editorial Panel */}
        <aside className="banner-sheen relative hidden flex-col justify-between bg-[#171717] p-10 text-white lg:flex">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full border border-[#c6a77a]/25" />
          <div className="pointer-events-none absolute -bottom-24 left-8 h-60 w-60 rounded-full bg-[#c6a77a]/12 blur-3xl" />

          <div className="relative z-10">
            <BrandLogo light />
            <p className="mt-10 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#d2b991]">
              Welcome Back
            </p>
            <h2 className="mt-3 text-4xl font-medium leading-[1.05] tracking-[-0.04em]">
              Dress with{" "}
              <span className="text-gold-shimmer-dark font-serif font-normal italic">
                intention.
              </span>
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-6 text-white/60">
              Sign in to access your saved wishlist, track orders, and enjoy a
              seamless checkout experience.
            </p>
          </div>

          <div className="relative z-10 space-y-3 border-t border-white/10 pt-6 text-xs text-white/70">
            <div className="flex items-center gap-2.5">
              <Sparkles size={14} className="text-[#d2b991]" />
              <span>Curated styles for Men, Women, Boys, Girls & Baby</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Truck size={14} className="text-[#d2b991]" />
              <span>Free delivery on orders above ₹999</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck size={14} className="text-[#d2b991]" />
              <span>Protected session authentication & easy returns</span>
            </div>
          </div>
        </aside>

        {/* Right Form Panel */}
        <section className="p-6 sm:p-10 lg:p-12">
          <div className="mb-7 flex justify-center lg:hidden">
            <BrandLogo compact />
          </div>

          <div className="mb-7">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#c6a77a]/40 bg-[#f7f3ec] text-[#8c6b3f]">
              <LockKeyhole size={19} />
            </div>
            <h1 className="text-3xl font-semibold tracking-[-0.04em] text-[#171717]">
              Sign in
            </h1>
            <p className="mt-1.5 text-sm text-muted">
              Continue to your ELYVANTRE account.
            </p>
          </div>

          {registered && !error && (
            <div
              role="status"
              className="mb-5 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
            >
              <CheckCircle2 size={17} className="shrink-0" />
              <span>Account created successfully. Please sign in.</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-[#201e1b]"
              >
                Email address
              </label>
              <div className="relative">
                <Mail
                  size={17}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (error) setError("");
                  }}
                  placeholder="you@example.com"
                  disabled={isSubmitting}
                  className="h-12 w-full rounded-xl border border-border bg-white pl-11 pr-4 text-sm outline-none transition focus:border-[#c6a77a] focus:ring-2 focus:ring-[#c6a77a]/20 disabled:cursor-not-allowed disabled:bg-secondary"
                />
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <label
                  htmlFor="password"
                  className="text-xs font-semibold uppercase tracking-[0.12em] text-[#201e1b]"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowForgotHelp((prev) => !prev)}
                  className="text-xs font-medium text-[#8c6b3f] hover:underline"
                >
                  Forgot password?
                </button>
              </div>

              <div className="relative">
                <LockKeyhole
                  size={17}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (error) setError("");
                  }}
                  placeholder="Enter your password"
                  disabled={isSubmitting}
                  className="h-12 w-full rounded-xl border border-border bg-white pl-11 pr-12 text-sm outline-none transition focus:border-[#c6a77a] focus:ring-2 focus:ring-[#c6a77a]/20 disabled:cursor-not-allowed disabled:bg-secondary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={isSubmitting}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition hover:bg-secondary hover:text-foreground"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>

              {showForgotHelp && (
                <div className="animate-dropdown-in mt-2.5 rounded-xl border border-[#e7e1d7] bg-[#faf9f7] px-3.5 py-2.5 text-xs leading-5 text-muted">
                  Self-service password reset isn’t enabled yet. Reach out via{" "}
                  <Link
                    href="/contact"
                    className="font-semibold text-[#8c6b3f] underline underline-offset-2"
                  >
                    Customer Support
                  </Link>{" "}
                  for assistance.
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-gloss-auto flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#171717] px-5 text-xs font-semibold uppercase tracking-[0.14em] text-[#f3e6cc] shadow-lg shadow-black/15 transition hover:bg-[#2d2720] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle size={16} className="animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign in
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>

          <div className="mt-7 border-t border-border pt-6 text-center">
            <p className="text-sm text-muted">
              New to ELYVANTRE?{" "}
              <Link
                href={registerHref}
                className="font-semibold text-[#8c6b3f] underline-offset-4 hover:underline"
              >
                Create an account
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
