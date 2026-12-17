// The pets, drawn in code in a soft kawaii style. A port of the Android PetArt.kt: everything is drawn in a 100 x 100 box
// (x from -50 to 50, the floor at y = 93) and scaled to fit.
import { Color, O, Path, Pt, Scope, Stroke, Style, alpha, css, hex, lerpC, lerpO, lum, radial, vertical, WHITE_C, BLACK_C, TRANSPARENT } from "./draw";

const { sin, cos, abs, max, sqrt } = Math;

export class PetPose {
  breathe = 0; blink = 0; happy = 0; lookX = 0; lookY = 0; tilt = 0; headDy = 0; earL = 0; earR = 0; tail = 0;
  mouth = 0; tongue = 0; paw = 0; knead = 0; squash = 0; hop = 0; cheeks = 0; nose = 0; wing = 0; droop = 0; sleep = 0; blush = 0;
  bodyS = 1; headS = 1; headDrop = 0; eyeS = 1;
  reset() {
    this.breathe = this.blink = this.happy = this.lookX = this.lookY = this.tilt = this.headDy = this.earL = this.earR = this.tail = 0;
    this.mouth = this.tongue = this.paw = this.knead = this.squash = this.hop = this.cheeks = this.nose = this.wing = this.droop = this.sleep = this.blush = 0;
  }
}

const OUTLINE = hex(0xff9e5a4b), OUTLINE_DARK = hex(0xff3e2a2b), EYE = hex(0xff2c1b20), PINK = hex(0xfff6a9b6), BLUSH = hex(0xffff8fa3), WHITE = hex(0xfffffcf8);

export type PetLook = {
  species: string; breed: string; fur: Color; light: Color; mark: Color; inner: Color; outline: Color; eye: Color | null; nose: Color;
  extra: Color; extra2: Color; extra3: Color; grow: number;
};
const shadeOf = (k: PetLook) => lerpC(k.fur, hex(0xff8a4a45), lum(k.fur) < 0.2 ? 0.18 : 0.26);

type Opt = { eye?: number; outline?: Color; inner?: number; nose?: number; x?: number; x2?: number; x3?: number };
export function petCoats(species: string, breed: string): PetLook[] {
  const L = (fur: number, light: number, mark: number, o: Opt = {}): PetLook => ({
    species, breed, fur: hex(fur), light: hex(light), mark: hex(mark), inner: hex(o.inner ?? 0xfff6b2ba), outline: o.outline ?? OUTLINE,
    eye: o.eye != null ? hex(o.eye) : null, nose: hex(o.nose ?? 0xfff08e9e), extra: hex(o.x ?? mark), extra2: hex(o.x2 ?? mark), extra3: hex(o.x3 ?? mark), grow: 1,
  });
  const dk = OUTLINE_DARK, dn = { nose: 0xff3a2626 };
  switch (breed) {
    case "persian": return [L(0xfff9f2ea, 0xffffffff, 0xffe9dccf), L(0xfff3dcbc, 0xfffbeedc, 0xffe2be92), L(0xffd8d8e2, 0xfff4f3f8, 0xffbdbdcb)];
    case "scottish": return [L(0xffcbbdb0, 0xffefe6dc, 0xffa8917f), L(0xfff0d5b2, 0xfffaeedd, 0xffd9af80), L(0xffb3b9c7, 0xffe3e6ee, 0xff8f97aa)];
    case "british": return [L(0xffa9b2c4, 0xffc9cfdb, 0xff8e98ad, { eye: 0xffe09a3e }), L(0xffc9b8c2, 0xffe2d6dc, 0xffad99a6, { eye: 0xffe09a3e }), L(0xffebd2b5, 0xfff7e8d5, 0xffd4b08a, { eye: 0xffe09a3e })];
    case "siamese": return [L(0xfff5e8d7, 0xfffbf4ea, 0xff6c4b3f, { eye: 0xff5b8fd9, outline: hex(0xff84513f) }), L(0xfff2ede8, 0xfffbf8f5, 0xff7d8598, { eye: 0xff5b8fd9 }), L(0xfff5e7d6, 0xfffbf3ea, 0xff9c7058, { eye: 0xff5b8fd9 })];
    case "ginger": return [L(0xfff3b16c, 0xfffce4c6, 0xffd97e3a), L(0xfff5d2a2, 0xfffceedc, 0xffe0a764), L(0xffc9a07e, 0xffeeddcb, 0xff8a6047)];
    case "tuxedo": return [L(0xff3b3641, 0xffffffff, 0xff2a262e, { outline: dk, inner: 0xffe9a0ac }), L(0xff7d808e, 0xffffffff, 0xff5e6170, { outline: hex(0xff5a4142) }), L(0xff5a4038, 0xffffffff, 0xff3e2c27, { outline: dk })];
    case "golden": return [L(0xffe9b36b, 0xfff8dfb4, 0xffd18f46, dn), L(0xfff2cf95, 0xfffbebd0, 0xffe0ae6c, dn), L(0xffd68b4c, 0xfff1c595, 0xffb56c35, dn)];
    case "shiba": return [L(0xffe4995a, 0xfffff5e8, 0xffc97b3f, dn), L(0xff3f3537, 0xfff6ebdd, 0xffd9a066, { outline: dk, nose: 0xff241818 }), L(0xffdaa674, 0xfffff4e6, 0xff9c6e48, dn)];
    case "corgi": return [L(0xffe6984f, 0xffffffff, 0xffc97a36, dn), L(0xff4a3f3f, 0xffffffff, 0xffd9985a, { outline: dk, nose: 0xff241818 }), L(0xffd9a36a, 0xffffffff, 0xffa87648, dn)];
    case "pomeranian": return [L(0xfff2b068, 0xfffce2be, 0xffdd9548, dn), L(0xfff6e2c4, 0xfffdf5ea, 0xffe6c9a0, dn), L(0xfffbf6f0, 0xffffffff, 0xffeadfd3, dn)];
    case "husky": return [L(0xff8f98a8, 0xffffffff, 0xff6e7788, { eye: 0xff79b5ec, nose: 0xff2e2a2e }), L(0xffba7b58, 0xffffffff, 0xff97603f, { eye: 0xff79b5ec, nose: 0xff5a3a30 }), L(0xff4d4d57, 0xffffffff, 0xff37373f, { eye: 0xff79b5ec, outline: dk, nose: 0xff241818 })];
    case "syrian": return [L(0xffeeb775, 0xfffff7ec, 0xffd69a55), L(0xfff4dcb8, 0xfffff9f0, 0xffe2bf8e), L(0xffda9b6b, 0xfffbeadb, 0xffb97a4d)];
    case "winterwhite": return [L(0xffb8b4c0, 0xffffffff, 0xff6f6a79), L(0xffaab4c9, 0xffffffff, 0xff6e7791), L(0xfff4f2f3, 0xffffffff, 0xffbab5be)];
    case "panda": return [L(0xffffffff, 0xffffffff, 0xff3b3641), L(0xffffffff, 0xffffffff, 0xff8a6a58), L(0xffffffff, 0xffffffff, 0xff7c7f8e)];
    case "robo": return [L(0xffdab58a, 0xffffffff, 0xffc09468), L(0xffe8cba8, 0xffffffff, 0xffcfaa80), L(0xffc7b6a4, 0xffffffff, 0xffa8957f)];
    case "hollandlop": return [L(0xffffffff, 0xffffffff, 0xfff1a65b), L(0xff8f6653, 0xffd9c2b1, 0xff6e4c3d), L(0xffc8b9c5, 0xffede5eb, 0xffa898a6)];
    case "dwarf": return [L(0xffffffff, 0xffffffff, 0xff5f4f4c), L(0xffa89f97, 0xffe6dfd8, 0xff847a72), L(0xff403b41, 0xffe9ddd0, 0xff2d292e, { outline: dk })];
    case "lionhead": return [L(0xfff4debc, 0xfffdf4e6, 0xffe2c192), L(0xffdaa170, 0xfff4dcc2, 0xff7c5949), L(0xffffffff, 0xffffffff, 0xffe8ded5)];
    case "rex": return [L(0xff906751, 0xffd8baa3, 0xff6e4c3b), L(0xff413b41, 0xffe8d9c7, 0xff2d292e, { outline: dk }), L(0xffeacaa6, 0xfff8ebdd, 0xffcfa67c)];
    case "budgie": return [L(0xff8dcb5f, 0xfff4e46f, 0xff2e2a30, { x: 0xff6ba347, x2: 0xffebd08a, x3: 0xff3f70a9 }), L(0xff7eb7e8, 0xffffffff, 0xff2e2a30, { x: 0xff5e93c9, x2: 0xffebd08a, x3: 0xff3d5f9d }), L(0xfff5e46b, 0xfffff6c9, 0xffc9b34e, { x: 0xffe6cf57, x2: 0xffebd08a, x3: 0xffd9c25a })];
    case "cockatiel": return [L(0xffa8a7ae, 0xfff6dc7b, 0xfff29b5a, { x: 0xff8f8d96, x2: 0xffb9aea8, x3: 0xff7e7c86 }), L(0xfffbf2d9, 0xfff7e18c, 0xfff29b5a, { x: 0xfff2e6c2, x2: 0xffe9c9b4, x3: 0xffefe2bc }), L(0xffc9c3bc, 0xfffbf4ec, 0xfff29b5a, { x: 0xffaea79f, x2: 0xffb9aea8, x3: 0xff9e978f })];
    case "lovebird": return [L(0xff80c66b, 0xfff6a06f, 0xffe8604c, { x: 0xff67ae57, x2: 0xffe8604c, x3: 0xff6aa9d9 }), L(0xff79b9e3, 0xfff4f1f1, 0xff3a3640, { x: 0xff5f9fcc, x2: 0xfff2c6c9, x3: 0xff4f86c0 }), L(0xfff4e06a, 0xfff7a86f, 0xffe8604c, { x: 0xffe7cf4f, x2: 0xffe8604c, x3: 0xfff2e7b8 })];
    default: return [L(0xffffc34b, 0xffff9140, 0xffff7a33, { x: 0xff6db56b, x2: 0xff3b3539, x3: 0xff4f90d2 }), L(0xffffd86a, 0xffffae5c, 0xffff8f3d, { x: 0xffffc34b, x2: 0xff3b3539, x3: 0xff6db56b }), L(0xff8bcb71, 0xffffc75a, 0xffe8604c, { x: 0xff5fa65d, x2: 0xff3b3539, x3: 0xff4f90d2 })];
  }
}
export const petLook = (species: string, breed: string, coat: number): PetLook => { const l = petCoats(species, breed); return l[Math.max(0, Math.min(l.length - 1, coat))]; };

