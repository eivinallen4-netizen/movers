"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { addNoteAction, updateLeadAction, type SaveState } from "@/app/admin/actions";
import { NOTE_MAX, OUTCOMES, OUTCOMES_FOR, dayLabel, type Kind, type Status } from "@/lib/crm";
import { Arrow, Card, Fold, btn, btnMain, btnPlain, field } from "./ui";

type Props = { kind: Kind; id: string };

const Ids = ({ kind, id }: Props) => (
  <>
    <input type="hidden" name="kind" value={kind} />
    <input type="hidden" name="id" value={id} />
  </>
);

/** "What happened?" first; the call-back day and hiding are tucked away. One tap saves; every change can be undone. */
export function LeadActions({ kind, id, status, followUpOn, today, soon }: Props & { status: Status; followUpOn: string | null; today: string; soon: string[] }) {
  const [state, action, pending] = useActionState<SaveState, FormData>(updateLeadAction, null);
  const isOpen = status === "new" || status === "contacted";
  // Right after a save the question is answered, so show where to go next in place of the buttons.
  const saved = !pending && !state?.error && state?.undo ? state : null;

  return (
    <Card>
      {!saved && (
        <>
          <h2 className="text-xl font-bold">{isOpen ? "After the call, what happened?" : status === "booked" ? "How did the job go?" : "Changed their mind?"}</h2>
          <form action={action} className="mt-4 grid gap-3 sm:grid-cols-2">
            <Ids kind={kind} id={id} />
            {OUTCOMES_FOR[status].map((o) => (
              <button key={o} name="outcome" value={o} disabled={pending} className={`${btnPlain} flex-col !items-start !gap-0.5 py-3 !text-left`}>
                <span className="text-lg leading-tight">{OUTCOMES[o].label}</span>
                <span className="text-sm font-medium text-ink-600">{OUTCOMES[o].hint}</span>
              </button>
            ))}
          </form>
        </>
      )}

      <div role="status" aria-live="polite">
        {saved ? (
          <p className="text-xl font-bold leading-snug">{saved.message}</p>
        ) : (
          (pending || state) && <p className={`mt-4 border-2 p-4 font-bold ${state?.error && !pending ? "border-ink" : "border-sky bg-sky-100"}`}>{pending ? "Saving…" : state?.message}</p>
        )}
      </div>

      {saved && (
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href={saved.next?.href ?? "/admin"} className={btnMain}>
            {saved.next ? `Next: ${saved.next.name}` : "Back to the call list"}
            <Arrow />
          </Link>
          <form action={action}>
            <Ids kind={kind} id={id} />
            <input type="hidden" name="undoStatus" value={saved.undo!.status} />
            <input type="hidden" name="undoDay" value={saved.undo!.followUpOn ?? ""} />
            <button name="undo" value="1" className={btnPlain}>
              Undo
            </button>
          </form>
        </div>
      )}

      {(isOpen || status === "booked") && (
        <Fold title={followUpOn ? `Call back ${dayLabel(followUpOn)}. Change the day` : "Pick a day to call them back"} className="mt-5">
          <form action={action} className="mt-2 flex flex-wrap gap-2">
            <Ids kind={kind} id={id} />
            {soon.map((day, i) => (
              <button key={day} name="callBack" value={day} disabled={pending} aria-pressed={followUpOn === day} className={`${btn} border-2 !px-4 ${followUpOn === day ? "border-ink bg-ink text-white" : "border-ink-600 bg-white hover:bg-sky-100"}`}>
                {["Tomorrow", "In 3 days", "In a week"][i]}
              </button>
            ))}
            {followUpOn && (
              <button name="callBack" value="none" disabled={pending} className={`${btn} !px-4 underline underline-offset-4`}>
                Don&apos;t remind me
              </button>
            )}
          </form>
          <form action={action} className="mt-3">
            <Ids kind={kind} id={id} />
            <label htmlFor="day" className="mb-1 block font-bold">
              Or another day
            </label>
            <div className="flex gap-2">
              <input key={followUpOn} id="day" name="day" type="date" min={today} defaultValue={followUpOn ?? ""} className={`${field} min-w-0 flex-1 sm:max-w-56`} />
              <button name="callBack" value="pick" disabled={pending} className={btnPlain}>
                Save day
              </button>
            </div>
          </form>
        </Fold>
      )}

      {isOpen && !saved && (
        <form action={action}>
          <Ids kind={kind} id={id} />
          <button name="outcome" value="spam" disabled={pending} className="min-h-11 cursor-pointer text-ink-600 underline underline-offset-4 hover:text-ink">
            Not a real customer? Hide them
          </button>
        </form>
      )}
    </Card>
  );
}

export function NoteForm({ kind, id }: Props) {
  const [state, action, pending] = useActionState<SaveState, FormData>(addNoteAction, null);
  const box = useRef<HTMLTextAreaElement>(null);
  const draft = useRef("");

  // React empties the box after every send. Put the words back if saving failed.
  useEffect(() => {
    if (state?.error && box.current) box.current.value = draft.current;
  }, [state]);

  return (
    <form
      action={(f) => {
        draft.current = String(f.get("note") ?? "");
        action(f);
      }}
      className="mt-4"
    >
      <Ids kind={kind} id={id} />
      <label htmlFor="note" className="sr-only">
        Write a note
      </label>
      <textarea ref={box} id="note" name="note" rows={2} maxLength={NOTE_MAX} placeholder="Example: Has a piano. Call after 5." className={field} />
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} className={btnPlain}>
          {pending ? "Saving…" : "Save note"}
        </button>
        <p role="status" className="font-bold">
          {!pending && state?.message}
        </p>
      </div>
    </form>
  );
}
