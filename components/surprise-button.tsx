"use client";

import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { ShuffleIcon } from "./icons";

const RING = "M50,50 m-39,0 a39,39 0 1,1 78,0 a39,39 0 1,1 -78,0";

/** A round amber button inside a slowly turning ring of text. Picks any quote at random. */
export function SurpriseButton({ ids }: { ids: readonly string[] }) {
  const router = useRouter();

  const surprise = () => {
    if (ids.length === 0) return;
    const id = ids[Math.floor(Math.random() * ids.length)];
    if (id) router.push(`/q/${encodeURIComponent(id)}`);
  };

  return (
    <div className="relative grid size-36 shrink-0 place-items-center sm:size-40">
      <svg viewBox="0 0 100 100" className="absolute inset-0 animate-spin-slow" aria-hidden="true" focusable="false">
        <defs>
          <path id="surprise-ring" d={RING} />
        </defs>
        <text className="fill-bone-dim font-dot" fontSize="6.6">
          <textPath href="#surprise-ring" textLength="245" lengthAdjust="spacing">
            SURPRISE ME · おまかせ · SURPRISE ME · おまかせ ·
          </textPath>
        </text>
      </svg>
      <motion.button
        type="button"
        onClick={surprise}
        disabled={ids.length === 0}
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.9 }}
        transition={{ type: "spring", stiffness: 420, damping: 14 }}
        className="relative flex size-24 flex-col items-center justify-center gap-1 rounded-full bg-amber text-ink shadow-[3px_3px_0_0_var(--color-ember)] disabled:opacity-50 sm:size-26"
      >
        <ShuffleIcon className="size-6" />
        <span className="text-xs font-bold leading-none">Surprise me</span>
      </motion.button>
    </div>
  );
}
