"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { KINDS, NOTE_MAX, OUTCOMES, STATUS_LABEL, dayLabel, isOutcome, isStatus, vegasDay, type Kind, type Status } from "@/lib/crm";
import { todayLists } from "@/lib/crm-today";
import { EMAIL } from "@/lib/quote";
import { addNote, getStanding, listLeads, setStanding } from "@/lib/server/crm";
import { addPerson, choosePassword, removePerson, requireOwner, requireUser, resetLink, signIn, signOut } from "@/lib/server/crm-auth";
import { emailEnabled, getLeadEmails, parseEmails, sendTestEmail, setLeadEmails } from "@/lib/server/lead-email";

/* Every button in the office CRM. Anyone can POST to these, so each one checks the login itself. */

const text = (f: FormData, k: string) => {
  const v = f.get(k);
  return typeof v === "string" ? v.trim() : "";
};

export type FormState = { error?: string; email?: string } | null;

export async function signInAction(_: FormState, f: FormData): Promise<FormState> {
  const password = f.get("password");
  const error = await signIn(text(f, "email"), typeof password === "string" ? password : "");
  if (error) return { error, email: text(f, "email") };
  redirect("/admin");
}

export async function signOutAction() {
  await signOut();
  redirect("/admin/login");
}

export async function choosePasswordAction(_: FormState, f: FormData): Promise<FormState> {
  const password = f.get("password");
  const error = await choosePassword(text(f, "token"), typeof password === "string" ? password : "");
  if (error) return { error };
  redirect("/admin");
}

/* ---------- one customer ---------- */

export type Undo = { status: Status; followUpOn: string | null };
export type SaveState = { message: string; error?: boolean; undo?: Undo; next?: { href: string; name: string }; at: number } | null;

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const isDay = (v: string) => DAY.test(v) && !Number.isNaN(Date.parse(v));

const failed = (message: string): SaveState => ({ message, error: true, at: Date.now() });
const GONE = "We couldn't find that customer. Go back to the list and try again.";

function which(f: FormData): { kind: Kind; id: string } | null {
  const kind = text(f, "kind") as Kind;
  const id = text(f, "id");
  return KINDS.includes(kind) && id && id.length <= 64 ? { kind, id } : null;
}

/** "What happened?" answers, the call-back day, and Undo. The pressed button's name says which. */
export async function updateLeadAction(_: SaveState, f: FormData): Promise<SaveState> {
  const user = await requireUser();
  const lead = which(f);
  const before = lead && (await getStanding(lead.kind, lead.id));
  if (!lead || !before) return failed(GONE);

  let to: Undo;
  let line: string;
  let message: string;
  let undo: Undo | undefined = before;

  const outcome = text(f, "outcome");
  const callBack = text(f, "callBack");
  if (isOutcome(outcome)) {
    const o = OUTCOMES[outcome];
    to = { status: o.status, followUpOn: o.callBackIn === null ? null : vegasDay(o.callBackIn) };
    line = o.label;
    message = to.followUpOn === vegasDay()
      ? "Saved. They're on your call list now."
      : to.followUpOn
      ? `Saved. They'll be back on your call list ${dayLabel(to.followUpOn)}.`
      : `Saved. Marked as "${STATUS_LABEL[to.status]}".`;
  } else if (f.has("undo")) {
    const status = text(f, "undoStatus");
    const day = text(f, "undoDay");
    if (!isStatus(status) || (day && !isDay(day))) return failed("That couldn't be undone. Pick the right answer instead.");
    to = { status, followUpOn: day || null };
    line = `Undid the last change. Back to "${STATUS_LABEL[status]}"`;
    message = "Undone. Everything is back how it was.";
    undo = undefined;
  } else if (callBack === "none") {
    to = { ...before, followUpOn: null };
    line = "Removed the call-back day";
    message = "Saved. No call-back day.";
  } else {
    const day = callBack === "pick" ? text(f, "day") : callBack;
    if (!isDay(day)) return failed("Pick a day first.");
    if (day < vegasDay()) return failed("That day has already passed. Pick today or later.");
    // Asking to call someone back means they're still in play.
    to = { status: before.status === "booked" ? "booked" : "contacted", followUpOn: day };
    line = `Call back ${new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" })}`;
    message = `Saved. They'll be back on your call list ${dayLabel(day)}.`;
  }

  await setStanding(lead.kind, lead.id, user.name, to, line);
  const all = await listLeads();
  const phone = all.find((l) => l.kind === lead.kind && l.id === lead.id)?.phone;
  const next = todayLists(all).queue.find((l) => l.phone !== phone);
  revalidatePath("/admin", "layout");
  return { message, undo, next: next && { href: `/admin/customers/${next.kind}/${next.id}`, name: next.name }, at: Date.now() };
}

