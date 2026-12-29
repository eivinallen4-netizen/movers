import type { Metadata } from "next";
import { LeadEmailForm } from "@/components/crm/LeadEmailForm";
import { Card, PageTitle } from "@/components/crm/ui";
import { requireOwner } from "@/lib/server/crm-auth";
import { emailEnabled, getLeadEmails } from "@/lib/server/lead-email";

export const metadata: Metadata = { title: "Lead emails" };

export default async function LeadEmailsPage() {
  await requireOwner();
  const emails = await getLeadEmails();
  return (
    <>
      <PageTitle sub="When someone fills out a form on the website, we email you right away.">Lead emails</PageTitle>
      <Card>
        {!emailEnabled() && <p className="mb-4 border-2 border-ink p-4 font-bold">Email isn&apos;t connected yet. You can save your email now, and leads still show up on your call list.</p>}
        {emails.length === 0 && <p className="text-lg">Nobody gets an email yet. Type yours below.</p>}
        <LeadEmailForm current={emails.join(", ")} />
      </Card>
    </>
  );
}
