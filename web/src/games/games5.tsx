// Star Path, Orbit, Meteor Drift.
import { useMemo, useRef, useState } from "preact/hooks";
import { GameProps } from "./games1";
import { Hud, RoundHud, col, dots, glowAt, orbAt, sparklePath, useCanvas, useClock, useGame, useLatest, useTimeouts } from "./kit";
import { Rnd } from "./rng";

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const TAU = Math.PI * 2, GOLD = "#ffd58a", ROSE = "#ff7d96";

// ------------------------------------------------------------------ Star Path
function constellation(seed: number, idx: number) {
  const r = Rnd.long(seed * 97 + idx), n = Math.min(6 + idx, 14), pts: [number, number][] = []; let tries = 0;
  while (pts.length < n && tries < 2000) {
    const p: [number, number] = [Math.fround(0.08 + r.float() * 0.84), Math.fround(0.06 + r.float() * 0.88)], gap = tries < 1500 ? 0.2 : 0.12;
    if (!pts.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < gap)) pts.push(p); tries++;
  }
  return pts;
}
export function StarPath({ seed, finish }: GameProps) {
  const total = 45000, { perf, fx, tint } = useGame(); const later = useTimeouts();
  const [idx, setIdx] = useState(0), [next, setNext] = useState(0), [points, setPoints] = useState(0), [wrong, setWrong] = useState(-1); const shown = useRef(performance.now());
  const stars = useMemo(() => constellation(seed, idx), [seed, idx]); const pts = useLatest(points); const el = useClock(true, total, () => finish(Math.max(0, pts.current)));
  const S = useRef({ stars, next, wrong }); S.current = { stars, next, wrong };
  const press = (x: number, y: number, w: number, h: number) => {
    const { stars: st, next: nx } = S.current; let hit = -1, best = 1e9;
    st.forEach((s, i) => { const d = Math.hypot(s[0] * w - x, s[1] * h - y); if (d < best) { best = d; hit = i; } });
    if (hit < 0 || best > 34 || hit < nx) return;
    if (hit === nx) {
      setPoints((p) => p + 5); perf.hit(); perf.react(performance.now() - shown.current); shown.current = performance.now();
      if (nx + 1 === st.length) { setPoints((p) => p + 20); fx.burst("+25", "gold"); setNext(0); setIdx((i) => i + 1); } else { setNext(nx + 1); fx.burst("+5", "good"); }
    } else { setPoints((p) => Math.max(0, p - 3)); setWrong(hit); later(() => setWrong(-1), 300); perf.miss(); fx.burst("−3", "bad"); }
  };
  const cv = useCanvas((g, w, h) => {
    const { stars: st, next: nx, wrong: wr } = S.current;
    g.lineCap = "round";
    for (let k = 1; k < nx; k++) { const a = st[k - 1], b = st[k]; for (const [c, lw] of [[col(tint, 0.25), 6], ["rgba(255,255,255,.8)", 1.5]] as [string, number][]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(a[0] * w, a[1] * h); g.lineTo(b[0] * w, b[1] * h); g.stroke(); } }
    g.textAlign = "center"; g.font = "13px Georgia, serif";
    st.forEach((s, k) => { const x = s[0] * w, y = s[1] * h, done = k < nx; orbAt(g, x, y, 9, done ? tint : "#e9e2ff", done ? 1 : 0.25); if (k === wr) { g.strokeStyle = ROSE; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 16, 0, TAU); g.stroke(); } g.fillStyle = done ? "rgba(255,255,255,.45)" : "rgba(255,255,255,.9)"; g.fillText(String(k + 1), x, y - 15); });
  }, true, press);
  return (
    <div class="gcol"><Hud leftMs={total - el} totalMs={total} score={points} detail={`constellation ${idx + 1}`} />
      <div class="sub" style="text-align:center;font-size:14px;padding-top:8px">Tap the stars in order, 1 to {stars.length}</div>
      <div style="flex:1;padding:24px;min-height:0;display:flex"><canvas {...cv} style="border-radius:0" /></div></div>
  );
}

