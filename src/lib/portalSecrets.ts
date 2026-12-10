import { isSupabaseConfigured, supabase } from './supabase';
import { getWorkspaceOwnerId } from './fileStorage';

export interface SecretResult {
  ok: boolean;
  error?: string;
}

export interface SecretReadResult extends SecretResult {
  password?: string;
}

function ownerOrFallback(ownerId?: string): string {
  return (ownerId || getWorkspaceOwnerId()).trim();
}

function ready(): boolean {
  return isSupabaseConfigured && Boolean(supabase);
}

/** Encrypts and stores a portal password in the server-side vault. */
export async function setPortalSecret(
  clientCode: string,
  portalId: string,
  password: string,
  ownerId?: string
): Promise<SecretResult> {
  if (!password) return { ok: true };
  if (!ready() || !supabase) return { ok: false, error: 'Secret vault is not configured.' };
  const owner = ownerOrFallback(ownerId);
  if (!owner) return { ok: false, error: 'Workspace not ready. Please retry.' };
  try {
    const { error } = await supabase.rpc('portal_secret_set', {
      p_owner: owner,
      p_client_code: clientCode,
      p_portal_id: portalId,
      p_password: password,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Could not save password.' };
  }
}

/** Decrypts a portal password for an authorized member. */
export async function getPortalSecret(
  clientCode: string,
  portalId: string,
  ownerId?: string
): Promise<SecretReadResult> {
  if (!ready() || !supabase) return { ok: false, error: 'Secret vault is not configured.' };
  const owner = ownerOrFallback(ownerId);
  if (!owner) return { ok: false, error: 'Workspace not ready.' };
  try {
    const { data, error } = await supabase.rpc('portal_secret_get', {
      p_owner: owner,
      p_client_code: clientCode,
      p_portal_id: portalId,
    });
    if (error) return { ok: false, error: error.message };
    if (!data) return { ok: false, error: 'Password not found in vault.' };
    return { ok: true, password: String(data) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Could not read password.' };
  }
}

export async function deletePortalSecret(
  clientCode: string,
  portalId: string,
  ownerId?: string
): Promise<void> {
  if (!ready() || !supabase) return;
  const owner = ownerOrFallback(ownerId);
  if (!owner) return;
  try {
    await supabase.rpc('portal_secret_delete', {
      p_owner: owner,
      p_client_code: clientCode,
      p_portal_id: portalId,
    });
  } catch {
    // deleting the portal record still proceeds
  }
}
