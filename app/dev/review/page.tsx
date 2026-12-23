import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ReviewList } from "@/components/dev/review-list";
import { isDevToolsEnabled } from "@/lib/dev/guard";
import { readCandidates } from "@/lib/dev/quotes-file";

async function ReviewContent() {
  const candidates = await readCandidates();
  return <ReviewList initial={candidates} />;
}

export default function DevReviewPage() {
  if (!isDevToolsEnabled()) notFound();
  return (
    <>
      <h1 className="font-display text-3xl sm:text-4xl">Review candidates</h1>
      <p className="mt-2 max-w-2xl text-bone-dim">
        These came from the collector. Some won&apos;t fit: skip anything bleak, cruel, or not word-for-word.
        Trim long speeches to the part you want, tag moods, and approve. Approved quotes move into{" "}
        <code>data/quotes.json</code>.
      </p>
      <div className="mt-8">
        <Suspense fallback={<p className="text-bone-faint">Loading candidates…</p>}>
          <ReviewContent />
        </Suspense>
      </div>
    </>
  );
}
