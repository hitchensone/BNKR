import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabaseKey, supabaseUrl } from "./env";

let client: SupabaseClient | null = null;

/**
 * Cliente único do Supabase no navegador. A sessão fica guardada no aparelho
 * (localStorage) e é renovada sozinha. Tudo respeita o RLS do usuário logado.
 */
export function createClient() {
  client ??= createSupabaseClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: "bnkr-auth" },
  });
  return client;
}
