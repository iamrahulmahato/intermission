import Image from "next/image";
import Link from "next/link";
import { site } from "@/lib/site";
import { HelpLink } from "./help-link";
import { HeartIcon } from "./icons";

const links = [
  { href: "/#moods", label: "Moods" },
  { href: "/titles", label: "Titles" },
  { href: "/favorites", label: "Saved" },
  { href: "/help", label: "Help" },
  { href: "/about", label: "About" },
];

export function SiteFooter() {
  return (
    <footer className="relative z-10 border-t border-line bg-ink">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.2fr_1fr]">
        <div className="space-y-3">
          <HelpLink />
          <p className="max-w-md text-sm leading-relaxed text-bone-dim">
            You don&apos;t have to sit with it alone. Free, confidential helplines in your country are a
            tap away.
          </p>
        </div>

        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-1 gap-y-1 md:justify-end">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-flex min-h-11 items-center rounded-full px-3 text-sm text-bone-dim hover:text-bone"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="space-y-3 border-t border-line pt-6 text-xs leading-relaxed text-bone-faint md:col-span-2">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <a href={site.tmdb.url} className="inline-flex shrink-0 rounded-sm py-1" rel="noreferrer">
              <Image src="/tmdb-logo.svg" alt="TMDB" width={92} height={12} unoptimized />
            </a>
            <span>{site.tmdb.notice}</span>
          </p>
          <p>
            Anime art and colors from{" "}
            <a href="https://anilist.co" rel="noreferrer" className="underline decoration-line underline-offset-4 hover:text-bone">
              AniList
            </a>
            . Free, no ads, no tracking. Your saved quotes stay on this device.
          </p>
          <p>
            <span lang="ja" aria-hidden="true" className="font-display text-ember">
              {site.nameJa}
            </span>{" "}
            {site.name}: a short break in the middle of a hard day.
          </p>
          <p className="flex flex-wrap items-center gap-x-1.5 text-sm text-bone-dim">
            Made with
            <HeartIcon filled className="size-4 text-ember" />
            <span className="sr-only">love</span>
            by
            <a
              href={site.maker.instagramUrl}
              rel="noreferrer"
              className="inline-flex min-h-11 items-center font-bold text-bone underline decoration-line underline-offset-4 hover:decoration-bone"
            >
              @{site.maker.instagram}
              <span className="sr-only"> on Instagram</span>
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
