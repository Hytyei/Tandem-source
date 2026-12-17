// A tiny Compose-style DrawScope over Canvas2D, so the Android pet art can be ported nearly line by line.
export type Color = { r: number; g: number; b: number; a: number };
export const hex = (v: number): Color => ({ r: ((v >> 16) & 255) / 255, g: ((v >> 8) & 255) / 255, b: (v & 255) / 255, a: v > 0xffffff ? ((v >>> 24) & 255) / 255 : 1 });
export const WHITE_C: Color = { r: 1, g: 1, b: 1, a: 1 };
export const BLACK_C: Color = { r: 0, g: 0, b: 0, a: 1 };
export const TRANSPARENT: Color = { r: 0, g: 0, b: 0, a: 0 };
export const alpha = (c: Color, a: number): Color => ({ ...c, a });
export const lerpC = (a: Color, b: Color, t: number): Color => ({ r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t, a: a.a + (b.a - a.a) * t });
export const lum = (c: Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
export const css = (c: Color) => `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${c.a})`;

export type Pt = { x: number; y: number };
export const O = (x: number, y: number): Pt => ({ x, y });
export const lerpO = (a: Pt, b: Pt, t: number): Pt => O(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);

type Cmd = ["M", number, number] | ["L", number, number] | ["C", number, number, number, number, number, number] | ["Q", number, number, number, number] | ["Z"];
export class Path {
  cmds: Cmd[] = [];
  moveTo(x: number, y: number) { this.cmds.push(["M", x, y]); return this; }
  lineTo(x: number, y: number) { this.cmds.push(["L", x, y]); return this; }
  cubicTo(a: number, b: number, c: number, d: number, e: number, f: number) { this.cmds.push(["C", a, b, c, d, e, f]); return this; }
  quadraticTo(a: number, b: number, c: number, d: number) { this.cmds.push(["Q", a, b, c, d]); return this; }
  close() { this.cmds.push(["Z"]); return this; }
  addOval(l: number, t: number, r: number, b: number) {
    const cx = (l + r) / 2, cy = (t + b) / 2, rx = (r - l) / 2, ry = (b - t) / 2, k = 0.5522847498;
    this.moveTo(cx + rx, cy);
    this.cubicTo(cx + rx, cy + ry * k, cx + rx * k, cy + ry, cx, cy + ry);
    this.cubicTo(cx - rx * k, cy + ry, cx - rx, cy + ry * k, cx - rx, cy);
    this.cubicTo(cx - rx, cy - ry * k, cx - rx * k, cy - ry, cx, cy - ry);
    this.cubicTo(cx + rx * k, cy - ry, cx + rx, cy - ry * k, cx + rx, cy);
    return this.close();
  }
  trace(p: Path2D) {
    for (const c of this.cmds) {
      if (c[0] === "M") p.moveTo(c[1], c[2]); else if (c[0] === "L") p.lineTo(c[1], c[2]);
      else if (c[0] === "C") p.bezierCurveTo(c[1], c[2], c[3], c[4], c[5], c[6]);
      else if (c[0] === "Q") p.quadraticCurveTo(c[1], c[2], c[3], c[4]); else p.closePath();
    }
  }
  bounds() {
    let l = 1e9, t = 1e9, r = -1e9, b = -1e9;
    const add = (x: number, y: number) => { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); };
    for (const c of this.cmds) for (let i = 1; i < c.length; i += 2) add(c[i] as number, c[i + 1] as number);
    return { left: l, top: t, width: r - l, height: b - t };
  }
  /** The part of the path between two fractions of its length (flattened to short lines). */
  segment(from: number, to: number): Path {
    const pts: Pt[] = []; let cx = 0, cy = 0, sx = 0, sy = 0;
    for (const c of this.cmds) {
      if (c[0] === "M") { cx = sx = c[1]; cy = sy = c[2]; pts.push(O(cx, cy)); }
      else if (c[0] === "L") { cx = c[1]; cy = c[2]; pts.push(O(cx, cy)); }
      else if (c[0] === "C") { for (let i = 1; i <= 16; i++) { const t = i / 16, u = 1 - t; pts.push(O(u * u * u * cx + 3 * u * u * t * c[1] + 3 * u * t * t * c[3] + t * t * t * c[5], u * u * u * cy + 3 * u * u * t * c[2] + 3 * u * t * t * c[4] + t * t * t * c[6])); } cx = c[5]; cy = c[6]; }
      else if (c[0] === "Q") { for (let i = 1; i <= 12; i++) { const t = i / 12, u = 1 - t; pts.push(O(u * u * cx + 2 * u * t * c[1] + t * t * c[3], u * u * cy + 2 * u * t * c[2] + t * t * c[4])); } cx = c[3]; cy = c[4]; }
      else { cx = sx; cy = sy; pts.push(O(cx, cy)); }
    }
    const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    const total = len[len.length - 1], a = total * from, b = total * to, out = new Path();
    const at = (d: number): Pt => { let i = 1; while (i < len.length - 1 && len[i] < d) i++; const k = (d - len[i - 1]) / Math.max(1e-6, len[i] - len[i - 1]); return lerpO(pts[i - 1], pts[i], Math.min(1, Math.max(0, k))); };
    const s = at(a); out.moveTo(s.x, s.y);
    for (let i = 1; i < pts.length; i++) if (len[i] > a && len[i] < b) out.lineTo(pts[i].x, pts[i].y);
    const e = at(b); out.lineTo(e.x, e.y);
    return out;
  }
}