// ------------------------------------------------------------------ helpers (unit space)
const oval = (cx: number, cy: number, rx: number, ry: number) => new Path().addOval(cx - rx, cy - ry, cx + rx, cy + ry);
const mochi = (cx: number, cy: number, w: number, h: number) => new Path()
  .moveTo(cx, cy - h).cubicTo(cx + w * 0.62, cy - h, cx + w, cy - h * 0.45, cx + w, cy + h * 0.15)
  .cubicTo(cx + w, cy + h * 0.72, cx + w * 0.55, cy + h, cx, cy + h).cubicTo(cx - w * 0.55, cy + h, cx - w, cy + h * 0.72, cx - w, cy + h * 0.15)
  .cubicTo(cx - w, cy - h * 0.45, cx - w * 0.62, cy - h, cx, cy - h).close();
const normalOut = (a: Pt, b: Pt, k: number): Pt => { const dx = b.x - a.x, dy = b.y - a.y, len = max(0.001, sqrt(dx * dx + dy * dy)); return O((-dy / len) * k, (dx / len) * k); };
function earPath(b1: Pt, tip: Pt, b2: Pt, bulge = 1.6): Path {
  const m1 = lerpO(b1, tip, 0.82), m2 = lerpO(b2, tip, 0.82), n1 = normalOut(b1, tip, bulge), n2 = normalOut(tip, b2, bulge);
  return new Path().moveTo(b1.x, b1.y).quadraticTo((b1.x + m1.x) / 2 + n1.x, (b1.y + m1.y) / 2 + n1.y, m1.x, m1.y).quadraticTo(tip.x, tip.y, m2.x, m2.y)
    .quadraticTo((b2.x + m2.x) / 2 + n2.x, (b2.y + m2.y) / 2 + n2.y, b2.x, b2.y).close();
}

class Ink {
  lw = 2.6; private phase = 0;
  constructor(public outline: Color, public sketch: boolean, public dull: number) {}
  col(c: Color) { return this.dull <= 0 ? c : lerpC(c, hex(0xff9a93a6), this.dull * 0.32); }
  stroke(w = this.lw): Style { this.phase += 13; return Stroke(w, "round", "round", this.sketch ? [41, 2.6] : undefined, this.phase); }
  line(w: number): Style { return Stroke(w, "round", "round"); }
}

