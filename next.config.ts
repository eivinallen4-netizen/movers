import type { NextConfig } from "next";

// Sent with every response. No full CSP yet: the map embed and analytics would need allow-listing.
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Camera stays allowed for this site: the quote form takes item photos.
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), browsing-topics=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The old $1,499 photo offer became the walk-through offer. Ads and shared links still point at the old
  // address, so it forwards (query string kept, so ad click ids survive). Temporary: browsers cache a permanent one forever.
  async redirects() {
    return [
      { source: "/offers/1499-flat-rate", destination: "/offers/whole-home-move", permanent: false },
      { source: "/offers/1499-flat-rate/confirmed", destination: "/offers/whole-home-move", permanent: false },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // The office CRM: never in search results, never cached, and its links never leak to other sites.
      {
        source: "/admin/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "private, no-store" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default nextConfig;
