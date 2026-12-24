import { cacheLife } from "next/cache";
import { makerNoteFor } from "@/lib/maker-note";
import { site } from "@/lib/site";
import { HeartIcon } from "./icons";
import { Sun } from "./sun";

async function getTodaysNote() {
  "use cache";
  cacheLife("hours");
  return makerNoteFor(new Date());
}

/** A few words from the person who made the site, changing once a day. */
export async function MakerNote() {
  const note = await getTodaysNote();
  return (
    <section aria-labelledby="maker-note-title" className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
      <h2 id="maker-note-title" className="font-display text-3xl sm:text-4xl">
        A note from {site.maker.name}
      </h2>
      <figure className="relative mt-6 overflow-hidden rounded-[2rem] border border-line bg-ink-2 px-6 py-10 sm:px-12 sm:py-14">
        <Sun id="note-sun" className="pointer-events-none absolute -bottom-24 -right-16 w-72 opacity-20 sm:w-96" />
        <blockquote className="relative max-w-3xl">
          <p className="text-balance text-2xl font-medium leading-snug text-bone sm:text-3xl">{note}</p>
        </blockquote>
        <figcaption className="relative mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-bone-dim">
          <HeartIcon filled className="size-4 text-ember" />
          <span>{site.maker.name}</span>
          <span aria-hidden="true">·</span>
          <a
            href={site.maker.instagramUrl}
            rel="noreferrer"
            className="inline-flex min-h-11 items-center underline decoration-line underline-offset-4 hover:text-bone"
          >
            @{site.maker.instagram}
            <span className="sr-only"> on Instagram</span>
          </a>
        </figcaption>
      </figure>
    </section>
  );
}
