import Link from "next/link";

/** The calm, always-present way to find a person to talk to. */
export function HelpLink({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/help"
      className={`inline-flex min-h-11 items-center gap-2 rounded-full border border-amber/40 px-4 text-sm text-bone transition-colors hover:border-amber hover:bg-amber/10 ${className}`}
    >
      <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4 fill-amber">
        <path d="M10 17.5s-6.5-3.9-6.5-8.6A3.6 3.6 0 0 1 10 6.6a3.6 3.6 0 0 1 6.5 2.3c0 4.7-6.5 8.6-6.5 8.6Z" />
      </svg>
      Need to talk to someone?
    </Link>
  );
}
