import { normalizePhone, formatPhone } from "@/lib/quote";

/*
 * Klaviyo: text follow-ups for new leads, and a text to the office for each one.
 *
 * Every form that gets through sends up to two events. The flows that do the texting live in Klaviyo:
 *
 * 1. "Requested Quote" on the customer's profile, when the customer agreed to texts about their request
 *    (smsConsent: on the site's lead form, sending it is that agreement). A Klaviyo flow triggered by this
 *    metric sends the follow-up texts ({{ first_name }} is on the profile). The profile gets SMS transactional
 *    consent (texts about their request), plus marketing consent only when they also agreed to promo texts
 *    (smsMarketing). With transactional consent only, Klaviyo sends a flow text only once that message is
 *    marked transactional in the flow editor and Klaviyo has approved it; until then it's treated as marketing
 *    and not sent to them.
 * 2. "New Website Lead" on the office profile (ALERT_PHONE), with everything the customer sent in
 *    the event properties. A Klaviyo flow triggered by this metric texts the office:
 *    {{ event.name }}, {{ event.phone }}, {{ event.source }}, {{ event.summary }}.
 *
 * Env: KLAVIYO_PRIVATE_API_KEY: Klaviyo → Settings → API keys → Create private key, with write
 *      access to Events, Profiles, Subscriptions and Lists. Without it nothing is sent.
 *      KLAVIYO_SMS_LIST_ID (optional): a list set to single opt-in. Without it Klaviyo uses the
 *      account default, which may text "reply YES to confirm" before anything else.
 *      KLAVIYO_ALERT_PHONE: who gets the new-lead text, in +1XXXXXXXXXX form. Without it the office
 *      text is skipped; customer follow-ups still go out.
 */

const API = "https://a.klaviyo.com/api";
const REVISION = "2026-10-15";
const ALERT_PHONE = process.env.KLAVIYO_ALERT_PHONE?.trim() || "";
/** Long enough for every field of a quote, short enough to stay one readable text. */
const SUMMARY_MAX = 1000;

export const klaviyoEnabled = () => Boolean(process.env.KLAVIYO_PRIVATE_API_KEY);

export type KlaviyoLead = {
  /** Our database id for the form, so a retry never texts twice. */
  id?: string | null;
  firstName: string;
  lastName?: string;
  phone: string;
  email?: string;
  /** The customer agreed to texts about their request (quote follow-up, scheduling, arrival). */
  smsConsent: boolean;
  /** They also agreed to promo texts, so the profile is subscribed to SMS marketing. Defaults to smsConsent. */
  smsMarketing?: boolean;
  /** Which form, in words the office knows: "Walk-Through Flat Price (3+ bedrooms)", "Website quote request". */
  source: string;
  /** Everything the customer sent, as the office reads it in HouseCall Pro. */
  summary: string;
  /** Extra facts for the customer's event (move size, move date), usable in the follow-up texts. */
  details?: Record<string, string>;
};

async function post(path: string, body: unknown) {
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Klaviyo-API-Key ${process.env.KLAVIYO_PRIVATE_API_KEY}`,
      revision: REVISION,
      accept: "application/vnd.api+json",
      "content-type": "application/vnd.api+json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`${path} ${res.status}: ${(await res.text().catch(() => "")).slice(0, 300)}`);
}

const event = (metric: string, profile: Record<string, string>, properties: Record<string, string>, uniqueId: string) =>
  post("/events", {
    data: {
      type: "event",
      attributes: {
        metric: { data: { type: "metric", attributes: { name: metric } } },
        profile: { data: { type: "profile", attributes: profile } },
        properties,
        unique_id: uniqueId,
      },
    },
  });

/**
 * Records the texts the customer agreed to on our form: always transactional (about their request), and
 * marketing too when `marketing` is set. Klaviyo won't text a profile without the matching consent.
 */
const subscribeToSms = (phone: string, email: string | undefined, source: string, marketing: boolean) =>
  post("/profile-subscription-bulk-create-jobs", {
    data: {
      type: "profile-subscription-bulk-create-job",
      attributes: {
        custom_source: `Website form: ${source}`.slice(0, 120),
        profiles: {
          data: [
            {
              type: "profile",
              attributes: {
                phone_number: phone,
                ...(email ? { email } : {}),
                subscriptions: {
                  sms: {
                    transactional: { consent: "SUBSCRIBED" },
                    ...(marketing ? { marketing: { consent: "SUBSCRIBED" } } : {}),
                  },
                },
              },
            },
          ],
        },
      },
      ...(process.env.KLAVIYO_SMS_LIST_ID
        ? { relationships: { list: { data: { type: "list", id: process.env.KLAVIYO_SMS_LIST_ID } } } }
        : {}),
    },
  });

/** Never throws: a lead is never lost or slowed down over follow-up texts. Run it inside `after()`. */
export async function sendKlaviyoLead(l: KlaviyoLead) {
  if (!klaviyoEnabled()) return;
  const ten = normalizePhone(l.phone);
  if (!ten) return;
  const phone = `+1${ten}`;
  const id = l.id || crypto.randomUUID();
  const first = l.firstName.trim();
  const last = l.lastName?.trim() ?? "";
  const email = l.email?.trim() || undefined;

  // The office first: it doesn't depend on the customer's profile.
  try {
    if (!ALERT_PHONE) throw new Error("KLAVIYO_ALERT_PHONE isn't set");
    await event(
      "New Website Lead",
      { phone_number: ALERT_PHONE },
      {
        name: [first, last].filter(Boolean).join(" "),
        phone: formatPhone(ten),
        email: email ?? "",
        source: l.source,
        summary: l.summary.length > SUMMARY_MAX ? `${l.summary.slice(0, SUMMARY_MAX)}…` : l.summary,
      },
      `alert-${id}`,
    );
  } catch (err) {
    console.error("[klaviyo] office alert not sent", err);
  }

  if (!l.smsConsent || phone === ALERT_PHONE) return;
  try {
    await subscribeToSms(phone, email, l.source, l.smsMarketing ?? l.smsConsent);
    // The subscription is processed in the background; give it a moment so the first text isn't skipped.
    await new Promise((r) => setTimeout(r, 4000));
    await event(
      "Requested Quote",
      { phone_number: phone, first_name: first, ...(last ? { last_name: last } : {}), ...(email ? { email } : {}) },
      { source: l.source, ...l.details },
      `quote-${id}`,
    );
  } catch (err) {
    console.error("[klaviyo] customer follow-up not started", err);
  }
}
