import { redirect, revalidatePath } from "@/lib/client-page";
import { z } from "zod";
import { requireAdmin, requireSession, requireStaff } from "@/lib/data/session";
import { addMembers, clearChat, createChannel, createGroup, deleteChat, deleteKnowledge, leaveGroup, openAssistant, openDirect, saveKnowledge, styleChat } from "@/lib/data/chat";
import { isChatColor } from "@/lib/chat/helpers";
import { callFunction } from "@/lib/supabase/functions";
import type { ChatMessage } from "@/lib/chat/helpers";

export type AssistantResult = { message?: ChatMessage; error?: string } | null;

export type ChatFormState = { error?: string } | null;

export async function openDirectAction(_: ChatFormState, formData: FormData): Promise<ChatFormState> {
  await requireStaff();
  const parsed = z.uuid().safeParse(formData.get("user_id"));
  if (!parsed.success) return { error: "Escolha uma pessoa da equipe." };
  let id: string;
  try {
    id = await openDirect(parsed.data);
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/bunker-chat", "layout");
  redirect(`/bunker-chat/c/?id=${id}`);
}

const ChannelSchema = z.object({
  name: z.string().trim().toLowerCase()
    .transform((v) => v.replace(/^#/, "").replace(/\s+/g, "-"))
    .pipe(z.string().regex(/^[a-z0-9à-ú_-]{2,40}$/, "Use de 2 a 40 letras, números ou hífen.")),
  description: z.string().trim().transform((v) => v || null),
});

export async function createChannelAction(_: ChatFormState, formData: FormData): Promise<ChatFormState> {
  await requireStaff();
  const parsed = ChannelSchema.safeParse({ name: formData.get("name") ?? "", description: formData.get("description") ?? "" });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Confira os campos." };
  let id: string;
  try {
    id = await createChannel(parsed.data.name, parsed.data.description);
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/bunker-chat", "layout");
  redirect(`/bunker-chat/c/?id=${id}`);
}

/** Novo grupo: nome, cor e pessoas da equipe. */
export async function createGroupAction(_: ChatFormState, formData: FormData): Promise<ChatFormState> {
  await requireStaff();
  const name = String(formData.get("name") ?? "").trim();
  const color = formData.get("color");
  const members = formData.getAll("members").map(String).filter((v) => z.uuid().safeParse(v).success);
  if (!name) return { error: "Dê um nome ao grupo." };
  if (!members.length) return { error: "Escolha pelo menos uma pessoa." };
  let id: string;
  try {
    id = await createGroup(name.slice(0, 60), isChatColor(color) ? color : null, members);
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/bunker-chat", "layout");
  redirect(`/bunker-chat/c/?id=${id}`);
}

export type ChatActionResult = { error?: string } | null;
const run = async (fn: () => Promise<unknown>): Promise<ChatActionResult> => {
  try {
    await fn();
    return null;
  } catch (e) {
    return { error: (e as Error).message };
  }
};

/** Adiciona pessoas (numa conversa direta, abre um grupo novo com todos). */
export async function addMembersAction(channelId: string, users: string[]): Promise<ChatActionResult> {
  await requireStaff();
  let id = "";
  const res = await run(async () => (id = await addMembers(channelId, users)));
  if (res) return res;
  revalidatePath("/bunker-chat", "layout");
  if (id !== channelId) redirect(`/bunker-chat/c/?id=${id}`);
  return null;
}

/** Nome e cor do grupo (ou do canal). */
export async function styleChatAction(channelId: string, name: string, color: string | null): Promise<ChatActionResult> {
  await requireStaff();
  const res = await run(() => styleChat(channelId, name, isChatColor(color) ? color : null));
  if (!res) revalidatePath("/bunker-chat", "layout");
  return res;
}

/** Sair, excluir para todos ou apagar só para você. Volta para a lista. */
export async function removeChatAction(channelId: string, how: "sair" | "excluir" | "apagar"): Promise<ChatActionResult> {
  await requireSession();
  const res = await run(() => (how === "sair" ? leaveGroup(channelId) : how === "excluir" ? deleteChat(channelId) : clearChat(channelId)));
  if (res) return res;
  revalidatePath("/bunker-chat", "layout");
  redirect("/bunker-chat/");
  return null;
}

/** Abre a conversa particular com o assistente. */
export async function openAssistantAction() {
  await requireStaff();
  const id = await openAssistant();
  revalidatePath("/bunker-chat", "layout");
  redirect(`/bunker-chat/c/?id=${id}`);
}

/** Chamado depois de enviar uma mensagem: o assistente responde se foi chamado. */
export async function askAssistant(channelId: string, messageId: string): Promise<AssistantResult> {
  await requireSession();
  if (!z.uuid().safeParse(channelId).success || !z.uuid().safeParse(messageId).success) return { error: "Mensagem inválida." };
  try {
    const res = await callFunction<{ message?: ChatMessage; error?: string }>("assistente", { channelId, messageId });
    return res.message ? { message: res.message } : null;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "O assistente não conseguiu responder agora." };
  }
}

// ---------------------------------------------------------------------
// Base de conhecimento (treinar o assistente)
// ---------------------------------------------------------------------
export type KnowledgeState = { ok?: string; error?: string } | null;

const KnowledgeSchema = z.object({
  id: z.string().transform((v) => v || null).pipe(z.uuid().nullable()),
  title: z.string().trim().min(1, "Dê um título.").max(120, "Título muito longo."),
  content: z.string().trim().min(1, "Escreva o conteúdo.").max(8000, "Conteúdo muito longo (máx. 8.000 caracteres)."),
  audience: z.enum(["equipe", "todos"]),
  active: z.boolean(),
});

export async function saveKnowledgeAction(_: KnowledgeState, formData: FormData): Promise<KnowledgeState> {
  await requireAdmin();
  const parsed = KnowledgeSchema.safeParse({
    id: formData.get("id") ?? "",
    title: formData.get("title") ?? "",
    content: formData.get("content") ?? "",
    audience: formData.get("audience"),
    active: formData.get("active") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Confira os campos." };
  try {
    await saveKnowledge(parsed.data);
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/bunker-chat/treinar");
  return { ok: parsed.data.id ? "Atualizado." : "Adicionado à base." };
}

export async function deleteKnowledgeAction(formData: FormData) {
  await requireAdmin();
  const id = z.uuid().safeParse(formData.get("id"));
  if (id.success) await deleteKnowledge(id.data);
  revalidatePath("/bunker-chat/treinar");
}
