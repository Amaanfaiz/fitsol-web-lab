import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-ink-muted">The page you’re looking for doesn’t exist or has moved.</p>
      <Link href="/" className="mt-4 inline-flex h-11 items-center rounded-sm bg-brand-600 px-5 font-medium text-white hover:bg-brand-700">
        Go to the dashboard
      </Link>
    </div>
  );
}
