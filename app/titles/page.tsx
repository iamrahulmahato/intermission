import type { Metadata } from "next";
import { TitlesGrid } from "@/components/titles-grid";
import { getAllTitleViews } from "@/lib/quotes/views";

export const metadata: Metadata = {
  title: "Browse quotes by movie, series and anime",
  description: "Every movie, series and anime with quotes on the site.",
  alternates: { canonical: "/titles" },
};

export default async function TitlesPage() {
  const titles = await getAllTitleViews();
  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
      <p className="slate text-bone-faint">
        <span lang="ja">作品</span> · Titles
      </p>
      <h1 className="mt-2 font-display text-4xl sm:text-5xl">Browse by title</h1>
      <p className="mt-3 max-w-lg text-bone-dim">
        Every film, series and anime with a line on the site. Pick one you love, or one you&apos;ve been
        meaning to watch.
      </p>
      <div className="mt-8">
        <TitlesGrid titles={titles} />
      </div>
    </div>
  );
}
