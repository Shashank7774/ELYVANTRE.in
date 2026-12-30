"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Boxes,
  CheckCircle2,
  ClipboardList,
  Clock,
  IndianRupee,
  Package,
  PackageCheck,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingBag,
  Star,
  Tags,
  TicketPercent,
  TrendingDown,
  TrendingUp,
  Truck,
  Users,
  XCircle,
} from "lucide-react";

import SpotlightCard from "@/components/common/SpotlightCard";
import AdminRevenueComparePanel from "@/components/admin/AdminRevenueComparePanel";
import {
  getAdminDashboard,
  getAdminOrders,
  getAdminSalesAnalytics,
  type AdminDashboardResponse,
  type AdminOrder,
  type SalesAnalyticsPeriod,
  type SalesAnalyticsResponse,
} from "@/services/adminService";

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("en-IN");

function formatCurrency(value: number) {
  return currencyFormatter.format(Number.isFinite(value) ? value : 0);
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatPeriod(value: string, period: SalesAnalyticsPeriod) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  if (period === "year") {
    return date.toLocaleDateString("en-IN", { year: "numeric" });
  }
  if (period === "month") {
    return date.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
  }
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

type StatCardProps = {
  title: string;
  value: string | number;
  description: string;
  icon: React.ElementType;
  accent?: string;
  href?: string;
};

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  accent = "text-[#9a8060] bg-[#f4efe7]",
  href,
}: StatCardProps) {
  const card = (
    <SpotlightCard
      tilt={false}
      spotlightColor="rgba(198, 167, 122, 0.16)"
      className="h-full rounded-2xl border border-[#e7e1d7] bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#c6a77a]/60 hover:shadow-lg hover:shadow-black/[0.04]"
    >
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#777168]">
            {title}
          </p>
          <h3 className="mt-3 break-words text-2xl font-bold tracking-tight text-[#171717]">
            {value}
          </h3>
          <p className="mt-1.5 text-xs text-muted">{description}</p>
        </div>
        <div className={`shrink-0 rounded-xl p-3 ${accent}`}>
          <Icon size={20} />
        </div>
      </div>
    </SpotlightCard>
  );

  return href ? (
    <Link href={href} className="block h-full">
      {card}
    </Link>
  ) : (
    card
  );
}

function SkeletonCard() {
  return (
    <div className="rounded-2xl border border-[#e7e1d7] bg-white p-5 shadow-sm">
      <div className="skeleton-shimmer h-3 w-24 rounded-full" />
      <div className="skeleton-shimmer mt-4 h-8 w-32 rounded-full" />
      <div className="skeleton-shimmer mt-3 h-3 w-20 rounded-full" />
    </div>
  );
}

type TrendChartProps = {
  data: SalesAnalyticsResponse[];
  metric: "revenue" | "orders";
  period: SalesAnalyticsPeriod;
};

