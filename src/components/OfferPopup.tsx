"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Check } from "./icons";
import { WALKTHROUGH_PRICE_LINE } from "@/content/pricing";
import { MAIN_OFFER } from "@/lib/offer";

/** Set once the visitor closes the popup or taps through, so it shows once per browser session. */
const SEEN_KEY = "offer-popup-seen";
const DELAY_MS = 6000;
const OFFER_HREF = `/offers/${MAIN_OFFER}`;

/** Pages where the visitor is already in a form: the ad funnels and the quote wizard. */
const isQuiet = (path: string) => path.startsWith("/offers") || path.startsWith("/quote") || path.startsWith("/thank-you");

const POINTS = [
  "Free walk-through, no obligation",
  "A crew of 3, and before photos of your furniture, walls and floors",
  "Your price locked in writing before moving day",
];

/**
 * Site-wide popup for the main offer (walk-through, then one price in writing), mounted once in the root layout. Opens a few seconds into
 * the visit on any page outside the funnels, and stays closed for the rest of the session once dismissed.
 */
export function OfferPopup() {
  const pathname = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const [ready, setReady] = useState(false);
  const open = ready && !isQuiet(pathname);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        if (sessionStorage.getItem(SEEN_KEY)) return;
      } catch {
        // Storage blocked (private mode): show it anyway.
      }
      setReady(true);
    }, DELAY_MS);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    else if (!open && el.open) el.close();
  }, [open]);

  function dismiss() {
    try {
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      // Nothing to remember it with; it stays closed until the next full page load.
    }
    setReady(false);
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="offer-popup-title"
      // Esc and the close button both land here.
      onClose={dismiss}
      // A click on the dimmed area outside the card hits the dialog element itself.
      onClick={(e) => {
        if (e.target === e.currentTarget) dismiss();
      }}
      className="m-auto w-[min(100vw-2rem,460px)] max-w-none overflow-visible bg-transparent p-0 backdrop:bg-ink/75 print:hidden"
    >
      <div className="relative animate-[fade-in_250ms_ease-out] border-2 border-ink bg-white p-6 text-ink offset-sky-sm sm:p-8">
        <button
          type="button"
          aria-label="Close"
          onClick={dismiss}
          className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center text-2xl leading-none text-ink-600 transition hover:text-ink"
        >
          ×
        </button>
        <p className="pr-8 text-xs font-extrabold uppercase tracking-widest text-sky-700">See if you qualify</p>
        <h2 id="offer-popup-title" className="mt-2 text-[26px] font-bold leading-[1.12] sm:text-[32px]">
          One price in writing for your whole move
        </h2>
        <p className="mt-3 text-[15px] leading-6 text-ink-600">
          For 3-bedroom homes and bigger in Las Vegas. It starts with a free walk-through. {WALKTHROUGH_PRICE_LINE}
        </p>
        <ul className="mt-4 space-y-2.5">
          {POINTS.map((p) => (
            <li key={p} className="flex gap-2 text-[15px] font-semibold leading-snug">
              <Check className="mt-0.5 shrink-0" />
              {p}
            </li>
          ))}
        </ul>
        <Link
          href={OFFER_HREF}
          onClick={dismiss}
          className="mt-6 flex h-14 w-full items-center justify-center gap-2 bg-sky px-6 text-sm font-bold uppercase text-ink transition hover:bg-sky-600"
        >
          See if I qualify <ArrowUpRight />
        </Link>
        <button
          type="button"
          onClick={dismiss}
          className="mt-2 w-full py-2 text-sm font-semibold text-ink-600 underline underline-offset-4 transition hover:text-ink"
        >
          No thanks
        </button>
      </div>
    </dialog>
  );
}
