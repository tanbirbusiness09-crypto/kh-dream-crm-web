import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Eye,
  FileSpreadsheet,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { ClientAvatar } from './ClientAvatar';
import {
  Agreement,
  Client,
  Invoice,
  PageId,
  Quotation,
  ServiceCatalogItem,
  StaffUser,
} from '../types/crm';

interface OperationsViewsProps {
  page: 'client-list' | 'agreements' | 'quotations' | 'invoices' | 'manage-services';
  clients: Client[];
  agreements: Agreement[];
  quotations: Quotation[];
  invoices: Invoice[];
  services: ServiceCatalogItem[];
  staffUsers?: StaffUser[];
  currentUserEmail?: string;
  canViewAllClients?: boolean;
  defaultClientScope?: 'all' | 'mine';
  onNavigate: (page: PageId) => void;
  onOpenDossier: (clientId: string) => void;
  onOpenNewClient?: () => void;
  onOpenImportClients?: () => void;
  onEditClient?: (client: Client) => void;
  onOpenAddModal: (type: 'client' | 'agreement' | 'quotation' | 'invoice' | 'service') => void;
  onDeleteClient: (id: string) => void;
  onDeleteAgreement: (id: string) => void;
  onUpdateAgreementStatus?: (id: string, status: Agreement['status']) => void;
  onDeleteQuotation: (id: string) => void;
  onUpdateQuotationStatus: (id: string, status: Quotation['status']) => void;
  onConvertQuotationToInvoice?: (quotation: Quotation) => void;
  onRecordPayment: (invoiceId: string, amount: number) => void;
  onDeleteInvoice: (id: string) => void;
  onPrintInvoice?: (inv: Invoice) => void;
  onDeleteService: (id: string) => void;
  onUpdateService?: (service: ServiceCatalogItem) => void;
  onResetServices: () => void;
  onBulkUpdateClients?: (ids: string[], patch: Partial<Client>) => void;
  onBulkDeleteClients?: (ids: string[]) => void;
}

interface SavedClientFilter {
  id: string;
  name: string;
  scope: 'all' | 'mine' | 'unassigned';
  tab: 'All' | 'Main' | 'Khedma';
  balance: 'All' | 'Clear' | 'Due';
  search: string;
}

const SAVED_FILTER_KEY = 'kh_client_saved_filters';

function readSavedFilters(): SavedClientFilter[] {
  try {
    const raw = localStorage.getItem(SAVED_FILTER_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as SavedClientFilter[]) : [];
  } catch {
    return [];
  }
}

