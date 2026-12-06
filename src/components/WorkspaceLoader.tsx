interface WorkspaceLoaderProps {
  label: string;
  compact?: boolean;
}

export function WorkspaceLoader({ label, compact = false }: WorkspaceLoaderProps) {
  return (
    <div
      role="status"
      className={compact
        ? 'inline-flex items-center gap-2 text-xs font-semibold'
        : 'flex min-h-56 flex-col items-center justify-center gap-3 text-sm font-semibold text-[color:var(--text-primary)]'}
    >
      <img
        alt=""
        src="./kh-logo.jpg"
        className={`crm-logo-pulse object-contain ${compact ? 'w-7 rounded' : 'w-18 rounded-xl'}`}
      />
      <span>{label}</span>
    </div>
  );
}
