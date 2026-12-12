import type { Faq } from "@/components/ui";
import type { OfferSlug } from "@/lib/offer";
import { WALKTHROUGH_PRICE_LINE } from "./pricing";

/*
 * Copy for the /offers/* ad landing pages. Each page is one ad offer; the form, trust strip
 * and FAQ are shared. These pages are noindex and stay out of the sitemap.
 */

export type Offer = {
  slug: OfferSlug;
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  headline: string;
  subheadline: string;
  pointsTitle: string;
  /** Each point gets an icon from /public/icons/offers. */
  points: { title: string; body: string; icon: string }[];
  /** Heading on the form card. */
  formTitle: string;
  /** Step 3 of the "How it works" strip (steps 1 and 2 are the same on every offer). */
  finalStep: { title: string; body: string; icon: string };
  button: string;
  urgency?: string;
  /*
   * Optional extras (only the main offer uses them so far). Photo steps live in PHOTO_STEPS and the
   * hold timer in CLOCKED_OFFERS (lib/offer.ts), since the API routes need those too.
   */
  /** Text for the hold-timer bar: `lead` opens it, `label` is what's held. No offer uses it right now. */
  clock?: { lead: string; label: string };
  /** A real photo in the hero (left column on desktop, a band under the headline on phones). */
  heroPhoto?: { src: string; alt: string; width: number; height: number };
  /** Step-1 prompt on the form (default: "How big is your move?"). */
  sizePrompt?: string;
  /** Reviewer (`who` in content/reviews.ts) quoted under the form. */
  heroReview?: string;
  /** Price, trust and timing answered right under the hero, most common first. */
  objections?: { q: string; a: string; icon: string; review?: string }[];
  bonus?: { title: string; body: string };
  promise?: { title: string; body: string };
  /** All three "How it works" steps (default: send the form, we call, then finalStep). */
  steps?: { title: string; body: string; icon: string }[];
  /** A note from the owner in his own words, with reviews beside it. */
  ownerNote?: { title: string; quote: string[]; sign: string; photo: { src: string; alt: string; width: number; height: number } };
  /** Reviewers (`who`) shown with the owner note. */
  reviewNames?: string[];
  /** A real rating with its count, copied from the review site (check it before changing). */
  rating?: { score: string; count: number; source: string; extra?: string };
  /** Real photos of the crew on real jobs (never generated). */
  crewPhotos?: { src: string; alt: string }[];
  /** Replaces the shared OFFER_FAQS. */
  faqs?: Faq[];
  /**
   * Funnel layout: the form is the whole first screen, one question per screen, and a real review
   * (`who` in content/reviews.ts) under each step, keyed by step. `date` and `price` are the extra
   * questions on screened offers; `photo` is the photo step, for offers that have one.
   */
  funnel?: { reviews: { size: string[] } & Record<"name" | "phone" | "done", string> & Partial<Record<"date" | "price" | "photo", string>> };
  /** More reviewers (`who`) for the review wall under the funnel. */
  sectionReviews?: string[];
};

export const OFFER_FAQS: Faq[] = [
  {
    q: "Are there hidden fees?",
    a: "No. We go over everything before moving day: crew size, truck, wrapping, stairs, big items and assembly. The price we agree on is the price you pay. Nothing gets added at the new house.",
  },
  {
    q: "What if something gets damaged?",
    a: "We wrap every piece and protect floors, walls and doorways so it doesn't happen. If something does get damaged, tell us right away and we'll make it right.",
  },
  {
    q: "How soon can you move me?",
    a: "Often the same day. Send the form and we'll call you within 15 minutes to check our schedule and lock in your date.",
  },
];

