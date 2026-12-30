"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Users,
  Search,
  ShoppingBag,
  IndianRupee,
  UserRound,
  Mail,
  Phone,
  CalendarDays,
  RefreshCw,
  Eye,
  X,
} from "lucide-react";

import {
  getCustomers,
  getCustomerDetails,
  getCustomerStats,
  type Customer,
  type CustomerPage,
  type CustomerDetails,
  type CustomerStats
} from "@/services/customerService";

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value || 0);

const date = (value: string) =>
  new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

export default function CustomersPage() {
  const [data, setData] = useState<CustomerPage | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedCustomer, setSelectedCustomer] =
    useState<Customer | null>(null);

  const [details, setDetails] = useState<CustomerDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [stats, setStats] = useState<CustomerStats | null>(null);

  const loadCustomers = useCallback(async () => {
  setLoading(true);
  setError("");

  try {
    const [customerResult, statsResult] = await Promise.all([
      getCustomers(search, page, 10),
      getCustomerStats(),
    ]);

    setData(customerResult);
    setStats(statsResult);
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Unable to load customer data"
    );
  } finally {
    setLoading(false);
  }
}, [search, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCustomers();
    }, 300);

    return () => clearTimeout(timer);
  }, [loadCustomers]);

  const openCustomer = async (customer: Customer) => {
    setSelectedCustomer(customer);
    setDetails(null);
    setDetailsLoading(true);

    try {
      const result = await getCustomerDetails(customer.id);
      setDetails(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load customer details"
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  const closeCustomer = () => {
    setSelectedCustomer(null);
    setDetails(null);
  };

  const customers = data?.content ?? [];

  const totalCustomers = data?.totalElements ?? 0;

  const returningCustomers = customers.filter(
    (customer) => customer.customerType === "RETURNING"
  ).length;

  const newCustomers = customers.filter(
    (customer) => customer.customerType === "NEW"
  ).length;
  
  const statsData = stats || { totalCustomers: 0, newCustomers: 0, returningCustomers: 0 };

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-7">

        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              href="/admin"
              className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900"
            >
              <ArrowLeft size={16} />
              Back to Dashboard
            </Link>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Customer Management
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Manage registered customers and view their purchase history.
            </p>
          </div>

          <button
            onClick={loadCustomers}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard
            title="Total Registered Customers"
            value={statsData.totalCustomers.toLocaleString("en-IN")}
            icon={<Users size={21} />}
            description="Matching customer records"
          />

          <StatCard
            title="New Customers"
            value={statsData.newCustomers.toLocaleString("en-IN")}
            icon={<UserRound size={21} />}
            description="One or zero orders"
          />

          <StatCard
            title="Returning Customers"
            value={statsData.returningCustomers.toLocaleString("en-IN")}
            icon={<ShoppingBag size={21} />}
            description="More than one order"
          />
        </div>

        {/* Customer Table */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Registered Customers
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Search by customer name, email or phone.
              </p>
            </div>

            <div className="relative w-full sm:max-w-sm">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(0);
                }}
                placeholder="Search customers..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-50"
              />
            </div>
          </div>

          {error && (
            <div className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Mobile Customer Cards */}
<div className="divide-y divide-slate-100 md:hidden">
  {loading ? (
    <div className="p-8 text-center text-sm text-slate-500">
      Loading customers...
    </div>
  ) : customers.length === 0 ? (
    <div className="p-8 text-center text-sm text-slate-500">
      No customers found.
    </div>
  ) : (
    customers.map((customer) => (
      <div key={customer.id} className="space-y-4 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-50 font-bold text-indigo-600">
            {customer.firstName?.charAt(0)?.toUpperCase()}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate font-bold text-slate-900">
              {customer.fullName}
            </p>
            <p className="text-xs text-slate-400">
              Customer #{customer.id}
            </p>
          </div>

          <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
            customer.customerType === "RETURNING"
              ? "bg-emerald-50 text-emerald-700"
              : "bg-blue-50 text-blue-700"
          }`}>
            {customer.customerType === "RETURNING" ? "Returning" : "New"}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0 rounded-xl bg-slate-50 p-3">
            <p className="text-xs text-slate-400">Orders</p>
            <p className="mt-1 font-bold text-slate-900">
              {customer.totalOrders}
            </p>
          </div>

          <div className="min-w-0 rounded-xl bg-slate-50 p-3">
            <p className="text-xs text-slate-400">Lifetime Spending</p>
            <p className="mt-1 break-words font-bold text-slate-900">
              {money(customer.lifetimeSpending)}
            </p>
          </div>
        </div>

        <div className="space-y-2 text-sm">
          <p className="break-all text-slate-600">
            <Mail size={14} className="mr-2 inline" />
            {customer.email}
          </p>

          <p className="text-slate-600">
            <Phone size={14} className="mr-2 inline" />
            {customer.phone}
          </p>

          <p className="text-xs text-slate-400">
            <CalendarDays size={13} className="mr-2 inline" />
            Joined {date(customer.joinedAt)}
          </p>
        </div>

        <button
          onClick={() => openCustomer(customer)}
          className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          View Customer Details
        </button>
      </div>
    ))
  )}
</div>

{/* Desktop Customer Table */}
<div className="hidden overflow-x-auto md:block">
  {<div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">Customer</th>
                  <th className="px-5 py-4 font-semibold">Contact</th>
                  <th className="px-5 py-4 font-semibold">Orders</th>
                  <th className="px-5 py-4 font-semibold">Lifetime Spending</th>
                  <th className="px-5 py-4 font-semibold">Customer Type</th>
                  <th className="px-5 py-4 font-semibold">Joined</th>
                  <th className="px-5 py-4 text-right font-semibold">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-16 text-center text-sm text-slate-500">
                      Loading customers...
                    </td>
                  </tr>
                ) : customers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-16 text-center">
                      <Users className="mx-auto mb-3 text-slate-300" size={32} />
                      <p className="font-semibold text-slate-700">
                        No customers found
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        Try another search term.
                      </p>
                    </td>
                  </tr>
                ) : (
                  customers.map((customer) => (
                    <tr
                      key={customer.id}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-50 font-bold text-indigo-600">
                            {customer.firstName?.charAt(0)?.toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">
                              {customer.fullName}
                            </p>
                            <p className="text-xs text-slate-400">
                              Customer #{customer.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm text-slate-700">
                          {customer.email}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {customer.phone}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-sm font-semibold text-slate-700">
                        {customer.totalOrders}
                      </td>

                      <td className="px-5 py-4 text-sm font-bold text-slate-900">
                        {money(customer.lifetimeSpending)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            customer.customerType === "RETURNING"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-blue-50 text-blue-700"
                          }`}
                        >
                          {customer.customerType === "RETURNING"
                            ? "Returning"
                            : "New"}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-500">
                        {date(customer.joinedAt)}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => openCustomer(customer)}
                          className="inline-flex items-center gap-2 rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                        >
                          <Eye size={14} />
                          View
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>}
</div>

          

          

          {/* Pagination */}
          <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500">
              Showing {customers.length} of {totalCustomers} customers
            </p>

            <div className="flex items-center gap-3">
              <span className="text-sm text-slate-500">
                Page {data ? data.number + 1 : 1} of {data?.totalPages || 1}
              </span>

              <button
                disabled={!data || data.first || loading}
                onClick={() => setPage((current) => Math.max(0, current - 1))}
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                aria-label="Previous page"
              >
                <ArrowLeft size={17} />
              </button>

              <button
                disabled={!data || data.last || loading}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                aria-label="Next page"
              >
                <ArrowRight size={17} />
              </button>
            </div>
          </div>
        </section>

        <p className="text-xs text-slate-400">
          Lifetime spending excludes cancelled orders. Customer records are
          read-only in this module.
        </p>
      </div>

      {/* Customer Details Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-3 backdrop-blur-sm sm:p-6">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white p-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Customer Profile
                </h2>
                <p className="text-xs text-slate-500">
                  Customer #{selectedCustomer.id}
                </p>
              </div>

              <button
                onClick={closeCustomer}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                aria-label="Close customer details"
              >
                <X size={20} />
              </button>
            </div>

            {detailsLoading ? (
              <div className="p-16 text-center text-sm text-slate-500">
                Loading customer profile...
              </div>
            ) : details ? (
              <div className="space-y-6 p-5">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-xl font-bold text-indigo-600">
                    {details.customer.firstName?.charAt(0)?.toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">
                      {details.customer.fullName}
                    </h3>
                    <p className="text-sm text-slate-500">
                      Joined {date(details.customer.joinedAt)}
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <InfoCard
                    icon={<Mail size={17} />}
                    label="Email"
                    value={details.customer.email}
                  />
                  <InfoCard
                    icon={<Phone size={17} />}
                    label="Phone"
                    value={details.customer.phone}
                  />
                  <InfoCard
                    icon={<ShoppingBag size={17} />}
                    label="Non-cancelled orders"
                    value={String(details.nonCancelledOrders)}
                  />
                  <InfoCard
                    icon={<IndianRupee size={17} />}
                    label="Lifetime spending"
                    value={money(details.lifetimeSpending)}
                  />
                </div>

                <div>
                  <h3 className="mb-3 font-bold text-slate-900">
                    Order History
                  </h3>

                  {details.orders.content.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
                      This customer has not placed any orders.
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                      <table className="w-full min-w-[600px] text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                          <tr>
                            <th className="px-4 py-3">Order</th>
                            <th className="px-4 py-3">Date</th>
                            <th className="px-4 py-3">Amount</th>
                            <th className="px-4 py-3">Payment</th>
                            <th className="px-4 py-3">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {details.orders.content.map((order) => (
                            <tr key={order.id}>
                              <td className="px-4 py-3 font-semibold text-slate-800">
                                {order.orderNumber}
                              </td>
                              <td className="px-4 py-3 text-slate-500">
                                {date(order.createdAt)}
                              </td>
                              <td className="px-4 py-3 font-semibold text-slate-800">
                                {money(order.total)}
                              </td>
                              <td className="px-4 py-3 text-slate-500">
                                {order.paymentMethod}
                              </td>
                              <td className="px-4 py-3">
                                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                                  {order.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-10 text-center text-sm text-slate-500">
                Customer details could not be loaded.
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}

function StatCard({
  title,
  value,
  icon,
  description,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-400">{description}</p>
        </div>
        <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
          {icon}
        </div>
      </div>
    </div>
  );
}

function InfoCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 p-4">
      <div className="mb-2 flex items-center gap-2 text-slate-400">
        {icon}
        <span className="text-xs font-medium">{label}</span>
      </div>
      <p className="break-all text-sm font-semibold text-slate-800">
        {value}
      </p>
    </div>
  );
}