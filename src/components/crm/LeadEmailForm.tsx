"use client";

import { useActionState } from "react";
import { leadEmailAction, type LeadEmailState } from "@/app/admin/actions";
import { btnMain, btnPlain, field } from "./ui";

export function LeadEmailForm({ current }: { current: string }) {
  const [state, action, pending] = useActionState<LeadEmailState, FormData>(leadEmailAction, null);
  return (
    <form action={action} className="mt-4">
      <label htmlFor="emails" className="mb-1 block font-bold">
        Send new leads to
      </label>
      <p id="emails-hint" className="mb-2 text-ink-600">
        For more than one person, put a comma between the emails.
      </p>
      <input
        key={state?.at ?? 0}
        id="emails"
        name="emails"
        inputMode="email"
        autoCapitalize="none"
        spellCheck={false}
        autoComplete="off"
        maxLength={2000}
        placeholder="name@example.com"
        defaultValue={state?.typed ?? current}
        aria-describedby="emails-hint"
        className={field}
      />
      <div className="mt-4 flex flex-wrap gap-3">
        <button disabled={pending} className={btnMain}>
          {pending ? "One moment…" : "Save"}
        </button>
        {current && (
          <button name="test" value="1" disabled={pending} className={btnPlain}>
            Send a test
          </button>
        )}
      </div>
      <div role="status">
        {!pending && state && <p className={`mt-4 border-2 p-4 font-bold [overflow-wrap:anywhere] ${state.error ? "border-ink" : "border-sky bg-sky-100"}`}>{state.message}</p>}
      </div>
    </form>
  );
}
