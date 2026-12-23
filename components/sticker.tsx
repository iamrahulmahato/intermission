"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

/** A tilted sticker that drops in with a small spring, like a label slapped on a poster. */
export function Sticker({ children, rotate = -6, className = "" }: { children: ReactNode; rotate?: number; className?: string }) {
  return (
    <motion.span
      initial={{ y: -18, rotate: rotate - 10, opacity: 0 }}
      whileInView={{ y: 0, rotate, opacity: 1 }}
      viewport={{ once: true, amount: 0.6 }}
      transition={{ type: "spring", stiffness: 380, damping: 16 }}
      className={`inline-flex items-center gap-2 rounded-full border-2 border-ink bg-amber px-3 py-1 font-display text-xs uppercase tracking-wide text-ink shadow-[2px_2px_0_0_var(--color-ink)] ring-2 ring-bone/80 ${className}`}
    >
      {children}
    </motion.span>
  );
}
