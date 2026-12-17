// Whack-a-Mole, Stack, Flappy Heart.
import { useMemo, useRef, useState } from "preact/hooks";
import { GameProps } from "./games1";
import { RoundHud, dots, glowAt, col, mix, sparklePath, softHeartAt, useCanvas, useFrame, useGame, useTimeouts } from "./kit";
import { Rnd } from "./rng";

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const easeOut3 = (v: number) => 1 - (1 - Math.max(0, Math.min(1, v))) ** 3;

// ------------------------------------------------------------------ Whack-a-Mole
type Spawn = { t: number; hole: number; kind: number; life: number }; // 0 mole, 1 golden, 2 bomb
const moleLife = (t: number) => Math.max(Math.trunc(330 + 820 * Math.exp(-t / 32000) - Math.max(t - 90000, 0) / 600), 300);
const moleGap = (t: number) => Math.max(Math.trunc(170 + 530 * Math.exp(-t / 30000) - Math.max(t - 90000, 0) / 800), 130);
const HORIZON = 600000;

function molePeek(g: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number, kind: number, up: number, light: string) {
  const hx = x0 + w / 2, hy = y0 + h * 0.72, hw = w * 0.4, hh = h * 0.1;
  const oval = () => { g.beginPath(); g.ellipse(hx, hy, hw, hh, 0, 0, Math.PI * 2); };
  oval(); g.fillStyle = "#0b0824"; g.fill(); g.strokeStyle = col(light, 0.22); g.lineWidth = 1; oval(); g.stroke();
  if (up <= 0) return;
  const bw = w * 0.5, bh = h * 0.5, top = hy - bh * up;
  g.save(); g.beginPath(); g.rect(x0 - 40, y0 - 40, w + 80, hy - (y0 - 40)); g.clip();
  if (kind === 2) {
    const cx = hx, cy = top + bw * 0.5, gr = g.createRadialGradient(cx - bw * 0.15, cy - bw * 0.18, 0, cx - bw * 0.15, cy - bw * 0.18, bw * 0.6);
    gr.addColorStop(0, "#4a3f78"); gr.addColorStop(1, "#14102e"); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, bw * 0.45, 0, Math.PI * 2); g.fill();
    const fx = cx + bw * 0.2, fy = cy - bw * 0.5; g.strokeStyle = col("#b9a7ff", 0.6); g.lineWidth = 2; g.beginPath(); g.moveTo(cx + bw * 0.1, cy - bw * 0.4); g.lineTo(fx, fy); g.stroke();
    glowAt(g, fx, fy, bw * 0.35, "#ff7d96", 0.8); g.fillStyle = "#ffd6de"; g.beginPath(); g.arc(fx, fy, 3, 0, Math.PI * 2); g.fill();
  } else {
    const gold = kind === 1, stops = gold ? ["#fff1c9", "#ffc56e", "#b9852e"] : ["#ede6ff", "#b9a7ff", "#6e5db0"];
    if (gold) glowAt(g, hx, top + bh * 0.3, bw, "#ffd58a", 0.45);
    const gr = g.createRadialGradient(hx - bw * 0.18, top + bh * 0.18, 0, hx - bw * 0.18, top + bh * 0.18, bw * 1.1); gr.addColorStop(0, stops[0]); gr.addColorStop(0.5, stops[1]); gr.addColorStop(1, stops[2]);
    g.fillStyle = gr; g.beginPath(); g.roundRect(hx - bw / 2, top, bw, bh * 1.2, bw / 2); g.fill();
    const ey = top + bh * 0.32; g.fillStyle = "#1c1440"; for (const dx of [-0.16, 0.16]) { g.beginPath(); g.arc(hx + bw * dx, ey, bw * 0.06, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = "#ff9db5"; g.beginPath(); g.ellipse(hx, ey + bw * 0.15, bw * 0.07, bw * 0.05, 0, 0, Math.PI * 2); g.fill();
    if (gold) { sparklePath(g, hx + bw * 0.42, top + bh * 0.05, bw * 0.14); g.fillStyle = "#fff"; g.fill(); }
  }
  g.restore();
  g.fillStyle = "#0b0824"; g.beginPath(); g.ellipse(hx, hy, hw, hh, 0, 0, Math.PI); g.closePath(); g.fill();
  g.strokeStyle = col(light, 0.3); g.beginPath(); g.ellipse(hx, hy, hw, hh, 0, 0, Math.PI); g.stroke();
}

export function Whack({ seed, finish }: GameProps) {
  const { perf, fx, tint } = useGame();
  const spawns = useMemo(() => {
    const r = Rnd.long(seed), freeAt = new Array(9).fill(0), out: Spawn[] = []; let t = 600;
    while (t < HORIZON) {
      const life = moleLife(t), free = range(9).filter((h) => freeAt[h] <= t);
      if (free.length) { const h = free[r.next(free.length)], roll = r.next(100); out.push({ t, hole: h, kind: roll < 14 ? 2 : roll < 22 ? 1 : 0, life }); freeAt[h] = t + life + 90; }
      t += moleGap(t);
    }
    return out;
  }, [seed]);
  const st = useRef({ el: 0, next: 0, up: [] as number[], whacked: new Set<number>(), points: 0, streak: 0, lives: 3, over: false });
  const [hud, setHud] = useState({ points: 0, streak: 0, lives: 3 }); const sync = () => setHud({ points: st.current.points, streak: st.current.streak, lives: st.current.lives });
  const end = () => { const s = st.current; if (s.over) return; s.over = true; finish(Math.max(0, s.points)); };
  const activeAt = (h: number, t: number) => { for (let i = spawns.length ? lowerBound(spawns, t - 1200) : 0; i < spawns.length && spawns[i].t <= t; i++) { const s = spawns[i]; if (s.hole === h && !st.current.whacked.has(i) && t < s.t + s.life) return i; } return null; };
  useFrame((dt) => {
    const s = st.current; if (s.over) return; s.el += dt;
    if (s.el >= HORIZON) return end();
    while (s.next < spawns.length && spawns[s.next].t <= s.el) s.up.push(s.next++);
    const gone = s.up.filter((i) => spawns[i].t + spawns[i].life <= s.el); s.up = s.up.filter((i) => !gone.includes(i));
    for (const i of gone) if (!s.over && spawns[i].kind !== 2 && !s.whacked.has(i)) { s.lives--; s.streak = 0; perf.miss(); fx.burst("Got away", "bad"); sync(); if (s.lives <= 0) end(); }
  });
  const tap = (h: number) => {
    const s = st.current; if (s.over) return; const t = s.el, i = activeAt(h, t);
    if (i == null) { s.streak = 0; perf.miss(); fx.burst("", "bad"); sync(); return; }
    const sp = spawns[i]; s.whacked.add(i);
    if (sp.kind === 2) { s.lives--; s.streak = 0; perf.miss(); fx.burst("Bomb", "bad"); if (s.lives <= 0) end(); }
    else { const g = sp.kind === 1 ? 30 + Math.min(s.streak, 5) * 2 : 8 + Math.min(s.streak, 5) * 2; s.points += g; s.streak++; perf.hit(); perf.react(t - sp.t); fx.burst(`+${g}`, sp.kind === 1 ? "gold" : "good"); }
    sync();
  };
  const geom = (w: number, h: number) => { const gap = 12, cell = Math.min((w - 40 - gap * 2) / 3, (h - 40 - gap * 2) / 3), x0 = (w - (cell * 3 + gap * 2)) / 2, y0 = (h - (cell * 3 + gap * 2)) / 2; return { gap, cell, x0, y0 }; };
  const cv = useCanvas((g, w, h) => {
    const { gap, cell, x0, y0 } = geom(w, h), el = st.current.el;
    for (let k = 0; k < 9; k++) {
      const cx = x0 + (k % 3) * (cell + gap), cy = y0 + Math.floor(k / 3) * (cell + gap), a = activeAt(k, el), s = a != null ? spawns[a] : null; let up = 0;
      if (s) { const inP = easeOut3((el - s.t) / Math.min(140, s.life * 0.25)), outP = Math.max(0, Math.min(1, (s.t + s.life - el) / Math.min(160, s.life * 0.25))); up = Math.min(inP, outP); }
      molePeek(g, cx, cy, cell, cell, s?.kind ?? 0, up, tint);
    }
  }, true, (x, y, w, h) => { const { gap, cell, x0, y0 } = geom(w, h); for (let k = 0; k < 9; k++) { const cx = x0 + (k % 3) * (cell + gap), cy = y0 + Math.floor(k / 3) * (cell + gap); if (x >= cx && x <= cx + cell && y >= cy && y <= cy + cell) { tap(k); return; } } });
  return (
    <div class="gcol">
      <RoundHud score={hud.points} leftLabel="Lives" leftValue={dots(Math.max(0, hud.lives))} detail={hud.streak >= 2 ? `${hud.streak} in a row` : "points"} />
      <div class="sub" style="text-align:center;font-size:14px;padding-top:8px">Tap every mole, never the bombs</div>
      <canvas {...cv} />
    </div>
  );
}
function lowerBound(a: Spawn[], t: number) { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m].t < t) lo = m + 1; else hi = m; } return lo; }

