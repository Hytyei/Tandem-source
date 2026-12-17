// Shared pieces for the games: the perf log, the clock, the top bar, answer keys and floating feedback.
import { ComponentChildren, createContext } from "preact";
import { useContext, useEffect, useRef, useState } from "preact/hooks";

export class PerfLog {
  private ms: number[] = []; hits = 0; misses = 0;
  react(v: number) { if (v >= 1 && v <= 120000) this.ms.push(Math.round(v)); }
  hit() { this.hits++; } miss() { this.misses++; }
  clear() { this.ms = []; this.hits = 0; this.misses = 0; }
  get best() { return this.ms.length ? Math.min(...this.ms) : 0; }
  get avg() { return this.ms.length ? Math.round(this.ms.reduce((a, b) => a + b, 0) / this.ms.length) : 0; }
  get samples() { return this.ms.length; }
  toBody() { return !this.ms.length && this.hits + this.misses === 0 ? null : { bestMs: this.best, avgMs: this.avg, n: this.ms.length, hits: this.hits, misses: this.misses }; }
}

export type FxKind = "good" | "bad" | "gold";
export type Fx = { burst(text?: string, kind?: FxKind, x?: number, y?: number): void; shake(): void };
export type Env = { perf: PerfLog; fx: Fx; beat: number | null; rival: string | null; tint: string };
export const GameEnv = createContext<Env>({ perf: new PerfLog(), fx: { burst() {}, shake() {} }, beat: null, rival: null, tint: "#f6f2ff" });
export const useGame = () => useContext(GameEnv);

