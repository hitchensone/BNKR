"use client";

import { Loader, notFound, usePageQuery } from "@/lib/client-page";
import { z } from "zod";
import { BriefingHeader } from "@/components/go-cl/briefing-header";
import { BriefingForm } from "@/components/go-cl/briefing-form";
import { requireStaff } from "@/lib/data/session";
import { getLead } from "@/lib/data/leads";
import { getBriefingByLead } from "@/lib/data/contracts";
import { saveBriefingAction } from "./actions";

export default function BriefingPage() {
  const query = usePageQuery();
  return (
    <Loader
      deps={[query]}
      load={async () => {
        await requireStaff();
        const { id } = query;
        if (!z.uuid().safeParse(id).success) notFound();

        const lead = await getLead(id).catch(() => null);
        if (!lead) notFound();
        const briefing = await getBriefingByLead(id);

        return (
          <div className="flex flex-col gap-8">
            <BriefingHeader lead={lead} briefing={briefing} />
            <BriefingForm leadId={lead.id} briefing={briefing} action={saveBriefingAction} />
          </div>
        );
      }}
    />
  );
}
