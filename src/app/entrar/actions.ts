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

/** Envia o e-mail para criar uma senha nova. A resposta é sempre a mesma, exista o e-mail ou não. */
export async function requestReset(_: string | null, formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return "Informe o seu e-mail.";
  const { error } = await createClient().auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/entrar/nova-senha/`,
  });
  if (error?.status === 429) return "Muitos pedidos seguidos. Espere alguns minutos e tente de novo.";
  return "Se esse e-mail tiver acesso, chega em instantes um link para criar a senha nova. Confira também o spam.";
}

/** Grava a senha nova depois que a pessoa abriu o link do e-mail. */
export async function setNewPassword(_: string | null, formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 8) return "A senha precisa ter pelo menos 8 caracteres.";
  if (password !== confirm) return "As senhas não conferem.";
  const { error } = await createClient().auth.updateUser({ password });
  if (error) return error.message.includes("different") ? "Use uma senha diferente da anterior." : "O link expirou. Peça outro em “Esqueci a senha”.";
  resetSession();
  redirect("/");
  return null;
}
