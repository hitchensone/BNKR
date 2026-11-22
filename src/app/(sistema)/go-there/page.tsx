"use client";

import { Loader, redirect, usePageQuery } from "@/lib/client-page";
import { ProjectsOverview } from "@/components/go-there/overview";
import { requireSession } from "@/lib/data/session";
import { listClients, listProjects } from "@/lib/data/portal";

export default function GoTherePage() {
  const query = usePageQuery();
  return (
    <Loader
      deps={[query]}
      load={async () => {
        const session = await requireSession();
        const projects = await listProjects();

        // Cliente com um único projeto vai direto para ele.
        if (!session.isStaff && projects.length === 1) redirect(`/go-there/projeto/?id=${projects[0].id}`);

        const clients = session.isStaff ? await listClients() : [];
        return <ProjectsOverview projects={projects} isStaff={session.isStaff} clients={clients} />;
      }}
    />
  );
}
