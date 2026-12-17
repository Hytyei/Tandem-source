// Run with: node --experimental-strip-types src/games/golden.test.ts   (checks the port against Kotlin's numbers)
import { readFileSync } from "node:fs";
import { Rnd, shuffled } from "./rng.ts";
import { Candles, GlowGrid, TwoGates } from "./rules.ts";

const g = JSON.parse(readFileSync(new URL("./golden.json", import.meta.url), "utf8"));
let bad = 0, n = 0;
const eq = (label: string, a: unknown, b: unknown) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log("MISMATCH", label, "\n  got ", JSON.stringify(a), "\n  want", JSON.stringify(b)); } };
const near = (label: string, a: number[], b: number[]) => { n++; if (a.some((x, i) => Math.abs(x - b[i]) > 1e-6)) { bad++; console.log("MISMATCH", label, a, b); } };

for (const e of g.long) {
  const r = Rnd.long(e.seed);
  eq(`long ${e.seed} ints`, Array.from({ length: 8 }, () => r.int()), e.ints);
  eq(`long ${e.seed} bounded`, e.bounds.map((b: number) => Array.from({ length: 6 }, () => r.next(b))), e.bounded);
  near(`long ${e.seed} floats`, Array.from({ length: 6 }, () => r.float()), e.floats);
  eq(`long ${e.seed} bools`, Array.from({ length: 6 }, () => r.bool()), e.bools);
  eq(`long ${e.seed} shuf`, shuffled(Array.from({ length: 12 }, (_, i) => i), Rnd.long(e.seed)), e.shuf);
  eq(`long ${e.seed} shuf52`, shuffled(Array.from({ length: 104 }, (_, i) => i % 52), Rnd.long(e.seed)).slice(0, 20), e.shuf52);
}
for (const e of g.int) {
  const r = Rnd.int(e.seed);
  eq(`int ${e.seed} ints`, Array.from({ length: 6 }, () => r.int()), e.ints);
  eq(`int ${e.seed} b10`, Array.from({ length: 6 }, () => r.next(10)), e.b10);
}
for (const [k, v] of Object.entries<number[]>(g.rules.grid)) {
  const [s, r] = k.split("/"); const a = r.includes("a") ? 1 : 0;
  const round = parseInt(r, 10);
  eq(`grid ${k}`, [...GlowGrid.pattern(Number(s), round, a)].sort((x, y) => x - y), v);
}
for (const [k, v] of Object.entries<any[]>(g.rules.gates)) {
  const [s, i] = k.split("/").map(Number);
  const [l, r] = TwoGates.gates(s, i);
  eq(`gates ${k}`, [l, r, TwoGates.goesLeft(s, i), TwoGates.shifted(s, i)], v);
}
for (const [s, v] of Object.entries<any>(g.rules.candles)) {
  near(`candle start ${s}`, Candles.start(Number(s)), v.start);
  near(`candle burn ${s}`, Array.from({ length: 6 }, (_, c) => Candles.burnPerSecond(Number(s), c, 20000)), v.burn);
}
console.log(bad ? `${bad} of ${n} checks FAILED` : `all ${n} checks match Kotlin`);
process.exit(bad ? 1 : 0);
