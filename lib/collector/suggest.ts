import { MOODS, type MoodSlug } from "@/lib/moods";

/**
 * Keyword hints for each mood. They only pre-fill the review form; the owner
 * still decides. Multi-word hints like "give up" match whole phrases.
 */
const MOOD_HINTS: Record<MoodSlug, readonly string[]> = {
  heartbreak: [
    "love", "loved", "loving", "loves", "in love", "heart", "hearts", "heartbreak", "broken heart", "breakup", "apart",
    "goodbye", "leave", "leaving", "left me", "romance", "kiss", "lover", "falling in love", "fall in love",
  ],
  "feeling-low": [
    "sad", "sadness", "sorrow", "grief", "cry", "cried", "crying", "tears", "pain", "hurt", "hurts", "smile", "smiling",
    "happy", "happiness", "joy", "laugh", "laughter", "hope", "hopes", "light", "sunshine", "rain", "bad day", "cheer up",
  ],
  "left-behind": [
    "behind", "slow", "pace", "catch up", "late", "others", "everyone else", "step", "steps", "one step", "walk",
    "keep walking", "someday", "one day", "wait", "waiting", "begin", "beginning", "start over", "too late", "never too late",
  ],
  lonely: [
    "alone", "lonely", "loneliness", "friend", "friends", "friendship", "nobody", "no one", "together", "by myself",
    "on my own", "family", "belong", "home", "stranger", "strangers", "company", "each other",
  ],
  failed: [
    "fail", "failed", "failure", "failing", "mistake", "mistakes", "lose", "losing", "defeat", "fall", "fell", "fallen",
    "get up", "stand up", "try again", "try", "trying", "tried", "rejected", "loser", "win", "practice", "second chance", "quit",
  ],
  lost: [
    "future", "path", "road", "direction", "choose", "choice", "choices", "decide", "dream", "dreams", "purpose",
    "journey", "meaning", "lost", "destiny", "fate", "find yourself", "who you are", "meant to be", "somewhere",
  ],
  overthinking: [
    "think", "thinking", "thought", "thoughts", "worry", "worried", "worrying", "mind", "regret", "afraid", "fear",
    "scared", "doubt", "what if", "nervous", "anxious", "calm", "peace", "question", "questions", "answer", "answers",
  ],
  "missing-someone": [
    "miss", "missed", "missing", "memory", "memories", "remember", "gone", "forget", "forgotten", "see you again",
    "goodbye", "father", "mother", "dad", "mom", "always with you", "never forget", "heaven",
  ],
  "burnt-out": [
    "tired", "rest", "give up", "giving up", "keep going", "keep moving", "exhausted", "effort", "hard work", "carry",
    "weight", "breathe", "struggle", "struggling", "keep fighting", "slow down", "sleep", "endure", "persevere",
  ],
  "not-enough": [
    "strong", "strength", "stronger", "weak", "weakness", "worth", "better", "enough", "believe", "yourself", "talent",
    "special", "proud", "brave", "courage", "hero", "deserve", "capable", "matter", "matters", "confidence", "great",
  ],
  perspective: [
    "life", "world", "truth", "true", "meaning", "time", "people", "human", "humans", "understand", "learn", "learned",
    "change", "nothing", "everything", "real", "reality", "why", "wisdom", "free", "freedom", "universe", "exist",
    "existence", "nature", "perspective", "point of view", "the way", "sometimes", "the only", "simple", "beauty",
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

function countHits(haystack: string, hints: readonly string[]): number {
  return hints.reduce((sum, hint) => (haystack.includes(` ${hint} `) ? sum + 1 : sum), 0);
}

function scores(text: string) {
  const haystack = normalize(text);
  return MOODS.map((mood, order) => ({ slug: mood.slug, order, score: countHits(haystack, MOOD_HINTS[mood.slug]) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order);
}

/** Up to `max` moods whose hints appear in the text, strongest first. */
export function suggestMoods(text: string, max = 3): MoodSlug[] {
  return scores(text)
    .slice(0, max)
    .map((entry) => entry.slug);
}

/**
 * How clearly a line fits its best mood: the number of different hint words
 * it matches. One common word ("life", "time") is a weak signal; two or more
 * is a fair guess.
 */
export function moodStrength(text: string): number {
  return scores(text)[0]?.score ?? 0;
}

/** The dark hint words found in the text, so the reviewer knows why it was flagged. */
export function darkWords(text: string): string[] {
  const haystack = normalize(text);
  return DARK_HINTS.filter((word) => haystack.includes(` ${word} `));
}
