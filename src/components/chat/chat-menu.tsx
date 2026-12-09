"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatColor, ChatKind } from "@/lib/chat/helpers";
import { addMembersAction, removeChatAction, styleChatAction } from "@/app/(sistema)/bunker-chat/actions";
import { ColorPicker, PeoplePicker } from "./color-picker";
import { cx } from "../ui";

type Person = { user_id: string; full_name: string | null };
type Panel = null | "add" | "style" | "people" | "apagar" | "sair" | "excluir";

/**
 * Botão "⋯" no topo da conversa: adicionar pessoas, nome e cor, participantes,
 * apagar a conversa (só para você), sair do grupo e excluir para todos.
 */
export function ChatMenu({
  channel,
  me,
  isAdmin,
  staff,
}: {
  channel: { id: string; kind: ChatKind; name: string | null; color: ChatColor | null; is_assistant: boolean; created_by: string | null; members: string[] };
  me: string;
  isAdmin: boolean;
  staff: Person[];
}) {
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState<Panel>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [name, setName] = useState(channel.name ?? "");
  const [color, setColor] = useState<ChatColor | null>(channel.color);
  const box = useRef<HTMLDivElement>(null);

  const isGroup = channel.kind === "grupo";
  const canAdd = isGroup || (channel.kind === "direto" && !channel.is_assistant);
  const canStyle = isGroup || (channel.kind === "canal" && isAdmin);
  const canDeleteAll = (isGroup && (channel.created_by === me || isAdmin)) || (channel.kind === "canal" && isAdmin && channel.name !== "geral");
  const outside = staff.filter((s) => !channel.members.includes(s.user_id) && s.user_id !== me);
  const inside = staff.filter((s) => channel.members.includes(s.user_id));

  const close = () => {
    setOpen(false);
    setPanel(null);
    setError(null);
  };

  useEffect(() => {
    if (!open) return;
    const click = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && close();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("mousedown", click);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", click);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  async function act(fn: () => Promise<{ error?: string } | null>) {
    setBusy(true);
    setError(null);
    const res = await fn();
    setBusy(false);
    if (res?.error) setError(res.error);
    else close();
  }

  const item = (label: string, p: Panel, danger = false) => (
    <button
      type="button"
      onClick={() => { setPanel(p); setError(null); }}
      className={cx("w-full rounded-lg px-3 py-2 text-left text-sm font-medium transition hover:bg-tile", danger && "text-accent")}
    >
      {label}
    </button>
  );

  const confirm = (text: string, cta: string, how: "sair" | "excluir" | "apagar") => (
    <div className="flex flex-col gap-3">
      <p className="text-sm">{text}</p>
      <div className="flex gap-2">
        <button type="button" onClick={() => setPanel(null)} className="btn btn-soft h-9 flex-1 text-sm">Cancelar</button>
        <button type="button" disabled={busy} onClick={() => void act(() => removeChatAction(channel.id, how))} className="btn h-9 flex-1 bg-accent text-sm text-white">
          {busy ? "..." : cta}
        </button>
      </div>
    </div>
  );

  return (
    <div ref={box} className="relative shrink-0">
      <button type="button" onClick={() => (open ? close() : setOpen(true))} aria-expanded={open} aria-label="Opções da conversa" className="tile size-10 text-lg font-bold text-muted hover:text-foreground">
        ⋯
      </button>
      {open && (
        <div className="widget absolute right-0 top-12 z-30 flex w-[min(19rem,calc(100vw-2.5rem))] flex-col gap-1 p-2 shadow-[0_24px_60px_-20px_rgb(42_55_104/0.45)]">
          {panel === null && (
            <>
              {canAdd && item(channel.kind === "direto" ? "Adicionar pessoas (vira grupo)" : "Adicionar pessoas", "add")}
              {canStyle && item("Nome e cor", "style")}
              {isGroup && item(`Participantes (${channel.members.length})`, "people")}
              {item("Apagar conversa", "apagar", true)}
              {isGroup && item("Sair do grupo", "sair", true)}
              {canDeleteAll && item(isGroup ? "Excluir grupo para todos" : "Excluir canal para todos", "excluir", true)}
            </>
          )}

          {panel !== null && (
            <div className="flex flex-col gap-3 p-2">
              {panel === "add" && (
                <>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">Adicionar à conversa</p>
                  <PeoplePicker people={outside} selected={picked} onToggle={(id) => setPicked((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]))} />
                  <button type="button" disabled={busy || !picked.length} onClick={() => void act(() => addMembersAction(channel.id, picked))} className="btn btn-primary h-9 text-sm">
                    {busy ? "Adicionando..." : "Adicionar"}
                  </button>
                </>
              )}
              {panel === "style" && (
                <>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">Nome e cor</p>
                  <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} aria-label="Nome" className="field h-10" />
                  <ColorPicker value={color} onChange={setColor} />
                  <button type="button" disabled={busy || !name.trim()} onClick={() => void act(() => styleChatAction(channel.id, name, color))} className="btn btn-primary h-9 text-sm">
                    {busy ? "Salvando..." : "Salvar"}
                  </button>
                </>
              )}
              {panel === "people" && (
                <>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">Participantes</p>
                  <ul className="flex flex-col gap-1 text-sm">
                    {inside.map((p) => <li key={p.user_id} className="rounded-lg bg-tile px-3 py-1.5">{p.full_name || "Sem nome"}{p.user_id === me && " (você)"}</li>)}
                  </ul>
                </>
              )}
              {panel === "apagar" && confirm("Apaga o histórico só para você. A conversa volta para a lista quando chegar mensagem nova.", "Apagar", "apagar")}
              {panel === "sair" && confirm("Você sai do grupo e deixa de ver as mensagens.", "Sair", "sair")}
              {panel === "excluir" && confirm("Exclui a conversa e todas as mensagens para todo mundo. Não dá para desfazer.", "Excluir", "excluir")}
              {error && <p role="alert" className="text-sm font-medium text-accent">{error}</p>}
              <button type="button" onClick={() => { setPanel(null); setError(null); }} className="text-xs font-medium text-muted hover:text-foreground">← voltar</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
