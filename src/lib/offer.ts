/*
 * The site's one lead form (<OfferForm>): a one-tap move size, then the ZIP code, then name and phone,
 * then photos. Sending it is the texting consent. The main offer (MAIN_OFFER) only takes 3-bedroom
 * homes and bigger; the general quote form (QUOTE_FORM) takes every size.
 * Shared by <OfferForm> (browser checks) and /api/offer-leads (the real check). No server-only imports.
 */

import { EMAIL, LIMITS, normalizePhone, type Errors } from "@/lib/quote";

export const OFFER_SLUGS = ["move-out-special", "second-opinion", "flat-rate", "whole-home-move", "1499-flat-rate", "quote"] as const;
export type OfferSlug = (typeof OFFER_SLUGS)[number];

/** The offer on the home page hero, the site popup and the Meta ads: a free walk-through, then one price in writing. */
export const MAIN_OFFER = "whole-home-move" satisfies OfferSlug;

/**
 * Offers with no page any more (/offers/1499-flat-rate redirects to MAIN_OFFER in next.config.ts). The
 * slug stays valid so leads already saved under it still reach HouseCall Pro on a retry, and a tab opened
 * before the change can still send its form. Safe to delete, with its PHOTO_STEPS and PRICED_OFFERS
 * entries, once the retry job's 14-day window has passed.
 */
export const RETIRED_OFFERS: readonly OfferSlug[] = ["1499-flat-rate"];

export const OFFER_LABELS: Record<OfferSlug, string> = {
  "move-out-special": "$1,500 Move-Out Special",
  "second-opinion": "Free Second Opinion",
  "flat-rate": "Free Flat Rate Quote",
  "whole-home-move": "Walk-Through Flat Price (3+ bedrooms)",
  "1499-flat-rate": "Flat Rate Move Special (old photo offer)",
  quote: "Website Quote Form",
};

/**
 * The general quote form: /quote and the card on every inner page. Takes every home size, and has no
 * offer page of its own.
 */
export const QUOTE_FORM = "quote" satisfies OfferSlug;

/**
 * Offers that ask for photos after the form is sent: of the customer's current quote (second opinion)
 * or of their home (so we can lock in a flat rate). `max` is the most photos they can add.
 */
/** What customers can tag each home photo with, so the office knows what they're looking at. */
export const HOME_ROOMS = [
  "Living room",
  "Kitchen",
  "Bedroom",
  "Dining room",
  "Garage",
  "Office",
  "Bathroom",
  "Patio or yard",
  "Storage or closet",
  "Other",
] as const;

/**
 * `quote`: another mover's quote. `home`: home photos the flat rate is priced from.
 * `rooms`: optional home photos that only help us plan (no price is promised from them).
 */
export type PhotoKind = "quote" | "home" | "rooms";
export const PHOTO_STEPS: Partial<Record<OfferSlug, { kind: PhotoKind; max: number; labels?: readonly string[] }>> = {
  "move-out-special": { kind: "home", max: 10, labels: HOME_ROOMS },
  "second-opinion": { kind: "quote", max: 5 },
  "1499-flat-rate": { kind: "home", max: 10, labels: HOME_ROOMS },
  "whole-home-move": { kind: "rooms", max: 10, labels: HOME_ROOMS },
  quote: { kind: "rooms", max: 10, labels: HOME_ROOMS },
};

/** One photo from the photo step, with the room (or other label) the customer picked for it. */
export type OfferPhoto = { url: string; label: string };
export const PHOTO_LABEL_MAX = 40;
export const MAX_OFFER_PHOTOS = Math.max(...Object.values(PHOTO_STEPS).map((s) => s.max));

/** Offers with a per-visitor hold timer (see lib/offer-clock.ts). None right now. */
export const CLOCKED_OFFERS: readonly OfferSlug[] = [];

/**
 * Offers whose URL gains /confirmed once the form is sent (the photo step), so ad platforms can count
 * the lead by URL. Loading that URL directly sends the visitor back to the offer page.
 */
export const CONFIRMED_URL_OFFERS: readonly OfferSlug[] = [MAIN_OFFER];
export const CONFIRMED_SEGMENT = "confirmed";

/** Step 1 of the form: one easy tap before we ask for contact details. */
export const MOVE_SIZES = ["Studio or 1 bedroom", "2 bedrooms", "3 bedrooms", "4+ bedrooms"] as const;
export type MoveSize = (typeof MOVE_SIZES)[number];