export const OFFERS: Offer[] = [
  {
    slug: "move-out-special",
    metaTitle: "$1,500 Move-Out Special | Movers and Junk Removal",
    metaDescription:
      "Your whole move-out for one price: a 3-person crew, full furniture protection and setup at your new place, anywhere in Las Vegas.",
    eyebrow: "$1,500 Move-Out Special",
    headline: "Your Whole Move-Out. One Price. Zero Headaches.",
    subheadline:
      "A 3-person crew, full furniture protection, and setup at your new place, all included.",
    pointsTitle: "What's in the $1,500 Move-Out Special",
    points: [
      {
        icon: "everything-included", title: "Everything's included.",
        body: "Wrapping, floor protection, and taking apart and putting back together your beds and furniture. Other movers charge extra for each one. We don't.",
      },
      {
        icon: "protect-deposit", title: "Protect your deposit.",
        body: "We cover floors and protect walls and doorways, so you hand back the keys without damage charges.",
      },
      { icon: "wrapped-furniture", title: "Your furniture arrives the way it left.", body: "Every piece is wrapped before it leaves the house." },
      { icon: "crew-of-three", title: "A crew of 3, not 2.", body: "More hands means a faster move and less risk of dropped items." },
      { icon: "junk-haul", title: "Leave nothing behind.", body: "Add junk removal and we haul off what you don't want to take." },
      { icon: "same-day", title: "Need it today?", body: "Same-day moves are available." },
      {
        icon: "local-family", title: "Local, family-values movers.",
        body: "We serve the whole Las Vegas valley.",
      },
    ],
    formTitle: "Claim Your $1,500 Move-Out Special",
    finalStep: { icon: "calendar-lock", title: "Your date and price, locked in.", body: "One price for the whole move-out, in writing, before moving day." },
    button: "Claim My Move-Out Special",
    urgency: "Limited move-out dates each month. Lock yours in now.",
  },
  {
    slug: "second-opinion",
    metaTitle: "Free Second Opinion on Your Moving Quote | Movers and Junk Removal",
    metaDescription:
      "Already got a moving quote? Send it to us and we'll tell you what's really in it, free, with no pressure.",
    eyebrow: "Free Second Opinion",
    headline: "Already Got a Moving Quote? Let Us Check It Before You Sign.",
    subheadline: "Send us your quote and we'll tell you what's really in it, free, with no pressure.",
    pointsTitle: "What we check in your quote",
    points: [
      {
        icon: "hidden-fees", title: "We spot the hidden fees.",
        body: "Stair fees, long-carry fees, fuel charges, and “estimates” that double on moving day.",
      },
      {
        icon: "broker-check", title: "Know who's actually showing up.",
        body: "Some companies are brokers who sell your move to a crew you've never met. We'll tell you if that's what you're looking at.",
      },
      {
        icon: "side-by-side", title: "A side-by-side comparison.",
        body: "Crew size, truck fee, wrapping, assembly, and travel time, laid out so you can see what you're paying for.",
      },
      { icon: "straight-answers", title: "Straight answers, no sales pitch.", body: "If your quote is fair, we'll tell you to take it." },
      { icon: "two-minutes", title: "Takes 2 minutes.", body: "Snap a photo of the quote, send it in, and we'll get back to you fast." },
      {
        icon: "free-bonus", title: "Free bonus:",
        body: "our “5 Red Flags in a Moving Quote” checklist, sent right after you submit.",
      },
    ],
    formTitle: "Get Your Free Second Opinion",
    finalStep: { icon: "straight-answers", title: "Get straight answers.", body: "We show you what's in your quote and what's missing. If it's fair, we'll tell you." },
    button: "Check My Quote Free",
  },
  {
    slug: "flat-rate",
    metaTitle: "Free Flat Rate Moving Quote | Movers and Junk Removal",
    metaDescription:
      "One price, locked in, no clock running. Know exactly what your Las Vegas move costs before the truck shows up.",
    eyebrow: "Free Flat Rate Quote",
    headline: "One Price. Locked In. No Clock Running.",
    subheadline: "Know exactly what your move costs before the truck shows up.",
    pointsTitle: "Why a flat rate beats the clock",
    points: [
      {
        icon: "no-clock", title: "No hourly surprises.",
        body: "A slow crew can't run up your bill, because the price doesn't change with the clock.",
      },
      { icon: "price-locked", title: "The price we quote is the price you pay.", body: "No add-ons sprung on you at the new house." },
      {
        icon: "photo-quote", title: "Get your quote fast.",
        body: "Send a few photos or a quick video of your home, or have us come out in person.",
      },
      { icon: "stairs-handled", title: "Big stuff and stairs handled upfront.", body: "Tell us once and it's in the price." },
      {
        icon: "three-levels", title: "Pick the level you want.",
        body: "Basic, Standard, or Premium, and we'll show you exactly what each includes.",
      },
      {
        icon: "more-value", title: "Competitive pricing, more value.",
        body: "You get more crew, more protection, and more included for your money.",
      },
    ],
    formTitle: "Get Your Free Flat Rate Quote",
    finalStep: { icon: "price-locked", title: "Your flat rate, locked in.", body: "One price in writing. No clock running on moving day." },
    button: "Get My Flat Rate",
  },
  {
    // The main offer: home hero, site popup and the Meta ads. He walks every home before pricing it, so
    // there is no photo quote and no fixed price here. Only 3-bedroom homes and bigger (SCREENED_OFFERS).
    // Promises on this page are the ones the owner stands behind: price locked after the walk-through,
    // before photos + damage covered, a crew of 3, two pieces wrapped free. Don't add others.
    slug: "whole-home-move",
    metaTitle: "One Price in Writing for 3-Bedroom Homes and Bigger | Movers and Junk Removal",
    metaDescription: `Moving a 3-bedroom home or bigger in Las Vegas? We walk your home first, then give you one price in writing. ${WALKTHROUGH_PRICE_LINE}`,
    eyebrow: "For 3-bedroom homes and bigger",
    headline: "Moving a 3-bedroom home or bigger in Las Vegas?",
    subheadline: `We walk your home first, then give you one price in writing. ${WALKTHROUGH_PRICE_LINE}`,
    heroPhoto: {
      src: "/media/pricing-photo.jpg",
      alt: "Movers and Junk Removal crew loading plastic-wrapped furniture into a moving truck stacked with boxes",
      width: 1536,
      height: 1024,
    },
    formTitle: "Book your free walk-through",
    sizePrompt: "Tap your home size to start",
    button: "Book my free walk-through",
    heroReview: "Jesse M.",
    funnel: {
      reviews: { size: ["Jesse M.", "Emily K."], date: "Mario M.", price: "Denise S.", name: "Mike J.", phone: "Stephen B.", done: "Eissa H." },
    },
    sectionReviews: ["Marvin B.", "Ulysses W.", "Carla G."],
    objections: [
      {
        icon: "price-locked",
        q: "Can the price change on moving day?",
        a: "No. We walk your home first and see everything you're moving. Then you get one price in writing, and that's what you pay.",
        review: "Andrew G.",
      },
      {
        icon: "protect-deposit",
        q: "What if something gets damaged?",
        a: "Before we lift anything, we take photos of your furniture, walls and floors with you. If we damage something, we cover it.",
        review: "Emily K.",
      },
      {
        icon: "calendar-lock",
        q: "How soon can you come out?",
        a: "We call within 15 minutes to book your free walk-through.",
        review: "Bradley L.",
      },
    ],
    pointsTitle: "What you get",
    points: [
      {
        icon: "straight-answers", title: "We walk your home first.",
        body: "We see every room, the garage and the stairs before we give you a number. No guessing over the phone.",
      },
      {
        icon: "price-locked", title: "One price, in writing.",
        body: "The price you get after the walk-through is the price you pay. It doesn't go up on moving day.",
      },
      { icon: "no-clock", title: "No clock running.", body: "One flat price, so a long day never costs you more." },
      { icon: "crew-of-three", title: "A crew of 3, not 2.", body: "More hands means a faster move and less risk of dropped items." },
      {
        icon: "photo-quote", title: "Before photos, taken with you.",
        body: "We photograph your furniture, walls and floors together before we lift a thing.",
      },
      { icon: "protect-deposit", title: "Damage covered.", body: "If we damage something, we cover it. The before photos make it easy to show." },
    ],
    bonus: {
      title: "Bonus, no extra charge: two pieces wrapped",
      body: "Pick up to two pieces of furniture and we wrap them free before they leave the house.",
    },
    promise: {
      title: "The Walk-Through Price Lock",
      body: "After we walk your home, you get one price in writing. If we saw it on the walk-through, it's in your price. It doesn't go up on moving day.",
    },
    ownerNote: {
      title: "A note from Junior",
      // His own words: only shortened (the line about sending photos went with the photo quote).
      quote: ["We take extra steps to help our homeowners move.", "We're faith-based and we can work miracles for you."],
      sign: "Junior, Movers and Junk Removal",
      photo: {
        src: "/media/gallery-1.jpg",
        alt: "Mover in a Movers and Junk Removal shirt carrying moving boxes through a Las Vegas home",
        width: 768,
        height: 1024,
      },
    },
    reviewNames: ["Cassandra L.", "Pamela J.", "Waheema P."],
    // From the Thumbtack profile on Nov 15, 2026. Update when the count changes.
    rating: { score: "4.9", count: 33, source: "Thumbtack", extra: "Top Pro · Hired 48 times" },
    crewPhotos: [
      { src: "/media/gallery-4.jpg", alt: "Crew loading a plastic-wrapped dresser into a packed moving truck" },
      { src: "/media/gallery-2.jpg", alt: "Crew member carrying wrapped furniture up a staircase" },
      { src: "/media/gallery-6.jpg", alt: "Two movers carrying a mattress past the staircase" },
      { src: "/media/gallery-8.jpg", alt: "Crew member carrying a bed frame down the stairs" },
    ],
    steps: [
      { icon: "send-form", title: "Send the form.", body: "About 30 seconds: your home size, your move date and how to reach you." },
      {
        icon: "straight-answers", title: "We walk your home.",
        body: "We call within 15 minutes to book a free walk-through and see everything you're moving.",
      },
      { icon: "price-locked", title: "You get one price in writing.", body: "That's the price you pay on moving day." },
    ],
    finalStep: { icon: "price-locked", title: "You get one price in writing.", body: "That's the price you pay on moving day." },
    faqs: [
      {
        q: "Why do you walk my home first?",
        a: "A price given over the phone is a guess, and guesses grow on moving day. When we see every room, the garage and the stairs ourselves, we can give you one price and stick to it.",
      },
      {
        q: "Is the walk-through free?",
        a: "Yes. It's free and there's no obligation. If you don't like the price, you don't book.",
      },
      {
        q: "What does a move cost?",
        a: `${WALKTHROUGH_PRICE_LINE} Bigger homes run more. You get your exact price in writing after the walk-through.`,
      },
      {
        q: "What if something gets damaged?",
        a: "Before we lift anything, we take photos of your furniture, walls and floors with you. If we damage something, tell us and we cover it.",
      },
      {
        q: "My home is smaller than 3 bedrooms. Can you still move me?",
        a: "Yes. This offer is for 3-bedroom homes and bigger, but we move every size. Ask for a free quote on our quote page or call us.",
      },
    ],
  },
];

