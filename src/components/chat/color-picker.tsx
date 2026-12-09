"use client";

import { CHAT_COLORS, colorBg, type ChatColor } from "@/lib/chat/helpers";
import { cx } from "../ui";

/** Bolinhas de cor do grupo/canal. Com `name`, também vai no formulário. */
export function ColorPicker({
  value,
  onChange,
  name,
  allowNone = true,
}: {
  value: ChatColor | null;
  onChange: (c: ChatColor | null) => void;
  name?: string;
  allowNone?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label="Cor" className="flex flex-wrap items-center gap-2">
      {name && <input type="hidden" name={name} value={value ?? ""} />}
      {allowNone && (
        <button
          type="button"
          role="radio"
          aria-checked={value === null}
          title="Sem cor"
          onClick={() => onChange(null)}
          className={cx("grid size-8 place-items-center rounded-full border-2 border-dashed border-border text-xs text-muted transition", value === null && "ring-2 ring-foreground ring-offset-2 ring-offset-surface")}
        >
          ∅
        </button>
      )}
      {CHAT_COLORS.map((c) => (
        <button
          key={c.id}
          type="button"
          role="radio"
          aria-checked={value === c.id}
          aria-label={c.name}
          title={c.name}
          onClick={() => onChange(c.id)}
          style={{ background: colorBg(c.id) }}
          className={cx("size-8 rounded-full transition hover:scale-110", value === c.id && "ring-2 ring-foreground ring-offset-2 ring-offset-surface")}
        />
      ))}
    </div>
  );
}

/** Lista de pessoas com caixinhas, para grupos. */
export function PeoplePicker({
  people,
  name = "members",
  selected,
  onToggle,
}: {
  people: { user_id: string; full_name: string | null }[];
  name?: string;
  selected?: string[];
  onToggle?: (id: string) => void;
}) {
  if (!people.length) return <p className="px-1 text-sm text-muted">Não há mais ninguém da equipe para adicionar.</p>;
  return (
    <ul className="flex max-h-44 flex-col gap-0.5 overflow-y-auto rounded-[var(--radius-tile)] bg-tile p-1.5">
      {people.map((p) => (
        <li key={p.user_id}>
          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm hover:bg-surface">
            <input
              type="checkbox"
              name={name}
              value={p.user_id}
              checked={selected ? selected.includes(p.user_id) : undefined}
              onChange={onToggle ? () => onToggle(p.user_id) : undefined}
              className="size-4 accent-[var(--primary)]"
            />
            {p.full_name || "Sem nome"}
          </label>
        </li>
      ))}
    </ul>
  );
}
