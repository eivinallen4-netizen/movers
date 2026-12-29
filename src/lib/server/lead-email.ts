import type { Kind } from "@/lib/crm";
import { EMAIL, formatPhone, normalizePhone } from "@/lib/quote";
import { db, dbEnabled } from "@/lib/server/db";

/*
 * Emails the office about each new lead, through Resend (https://resend.com/docs/api-reference/emails).
 * Who gets them is typed into the CRM (/admin/settings), not set on the server.
 *
 * Env: RESEND_API_KEY: a sending key for the domain in FROM. Without it nothing is sent.
 *      RESEND_BASE_URL: only for tests, to catch the emails instead of sending them.
 */

const FROM = "Movers and Junk Removal website <website@moversandjunkremoval.net>";
const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.moversandjunkremoval.net").replace(/\/+$/, "");
const SETTING = "lead_emails";
const MAX_LEAD_EMAILS = 5;

export const emailEnabled = () => Boolean(process.env.RESEND_API_KEY);

/** Splits what was typed into addresses. An error says which one is wrong. */
export function parseEmails(typed: string): { emails: string[] } | { error: string } {
  const emails = [...new Set(typed.toLowerCase().split(/[\s,;]+/).filter(Boolean))];
  const bad = emails.find((e) => !EMAIL.test(e) || e.length > 254);
  if (bad) return { error: `"${bad.slice(0, 80)}" doesn't look like an email. Check it and try again.` };
  if (emails.length > MAX_LEAD_EMAILS) return { error: `Use ${MAX_LEAD_EMAILS} emails or fewer.` };
  return { emails };
}

export async function getLeadEmails(): Promise<string[]> {
  const c = await db();
  const r = (await c.execute({ sql: "SELECT value FROM crm_settings WHERE name = ?", args: [SETTING] })).rows[0];
  return r ? String(r.value).split(",").filter(Boolean) : [];
}

export async function setLeadEmails(emails: string[], by: string) {
  const c = await db();
  await c.execute({
    sql: `INSERT INTO crm_settings (name, value, updated_by) VALUES (?, ?, ?)
          ON CONFLICT(name) DO UPDATE SET value = excluded.value, updated_by = excluded.updated_by,
            updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`,
    args: [SETTING, emails.join(","), by],
  });
}

async function send(message: { to: string[]; subject: string; text: string; reply_to?: string }, idempotencyKey?: string) {
  const res = await fetch(`${process.env.RESEND_BASE_URL || "https://api.resend.com"}/emails`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "content-type": "application/json",
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
    body: JSON.stringify({ from: FROM, ...message }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text().catch(() => "")).slice(0, 300)}`);
}

export const sendTestEmail = (to: string[]) =>
  send({
    to,
    subject: "Test: new leads will come here",
    text: `This is a test from your CRM. When someone fills out a form on the website, you'll get an email here.\n\nYour call list: ${SITE}/admin\n`,
  });

export type LeadEmail = { kind: Kind; id: string | null; name: string; phone: string; email?: string; form: string; summary: string };

/** Never throws: the lead is already saved, so an email problem must not lose it. Run it inside `after()`. */
export async function sendLeadEmail(l: LeadEmail) {
  if (!emailEnabled() || !dbEnabled()) return;
  try {
    const to = await getLeadEmails();
    if (to.length === 0) return;
    const ten = normalizePhone(l.phone);
    const phone = ten ? formatPhone(ten) : l.phone;
    const name = l.name.replace(/\s+/g, " ").trim();
    const email = l.email?.trim();
    await send(
      {
        to,
        subject: `New lead: ${name}, ${phone}`,
        text: [
          `${name} filled out a form on the website.`,
          `Call: ${phone}${email ? `\nEmail: ${email}` : ""}\nForm: ${l.form}`,
          l.summary,
          l.id ? `Open them in the CRM:\n${SITE}/admin/customers/${l.kind}/${l.id}` : "This one could not be saved in the CRM, so keep this email.",
        ].join("\n\n"),
        ...(email ? { reply_to: email } : {}),
      },
      l.id ? `lead-${l.id}` : undefined,
    );
  } catch (err) {
    console.error("[lead-email] not sent", err);
  }
}
