import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LeadActions, NoteForm } from "@/components/crm/LeadActions";
import { Arrow, Card, Fold, LeadList, LeadRow, PhoneIcon, StatusTag, btnMain, linkText, telHref, when } from "@/components/crm/ui";
import { KINDS, vegasDay, type Kind } from "@/lib/crm";
import { getLead, type Fact } from "@/lib/server/crm";
import { requireUser } from "@/lib/server/crm-auth";

export const metadata: Metadata = { title: "Customer" };

/** A small square version of a customer photo, so the page loads fast on a phone. */
const thumb = (url: string) => url.replace("/image/upload/", "/image/upload/c_fill,w_400,h_400,q_auto,f_auto/");

function Facts({ facts }: { facts: Fact[] }) {
  return (
    <dl className="mt-2 divide-y divide-ink-200">
      {facts.map(([label, value]) => (
        <div key={label} className="py-3">
          <dt className="text-sm text-ink-600">{label}</dt>
          <dd className="whitespace-pre-line font-bold [overflow-wrap:anywhere]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default async function CustomerPage({ params }: PageProps<"/admin/customers/[kind]/[id]">) {
  await requireUser();
  const { kind, id } = await params;
  if (!KINDS.includes(kind as Kind)) notFound();
  const lead = await getLead(kind as Kind, id);
  if (!lead) notFound();
  const first = lead.name.split(" ")[0];
  const active = lead.status !== "done" && lead.status !== "lost" && lead.status !== "hidden";
  const toCall = lead.status === "new" || (active && lead.followUpOn !== null && lead.followUpOn <= vegasDay());
  const notes = lead.history.filter((h) => h.isNote);

  return (
    <>
      <p className="mb-3">
        <Link href={toCall ? "/admin" : "/admin/customers"} className={`${linkText} inline-flex min-h-11 items-center gap-1.5`}>
          <Arrow back />
          {toCall ? "Call list" : "All customers"}
        </Link>
      </p>

      <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
        {/* Phones get one column, with what they need above the notes. */}
        <div className="contents gap-6 lg:grid">
          <Card>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <h1 className="min-w-0 break-words text-[28px] font-bold leading-tight sm:text-4xl">{lead.name}</h1>
              <StatusTag status={lead.status} />
            </div>
            <p className="mt-2 text-lg leading-snug">{lead.wants}</p>
            <p className="mt-1 text-ink-600">Asked {when(lead.createdAt).replace(/^(Today|Yesterday)/, (m) => m.toLowerCase())}</p>
            <a href={telHref(lead.phone)} className={`${btnMain} mt-5 w-full py-4 text-xl`}>
              <PhoneIcon /> Call {lead.phone}
            </a>
            <p className="mt-2 flex flex-wrap items-center gap-x-6">
              <a href={telHref(lead.phone).replace("tel:", "sms:")} className={`${linkText} inline-flex min-h-11 items-center`}>
                Text {first}
              </a>
              {lead.email && (
                <a href={`mailto:${encodeURIComponent(lead.email).replace("%40", "@")}`} className={`${linkText} inline-flex min-h-11 min-w-0 items-center [overflow-wrap:anywhere]`}>
                  {lead.email}
                </a>
              )}
            </p>
            {!lead.okToText && <p className="text-ink-600">They didn&apos;t agree to texts on the form, so it&apos;s best to call.</p>}
          </Card>

          <LeadActions key={lead.id} kind={lead.kind} id={lead.id} status={lead.status} followUpOn={lead.followUpOn} today={vegasDay()} soon={[1, 3, 7].map((n) => vegasDay(n))} />

          <Card className="order-2 lg:order-none">
            <h2 className="text-xl font-bold">Notes</h2>
            <NoteForm key={lead.id} kind={lead.kind} id={lead.id} />
            {notes.length > 0 && (
              <ul className="mt-5 space-y-3">
                {notes.map((h) => (
                  <li key={h.id} className="bg-sky-100 p-4">
                    <p className="whitespace-pre-wrap leading-7 [overflow-wrap:anywhere]">{h.body}</p>
                    <p className="text-sm text-ink-600">
                      {h.author}, {when(h.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="order-1 grid gap-6 lg:order-none">
          <Card>
            <h2 className="text-xl font-bold">What they need</h2>
            {lead.message && <p className="mt-4 whitespace-pre-wrap border-2 border-ink-200 p-4 leading-7 [overflow-wrap:anywhere]">{lead.message}</p>}
            <Facts facts={lead.facts} />
            {lead.photos.length > 0 && (
              <ul aria-label="Their photos" className="mt-4 grid grid-cols-2 gap-3">
                {lead.photos.map((p, i) => (
                  <li key={p.url}>
                    <a href={p.url} target="_blank" rel="noopener noreferrer" className="block">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={thumb(p.url)} alt={`${p.label || "Customer"} photo ${i + 1}`} loading="lazy" className="aspect-square w-full rounded-lg bg-ink-200 object-cover" />
                      {p.label && <span className="mt-1 block text-sm font-bold">{p.label}</span>}
                    </a>
                  </li>
                ))}
              </ul>
            )}
            {lead.photos.length === 0 && lead.photosComing && <p className="mt-3 leading-7">No photos yet. They said they&apos;d send some, so ask on the call.</p>}
          </Card>

          <Fold title="History and where they came from">
            <div className="mt-2 rounded-lg border border-ink-200 bg-white p-5 sm:p-6">
              <ul className="space-y-3">
                {lead.history
                  .filter((h) => !h.isNote)
                  .map((h) => (
                    <li key={h.id}>
                      <p className="font-bold leading-snug">{h.body}</p>
                      <p className="text-sm text-ink-600">
                        {h.author}, {when(h.createdAt)}
                      </p>
                    </li>
                  ))}
                <li>
                  <p className="font-bold leading-snug">Filled out the form on the website</p>
                  <p className="text-sm text-ink-600">{when(lead.createdAt)}</p>
                </li>
              </ul>
              <Facts facts={lead.background} />
            </div>
          </Fold>
        </div>
      </div>

      {lead.others.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-xl font-bold">Other forms they sent</h2>
          <LeadList>
            {lead.others.map((l) => (
              <LeadRow key={l.kind + l.id} lead={l} />
            ))}
          </LeadList>
        </section>
      )}
    </>
  );
}
