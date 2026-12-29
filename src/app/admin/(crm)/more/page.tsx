import type { Metadata } from "next";
import Link from "next/link";
import { signOutAction } from "@/app/admin/actions";
import { Arrow, PageTitle, btnPlain, linkText } from "@/components/crm/ui";
import { requireUser } from "@/lib/server/crm-auth";

export const metadata: Metadata = { title: "More" };

export default async function MorePage() {
  const user = await requireUser();
  const links = [
    { href: "/admin/numbers", label: "Numbers", about: "How many people asked for help, and how many booked" },
    ...(user.isOwner
      ? [
          { href: "/admin/settings", label: "Lead emails", about: "Which email hears about new leads" },
          { href: "/admin/team", label: "Team", about: "Who can sign in here" },
        ]
      : []),
  ];
  return (
    <>
      <PageTitle>More</PageTitle>
      <ul className="overflow-hidden rounded-lg border border-ink-200 bg-white">
        {links.map((l) => (
          <li key={l.href} className="relative flex items-center gap-4 border-b border-ink-200 px-4 py-4 last:border-b-0 hover:bg-sky-100 sm:px-6">
            <div className="min-w-0 flex-1">
              <Link href={l.href} className={`${linkText} text-lg after:absolute after:inset-0`}>
                {l.label}
              </Link>
              <p className="mt-1 leading-snug">{l.about}</p>
            </div>
            <Arrow />
          </li>
        ))}
      </ul>
      <form action={signOutAction} className="mt-8">
        <p className="mb-3">Signed in as {user.name}</p>
        <button type="submit" className={btnPlain}>
          Sign out
        </button>
      </form>
    </>
  );
}
