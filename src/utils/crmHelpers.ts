export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayRiyadhISO(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Riyadh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  return ['year', 'month', 'day'].map((type) => parts.find((part) => part.type === type)?.value).join('-');
}

export function calendarDateKey(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const dateValue = value.trim();
  if (/^\d{4}-\d{2}-\d{2}(?:$|T)/.test(dateValue)) {
    const iso = dateValue.slice(0, 10);
    const date = new Date(iso);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === iso ? iso : undefined;
  }
  // Older records can have a displayed date such as "6 Dec 2026".
  if (/^\d{1,2} [A-Za-z]{3,9} \d{4}$/.test(dateValue)) {
    const date = new Date(`${dateValue} UTC`);
    if (Number.isFinite(date.getTime())) return date.toISOString().slice(0, 10);
  }
  return undefined;
}

export function addDaysISO(baseISO: string, days: number): string {
  const key = calendarDateKey(baseISO) ?? todayRiyadhISO();
  const dt = new Date(`${key}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function formatDisplayDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function daysUntil(dateStr: string): number {
  const key = calendarDateKey(dateStr);
  const target = key ? new Date(`${key}T00:00:00Z`) : new Date(dateStr);
  if (Number.isNaN(target.getTime())) return 0;
  const today = new Date(`${todayRiyadhISO()}T00:00:00Z`);
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function computeInvoiceStatus(
  total: number,
  paid: number,
  dueDate: string
): 'Paid' | 'Partial' | 'Overdue' | 'Unpaid' {
  if (paid >= total) return 'Paid';
  if (daysUntil(dueDate) < 0) return 'Overdue';
  if (paid > 0) return 'Partial';
  return 'Unpaid';
}

export function isOverdueDate(dateStr: string): boolean {
  return daysUntil(dateStr) < 0;
}

export function nowRiyadhStamp(): string {
  return new Date().toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Generates the next unique sequential code (e.g. KHD-0103, TMC102, SRV-009)
 * by finding the highest existing numeric suffix rather than relying on array length.
 */
export function nextSequentialCode(
  prefix: string,
  existingCodes: string[],
  startAt = 101,
  padLength = 4
): string {
  let maxNum = startAt - 1;
  for (const code of existingCodes) {
    const match = code.match(/(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  const next = maxNum + 1;
  return `${prefix}${String(next).padStart(padLength, '0')}`;
}

export function compressImageToDataUrl(file: File, maxSize = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/webp', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
}