/** Calls [cb] every animation frame with the milliseconds since the last one (never more than 100: a hidden tab pauses the game). */
export function useFrame(cb: (dt: number, now: number) => void, running = true) {
  const f = useRef(cb); f.current = cb;
  useEffect(() => {
    if (!running) return;
    let raf = 0, last = performance.now(), t = 0;
    const loop = (now: number) => { const dt = Math.min(100, now - last); last = now; t += dt; f.current(dt, t); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running]);
}

/** Milliseconds played so far, ticking every frame while [running]; [onUp] fires once at [limitMs]. */
export function useClock(running: boolean, limitMs: number, onUp: () => void): number {
  const [el, setEl] = useState(0); const done = useRef(false); const up = useRef(onUp); up.current = onUp; const acc = useRef(0);
  useFrame((dt) => {
    if (done.current) return;
    acc.current += dt; const v = Math.min(acc.current, limitMs); setEl(v);
    if (acc.current >= limitMs) { done.current = true; up.current(); }
  }, running);
  return el;
}
/** The latest value of something, readable from timers and handlers without stale closures. */
export function useLatest<T>(v: T) { const r = useRef(v); r.current = v; return r; }
export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** A timer that is cancelled when the game leaves the screen. */
export function useTimeouts() {
  const ids = useRef<number[]>([]);
  useEffect(() => () => ids.current.forEach(clearTimeout), []);
  return (fn: () => void, ms: number) => { ids.current.push(window.setTimeout(fn, ms)); };
}

export function RoundHud({ score, leftLabel, leftValue, progress, low, detail }: { score: number; leftLabel: string; leftValue: string; progress?: number; low?: boolean; detail?: string }) {
  const { beat, rival } = useGame();
  const [pulse, setPulse] = useState(0); const last = useRef(score);
  useEffect(() => { if (score > last.current) setPulse((p) => p + 1); last.current = score; }, [score]);
  return (
    <div class="hud">
      {progress != null && <div class="hud-bar"><i class={low ? "low" : ""} style={`width:${Math.max(0, Math.min(1, progress)) * 100}%`} /></div>}
      <div class="hud-row">
        <div class="hud-side"><span>{leftLabel}</span><b class={low ? "low" : ""}>{leftValue}</b></div>
        <div class="hud-mid"><b key={pulse} class={pulse ? "pulse" : ""}>{score}</b>{detail && <span>{detail}</span>}</div>
        <div class="hud-side r"><span>{beat != null ? rival ?? "To beat" : ""}</span><b>{beat ?? ""}</b></div>
      </div>
    </div>
  );
}
export function Hud({ leftMs, totalMs, score, detail }: { leftMs: number; totalMs: number; score: number; detail?: string }) {
  const secs = Math.ceil(leftMs / 1000);
  return <RoundHud score={score} leftLabel="Time" leftValue={`${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`} progress={leftMs / totalMs} low={secs <= 5} detail={detail} />;
}
export const dots = (n: number) => (n > 0 ? "●".repeat(n) : "–");

export type Lit = "idle" | "on" | "good" | "bad";
export function useKeyFlash() {
  const [f, setF] = useState<{ i: number; ok: boolean; n: number }>({ i: -1, ok: true, n: 0 });
  useEffect(() => { if (f.n === 0) return; const t = setTimeout(() => setF((x) => (x.n === f.n ? { ...x, i: -1 } : x)), 260); return () => clearTimeout(t); }, [f.n]);
  return { of: (i: number): Lit => (i !== f.i ? "idle" : f.ok ? "good" : "bad"), show: (i: number, ok: boolean) => setF((x) => ({ i, ok, n: x.n + 1 })) };
}
export type KeyFlash = ReturnType<typeof useKeyFlash>;

export function GlassKey({ lit = "idle", onTap, children, style, class: cls }: { lit?: Lit; onTap: () => void; children?: ComponentChildren; style?: string; class?: string }) {
  return <button class={`gkey ${lit} ${cls ?? ""}`} style={style} onPointerDown={(e) => { e.preventDefault(); onTap(); }}>{children}</button>;
}
export function AnswerGrid({ options, flash, onPick }: { options: string[]; flash: KeyFlash; onPick: (i: number) => void }) {
  return <div class="answers">{options.map((o, i) => <GlassKey lit={flash.of(i)} onTap={() => onPick(i)} style="min-height:80px"><span class="ans">{o}</span></GlassKey>)}</div>;
}
/** The question of an answer game: a new one rises into place. */
export function Question({ k, children }: { k: unknown; children: ComponentChildren }) { return <div class="question" key={String(k)}>{children}</div>; }

/** A canvas that fits its box at the device pixel ratio (capped at 2) and reports pointer taps in CSS pixels. */
export function useCanvas(draw: (g: CanvasRenderingContext2D, w: number, h: number, t: number, dt: number) => void, running = true, onDown?: (x: number, y: number, w: number, h: number) => void, onMove?: (x: number, y: number, w: number, h: number) => void) {
  const ref = useRef<HTMLCanvasElement>(null); const d = useRef(draw); d.current = draw; const od = useRef(onDown); od.current = onDown; const om = useRef(onMove); om.current = onMove;
  useFrame((dtMs, t) => {
    const c = ref.current; if (!c) return;
    const r = c.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    const g = c.getContext("2d")!; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    d.current(g, w, h, t, Math.min(dtMs / 1000, 0.05));
  }, running);
  const pos = (e: PointerEvent) => { const r = ref.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r.width, r.height] as const; };
  const props = {
    ref, class: "gcanvas",
    onPointerDown: (e: PointerEvent) => { e.preventDefault(); (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); const [x, y, w, h] = pos(e); od.current?.(x, y, w, h); },
    onPointerMove: (e: PointerEvent) => { if (e.buttons || e.pointerType === "touch") { const [x, y, w, h] = pos(e); om.current?.(x, y, w, h); } },
  };
  return props;
}

