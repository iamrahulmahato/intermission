import { MOODS, type MoodSlug } from "@/lib/moods";

/**
 * Hint words and phrases for each mood. They only pre-fill the review form;
 * the owner still decides. Phrases ("give up") are stronger signals than
 * single words and count double. Words that appear in almost every line
 * ("life", "better", "great") are left out on purpose.
 */
const MOOD_HINTS: Record<MoodSlug, readonly string[]> = {
  heartbreak: [
    "love", "loved", "loving", "loves", "lover", "heart", "hearts", "heartbreak", "breakup", "apart", "kiss", "romance",
    "in love", "fall in love", "falling in love", "broken heart", "left me", "move on", "moving on", "let you go", "let her go",
    "let him go", "break up", "broke up",
  ],
  "feeling-low": [
    "sad", "sadness", "sorrow", "grief", "cry", "cried", "crying", "tears", "pain", "hurt", "hurts", "smile", "smiling",
    "happy", "happiness", "joy", "laugh", "laughter", "hope", "hopes", "sunshine", "rain", "storm", "tomorrow", "brighter",
    "bad day", "cheer up", "feel better", "it gets better", "be okay", "be alright",
  ],
  "left-behind": [
    "behind", "slow", "late", "someday", "progress", "ahead", "grow", "growing", "beginning", "waiting",
    "catch up", "one day", "too late", "never too late", "start over", "one step", "step by step", "keep walking",
    "your own pace", "in time", "everyone else", "grow up", "first step",
  ],
  lonely: [
    "alone", "lonely", "loneliness", "friend", "friends", "friendship", "nobody", "together", "family", "belong",
    "home", "stranger", "strangers", "no one", "by myself", "on my own", "each other", "not alone", "by your side",
    "with you", "anyone",
  ],
  failed: [
    "fail", "failed", "failure", "failing", "mistake", "mistakes", "lose", "losing", "defeat", "fall", "fell",
    "fallen", "rejected", "rejection", "loser", "quit", "practice", "get up", "stand up", "try again", "second chance",
    "keep trying", "fall down", "get back up",
  ],
  lost: [
    "future", "path", "road", "direction", "choose", "choice", "choices", "decide", "dream", "dreams", "purpose",
    "journey", "lost", "destiny", "fate", "wander", "find yourself", "meant to be", "where to go", "your way",
    "find your way", "who you are", "what you want",
  ],
  overthinking: [
    "think", "thinking", "thought", "thoughts", "worry", "worried", "worrying", "mind", "regret", "regrets", "afraid",
    "fear", "scared", "doubt", "nervous", "anxious", "anxiety", "calm", "peace", "overthink", "what if", "let go",
    "let it go", "too much",
  ],
  "missing-someone": [
    "miss", "missed", "missing", "memory", "memories", "remember", "gone", "forget", "forgotten", "goodbye", "father",
    "mother", "dad", "mom", "heaven", "see you again", "always with you", "never forget", "passed away", "last time",
    "say goodbye",
  ],
  "burnt-out": [
    "tired", "rest", "exhausted", "effort", "carry", "weight", "heavy", "breathe", "struggle", "struggling",
    "endure", "persevere", "patience", "burden", "sleep", "give up", "giving up", "never give up", "keep going",
    "keep moving", "keep fighting", "hold on", "carry on", "hard work", "slow down", "take a break", "one more",
  ],
  "not-enough": [
    "strong", "strength", "stronger", "weak", "weakness", "worth", "deserve", "talent", "special", "proud", "brave",
    "courage", "capable", "confidence", "compare", "yourself", "good enough", "not enough", "believe in yourself",
    "believe in you", "be yourself", "just as you are",
  ],
  perspective: [
    "life", "world", "truth", "meaning", "time", "people", "human", "humans", "understand", "learn", "learned",
    "change", "nothing", "everything", "reality", "wisdom", "freedom", "universe", "exist", "existence", "nature",
    "perspective", "point of view", "the truth", "the world", "in life", "the meaning",
  ],
};

/** Words that often mean a line is too dark for this site. A flag, not a verdict. */
const DARK_HINTS = [
  "kill", "killed", "killing", "kills", "die", "died", "dies", "dying", "dead", "death", "murder", "blood",
  "revenge", "vengeance", "avenge", "hate", "hatred", "suicide", "destroy", "corpse", "slaughter", "war",
  "despair", "worthless", "meaningless", "pathetic", "trash", "scum", "weakling", "fool", "fools", "insect",
] as const;

function normalize(text: string): string {
  return ` ${text.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim()} `;
}

/** Each matching single word counts 1, each matching phrase 2. */
function weightOf(haystack: string, hints: readonly string[]): number {
  return hints.reduce((sum, hint) => {
    const key = hint.replace(/[’']/g, "");
    return haystack.includes(` ${key} `) ? sum + (key.includes(" ") ? 2 : 1) : sum;
  }, 0);
}

type Scored = { slug: MoodSlug; order: number; score: number };

function scores(text: string): Scored[] {
  const haystack = normalize(text);
  return MOODS.map((mood, order) => ({ slug: mood.slug, order, score: weightOf(haystack, MOOD_HINTS[mood.slug]) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order);
}

/** A line about big questions is only tagged "perspective" when this clearly. */
const CLEAR_PERSPECTIVE = 3;

/**
 * Up to `max` moods for a line, strongest first. "Need perspective" is a
 * fallback: it's used when no other mood matches, or added when the line is
 * clearly reflective. A second mood must be at least half as strong as the first.
 */
export function suggestMoods(text: string, max = 2): MoodSlug[] {
  const all = scores(text);
  const perspective = all.find((entry) => entry.slug === "perspective")?.score ?? 0;
  const others = all.filter((entry) => entry.slug !== "perspective");

  if (others.length === 0) return perspective > 0 ? ["perspective"] : [];

  const top = others[0]!.score;
  const picks = others
    .filter((entry, index) => index === 0 || entry.score * 2 >= top)
    .slice(0, max)
    .map((entry) => entry.slug);
  if (perspective >= CLEAR_PERSPECTIVE && perspective >= top && picks.length < max) picks.push("perspective");
  return picks;
}

/**
 * How clearly a line fits its best mood. One common word is a weak signal (1);
 * a phrase or two different words is a fair guess (2 or more).
 */
export function moodStrength(text: string): number {
  return scores(text)[0]?.score ?? 0;
}

/** The dark hint words found in the text, so the reviewer knows why it was flagged. */
export function darkWords(text: string): string[] {
  const haystack = normalize(text);
  return DARK_HINTS.filter((word) => haystack.includes(` ${word} `));
}