export type Brush = { kind: "radial"; colors: Color[]; cx: number; cy: number; r: number } | { kind: "vertical"; colors: Color[]; y0: number; y1: number };
export const radial = (colors: Color[], center: Pt, radius: number): Brush => ({ kind: "radial", colors, cx: center.x, cy: center.y, r: radius });
export const vertical = (colors: Color[], y0: number, y1: number): Brush => ({ kind: "vertical", colors, y0, y1 });
export type Paint = Color | Brush;
export type Style = { w: number; cap?: CanvasLineCap; join?: CanvasLineJoin; dash?: number[]; phase?: number };
export const Stroke = (w: number, cap: CanvasLineCap = "butt", join: CanvasLineJoin = "miter", dash?: number[], phase = 0): Style => ({ w, cap, join, dash, phase });

export class Scope {
  constructor(public g: CanvasRenderingContext2D, public width: number, public height: number) {}
  get minDim() { return Math.min(this.width, this.height); }
  private paint(p: Paint): string | CanvasGradient {
    if (!("kind" in p)) return css(p);
    const n = p.colors.length;
    const gr = p.kind === "radial" ? this.g.createRadialGradient(p.cx, p.cy, 0, p.cx, p.cy, Math.max(0.001, p.r)) : this.g.createLinearGradient(0, p.y0, 0, p.y1);
    p.colors.forEach((c, i) => gr.addColorStop(n === 1 ? 0 : i / (n - 1), css(c)));
    return gr;
  }
  private path(p: Path) { const q = new Path2D(); p.trace(q); return q; }
  drawPath(p: Path, paint: Paint, style?: Style) {
    const g = this.g, q = this.path(p);
    if (!style) { g.fillStyle = this.paint(paint); g.fill(q); return; }
    g.strokeStyle = this.paint(paint); g.lineWidth = style.w; g.lineCap = style.cap ?? "butt"; g.lineJoin = style.join ?? "miter";
    g.setLineDash(style.dash ?? []); g.lineDashOffset = style.phase ?? 0; g.stroke(q); g.setLineDash([]);
  }
  drawLine(c: Color, a: Pt, b: Pt, w: number, cap: CanvasLineCap = "butt") {
    const g = this.g; g.strokeStyle = css(c); g.lineWidth = w; g.lineCap = cap; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
  }
  drawCircle(c: Color, r: number, at: Pt) { const g = this.g; g.fillStyle = css(c); g.beginPath(); g.arc(at.x, at.y, Math.max(0, r), 0, Math.PI * 2); g.fill(); }
  drawOval(paint: Paint, topLeft: Pt, w: number, h: number) {
    const g = this.g; g.fillStyle = this.paint(paint); g.beginPath(); g.ellipse(topLeft.x + w / 2, topLeft.y + h / 2, Math.max(0, w / 2), Math.max(0, h / 2), 0, 0, Math.PI * 2); g.fill();
  }
  clipPath(p: Path, block: () => void) { this.g.save(); this.g.clip(this.path(p)); block(); this.g.restore(); }
  /** Apply transforms in order, draw, then undo them. */
  withTransform(setup: (s: TransformOps) => void, block: () => void) {
    this.g.save(); setup(new TransformOps(this.g)); block(); this.g.restore();
  }
  rotate(deg: number, pivot: Pt, block: () => void) { this.withTransform((t) => t.rotate(deg, pivot), block); }
}
export class TransformOps {
  constructor(private g: CanvasRenderingContext2D) {}
  translate(x: number, y: number) { this.g.translate(x, y); }
  scale(sx: number, sy: number, pivot: Pt = O(0, 0)) { this.g.translate(pivot.x, pivot.y); this.g.scale(sx, sy); this.g.translate(-pivot.x, -pivot.y); }
  rotate(deg: number, pivot: Pt = O(0, 0)) { this.g.translate(pivot.x, pivot.y); this.g.rotate((deg * Math.PI) / 180); this.g.translate(-pivot.x, -pivot.y); }
}

/** Fit a canvas to its CSS size at up to 2x pixel density. */
export function fitCanvas(c: HTMLCanvasElement): { g: CanvasRenderingContext2D; w: number; h: number } {
  const dpr = Math.min(2, window.devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight;
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  const g = c.getContext("2d")!; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  return { g, w, h };
}
