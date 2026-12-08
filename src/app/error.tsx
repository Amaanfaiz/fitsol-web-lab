"use client";

// Shown when a page throws unexpectedly (for example, the data store is unavailable).
// The header and navigation stay visible because they live in the root layout.
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : undefined;
  return (
    <div role="alert" className="mx-auto max-w-xl rounded-lg border border-danger-600/30 bg-danger-50 p-6">
      <h1 className="text-xl font-semibold text-danger-600">Something went wrong</h1>
      <p className="mt-2 text-ink">This page couldn’t load. Your data hasn’t been changed.</p>
      {digest && <p className="mt-1 text-sm text-ink-muted">Error reference: {digest}</p>}
      <button
        type="button"
        onClick={retry}
        className="mt-4 h-11 rounded-sm bg-brand-600 px-5 font-medium text-white hover:bg-brand-700"
      >
        Try again
      </button>
    </div>
  );
}
