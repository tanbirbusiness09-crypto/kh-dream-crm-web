import { AlertCircle, Check } from 'lucide-react';

export function WorkspaceFeedback({ message, error = false }: { message: string; error?: boolean }) {
  return (
    <span
      role={error ? 'alert' : 'status'}
      className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold shadow-sm ${error
        ? 'border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200'
        : 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-100'}`}
    >
      {error ? <AlertCircle aria-hidden="true" size={16} /> : (
        <span aria-hidden="true" className="workspace-success-mark flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-white dark:bg-emerald-600">
          <Check size={15} strokeWidth={3} />
        </span>
      )}
      {message}
    </span>
  );
}