function csvCell(value: string): string {
  const text = value ?? '';
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function downloadClientCsv(list: Client[]) {
  const headers = [
    'Client Code', 'Company Name', 'Arabic Name', 'Contact Person', 'Mobile', 'Email',
    'CR Number', 'MISA Number', 'Type', 'Status', 'Account Manager', 'City', 'Created',
  ];
  const lines = list.map((c) => [
    c.clientCode, c.companyName, c.arabicName, c.name, c.phone, c.email,
    c.crNumber, c.misaNumber, c.clientType, c.status, c.accountManagerName || c.accountManager || '',
    c.city, c.createdAt,
  ].map((v) => csvCell(String(v ?? ''))).join(','));
  const csv = [headers.join(','), ...lines].join('\r\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `clients-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export const OperationsViews: React.FC<OperationsViewsProps> = ({
  page,
  clients,
  agreements,
  quotations,
  invoices,
  services,
  staffUsers = [],
  currentUserEmail,
  canViewAllClients = true,
  defaultClientScope,
  onNavigate,
  onOpenDossier,
  onOpenNewClient,
  onOpenImportClients,
  onEditClient,
  onOpenAddModal,
  onDeleteClient,
  onDeleteAgreement,
  onUpdateAgreementStatus,
  onDeleteQuotation,
  onUpdateQuotationStatus,
  onConvertQuotationToInvoice,
  onRecordPayment,
  onDeleteInvoice,
  onPrintInvoice,
  onDeleteService,
  onUpdateService,
  onResetServices,
  onBulkUpdateClients,
  onBulkDeleteClients,
}) => {
  const [search, setSearch] = useState('');
  useEffect(() => {
    setSearch('');
  }, [page]);
  const [clientTab, setClientTab] = useState<'All' | 'Main' | 'Khedma'>('All');
  const [clientScope, setClientScope] = useState<'all' | 'mine' | 'unassigned'>(
    defaultClientScope ?? (canViewAllClients ? 'all' : 'mine')
  );
  const [clientViewMode, setClientViewMode] = useState<'cards' | 'table'>('cards');
  const [clientBalanceFilter, setClientBalanceFilter] = useState<'All' | 'Clear' | 'Due'>('All');
  const [selectedClientIds, setSelectedClientIds] = useState<string[]>([]);
  const [savedFilters, setSavedFilters] = useState<SavedClientFilter[]>(readSavedFilters);
  const [activeFilterId, setActiveFilterId] = useState('');
  const [agrCat, setAgrCat] = useState<'All' | 'Formation' | 'Khedma'>('All');
  const [invStatus, setInvStatus] = useState<'All' | 'Unpaid' | 'Partial' | 'Paid' | 'Overdue'>('All');
  const [invClientFilter, setInvClientFilter] = useState<string>('All');
  const [srvCat, setSrvCat] = useState<string>('All');
  const [paymentModalInv, setPaymentModalInv] = useState<Invoice | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [editSrvName, setEditSrvName] = useState('');
  const [editSrvPrice, setEditSrvPrice] = useState('');
  const [previewDoc, setPreviewDoc] = useState<{
    type: 'Agreement' | 'Quotation' | 'Invoice';
    code: string;
    clientName: string;
    title: string;
    date: string;
    total: number;
    paid?: number;
    status: string;
    items?: Invoice['items'];
    subtotal?: number;
    vatRate?: number;
    vatAmount?: number;
    notes?: string;
  } | null>(null);

  const formatSAR = (v: number) =>
    `${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} SAR`;

  const modals = (
    <>
      {/* Partial / Full Payment Modal */}
      {paymentModalInv && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 backdrop-blur-xs"
          onClick={() => setPaymentModalInv(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              const amt = Number(paymentAmount);
              if (amt > 0) {
                onRecordPayment(paymentModalInv.id, amt);
                setPaymentModalInv(null);
              }
            }}
            className="crm-card w-full max-w-sm space-y-4 rounded-2xl p-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-bold">Record Payment — {paymentModalInv.invoiceNo}</h3>
              <button type="button" onClick={() => setPaymentModalInv(null)} className="rounded p-1 hover:bg-black/5">
                <X size={16} />
              </button>
            </div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Client: <strong>{paymentModalInv.clientName}</strong> · Balance Due:{' '}
              <strong className="text-[#dc1e2a]">{formatSAR(Math.max(0, paymentModalInv.total - paymentModalInv.paid))}</strong>
            </div>
            <input
              type="number"
              step="0.01"
              min="0.01"
              max={Math.max(0, paymentModalInv.total - paymentModalInv.paid)}
              required
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(e.target.value)}
              placeholder="Payment Amount (SAR)"
              className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
              style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPaymentModalInv(null)}
                className="rounded-xl border px-3.5 py-1.5 text-xs font-semibold"
                style={{ borderColor: 'var(--border-warm)' }}
              >
                Cancel
              </button>
              <button type="submit" className="brand-cta rounded-xl px-4 py-1.5 text-xs">
                Save Payment
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Printable Document / Invoice / Agreement Preview Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 backdrop-blur-xs"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border bg-white p-6 text-slate-900 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b pb-4">
              <img src="./kh-logo.jpg" alt="KH Dream" className="h-10 w-auto object-contain" />
              <div className="text-end">
                <div className="text-xs font-bold tracking-wider text-[#dc1e2a] uppercase">{previewDoc.type}</div>
                <div className="font-mono text-sm font-extrabold">{previewDoc.code}</div>
                <span className="mt-1 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                  {previewDoc.status}
                </span>
              </div>
            </div>
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Client</span>
                <span className="font-bold">{previewDoc.clientName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Description</span>
                <span className="font-semibold">{previewDoc.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date / Due</span>
                <span>{previewDoc.date}</span>
              </div>
              {previewDoc.items && previewDoc.items.length > 0 && (
                <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                  {previewDoc.items.map((it) => (
                    <div key={it.id} className="flex justify-between gap-2">
                      <span className="font-semibold">{it.description} × {it.qty}</span>
                      <span className="font-bold tabular-nums">{formatSAR(it.qty * it.unitPrice)}</span>
                    </div>
                  ))}
                  {previewDoc.subtotal !== undefined && previewDoc.vatAmount !== undefined && (
                    <div className="border-t border-slate-200 pt-1.5 text-[11px] text-slate-600">
                      <div className="flex justify-between"><span>Subtotal</span><span>{formatSAR(previewDoc.subtotal)}</span></div>
                      <div className="flex justify-between"><span>VAT ({previewDoc.vatRate ?? 15}%)</span><span>{formatSAR(previewDoc.vatAmount)}</span></div>
                    </div>
                  )}
                </div>
              )}
              {previewDoc.notes && (
                <div className="text-xs text-slate-500">Note: {previewDoc.notes}</div>
              )}
              <div className="flex justify-between border-t pt-2">
                <span className="font-bold">Total Amount</span>
                <span className="text-base font-extrabold text-[#1b2566]">{formatSAR(previewDoc.total)}</span>
              </div>
              {previewDoc.paid !== undefined && (
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Paid / Remaining</span>
                  <span>
                    {formatSAR(previewDoc.paid)} / <strong className="text-[#dc1e2a]">{formatSAR(Math.max(0, previewDoc.total - previewDoc.paid))}</strong>
                  </span>
                </div>
              )}
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setPreviewDoc(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                onClick={() => window.print()}
                className="brand-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
              >
                <Printer size={14} /> Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  // 1. CLIENT LIST
  if (page === 'client-list') {
    const mainCount = clients.filter((c) => c.clientType === 'Main').length;
    const khedmaCount = clients.filter((c) => c.clientType === 'Khedma').length;
    const clientDue = (c: Client) =>
      invoices
        .filter((i) => i.clientId === c.id || i.clientName === c.companyName)
        .reduce((s, i) => s + Math.max(0, i.total - i.paid), 0);

    const withBalanceCount = clients.filter((c) => clientDue(c) > 0).length;

    const myEmail = (currentUserEmail ?? '').trim().toLowerCase();
    const isMine = (c: Client) => Boolean(myEmail) && (c.accountManager ?? '').toLowerCase() === myEmail;
    const isUnassigned = (c: Client) => !(c.accountManager ?? '').trim();

    const mineCount = clients.filter(isMine).length;
    const unassignedCount = clients.filter(isUnassigned).length;
    const scopeCount = canViewAllClients
      ? { all: clients.length, mine: mineCount, unassigned: unassignedCount }
      : { all: clients.length, mine: mineCount, unassigned: unassignedCount };

    const filtered = clients.filter((c) => {
      const matchesType = clientTab === 'All' || c.clientType === clientTab;
      const due = clientDue(c);
      const matchesBal =
        clientBalanceFilter === 'All' ||
        (clientBalanceFilter === 'Due' ? due > 0 : due <= 0);
      const matchesScope =
        clientScope === 'all'
          ? true
          : clientScope === 'mine'
            ? isMine(c)
            : isUnassigned(c);
      const q = search.toLowerCase();
      const matchesQ =
        c.companyName.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.clientCode.toLowerCase().includes(q) ||
        c.crNumber.includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.accountManagerName ?? '').toLowerCase().includes(q);
      return matchesType && matchesBal && matchesScope && matchesQ;
    });

    const managerLabel = (c: Client) => {
      const name = c.accountManagerName || staffUsers.find(
        (s) => s.email.toLowerCase() === (c.accountManager ?? '').toLowerCase()
      )?.fullName;
      return name || c.accountManager || '';
    };

    const toggleClient = (id: string) =>
      setSelectedClientIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
    const toggleAll = () => {
      const visibleIds = filtered.map((c) => c.id);
      const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedClientIds.includes(id));
      setSelectedClientIds(allSelected ? [] : visibleIds);
    };
    const selectedVisible = filtered.filter((c) => selectedClientIds.includes(c.id));

    const persistFilters = (next: SavedClientFilter[]) => {
      setSavedFilters(next);
      try {
        localStorage.setItem(SAVED_FILTER_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
    };

    const saveCurrentFilter = () => {
      const name = window.prompt('Name this filter (e.g. Riyadh Main clients with balance due)');
      if (!name || !name.trim()) return;
      const preset: SavedClientFilter = {
        id: `flt-${Date.now()}`,
        name: name.trim(),
        scope: clientScope,
        tab: clientTab,
        balance: clientBalanceFilter,
        search,
      };
      persistFilters([...savedFilters.filter((f) => f.name !== preset.name), preset]);
      setActiveFilterId(preset.id);
    };

    const applySavedFilter = (id: string) => {
      setActiveFilterId(id);
      const preset = savedFilters.find((f) => f.id === id);
      if (!preset) return;
      setClientScope(preset.scope);
      setClientTab(preset.tab);
      setClientBalanceFilter(preset.balance);
      setSearch(preset.search);
    };

    const deleteSavedFilter = () => {
      if (!activeFilterId) return;
      persistFilters(savedFilters.filter((f) => f.id !== activeFilterId));
      setActiveFilterId('');
    };

    const bulkAssign = (email: string) => {
      if (!onBulkUpdateClients || !email || selectedClientIds.length === 0) return;
      const person = staffUsers.find((s) => s.email.toLowerCase() === email.toLowerCase());
      onBulkUpdateClients(selectedClientIds, {
        accountManager: email,
        accountManagerName: person?.fullName ?? '',
      });
      setSelectedClientIds([]);
    };

    const bulkStatus = (status: Client['status']) => {
      if (!onBulkUpdateClients || selectedClientIds.length === 0) return;
      onBulkUpdateClients(selectedClientIds, { status });
      setSelectedClientIds([]);
    };

    const bulkDelete = () => {
      if (!onBulkDeleteClients || selectedClientIds.length === 0) return;
      if (!window.confirm(`Delete ${selectedClientIds.length} selected client(s)? This cannot be undone.`)) return;
      onBulkDeleteClients(selectedClientIds);
      setSelectedClientIds([]);
    };

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[24px] font-bold">Client Directory</h1>
            <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
              Manage client profiles, photos, documents, portals &amp; billing
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onOpenImportClients && (
              <button
                onClick={onOpenImportClients}
                className="inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-[13px] font-bold hover:border-[#1b2566]"
                style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card)' }}
              >
                <FileSpreadsheet size={15} /> Import
              </button>
            )}
            <button
              onClick={() => (onOpenNewClient ? onOpenNewClient() : onOpenAddModal('client'))}
              className="brand-cta inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[13px]"
            >
              <Plus size={15} /> Add New Client
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          {[
            { label: 'Total Clients', value: clients.length },
            { label: 'Main Clients', value: mainCount },
            { label: 'Khedma Clients', value: khedmaCount },
            { label: 'With Balance Due', value: withBalanceCount },
          ].map((k) => (
            <div key={k.label} className="crm-card hover-lift rounded-2xl p-4 sm:p-5">
              <div className="text-sm font-bold" style={{ color: 'var(--text-muted)' }}>{k.label}</div>
              <div className="mt-1.5 text-3xl font-extrabold tabular-nums">{k.value}</div>
            </div>
          ))}
        </div>

        <div className="crm-card rounded-2xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-xl border p-0.5" style={{ borderColor: 'var(--border-warm)' }}>
                <button
                  onClick={() => setClientViewMode('cards')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold ${
                    clientViewMode === 'cards' ? 'bg-[#1b2566] text-white' : ''
                  }`}
                >
                  <LayoutGrid size={13} /> Cards
                </button>
                <button
                  onClick={() => setClientViewMode('table')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold ${
                    clientViewMode === 'table' ? 'bg-[#1b2566] text-white' : ''
                  }`}
                >
                  <List size={13} /> Table
                </button>
              </div>

              {([
                { id: 'All', label: `All (${clients.length})` },
                { id: 'Main', label: `Main (${mainCount})` },
                { id: 'Khedma', label: `Khedma (${khedmaCount})` },
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setClientTab(tab.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                    clientTab === tab.id ? 'bg-[#1b2566] text-white' : 'border'
                  }`}
                  style={clientTab !== tab.id ? { borderColor: 'var(--border-warm)' } : undefined}
                >
                  {tab.label}
                </button>
              ))}

              <div className="mx-1 h-5 w-px" style={{ backgroundColor: 'var(--border-warm)' }} />

              <button
                onClick={() => setClientScope('mine')}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                  clientScope === 'mine' ? 'bg-emerald-600 text-white' : 'border'
                }`}
                style={clientScope !== 'mine' ? { borderColor: 'var(--border-warm)' } : undefined}
              >
                My Clients ({scopeCount.mine})
              </button>
              {canViewAllClients && (
                <button
                  onClick={() => setClientScope('unassigned')}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                    clientScope === 'unassigned' ? 'bg-amber-500 text-white' : 'border'
                  }`}
                  style={clientScope !== 'unassigned' ? { borderColor: 'var(--border-warm)' } : undefined}
                >
                  Unassigned ({scopeCount.unassigned})
                </button>
              )}
              {canViewAllClients && (
                <button
                  onClick={() => setClientScope('all')}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                    clientScope === 'all' ? 'bg-[#1b2566] text-white' : 'border'
                  }`}
                  style={clientScope !== 'all' ? { borderColor: 'var(--border-warm)' } : undefined}
                >
                  All Clients
                </button>
              )}

              <select
                value={clientBalanceFilter}
                onChange={(e) => setClientBalanceFilter(e.target.value as 'All' | 'Clear' | 'Due')}
                className="rounded-xl border px-2.5 py-1.5 text-xs font-bold outline-none"
                style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
              >
                <option value="All">All Balances</option>
                <option value="Due">Balance Due</option>
                <option value="Clear">Clear</option>
              </select>
            </div>

            <div
              className="flex min-w-[230px] items-center gap-2 rounded-xl border px-3 py-1.5 text-xs"
              style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
            >
              <Search size={14} className="text-[#dc1e2a]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, code, CR, phone..."
                className="w-full bg-transparent outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <select
                value={activeFilterId}
                onChange={(e) => applySavedFilter(e.target.value)}
                className="rounded-xl border px-2.5 py-1.5 text-xs font-bold outline-none"
                style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
              >
                <option value="">Saved filters…</option>
                {savedFilters.map((f) => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
              <button
                onClick={saveCurrentFilter}
                className="rounded-xl border px-2.5 py-1.5 text-xs font-bold hover:border-[#1b2566]"
                style={{ borderColor: 'var(--border-warm)' }}
                title="Save current filter"
              >
                Save filter
              </button>
              {activeFilterId && (
                <button
                  onClick={deleteSavedFilter}
                  className="rounded-xl border px-2 py-1.5 text-xs font-bold text-red-500 hover:bg-red-500/10"
                  style={{ borderColor: 'var(--border-warm)' }}
                  title="Delete saved filter"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          </div>
        </div>

        {selectedClientIds.length > 0 && (
          <div className="crm-card rounded-2xl border p-4" style={{ borderColor: 'rgba(27,37,102,0.35)' }}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm font-extrabold">
                {selectedClientIds.length} client(s) selected
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value=""
                  onChange={(e) => bulkAssign(e.target.value)}
                  className="rounded-xl border px-2.5 py-1.5 text-xs font-bold outline-none"
                  style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
                >
                  <option value="">Assign manager…</option>
                  {staffUsers.filter((s) => s.status === 'Active').map((s) => (
                    <option key={s.id} value={s.email}>{s.fullName}</option>
                  ))}
                </select>
                <select
                  value=""
                  onChange={(e) => bulkStatus(e.target.value as Client['status'])}
                  className="rounded-xl border px-2.5 py-1.5 text-xs font-bold outline-none"
                  style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
                >
                  <option value="">Set status…</option>
                  <option value="Active">Active</option>
                  <option value="Pending">Pending</option>
                  <option value="Expired">Expired</option>
                </select>
                <button
                  onClick={() => downloadClientCsv(selectedVisible)}
                  className="rounded-xl border px-2.5 py-1.5 text-xs font-bold hover:border-[#1b2566]"
                  style={{ borderColor: 'var(--border-warm)' }}
                >
                  Export CSV
                </button>
                {onBulkDeleteClients && canViewAllClients && (
                  <button
                    onClick={bulkDelete}
                    className="rounded-xl border px-2.5 py-1.5 text-xs font-bold text-red-500 hover:bg-red-500/10"
                    style={{ borderColor: 'var(--border-warm)' }}
                  >
                    Delete
                  </button>
                )}
                <button
                  onClick={() => setSelectedClientIds([])}
                  className="rounded-xl px-2.5 py-1.5 text-xs font-bold hover:bg-black/5"
                >
                  Clear
                </button>
              </div>
            </div>
          </div>
        )}

        {clientViewMode === 'cards' ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((c) => {
              const due = clientDue(c);
              return (
                <div key={c.id} className="crm-card hover-lift relative flex flex-col justify-between gap-4 rounded-2xl p-5">
                  <input
                    type="checkbox"
                    checked={selectedClientIds.includes(c.id)}
                    onChange={() => toggleClient(c.id)}
                    onClick={(e) => e.stopPropagation()}
                    className="absolute end-4 top-4 h-4 w-4 cursor-pointer accent-[#1b2566]"
                    title="Select client"
                  />
                  <div className="flex items-start gap-3.5">
                    <ClientAvatar client={c} size="md" />
                    <div className="min-w-0 flex-1">
                      <button
                        onClick={() => onOpenDossier(c.id)}
                        className="truncate text-start text-[16px] font-extrabold hover:text-[#dc1e2a]"
                      >
                        {c.companyName}
                      </button>
                      <div className="truncate text-xs" style={{ color: 'var(--text-muted)' }}>
                        {c.arabicName}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <span className="rounded-md bg-[#1b2566]/10 px-2 py-0.5 font-mono text-[11px] font-bold text-[#1b2566] dark:bg-blue-500/20 dark:text-blue-300">
                          {c.clientCode}
                        </span>
                        <span className="rounded-md bg-slate-500/10 px-2 py-0.5 text-[11px] font-bold">
                          {c.clientType}
                        </span>
                        {due > 0 ? (
                          <span className="rounded-full bg-red-500/15 px-2.5 py-0.5 text-[11px] font-bold text-[#dc1e2a]">
                            Due {formatSAR(due)}
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600">
                            Clear
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div
                    className="space-y-1.5 rounded-xl border px-3.5 py-2.5 text-xs"
                    style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
                  >
                    <div className="flex justify-between gap-2">
                      <span style={{ color: 'var(--text-muted)' }}>Contact</span>
                      <span className="truncate font-bold">{c.name}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span style={{ color: 'var(--text-muted)' }}>Manager</span>
                      <span className={`truncate font-bold ${managerLabel(c) ? '' : 'text-amber-600'}`}>
                        {managerLabel(c) || 'Unassigned'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span style={{ color: 'var(--text-muted)' }}>Mobile</span>
                      <span className="font-bold">{c.phone}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span style={{ color: 'var(--text-muted)' }}>CR / MISA</span>
                      <span className="font-mono font-bold">{c.crNumber} · {c.misaNumber}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onOpenDossier(c.id)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1b2566] px-3 py-2 text-xs font-bold text-white shadow-[0_2px_0_#0f1642] transition-opacity hover:opacity-90"
                    >
                      <Eye size={13} /> View
                    </button>
                    {onEditClient && (
                      <button
                        onClick={() => onEditClient(c)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors hover:border-[#1b2566]"
                        style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card)' }}
                      >
                        <Pencil size={13} /> Edit
                      </button>
                    )}
                    <button
                      onClick={() => {
                        if (window.confirm(`Remove ${c.companyName} from Client List?`)) {
                          onDeleteClient(c.id);
                        }
                      }}
                      className="rounded-xl border p-2 text-red-500 hover:bg-red-500/10"
                      style={{ borderColor: 'var(--border-warm)' }}
                      title="Remove"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="crm-card rounded-2xl p-5">
            <div className="overflow-x-auto">
              <table className="w-full text-start text-[13px]">
                <thead>
                  <tr className="border-b text-xs font-bold uppercase" style={{ borderColor: 'var(--border-warm)', color: 'var(--text-muted)' }}>
                    <th className="py-2.5 pe-2">
                      <input
                        type="checkbox"
                        checked={filtered.length > 0 && filtered.every((c) => selectedClientIds.includes(c.id))}
                        onChange={toggleAll}
                        className="h-4 w-4 cursor-pointer accent-[#1b2566]"
                        title="Select all"
                      />
                    </th>
                    <th className="py-2.5 pe-4 text-start">Client / Company</th>
                    <th className="py-2.5 pe-4 text-start">Type</th>
                    <th className="py-2.5 pe-4 text-start">Contact</th>
                    <th className="py-2.5 pe-4 text-start">Manager</th>
                    <th className="py-2.5 pe-4 text-start">Status</th>
                    <th className="py-2.5 text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((c) => {
                    const due = clientDue(c);
                    return (
                      <tr
                        key={c.id}
                        className="border-b last:border-0 hover:bg-black/2 dark:hover:bg-white/2"
                        style={{ borderColor: 'var(--border-warm)' }}
                      >
                        <td className="py-3 pe-2">
                          <input
                            type="checkbox"
                            checked={selectedClientIds.includes(c.id)}
                            onChange={() => toggleClient(c.id)}
                            className="h-4 w-4 cursor-pointer accent-[#1b2566]"
                          />
                        </td>
                        <td className="py-3 pe-4">
                          <div className="flex items-center gap-3">
                            <ClientAvatar client={c} size="sm" />
                            <div>
                              <button
                                onClick={() => onOpenDossier(c.id)}
                                className="text-start font-bold hover:text-[#dc1e2a]"
                              >
                                {c.companyName}
                              </button>
                              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                {c.clientCode} · {c.name}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 pe-4">
                          <span className="rounded-md bg-[#1b2566]/10 px-2 py-0.5 text-xs font-bold text-[#1b2566] dark:bg-blue-500/20 dark:text-blue-300">
                            {c.clientType}
                          </span>
                        </td>
                        <td className="py-3 pe-4">
                          <div>{c.phone}</div>
                          <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{c.email}</div>
                        </td>
                        <td className="py-3 pe-4">
                          {managerLabel(c) ? (
                            <span className="font-semibold">{managerLabel(c)}</span>
                          ) : (
                            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-bold text-amber-600">
                              Unassigned
                            </span>
                          )}
                        </td>
                        <td className="py-3 pe-4">
                          {due > 0 ? (
                            <span className="rounded-full bg-red-500/15 px-2.5 py-0.5 text-xs font-bold text-[#dc1e2a]">
                              Due {formatSAR(due)}
                            </span>
                          ) : (
                            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-600">
                              Clear
                            </span>
                          )}
                        </td>
                        <td className="py-3 text-end">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => onOpenDossier(c.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#1b2566] px-2.5 py-1 text-xs font-semibold text-white hover:opacity-90"
                            >
                              View <ArrowUpRight size={13} />
                            </button>
                            {onEditClient && (
                              <button
                                onClick={() => onEditClient(c)}
                                className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold hover:border-[#1b2566]"
                                style={{ borderColor: 'var(--border-warm)' }}
                              >
                                <Pencil size={12} /> Edit
                              </button>
                            )}
                            <button
                              onClick={() => {
                                if (window.confirm(`Remove ${c.companyName} from Client List?`)) {
                                  onDeleteClient(c.id);
                                }
                              }}
                              className="rounded-lg border p-1.5 text-red-500 hover:bg-red-500/10"
                              style={{ borderColor: 'var(--border-warm)' }}
                              title="Remove"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 2. AGREEMENTS
  if (page === 'agreements') {
    const filtered = agreements.filter((a) => {
      const matchesCat = agrCat === 'All' || a.category === agrCat;
      const matchesQ =
        a.code.toLowerCase().includes(search.toLowerCase()) ||
        a.clientName.toLowerCase().includes(search.toLowerCase()) ||
        a.title.toLowerCase().includes(search.toLowerCase());
      return matchesCat && matchesQ;
    });

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[24px] font-bold">Agreements</h1>
            <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
              Formation & Khedma service agreements with print/PDF support
            </p>
          </div>
          <button
            onClick={() => onOpenAddModal('agreement')}
            className="brand-cta inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[13px]"
          >
            <Plus size={15} /> New Agreement
          </button>
        </div>

        <div className="crm-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-1.5">
              {(['All', 'Formation', 'Khedma'] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setAgrCat(cat)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                    agrCat === cat ? 'bg-[#1b2566] text-white' : 'border'
                  }`}
                  style={agrCat !== cat ? { borderColor: 'var(--border-warm)' } : undefined}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div
              className="flex min-w-[220px] items-center gap-2 rounded-xl border px-3 py-1.5 text-xs"
              style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
            >
              <Search size={14} className="text-[#dc1e2a]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search records..."
                className="w-full bg-transparent outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start text-[13px]">
              <thead>
                <tr className="border-b text-[11px] uppercase" style={{ borderColor: 'var(--border-warm)', color: 'var(--text-muted)' }}>
                  <th className="py-2.5 pe-4 text-start">Number</th>
                  <th className="py-2.5 pe-4 text-start">Category</th>
                  <th className="py-2.5 pe-4 text-start">Client Name</th>
                  <th className="py-2.5 pe-4 text-start">Date</th>
                  <th className="py-2.5 text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((ag) => (
                  <tr key={ag.id} className="border-b last:border-0" style={{ borderColor: 'var(--border-warm)' }}>
                    <td className="py-3 pe-4 font-mono font-bold">{ag.code}</td>
                    <td className="py-3 pe-4">
                      <span className="rounded-md bg-[#1b2566]/10 px-2 py-0.5 text-xs font-bold text-[#1b2566] dark:bg-blue-500/20 dark:text-blue-300">
                        {ag.category} · {ag.tier}
                      </span>
                    </td>
                    <td className="py-3 pe-4 font-semibold">{ag.clientName}</td>
                    <td className="py-3 pe-4">{ag.date}</td>
                    <td className="py-3 text-end">
                      <div className="inline-flex items-center gap-1.5">
                        {onUpdateAgreementStatus && (
                          <select
                            value={ag.status}
                            onChange={(e) => onUpdateAgreementStatus(ag.id, e.target.value as Agreement['status'])}
                            className="rounded-lg border px-2 py-1 text-xs font-semibold outline-none"
                            style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card)' }}
                          >
                            <option value="Active">Active</option>
                            <option value="Expiring Soon">Expiring Soon</option>
                            <option value="Draft">Draft</option>
                          </select>
                        )}
                        <button
                          onClick={() =>
                            setPreviewDoc({
                              type: 'Agreement',
                              code: ag.code,
                              clientName: ag.clientName,
                              title: ag.title,
                              date: ag.date,
                              total: ag.value,
                              status: ag.status,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold"
                          style={{ borderColor: 'var(--border-warm)' }}
                        >
                          <Eye size={13} /> View / PDF
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`Delete agreement ${ag.title}?`)) onDeleteAgreement(ag.id);
                          }}
                          className="rounded-lg border p-1.5 text-red-500 hover:bg-red-500/10"
                          style={{ borderColor: 'var(--border-warm)' }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        {modals}
      </div>
    );
  }

  // 3. QUOTATIONS
  if (page === 'quotations') {
    const filtered = quotations.filter(
      (q) =>
        q.clientName.toLowerCase().includes(search.toLowerCase()) ||
        q.code.toLowerCase().includes(search.toLowerCase())
    );
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[24px] font-bold">Quotations</h1>
            <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
              Price proposals and corporate formation quotes
            </p>
          </div>
          <button
            onClick={() => onOpenAddModal('quotation')}
            className="brand-cta inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[13px]"
          >
            <Plus size={15} /> New Quotation
          </button>
        </div>

        <div className="crm-card rounded-2xl p-5">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              No records saved yet. Click "+ New Quotation" to create one.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filtered.map((q) => (
                <div
                  key={q.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm"
                  style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
                >
                  <div>
                    <div className="font-bold">{q.code} — {q.title}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {q.clientName} · Valid until {q.validUntil}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-extrabold">{formatSAR(q.total)}</span>
                    <select
                      value={q.status}
                      onChange={(e) => onUpdateQuotationStatus(q.id, e.target.value as Quotation['status'])}
                      className="rounded-lg border px-2 py-1 text-xs font-semibold outline-none"
                      style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card)' }}
                    >
                      <option value="Draft">Draft</option>
                      <option value="Sent">Sent</option>
                      <option value="Accepted">Accepted</option>
                    </select>
                    {onConvertQuotationToInvoice && (
                      <button
                        onClick={() => onConvertQuotationToInvoice(q)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#1b2566] px-2.5 py-1 text-xs font-semibold text-white hover:opacity-90"
                        title="Convert quotation to invoice"
                      >
                        <ArrowUpRight size={13} /> To Invoice
                      </button>
                    )}
                    <button
                      onClick={() =>
                        setPreviewDoc({
                          type: 'Quotation',
                          code: q.code,
                          clientName: q.clientName,
                          title: q.title,
                          date: q.date,
                          total: q.total,
                          status: q.status,
                        })
                      }
                      className="rounded-lg border px-2.5 py-1 text-xs font-semibold"
                      style={{ borderColor: 'var(--border-warm)' }}
                    >
                      View / PDF
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm(`Delete quotation ${q.code}?`)) onDeleteQuotation(q.id);
                      }}
                      className="rounded-lg border p-1.5 text-red-500 hover:bg-red-500/10"
                      style={{ borderColor: 'var(--border-warm)' }}
                      title="Remove quotation"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        {modals}
      </div>
    );
  }

  // 4. INVOICE LIST
  if (page === 'invoices') {
    const totalBilled = invoices.reduce((s, i) => s + i.total, 0);
    const collected = invoices.reduce((s, i) => s + i.paid, 0);
    const outstanding = invoices.reduce((s, i) => s + Math.max(0, i.total - i.paid), 0);
    const overdueCount = invoices.filter((i) => i.status === 'Overdue').length;

    const filtered = invoices.filter((i) => {
      const matchesStatus = invStatus === 'All' || i.status === invStatus;
      const matchesClient = invClientFilter === 'All' || i.clientName === invClientFilter;
      const matchesQ =
        i.invoiceNo.toLowerCase().includes(search.toLowerCase()) ||
        i.clientName.toLowerCase().includes(search.toLowerCase());
      return matchesStatus && matchesClient && matchesQ;
    });

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[24px] font-bold">Invoice List</h1>
            <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
              Billing, partial payments, overdue tracking & service catalog integration
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigate('manage-services')}
              className="rounded-xl border px-3.5 py-2 text-xs font-semibold"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-warm)' }}
            >
              Manage Services ({services.length})
            </button>
            <button
              onClick={() => onNavigate('new-invoice')}
              className="brand-cta inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[13px]"
            >
              <Plus size={15} /> New Invoice
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          {[
            { label: 'Total Billed', value: formatSAR(totalBilled) },
            { label: 'Collected', value: formatSAR(collected) },
            { label: 'Outstanding Due', value: formatSAR(outstanding) },
            { label: 'Overdue Invoices', value: overdueCount },
          ].map((k) => (
            <div key={k.label} className="crm-card hover-lift rounded-2xl p-4 sm:p-5">
              <div className="text-sm font-bold" style={{ color: 'var(--text-muted)' }}>{k.label}</div>
              <div className="mt-1.5 text-2xl font-extrabold tabular-nums sm:text-3xl">{k.value}</div>
            </div>
          ))}
        </div>

        <div className="crm-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(['All', 'Unpaid', 'Partial', 'Paid', 'Overdue'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setInvStatus(st)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                    invStatus === st ? 'bg-[#1b2566] text-white' : 'border'
                  }`}
                  style={invStatus !== st ? { borderColor: 'var(--border-warm)' } : undefined}
                >
                  {st}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={invClientFilter}
                onChange={(e) => setInvClientFilter(e.target.value)}
                className="rounded-xl border px-3 py-1.5 text-xs font-semibold outline-none"
                style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
              >
                <option value="All">All Clients</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.companyName}>{c.companyName}</option>
                ))}
              </select>
              <div
                className="flex min-w-[200px] items-center gap-2 rounded-xl border px-3 py-1.5 text-xs"
                style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
              >
                <Search size={14} className="text-[#dc1e2a]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search invoice or customer..."
                  className="w-full bg-transparent outline-none"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start text-[13px]">
              <thead>
                <tr className="border-b text-[11px] uppercase" style={{ borderColor: 'var(--border-warm)', color: 'var(--text-muted)' }}>
                  <th className="py-2.5 pe-4 text-start">Invoice No</th>
                  <th className="py-2.5 pe-4 text-start">Customer</th>
                  <th className="py-2.5 pe-4 text-start">Due Date</th>
                  <th className="py-2.5 pe-4 text-start">Total</th>
                  <th className="py-2.5 pe-4 text-start">Paid</th>
                  <th className="py-2.5 pe-4 text-start">Balance Due</th>
                  <th className="py-2.5 pe-4 text-start">Status</th>
                  <th className="py-2.5 text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((inv) => {
                  const balance = Math.max(0, inv.total - inv.paid);
                  return (
                    <tr key={inv.id} className="border-b last:border-0" style={{ borderColor: 'var(--border-warm)' }}>
                      <td className="py-3 pe-4 font-mono font-bold">{inv.invoiceNo}</td>
                      <td className="py-3 pe-4">
                        <button
                          onClick={() => onOpenDossier(inv.clientId)}
                          className="font-semibold hover:text-[#dc1e2a]"
                        >
                          {inv.clientName}
                        </button>
                      </td>
                      <td className="py-3 pe-4">{inv.dueDate}</td>
                      <td className="py-3 pe-4 font-semibold">{formatSAR(inv.total)}</td>
                      <td className="py-3 pe-4 text-emerald-600">{formatSAR(inv.paid)}</td>
                      <td className="py-3 pe-4 font-bold text-[#dc1e2a]">{formatSAR(balance)}</td>
                      <td className="py-3 pe-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            inv.status === 'Overdue'
                              ? 'bg-red-500/15 text-[#dc1e2a]'
                              : inv.status === 'Paid'
                              ? 'bg-emerald-500/15 text-emerald-600'
                              : 'bg-amber-500/15 text-amber-600'
                          }`}
                        >
                          {inv.status}
                        </span>
                      </td>
                      <td className="py-3 text-end">
                        <div className="inline-flex items-center gap-1.5">
                          {balance > 0 && (
                            <button
                              onClick={() => {
                                setPaymentModalInv(inv);
                                setPaymentAmount(String(balance));
                              }}
                              className="rounded-lg bg-[#1b2566] px-2.5 py-1 text-xs font-semibold text-white"
                            >
                              + Payment
                            </button>
                          )}
                          <button
                            onClick={() => {
                              if (onPrintInvoice) {
                                onPrintInvoice(inv);
                                return;
                              }
                              setPreviewDoc({
                                type: 'Invoice',
                                code: inv.invoiceNo,
                                clientName: inv.clientName,
                                title: inv.serviceName || 'Corporate Services Invoice',
                                date: inv.dueDate,
                                total: inv.total,
                                paid: inv.paid,
                                status: inv.status,
                                items: inv.items,
                                subtotal: inv.subtotal,
                                vatRate: inv.vatRate,
                                vatAmount: inv.vatAmount,
                                notes: inv.notes,
                              });
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold hover:border-[#1b2566]"
                            style={{ borderColor: 'var(--border-warm)' }}
                            title="View / Print A4 or POS"
                          >
                            <Printer size={13} /> A4 / POS
                          </button>
                          <button
                            onClick={() => {
                              if (window.confirm(`Delete invoice ${inv.invoiceNo}?`)) onDeleteInvoice(inv.id);
                            }}
                            className="rounded-lg border p-1.5 text-red-500"
                            style={{ borderColor: 'var(--border-warm)' }}
                            title="Remove"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        {modals}
      </div>
    );
  }

  // 5. MANAGE SERVICES
  const filteredServices = services.filter((s) => {
    const matchesCat = srvCat === 'All' || s.category === srvCat;
    const matchesQ =
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.code.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesQ;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-bold">Manage Services ({services.length})</h1>
          <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
            Invoice Service Catalog — supplies the service picker when creating invoices
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onNavigate('invoices')}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-warm)' }}
          >
            <ArrowLeft size={14} /> Invoice List
          </button>
          <button
            onClick={onResetServices}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-warm)' }}
          >
            <RotateCcw size={14} /> Reset to Defaults
          </button>
          <button
            onClick={() => onOpenAddModal('service')}
            className="brand-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
          >
            <Plus size={14} /> Add Service
          </button>
        </div>
      </div>

      <div className="crm-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {['All', 'Formation', 'Renewal', 'Government', 'Khedma', 'Saudization', 'Other'].map((cat) => (
              <button
                key={cat}
                onClick={() => setSrvCat(cat)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  srvCat === cat ? 'bg-[#1b2566] text-white' : 'border'
                }`}
                style={srvCat !== cat ? { borderColor: 'var(--border-warm)' } : undefined}
              >
                {cat}
              </button>
            ))}
          </div>
          <div
            className="flex min-w-[200px] items-center gap-2 rounded-xl border px-3 py-1.5 text-xs"
            style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
          >
            <Search size={14} className="text-[#dc1e2a]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search services..."
              className="w-full bg-transparent outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-start text-[13px]">
            <thead>
              <tr className="border-b text-[11px] uppercase" style={{ borderColor: 'var(--border-warm)', color: 'var(--text-muted)' }}>
                <th className="py-2.5 pe-4 text-start">Code</th>
                <th className="py-2.5 pe-4 text-start">Service</th>
                <th className="py-2.5 pe-4 text-start">Category</th>
                <th className="py-2.5 pe-4 text-start">Default Price</th>
                <th className="py-2.5 text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredServices.map((s) => (
                <tr key={s.id} className="border-b last:border-0" style={{ borderColor: 'var(--border-warm)' }}>
                  <td className="py-3 pe-4 font-mono font-bold">{s.code}</td>
                  <td className="py-3 pe-4 font-semibold">
                    {editingServiceId === s.id ? (
                      <input
                        value={editSrvName}
                        onChange={(e) => setEditSrvName(e.target.value)}
                        className="w-full rounded-lg border px-2 py-1 text-xs font-semibold outline-none"
                        style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
                      />
                    ) : (
                      s.name
                    )}
                  </td>
                  <td className="py-3 pe-4">
                    <span className="rounded-md bg-[#1b2566]/10 px-2 py-0.5 text-xs font-bold text-[#1b2566] dark:bg-blue-500/20 dark:text-blue-300">
                      {s.category}
                    </span>
                  </td>
                  <td className="py-3 pe-4 font-bold">
                    {editingServiceId === s.id ? (
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={editSrvPrice}
                        onChange={(e) => setEditSrvPrice(e.target.value)}
                        className="w-28 rounded-lg border px-2 py-1 text-xs font-bold outline-none"
                        style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
                      />
                    ) : (
                      formatSAR(s.defaultPrice)
                    )}
                  </td>
                  <td className="py-3 text-end">
                    <div className="inline-flex items-center gap-1.5">
                      {onUpdateService && (
                        editingServiceId === s.id ? (
                          <button
                            onClick={() => {
                              onUpdateService({
                                ...s,
                                name: editSrvName.trim() || s.name,
                                defaultPrice: Math.max(0, Number(editSrvPrice) || 0),
                              });
                              setEditingServiceId(null);
                            }}
                            className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white"
                          >
                            Save
                          </button>
                        ) : (
                          <button
                            onClick={() => {
                              setEditingServiceId(s.id);
                              setEditSrvName(s.name);
                              setEditSrvPrice(String(s.defaultPrice));
                            }}
                            className="rounded-lg border px-2.5 py-1 text-xs font-semibold hover:border-[#1b2566]"
                            style={{ borderColor: 'var(--border-warm)' }}
                          >
                            <Pencil size={12} className="inline me-1" /> Edit
                          </button>
                        )
                      )}
                      <button
                        onClick={() => {
                          if (window.confirm(`Delete service ${s.name}?`)) onDeleteService(s.id);
                        }}
                        className="rounded-lg border p-1.5 text-red-500 hover:bg-red-500/10"
                        style={{ borderColor: 'var(--border-warm)' }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