function blob(s: Scope, ink: Ink, path: Path, fill: Color, shade?: Color, outline = true, lightAt?: Pt, lw = 0) {
  const b = path.bounds(), f = ink.col(fill), sh = ink.col(shade ?? lerpC(fill, hex(0xff8a4a45), 0.24));
  const ctr = lightAt ?? O(b.left + b.width * 0.4, b.top + b.height * 0.3);
  s.drawPath(path, radial([lerpC(f, WHITE_C, 0.2), f, sh], ctr, max(b.width, b.height) * 0.9));
  if (outline) s.drawPath(path, ink.outline, lw > 0 ? ink.line(lw) : ink.stroke());
}
function tube(s: Scope, ink: Ink, path: Path, w: number, fill: Color, outline = true) {
  if (outline) s.drawPath(path, ink.outline, Stroke(w + ink.lw * 2, "round", "round"));
  s.drawPath(path, ink.col(fill), Stroke(w, "round", "round"));
  s.drawPath(path, ink.col(lerpC(fill, WHITE_C, 0.22)), Stroke(w * 0.3, "round", "round"));
}
function blushAt(s: Scope, cx: number, cy: number, r: number, extra: number) {
  const a = 0.42 + 0.3 * extra;
  s.drawOval(radial([alpha(BLUSH, a), alpha(BLUSH, 0)], O(cx, cy), r * 1.1), O(cx - r * 1.1, cy - r * 0.7), r * 2.2, r * 1.4);
  for (let i = -1; i <= 1; i++) s.drawLine(alpha(hex(0xffe86a82), 0.55 + 0.3 * extra), O(cx + i * r * 0.38 - r * 0.12, cy + r * 0.22), O(cx + i * r * 0.38 + r * 0.12, cy - r * 0.22), 0.9, "round");
}
function eye(s: Scope, ink: Ink, cx: number, cy: number, rx0: number, ry0: number, p: PetPose, tint: Color | null, lid: Color) {
  const rx = rx0 * p.eyeS, ry = ry0 * p.eyeS, shut = max(p.blink, p.sleep);
  if (p.happy > 0.5) s.drawPath(new Path().moveTo(cx - rx, cy + ry * 0.25).quadraticTo(cx, cy - ry * 0.95, cx + rx, cy + ry * 0.25), ink.outline, ink.line(2.3));
  else if (shut > 0.82) s.drawPath(new Path().moveTo(cx - rx, cy).quadraticTo(cx, cy + ry * 0.75, cx + rx, cy), ink.outline, ink.line(2.3));
  else {
    const h = ry * (1 - shut * 0.85), x = cx + p.lookX * rx * 0.2, y = cy + p.lookY * ry * 0.14 + (ry - h) * 0.5, e = oval(x, y, rx, h);
    s.drawPath(e, vertical([EYE, tint ? lerpC(EYE, tint, 0.85) : hex(0xff5e3b3e)], y - h, y + h));
    if (tint) s.drawPath(oval(x, y + h * 0.18, rx * 0.5, h * 0.52), alpha(EYE, 0.85));
    if (p.droop > 0.05) {
      s.clipPath(e, () => { s.g.fillStyle = css(ink.col(lid)); s.g.fillRect(x - rx, y - h, rx * 2, h * 0.62 * p.droop); });
      s.drawLine(ink.outline, O(x - rx * 1.05, y - h + h * 0.62 * p.droop), O(x + rx * 1.05, y - h + h * 0.62 * p.droop + 0.4), 2, "round");
    }
    if (h > ry * 0.35) { s.drawCircle(WHITE, rx * 0.42, O(x - rx * 0.3, y - h * 0.36)); s.drawCircle(alpha(WHITE, 0.9), rx * 0.17, O(x + rx * 0.36, y + h * 0.38)); }
  }
}
function beans(s: Scope, cx: number, cy: number, sz: number) {
  s.drawPath(oval(cx, cy + sz * 0.35, sz * 0.62, sz * 0.48), PINK);
  for (const [dx, dy] of [[-0.62, -0.42], [0, -0.72], [0.62, -0.42]]) s.drawCircle(PINK, sz * 0.25, O(cx + dx * sz, cy + dy * sz));
}
const sparkle = (s: Scope, cx: number, cy: number, r: number, a: number) =>
  s.drawPath(new Path().moveTo(cx, cy - r).quadraticTo(cx, cy, cx + r, cy).quadraticTo(cx, cy, cx, cy + r).quadraticTo(cx, cy, cx - r, cy).quadraticTo(cx, cy, cx, cy - r).close(), alpha(WHITE_C, a));

export const easeIO = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const lerpF = (a: number, b: number, t: number) => a + (b - a) * t;
const SS = [-1, 1];

// ------------------------------------------------------------------ the pet
/** Draws the pet into w x h, centred, sitting on the bottom. */
export function drawPet(s: Scope, look: PetLook, p: PetPose, w = s.width, h = s.height, sketch = true, t = 0) {
  const u = Math.min(w, h) / 100, ink = new Ink(look.outline, sketch, p.droop), g = Math.max(0, Math.min(1, look.grow));
  p.bodyS = 0.7 + 0.3 * g; p.headS = 1.16 - 0.16 * g; p.eyeS = 1.24 - 0.24 * g; p.headDrop = (93 - 56) * (1 - p.bodyS);
  const whole = 0.76 + 0.24 * g;
  s.withTransform((x) => { x.translate(w / 2, (h - 100 * u) / 2 + 100 * u - 7 * u); x.scale(u, u); }, () => {
    const sh = 1 - p.hop * 0.35;
    s.drawOval(radial([alpha(hex(0xff3a1e2a), 0.32 * sh), TRANSPARENT], O(0, 0), 30 * sh), O(-30 * sh, -5 * sh), 60 * sh, 10 * sh);
    const sq = p.squash;
    s.withTransform((x) => { x.translate(0, -p.hop * 14 - 93); x.scale(whole * (1 + 0.07 * sq - 0.01 * p.breathe), whole * (1 - 0.07 * sq + 0.015 * p.breathe), O(0, 93)); }, () => {
      switch (look.species) {
        case "dog": dog(s, ink, look, p); break;
        case "hamster": hamster(s, ink, look, p); break;
        case "rabbit": rabbit(s, ink, look, p); break;
        case "parrot": parrot(s, ink, look, p, t); break;
        default: cat(s, ink, look, p);
      }
    });
  });
}

const headXf = (p: PetPose, pivotY: number, base: number, extra: number) => (x: any) => {
  x.translate(0, (p.headDrop * (93 - pivotY)) / base); x.scale(p.headS, p.headS, O(0, pivotY)); x.rotate(p.tilt, O(0, pivotY)); x.translate(0, p.headDy + p.droop * extra);
};

