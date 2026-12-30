"use client";

import { useRef, useState } from "react";
import { Download, Loader2, Upload } from "lucide-react";

const API_BASE_URL = `${
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081"
}/api`;

type ImportSummary = {
  message: string;
  created: number;
  updated: number;
  errors: string[];
};

export default function AdminCsvToolbar({
  onImported,
}: {
  onImported: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportSummary | null>(null);
  const [error, setError] = useState("");

  const handleExport = async () => {
    try {
      setExporting(true);
      setError("");
      const res = await fetch(`${API_BASE_URL}/admin/products/export-csv`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to export products CSV.");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "elyvantre-products.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "CSV export failed.");
    } finally {
      setExporting(false);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setResult(null);
    try {
      setImporting(true);
      const csrfRes = await fetch(`${API_BASE_URL}/auth/csrf`, {
        credentials: "include",
        cache: "no-store",
      });
      if (!csrfRes.ok) throw new Error("Unable to initialize security.");
      const cookie = document.cookie
        .split(";")
        .find((entry) => entry.trim().startsWith("XSRF-TOKEN="));
      const csrfToken = cookie
        ? decodeURIComponent(cookie.split("=").slice(1).join("=").trim())
        : "";

      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(`${API_BASE_URL}/admin/products/import-csv`, {
        method: "POST",
        credentials: "include",
        headers: csrfToken ? { "X-XSRF-TOKEN": csrfToken } : {},
        body: formData,
      });
      const data = (await res.json()) as ImportSummary;
      if (!res.ok) {
        throw new Error(data?.message || "CSV import failed.");
      }
      setResult(data);
      onImported();
    } catch (err) {
      setError(err instanceof Error ? err.message : "CSV import failed.");
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void handleExport()}
          disabled={exporting}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-slate-400 disabled:opacity-60"
        >
          {exporting ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Download size={14} />
          )}
          Export CSV
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={handleImportFile}
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={importing}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-slate-400 disabled:opacity-60"
        >
          {importing ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Upload size={14} />
          )}
          Import CSV
        </button>
      </div>

      {error && <p className="text-xs font-medium text-red-600">{error}</p>}
      {result && (
        <p className="text-xs font-medium text-emerald-700">
          Imported: {result.created} created, {result.updated} updated
          {result.errors.length > 0 ? ` (${result.errors.length} skipped)` : ""}
        </p>
      )}
    </div>
  );
}
