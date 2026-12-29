import type { Metadata } from "next";
import Link from "next/link";
import { LeadList, LeadRow, Card, PageTitle, btnMain, btnPlain, field, linkText } from "@/components/crm/ui";
import type { Status } from "@/lib/crm";
import { onePerPerson, withoutOldNew } from "@/lib/crm-today";
import { listLeads } from "@/lib/server/crm";
import { requireUser } from "@/lib/server/crm-auth";

export const metadata: Metadata = { title: "Customers" };

const PAGE = 50;

/** Fewer buttons than there are statuses. Each row still shows its exact status. */
const FILTERS: { key: string; label: string; has: Status[] }[] = [
  { key: "", label: "Everyone", has: ["new", "contacted", "booked", "done", "lost"] },
  { key: "open", label: "Still deciding", has: ["new", "contacted"] },
  { key: "booked", label: "Booked", has: ["booked", "done"] },
  { key: "lost", label: "Didn't book", has: ["lost"] },
  { key: "hidden", label: "Spam", has: ["hidden"] },
];

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function CustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  await requireUser();
  const sp = await searchParams;
  const q = one(sp.q).trim().slice(0, 100);
  const filter = FILTERS.find((f) => f.key === one(sp.show)) ?? FILTERS[0];
  const limit = Math.max(PAGE, Math.min(5000, Number.parseInt(one(sp.count), 10) || PAGE));

  const all = await listLeads();
  const current = withoutOldNew(all);
  const within = (f: (typeof FILTERS)[number]) => onePerPerson(current.filter((l) => f.has.includes(l.status)));
  const digits = q.replace(/\D/g, "");
  const needle = q.toLowerCase();
  // A search looks through everyone, whatever button was on.
  const found = q
    ? onePerPerson(all.filter(
        (l) =>
          [l.name, l.email, l.wants].some((v) => v.toLowerCase().includes(needle)) ||
          (digits.length >= 3 && !/[a-z]/i.test(q) && l.phone.replace(/\D/g, "").includes(digits)),
      ))
    : within(filter);

  const more = new URLSearchParams({ ...(q ? { q } : filter.key ? { show: filter.key } : {}), count: String(limit + PAGE) });
  // Spam stays out of the way, and only gets a button when there is some.
  const filters = FILTERS.map((f) => ({ ...f, n: within(f).length })).filter((f) => f.key !== "hidden" || f.n > 0);

  return (
    <>
      <PageTitle sub="Click a person to open them. Newest first.">Customers</PageTitle>

      <form action="/admin/customers" role="search" className="mb-5">
        <label htmlFor="q" className="sr-only">
          Find someone by name, phone or email
        </label>
        <div className="flex gap-2">
          <input key={q} id="q" name="q" type="search" defaultValue={q} autoComplete="off" placeholder="Name, phone or email" className={`${field} min-w-0 flex-1`} />
          <button type="submit" className={btnMain}>
            Find
          </button>
        </div>
      </form>

      {q ? (
        <p className="mb-4 text-lg">
          {found.length === 0 ? "Nothing" : found.length === 1 ? "1 person" : `${found.length} people`} found for “{q}”.{" "}
          <Link href="/admin/customers" className={linkText}>
            Show everyone
          </Link>
        </p>
      ) : (
        <nav aria-label="Show only" className="mb-5">
          <ul className="flex flex-wrap gap-2">
            {filters.map((f) => (
              <li key={f.label}>
                <Link
                  href={f.key ? `/admin/customers?show=${f.key}` : "/admin/customers"}
                  aria-current={f.key === filter.key ? "true" : undefined}
                  className={`flex min-h-11 items-center gap-2 border-2 px-3 font-bold ${
                    f.key === filter.key ? "border-ink bg-ink text-white" : "border-ink-200 bg-white hover:border-ink"
                  }`}
                >
                  {f.label} <span className="font-medium">{f.n}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {found.length > 0 ? (
        <LeadList>
          {found.slice(0, limit).map((l) => (
            <LeadRow key={l.kind + l.id} lead={l} />
          ))}
        </LeadList>
      ) : (
        <Card>
          <p className="text-lg">
            {q
              ? "Try just their first name, or the last 4 digits of their phone number."
              : filter.key
                ? `Nobody is under "${filter.label}" right now.`
                : "No one has filled out a form yet. They'll show up here when they do."}
          </p>
        </Card>
      )}

      {found.length > limit && (
        <Link href={`/admin/customers?${more}`} scroll={false} className={`${btnPlain} mt-5 w-full`}>
          Show more ({found.length - limit} left)
        </Link>
      )}
    </>
  );
}
