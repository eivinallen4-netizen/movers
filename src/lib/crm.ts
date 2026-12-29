/*
 * Words and rules for the office CRM (/admin), shared by the server and the browser.
 * Written for people who have never used a CRM: plain words, one question at a time.
 */

import { todayInVegas } from "@/lib/quote";

/** Which form a lead came from. Each is its own table (see TABLES in lib/server/crm.ts). */
export const KINDS = ["offer", "lead", "quote"] as const;
export type Kind = (typeof KINDS)[number];

export const STATUSES = ["new", "contacted", "booked", "done", "lost", "hidden"] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABEL: Record<Status, string> = {
  new: "New",
  contacted: "Following up",
  booked: "Booked",
  done: "Job done",
  lost: "Didn't book",
  hidden: "Spam or test",
};

export const isStatus = (v: unknown): v is Status => STATUSES.includes(v as Status);

/** A date `days` from today in Las Vegas, as YYYY-MM-DD. */
export function vegasDay(days = 0) {
  const d = new Date(`${todayInVegas()}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** "today", "tomorrow", "yesterday" or "Fri, Jan 2". */
export function dayLabel(day: string) {
  if (day === vegasDay()) return "today";
  if (day === vegasDay(1)) return "tomorrow";
  if (day === vegasDay(-1)) return "yesterday";
  const d = new Date(`${day}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return day;
  return d.toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" });
}

/** The answers to "What happened?" after a call. `callBackIn` is the days until they're back on the call list. */
export const OUTCOMES = {
  "no-answer": { label: "No answer", hint: "Call again tomorrow", status: "contacted", callBackIn: 1 },
  talked: { label: "We talked", hint: "Still deciding. Call back in 2 days", status: "contacted", callBackIn: 2 },
  booked: { label: "They booked!", hint: "The job is on the calendar", status: "booked", callBackIn: null },
  "not-interested": { label: "Not interested", hint: "Stop calling them", status: "lost", callBackIn: null },
  done: { label: "Job is done", hint: "The work is finished", status: "done", callBackIn: null },
  cancelled: { label: "They cancelled", hint: "The job is off", status: "lost", callBackIn: null },
  spam: { label: "Spam or a test", hint: "Hide it from the lists", status: "hidden", callBackIn: null },
  reopen: { label: "Bring them back", hint: "Put them on today's call list", status: "contacted", callBackIn: 0 },
} as const satisfies Record<string, { label: string; hint: string; status: Status; callBackIn: number | null }>;
export type Outcome = keyof typeof OUTCOMES;

export const isOutcome = (v: unknown): v is Outcome => typeof v === "string" && Object.hasOwn(OUTCOMES, v);

/** Which answers make sense for someone at this stage. */
export const OUTCOMES_FOR: Record<Status, Outcome[]> = {
  new: ["no-answer", "talked", "booked", "not-interested"],
  contacted: ["no-answer", "talked", "booked", "not-interested"],
  booked: ["done", "cancelled"],
  done: ["reopen"],
  lost: ["reopen"],
  hidden: ["reopen"],
};

export const NOTE_MAX = 2000;
