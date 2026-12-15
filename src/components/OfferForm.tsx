"use client";

import { useEffect, useId, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Camera, Check, Lock, Phone } from "./icons";
import { FormAgreement, SmsNotice } from "./SmsConsent";
import { PHONE, PHONE_HREF } from "@/content/site";
import { uploadPhoto } from "@/lib/image";
import { adSource, pixelBrowserId } from "@/lib/ad-source";
import {
  CONFIRMED_SEGMENT,
  CONFIRMED_URL_OFFERS,
  MOVE_SIZES,
  PHOTO_STEPS,
  SCREENED_OFFERS,
  ZIP,
  sizeQualifies,
  type MoveSize,
  type OfferPhoto,
  type OfferSlug,
  type PhotoKind,
} from "@/lib/offer";
import { trackLead, trackQuoteStart } from "@/lib/pixel";
import { THANK_YOU_KEY, THANK_YOU_PATH, type ThankYou } from "@/lib/thank-you";
import { normalizePhone, type Errors } from "@/lib/quote";

/** Wording for the photo step after the form, by what we're asking for. */
const PHOTO_COPY: Record<
  PhotoKind,
  {
    title: string;
    body: string;
    /** Shown in a callout above the camera buttons. */
    warning?: { title: string; body: string };
    camera: string;
    library: string;
    label: string;
    needLabels: string;
    send: string;
    later: string;
    off: string;
    sent: string;
    notSent: string;
  }
> = {
  quote: {
    title: "Snap a photo of your quote",
    body: "A clear photo or screenshot of every page lets us check it before we call. We'll still call within 15 minutes.",
    camera: "Take a photo",
    library: "Upload",
    label: "",
    needLabels: "",
    send: "Send my quote",
    later: "I'll send it when you contact me",
    off: "Photo upload isn't available right now. No problem: send it to us when we contact you.",
    sent: "We have your quote. We'll look it over and call you within 15 minutes with what we find.",
    notSent: "We'll call you within 15 minutes. Have your quote handy and you can send it to us then.",
  },
  home: {
    title: "Photograph everything you're moving",
    body: "Take photos of every room and tell us which room each one is. This is how we lock in your flat price. We'll still call within 15 minutes.",
    warning: {
      title: "Miss something and the flat rate won't apply.",
      body: "If it's not in your photos, we can't give you an accurate quote. Include closets, the garage, the patio and any storage.",
    },
    camera: "Open camera",
    library: "Upload",
    label: "Which room?",
    needLabels: "Pick a room for each photo.",
    send: "Send my photos",
    later: "I'll text them when you contact me",
    off: "Photo upload isn't available right now. No problem: text them to us when we contact you.",
    sent: "We have your photos. We'll call you within 15 minutes to lock in your price in writing.",
    notSent:
      "We'll call you within 15 minutes. Keep your phone handy and text us photos of everything you're moving then. Anything missing from your photos isn't covered by the flat rate.",
  },
  // Optional photos that only help us plan: no price is promised from them.
  rooms: {
    title: "Send photos of what you're moving",
    body: "A photo of each room helps us plan your move. Include the garage, closets and patio. We'll still call within 15 minutes.",
    camera: "Open camera",
    library: "Upload",
    label: "Which room?",
    needLabels: "Pick a room for each photo.",
    send: "Send my photos",
    later: "I'll send them when you contact me",
    off: "Photo upload isn't available right now. No problem: send them to us when we contact you.",
    sent: "We have your photos. We'll call you within 15 minutes.",
    notSent: "We'll call you within 15 minutes. Keep your phone handy.",
  },
};

type Photo = { id: string; name: string; preview: string; label: string; url?: string; error?: string };
type Stage = "size" | "zip" | "form" | "photo" | "done";
type Contact = "zip" | "name" | "phone";

const inputCls = (invalid?: boolean) =>
  `h-12 w-full min-w-0 border bg-white px-3 pr-10 text-base text-ink outline-none focus:ring-2 focus:ring-sky sm:text-sm ${
    invalid ? "border-red-500 ring-1 ring-red-500" : "border-white"
  }`;

