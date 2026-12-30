"use client";

import { useEffect, useState } from "react";
import { X, RefreshCw, Plus, Minus } from "lucide-react";
import { adjustVariantStock, getInventoryVariants, type InventoryVariant } from "@/services/inventoryService";

type Props = { productId: number; productName: string; onClose: () => void; onUpdated: () => void };
export default function VariantInventoryManager({ productId, productName, onClose, onUpdated }: Props) {
  const [variants, setVariants] = useState<InventoryVariant[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [reason, setReason] = useState("Inventory adjustment");
  const [quantities, setQuantities] = useState<Record<number, string>>({});
  async function refresh() { setLoading(true); setError(""); try { setVariants(await getInventoryVariants(productId)); } catch (e) { setError(e instanceof Error ? e.message : "Unable to load variants"); } finally { setLoading(false); } }
  useEffect(() => { void refresh(); }, [productId]);
  async function adjust(v: InventoryVariant, action: "ADD" | "REMOVE") {
    const amount = Number(quantities[v.id] ?? "1");
    if (!Number.isInteger(amount) || amount < 1) { setError("Quantity must be a whole number greater than zero."); return; }
    if (action === "REMOVE" && amount > v.stock) { setError("Cannot remove more than available variant stock."); return; }
    if (!reason.trim()) { setError("Please enter a reason."); return; }
    setBusy(v.id); setError("");
    try { await adjustVariantStock(productId, v.id, { quantity: amount, action, reason: reason.trim() }); await refresh(); onUpdated(); }
    catch (e) { setError(e instanceof Error ? e.message : "Stock adjustment failed"); }
    finally { setBusy(null); }
  }
  return <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-3" onClick={onClose}>
    <section className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl" onClick={e => e.stopPropagation()}>
      <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wide text-indigo-600">Variant inventory</p><h2 className="mt-1 text-xl font-bold text-slate-900">{productName}</h2><p className="mt-1 text-sm text-slate-500">Adjust stock for each size and color. Product total updates automatically.</p></div><button onClick={onClose} className="rounded-xl p-2 hover:bg-slate-100"><X size={20}/></button></div>
      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <label className="mt-4 block text-xs font-semibold text-slate-600">Adjustment reason<input value={reason} onChange={e=>setReason(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" maxLength={500}/></label>
      {loading ? <div className="flex justify-center py-12 text-slate-500"><RefreshCw className="mr-2 animate-spin"/>Loading variants...</div> : variants.length === 0 ? <p className="py-10 text-center text-sm text-slate-500">No variants configured. Add size/color variants from Product Management first.</p> : <div className="mt-4 divide-y divide-slate-100">{variants.map(v=><div key={v.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-semibold text-slate-900">{v.size} / {v.color}</p><p className="text-xs text-slate-500">SKU: {v.sku} · {v.active ? "Active" : "Inactive"}</p><p className="mt-1 text-sm">Available: <strong>{v.stock}</strong> units</p></div><div className="flex items-center gap-2"><input aria-label="Quantity" type="number" min="1" value={quantities[v.id] ?? "1"} onChange={e=>setQuantities(old=>({...old,[v.id]:e.target.value}))} className="w-20 rounded-lg border border-slate-200 px-2 py-2 text-sm"/><button disabled={!v.active || busy===v.id} onClick={()=>void adjust(v,"ADD")} className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 disabled:opacity-40"><Plus size={15}/>Add</button><button disabled={!v.active || busy===v.id} onClick={()=>void adjust(v,"REMOVE")} className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-700 disabled:opacity-40"><Minus size={15}/>Remove</button></div></div>)}</div>}
      <div className="mt-4 flex justify-end"><button onClick={onClose} className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Done</button></div>
    </section>
  </div>;
}
