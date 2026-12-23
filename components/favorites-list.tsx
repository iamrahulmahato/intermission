"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import type { QuoteView } from "@/lib/quotes/views";
import { useFavorites } from "@/lib/storage/favorites";
import { PopAndFizz } from "./pop-and-fizz";
import { QuoteCard } from "./quote-card";

const noop = () => () => {};

/** False while the server-rendered HTML is showing, true once React runs in the browser. */
function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false);
}

export function FavoritesList({ quotes, showDevBadges }: { quotes: QuoteView[]; showDevBadges: boolean }) {
  const hydrated = useHydrated();
  const { ids } = useFavorites();
  const byId = useMemo(() => new Map(quotes.map((quote) => [quote.id, quote])), [quotes]);
  const saved = ids.flatMap((id) => byId.get(id) ?? []);
  const missing = ids.length - saved.length;

  if (!hydrated) {
    return <div className="h-64 rounded-[1.75rem] border border-line bg-ink-2" aria-hidden="true" />;
  }

  if (saved.length === 0) {
    return (
      <section className="rounded-[2rem] border border-line bg-ink-2 p-6 text-center sm:p-10">
        <PopAndFizz className="mx-auto w-56 sm:w-64" />
        <h2 className="mt-2 font-display text-2xl">Nothing saved yet.</h2>
        <p className="mx-auto mt-2 max-w-sm text-bone-dim">
          When a line hits home, tap Save and it will wait for you here. It stays on this device only.
        </p>
        <Link
          href="/#moods"
          className="mt-6 inline-flex min-h-12 items-center rounded-full bg-amber px-5 font-bold text-ink shadow-[3px_3px_0_0_var(--color-ember)]"
        >
          Find a quote
        </Link>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-bone-dim" aria-live="polite">
        {saved.length === 1 ? "1 quote saved" : `${saved.length} quotes saved`} on this device.
        {missing > 0 ? ` ${missing} saved ${missing === 1 ? "quote is" : "quotes are"} no longer on the site.` : ""}
      </p>
      <ul className="space-y-6">
        {saved.map((quote) => (
          <li key={quote.id}>
            <QuoteCard quote={quote} showDevBadge={showDevBadges} />
          </li>
        ))}
      </ul>
    </div>
  );
}
