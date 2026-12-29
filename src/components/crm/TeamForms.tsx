"use client";

import { useActionState, useState } from "react";
import { addPersonAction, resetLinkAction, type TeamState } from "@/app/admin/actions";
import { btnMain, btnPlain, field } from "./ui";

function LinkBox({ link, name }: { link: string; name: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-4 border-2 border-sky bg-sky-100 p-4">
      <p className="font-bold">Send this link to {name}</p>
      <p className="mt-1">They open it and pick their own password. It works once, for 48 hours. Only send it to them.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <input readOnly value={link} aria-label="Link" onFocus={(e) => e.target.select()} className={`${field} min-w-0 flex-1 basis-60`} />
        <button
          type="button"
          className={btnPlain}
          onClick={() => navigator.clipboard.writeText(link).then(() => setCopied(true), () => setCopied(false))}
        >
          {copied ? "Copied" : "Copy link"}
        </button>
      </div>
    </div>
  );
}

export function AddPerson() {
  const [state, action, pending] = useActionState<TeamState, FormData>(addPersonAction, null);
  return (
    <>
      <form action={action} className="mt-4 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <div>
          <label htmlFor="name" className="mb-1 block font-bold">
            Their name
          </label>
          <input id="name" name="name" required maxLength={80} autoComplete="off" className={field} />
        </div>
        <div>
          <label htmlFor="email" className="mb-1 block font-bold">
            Their email
          </label>
          <input id="email" name="email" type="email" required autoComplete="off" className={field} />
        </div>
        <button disabled={pending} className={btnMain}>
          {pending ? "Adding…" : "Add them"}
        </button>
      </form>
      <div role="status">
        {state?.error && <p className="mt-4 border-2 border-ink p-4 font-bold">{state.error}</p>}
        {state?.link && <LinkBox key={state.link} link={state.link} name={state.name ?? "them"} />}
      </div>
    </>
  );
}

export function PasswordLink({ id, name }: { id: string; name: string }) {
  const [state, action, pending] = useActionState<TeamState, FormData>(resetLinkAction, null);
  return (
    <div className={state?.link ? "w-full" : ""}>
      <form action={action}>
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="name" value={name} />
        <button disabled={pending} className="min-h-11 cursor-pointer font-bold text-sky-700 underline underline-offset-4 hover:text-ink">
          {pending ? "Making a link…" : "New password link"}
        </button>
      </form>
      <div role="status">
        {state?.error && <p className="font-bold">{state.error}</p>}
        {state?.link && <LinkBox key={state.link} link={state.link} name={name} />}
      </div>
    </div>
  );
}
