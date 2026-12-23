"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";
import type { Still } from "@/lib/media/resolve";
import { fnv1a } from "@/lib/quotes/ids";

export function accentGradient(accent: string): string {
  return [
    `radial-gradient(120% 80% at 72% 18%, ${accent}59 0%, transparent 62%)`,
    `radial-gradient(90% 70% at 8% 92%, ${accent}33 0%, transparent 66%)`,
    "linear-gradient(180deg, #1c1916 0%, #0d0c0b 100%)",
  ].join(", ");
}

/** Each quote drifts in its own direction, so consecutive stills don't move identically. */
function kenBurnsVars(seed: string): CSSProperties {
  const hash = fnv1a(seed);
  const x = ((hash % 7) - 3) * 0.7;
  const y = (((hash >>> 8) % 5) - 2) * 0.6;
  return { "--kb-x": `${x}%`, "--kb-y": `${y}%` } as CSSProperties;
}

type Props = {
  still: Still;
  accent: string;
  title: string;
  year: number;
  priority?: boolean;
  sizes?: string;
  kenBurns?: boolean;
  seed?: string;
  className?: string;
};

/**
 * The image behind a quote, sitting on a gradient in the accent color.
 * If the image fails to load, only the gradient remains: never a broken image.
 */
export function StillImage({
  still,
  accent,
  title,
  year,
  priority = false,
  sizes = "100vw",
  kenBurns = false,
  seed = title,
  className = "",
}: Props) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = still.source === "gradient" ? null : still.src;
  const showImage = src !== null && failedSrc !== src;

  const alt =
    still.source === "anilist-cover"
      ? `Cover art for ${title} (${year})`
      : still.source === "anilist-banner"
        ? `Banner art for ${title} (${year})`
        : `Still from ${title} (${year})`;

  return (
    <div
      className={`absolute inset-0 overflow-hidden ${className}`}
      style={{ background: accentGradient(accent) }}
    >
      {showImage ? (
        <div
          className={`absolute inset-0 ${kenBurns ? "ken-burns" : ""}`}
          style={kenBurns ? kenBurnsVars(seed) : undefined}
        >
          <Image
            src={src}
            alt={alt}
            fill
            {...(priority ? { preload: true, fetchPriority: "high" as const } : { loading: "lazy" as const })}
            sizes={sizes}
            unoptimized={still.source !== "tmdb"}
            onError={() => setFailedSrc(src)}
            className={`object-cover ${still.source === "anilist-banner" ? "object-[center_30%]" : ""}`}
          />
        </div>
      ) : null}
    </div>
  );
}
