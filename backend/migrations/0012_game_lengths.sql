-- 2.5.0: Word Duel is three words, Code Breaker two codes and Blackjack ten hands again. Rounds from the
-- endless era (2.3.0 to 2.4.0) are scaled down to the new length, so old records don't tower over new ones. A long
-- Word Duel round counts as one word's worth: its later words were all graded against the first (a bug). Match winners stay as they were. The original score is kept in raw_score.
ALTER TABLE game_scores ADD COLUMN raw_score INTEGER;

UPDATE game_scores SET
  raw_score = score,
  score = (
    SELECT CASE m.game
      WHEN 'word' THEN CAST(ROUND(game_scores.score * 1.0 / (p.hits + p.misses)) AS INTEGER)
      WHEN 'code' THEN CAST(ROUND(game_scores.score * 2.0 / (p.hits + p.misses)) AS INTEGER)
      ELSE MAX(0, CAST(ROUND(500 + (game_scores.score - 500) * 10.0 / (p.hits + p.misses)) AS INTEGER))
    END
    FROM game_matches m JOIN game_perf p ON p.match_id = m.id
    WHERE m.id = game_scores.match_id AND p.round = game_scores.round AND p.user_id = game_scores.user_id
  )
WHERE raw_score IS NULL AND EXISTS (
  SELECT 1 FROM game_matches m JOIN game_perf p ON p.match_id = m.id
  WHERE m.id = game_scores.match_id AND p.round = game_scores.round AND p.user_id = game_scores.user_id
    AND ((m.game = 'word' AND p.hits + p.misses > 3) OR (m.game = 'code' AND p.hits + p.misses > 2) OR (m.game = 'bj' AND p.hits + p.misses > 10))
);