/** (702) 555-0134 as they type. A leading +1 is dropped. */
function formatPhoneInput(raw: string) {
  const d = raw.replace(/\D/g, "").replace(/^1/, "").slice(0, 10);
  if (d.length < 4) return d;
  if (d.length < 7) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

function contactError(k: Contact, v: string) {
  if (k === "zip") return ZIP.test(v) ? "" : "Enter your 5-digit ZIP code.";
  if (k === "name") return v.trim() ? "" : "Enter your name.";
  return normalizePhone(v) ? "" : "Enter a 10-digit US phone number.";
}

/**
 * The site's one lead form (the old $1,499 offer card), on the home page, every inner page, /quote and the
 * /offers/* ad pages. Step 1 is one tap (home size); step 2 is the ZIP code they're moving from; step 3 is
 * name and phone, with the texting notice above the button (sending the form is the consent: no checkbox).
 * Offers in PHOTO_STEPS then ask for photos, or let them send them later.
 * Offers in SCREENED_OFFERS are for bigger homes only: a smaller one still goes through the same form, but
 * nothing about it reaches Meta (no pixel events, no /confirmed URL, no server event), so the ads only
 * learn from the homes the offer is for.
 */
export function OfferForm({
  offer,
  title,
  button,
  sizePrompt = "How big is your move?",
  checklist,
}: {
  offer: OfferSlug;
  /** Heading on the form card. */
  title: string;
  button: string;
  /** Step-1 question above the move-size buttons. */
  sizePrompt?: string;
  /** Shown on the thank-you screen (the red-flags checklist on the second-opinion page). */
  checklist?: ReactNode;
}) {
  const router = useRouter();
  const photoStep = PHOTO_STEPS[offer];
  const screen = SCREENED_OFFERS[offer];
  const totalSteps = photoStep ? 4 : 3;
  const [d, setD] = useState({
    moveSize: "" as MoveSize | "",
    zip: "",
    name: "",
    phone: "",
    company: "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState<Partial<Record<Contact, boolean>>>({});
  const [status, setStatus] = useState<"idle" | "sending">("idle");
  const [submitError, setSubmitError] = useState("");
  const [stage, setStage] = useState<Stage>("size");
  const [leadId, setLeadId] = useState<string | null>(null);
  const [sentPhotos, setSentPhotos] = useState(false);
  const zipRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const picked = useRef(false);
  // InitiateCheckout is sent once, and only for a home size the offer takes.
  const started = useRef(false);
  // False for a home smaller than a screened offer takes: the form carries on, but Meta hears nothing.
  const fits = sizeQualifies(offer, d.moveSize);

  // Straight into the next field after each step (never on page load, which would pop the keyboard).
  useEffect(() => {
    if (!picked.current) return;
    if (stage === "zip") zipRef.current?.focus();
    else if (stage === "form") nameRef.current?.focus();
  }, [stage]);

  // Form sent: the address bar becomes /offers/<slug>/confirmed (query string kept). replaceState, so
  // Back leaves the page instead of landing on the old URL with the photo step still showing.
  const sent = stage === "photo" || stage === "done";
  useEffect(() => {
    if (!sent || !fits || !CONFIRMED_URL_OFFERS.includes(offer)) return;
    const { pathname, search } = window.location;
    // Only the offer pages have a /confirmed route; the home page keeps its URL.
    if (!pathname.startsWith("/offers/")) return;
    const base = pathname.replace(/\/+$/, "");
    if (base.endsWith(`/${CONFIRMED_SEGMENT}`)) return;
    window.history.replaceState(null, "", `${base}/${CONFIRMED_SEGMENT}${search}`);
  }, [sent, fits, offer]);

  const set = <K extends keyof typeof d>(k: K, v: (typeof d)[K]) => {
    setD((x) => ({ ...x, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: "" }));
  };

  // Check a field when they leave it, but don't scold an empty one they only tabbed through.
  const blur = (k: Contact) => {
    if (!d[k].trim()) return;
    setTouched((t) => ({ ...t, [k]: true }));
    setErrors((e) => ({ ...e, [k]: contactError(k, d[k]) }));
  };
  const valid = (k: Contact) => Boolean(touched[k]) && !contactError(k, d[k]);

  function pickSize(size: MoveSize) {
    set("moveSize", size);
    picked.current = true;
    if (sizeQualifies(offer, size) && !started.current) {
      trackQuoteStart({ content_name: offer, content_category: size });
      started.current = true;
    }
    setStage("zip");
  }

  function nextFromZip() {
    const err = contactError("zip", d.zip);
    setErrors((e) => ({ ...e, zip: err }));
    setTouched((t) => ({ ...t, zip: true }));
    if (!err) setStage("form");
  }

  async function submit() {
    const e: Errors = Object.fromEntries((["zip", "name", "phone"] as const).map((k) => [k, contactError(k, d[k])]));
    setErrors(e);
    setTouched({ zip: true, name: true, phone: true });
    if (e.zip) return setStage("zip");
    if (Object.values(e).some(Boolean)) return;

    setStatus("sending");
    setSubmitError("");
    // One id for this lead, sent by the browser pixel and by the server, so Meta counts it once.
    const eventId = crypto.randomUUID();
    const pixel = navigator.globalPrivacyControl || !fits ? undefined : { eventId, fbp: pixelBrowserId() };
    try {
      const res = await fetch("/api/offer-leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Sending the form is the texting consent: the notice sits right above the button.
        body: JSON.stringify({ ...d, smsConsent: true, offer, page: window.location.pathname, ad: adSource(), pixel }),
      });
      const data = (await res.json().catch(() => ({}))) as { id?: string | null; error?: string; errors?: Errors };
      if (!res.ok) {
        if (data.errors) setErrors(data.errors);
        if (data.errors?.zip) setStage("zip");
        setSubmitError(data.error ?? "Something went wrong. Please try again or call us.");
        setStatus("idle");
        return;
      }
      if (fits) trackLead({ content_name: offer, ...(d.moveSize ? { content_category: d.moveSize } : {}) }, eventId);
      setLeadId(data.id ?? null);
      if (photoStep && data.id) setStage("photo");
      else finish(false);
    } catch {
      setSubmitError("We couldn't reach the server. Check your connection, or call us.");
      setStatus("idle");
    }
  }

  if (stage === "photo" && leadId && photoStep) {
    return (
      <QuotePhotoStep
        leadId={leadId}
        kind={photoStep.kind}
        max={photoStep.max}
        step={totalSteps}
        labels={photoStep.labels}
        onDone={finish}
      />
    );
  }

  /** What the thank-you says, by offer and whether photos came in. */
  function thanksMessage(photos: boolean) {
    if (screen && fits)
      return "We'll call you within 15 minutes to book your free walk-through. After we see your home, you get one price in writing.";
    if (photoStep) return PHOTO_COPY[photoStep.kind][photos ? "sent" : "notSent"];
    return "We'll call you within 15 minutes to lock in your price and date.";
  }

  /**
   * Form (and photo step) finished. Leads the offer is for go to the thank-you page. A home smaller than a
   * screened offer is for stays here, so no page Meta can count is ever loaded for it; so does the
   * second-opinion page, whose free checklist sits under the thank-you.
   */
  function finish(photos: boolean) {
    setSentPhotos(photos);
    if (!fits || checklist) return setStage("done");
    const thanks: ThankYou = {
      first: d.name.trim().split(/\s+/)[0],
      message: thanksMessage(photos),
      walkthrough: Boolean(screen),
    };
    try {
      sessionStorage.setItem(THANK_YOU_KEY, JSON.stringify(thanks));
    } catch {
      // Storage blocked: the page still thanks them, just without their name.
    }
    router.push(THANK_YOU_PATH);
  }

  if (stage === "done") {
    return (
      <div role="status">
        <p className="flex items-center gap-2 text-2xl font-bold leading-tight">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white">
            <Check width={18} height={18} />
          </span>
          Got it, {d.name.trim().split(/\s+/)[0]}!
        </p>
        <p className="mt-3 text-base leading-7 text-white/85">
          {thanksMessage(sentPhotos)}
        </p>
        <a href={PHONE_HREF} className="mt-5 inline-flex h-12 items-center gap-2 bg-white px-6 text-sm font-bold text-ink transition hover:bg-sky-100">
          <Phone width={16} height={16} /> Can&apos;t wait? Call {PHONE}
        </a>
        {checklist}
      </div>
    );
  }

  const header = (
    <div>
      <StepProgress step={stage === "size" ? 1 : stage === "zip" ? 2 : 3} total={totalSteps} note="Takes about 30 seconds" />
      <h2 className="mt-4 text-[22px] font-bold leading-tight sm:mt-5 sm:text-[28px]">{title}</h2>
      {/* Phones skip this on step 1 so the size buttons fit on the first screen; it's back on step 2, next to the phone field. */}
      <p
        className={`mt-3 items-center gap-2 bg-sky px-3 py-2.5 text-[13px] font-bold text-ink sm:mt-4 sm:px-4 sm:py-3 sm:text-sm ${
          stage === "size" ? "hidden sm:flex" : "flex"
        }`}
      >
        <Phone width={18} height={18} className="shrink-0" /> We&apos;ll call you within 15 minutes.
      </p>
    </div>
  );

  if (stage === "size") {
    return (
      <div>
        {header}
        <fieldset className="mt-5 sm:mt-6">
          <legend className="text-lg font-bold">{sizePrompt}</legend>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {MOVE_SIZES.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={d.moveSize === s}
                onClick={() => pickSize(s)}
                className="flex min-h-16 items-center justify-between gap-2 border-2 border-white/25 bg-white/5 px-4 py-3 text-left text-sm font-bold leading-tight transition hover:border-sky hover:bg-white/10 aria-pressed:border-sky aria-pressed:bg-sky/15"
              >
                {s} <ArrowUpRight className="shrink-0 text-sky" />
              </button>
            ))}
          </div>
        </fieldset>
        <p className="mt-4 flex items-center justify-center gap-1.5 text-xs font-semibold text-white/70">
          <Lock className="shrink-0" /> Free, no obligation. A real person calls you within 15 minutes.
        </p>
      </div>
    );
  }

  const sizeLine = (
    <button type="button" onClick={() => setStage("size")} className="mt-4 text-sm text-white/75 transition hover:text-sky">
      Move size: <span className="font-bold text-white">{d.moveSize || "not picked"}</span>{" "}
      <span className="underline underline-offset-2">Change</span>
    </button>
  );

  if (stage === "zip") {
    return (
      <form
        noValidate
        onSubmit={(ev) => {
          ev.preventDefault();
          nextFromZip();
        }}
      >
        {header}
        {sizeLine}
        <div className="mt-4">
          <Field label="ZIP code you're moving from" error={errors.zip} valid={valid("zip")}>
            {(p) => (
              <input
                {...p}
                ref={zipRef}
                inputMode="numeric"
                autoComplete="postal-code"
                placeholder="89123"
                maxLength={5}
                value={d.zip}
                onChange={(ev) => set("zip", ev.target.value.replace(/\D/g, "").slice(0, 5))}
                onBlur={() => blur("zip")}
                className={inputCls(p["aria-invalid"])}
              />
            )}
          </Field>
        </div>
        <button
          type="submit"
          className="mt-5 flex h-14 w-full items-center justify-center gap-2 bg-sky px-6 text-sm font-bold uppercase text-ink transition hover:bg-sky-600"
        >
          Next <ArrowUpRight />
        </button>
        <p className="mt-3 flex items-center justify-center gap-1.5 text-xs font-semibold text-white/70">
          <Lock className="shrink-0" /> Free, no obligation. A real person calls you within 15 minutes.
        </p>
      </form>
    );
  }

  return (
    <form
      noValidate
      onSubmit={(ev) => {
        ev.preventDefault();
        if (status !== "sending") void submit();
      }}
    >
      {header}

      <button type="button" onClick={() => setStage("zip")} className="mt-4 text-sm text-white/75 transition hover:text-sky">
        {d.moveSize} · ZIP <span className="font-bold text-white">{d.zip}</span>{" "}
        <span className="underline underline-offset-2">Change</span>
      </button>

      {/* Honeypot: invisible to people, tempting to bots. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Company
          <input tabIndex={-1} autoComplete="off" value={d.company} onChange={(ev) => set("company", ev.target.value)} />
        </label>
      </div>

      <div className="mt-4 grid gap-4">
        <Field label="Name" error={errors.name} valid={valid("name")}>
          {(p) => (
            <input
              {...p}
              ref={nameRef}
              autoComplete="name"
              maxLength={120}
              value={d.name}
              onChange={(ev) => set("name", ev.target.value)}
              onBlur={() => blur("name")}
              className={inputCls(p["aria-invalid"])}
            />
          )}
        </Field>
        <Field label="Phone" error={errors.phone} valid={valid("phone")}>
          {(p) => (
            <input
              {...p}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="(702) 555-0134"
              maxLength={20}
              value={d.phone}
              onChange={(ev) => set("phone", formatPhoneInput(ev.target.value))}
              onBlur={() => blur("phone")}
              className={inputCls(p["aria-invalid"])}
            />
          )}
        </Field>
      </div>

      {submitError && (
        <p role="alert" className="mt-5 border-l-4 border-red-600 bg-red-50 px-3 py-2 text-sm font-bold text-red-700">
          {submitError}
        </p>
      )}

      <SmsNotice tone="dark" button={button} className="mt-5" />

      <button
        type="submit"
        disabled={status === "sending"}
        className="mt-4 flex h-14 w-full items-center justify-center gap-2 bg-sky px-6 text-sm font-bold uppercase text-ink transition hover:bg-sky-600 disabled:opacity-60"
      >
        {status === "sending" ? "Sending…" : (
          <>
            {button} <ArrowUpRight />
          </>
        )}
      </button>
      <p className="mt-3 flex items-center justify-center gap-1.5 text-xs font-semibold text-white/70">
        <Lock /> No spam. No obligation. We never sell your info.
      </p>
      <FormAgreement tone="dark" className="mt-2 text-center" />
    </form>
  );
}

/**
 * Mobile only: once the form has scrolled up out of view, a bar at the bottom of the screen jumps back to it
 * (or calls). Hidden again near the closing call-to-action (#claim-end) and after the form is sent.
 */
export function StickyClaimBar({
  button,
  target = "claim",
  end: endId = `${target}-end`,
}: {
  button: string;
  /** id of the element holding the form. */
  target?: string;
  /** id of the element that hides the bar again while it's on screen. */
  end?: string;
}) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const form = document.getElementById(target);
    if (!form) return;
    const end = document.getElementById(endId);
    let formAbove = false;
    let endVisible = false;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.target === form) formAbove = !e.isIntersecting && e.boundingClientRect.top < 0;
        else endVisible = e.isIntersecting;
      }
      setShow(formAbove && !endVisible && !form.querySelector('[role="status"]'));
    });
    io.observe(form);
    if (end) io.observe(end);
    return () => io.disconnect();
  }, [target, endId]);

  return (
    <div
      inert={!show}
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-white/15 bg-ink px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-transform duration-300 print:hidden lg:hidden ${
        show ? "translate-y-0" : "translate-y-full"
      }`}
    >
      <div className="flex gap-2">
        <a href={`#${target}`} className="flex h-12 min-w-0 flex-1 items-center justify-center gap-2 bg-sky px-3 text-[13px] font-bold uppercase text-ink">
          <span className="truncate">{button}</span> <ArrowUpRight className="shrink-0" />
        </a>
        <a href={PHONE_HREF} aria-label={`Call ${PHONE}`} className="flex h-12 w-12 shrink-0 items-center justify-center bg-white text-ink">
          <Phone />
        </a>
      </div>
    </div>
  );
}

