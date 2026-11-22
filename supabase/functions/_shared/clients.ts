import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

export type Supabase = SupabaseClient;

/** Cliente com o login de quem chamou: respeita o RLS dessa pessoa. */
export function userClient(req: Request): Supabase {
  return createClient(Deno.env.get("SUPABASE_URL")!, (Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY"))!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Cliente com a chave de serviço: ignora o RLS. Só depois de conferir quem chamou. */
export function adminClient(): Supabase {
  return createClient(Deno.env.get("SUPABASE_URL")!, (Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_SECRET_KEY"))!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
