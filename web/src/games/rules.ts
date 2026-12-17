// The rules of the 2.6.0 games, a port of data/GameRules.kt. Everything comes from the round's seed.
import { Rnd, f32, shuffled } from "./rng.ts";

const coerceAtLeast = (v: number, m: number) => Math.max(v, m);
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

export const GlowGrid = {
  side: (round: number) => (round < 3 ? 4 : 5),
  count: (round: number) => (round < 3 ? 3 + round : Math.min(round + 3, 12)),
  late: (round: number) => Math.max(round - 12, 0),
  showMs(round: number) { return coerceAtLeast(coerceAtLeast(1100 - round * 35, 650) + this.count(round) * 60 - this.late(round) * 60, 300); },
  answerMs(round: number) { return coerceAtLeast(4000 + this.count(round) * 900 - this.late(round) * 600, 1500); },
  pattern(seed: number, round: number, attempt: number): Set<number> {
    const cells = this.side(round) ** 2;
    return new Set(shuffled(range(cells), Rnd.long(seed * 41 + round * 1009 + attempt * 7)).slice(0, this.count(round)));
  },
};

export const TwoGates = {
  KINDS: 4, SHIFT: 8,
  limitMs: (i: number) => coerceAtLeast(coerceAtLeast(1800 - i * 28, 480) - Math.max(i - 60, 0) * 3, 120),
  gates(seed: number, i: number): [number, number] {
    const order = shuffled(range(this.KINDS), Rnd.long(seed * 31 + Math.trunc(i / this.SHIFT)));
    return [order[0], order[1]];
  },
  goesLeft: (seed: number, i: number) => Rnd.long(seed * 131 + i * 17).next(100) < 50,
  shifted(seed: number, i: number) { if (i <= 0) return false; const a = this.gates(seed, i), b = this.gates(seed, i - 1); return a[0] !== b[0] || a[1] !== b[1]; },
};

export const Candles = {
  COUNT: 6, TEND_BELOW: 0.7,
  burnPerSecond(seed: number, candle: number, ms: number) { const base = f32(f32(0.062) + f32(Rnd.long(seed * 53 + candle).float() * f32(0.05))); return f32(base * f32(1 + ms / 38000)); },
  start(seed: number): number[] { return shuffled(range(this.COUNT).map((i) => f32(0.55 + (0.45 * (i + 1)) / this.COUNT)), Rnd.long(seed * 59)); },
  points: (level: number) => (level >= 0.7 ? 0 : 5 + Math.trunc(((0.7 - level) / 0.7) * 15)),
};
