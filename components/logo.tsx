import Link from "next/link";
import { site } from "@/lib/site";

// Sizes are in em of one fluid font size, so the whole pill shrinks on phones narrower than 400px.
export function Logo() {
  return (
    <Link
      href="/"
      className="group inline-flex min-h-11 items-center gap-[0.5em] rounded-full bg-bone py-[0.375em] pl-[0.75em] pr-[1em] text-[length:clamp(0.75rem,7.33vw_-_0.84rem,1rem)] text-ink shadow-[3px_3px_0_0_var(--color-ember)] transition-transform duration-300 ease-(--ease-soft) hover:-translate-y-0.5 active:translate-y-0"
    >
      <span lang="ja" aria-hidden="true" className="shrink-0 whitespace-nowrap font-display leading-none text-[#a63f1c]">
        {site.nameJa}
      </span>
      <span className="whitespace-nowrap font-display text-[length:0.875em] uppercase leading-none tracking-wide">{site.name}</span>
      <span className="sr-only">, home</span>
    </Link>
  );
}