function cat(s: Scope, ink: Ink, k: PetLook, p: PetPose) {
  const tux = k.breed === "tuxedo", siam = k.breed === "siamese", ginger = k.breed === "ginger", persian = k.breed === "persian", shade = shadeOf(k);
  const pawCol = tux ? k.light : siam ? k.mark : lerpC(k.fur, WHITE_C, 0.25);
  s.withTransform((x) => x.scale(p.bodyS, p.bodyS, O(0, 93)), () => {
    const sway = p.tail * (1 - p.droop * 0.7);
    const tail = new Path().moveTo(13, 86).cubicTo(30, 88, 35 + sway * 5, 70, 29 + sway * 9, 58 + abs(sway) * 2 + p.droop * 22);
    tube(s, ink, tail, persian ? 9 : 6.6, k.fur);
    if (siam || tux) tube(s, ink, tail.segment(0.62, 1), persian ? 9 : 6.6, k.mark, false);
    if (ginger) for (const f of [0.35, 0.55, 0.75, 0.92]) s.drawPath(tail.segment(f, f + 0.06), ink.col(k.mark), Stroke(6.4, "butt"));
    for (const sd of SS) blob(s, ink, oval(sd * 17, 90.5, 6.5, 3.6), pawCol);
    const body = new Path().moveTo(-11, 52).cubicTo(-20, 58, -25, 80, -23, 88).cubicTo(-22, 93.5, 22, 93.5, 23, 88).cubicTo(25, 80, 20, 58, 11, 52).close();
    if (persian) for (let i = 0; i <= 5; i++) { const a = -2.4 + i * 0.96; blob(s, ink, oval(sin(a) * 15, 66 - cos(a) * 9, 7, 6), k.fur); }
    blob(s, ink, body, k.fur, shade);
    s.clipPath(body, () => {
      s.drawPath(oval(0, 76, 10.5, 13.5), ink.col(k.light));
      if (ginger) for (const y of [66, 74]) for (const sd of SS) s.drawLine(ink.col(k.mark), O(sd * 24, y), O(sd * 17, y + 2), 2.6, "round");
    });
    const kn = p.knead;
    blob(s, ink, oval(-6.5, 89 - max(0, kn) * 2.4, 5.3, 4.2), pawCol);
    if (p.paw < 0.08) blob(s, ink, oval(6.5, 89 - max(0, -kn) * 2.4, 5.3, 4.2), pawCol);
    for (const sd of SS) if (sd < 0 || p.paw < 0.08) {
      const y = 89 - (sd < 0 ? max(0, kn) : max(0, -kn)) * 2.4;
      for (const d of [-1.6, 1.6]) s.drawLine(ink.outline, O(sd * 6.5 + d, y + 1.6), O(sd * 6.5 + d, y + 3.4), 1.1, "round");
    }
  });
  s.withTransform(headXf(p, 56, 37, 3), () => {
    const hw = k.breed === "british" ? 33 : persian ? 31 : 30.5, head = mochi(0, 38, hw, 25);
    for (const sd of SS) {
      const tw = (sd < 0 ? p.earL : p.earR) * 12 - p.droop * 26;
      s.rotate(sd * -tw, O(sd * 16, 20), () => {
        if (k.breed === "scottish") {
          const e = earPath(O(sd * 22, 22), O(sd * 21, 10.5), O(sd * 9, 15.5), 1.2);
          blob(s, ink, e, k.fur); s.drawPath(new Path().moveTo(sd * 20.5, 13).quadraticTo(sd * 16, 17, sd * 11.5, 15.8), ink.outline, ink.line(1.6));
        } else {
          const tip = persian ? O(sd * 26, 9) : O(sd * 25, 1.5), b1 = persian ? O(sd * 27, 27) : O(sd * 25, 24), b2 = persian ? O(sd * 13, 16.5) : O(sd * 8, 15);
          blob(s, ink, earPath(b1, tip, b2), siam ? k.mark : k.fur);
          const l1 = lerpO(b1, tip, 0.3), l2 = lerpO(b2, tip, 0.3);
          s.drawPath(earPath(O(l1.x - sd * 1.2, l1.y + 1.5), lerpO(tip, O(sd * 16, 20), 0.18), O(l2.x + sd * 1.5, l2.y + 1.2), 0.8), ink.col(k.inner));
        }
      });
    }
    if (persian) for (const sd of SS) for (const [x, y, r] of [[28.5, 45, 6.4], [25.5, 53, 6.8], [18, 59, 6.6]]) blob(s, ink, oval(sd * x, y, r, r * 0.95), k.fur);
    blob(s, ink, head, k.fur, shade);
    s.clipPath(head, () => {
      if (tux) {
        s.drawPath(new Path().moveTo(-3.5, 22).lineTo(3.5, 22).lineTo(9, 44).lineTo(-9, 44).close(), ink.col(k.light));
        s.drawPath(oval(0, 52, 17, 12.5), ink.col(k.light));
      } else if (siam) {
        const m = ink.col(lerpC(k.mark, k.fur, 0.18));
        s.drawOval(radial([alpha(m, 0.9), alpha(m, 0.78), alpha(m, 0)], O(0, 48), 15), O(-15, 36), 30, 24);
      } else if (ginger || k.breed === "scottish") {
        for (const [x, len] of [[-5.5, 5], [0, 7], [5.5, 5]]) s.drawLine(ink.col(k.mark), O(x, 14.5), O(x * 0.85, 14.5 + len), 2.4, "round");
        for (const sd of SS) for (const y of [36, 41]) s.drawLine(ink.col(k.mark), O(sd * 31, y), O(sd * 26, y + 0.6), 2.2, "round");
      } else s.drawPath(oval(0, 51, 13, 9), alpha(ink.col(k.light), 0.7));
    });
    const ey = persian ? 41 : 40, ex = persian ? 11.5 : 11;
    for (const sd of SS) eye(s, ink, sd * ex, ey, 5.4, 6.4, p, k.eye, siam ? k.mark : k.fur);
    for (const sd of SS) blushAt(s, sd * 17.5, 48, 4.6, p.blush);
    catMouth(s, ink, k, p, persian ? 46 : 46.5);
  });
  if (p.paw >= 0.08) {
    const e = easeIO(p.paw), px = lerpF(6.5, 6, e), py = lerpF(89, 53 + p.headDy + p.headDrop, e);
    tube(s, ink, new Path().moveTo(9, 66).quadraticTo(13, 72 - e * 10, px + 1, py + 4), 8, k.fur);
    s.rotate(-18 * e, O(px, py), () => { blob(s, ink, oval(px, py, 5.8, 5.4), pawCol); if (e > 0.5) beans(s, px, py, 2.9); });
  }
}

