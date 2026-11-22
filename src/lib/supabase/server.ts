import { createClient as createBrowserClient } from "./client";

/**
 * Mantido para a camada de dados (src/lib/data): no app estático tudo roda no
 * navegador, então é o mesmo cliente de lá. O RLS continua decidindo o acesso.
 */
export async function createClient() {
  return createBrowserClient();
}
