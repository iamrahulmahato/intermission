import { MOODS } from "@/lib/moods";

function Row() {
  return (
    <div className="flex shrink-0 items-center gap-6 pr-6">
      {MOODS.map((mood) => (
        <span key={mood.slug} className="flex items-center gap-3 whitespace-nowrap">
          <span lang="ja" className="font-display text-lg" style={{ color: mood.color }}>
            {mood.ja}
          </span>
          <span className="font-display text-lg uppercase tracking-wide text-bone/85">{mood.label}</span>
          <span className="text-bone-faint">✦</span>
        </span>
      ))}
    </div>
  );
}

/** A slow strip of every mood, in Japanese and English. Decorative, pauses on hover. */
export function MoodMarquee() {
  return (
    <div aria-hidden="true" className="relative overflow-hidden border-y border-line bg-ink-2 py-3">
      <div className="flex w-max animate-marquee hover:[animation-play-state:paused]">
        <Row />
        <Row />
      </div>
    </div>
  );
}