function catMouth(s: Scope, ink: Ink, k: PetLook, p: PetPose, ny: number) {
  const nose = new Path().moveTo(-2.3, ny - 0.9).quadraticTo(0, ny - 1.6, 2.3, ny - 0.9).quadraticTo(0.8, ny + 1.9, 0, ny + 2.1).quadraticTo(-0.8, ny + 1.9, -2.3, ny - 0.9).close();
  s.drawPath(nose, ink.col(k.breed === "siamese" || (k.breed === "tuxedo" && lum(k.fur) < 0.2) ? hex(0xffb9707a) : k.nose));
  s.drawPath(nose, ink.outline, ink.line(1.3));
  const my = ny + 2.1;
  if (p.mouth > 0.12) {
    const m = p.mouth;
    const mouth = new Path().moveTo(-3.2, my + 0.4).quadraticTo(0, my - 0.6, 3.2, my + 0.4).quadraticTo(2.8, my + 2 + 4.2 * m, 0, my + 2.4 + 4.4 * m).quadraticTo(-2.8, my + 2 + 4.2 * m, -3.2, my + 0.4).close();
    s.drawPath(mouth, hex(0xff7a3640)); s.clipPath(mouth, () => s.drawPath(oval(0, my + 2.6 + 4.4 * m, 2.6, 2), hex(0xfff08a9a)));
    s.drawPath(mouth, ink.outline, ink.line(1.6));
  } else s.drawPath(new Path().moveTo(-4.4, my + 0.3).quadraticTo(-2.2, my + 3.2, 0, my).quadraticTo(2.2, my + 3.2, 4.4, my + 0.3), ink.outline, ink.line(1.7));
  if (p.tongue > 0.05) {
    const tg = oval(0.6, my + 2.6 + p.tongue * 1.2, 1.8, 1.2 + p.tongue * 1.6);
    s.drawPath(tg, hex(0xfff58ea0)); s.drawPath(tg, ink.outline, ink.line(1.2));
  }
}

function dog(s: Scope, ink: Ink, k: PetLook, p: PetPose) {
  const b = k.breed, white = b === "shiba" || b === "corgi" || b === "husky", pawCol = white ? k.light : lerpC(k.fur, WHITE_C, 0.2), shade = shadeOf(k);
  s.withTransform((x) => x.scale(p.bodyS, p.bodyS, O(0, 93)), () => {
    s.rotate(p.tail * (16 - p.droop * 12) + p.droop * 30, O(14, 84), () => {
      if (b === "corgi") blob(s, ink, oval(19.5, 82, 5.4, 4.2), k.fur);
      else if (b === "shiba" || b === "husky") {
        const curl = new Path().moveTo(14, 82).cubicTo(30, 84, 35, 64, 25, 61).cubicTo(17, 59, 17, 70, 24, 71);
        tube(s, ink, curl, 7, k.fur); s.drawPath(curl.segment(0.55, 1), ink.col(k.light), Stroke(3, "round"));
      } else if (b === "pomeranian") for (const [x, y, r] of [[20, 74, 8], [26, 66, 7.5], [23, 58, 7], [16, 63, 6.5]]) blob(s, ink, oval(x, y, r, r), k.fur);
      else tube(s, ink, new Path().moveTo(14, 85).cubicTo(28, 86, 34, 76, 36, 64), 8, k.fur);
    });
    for (const sd of SS) blob(s, ink, oval(sd * 17, 90.5, 6.8, 3.7), pawCol);
    const body = new Path().moveTo(-12, 52).cubicTo(-21, 58, -25, 80, -23, 88).cubicTo(-22, 93.5, 22, 93.5, 23, 88).cubicTo(25, 80, 21, 58, 12, 52).close();
    if (b === "pomeranian") for (let i = 0; i <= 6; i++) { const a = -2.6 + i * 0.87; blob(s, ink, oval(sin(a) * 17, 64 - cos(a) * 9, 7.5, 6.5), k.fur); }
    blob(s, ink, body, k.fur, shade);
    s.clipPath(body, () => s.drawPath(oval(0, 72, white ? 12 : 10, 16), ink.col(k.light)));
    for (const sd of SS) {
      const y = 89 - (sd < 0 ? max(0, p.knead) : max(0, -p.knead)) * 2.4;
      blob(s, ink, oval(sd * 6.8, y, 5.6, 4.4), pawCol);
      for (const d of [-1.7, 1.7]) s.drawLine(ink.outline, O(sd * 6.8 + d, y + 1.7), O(sd * 6.8 + d, y + 3.5), 1.1, "round");
    }
  });
  s.withTransform(headXf(p, 56, 37, 3), () => {
    const head = mochi(0, 38, 30, 26);
    if (b === "pomeranian") for (let i = 0; i < 12; i++) { const a = i * (6.283 / 12); blob(s, ink, oval(sin(a) * 29, 40 - cos(a) * 26, 8, 8), k.fur); }
    const upright = b !== "golden";
    if (upright) for (const sd of SS) {
      const tw = (sd < 0 ? p.earL : p.earR) * 10 - p.droop * 28;
      s.rotate(sd * -tw, O(sd * 16, 20), () => {
        const big = b === "corgi", small = b === "pomeranian";
        const tip = big ? O(sd * 28, -6) : small ? O(sd * 20, 6) : O(sd * 25, 0);
        const b1 = O(sd * (small ? 22 : 26), small ? 20 : 24), b2 = O(sd * (small ? 11 : 8), small ? 14 : 15);
        blob(s, ink, earPath(b1, tip, b2), k.fur);
        s.drawPath(earPath(O(b1.x - sd * 2.5, b1.y - 1), lerpO(tip, O(sd * 16, 20), 0.22), O(b2.x + sd * 2.2, b2.y), 0.8), ink.col(b === "husky" || b === "shiba" ? k.light : k.inner));
      });
    }
    blob(s, ink, head, k.fur, shade);
    s.clipPath(head, () => {
      if (b === "shiba") {
        for (const sd of SS) { s.drawPath(oval(sd * 15, 52, 12, 9), ink.col(k.light)); s.drawPath(oval(sd * 9.5, 31, 2.4, 1.7), ink.col(lum(k.fur) < 0.2 ? k.mark : k.light)); }
        s.drawPath(oval(0, 52, 9, 8), ink.col(k.light));
      } else if (b === "corgi") s.drawPath(new Path().moveTo(-1.6, 12).lineTo(1.6, 12).lineTo(7, 44).cubicTo(16, 47, 14, 66, 0, 66).cubicTo(-14, 66, -16, 47, -7, 44).close(), ink.col(k.light));
      else if (b === "husky") {
        s.drawPath(new Path().moveTo(-1.8, 18).lineTo(1.8, 18).lineTo(5, 40).cubicTo(24, 40, 30, 52, 30, 66).lineTo(-30, 66).cubicTo(-30, 52, -24, 40, -5, 40).close(), ink.col(k.light));
        for (const sd of SS) s.drawPath(oval(sd * 10, 31.5, 2.6, 1.8), ink.col(k.light));
      } else s.drawPath(oval(0, 50, 11, 8.5), ink.col(k.light));
    });
    if (!upright) for (const sd of SS) {
      const sw = (sd < 0 ? p.earL : p.earR) * 8 + p.tilt * 0.4;
      s.rotate(sd * sw + p.droop * sd * 6, O(sd * 16, 18), () =>
        blob(s, ink, new Path().moveTo(sd * 13, 17).cubicTo(sd * 25, 12, sd * 34, 26, sd * 32, 43).cubicTo(sd * 31, 51, sd * 22, 51, sd * 21.5, 41).cubicTo(sd * 20.5, 32, sd * 17, 24, sd * 13, 17).close(), k.mark));
    }
    for (const sd of SS) eye(s, ink, sd * 11.5, 39, 5.3, 6.2, p, k.eye, k.fur);
    for (const sd of SS) blushAt(s, sd * 18, 48, 4.6, p.blush);
    const nose = oval(0, 46, 3.4, 2.4);
    s.drawPath(nose, ink.col(k.nose)); s.drawPath(nose, ink.outline, ink.line(1.2)); s.drawCircle(alpha(WHITE_C, 0.8), 0.9, O(-1.1, 45.2));
    s.drawLine(ink.outline, O(0, 48.3), O(0, 49.8), 1.6, "round");
    if (p.mouth > 0.12 || p.tongue > 0.1) {
      const m = max(p.mouth, p.tongue * 0.6);
      const mouth = new Path().moveTo(-4.4, 50).quadraticTo(0, 48.6, 4.4, 50).quadraticTo(3.6, 52.6 + 4 * m, 0, 53 + 4.2 * m).quadraticTo(-3.6, 52.6 + 4 * m, -4.4, 50).close();
      s.drawPath(mouth, hex(0xff7a3640)); s.drawPath(mouth, ink.outline, ink.line(1.6));
      if (p.tongue > 0.1) {
        const tl = 3 + p.tongue * 5.5;
        const tg = new Path().moveTo(-2.6, 51.5).lineTo(-2.6, 51.5 + tl).quadraticTo(-2.6, 54 + tl, 0, 54 + tl).quadraticTo(2.6, 54 + tl, 2.6, 51.5 + tl).lineTo(2.6, 51.5).close();
        s.drawPath(tg, hex(0xfff58ea0)); s.drawPath(tg, ink.outline, ink.line(1.3));
        s.drawLine(hex(0xffd9667c), O(0, 52.5), O(0, 51.5 + tl * 0.8), 0.9, "round");
      }
    } else s.drawPath(new Path().moveTo(-4.6, 50).quadraticTo(-2.3, 52.8, 0, 49.8).quadraticTo(2.3, 52.8, 4.6, 50), ink.outline, ink.line(1.7));
  });
}

