"use client";

import { useActionState, useEffect, useState } from "react";
import { Bridge, Tile, WidgetGroup } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { setNewPassword } from "../actions";

/** Aberta pelo link do e-mail de recuperação: o Supabase já entra com o link; aqui a pessoa define a senha. */
export default function NewPasswordPage() {
  const [ready, setReady] = useState<boolean | null>(null);
  const [error, action, pending] = useActionState(setNewPassword, null);

  useEffect(() => {
    const supabase = createClient();
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN" || event === "INITIAL_SESSION")) setReady(true);
    });
    // Sem sessão depois de alguns segundos: o link expirou ou já foi usado.
    const t = setTimeout(() => supabase.auth.getSession().then(({ data: s }) => setReady(Boolean(s.session))), 2500);
    return () => {
      clearTimeout(t);
      data.subscription.unsubscribe();
    };
  }, []);

  return (
    <main className="grid min-h-screen place-items-center p-4">
      <WidgetGroup className="w-full max-w-sm">
        <div className="widget flex items-center gap-3 p-3">
          <Tile tint="yellow" size="lg">🔑</Tile>
          <div>
            <h1 className="text-lg font-bold">Nova senha</h1>
            <p className="text-sm text-muted">GO Bunker!</p>
          </div>
        </div>
        <Bridge align="start" offset="3rem" size="2rem" />
        <div className="widget p-4">
          {ready === null && <p className="text-sm text-muted">Conferindo o link...</p>}
          {ready === false && (
            <div className="flex flex-col gap-3">
              <p className="text-sm">Este link expirou ou já foi usado.</p>
              <a href="/entrar/" className="btn btn-soft w-full">Pedir outro link</a>
            </div>
          )}
          {ready && (
            <form action={action} className="flex flex-col gap-3">
              <input name="password" type="password" required minLength={8} placeholder="Nova senha (mín. 8 caracteres)" autoComplete="new-password" className="field" />
              <input name="confirm" type="password" required minLength={8} placeholder="Repita a senha" autoComplete="new-password" className="field" />
              {error && <p role="alert" className="text-sm font-medium text-accent">{error}</p>}
              <button disabled={pending} className="btn btn-primary mt-1 w-full">{pending ? "Salvando..." : "Salvar e entrar"}</button>
            </form>
          )}
        </div>
      </WidgetGroup>
    </main>
  );
}
