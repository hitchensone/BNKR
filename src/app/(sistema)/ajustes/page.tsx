"use client";

import { Loader, usePageQuery } from "@/lib/client-page";
import { Tile, Widget } from "@/components/ui";
import { requireSession } from "@/lib/data/session";
import { PasswordForm } from "../conta/form";
import { AgencyForm } from "./agency-form";
import { AvatarPicker, ProfileForm } from "./profile-form";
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
                <p className="text-sm text-muted">Sua conta, senha e dados da agência.</p>
              </div>
            </Widget>

            <Widget className="flex flex-col gap-5 p-5">
              <div className="flex items-center gap-3">
                <Tile tint="blue" size="md">👤</Tile>
                <div>
                  <h2 className="font-bold">Minha conta</h2>
                  <p className="text-xs text-muted">Sua foto e seus dados aparecem para a equipe.</p>
                </div>
              </div>
              <div className="grid gap-6 md:grid-cols-[10rem_1fr]">
                <div className="flex flex-col items-center gap-1 self-start text-center">
                  <AvatarPicker name={session.name} avatar={session.avatar} />
                  <p className="mt-1 font-bold leading-tight">{session.name}</p>
                  {session.cargo && <p className="text-xs text-muted">{session.cargo}</p>}
                </div>
                <ProfileForm session={session} />
              </div>
            </Widget>

            <Widget className="grid gap-5 p-5 md:grid-cols-[1fr_1.2fr]">
              <div className="flex items-center gap-3 self-start">
                <Tile tint="purple" size="md">🔒</Tile>
                <div>
                  <h2 className="font-bold">Senha</h2>
                  <p className="text-xs text-muted">Troque a senha de acesso ao sistema.</p>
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
