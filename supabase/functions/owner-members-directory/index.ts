import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const OWNER_EMAIL = "glydelarat@gmail.com";
const corsHeaders = {
  "Access-Control-Allow-Origin": "https://badingglyy-den.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const respond = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  if (req.method !== "POST") return respond({ error: "Method not allowed." }, 405);

  try {
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) return respond({ error: "Sign in required." }, 401);

    const url = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const userClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await userClient.auth.getUser(token);
    if (authError || !authData.user) return respond({ error: "Your session is invalid. Please sign in again." }, 401);

    if ((authData.user.email || "").toLowerCase() !== OWNER_EMAIL) {
      return respond({ error: "This directory is private to the site owner." }, 403);
    }

    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const members: Array<Record<string, unknown>> = [];
    for (let page = 1; page <= 100; page++) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) throw error;
      const batch = data.users || [];
      members.push(...batch.map((u) => ({
        id: u.id,
        email: u.email || "",
        created_at: u.created_at,
        last_sign_in_at: u.last_sign_in_at || null,
        email_confirmed_at: u.email_confirmed_at || null,
        last_login_at: u.last_sign_in_at || null
      })));
      if (batch.length < 1000) break;
    }
    // The main public profile editor writes to "profiles". The chat nickname
    // editor writes separately to "chat_profiles", so prefer the public profile
    // and use the chat profile only as a fallback.
    const [publicProfilesResult, chatProfilesResult] = await Promise.all([
      admin.from("profiles").select("user_id, display_name, avatar"),
      admin.from("chat_profiles").select("user_id, display_name, avatar")
    ]);
    if (publicProfilesResult.error) console.error("Could not load public profiles:", publicProfilesResult.error.message);
    if (chatProfilesResult.error) console.error("Could not load chat profiles:", chatProfilesResult.error.message);

    const profileMap = new Map<string, { display_name: string; avatar: string }>();
    for (const p of chatProfilesResult.data || []) {
      profileMap.set(p.user_id, { display_name: p.display_name || "", avatar: p.avatar || "" });
    }
    for (const p of publicProfilesResult.data || []) {
      const fallback = profileMap.get(p.user_id);
      profileMap.set(p.user_id, {
        display_name: p.display_name || fallback?.display_name || "",
        avatar: p.avatar || fallback?.avatar || ""
      });
    }
    for (const member of members) {
      Object.assign(member, profileMap.get(member.id as string) || { display_name: "", avatar: "" });
    }
    members.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    return respond({ members, total: members.length });
  } catch (error) {
    console.error("Owner members directory error:", error);
    return respond({ error: "Could not load the member directory. Please try again." }, 500);
  }
});