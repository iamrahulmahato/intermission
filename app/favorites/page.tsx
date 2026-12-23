import type { Metadata } from "next";
import { FavoritesList } from "@/components/favorites-list";
import { getAllQuoteViews } from "@/lib/quotes/views";

export const metadata: Metadata = {
  title: "Saved quotes",
  description: "The quotes you saved. They live only in this browser.",
  robots: { index: false },
};

export default async function FavoritesPage() {
  const quotes = await getAllQuoteViews();
  return (
    <div className="mx-auto max-w-3xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
      <p className="slate text-bone-faint">
        <span lang="ja">保存</span> · Saved
      </p>
      <h1 className="mt-2 font-display text-4xl sm:text-5xl">Your saved quotes</h1>
      <p className="mt-3 max-w-lg text-bone-dim">
        Kept in this browser only. No account, nothing sent anywhere.
      </p>
      <div className="mt-10">
        <FavoritesList quotes={quotes} showDevBadges={process.env.NODE_ENV === "development"} />
      </div>
    </div>
  );
}
