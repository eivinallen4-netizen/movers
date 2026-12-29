import type { Metadata } from "next";
import Link from "next/link";
import { Card, Fold, LeadList, LeadRow, PageTitle, callBackText, linkText } from "@/components/crm/ui";
import { todayLists } from "@/lib/crm-today";
import { listLeads } from "@/lib/server/crm";
import { requireUser } from "@/lib/server/crm-auth";

export const metadata: Metadata = { title: "Call list" };

export default async function CallListPage() {
  await requireUser();
  const leads = await listLeads();
  const { queue, coming, sentSeveral } = todayLists(leads);

  return (
    <>
      <PageTitle sub={queue.length > 0 ? "Start at the top. Click a person to see what they need and call them." : undefined}>
        {queue.length === 0 ? "You're all caught up" : queue.length === 1 ? "1 person to call" : `${queue.length} people to call`}
      </PageTitle>

      {queue.length > 0 ? (
        <LeadList>
          {queue.map((l) => (
            <LeadRow
              key={l.kind + l.id}
              lead={l}
              reason={l.status !== "new" && l.followUpOn ? callBackText(l.followUpOn) : undefined}
              extra={l.status === "new" && sentSeveral(l) ? "Sent more than one form" : undefined}
            />
          ))}
        </LeadList>
      ) : (
        <Card>
          <p className="text-lg">Nobody is waiting on a call. When someone fills out a form on the website, they&apos;ll show up here.</p>
          {leads.length > 0 && (
            <p className="mt-3">
              <Link href="/admin/customers" className={linkText}>
                See all customers
              </Link>
            </p>
          )}
        </Card>
      )}

      {coming.length > 0 && (
        <Fold title={`Coming up later (${coming.length})`} className="mt-6">
          <div className="mt-2">
            <LeadList>
              {coming.map((l) => (
                <LeadRow key={l.kind + l.id} lead={l} reason={callBackText(l.followUpOn!)} />
              ))}
            </LeadList>
          </div>
        </Fold>
      )}
    </>
  );
}
