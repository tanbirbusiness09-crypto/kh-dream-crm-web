import React from 'react';
import {
  Check,
  CheckCircle2,
  CreditCard,
  FileText,
  Plus,
} from 'lucide-react';
import { Agreement, Client, ClientTask, Invoice, Language, PageId, Quotation } from '../types/crm';
import { translations } from '../data/translations';
import { daysUntil, todayRiyadhISO } from '../utils/crmHelpers';
import { DashboardCalendar } from './DashboardCalendar';
import { DashboardTrend } from './DashboardTrend';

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

  const today = todayRiyadhISO();
  const isArabic = lang === 'ar';
  const acceptedQuotationsCount = quotations.filter((quotation) => quotation.status === 'Accepted').length;
  const overdueCount = overdueInvoices.length;
  const activeLabel = isArabic ? 'نشط' : 'active';
  const expiringLabel = isArabic ? 'تنتهي قريبًا' : 'expiring soon';
  const sentLabel = isArabic ? 'مرسلة' : 'sent';
  const acceptedLabel = isArabic ? 'مقبولة' : 'accepted';
  const overdueLabel = isArabic ? 'متأخرة' : 'overdue';
  const amountDue = receivableTotal.toLocaleString('en-US', { maximumFractionDigits: 2 });

  const metrics: {
    label: string;
    value: number;
    summary: string;
    target: PageId;
    variant: 'bar' | 'line';
    dates: string[];
    color: string;
  }[] = [
    {
      label: t.totalClients,
      value: clients.length,
      summary: `${activeClientsCount} ${activeLabel}`,
      target: 'client-list',
      variant: 'bar',
      dates: clients.map((client) => client.createdAt),
      color: 'text-[#1689f6] dark:text-blue-400',
    },
    {
      label: t.agreements,
      value: agreements.length,
      summary: `${expiringAgreementsCount} ${expiringLabel}`,
      target: 'agreements',
      variant: 'line',
      dates: agreements.map((agreement) => agreement.date),
      color: 'text-[#ed9608] dark:text-amber-400',
    },
    {
      label: t.quotations,
      value: quotations.length,
      summary: `${sentQuotationsCount} ${sentLabel} · ${acceptedQuotationsCount} ${acceptedLabel}`,
      target: 'quotations',
      variant: 'bar',
      dates: quotations.map((quotation) => quotation.date),
      color: 'text-[#13a99f] dark:text-teal-400',
    },
    {
      label: t.invoices,
      value: invoices.length,
      summary: `${overdueCount} ${overdueLabel} · ${isArabic ? `${amountDue} ر.س مستحق` : `SAR ${amountDue} due`}`,
      target: 'invoices',
      variant: 'line',
      dates: invoices.map((invoice) => invoice.issueDate),
      color: 'text-[#f0223c] dark:text-rose-400',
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
    <div className="dashboard-view space-y-6">
      <section className="space-y-4 sm:space-y-5">
        <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 xl:grid-cols-4">
          {metrics.map((metric) => (
            <button
              key={metric.target}
              type="button"
              onClick={() => onNavigate(metric.target)}
              title={metric.summary}
              className="surface-3d hover-lift grid min-h-29 min-w-0 grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] grid-rows-[auto_1fr] items-end gap-x-2 gap-y-1.5 rounded-2xl p-3 text-start text-[#0b1738] hover:border-[#9ab0d0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245fc7] sm:p-4 xl:min-h-33 xl:gap-x-3 dark:text-slate-50 dark:hover:border-blue-500"
            >
              <span className="col-span-2 self-start text-sm leading-tight font-extrabold tracking-tight sm:text-xl">{metric.label}</span>
              <span className="min-w-0 text-3xl leading-none font-extrabold tracking-tight tabular-nums sm:text-5xl">{metric.value}<span className="sr-only"> · {metric.summary}</span></span>
              <span className="relative flex h-12 w-full min-w-0 items-end sm:h-16">
                <DashboardTrend dates={metric.dates} today={today} lang={lang} variant={metric.variant} color={metric.color} />
              </span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 xl:grid-cols-4">
          {quickActions.map((action) => (
            <button
              key={action.type}
              type="button"
              onClick={() => onOpenAddModal(action.type)}
              className="surface-3d hover-pop flex min-h-15 min-w-0 items-center gap-2.5 rounded-xl px-2.5 py-2 text-start text-[#0b1738] hover:border-[#9ab0d0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245fc7] sm:min-h-17 sm:gap-3.5 sm:px-4 xl:min-h-19 xl:px-5 dark:text-slate-50 dark:hover:border-blue-500"
            >
              <span aria-hidden="true" className={`hover-pop-icon flex size-9 shrink-0 items-center justify-center rounded-lg text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_4px_10px_-2px_rgba(16,23,66,0.38)] [&>svg]:size-[21px] sm:size-10 xl:[&>svg]:size-6 2xl:size-12 ${action.iconColor}`}>
                {action.icon}
              </span>
              <span className="min-w-0 text-sm leading-tight font-extrabold tracking-tight sm:text-base xl:text-lg 2xl:text-xl">{action.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Unified 3D Operations Section: Task Distribution + Calendar + Expiry Overview */}
      <section className="surface-3d rounded-2xl p-4 text-[#0b1738] sm:p-6 dark:text-slate-50">
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.75fr)_minmax(0,1fr)] xl:gap-0 xl:divide-x xl:divide-slate-200/90 dark:xl:divide-slate-700/80">
          {/* Task Distribution */}
          <div className="min-w-0 xl:pe-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xl font-extrabold tracking-tight">{t.taskDistribution}</h3>
              <button
                onClick={() => onNavigate('client-tasks')}
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-bold text-[#0b1738] shadow-[0_2px_0_rgba(203,213,225,0.85)] transition-all hover:-translate-y-0.5 hover:border-[#1b2566]/50 sm:text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:shadow-[0_2px_0_rgba(8,12,26,0.9)]"
              >
                {t.viewTasks}
              </button>
            </div>

            {tasks.length === 0 ? (
              <div
                className="mt-5 flex min-h-[164px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-6 text-center"
                style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
              >
                <CheckCircle2 size={24} className="text-[#1b2566]/45 dark:text-slate-500" />
                <button
                  onClick={() => onOpenAddModal('task')}
                  className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-[#1b2566] px-3.5 py-1.5 text-sm font-bold text-white hover:opacity-90"
                >
                  <Plus size={14} /> {t.addTask}
                </button>
              </div>
            ) : (
              <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-700">
                {([
                  { statuses: ['New'], label: isArabic ? 'جديدة' : 'New', color: 'bg-gradient-to-r from-[#2563eb] to-[#38bdf8]' },
                  { statuses: ['In Progress'], label: isArabic ? 'قيد التنفيذ' : 'In Progress', color: 'bg-gradient-to-r from-[#d97706] to-[#fbbf24]' },
                  { statuses: ['Waiting', 'On Hold'], label: isArabic ? 'بانتظار الرد' : 'Waiting / Hold', color: 'bg-gradient-to-r from-[#0d9488] to-[#2dd4bf]' },
                  { statuses: ['Completed'], label: isArabic ? 'مكتملة' : 'Completed', color: 'bg-gradient-to-r from-[#dc1e2a] to-[#fb7185]' },
                ] as const).map(({ statuses, label, color }) => {
                  const activeTasks = tasks.filter((tk) => tk.status !== 'Cancelled');
                  const count = activeTasks.filter((tk) => (statuses as readonly string[]).includes(tk.status)).length;
                  const pct = activeTasks.length > 0 ? Math.round((count / activeTasks.length) * 100) : 0;
                  return (
                    <div key={label} className="space-y-2 py-3.5">
                      <div className="flex justify-between gap-2 text-sm font-bold sm:text-[15px]">
                        <span>{label}</span>
                        <span className="tabular-nums font-extrabold">{count}</span>
                      </div>
                      <div
                        className="h-3 overflow-hidden rounded-full bg-slate-200/90 shadow-inner dark:bg-slate-700/80"
                        aria-hidden="true"
                      >
                        <div
                          className={`h-full rounded-full ${color} shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] motion-safe:transition-[width]`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Center Calendar */}
          <div className="min-w-0 xl:px-6">
            <DashboardCalendar lang={lang} tasks={tasks} documents={allDocs} embedded />
          </div>

          {/* Expiry Overview */}
          <div className="min-w-0 xl:ps-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xl font-extrabold tracking-tight">{t.expiryOverview}</h3>
              <button
                onClick={() => onNavigate('client-dossier')}
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-bold text-[#0b1738] shadow-[0_2px_0_rgba(203,213,225,0.85)] transition-all hover:-translate-y-0.5 hover:border-[#1b2566]/50 sm:text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:shadow-[0_2px_0_rgba(8,12,26,0.9)]"
              >
                {t.viewDocuments}
              </button>
            </div>

            <div className="mt-4 space-y-3">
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
                  className="hover-row flex items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-white/85 px-3.5 py-3 shadow-[0_2px_0_rgba(203,213,225,0.65)] dark:border-slate-700 dark:bg-slate-800/75 dark:shadow-[0_2px_0_rgba(8,12,26,0.85)]"
                >
                  <span className="text-sm font-bold sm:text-[15px]">{row.label}</span>
                  <span className={`min-w-9 rounded-full px-2.5 py-0.5 text-center text-sm font-extrabold tabular-nums ${row.badge}`}>
                    {row.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
