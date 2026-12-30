"use client";

import { useState } from "react";
import { Printer, X } from "lucide-react";
import type { AdminOrder } from "@/services/adminService";

export default function OrderInvoicePrintModal({
  order,
  onClose,
}: {
  order: AdminOrder | null;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<"invoice" | "label">("invoice");

  if (!order) return null;

  const subtotal = Number(order.subtotal ?? 0);
  const delivery = Number(order.deliveryCharge ?? 0);
  const discount = Number(order.discountAmount ?? 0);
  const total = Number(order.total ?? 0);
  const taxableValue = total / 1.12;
  const gstAmount = total - taxableValue;

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px] print:static print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl print:max-h-none print:max-w-none print:rounded-none print:shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4 print:hidden">
          <div className="inline-flex rounded-full border border-slate-200 p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setMode("invoice")}
              className={`rounded-full px-4 py-1.5 transition ${
                mode === "invoice" ? "bg-slate-900 text-white" : "text-slate-600"
              }`}
            >
              GST Invoice
            </button>
            <button
              type="button"
              onClick={() => setMode("label")}
              className={`rounded-full px-4 py-1.5 transition ${
                mode === "label" ? "bg-slate-900 text-white" : "text-slate-600"
              }`}
            >
              Shipping Label
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Printer size={14} /> Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close print preview"
              className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="p-8 text-slate-900">
          {mode === "invoice" ? (
            <div className="space-y-6">
              <div className="flex items-start justify-between border-b border-slate-200 pb-5">
                <div>
                  <h2 className="text-2xl font-bold tracking-[0.14em]">
                    ELYVANTRE
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Tax Invoice (Inclusive of 12% GST on Apparel)
                  </p>
                </div>
                <div className="text-right text-xs">
                  <p className="font-bold">Invoice #{order.orderNumber}</p>
                  <p className="mt-1 text-slate-500">
                    Date:{" "}
                    {new Date(order.createdAt).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                  <p className="mt-0.5 text-slate-500">
                    Payment: {order.paymentMethod}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 text-xs sm:grid-cols-2">
                <div>
                  <p className="font-bold uppercase tracking-wider text-slate-400">
                    Billed & Shipped To
                  </p>
                  <p className="mt-1.5 font-semibold">
                    {order.firstName} {order.lastName}
                  </p>
                  <p className="mt-0.5 text-slate-600">{order.address}</p>
                  <p className="text-slate-600">
                    {order.city}, {order.state} — {order.pincode}
                  </p>
                  <p className="mt-1 text-slate-600">
                    {order.phone} • {order.email}
                  </p>
                </div>
                <div className="sm:text-right">
                  <p className="font-bold uppercase tracking-wider text-slate-400">
                    Sold By
                  </p>
                  <p className="mt-1.5 font-semibold">ELYVANTRE Retail</p>
                  <p className="mt-0.5 text-slate-600">
                    Order Status: {order.status}
                  </p>
                </div>
              </div>

              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-y border-slate-300 bg-slate-50 uppercase text-slate-500">
                    <th className="px-3 py-2.5">Item</th>
                    <th className="px-3 py-2.5 text-center">Qty</th>
                    <th className="px-3 py-2.5 text-right">Rate</th>
                    <th className="px-3 py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {order.items.map((item, idx) => (
                    <tr key={`${item.productId}-${idx}`}>
                      <td className="px-3 py-3">
                        <p className="font-semibold">{item.productName}</p>
                        {(item as { selectedSize?: string; selectedColor?: string }).selectedSize ||
                        (item as { selectedSize?: string; selectedColor?: string }).selectedColor ? (
                          <p className="text-slate-500">
                            {[
                              (item as { selectedSize?: string }).selectedSize,
                              (item as { selectedColor?: string }).selectedColor,
                            ]
                              .filter(Boolean)
                              .join(" / ")}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-3 py-3 text-center">{item.quantity}</td>
                      <td className="px-3 py-3 text-right">
                        ₹{Number(item.unitPrice).toLocaleString("en-IN")}
                      </td>
                      <td className="px-3 py-3 text-right font-semibold">
                        ₹{Number(item.lineTotal).toLocaleString("en-IN")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="ml-auto max-w-xs space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Subtotal</span>
                  <span>₹{subtotal.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Delivery</span>
                  <span>₹{delivery.toLocaleString("en-IN")}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount ({order.couponCode})</span>
                    <span>-₹{discount.toLocaleString("en-IN")}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-500">
                  <span>Taxable Value</span>
                  <span>₹{taxableValue.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Included GST (12%)</span>
                  <span>₹{gstAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-300 pt-2 text-sm font-bold">
                  <span>Grand Total</span>
                  <span>₹{total.toLocaleString("en-IN")}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-md rounded-2xl border-2 border-dashed border-slate-900 p-6">
              <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3">
                <span className="text-xl font-black tracking-[0.16em]">
                  ELYVANTRE
                </span>
                <span className="rounded bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">
                  {order.paymentMethod === "COD"
                    ? `COD ₹${total.toLocaleString("en-IN")}`
                    : "PREPAID"}
                </span>
              </div>

              <div className="mt-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                  Deliver To
                </p>
                <p className="mt-1 text-base font-bold">
                  {order.firstName} {order.lastName}
                </p>
                <p className="mt-1 text-sm leading-5">{order.address}</p>
                <p className="text-sm font-semibold">
                  {order.city}, {order.state}
                </p>
                <p className="mt-1 text-lg font-black tracking-widest">
                  PIN: {order.pincode}
                </p>
                <p className="mt-1 text-xs font-medium">
                  Phone: +91 {order.phone}
                </p>
              </div>

              <div className="mt-5 border-t border-slate-300 pt-3 text-xs">
                <p className="font-bold">Order: {order.orderNumber}</p>
                <p className="mt-0.5 text-slate-600">
                  Items: {order.items.reduce((s, i) => s + i.quantity, 0)} pc(s)
                </p>
                <div className="mt-3 h-10 w-full bg-[repeating-linear-gradient(90deg,#111_0,#111_2px,#fff_2px,#fff_5px)]" />
                <p className="mt-1 text-center font-mono text-[10px] tracking-[0.3em]">
                  {order.orderNumber}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
