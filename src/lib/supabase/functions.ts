import { createClient } from "./client";

/**
 * Chama uma Edge Function do Supabase com o login de quem está usando.
 * Devolve o JSON da resposta; se vier { error }, lança com a mensagem.
 */
export async function callFunction<T = Record<string, unknown>>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await createClient().functions.invoke(name, { body });
  if (error) {
    // Respostas com erro trazem { error: "mensagem" } no corpo.
    let message = "Não foi possível concluir agora. Tente de novo.";
    try {
      const ctx = (error as { context?: Response }).context;
      const payload = ctx ? await ctx.json() : null;
      if (payload?.error) message = payload.error;
    } catch {
      // corpo sem JSON: fica a mensagem padrão
    }
    throw new Error(message);
  }
  if (data && typeof data === "object" && "error" in data && data.error) throw new Error(String(data.error));
  return data as T;
}
