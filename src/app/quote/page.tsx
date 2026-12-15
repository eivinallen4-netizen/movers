import Image from "next/image";
import Link from "next/link";
import logoWhite from "../../../public/logo white.png";
import { Phone } from "@/components/icons";
import { QuoteCard } from "@/components/QuoteCard";
import { RatingBadge } from "@/components/ui";
import { pageMeta } from "@/lib/seo";

// Canonical keeps old /quote?from=…&to=… links from being indexed as separate pages.
export const metadata = pageMeta({
  title: "Get Your Free Moving Quote | Movers and Junk Removal",
  description: "Tell us about your move and get an honest, upfront quote from a local Las Vegas crew.",
  path: "/quote",
});

export default function QuotePage() {
  return (
    <main className="min-h-screen bg-white">
      <header className="border-b border-white/10 bg-ink">
        <div className="mx-auto flex w-full max-w-[1164px] items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" aria-label="Back to home">
            <Image src={logoWhite} alt="Movers and Junk Removal" className="h-12 w-auto sm:h-[60px]" priority />
          </Link>
          <a
            href="tel:+17025278565"
            className="flex h-11 items-center gap-2 whitespace-nowrap bg-white px-4 text-sm font-bold text-ink hover:bg-sky-100"
          >
            <Phone width={16} height={16} /> <span className="hidden sm:inline">(702) 527-8565</span>
            <span className="sm:hidden">Call</span>
          </a>
        </div>
      </header>
      <div className="bg-ink pb-24 pt-8 text-white sm:pb-28 sm:pt-12">
        <div className="mx-auto w-full max-w-[1164px] px-4 sm:px-6">
          <p className="text-xs font-extrabold uppercase tracking-widest text-sky">Free quote · About 30 seconds</p>
          <h1 className="mt-2 text-3xl font-bold leading-tight sm:text-[40px]">
            Get your <span className="text-sky">upfront price</span>
          </h1>
          <p className="mt-3 max-w-[560px] text-base font-medium leading-snug text-white/85 sm:text-lg">
            Tap your home size and tell us how to reach you. A real person from our Las Vegas crew calls within 15 minutes.
            No hidden fees, no obligation.
          </p>
          <RatingBadge className="mt-6" />
        </div>
      </div>
      <div className="mx-auto -mt-16 w-full max-w-[560px] px-4 pb-16 sm:-mt-20 sm:px-6 sm:pb-24">
        <QuoteCard />
      </div>
    </main>
  );
}
