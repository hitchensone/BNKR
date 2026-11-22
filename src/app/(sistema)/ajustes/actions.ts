import { createClient } from "@/lib/supabase/server";
import { requireAdmin, requireSession, resetSession } from "@/lib/data/session";
import { saveAgencySettings } from "@/lib/data/contracts";
import { isTheme } from "@/lib/theme";

/** Guarda o tema no perfil, para valer em qualquer aparelho. */
export async function saveTheme(theme: string) {
  const session = await requireSession();
  if (!isTheme(theme)) return { error: "Tema inválido." };
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ theme }).eq("id", session.userId);
  resetSession();
  return error ? { error: "Não foi possível salvar o tema nesta conta." } : { ok: true };
}

export type AgencyState = { ok?: string; error?: string } | null;

/** Dados da agência usados nos contratos: só administração. */
export async function saveAgencyAction(_: AgencyState, formData: FormData): Promise<AgencyState> {
  await requireAdmin();
  const text = (k: string, max: number) => String(formData.get(k) ?? "").trim().slice(0, max);
  const nome = text("nome", 120);
  if (!nome) return { error: "Informe o nome da agência." };
  try {
    await saveAgencySettings({
      nome,
      documento: text("documento", 30) || null,
      endereco: text("endereco", 300) || null,
      cidade_foro: text("cidade_foro", 120) || null,
    });
  } catch (e) {
    return { error: (e as Error).message };
  }
  return { ok: "Dados da agência salvos. Os próximos contratos já saem com eles." };
}
