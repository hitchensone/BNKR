import { createClient } from "@/lib/supabase/server";
import { requireAdmin, requireSession, resetSession } from "@/lib/data/session";
import { saveAgencySettings } from "@/lib/data/contracts";
import { revalidatePath } from "@/lib/client-page";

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

export type ProfileState = { ok?: string; error?: string } | null;

/** Dados da própria conta: nome, cargo, contato e aniversário. */
export async function saveProfileAction(_: ProfileState, formData: FormData): Promise<ProfileState> {
  const session = await requireSession();
  const text = (k: string, max: number) => String(formData.get(k) ?? "").trim().slice(0, max);
  const full_name = text("full_name", 120);
  if (!full_name) return { error: "Informe seu nome." };
  const nascimento = text("nascimento", 10);
  if (nascimento && !/^\d{4}-\d{2}-\d{2}$/.test(nascimento)) return { error: "Data de nascimento inválida." };
  const instagram = text("instagram", 60).replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@+/, "").replace(/\/+$/, "");

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name,
      cargo: text("cargo", 80) || null,
      phone: text("phone", 30) || null,
      instagram: instagram ? `@${instagram}` : null,
      nascimento: nascimento || null,
    })
    .eq("id", session.userId);
  resetSession();
  if (error) return { error: "Não foi possível salvar seus dados." };
  revalidatePath("/");
  return { ok: "Dados salvos." };
}

/** Reduz a foto para 512px (webp) antes de enviar. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const size = Math.min(512, side);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  // recorte quadrado central
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
  bitmap.close();
  return new Promise((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error("Falha ao preparar a foto."))), "image/webp", 0.88));
}

/** Troca (ou remove, com file = null) a foto de perfil. */
export async function saveAvatar(file: File | null): Promise<{ url?: string | null; error?: string }> {
  const session = await requireSession();
  const supabase = await createClient();
  const bucket = supabase.storage.from("fotos");
  const { data: old } = await bucket.list(session.userId);
  let url: string | null = null;

  if (file) {
    if (!file.type.startsWith("image/")) return { error: "Escolha uma imagem (JPG, PNG ou WEBP)." };
    let blob: Blob;
    try {
      blob = await shrink(file);
    } catch {
      return { error: "Não consegui ler essa imagem. Tente outra." };
    }
    const path = `${session.userId}/foto-${Date.now()}.webp`;
    const { error } = await bucket.upload(path, blob, { contentType: "image/webp", upsert: true });
    if (error) return { error: "Não foi possível enviar a foto." };
    url = bucket.getPublicUrl(path).data.publicUrl;
  }

  const { error } = await supabase.from("profiles").update({ avatar_url: url }).eq("id", session.userId);
  if (error) return { error: "Não foi possível salvar a foto no perfil." };
  const stale = (old ?? []).map((o) => `${session.userId}/${o.name}`).filter((p) => !url?.endsWith(p));
  if (stale.length) await bucket.remove(stale);
  resetSession();
  revalidatePath("/");
  return { url };
}
