import Image from "next/image";
import Link from "next/link";
import { Nav } from "@/components/crm/Nav";
import { todayLists } from "@/lib/crm-today";
import { listLeads } from "@/lib/server/crm";
import { requireUser } from "@/lib/server/crm-auth";
import logoWhite from "../../../../public/logo white.png";

export default async function CrmLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  const toCall = todayLists(await listLeads()).queue.length;
  return (
    <>
      <header className="bg-ink text-white">
        <div className="mx-auto flex max-w-5xl items-center gap-6 px-4 py-3">
          <Link href="/admin" aria-label="Call list">
            <Image src={logoWhite} alt="Movers and Junk Removal" className="h-12 w-auto" />
          </Link>
          <Nav toCall={toCall} />
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 pb-28 pt-6 md:pb-16 md:pt-10">{children}</main>
    </>
  );
}
