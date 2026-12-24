export type Mood = {
  slug: string;
  label: string;
  line: string;
  /** Decorative Japanese label, shown next to the English one. */
  ja: string;
  /** Muted signal color. All pass 4.5:1 as text on the ink background. */
  color: string;
};

export const MOODS = [
  {
    slug: "heartbreak",
    label: "Heartbreak",
    line: "They left, and it still hurts.",
    ja: "失恋",
    color: "#E07A86",
  },
  {
    slug: "feeling-low",
    label: "Feeling low",
    line: "Everything feels heavy today.",
    ja: "落ち込み",
    color: "#7F9CD1",
  },
  {
    slug: "left-behind",
    label: "Left behind",
    line: "Everyone's moving ahead except me.",
    ja: "置いてけぼり",
    color: "#9DB86A",
  },
  {
    slug: "lonely",
    label: "Lonely",
    line: "I feel alone, even around people.",
    ja: "孤独",
    color: "#A391D6",
  },
  {
    slug: "failed",
    label: "Failed or rejected",
    line: "I tried, and it didn't work out.",
    ja: "挫折",
    color: "#E08A55",
  },
  {
    slug: "lost",
    label: "Lost",
    line: "I don't know where my life is going.",
    ja: "迷子",
    color: "#5FB3A9",
  },
  {
    slug: "overthinking",
    label: "Overthinking",
    line: "My mind won't switch off.",
    ja: "考えすぎ",
    color: "#D9B44A",
  },
  {
    slug: "missing-someone",
    label: "Missing someone",
    line: "I miss someone I can't get back.",
    ja: "会いたい",
    color: "#D6A2C8",
  },
  {
    slug: "burnt-out",
    label: "Burnt out",
    line: "I'm tired of trying.",
    ja: "燃え尽き",
    color: "#E36A4A",
  },
  {
    slug: "not-enough",
    label: "Not good enough",
    line: "Everyone seems better than me.",
    ja: "劣等感",
    color: "#CDB28C",
  },
  {
    slug: "perspective",
    label: "Need perspective",
    line: "I want to see things differently.",
    ja: "視点",
    color: "#8CC7D9",
  },
] as const satisfies readonly Mood[];

export type MoodSlug = (typeof MOODS)[number]["slug"];

export const MOOD_SLUGS = MOODS.map((mood) => mood.slug) as [
  MoodSlug,
  ...MoodSlug[],
];

export function isMoodSlug(value: string): value is MoodSlug {
  return (MOOD_SLUGS as readonly string[]).includes(value);
}

export function getMood(slug: string): (typeof MOODS)[number] | undefined {
  return MOODS.find((mood) => mood.slug === slug);
}

/** "01" to "10", used for the slate-style numbering. */
export function moodNumber(slug: MoodSlug): string {
  const index = MOODS.findIndex((mood) => mood.slug === slug);
  return String(index + 1).padStart(2, "0");
}