// ------------------------------------------------------------------ Stack
type Cut = { left: number; width: number; y: number; k: number; vy: number; age: number };
function stackBlock(g: CanvasRenderingContext2D, k: number, x: number, y: number, w: number, h: number, warm: string, cool: string, top: boolean, alpha = 1) {
  let f = (k % 24) / 12; if (f > 1) f = 2 - f; const c = mix(warm, cool, f);
  if (top) glowAt(g, x + w / 2, y + h / 2, w * 0.7, c, 0.28 * alpha);
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, col(mix(c, "#ffffff", 0.35), 0.95 * alpha)); gr.addColorStop(1, col(c, 0.78 * alpha));
  g.fillStyle = gr; g.beginPath(); g.roundRect(x, y, w, h, 8); g.fill();
  g.fillStyle = `rgba(255,255,255,${0.5 * alpha})`; g.beginPath(); g.roundRect(x + w * 0.04, y + 1.5, w * 0.92, 1.2, 1); g.fill();
}
export function Stack({ seed, finish }: GameProps) {
  const { perf, fx, tint } = useGame(); const later = useTimeouts(); const sides = useMemo(() => { const r = Rnd.long(seed); return range(1000).map(() => r.bool()); }, [seed]);
  const S = useRef({ lefts: [] as number[], widths: [] as number[], pos: 0, dir: 1, perfects: 0, shift: 0, over: false, cuts: [] as Cut[], w: 0, h: 0, ready: false });
  const [hud, setHud] = useState({ floors: 0, perfects: 0 }); const lh = 30;
  const score = () => Math.max(S.current.lefts.length - 1, 0) * 10 + S.current.perfects * 5;
  const drop = () => {
    const s = S.current; if (s.over || !s.ready) return;
    const pl = s.lefts[s.lefts.length - 1], pw = s.widths[s.widths.length - 1], d = s.pos - pl, tol = s.w * 0.014, yTop = s.h * 0.52, cx = pl + pw / 2;
    if (Math.abs(d) <= tol) { s.lefts.push(pl); s.widths.push(pw); s.perfects++; perf.hit(); fx.burst("Perfect", "gold", (cx / s.w) * 100); }
    else {
      const overlap = pw - Math.abs(d);
      if (overlap <= 4) { s.cuts.push({ left: s.pos, width: pw, y: yTop - lh, k: s.lefts.length, vy: 0, age: 0 }); s.over = true; perf.miss(); fx.burst("", "bad"); later(() => finish(score()), 900); return; }
      if (d > 0) s.cuts.push({ left: pl + pw, width: d, y: yTop - lh, k: s.lefts.length, vy: 0, age: 0 }); else s.cuts.push({ left: s.pos, width: -d, y: yTop - lh, k: s.lefts.length, vy: 0, age: 0 });
      s.lefts.push(Math.max(s.pos, pl)); s.widths.push(overlap); perf.miss();
    }
    s.shift = lh; s.dir = sides[s.lefts.length % sides.length] ? -1 : 1; s.pos = s.dir > 0 ? 0 : s.w - s.widths[s.widths.length - 1];
    setHud({ floors: Math.max(s.lefts.length - 1, 0), perfects: s.perfects });
  };
  const cv = useCanvas((g, w, h, _t, dt) => {
    const s = S.current; s.w = w; s.h = h;
    if (!s.ready && w > 10) { const bw = w * 0.56; s.lefts = [(w - bw) / 2]; s.widths = [bw]; s.pos = 0; s.dir = 1; s.ready = true; }
    if (!s.ready) return;
    s.cuts = s.cuts.filter((p) => { p.vy += 1600 * dt; p.y += p.vy * dt; p.age += dt; return p.age <= 0.9; });
    if (!s.over) {
      const speed = Math.min(w * (0.75 + 0.04 * Math.max(s.lefts.length - 1, 0)), w * 1.7);
      s.pos += s.dir * speed * dt; const maxPos = w - s.widths[s.widths.length - 1];
      if (s.pos > maxPos) { s.pos = maxPos; s.dir = -1; } if (s.pos < 0) { s.pos = 0; s.dir = 1; }
      s.shift *= Math.exp(-10 * dt);
    }
    const yTop = h * 0.52, n = s.lefts.length, me = "#ffb3d1";
    for (let k = 0; k < n; k++) { const y = yTop + (n - 1 - k) * lh - s.shift; if (y > h) continue; stackBlock(g, k, s.lefts[k], y, s.widths[k], lh - 3, tint, me, k === n - 1); }
    for (const p of s.cuts) stackBlock(g, p.k, p.left, p.y, p.width, lh - 3, tint, me, false, Math.max(0, 1 - p.age / 0.9));
    if (!s.over && n > 0) stackBlock(g, n, s.pos, yTop - lh - s.shift, s.widths[n - 1], lh - 3, tint, me, true);
  }, true, () => drop());
  return (
    <div class="gcol"><RoundHud score={hud.floors * 10 + hud.perfects * 5} leftLabel="Floors" leftValue={String(hud.floors)} detail={hud.perfects > 0 ? `${hud.perfects} perfect` : "points"} />
      <div class="gfield" style="position:relative"><canvas {...cv} style="position:absolute;inset:0;height:100%" />{hud.floors === 0 && <div class="sub" style="position:absolute;top:16px;width:100%;text-align:center;pointer-events:none">Tap to drop the block</div>}</div></div>
  );
}