// ------------------------------------------------------------------ Orbit
export function Orbit({ seed, finish }: GameProps) {
  const { perf, fx, tint } = useGame(); const later = useTimeouts();
  const gates = useMemo(() => { const r = Rnd.long(seed); let a = Math.fround(r.float() * 2 * Math.PI); return range(90).map(() => { a += 1.2 + r.float() * 2.8; return { at: a % TAU, flip: r.next(100) < 22 }; }); }, [seed]);
  const S = useRef({ hits: 0, points: 0, lives: 3, angle: -Math.PI / 2, dir: 1, over: false, flash: 0, w: 0, h: 0 }); const [hud, setHud] = useState({ points: 0, lives: 3, hits: 0 });
  const half = () => Math.max(0.46 - S.current.hits * 0.012, 0.16);
  const gap = (a: number, b: number) => Math.abs((((a - b) % TAU) + 3 * Math.PI) % TAU - Math.PI);
  const tap = () => {
    const s = S.current; if (s.over) return; const g0 = gates[Math.min(s.hits, gates.length - 1)], w0 = half(), d = gap(s.angle, g0.at);
    const rad = Math.min(s.w, s.h) * 0.36, mx = ((s.w / 2 + Math.cos(s.angle) * rad) / s.w) * 100;
    if (d <= w0) { const perfect = d < w0 * 0.3, g = 10 + (perfect ? 5 : 0); s.points += g; s.hits++; perf.hit(); s.flash = 1; if (g0.flip) s.dir = -s.dir; fx.burst(perfect ? "Perfect" : `+${g}`, perfect ? "gold" : "good", mx); }
    else { s.lives--; perf.miss(); fx.burst("", "bad"); if (s.lives <= 0) { s.over = true; later(() => finish(s.points), 900); } }
    setHud({ points: s.points, lives: s.lives, hits: s.hits });
  };
  const cv = useCanvas((g, w, h, _t, dt) => {
    const s = S.current; s.w = w; s.h = h;
    if (!s.over) { s.angle = (s.angle + s.dir * Math.min(1.5 + s.hits * 0.07, 4.6) * dt) % TAU; s.flash = Math.max(0, s.flash - dt * 3); }
    const cx = w / 2, cy = h / 2, rad = Math.min(w, h) * 0.36, gate = gates[Math.min(s.hits, gates.length - 1)], hf = half();
    orbAt(g, cx, cy, rad * 0.32, tint, 0.3 + 0.5 * s.flash);
    g.strokeStyle = "rgba(255,255,255,.1)"; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, rad, 0, TAU); g.stroke();
    g.lineCap = "round"; g.strokeStyle = col(tint, 0.25); g.lineWidth = 16; g.beginPath(); g.arc(cx, cy, rad, gate.at - hf, gate.at + hf); g.stroke();
    g.strokeStyle = tint; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, rad, gate.at - hf, gate.at + hf); g.stroke();
    for (let k = 1; k <= 8; k++) { const a = s.angle - s.dir * k * 0.05; g.fillStyle = `rgba(255,255,255,${0.14 * (1 - k / 9)})`; g.beginPath(); g.arc(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, 9 * (1 - k / 12), 0, TAU); g.fill(); }
    orbAt(g, cx + Math.cos(s.angle) * rad, cy + Math.sin(s.angle) * rad, 10, "#e9e2ff", 1);
  }, true, () => tap());
  return (
    <div class="gcol"><RoundHud score={hud.points} leftLabel="Lives" leftValue={dots(Math.max(0, hud.lives))} detail={`${hud.hits} gates`} />
      <div class="gfield" style="position:relative"><canvas {...cv} style="position:absolute;inset:0;height:100%" />{hud.hits === 0 && <div class="sub" style="position:absolute;bottom:48px;width:100%;text-align:center;pointer-events:none">Tap when the moon is in the light</div>}</div></div>
  );
}

