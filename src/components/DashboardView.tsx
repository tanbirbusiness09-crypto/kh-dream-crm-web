import React from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ContactRound,
  FileCheck2,
  FileClock,
  FileSignature,
  FileSpreadsheet,
  ListChecks,
  Plus,
  Receipt,
  ReceiptText,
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
  const activeClientsCount = clients.filter((client) => client.status === 'Active').length;
  const expiringAgreementsCount = agreements.filter((agreement) => agreement.status === 'Expiring Soon').length;
  const sentQuotationsCount = quotations.filter((quotation) => quotation.status === 'Sent').length;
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

  const isArabic = lang === 'ar';
  const invoiceSummary = overdueInvoices.length > 0
    ? isArabic ? `متأخرة: ${overdueInvoices.length}` : `Overdue: ${overdueInvoices.length}`
    : receivableTotal > 0
      ? isArabic ? `المتبقي: ${formatSAR(receivableTotal)}` : `Due: ${formatSAR(receivableTotal)}`
      : isArabic ? 'لا يوجد مبلغ مستحق' : 'No balance due';

  const metrics: {
    label: string;
    value: number;
    summary: string;
    icon: React.ReactNode;
    target: PageId;
    statusClassName?: string;
  }[] = [
    {
      label: t.totalClients,
      value: clients.length,
      summary: isArabic ? `نشطون: ${activeClientsCount}` : `Active: ${activeClientsCount}`,
      icon: <Users size={17} />,
      target: 'client-list',
    },
    {
      label: t.totalAgreements,
      value: agreements.length,
      summary: isArabic ? `تنتهي قريبًا: ${expiringAgreementsCount}` : `Expiring soon: ${expiringAgreementsCount}`,
      icon: <FileSignature size={17} />,
      target: 'agreements',
      statusClassName: expiringAgreementsCount > 0 ? 'text-amber-700 dark:text-amber-300' : undefined,
    },
    {
      label: t.totalQuotations,
      value: quotations.length,
      summary: isArabic ? `مرسلة: ${sentQuotationsCount}` : `Sent: ${sentQuotationsCount}`,
      icon: <FileSpreadsheet size={17} />,
      target: 'quotations',
    },
    {
      label: t.totalInvoices,
      value: invoices.length,
      summary: invoiceSummary,
      icon: <Receipt size={17} />,
      target: 'invoices',
      statusClassName: overdueInvoices.length > 0 ? 'text-red-700 dark:text-red-300' : undefined,
    },
  ];

  const quickActions: {
    label: string;
    icon: React.ReactNode;
    type: 'client' | 'agreement' | 'invoice' | 'task';
    iconFinish: [highlight: string, face: string, edge: string];
  }[] = [
    {
      label: t.addClient,
      icon: <ContactRound size={21} strokeWidth={2.15} />,
      type: 'client',
      iconFinish: ['#458cf0', '#245fc7', '#19428e'],
    },
    {
      label: t.addAgreement,
      icon: <FileCheck2 size={21} strokeWidth={2.15} />,
      type: 'agreement',
      iconFinish: ['#9c6bdd', '#703fc0', '#4c238b'],
    },
    {
      label: t.addInvoice,
      icon: <ReceiptText size={21} strokeWidth={2.15} />,
      type: 'invoice',
      iconFinish: ['#e48c32', '#ae551b', '#773410'],
    },
    {
      label: t.addTask,
      icon: <ClipboardCheck size={21} strokeWidth={2.15} />,
      type: 'task',
      iconFinish: ['#29a78b', '#137460', '#0b4e41'],
    },
  ];

  return (
    <div className="page-enter space-y-6">
      {/* Top KPI Cards + Quick Action Strip */}
      <section className="space-y-4">
        <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 xl:grid-cols-4">
          {metrics.map((metric) => (
            <button
              key={metric.target}
              type="button"
              onClick={() => onNavigate(metric.target)}
              className="flex min-w-0 flex-col gap-2 rounded-xl border border-[#d6e0f1] bg-[#eef3fc] p-3 text-start transition-colors hover:border-[#a3b5d7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1b2566] sm:p-4 dark:border-[#344567] dark:bg-[#18233f] dark:hover:border-[#536b97] dark:focus-visible:outline-blue-300"
            >
              <span className="flex w-full items-center gap-2 text-slate-600 dark:text-slate-300">
                <span aria-hidden="true" className="shrink-0 text-[#1b2566] dark:text-blue-300">
                  {metric.icon}
                </span>
                <span className="flex-1 text-xs font-semibold sm:text-sm">{metric.label}</span>
                <ArrowUpRight size={14} aria-hidden="true" className="hidden shrink-0 sm:block" />
              </span>
              <span className="text-3xl leading-none font-bold text-[#1b2566] tabular-nums dark:text-slate-50">{metric.value}</span>
              <span className={`text-xs font-medium tabular-nums ${metric.statusClassName ?? 'text-slate-600 dark:text-slate-300'}`}>
                {metric.summary}
              </span>
            </button>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 xl:grid-cols-4">
          {quickActions.map((action) => {
            const [highlight, face, edge] = action.iconFinish;
            return (
              <button
                key={action.type}
                type="button"
                onClick={() => onOpenAddModal(action.type)}
                className="group flex min-h-16 min-w-0 items-center gap-2.5 rounded-2xl border border-[color:var(--border-warm)] bg-[color:var(--bg-card)] px-2.5 pt-2 pb-3 text-start text-[color:var(--text-primary)] transition-colors hover:border-blue-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1b2566] sm:px-3 dark:hover:border-blue-700 dark:focus-visible:outline-blue-300"
              >
                <span
                  aria-hidden="true"
                  className="relative isolate flex size-9 shrink-0 -rotate-3 items-center justify-center overflow-hidden rounded-[11px] text-white motion-safe:transition-transform motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:rotate-0 motion-safe:group-active:translate-y-0.5 sm:size-10"
                  style={{
                    backgroundImage: `linear-gradient(150deg, rgba(255,255,255,.32), transparent 52%), linear-gradient(155deg, ${highlight}, ${face} 63%, ${edge})`,
                    boxShadow: `inset 0 1px 0 rgba(255,255,255,.55), inset 0 -1px 1px rgba(0,0,0,.25), 0 3px 0 ${edge}, 0 6px 9px -4px ${edge}`,
                  }}
                >
                  <span className="pointer-events-none absolute inset-x-1.5 top-0.5 -z-10 h-1/3 rounded-full bg-white/15 blur-[2px]" />
                  <span className="drop-shadow-[0_2px_0_rgba(0,0,0,.30)]">{action.icon}</span>
                </span>
                <span className="min-w-0 flex-1 text-xs leading-tight font-bold sm:text-[13px]">{action.label}</span>
                <Plus aria-hidden="true" size={15} className="hidden shrink-0 text-[color:var(--text-muted)] sm:block" />
              </button>
            );
          })}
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
