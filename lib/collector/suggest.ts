import { MOODS, type MoodSlug } from "@/lib/moods";

/**
 * Keyword hints for each mood. They only pre-fill the review form; the owner
 * still decides. Multi-word hints like "give up" match whole phrases.
 */
const MOOD_HINTS: Record<MoodSlug, readonly string[]> = {
  heartbreak: ["love", "loved", "loving", "heart", "heartbreak", "breakup", "apart", "goodbye", "leave", "leaving", "left me"],
  "feeling-low": ["sad", "sadness", "cry", "cried", "crying", "tears", "pain", "hurt", "hurts", "smile", "happy", "happiness", "hope", "light", "rain"],
  "left-behind": ["behind", "slow", "pace", "catch up", "late", "others", "everyone else", "step", "steps", "one step", "walk", "keep walking"],
  lonely: ["alone", "lonely", "loneliness", "friend", "friends", "nobody", "no one", "together", "by myself", "on my own"],
  failed: ["fail", "failed", "failure", "mistake", "mistakes", "lose", "losing", "defeat", "fall", "fell", "get up", "stand up", "try again", "rejected", "loser"],
  lost: ["future", "path", "road", "direction", "choose", "choice", "decide", "dream", "dreams", "purpose", "journey", "meaning", "lost"],
  overthinking: ["think", "thinking", "thought", "thoughts", "worry", "worried", "mind", "regret", "afraid", "fear", "doubt", "what if"],
  "missing-someone": ["miss", "missed", "missing", "memory", "memories", "remember", "gone", "forget", "forgotten", "see you again", "goodbye"],
  "burnt-out": ["tired", "rest", "give up", "keep going", "keep moving", "exhausted", "effort", "hard work", "carry", "weight", "breathe"],
  "not-enough": ["strong", "strength", "stronger", "weak", "weakness", "worth", "better", "enough", "believe", "yourself", "talent", "special", "proud"],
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

/** Up to `max` moods whose hints appear in the text, strongest first. */
export function suggestMoods(text: string, max = 3): MoodSlug[] {
  const haystack = normalize(text);
  return MOODS.map((mood, order) => ({ slug: mood.slug, order, score: countHits(haystack, MOOD_HINTS[mood.slug]) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, max)
    .map((entry) => entry.slug);
}

/** The dark hint words found in the text, so the reviewer knows why it was flagged. */
export function darkWords(text: string): string[] {
  const haystack = normalize(text);
  return DARK_HINTS.filter((word) => haystack.includes(` ${word} `));
}
