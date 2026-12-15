"use client";

import { useSyncExternalStore } from "react";
import { Check, Phone } from "@/components/icons";
import { PHONE, PHONE_HREF } from "@/content/site";
import { THANK_YOU_KEY, type ThankYou } from "@/lib/thank-you";

const read = (): string | null => {
  try {
    return sessionStorage.getItem(THANK_YOU_KEY);
  } catch {
    return null;
  }
};
const noop = () => () => {};

/** The heading, what happens next and the steps: reads what the form left in sessionStorage. */
export function ThankYouView() {
  // The server render (and a visit with nothing stored) gets the plain version.
  const raw = useSyncExternalStore(noop, read, () => null);
  let t: Partial<ThankYou> = {};
  try {
    t = raw ? (JSON.parse(raw) as ThankYou) : {};
  } catch {
    // Bad value: fall back to the plain version.
  }

  const steps = t.walkthrough
    ? [
        { title: "We call you within 15 minutes.", body: `From ${PHONE}. Keep your phone close so you don't miss us.` },
        { title: "We walk your home.", body: "A free walk-through at a time that works for you. We see every room, the garage and the stairs." },
        { title: "You get one price in writing.", body: "That's the price you pay. It doesn't go up on moving day." },
      ]
    : [
        { title: "We call you within 15 minutes.", body: `From ${PHONE}. Keep your phone close so you don't miss us.` },
        { title: "We go over your move.", body: "Your home, the big pieces, stairs and anything special. Questions welcome." },
        { title: "You get your price and pick a date.", body: "No hidden fees. Nothing gets added at the new house." },
      ];

  return (
    <>
      <span className="flex h-14 w-14 items-center justify-center bg-white">
        <Check width={28} height={28} />
      </span>
      <h1 className="mt-6 text-[32px] font-bold leading-[1.1] sm:text-5xl">
        Thank you{t.first ? `, ${t.first}` : ""}! You&apos;re all set.
      </h1>
      <p className="mt-4 max-w-[620px] text-lg font-medium leading-snug text-white/85">
        {t.message ?? "We'll call you within 15 minutes."}
      </p>
      <a
        href={PHONE_HREF}
        className="mt-7 inline-flex h-14 items-center gap-2 bg-white px-7 text-sm font-bold text-ink transition hover:bg-sky-100"
      >
        <Phone width={16} height={16} /> Can&apos;t wait? Call {PHONE}
      </a>

      <h2 className="mt-14 text-xs font-extrabold uppercase tracking-widest text-sky">What happens next</h2>
      <ol className="mt-5 grid gap-6 md:grid-cols-3 md:gap-8">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-sky text-base font-extrabold text-ink">{i + 1}</span>
            <span>
              <span className="block text-lg font-bold leading-snug">{s.title}</span>
              <span className="mt-1 block text-[15px] leading-6 text-white/80">{s.body}</span>
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}
