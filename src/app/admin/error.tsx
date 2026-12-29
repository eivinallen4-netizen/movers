"use client";

export default function AdminError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <main className="mx-auto max-w-lg px-4 py-16">
      <h1 className="text-2xl font-bold">We couldn&apos;t load this right now</h1>
      <p className="mt-3 leading-7">
        Your customers are safe. This is usually a short internet or database hiccup, so wait a moment and try again.
      </p>
      <button type="button" onClick={() => retry()} className="mt-6 h-12 cursor-pointer bg-sky px-6 font-bold hover:bg-sky-600">
        Try again
      </button>
    </main>
  );
}
