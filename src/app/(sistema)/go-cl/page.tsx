"use client";

import { Loader, usePageQuery } from "@/lib/client-page";
import { LeadBoard } from "@/components/go-cl/board";
import { requireStaff } from "@/lib/data/session";
import { listLeads } from "@/lib/data/leads";
import { changeStage } from "./actions";
import { NewLeadForm } from "./new-lead";

export default function GoClPage() {
  const query = usePageQuery();
  return (
    <Loader
      deps={[query]}
      load={async () => {
        await requireStaff();
        const leads = await listLeads();
        return <LeadBoard leads={leads} moveAction={changeStage} newLeadForm={<NewLeadForm />} />;
      }}
    />
  );
}
