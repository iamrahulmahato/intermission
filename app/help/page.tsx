import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Need to talk to someone?",
  description: "Free, confidential helplines in your country, and what to do if you're in danger right now.",
  alternates: { canonical: "/help" },
};

export default function HelpPage() {
  return (
    <article className="mx-auto max-w-2xl px-4 pb-20 pt-10 sm:px-6 sm:pt-16">
      <p className="slate text-bone-faint">
        <span lang="ja">相談</span> · Help
      </p>
      <h1 className="mt-2 font-display text-4xl leading-tight sm:text-5xl">Need to talk to someone?</h1>
      <p className="mt-5 text-lg leading-relaxed text-bone-dim">
        You don&apos;t have to carry this by yourself. Talking to a real person can help, even if you
        don&apos;t know what to say yet.
      </p>

      <section className="mt-10 rounded-3xl border border-amber/40 bg-ink-2 p-6 sm:p-8" aria-labelledby="helpline-title">
        <h2 id="helpline-title" className="font-display text-2xl">
          Find a helpline near you
        </h2>
        <p className="mt-3 leading-relaxed text-bone-dim">
          {site.helpline.name} lists free, confidential helplines in your country. You can usually call,
          text, or chat, and you can look for one that fits what&apos;s on your mind.
        </p>
        <a
          href={site.helpline.url}
          className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-amber px-6 font-bold text-ink shadow-[3px_3px_0_0_var(--color-ember)] transition-transform hover:-translate-y-px"
          rel="noreferrer"
        >
          Open findahelpline.com
          <span aria-hidden="true">→</span>
        </a>
      </section>

      <section className="mt-8 rounded-3xl border border-line p-6 sm:p-8" aria-labelledby="danger-title">
        <h2 id="danger-title" className="font-display text-2xl">
          If you&apos;re in danger right now
        </h2>
        <p className="mt-3 leading-relaxed text-bone-dim">
          If you might hurt yourself, or you&apos;re in immediate danger, please contact your local
          emergency services now. For example: 911 in the US and Canada, 112 across Europe and in India,
          999 in the UK, and 000 in Australia.
        </p>
      </section>

      <section className="mt-8 px-1" aria-labelledby="not-emergency-title">
        <h2 id="not-emergency-title" className="font-display text-xl">
          If it&apos;s not an emergency
        </h2>
        <p className="mt-3 leading-relaxed text-bone-dim">
          It can help to tell someone you trust how you&apos;ve been feeling: a friend, someone in your
          family, or a doctor. It&apos;s okay if the first try is short or awkward.
        </p>
      </section>

      <section className="mt-10 border-t border-line pt-8 px-1" aria-labelledby="about-site-title">
        <h2 id="about-site-title" className="font-display text-xl">
          About this site
        </h2>
        <p className="mt-3 leading-relaxed text-bone-dim">
          {site.name} shares quotes from movies, series and anime. It can be a small comfort, but it
          isn&apos;t therapy or medical care, and it can&apos;t replace talking to a professional.
        </p>
        <Link href="/#moods" className="mt-6 inline-flex min-h-11 items-center text-sm text-bone underline decoration-line underline-offset-4">
          Back to the quotes
        </Link>
      </section>
    </article>
  );
}
