"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ICONS: Record<string, string> = {
  "Call list": "M9 11l3 3 8-8M20 12v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h10",
  Customers: "M16 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M9.5 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M21 20v-2a4 4 0 0 0-3-3.8M16 3.2a3.5 3.5 0 0 1 0 6.6",
  More: "M5 12h.01M12 12h.01M19 12h.01",
};

/** Along the top on a computer, along the bottom (thumb reach) on a phone. */
export function Nav({ toCall }: { toCall: number }) {
  const path = usePathname();
  const items = [
    { label: "Call list", href: "/admin", on: path === "/admin" },
    { label: "Customers", href: "/admin/customers", on: path.startsWith("/admin/customers") },
    { label: "More", href: "/admin/more", on: ["/admin/more", "/admin/numbers", "/admin/team", "/admin/settings"].some((p) => path.startsWith(p)) },
  ];
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/25 bg-ink pb-[env(safe-area-inset-bottom)] text-white md:static md:border-0 md:pb-0"
    >
      <ul className="flex md:gap-1">
        {items.map(({ label, href, on }) => {
          return (
            <li key={href} className="flex-1 md:flex-none">
              <Link
                href={href}
                aria-current={on ? "page" : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-sm font-bold md:h-12 md:flex-row md:gap-2 md:px-4 md:text-base ${
                  on ? "bg-sky text-ink" : "text-white hover:bg-white/15"
                }`}
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={ICONS[label]} />
                </svg>
                <span>
                  {label}
                  {label === "Call list" && toCall > 0 && (
                    <>
                      {" "}
                      <span aria-hidden="true">({toCall})</span>
                      <span className="sr-only">, {toCall} to call</span>
                    </>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
