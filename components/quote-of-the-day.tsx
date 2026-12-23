import { cacheLife } from "next/cache";
import Link from "next/link";
import { allQuotes } from "@/lib/quotes";
import { getQuoteView } from "@/lib/quotes/views";
import { pickForDay, utcDayKey } from "@/lib/select/daily";
import { NextIcon } from "./icons";
import { SaveButton, ShareButton, secondaryButton } from "./quote-actions";
import { QuoteFigure } from "./quote-figure";
import { Sticker } from "./sticker";
import { StillImage } from "./still-image";

/** The same quote for everyone on a given UTC day. Rechecked hourly so it turns over soon after midnight. */
async function getDailyQuote() {
  "use cache";
  cacheLife("hours");
  const now = new Date();
  const quote = pickForDay(allQuotes, now);
  return quote ? { view: await getQuoteView(quote), day: utcDayKey(now) } : null;
}

export async function QuoteOfTheDay() {
  const daily = await getDailyQuote();
  if (!daily) return null;
  const { view: quote, day } = daily;

  return (
    <section aria-labelledby="qotd-title" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <div>
          <p className="slate text-bone-faint">
            02 · <span lang="ja">今日</span>
          </p>
          <h2 id="qotd-title" className="mt-1 font-display text-3xl sm:text-4xl">
            Quote of the day
          </h2>
        </div>
        <Sticker>
          <time dateTime={day}>Today</time> · <span lang="ja">今日の一言</span>
        </Sticker>
      </div>

      <article className="relative isolate flex min-h-[30rem] flex-col justify-end overflow-hidden rounded-[2rem] border border-line sm:min-h-[34rem]">
        <StillImage
          still={quote.still}
          accent={quote.accent}
          title={quote.title}
          year={quote.year}
          sizes="(min-width: 1152px) 1152px, 100vw"
          className="-z-10"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(13_12_11/0.05)_0%,rgb(13_12_11/0.2)_30%,rgb(13_12_11/0.86)_58%,rgb(13_12_11/0.96)_100%)]"
        />
        <div className="px-5 pb-6 pt-40 sm:px-12 sm:pb-10">
          <QuoteFigure quote={quote} size="md" animate={false} />
          <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
            <Link
              href={`/q/${encodeURIComponent(quote.id)}`}
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-amber px-5 font-bold text-ink shadow-[3px_3px_0_0_var(--color-ember)] transition-transform hover:-translate-y-px"
            >
              Sit with it
              <NextIcon className="size-5" />
            </Link>
            <SaveButton quote={quote} />
            <ShareButton quote={quote} />
            <Link href={`/titles/${quote.titleSlug}`} className={secondaryButton}>
              More from {quote.title}
            </Link>
          </div>
        </div>
      </article>
    </section>
  );
}
