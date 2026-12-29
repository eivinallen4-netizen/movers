import Image from "next/image";
import type { ReactNode } from "react";
import logo from "../../../public/logo.png";

/** The page around the sign-in and pick-a-password forms. */
export function DoorPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto max-w-md px-4 py-10 sm:py-16">
      <div className="rounded-lg border border-ink-200 bg-white p-6 sm:p-8">
        <Image src={logo} alt="Movers and Junk Removal" priority className="h-16 w-auto" />
        <h1 className="mb-5 mt-6 text-[28px] font-bold leading-tight">{title}</h1>
        {children}
      </div>
    </main>
  );
}
