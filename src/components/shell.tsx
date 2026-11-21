import type { ThemeId } from "@/lib/theme";
import { Dock } from "./dock";
import { ThemeSync } from "./theme-picker";

/**
 * Moldura do sistema. Nos temas comuns é só o espaço com o dock ao lado;
 * no tema Studio vira um painel branco único com menu lateral (ver globals.css).
 */
export function Shell({
  modules,
  theme,
  user,
  children,
}: {
  modules: Parameters<typeof Dock>[0]["modules"];
  theme?: ThemeId;
  user?: { name: string; role: string };
  children: React.ReactNode;
}) {
  return (
    <div className="app-frame mx-auto flex min-h-screen w-full max-w-[1400px] gap-5 p-3 pb-24 sm:p-5 sm:pb-24 md:pb-5 print:block print:p-0">
      {theme && <ThemeSync theme={theme} />}
      <div className="no-print contents">
        <Dock modules={modules} user={user} />
      </div>
      <main className="app-main min-w-0 flex-1">{children}</main>
    </div>
  );
}
