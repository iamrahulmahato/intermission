import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AddQuoteForm } from "@/components/dev/add-quote-form";
import { isDevToolsEnabled } from "@/lib/dev/guard";
import { groupScreenshots, listScreenshotFiles } from "@/lib/dev/screenshots";

async function AddQuoteContent() {
  const groups = groupScreenshots(await listScreenshotFiles());
  return <AddQuoteForm groups={groups} tmdbEnabled={Boolean(process.env.TMDB_READ_TOKEN?.trim())} />;
}

export default function DevAddPage() {
  if (!isDevToolsEnabled()) notFound();
  return (
    <>
      <h1 className="font-display text-3xl sm:text-4xl">Add a quote</h1>
      <p className="mt-2 max-w-2xl text-bone-dim">
        Type the line exactly as it appears in the subtitle or dub, pick the title from TMDB, choose moods,
        and save. It goes straight into <code>data/quotes.json</code> with <code>verified: true</code>.
      </p>
      <div className="mt-8">
        <Suspense fallback={<p className="text-bone-faint">Loading your screenshots…</p>}>
          <AddQuoteContent />
        </Suspense>
      </div>
    </>
  );
}
