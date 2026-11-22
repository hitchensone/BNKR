"use client";

import { useRouter } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { LoadingScreen } from "@/components/loading-screen";
import { Shell } from "@/components/shell";
import { getSession, type Session } from "@/lib/data/session";
import { modulesFor } from "@/lib/modules";
import { createClient } from "@/lib/supabase/client";

const roleLabel = (roles: string[]) =>
  roles.includes("owner") ? "Fundador" : roles.includes("admin") ? "Administração" : roles.includes("team") ? "Equipe" : "Cliente";

/** Área logada: confere a sessão no navegador e manda para o login se não houver. */
export default function SystemLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    let alive = true;
    const toLogin = () => router.replace(`/entrar/?voltar=${encodeURIComponent(location.pathname + location.search)}`);
    getSession().then((s) => {
      if (!alive) return;
      if (s) setSession(s);
      else toLogin();
    });
    const { data } = createClient().auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") router.replace("/entrar/");
    });
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, [router]);

  if (!session) {
    return (
      <div className="mx-auto w-full max-w-[1400px] p-5">
        <LoadingScreen />
      </div>
    );
  }

  const modules = modulesFor(session.roles).map(({ id, name, href, icon, tint }) => ({ id, name, href, icon, tint }));
  return (
    <Shell modules={modules} theme={session.theme} user={{ name: session.name, role: roleLabel(session.roles) }}>
      <Suspense fallback={<LoadingScreen />}>{children}</Suspense>
    </Shell>
  );
}
