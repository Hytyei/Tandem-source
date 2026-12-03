// Games that were endless between 2.3.0 and 2.4.0 and have a fixed length again since 2.5.0. A score from a
// longer round (an old app, or an old record) is scaled down. Migration 0012 does the same for stored scores.

/** Words, codes or hands a round has now. */
export const ROUND_LENGTH: Record<string, number> = { word: 3, code: 2, bj: 10 };
const BJ_START = 500;

/** [attempts] is how many words, codes or hands the round had (hits + misses). */
export function normalizeScore(game: string, score: number, attempts: number): number {
  const len = ROUND_LENGTH[game];
  if (!len || !(attempts > len)) return score;
  // the old Word Duel graded every word against the first one, so only one word of a long round was real
  if (game === "word") return Math.round(score / attempts);
  if (game === "bj") return Math.max(0, Math.round(BJ_START + (score - BJ_START) * len / attempts));
  return Math.round(score * len / attempts);
}
