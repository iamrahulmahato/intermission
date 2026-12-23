/** The soft gradient shown when there is no image, or while one loads. */
export function accentGradient(accent: string): string {
  return [
    `radial-gradient(120% 80% at 72% 18%, ${accent}59 0%, transparent 62%)`,
    `radial-gradient(90% 70% at 8% 92%, ${accent}33 0%, transparent 66%)`,
    "linear-gradient(180deg, #1c1916 0%, #0d0c0b 100%)",
  ].join(", ");
}
