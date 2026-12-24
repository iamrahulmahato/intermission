"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";
import { accentGradient } from "@/lib/media/gradient";
import type { Still } from "@/lib/media/resolve";
import { fnv1a } from "@/lib/quotes/ids";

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

/** If the image fails to load, only the accent gradient shows. */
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