export async function addNoteAction(_: SaveState, f: FormData): Promise<SaveState> {
  const user = await requireUser();
  const lead = which(f);
  const body = text(f, "note");
  if (!body) return failed("Type your note first.");
  if (body.length > NOTE_MAX) return failed(`Keep it under ${NOTE_MAX} characters.`);
  if (!lead || !(await addNote(lead.kind, lead.id, user.name, body))) return failed(GONE);
  revalidatePath("/admin", "layout");
  return { message: "Note saved.", at: Date.now() };
}

/* ---------- team ---------- */

export type TeamState = { error?: string; link?: string; name?: string } | null;

async function fullLink(path: string) {
  const h = await headers();
  const host = h.get("host") ?? "";
  const proto = h.get("x-forwarded-proto")?.split(",")[0] ?? (/^localhost(:|$)/.test(host) ? "http" : "https");
  return `${proto}://${host}${path}`;
}

export async function addPersonAction(_: TeamState, f: FormData): Promise<TeamState> {
  await requireOwner();
  const name = text(f, "name");
  const email = text(f, "email").toLowerCase();
  if (!name || name.length > 80) return { error: "Type their name." };
  if (!EMAIL.test(email) || email.length > 254) return { error: "That email doesn't look right. Check it and try again." };
  const path = await addPerson(name, email);
  if (!path) return { error: "Someone with that email already has a login." };
  revalidatePath("/admin/team");
  return { link: await fullLink(path), name };
}

export async function resetLinkAction(_: TeamState, f: FormData): Promise<TeamState> {
  await requireOwner();
  const path = await resetLink(text(f, "id"));
  return path ? { link: await fullLink(path), name: text(f, "name") } : { error: "That person no longer has a login." };
}

export async function removePersonAction(f: FormData) {
  const me = await requireOwner();
  const id = text(f, "id");
  if (id && id !== me.id) await removePerson(id);
  revalidatePath("/admin/team");
}

/* ---------- which email gets new leads ---------- */

export type LeadEmailState = { message: string; error?: boolean; typed?: string; at: number } | null;

export async function leadEmailAction(_: LeadEmailState, f: FormData): Promise<LeadEmailState> {
  const me = await requireOwner();
  const typed = text(f, "emails").slice(0, 2000);
  const say = (message: string, error = false): LeadEmailState => ({ message, error, typed: error ? typed : undefined, at: Date.now() });

  if (f.has("test")) {
    const to = await getLeadEmails();
    if (to.length === 0) return say("Save an email first.", true);
    if (!emailEnabled()) return say("Email isn't connected to this website yet, so the test can't go out.", true);
    try {
      await sendTestEmail(to);
      return say(`Test sent to ${to.join(" and ")}. If it isn't there in a minute, check spam.`);
    } catch (err) {
      console.error("[lead-email] test not sent", err);
      return say("The test didn't go out. Please try again in a minute.", true);
    }
  }

  const parsed = parseEmails(typed);
  if ("error" in parsed) return say(parsed.error, true);
  await setLeadEmails(parsed.emails, me.name);
  revalidatePath("/admin/settings");
  return say(parsed.emails.length ? `Saved. New leads will be emailed to ${parsed.emails.join(" and ")}.` : "Saved. No emails will be sent. New leads still show up on your call list.");
}
