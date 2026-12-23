import Link from "next/link";
import { PopAndFizz } from "@/components/pop-and-fizz";
import { secondaryButton } from "@/components/quote-actions";

export default function NotFound() {
  return (
    <section className="mx-auto flex max-w-xl flex-col items-center px-4 pb-20 pt-12 text-center sm:px-6">
      <PopAndFizz className="w-64 sm:w-80" />
      <p className="slate mt-4 text-bone-faint">404 · Lost reel</p>
      <h1 className="mt-2 font-display text-3xl leading-tight sm:text-4xl">This scene didn&apos;t make the final cut.</h1>
      <p className="mt-3 text-bone-dim">The page you were looking for isn&apos;t here. Pop and Fizz will save you a seat.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-2">
        <Link
          href="/"
          className="inline-flex min-h-12 items-center rounded-full bg-amber px-5 font-bold text-ink shadow-[3px_3px_0_0_var(--color-ember)]"
        >
          Back to the lobby
        </Link>
        <Link href="/#moods" className={secondaryButton}>
          Pick a feeling
        </Link>
      </div>
    </section>
  );
}