// ------------------------------------------------------------------ Meteor Drift
type Fall = { t: number; x: number; meteor: boolean; dur: number };
const fallTime = (t: number) => Math.max(Math.trunc(560 + 2140 * Math.exp(-t / 34000) - Math.max(t - 90000, 0) / 300), 360);
const fallGap = (t: number) => Math.max(Math.trunc(135 + 425 * Math.exp(-t / 32000) - Math.max(t - 90000, 0) / 1000), 95);
const DH = 600000;
export function Drift({ seed, finish }: GameProps) {
  const { perf, fx, tint } = useGame();
  const falls = useMemo(() => { const r = Rnd.long(seed), out: Fall[] = []; let t = 500; while (t < DH) { const odds = Math.min(30 + Math.trunc(t / 1500), 72); out.push({ t, x: Math.fround(0.08 + r.float() * 0.84), meteor: r.next(100) < odds, dur: fallTime(t) }); t += fallGap(t); } return out; }, [seed]);
  const S = useRef({ px: 0.5, target: 0.5, el: 0, caught: new Set<number>(), shield: 0, trail: [] as number[], points: 0, lives: 3, over: false });
  const [hud, setHud] = useState({ points: 0, lives: 3, el: 0 });
  const first = (ms: number) => { let lo = 0, hi = falls.length; while (lo < hi) { const m = (lo + hi) >> 1; if (falls[m].t < ms - 2800) lo = m + 1; else hi = m; } return lo; };
  const end = () => { const s = S.current; if (s.over) return; s.over = true; falls.forEach((f, i) => { if (!f.meteor && !s.caught.has(i) && f.t + f.dur < s.el) perf.miss(); }); finish(Math.max(0, s.points)); };
  const cv = useCanvas((g, w, h, _t, dt) => {
    const s = S.current;
    if (!s.over) {
      s.el += dt * 1000; if (s.el >= DH) end();
      s.px += (s.target - s.px) * (1 - Math.exp(-14 * dt)); s.trail.unshift(s.px); if (s.trail.length > 10) s.trail.pop();
      const py = h * 0.86, reach = 30, ms = s.el; let changed = false;
      for (let i = first(ms); i < falls.length && falls[i].t <= ms && !s.over; i++) {
        const f = falls[i]; if (s.caught.has(i) || ms > f.t + f.dur) continue; const y = ((ms - f.t) / f.dur) * (h + 40) - 20;
        if (Math.abs(y - py) < reach && Math.abs(f.x * w - s.px * w) < reach) {
          s.caught.add(i);
          if (f.meteor) { if (ms >= s.shield) { s.lives--; s.shield = ms + 900; perf.miss(); fx.burst("Hit", "bad", f.x * 100, (y / h) * 80); changed = true; if (s.lives <= 0) end(); } }
          else { s.points += 5; perf.hit(); fx.burst("+5", "gold", f.x * 100, (y / h) * 80); changed = true; }
        }
      }
      if (changed) setHud({ points: s.points, lives: s.lives, el: ms });
    }
    const ms = s.el;
    for (let i = first(ms); i < falls.length && falls[i].t <= ms; i++) {
      const f = falls[i]; if (s.caught.has(i) || ms > f.t + f.dur) continue; const y = ((ms - f.t) / f.dur) * (h + 40) - 20, x = f.x * w;
      if (f.meteor) { for (let k = 1; k <= 6; k++) { g.fillStyle = col(ROSE, 0.12 * (1 - k / 7)); g.beginPath(); g.arc(x, y - k * 7, 10 * (1 - k / 9), 0, TAU); g.fill(); } orbAt(g, x, y, 11, "#6b4a7a", 0.25); glowAt(g, x, y, 18, ROSE, 0.35); }
      else { glowAt(g, x, y, 22, GOLD, 0.45); sparklePath(g, x, y, 11); g.fillStyle = GOLD; g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(x, y, 2.5, 0, TAU); g.fill(); }
    }
    const py = h * 0.86, shield = ms < s.shield;
    s.trail.forEach((tx, k) => { g.fillStyle = col(tint, 0.16 * (1 - k / 10)); g.beginPath(); g.arc(tx * w, py + k * 3, Math.max(0.1, 12 * (1 - k / 14)), 0, TAU); g.fill(); });
    orbAt(g, s.px * w, py, 13, shield ? ROSE : tint, shield ? 0.5 : 1);
  }, true, (x, _y, w) => { S.current.target = Math.min(0.95, Math.max(0.05, x / w)); }, (x, _y, w) => { S.current.target = Math.min(0.95, Math.max(0.05, x / w)); });
  return (
    <div class="gcol"><RoundHud score={hud.points} leftLabel="Lives" leftValue={dots(Math.max(0, hud.lives))} detail="catch stars, dodge meteors" />
      <div class="gfield" style="position:relative"><canvas {...cv} style="position:absolute;inset:0;height:100%" />{S.current.el < 2500 && <div class="sub" style="position:absolute;top:45%;width:100%;text-align:center;pointer-events:none">Slide your finger to move your light</div>}</div></div>
  );
}
