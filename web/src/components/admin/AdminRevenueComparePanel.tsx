"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

const API_BASE_URL = `${
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081"
}/api`;

type CompareResponse = {
  days: number;
  currentRevenue: number;
  previousRevenue: number;
  revenueChangePercent: number;
  currentOrders: number;
  previousOrders: number;
  ordersChangePercent: number;
};

type LowStockItem = {
  id: number;
  name: string;
  slug: string;
  brand: string;
  stock: number;
  price: number;
  imageUrl: string;
};

export default function AdminRevenueComparePanel() {
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const [compare, setCompare] = useState<CompareResponse | null>(null);
  const [lowStock, setLowStock] = useState<LowStockItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE_URL}/admin/dashboard/compare?days=${days}`, {
      credentials: "include",
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) setCompare(data);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [days]);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE_URL}/admin/dashboard/low-stock?threshold=5`, {
      credentials: "include",
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!cancelled && Array.isArray(data)) setLowStock(data);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  const revUp = (compare?.revenueChangePercent ?? 0) >= 0;
  const ordUp = (compare?.ordersChangePercent ?? 0) >= 0;

  return (
    <section className="grid gap-5 lg:grid-cols-12">
      {/* Period Comparison */}
      <div className="rounded-2xl border border-[#e7e1d7] bg-white p-6 shadow-sm lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9a8060]">
              Period Comparison
            </p>
            <h2 className="mt-1 text-base font-bold text-[#171717]">
              Revenue & Orders Growth
            </h2>
          </div>
          <div className="inline-flex rounded-full border border-border bg-[#faf8f4] p-0.5 text-xs font-semibold">
            {([7, 30, 90] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={`rounded-full px-3.5 py-1 transition ${
                  days === d ? "bg-[#171717] text-white" : "text-muted hover:text-black"
                }`}
              >
                {d}d
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#e7e1d7] bg-[#faf8f4] p-4">
            <p className="text-xs font-medium text-muted">
              Last {days} days revenue
            </p>
            <p className="mt-2 text-2xl font-bold text-[#171717]">
              ₹{Number(compare?.currentRevenue ?? 0).toLocaleString("en-IN")}
            </p>
            <div className="mt-2 flex items-center justify-between text-xs">
              <span className="text-muted">
                Prev: ₹{Number(compare?.previousRevenue ?? 0).toLocaleString("en-IN")}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${
                  revUp
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-red-100 text-red-700"
                }`}
              >
                {revUp ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                {revUp ? "+" : ""}
                {compare?.revenueChangePercent ?? 0}%
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-[#e7e1d7] bg-[#faf8f4] p-4">
            <p className="text-xs font-medium text-muted">
              Last {days} days orders
            </p>
            <p className="mt-2 text-2xl font-bold text-[#171717]">
              {compare?.currentOrders ?? 0}
            </p>
            <div className="mt-2 flex items-center justify-between text-xs">
              <span className="text-muted">
                Prev: {compare?.previousOrders ?? 0}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${
                  ordUp
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-red-100 text-red-700"
                }`}
              >
                {ordUp ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                {ordUp ? "+" : ""}
                {compare?.ordersChangePercent ?? 0}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Live Low-Stock Watchlist */}
      <div className="rounded-2xl border border-[#e7e1d7] bg-white p-6 shadow-sm lg:col-span-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle size={17} className="text-amber-600" />
            <h2 className="text-base font-bold text-[#171717]">
              Low-Stock Watchlist
            </h2>
          </div>
          <Link
            href="/admin/inventory"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#9a8060] hover:underline"
          >
            Manage <ArrowUpRight size={13} />
          </Link>
        </div>

        {lowStock.length === 0 ? (
          <p className="mt-6 text-center text-xs text-muted">
            All active products are comfortably stocked.
          </p>
        ) : (
          <ul className="mt-4 max-h-48 divide-y divide-border/70 overflow-y-auto">
            {lowStock.slice(0, 6).map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[#171717]">
                    {item.name}
                  </p>
                  <p className="text-muted">{item.brand}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 font-bold ${
                    item.stock === 0
                      ? "bg-red-100 text-red-700"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {item.stock === 0 ? "Out" : `${item.stock} left`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