function hamster(s: Scope, ink: Ink, k: PetLook, p: PetPose) {
  const b = k.breed, shade = shadeOf(k);
  for (const sd of SS) blob(s, ink, oval(sd * 13, 92, 4.4, 2.4), hex(0xfff7b9c0), undefined, true, undefined, 1.8);
  s.withTransform((x) => x.translate(0, p.droop * 2), () => {
    for (const sd of SS) {
      const tw = (sd < 0 ? p.earL : p.earR) * 14 - p.droop * 20;
      s.rotate(sd * -tw, O(sd * 17, 40), () => { blob(s, ink, oval(sd * 19.5, 36, 6.4, 6), b === "panda" ? k.mark : k.fur); s.drawPath(oval(sd * 19.5, 36.6, 3.6, 3.4), ink.col(k.inner)); });
    }
    const body = mochi(0, 63, 35, 30);
    blob(s, ink, body, k.fur, shade);
    s.clipPath(body, () => {
      if (b === "panda") { s.drawPath(oval(0, 30, 36, 13), ink.col(k.mark)); for (const sd of SS) s.drawPath(oval(sd * 34, 74, 11, 13), ink.col(k.mark)); }
      else if (b === "winterwhite") { s.drawLine(ink.col(k.mark), O(0, 30), O(0, 44), 2.6, "round"); s.drawPath(oval(0, 80, 26, 16), ink.col(k.light)); }
      else s.drawPath(oval(0, 79, 25, 17), ink.col(k.light));
      if (b === "robo") for (const sd of SS) s.drawPath(oval(sd * 10, 46, 3.6, 2), ink.col(k.light));
      s.drawPath(oval(0, 62, 9, 6), ink.col(lerpC(k.fur, k.light, 0.7)));
    });
    const ch = p.cheeks;
    for (const sd of SS) {
      const cp = oval(sd * (21 + ch * 4), 63, 9 + ch * 5, 7.5 + ch * 4);
      if (ch > 0.15) blob(s, ink, cp, lerpC(k.fur, k.light, 0.45)); else s.drawPath(cp, alpha(ink.col(lerpC(k.fur, k.light, 0.45)), 0.55));
    }
    s.withTransform((x) => { x.rotate(p.tilt * 0.5, O(0, 70)); x.translate(0, p.headDy * 0.6); }, () => {
      for (const sd of SS) eye(s, ink, sd * 10.5, 54, 4.5, 5.2, p, k.eye, k.fur);
      for (const sd of SS) blushAt(s, sd * 17, 61, 4, p.blush);
      const n = p.nose, nose = oval(0, 59.6 - n * 0.5, 1.7 + n * 0.3, 1.25);
      s.drawPath(nose, ink.col(k.nose)); s.drawPath(nose, ink.outline, ink.line(1.1));
      if (p.mouth > 0.12) s.drawPath(oval(0, 63, 1.6, 0.8 + p.mouth * 1.4), hex(0xff7a3640));
      else s.drawPath(new Path().moveTo(-2.6, 61.4).quadraticTo(-1.3, 63.2, 0, 61.2).quadraticTo(1.3, 63.2, 2.6, 61.4), ink.outline, ink.line(1.3));
      for (const sd of SS) for (const dy of SS) s.drawLine(alpha(ink.outline, 0.6), O(sd * 5.5, 61 + dy), O(sd * 11, 60.5 + dy * 2), 0.8, "round");
    });
    const nib = p.mouth;
    if (nib > 0.05) {
      const seed = new Path().moveTo(0, 64.5).quadraticTo(3.4, 67.5, 0, 72).quadraticTo(-3.4, 67.5, 0, 64.5).close();
      s.rotate(12, O(0, 68), () => { s.drawPath(seed, hex(0xffead8a8)); s.drawLine(hex(0xff9c8058), O(0, 66), O(0, 70.5), 0.9); s.drawPath(seed, ink.outline, ink.line(1.2)); });
    }
    for (const sd of SS) blob(s, ink, oval(sd * (nib > 0.05 ? 3.4 : 5.2), 73 - nib * 3.5 + (sd < 0 ? 1 : -1) * nib * sin(p.nose * 6.28) * 0.6, 2.4, 1.9), lerpC(hex(0xfff7c4c9), k.light, 0.35), undefined, true, undefined, 1.4);
  });
}

