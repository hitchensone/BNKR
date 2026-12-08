"use client";

import { useActionState, useRef, useState } from "react";
import type { Session } from "@/lib/data/session";
import { saveAvatar, saveProfileAction } from "./actions";

const caption = "px-1 text-xs font-semibold uppercase tracking-wider text-muted";
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("") || "?";

/** Foto de perfil: clica para trocar, com opção de remover. */
export function AvatarPicker({ name, avatar }: { name: string; avatar: string | null }) {
  const [url, setUrl] = useState(avatar);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function send(file: File | null) {
    setBusy(true);
    setError(null);
    const res = await saveAvatar(file);
    setBusy(false);
    if (res.error) setError(res.error);
    else setUrl(res.url ?? null);
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={busy}
        title="Trocar foto"
        style={{ background: "linear-gradient(135deg, var(--accent-from), var(--accent-to))" }}
        className="group relative grid size-28 place-items-center overflow-hidden rounded-full text-3xl font-extrabold text-white shadow-[var(--shadow-accent)]"
      >
        {url
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={url} alt={`Foto de ${name}`} className="size-full object-cover" />
          : initials(name)}
        <span className="absolute inset-0 grid place-items-center bg-black/45 text-xs font-semibold opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
          {busy ? "Enviando..." : "Trocar foto"}
        </span>
      </button>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void send(f);
        }}
      />
      {url && !busy && (
        <button type="button" onClick={() => void send(null)} className="text-xs font-medium text-muted hover:text-accent">
          Remover foto
        </button>
      )}
      {error && <p role="alert" className="max-w-[12rem] text-center text-xs font-medium text-accent">{error}</p>}
    </div>
  );
}

/** Dados da conta abaixo do nome. */
export function ProfileForm({ session }: { session: Session }) {
  const [state, action, pending] = useActionState(saveProfileAction, null);
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <label className="flex flex-col gap-1.5 sm:col-span-2"><span className={caption}>Nome</span>
        <input name="full_name" required maxLength={120} defaultValue={session.fullName || session.name} className="field" /></label>
      <label className="flex flex-col gap-1.5"><span className={caption}>Cargo</span>
        <input name="cargo" maxLength={80} defaultValue={session.cargo ?? ""} placeholder="Diretor de arte" className="field" /></label>
      <label className="flex flex-col gap-1.5"><span className={caption}>E-mail</span>
        <input value={session.email} readOnly title="O e-mail é o seu login" className="field cursor-default text-muted" /></label>
      <label className="flex flex-col gap-1.5"><span className={caption}>Instagram</span>
        <input name="instagram" maxLength={60} defaultValue={session.instagram ?? ""} placeholder="@seuperfil" className="field" /></label>
      <label className="flex flex-col gap-1.5"><span className={caption}>WhatsApp</span>
        <input name="phone" type="tel" maxLength={30} defaultValue={session.phone ?? ""} placeholder="(62) 90000-0000" className="field" /></label>
      <label className="flex flex-col gap-1.5"><span className={caption}>Data de nascimento</span>
        <input name="nascimento" type="date" defaultValue={session.nascimento ?? ""} className="field" /></label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button disabled={pending} className="btn btn-primary h-10 text-sm">{pending ? "Salvando..." : "Salvar dados"}</button>
        {state?.error && <p role="alert" className="text-sm font-medium text-accent">{state.error}</p>}
        {state?.ok && <p role="status" className="text-sm font-medium text-ok">{state.ok}</p>}
      </div>
    </form>
  );
}
