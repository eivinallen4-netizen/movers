import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, BoxMark, Check } from "@/components/icons";
import { Accordion, BeforeAfter, PhotoStrip, ReviewPager } from "@/components/interactive";
import { OfferForm, StickyClaimBar } from "@/components/OfferForm";
import { MediaFill, hasMedia } from "@/components/media-fill";
import { SiteShell } from "@/components/site";
import {
  Body,
  BrandButton,
  Container,
  FaqSection,
  Highlight,
  JsonLd,
  Lead,
  LearnMore,
  MiniReview,
  Photo,
  RatingBadge,
  RatingLine,
  ReviewCard,
  ReviewSourceLinks,
  ReviewStrip,
  Section,
  SectionTitle,
} from "@/components/ui";
import { BEFORE_AFTER } from "@/content/before-after";
import { HOME_SIZES, HOURLY_PER_MOVER, TRUCK_FEE, WALKTHROUGH_PRICE_LINE, moveRange } from "@/content/pricing";
import { findOffer } from "@/content/offers";
import { REVIEWS, shortReviews } from "@/content/reviews";
import { businessSchema } from "@/content/schema";
import { AREA_LINKS, INSTAGRAM, PHONE, PHONE_HREF } from "@/content/site";
import { media } from "@/lib/media";
import { MAIN_OFFER } from "@/lib/offer";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Las Vegas Movers & Junk Removal | Local Moving Company",
  description:
    "Local Las Vegas movers and junk removal. Your price upfront before we lift a thing, no hidden fees, same-day help. Call (702) 527-8565.",
  path: "/",
});

/*
 * NOTE: Copy follows the Movers and Junk Removal brand brief.
 * Reviews come from Yelp and Thumbtack (src/content/reviews.ts). Photos: see src/content/media.ts.
 */

export default function Home() {
  return (
    <SiteShell>
      <JsonLd data={businessSchema()} />
      <Hero />
      <RatingsBar />
      {/* Confirm we do what they need, answer the #1 worry (price), then prove it */}
      <Services />
      <HonestPricing />
      <ReviewStrip
        title="Don't just take our word for it"
        reviews={REVIEWS.filter((r) => r.text.length <= 200 && /pric/i.test(r.text)).slice(0, 3)}
      />
      <PackedToEmpty />
      <Reviews />
      <PressMarquee />
      {/* Second service + engagement */}
      <JunkRemoval />
      <SoundFamiliar />
      {/* Not ready to book yet? Give them a next step */}
      <CostCalculator />
      <ServiceArea />
      {/* Close: reliability + direct call CTA */}
      <OnTime />
      <About />
      {/* Long-tail content for researchers */}
      <HomeFaq />
      <FreeTools />
      <PhotoStrip items={([1, 2, 3, 4, 5, 6, 7, 8] as const).map((n) => media(`gallery-${n}`))} />
      <InstagramCta />
      {/* Phones: once the hero form scrolls away, a bar at the bottom jumps back to it or calls. */}
      <StickyClaimBar button="Book a Free Walk-Through" target="quote" end="site-footer" />
    </SiteShell>
  );
}

/* ================= Sections ================= */

function HeroArt() {
  // Original illustration: stacked sky-blue bins + cardboard boxes
  const bin = (x: number, y: number, w = 170) => (
    <g key={`${x}-${y}`}>
      <path d={`M${x} ${y}h${w}l-6 16H${x + 6}z`} fill="#7cc4ff" stroke="#0b72c6" strokeWidth="2" />
      <path d={`M${x + 6} ${y + 16}h${w - 12}l-8 58H${x + 14}z`} fill="#31a2fd" stroke="#0b72c6" strokeWidth="2" />
      <g transform={`translate(${x + w / 2 - 22} ${y + 26}) scale(.7)`} fill="none" stroke="#000" strokeWidth="4">
        <path d="M8 22 32 10l24 12-24 12z" />
        <path d="M8 22v26l24 12 24-12V22M32 34v26" />
      </g>
    </g>
  );
  const box = (x: number, y: number, w: number, h: number) => (
    <g key={`b${x}-${y}`}>
      <rect x={x} y={y} width={w} height={h} fill="#d2a679" stroke="#a87c51" strokeWidth="2" />
      <rect x={x} y={y + 8} width={w} height="10" fill="#31a2fd" />
      <g transform={`translate(${x + w / 2 - 20} ${y + h / 2 - 16}) scale(.6)`} fill="none" stroke="#000" strokeWidth="5">
        <path d="M8 22 32 10l24 12-24 12z" />
        <path d="M8 22v26l24 12 24-12V22M32 34v26" />
      </g>
    </g>
  );
  return (
    <svg viewBox="0 0 560 440" className="h-auto w-full max-w-[600px]" aria-hidden>
      <ellipse cx="290" cy="420" rx="250" ry="18" fill="#31a2fd" opacity=".18" />
      {box(40, 160, 130, 120)}
      {box(20, 280, 120, 130)}
      {box(400, 60, 100, 80)}
      {box(385, 140, 130, 270)}
      {bin(100, 250)}
      {bin(100, 330)}
      {bin(240, 100)}
      {bin(240, 180)}
      {bin(240, 260)}
      {bin(240, 340)}
    </svg>
  );
}

