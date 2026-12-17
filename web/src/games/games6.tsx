// Pulse, Firefly Count, Twin Stars.
import { useMemo, useRef, useState } from "preact/hooks";
import { GameProps } from "./games1";
import { AnswerGrid, Hud, RoundHud, col, dots, glowAt, heartPath, orbAt, sparklePath, useCanvas, useClock, useGame, useKeyFlash, useLatest, useTimeouts } from "./kit";
import { Rnd, shuffled } from "./rng";

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const TAU = Math.PI * 2, f32 = Math.fround;

// ------------------------------------------------------------------ Pulse
type Ring = { t: number; speed: number };
export function Pulse({ seed, finish }: GameProps) {
  const { perf, fx, tint } = useGame(); const later = useTimeouts();
  const rings = useMemo(() => {
    const r = Rnd.long(seed), out: Ring[] = []; let t = 900, k = 0;
    while (t < 600000) { out.push({ t, speed: Math.min(f32(0.62 + k * 0.012), 1.35) }); t += (r.float() < f32(0.15) && k > 6 ? 380 : Math.max(1350 - k * 14, 560)) + r.range(0, 260); k++; }
    return out;
  }, [seed]);
  const S = useRef({ el: 0, resolved: new Map<number, number>(), lives: 3, points: 0, combo: 0, over: false, flash: 0 }); const [hud, setHud] = useState({ points: 0, lives: 3, combo: 0 });
  const sync = () => { const s = S.current; setHud({ points: s.points, lives: s.lives, combo: s.combo }); };
  const rad = (i: number) => ((S.current.el - rings[i].t) / 1000) * rings[i].speed;
  const loseLife = () => { const s = S.current; s.lives--; s.combo = 0; perf.miss(); if (s.lives <= 0 && !s.over) { s.over = true; later(() => finish(s.points), 800); } sync(); };
  const tap = () => {
    const s = S.current; if (s.over) return; let best = -1, bd = 1e9;
    for (let i = 0; i < rings.length && rings[i].t <= s.el; i++) { if (s.resolved.has(i) || rad(i) >= 1.2) continue; const d = Math.abs(rad(i) - 1); if (d < bd) { bd = d; best = i; } }
    const off = best >= 0 ? bd : 9;
    if (best >= 0 && off < 0.06) { s.resolved.set(best, 2); s.combo++; s.points += 30 + s.combo * 2; perf.hit(); s.flash = 1; fx.burst("Perfect", "gold", 50, 52); sync(); }
    else if (best >= 0 && off < 0.15) { s.resolved.set(best, 1); s.combo++; s.points += 15 + s.combo; perf.hit(); s.flash = 0.6; fx.burst(`+${15 + s.combo}`, "good", 50, 52); sync(); }
    else { if (best >= 0 && off < 0.3) s.resolved.set(best, 0); fx.burst(best < 0 ? "Nothing there" : "Off beat", "bad"); loseLife(); }
  };
  const cv = useCanvas((g, w, h, _t, dt) => {
    const s = S.current;
    if (!s.over) {
      s.el += dt * 1000; if (s.el >= 600000) { s.over = true; finish(s.points); }
      let first = 0; while (first < rings.length && rings[first].t <= s.el - 4000) first++;
      for (let i = first; i < rings.length && rings[i].t <= s.el; i++) if (!s.resolved.has(i) && rad(i) > 1.2) { s.resolved.set(i, 0); fx.burst("Missed", "bad"); loseLife(); if (s.over) break; }
    }
    s.flash = Math.max(0, s.flash - dt * 60 * 0.08);
    const cx = w / 2, cy = h * 0.48, R = Math.min(w, h) * 0.34;
    glowAt(g, cx, cy, R * 1.8, tint, 0.1 + 0.25 * s.flash);
    g.strokeStyle = "rgba(255,255,255,.10)"; g.lineWidth = R * 0.15; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke();
    g.strokeStyle = `rgba(246,242,255,${0.75 + 0.25 * s.flash})`; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke();
    for (let i = 0; i < rings.length; i++) {
      if (rings[i].t > s.el) break; if (rings[i].t < s.el - 4000) continue; const r = rad(i), res = s.resolved.get(i);
      if (res != null && res > 0) continue; if (r > 1.5) continue;
      const a = r < 0.15 ? r / 0.15 : r > 1 ? (1.5 - r) / 0.5 : 1, near = 1 - Math.min(1, Math.max(0, Math.abs(r - 1) / 0.3));
      g.strokeStyle = col(tint, 0.25 * a); g.lineWidth = 10 * (0.4 + near); g.beginPath(); g.arc(cx, cy, Math.max(0.1, R * r), 0, TAU); g.stroke();
      g.strokeStyle = col(tint, 0.9 * a); g.lineWidth = 2 + 2 * near; g.beginPath(); g.arc(cx, cy, Math.max(0.1, R * r), 0, TAU); g.stroke();
    }
    orbAt(g, cx, cy, R * 0.12, tint, 0.6 + 0.4 * s.flash);
  }, true, () => tap());
  return (
    <div class="gcol"><RoundHud score={hud.points} leftLabel="Lives" leftValue={dots(Math.max(0, hud.lives))} detail={hud.combo >= 3 ? `${hud.combo} in a row` : "tap on the circle"} />
      <div class="gfield" style="position:relative"><canvas {...cv} style="position:absolute;inset:0;height:100%" /><div class="sub" style="position:absolute;bottom:32px;width:100%;text-align:center;font-size:14px;pointer-events:none">Tap anywhere when a ring meets the circle</div></div></div>
  );
}

