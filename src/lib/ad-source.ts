/*
 * Where a visitor came from, for the office and for Meta's attribution. Browser only.
 *
 * The ad click's URL params are saved for the tab's session on the first page they land on, so they
 * survive a click through to another page before the form is sent. Facebook and Instagram don't always
 * add `fbclid` to the link, so we also keep the referrer, whether the page is open inside the Facebook
 * or Instagram app, and the pixel's own click cookie (`_fbc`).
 */

import { AD_PARAM_MAX, URL_AD_PARAMS } from "@/lib/offer";

const KEY = "ad-source";

const cookie = (name: string) => document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]+)`))?.[1] ?? "";

function fromUrl() {
  const sp = new URLSearchParams(window.location.search);
  const ad: Record<string, string> = {};
  for (const k of URL_AD_PARAMS) {
    const v = sp.get(k);
    if (v) ad[k] = v.slice(0, AD_PARAM_MAX);
  }
  return ad;
}

/** Call once on the first page of a visit (<MetaPixelEvents> does). Later calls in the same tab do nothing. */
export function rememberAdSource() {
  try {
    if (sessionStorage.getItem(KEY)) return;
    const ad = fromUrl();
    try {
      const host = new URL(document.referrer).hostname;
      if (host && host !== window.location.hostname) ad.ref = host.slice(0, AD_PARAM_MAX);
    } catch {
      // No referrer.
    }
    sessionStorage.setItem(KEY, JSON.stringify(ad));
  } catch {
    // Storage blocked (private mode): the form still reads the URL when it's sent.
  }
}

/** Everything we know about the ad click, to send with a form. */
export function adSource(): Record<string, string> {
  let saved: Record<string, string> = {};
  try {
    saved = JSON.parse(sessionStorage.getItem(KEY) ?? "{}") as Record<string, string>;
  } catch {
    // Nothing saved.
  }
  const ad = { ...saved, ...fromUrl() };
  const ua = navigator.userAgent;
  if (/Instagram/i.test(ua)) ad.inapp = "instagram";
  else if (/FBAN|FBAV|FB_IAB/i.test(ua)) ad.inapp = "facebook";
  const fbc = cookie("_fbc");
  if (fbc) ad.fbc = fbc.slice(0, AD_PARAM_MAX);
  return ad;
}

/** The pixel's browser id cookie, so the server's copy of an event matches the browser's. */
export const pixelBrowserId = () => cookie("_fbp").slice(0, 200);
