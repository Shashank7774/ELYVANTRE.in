"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Heart,
  LoaderCircle,
  LockKeyhole,
  Mail,
  Phone,
  ShieldCheck,
  ShoppingBag,
  User,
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

function getPasswordStrength(password: string): {
  score: number;
  label: string;
  barClass: string;
} {
  if (!password) return { score: 0, label: "", barClass: "bg-neutral-200" };
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 1) return { score: 1, label: "Weak", barClass: "bg-red-500" };
  if (score === 2) return { score: 2, label: "Fair", barClass: "bg-amber-500" };
  if (score === 3) return { score: 3, label: "Good", barClass: "bg-[#c6a77a]" };
  return { score: 4, label: "Strong", barClass: "bg-emerald-600" };
}

export default function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoading, isAuthenticated, register } = useAuth();

  const safeRedirectParam = getSafeRedirect(searchParams.get("redirect"));

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Redirect already authenticated users away from /register
  useEffect(() => {
    if (!isLoading && isAuthenticated && user) {
      const target =
        safeRedirectParam ?? (user.role === "ADMIN" ? "/admin" : "/account");
      router.replace(target);
    }
  }, [isLoading, isAuthenticated, user, safeRedirectParam, router]);

  const strength = useMemo(() => getPasswordStrength(password), [password]);
  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    setError("");

    const normalizedFirstName = firstName.trim();
    const normalizedLastName = lastName.trim();
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = phone.trim();

    if (!normalizedFirstName) {
      setError("Please enter your first name.");
      return;
    }
    if (!normalizedLastName) {
      setError("Please enter your last name.");
      return;
    }
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!/^[6-9][0-9]{9}$/.test(normalizedPhone)) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setIsSubmitting(true);
      await register({
        firstName: normalizedFirstName,
        lastName: normalizedLastName,
        email: normalizedEmail,
        phone: normalizedPhone,
        password,
      });

      const params = new URLSearchParams({
        registered: "true",
        email: normalizedEmail,
      });
      if (safeRedirectParam) {
        params.set("redirect", safeRedirectParam);
      }
      router.push(`/login?${params.toString()}`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create your account. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const loginHref = safeRedirectParam
    ? `/login?redirect=${encodeURIComponent(safeRedirectParam)}`
    : "/login";

  return (
    <main className="min-h-[calc(100vh-5rem)] bg-[#faf9f6] px-5 py-10 sm:px-8 lg:px-10 lg:py-14">
      <div className="animate-fade-up mx-auto grid max-w-5xl overflow-hidden rounded-[2rem] border border-[#e7e1d7] bg-white shadow-[0_30px_80px_-40px_rgba(32,30,27,0.3)] lg:grid-cols-[0.95fr_1.15fr]">
        {/* Left Glossy Charcoal Editorial Panel */}
        <aside className="banner-sheen relative hidden flex-col justify-between bg-[#171717] p-10 text-white lg:flex">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full border border-[#c6a77a]/25" />
          <div className="pointer-events-none absolute -bottom-24 left-8 h-60 w-60 rounded-full bg-[#c6a77a]/12 blur-3xl" />

          <div className="relative z-10">
            <BrandLogo light />
            <p className="mt-10 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#d2b991]">
              Join ELYVANTRE
            </p>
            <h2 className="mt-3 text-4xl font-medium leading-[1.05] tracking-[-0.04em]">
              Style made{" "}
              <span className="text-gold-shimmer-dark font-serif font-normal italic">
                personal.
              </span>
            </h2>
            <p className="mt-4 max-w-xs text-sm leading-6 text-white/60">
              Create your account once to save favourites, check out faster, and
              manage returns seamlessly.
            </p>
          </div>

          <div className="relative z-10 space-y-3 border-t border-white/10 pt-6 text-xs text-white/70">
            <div className="flex items-center gap-2.5">
              <Heart size={14} className="text-[#d2b991]" />
              <span>Save your favourite pieces across devices</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShoppingBag size={14} className="text-[#d2b991]" />
              <span>Faster checkout & live order tracking</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck size={14} className="text-[#d2b991]" />
              <span>Easy returns & size replacements</span>
            </div>
          </div>
        </aside>

        {/* Right Form Panel */}
        <section className="p-6 sm:p-10">
          <div className="mb-6 flex justify-center lg:hidden">
            <BrandLogo compact />
          </div>

          <div className="mb-6">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#c6a77a]/40 bg-[#f7f3ec] text-[#8c6b3f]">
              <User size={19} />
            </div>
            <h1 className="text-3xl font-semibold tracking-[-0.04em] text-[#171717]">
              Create account
            </h1>
            <p className="mt-1.5 text-sm text-muted">
              Join ELYVANTRE in under a minute.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="firstName"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-[#201e1b]"
                >
                  First name
                </label>
                <input
                  id="firstName"
                  name="firstName"
                  type="text"
                  autoComplete="given-name"
                  value={firstName}
                  onChange={(e) => {
                    setFirstName(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="First name"
                  disabled={isSubmitting}
                  className="h-11 w-full rounded-xl border border-border bg-white px-4 text-sm outline-none transition focus:border-[#c6a77a] focus:ring-2 focus:ring-[#c6a77a]/20 disabled:bg-secondary"
                />
              </div>

              <div>
                <label
                  htmlFor="lastName"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-[#201e1b]"
                >
                  Last name
                </label>
                <input
                  id="lastName"
                  name="lastName"
                  type="text"
                  autoComplete="family-name"
                  value={lastName}
                  onChange={(e) => {
                    setLastName(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="Last name"
                  disabled={isSubmitting}
                  className="h-11 w-full rounded-xl border border-border bg-white px-4 text-sm outline-none transition focus:border-[#c6a77a] focus:ring-2 focus:ring-[#c6a77a]/20 disabled:bg-secondary"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-[#201e1b]"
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
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="you@example.com"
                  disabled={isSubmitting}
                  className="h-11 w-full rounded-xl border border-border bg-white pl-11 pr-4 text-sm outline-none transition focus:border-[#c6a77a] focus:ring-2 focus:ring-[#c6a77a]/20 disabled:bg-secondary"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="phone"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-[#201e1b]"
              >
                Mobile number
              </label>
              <div className="relative">
                <Phone
                  size={17}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                />
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value.replace(/\D/g, ""));
                    if (error) setError("");
                  }}
                  placeholder="10-digit Indian mobile number"
                  disabled={isSubmitting}
                  className="h-11 w-full rounded-xl border border-border bg-white pl-11 pr-4 text-sm outline-none transition focus:border-[#c6a77a] focus:ring-2 focus:ring-[#c6a77a]/20 disabled:bg-secondary"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-[#201e1b]"
              >
                Password
              </label>
              <div className="relative">
                <LockKeyhole
                  size={17}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="At least 8 characters"
                  disabled={isSubmitting}
                  className="h-11 w-full rounded-xl border border-border bg-white pl-11 pr-12 text-sm outline-none transition focus:border-[#c6a77a] focus:ring-2 focus:ring-[#c6a77a]/20 disabled:bg-secondary"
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

              {/* Glossy Password Strength Meter */}
              {password.length > 0 && (
                <div className="mt-2 flex items-center gap-3">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#ebe6de]">
                    <div
                      className={`progress-gloss h-full rounded-full transition-all duration-300 ${strength.barClass}`}
                      style={{ width: `${(strength.score / 4) * 100}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-[#6f6252]">
                    {strength.label}
                  </span>
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.1em] text-[#201e1b]"
              >
                Confirm password
              </label>
              <div className="relative">
                <LockKeyhole
                  size={17}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                />
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="Re-enter password"
                  disabled={isSubmitting}
                  className="h-11 w-full rounded-xl border border-border bg-white pl-11 pr-12 text-sm outline-none transition focus:border-[#c6a77a] focus:ring-2 focus:ring-[#c6a77a]/20 disabled:bg-secondary"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  disabled={isSubmitting}
                  aria-label={
                    showConfirmPassword ? "Hide password" : "Show password"
                  }
                  className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition hover:bg-secondary hover:text-foreground"
                >
                  {showConfirmPassword ? (
                    <EyeOff size={17} />
                  ) : (
                    <Eye size={17} />
                  )}
                </button>
              </div>
              {confirmPassword.length > 0 && (
                <p
                  className={`mt-1.5 flex items-center gap-1 text-[11px] font-medium ${
                    passwordsMatch ? "text-emerald-700" : "text-red-600"
                  }`}
                >
                  {passwordsMatch ? (
                    <>
                      <Check size={12} /> Passwords match
                    </>
                  ) : (
                    "Passwords do not match yet"
                  )}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-gloss-auto mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#171717] px-5 text-xs font-semibold uppercase tracking-[0.14em] text-[#f3e6cc] shadow-lg shadow-black/15 transition hover:bg-[#2d2720] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle size={16} className="animate-spin" />
                  Creating account...
                </>
              ) : (
                <>
                  Create account
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 border-t border-border pt-5 text-center">
            <p className="text-sm text-muted">
              Already have an account?{" "}
              <Link
                href={loginHref}
                className="font-semibold text-[#8c6b3f] underline-offset-4 hover:underline"
              >
                Sign in
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
