"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Boxes,
  ClipboardList,
  ExternalLink,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Package,
  PackageCheck,
  PlusCircle,
  RotateCcw,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Star,
  TicketPercent,
  Truck,
  Users,
  X,
} from "lucide-react";

import BrandLogo from "@/components/brand/BrandLogo";
import { useAuth } from "@/context/AuthContext";

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { name: "Dashboard", href: "/admin", icon: LayoutDashboard, exact: true },
    ],
  },
  {
    label: "Catalog",
    items: [
      { name: "Products", href: "/admin/products", icon: Package, exact: true },
      {
        name: "Add Fashion Product",
        href: "/admin/products/fashion/new",
        icon: PlusCircle,
        exact: true,
      },
      { name: "Inventory", href: "/admin/inventory", icon: Boxes, exact: false },
      { name: "Banners", href: "/admin/banners", icon: ImageIcon, exact: false },
    ],
  },
  {
    label: "Sales & Support",
    items: [
      { name: "Orders", href: "/admin/orders", icon: ShoppingBag, exact: false },
      { name: "Customers", href: "/admin/customers", icon: Users, exact: false },
      { name: "Coupons", href: "/admin/coupons", icon: TicketPercent, exact: false },
      { name: "Returns", href: "/admin/returns", icon: RotateCcw, exact: false },
      {
        name: "Replacements",
        href: "/admin/replacements",
        icon: PackageCheck,
        exact: false,
      },
      { name: "Reviews", href: "/admin/reviews", icon: Star, exact: false },
      { name: "Inbox & Newsletter", href: "/admin/inbox", icon: Inbox, exact: false },
      { name: "Settings", href: "/admin/settings", icon: Settings, exact: false },
    ],
  },
  {
    label: "Supply Chain",
    items: [
      { name: "Suppliers", href: "/admin/suppliers", icon: Truck, exact: false },
      {
        name: "Purchase Orders",
        href: "/admin/purchase-orders",
        icon: ClipboardList,
        exact: false,
      },
    ],
  },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Centralized Auth Guard for ALL /admin/** pages
  useEffect(() => {
    if (!isLoading && (!user || user.role !== "ADMIN")) {
      router.replace(user ? "/" : "/login");
    }
  }, [isLoading, user, router]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const handleLogout = async () => {
    if (loggingOut) return;
    try {
      setLoggingOut(true);
      await logout();
      router.replace("/login");
    } finally {
      setLoggingOut(false);
    }
  };

  if (isLoading || !user || user.role !== "ADMIN") {
    return (
      <main className="grid min-h-[70vh] place-items-center bg-[#faf9f7] px-5">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#171717] text-[#e0c69a] shadow-lg">
            <Loader2 size={22} className="animate-spin" />
          </div>
          <p className="text-sm font-medium text-[#6f6252]">
            Verifying admin access...
          </p>
        </div>
      </main>
    );
  }

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  const renderNav = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col justify-between">
      <div className="space-y-6 overflow-y-auto px-3 py-5">
        <div className="px-2">
          <BrandLogo href="/admin" light compact />
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#c6a77a]/30 bg-[#c6a77a]/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#e0c69a]">
            <ShieldCheck size={11} />
            Admin Workspace
          </div>
        </div>

        <nav aria-label="Admin navigation" className="space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">
                {group.label}
              </p>
              <div className="space-y-1">
                {group.items.map(({ name, href, icon: Icon, exact }) => {
                  const active = isActive(href, exact);
                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={onNavigate}
                      className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                        active
                          ? "btn-gloss bg-gradient-to-r from-[#c6a77a]/25 to-[#c6a77a]/10 text-[#f3e6cc] ring-1 ring-[#c6a77a]/35"
                          : "text-white/65 hover:bg-white/[0.06] hover:text-white"
                      }`}
                    >
                      <Icon
                        size={17}
                        className={
                          active
                            ? "text-[#e0c69a]"
                            : "text-white/45 transition group-hover:text-white/80"
                        }
                      />
                      <span className="truncate">{name}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-white/10 p-3">
        <div className="mb-2 flex items-center gap-3 rounded-xl bg-white/[0.05] px-3 py-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#c6a77a] text-xs font-bold text-[#171717]">
            {(user.firstName?.[0] || "A").toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white">
              {user.firstName} {user.lastName}
            </p>
            <p className="truncate text-[10px] text-white/45">{user.email}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <Link
            href="/"
            onClick={onNavigate}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 px-2 py-2 text-[11px] font-semibold text-white/75 transition hover:bg-white/10 hover:text-white"
          >
            <ExternalLink size={12} />
            Store
          </Link>
          <button
            type="button"
            disabled={loggingOut}
            onClick={() => void handleLogout()}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-red-400/20 px-2 py-2 text-[11px] font-semibold text-red-300 transition hover:bg-red-500/15 disabled:opacity-50"
          >
            <LogOut size={12} />
            {loggingOut ? "..." : "Logout"}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#faf9f7] lg:grid lg:grid-cols-[260px_1fr]">
      {/* Desktop Sticky Luxury Sidebar */}
      <aside className="hidden bg-[#171717] lg:sticky lg:top-[76px] lg:block lg:h-[calc(100vh-76px)]">
        {renderNav()}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-[90] flex bg-black/55 backdrop-blur-sm lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation drawer"
        >
          <aside className="h-[100dvh] w-72 max-w-[85vw] bg-[#171717] pb-[env(safe-area-inset-bottom)] shadow-2xl">
            <div className="flex justify-end px-3 pt-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close admin menu"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white"
              >
                <X size={18} />
              </button>
            </div>
            <div className="h-[calc(100%-52px)]">
              {renderNav(() => setSidebarOpen(false))}
            </div>
          </aside>
          <div className="flex-1" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-col">
        {/* Compact Admin Topbar */}
        <header className="sticky top-[76px] z-30 flex h-16 items-center justify-between gap-3 border-b border-[#e8e2d8] bg-white/92 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-white text-[#171717] lg:hidden"
            >
              <Menu size={19} />
            </button>
            <span className="hidden text-xs font-semibold uppercase tracking-[0.2em] text-[#9a8060] sm:inline">
              ELYVANTRE Control Panel
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/admin/products/fashion/new"
              className="btn-gloss inline-flex h-9 items-center gap-1.5 rounded-full bg-[#171717] px-4 text-xs font-semibold text-[#f3e6cc] shadow-sm transition hover:bg-[#2d2720]"
            >
              <PlusCircle size={14} />
              <span>Add Product</span>
            </Link>
            <Link
              href="/"
              className="hidden h-9 items-center gap-1.5 rounded-full border border-border bg-white px-3.5 text-xs font-semibold text-[#201e1b] transition hover:border-[#c6a77a] sm:inline-flex"
            >
              <ExternalLink size={13} />
              View Store
            </Link>
          </div>
        </header>

        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
