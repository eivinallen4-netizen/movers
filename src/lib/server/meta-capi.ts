import { SITE_URL } from "@/content/site";
import type { OfferLeadPayload } from "@/lib/offer";
import { META_PIXEL_ID } from "@/lib/pixel";
import { clientIp } from "@/lib/server/rate-limit";

/*
 * Meta Conversions API: the server's own copy of the Lead event for the /offers/* forms.
 *
 * Most ad clicks open in the Facebook or Instagram in-app browser, where the browser pixel is often
 * blocked or cut off, so a real lead from an ad never reaches Meta and the ad shows no result. The
 * server copy doesn't depend on the browser. It carries the same event id as the browser's Lead, so
 * when both arrive Meta counts one.
 *
 * It sends only what the pixel itself sends: the click id, the pixel's browser id, IP address, browser
 * and page address. No name or phone number.
 *
 * Env: META_CAPI_ACCESS_TOKEN: Events Manager → the dataset → Settings → Conversions API →
 *      "Generate access token". Without it nothing is sent.
 *      META_TEST_EVENT_CODE (optional): the code on the Test events tab, to watch events arrive there.
 *      Remove it when done, or the events only show up as tests.
 */

const GRAPH = "https://graph.facebook.com/v24.0";

export const metaCapiEnabled = () => Boolean(process.env.META_CAPI_ACCESS_TOKEN);

const FB_ID = /^fb\.\d\.\d+\.[\w.-]+$/;

/** Never throws: a lead is never lost or slowed down over ad tracking. Run it inside `after()`. */
export async function sendMetaLead(req: Request, l: OfferLeadPayload) {
  if (!metaCapiEnabled()) return;
  // Same opt-out as the browser pixel (Global Privacy Control), plus the form leaves `pixel` out for those visitors.
  if (req.headers.get("sec-gpc") === "1" || !l.pixel) return;

  const eventId = typeof l.pixel.eventId === "string" && /^[\w-]{8,64}$/.test(l.pixel.eventId) ? l.pixel.eventId : null;
  if (!eventId) return;
  const fbp = typeof l.pixel.fbp === "string" && FB_ID.test(l.pixel.fbp) ? l.pixel.fbp : undefined;
  // The pixel's click cookie, or built from the click id in the landing URL when the cookie was never set.
  const ad = l.ad ?? {};
  const fbc = ad.fbc && FB_ID.test(ad.fbc) ? ad.fbc : ad.fbclid ? `fb.1.${Date.now()}.${ad.fbclid}` : undefined;
  const ip = clientIp(req);
  const referer = req.headers.get("referer");

  try {
    const res = await fetch(`${GRAPH}/${META_PIXEL_ID}/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        access_token: process.env.META_CAPI_ACCESS_TOKEN,
        ...(process.env.META_TEST_EVENT_CODE ? { test_event_code: process.env.META_TEST_EVENT_CODE } : {}),
        data: [
          {
            event_name: "Lead",
            event_time: Math.floor(Date.now() / 1000),
            event_id: eventId,
            action_source: "website",
            event_source_url: referer?.startsWith(SITE_URL) ? referer : `${SITE_URL}${l.page || ""}`,
            user_data: {
              client_ip_address: ip === "local" ? undefined : ip,
              client_user_agent: req.headers.get("user-agent") ?? undefined,
              fbc,
              fbp,
            },
            // Same two fields the browser pixel sends with its Lead: the offer, and the home size.
            custom_data: { content_name: l.offer, ...(l.moveSize ? { content_category: l.moveSize } : {}) },
          },
        ],
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error(`[meta-capi] Lead rejected (${res.status}): ${(await res.text().catch(() => "")).slice(0, 300)}`);
  } catch (err) {
    console.error("[meta-capi] Lead not sent", err);
  }
}
