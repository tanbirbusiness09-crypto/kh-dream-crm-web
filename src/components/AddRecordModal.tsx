import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Client, PlanPricing, ServiceCatalogItem } from '../types/crm';
import { addDaysISO, todayISO } from '../utils/crmHelpers';

export type AddModalType =
  | 'client'
  | 'agreement'
  | 'quotation'
  | 'invoice'
  | 'service'
  | 'task'
  | 'saudi'
  | 'khedma'
  | 'staff'
  | null;

interface AddRecordModalProps {
  type: AddModalType;
  clients: Client[];
  services: ServiceCatalogItem[];
  planPrices: PlanPricing;
  defaultInvoiceNo?: string;
  saveError: string;
  onClose: () => void;
  onSave: (type: Exclude<AddModalType, null>, payload: Record<string, string>) => boolean;
}

export const AddRecordModal: React.FC<AddRecordModalProps> = ({
  type,
  clients,
  services,
  planPrices,
  defaultInvoiceNo,
  saveError,
  onClose,
  onSave,
}) => {
  const [f1, setF1] = useState('');
  const [f2, setF2] = useState('');
  const [f3, setF3] = useState('');
  const [f4, setF4] = useState('');
  const [f5, setF5] = useState('');
  const [saveFailed, setSaveFailed] = useState(false);

  // Reset all fields cleanly whenever modal opens/switches type
  useEffect(() => {
    const firstClientId = clients[0]?.id ?? '';
    setSaveFailed(false);
    setF1(type === 'invoice' ? defaultInvoiceNo ?? '' : '');
    setF2(
      type === 'invoice' ||
        type === 'agreement' ||
        type === 'quotation' ||
        type === 'task' ||
        type === 'saudi' ||
        type === 'khedma'
        ? firstClientId
        : ''
    );
    setF3(
      type === 'service'
        ? 'Formation'
        : type === 'task'
        ? 'MISA'
        : type === 'khedma'
        ? 'Basic'
        : type === 'agreement'
        ? 'Khedma'
        : ''
    );
    setF4(
      type === 'client'
        ? 'Main'
        : type === 'khedma'
        ? String(planPrices.Basic)
        : ''
    );
    setF5(
      type === 'invoice'
        ? addDaysISO(todayISO(), 10)
        : type === 'task'
        ? addDaysISO(todayISO(), 7)
        : ''
    );
  }, [type, clients, planPrices, defaultInvoiceNo]);

  if (!type) return null;

  const titles: Record<Exclude<AddModalType, null>, string> = {
    client: 'Add New Client',
    agreement: 'New Agreement',
    quotation: 'New Quotation',
    invoice: 'New Invoice',
    service: 'Add Service to Catalog',
    task: 'New Detailed Task',
    saudi: 'Add Saudi Employee',
    khedma: 'Add Khedma Subscription',
    staff: 'Add Staff User',
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSave(type, { f1, f2, f3, f4, f5 })) onClose();
    else setSaveFailed(true);
  };

  const inputCls = 'w-full rounded-xl border px-3 py-2 outline-none';
  const inputStyle = {
    borderColor: 'var(--border-warm)',
    backgroundColor: 'var(--bg-card-subtle)',
    color: 'var(--text-primary)',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="crm-card w-full max-w-md rounded-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-[17px] font-bold">{titles[type]}</h3>
          <button onClick={onClose} className="rounded-lg p-1 hover:bg-black/5">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-[13px]">
          {type === 'client' && (
            <>
              <input
                required
                value={f1}
                onChange={(e) => setF1(e.target.value)}
                placeholder="Company Name (e.g., Al-Noor Logistics)"
                className={inputCls}
                style={inputStyle}
              />
              <input
                value={f2}
                onChange={(e) => setF2(e.target.value)}
                placeholder="Contact Person Name"
                className={inputCls}
                style={inputStyle}
              />
              <input
                value={f3}
                onChange={(e) => setF3(e.target.value)}
                placeholder="CR Number"
                className={inputCls}
                style={inputStyle}
              />
              <select
                value={f4 || 'Main'}
                onChange={(e) => setF4(e.target.value)}
                className={inputCls}
                style={inputStyle}
              >
                <option value="Main">Main Client</option>
                <option value="Khedma">Khedma Client</option>
              </select>
            </>
          )}

          {type === 'invoice' && (
            <>
              <input
                required
                value={f1}
                onChange={(e) => setF1(e.target.value)}
                placeholder="Invoice No (e.g., TMC102)"
                className={inputCls}
                style={inputStyle}
              />
              <select
                value={f2}
                onChange={(e) => setF2(e.target.value)}
                className={inputCls}
                style={inputStyle}
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.clientCode} · {c.companyName}</option>
                ))}
              </select>
              <select
                value={f3}
                onChange={(e) => {
                  setF3(e.target.value);
                  const srv = services.find((s) => s.id === e.target.value);
                  if (srv) setF4(String(srv.defaultPrice));
                }}
                className={inputCls}
                style={inputStyle}
              >
                <option value="">-- Pick Service from Catalog (Optional) --</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} · {s.name} ({s.defaultPrice} SAR)
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="number"
                  required
                  min="1"
                  value={f4}
                  onChange={(e) => setF4(e.target.value)}
                  placeholder="Amount (SAR)"
                  className={inputCls}
                  style={inputStyle}
                />
                <input
                  type="date"
                  required
                  value={f5}
                  onChange={(e) => setF5(e.target.value)}
                  className={inputCls}
                  style={inputStyle}
                />
              </div>
            </>
          )}

          {type === 'agreement' && (
            <>
              <input
                required
                value={f1}
                onChange={(e) => setF1(e.target.value)}
                placeholder="Agreement Title"
                className={inputCls}
                style={inputStyle}
              />
              <select value={f2} onChange={(e) => setF2(e.target.value)} className={inputCls} style={inputStyle}>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.clientCode} · {c.companyName}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2.5">
                <select value={f3} onChange={(e) => setF3(e.target.value)} className={inputCls} style={inputStyle}>
                  <option value="Khedma">Khedma</option>
                  <option value="Formation">Formation</option>
                </select>
                <input
                  type="number"
                  required
                  min="0"
                  value={f4}
                  onChange={(e) => setF4(e.target.value)}
                  placeholder="Value (SAR)"
                  className={inputCls}
                  style={inputStyle}
                />
              </div>
            </>
          )}

          {type === 'quotation' && (
            <>
              <input
                required
                value={f1}
                onChange={(e) => setF1(e.target.value)}
                placeholder="Quotation Subject"
                className={inputCls}
                style={inputStyle}
              />
              <select value={f2} onChange={(e) => setF2(e.target.value)} className={inputCls} style={inputStyle}>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.clientCode} · {c.companyName}</option>
                ))}
              </select>
              <input
                type="number"
                required
                min="0"
                value={f4}
                onChange={(e) => setF4(e.target.value)}
                placeholder="Total Quote (SAR)"
                className={inputCls}
                style={inputStyle}
              />
            </>
          )}

          {type === 'task' && (
            <>
              <input
                required
                value={f1}
                onChange={(e) => setF1(e.target.value)}
                placeholder="Task Title (e.g., Renew MISA License)"
                className={inputCls}
                style={inputStyle}
              />
              <select value={f2} onChange={(e) => setF2(e.target.value)} className={inputCls} style={inputStyle}>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.clientCode} · {c.companyName}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2.5">
                <select value={f3} onChange={(e) => setF3(e.target.value)} className={inputCls} style={inputStyle}>
                  {['MISA', 'Qiwa', 'Muqeem', 'Mudad', 'ZATCA', 'Chamber', 'CR', 'Absher', 'Gmail', 'Other'].map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
                <input type="date" value={f5} onChange={(e) => setF5(e.target.value)} className={inputCls} style={inputStyle} />
              </div>
            </>
          )}

          {type === 'service' && (
            <>
              <input
                required
                value={f1}
                onChange={(e) => setF1(e.target.value)}
                placeholder="Service Name"
                className={inputCls}
                style={inputStyle}
              />
              <select value={f3} onChange={(e) => setF3(e.target.value)} className={inputCls} style={inputStyle}>
                {['Formation', 'Renewal', 'Government', 'Khedma', 'Saudization', 'Other'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input
                type="number"
                required
                min="0"
                value={f4}
                onChange={(e) => setF4(e.target.value)}
                placeholder="Default Price (SAR)"
                className={inputCls}
                style={inputStyle}
              />
            </>
          )}

          {type === 'saudi' && (
            <>
              <input
                required
                value={f1}
                onChange={(e) => setF1(e.target.value)}
                placeholder="Saudi Employee Full Name"
                className={inputCls}
                style={inputStyle}
              />
              <input
                required
                value={f3}
                onChange={(e) => setF3(e.target.value)}
                placeholder="National ID (10 digits)"
                className={inputCls}
                style={inputStyle}
              />
              <select value={f2} onChange={(e) => setF2(e.target.value)} className={inputCls} style={inputStyle}>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.clientCode} · {c.companyName}</option>
                ))}
              </select>
            </>
          )}

          {type === 'khedma' && (
            <>
              <select value={f2} onChange={(e) => setF2(e.target.value)} className={inputCls} style={inputStyle}>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.clientCode} · {c.companyName}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={f3}
                  onChange={(e) => {
                    const plan = e.target.value as keyof PlanPricing;
                    setF3(plan);
                    setF4(String(planPrices[plan]));
                  }}
                  className={inputCls}
                  style={inputStyle}
                >
                  <option value="Basic">Basic ({planPrices.Basic} SAR)</option>
                  <option value="Standard">Standard ({planPrices.Standard} SAR)</option>
                  <option value="Premium">Premium ({planPrices.Premium} SAR)</option>
                </select>
                <input
                  type="number"
                  required
                  min="0"
                  value={f4}
                  onChange={(e) => setF4(e.target.value)}
                  placeholder="Monthly Fee (SAR)"
                  className={inputCls}
                  style={inputStyle}
                />
              </div>
            </>
          )}

          {type === 'staff' && (
            <>
              <input
                required
                value={f1}
                onChange={(e) => setF1(e.target.value)}
                placeholder="Staff Full Name"
                className={inputCls}
                style={inputStyle}
              />
              <input
                required
                value={f3}
                onChange={(e) => setF3(e.target.value)}
                placeholder="Username (e.g., sara.pro)"
                className={inputCls}
                style={inputStyle}
              />
              <input
                type="email"
                required
                value={f4}
                onChange={(e) => setF4(e.target.value)}
                placeholder="Email Address"
                className={inputCls}
                style={inputStyle}
              />
            </>
          )}

          {saveFailed && <p role="alert" className="text-xs text-red-700 dark:text-red-300">{saveError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border px-4 py-2 text-xs font-semibold"
              style={{ borderColor: 'var(--border-warm)' }}
            >
              Cancel
            </button>
            <button type="submit" className="brand-cta rounded-xl px-5 py-2 text-xs">
              Save Record
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
