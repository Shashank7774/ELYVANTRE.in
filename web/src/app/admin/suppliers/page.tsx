
"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  Phone,
  Mail,
  MapPin,
  Loader2,
  Users,
  CheckCircle2,
  AlertCircle,
  Eye,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";

import {
  getSuppliers,
  createSupplier,
  updateSupplier,
  deactivateSupplier,
  type Supplier,
  type SupplierRequest,
} from "@/services/supplierService";

const PAGE_SIZE = 10;

type SupplierForm = {
  name: string;
  companyName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  gstNumber: string;
  active: boolean;
};

const emptyForm: SupplierForm = {
  name: "",
  companyName: "",
  phone: "",
  email: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  gstNumber: "",
  active: true,
};

function formatDate(value?: string) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function AdminSuppliersPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();

  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const [showModal, setShowModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [viewingSupplier, setViewingSupplier] = useState<Supplier | null>(null);

  const [form, setForm] = useState<SupplierForm>(emptyForm);

  // AUTHORIZATION

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      router.replace("/login?redirect=%2Fadmin%2Fsuppliers");
      return;
    }

    if (user.role !== "ADMIN") {
      router.replace("/");
    }
  }, [authLoading, user, router]);

  // LOAD SUPPLIERS

  async function loadSuppliers(requestedPage = page, query = search) {
    try {
      setLoading(true);
      setError("");

      const response = await getSuppliers(
        query.trim(),
        requestedPage,
        PAGE_SIZE
      );

      setSuppliers(response.content || []);
      setPage(response.number ?? requestedPage);
      setTotalPages(response.totalPages ?? 0);
      setTotalElements(response.totalElements ?? 0);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load suppliers."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!authLoading && user?.role === "ADMIN") {
      loadSuppliers(0, "");
    }
  }, [authLoading, user]);

  // SEARCH

  useEffect(() => {
    if (authLoading || user?.role !== "ADMIN") return;

    const timer = window.setTimeout(() => {
      loadSuppliers(0, search);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [search]);

  // FILTER

  const filteredSuppliers = useMemo(() => {
    if (statusFilter === "ALL") return suppliers;

    return suppliers.filter((supplier) =>
      statusFilter === "ACTIVE"
        ? supplier.active
        : !supplier.active
    );
  }, [suppliers, statusFilter]);

  const activeCount = suppliers.filter((s) => s.active).length;
  const inactiveCount = suppliers.filter((s) => !s.active).length;

  // FORM HELPERS

  function updateField<K extends keyof SupplierForm>(
    field: K,
    value: SupplierForm[K]
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function openCreateModal() {
    setEditingSupplier(null);
    setForm(emptyForm);
    setError("");
    setShowModal(true);
  }

  function openEditModal(supplier: Supplier) {
    setEditingSupplier(supplier);

    setForm({
      name: supplier.name || "",
      companyName: supplier.companyName || "",
      phone: supplier.phone || "",
      email: supplier.email || "",
      address: supplier.address || "",
      city: supplier.city || "",
      state: supplier.state || "",
      pincode: supplier.pincode || "",
      gstNumber: supplier.gstNumber || "",
      active: supplier.active,
    });

    setError("");
    setShowModal(true);
  }

  // SAVE SUPPLIER

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.name.trim()) {
      setError("Supplier name is required.");
      return;
    }

    if (
      form.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ) {
      setError("Enter a valid email address.");
      return;
    }

    try {
      setSaving(true);

      const payload: SupplierRequest = {
        name: form.name.trim(),
        companyName: form.companyName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
        gstNumber: form.gstNumber.trim().toUpperCase(),
        active: form.active,
      };

      if (editingSupplier) {
        await updateSupplier(editingSupplier.id, payload);
        setSuccess("Supplier updated successfully.");
      } else {
        await createSupplier(payload);
        setSuccess("Supplier created successfully.");
      }

      setShowModal(false);
      await loadSuppliers(0, search);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save supplier."
      );
    } finally {
      setSaving(false);
    }
  }

  // DEACTIVATE SUPPLIER

  async function handleDeactivate(supplier: Supplier) {
    if (!supplier.active) return;

    const confirmed = window.confirm(
      `Deactivate supplier "${supplier.name}"? Existing purchase order history will remain intact.`
    );

    if (!confirmed) return;

    try {
      setDeletingId(supplier.id);
      setError("");
      setSuccess("");

      await deactivateSupplier(supplier.id);

      setSuccess(`${supplier.name} has been deactivated.`);
      await loadSuppliers(page, search);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to deactivate supplier."
      );
    } finally {
      setDeletingId(null);
    }
  }

  // LOADING

  if (authLoading || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-slate-600" />
      </main>
    );
  }

  if (user.role !== "ADMIN") return null;

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">

        {/* HEADER */}

        <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white">
              <Building2 className="h-6 w-6" />
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Supplier Management
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Manage supplier contacts and business information.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => loadSuppliers(page)}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>

            <button
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              Add Supplier
            </button>
          </div>
        </div>

        {/* ALERTS */}

        {error && (
          <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
            <button onClick={() => setError("")} className="ml-auto">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {success && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            {success}
            <button onClick={() => setSuccess("")} className="ml-auto">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* SUMMARY */}

        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
          <SummaryCard
            title="Total Suppliers"
            value={totalElements}
            icon={<Users className="h-5 w-5" />}
            color="slate"
          />
          <SummaryCard
            title="Active on Current Page"
            value={activeCount}
            icon={<CheckCircle2 className="h-5 w-5" />}
            color="emerald"
          />
          <SummaryCard
            title="Inactive on Current Page"
            value={inactiveCount}
            icon={<Building2 className="h-5 w-5" />}
            color="amber"
          />
        </div>

        {/* SEARCH AND FILTER */}

        <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, company, email or phone..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-slate-400 focus:bg-white"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none"
            >
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
        </div>

        {/* SUPPLIER RECORDS */}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="font-semibold text-slate-900">
                Supplier Records
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {totalElements} total suppliers
              </p>
            </div>

            <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
              Page {page + 1} of {Math.max(totalPages, 1)}
            </span>
          </div>

          {loading ? (
            <div className="flex min-h-[250px] items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-slate-500" />
            </div>
          ) : filteredSuppliers.length === 0 ? (
            <div className="flex min-h-[250px] flex-col items-center justify-center px-5 text-center">
              <Building2 className="mb-3 h-10 w-10 text-slate-300" />
              <h3 className="font-semibold text-slate-800">
                No suppliers found
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Add a supplier or change your search.
              </p>
            </div>
          ) : (
            <>
              {/* DESKTOP TABLE */}

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-4">Supplier</th>
                      <th className="px-5 py-4">Contact</th>
                      <th className="px-5 py-4">Location</th>
                      <th className="px-5 py-4">GST Number</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredSuppliers.map((supplier) => (
                      <tr key={supplier.id} className="transition hover:bg-slate-50">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-900">
                            {supplier.name}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {supplier.companyName || "—"}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <p className="flex items-center gap-2 text-slate-700">
                            <Phone className="h-3.5 w-3.5 text-slate-400" />
                            {supplier.phone || "—"}
                          </p>
                          <p className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                            <Mail className="h-3.5 w-3.5 text-slate-400" />
                            {supplier.email || "—"}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {[
                            supplier.city,
                            supplier.state,
                          ].filter(Boolean).join(", ") || "—"}
                        </td>

                        <td className="px-5 py-4 font-mono text-xs text-slate-600">
                          {supplier.gstNumber || "—"}
                        </td>

                        <td className="px-5 py-4">
                          <StatusBadge active={supplier.active} />
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <button
                              title="View supplier"
                              onClick={() => setViewingSupplier(supplier)}
                              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
                            >
                              <Eye className="h-4 w-4" />
                            </button>

                            <button
                              title="Edit supplier"
                              onClick={() => openEditModal(supplier)}
                              className="rounded-lg border border-slate-200 p-2 text-blue-600 hover:bg-blue-50"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>

                            {supplier.active && (
                              <button
                                title="Deactivate supplier"
                                disabled={deletingId === supplier.id}
                                onClick={() => handleDeactivate(supplier)}
                                className="rounded-lg border border-slate-200 p-2 text-red-600 hover:bg-red-50 disabled:opacity-50"
                              >
                                {deletingId === supplier.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Trash2 className="h-4 w-4" />
                                )}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* MOBILE CARDS */}

              <div className="grid gap-3 p-3 md:hidden">
                {filteredSuppliers.map((supplier) => (
                  <article
                    key={supplier.id}
                    className="rounded-xl border border-slate-200 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-slate-900">
                          {supplier.name}
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                          {supplier.companyName || "Company not specified"}
                        </p>
                      </div>

                      <StatusBadge active={supplier.active} />
                    </div>

                    <div className="mt-4 space-y-2 text-sm text-slate-600">
                      <p className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-slate-400" />
                        {supplier.phone || "Phone not added"}
                      </p>
                      <p className="flex items-center gap-2 break-all">
                        <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                        {supplier.email || "Email not added"}
                      </p>
                      <p className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-slate-400" />
                        {[supplier.city, supplier.state].filter(Boolean).join(", ") || "Location not added"}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                      <button
                        onClick={() => setViewingSupplier(supplier)}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
                      >
                        View
                      </button>

                      <button
                        onClick={() => openEditModal(supplier)}
                        className="rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700"
                      >
                        Edit
                      </button>

                      {supplier.active && (
                        <button
                          disabled={deletingId === supplier.id}
                          onClick={() => handleDeactivate(supplier)}
                          className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 disabled:opacity-50"
                        >
                          Deactivate
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>

              {/* PAGINATION */}

              <div className="flex items-center justify-between border-t border-slate-100 px-4 py-4 sm:px-5">
                <p className="text-xs text-slate-500">
                  Page {page + 1} of {Math.max(totalPages, 1)}
                </p>

                <div className="flex gap-2">
                  <button
                    disabled={page <= 0}
                    onClick={() => loadSuppliers(page - 1)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40"
                  >
                    Previous
                  </button>

                  <button
                    disabled={page + 1 >= totalPages}
                    onClick={() => loadSuppliers(page + 1)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>

        {/* CREATE / EDIT MODAL */}

        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6">
            <div className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {editingSupplier ? "Edit Supplier" : "Add New Supplier"}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Enter supplier business and contact details.
                  </p>
                </div>

                <button
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-6">

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Supplier Name *">
                    <input
                      required
                      maxLength={150}
                      value={form.name}
                      onChange={(e) => updateField("name", e.target.value)}
                      placeholder="Enter supplier name"
                      className={inputClass}
                    />
                  </FormField>

                  <FormField label="Company Name">
                    <input
                      maxLength={150}
                      value={form.companyName}
                      onChange={(e) => updateField("companyName", e.target.value)}
                      placeholder="Company / business name"
                      className={inputClass}
                    />
                  </FormField>

                  <FormField label="Phone Number">
                    <input
                      type="tel"
                      maxLength={20}
                      value={form.phone}
                      onChange={(e) => updateField("phone", e.target.value)}
                      placeholder="Supplier contact number"
                      className={inputClass}
                    />
                  </FormField>

                  <FormField label="Email Address">
                    <input
                      type="email"
                      maxLength={150}
                      value={form.email}
                      onChange={(e) => updateField("email", e.target.value)}
                      placeholder="supplier@example.com"
                      className={inputClass}
                    />
                  </FormField>

                  <FormField label="GST Number">
                    <input
                      maxLength={15}
                      value={form.gstNumber}
                      onChange={(e) => updateField("gstNumber", e.target.value)}
                      placeholder="Enter GSTIN if available"
                      className={inputClass}
                    />
                  </FormField>

                  <FormField label="Pincode">
                    <input
                      maxLength={10}
                      value={form.pincode}
                      onChange={(e) => updateField("pincode", e.target.value)}
                      placeholder="Postal code"
                      className={inputClass}
                    />
                  </FormField>

                  <FormField label="City">
                    <input
                      maxLength={100}
                      value={form.city}
                      onChange={(e) => updateField("city", e.target.value)}
                      placeholder="City"
                      className={inputClass}
                    />
                  </FormField>

                  <FormField label="State">
                    <input
                      maxLength={100}
                      value={form.state}
                      onChange={(e) => updateField("state", e.target.value)}
                      placeholder="State"
                      className={inputClass}
                    />
                  </FormField>
                </div>

                <FormField label="Full Address">
                  <textarea
                    rows={3}
                    maxLength={500}
                    value={form.address}
                    onChange={(e) => updateField("address", e.target.value)}
                    placeholder="Supplier's complete business address"
                    className={inputClass}
                  />
                </FormField>

                {editingSupplier && (
                  <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <input
                      type="checkbox"
                      checked={form.active}
                      onChange={(e) => updateField("active", e.target.checked)}
                      className="h-4 w-4 accent-slate-900"
                    />
                    <span className="text-sm font-semibold text-slate-700">
                      Supplier is active
                    </span>
                  </label>
                )}

                {error && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                  </div>
                )}

                <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setShowModal(false)}
                    className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        {editingSupplier ? "Save Changes" : "Create Supplier"}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* VIEW DETAILS MODAL */}

        {viewingSupplier && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm">
            <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <div>
                  <h2 className="font-bold text-slate-900">
                    Supplier Details
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Complete supplier information
                  </p>
                </div>

                <button
                  onClick={() => setViewingSupplier(null)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-5 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">
                      {viewingSupplier.name}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      {viewingSupplier.companyName || "Company not specified"}
                    </p>
                  </div>
                  <StatusBadge active={viewingSupplier.active} />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <DetailField label="Phone" value={viewingSupplier.phone || "—"} />
                  <DetailField label="Email" value={viewingSupplier.email || "—"} />
                  <DetailField label="GST Number" value={viewingSupplier.gstNumber || "—"} />
                  <DetailField label="Pincode" value={viewingSupplier.pincode || "—"} />
                  <DetailField label="City" value={viewingSupplier.city || "—"} />
                  <DetailField label="State" value={viewingSupplier.state || "—"} />
                  <DetailField label="Created" value={formatDate(viewingSupplier.createdAt)} />
                  <DetailField label="Updated" value={formatDate(viewingSupplier.updatedAt)} />
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Full Address
                  </p>
                  <p className="mt-2 text-sm text-slate-700">
                    {viewingSupplier.address || "Address not added"}
                  </p>
                </div>

                <div className="flex justify-end border-t border-slate-100 pt-4">
                  <button
                    onClick={() => {
                      const supplier = viewingSupplier;
                      setViewingSupplier(null);
                      openEditModal(supplier);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white"
                  >
                    <Pencil className="h-4 w-4" />
                    Edit Supplier
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </main>
  );
}

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-100";

function FormField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-slate-700">
        {label}
      </label>
      {children}
    </div>
  );
}

function DetailField({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="mt-1 break-words text-sm font-semibold text-slate-800">
        {value}
      </p>
    </div>
  );
}

function StatusBadge({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${
        active
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-slate-200 bg-slate-100 text-slate-600"
      }`}
    >
      {active ? "ACTIVE" : "INACTIVE"}
    </span>
  );
}

function SummaryCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: "slate" | "emerald" | "amber";
}) {
  const colors = {
    slate: "bg-slate-100 text-slate-700",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-slate-500 sm:text-sm">
          {title}
        </p>
        <div className={`rounded-xl p-2 ${colors[color]}`}>
          {icon}
        </div>
      </div>
      <p className="mt-3 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
