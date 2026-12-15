import { OfferForm } from "./OfferForm";
import { RatingLine } from "./ui";
import { QUOTE_FORM } from "@/lib/offer";

/**
 * Dark panel on inner pages, sidebars and /quote, holding the site's one lead form (home size, then ZIP,
 * then name and phone, then photos). Takes every home size.
 */
export function QuoteCard({
  heading = "Get your free quote",
  sub = "Tap your home size, tell us how to reach you, and a real person calls within 15 minutes.",
}: {
  heading?: string;
  sub?: string;
}) {
  return (
    <div className="border border-ink bg-ink p-5 text-white offset-sky-sm sm:p-7">
      <p className="text-2xl font-bold leading-tight">{heading}</p>
      <p className="mt-2 text-sm leading-6 text-white/80">{sub}</p>
      <div className="mt-6 border-t border-white/15 pt-6">
        <OfferForm offer={QUOTE_FORM} title="Your free quote" button="Get my free quote" />
      </div>
      <RatingLine tone="dark" className="mt-5 border-t border-white/15 pt-4" />
    </div>
  );
}
