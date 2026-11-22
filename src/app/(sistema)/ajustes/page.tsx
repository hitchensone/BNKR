"use client";

import { Loader, usePageQuery } from "@/lib/client-page";
import { ThemePicker } from "@/components/theme-picker";
import { WallpaperPicker } from "@/components/wallpaper-picker";
import { Tile, Widget } from "@/components/ui";
import { requireSession } from "@/lib/data/session";
import { PasswordForm } from "../conta/form";
import { AgencyForm } from "./agency-form";
import { getAgencySettings } from "@/lib/data/contracts";

export default function SettingsPage() {
  const query = usePageQuery();
  return (
    <Loader
      deps={[query]}
      load={async () => {
        const session = await requireSession();
        const isAdmin = session.roles.some((r) => r === "owner" || r === "admin");
        const agency = isAdmin ? await getAgencySettings() : null;
        return (
          <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
            <Widget className="flex items-center gap-4 p-3 pr-4">
              <Tile tint="orange" size="lg">⚙️</Tile>
              <div>
                <h1 className="text-xl font-bold tracking-tight">Ajustes</h1>
                <p className="text-sm text-muted">Aparência do sistema, sua conta e dados da agência.</p>
              </div>
            </Widget>

            <Widget className="flex flex-col gap-4 p-5">
              <div className="flex items-center gap-3">
                <Tile tint="yellow" size="md">🎨</Tile>
                <div>
                  <h2 className="font-bold">Tema</h2>
                  <p className="text-xs text-muted">Escolha como o sistema aparece para você.</p>
                </div>
              </div>
              <ThemePicker saved={session.theme} />
            </Widget>

            <Widget className="flex flex-col gap-4 p-5">
              <div className="flex items-center gap-3">
                <Tile tint="blue" size="md">🖼️</Tile>
                <div>
                  <h2 className="font-bold">Cor do fundo</h2>
                  <p className="text-xs text-muted">O amarelo é o padrão. Escolha outra cor se preferir.</p>
                </div>
              </div>
              <WallpaperPicker />
            </Widget>

            <Widget className="grid gap-5 p-5 md:grid-cols-[1fr_1.2fr]">
              <div className="flex items-center gap-3 self-start">
                <Tile tint="blue" size="md">👤</Tile>
                <div className="min-w-0">
                  <h2 className="font-bold">Minha conta</h2>
                  <p className="truncate text-sm text-muted">{session.name}</p>
                </div>
              </div>
              <PasswordForm />
            </Widget>

            {agency && (
              <Widget className="grid gap-5 p-5 md:grid-cols-[1fr_1.2fr]">
                <div className="flex items-center gap-3 self-start">
                  <Tile tint="green" size="md">🏢</Tile>
                  <div className="min-w-0">
                    <h2 className="font-bold">Dados da agência</h2>
                    <p className="text-xs text-muted">Saem nos contratos (contratada e foro).</p>
                  </div>
                </div>
                <AgencyForm agency={agency} />
              </Widget>
            )}
          </div>
        );
      }}
    />
  );
}
