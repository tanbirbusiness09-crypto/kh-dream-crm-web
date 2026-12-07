import React, { useState } from 'react';
import { FileCheck2, Plus, Printer, Receipt, Trash2 } from 'lucide-react';
import {
  Client,
  CompanySettings,
  Invoice,
  InvoiceLineItem,
  ServiceCatalogItem,
} from '../types/crm';
import { addDaysISO, computeInvoiceStatus, formatDisplayDate, todayISO } from '../utils/crmHelpers';
import { ClientAvatar } from './ClientAvatar';

interface NewInvoiceViewProps {
  clients: Client[];
  services: ServiceCatalogItem[];
  companySettings: CompanySettings;
  nextInvoiceNo: string;
  onCreateInvoice: (invoice: Omit<Invoice, 'id'>) => boolean;
  onPreviewInvoice?: (draft: Invoice) => void;
  onCancel: () => void;
}

export const NewInvoiceView: React.FC<NewInvoiceViewProps> = ({
  clients,
  services,
  companySettings,
  nextInvoiceNo,
  onCreateInvoice,
  onPreviewInvoice,
  onCancel,
}) => {
  const [invoiceNo, setInvoiceNo] = useState(nextInvoiceNo);
  const [clientId, setClientId] = useState(clients[0]?.id ?? '');
  const [issueDate, setIssueDate] = useState(() => todayISO());
  const [dueDate, setDueDate] = useState(() => addDaysISO(todayISO(), 10));
  const [vatEnabled, setVatEnabled] = useState(companySettings.vatEnabled ?? true);
  const [initialPaid, setInitialPaid] = useState('0');
  const [notes, setNotes] = useState('Bank transfer to KH Dream Services Ltd corporate account.');
  const [items, setItems] = useState<InvoiceLineItem[]>(() => [
    {
      id: `li-${Date.now()}`,
      description: services[0]?.name ?? 'PRO Corporate Service',
      qty: 1,
      unitPrice: services[0]?.defaultPrice ?? 1000,
    },
  ]);

  const selectedClient = clients.find((c) => c.id === clientId) ?? clients[0];
  const subtotal = items.reduce((sum, item) => sum + Math.max(0, item.qty) * Math.max(0, item.unitPrice), 0);
  const configuredRate = companySettings.vatRate ?? 15;
  const vatRate = vatEnabled ? configuredRate : 0;
  const vatAmount = Number(((subtotal * vatRate) / 100).toFixed(2));
  const grandTotal = Number((subtotal + vatAmount).toFixed(2));
  const paidNum = Math.min(grandTotal, Math.max(0, Number(initialPaid) || 0));
  const balanceDue = Math.max(0, Number((grandTotal - paidNum).toFixed(2)));

  const formatSAR = (v: number) =>
    `${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${companySettings.currency || 'SAR'}`;

  const addLineItem = () => {
    setItems((prev) => [
      ...prev,
      { id: `li-${Date.now()}-${prev.length}`, description: '', qty: 1, unitPrice: 500 },
    ]);
  };

  const applyService = (idx: number, serviceId: string) => {
    const srv = services.find((s) => s.id === serviceId);
    if (!srv) return;
    setItems((prev) =>
      prev.map((item, i) =>
        i === idx ? { ...item, description: srv.name, unitPrice: srv.defaultPrice } : item
      )
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = items.filter((it) => it.description.trim() && it.qty > 0);
    if (validItems.length === 0) return;
    const dueFormatted = formatDisplayDate(dueDate);
    const ok = onCreateInvoice({
      invoiceNo: invoiceNo.trim() || nextInvoiceNo,
      clientId: selectedClient?.id ?? 'cl-1',
      clientName: selectedClient?.companyName ?? 'Kh Dream Company',
      issueDate,
      dueDate: dueFormatted,
      total: grandTotal,
      paid: paidNum,
      status: computeInvoiceStatus(grandTotal, paidNum, dueFormatted),
      serviceName: validItems.map((it) => it.description.trim()).join(', '),
      items: validItems,
      subtotal,
      vatRate,
      vatAmount,
      notes: notes.trim() || undefined,
    });
    if (ok) onCancel();
  };

  const inputCls =
    'w-full rounded-xl border px-3 py-2 text-sm font-medium outline-none focus:border-[#1b2566] dark:focus:border-blue-400';
  const inputStyle = {
    borderColor: 'var(--border-warm)',
    backgroundColor: 'var(--bg-card-subtle)',
    color: 'var(--text-primary)',
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-bold">New Invoice Builder</h1>
          <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
            Create itemized corporate invoices with service catalog pricing &amp; configurable VAT
          </p>
        </div>
        <div className="flex items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border px-3.5 py-2 text-xs font-bold"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-warm)' }}
          >
            Back to Invoices
          </button>
          <button
            type="button"
            onClick={() => {
              const dueFormatted = formatDisplayDate(dueDate);
              if (onPreviewInvoice) {
                onPreviewInvoice({
                  id: 'draft',
                  invoiceNo: invoiceNo.trim() || nextInvoiceNo,
                  clientId: selectedClient?.id ?? 'cl-1',
                  clientName: selectedClient?.companyName ?? 'Kh Dream Company',
                  issueDate,
                  dueDate: dueFormatted,
                  total: grandTotal,
                  paid: paidNum,
                  status: computeInvoiceStatus(grandTotal, paidNum, dueFormatted),
                  serviceName: items.map((it) => it.description.trim()).filter(Boolean).join(', '),
                  items,
                  subtotal,
                  vatRate,
                  vatAmount,
                  notes: notes.trim() || undefined,
                });
              } else {
                window.print();
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-warm)' }}
          >
            <Printer size={14} /> Preview A4 / POS
          </button>
          <button type="submit" className="brand-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs">
            <FileCheck2 size={14} /> Issue Invoice
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        {/* Left: Invoice Form & Line Items */}
        <div className="space-y-5">
          <div className="crm-card rounded-2xl p-5 space-y-4">
            <h3 className="flex items-center gap-2 text-base font-extrabold">
              <Receipt size={17} className="text-[#dc1e2a]" /> Invoice Metadata &amp; Client
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Invoice Number</label>
                <input required value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} className={inputCls} style={inputStyle} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Client *</label>
                <select value={clientId} onChange={(e) => setClientId(e.target.value)} className={inputCls} style={inputStyle}>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>{c.clientCode} · {c.companyName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Issue Date</label>
                <input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} className={inputCls} style={inputStyle} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Due Date</label>
                <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputCls} style={inputStyle} />
              </div>
            </div>
          </div>

          <div className="crm-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Line Items ({items.length})</h3>
              <button
                type="button"
                onClick={addLineItem}
                className="inline-flex items-center gap-1 rounded-xl bg-[#1b2566] px-3 py-1.5 text-xs font-bold text-white"
              >
                <Plus size={13} /> Add Item
              </button>
            </div>

            <div className="space-y-3">
              {items.map((item, idx) => (
                <div
                  key={item.id}
                  className="grid grid-cols-1 gap-2.5 rounded-xl border p-3 sm:grid-cols-[1.2fr_1.5fr_70px_110px_auto] sm:items-center"
                  style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
                >
                  <select
                    defaultValue=""
                    onChange={(e) => applyService(idx, e.target.value)}
                    className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold outline-none"
                    style={inputStyle}
                  >
                    <option value="">Pick Service (Optional)...</option>
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>{s.name} ({s.defaultPrice} SAR)</option>
                    ))}
                  </select>
                  <input
                    required
                    value={item.description}
                    onChange={(e) =>
                      setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, description: e.target.value } : it)))
                    }
                    placeholder="Service / item description..."
                    className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold outline-none"
                    style={inputStyle}
                  />
                  <input
                    type="number"
                    min="1"
                    value={item.qty}
                    onChange={(e) =>
                      setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, qty: Math.max(1, Number(e.target.value) || 1) } : it)))
                    }
                    className="rounded-lg border px-2 py-1.5 text-xs font-bold outline-none"
                    style={inputStyle}
                    title="Qty"
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.unitPrice}
                    onChange={(e) =>
                      setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, unitPrice: Math.max(0, Number(e.target.value) || 0) } : it)))
                    }
                    className="rounded-lg border px-2.5 py-1.5 text-xs font-bold outline-none"
                    style={inputStyle}
                    title="Unit Price"
                  />
                  <button
                    type="button"
                    disabled={items.length <= 1}
                    onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                    className="rounded-lg border p-1.5 text-[#dc1e2a] hover:bg-red-500/10 disabled:opacity-40"
                    style={{ borderColor: 'var(--border-warm)' }}
                    title="Remove item"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold" style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}>
                <input
                  type="checkbox"
                  checked={vatEnabled}
                  onChange={(e) => setVatEnabled(e.target.checked)}
                  className="size-4 accent-[#dc1e2a]"
                />
                Apply {configuredRate}% VAT
              </label>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Initial Payment Received (SAR)</label>
                <input
                  type="number"
                  min="0"
                  max={grandTotal}
                  step="0.01"
                  value={initialPaid}
                  onChange={(e) => setInitialPaid(e.target.value)}
                  className={inputCls}
                  style={inputStyle}
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Invoice Notes / Payment Instructions</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className={inputCls}
                style={inputStyle}
              />
            </div>
          </div>
        </div>

        {/* Right: Live Printable Invoice Summary Card */}
        <div className="crm-card h-fit rounded-2xl p-5 space-y-4">
          <div className="flex items-start justify-between border-b pb-4" style={{ borderColor: 'var(--border-warm)' }}>
            <div>
              <div className="text-xs font-extrabold tracking-wider text-[#dc1e2a] uppercase">{companySettings.companyName}</div>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                CR: {companySettings.crNumber} · VAT: {companySettings.vatNumber}
              </div>
            </div>
            <div className="text-end">
              <div className="text-xs font-bold uppercase" style={{ color: 'var(--text-muted)' }}>Invoice</div>
              <div className="font-mono text-base font-extrabold">{invoiceNo}</div>
            </div>
          </div>

          {selectedClient && (
            <div className="flex items-center gap-3 rounded-xl border p-3" style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}>
              <ClientAvatar client={selectedClient} size="sm" />
              <div className="min-w-0">
                <div className="truncate text-sm font-extrabold">{selectedClient.companyName}</div>
                <div className="truncate text-xs" style={{ color: 'var(--text-muted)' }}>
                  {selectedClient.clientCode} · CR {selectedClient.crNumber}
                </div>
              </div>
            </div>
          )}

          <div className="space-y-2 border-b pb-3 text-xs" style={{ borderColor: 'var(--border-warm)' }}>
            {items.map((it) => (
              <div key={it.id} className="flex justify-between gap-2">
                <span className="truncate font-semibold">
                  {it.description || 'Line item'} × {it.qty}
                </span>
                <span className="shrink-0 font-bold tabular-nums">
                  {formatSAR(Math.max(0, it.qty) * Math.max(0, it.unitPrice))}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span style={{ color: 'var(--text-muted)' }}>Subtotal</span>
              <span className="font-bold tabular-nums">{formatSAR(subtotal)}</span>
            </div>
            {(companySettings.showVatOnInvoice ?? true) && vatAmount > 0 && (
              <div className="flex justify-between">
                <span style={{ color: 'var(--text-muted)' }}>VAT ({vatRate}%)</span>
                <span className="font-bold tabular-nums">{formatSAR(vatAmount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t pt-2 text-base font-extrabold" style={{ borderColor: 'var(--border-warm)' }}>
              <span>Grand Total</span>
              <span className="text-[#1b2566] dark:text-blue-300 tabular-nums">{formatSAR(grandTotal)}</span>
            </div>
            <div className="flex justify-between text-xs font-bold">
              <span style={{ color: 'var(--text-muted)' }}>Balance Due</span>
              <span className="text-[#dc1e2a] tabular-nums">{formatSAR(balanceDue)}</span>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
};