function TrendChart({ data, metric, period }: TrendChartProps) {
  const values = data.map((item) =>
    metric === "revenue" ? item.revenue : item.orderCount
  );
  const maxValue = Math.max(...values, 1);

  const points = data.map((item, index) => {
    const x = data.length <= 1 ? 400 : 40 + (index / (data.length - 1)) * 720;
    const value = metric === "revenue" ? item.revenue : item.orderCount;
    const y = 220 - (value / maxValue) * 180;
    return {
      x,
      y,
      value,
      period: item.period,
      revenue: item.revenue,
      orderCount: item.orderCount,
    };
  });

  const line = points.map((p) => `${p.x},${p.y}`).join(" ");
  const area = points.length ? `40,220 ${line} ${points[points.length - 1].x},220` : "";
  const strokeColor = metric === "revenue" ? "#9a8060" : "#171717";
  const gradientId = `elv-grad-${metric}`;

  const visibleLabels = points.filter((_, index) => {
    const step = Math.max(1, Math.ceil(points.length / 6));
    return index % step === 0 || index === points.length - 1;
  });

  return (
    <div className="min-w-0">
      <div className="mb-4 flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-[#201e1b]">
          {metric === "revenue" ? "Revenue Trend" : "Order Volume Trend"}
        </p>
        <span className="rounded-full bg-[#f4efe7] px-3 py-1 text-[11px] font-semibold text-[#6f604e]">
          {data.length} {data.length === 1 ? "data point" : "data points"}
        </span>
      </div>

      {points.length === 0 ? (
        <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-[#e5dfd5] bg-[#faf9f7] text-sm text-muted">
          No data available for this period yet.
        </div>
      ) : (
        <>
          <svg
            viewBox="0 0 800 260"
            className="h-auto w-full overflow-visible"
            role="img"
            aria-label={
              metric === "revenue" ? "Revenue trend chart" : "Order count trend chart"
            }
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={strokeColor} stopOpacity="0.24" />
                <stop offset="100%" stopColor={strokeColor} stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {[40, 85, 130, 175, 220].map((y) => (
              <line
                key={y}
                x1="40"
                y1={y}
                x2="760"
                y2={y}
                stroke="#ebe6de"
                strokeDasharray="5 5"
              />
            ))}

            {points.length === 1 ? (
              <rect
                x="384"
                y={points[0].y}
                width="32"
                height={Math.max(4, 220 - points[0].y)}
                rx="8"
                fill={strokeColor}
                opacity="0.85"
              />
            ) : (
              <>
                <polygon points={area} fill={`url(#${gradientId})`} />
                <polyline
                  points={line}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            )}

            {points.map((point, index) => (
              <circle
                key={`${point.period}-${index}`}
                cx={point.x}
                cy={point.y}
                r="5"
                fill={strokeColor}
                stroke="#ffffff"
                strokeWidth="2.5"
              >
                <title>
                  {formatPeriod(point.period, period)} |{" "}
                  {metric === "revenue"
                    ? formatCurrency(point.revenue)
                    : `${point.orderCount} orders`}
                </title>
              </circle>
            ))}
          </svg>

          <div className="mt-2 flex flex-wrap justify-between gap-3">
            {visibleLabels.map((point, index) => (
              <span
                key={`${point.period}-${index}`}
                className="text-xs text-muted"
              >
                {formatPeriod(point.period, period)}
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: AdminOrder["status"] }) {
  const styles: Record<string, string> = {
    PLACED: "bg-amber-50 text-amber-700 border-amber-200",
    CONFIRMED: "bg-blue-50 text-blue-700 border-blue-200",
    SHIPPED: "bg-violet-50 text-violet-700 border-violet-200",
    DELIVERED: "bg-emerald-50 text-emerald-700 border-emerald-200",
    CANCELLED: "bg-red-50 text-red-700 border-red-200",
  };

  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-[11px] font-semibold ${
        styles[status] ?? "border-neutral-200 bg-neutral-100 text-neutral-700"
      }`}
    >
      {status}
    </span>
  );
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminDashboardResponse | null>(null);
  const [salesData, setSalesData] = useState<SalesAnalyticsResponse[]>([]);
  const [recentOrders, setRecentOrders] = useState<AdminOrder[]>([]);
  const [salesPeriod, setSalesPeriod] = useState<SalesAnalyticsPeriod>("day");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [loading, setLoading] = useState(true);
  const [salesLoading, setSalesLoading] = useState(true);
  const [ordersLoading, setOrdersLoading] = useState(true);

  const [error, setError] = useState("");
  const [salesError, setSalesError] = useState("");
  const [ordersError, setOrdersError] = useState("");

  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const isFirstPeriodRef = useRef(true);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setStats(await getAdminDashboard());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load dashboard."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadSalesAnalytics = useCallback(
    async (period: SalesAnalyticsPeriod) => {
      setSalesLoading(true);
      setSalesError("");
      try {
        setSalesData(await getAdminSalesAnalytics(period));
      } catch (err) {
        setSalesError(
          err instanceof Error
            ? err.message
            : "Unable to load sales analytics."
        );
      } finally {
        setSalesLoading(false);
      }
    },
    []
  );

  const loadRecentOrders = useCallback(async () => {
    setOrdersLoading(true);
    setOrdersError("");
    try {
      const response = await getAdminOrders(0, 10);
      setRecentOrders(response.content ?? []);
    } catch (err) {
      setOrdersError(
        err instanceof Error ? err.message : "Unable to load recent orders."
      );
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      loadDashboard(),
      loadSalesAnalytics(salesPeriod),
      loadRecentOrders(),
    ]);
    setLastUpdated(new Date());
    setRefreshing(false);
  }, [loadDashboard, loadSalesAnalytics, loadRecentOrders, salesPeriod]);

  // Single initial mount fetch (fixes duplicate analytics request bug!)
  useEffect(() => {
    void Promise.all([
      loadDashboard(),
      loadSalesAnalytics("day"),
      loadRecentOrders(),
    ]).then(() => setLastUpdated(new Date()));
  }, [loadDashboard, loadSalesAnalytics, loadRecentOrders]);

  // Re-fetch analytics only when period changes after initial mount
  useEffect(() => {
    if (isFirstPeriodRef.current) {
      isFirstPeriodRef.current = false;
      return;
    }
    void loadSalesAnalytics(salesPeriod);
  }, [salesPeriod, loadSalesAnalytics]);

  const analyticsRevenue = useMemo(
    () => salesData.reduce((sum, item) => sum + Number(item.revenue || 0), 0),
    [salesData]
  );

  const analyticsOrders = useMemo(
    () => salesData.reduce((sum, item) => sum + Number(item.orderCount || 0), 0),
    [salesData]
  );

  const averageOrderValue =
    analyticsOrders > 0 ? analyticsRevenue / analyticsOrders : 0;

  const growth = useMemo(() => {
    if (salesData.length < 2) return null;
    const sorted = [...salesData].sort(
      (a, b) => new Date(a.period).getTime() - new Date(b.period).getTime()
    );
    const previous = sorted[sorted.length - 2].revenue;
    const current = sorted[sorted.length - 1].revenue;
    if (previous === 0) return null;
    return ((current - previous) / previous) * 100;
  }, [salesData]);

  const periodLabels: Record<SalesAnalyticsPeriod, string> = {
    day: "Last 30 Days",
    week: "Last 12 Weeks",
    month: "Last 12 Months",
    year: "Last 5 Years",
  };

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    return recentOrders.filter((order) => {
      const customer = `${order.firstName ?? ""} ${order.lastName ?? ""}`.toLowerCase();
      const matchesSearch =
        !query ||
        order.orderNumber.toLowerCase().includes(query) ||
        customer.includes(query) ||
        (order.email ?? "").toLowerCase().includes(query);
      const matchesStatus =
        statusFilter === "ALL" || order.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [recentOrders, search, statusFilter]);

  const orderStatuses = [
    { label: "Placed", value: stats?.placedOrders ?? 0, icon: Clock, color: "bg-amber-500", text: "text-amber-600" },
    { label: "Confirmed", value: stats?.confirmedOrders ?? 0, icon: ClipboardList, color: "bg-blue-500", text: "text-blue-600" },
    { label: "Shipped", value: stats?.shippedOrders ?? 0, icon: Truck, color: "bg-violet-500", text: "text-violet-600" },
    { label: "Delivered", value: stats?.deliveredOrders ?? 0, icon: CheckCircle2, color: "bg-emerald-500", text: "text-emerald-600" },
    { label: "Cancelled", value: stats?.cancelledOrders ?? 0, icon: XCircle, color: "bg-red-500", text: "text-red-600" },
  ];

  const quickActions = [
    { title: "Add Fashion Product", description: "Create product with size/color matrix", href: "/admin/products/fashion/new", icon: PlusCircle, badge: "text-[#9a8060] bg-[#f4efe7]" },
    { title: "Manage Products", description: "Edit prices, images, gallery & variants", href: "/admin/products", icon: Package, badge: "text-emerald-700 bg-emerald-50" },
    { title: "Manage Orders", description: "Review and update order statuses", href: "/admin/orders", icon: ShoppingBag, badge: "text-blue-700 bg-blue-50" },
    { title: "Inventory Health", description: "Adjust total & variant stock counts", href: "/admin/inventory", icon: Boxes, badge: "text-cyan-700 bg-cyan-50" },
    { title: "Customers", description: "View customer profiles & order value", href: "/admin/customers", icon: Users, badge: "text-purple-700 bg-purple-50" },
    { title: "Coupons", description: "Create promo codes & track usage", href: "/admin/coupons", icon: TicketPercent, badge: "text-[#9a8060] bg-[#f4efe7]" },
    { title: "Returns & Refunds", description: "Approve, inspect & refund returns", href: "/admin/returns", icon: RotateCcw, badge: "text-amber-700 bg-amber-50" },
    { title: "Replacements", description: "Review and dispatch size exchanges", href: "/admin/replacements", icon: PackageCheck, badge: "text-violet-700 bg-violet-50" },
    { title: "Reviews", description: "Moderate customer product ratings", href: "/admin/reviews", icon: Star, badge: "text-yellow-700 bg-yellow-50" },
    { title: "Suppliers", description: "Manage vendors & supply contacts", href: "/admin/suppliers", icon: Truck, badge: "text-teal-700 bg-teal-50" },
    { title: "Purchase Orders", description: "Track incoming restock orders", href: "/admin/purchase-orders", icon: ClipboardList, badge: "text-rose-700 bg-rose-50" },
  ];

  return (
    <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-7xl space-y-8">
        {/* GLOSSY HERO HEADER */}
        <section className="banner-sheen animate-fade-up relative overflow-hidden rounded-[2rem] bg-[#171717] px-6 py-8 text-white shadow-xl shadow-black/10 sm:px-9 sm:py-10">
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full border border-[#c6a77a]/25" />
          <div className="pointer-events-none absolute -bottom-24 right-20 h-56 w-56 rounded-full bg-[#c6a77a]/10 blur-3xl" />

          <div className="relative z-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#d2b991]">
                ELYVANTRE · Executive Overview
              </p>
              <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
                Store{" "}
                <span className="text-gold-shimmer-dark font-serif font-normal italic">
                  Dashboard.
                </span>
              </h1>
              <p className="mt-2 text-sm text-white/60">
                Monitor revenue, orders, inventory, and store operations in real time.
              </p>
              {lastUpdated && (
                <p className="mt-2 text-[11px] text-white/40">
                  Last synced: {lastUpdated.toLocaleTimeString("en-IN")}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/admin/products/fashion/new"
                className="btn-gloss-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#e9dfd0] px-5 py-3 text-xs font-semibold uppercase tracking-[0.1em] text-[#171717] shadow-md transition hover:bg-white"
              >
                <PlusCircle size={15} />
                Add Product
              </Link>
              <button
                type="button"
                onClick={refreshAll}
                disabled={refreshing}
                className="btn-gloss inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-5 py-3 text-xs font-semibold text-white backdrop-blur transition hover:bg-white/15 disabled:opacity-60"
              >
                <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
                {refreshing ? "Refreshing..." : "Refresh"}
              </button>
            </div>
          </div>
        </section>

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <p className="font-semibold">Dashboard statistics could not be loaded.</p>
            <p className="mt-1">{error}</p>
            <button onClick={loadDashboard} className="mt-2 font-semibold underline">
              Retry
            </button>
          </div>
        )}

        {/* BUSINESS OVERVIEW */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#201e1b]">Business Overview</h2>
            <span className="text-xs text-muted">Store lifetime metrics</span>
          </div>

          {loading && !stats ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : stats ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                title="Total Orders"
                value={numberFormatter.format(stats.totalOrders)}
                description="All orders received"
                icon={ShoppingBag}
                accent="text-[#9a8060] bg-[#f4efe7]"
                href="/admin/orders"
              />
              <StatCard
                title="Total Revenue"
                value={formatCurrency(stats.totalRevenue)}
                description="Excluding cancelled orders"
                icon={IndianRupee}
                accent="text-emerald-700 bg-emerald-50"
              />
              <StatCard
                title="Total Products"
                value={numberFormatter.format(stats.totalProducts)}
                description="Products in catalogue"
                icon={Package}
                accent="text-blue-700 bg-blue-50"
                href="/admin/products"
              />
              <StatCard
                title="Total Customers"
                value={numberFormatter.format(stats.totalCustomers)}
                description="Registered accounts"
                icon={Users}
                accent="text-purple-700 bg-purple-50"
                href="/admin/customers"
              />
            </div>
          ) : null}
        </section>

        {/* PERIOD COMPARISON & LIVE LOW-STOCK WATCHLIST */}
        <AdminRevenueComparePanel />

        {/* INVENTORY HEALTH */}
        {stats && (
          <section>
            <h2 className="mb-4 text-base font-bold text-[#201e1b]">
              Inventory Health
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                title="Total Stock Units"
                value={numberFormatter.format(stats.totalStockUnits)}
                description="Combined available inventory"
                icon={Boxes}
                accent="text-cyan-700 bg-cyan-50"
                href="/admin/inventory"
              />
              <StatCard
                title="Low Stock"
                value={stats.lowStockProducts}
                description="Products with 1–5 units"
                icon={AlertTriangle}
                accent="text-amber-700 bg-amber-50"
                href="/admin/inventory"
              />
              <StatCard
                title="Out of Stock"
                value={stats.outOfStockProducts}
                description="Products with zero stock"
                icon={XCircle}
                accent="text-red-700 bg-red-50"
                href="/admin/inventory"
              />
              <StatCard
                title="Categories"
                value={stats.totalCategories}
                description="Distinct product categories"
                icon={Tags}
                accent="text-[#9a8060] bg-[#f4efe7]"
                href="/admin/products"
              />
            </div>
          </section>
        )}

        {/* INVENTORY ALERTS (Clickable) */}
        {stats && (stats.lowStockProducts > 0 || stats.outOfStockProducts > 0) && (
          <section className="grid gap-4 sm:grid-cols-2">
            {stats.lowStockProducts > 0 && (
              <Link
                href="/admin/inventory"
                className="group flex items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-center gap-4">
                  <div className="rounded-xl bg-white p-3 shadow-sm">
                    <AlertTriangle className="text-amber-600" size={22} />
                  </div>
                  <div>
                    <p className="font-bold text-amber-900">Low Stock Warning</p>
                    <p className="mt-0.5 text-sm text-amber-800">
                      {stats.lowStockProducts} product(s) need restocking.
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="shrink-0 text-amber-700 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            )}

            {stats.outOfStockProducts > 0 && (
              <Link
                href="/admin/inventory"
                className="group flex items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-center gap-4">
                  <div className="rounded-xl bg-white p-3 shadow-sm">
                    <XCircle className="text-red-600" size={22} />
                  </div>
                  <div>
                    <p className="font-bold text-red-900">Out of Stock Alert</p>
                    <p className="mt-0.5 text-sm text-red-800">
                      {stats.outOfStockProducts} product(s) are unavailable.
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="shrink-0 text-red-700 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            )}
          </section>
        )}

        {/* SALES ANALYTICS */}
        <section>
          <div className="mb-4 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-base font-bold text-[#201e1b]">Sales Analytics</h2>
              <p className="mt-0.5 text-xs text-muted">
                Track revenue and order momentum over time.
              </p>
            </div>

            <div className="flex flex-wrap gap-1 rounded-full border border-[#e7e1d7] bg-white p-1 shadow-sm">
              {(["day", "week", "month", "year"] as const).map((period) => (
                <button
                  key={period}
                  type="button"
                  onClick={() => setSalesPeriod(period)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    salesPeriod === period
                      ? "bg-[#171717] text-[#f3e6cc] shadow-sm"
                      : "text-muted hover:bg-[#faf9f7] hover:text-black"
                  }`}
                >
                  {period === "day"
                    ? "Daily"
                    : period === "week"
                      ? "Weekly"
                      : period === "month"
                        ? "Monthly"
                        : "Yearly"}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#e7e1d7] bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-xl bg-[#f7f3ec] p-4">
                <p className="text-xs font-semibold text-[#8c704c]">Revenue</p>
                <p className="mt-2 text-2xl font-bold text-[#171717]">
                  {formatCurrency(analyticsRevenue)}
                </p>
                <p className="mt-1 text-xs text-muted">{periodLabels[salesPeriod]}</p>
              </div>
              <div className="rounded-xl bg-[#f3f3f2] p-4">
                <p className="text-xs font-semibold text-neutral-600">Orders</p>
                <p className="mt-2 text-2xl font-bold text-[#171717]">
                  {numberFormatter.format(analyticsOrders)}
                </p>
                <p className="mt-1 text-xs text-muted">Non-cancelled orders</p>
              </div>
              <div className="rounded-xl bg-emerald-50/80 p-4">
                <p className="text-xs font-semibold text-emerald-700">Avg. Order Value</p>
                <p className="mt-2 text-2xl font-bold text-[#171717]">
                  {formatCurrency(averageOrderValue)}
                </p>
                <p className="mt-1 text-xs text-muted">Revenue / Orders</p>
              </div>
              <div className="rounded-xl bg-amber-50/80 p-4">
                <p className="text-xs font-semibold text-amber-800">Latest Growth</p>
                <div className="mt-2 flex items-center gap-2">
                  {growth !== null && growth >= 0 ? (
                    <TrendingUp className="text-emerald-600" size={20} />
                  ) : growth !== null ? (
                    <TrendingDown className="text-red-600" size={20} />
                  ) : null}
                  <p className="text-2xl font-bold text-[#171717]">
                    {growth === null ? "—" : `${growth > 0 ? "+" : ""}${growth.toFixed(1)}%`}
                  </p>
                </div>
                <p className="mt-1 text-xs text-muted">vs previous period</p>
              </div>
            </div>

            {salesError && (
              <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                <p>{salesError}</p>
                <button
                  onClick={() => void loadSalesAnalytics(salesPeriod)}
                  className="mt-2 font-semibold underline"
                >
                  Retry analytics
                </button>
              </div>
            )}

            {salesLoading ? (
              <div className="space-y-5">
                <div className="skeleton-shimmer h-56 rounded-xl" />
                <div className="skeleton-shimmer h-56 rounded-xl" />
              </div>
            ) : !salesError ? (
              <div className="grid gap-10 xl:grid-cols-2">
                <TrendChart data={salesData} metric="revenue" period={salesPeriod} />
                <TrendChart data={salesData} metric="orders" period={salesPeriod} />
              </div>
            ) : null}
          </div>
        </section>

        {/* ORDER STATUS OVERVIEW */}
        {stats && (
          <section>
            <h2 className="mb-4 text-base font-bold text-[#201e1b]">
              Order Status Breakdown
            </h2>
            <div className="rounded-2xl border border-[#e7e1d7] bg-white p-5 shadow-sm sm:p-6">
              <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
                {orderStatuses.map((status) => {
                  const Icon = status.icon;
                  const percentage =
                    stats.totalOrders > 0
                      ? Math.min(100, (status.value / stats.totalOrders) * 100)
                      : 0;
                  return (
                    <div key={status.label}>
                      <div className="flex items-center gap-2">
                        <Icon size={17} className={status.text} />
                        <span className="text-xs font-medium text-muted">
                          {status.label}
                        </span>
                      </div>
                      <p className="mt-2.5 text-2xl font-bold text-[#171717]">
                        {status.value}
                      </p>
                      <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-[#f1efeb]">
                        <div
                          className={`progress-gloss h-full rounded-full transition-all duration-500 ${status.color}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <p className="mt-1 text-[11px] text-muted">
                        {percentage.toFixed(0)}%
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* RECENT ORDERS */}
        <section>
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-bold text-[#201e1b]">Recent Orders</h2>
              <p className="mt-0.5 text-xs text-muted">Latest 10 customer orders.</p>
            </div>
            <Link
              href="/admin/orders"
              className="btn-gloss inline-flex items-center justify-center gap-2 rounded-full bg-[#171717] px-5 py-2.5 text-xs font-semibold text-[#f3e6cc] shadow-sm transition hover:bg-[#2d2720]"
            >
              View All Orders
              <ArrowUpRight size={14} />
            </Link>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#e7e1d7] bg-white shadow-sm">
            <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row">
              <div className="relative flex-1">
                <Search
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search order, customer or email..."
                  className="w-full rounded-xl border border-border py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-[#9a8060]"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="rounded-xl border border-border bg-white px-4 py-2.5 text-sm outline-none focus:border-[#9a8060]"
              >
                <option value="ALL">All statuses</option>
                <option value="PLACED">Placed</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="SHIPPED">Shipped</option>
                <option value="DELIVERED">Delivered</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>

            {ordersLoading ? (
              <div className="space-y-3 p-6">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="skeleton-shimmer h-12 rounded-xl" />
                ))}
              </div>
            ) : ordersError ? (
              <div className="p-8 text-center">
                <p className="text-sm text-red-600">{ordersError}</p>
                <button
                  onClick={loadRecentOrders}
                  className="mt-3 text-sm font-semibold underline"
                >
                  Retry
                </button>
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="p-10 text-center">
                <ShoppingBag size={30} className="mx-auto text-neutral-300" />
                <p className="mt-3 font-semibold text-neutral-700">
                  No matching orders
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left">
                  <thead className="border-b border-border bg-[#faf9f7]">
                    <tr>
                      {["Order", "Customer", "Date", "Amount", "Payment", "Status"].map(
                        (heading) => (
                          <th
                            key={heading}
                            className="px-5 py-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted"
                          >
                            {heading}
                          </th>
                        )
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {filteredOrders.map((order) => {
                      const customerName =
                        `${order.firstName ?? ""} ${order.lastName ?? ""}`.trim() ||
                        "Customer";
                      return (
                        <tr
                          key={order.id}
                          className="transition hover:bg-[#faf9f7]"
                        >
                          <td className="px-5 py-4">
                            <Link
                              href="/admin/orders"
                              className="text-sm font-bold text-[#9a8060] hover:underline"
                            >
                              #{order.orderNumber}
                            </Link>
                          </td>
                          <td className="px-5 py-4">
                            <p className="text-sm font-semibold text-[#201e1b]">
                              {customerName}
                            </p>
                            <p className="mt-0.5 text-xs text-muted">
                              {order.email}
                            </p>
                          </td>
                          <td className="px-5 py-4 text-sm text-muted">
                            {formatDate(order.createdAt)}
                          </td>
                          <td className="px-5 py-4 text-sm font-bold text-[#171717]">
                            {formatCurrency(order.total)}
                          </td>
                          <td className="px-5 py-4 text-xs font-medium text-muted">
                            {order.paymentMethod}
                          </td>
                          <td className="px-5 py-4">
                            <StatusBadge status={order.status} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {!ordersLoading && !ordersError && (
              <div className="border-t border-border/70 bg-[#faf9f7] px-5 py-3 text-xs text-muted">
                Showing {filteredOrders.length} of {recentOrders.length} recent orders
              </div>
            )}
          </div>
        </section>

        {/* COMPLETE QUICK ACTIONS (All 10 Modules) */}
        <section>
          <h2 className="mb-4 text-base font-bold text-[#201e1b]">
            All Admin Modules
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {quickActions.map(({ title, description, href, icon: Icon, badge }) => (
              <Link key={href} href={href} className="group block h-full">
                <SpotlightCard
                  tilt={false}
                  spotlightColor="rgba(198, 167, 122, 0.16)"
                  className="h-full rounded-2xl border border-[#e7e1d7] bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#c6a77a] hover:shadow-md"
                >
                  <div className="relative z-10 flex h-full flex-col justify-between gap-4">
                    <div className="flex items-start justify-between">
                      <div className={`rounded-xl p-2.5 ${badge}`}>
                        <Icon size={19} />
                      </div>
                      <ArrowUpRight
                        size={17}
                        className="text-neutral-300 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#9a8060]"
                      />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#171717]">{title}</p>
                      <p className="mt-1 text-xs leading-5 text-muted">
                        {description}
                      </p>
                    </div>
                  </div>
                </SpotlightCard>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
