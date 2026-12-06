import { useState } from 'react';
import { Upload } from 'lucide-react';
import { WorkspaceLoader } from './WorkspaceLoader';

export function BackupImportControl({ onImport }: { onImport: (json: string) => void }) {
  const [reading, setReading] = useState(false);
  const [error, setError] = useState('');

  const readBackup = async (file: File) => {
    setReading(true);
    setError('');
    try {
      onImport(await file.text());
    } catch {
      setError('Could not read the backup file. Try selecting it again.');
    } finally {
      setReading(false);
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label
        className="inline-flex min-h-9 min-w-40 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[color:var(--border-warm)] bg-[color:var(--bg-card-subtle)] px-4 py-1.5 text-xs font-semibold focus-within:outline-2 focus-within:outline-blue-600"
      >
        {reading ? <WorkspaceLoader compact label="Reading backup…" /> : <><Upload size={14} /> Import Backup (JSON)</>}
        <input
          type="file"
          accept=".json"
          aria-label="Import Backup (JSON)"
          disabled={reading}
          className="sr-only"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            if (file) void readBackup(file);
          }}
        />
      </label>
      {error && <p role="alert" className="text-xs text-red-700 dark:text-red-300">{error}</p>}
    </div>
  );
}