function rabbit(s: Scope, ink: Ink, k: PetLook, p: PetPose) {
  const b = k.breed, shade = shadeOf(k), pawCol = b === "dwarf" && lum(k.fur) > 0.9 ? k.mark : lerpC(k.fur, k.light, 0.5);
  s.withTransform((x) => x.scale(p.bodyS, p.bodyS, O(0, 93)), () => {
    blob(s, ink, oval(22, 84, 6.4, 6), k.light);
    for (const sd of SS) blob(s, ink, oval(sd * 18, 91, 8.4, 3.6), pawCol);
    const body = mochi(0, 77, 25, 17);
    blob(s, ink, body, k.fur, shade);
    s.clipPath(body, () => { s.drawPath(oval(0, 82, 13, 12), ink.col(k.light)); if (b === "hollandlop" && lum(k.fur) > 0.9) s.drawPath(oval(-16, 72, 10, 8), ink.col(k.mark)); });
    for (const sd of SS) blob(s, ink, oval(sd * 5.6, 90, 4.3, 3.4), pawCol);
  });
  s.withTransform(headXf(p, 66, 37, 2), () => {
    const lop = b === "hollandlop";
    if (!lop) for (const sd of SS) {
      const len = b === "dwarf" ? 16 : b === "lionhead" ? 21 : 29, tw = (sd < 0 ? p.earL : p.earR) * 10 + p.droop * 55;
      s.rotate(sd * (8 + tw), O(sd * 8, 31), () => {
        const ear = new Path().moveTo(sd * 3.5, 32).cubicTo(sd * 1.5, 32 - len * 0.6, sd * 6, 30 - len, sd * 9.5, 30 - len).cubicTo(sd * 14, 30 - len, sd * 15, 32 - len * 0.55, sd * 13, 32).close();
        blob(s, ink, ear, b === "dwarf" && lum(k.fur) > 0.9 ? k.mark : k.fur);
        s.drawPath(new Path().moveTo(sd * 6.2, 32).cubicTo(sd * 5.5, 32 - len * 0.55, sd * 7.5, 33 - len * 0.9, sd * 9.3, 33 - len * 0.9).cubicTo(sd * 11.5, 33 - len * 0.9, sd * 11.8, 32 - len * 0.5, sd * 10.6, 32).close(), ink.col(k.inner));
      });
    }
    if (b === "lionhead") for (let i = 0; i < 11; i++) { const a = -2.7 + i * 0.54; blob(s, ink, oval(sin(a) * 25, 49 - cos(a) * 21, 7, 7), lerpC(k.fur, k.light, 0.3)); }
    const head = mochi(0, 48, 26, 21.5);
    blob(s, ink, head, k.fur, shade);
    s.clipPath(head, () => {
      if (lop && lum(k.fur) > 0.9) { for (const sd of SS) s.drawPath(oval(sd * 10, 47, 8, 7.5), ink.col(k.mark)); s.drawPath(oval(0, 55, 5, 4), ink.col(k.mark)); }
      if (b === "dwarf" && lum(k.fur) > 0.9) s.drawPath(oval(0, 55, 6, 5), alpha(ink.col(k.mark), 0.8));
      s.drawPath(oval(0, 58, 9, 6), alpha(ink.col(k.light), 0.7));
    });
    if (lop) for (const sd of SS) {
      const sw = (sd < 0 ? p.earL : p.earR) * 7 + p.tilt * 0.5;
      s.rotate(sd * sw, O(sd * 13, 30), () => blob(s, ink, new Path().moveTo(sd * 9, 29).cubicTo(sd * 24, 24, sd * 31, 40, sd * 29, 60).cubicTo(sd * 28, 69, sd * 18, 68, sd * 19, 57).cubicTo(sd * 19.5, 45, sd * 15, 35, sd * 9, 29).close(), lum(k.fur) > 0.9 ? k.mark : k.fur));
    }
    for (const sd of SS) eye(s, ink, sd * 10.5, 48.5, 4.9, 5.7, p, k.eye, k.fur);
    for (const sd of SS) blushAt(s, sd * 16, 56, 4.2, p.blush);
    const n = p.nose;
    s.withTransform((x) => { x.translate(0, -n * 0.7); x.scale(1 + n * 0.12, 1 - n * 0.08, O(0, 54)); }, () => {
      const nose = new Path().moveTo(-1.9, 53.4).lineTo(1.9, 53.4).quadraticTo(0.5, 55.6, 0, 55.7).quadraticTo(-0.5, 55.6, -1.9, 53.4).close();
      s.drawPath(nose, ink.col(k.nose)); s.drawPath(nose, ink.outline, ink.line(1.1));
    });
    s.drawLine(ink.outline, O(0, 55.7), O(0, 57), 1.3, "round");
    if (p.mouth > 0.12) s.drawPath(oval(0, 58.6, 1.8, 0.9 + p.mouth * 1.4), hex(0xff7a3640));
    else s.drawPath(new Path().moveTo(-3, 57.2).quadraticTo(-1.5, 59.2, 0, 57).quadraticTo(1.5, 59.2, 3, 57.2), ink.outline, ink.line(1.4));
  });
}