// ------------------------------------------------------------------ Flappy Heart
export function Flap({ seed, finish }: GameProps) {
  const { perf, fx, tint } = useGame(); const later = useTimeouts();
  const gaps = useMemo(() => { const r = Rnd.long(seed); let prev = 0.5; return range(140).map(() => (prev = Math.min(0.76, Math.max(0.24, Math.fround(prev + (r.float() - 0.5) * 0.5))))); }, [seed]);
  const S = useRef({ started: false, dead: false, y: 0, vy: 0, scroll: 0, passed: 0, trail: [] as number[], w: 0, h: 0 });
  const [passed, setPassed] = useState(0);
  const spacing = 200, pipeW = 58, radius = 14;
  const flap = () => { const s = S.current; if (s.dead) return; s.started = true; s.vy = -430; };
  const cv = useCanvas((g, w, h, _t, dt) => {
    const s = S.current; s.w = w; s.h = h; const birdX = w * 0.28, firstX = w * 0.9;
    if (!s.started && s.y === 0) s.y = h * 0.45;
    if (s.started) {
      s.vy += 1350 * dt; s.y = Math.min(s.y + s.vy * dt, h - radius);
      if (!s.dead) {
        s.scroll += 165 * dt; s.trail.unshift(s.y); if (s.trail.length > 12) s.trail.pop();
        if (s.y < radius) { s.y = radius; if (s.vy < 0) s.vy = 0; }
        const q = (s.scroll + birdX - firstX - pipeW) / spacing, now = Math.min(Math.max(q < 0 ? 0 : Math.trunc(q) + 1, 0), gaps.length);
        if (now > s.passed) { s.passed = now; setPassed(now); perf.hit(); fx.burst("+10", "good", 28, (s.y / h) * 80); }
        let crash = s.y >= h - radius; const gapH = 170 - Math.min(s.passed, 30) * 1.6;
        for (let i = 0; i < gaps.length; i++) { const px = firstX + i * spacing - s.scroll; if (px > birdX + radius) break; if (px + pipeW < birdX - radius) continue; const gc = gaps[i] * h; if (s.y - radius < gc - gapH / 2 || s.y + radius > gc + gapH / 2) crash = true; }
        if (crash) { s.dead = true; perf.miss(); s.trail = []; fx.burst("", "bad"); later(() => finish(s.passed * 10), 900); }
      }
    }
    const gapH = 170 - Math.min(s.passed, 30) * 1.6;
    for (let i = 0; i < gaps.length; i++) {
      const px = firstX + i * spacing - s.scroll; if (px > w) break; if (px + pipeW < 0) continue;
      const gc = gaps[i] * h, topEnd = gc - gapH / 2, botStart = gc + gapH / 2;
      let gr = g.createLinearGradient(0, 0, 0, topEnd); gr.addColorStop(0, col(tint, 0.05)); gr.addColorStop(1, col(tint, 0.3)); g.fillStyle = gr; g.beginPath(); g.roundRect(px, -20, pipeW, topEnd + 20, 10); g.fill();
      gr = g.createLinearGradient(0, botStart, 0, h); gr.addColorStop(0, col(tint, 0.3)); gr.addColorStop(1, col(tint, 0.05)); g.fillStyle = gr; g.beginPath(); g.roundRect(px, botStart, pipeW, h - botStart + 20, 10); g.fill();
      g.strokeStyle = mix(tint, "#ffffff", 0.5); g.lineWidth = 2; for (const yy of [topEnd, botStart]) { g.beginPath(); g.moveTo(px + 6, yy); g.lineTo(px + pipeW - 6, yy); g.stroke(); glowAt(g, px + pipeW / 2, yy, pipeW * 0.8, tint, 0.25); }
    }
    s.trail.forEach((ty, k) => { g.fillStyle = col(tint, 0.22 * (1 - k / 12)); g.beginPath(); g.arc(birdX - k * 7, ty, Math.max(0.1, radius * (0.55 - k * 0.03)), 0, Math.PI * 2); g.fill(); });
    const tilt = Math.max(-0.5, Math.min(0.8, s.vy / 900)) * 40;
    g.save(); g.translate(birdX, s.y); g.rotate((tilt * Math.PI) / 180); softHeartAt(g, 0, 0, radius * 1.7, tint, 1, s.dead ? 1 : 0); g.restore();
  }, true, () => flap());
  return (
    <div class="gcol"><RoundHud score={passed * 10} leftLabel="Gaps" leftValue={String(passed)} detail="points" />
      <div class="gfield" style="position:relative"><canvas {...cv} style="position:absolute;inset:0;height:100%" />{!S.current.started && <div class="title" style="position:absolute;top:56%;width:100%;text-align:center;font-size:26px;pointer-events:none">Tap to fly</div>}</div></div>
  );
}
