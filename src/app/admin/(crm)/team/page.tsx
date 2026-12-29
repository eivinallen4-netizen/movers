import type { Metadata } from "next";
import { removePersonAction } from "@/app/admin/actions";
import { AddPerson, PasswordLink } from "@/components/crm/TeamForms";
import { Card, PageTitle, btnPlain } from "@/components/crm/ui";
import { listTeam, requireOwner } from "@/lib/server/crm-auth";

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage() {
  const me = await requireOwner();
  const team = await listTeam();
  return (
    <>
      <PageTitle sub="Who can sign in here and see your customers. Give each person their own login.">Team</PageTitle>
      <div className="grid gap-6">
        <Card>
          <h2 className="text-xl font-bold">Add someone</h2>
          <AddPerson />
        </Card>
        <Card>
          <h2 className="text-xl font-bold">People with a login</h2>
          <ul className="mt-2 divide-y divide-ink-200">
            {team.map((p) => (
              <li key={p.id} className="py-5">
                <p className="text-lg font-bold">
                  {p.name}
                  {p.id === me.id && " (you)"}
                </p>
                <p className="break-words text-ink-600">{p.email}</p>
                <p className="text-ink-600">{!p.ready ? "Hasn't picked a password yet" : p.isOwner ? "Can add and remove people" : "Can see and update customers"}</p>
                <div className="mt-3 flex flex-wrap items-start gap-x-6 gap-y-3">
                  <PasswordLink id={p.id} name={p.name} />
                  {p.id !== me.id && (
                    <details>
                      <summary className="flex min-h-11 cursor-pointer items-center font-bold underline underline-offset-4">Remove</summary>
                      <form action={removePersonAction} className="mt-2">
                        <input type="hidden" name="id" value={p.id} />
                        <p className="mb-3">{p.name} will be signed out and can&apos;t get back in. Their notes stay.</p>
                        <button className={btnPlain}>Yes, remove {p.name}</button>
                      </form>
                    </details>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
