interface WorkspaceLoaderProps {
  label: string;
  compact?: boolean;
}

export function WorkspaceLoader({ label, compact = false }: WorkspaceLoaderProps) {
  return (
    <div
      role="status"
      className={compact ? 'inline-flex items-center justify-center' : 'flex min-h-56 items-center justify-center'}
    >
      <img
        alt=""
        src="./kh-logo-loading.webp"
        className={`crm-logo-pulse h-auto object-contain ${compact ? 'w-8' : 'w-20'}`}
      />
      <span className="sr-only">{label}</span>
    </div>
  );
}
