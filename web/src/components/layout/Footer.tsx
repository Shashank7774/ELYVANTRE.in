"use client";

import Link from "next/link";
import { useState } from "react";
import { Mail, MapPin } from "lucide-react";
import { FaFacebookF, FaInstagram, FaXTwitter } from "react-icons/fa6";
import BrandLogo from "@/components/brand/BrandLogo";

const shopLinks = [
  { name: "All Products", href: "/shop" },
  { name: "Men’s Wear", href: "/mens-wear" },
  { name: "Women’s Wear", href: "/womens-wear" },
  { name: "Boys Wear", href: "/boys-wear" },
  { name: "Girls Wear", href: "/girls-wear" },
  { name: "Baby Wear", href: "/baby-wear" },
  { name: "Deals", href: "/deals" },
];

const supportLinks = [
  { name: "Contact Us", href: "/contact" },
  { name: "Shipping & Delivery", href: "/shipping" },
  { name: "Returns & Refunds", href: "/returns" },
  { name: "FAQs", href: "/faq" },
  { name: "Track Order", href: "/account/orders" },
];

const companyLinks = [
  { name: "About Us", href: "/about" },
  { name: "Privacy Policy", href: "/privacy" },
  { name: "Terms & Conditions", href: "/terms" },
];

const socialLinks = [
  {
    name: "Instagram",
    href: process.env.NEXT_PUBLIC_INSTAGRAM_URL,
    icon: FaInstagram,
  },
  {
    name: "Facebook",
    href: process.env.NEXT_PUBLIC_FACEBOOK_URL,
    icon: FaFacebookF,
  },
  {
    name: "X",
    href: process.env.NEXT_PUBLIC_X_URL,
    icon: FaXTwitter,
  },
];

export default function Footer() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error" | "">("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || submitting) return;

    const apiBase = `${
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081"
    }/api`;

    try {
      setSubmitting(true);
      setMessage("");
      setMessageType("");

      await fetch(`${apiBase}/auth/csrf`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      const cookie = document.cookie
        .split(";")
        .find((entry) => entry.trim().startsWith("XSRF-TOKEN="));
      const csrfHeaders: Record<string, string> = cookie
        ? {
            "X-XSRF-TOKEN": decodeURIComponent(
              cookie.split("=").slice(1).join("=").trim()
            ),
          }
        : {};

      const res = await fetch(`${apiBase}/newsletter/subscribe`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", ...csrfHeaders },
        body: JSON.stringify({ email: cleaned }),
      });
      const data = (await res.json().catch(() => null)) as { message?: string } | null;
      if (!res.ok) {
        throw new Error(data?.message || "Unable to subscribe right now.");
      }
      setMessage(
        data?.message || "Thank you for subscribing to ELYVANTRE updates!"
      );
      setMessageType("success");
      setEmail("");
    } catch (err) {
      setMessage(
        err instanceof Error ? err.message : "Unable to subscribe right now."
      );
      setMessageType("error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#171717] text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-10">
        {/* Newsletter */}
        <div className="border-b border-white/10 py-9 sm:py-14 lg:py-16">
          <div className="grid gap-5 sm:gap-8 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45 sm:mb-3 sm:text-xs">
                Stay in the loop
              </p>

              <h2 className="max-w-lg text-2xl font-semibold tracking-[-0.04em] sm:text-4xl">
                Discover your next favourite style.
              </h2>

              <p className="mt-2 max-w-md text-xs leading-5 text-white/50 sm:mt-3 sm:text-sm sm:leading-6">
                Be the first to explore new collections, latest arrivals and
                exclusive offers from ELYVANTRE.
              </p>
            </div>

            <div>
              <form
                onSubmit={handleSubscribe}
                className="flex max-w-xl flex-col gap-3 sm:flex-row"
              >
                <div className="flex h-12 flex-1 items-center rounded-full border border-white/15 bg-white/5 px-4">
                  <Mail size={17} className="shrink-0 text-white/45" />

                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setMessage("");
                    }}
                    placeholder="Enter your email"
                    required
                    className="ml-3 w-full bg-transparent text-sm outline-none placeholder:text-white/35"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="h-12 rounded-full bg-white px-6 text-sm font-semibold text-black transition hover:bg-white/90 disabled:opacity-60"
                >
                  {submitting ? "Saving..." : "Subscribe"}
                </button>
              </form>

              {message && (
                <p
                  className={`mt-3 text-xs ${
                    messageType === "error"
                      ? "text-red-300"
                      : messageType === "success"
                      ? "text-emerald-300"
                      : "text-white/50"
                  }`}
                >
                  {message}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Main Footer */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 py-10 sm:py-14 lg:grid-cols-5 lg:gap-12 lg:py-16">
          {/* Brand */}
          <div className="col-span-2 lg:col-span-2">
            <BrandLogo light />

            <p className="mt-5 max-w-sm text-sm leading-6 text-white/50">
              Fashion for men, women, boys, girls and little ones — made to fit your everyday style.
            </p>

            <div className="mt-6 space-y-3 text-sm text-white/50">
              <div className="flex items-center gap-3">
                <MapPin size={16} />
                <span>India</span>
              </div>

              {process.env.NEXT_PUBLIC_SUPPORT_EMAIL && (
                <a
                  href={`mailto:${process.env.NEXT_PUBLIC_SUPPORT_EMAIL}`}
                  className="flex items-center gap-3 transition hover:text-white"
                >
                  <Mail size={16} />
                  <span>{process.env.NEXT_PUBLIC_SUPPORT_EMAIL}</span>
                </a>
              )}
            </div>

            {/* Social Links */}
            <div className="mt-7 flex items-center gap-2">
              {socialLinks
                .filter((social) => social.href)
                .map((social) => {
                  const Icon = social.icon;

                  return (
                    <a
                      key={social.name}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={social.name}
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 transition hover:bg-white hover:text-black"
                    >
                      <Icon size={17} />
                    </a>
                  );
                })}
            </div>
          </div>

          <FooterColumn title="Explore" links={shopLinks} />
          <FooterColumn title="Customer Care" links={supportLinks} />
          <FooterColumn title="Company" links={companyLinks} />
        </div>

        {/* Bottom */}
        <div className="flex flex-col gap-5 border-t border-white/10 py-6 text-xs text-white/40 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} ELYVANTRE. All rights reserved.</p>

          <div className="flex flex-wrap gap-5">
            <span>Secure Shopping</span>
            <span>Customer Support</span>
            <span>Easy Returns</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

type FooterColumnProps = {
  title: string;
  links: {
    name: string;
    href: string;
  }[];
};

function FooterColumn({ title, links }: FooterColumnProps) {
  return (
    <div>
      <h3 className="text-sm font-semibold">{title}</h3>

      <ul className="mt-5 space-y-3">
        {links.map((link) => (
          <li key={link.name}>
            <Link
              href={link.href}
              className="text-sm text-white/45 transition hover:text-white"
            >
              {link.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