// The home hero uses the main offer's funnel form (same as its /offers/ page): 3-bedroom homes and bigger,
// a free walk-through, then one price in writing. Smaller homes are sent to /quote by the form.
const MAIN = findOffer(MAIN_OFFER)!;

function Hero() {
  // public/media/hero.* when it exists; until then a real crew photo, and the drawing only if there's neither.
  const hero = [media("hero"), media("gallery-1")].find(hasMedia);
  return (
    <section className="bg-ink pb-12 pt-5 sm:pt-10 lg:pb-20 lg:pt-12">
      <Container className="grid items-center gap-9 lg:grid-cols-[1.1fr_1fr] lg:gap-10">
        <div className="order-2 mx-auto w-full max-w-[640px] lg:order-1 lg:max-w-none">
          {hero ? (
            <div className="relative aspect-[4/3] overflow-hidden rounded-lg offset-sky lg:aspect-[8/7]">
              <MediaFill media={hero} sizes="(min-width: 1024px) 600px, 100vw" className="object-[50%_40%]" />
            </div>
          ) : (
            <HeroArt />
          )}
          <MiniReview r={shortReviews("same-day", 1)[0]} tone="dark" className="mx-auto mt-7 max-w-[460px] lg:mx-0 lg:mt-8" />
        </div>
        <div className="order-1 text-center lg:order-2 lg:text-left">
          {/* Phones get the one-line rating so the form starts higher on the first screen. */}
          <div className="mb-4 sm:hidden">
            <RatingLine tone="dark" className="justify-center" />
          </div>
          <div className="mb-6 hidden sm:flex sm:justify-center lg:justify-start">
            <RatingBadge />
          </div>
          {/* The H1 carries the search phrase; the big headline below is the brand line. */}
          <h1 className="text-[13px] font-bold uppercase tracking-wider text-sky sm:text-base">
            Las Vegas Movers &amp; Junk Removal
          </h1>
          <p className="mt-2 text-[34px] font-bold leading-[1.08] text-white sm:mt-3 sm:text-5xl lg:text-[56px]">
            Moving shouldn&apos;t be a headache
          </p>
          <p className="mx-auto mt-3 max-w-[520px] text-base font-medium leading-snug text-white/80 lg:mx-0 sm:mt-5 sm:text-lg">
            Moving a 3-bedroom home or bigger? We walk it first, then give you one price in writing.{" "}
            {WALKTHROUGH_PRICE_LINE}
          </p>
          <div
            id="quote"
            className="mx-auto mt-6 max-w-[560px] scroll-mt-4 text-left text-white lg:mx-0 sm:mt-8 sm:border sm:border-ink-800 sm:bg-ink-800 sm:p-8 sm:shadow-[8px_8px_0_0_var(--color-sky)]"
          >
            <OfferForm offer={MAIN.slug} title={MAIN.formTitle} button={MAIN.button} sizePrompt={MAIN.sizePrompt} funnel />
          </div>
        </div>
      </Container>
    </section>
  );
}

