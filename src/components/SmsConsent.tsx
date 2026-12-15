import Link from "next/link";
import { LEGAL_NAME } from "@/content/site";

/*
 * Texting wording for the site's lead form (<OfferForm>). There's no checkbox: sending the form agrees to
 * texts about that request only (quote follow-up, scheduling, reminders, arrival). It never signs anyone up
 * for promo texts (see smsMarketing in lib/server/klaviyo.ts).
 * Carrier reviewers (CTIA / A2P 10DLC) and Klaviyo check this wording against the live form, so keep it in
 * step with the "Text messages" sections of /terms and /privacy.
 */

/** The texting notice right above the form's button. */
export function SmsNotice({ button, tone = "light", className = "" }: { button: string; tone?: "light" | "dark"; className?: string }) {
  const dark = tone === "dark";
  const link = dark ? "underline hover:text-sky" : "font-semibold text-sky-700 underline";
  return (
    <p className={`text-xs leading-[1.125rem] ${dark ? "text-white/80" : "text-ink-600"} ${className}`}>
      By tapping &ldquo;{button}&rdquo;, I agree that {LEGAL_NAME} may call me and send automated text messages to the number
      provided about this request, including quote follow-ups, scheduling, reminders and arrival updates. No promotional texts.
      Msg frequency varies. Msg &amp; data rates may apply. Reply STOP to opt out, HELP for help. See our{" "}
      <Link href="/terms#sms" className={link}>
        SMS Terms
      </Link>{" "}
      and{" "}
      <Link href="/privacy#sms" className={link}>
        Privacy Policy
      </Link>
      .
    </p>
  );
}

/** Line under a form's submit button: sending the form accepts the terms and allows calls and emails about it. */
export function FormAgreement({ tone = "light", className = "" }: { tone?: "light" | "dark"; className?: string }) {
  const dark = tone === "dark";
  const link = dark ? "underline hover:text-sky" : "underline hover:text-sky-700";
  return (
    <p className={`text-[11px] leading-4 ${dark ? "text-white/70" : "text-ink-600"} ${className}`}>
      By sending this form you agree to our{" "}
      <Link href="/terms" className={link}>
        Terms
      </Link>{" "}
      and{" "}
      <Link href="/privacy" className={link}>
        Privacy Policy
      </Link>
      , and that we may call or email you about your request.
    </p>
  );
}
