// Supabase Edge Function: admin-staff
// ---------------------------------------------------------------------------
// Server-side staff actions that need the service-role key (never shipped to
// the browser): revoking a member's active sessions ("Force Logout").
//
// DEPLOY (one time) — Supabase Dashboard -> Edge Functions -> Create function
//   name: admin-staff
//   paste this whole file, then Deploy.
// Or with the CLI:
//   npx supabase functions deploy admin-staff --project-ref vdixoqwkufdctsjmmgvr
//
// The client calls it with the signed-in admin's JWT:
//   supabase.functions.invoke('admin-staff', { body: { action, email } })
// ---------------------------------------------------------------------------

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.120.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY');
    if (!SUPABASE_URL || !SERVICE_KEY || !ANON_KEY) {
      return json({ error: 'Server is missing Supabase environment variables.' }, 500);
    }

    const authHeader = req.headers.get('Authorization') ?? '';
    if (!authHeader.startsWith('Bearer ')) {
      return json({ error: 'Missing authorization token.' }, 401);
    }

    // Identify the caller from their JWT.
    const callerClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const {
      data: { user },
      error: userErr,
    } = await callerClient.auth.getUser();
    if (userErr || !user) {
      return json({ error: 'Invalid or expired session.' }, 401);
    }

    const payload = await req.json().catch(() => ({}));
    const action = typeof payload?.action === 'string' ? payload.action : '';
    const email = typeof payload?.email === 'string' ? payload.email.trim().toLowerCase() : '';
    if (!action || !email) {
      return json({ error: 'Both action and email are required.' }, 400);
    }

    const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Authorization: you may act on yourself, or you must be the owner of a
    // workspace that lists this email as a member.
    const callerEmail = (user.email ?? '').toLowerCase();
    let allowed = callerEmail === email;
    if (!allowed) {
      const { data: membership } = await admin
        .from('workspace_members')
        .select('owner_id')
        .eq('owner_id', user.id)
        .ilike('member_email', email)
        .maybeSingle();
      allowed = Boolean(membership);
    }
    if (!allowed) {
      return json({ error: 'You are not allowed to manage this user.' }, 403);
    }

    // Resolve the target auth user (small team, one page is enough).
    const { data: listed, error: listErr } = await admin.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });
    if (listErr) throw listErr;
    const targetUser = listed.users.find((u) => (u.email ?? '').toLowerCase() === email);
    if (!targetUser) {
      return json({ error: `No login account exists yet for ${email}.` }, 404);
    }

    if (action === 'revoke_sessions') {
      const res = await fetch(
        `${SUPABASE_URL}/auth/v1/admin/users/${targetUser.id}/logout`,
        {
          method: 'POST',
          headers: {
            apikey: SERVICE_KEY,
            Authorization: `Bearer ${SERVICE_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ scope: 'global' }),
        }
      );
      if (!res.ok) {
        const detail = await res.text();
        return json({ error: `Could not revoke sessions: ${detail}` }, 502);
      }
      return json({ ok: true, email, revoked: true });
    }

    return json({ error: `Unknown action: ${action}` }, 400);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : String(err) }, 500);
  }
});
