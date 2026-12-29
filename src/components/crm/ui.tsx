import type { ReactNode } from "react";
import Link from "next/link";
import { STATUS_LABEL, dayLabel, vegasDay, type Status } from "@/lib/crm";
import type { Lead } from "@/lib/server/crm";

/* Building blocks for the office CRM. Big text, big buttons, plain words. Colors follow BRAND.md. */

export const btn =
  "inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 px-5 text-center font-bold transition-colors disabled:cursor-wait disabled:opacity-60";
export const btnMain = `${btn} bg-sky text-ink hover:bg-sky-600`;
export const btnPlain = `${btn} border-2 border-ink bg-white text-ink hover:bg-sky-100`;
export const field =
  "block min-h-12 w-full border-2 border-ink-600 bg-white px-3 py-2 text-base text-ink placeholder:text-ink-600 focus:border-ink focus:outline-none focus:ring-2 focus:ring-sky";
export const linkText = "font-bold text-sky-700 underline underline-offset-4 hover:text-ink";

export function PageTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <header className="mb-6">
      <h1 className="text-[28px] font-bold leading-tight sm:text-4xl">{children}</h1>
      {sub && <p className="mt-2 max-w-2xl text-lg leading-snug text-ink-600">{sub}</p>}
    </header>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-lg border border-ink-200 bg-white p-5 sm:p-6 ${className}`}>{children}</section>;
}

const TONE: Record<Status, string> = {
  new: "bg-sky text-ink",
  contacted: "bg-sky-100 text-ink",
  booked: "bg-ink text-white",
  done: "border border-ink bg-white text-ink",
  lost: "bg-ink-200 text-ink",
  hidden: "bg-ink-200 text-ink",
};

export function StatusTag({ status }: { status: Status }) {
  return <span className={`inline-block whitespace-nowrap px-2.5 py-1 text-sm font-bold ${TONE[status]}`}>{STATUS_LABEL[status]}</span>;
}

export const telHref = (phone: string) => `tel:+1${phone.replace(/\D/g, "").slice(-10)}`;

const VEGAS = "America/Los_Angeles";

/** "Today at 3:12 PM", "Yesterday at 9:00 AM" or "Dec 3 at 9:00 AM", Las Vegas time. */
export function when(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: VEGAS }).format(d);
  const time = d.toLocaleTimeString("en-US", { timeZone: VEGAS, hour: "numeric", minute: "2-digit" });
  const name =
    day === vegasDay()
      ? "Today"
      : day === vegasDay(-1)
        ? "Yesterday"
        : d.toLocaleDateString("en-US", {
            timeZone: VEGAS,
            month: "short",
            day: "numeric",
            year: day.slice(0, 4) === vegasDay().slice(0, 4) ? undefined : "numeric",
          });
  return `${name} at ${time}`;
}

export const leadHref = (l: Pick<Lead, "kind" | "id">) => `/admin/customers/${l.kind}/${l.id}`;

/** One person in a list. The whole row opens them, so it carries one action and no other buttons. */
export function LeadRow({ lead, reason, extra }: { lead: Lead; reason?: string; extra?: string }) {
  return (
    <li className="group relative flex items-center gap-4 border-b border-ink-200 px-4 py-4 last:border-b-0 hover:bg-sky-100 sm:px-6">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Link href={leadHref(lead)} className={`${linkText} break-words text-lg leading-tight after:absolute after:inset-0`}>
            {lead.name}
          </Link>
          <StatusTag status={lead.status} />
        </div>
        <p className="mt-1 leading-snug">{lead.wants}</p>
        <p className="mt-1 text-sm leading-snug text-ink-600">
          {reason ?? `Asked ${when(lead.createdAt).replace(/^(Today|Yesterday)/, (m) => m.toLowerCase())}`}
          {extra && `. ${extra}`}
        </p>
      </div>
      <span className="hidden shrink-0 tabular-nums md:block">{lead.phone}</span>
      {/* The name is the real link and covers the row. This only shows that the row opens. */}
      <span aria-hidden="true" className="flex min-h-11 shrink-0 items-center gap-1.5 border-2 border-ink bg-white px-3 font-bold group-hover:bg-sky sm:px-4">
        Open
        <Arrow />
      </span>
    </li>
  );
}

export function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-none stroke-current" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={back ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
    </svg>
  );
}

/** Things most people don't need, one tap away. */
export function Fold({ title, children, className = "" }: { title: ReactNode; children: ReactNode; className?: string }) {
  return (
    <details className={`group/fold ${className}`}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-bold [&::-webkit-details-marker]:hidden">
        <span className="transition-transform group-open/fold:rotate-90">
          <Arrow />
        </span>
        <span className="underline underline-offset-4">{title}</span>
      </summary>
      {children}
    </details>
  );
}

export function LeadList({ children }: { children: ReactNode }) {
  return <ul className="overflow-hidden rounded-lg border border-ink-200 bg-white">{children}</ul>;
}

export const callBackText = (day: string) => (day < vegasDay() ? `You planned to call ${dayLabel(day)}` : `Call back ${dayLabel(day)}`);

export function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 fill-current" aria-hidden="true">
      <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" />
    </svg>
  );
}
