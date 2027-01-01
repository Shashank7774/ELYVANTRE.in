"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  Heart,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Mail,
  Package,
  Phone,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  User,
} from "lucide-react";

import ProtectedRoute from "@/components/common/ProtectedRoute";
import SpotlightCard from "@/components/common/SpotlightCard";
import { useAuth } from "@/context/AuthContext";
import { useWishlist } from "@/context/WishlistContext";
import { useCart } from "@/context/CartContext";
import { getMyOrders } from "@/services/orderService";
import SavedAddressesSection from "@/components/account/SavedAddressesSection";
import ProfileSecuritySection from "@/components/account/ProfileSecuritySection";

function formatPhone(phone?: string | null): string {
  if (!phone) return "Not added";
  const trimmed = phone.trim();
  if (!trimmed) return "Not added";
  if (trimmed.startsWith("+")) return trimmed;
  return `+91 ${trimmed}`;
}

export default function AccountPage() {
  return (
    <ProtectedRoute>
      <AccountContent />
    </ProtectedRoute>
  );
}

function AccountContent() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { itemCount: wishlistCount } = useWishlist();
  const { itemCount: bagCount, openCartDrawer } = useCart();

  const [orderCount, setOrderCount] = useState<number | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getMyOrders(0, 1)
      .then((res) => {
        if (!cancelled) {
          setOrderCount(res.totalElements ?? res.content?.length ?? 0);
        }
      })
      .catch(() => {
        if (!cancelled) setOrderCount(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    try {
      setIsLoggingOut(true);
      await logout();
      router.replace("/");
      router.refresh();
    } catch (error) {
      console.error("Logout failed:", error);
      setIsLoggingOut(false);
    }
  };

  if (!user) return null;

  const initials = `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`
    .trim()
    .toUpperCase() || "E";
  const isAdmin = user.role === "ADMIN";

  return (
    <main className="min-h-[calc(100vh-5rem)] bg-background px-4 py-6 sm:px-8 sm:py-10 lg:px-10 lg:py-14">
      <div className="mx-auto max-w-6xl space-y-5 sm:space-y-8">
        {/* Glossy Luxury Charcoal Hero */}
        <section className="banner-sheen animate-fade-up relative overflow-hidden rounded-2xl bg-[#171717] px-5 py-7 text-white shadow-xl shadow-black/15 sm:rounded-[2rem] sm:px-10 sm:py-12 sm:shadow-2xl">
          <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border border-[#c6a77a]/25" />
          <div className="pointer-events-none absolute -bottom-24 left-12 h-56 w-56 rounded-full bg-[#c6a77a]/10 blur-3xl" />

          <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center sm:gap-6">
            <div className="flex items-center gap-3.5 sm:gap-5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#c6a77a]/50 bg-gradient-to-br from-[#c6a77a] to-[#8c6b3f] text-base font-bold text-[#171717] shadow-lg sm:h-20 sm:w-20 sm:text-2xl">
                {initials}
              </div>

              <div>
                <nav
                  aria-label="Breadcrumb"
                  className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-white/55"
                >
                  <Link href="/" className="transition hover:text-white">
                    Home
                  </Link>
                  <ChevronRight size={12} />
                  <span className="text-[#e0c69a]">My Account</span>
                </nav>

                <h1 className="text-2xl font-semibold tracking-[-0.04em] sm:text-4xl">
                  Welcome back,{" "}
                  <span className="text-gold-shimmer-dark font-serif font-normal italic">
                    {user.firstName}.
                  </span>
                </h1>

                <p className="mt-1.5 text-sm text-white/60">
                  Manage your orders, wishlist, and profile details in one place.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-1.5 text-[11px] font-semibold text-emerald-300">
                <ShieldCheck size={13} />
                {isAdmin ? "Admin Account" : "Active Account"}
              </span>
              {isAdmin && (
                <Link
                  href="/admin"
                  className="btn-gloss-auto inline-flex items-center gap-1.5 rounded-full bg-[#e9dfd0] px-4 py-2 text-xs font-semibold text-[#171717] transition hover:bg-white"
                >
                  <LayoutDashboard size={14} />
                  Admin Panel
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* Live Account Snapshot */}
        <section className="animate-fade-up delay-75 grid gap-4 sm:grid-cols-3">
          <Link href="/account/orders" className="group block">
            <SpotlightCard
              tilt={false}
              spotlightColor="rgba(198, 167, 122, 0.16)"
              className="rounded-2xl border border-[#e7e1d7] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#c6a77a] hover:shadow-md"
            >
              <div className="relative z-10 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                    Total Orders
                  </p>
                  <p className="mt-2 text-3xl font-bold text-[#171717]">
                    {orderCount === null ? "—" : orderCount}
                  </p>
                </div>
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#f4efe7] text-[#9a8060]">
                  <Package size={20} />
                </span>
              </div>
            </SpotlightCard>
          </Link>

          <Link href="/wishlist" className="group block">
            <SpotlightCard
              tilt={false}
              spotlightColor="rgba(198, 167, 122, 0.16)"
              className="rounded-2xl border border-[#e7e1d7] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#c6a77a] hover:shadow-md"
            >
              <div className="relative z-10 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                    Saved Wishlist
                  </p>
                  <p className="mt-2 text-3xl font-bold text-[#171717]">
                    {wishlistCount}
                  </p>
                </div>
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#f5eeeb] text-[#9a5c5c]">
                  <Heart size={20} />
                </span>
              </div>
            </SpotlightCard>
          </Link>

          <button
            type="button"
            onClick={openCartDrawer}
            className="group block w-full text-left"
          >
            <SpotlightCard
              tilt={false}
              spotlightColor="rgba(198, 167, 122, 0.16)"
              className="rounded-2xl border border-[#e7e1d7] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#c6a77a] hover:shadow-md"
            >
              <div className="relative z-10 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                    Items in Bag
                  </p>
                  <p className="mt-2 text-3xl font-bold text-[#171717]">
                    {bagCount}
                  </p>
                </div>
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#f1efeb] text-[#171717]">
                  <ShoppingBag size={20} />
                </span>
              </div>
            </SpotlightCard>
          </button>
        </section>

        {/* Main 2-Column Content */}
        <div className="grid items-start gap-6 lg:grid-cols-[340px_1fr]">
          {/* Profile Details Card */}
          <section className="animate-fade-up delay-150 rounded-3xl border border-[#e7e1d7] bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2.5 border-b border-border/70 pb-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f4efe7] text-[#9a8060]">
                <User size={17} />
              </span>
              <h2 className="text-base font-bold text-[#171717]">
                Profile Details
              </h2>
            </div>

            <div className="mt-5 space-y-4 text-sm">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                  Full Name
                </p>
                <p className="mt-1 font-semibold text-[#201e1b]">
                  {user.firstName} {user.lastName}
                </p>
              </div>

              <div className="flex items-start gap-2.5">
                <Mail size={15} className="mt-0.5 shrink-0 text-[#9a8060]" />
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                    Email
                  </p>
                  <p className="mt-0.5 break-all font-medium text-[#201e1b]">
                    {user.email}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Phone size={15} className="mt-0.5 shrink-0 text-[#9a8060]" />
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                    Phone
                  </p>
                  <p className="mt-0.5 font-medium text-[#201e1b]">
                    {formatPhone(user.phone)}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 border-t border-border/70 pt-5">
              {confirmLogout ? (
                <div className="flex flex-col gap-2">
                  <p className="text-xs font-medium text-muted">
                    Sign out of your account?
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void handleLogout()}
                      disabled={isLoggingOut}
                      className="flex-1 rounded-full bg-red-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
                    >
                      {isLoggingOut ? "Signing out..." : "Yes, sign out"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmLogout(false)}
                      className="flex-1 rounded-full border border-border px-4 py-2.5 text-xs font-semibold transition hover:border-black"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmLogout(true)}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-red-200 text-xs font-semibold uppercase tracking-[0.1em] text-red-600 transition hover:bg-red-50"
                >
                  <LogOut size={15} />
                  Sign out
                </button>
              )}
            </div>
          </section>

          {/* Working Quick Links (Zero Broken 404 Links!) */}
          <section className="animate-fade-up delay-225 space-y-4">
            <h2 className="text-base font-bold text-[#201e1b]">
              Quick Access
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <AccountOption
                href="/account/orders"
                icon={<Package size={20} />}
                iconBg="bg-[#f4efe7] text-[#9a8060]"
                title="My Orders"
                description="Track shipments, cancel eligible orders, or request returns."
              />

              <AccountOption
                href="/wishlist"
                icon={<Heart size={20} />}
                iconBg="bg-[#f5eeeb] text-[#9a5c5c]"
                title="Wishlist"
                description="View and shop products you saved for later."
              />

              <AccountOption
                href="/returns"
                icon={<RotateCcw size={20} />}
                iconBg="bg-amber-50 text-amber-700"
                title="Returns & Refunds"
                description="Read return eligibility, replacement & refund timelines."
              />

              <AccountOption
                href="/faq"
                icon={<HelpCircle size={20} />}
                iconBg="bg-neutral-100 text-neutral-700"
                title="Help & FAQs"
                description="Quick answers about sizing, shipping & orders."
              />

              <AccountOption
                href="/shop"
                icon={<Sparkles size={20} />}
                iconBg="bg-[#f4efe7] text-[#9a8060]"
                title="Explore Collection"
                description="Discover new season styles across all departments."
              />

              {isAdmin && (
                <AccountOption
                  href="/admin"
                  icon={<LayoutDashboard size={20} />}
                  iconBg="bg-[#171717] text-[#f3e6cc]"
                  title="Admin Dashboard"
                  description="Manage products, orders, inventory, and analytics."
                />
              )}
            </div>
          </section>
        </div>

        {/* Edit Profile & Change Password */}
        <ProfileSecuritySection />

        {/* Saved Address Book */}
        <SavedAddressesSection />
      </div>
    </main>
  );
}

type AccountOptionProps = {
  href: string;
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  description: string;
};

function AccountOption({
  href,
  icon,
  iconBg,
  title,
  description,
}: AccountOptionProps) {
  return (
    <Link href={href} className="group block h-full">
      <SpotlightCard
        tilt={false}
        spotlightColor="rgba(198, 167, 122, 0.14)"
        className="flex h-full items-center justify-between rounded-2xl border border-[#e7e1d7] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#c6a77a] hover:shadow-md"
      >
        <div className="relative z-10 flex items-start gap-4">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconBg}`}
          >
            {icon}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#171717]">{title}</h3>
            <p className="mt-1 text-xs leading-5 text-muted">{description}</p>
          </div>
        </div>

        <ChevronRight
          size={18}
          className="relative z-10 shrink-0 text-neutral-300 transition-transform group-hover:translate-x-0.5 group-hover:text-[#9a8060]"
        />
      </SpotlightCard>
    </Link>
  );
}