export const glow = (g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, a: number) => {
  const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, color.replace("A", String(a))); gr.addColorStop(1, color.replace("A", "0"));
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
};
export const rgba = (hex: number, a: number) => `rgba(${(hex >> 16) & 255},${(hex >> 8) & 255},${hex & 255},${a})`;
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const heartPath = (g: CanvasRenderingContext2D, cx: number, cy: number, s: number) => {
  g.beginPath(); g.moveTo(cx, cy + s * 0.7);
  g.bezierCurveTo(cx - s * 1.25, cy - s * 0.05, cx - s * 0.6, cy - s * 1.05, cx, cy - s * 0.42);
  g.bezierCurveTo(cx + s * 0.6, cy - s * 1.05, cx + s * 1.25, cy - s * 0.05, cx, cy + s * 0.7); g.closePath();
};
export const sparklePath = (g: CanvasRenderingContext2D, cx: number, cy: number, r: number) => {
  g.beginPath(); g.moveTo(cx, cy - r); g.quadraticCurveTo(cx, cy, cx + r, cy); g.quadraticCurveTo(cx, cy, cx, cy + r);
  g.quadraticCurveTo(cx, cy, cx - r, cy); g.quadraticCurveTo(cx, cy, cx, cy - r); g.closePath();
};

// ---- colour helpers and the lit sphere every game shares (a port of GameFeel.kt orb/glow)
export const hexRgb = (h: string): [number, number, number] => { const n = parseInt(h.replace("#", ""), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
export const mix = (a: string, b: string, t: number) => { const x = hexRgb(a), y = hexRgb(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
export const col = (h: string, a: number) => { const [r, g, b] = hexRgb(h); return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, a))})`; };
export function glowAt(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, a: number) {
  if (a <= 0 || r <= 0) return;
  const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col(color, Math.min(1, a))); gr.addColorStop(1, col(color, 0));
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
}
export function orbAt(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, lit = 1, alpha = 1) {
  glowAt(g, x, y, r * (1.5 + 1.6 * lit), color, (0.1 + 0.45 * lit) * alpha);
  const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x - r * 0.35, y - r * 0.4, r * 1.35);
  gr.addColorStop(0, col(mix(color, "#ffffff", 0.35 + 0.6 * lit), (0.55 + 0.45 * lit) * alpha));
  gr.addColorStop(0.5, col(color, (0.5 + 0.45 * lit) * alpha));
  gr.addColorStop(1, col(mix(color, "#120d3a", 0.55), (0.6 + 0.35 * lit) * alpha));
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  g.strokeStyle = `rgba(255,255,255,${(0.08 + 0.3 * lit) * alpha})`; g.lineWidth = 1; g.beginPath(); g.arc(x, y, r * 1.16, 0, Math.PI * 2); g.stroke();
}
/** A static lit sphere that fills its box ([r] is the radius as a fraction of the box's short side). */
export function Orb({ color, lit = 1, alpha = 1, r = 0.36, ring, style, class: cls }: { color: string; lit?: number; alpha?: number; r?: number; ring?: string; style?: string; class?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, draw = () => {
      const b = c.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.round(b.width * dpr); c.height = Math.round(b.height * dpr);
      const g = c.getContext("2d")!; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const rr = Math.min(b.width, b.height) * r; orbAt(g, b.width / 2, b.height / 2, rr, color, lit, alpha);
      if (ring) { g.strokeStyle = ring; g.lineWidth = 2; g.beginPath(); g.arc(b.width / 2, b.height / 2, rr * 1.2, 0, Math.PI * 2); g.stroke(); }
    };
    draw(); const ro = new ResizeObserver(draw); ro.observe(c); return () => ro.disconnect();
  }, [color, lit, alpha, r, ring]);
  return <canvas ref={ref} class={cls} style={`width:100%;height:100%;display:block;pointer-events:none;${style ?? ""}`} />;
}

export function softHeartAt(g: CanvasRenderingContext2D, x: number, y: number, s: number, color = "#ff8fa3", alpha = 1, dim = 0) {
  glowAt(g, x, y, s * 1.9, color, 0.42 * alpha * (1 - dim));
  const base = mix(color, "#6e6290", dim);
  const gr = g.createRadialGradient(x - s * 0.25, y - s * 0.35, 0, x - s * 0.25, y - s * 0.35, s * 1.15);
  gr.addColorStop(0, col(mix(base, "#ffffff", 0.8), alpha)); gr.addColorStop(0.5, col(mix(base, "#ffffff", 0.25), alpha)); gr.addColorStop(1, col(mix(base, "#b0305a", 0.45), alpha));
  heartPath(g, x, y, s * 0.62); g.fillStyle = gr; g.fill();
}
