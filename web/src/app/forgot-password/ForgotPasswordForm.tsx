"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";

import BrandLogo from "@/components/brand/BrandLogo";
import {
  resetPasswordWithToken,
  sendPasswordResetOtp,
  verifyPasswordResetOtp,
} from "@/services/authService";

type Step = "email" | "otp" | "password" | "done";

export default function ForgotPasswordForm() {
  const router = useRouter();

  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const normalizedEmail = email.trim().toLowerCase();

  const handleSendOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (busy) return;
    setError("");
    setNotice("");

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    try {
      setBusy(true);
      const res = await sendPasswordResetOtp(normalizedEmail);
      setNotice(
        res.message ||
          "If an account exists with this email, a 6-digit OTP has been sent."
      );
      setOtpDigits(["", "", "", "", "", ""]);
      setCooldown(60);
      setStep("otp");
      window.setTimeout(() => inputRefs.current[0]?.focus(), 120);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to send OTP right now."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleOtpChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, "");
    if (cleaned.length > 1) {
      const next = [...otpDigits];
      for (let i = 0; i < 6; i++) {
        next[i] = cleaned[i] ?? next[i];
      }
      setOtpDigits(next);
      inputRefs.current[Math.min(cleaned.length, 5)]?.focus();
      return;
    }

    const next = [...otpDigits];
    next[index] = cleaned;
    setOtpDigits(next);
    if (error) setError("");
    if (cleaned && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError("");
    setNotice("");

    const otp = otpDigits.join("");
    if (!/^[0-9]{6}$/.test(otp)) {
      setError("Please enter the complete 6-digit OTP.");
      return;
    }

    try {
      setBusy(true);
      const res = await verifyPasswordResetOtp(normalizedEmail, otp);
      setResetToken(res.resetToken);
      setNotice("OTP verified! Now choose a strong new password.");
      setStep("password");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid OTP.");
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError("");
    setNotice("");

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setBusy(true);
      const res = await resetPasswordWithToken(
        normalizedEmail,
        resetToken,
        newPassword
      );
      setNotice(
        res.message || "Password reset successfully! You can now sign in."
      );
      setStep("done");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to reset password."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-5rem)] bg-[#faf9f6] px-4 py-10 sm:px-8 lg:px-10 lg:py-14">
      <div className="animate-fade-up mx-auto grid max-w-5xl overflow-hidden rounded-[2rem] border border-[#e7e1d7] bg-white shadow-[0_30px_80px_-40px_rgba(32,30,27,0.3)] lg:grid-cols-[1.02fr_1fr]">
        {/* Left Glossy Charcoal Editorial Panel */}
        <aside className="banner-sheen relative hidden flex-col justify-between bg-[#171717] p-10 text-white lg:flex">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full border border-[#c6a77a]/25" />
          <div className="pointer-events-none absolute -bottom-24 left-8 h-60 w-60 rounded-full bg-[#c6a77a]/12 blur-3xl" />

          <div className="relative z-10">
            <BrandLogo light />
            <p className="mt-10 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#d2b991]">
              Account Recovery
            </p>
            <h2 className="mt-3 text-4xl font-medium leading-[1.06] tracking-[-0.04em]">
              Quick, secure{" "}
              <span className="text-gold-shimmer-dark font-serif font-normal italic">
                recovery.
              </span>
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-6 text-white/60">
              Verify your email with a one-time 6-digit code and regain access
              to your ELYVANTRE account in seconds.
            </p>
          </div>

          <div className="relative z-10 space-y-3 border-t border-white/10 pt-6 text-xs text-white/70">
            <div className="flex items-center gap-2.5">
              <Mail size={14} className="text-[#d2b991]" />
              <span>One-time code sent straight to your email</span>
            </div>
            <div className="flex items-center gap-2.5">
              <KeyRound size={14} className="text-[#d2b991]" />
              <span>OTP expires automatically after 10 minutes</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck size={14} className="text-[#d2b991]" />
              <span>Encrypted verification & protected sessions</span>
            </div>
          </div>
        </aside>

        {/* Right Form Panel */}
        <section className="p-6 sm:p-10 lg:p-12">
          <div className="mb-6 flex items-center justify-between">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition hover:text-[#171717]"
            >
              <ArrowLeft size={14} /> Back to login
            </Link>

            <div className="flex items-center gap-1.5">
              {(["email", "otp", "password"] as const).map((s, idx) => {
                const currentIdx =
                  step === "email" ? 0 : step === "otp" ? 1 : step === "password" ? 2 : 3;
                return (
                  <span
                    key={s}
                    className={`h-1.5 rounded-full transition-all ${
                      idx <= currentIdx ? "w-6 bg-[#c6a77a]" : "w-2 bg-neutral-200"
                    }`}
                  />
                );
              })}
            </div>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-[#171717] sm:text-3xl">
            {step === "email" && "Forgot password?"}
            {step === "otp" && "Enter verification code"}
            {step === "password" && "Create new password"}
            {step === "done" && "Password updated!"}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {step === "email" &&
              "Enter your registered email address and we’ll send you a 6-digit OTP."}
            {step === "otp" && `We sent a 6-digit code to ${normalizedEmail}.`}
            {step === "password" && "Choose a strong password with at least 8 characters."}
            {step === "done" && "Your account is ready. Sign in with your new password."}
          </p>

          {notice && step !== "done" && (
            <div
              role="status"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs leading-5 text-emerald-800"
            >
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs leading-5 text-red-700"
            >
              {error}
            </div>
          )}

          {/* STEP 1: EMAIL */}
          {step === "email" && (
            <form onSubmit={handleSendOtp} className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="reset-email"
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
                    id="reset-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError("");
                    }}
                    placeholder="you@example.com"
                    disabled={busy}
                    className="h-12 w-full rounded-xl border border-border bg-white pl-11 pr-4 text-sm outline-none transition focus:border-[#c6a77a] focus:ring-2 focus:ring-[#c6a77a]/20 disabled:bg-secondary"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="btn-gloss-auto flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#171717] px-5 text-xs font-semibold uppercase tracking-[0.14em] text-[#f3e6cc] shadow-lg shadow-black/15 transition hover:bg-[#2d2720] disabled:opacity-60"
              >
                {busy ? (
                  <>
                    <LoaderCircle size={16} className="animate-spin" />
                    Sending OTP...
                  </>
                ) : (
                  <>
                    Send OTP
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
            </form>
          )}

          {/* STEP 2: 6-DIGIT OTP */}
          {step === "otp" && (
            <form onSubmit={handleVerifyOtp} className="mt-6 space-y-6">
              <div>
                <label className="mb-3 block text-xs font-semibold uppercase tracking-[0.12em] text-[#201e1b]">
                  6-Digit OTP
                </label>
                <div className="grid grid-cols-6 gap-2 sm:gap-3">
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        inputRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      autoComplete={idx === 0 ? "one-time-code" : "off"}
                      maxLength={6}
                      value={digit}
                      onChange={(e) => handleOtpChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      aria-label={`OTP digit ${idx + 1}`}
                      className="h-12 w-full rounded-xl border border-border bg-white text-center font-mono text-lg font-bold text-[#171717] outline-none transition focus:border-[#c6a77a] focus:ring-2 focus:ring-[#c6a77a]/25 sm:h-14"
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="btn-gloss-auto flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#171717] px-5 text-xs font-semibold uppercase tracking-[0.14em] text-[#f3e6cc] shadow-lg shadow-black/15 transition hover:bg-[#2d2720] disabled:opacity-60"
              >
                {busy ? (
                  <>
                    <LoaderCircle size={16} className="animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>
                    Verify OTP
                    <ArrowRight size={15} />
                  </>
                )}
              </button>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setStep("email");
                    setError("");
                    setNotice("");
                  }}
                  className="font-medium text-muted hover:text-[#171717]"
                >
                  Change email
                </button>

                <button
                  type="button"
                  disabled={cooldown > 0 || busy}
                  onClick={() => void handleSendOtp()}
                  className="font-semibold text-[#8c6b3f] hover:underline disabled:cursor-not-allowed disabled:text-muted disabled:no-underline"
                >
                  {cooldown > 0 ? `Resend OTP in ${cooldown}s` : "Resend OTP"}
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: NEW PASSWORD */}
          {step === "password" && (
            <form onSubmit={handleResetPassword} className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="new-password"
                  className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-[#201e1b]"
                >
                  New password
                </label>
                <div className="relative">
                  <LockKeyhole
                    size={17}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                  />
                  <input
                    id="new-password"
                    type={showNewPassword ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (error) setError("");
                    }}
                    placeholder="Minimum 8 characters"
                    disabled={busy}
                    className="h-12 w-full rounded-xl border border-border bg-white pl-11 pr-12 text-sm outline-none transition focus:border-[#c6a77a] focus:ring-2 focus:ring-[#c6a77a]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((p) => !p)}
                    aria-label={showNewPassword ? "Hide password" : "Show password"}
                    className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:bg-secondary"
                  >
                    {showNewPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="confirm-password"
                  className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-[#201e1b]"
                >
                  Confirm new password
                </label>
                <div className="relative">
                  <LockKeyhole
                    size={17}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                  />
                  <input
                    id="confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (error) setError("");
                    }}
                    placeholder="Re-enter your password"
                    disabled={busy}
                    className="h-12 w-full rounded-xl border border-border bg-white pl-11 pr-12 text-sm outline-none transition focus:border-[#c6a77a] focus:ring-2 focus:ring-[#c6a77a]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((p) => !p)}
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:bg-secondary"
                  >
                    {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="btn-gloss-auto flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#171717] px-5 text-xs font-semibold uppercase tracking-[0.14em] text-[#f3e6cc] shadow-lg shadow-black/15 transition hover:bg-[#2d2720] disabled:opacity-60"
              >
                {busy ? (
                  <>
                    <LoaderCircle size={16} className="animate-spin" />
                    Updating password...
                  </>
                ) : (
                  <>
                    Reset password
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
            </form>
          )}

          {/* STEP 4: SUCCESS */}
          {step === "done" && (
            <div className="mt-6 space-y-5">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
                <CheckCircle2 size={36} className="mx-auto text-emerald-600" />
                <p className="mt-3 text-sm font-semibold text-emerald-900">
                  {notice}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  router.replace(
                    `/login?email=${encodeURIComponent(normalizedEmail)}`
                  )
                }
                className="btn-gloss-auto flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#171717] px-5 text-xs font-semibold uppercase tracking-[0.14em] text-[#f3e6cc] shadow-lg shadow-black/15"
              >
                Go to Sign in
                <ArrowRight size={15} />
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
