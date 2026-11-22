"use client";

import { useActionState } from "react";
import type { AgencySettings } from "@/lib/data/contracts";
import { saveAgencyAction } from "./actions";

const caption = "px-1 text-xs font-semibold uppercase tracking-wider text-muted";

export function AgencyForm({ agency }: { agency: AgencySettings }) {
  const [state, action, pending] = useActionState(saveAgencyAction, null);
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <label className="flex flex-col gap-1.5 sm:col-span-2"><span className={caption}>Nome</span>
        <input name="nome" required defaultValue={agency.nome} className="field" /></label>
      <label className="flex flex-col gap-1.5"><span className={caption}>CNPJ ou CPF</span>
        <input name="documento" defaultValue={agency.documento ?? ""} placeholder="00.000.000/0001-00" className="field" /></label>
      <label className="flex flex-col gap-1.5"><span className={caption}>Cidade do foro</span>
        <input name="cidade_foro" defaultValue={agency.cidade_foro ?? ""} placeholder="Goiânia/GO" className="field" /></label>
      <label className="flex flex-col gap-1.5 sm:col-span-2"><span className={caption}>Endereço</span>
        <input name="endereco" defaultValue={agency.endereco ?? ""} placeholder="Rua, número, bairro, cidade/UF, CEP" className="field" /></label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button disabled={pending} className="btn btn-primary h-10 text-sm">{pending ? "Salvando..." : "Salvar dados"}</button>
        {state?.error && <p role="alert" className="text-sm font-medium text-accent">{state.error}</p>}
        {state?.ok && <p role="status" className="text-sm font-medium text-ok">{state.ok}</p>}
      </div>
    </form>
  );
}