export const findOffer = (slug: string) => OFFERS.find((o) => o.slug === slug);

export const RED_FLAGS: { title: string; body: string; icon: string }[] = [
  {
    icon: "big-deposit", title: "They want a big deposit upfront.",
    body: "A real local mover doesn't need hundreds of dollars before they've lifted a box. A large deposit, especially cash or a wire, is the classic setup for a mover who never shows or holds your stuff hostage.",
  },
  {
    icon: "no-walkthrough", title: "They priced it without seeing your stuff.",
    body: "A quote given over a 2-minute call, with no photos, video or walkthrough, is a guess. Guesses grow on moving day. Ask how they came up with the number.",
  },
  {
    icon: "broker-check", title: "It's a broker, not the actual mover.",
    body: "Brokers sell your move to whatever crew is cheapest that day. Look for the company's own trucks and crew, and ask straight out: “Are your people the ones showing up?”",
  },
  {
    icon: "loose-estimate", title: "It's a loose “estimate” or an hourly rate with no cap.",
    body: "Non-binding estimates and open-ended hourly rates can double once the truck is loaded. Get the price in writing, and ask what could make it change.",
  },
  {
    icon: "no-license", title: "No license or insurance info.",
    body: "Ask for their license and proof of insurance before you sign. A legit mover sends it without a fuss. Silence or excuses means walk away.",
  },
];
