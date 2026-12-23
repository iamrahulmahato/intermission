/**
 * What a quote page looks like for the moment before its data arrives:
 * letterbox bars, a dim gradient, and quiet placeholders. Nothing animates.
 */
export function StageFallback({ label = "Loading a quote" }: { label?: string }) {
  return (
    <div className="relative" role="status" aria-label={label}>
      <div aria-hidden="true" className="fixed inset-0 z-0 bg-[radial-gradient(120%_80%_at_70%_15%,rgb(242_165_65/0.14)_0%,transparent_60%),linear-gradient(180deg,#1c1916_0%,#0d0c0b_100%)]" />
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[5]">
        <div className="absolute inset-x-0 top-0 h-[5svh] bg-ink sm:h-[7svh]" />
        <div className="absolute inset-x-0 bottom-0 h-[5svh] bg-ink sm:h-[7svh]" />
      </div>
      <div aria-hidden="true" className="relative z-10 mx-auto flex min-h-[calc(100svh-4.75rem)] max-w-6xl flex-col px-4 pb-10 pt-6 sm:px-6 sm:pt-10">
        <div className="h-3 w-24 rounded-full bg-bone/10" />
        <div className="mt-3 h-10 w-56 rounded-xl bg-bone/10 sm:h-12 sm:w-80" />
        <div className="flex-1" />
        <div className="mx-auto w-full max-w-2xl space-y-3">
          <div className="mx-auto h-6 w-11/12 rounded-lg bg-bone/10" />
          <div className="mx-auto h-6 w-9/12 rounded-lg bg-bone/10" />
          <div className="mx-auto mt-6 h-4 w-48 rounded-full bg-bone/5" />
        </div>
        <div className="mx-auto mt-10 flex gap-2">
          <div className="h-12 w-36 rounded-full bg-amber/25" />
          <div className="h-12 w-24 rounded-full bg-bone/10" />
          <div className="h-12 w-24 rounded-full bg-bone/10" />
        </div>
      </div>
    </div>
  );
}
