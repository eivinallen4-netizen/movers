import { cookies } from "next/headers";
import { after } from "next/server";
import { CLOCKED_OFFERS, OFFER_LABELS, sizeQualifies, splitName, validateOfferLead, type OfferLeadPayload } from "@/lib/offer";
import { HOLD_COOKIE, holdNote, parseHoldStart } from "@/lib/offer-clock";
import { dbEnabled, saveOfferLead } from "@/lib/server/db";
import { pushOfferLead } from "@/lib/server/handoff";
import { housecallEnabled, offerLeadNotes, sendOfferLead } from "@/lib/server/housecall";
import { sendKlaviyoLead } from "@/lib/server/klaviyo";
import { sendLeadEmail } from "@/lib/server/lead-email";
import { sendMetaLead } from "@/lib/server/meta-capi";
import { clientIp, rateLimit, tooMany } from "@/lib/server/rate-limit";

/* Short form on the /offers/* ad pages. Same flow as /api/leads: save first, then hand off. */

export async function POST(req: Request) {
  if (!rateLimit(`offer:${clientIp(req)}`, 5, 10 * 60_000)) return tooMany();

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  const errors = validateOfferLead(body);
  if (Object.keys(errors).length > 0) {
    return Response.json({ error: "Please fix the highlighted fields.", errors }, { status: 422 });
  }
  const l = { ...(body as OfferLeadPayload), holdNote: undefined } as OfferLeadPayload;
  // Where their offer hold stood, from our own cookie (see /api/offer-clock), never from the request body.
  if (CLOCKED_OFFERS.includes(l.offer)) {
    const now = Date.now();
    l.holdNote = holdNote(parseHoldStart((await cookies()).get(HOLD_COOKIE)?.value, now), now);
  }

  // Honeypot filled in → almost certainly a bot. Pretend it worked so it doesn't retry.
  if (typeof l.company === "string" && l.company.trim()) return Response.json({ ok: true, id: crypto.randomUUID() });

  if (!dbEnabled() && !housecallEnabled()) {
    if (process.env.NODE_ENV !== "production") {
      console.info(`[offer-leads] Turso and HouseCall Pro not set. Lead that would have been sent:\n${l.name}\n${offerLeadNotes(l)}`);
      return Response.json({ ok: true, id: crypto.randomUUID(), dryRun: true });
    }
    console.error("[offer-leads] Neither TURSO_* nor HOUSECALL_PRO_API_KEY is set; lead dropped.");
    return Response.json({ error: "We couldn't send your request. Please call us instead." }, { status: 503 });
  }

  // The lead got through: tell Meta from the server too, and start the follow-up texts, once the response has gone out.
  const accepted = (id: string | null) => {
    after(() => sendLeadEmail({ kind: "offer", id, name: l.name, phone: l.phone, email: l.email, form: OFFER_LABELS[l.offer], summary: offerLeadNotes(l) }));
    // A home smaller than a screened offer is for never reaches Meta, so the ads don't learn from it.
    if (sizeQualifies(l.offer, l.moveSize)) after(() => sendMetaLead(req, l));
    const { first, last } = splitName(l.name);
    after(() =>
      sendKlaviyoLead({
        id,
        firstName: first,
        lastName: last === "-" ? "" : last,
        phone: l.phone,
        email: l.email,
        smsConsent: l.smsConsent,
        // Sending the form agrees to texts about the request only, never promos.
        smsMarketing: false,
        source: OFFER_LABELS[l.offer],
        summary: offerLeadNotes(l),
        details: { move_size: l.moveSize || "", move_date: l.moveDate || "", zip: l.zip?.trim() || "" },
      }),
    );
    return Response.json({ ok: true, id });
  };

  let leadId: string | null = null;
  if (dbEnabled()) {
    try {
      leadId = await saveOfferLead(l);
    } catch (err) {
      console.error("[offer-leads] Turso save failed", err);
    }
  }

  if (housecallEnabled()) {
    if (leadId) {
      // These leads were promised a reply within 15 minutes, so it goes straight to the Job inbox.
      const id = leadId;
      after(() => pushOfferLead(id, l));
      return accepted(id);
    }
    try {
      await sendOfferLead(l);
      return accepted(null);
    } catch (err) {
      console.error(`[offer-leads] HouseCall Pro failed and the lead isn't saved anywhere:\n${l.name}\n${offerLeadNotes(l)}`, err);
    }
  }

  if (leadId) return accepted(leadId);
  return Response.json({ error: "We couldn't send your request. Please try again or call us." }, { status: 502 });
}
