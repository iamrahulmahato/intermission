import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description: `Why ${site.name} exists, how quotes are chosen, and credits for every data and image source.`,
  alternates: { canonical: "/about" },
};

const linkClass = "text-bone underline decoration-line underline-offset-4 hover:decoration-bone";

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-2xl px-4 pb-20 pt-10 sm:px-6 sm:pt-16">
      <p className="slate text-bone-faint">
        <span lang="ja">{site.nameJa}</span> · About
      </p>
      <h1 className="mt-2 font-display text-4xl leading-tight sm:text-5xl">Why this exists</h1>

      <div className="mt-6 space-y-4 text-lg leading-relaxed text-bone-dim">
        <p>
          {site.taglineStart} {site.taglineEnd} When a day goes badly, a line from a film or a show you love
          can say what you can&apos;t. This site is a quiet place to find one.
        </p>
        <p>
          It was made by a cinephile and anime fan, for fun. It&apos;s free and non-commercial, with no
          accounts, no ads, and no tracking. The quotes you save stay in your own browser.
        </p>
      </div>

      <section className="mt-12" aria-labelledby="name-title">
        <h2 id="name-title" className="font-display text-2xl">
          The name
        </h2>
        <p className="mt-3 leading-relaxed text-bone-dim">
          An intermission is the pause between the two halves of a film. In Japanese,{" "}
          <span lang="ja">{site.nameJa}</span> (makuai) is the break between acts. If you&apos;re here, you&apos;re
          somewhere in the middle. That&apos;s not the end.
        </p>
      </section>

      <section className="mt-12" aria-labelledby="quotes-title">
        <h2 id="quotes-title" className="font-display text-2xl">
          How quotes are chosen
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-bone-dim marker:text-amber">
          <li>Every quote is real and word-for-word, credited to the character, title, and year.</li>
          <li>Anime quotes use the official English subtitles or dub, and say which.</li>
          <li>Lines are picked to leave you a little lighter, never to glamorize giving up or getting even.</li>
          <li>Quotes from big twists are marked as spoilers and stay blurred until you tap them.</li>
        </ul>
      </section>

      <section className="mt-12" aria-labelledby="credits-title">
        <h2 id="credits-title" className="font-display text-2xl">
          Credits
        </h2>
        <div className="mt-4 rounded-3xl border border-line bg-ink-2 p-6">
          <a href={site.tmdb.url} rel="noreferrer" className="inline-flex rounded-sm">
            <Image src="/tmdb-logo.svg" alt="TMDB" width={123} height={16} unoptimized />
          </a>
          <p className="mt-3 text-sm leading-relaxed text-bone-dim">
            Stills, posters, and taglines come from{" "}
            <a href={site.tmdb.url} rel="noreferrer" className={linkClass}>
              The Movie Database (TMDB)
            </a>
            . {site.tmdb.notice}
          </p>
        </div>
        <ul className="mt-4 space-y-3 leading-relaxed text-bone-dim">
          <li>
            Anime artwork and cover colors come from the{" "}
            <a href="https://anilist.co" rel="noreferrer" className={linkClass}>
              AniList
            </a>{" "}
            API.
          </li>
          <li>
            Some movie quotes were first found on{" "}
            <a href="https://en.wikiquote.org" rel="noreferrer" className={linkClass}>
              Wikiquote
            </a>
            . That text is shared under{" "}
            <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="noreferrer" className={linkClass}>
              CC BY-SA 4.0
            </a>
            , and each of those quotes links to its source page.
          </li>
          <li>
            Some anime quotes were first found through{" "}
            <a href="https://animechan.io" rel="noreferrer" className={linkClass}>
              Animechan
            </a>
            .
          </li>
          <li>
            Some series quotes were first found through fan-made quote collections:{" "}
            <a href="https://github.com/yogeshwaran01/web-series-quotes" rel="noreferrer" className={linkClass}>
              Web Series Quotes
            </a>
            , the{" "}
            <a href="https://github.com/shadowoff09/lucifer-quotes" rel="noreferrer" className={linkClass}>
              Lucifer
            </a>
            ,{" "}
            <a href="https://github.com/shadowoff09/strangerthings-quotes" rel="noreferrer" className={linkClass}>
              Stranger Things
            </a>{" "}
            and{" "}
            <a href="https://github.com/shadowoff09/bcs-quotes" rel="noreferrer" className={linkClass}>
              Better Call Saul
            </a>{" "}
            quote APIs, and the{" "}
            <a href="https://github.com/jamesseanwright/ron-swanson-quotes" rel="noreferrer" className={linkClass}>
              Ron Swanson Quotes
            </a>{" "}
            API.
          </li>
          <li>Many quotes come from the site owner&apos;s own collection of screenshots, typed up and checked by hand.</li>
          <li>
            Type: Dela Gothic One, Zen Kaku Gothic New, and DotGothic16, all under the SIL Open Font License.
          </li>
          <li>
            Built with{" "}
            <a href="https://nextjs.org" rel="noreferrer" className={linkClass}>
              Next.js
            </a>{" "}
            and{" "}
            <a href="https://motion.dev" rel="noreferrer" className={linkClass}>
              Motion
            </a>
            .
          </li>
        </ul>
        <p className="mt-6 text-sm leading-relaxed text-bone-faint">
          All quotes, stills, and posters belong to their rights holders. {site.name} isn&apos;t affiliated
          with any studio, publisher, or streaming service.
        </p>
      </section>

      <p className="mt-12 text-bone-dim">
        If things feel like too much right now,{" "}
        <Link href="/help" className={linkClass}>
          here&apos;s how to reach someone
        </Link>
        .
      </p>
    </article>
  );
}
