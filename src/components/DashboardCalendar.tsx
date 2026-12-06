import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ClientDocument, ClientTask, Language } from '../types/crm';
import { calendarDateKey, todayRiyadhISO } from '../utils/crmHelpers';

interface DashboardCalendarProps {
  lang: Language;
  tasks: ClientTask[];
  documents: (ClientDocument & { clientName: string })[];
  embedded?: boolean;
}

const markerColors = { task: 'bg-[#1686f7]', expiry: 'bg-[#f5a400]' };

export function DashboardCalendar({ lang, tasks, documents, embedded = false }: DashboardCalendarProps) {
  const isArabic = lang === 'ar';
  const locale = isArabic ? 'ar-SA-u-ca-gregory' : 'en-US';
  const today = todayRiyadhISO();
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const [selected, setSelected] = useState(today);
  const copy = isArabic
    ? { heading: 'التقويم', task: 'موعد المهمة', expiry: 'انتهاء المستند', previous: 'الشهر السابق', next: 'الشهر التالي', empty: 'لا توجد مواعيد في هذا اليوم.' }
    : { heading: 'Calendar', task: 'Task deadline', expiry: 'Document expiry', previous: 'Previous month', next: 'Next month', empty: 'No events scheduled for this day.' };
  const format = (date: Date, options: Intl.DateTimeFormatOptions) =>
    date.toLocaleDateString(locale, { ...options, timeZone: 'UTC' });
  const monthStart = new Date(`${month}-01`);
  const year = monthStart.getUTCFullYear();
  const monthIndex = monthStart.getUTCMonth();
  const offset = monthStart.getUTCDay();
  const days = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const cellCount = Math.ceil((offset + days) / 7) * 7;

  const events = [
    ...tasks.map((task) => ({ key: `task-${task.id}`, kind: 'task' as const, date: calendarDateKey(task.dueDate), title: task.title, client: task.clientName })),
    ...documents.map((doc) => ({ key: `expiry-${doc.id}`, kind: 'expiry' as const, date: calendarDateKey(doc.expiryDate), title: doc.title, client: doc.clientName })),
  ];
  const eventsByDate = new Map<string, typeof events>();
  for (const event of events) {
    if (!event.date) continue;
    const existing = eventsByDate.get(event.date);
    if (existing) existing.push(event);
    else eventsByDate.set(event.date, [event]);
  }

  const moveMonth = (direction: number) => {
    const firstDay = new Date(Date.UTC(year, monthIndex + direction, 1)).toISOString().slice(0, 10);
    const nextMonth = firstDay.slice(0, 7);
    setMonth(nextMonth);
    setSelected(nextMonth === today.slice(0, 7) ? today : firstDay);
  };
  const Previous = isArabic ? ChevronRight : ChevronLeft;
  const Next = isArabic ? ChevronLeft : ChevronRight;
  const monthButton = 'inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 shadow-[0_2px_0_rgba(203,213,225,0.85)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#dc1e2a]/50 hover:text-[#dc1e2a] focus-visible:outline-2 focus-visible:outline-blue-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:shadow-[0_2px_0_rgba(8,12,26,0.9)] dark:hover:bg-slate-700';

  return (
    <section
      aria-label={copy.heading}
      className={
        embedded
          ? 'group/cal min-w-0 text-[#0b1738] dark:text-slate-50'
          : 'group/cal surface-3d hover-lift hover-accent-bar min-w-0 rounded-2xl p-4 text-[#0b1738] sm:p-5 dark:text-slate-50'
      }
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xl font-extrabold tracking-tight">{copy.heading}</h3>
      </div>

      <div className="my-3.5 flex items-center justify-center gap-3">
        <button type="button" aria-label={copy.previous} className={monthButton} onClick={() => moveMonth(-1)}><Previous size={18} /></button>
        <h4 aria-live="polite" className="min-w-36 text-center text-lg font-extrabold sm:text-xl">{format(monthStart, { month: 'long', year: 'numeric' })}</h4>
        <button type="button" aria-label={copy.next} className={monthButton} onClick={() => moveMonth(1)}><Next size={18} /></button>
      </div>

      <div className="grid grid-cols-7 gap-1.5 rounded-2xl border border-slate-200/75 bg-slate-100/45 p-2 shadow-inner backdrop-blur-[2px] transition-all duration-300 group-hover/cal:border-blue-300/70 group-hover/cal:shadow-[0_0_24px_-6px_rgba(37,99,235,0.22)] dark:border-slate-700/70 dark:bg-slate-900/45 dark:group-hover/cal:border-rose-500/40 dark:group-hover/cal:shadow-[0_0_24px_-6px_rgba(220,30,42,0.28)]">
        {Array.from({ length: 7 }, (_, index) => (
          <span key={index} className="py-1.5 text-center text-xs font-extrabold tracking-wide text-slate-800 sm:text-[13px] dark:text-slate-100">
            {format(new Date(Date.UTC(year, monthIndex, 1 - offset + index)), { weekday: 'short' })}
          </span>
        ))}
        {Array.from({ length: cellCount }, (_, index) => {
          const day = index - offset + 1;
          if (day < 1 || day > days) return <span key={index} aria-hidden="true" className="min-h-10 rounded-lg bg-white/20 dark:bg-slate-800/20" />;
          const date = new Date(Date.UTC(year, monthIndex, day));
          const iso = date.toISOString().slice(0, 10);
          const dayEvents = eventsByDate.get(iso) ?? [];
          return (
            <button
              key={index}
              type="button"
              aria-label={`${format(date, { dateStyle: 'full' })}${dayEvents.length ? `, ${dayEvents.length} ${isArabic ? 'مواعيد' : 'events'}` : ''}`}
              aria-pressed={iso === selected}
              aria-current={iso === today ? 'date' : undefined}
              onClick={() => setSelected(iso)}
              className={`cal-day-cell flex min-h-10 flex-col items-center justify-center gap-0.5 rounded-lg border border-slate-200/80 bg-white/65 text-sm font-bold shadow-[0_2px_0_rgba(203,213,225,0.55)] focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600 aria-pressed:border-blue-500 aria-pressed:bg-[#dceeff]/85 aria-current:text-blue-700 sm:min-h-11 dark:border-slate-700/80 dark:bg-slate-800/65 dark:shadow-[0_2px_0_rgba(8,12,26,0.8)] dark:aria-pressed:border-blue-400 dark:aria-pressed:bg-blue-950/85 dark:aria-current:text-blue-300 ${iso === today ? 'cal-today-ring' : ''}`}
            >
              {format(date, { day: 'numeric' })}
              <span aria-hidden="true" className="flex h-1.5 items-center gap-0.5">
                {(['task', 'expiry'] as const).map((kind) => dayEvents.some((event) => event.kind === kind) && (
                  <span key={kind} className={`size-1.5 rounded-full ${markerColors[kind]}`} />
                ))}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
