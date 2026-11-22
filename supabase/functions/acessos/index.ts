// GO Bunker! · Acessos: criar e remover logins da equipe e de clientes.
// Só administração (owner/admin). A chave de serviço nunca sai do Supabase.
import { adminClient, userClient } from "../_shared/clients.ts";
import { cors, json } from "../_shared/http.ts";

type Body =
  | { acao: "criar_equipe"; email: string; nome: string; papel: "team" | "admin" }
  | { acao: "remover_equipe"; user_id: string }
  | { acao: "criar_cliente"; email: string; nome: string; client_id: string }
  | { acao: "remover_cliente"; user_id: string; client_id: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function temporaryPassword() {
  // Sem caracteres ambíguos (0/O, 1/l/I) para ditar ou copiar sem erro.
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  const s = Array.from(bytes, (b) => chars[b % chars.length]).join("");
  return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8, 12)}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);

  const user = userClient(req);
  const { data: who } = await user.auth.getUser();
  if (!who.user) return json({ error: "Faça login de novo." }, 401);
  const { data: isAdmin } = await user.rpc("is_admin");
  if (!isAdmin) return json({ error: "Só a administração gerencia acessos." }, 403);

  let body: Body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Pedido inválido." }, 400);
  }
  const admin = adminClient();

  if (body.acao === "criar_equipe" || body.acao === "criar_cliente") {
    const email = String(body.email ?? "").trim().toLowerCase();
    const nome = String(body.nome ?? "").trim();
    if (!EMAIL.test(email) || !nome) return json({ error: "Informe nome e e-mail válidos." }, 400);
    if (body.acao === "criar_equipe" && !["team", "admin"].includes(body.papel)) return json({ error: "Papel inválido." }, 400);
    if (body.acao === "criar_cliente" && !UUID.test(body.client_id)) return json({ error: "Cliente inválido." }, 400);

    const password = temporaryPassword();
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: nome } });
    if (error) return json({ error: error.message.includes("already") ? "Já existe um login com esse e-mail." : error.message }, 400);

    const role = body.acao === "criar_equipe"
      ? { user_id: data.user.id, role: body.papel }
      : { user_id: data.user.id, role: "client", client_id: body.client_id };
    const { error: roleError } = await admin.from("user_roles").insert(role);
    if (roleError) {
      await admin.auth.admin.deleteUser(data.user.id);
      return json({ error: "Não foi possível dar o acesso." }, 500);
    }
    return json({ password });
  }

  if (body.acao === "remover_equipe" || body.acao === "remover_cliente") {
    if (!UUID.test(body.user_id)) return json({ error: "Pessoa inválida." }, 400);
    if (body.user_id === who.user.id) return json({ error: "Você não pode remover a própria conta." }, 400);
    const { data: roles } = await admin.from("user_roles").select("role, client_id").eq("user_id", body.user_id);
    const list = roles ?? [];
    if (body.acao === "remover_equipe") {
      if (list.some((r) => r.role === "owner")) return json({ error: "O dono do sistema não pode ser removido." }, 400);
      if (!list.some((r) => r.role === "team" || r.role === "admin")) return json({ error: "Esta pessoa não é da equipe." }, 400);
    } else {
      // Só remove se o login for mesmo deste cliente (e nunca alguém da equipe).
      const onlyThisClient = list.length > 0 && list.every((r) => r.role === "client" && r.client_id === body.client_id);
      if (!onlyThisClient) return json({ error: "Este login não pertence só a este cliente." }, 400);
    }
    const { error } = await admin.auth.admin.deleteUser(body.user_id);
    if (error) return json({ error: "Não foi possível remover o acesso." }, 500);
    return json({ ok: true });
  }

  return json({ error: "Ação desconhecida." }, 400);
});
