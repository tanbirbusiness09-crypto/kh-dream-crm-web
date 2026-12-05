import React, { useState } from 'react';
import { X } from 'lucide-react';
import { Client, ServiceCatalogItem } from '../types/crm';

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
  onClose: () => void;
  onSave: (type: Exclude<AddModalType, null>, payload: Record<string, string>) => void;
}

export const AddRecordModal: React.FC<AddRecordModalProps> = ({
  type,
  clients,
  services,
  onClose,
  onSave,
}) => {
  const [f1, setF1] = useState('');
  const [f2, setF2] = useState('');
  const [f3, setF3] = useState('');
  const [f4, setF4] = useState('');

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
    onSave(type, { f1, f2, f3, f4 });
    setF1('');
    setF2('');
    setF3('');
    setF4('');
    onClose();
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
                className="w-full rounded-xl border px-3 py-2 outline-none"
                style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
              />
              <input
                value={f2}
                onChange={(e) => setF2(e.target.value)}
                placeholder="Contact Person Name"
                className="w-full rounded-xl border px-3 py-2 outline-none"
                style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
              />
              <input
                value={f3}
                onChange={(e) => setF3(e.target.value)}
                placeholder="CR Number"
                className="w-full rounded-xl border px-3 py-2 outline-none"
                style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
              />
              <select
                value={f4 || 'Main'}
                onChange={(e) => setF4(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 outline-none"
                style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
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
                className="w-full rounded-xl border px-3 py-2 outline-none"
                style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
              />
              <select
                value={f2 || clients[0]?.id || ''}
                onChange={(e) => setF2(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 outline-none"
                style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.companyName}</option>
                ))}
              </select>
              <select
                value={f3}
                onChange={(e) => {
                  setF3(e.target.value);
                  const srv = services.find((s) => s.id === e.target.value);
                  if (srv) setF4(String(srv.defaultPrice));
                }}
                className="w-full rounded-xl border px-3 py-2 outline-none"
                style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
              >
                <option value="">-- Pick Service from Catalog (Optional) --</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} · {s.name} ({s.defaultPrice} SAR)
                  </option>
                ))}
              </select>
              <input
                type="number"
                required
                value={f4}
                onChange={(e) => setF4(e.target.value)}
                placeholder="Total Amount (SAR)"
                className="w-full rounded-xl border px-3 py-2 outline-none"
                style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
              />
            </>
          )}

          {(type === 'agreement' || type === 'quotation' || type === 'task' || type === 'service' || type === 'saudi' || type === 'khedma' || type === 'staff') && (
            <>
              <input
                required
                value={f1}
                onChange={(e) => setF1(e.target.value)}
                placeholder={
                  type === 'saudi'
                    ? 'Employee Full Name'
                    : type === 'staff'
                    ? 'Staff Full Name'
                    : type === 'service'
                    ? 'Service Name'
                    : type === 'khedma'
                    ? 'Client Company Name'
                    : 'Title / Subject'
                }
                className="w-full rounded-xl border px-3 py-2 outline-none"
                style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
              />
              <input
                value={f2}
                onChange={(e) => setF2(e.target.value)}
                placeholder={
                  type === 'saudi'
                    ? 'National ID (10 digits)'
                    : type === 'staff'
                    ? 'Username (e.g., sara.pro)'
                    : type === 'service'
                    ? 'Category (Formation/Khedma/Government)'
                    : type === 'khedma'
                    ? 'Plan (Basic / Standard / Premium)'
                    : 'Client Company Name'
                }
                className="w-full rounded-xl border px-3 py-2 outline-none"
                style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
              />
              <input
                value={f3}
                onChange={(e) => setF3(e.target.value)}
                placeholder={
                  type === 'saudi'
                    ? 'Client Company Name'
                    : type === 'staff'
                    ? 'Email Address'
                    : type === 'task'
                    ? 'Platform (MISA / Qiwa / ZATCA)'
                    : 'Amount / Fee (SAR)'
                }
                className="w-full rounded-xl border px-3 py-2 outline-none"
                style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
              />
            </>
          )}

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
