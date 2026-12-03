// Scores of the games that got a fixed length again in 2.5.0 (src/scores.ts and migration 0012).
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
const { normalizeScore } = await import(new URL("../src/scores.ts", import.meta.url).href);
let fails = 0;
const ok = (name, cond, extra) => { console.log((cond ? "PASS " : "FAIL ") + name + (cond ? "" : " " + JSON.stringify(extra))); if (!cond) fails++; };

ok("a round within the new length is left alone", normalizeScore("word", 840, 1) === 840 && normalizeScore("word", 1500, 3) === 1500 && normalizeScore("bj", 1200, 10) === 1200);
ok("a longer word round counts as one word's worth", normalizeScore("word", 2754, 25) === 110 && normalizeScore("word", 2988, 5) === 598);
ok("code to two codes", normalizeScore("code", 1160, 4) === 580);
ok("blackjack scales what you won or lost, not the starting chips", normalizeScore("bj", 1500, 20) === 1000 && normalizeScore("bj", 0, 20) === 250);
ok("other games are never touched", normalizeScore("mole", 900, 80) === 900);

const db = new DatabaseSync(":memory:");
db.exec(fs.readFileSync(new URL("../schema.sql", import.meta.url), "utf8").replace(/^\s*raw_score INTEGER,.*\n/m, ""));
const match = (id, game) => db.prepare("INSERT INTO game_matches (id, couple_id, game, rounds, created_by, status, seed, created_at) VALUES (?, 'c', ?, 1, 'a', 'done', 1, 1)").run(id, game);
const score = (id, user, s, hits, misses, game) => {
  db.prepare("INSERT INTO game_scores (match_id, round, user_id, score, created_at) VALUES (?, 1, ?, ?, 1)").run(id, user, s);
  if (hits !== null) db.prepare("INSERT INTO game_perf (match_id, round, user_id, game, hits, misses) VALUES (?, 1, ?, ?, ?, ?)").run(id, user, game, hits, misses);
};
match("w", "word"); score("w", "a", 2754, 6, 19, "word"); score("w", "b", 840, 1, 0, "word");
match("c", "code"); score("c", "a", 1160, 3, 1, "code"); score("c", "b", 780, null, null, "code");
match("j", "bj"); score("j", "a", 1500, 12, 8, "bj"); score("j", "b", 400, 2, 4, "bj");
match("m", "mole"); score("m", "a", 900, 70, 10, "mole");
const sql = fs.readFileSync(new URL("../migrations/0012_game_lengths.sql", import.meta.url), "utf8");
db.exec(sql);
const got = Object.fromEntries(db.prepare("SELECT match_id || user_id AS k, score, raw_score FROM game_scores").all().map((r) => [r.k, [r.score, r.raw_score]]));
ok("the migration scales the long rounds and keeps the original", got.wa[0] === 110 && got.wa[1] === 2754 && got.ca[0] === 580 && got.ja[0] === 1000, got);
ok("it leaves short rounds, rounds without stats and other games", got.wb[0] === 840 && got.wb[1] === null && got.cb[0] === 780 && got.jb[0] === 400 && got.ma[0] === 900, got);
db.exec(sql.replace(/ALTER TABLE[^;]+;/, ""));
ok("running the update again changes nothing", db.prepare("SELECT score FROM game_scores WHERE match_id = 'w' AND user_id = 'a'").get().score === 110);
ok("it agrees with the server", got.wa[0] === normalizeScore("word", 2754, 25) && got.ja[0] === normalizeScore("bj", 1500, 20));

console.log(fails ? `\n${fails} FAILED` : "\nall passed");
process.exit(fails ? 1 : 0);
