import React from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  Plus,
} from 'lucide-react';
import { Agreement, Client, ClientTask, Invoice, Language, PageId, Quotation } from '../types/crm';
import { translations } from '../data/translations';
import { daysUntil } from '../utils/crmHelpers';
import { DashboardCalendar } from './DashboardCalendar';

const analyticsPanel = 'min-w-0 rounded-2xl border border-[#d4dbe6] bg-white p-3.5 text-[#0b1738] sm:p-4 dark:border-slate-700 dark:bg-[#171f35] dark:text-slate-50';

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
  const activeAgreementsCount = agreements.filter((agreement) => agreement.status === 'Active').length;
  const acceptedQuotationsCount = quotations.filter((quotation) => quotation.status === 'Accepted').length;
  const overdueCount = overdueInvoices.length;
  const activeLabel = isArabic ? 'نشط' : 'active';
  const expiringLabel = isArabic ? 'تنتهي قريبًا' : 'expiring soon';
  const draftLabel = isArabic ? 'مسودة' : 'draft';
  const sentLabel = isArabic ? 'مرسلة' : 'sent';
  const acceptedLabel = isArabic ? 'مقبولة' : 'accepted';
  const overdueLabel = isArabic ? 'متأخرة' : 'overdue';
  const amountDue = receivableTotal.toLocaleString('en-US', { maximumFractionDigits: 2 });

  const metrics: {
    label: string;
    value: number;
    summary: string;
    target: PageId;
    chart: 'stacked' | 'columns';
    segments: { label: string; value: number; color: string }[];
  }[] = [
    {
      label: t.totalClients,
      value: clients.length,
      summary: `${activeClientsCount} ${activeLabel}`,
      target: 'client-list',
      chart: 'stacked',
      segments: [
        { label: activeLabel, value: activeClientsCount, color: 'bg-[#0960f6] dark:bg-blue-500' },
        { label: isArabic ? 'غير نشط' : 'inactive', value: clients.length - activeClientsCount, color: 'bg-[#c5dfff] dark:bg-slate-600' },
      ],
    },
    {
      label: t.agreements,
      value: agreements.length,
      summary: `${expiringAgreementsCount} ${expiringLabel}`,
      target: 'agreements',
      chart: 'stacked',
      segments: [
        { label: activeLabel, value: activeAgreementsCount, color: 'bg-[#7d9fb6]' },
        { label: draftLabel, value: agreements.length - activeAgreementsCount - expiringAgreementsCount, color: 'bg-[#bfcede] dark:bg-slate-600' },
        { label: expiringLabel, value: expiringAgreementsCount, color: 'bg-[#ffb92f]' },
      ],
    },
    {
      label: t.quotations,
      value: quotations.length,
      summary: `${sentQuotationsCount} ${sentLabel} · ${acceptedQuotationsCount} ${acceptedLabel}`,
      target: 'quotations',
      chart: 'columns',
      segments: [
        { label: draftLabel, value: quotations.length - sentQuotationsCount - acceptedQuotationsCount, color: 'bg-[#98afe9]' },
        { label: sentLabel, value: sentQuotationsCount, color: 'bg-[#398efa]' },
        { label: acceptedLabel, value: acceptedQuotationsCount, color: 'bg-[#62b7ae]' },
      ],
    },
    {
      label: t.invoices,
      value: invoices.length,
      summary: `${overdueCount} ${overdueLabel} · ${isArabic ? `${amountDue} ر.س مستحق` : `SAR ${amountDue} due`}`,
      target: 'invoices',
      chart: 'stacked',
      segments: [
        { label: overdueLabel, value: overdueCount, color: 'bg-[#ed4141]' },
        { label: isArabic ? 'غير متأخرة' : 'not overdue', value: invoices.length - overdueCount, color: 'bg-[#3a5e83] dark:bg-blue-700' },
      ],
    },
  ];

  const quickActions: {
    label: string;
    icon: React.ReactNode;
    type: 'client' | 'agreement' | 'invoice' | 'task';
    iconColor: string;
  }[] = [
    { label: t.addClient, icon: <Plus />, type: 'client', iconColor: 'bg-[#0661f5]' },
    { label: t.addAgreement, icon: <FileText />, type: 'agreement', iconColor: 'bg-[#7d13cf]' },
    { label: t.addInvoice, icon: <CreditCard />, type: 'invoice', iconColor: 'bg-[#f4a90f]' },
    { label: t.addTask, icon: <Check />, type: 'task', iconColor: 'bg-[#14a89c]' },
  ];

  return (
    <div className="page-enter space-y-6">
      <section className="space-y-4 sm:space-y-5">
        <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 xl:grid-cols-4">
          {metrics.map((metric) => {
            const isColumnChart = metric.chart === 'columns';
            const scale = isColumnChart
              ? Math.max(1, ...metric.segments.map((segment) => segment.value))
              : Math.max(1, metric.value);
            const chartLabel = metric.segments.map((segment) => `${segment.label}: ${segment.value}`).join(', ');

            return (
              <button
                key={metric.target}
                type="button"
                onClick={() => onNavigate(metric.target)}
                className="grid min-w-0 grid-cols-1 items-end gap-y-1.5 rounded-2xl border border-[#d4dbe6] bg-white p-3.5 text-start text-[#0b1738] transition-colors hover:border-[#9ab0d0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245fc7] sm:p-4 xl:min-h-33 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] xl:gap-x-3 dark:border-slate-700 dark:bg-[#171f35] dark:text-slate-50 dark:hover:border-blue-500"
              >
                <span className="self-start text-base leading-tight font-extrabold tracking-tight sm:text-xl xl:col-span-2">{metric.label}</span>
                <span className="text-4xl leading-none font-extrabold tracking-tight tabular-nums sm:text-5xl">{metric.value}</span>
                <span className="order-last min-w-0 break-words text-xs leading-snug text-slate-700 tabular-nums xl:col-span-2 dark:text-slate-300">{metric.summary}</span>
                <span className="flex h-10 w-full min-w-0 items-center py-1 xl:h-13">
                  <span
                    role="img"
                    aria-label={chartLabel}
                    className={isColumnChart
                      ? 'flex h-full w-full items-end gap-2 px-0.5 sm:gap-2.5'
                      : 'flex h-3 w-full overflow-hidden rounded-md bg-[#e8eef6] xl:h-4 dark:bg-slate-700'}
                  >
                    {metric.segments.map((segment) => (
                      <span
                        key={segment.label}
                        aria-hidden="true"
                        title={`${segment.label}: ${segment.value}`}
                        className={`${segment.color} ${isColumnChart ? 'min-w-0 flex-1 rounded-t-md' : 'h-full shrink-0'} motion-safe:transition-[width,height]`}
                        style={isColumnChart
                          ? { height: `${segment.value / scale * 100}%` }
                          : { width: `${segment.value / scale * 100}%` }}
                      />
                    ))}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 xl:grid-cols-4">
          {quickActions.map((action) => (
            <button
              key={action.type}
              type="button"
              onClick={() => onOpenAddModal(action.type)}
              className="flex min-h-15 min-w-0 items-center gap-2.5 rounded-xl border border-[#d4dbe6] bg-white px-2.5 py-2 text-start text-[#0b1738] transition-colors hover:border-[#9ab0d0] hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245fc7] sm:min-h-17 sm:gap-3.5 sm:px-4 xl:min-h-19 xl:px-5 dark:border-slate-700 dark:bg-[#171f35] dark:text-slate-50 dark:hover:border-blue-500 dark:hover:bg-slate-800"
            >
              <span aria-hidden="true" className={`flex size-9 shrink-0 items-center justify-center rounded-lg text-white [&>svg]:size-[21px] sm:size-10 xl:[&>svg]:size-6 2xl:size-12 ${action.iconColor}`}>
                {action.icon}
              </span>
              <span className="min-w-0 text-sm leading-tight font-extrabold tracking-tight sm:text-base xl:text-lg 2xl:text-xl">{action.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.85fr)_minmax(0,1fr)]">
        {/* Task Distribution */}
        <div className={analyticsPanel}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xl font-extrabold tracking-tight">{t.taskDistribution}</h3>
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
              <button
                onClick={() => onOpenAddModal('task')}
                className="mt-1 inline-flex items-center gap-1 rounded-lg bg-[#1b2566] px-3 py-1 text-[11.5px] font-bold text-white hover:opacity-90"
              >
                <Plus size={12} /> {t.addTask}
              </button>
            </div>
          ) : (
            <div className="mt-3 divide-y divide-slate-200 dark:divide-slate-700">
              {([
                { status: 'New', label: isArabic ? 'جديدة' : 'New', color: 'bg-[#1686f7]' },
                { status: 'In Progress', label: isArabic ? 'قيد التنفيذ' : 'In Progress', color: 'bg-[#f5a400]' },
                { status: 'Waiting', label: isArabic ? 'بانتظار الرد' : 'Waiting', color: 'bg-[#18b5ad]' },
                { status: 'Completed', label: isArabic ? 'مكتملة' : 'Completed', color: 'bg-[#ee3045]' },
              ] as const).map(({ status, label, color }) => {
                const count = tasks.filter((tk) => tk.status === status).length;
                const pct = Math.round((count / tasks.length) * 100);
                return (
                  <div key={status} className="space-y-2 py-3.5">
                    <div className="flex justify-between gap-2 text-sm font-semibold">
                      <span>{label}</span>
                      <span className="tabular-nums">{count}</span>
                    </div>
                    <div
                      className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
                      aria-hidden="true"
                    >
                      <div
                        className={`h-full rounded-full ${color} motion-safe:transition-[width]`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <DashboardCalendar lang={lang} tasks={tasks} documents={allDocs} />

        {/* Expiry Overview */}
        <div className={analyticsPanel}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xl font-extrabold tracking-tight">{t.expiryOverview}</h3>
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

          <div className="mt-3 divide-y divide-slate-200 dark:divide-slate-700">
            {[
              {
                label: t.expiredDocs,
                count: expiredDocsCount,
                badge: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
              },
              {
                label: t.expiring60,
                count: expiring60Count,
                badge: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
              },
              {
                label: t.expiring7,
                count: expiring7Count,
                badge: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300',
              },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-2 py-3.5"
              >
                <span className="text-sm font-semibold">{row.label}</span>
                <span className={`min-w-8 rounded-full px-2 py-0.5 text-center text-sm font-extrabold tabular-nums ${row.badge}`}>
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
