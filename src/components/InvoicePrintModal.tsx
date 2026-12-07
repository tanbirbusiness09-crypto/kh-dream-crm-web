import React, { useState } from 'react';
import { FileText, Printer, Receipt, X } from 'lucide-react';
import { Client, CompanySettings, Invoice } from '../types/crm';

interface InvoicePrintModalProps {
  open: boolean;
  invoice: Invoice | null;
  client?: Client;
  companySettings: CompanySettings;
  onClose: () => void;
}

export const InvoicePrintModal: React.FC<InvoicePrintModalProps> = ({
  open,
  invoice,
  client,
  companySettings,
  onClose,
}) => {
  const [format, setFormat] = useState<'a4' | 'pos'>('a4');

  if (!open || !invoice) return null;

  const currency = companySettings.currency || 'SAR';
  const formatMoney = (v: number) =>
    `${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;

  const lineItems =
    invoice.items && invoice.items.length > 0
      ? invoice.items
      : [
          {
            id: 'default-1',
            description: invoice.serviceName || 'Corporate PRO Services',
            qty: 1,
            unitPrice: invoice.total,
          },
        ];

  const computedSubtotal =
    invoice.subtotal ??
    lineItems.reduce((sum, it) => sum + Math.max(0, it.qty) * Math.max(0, it.unitPrice), 0);
  const vatRate = invoice.vatRate ?? 0;
  const vatAmount = invoice.vatAmount ?? 0;
  const balanceDue = Math.max(0, invoice.total - invoice.paid);

  const statusTone =
    invoice.status === 'Paid'
      ? 'border-emerald-600 text-emerald-700 bg-emerald-50'
      : invoice.status === 'Overdue'
      ? 'border-[#dc1e2a] text-[#dc1e2a] bg-red-50'
      : invoice.status === 'Partial'
      ? 'border-blue-600 text-blue-700 bg-blue-50'
      : 'border-amber-600 text-amber-700 bg-amber-50';

  return (
    <div
      className="invoice-print-backdrop fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 px-3 py-6 backdrop-blur-xs sm:px-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="invoice-print-wrapper w-full max-w-4xl space-y-4"
      >
        {/* Top Control Bar (hidden on print) */}
        <div className="print:hidden flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 shadow-lg">
          <div className="flex items-center gap-2">
            <span className="text-sm font-extrabold text-[#0b1738]">Print Format:</span>
            <div className="flex rounded-xl border border-slate-200 bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setFormat('a4')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                  format === 'a4' ? 'bg-[#1b2566] text-white shadow-xs' : 'text-slate-700 hover:text-slate-950'
                }`}
              >
                <FileText size={14} /> A4 Size (210mm)
              </button>
              <button
                type="button"
                onClick={() => setFormat('pos')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                  format === 'pos' ? 'bg-[#1b2566] text-white shadow-xs' : 'text-slate-700 hover:text-slate-950'
                }`}
              >
                <Receipt size={14} /> POS Receipt (80mm)
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="brand-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
            >
              <Printer size={14} /> Print {format === 'a4' ? 'A4 Invoice' : 'POS Receipt'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <X size={14} className="inline me-1" /> Close
            </button>
          </div>
        </div>

        {/* Printable Invoice Sheet */}
        <style>{`@media print { @page { size: ${format === 'pos' ? '80mm auto' : 'A4 portrait'}; margin: ${format === 'pos' ? '3mm' : '12mm'}; } }`}</style>

        {format === 'a4' ? (
          <div
            id="invoice-print-sheet"
            className="mx-auto w-full max-w-[794px] rounded-2xl border border-slate-200 bg-white p-7 text-slate-900 shadow-2xl sm:p-10 print:border-0 print:p-0 print:shadow-none"
          >
            {/* A4 Header */}
            <div className="flex flex-wrap items-start justify-between gap-6 border-b-2 border-[#1b2566] pb-6">
              <div className="flex items-start gap-4">
                <img src="./kh-logo.jpg" alt="KH Dream" className="h-14 w-auto object-contain" />
                <div>
                  <h2 className="text-xl font-black tracking-tight text-[#1b2566]">
                    {companySettings.companyName}
                  </h2>
                  <p className="mt-0.5 text-xs font-semibold text-slate-600">
                    CR No: {companySettings.crNumber} · VAT No: {companySettings.vatNumber}
                  </p>
                  <p className="text-xs text-slate-500">Riyadh, Kingdom of Saudi Arabia</p>
                </div>
              </div>

              <div className="text-end">
                <div className="text-xs font-extrabold tracking-widest text-[#dc1e2a] uppercase">
                  Invoice
                </div>
                <div className="mt-0.5 font-mono text-2xl font-black text-slate-900">
                  {invoice.invoiceNo}
                </div>
                <span
                  className={`mt-2 inline-block rounded-md border px-2.5 py-0.5 text-[11px] font-extrabold uppercase ${statusTone}`}
                >
                  {invoice.status}
                </span>
              </div>
            </div>

            {/* Bill To & Dates */}
            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="text-[11px] font-extrabold tracking-wider text-slate-500 uppercase">
                  Bill To
                </div>
                <div className="mt-1 text-base font-extrabold text-slate-900">
                  {invoice.clientName}
                </div>
                {client?.arabicName && (
                  <div className="text-xs font-semibold text-slate-600">{client.arabicName}</div>
                )}
                <div className="mt-2 space-y-0.5 text-xs text-slate-600">
                  {client?.clientCode && <div>Client Code: <strong className="text-slate-900">{client.clientCode}</strong></div>}
                  {client?.crNumber && <div>CR Number: <strong className="text-slate-900">{client.crNumber}</strong></div>}
                  {client?.phone && <div>Mobile: <strong className="text-slate-900">{client.phone}</strong></div>}
                  {client?.address && <div>Address: {client.address}</div>}
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="font-semibold text-slate-500">Issue Date</span>
                    <span className="font-bold text-slate-900">{invoice.issueDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold text-slate-500">Due Date</span>
                    <span className="font-bold text-slate-900">{invoice.dueDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold text-slate-500">Currency</span>
                    <span className="font-bold text-slate-900">{currency}</span>
                  </div>
                </div>
                <div className="mt-3 border-t border-slate-200 pt-2.5 flex justify-between items-baseline">
                  <span className="font-extrabold text-slate-700 uppercase">Balance Due</span>
                  <span className="text-lg font-black text-[#dc1e2a] tabular-nums">{formatMoney(balanceDue)}</span>
                </div>
              </div>
            </div>

            {/* Itemized Table */}
            <div className="mt-6 overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full text-start text-xs">
                <thead className="bg-[#1b2566] text-white">
                  <tr>
                    <th className="px-3.5 py-3 text-start font-bold">#</th>
                    <th className="px-3.5 py-3 text-start font-bold">Description / Service</th>
                    <th className="px-3.5 py-3 text-center font-bold">Qty</th>
                    <th className="px-3.5 py-3 text-end font-bold">Unit Price</th>
                    <th className="px-3.5 py-3 text-end font-bold">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {lineItems.map((it, idx) => (
                    <tr key={it.id} className={idx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'}>
                      <td className="px-3.5 py-3 font-mono font-bold text-slate-500">{idx + 1}</td>
                      <td className="px-3.5 py-3 font-bold text-slate-900">{it.description}</td>
                      <td className="px-3.5 py-3 text-center font-bold tabular-nums">{it.qty}</td>
                      <td className="px-3.5 py-3 text-end font-semibold tabular-nums">{formatMoney(it.unitPrice)}</td>
                      <td className="px-3.5 py-3 text-end font-extrabold tabular-nums text-slate-900">
                        {formatMoney(Math.max(0, it.qty) * Math.max(0, it.unitPrice))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals & Notes */}
            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-[1.25fr_1fr]">
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-xs">
                <div className="font-extrabold text-slate-700 uppercase">Notes &amp; Payment Terms</div>
                <p className="mt-1.5 leading-relaxed text-slate-600">
                  {invoice.notes || `Please remit payment referencing ${invoice.invoiceNo} to ${companySettings.companyName}.`}
                </p>
              </div>

              <div className="space-y-2 rounded-xl border border-slate-200 p-4 text-xs">
                <div className="flex justify-between">
                  <span className="font-semibold text-slate-500">Subtotal</span>
                  <span className="font-bold tabular-nums">{formatMoney(computedSubtotal)}</span>
                </div>
                {(companySettings.showVatOnInvoice ?? true) && vatAmount > 0 && (
                  <div className="flex justify-between">
                    <span className="font-semibold text-slate-500">VAT ({vatRate}%)</span>
                    <span className="font-bold tabular-nums">{formatMoney(vatAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-black text-[#1b2566]">
                  <span>Grand Total</span>
                  <span className="tabular-nums">{formatMoney(invoice.total)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold text-slate-500">Amount Paid</span>
                  <span className="font-bold text-emerald-600 tabular-nums">{formatMoney(invoice.paid)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-black text-[#dc1e2a]">
                  <span>Balance Due</span>
                  <span className="tabular-nums">{formatMoney(balanceDue)}</span>
                </div>
              </div>
            </div>

            {/* Signature Footer */}
            <div className="mt-8 grid grid-cols-2 gap-8 border-t border-slate-200 pt-6 text-xs text-slate-500">
              <div>
                <div className="h-10 border-b border-dashed border-slate-300" />
                <div className="mt-1.5 font-bold text-slate-700">Authorized Signature</div>
              </div>
              <div className="text-end">
                <div className="h-10 border-b border-dashed border-slate-300" />
                <div className="mt-1.5 font-bold text-slate-700">Company Stamp / Receiver</div>
              </div>
            </div>
          </div>
        ) : (
          /* POS 80mm Thermal Receipt */
          <div
            id="invoice-print-sheet"
            className="mx-auto w-[302px] rounded-xl border border-slate-300 bg-white p-4 font-mono text-[11.5px] text-slate-900 shadow-2xl print:w-[80mm] print:border-0 print:p-1 print:shadow-none"
          >
            <div className="text-center">
              <img src="./kh-logo.jpg" alt="KH Dream" className="mx-auto h-10 w-auto object-contain" />
              <div className="mt-1.5 text-sm font-black uppercase">{companySettings.companyName}</div>
              <div className="text-[10.5px] text-slate-600">CR: {companySettings.crNumber}</div>
              <div className="text-[10.5px] text-slate-600">VAT: {companySettings.vatNumber}</div>
              <div className="text-[10.5px] text-slate-600">Riyadh, Saudi Arabia</div>
            </div>

            <div className="my-2.5 border-t border-dashed border-slate-400" />

            <div className="space-y-1 text-[11px]">
              <div className="flex justify-between">
                <span>Receipt #:</span>
                <strong>{invoice.invoiceNo}</strong>
              </div>
              <div className="flex justify-between">
                <span>Date:</span>
                <span>{invoice.issueDate}</span>
              </div>
              <div className="flex justify-between">
                <span>Due:</span>
                <span>{invoice.dueDate}</span>
              </div>
              <div className="flex justify-between">
                <span>Client:</span>
                <strong className="max-w-[165px] truncate text-end">{invoice.clientName}</strong>
              </div>
              <div className="flex justify-between">
                <span>Status:</span>
                <strong className="uppercase">{invoice.status}</strong>
              </div>
            </div>

            <div className="my-2.5 border-t border-dashed border-slate-400" />

            <div className="space-y-2">
              {lineItems.map((it) => (
                <div key={it.id}>
                  <div className="font-bold">{it.description}</div>
                  <div className="flex justify-between text-[11px] text-slate-700">
                    <span>
                      {it.qty} × {it.unitPrice.toFixed(2)}
                    </span>
                    <span className="font-bold text-slate-900">
                      {formatMoney(Math.max(0, it.qty) * Math.max(0, it.unitPrice))}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="my-2.5 border-t border-dashed border-slate-400" />

            <div className="space-y-1">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>{formatMoney(computedSubtotal)}</span>
              </div>
              {(companySettings.showVatOnInvoice ?? true) && vatAmount > 0 && (
                <div className="flex justify-between">
                  <span>VAT ({vatRate}%):</span>
                  <span>{formatMoney(vatAmount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-dashed border-slate-400 pt-1 text-sm font-black">
                <span>TOTAL:</span>
                <span>{formatMoney(invoice.total)}</span>
              </div>
              <div className="flex justify-between">
                <span>Paid:</span>
                <span>{formatMoney(invoice.paid)}</span>
              </div>
              <div className="flex justify-between font-bold">
                <span>Balance Due:</span>
                <span>{formatMoney(balanceDue)}</span>
              </div>
            </div>

            <div className="my-2.5 border-t border-dashed border-slate-400" />
            <div className="text-center text-[10.5px] font-bold">
              Thank you for your business!
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
