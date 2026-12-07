import { isSupabaseConfigured, supabase } from './supabase';

/**
 * Syncs a named CRM collection with PostgreSQL (`public.crm_collections`)
 * when Supabase is configured and a user is authenticated.
 */
export async function syncCollectionToPostgres<T>(
  ownerId: string,
  collectionKey: string,
  payload: T
): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !ownerId || ownerId.startsWith('local-')) return;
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

export async function loadCollectionFromPostgres<T>(
  ownerId: string,
  collectionKey: string
): Promise<T | null> {
  if (!isSupabaseConfigured || !supabase || !ownerId || ownerId.startsWith('local-')) return null;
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
