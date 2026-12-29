import { after } from "next/server";
import { validateLead, type LeadPayload } from "@/lib/lead";
import { dbEnabled, saveLead } from "@/lib/server/db";
import { pushLead } from "@/lib/server/handoff";
import { housecallEnabled, leadNotes, sendLead } from "@/lib/server/housecall";
import { sendKlaviyoLead } from "@/lib/server/klaviyo";
import { sendLeadEmail } from "@/lib/server/lead-email";
import { clientIp, rateLimit, tooMany } from "@/lib/server/rate-limit";

export async function POST(req: Request) {
  if (!rateLimit(`lead:${clientIp(req)}`, 5, 10 * 60_000)) return tooMany();

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const errors = validateLead(body);
  if (Object.keys(errors).length > 0) {
    return Response.json({ error: "Please fix the highlighted fields.", errors }, { status: 422 });
  }
  const l = body as LeadPayload;

  // Honeypot filled in → almost certainly a bot. Pretend it worked so it doesn't retry.
  if (typeof l.company === "string" && l.company.trim()) return Response.json({ ok: true });

  if (!dbEnabled() && !housecallEnabled()) {
    if (process.env.NODE_ENV !== "production") {
      console.info(`[leads] Turso and HouseCall Pro not set. Lead that would have been sent:\n${l.firstName} ${l.lastName}\n${leadNotes(l)}`);
      return Response.json({ ok: true, dryRun: true });
    }
    console.error("[leads] Neither TURSO_* nor HOUSECALL_PRO_API_KEY is set; lead dropped.");
    return Response.json({ error: "We couldn't send your request. Please call us instead." }, { status: 503 });
  }

  // The lead got through: text the office once the response has gone out. This form has no SMS notice,
  // so the customer isn't texted.
  const accepted = (id: string | null) => {
    after(() =>
      sendLeadEmail({ kind: "lead", id, name: `${l.firstName} ${l.lastName}`, phone: l.phone, email: l.email, form: "Short contact form", summary: leadNotes(l) }),
    );
    after(() =>
      sendKlaviyoLead({
        id,
        firstName: l.firstName,
        lastName: l.lastName,
        phone: l.phone,
        email: l.email,
        smsConsent: false,
        source: "Website lead (short form)",
        summary: leadNotes(l),
      }),
    );
    return Response.json({ ok: true });
  };

  // Same order as /api/quotes: save first so the lead is never lost, then hand off.
  let leadId: string | null = null;
  if (dbEnabled()) {
    try {
      leadId = await saveLead(l);
    } catch (err) {
      console.error("[leads] Turso save failed", err);
    }
  }

  if (housecallEnabled()) {
    if (leadId) {
      const id = leadId;
      after(() => pushLead(id, l));
      return accepted(id);
    }
    try {
      await sendLead(l);
      return accepted(null);
    } catch (err) {
      console.error(`[leads] HouseCall Pro failed and the lead isn't saved anywhere:\n${l.firstName} ${l.lastName}\n${leadNotes(l)}`, err);
    }
  }

  if (leadId) return accepted(leadId);
  return Response.json({ error: "We couldn't send your request. Please try again or call us." }, { status: 502 });
}
