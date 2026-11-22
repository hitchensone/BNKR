import { createClient } from "@/lib/supabase/client";
import { redirect } from "@/lib/client-page";
import { resetSession } from "@/lib/data/session";

export async function signIn(_: string | null, formData: FormData) {
  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email")),
    password: String(formData.get("password")),
  });
  if (error) return "E-mail ou senha incorretos.";

  // Primeiro acesso do sistema: o primeiro usuário vira owner.
  await supabase.rpc("claim_ownership");
  resetSession();

  const back = String(formData.get("voltar") || "/");
  redirect(back.startsWith("/") && !back.startsWith("//") ? back : "/");
  return null;
}

export async function signOut() {
  await createClient().auth.signOut();
  resetSession();
  // Recarrega por inteiro: limpa tudo o que estava na memória da conta anterior.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign("/entrar/");
}
