import Link from "next/link";
import { site } from "@/lib/site";

/** The bone-colored pill: 幕間 in ember, the name in the display face. */
export function Logo() {
  return (
    <Link
      href="/"
      className="group inline-flex min-h-11 items-center gap-2 rounded-full bg-bone py-1.5 pl-3 pr-4 text-ink shadow-[3px_3px_0_0_var(--color-ember)] transition-transform duration-300 ease-(--ease-soft) hover:-translate-y-0.5 active:translate-y-0"
    >
      <span lang="ja" aria-hidden="true" className="shrink-0 whitespace-nowrap font-display text-base leading-none text-[#a63f1c]">
        {site.nameJa}
      </span>
      <span className="whitespace-nowrap font-display text-sm uppercase leading-none tracking-wide">{site.name}</span>
      <span className="sr-only">, home</span>
    </Link>
  );
}
