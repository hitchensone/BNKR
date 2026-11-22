// GO Bunker! · Assistente Bunker: responde quando chamado no chat.
// O contexto é montado com o login de quem perguntou (RLS); só a resposta
// é gravada com a chave de serviço.
import { adminClient, userClient } from "../_shared/clients.ts";
import { cors, json } from "../_shared/http.ts";
import { answer } from "./core.ts";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);

  const supabase = userClient(req);
  const { data: who } = await supabase.auth.getUser();
  if (!who.user) return json({ error: "Faça login de novo." }, 401);

  let channelId = "", messageId = "";
  try {
    ({ channelId, messageId } = await req.json());
  } catch {
    return json({ error: "Pedido inválido." }, 400);
  }
  if (!UUID.test(channelId) || !UUID.test(messageId)) return json({ error: "Mensagem inválida." }, 400);

  const [{ data: roles }, { data: profile }] = await Promise.all([
    supabase.from("user_roles").select("role").eq("user_id", who.user.id),
    supabase.from("profiles").select("full_name").eq("id", who.user.id).maybeSingle(),
  ]);
  const session = {
    userId: who.user.id,
    name: profile?.full_name || who.user.email || "Usuário",
    isStaff: (roles ?? []).some((r) => r.role !== "client"),
  };
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date());

  const result = await answer(supabase, adminClient(), session, channelId, messageId, today);
  return json(result ?? {});
});
