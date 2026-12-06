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
  const selectedEvents = eventsByDate.get(selected) ?? [];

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
          ? 'min-w-0 text-[#0b1738] dark:text-slate-50'
          : 'surface-3d hover-lift hover-accent-bar min-w-0 rounded-2xl p-4 text-[#0b1738] sm:p-5 dark:text-slate-50'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xl font-extrabold tracking-tight">{copy.heading}</h3>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold sm:text-sm">
          {(['task', 'expiry'] as const).map((kind) => (
            <span key={kind} className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${markerColors[kind]}`} />
              {copy[kind]}
            </span>
          ))}
        </div>
      </div>

      <div className="my-3.5 flex items-center justify-center gap-3">
        <button type="button" aria-label={copy.previous} className={monthButton} onClick={() => moveMonth(-1)}><Previous size={18} /></button>
        <h4 aria-live="polite" className="min-w-36 text-center text-lg font-extrabold sm:text-xl">{format(monthStart, { month: 'long', year: 'numeric' })}</h4>
        <button type="button" aria-label={copy.next} className={monthButton} onClick={() => moveMonth(1)}><Next size={18} /></button>
      </div>

      <div className="grid grid-cols-7 gap-1.5 rounded-2xl border border-slate-200/90 bg-slate-100/80 p-2 shadow-inner dark:border-slate-700/80 dark:bg-slate-900/60">
        {Array.from({ length: 7 }, (_, index) => (
          <span key={index} className="py-1.5 text-center text-xs font-extrabold tracking-wide text-slate-700 sm:text-[13px] dark:text-slate-200">
            {format(new Date(Date.UTC(year, monthIndex, 1 - offset + index)), { weekday: 'short' })}
          </span>
        ))}
        {Array.from({ length: cellCount }, (_, index) => {
          const day = index - offset + 1;
          if (day < 1 || day > days) return <span key={index} aria-hidden="true" className="min-h-10 rounded-lg bg-slate-200/35 dark:bg-slate-800/30" />;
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
              className={`cal-day-cell flex min-h-10 flex-col items-center justify-center gap-0.5 rounded-lg border border-slate-200/90 bg-white text-sm font-bold shadow-[0_2px_0_rgba(203,213,225,0.65)] hover:-translate-y-0.5 hover:border-blue-300 hover:bg-blue-50/70 focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600 aria-pressed:border-blue-500 aria-pressed:bg-[#dceeff] aria-current:text-blue-700 sm:min-h-11 dark:border-slate-700 dark:bg-slate-800/90 dark:shadow-[0_2px_0_rgba(8,12,26,0.85)] dark:hover:bg-slate-700 dark:aria-pressed:border-blue-400 dark:aria-pressed:bg-blue-950 dark:aria-current:text-blue-300 ${iso === today ? 'cal-today-ring' : ''}`}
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

      <div className="mt-3.5 flex flex-col gap-2 border-t border-slate-200 pt-3 text-sm font-semibold min-[480px]:flex-row dark:border-slate-700" aria-live="polite">
        <h4 className="shrink-0 font-extrabold min-[480px]:border-e min-[480px]:border-slate-200 min-[480px]:pe-3 dark:min-[480px]:border-slate-700">
          {format(new Date(selected), { weekday: 'short', month: 'short', day: 'numeric' })}
        </h4>
        {selectedEvents.length > 0 ? (
          <ul className="min-w-0 max-h-28 space-y-1 overflow-y-auto">
            {selectedEvents.map((event) => (
              <li key={event.key} className="hover-row flex items-baseline gap-1.5 break-words rounded-md px-1.5 py-0.5 hover:bg-slate-100/80 dark:hover:bg-slate-800/70">
                <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${markerColors[event.kind]}`} />
                <span className="min-w-0 font-semibold"><span className="sr-only">{copy[event.kind]}: </span>{event.title}{event.client && <span className="font-medium text-slate-700 dark:text-slate-200"> · {event.client}</span>}</span>
              </li>
            ))}
          </ul>
        ) : <p className="font-medium text-slate-700 dark:text-slate-200">{copy.empty}</p>}
      </div>
    </section>
  );
}
