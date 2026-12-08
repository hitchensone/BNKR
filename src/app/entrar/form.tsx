"use client";

import { useActionState, useState } from "react";
import { requestReset, signIn } from "./actions";

export function SignInForm({ back }: { back?: string }) {
  const [forgot, setForgot] = useState(false);
  const [error, action, pending] = useActionState(signIn, null);
  const [resetMsg, resetAction, resetPending] = useActionState(requestReset, null);

  if (forgot) {
    return (
      <form action={resetAction} className="flex flex-col gap-3">
        <p className="px-1 text-sm text-muted">Informe o seu e-mail. Mandamos um link para você criar uma senha nova.</p>
        <input name="email" type="email" required placeholder="E-mail" autoComplete="email" className="field" />
        {resetMsg && <p role="status" className="text-sm font-medium">{resetMsg}</p>}
        <button disabled={resetPending} className="btn btn-primary mt-1 w-full">{resetPending ? "Enviando..." : "Enviar link"}</button>
        <button type="button" onClick={() => setForgot(false)} className="text-sm font-semibold text-muted hover:text-primary">Voltar para o login</button>
      </form>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="voltar" value={back ?? "/"} />
      <input name="email" type="email" required placeholder="E-mail" autoComplete="email" className="field" />
      <input name="password" type="password" required placeholder="Senha" autoComplete="current-password" className="field" />
      {error && <p className="text-sm font-medium text-accent">{error}</p>}
      <button disabled={pending} className="btn btn-primary mt-1 w-full">{pending ? "Entrando..." : "Entrar"}</button>
      <button type="button" onClick={() => setForgot(true)} className="text-sm font-semibold text-muted hover:text-primary">Esqueci a senha</button>
    </form>
  );
}