function parrot(s: Scope, ink: Ink, k: PetLook, p: PetPose, t: number) {
  const b = k.breed, shade = shadeOf(k);
  s.withTransform((x) => x.scale(p.bodyS, p.bodyS, O(0, 93)), () => {
    s.drawLine(hex(0xff8a5a44), O(-24, 91), O(24, 91), 4.6, "round"); s.drawLine(hex(0xffb07c5e), O(-23, 90.2), O(23, 90.2), 1.4, "round");
    blob(s, ink, new Path().moveTo(-5.5, 74).lineTo(5.5, 74).lineTo(4, 99).quadraticTo(0, 102, -4, 99).close(), k.extra3);
    const body = new Path().moveTo(0, 44).cubicTo(17, 46, 21, 66, 15.5, 80).cubicTo(11, 90, -11, 90, -15.5, 80).cubicTo(-21, 66, -17, 46, 0, 44).close();
    blob(s, ink, body, k.fur, shade);
    s.clipPath(body, () => s.drawPath(oval(0, 72, 10, 13), ink.col(lerpC(k.fur, WHITE_C, 0.25))));
    for (const sd of SS) for (const d of [-1.6, 0, 1.6]) s.drawLine(hex(0xffc9969a), O(sd * 5 + d, 86), O(sd * 5 + d * 1.3, 90.4), 1.8, "round");
    for (const sd of SS) {
      const flap = p.wing * (52 + 8 * sin(t * 22));
      s.rotate(sd * flap, O(sd * 12, 55), () => {
        const wing = new Path().moveTo(sd * 11, 53).cubicTo(sd * 22, 57, sd * 22, 77, sd * 15, 88).cubicTo(sd * 10, 84, sd * 8, 70, sd * 11, 53).close();
        blob(s, ink, wing, k.extra);
        s.clipPath(wing, () => {
          if (b === "budgie") for (const y of [60, 66, 72, 78]) s.drawPath(new Path().moveTo(sd * 9, y).quadraticTo(sd * 15, y + 3.5, sd * 23, y), alpha(ink.col(k.mark), 0.75), Stroke(1.5));
          else if (b === "cockatiel") s.drawPath(oval(sd * 15, 62, 4, 7), alpha(ink.col(WHITE_C), 0.85));
          else s.drawPath(oval(sd * 15, 84, 6, 6), ink.col(lerpC(k.extra, k.extra3, 0.7)));
        });
      });
    }
  });
  s.withTransform(headXf(p, 50, 43, 2), () => {
    if (b === "cockatiel") for (const [dx, len] of [[-2, 15], [1.5, 18], [5, 14]]) tube(s, ink, new Path().moveTo(dx, 22).quadraticTo(dx + 1 - p.droop * 4, 15 - len * 0.3, dx + 6 + p.droop * 8, 22 - len), 3.2, k.light);
    const head = mochi(0, 36, 19.5, 18);
    blob(s, ink, head, k.fur, shade);
    s.clipPath(head, () => {
      if (b === "budgie") {
        s.drawPath(oval(0, 44, 14, 12), ink.col(k.light));
        for (const y of [21, 25, 29]) s.drawPath(new Path().moveTo(-14, y + 2).quadraticTo(0, y - 2, 14, y + 2), alpha(ink.col(k.mark), 0.55), Stroke(1.2));
      } else if (b === "cockatiel") s.drawPath(oval(0, 34, 19, 15), ink.col(k.light));
      else if (b === "lovebird") { s.drawPath(oval(0, 38, 19, 16), ink.col(k.light)); s.drawPath(oval(0, 22, 10, 6), ink.col(k.mark)); }
      else s.drawPath(oval(0, 40, 17, 14), ink.col(k.light));
    });
    for (const sd of SS) {
      if (b === "lovebird") s.drawCircle(WHITE_C, 5.2, O(sd * 8.5, 33.5));
      eye(s, ink, sd * 8.5, 33.5, 3.8, 4.4, p, k.eye, k.fur);
      if (b === "cockatiel") s.drawPath(oval(sd * 11.5, 41, 4, 3.6), ink.col(k.mark));
      else if (b === "budgie") { s.drawPath(oval(sd * 11.5, 44.5, 2, 3), ink.col(hex(0xff7d6cc9))); s.drawCircle(ink.col(k.mark), 1.1, O(sd * 4, 50)); }
      else blushAt(s, sd * 12, 41, 3.6, p.blush);
    }
    const lower = new Path().moveTo(-2.4, 43).quadraticTo(0, 47.5 + p.mouth * 3, 2.4, 43).close();
    s.drawPath(lower, ink.col(lerpC(k.extra2, BLACK_C, 0.15))); s.drawPath(lower, ink.outline, ink.line(1.2));
    const upper = new Path().moveTo(-4, 38).quadraticTo(0, 36, 4, 38).quadraticTo(3.8, 43.5, 0.6, 46 - p.mouth * 1.5).quadraticTo(-3.4, 43.2, -4, 38).close();
    blob(s, ink, upper, k.extra2);
    if (b === "budgie") { const cere = oval(0, 36.8, 3.3, 1.5); s.drawPath(cere, ink.col(hex(0xff7c9ee0))); s.drawPath(cere, ink.outline, ink.line(1)); }
  });
}

// ------------------------------------------------------------------ bits drawn around the pet
export function petSparkles(s: Scope, t: number, strength: number) {
  if (strength <= 0.01) return;
  const u = s.minDim / 100;
  for (let i = 0; i < 5; i++) {
    const ph = (t * 0.35 + i * 0.21) % 1, x = s.width / 2 + sin(i * 2.1 + t * 0.4) * 38 * u, y = s.height * 0.62 - ph * 46 * u - i * 3 * u, a = sin(ph * 3.1416) * strength;
    sparkle(s, x, y, (2.2 + (i % 3)) * u, a * 0.9);
  }
}
export function petZzz(s: Scope, t: number, strength: number, color: Color) {
  if (strength <= 0.01) return;
  const u = s.minDim / 100;
  for (let i = 0; i < 3; i++) {
    const ph = (t * 0.3 + i / 3) % 1, x = s.width / 2 + (30 + ph * 10 + i * 1.5) * u, y = s.height * 0.26 - ph * 16 * u, z = (2.2 + ph * 2.4) * u, a = sin(ph * 3.1416) * strength;
    s.drawPath(new Path().moveTo(x - z, y - z).lineTo(x + z, y - z).lineTo(x - z, y + z).lineTo(x + z, y + z), alpha(color, a), Stroke(1.6 * u, "round", "round"));
  }
}
export function petHeart(s: Scope, x: number, y: number, z: number, a: number) {
  const p = new Path().moveTo(x, y + z * 0.7).cubicTo(x - z * 1.25, y - z * 0.05, x - z * 0.6, y - z * 1.05, x, y - z * 0.42).cubicTo(x + z * 0.6, y - z * 1.05, x + z * 1.25, y - z * 0.05, x, y + z * 0.7).close();
  s.drawPath(p, radial([alpha(hex(0xffffd0da), a), alpha(hex(0xffff8fa3), a)], O(x - z * 0.3, y - z * 0.4), z * 1.4));
  s.drawPath(p, alpha(OUTLINE, a), Stroke(z * 0.16, "round", "round"));
}