// ------------------------------------------------------------------ Firefly Count
function fireflyRound(seed: number, idx: number) {
  const r = Rnd.long(seed * 41 + idx), n = Math.min(3 + Math.trunc(idx / 2) + r.range(0, 3), 16), spots: [number, number][] = []; let tries = 0;
  while (spots.length < n && tries < 3000) { const p: [number, number] = [f32(0.08 + r.float() * 0.84), f32(0.08 + r.float() * 0.84)]; if (!spots.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.12)) spots.push(p); tries++; }
  const ans = spots.length, opts = shuffled([ans, ...shuffled([ans - 2, ans - 1, ans + 1, ans + 2].filter((x) => x > 0), r).slice(0, 3)], r);
  return { spots, answer: ans, options: opts, showMs: Math.max(950 - idx * 35, 380) };
}
export function Firefly({ seed, finish }: GameProps) {
  const total = 45000, { perf, fx } = useGame(); const later = useTimeouts(); const flash = useKeyFlash();
  const [idx, setIdx] = useState(0), [showing, setShowing] = useState(true), [points, setPoints] = useState(0), [streak, setStreak] = useState(0);
  const round = useMemo(() => fireflyRound(seed, idx), [seed, idx]); const asked = useRef(0); const G = useRef({ glow: 0, target: 0, round, far: [] as number[] });
  G.current.round = round; const pts = useLatest(points); const el = useClock(true, total, () => finish(pts.current));
  useMemo(() => { G.current.glow = 0; G.current.target = 0; setShowing(true); const ids: any[] = []; ids.push(setTimeout(() => { G.current.target = 1; }, 350)); ids.push(setTimeout(() => { G.current.target = 0; }, 350 + 140 + round.showMs)); ids.push(setTimeout(() => { setShowing(false); asked.current = performance.now(); }, 350 + 140 + round.showMs + 220)); return () => ids.forEach(clearTimeout); }, [round]);
  const far = useMemo(() => { const r = Rnd.long(seed + idx); return range(18).map(() => [f32(r.float()), f32(r.float()), f32(0.08 + r.float() * 0.1)]); }, [seed, idx]);
  const cv = useCanvas((g, w, h, _t, dt) => {
    const s = G.current; s.glow += Math.sign(s.target - s.glow) * Math.min(Math.abs(s.target - s.glow), dt / (s.target > s.glow ? 0.14 : 0.22));
    for (const [x, y, a] of far) { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(x * w, y * h, 1.2, 0, TAU); g.fill(); }
    for (const p of s.round.spots) { const x = p[0] * w, y = p[1] * h; glowAt(g, x, y, 26, "#e8ff8a", 0.55 * s.glow); g.fillStyle = `rgba(247,255,208,${s.glow})`; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); }
  }, true);
  const answer = (k: number) => {
    if (showing) return; const ok = round.options[k] === round.answer;
    if (ok) { const got = 10 + (streak + 1) * 2 + round.answer; setStreak((s) => s + 1); setPoints((p) => p + got); perf.hit(); perf.react(performance.now() - asked.current); fx.burst(`+${got}`, "good"); flash.show(k, true); }
    else { setStreak(0); setPoints((p) => Math.max(0, p - 4)); perf.miss(); fx.burst(`It was ${round.answer}`, "bad"); flash.show(k, false); }
    setIdx((i) => i + 1);
  };
  return (
    <div class="gcol"><Hud leftMs={total - el} totalMs={total} score={points} detail={streak >= 3 ? `${streak} in a row` : `round ${idx + 1}`} />
      <div style="flex:1;margin:20px;border-radius:28px;background:rgba(11,8,40,.55);position:relative;overflow:hidden;min-height:0"><canvas {...cv} style="position:absolute;inset:0;height:100%" />{!showing && <div class="title" style="position:absolute;inset:0;display:grid;place-items:center;pointer-events:none">How many?</div>}</div>
      <div style="padding:0 16px 20px"><AnswerGrid options={round.options.map(String)} flash={flash} onPick={answer} /></div></div>
  );
}

