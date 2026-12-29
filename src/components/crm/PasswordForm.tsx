"use client";

import { useActionState, useState } from "react";
import { choosePasswordAction, signInAction, type FormState } from "@/app/admin/actions";
import { btnMain, field } from "./ui";

function PasswordField({ label, hint, isNew }: { label: string; hint?: string; isNew?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor="password" className="mb-1 block font-bold">
        {label}
      </label>
      {hint && (
        <p id="password-hint" className="mb-2 text-ink-600">
          {hint}
        </p>
      )}
      <input
        id="password"
        name="password"
        type={show ? "text" : "password"}
        required
        minLength={isNew ? 10 : undefined}
        maxLength={200}
        autoComplete={isNew ? "new-password" : "current-password"}
        aria-describedby={hint ? "password-hint" : undefined}
        className={field}
      />
      <label className="mt-1 flex min-h-11 w-fit cursor-pointer items-center gap-2">
        <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="h-5 w-5 accent-black" />
        Show password
      </label>
    </div>
  );
}

const Problem = ({ state }: { state: FormState }) => (
  <div role="alert">{state?.error && <p className="border-2 border-ink bg-sky-100 p-3 font-bold">{state.error}</p>}</div>
);

export function SignInForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(signInAction, null);
  return (
    <form action={action} className="grid gap-4">
      <Problem state={state} />
      <div>
        <label htmlFor="email" className="mb-1 block font-bold">
          Your email
        </label>
        <input key={state?.email} id="email" name="email" type="email" required autoComplete="username" defaultValue={state?.email} className={field} />
      </div>
      <PasswordField label="Your password" />
      <button disabled={pending} className={`${btnMain} text-lg`}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

export function ChoosePasswordForm({ token, email }: { token: string; email: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(choosePasswordAction, null);
  return (
    <form action={action} className="grid gap-4">
      <Problem state={state} />
      <input type="hidden" name="token" value={token} />
      {/* So the browser saves the password under the right email. */}
      <input type="hidden" name="username" autoComplete="username" value={email} />
      <PasswordField label="Pick a password" hint="At least 10 characters. Three random words work well." isNew />
      <button disabled={pending} className={`${btnMain} text-lg`}>
        {pending ? "Saving…" : "Save and sign in"}
      </button>
    </form>
  );
}
