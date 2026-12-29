import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DoorPage } from "@/components/crm/DoorPage";
import { SignInForm } from "@/components/crm/PasswordForm";
import { getUser } from "@/lib/server/crm-auth";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getUser()) redirect("/admin");
  return (
    <DoorPage title="Sign in">
      <SignInForm />
      <p className="mt-5 text-ink-600">Forgot your password? Ask the owner to send you a new password link from the Team page.</p>
    </DoorPage>
  );
}
