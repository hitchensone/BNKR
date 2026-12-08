"use client";

// Peças do app estático: carregar dados na tela, navegar e recarregar
// depois de salvar (no lugar do que o servidor fazia antes).

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { LoadingScreen } from "@/components/loading-screen";
import { Widget } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";

// ---------------------------------------------------------------------
// Recarregar: quem salva avisa, as telas abertas buscam de novo
// ---------------------------------------------------------------------
const listeners = new Set<() => void>();

/** Depois de salvar: recarrega os dados das telas abertas. */
export function revalidatePath(..._args: unknown[]) {
  void _args;
  listeners.forEach((l) => l());
}

/** Escuta os avisos de "algo foi salvo" (devolve a função para parar de escutar). */
export function onRevalidate(fn: () => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

// ---------------------------------------------------------------------
// Navegar de dentro de uma ação
// ---------------------------------------------------------------------
type Nav = { push: (url: string) => void; replace: (url: string) => void };
let nav: Nav | null = null;

/** Dá às ações acesso ao roteador. Fica uma vez no layout. */
export function RouterBridge() {
  const router = useRouter();
  useEffect(() => {
    nav = router;
  }, [router]);
  useEffect(() => {
    const { data } = createClient().auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" && !location.pathname.startsWith("/entrar/nova-senha")) router.replace("/entrar/nova-senha/");
    });
    return () => data.subscription.unsubscribe();
  }, [router]);
  return null;
}

/** Vai para outra tela. Não interrompe a função que chamou. */
export function redirect(url: string): never {
  if (nav) nav.push(url);
  else if (typeof window !== "undefined") window.location.assign(url);
  return undefined as never;
}

// ---------------------------------------------------------------------
// Não encontrado
// ---------------------------------------------------------------------
export class NotFoundSignal extends Error {
  constructor() {
    super("Não encontrado");
  }
}
export function notFound(): never {
  throw new NotFoundSignal();
}

// ---------------------------------------------------------------------
// Parâmetros da tela (?id=...&mes=...)
// ---------------------------------------------------------------------
export function usePageQuery(): Record<string, string> {
  const sp = useSearchParams();
  return Object.fromEntries(sp.entries());
}

function Message({ icon, title, text }: { icon: string; title: string; text: string }) {
  return (
    <Widget className="mx-auto mt-10 flex max-w-md flex-col items-center gap-2 p-8 text-center">
      <span className="text-4xl" aria-hidden>{icon}</span>
      <h1 className="text-lg font-bold">{title}</h1>
      <p className="text-sm text-muted">{text}</p>
      <Link href="/" className="btn btn-soft mt-2 h-10 px-5 text-sm">Voltar ao início</Link>
    </Widget>
  );
}

/**
 * Carrega os dados da tela no navegador e mostra o resultado.
 * Recarrega sozinho quando algo é salvo (revalidatePath) ou quando `deps` mudam.
 */
export function Loader({ load, deps, fallback }: { load: () => Promise<ReactNode>; deps: unknown[]; fallback?: ReactNode }) {
  const [state, setState] = useState<{ node?: ReactNode; error?: unknown; done: boolean }>({ done: false });
  const [tick, setTick] = useState(0);
  const key = JSON.stringify(deps);

  useEffect(() => {
    const listener = () => setTick((t) => t + 1);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    load().then(
      (node) => alive && setState({ node, done: true }),
      (error) => alive && setState((s) => ({ node: s.node, error, done: true })),
    );
    return () => {
      alive = false;
    };
    // `load` muda a cada render; o que importa são os parâmetros (key) e o pedido de recarga (tick).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, tick]);

  if (state.error instanceof NotFoundSignal) {
    return <Message icon="🔎" title="Não encontrado" text="Esse item não existe ou você não tem acesso a ele." />;
  }
  if (state.error && state.node === undefined) {
    console.error(state.error);
    return <Message icon="⚠️" title="Não foi possível carregar" text="Confira a internet e tente de novo em instantes." />;
  }
  if (!state.done && state.node === undefined) return <>{fallback ?? <LoadingScreen />}</>;
  return <>{state.node}</>;
}
