import { isSupabaseConfigured, supabase } from './supabase';
import { ClientFile } from '../types/crm';

export const CLIENT_FILES_BUCKET = 'client-files';
export const MAX_CLIENT_FILE_BYTES = 25 * 1024 * 1024; // 25 MB

/**
 * Workspace owner id used as the first folder in the storage path.
 * App sets this whenever the workspace context resolves, so owner and
 * invited employees write into the same folder tree (RLS allows both).
 */
let moduleWorkspaceOwnerId = '';

export function setWorkspaceOwnerId(ownerId: string | undefined | null): void {
  moduleWorkspaceOwnerId = (ownerId ?? '').trim();
}

export function getWorkspaceOwnerId(): string {
  return moduleWorkspaceOwnerId;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function isStorageReady(): boolean {
  return isSupabaseConfigured && Boolean(supabase);
}

function safeFileName(name: string): string {
  const cleaned = name
    .normalize('NFKD')
    .replace(/[^\w.\-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
  return (cleaned || 'file').slice(-90);
}

function makeFileId(): string {
  return `f-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export interface UploadClientFileInput {
  file: File;
  category: string;
  clientId: string;
  ownerId?: string;
  uploadedBy?: string;
}

export interface UploadClientFileResult {
  file?: ClientFile;
  error?: string;
}

/**
 * Uploads a client document to Supabase Storage and returns the metadata that
 * gets stored inside the client record (no base64 payload in the database).
 */
export async function uploadClientFile({
  file,
  category,
  clientId,
  ownerId,
  uploadedBy,
}: UploadClientFileInput): Promise<UploadClientFileResult> {
  if (!isStorageReady() || !supabase) {
    return { error: 'File storage is not configured.' };
  }
  if (file.size > MAX_CLIENT_FILE_BYTES) {
    return { error: `File too large. Max ${formatFileSize(MAX_CLIENT_FILE_BYTES)}.` };
  }
  const owner = (ownerId || moduleWorkspaceOwnerId).trim();
  if (!owner) {
    return { error: 'Workspace not ready yet. Please retry in a moment.' };
  }
  const id = makeFileId();
  const path = `${owner}/${clientId || 'unassigned'}/${id}-${safeFileName(file.name)}`;

  try {
    const { error } = await supabase.storage
      .from(CLIENT_FILES_BUCKET)
      .upload(path, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type || 'application/octet-stream',
      });
    if (error) return { error: error.message };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Upload failed.' };
  }

  let uploader = uploadedBy;
  if (!uploader && supabase) {
    try {
      const { data } = await supabase.auth.getUser();
      uploader = data.user?.email ?? undefined;
    } catch {
      // uploader label is optional
    }
  }

  return {
    file: {
      id,
      name: file.name,
      category,
      size: formatFileSize(file.size),
      sizeBytes: file.size,
      mimeType: file.type || undefined,
      storagePath: path,
      uploadedAt: new Date().toISOString(),
      uploadedBy: uploader,
    },
  };
}

/** Returns a short-lived signed URL (or the legacy base64 payload). */
export async function getClientFileUrl(file: ClientFile): Promise<string | null> {
  if (file.storagePath && supabase) {
    try {
      const { data, error } = await supabase.storage
        .from(CLIENT_FILES_BUCKET)
        .createSignedUrl(file.storagePath, 60 * 60);
      if (!error && data?.signedUrl) return data.signedUrl;
    } catch {
      // fall through to legacy payload
    }
  }
  return file.fileDataUrl ?? null;
}

export async function openClientFile(file: ClientFile): Promise<boolean> {
  const url = await getClientFileUrl(file);
  if (!url) return false;
  window.open(url, '_blank', 'noopener,noreferrer');
  return true;
}

export async function deleteClientFileObject(file: ClientFile): Promise<void> {
  if (!file.storagePath || !supabase) return;
  try {
    await supabase.storage.from(CLIENT_FILES_BUCKET).remove([file.storagePath]);
  } catch {
    // metadata removal still proceeds; orphan object can be cleaned later
  }
}
