"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SystemModule } from "@/lib/modules";
import { Icon3D } from "./icon3d";
import { signOut } from "@/app/entrar/actions";
import { cx } from "./ui";

const tint: Record<SystemModule["tint"], string> = {
  red: "bg-tint-red",
  yellow: "bg-tint-yellow",
  green: "bg-tint-green",
  blue: "bg-tint-blue",
  purple: "bg-tint-purple",
  orange: "bg-tint-orange",
};

/** "GO GRAND" → "GO Grand", "BUNKER CHAT" → "Bunker Chat" (siglas curtas ficam). */
const labelOf = (name: string) =>
  name.split(" ").map((w) => (w.length <= 2 ? w : w[0] + w.slice(1).toLowerCase())).join(" ");

type DockModule = Pick<SystemModule, "id" | "name" | "href" | "icon" | "tint">;

function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" aria-label="Início" className={cx("grid place-items-center rounded-full bg-gradient-to-b from-[#ffd84d] to-[#ff9d2e] shadow-[0_8px_16px_-8px_rgb(255_140_40/0.9)]", className)}>
      <span className="grid size-[62%] place-items-center rounded-full bg-raised/95 text-[10px] font-extrabold tracking-tight text-foreground">GO</span>
    </Link>
  );
}

/** Dock lateral (desktop) e barra inferior (celular) com os módulos. */
export function Dock({ modules, user }: { modules: DockModule[]; user?: { name: string; role: string; avatar?: string | null } }) {
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  const items = (size: string) =>
    modules.map((m) => {
      const active = isActive(m.href);
      return (
        <Link
          key={m.id}
          href={m.href}
          title={m.name}
          aria-label={m.name}
          aria-current={active ? "page" : undefined}
          className={cx("dock-item tile text-lg transition hover:-translate-y-0.5", size, active && "is-active ring-2 ring-primary ring-offset-2 ring-offset-surface", tint[m.tint])}
        >
          <Icon3D e={m.icon} />
          <span className="dock-label">{labelOf(m.name)}</span>
        </Link>
      );
    });

  return (
    <>
      {/* Desktop: coluna à esquerda, logo ligado aos módulos por uma ponte */}
      <aside className="dock-side sticky top-5 hidden h-fit md:block">
        <div className="dock-group widget-group">
          <div className="dock-head widget rounded-[1.5rem] p-2.5">
            <Logo className="size-11" />
            {user && (
              <div className="dock-profile">
                <span className="dock-avatar" aria-hidden>
                  {user.avatar
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={user.avatar} alt="" className="size-full rounded-full object-cover" />
                    : user.name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("")}
                </span>
                <span className="min-w-0">
                  <span className="block font-bold leading-tight">{user.name}</span>
                  <span className="block text-xs text-muted">{user.role}</span>
                </span>
              </div>
            )}
          </div>
          <div className="bridge" style={{ ["--bridge-size" as string]: "1rem", ["--bridge-r" as string]: "6px" }} aria-hidden />
          <nav className="dock-nav widget flex flex-col items-center gap-2.5 rounded-[1.5rem] p-2.5" aria-label="Módulos">
            <p className="dock-caption">Menu</p>
            {items("size-11")}
            <div className="dock-divider my-0.5 h-px w-6 bg-border" />
            <div className="dock-exit">
              <button type="button" onClick={() => void signOut()} title="Sair" aria-label="Sair" className="dock-item tile size-11 text-base text-muted hover:text-accent">⏻<span className="dock-label">Sair</span></button>
            </div>
          </nav>
        </div>
      </aside>

      {/* Celular: barra inferior */}
      <nav className="fixed inset-x-3 bottom-3 z-20 md:hidden" aria-label="Módulos">
        <div className="widget flex items-center justify-between gap-1 p-2">
          <Logo className="size-10" />
          {items("size-10")}
        </div>
      </nav>
    </>
  );
}
