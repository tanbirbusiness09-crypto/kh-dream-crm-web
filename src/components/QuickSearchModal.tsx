import React, { useEffect, useState } from 'react';
import { FileText, Receipt, Search, Users, X } from 'lucide-react';
import { Client, Invoice, PageId } from '../types/crm';

interface QuickSearchModalProps {
  open: boolean;
  onClose: () => void;
  clients: Client[];
  invoices: Invoice[];
  onNavigate: (page: PageId) => void;
}

export const QuickSearchModal: React.FC<QuickSearchModalProps> = ({
  open,
  onClose,
  clients,
  invoices,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const matchedClients = clients.filter(
    (c) =>
      c.companyName.toLowerCase().includes(q) ||
      c.name.toLowerCase().includes(q) ||
      c.crNumber.includes(q)
  );
  const matchedInvoices = invoices.filter(
    (inv) =>
      inv.invoiceNo.toLowerCase().includes(q) ||
      inv.clientName.toLowerCase().includes(q)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-4 pt-24 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="crm-card w-full max-w-lg rounded-2xl p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center gap-2.5 border-b pb-3"
          style={{ borderColor: 'var(--border-warm)' }}
        >
          <Search size={18} className="text-[#c59b38]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search clients, CR numbers, or invoices..."
            className="w-full bg-transparent text-[14.5px] outline-none"
            style={{ color: 'var(--text-primary)' }}
          />
          <button
            onClick={onClose}
            className="rounded-lg p-1 hover:bg-black/5"
            aria-label="Close search"
          >
            <X size={16} />
          </button>
        </div>

        <div className="mt-3 max-h-72 space-y-3 overflow-y-auto">
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
              <Users size={13} /> Clients
            </div>
            {matchedClients.length === 0 ? (
              <div className="px-2 py-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                No matching clients
              </div>
            ) : (
              matchedClients.map((client) => (
                <button
                  key={client.id}
                  onClick={() => {
                    onNavigate('client-list');
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-start text-[13.5px] transition-colors hover:bg-[#c59b38]/12"
                >
                  <div>
                    <div className="font-semibold">{client.companyName}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {client.name} · CR {client.crNumber}
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[#c59b38]">{client.city}</span>
                </button>
              ))
            )}
          </div>

          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
              <Receipt size={13} /> Invoices
            </div>
            {matchedInvoices.length === 0 ? (
              <div className="px-2 py-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                No matching invoices
              </div>
            ) : (
              matchedInvoices.map((inv) => (
                <button
                  key={inv.id}
                  onClick={() => {
                    onNavigate('invoices');
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-start text-[13.5px] transition-colors hover:bg-[#c59b38]/12"
                >
                  <div className="flex items-center gap-2">
                    <FileText size={15} className="text-[#8e0b13]" />
                    <div>
                      <div className="font-semibold">{inv.invoiceNo}</div>
                      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {inv.clientName} · {inv.dueDate}
                      </div>
                    </div>
                  </div>
                  <span className="font-bold text-red-500">
                    {inv.total.toLocaleString('en-US', { minimumFractionDigits: 2 })} SAR
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
