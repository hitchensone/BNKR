import { Dock } from "./dock";

/**
 * Moldura do sistema: painel branco único com menu lateral (tema Studio, ver globals.css).
 */
export function Shell({
  modules,
  user,
  children,
}: {
  modules: Parameters<typeof Dock>[0]["modules"];
  user?: { name: string; role: string; avatar?: string | null };
  children: React.ReactNode;
}) {
  return (
    <div className="app-frame mx-auto flex min-h-screen w-full max-w-[1400px] gap-5 p-3 pb-24 sm:p-5 sm:pb-24 md:pb-5 print:block print:p-0">
      <div className="no-print contents">
        <Dock modules={modules} user={user} />
      </div>
      <main className="app-main min-w-0 flex-1">{children}</main>
    </div>
  );
}
