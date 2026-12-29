import { vegasDay } from "@/lib/crm";
import type { Lead } from "@/lib/server/crm";

/** One row per person: the first of their forms in the list (lists run newest first). */
export function onePerPerson(leads: Lead[]) {
  const seen = new Set<string>();
  return leads.filter((l) => !seen.has(l.phone) && seen.add(l.phone));
}

/**
 * Someone who sends several forms is new only by their newest one, so handling that one clears them.
 * This drops their older forms still marked new. Forms with any other status always stay.
 */
export function withoutOldNew(leads: Lead[]) {
  const newest = new Set(onePerPerson(leads.filter((l) => l.status !== "hidden")));
  return leads.filter((l) => l.status !== "new" || newest.has(l));
}

/** Still in play: worth a reminder. */
const open = (l: Lead) => l.status === "contacted" || l.status === "booked";

/**
 * Splits everyone (newest first, as listLeads returns them) into the call list page's lists.
 */
export function todayLists(leads: Lead[]) {
  const today = vegasDay();
  const forms = new Map<string, number>();
  for (const l of leads) if (l.status !== "hidden") forms.set(l.phone, (forms.get(l.phone) ?? 0) + 1);
  const byDay = (a: Lead, b: Lead) => (a.followUpOn! < b.followUpOn! ? -1 : 1);
  const planned = leads.filter((l) => open(l) && l.followUpOn !== null).sort(byDay);

  const fresh = withoutOldNew(leads).filter((l) => l.status === "new");
  const due = planned.filter((l) => l.followUpOn! <= today);
  return {
    /** Who to call, in order: new people first, then call-backs with the most overdue on top. */
    queue: onePerPerson([...fresh, ...due]),
    coming: planned.filter((l) => l.followUpOn! > today),
    sentSeveral: (l: Lead) => (forms.get(l.phone) ?? 0) > 1,
  };
}
