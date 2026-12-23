"use client";

import { motion } from "motion/react";

const ease = [0.22, 1, 0.36, 1] as const;

/** Cinema bars that slide in from the edges every time the quote changes. */
export function Letterbox({ cue }: { cue: string }) {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[5]">
      <motion.div
        key={`top-${cue}`}
        className="absolute inset-x-0 top-0 h-[5svh] origin-top bg-ink sm:h-[7svh]"
        initial={{ scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ duration: 0.6, ease }}
      />
      <motion.div
        key={`bottom-${cue}`}
        className="absolute inset-x-0 bottom-0 h-[5svh] origin-bottom bg-ink sm:h-[7svh]"
        initial={{ scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ duration: 0.6, ease, delay: 0.05 }}
      />
    </div>
  );
}
