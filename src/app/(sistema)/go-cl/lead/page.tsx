"use client";

import { Loader, notFound, usePageQuery } from "@/lib/client-page";
import { z } from "zod";
import { LeadDetail } from "@/components/go-cl/lead-detail";
import { requestTime, requireStaff } from "@/lib/data/session";
import { getLead, listInteractions, listMessageTemplates } from "@/lib/data/leads";
import { getAgencySettings, getBriefingByLead, listContractsByLead } from "@/lib/data/contracts";
import { buildReadyMessages } from "@/lib/go-cl/messages";
import { changeStage } from "../actions";
import { addInteraction, recordTemplateUse, saveLeadInfo } from "./actions";

export default function LeadPage() {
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

        const [interactions, templates, briefing, contracts, now, agency] = await Promise.all([
          listInteractions(id),
          listMessageTemplates(),
          getBriefingByLead(id),
          listContractsByLead(id),
          requestTime(),
          getAgencySettings(),
        ]);

        return (
          <LeadDetail
            lead={lead}
            briefing={briefing}
            contracts={contracts}
            interactions={interactions}
            messages={buildReadyMessages(lead, templates, agency.nome)}
            moveAction={changeStage}
            saveAction={saveLeadInfo}
            interactionAction={addInteraction}
            onUseMessage={recordTemplateUse.bind(null, lead.id)}
            now={now}
          />
        );
      }}
    />
  );
}
