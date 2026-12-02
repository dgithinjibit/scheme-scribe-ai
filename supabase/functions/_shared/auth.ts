import { createClient } from "npm:@supabase/supabase-js@2";

export async function getAuthenticatedUserId(req: Request): Promise<string | null> {
  const authorization = req.headers.get("Authorization");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");

  if (!authorization?.startsWith("Bearer ") || !supabaseUrl || !anonKey) {
    return null;
  }

  try {
    const caller = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: authorization } },
    });
    const { data, error } = await caller.auth.getClaims(authorization.slice(7));
    const userId = data?.claims?.sub;
    return !error && typeof userId === "string" ? userId : null;
  } catch {
    return null;
  }
}