function RatingsBar() {
  const sites = [
    { name: "Upfront pricing", score: "Upfront", count: "No hidden fees", icon: "/icons/landing/upfront-pricing.svg" },
    { name: "On time", score: "On time", count: "We call when we're on the way", icon: "/icons/landing/on-time.svg" },
    { name: "Careful", score: "Careful", count: "Handled like it's our own", icon: "/icons/landing/careful.svg" },
    { name: "Same day", score: "Same day", count: "Last-minute moves & pickups", icon: "/icons/landing/same-day.svg" },
  ];
  return (
    <section className="border-b border-ink-200 bg-white py-7 lg:py-8">
      <Container className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
        <p className="shrink-0 text-center text-base font-bold leading-snug text-sky-700 lg:text-left">
          Local crew. Real people. <br className="hidden lg:block" />
          Real care.
        </p>
        <div className="grid grid-cols-2 gap-x-4 gap-y-5 md:grid-cols-4 lg:gap-x-10">
          {sites.map((s) => (
            <div key={s.name} className="flex items-start gap-3 sm:items-center" title={s.name}>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-sky-100 sm:h-14 sm:w-14">
                <Image src={s.icon} alt="" width={44} height={44} className="h-9 w-9 sm:h-11 sm:w-11" />
              </span>
              <span className="min-w-0">
                <span className="block text-[17px] font-bold leading-tight text-ink sm:text-xl sm:font-semibold sm:leading-none">{s.score}</span>
                <span className="mt-1 block text-xs leading-snug text-ink-600">{s.count}</span>
              </span>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}

function PressMarquee() {
  const quotes = [
    "Moving Shouldn't Be a Headache",
    "Handled With Care, Like It's Our Own",
    "Honest Pricing. No Surprises.",
    "On Time. Fast. Careful.",
    "Booked Last Minute? We've Got You.",
    "Junk Gone Today",
  ];
  const row = [...quotes, ...quotes];
  return (
    <div className="overflow-hidden bg-sky py-5">
      <div className="animate-marquee flex w-max items-center gap-12 whitespace-nowrap">
        {row.map((q, i) => (
          <span key={i} className="flex items-center gap-12 text-xl font-bold text-ink">
            {q}
            <BoxMark className="h-9 w-9 text-ink" />
          </span>
        ))}
      </div>
    </div>
  );
}

const SERVICES = [
  {
    icon: "/icons/landing/local-moving.svg",
    title: "Local Las Vegas moves",
    href: "/moving/local-moving",
    body: "Houses, apartments and condos anywhere in the valley. We show up on time, get right to work and finish the job, not leave it in your garage.",
  },
  {
    icon: "/icons/landing/same-day-moving.svg",
    title: "Same-day & last-minute moves",
    href: "/moving/same-day-moving",
    body: "Other movers canceled? Lease ending sooner than planned? Call us. We've saved plenty of moving days on short notice.",
  },
  {
    icon: "/icons/landing/apartment-condo-moving.svg",
    title: "Apartment & condo moves",
    href: "/moving/apartment-condo-moving",
    body: "Stairs, elevators and tight hallways don't slow us down. We protect the walls and floors on the way out and on the way in.",
  },
  {
    icon: "/icons/landing/moving-labor.svg",
    title: "Moving labor",
    href: "/moving/moving-labor",
    body: "Already have a truck? Our crew does the heavy lifting, loading and unloading so you and your family don't have to.",
  },
  {
    icon: "/icons/landing/furniture-wrapping-setup.svg",
    title: "Furniture wrapping & setup",
    href: "/moving/furniture-wrapping-setup",
    body: "Every piece is wrapped and protected. Beds and tables go back together and every box lands in the right room.",
  },
  {
    icon: "/icons/landing/move-junk-haul-away.svg",
    title: "Move + junk haul-away",
    href: "/moving/move-and-junk-haul-away",
    body: "Don't pay to move stuff you don't want. We move what you keep and haul away the rest in the same trip.",
  },
];

function ServiceGrid({ items }: { items: { icon: string; title: string; href: string; body: string }[] }) {
  return (
    // Phones: a tight row per service (icon left, text right). Wider screens: bordered cards. The whole card is the link.
    <ul className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
      {items.map((s) => (
        <li
          key={s.title}
          className="hover-offset group relative flex gap-4 rounded-lg border border-ink-200 bg-white p-4 sm:flex-col sm:gap-0 sm:p-6"
        >
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-sky-100 sm:h-[88px] sm:w-auto sm:items-end sm:justify-start sm:bg-transparent">
            <Image src={s.icon} alt="" width={140} height={100} className="h-9 w-auto sm:h-[84px]" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="flex items-start justify-between gap-2 text-lg font-bold leading-tight text-ink sm:mt-5 sm:text-[22px]">
              <Link href={s.href} className="after:absolute after:inset-0 group-hover:text-sky-700">
                {s.title}
              </Link>
              <ArrowUpRight className="mt-1 shrink-0 text-sky-700 sm:hidden" />
            </h3>
            <p className="mt-1.5 text-sm leading-6 text-ink sm:mt-3 sm:text-[15px] sm:leading-7">{s.body}</p>
            <span aria-hidden className="mt-4 hidden items-center gap-2 text-sm font-bold text-sky-700 sm:inline-flex">
              Learn More <ArrowUpRight />
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

function Services() {
  return (
    <Section>
      <Container>
        <SectionTitle sub="We carry the weight so you don't have to. On time, fast and careful, every time.">
          Las Vegas moving services, start to finish
        </SectionTitle>
        <div className="mt-8 sm:mt-12">
          <ServiceGrid items={SERVICES} />
        </div>
        <div className="mt-4 sm:mt-8">
          <LearnMore href="/moving" label="See all moving services" />
        </div>
      </Container>
    </Section>
  );
}

function HonestPricing() {
  return (
    <Section>
      <Container>
        <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-12">
          <SectionTitle>
            <Highlight>Honest pricing</Highlight>. No surprises on move day.
          </SectionTitle>
          <Photo
            media={media("pricing-photo")}
            label="Add public/media/pricing-photo.jpg"
            className="aspect-[16/10] lg:mr-4"
          >
            <TruckArt />
          </Photo>
        </div>
        <div className="mt-10 grid gap-8 lg:mt-12 lg:grid-cols-[1fr_2fr] lg:gap-10">
          <Lead>
            You&apos;ll know what you&apos;re paying before we lift a thing. No &ldquo;double the
            quote,&rdquo; no fees snuck in at the end. Competitive pricing, and more of your stuff
            moved for it.
          </Lead>
          <div>
            <h3 className="text-xl font-bold text-ink">What you get with every move</h3>
            <Accordion
              items={[
                {
                  title: "Your things handled like they're our own",
                  points: [
                    "Furniture wrapped in moving blankets before it leaves the room",
                    "TVs, mirrors and framed art protected and kept upright",
                    "Careful loading, so nothing shifts or breaks on the road",
                    "If anything ever goes wrong, we tell you. No hiding it.",
                  ],
                },
                {
                  title: "A crew that shows up and gets to work",
                  points: [
                    "We arrive on time and call you when we're on the way",
                    "No standing around or dragging out the clock on your dime",
                  ],
                },
                {
                  title: "The job finished, not half done",
                  points: [
                    "Every box goes to the right room, not dumped in the garage",
                    "Beds and tables put back together",
                    "You don't have to lift a finger",
                  ],
                },
                {
                  title: "Honest pricing with no hidden fees",
                  points: [
                    "Your price explained upfront, before we start",
                    "No surprise charges at the end",
                    "No pushy tip requests, no attitude",
                  ],
                },
              ]}
            />
          </div>
        </div>
      </Container>
    </Section>
  );
}

function TruckArt() {
  return (
    <svg viewBox="0 0 400 250" className="absolute inset-0 h-full w-full" aria-hidden>
      <rect x="40" y="60" width="230" height="130" rx="6" fill="#31a2fd" stroke="#fff" strokeWidth="3" />
      <path d="M270 100h60l40 45v45H270z" fill="#fff" />
      <rect x="290" y="110" width="40" height="30" fill="#a9d7ff" />
      <circle cx="100" cy="200" r="22" fill="#000" stroke="#fff" strokeWidth="5" />
      <circle cx="320" cy="200" r="22" fill="#000" stroke="#fff" strokeWidth="5" />
      <text x="72" y="130" fill="#fff" fontSize="36" fontWeight="800" fontFamily="Montserrat, sans-serif">
        MOVERS
      </text>
    </svg>
  );
}

function CostCalculator() {
  return (
    <Section>
      <Container className="grid items-center gap-9 lg:grid-cols-2 lg:gap-12">
        <Photo
          media={media("calculator-photo")}
          label="Add public/media/calculator-photo.jpg"
          className="aspect-[16/11] lg:mr-4 lg:aspect-[4/3.3]"
        >
          <svg viewBox="0 0 400 330" className="absolute inset-0 h-full w-full" aria-hidden>
            {[
              [60, 160, 120, 110],
              [190, 120, 140, 150],
              [120, 60, 110, 100],
            ].map(([x, y, w, h]) => (
              <g key={x}>
                <rect x={x} y={y} width={w} height={h} fill="#c8955f" stroke="#9c6d3e" strokeWidth="3" />
                <rect x={x} y={y + 10} width={w} height="12" fill="#31a2fd" />
              </g>
            ))}
          </svg>
        </Photo>
        <div>
          <SectionTitle>
            How much should your move cost? Try our free moving cost calculator
          </SectionTitle>
          <Body className="mt-6">
            Pick your home size, how far you&apos;re going and what&apos;s coming with you, and get a
            ballpark price in under a minute. Want an exact number? Leave your phone number and
            we&apos;ll call you back with a real quote. No pressure, no runaround.
          </Body>
          <div className="mt-6">
            <BrandButton href="/free-tools/moving-cost-calculator">Try the Calculator</BrandButton>
          </div>
        </div>
      </Container>
    </Section>
  );
}

const JUNK = [
  {
    icon: "/icons/junk-removal/furniture-removal.svg",
    title: "Furniture removal",
    href: "/junk-removal/furniture-removal",
    body: "Old couches, mattresses, dressers and tables. Point to it and it's gone. We do all the lifting and carrying.",
  },
  {
    icon: "/icons/junk-removal/appliance-removal.svg",
    title: "Appliance removal",
    href: "/junk-removal/appliance-removal",
    body: "Fridges, washers, dryers and water heaters hauled out without scratching your floors or walls.",
  },
  {
    icon: "/icons/junk-removal/garage-cleanouts.svg",
    title: "Garage cleanouts",
    href: "/junk-removal/garage-cleanouts",
    body: "Your garage called. It wants to be a garage again. We clear it out top to bottom so you can park in it.",
  },
  {
    icon: "/icons/junk-removal/estate-cleanouts.svg",
    title: "Estate cleanouts",
    href: "/junk-removal/estate-cleanouts",
    body: "A respectful, patient crew for a hard time. We clear the whole home and treat every room with care.",
  },
  {
    icon: "/icons/junk-removal/move-out-junk-haul.svg",
    title: "Move-out junk haul",
    href: "/junk-removal/move-out-junk-haul",
    body: "Leaving stuff behind? We haul away everything that isn't coming to the new place.",
  },
  {
    icon: "/icons/junk-removal/same-day-junk-pickup.svg",
    title: "Same-day junk pickup",
    href: "/junk-removal/same-day-junk-pickup",
    body: "Call in the morning, junk gone today. Upfront pricing before we load a single thing.",
  },
];

function PackedToEmpty() {
  return (
    <Section tone="soft">
      <Container className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[2fr_3fr] lg:gap-12">
        <div>
          <SectionTitle sub="Drag the slider to see move day when the job's actually finished. Nothing left behind for you to deal with.">
            From packed to <Highlight>empty</Highlight>. Every room, every box.
          </SectionTitle>
        </div>
        <div className="min-w-0 lg:mr-4">
          <BeforeAfter pairs={BEFORE_AFTER} />
        </div>
      </Container>
    </Section>
  );
}

function JunkRemoval() {
  return (
    <Section>
      <Container>
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
          <SectionTitle sub="Junk removal across Las Vegas, Henderson and Summerlin. One item or a whole house, honest pricing and no heavy lifting for you.">
            <Highlight>Junk gone today.</Highlight> We haul it, you relax
          </SectionTitle>
          <Photo
            media={media("junk-photo")}
            offset="ink"
            label="Add public/media/junk-photo.jpg"
            className="aspect-[4/3] lg:mr-4"
          >
            <svg viewBox="0 0 400 300" className="absolute inset-0 h-full w-full" aria-hidden>
              <rect x="90" y="150" width="220" height="120" fill="#c8955f" stroke="#9c6d3e" strokeWidth="3" />
              <path d="M80 150c20-40 220-40 240 0" fill="#1c1f24" />
              <g transform="translate(170 180) scale(1)" fill="none" stroke="#000" strokeWidth="4">
                <path d="M8 22 32 10l24 12-24 12z" />
                <path d="M8 22v26l24 12 24-12V22M32 34v26" />
              </g>
            </svg>
          </Photo>
        </div>
        <div className="mt-10 sm:mt-12">
          <ServiceGrid items={JUNK} />
        </div>
        <div className="mt-4 sm:mt-8">
          <LearnMore href="/junk-removal" label="See all junk removal services" />
        </div>
      </Container>
    </Section>
  );
}

const HEADACHES = [
  {
    worry: "The movers showed up two hours late.",
    fix: "We give you an arrival window, call when we're on the way and show up inside it.",
  },
  {
    worry: "Something broke and nobody said a word.",
    fix: "Furniture gets padded and wrapped before it moves. If anything happens, we tell you and make it right.",
  },
  {
    worry: "The quote said one thing… the bill said another.",
    fix: "You get an upfront price before we start. No surprise fees tacked on at the end.",
  },
  {
    worry: "Paying by the hour while the crew stands around.",
    fix: "Our crews work steady from the first box to the last. Your clock is our clock.",
  },
  {
    worry: "The garage hasn't fit a car in years.",
    fix: "We load it, haul it and sweep up after. Same-day junk removal in a lot of cases.",
  },
  {
    worry: "Nobody picks up the phone.",
    fix: `Call ${PHONE} and a real person on our local crew answers or calls you right back.`,
  },
];

function SoundFamiliar() {
  return (
    <Section tone="soft">
      <Container>
        <SectionTitle>
          Bad mover stories? Not here.
        </SectionTitle>
        <Lead className="mt-5 max-w-[760px]">The headaches people tell us about, and how we handle each one</Lead>
        <div className="mt-8 grid gap-3 sm:mt-10 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {HEADACHES.map((h) => (
            <article key={h.worry} className="flex flex-col rounded-lg border-l-4 border-sky bg-white p-5 sm:p-6">
              <p className="text-sm font-semibold leading-snug text-ink-600 line-through decoration-sky-600 decoration-2">
                {h.worry}
              </p>
              <p className="mt-3 flex gap-2 text-[15px] font-semibold leading-snug text-ink sm:mt-4">
                <Check className="mt-0.5 shrink-0" />
                {h.fix}
              </p>
            </article>
          ))}
        </div>
        <div className="mt-8 sm:mt-10">
          <BrandButton href="#quote">Get a Free Quote</BrandButton>
        </div>
      </Container>
    </Section>
  );
}

// Rough valley geography, as % of the map box (x, y).
const AREA_PINS: Record<string, [number, number]> = {
  "North Las Vegas": [56, 20],
  Summerlin: [20, 40],
  "Las Vegas": [52, 40],
  "Spring Valley": [30, 62],
  Paradise: [64, 60],
  Enterprise: [40, 86],
  Henderson: [78, 84],
};

function ValleyMap() {
  return (
    <div className="relative aspect-[16/11] overflow-hidden rounded-lg bg-ink offset-sky lg:mr-4">
      <svg viewBox="0 0 400 275" className="absolute inset-0 h-full w-full" preserveAspectRatio="none" aria-hidden>
        {/* mountains ringing the valley */}
        <path d="M0 0h400v40c-30 10-60-8-90 4s-70-6-110 2-80-10-120 0L0 60z" fill="#1c1f24" />
        <path d="M0 60c14 60 6 140 20 215H0z" fill="#1c1f24" />
        <path d="M400 40c-16 70-4 150-20 235h20z" fill="#1c1f24" />
        {/* freeways */}
        <path d="M70 275C150 200 200 150 250 0" fill="none" stroke="#31a2fd" strokeOpacity=".35" strokeWidth="5" />
        <path d="M40 120c80 10 220 0 340 30" fill="none" stroke="#31a2fd" strokeOpacity=".35" strokeWidth="5" />
        <path d="M100 250c80-40 160-50 260-30" fill="none" stroke="#31a2fd" strokeOpacity=".2" strokeWidth="4" strokeDasharray="10 8" />
      </svg>
      {AREA_LINKS.map((a) => {
        const [x, y] = AREA_PINS[a.label] ?? [50, 50];
        return (
          <Link
            key={a.href}
            href={a.href}
            className="group absolute flex -translate-x-1/2 -translate-y-full flex-col items-center"
            style={{ left: `${x}%`, top: `${y}%` }}
          >
            <span className="whitespace-nowrap rounded bg-white px-1.5 py-0.5 text-[11px] font-bold text-ink transition-colors group-hover:bg-sky sm:px-2 sm:text-xs">
              {a.label}
            </span>
            <span className="mt-0.5 h-3 w-3 rounded-full border-2 border-white bg-sky" aria-hidden />
          </Link>
        );
      })}
    </div>
  );
}

const MOVING_DAY = [
  { time: "Day before", title: "Confirmation call", body: "We confirm your arrival window, both addresses and anything special." },
  { time: "Morning of", title: "On-the-way call", body: "You hear from us when the truck heads out, with a real ETA." },
  { time: "Arrival", title: "Walkthrough first", body: "A quick look around, then pads and wrap go on before anything moves." },
  { time: "Load & go", title: "Steady, careful work", body: "No standing around. Floors and doorways stay protected." },
  { time: "Last box", title: "Final check together", body: "Everything placed where you want it, and the price matches the quote." },
];

function MovingDayTimeline() {
  return (
    <ol className="relative rounded-lg bg-white p-6 offset-sky sm:p-8 lg:mr-4">
      {MOVING_DAY.map((s, i) => (
        <li key={s.title} className="relative flex gap-4 pb-6 last:pb-0">
          {i < MOVING_DAY.length - 1 && (
            <span className="absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5 bg-sky-100" aria-hidden />
          )}
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky text-sm font-bold text-ink">
            {i + 1}
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-sky-700">{s.time}</p>
            <p className="mt-0.5 font-bold text-ink">{s.title}</p>
            <p className="mt-1 text-[15px] text-ink/80">{s.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function About() {
  return (
    <Section tone="dark">
      <Container className="flex flex-col items-start gap-8 lg:flex-row lg:items-center">
        <BoxMark className="h-16 w-16 shrink-0 text-sky" />
        <div className="flex-1">
          <SectionTitle tone="dark" className="max-w-[640px]">
            Local crew. <Highlight tone="dark">Real care.</Highlight>
          </SectionTitle>
          <Body tone="dark" className="mt-3 max-w-[640px]">
            Moving is stressful enough. We&apos;re a local Las Vegas crew that shows up on time,
            treats your things like our own, and keeps it honest from the first call to the last
            box. God First.
          </Body>
        </div>
        <BrandButton href={PHONE_HREF}>Call {PHONE}</BrandButton>
      </Container>
    </Section>
  );
}

function ServiceArea() {
  return (
    <Section>
      <Container>
        <SectionTitle>
          Proudly serving the <Highlight>whole Las Vegas valley</Highlight>
        </SectionTitle>
        <div className="mt-8 grid items-center gap-9 lg:mt-10 lg:grid-cols-[1.4fr_1fr] lg:gap-12">
          <ValleyMap />
          <div>
            <Body>
              We live here too. Las Vegas, Henderson, Summerlin, Paradise, North Las Vegas and
              everywhere in between. We know the valley, so we show up on time and get right to
              work. Moving across town or clearing out the garage, one call gets it handled.
            </Body>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-1 sm:mt-8">
              <BrandButton href="#quote">Get a Free Quote</BrandButton>
              <LearnMore href="/service-areas" label="See our service areas" />
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}

function Reviews() {
  // First 12 only (3 pages); the full list lives on /reviews.
  const cards = REVIEWS.slice(0, 12).map((r, i) => <ReviewCard key={i} r={r} i={i % 4} clamp />);
  const pages = Array.from({ length: Math.ceil(cards.length / 4) }, (_, p) => cards.slice(p * 4, p * 4 + 4));
  return (
    <Section>
      <Container>
        <SectionTitle>
          Here&apos;s what our customers have to say
        </SectionTitle>
        <div className="flex flex-wrap gap-x-8">
          <LearnMore href="/reviews" label="Read all reviews" />
          <LearnMore href="#quote" label="Get your free quote" />
        </div>
        <ReviewSourceLinks className="mt-6" />
        <div className="mt-8 sm:mt-10">
          <ReviewPager pages={pages} />
        </div>
      </Container>
    </Section>
  );
}

function OnTime() {
  return (
    <Section>
      <Container>
        <SectionTitle>
          Your movers actually show up on time
        </SectionTitle>
        <div className="mt-6 grid items-center gap-8 lg:mt-10 lg:grid-cols-[1fr_1.4fr] lg:gap-12">
          <Body>
            Paying by the hour while the crew stands around? Not with us. We show up when we say we
            will, call when we&apos;re on the way and keep moving until the last box is in. Fast,
            friendly and respectful in your home.{" "}
            <a href="#quote" className="font-bold text-sky-700 underline">
              Get a callback in minutes
            </a>
          </Body>
          <MovingDayTimeline />
        </div>
      </Container>
    </Section>
  );
}

// Answer-first: each answer works on its own, so Google and AI answers can lift it whole.
// Prices come from src/content/pricing.ts, the same numbers as the calculator and cost guide.
const HOME_FAQS = [
  {
    q: "How much do movers charge in Las Vegas?",
    a: `Most movers in Las Vegas charge $${HOURLY_PER_MOVER.low}–$${HOURLY_PER_MOVER.high} per mover, per hour, plus a $${TRUCK_FEE.low}–$${TRUCK_FEE.high} truck and travel fee. A local 1-bedroom move usually runs ${moveRange(HOME_SIZES[1])}, and we give you your exact price upfront, before we start.`,
  },
  {
    q: "Can I get same-day movers in Las Vegas?",
    a: `Yes. Call ${PHONE} as early in the day as you can and we can often move you, or haul away your junk, the same day.`,
  },
  {
    q: "Do you do labor only, without a truck?",
    a: "Yes. If you already have a rental truck, a pod or a storage unit, our crew does the loading and unloading so you and your family don't have to.",
  },
  {
    q: "Can you haul away junk while you move us?",
    a: "Yes. We move what you're keeping and haul away what you're not in the same trip, so you never pay to move stuff you don't want.",
  },
  {
    q: "How do I choose a moving company in Las Vegas?",
    a: "Get the price in writing before moving day, ask exactly what could change it, and pick the company that answers the phone and answers clearly. Be careful with any quote far below the others: the most common complaint about movers here is a final bill double the quote.",
  },
];

function HomeFaq() {
  return (
    <div className="bg-white">
      <FaqSection title="Las Vegas movers: common questions" faqs={HOME_FAQS} />
      <Container className="-mt-6 pb-12 lg:pb-16">
        <div className="flex flex-wrap gap-x-8 gap-y-2">
          <LearnMore href="/guides/how-much-do-movers-cost-las-vegas" label="How much movers cost in Las Vegas" />
          <LearnMore href="/guides/how-to-choose-a-moving-company-las-vegas" label="How to choose a moving company in Las Vegas" />
          <LearnMore href="/moving/moving-labor" label="Labor-only moving help" />
          <LearnMore href="/faq" label="More moving questions" />
        </div>
      </Container>
    </div>
  );
}

function FreeTools() {
  const posts = [
    {
      title: "2026 Las Vegas moving cost calculator",
      body: "Answer a few quick questions and see what your local move should cost before you call anyone.",
      href: "/free-tools/moving-cost-calculator",
      media: media("guide-1"),
    },
    {
      title: "Moving day checklist (free printable)",
      body: "Everything to do eight weeks out, one week out and on moving day so nothing gets missed.",
      href: "/guides/moving-day-checklist",
      media: media("guide-2"),
    },
    {
      title: "How much does junk removal cost in Las Vegas?",
      body: "Typical prices for furniture, appliances and full garage cleanouts, and what drives the cost.",
      href: "/guides/junk-removal-cost-las-vegas",
      media: media("guide-3"),
    },
    {
      title: "7 red flags when hiring Las Vegas movers",
      body: "Hidden fees, no-shows and slow crews on the clock. How to spot a bad mover before you book.",
      href: "/guides/red-flags-hiring-movers",
      media: media("guide-4"),
    },
  ];
  return (
    <Section>
      <Container>
        <SectionTitle>
          Free moving tools and guides
        </SectionTitle>
        <Lead className="mt-5 max-w-[760px]">
          Planning ahead? Use our{" "}
          <Link href="/free-tools/moving-cost-calculator" className="text-sky-700 underline">
            cost calculator
          </Link>{" "}
          and{" "}
          <Link href="/free-tools" className="text-sky-700 underline">
            checklists
          </Link>{" "}
          to plan your move, then get an exact quote in minutes
        </Lead>
        {/* Phones: thumbnail beside the text, so four guides fit in about two screens instead of five. */}
        <div className="mt-8 grid gap-6 sm:mt-10 sm:grid-cols-2 sm:gap-x-7 sm:gap-y-12 lg:grid-cols-4">
          {posts.map((p) => (
            <article key={p.title} className="group relative flex gap-4 sm:block">
              <div
                className="relative aspect-square w-24 shrink-0 self-start overflow-hidden rounded-lg sm:aspect-[8/5.6] sm:w-auto"
                style={{ background: p.media.tone }}
              >
                {hasMedia(p.media) ? (
                  <MediaFill media={p.media} sizes="(min-width: 1024px) 270px, (min-width: 640px) 50vw, 96px" />
                ) : (
                  <BoxMark className="absolute right-3 top-3 h-8 w-8 text-white/80 sm:h-14 sm:w-14" />
                )}
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-bold leading-snug text-ink sm:mt-5 sm:text-lg">
                  <Link href={p.href} className="after:absolute after:inset-0 group-hover:text-sky-700">
                    {p.title}
                  </Link>
                </h3>
                <p className="mt-1.5 text-sm leading-6 text-ink sm:mt-3 sm:text-[15px] sm:leading-7">{p.body}</p>
                <span aria-hidden className="mt-4 hidden items-center gap-2 text-sm font-bold text-sky-700 sm:inline-flex">
                  Learn More <ArrowUpRight />
                </span>
              </div>
            </article>
          ))}
        </div>
      </Container>
    </Section>
  );
}

function InstagramCta() {
  return (
    <Section>
      <Container className="flex items-center gap-4">
        <Image src="/icons/landing/instagram.svg" alt="" width={48} height={48} className="shrink-0" />
        <div>
          <p className="text-lg font-bold text-ink">Moving shouldn&apos;t be a headache</p>
          <p className="text-sm font-semibold text-ink">
            <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className="text-sky-700 underline">
              Follow us
            </a>{" "}
            on Instagram for moving tips and junk removal before-and-afters
          </p>
        </div>
      </Container>
    </Section>
  );
}
