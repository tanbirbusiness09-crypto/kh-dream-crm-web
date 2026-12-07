import React, { useEffect, useState } from 'react';
import { CheckSquare, FileSignature, FileText, Receipt, Search, Users, X } from 'lucide-react';
import { Agreement, Client, ClientTask, Invoice, KhedmaSubscription, PageId, Quotation, SaudiEmployee } from '../types/crm';

interface QuickSearchModalProps {
  open: boolean;
  onClose: () => void;
  clients: Client[];
  invoices: Invoice[];
  agreements: Agreement[];
  tasks: ClientTask[];
  quotations?: Quotation[];
  saudiEmployees?: SaudiEmployee[];
  khedmaSubs?: KhedmaSubscription[];
  onNavigate: (page: PageId) => void;
  onOpenDossier: (clientId: string) => void;
}

export const QuickSearchModal: React.FC<QuickSearchModalProps> = ({
  open,
  onClose,
  clients,
  invoices,
  agreements,
  tasks,
  quotations = [],
  saudiEmployees = [],
  khedmaSubs = [],
  onNavigate,
  onOpenDossier,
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
      c.clientCode.toLowerCase().includes(q) ||
      c.crNumber.includes(q)
  );
  const matchedInvoices = invoices.filter(
    (inv) =>
      inv.invoiceNo.toLowerCase().includes(q) ||
      inv.clientName.toLowerCase().includes(q)
  );
  const matchedAgreements = agreements.filter(
    (ag) =>
      ag.code.toLowerCase().includes(q) ||
      ag.title.toLowerCase().includes(q) ||
      ag.clientName.toLowerCase().includes(q)
  );
  const matchedTasks = tasks.filter(
    (tk) =>
      tk.title.toLowerCase().includes(q) ||
      tk.clientName.toLowerCase().includes(q) ||
      tk.platform.toLowerCase().includes(q)
  );
  const matchedQuotations = q
    ? quotations.filter(
        (qt) =>
          qt.code.toLowerCase().includes(q) ||
          qt.title.toLowerCase().includes(q) ||
          qt.clientName.toLowerCase().includes(q)
      )
    : [];
  const matchedSaudi = q
    ? saudiEmployees.filter(
        (emp) =>
          emp.name.toLowerCase().includes(q) ||
          emp.nationalId.includes(q) ||
          emp.clientName.toLowerCase().includes(q)
      )
    : [];
  const matchedKhedma = q
    ? khedmaSubs.filter(
        (sub) =>
          sub.clientName.toLowerCase().includes(q) ||
          sub.clientCode.toLowerCase().includes(q) ||
          sub.plan.toLowerCase().includes(q)
      )
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-20 backdrop-blur-xs"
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
          <Search size={18} className="text-[#dc1e2a]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search clients, CR, invoices, agreements, or tasks..."
            className="w-full bg-transparent text-[14px] outline-none"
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

        <div className="mt-3 max-h-80 space-y-3 overflow-y-auto">
          {/* Clients (opens Dossier directly) */}
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
              <Users size={13} className="text-[#1b2566] dark:text-blue-300" /> Clients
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
                    onOpenDossier(client.id);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-start text-[13px] transition-colors hover:bg-[#1b2566]/8 dark:hover:bg-white/8"
                >
                  <div>
                    <div className="font-semibold">{client.companyName}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {client.clientCode} · {client.name} · CR {client.crNumber}
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#dc1e2a]">Dossier ↗</span>
                </button>
              ))
            )}
          </div>

          {/* Invoices */}
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
              <Receipt size={13} className="text-[#dc1e2a]" /> Invoices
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
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-start text-[13px] transition-colors hover:bg-[#1b2566]/8 dark:hover:bg-white/8"
                >
                  <div className="flex items-center gap-2">
                    <FileText size={15} className="text-[#1b2566] dark:text-blue-300" />
                    <div>
                      <div className="font-semibold">{inv.invoiceNo}</div>
                      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {inv.clientName} · {inv.dueDate}
                      </div>
                    </div>
                  </div>
                  <span className="font-bold text-[#dc1e2a]">
                    {inv.total.toLocaleString('en-US', { minimumFractionDigits: 2 })} SAR
                  </span>
                </button>
              ))
            )}
          </div>

          {/* Agreements */}
          {matchedAgreements.length > 0 && (
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
                <FileSignature size={13} className="text-[#1b2566] dark:text-blue-300" /> Agreements
              </div>
              {matchedAgreements.map((ag) => (
                <button
                  key={ag.id}
                  onClick={() => {
                    onNavigate('agreements');
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-start text-[13px] transition-colors hover:bg-[#1b2566]/8 dark:hover:bg-white/8"
                >
                  <div>
                    <div className="font-semibold">{ag.code} — {ag.title}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{ag.clientName}</div>
                  </div>
                  <span className="text-xs font-bold">{ag.category}</span>
                </button>
              ))}
            </div>
          )}

          {/* Tasks */}
          {matchedTasks.length > 0 && (
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
                <CheckSquare size={13} className="text-[#1b2566] dark:text-blue-300" /> Tasks
              </div>
              {matchedTasks.map((tk) => (
                <button
                  key={tk.id}
                  onClick={() => {
                    onNavigate('client-tasks');
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-start text-[13px] transition-colors hover:bg-[#1b2566]/8 dark:hover:bg-white/8"
                >
                  <div>
                    <div className="font-semibold">{tk.title}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {tk.clientName} · {tk.platform}
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#dc1e2a]">{tk.status}</span>
                </button>
              ))}
            </div>
          )}

          {/* Quotations */}
          {matchedQuotations.length > 0 && (
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
                <FileText size={13} className="text-[#1b2566] dark:text-blue-300" /> Quotations
              </div>
              {matchedQuotations.map((qt) => (
                <button
                  key={qt.id}
                  onClick={() => {
                    onNavigate('quotations');
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-start text-[13px] transition-colors hover:bg-[#1b2566]/8 dark:hover:bg-white/8"
                >
                  <div>
                    <div className="font-semibold">{qt.code} · {qt.title}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{qt.clientName}</div>
                  </div>
                  <span className="text-xs font-bold text-[#1b2566] dark:text-blue-300">{qt.status}</span>
                </button>
              ))}
            </div>
          )}

          {/* Saudi Employees */}
          {matchedSaudi.length > 0 && (
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
                <Users size={13} className="text-[#1b2566] dark:text-blue-300" /> Saudization
              </div>
              {matchedSaudi.map((emp) => (
                <button
                  key={emp.id}
                  onClick={() => {
                    onNavigate('saudization');
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-start text-[13px] transition-colors hover:bg-[#1b2566]/8 dark:hover:bg-white/8"
                >
                  <div>
                    <div className="font-semibold">{emp.name}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{emp.clientName} · {emp.nationalId}</div>
                  </div>
                  <span className="text-xs font-bold text-emerald-600">{emp.status}</span>
                </button>
              ))}
            </div>
          )}

          {/* Khedma */}
          {matchedKhedma.length > 0 && (
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>
                <FileSignature size={13} className="text-[#1b2566] dark:text-blue-300" /> Khedma
              </div>
              {matchedKhedma.map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => {
                    onNavigate('khedma');
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-start text-[13px] transition-colors hover:bg-[#1b2566]/8 dark:hover:bg-white/8"
                >
                  <div>
                    <div className="font-semibold">{sub.clientName}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{sub.clientCode} · {sub.plan}</div>
                  </div>
                  <span className="text-xs font-bold text-[#1b2566] dark:text-blue-300">{sub.status}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
