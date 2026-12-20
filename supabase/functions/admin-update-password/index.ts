// Supabase Edge Function: admin-update-password
// Runs 24/7 in Supabase Cloud — NO local Node/SMTP server required!
// Safely verifies caller is an Admin before updating any user's password.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

    // 1. Verify caller is authenticated and is an Admin
    const authHeader = req.headers.get('Authorization') || '';
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user: caller },
      error: callerErr,
    } = await userClient.auth.getUser();

    if (callerErr || !caller) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Unauthorized: please sign in as Admin.' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Check role in profiles or user_metadata
    let callerRole = caller.user_metadata?.role || 'student';
    const { data: prof } = await adminClient
      .from('profiles')
      .select('role')
      .eq('id', caller.id)
      .maybeSingle();
    if (prof?.role) callerRole = prof.role;

    if (callerRole !== 'admin') {
      return new Response(
        JSON.stringify({ ok: false, error: 'Forbidden: Super Admin access required.' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 2. Validate payload
    const { userId, email, password } = await req.json();
    if (!password || String(password).length < 6) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Password must be at least 6 characters.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 3. Locate user in Supabase Auth
    let targetId = userId;
    if (!targetId || !/^[0-9a-f-]{36}$/i.test(String(targetId))) {
      const { data: listData, error: listErr } = await adminClient.auth.admin.listUsers();
      if (listErr) throw listErr;
      const found = (listData?.users || []).find(
        (u) => (u.email || '').toLowerCase() === String(email || '').trim().toLowerCase()
      );
      if (!found) {
        return new Response(
          JSON.stringify({ ok: false, error: 'User not found in Supabase Auth.' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      targetId = found.id;
    }

    // 4. Update password securely in Supabase Auth
    const { error: updErr } = await adminClient.auth.admin.updateUserById(targetId, {
      password: String(password),
    });
    if (updErr) throw updErr;

    return new Response(
      JSON.stringify({ ok: true, message: 'Password updated successfully in Supabase Auth!' }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: err?.message || 'Unexpected server error.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
