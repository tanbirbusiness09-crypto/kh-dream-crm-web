import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ClientDocument, ClientTask, Language } from '../types/crm';
import { todayRiyadhISO } from '../utils/crmHelpers';

interface DashboardCalendarProps {
  lang: Language;
  tasks: ClientTask[];
  documents: (ClientDocument & { clientName: string })[];
}

const markerColors = { task: 'bg-[#1686f7]', expiry: 'bg-[#f5a400]' };

function calendarDateKey(value: string): string | undefined {
  const dateValue = value.trim();
  if (/^\d{4}-\d{2}-\d{2}(?:$|T)/.test(dateValue)) {
    const iso = dateValue.slice(0, 10);
    const date = new Date(iso);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === iso ? iso : undefined;
  }
  // Some older records use a displayed date such as "6 Dec 2026".
  if (/^\d{1,2} [A-Za-z]{3,9} \d{4}$/.test(dateValue)) {
    const date = new Date(`${dateValue} UTC`);
    if (Number.isFinite(date.getTime())) return date.toISOString().slice(0, 10);
  }
  return undefined;
}

export function DashboardCalendar({ lang, tasks, documents }: DashboardCalendarProps) {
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
  const monthButton = 'inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-600 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800';

  return (
    <section aria-label={copy.heading} className="min-w-0 rounded-2xl border border-[#d4dbe6] bg-white p-3.5 text-[#0b1738] sm:p-4 dark:border-slate-700 dark:bg-[#171f35] dark:text-slate-50">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xl font-extrabold tracking-tight">{copy.heading}</h3>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-medium sm:text-xs">
          {(['task', 'expiry'] as const).map((kind) => (
            <span key={kind} className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${markerColors[kind]}`} />
              {copy[kind]}
            </span>
          ))}
        </div>
      </div>

      <div className="my-3 flex items-center justify-center gap-3">
        <button type="button" aria-label={copy.previous} className={monthButton} onClick={() => moveMonth(-1)}><Previous size={17} /></button>
        <h4 aria-live="polite" className="min-w-32 text-center text-base font-extrabold sm:text-lg">{format(monthStart, { month: 'long', year: 'numeric' })}</h4>
        <button type="button" aria-label={copy.next} className={monthButton} onClick={() => moveMonth(1)}><Next size={17} /></button>
      </div>

      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-slate-300 bg-slate-300 dark:border-slate-700 dark:bg-slate-700">
        {Array.from({ length: 7 }, (_, index) => (
          <span key={index} className="bg-slate-100 py-1 text-center text-[11px] font-bold sm:text-xs dark:bg-slate-800">
            {format(new Date(Date.UTC(year, monthIndex, 1 - offset + index)), { weekday: 'short' })}
          </span>
        ))}
        {Array.from({ length: cellCount }, (_, index) => {
          const day = index - offset + 1;
          if (day < 1 || day > days) return <span key={index} aria-hidden="true" className="min-h-9 bg-slate-50 dark:bg-slate-900/80" />;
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
              className="flex min-h-9 flex-col items-center justify-center gap-0.5 bg-white text-xs font-semibold hover:bg-slate-50 focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600 aria-pressed:bg-[#dceeff] aria-current:text-blue-700 sm:min-h-10 sm:text-sm dark:bg-[#171f35] dark:hover:bg-slate-800 dark:aria-pressed:bg-blue-950 dark:aria-current:text-blue-300"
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

      <div className="mt-3 flex flex-col gap-2 border-t border-slate-200 pt-3 text-xs min-[480px]:flex-row sm:text-sm dark:border-slate-700" aria-live="polite">
        <h4 className="shrink-0 font-extrabold min-[480px]:border-e min-[480px]:border-slate-200 min-[480px]:pe-3 dark:min-[480px]:border-slate-700">
          {format(new Date(selected), { weekday: 'short', month: 'short', day: 'numeric' })}
        </h4>
        {selectedEvents.length > 0 ? (
          <ul className="min-w-0 max-h-28 space-y-1 overflow-y-auto">
            {selectedEvents.map((event) => (
              <li key={event.key} className="flex items-baseline gap-1.5 break-words">
                <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${markerColors[event.kind]}`} />
                <span className="min-w-0"><span className="sr-only">{copy[event.kind]}: </span>{event.title}{event.client && <span className="text-slate-600 dark:text-slate-300"> · {event.client}</span>}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-slate-600 dark:text-slate-300">{copy.empty}</p>}
      </div>
    </section>
  );
}
