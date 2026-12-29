import type { Metadata } from "next";
import Link from "next/link";
import { DoorPage } from "@/components/crm/DoorPage";
import { ChoosePasswordForm } from "@/components/crm/PasswordForm";
import { linkText } from "@/components/crm/ui";
import { personForLink } from "@/lib/server/crm-auth";

export const metadata: Metadata = { title: "Pick your password" };

export default async function WelcomePage({ params }: PageProps<"/admin/welcome/[token]">) {
  const { token } = await params;
  const person = await personForLink(token);
  if (!person) {
    return (
      <DoorPage title="This link doesn't work anymore">
        <p className="leading-7">Each link works once, for 48 hours. Ask the owner for a new one.</p>
        <p className="mt-4">
          Already picked a password?{" "}
          <Link href="/admin/login" className={linkText}>
            Sign in
          </Link>
        </p>
      </DoorPage>
    );
  }
  return (
    <DoorPage title={`Welcome, ${person.name.split(" ")[0]}`}>
      <p className="mb-5 leading-7">
        You&apos;ll sign in with <strong className="break-words">{person.email}</strong>.
      </p>
      <ChoosePasswordForm token={token} email={person.email} />
    </DoorPage>
  );
}