/**
 * After the form: photos of their current quote or of their home, or "send them when you contact me".
 * "Open camera" goes straight to the phone's rear camera; "Upload" picks from the library. When the
 * offer has `labels` (rooms), each photo needs one so the office knows what it's looking at.
 */
function QuotePhotoStep({
  leadId,
  kind,
  max,
  step,
  labels,
  onDone,
}: {
  leadId: string;
  kind: PhotoKind;
  max: number;
  /** This step's number, which is also the last one. */
  step: number;
  labels?: readonly string[];
  onDone: (sentPhotos: boolean) => void;
}) {
  const copy = PHOTO_COPY[kind];
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [uploadsOff, setUploadsOff] = useState(false);
  const uploading = photos.some((p) => !p.url && !p.error);
  const ready = photos.filter((p) => p.url);
  const unlabelled = labels ? ready.filter((p) => !p.label).length : 0;
  const top = useRef<HTMLDivElement>(null);

  // This card is shorter than the contact form, so after sending they'd be left below its heading.
  // Checked a frame later, once the browser's scroll anchoring has settled after the form shrank.
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const el = top.current;
      if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  function addFiles(files: FileList | null) {
    if (!files) return;
    setError("");
    const room = max - photos.length;
    const picked = Array.from(files).slice(0, Math.max(0, room));
    for (const file of picked) {
      const id = crypto.randomUUID();
      setPhotos((xs) => [...xs, { id, name: file.name, preview: URL.createObjectURL(file), label: "" }]);
      uploadPhoto(file)
        .then((url) => setPhotos((xs) => xs.map((p) => (p.id === id ? { ...p, url } : p))))
        .catch((err: Error) => {
          if (/aren't set up/i.test(err.message)) setUploadsOff(true);
          setPhotos((xs) => xs.map((p) => (p.id === id ? { ...p, error: err.message } : p)));
        });
    }
  }

  const setLabel = (id: string, label: string) => setPhotos((xs) => xs.map((p) => (p.id === id ? { ...p, label } : p)));

  async function send(body: { photos: OfferPhoto[] } | { sendLater: true }) {
    setSending(true);
    setError("");
    try {
      const res = await fetch(`/api/offer-leads/${leadId}/quote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Something went wrong. Please try again.");
        setSending(false);
        return;
      }
      onDone("photos" in body);
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
      setSending(false);
    }
  }

  const pickerCls =
    "flex h-14 min-w-0 cursor-pointer items-center justify-center gap-2 px-3 text-sm font-bold uppercase transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-sky";
  const onPick = (ev: ChangeEvent<HTMLInputElement>) => {
    addFiles(ev.target.files);
    ev.target.value = "";
  };

  return (
    <div ref={top} className="scroll-mt-24">
      <StepProgress step={step} total={step} note="You're in! Last step" />
      <p className="mt-4 text-2xl font-bold leading-tight">{copy.title}</p>
      <p className="mt-2 text-sm leading-6 text-white/80">{copy.body}</p>
      {copy.warning && (
        <div className="mt-4 border-l-4 border-sky bg-sky/15 px-3 py-2.5">
          <p className="text-sm font-bold leading-snug">{copy.warning.title}</p>
          <p className="mt-1 text-[13px] leading-5 text-white/85">{copy.warning.body}</p>
        </div>
      )}

      {uploadsOff ? (
        <p className="mt-5 border-l-4 border-sky bg-white/10 px-3 py-2 text-sm">{copy.off}</p>
      ) : (
        <>
          {photos.length > 0 && (
            <ul className="mt-5 grid gap-2">
              {photos.map((p, n) => (
                <li key={p.id} className="flex items-center gap-3 border border-white/20 bg-white/5 p-2">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden bg-white/10">
                    {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                    <img src={p.preview} alt={p.label || `Photo ${n + 1}`} className="h-full w-full object-cover" />
                    {!p.url && !p.error && (
                      <span className="absolute inset-0 flex items-center justify-center bg-ink/70 text-[10px] font-bold uppercase">Uploading…</span>
                    )}
                    {p.error && (
                      <span className="absolute inset-0 flex items-center justify-center bg-red-700/85 p-1 text-center text-[10px] font-bold">Failed</span>
                    )}
                  </div>
                  {labels ? (
                    <label className="min-w-0 flex-1">
                      <span className="sr-only">
                        {copy.label} (photo {n + 1})
                      </span>
                      <select
                        value={p.label}
                        onChange={(ev) => setLabel(p.id, ev.target.value)}
                        className={`h-12 w-full min-w-0 border bg-white px-3 text-base font-semibold text-ink outline-none focus:ring-2 focus:ring-sky sm:text-sm ${
                          p.label ? "border-white" : "border-sky ring-1 ring-sky"
                        }`}
                      >
                        <option value="" disabled>
                          {copy.label}
                        </option>
                        {labels.map((l) => (
                          <option key={l} value={l}>
                            {l}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold">Page {n + 1}</span>
                  )}
                  <button
                    type="button"
                    aria-label={`Remove photo ${n + 1}`}
                    onClick={() => setPhotos((xs) => xs.filter((x) => x.id !== p.id))}
                    className="flex h-10 w-10 shrink-0 items-center justify-center text-xl font-bold text-white/70 transition hover:text-white"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
          {photos.some((p) => p.error) && (
            <p className="mt-2 text-xs font-bold text-red-300">{photos.find((p) => p.error)?.error}</p>
          )}
          {photos.length < max && (
            <div className="mt-4 grid grid-cols-[3fr_2fr] gap-2">
              <label className={`${pickerCls} bg-white text-ink hover:bg-sky-100`}>
                <Camera width={20} height={20} className="shrink-0" /> {copy.camera}
                {/* capture opens the rear camera directly on phones; desktops fall back to a file picker. */}
                <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={onPick} />
              </label>
              <label className={`${pickerCls} border-2 border-dashed border-white/40 hover:border-sky`}>
                {copy.library}
                <input type="file" accept="image/*" multiple className="sr-only" onChange={onPick} />
              </label>
            </div>
          )}
          {photos.length > 0 && photos.length < max && (
            <p className="mt-2 text-center text-xs text-white/60">
              {photos.length} of {max} photos
            </p>
          )}
          {unlabelled > 0 && <p className="mt-3 text-sm font-bold text-sky">{copy.needLabels}</p>}
          <button
            type="button"
            disabled={sending || uploading || ready.length === 0 || unlabelled > 0}
            onClick={() => void send({ photos: ready.map((p) => ({ url: p.url!, label: p.label })) })}
            className="mt-4 flex h-14 w-full items-center justify-center gap-2 bg-sky px-6 text-sm font-bold uppercase text-ink transition hover:bg-sky-600 disabled:opacity-50"
          >
            {sending ? "Sending…" : uploading ? "Uploading…" : (
              <>
                {copy.send} <ArrowUpRight />
              </>
            )}
          </button>
        </>
      )}

      {error && (
        <p role="alert" className="mt-4 border-l-4 border-red-600 bg-red-50 px-3 py-2 text-sm font-bold text-red-700">
          {error}
        </p>
      )}

      <button
        type="button"
        disabled={sending}
        onClick={() => void send({ sendLater: true })}
        className={
          uploadsOff
            ? "mt-5 flex h-14 w-full items-center justify-center bg-sky px-6 text-sm font-bold uppercase text-ink transition hover:bg-sky-600 disabled:opacity-50"
            : "mt-4 w-full py-2 text-sm font-bold text-white underline underline-offset-4 hover:text-sky disabled:opacity-50"
        }
      >
        {copy.later}
      </button>
    </div>
  );
}

/** "Step 2 of 3" plus a segmented bar, shared by every step of the form card. */
function StepProgress({ step, total, note }: { step: number; total: number; note: string }) {
  return (
    <>
      <div className="flex items-center justify-between gap-4 text-xs">
        <span className="font-extrabold uppercase tracking-widest text-sky">
          Step {step} of {total}
        </span>
        <span className="font-semibold text-white/70">{note}</span>
      </div>
      <div className="mt-2 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }} aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={`h-1.5 transition-colors ${i < step ? "bg-sky" : "bg-white/20"}`} />
        ))}
      </div>
    </>
  );
}

type FieldProps = { id: string; "aria-invalid": boolean; "aria-describedby"?: string };

function Field({
  label,
  error,
  valid,
  children,
}: {
  label: string;
  error?: string;
  /** Shows a check in the input once it's filled in correctly. */
  valid?: boolean;
  children: (p: FieldProps) => ReactNode;
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold text-white">
        {label}
      </label>
      <div className="relative">
        {children({ id, "aria-invalid": Boolean(error), "aria-describedby": error ? `${id}-err` : undefined })}
        {valid && !error && (
          <span aria-hidden className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
            <Check width={18} height={18} />
          </span>
        )}
      </div>
      {error && (
        <p id={`${id}-err`} className="mt-1.5 text-xs font-bold text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
