import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd, absoluteUrl } from "@/components/json-ld";
import { MakerNote } from "@/components/maker-note";
import { MoodCard } from "@/components/mood-card";
import { QuoteOfTheDay } from "@/components/quote-of-the-day";
import { Sun } from "@/components/sun";
import { SurpriseButton } from "@/components/surprise-button";
import { MOODS, moodNumber } from "@/lib/moods";
import { allQuotes } from "@/lib/quotes";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function HomePage() {
  const ids = allQuotes.map((quote) => quote.id);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: site.name,
          alternateName: site.nameJa,
          url: absoluteUrl("/"),
          description: site.description,
          inLanguage: "en",
        }}
      />
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-28 top-10 w-[21rem] opacity-35 sm:-right-10 sm:top-6 sm:w-[30rem] sm:opacity-55 lg:right-[4%] lg:opacity-90">
          <Sun id="hero-sun" className="sun-rise w-full" />
        </div>
        <span
          aria-hidden="true"
          lang="ja"
          className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 font-display text-7xl leading-none text-transparent [-webkit-text-stroke:1px_rgb(240_236_230/0.22)] [writing-mode:vertical-rl] lg:block"
        >
          {site.nameJa}
        </span>

        <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-10 sm:px-6 sm:pt-16">
          {/* Also scales with screen height, and the cap keeps it to three lines on desktop, so the whole hero fits on a laptop screen. */}
          <h1 className="max-w-4xl font-display text-[length:clamp(2.6rem,min(1.1rem_+_6.6vw,34svh_-_10.25rem),5.75rem)] leading-[0.98] tracking-tight [text-shadow:0_2px_30px_rgb(13_12_11/0.6)]">
            {site.taglineStart}
            <span className="mt-2 block text-amber">{site.taglineEnd}</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-bone-dim">
            Pick what you&apos;re going through, and sit with a line from a movie, series or anime that gets
            it. No sign-up, nothing to fix. Just a short break.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-6">
            <SurpriseButton ids={ids} />
            <div className="flex flex-col gap-2">
              <a
                href="#moods"
                className="inline-flex min-h-12 items-center gap-2 rounded-full bg-bone px-5 font-bold text-ink shadow-[3px_3px_0_0_var(--color-ember)] transition-transform hover:-translate-y-px"
              >
                Pick a feeling
                <span aria-hidden="true">↓</span>
              </a>
              <Link href="/titles" className="inline-flex min-h-11 items-center px-2 text-sm text-bone-dim underline decoration-line underline-offset-4 hover:text-bone">
                Or browse by title
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section id="moods" aria-labelledby="moods-title" className="mx-auto max-w-6xl scroll-mt-6 px-4 py-14 sm:px-6">
        <h2 id="moods-title" className="font-display text-3xl sm:text-4xl">
          What are you going through?
        </h2>
        <p className="mt-2 max-w-xl text-bone-dim">
          Pick the one that&apos;s closest. There&apos;s no wrong answer, and you can always pick another.
        </p>
        <ul className="mt-8 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-5">
          {MOODS.map((mood, index) => {
            // An odd card out gets the whole last row, so the grid never ends with a gap.
            const alone = index === MOODS.length - 1 && MOODS.length % 2 === 1;
            return (
              <li key={mood.slug} className={`grid ${alone ? "col-span-2 lg:col-span-5" : ""}`}>
                <MoodCard mood={mood} number={moodNumber(mood.slug)} wide={alone} />
              </li>
            );
          })}
        </ul>
      </section>

      <QuoteOfTheDay />
      <MakerNote />
    </>
  );
}
