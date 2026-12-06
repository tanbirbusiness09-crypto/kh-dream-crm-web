import type { Language } from '../types/crm';
import { calendarDateKey } from '../utils/crmHelpers';

const DAY = 86_400_000;
const WEEK_COUNT = 6;
const WEEK_LENGTH = 7;

interface DashboardTrendProps {
  dates: string[];
  today: string;
  lang: Language;
  variant: 'bar' | 'line';
  color: string;
}

export function DashboardTrend({ dates, today, lang, variant, color }: DashboardTrendProps) {
  const todayMs = Date.parse(today);
  const firstDay = todayMs - (WEEK_COUNT * WEEK_LENGTH - 1) * DAY;
  const counts = Array<number>(WEEK_COUNT).fill(0);
  for (const date of dates) {
    const key = calendarDateKey(date);
    if (!key) continue;
    const timestamp = Date.parse(key);
    if (timestamp >= firstDay && timestamp <= todayMs) {
      counts[Math.floor((timestamp - firstDay) / (WEEK_LENGTH * DAY))] += 1;
    }
  }

  const scale = Math.max(1, ...counts);
  const dateLabel = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-GB', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  const activityLabel = lang === 'ar' ? 'السجلات خلال آخر ستة أسابيع' : 'Records in the last six weeks';
  const points = counts.map((count, index) => {
    const starts = firstDay + index * WEEK_LENGTH * DAY;
    return {
      x: 14 + (lang === 'ar' ? WEEK_COUNT - 1 - index : index) * 29,
      y: 62 - count / scale * 51,
      count,
      label: `${dateLabel.format(starts)} – ${dateLabel.format(starts + (WEEK_LENGTH - 1) * DAY)}: ${count}`,
    };
  });
  const linePoints = points.map(({ x, y }) => `${x},${y}`).join(' ');
  const hasActivity = counts.some((count) => count > 0);

  return (
    <svg
      role="img"
      aria-label={`${activityLabel}. ${points.map(({ label }) => label).join('; ')}`}
      viewBox="0 0 174 65"
      preserveAspectRatio="xMidYMax meet"
      className={`h-full w-full overflow-visible ${color}`}
    >
      <title>{activityLabel}</title>
      {!hasActivity && <path d="M5 62H169" stroke="currentColor" strokeOpacity=".24" />}
      {hasActivity && variant === 'line' && (
        <>
          <polygon points={`${points[0].x},62 ${linePoints} ${points[WEEK_COUNT - 1].x},62`} fill="currentColor" fillOpacity=".2" />
          <polyline points={linePoints} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {points.map(({ x, y, count, label }, index) => (
        <g key={label}>
          <title>{label}</title>
          <rect x={x - 14} y="0" width="28" height="65" fill="transparent" />
          {variant === 'bar' && count > 0 && (
            <rect x={x - 10.5} y={y} width="21" height={62 - y} rx="1" fill="currentColor" fillOpacity={0.56 + index * 0.085} />
          )}
          {variant === 'line' && hasActivity && <circle cx={x} cy={y} r="4.5" fill="currentColor" />}
        </g>
      ))}
    </svg>
  );
}
