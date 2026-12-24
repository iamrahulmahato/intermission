import Link from "next/link";
import { Logo } from "./logo";
import { SavedCount } from "./saved-count";

const linkClass =
  "inline-flex min-h-11 items-center rounded-full px-2 text-sm text-bone-dim transition-colors hover:bg-bone/10 hover:text-bone sm:px-3";

export function SiteHeader() {
  return (
    <header className="relative z-20">
      {/* On very narrow screens the links wrap under the logo, right-aligned. */}
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 pb-2 pt-[max(1rem,env(safe-area-inset-top))] sm:gap-3 sm:px-6"
      >
        <Logo />
        <ul className="ml-auto flex items-center gap-1">
          <li className="hidden sm:block">
            <Link href="/#moods" className={linkClass}>
              Moods
            </Link>
          </li>
          <li>
            <Link href="/titles" className={linkClass}>
              Titles
            </Link>
          </li>
          <li>
            <Link href="/favorites" className={linkClass}>
              Saved
              <SavedCount />
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}
