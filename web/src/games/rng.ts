// A bit-for-bit port of kotlin.random.Random (XorWow), so a match seed gives the very same round on Android and here.
// Kotlin: Random(Long) = XorWow(seed.toInt(), seed shr 32); Random(Int) = XorWow(seed, seed shr 31).

export class Rnd {
  private x: number; private y: number; private z = 0; private w = 0; private v: number; private addend: number;
  constructor(s1: number, s2: number) {
    this.x = s1 | 0; this.y = s2 | 0; this.v = ~s1 | 0; this.addend = ((s1 << 10) ^ (s2 >>> 4)) | 0;
    for (let i = 0; i < 64; i++) this.int();
  }
  /** Random(seed: Long): the seed may be any integer up to 2^53 (match seeds times small factors are far below). */
  static long(seed: number) { return new Rnd(seed | 0, Math.floor(seed / 4294967296) | 0); }
  /** Random(seed: Int) */
  static int(seed: number) { return new Rnd(seed | 0, (seed | 0) >> 31); }

  /** nextInt() */
  int(): number {
    let t = this.x;
    t ^= t >>> 2;
    this.x = this.y; this.y = this.z; this.z = this.w;
    const v0 = this.v;
    this.w = v0;
    t = (t ^ (t << 1)) ^ v0 ^ (v0 << 4);
    this.v = t | 0;
    this.addend = (this.addend + 362437) | 0;
    return (t + this.addend) | 0;
  }
  bits(n: number): number { return n === 0 ? 0 : (this.int() >>> (32 - n)) & (-n >> 31); }
  /** nextInt(until) */
  next(until: number): number {
    if (until <= 0) throw new Error("until must be positive");
    if ((until & -until) === until) return this.bits(31 - Math.clz32(until));
    let bits: number, v: number;
    do { bits = this.int() >>> 1; v = bits % until; } while (((bits - v + (until - 1)) | 0) < 0);
    return v;
  }
  /** nextInt(from, until) */
  range(from: number, until: number) { return from + this.next(until - from); }
  /** nextFloat(): 24 random bits, as a 32-bit float */
  float(): number { return this.bits(24) / 16777216; }
  /** nextBoolean() */
  bool(): boolean { return this.bits(1) !== 0; }
  /** nextDouble() */
  double(): number { return (this.bits(26) * 134217728 + this.bits(27)) / 9007199254740992; }
}

/** Iterable.shuffled(random): Fisher-Yates from the end, exactly as kotlin.collections does it. */
export function shuffled<T>(items: Iterable<T>, r: Rnd): T[] {
  const a = [...items];
  for (let i = a.length - 1; i >= 1; i--) { const j = r.next(i + 1); const t = a[j]; a[j] = a[i]; a[i] = t; }
  return a;
}
export const f32 = Math.fround;
