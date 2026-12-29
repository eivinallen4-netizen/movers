import type { Metadata } from "next";
import Link from "next/link";
import { Card, PageTitle } from "@/components/crm/ui";
import { vegasDay } from "@/lib/crm";
import { listLeads, type Lead } from "@/lib/server/crm";
import { requireUser } from "@/lib/server/crm-auth";

export const metadata: Metadata = { title: "Numbers" };

const RANGES = [
  { key: "7", label: "Last 7 days" },
  { key: "30", label: "Last 30 days" },
  { key: "90", label: "Last 90 days" },
  { key: "all", label: "All time" },
];

const vegasDate = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date(iso));
const won = (l: Lead) => l.status === "booked" || l.status === "done";

function Breakdown({ title, note, leads, by }: { title: string; note?: string; leads: Lead[]; by: (l: Lead) => string }) {
  const groups = new Map<string, Lead[]>();
  for (const l of leads) groups.set(by(l), [...(groups.get(by(l)) ?? []), l]);
  return (
    <Card>
      <h2 className="text-xl font-bold">{title}</h2>
      {note && <p className="mt-1 text-ink-600">{note}</p>}
      <table className="mt-4 w-full text-left">
        <thead className="text-sm text-ink-600">
          <tr>
            <th className="pb-2 font-medium">
              <span className="sr-only">Name</span>
            </th>
            <th className="pb-2 pl-4 text-right font-medium">People</th>
            <th className="pb-2 pl-4 text-right font-medium">Booked</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ink-200 border-t border-ink-200">
          {[...groups].sort((a, b) => b[1].length - a[1].length).map(([name, list]) => (
            <tr key={name}>
              <th scope="row" className="break-words py-3 font-bold">
                {name}
              </th>
              <td className="py-3 pl-4 text-right tabular-nums">{list.length}</td>
              <td className="py-3 pl-4 text-right tabular-nums">{list.filter(won).length}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

export default async function NumbersPage({ searchParams }: PageProps<"/admin/numbers">) {
  await requireUser();
  const { range } = await searchParams;
  const current = RANGES.find((r) => r.key === range) ?? RANGES[1];
  const from = current.key === "all" ? "" : vegasDay(1 - Number(current.key));
  const leads = (await listLeads()).filter((l) => l.status !== "hidden" && vegasDate(l.createdAt) >= from);
  const count = (f: (l: Lead) => boolean) => leads.filter(f).length;

  const totals: [string, number][] = [
    ["Filled out a form", leads.length],
    ["Not called yet", count((l) => l.status === "new")],
    ["Following up", count((l) => l.status === "contacted")],
    ["Booked", count(won)],
    ["Didn't book", count((l) => l.status === "lost")],
  ];

  return (
    <>
      <PageTitle sub="How many people asked for help, and how many booked. Spam and tests aren't counted.">Numbers</PageTitle>
      <nav aria-label="Time" className="mb-6">
        <ul className="flex flex-wrap gap-2">
          {RANGES.map((r) => (
            <li key={r.key}>
              <Link
                href={`/admin/numbers?range=${r.key}`}
                aria-current={r === current ? "true" : undefined}
                className={`flex min-h-11 items-center border-2 px-3 font-bold ${r === current ? "border-ink bg-ink text-white" : "border-ink-200 bg-white hover:border-ink"}`}
              >
                {r.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {leads.length === 0 ? (
        <Card>
          <p className="text-lg">Nobody filled out a form in this time. Try a longer one.</p>
        </Card>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <Card className="lg:col-span-2">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-5">
              {totals.map(([label, n]) => (
                <div key={label} className="flex flex-col-reverse justify-end">
                  <dt className="leading-snug text-ink-600">{label}</dt>
                  <dd className="text-4xl font-bold tabular-nums">{n}</dd>
                </div>
              ))}
            </dl>
          </Card>
          <Breakdown title="How they found you" note="“Not known” means the website couldn't tell." leads={leads} by={(l) => l.source} />
          <Breakdown title="Which form they used" leads={leads} by={(l) => l.form} />
        </div>
      )}
    </>
  );
}