// ------------------------------------------------------------------ Twin Stars
const TW = ["#ff8fa3", "#ffc56e", "#9be3a8", "#8db6ff", "#c2a3ff", "#8fe0e8"];
function twinShape(g: CanvasRenderingContext2D, kind: number, color: string, cx: number, cy: number, s: number, turn: number) {
  g.save(); g.translate(cx, cy); g.rotate((turn * Math.PI) / 180); g.fillStyle = color; g.strokeStyle = color;
  switch (kind) {
    case 0: g.beginPath(); g.arc(0, 0, s * 0.5, 0, TAU); g.fill(); break;
    case 1: g.lineWidth = s * 0.16; g.beginPath(); g.arc(0, 0, s * 0.44, 0, TAU); g.stroke(); break;
    case 2: sparklePath(g, 0, 0, s * 0.62); g.fill(); break;
    case 3: heartPath(g, 0, s * 0.05, s * 0.55); g.fill(); break;
    case 4: g.beginPath(); g.moveTo(0, -s * 0.6); g.lineTo(s * 0.46, 0); g.lineTo(0, s * 0.6); g.lineTo(-s * 0.46, 0); g.closePath(); g.fill(); break;
    case 5: g.beginPath(); g.moveTo(0, -s * 0.55); g.lineTo(s * 0.55, s * 0.42); g.lineTo(-s * 0.55, s * 0.42); g.closePath(); g.fill(); break;
    case 6: g.fillRect(-s * 0.4, -s * 0.4, s * 0.8, s * 0.8); break;
    default: g.beginPath(); g.arc(0, 0, s * 0.5, 0, TAU); g.fill(); g.fillStyle = "#1a1450"; g.beginPath(); g.arc(s * 0.22, -s * 0.14, s * 0.44, 0, TAU); g.fill();
  }
  g.restore();
}
function twinPuzzle(seed: number, idx: number) {
  const r = Rnd.long(seed * 53 + idx), [cols, rows] = [[3, 3], [3, 4], [4, 4], [4, 5], [5, 5], [5, 6]][Math.min(Math.trunc(idx / 2), 5)], n = cols * rows;
  const pairs: [number, number][] = []; for (let s = 0; s < 8; s++) for (let c = 0; c < TW.length; c++) pairs.push([s, c]);
  const all = shuffled(pairs, r).slice(0, n - 1), a = r.next(n - 1), tiles = [...all], b = r.next(n); tiles.splice(b, 0, all[a]);
  const same = (p: [number, number]) => p[0] === all[a][0] && p[1] === all[a][1];
  const aIdx = tiles.findIndex(same), bIdx = tiles.length - 1 - [...tiles].reverse().findIndex(same);
  const rr = Rnd.long(seed + idx * 7), turns = range(n).map(() => (f32(rr.float()) - 0.5) * 40); turns[bIdx] = turns[aIdx];
  return { cols, rows, tiles, a: aIdx, b: bIdx, turns };
}
export function Twins({ seed, finish }: GameProps) {
  const total = 45000, { perf, fx } = useGame(); const later = useTimeouts();
  const [idx, setIdx] = useState(0), [points, setPoints] = useState(0); const pz = useMemo(() => twinPuzzle(seed, idx), [seed, idx]);
  const S = useRef({ pz, picked: [] as number[], wrong: [] as number[], shown: performance.now(), lock: false }); const pts = useLatest(points);
  if (S.current.pz !== pz) { S.current.pz = pz; S.current.picked = []; S.current.wrong = []; S.current.shown = performance.now(); S.current.lock = false; }
  const el = useClock(true, total, () => finish(Math.max(0, pts.current)));
  const grid = (w: number, h: number) => { const { cols, rows } = S.current.pz, gap = 8, tw = (w - 32 - gap * (cols - 1)) / cols, th = (h - 32 - gap * (rows - 1)) / rows; return { gap, tw, th, cols }; };
  const pick = (i: number) => {
    const s = S.current; if (s.lock) return; if (s.picked.includes(i)) { s.picked = s.picked.filter((x) => x !== i); return; }
    const now = [...s.picked, i]; if (now.length < 2) { s.picked = now; return; }
    if ((now[0] === s.pz.a && now[1] === s.pz.b) || (now[0] === s.pz.b && now[1] === s.pz.a)) {
      const got = 20 + s.pz.tiles.length; setPoints((p) => p + got); perf.hit(); perf.react(performance.now() - s.shown); fx.burst(`+${got}`, "gold"); s.picked = now; s.lock = true; later(() => setIdx((k) => k + 1), 380);
    } else { setPoints((p) => Math.max(0, p - 3)); perf.miss(); fx.burst("Not twins", "bad"); s.wrong = now; s.picked = []; later(() => { S.current.wrong = []; }, 320); }
  };
  const cv = useCanvas((g, w, h) => {
    const s = S.current, { gap, tw, th, cols } = grid(w, h);
    s.pz.tiles.forEach(([k, c], i) => {
      const x = 16 + (i % cols) * (tw + gap), y = 16 + Math.floor(i / cols) * (th + gap), on = s.picked.includes(i), bad = s.wrong.includes(i);
      g.fillStyle = on ? col("#f6f2ff", 0.18) : "rgba(255,255,255,.06)"; g.beginPath(); g.roundRect(x, y, tw, th, 16); g.fill();
      g.strokeStyle = bad ? "#ff7d96" : on ? "#f6f2ff" : "rgba(255,255,255,.08)"; g.lineWidth = 1; g.beginPath(); g.roundRect(x + 0.5, y + 0.5, tw - 1, th - 1, 16); g.stroke();
      const sz = Math.min(tw, th) * 0.5; glowAt(g, x + tw / 2, y + th / 2, sz * 1.1, TW[c], 0.22); twinShape(g, k, TW[c], x + tw / 2, y + th / 2, sz, s.pz.turns[i]);
    });
  }, true, (px, py, w, h) => { const { gap, tw, th, cols } = grid(w, h); for (let i = 0; i < S.current.pz.tiles.length; i++) { const x = 16 + (i % cols) * (tw + gap), y = 16 + Math.floor(i / cols) * (th + gap); if (px >= x && px <= x + tw && py >= y && py <= y + th) { pick(i); return; } } });
  return (
    <div class="gcol"><Hud leftMs={total - el} totalMs={total} score={points} detail={`field ${idx + 1} · ${pz.tiles.length} stars`} />
      <div class="sub" style="text-align:center;font-size:14px;padding-top:6px">Two of these are exactly the same. Tap both</div>
      <div class="gfield" style="position:relative"><canvas {...cv} style="position:absolute;inset:0;height:100%" /></div></div>
  );
}
