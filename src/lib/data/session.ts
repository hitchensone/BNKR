import { createClient } from "@/lib/supabase/client";
import { redirect } from "@/lib/client-page";
import type { AppRole } from "@/lib/types";

export type Session = NonNullable<Awaited<ReturnType<typeof loadSession>>>;

async function loadSession() {
  const supabase = createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;

  const [{ data: roles }, { data: profile }] = await Promise.all([
    supabase.from("user_roles").select("role, client_id").eq("user_id", userId),
    supabase.from("profiles").select("full_name, avatar_url, phone, cargo, instagram, nascimento").eq("id", userId).maybeSingle(),
  ]);

  const list = (roles ?? []) as { role: AppRole; client_id: string | null }[];
  return {
    userId,
    name: profile?.full_name ?? (data.claims.email as string | undefined) ?? "",
    roles: list.map((r) => r.role),
    clientIds: list.filter((r) => r.client_id).map((r) => r.client_id as string),
    isStaff: list.some((r) => r.role !== "client"),
    email: (data.claims.email as string | undefined) ?? "",
    fullName: profile?.full_name ?? "",
    avatar: (profile?.avatar_url as string | null) ?? null,
    phone: (profile?.phone as string | null) ?? null,
    cargo: (profile?.cargo as string | null) ?? null,
    instagram: (profile?.instagram as string | null) ?? null,
    nascimento: (profile?.nascimento as string | null) ?? null,
  };
}

// Sessão guardada na memória do app; recarregada quando alguém entra, sai ou muda o perfil.
let current: Promise<Awaited<ReturnType<typeof loadSession>>> | null = null;
let watching = false;

/** Usuário logado e seus papéis (ou null). */
export function getSession() {
  if (!watching && typeof window !== "undefined") {
    watching = true;
    createClient().auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") current = null;
    });
  }
  current ??= loadSession();
  return current;
}

/** Esquece a sessão guardada (ex.: depois de trocar a foto ou o nome). */
export function resetSession() {
  current = null;
}

class AccessDenied extends Error {}

export async function requireSession() {
  const session = await getSession();
  if (!session) {
    redirect(`/entrar/?voltar=${encodeURIComponent(location.pathname + location.search)}`);
    throw new AccessDenied("Sessão expirada.");
  }
  return session;
}

export async function requireStaff() {
  const session = await requireSession();
  if (!session.isStaff) {
    redirect("/");
    throw new AccessDenied("Só a equipe acessa esta área.");
  }
  return session;
}

/** Momento atual (ms), para calcular "há quanto tempo". */
export async function requestTime() {
  return Date.now();
}

/** Financeiro e configurações: só owner e admin. */
export async function requireAdmin() {
  const session = await requireSession();
  if (!session.roles.some((r) => r === "owner" || r === "admin")) {
    redirect("/");
    throw new AccessDenied("Só a administração acessa esta área.");
  }
  return session;
}

/** Data de hoje (YYYY-MM-DD) no horário de Brasília. */
export async function todaySP() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date());
}
