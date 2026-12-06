import React from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  CheckSquare,
  Clock,
  FileClock,
  FileSignature,
  FileSpreadsheet,
  ListChecks,
  Plus,
  Receipt,
  Users,
} from 'lucide-react';
import { Agreement, Client, ClientTask, Invoice, Language, PageId, Quotation } from '../types/crm';
import { translations } from '../data/translations';
import { daysUntil } from '../utils/crmHelpers';

interface DashboardViewProps {
  lang: Language;
  clients: Client[];
  agreements: Agreement[];
  quotations: Quotation[];
  invoices: Invoice[];
  tasks: ClientTask[];
  onNavigate: (page: PageId) => void;
  onOpenAddModal: (type: 'client' | 'agreement' | 'invoice' | 'task') => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  lang,
  clients,
  agreements,
  quotations,
  invoices,
  tasks,
  onNavigate,
  onOpenAddModal,
}) => {
  const t = translations[lang];

  const overdueInvoices = invoices.filter((i) => i.status === 'Overdue');
  const receivableTotal = invoices.reduce((sum, i) => sum + Math.max(0, i.total - i.paid), 0);
  const activeAgreementsCount = agreements.filter((a) => a.status === 'Active').length;
  const allDocs = clients.flatMap((c) =>
    c.documents.map((d) => ({
      ...d,
      daysLeft: daysUntil(d.expiryDate),
      clientName: c.companyName,
    }))
  );
  const expiredDocsCount = allDocs.filter((d) => d.daysLeft < 0).length;
  const expiring60Count = allDocs.filter((d) => d.daysLeft >= 0 && d.daysLeft <= 60).length;
  const expiring7Count = allDocs.filter((d) => d.daysLeft >= 0 && d.daysLeft <= 7).length;
  const topExpiringDocs = [...allDocs]
    .filter((d) => d.daysLeft <= 60)
    .sort((a, b) => a.daysLeft - b.daysLeft)
    .slice(0, 5);

  const formatSAR = (val: number) =>
    `${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} SAR`;

  const metrics: {
    label: string;
    value: number;
    tag: string;
    footnote: string;
    accent: 'navy' | 'indigo' | 'slate' | 'crimson';
    icon: React.ReactNode;
    target: PageId;
  }[] = [
    {
      label: t.totalClients,
      value: clients.length,
      tag: 'Active',
      footnote: `${clients.filter((c) => c.status === 'Active').length} active profiles`,
      accent: 'navy',
      icon: <Users size={19} />,
      target: 'client-list',
    },
    {
      label: t.totalAgreements,
      value: agreements.length,
      tag: 'Signed',
      footnote: `${activeAgreementsCount} active contract${activeAgreementsCount === 1 ? '' : 's'}`,
      accent: 'indigo',
      icon: <FileSignature size={19} />,
      target: 'agreements',
    },
    {
      label: t.totalQuotations,
      value: quotations.length,
      tag: 'Proposals',
      footnote: quotations.length > 0 ? `${quotations.length} open quote(s)` : 'Ready to create',
      accent: 'slate',
      icon: <FileSpreadsheet size={19} />,
      target: 'quotations',
    },
    {
      label: t.totalInvoices,
      value: invoices.length,
      tag: overdueInvoices.length > 0 ? `${overdueInvoices.length} Overdue` : 'Up to date',
      footnote: receivableTotal > 0 ? `${formatSAR(receivableTotal)} due` : 'All invoices settled',
      accent: 'crimson',
      icon: <Receipt size={19} />,
      target: 'invoices',
    },
  ];

  const accentStyles = {
    navy: {
      iconBox: 'bg-[#1b2566]/10 text-[#1b2566] dark:bg-blue-500/15 dark:text-blue-300',
      tag: 'bg-[#1b2566]/8 text-[#1b2566] dark:bg-blue-500/15 dark:text-blue-300',
      glow: 'from-[#1b2566]/8 to-transparent',
    },
    indigo: {
      iconBox: 'bg-indigo-600/10 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
      tag: 'bg-indigo-600/8 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
      glow: 'from-indigo-500/8 to-transparent',
    },
    slate: {
      iconBox: 'bg-slate-600/10 text-slate-700 dark:bg-slate-400/15 dark:text-slate-300',
      tag: 'bg-slate-500/10 text-slate-600 dark:bg-slate-400/15 dark:text-slate-300',
      glow: 'from-slate-500/8 to-transparent',
    },
    crimson: {
      iconBox: 'bg-[#dc1e2a]/10 text-[#dc1e2a] dark:bg-rose-500/15 dark:text-rose-300',
      tag: 'bg-[#dc1e2a]/10 text-[#dc1e2a] dark:bg-rose-500/15 dark:text-rose-300',
      glow: 'from-[#dc1e2a]/10 to-transparent',
    },
  };

  const quickActions: {
    label: string;
    hint: string;
    icon: React.ReactNode;
    type: 'client' | 'agreement' | 'invoice' | 'task';
  }[] = [
    { label: t.addClient, hint: 'New profile', icon: <Users size={15} />, type: 'client' },
    { label: t.addAgreement, hint: 'New contract', icon: <FileSignature size={15} />, type: 'agreement' },
    { label: t.addInvoice, hint: 'Create bill', icon: <Receipt size={15} />, type: 'invoice' },
    { label: t.addTask, hint: 'Assign work', icon: <CheckSquare size={15} />, type: 'task' },
  ];

  return (
    <div className="page-enter space-y-6">
      {/* Top KPI Cards + Quick Action Strip */}
      <section className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map((m) => {
            const st = accentStyles[m.accent];
            return (
              <button
                key={m.label}
                onClick={() => onNavigate(m.target)}
                className="crm-card group relative flex flex-col justify-between rounded-2xl p-5 text-start transition-all duration-200 hover:-translate-y-1 hover:border-[#1b2566]/35 dark:hover:border-white/20"
              >
                {/* Subtle corner hover glow */}
                <div
                  className={`pointer-events-none absolute -end-8 -top-8 h-28 w-28 rounded-full bg-radial ${st.glow} opacity-0 transition-opacity duration-300 group-hover:opacity-100`}
                />

                {/* Header Row: Icon + Status Pill */}
                <div className="relative flex w-full items-center justify-between gap-2">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${st.iconBox}`}>
                    {m.icon}
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${st.tag}`}>
                    {m.tag}
                  </span>
                </div>

                {/* Metric Value + Label */}
                <div className="relative mt-5">
                  <div
                    className="tabular-nums text-[34px] font-extrabold leading-none tracking-tight"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {m.value}
                  </div>
                  <div
                    className="mt-1.5 text-[13px] font-semibold"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {m.label}
                  </div>
                </div>

                {/* Footer Context Strip */}
                <div
                  className="relative mt-4 flex w-full items-center justify-between border-t pt-3 text-[11.5px] font-medium"
                  style={{ borderColor: 'var(--border-warm)', color: 'var(--text-muted)' }}
                >
                  <span className="truncate">{m.footnote}</span>
                  <ArrowUpRight
                    size={15}
                    className="shrink-0 text-[#dc1e2a] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Executive Quick Action Tiles */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {quickActions.map((qa) => (
            <button
              key={qa.type}
              onClick={() => onOpenAddModal(qa.type)}
              className="crm-card group flex items-center justify-between rounded-xl px-4 py-3 text-start transition-all duration-200 hover:-translate-y-0.5 hover:border-[#dc1e2a]/40"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1b2566]/8 text-[#1b2566] transition-colors group-hover:bg-[#dc1e2a]/12 group-hover:text-[#dc1e2a] dark:bg-white/8 dark:text-slate-200">
                  {qa.icon}
                </span>
                <div className="leading-tight">
                  <div className="text-[13px] font-bold" style={{ color: 'var(--text-primary)' }}>
                    {qa.label}
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {qa.hint}
                  </div>
                </div>
              </div>
              <span className="flex h-7 w-7 items-center justify-center rounded-full border transition-all duration-200 group-hover:border-transparent group-hover:bg-[#1b2566] group-hover:text-white dark:group-hover:bg-[#dc1e2a]" style={{ borderColor: 'var(--border-warm)' }}>
                <Plus size={14} strokeWidth={2.5} />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Middle 2-Column Analytical Panels */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-[1.2fr_1fr]">
        {/* Task Distribution */}
        <div className="crm-card flex flex-col justify-between rounded-2xl p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1b2566]/10 text-[#1b2566] dark:bg-blue-500/15 dark:text-blue-300">
                <ListChecks size={18} />
              </span>
              <div>
                <h3 className="text-[15.5px] font-bold" style={{ color: 'var(--text-primary)' }}>
                  {t.taskDistribution}
                </h3>
                <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
                  {t.taskDistSubtitle}
                </p>
              </div>
            </div>
            <button
              onClick={() => onNavigate('client-tasks')}
              className="rounded-lg border px-3 py-1.5 text-[12px] font-semibold transition-colors hover:border-[#1b2566]/50 hover:text-[#1b2566] dark:hover:text-white"
              style={{
                backgroundColor: 'var(--bg-card-subtle)',
                borderColor: 'var(--border-warm)',
                color: 'var(--text-primary)',
              }}
            >
              {t.viewTasks}
            </button>
          </div>

          {tasks.length === 0 ? (
            <div
              className="mt-5 flex min-h-[164px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-6 text-center"
              style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
            >
              <CheckCircle2 size={22} className="text-[#1b2566]/45 dark:text-slate-500" />
              <div className="text-[13px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                {t.noTasksYet}
              </div>
              <button
                onClick={() => onOpenAddModal('task')}
                className="mt-1 inline-flex items-center gap-1 rounded-lg bg-[#1b2566] px-3 py-1 text-[11.5px] font-bold text-white hover:opacity-90"
              >
                <Plus size={12} /> {t.addTask}
              </button>
            </div>
          ) : (
            <div className="mt-5 space-y-3.5">
              {(['New', 'In Progress', 'Waiting', 'Completed'] as const).map((status) => {
                const count = tasks.filter((tk) => tk.status === status).length;
                const pct = Math.round((count / tasks.length) * 100);
                return (
                  <div key={status} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span style={{ color: 'var(--text-primary)' }}>{status}</span>
                      <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div
                      className="h-2.5 overflow-hidden rounded-full"
                      style={{ backgroundColor: 'var(--bg-card-subtle)' }}
                    >
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#1b2566] to-[#dc1e2a] transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Expiry Overview */}
        <div className="crm-card rounded-2xl p-6">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400">
                <FileClock size={18} />
              </span>
              <div>
                <h3 className="text-[15.5px] font-bold" style={{ color: 'var(--text-primary)' }}>
                  {t.expiryOverview}
                </h3>
                <p className="text-[12px]" style={{ color: 'var(--text-muted)' }}>
                  {t.expirySubtitle}
                </p>
              </div>
            </div>
            <button
              onClick={() => onNavigate('client-dossier')}
              className="rounded-lg border px-3 py-1.5 text-[12px] font-semibold transition-colors hover:border-[#1b2566]/50"
              style={{
                backgroundColor: 'var(--bg-card-subtle)',
                borderColor: 'var(--border-warm)',
                color: 'var(--text-primary)',
              }}
            >
              {t.viewDocuments}
            </button>
          </div>

          <div className="space-y-2.5">
            {[
              {
                label: t.expiredDocs,
                count: expiredDocsCount,
                dot: 'bg-[#dc1e2a]',
                badge: expiredDocsCount > 0 ? 'bg-[#dc1e2a]/12 text-[#dc1e2a]' : 'bg-slate-500/10 text-[color:var(--text-muted)]',
              },
              {
                label: t.expiring60,
                count: expiring60Count,
                dot: 'bg-amber-500',
                badge: expiring60Count > 0 ? 'bg-amber-500/15 text-amber-600' : 'bg-slate-500/10 text-[color:var(--text-muted)]',
              },
              {
                label: t.expiring7,
                count: expiring7Count,
                dot: 'bg-orange-500',
                badge: expiring7Count > 0 ? 'bg-orange-500/15 text-orange-600' : 'bg-slate-500/10 text-[color:var(--text-muted)]',
              },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between rounded-xl border px-4 py-3 transition-colors hover:border-[#1b2566]/30"
                style={{
                  backgroundColor: 'var(--bg-card-subtle)',
                  borderColor: 'var(--border-warm)',
                }}
              >
                <div className="flex items-center gap-3">
                  <span className={`h-2.5 w-2.5 rounded-full ${row.dot}`} />
                  <span className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {row.label}
                  </span>
                </div>
                <span className={`tabular-nums rounded-lg px-2.5 py-0.5 text-[13px] font-extrabold ${row.badge}`}>
                  {row.count}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom 3-Column Operational Watchlist */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Top 5 Important Tasks */}
        <div className="crm-card crm-card-navy rounded-2xl p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#1b2566] dark:bg-blue-400" />
              <h3 className="text-[14.5px] font-bold" style={{ color: 'var(--text-primary)' }}>
                {t.topImportantTasks}
              </h3>
            </div>
            <button
              onClick={() => onNavigate('client-tasks')}
              className="rounded-lg border px-2.5 py-1 text-[11.5px] font-semibold transition-colors hover:border-[#1b2566]/50"
              style={{
                backgroundColor: 'var(--bg-card-subtle)',
                borderColor: 'var(--border-warm)',
              }}
            >
              {t.viewAll}
            </button>
          </div>

          {tasks.length === 0 ? (
            <div
              className="rounded-xl border border-dashed py-8 text-center text-[12.5px]"
              style={{ borderColor: 'var(--border-warm)', color: 'var(--text-muted)' }}
            >
              {t.noRecords}
            </div>
          ) : (
            <div className="space-y-2">
              {tasks.slice(0, 5).map((tk) => (
                <div
                  key={tk.id}
                  className="flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-[13px] transition-colors hover:border-[#1b2566]/35"
                  style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
                >
                  <div className="min-w-0 pe-2">
                    <div className="truncate font-semibold">{tk.title}</div>
                    <div className="truncate text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                      {tk.clientName} · {tk.dueDate}
                    </div>
                  </div>
                  <span className="shrink-0 rounded-md bg-[#1b2566]/10 px-2 py-0.5 text-[11px] font-bold text-[#1b2566] dark:bg-blue-500/20 dark:text-blue-300">
                    {tk.priority}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top 5 Overdue Invoices */}
        <div className="crm-card crm-card-red rounded-2xl p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle size={15} className="text-[#dc1e2a]" />
              <h3 className="text-[14.5px] font-bold" style={{ color: 'var(--text-primary)' }}>
                {t.topOverdueInvoices}
              </h3>
            </div>
            <button
              onClick={() => onNavigate('invoices')}
              className="rounded-lg border px-2.5 py-1 text-[11.5px] font-semibold transition-colors hover:border-[#dc1e2a]/50"
              style={{
                backgroundColor: 'var(--bg-card-subtle)',
                borderColor: 'var(--border-warm)',
              }}
            >
              {t.viewAll}
            </button>
          </div>

          {overdueInvoices.length === 0 ? (
            <div
              className="rounded-xl border border-dashed py-8 text-center text-[12.5px]"
              style={{ borderColor: 'var(--border-warm)', color: 'var(--text-muted)' }}
            >
              {t.noRecords}
            </div>
          ) : (
            <div className="space-y-2">
              {overdueInvoices.slice(0, 5).map((inv) => (
                <div
                  key={inv.id}
                  onClick={() => onNavigate('invoices')}
                  className="flex cursor-pointer items-center justify-between rounded-xl border border-s-[3px] border-s-[#dc1e2a] px-3.5 py-2.5 transition-colors hover:border-[#dc1e2a]/40"
                  style={{
                    backgroundColor: 'var(--bg-card-subtle)',
                    borderColor: 'var(--border-warm)',
                    borderInlineStartColor: '#dc1e2a',
                  }}
                >
                  <div className="min-w-0 pe-2">
                    <div className="font-mono text-[13px] font-bold" style={{ color: 'var(--text-primary)' }}>
                      {inv.invoiceNo}
                    </div>
                    <div className="truncate text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                      {inv.clientName} · {inv.dueDate}
                    </div>
                  </div>
                  <div className="tabular-nums shrink-0 text-[13px] font-extrabold text-[#dc1e2a]">
                    {formatSAR(inv.total - inv.paid)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top 5 Expiring Documents */}
        <div className="crm-card crm-card-amber rounded-2xl p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock size={15} className="text-amber-500" />
              <h3 className="text-[14.5px] font-bold" style={{ color: 'var(--text-primary)' }}>
                {t.topExpiringDocs}
              </h3>
            </div>
            <button
              onClick={() => onNavigate('client-dossier')}
              className="rounded-lg border px-2.5 py-1 text-[11.5px] font-semibold transition-colors hover:border-amber-500/50"
              style={{
                backgroundColor: 'var(--bg-card-subtle)',
                borderColor: 'var(--border-warm)',
              }}
            >
              {t.viewAll}
            </button>
          </div>

          {topExpiringDocs.length === 0 ? (
            <div
              className="rounded-xl border border-dashed py-8 text-center text-[12.5px]"
              style={{ borderColor: 'var(--border-warm)', color: 'var(--text-muted)' }}
            >
              {t.noRecords}
            </div>
          ) : (
            <div className="space-y-2">
              {topExpiringDocs.map((doc) => (
                <div
                  key={doc.id}
                  onClick={() => onNavigate('client-dossier')}
                  className="flex cursor-pointer items-center justify-between rounded-xl border border-s-[3px] px-3.5 py-2.5 transition-colors hover:border-amber-500/40"
                  style={{
                    backgroundColor: 'var(--bg-card-subtle)',
                    borderColor: 'var(--border-warm)',
                    borderInlineStartColor: doc.daysLeft < 0 ? '#dc1e2a' : '#f59e0b',
                  }}
                >
                  <div className="min-w-0 pe-2">
                    <div className="truncate text-[13px] font-bold" style={{ color: 'var(--text-primary)' }}>
                      {doc.title}
                    </div>
                    <div className="truncate text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                      {doc.clientName} · {doc.expiryDate}
                    </div>
                  </div>
                  <span
                    className={`tabular-nums shrink-0 rounded-md px-2 py-0.5 text-[11px] font-extrabold ${
                      doc.daysLeft < 0
                        ? 'bg-[#dc1e2a]/12 text-[#dc1e2a]'
                        : 'bg-amber-500/15 text-amber-600'
                    }`}
                  >
                    {doc.daysLeft < 0 ? `${Math.abs(doc.daysLeft)}d overdue` : `${doc.daysLeft}d left`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
