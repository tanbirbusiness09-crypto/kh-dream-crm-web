import { isSupabaseConfigured, supabase } from './supabase';

export interface WorkspaceContext {
  workspaceOwnerId: string;
  role: 'ADMIN' | 'MANAGER' | 'STAFF';
  permissions: string[];
  status: 'Active' | 'Suspended';
  isOwner: boolean;
}

const ALL_DEFAULT_PERMISSIONS = ['Clients', 'Invoices', 'Tasks', 'Documents', 'Admin'];

/**
 * Resolves whether the signed-in user is a Workspace Owner or an invited Employee member.
 * If invited via `public.workspace_members`, returns the owner's `workspaceOwnerId`
 * plus the employee's assigned role, permissions, and Active/Suspended status.
 */
export async function resolveWorkspaceContext(
  userId: string,
  email: string
): Promise<WorkspaceContext> {
  const fallback: WorkspaceContext = {
    workspaceOwnerId: userId,
    role: 'ADMIN',
    permissions: ALL_DEFAULT_PERMISSIONS,
    status: 'Active',
    isOwner: true,
  };
  if (!isSupabaseConfigured || !supabase || !userId || userId.startsWith('local-')) {
    return fallback;
  }
  try {
    const cleanEmail = email.trim().toLowerCase();
    const { data, error } = await supabase
      .from('workspace_members')
      .select('owner_id, role, permissions, status, created_at')
      .ilike('member_email', cleanEmail)
      .order('created_at', { ascending: true })
      .limit(10);

    if (error || !data || data.length === 0) return fallback;

    // Prefer a workspace where this user was invited (owner_id !== userId) so an
    // employee who once created their own empty workspace still lands in the
    // team workspace. Fall back to their own membership row if no invite exists.
    const data0 =
      data.find((row) => String(row.owner_id) !== userId) ?? data[0];

    return {
      workspaceOwnerId: String(data0.owner_id),
      role: (data0.role as WorkspaceContext['role']) || 'STAFF',
      permissions: Array.isArray(data0.permissions) ? (data0.permissions as string[]) : ['Tasks'],
      status: data0.status === 'Suspended' ? 'Suspended' : 'Active',
      isOwner: String(data0.owner_id) === userId,
    };
  } catch {
    return fallback;
  }
}

export async function syncWorkspaceMember(
  ownerId: string,
  memberEmail: string,
  role: 'ADMIN' | 'MANAGER' | 'STAFF',
  permissions: string[],
  status: 'Active' | 'Suspended'
): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !ownerId || ownerId.startsWith('local-')) return;
  try {
    await supabase.from('workspace_members').upsert(
      {
        owner_id: ownerId,
        member_email: memberEmail.trim().toLowerCase(),
        role,
        permissions,
        status,
      },
      { onConflict: 'owner_id,member_email' }
    );
  } catch {
    // ignore offline errors
  }
}

/**
 * Syncs a named CRM collection with PostgreSQL (`public.crm_collections`).
 * Members go through `crm_collection_write`, which merges ownership-scoped
 * records so an employee can never overwrite another employee's clients/tasks.
 * Falls back to a direct upsert (owner-only) for older deployments.
 */
export async function syncCollectionToPostgres<T>(
  ownerId: string,
  collectionKey: string,
  payload: T
): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !ownerId || ownerId.startsWith('local-')) return;
  try {
    const { error } = await supabase.rpc('crm_collection_write', {
      p_owner: ownerId,
      p_key: collectionKey,
      p_payload: payload,
    });
    if (!error) return;
  } catch {
    // fall through to legacy direct write
  }
  try {
    await supabase.from('crm_collections').upsert(
      {
        owner_id: ownerId,
        collection_key: collectionKey,
        payload,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'owner_id,collection_key' }
    );
  } catch {
    // Keep localStorage cache intact if offline
  }
}

/**
 * Loads a collection through `crm_collection_read`, which filters clients and
 * tasks by ownership for STAFF members. Direct select is only a fallback.
 */
export async function loadCollectionFromPostgres<T>(
  ownerId: string,
  collectionKey: string
): Promise<T | null> {
  if (!isSupabaseConfigured || !supabase || !ownerId || ownerId.startsWith('local-')) return null;
  try {
    const { data, error } = await supabase.rpc('crm_collection_read', {
      p_owner: ownerId,
      p_key: collectionKey,
    });
    if (!error && data !== null && data !== undefined) return data as T;
  } catch {
    // fall through to legacy direct read
  }
  try {
    const { data, error } = await supabase
      .from('crm_collections')
      .select('payload')
      .eq('owner_id', ownerId)
      .eq('collection_key', collectionKey)
      .maybeSingle();
    if (error || !data) return null;
    return data.payload as T;
  } catch {
    return null;
  }
}
