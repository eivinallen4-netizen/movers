import Link from "next/link";
import { FunnelShell } from "@/components/funnel";
import { ArrowUpRight } from "@/components/icons";
import { Container, MiniReview } from "@/components/ui";
import { shortReviews } from "@/content/reviews";
import { pageMeta } from "@/lib/seo";
import { ThankYouView } from "./ThankYouView";

/*
 * Where <OfferForm> sends a lead once it's in (photos sent or skipped). Only leads the offer is for get here,
 * so the page can be counted as a conversion by URL. Kept out of search and the sitemap.
 */
export const metadata = {
  ...pageMeta({
    title: "Thank You | Movers and Junk Removal",
    description: "Your request is in. A real person from our Las Vegas crew calls you within 15 minutes.",
    path: "/thank-you",
  }),
  robots: { index: false, follow: false },
};

export default function ThankYouPage() {
  return (
    <FunnelShell>
      <section className="bg-ink pb-14 pt-10 text-white sm:pb-20 sm:pt-16">
        <Container>
          <ThankYouView />
        </Container>
      </section>
      <section className="bg-sky-100 py-12 lg:py-16">
        <Container>
          <h2 className="text-2xl font-bold leading-tight text-ink sm:text-3xl">While you wait: what our customers say</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {shortReviews("moving", 3).map((r) => (
              <MiniReview key={r.who} r={r} link />
            ))}
          </div>
          <Link
            href="/"
            className="mt-8 inline-flex h-12 items-center gap-2 border-2 border-ink bg-white px-5 text-sm font-bold text-ink transition hover:bg-sky"
          >
            Back to the home page <ArrowUpRight />
          </Link>
        </Container>
      </section>
    </FunnelShell>
  );
}