/**
 * Offers meant for certain home sizes only. A smaller home still sends the same form, but it is never
 * reported to Meta (browser pixel, server event, /confirmed URL or thank-you page), so the ads only
 * learn from the homes the offer is for.
 */
export const SCREENED_OFFERS: Partial<Record<OfferSlug, { sizes: readonly MoveSize[] }>> = {
  "whole-home-move": { sizes: ["3 bedrooms", "4+ bedrooms"] },
};

/** False when the offer is screened and this size (or no size) isn't one it takes. */
export function sizeQualifies(offer: OfferSlug, size: string) {
  const screen = SCREENED_OFFERS[offer];
  return !screen || (screen.sizes as readonly string[]).includes(size);
}

/** A 5-digit US ZIP code. */
export const ZIP = /^\d{5}$/;

/** URL params worth keeping so the office can tell which ad a lead came from. */
export const URL_AD_PARAMS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "fbclid"] as const;
/**
 * Everything the form sends about the ad click (see lib/ad-source.ts): the URL params, plus the pixel's
 * click cookie (`fbc`), the referring site (`ref`) and the app the page is open in (`inapp`).
 */
export const AD_PARAMS = [...URL_AD_PARAMS, "fbc", "ref", "inapp"] as const;
/** Click ids run long (an fbclid is often 200+ characters) and are useless if cut short. */
export const AD_PARAM_MAX = 600;

export type OfferLeadPayload = {
  name: string;
  phone: string;
  /** No longer asked on the form; "" when not given. Kept for older clients and the database column. */
  email?: string;
  /** From step 1, or "" if missing. */
  moveSize: MoveSize | "";
  /** YYYY-MM-DD, or "" / missing. No longer asked; kept for older rows and the database column. */
  moveDate?: string;
  /** 5-digit ZIP of the home they're moving from, or "" / missing (tabs opened before it was asked). */
  zip?: string;
  smsConsent: boolean;
  offer: OfferSlug;
  /** Page the form was sent from. */
  page: string;
  /** Ad tracking params from the landing URL (see AD_PARAMS). */
  ad: Record<string, string>;
  /**
   * Lets the server send Meta its own copy of the Lead event (see lib/server/meta-capi.ts). `eventId` is
   * the id the browser pixel sends too, so Meta counts the pair once. Left out when the visitor opted out.
   */
  pixel?: { eventId?: string; fbp?: string };
  /** Honeypot: must stay empty. */
  company: string;
  /**
   * Where the visitor's offer hold stood when they sent the form, for the office. Set by the server
   * from its own cookie, never taken from the request body.
   */
  holdNote?: string;
};

const NAME_LIMIT = LIMITS.nameLength * 2;

export function validateOfferLead(input: unknown): Errors {
  const e: Errors = {};
  const q = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const str = (k: string) => (typeof q[k] === "string" ? (q[k] as string).trim() : "");

  const name = str("name");
  if (!name) e.name = "Enter your name.";
  else if (name.length > NAME_LIMIT) e.name = "That name is too long.";
  if (!normalizePhone(str("phone"))) e.phone = "Enter a 10-digit US phone number.";
  const email = str("email");
  if (email && (!EMAIL.test(email) || email.length > 254)) e.email = "Enter a valid email address.";
  // Checked against the list first: the offer is used as a lookup key below.
  const offer = OFFER_SLUGS.find((s) => s === q.offer);
  if (!offer) e.offer = "Unknown offer.";
  const size = str("moveSize");
  if (size && !(MOVE_SIZES as readonly string[]).includes(size)) e.moveSize = "Pick a move size.";
  const date = str("moveDate");
  if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)))) e.moveDate = "Pick a valid date.";
  // Optional here: a tab opened before it was asked won't send it. The form requires it.
  const zip = str("zip");
  if (zip && !ZIP.test(zip)) e.zip = "Enter your 5-digit ZIP code.";
  if (typeof q.smsConsent !== "boolean") e.smsConsent = "Invalid consent value.";
  if (str("page").length > 200) e.page = "Invalid page.";
  const ad = q.ad;
  if (ad !== undefined) {
    const ok =
      ad !== null &&
      typeof ad === "object" &&
      Object.entries(ad).every(([k, v]) => (AD_PARAMS as readonly string[]).includes(k) && typeof v === "string" && v.length <= AD_PARAM_MAX);
    if (!ok) e.ad = "Invalid tracking data.";
  }
  return e;
}

/** Splits one "Name" field into the first/last pair the CRM wants. */
export function splitName(full: string) {
  const [first, ...rest] = full.trim().split(/\s+/);
  return { first, last: rest.join(" ") || "-" };
}
