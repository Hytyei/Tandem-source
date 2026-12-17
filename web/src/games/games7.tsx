// Glow Grid, Two Gates, Candle Keeper (the 2.6.0 games). Rules come from rules.ts, a port of GameRules.kt.
import { useRef, useState } from "preact/hooks";
import { GameProps } from "./games1";
import { RoundHud, col, dots, glowAt, sparklePath, useCanvas, useFrame, useGame } from "./kit";
import { Candles, GlowGrid, TwoGates } from "./rules";

const TAU = Math.PI * 2;
const useBump = () => { const [, set] = useState(0); return () => set((n) => n + 1); };

// ------------------------------------------------------------------ Glow Grid
export function GlowGridGame({ seed, finish }: GameProps) {
  const { perf, fx, tint } = useGame(); const bump = useBump();
  const S = useRef({ round: 0, attempt: 0, phase: "show" as "show" | "answer" | "right" | "wrong", t: 0, picked: new Set<number>(), wrongCell: -1, lives: 3, points: 0, left: 1, spent: 0, over: false });
  const s = S.current, pattern = GlowGrid.pattern(seed, s.round, s.attempt), side = GlowGrid.side(s.round);
  const miss = (label: string) => { if (s.phase !== "answer") return; s.lives--; perf.miss(); s.phase = "wrong"; s.t = 0; fx.burst(label, "bad"); bump(); };
  useFrame((dtMs) => {
    if (s.over) return; s.t += Math.min(dtMs, 50);
    if (s.phase === "show") { if (s.t >= GlowGrid.showMs(s.round)) { s.phase = "answer"; s.t = 0; s.spent = 0; s.left = 1; bump(); } }
    else if (s.phase === "answer") { const lim = GlowGrid.answerMs(s.round); s.spent = s.t; const l = Math.max(0, 1 - s.t / lim); if (Math.abs(l - s.left) > 0.004) { s.left = l; bump(); } if (s.t >= lim) miss("Too slow"); }
    else if (s.phase === "right") { if (s.t >= 700) { s.picked = new Set(); s.round++; s.attempt = 0; s.phase = "show"; s.t = 0; bump(); } }
    else if (s.t >= 1500) { if (s.lives <= 0) { s.over = true; finish(s.points); } else { s.picked = new Set(); s.wrongCell = -1; s.attempt++; s.phase = "show"; s.t = 0; bump(); } }
  });
  const tap = (i: number) => {
    if (s.phase !== "answer" || s.picked.has(i)) return;
    if (!pattern.has(i)) { s.wrongCell = i; miss("Not that one"); return; }
    s.picked.add(i);
    if (s.picked.size === pattern.size) { const got = 10 * pattern.size + Math.trunc(s.left * 20); s.points += got; perf.hit(); perf.react(s.spent); s.phase = "right"; s.t = 0; fx.burst(`+${got}`, "gold"); } else fx.burst("", "good");
    bump();
  };
  const title = { show: "Watch", answer: "Tap them all", right: "Lovely", wrong: "These were the ones" }[s.phase];
  return (
    <div class="gcol"><RoundHud score={s.points} leftLabel="Lives" leftValue={dots(s.lives)} progress={s.phase === "answer" ? s.left : undefined} low={s.phase === "answer" && s.left < 0.25} detail={`round ${s.round + 1} · ${pattern.size} lit`} />
      <div class="title" style="text-align:center;font-size:17px;color:var(--sec);padding-top:8px">{title}</div>
      <div class="gmid" style="padding:20px"><div style={`display:grid;grid-template-columns:repeat(${side},1fr);gap:10px;width:min(100%,${side * 76}px)`}>
        {Array.from({ length: side * side }, (_, i) => { const lit = (s.phase === "show" && pattern.has(i)) || s.picked.has(i) || (s.phase === "wrong" && pattern.has(i)), bad = i === s.wrongCell;
          return <div class="gcell" onPointerDown={(e) => { e.preventDefault(); tap(i); }} style={`aspect-ratio:1;border-radius:16px;background:${bad ? "rgba(255,125,150,.6)" : lit ? col(tint, 0.9) : "var(--card)"};border:1px solid ${lit ? "rgba(255,255,255,.5)" : "rgba(255,255,255,.1)"};transition:background .12s`} />; })}
      </div></div></div>
  );
}

// ------------------------------------------------------------------ Two Gates
const GC = ["#ff8fa3", "#ffd58a", "#8de3c0", "#9fb4ff"];
function light(g: CanvasRenderingContext2D, kind: number, cx: number, cy: number, r: number) {
  const c = GC[kind]; glowAt(g, cx, cy, r * 2.1, c, 0.35); g.fillStyle = c; g.strokeStyle = c;
  if (kind === 0) { g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); }
  else if (kind === 1) { g.beginPath(); g.moveTo(cx, cy - r * 1.2); g.lineTo(cx + r, cy); g.lineTo(cx, cy + r * 1.2); g.lineTo(cx - r, cy); g.closePath(); g.fill(); }
  else if (kind === 2) { sparklePath(g, cx, cy, r * 1.35); g.fill(); }
  else { g.lineWidth = r * 0.42; g.beginPath(); g.arc(cx, cy, r * 0.85, 0, TAU); g.stroke(); }
}
function GateFace({ kind, hot, onTap }: { kind: number; hot: boolean; onTap: () => void }) {
  const cv = useCanvas((g, w, h) => light(g, kind, w / 2, h / 2, Math.min(w, h) * 0.17), true);
  return <div onPointerDown={(e) => { e.preventDefault(); onTap(); }} style={`flex:1;border-radius:28px;position:relative;overflow:hidden;background:${hot ? col("#f6f2ff", 0.22) : "var(--card)"};border:${hot ? 2 : 1}px solid ${hot ? "#f6f2ff" : "rgba(255,255,255,.12)"}`}><canvas {...cv} style="position:absolute;inset:0;height:100%" /></div>;
}
export function TwoGatesGame({ seed, finish }: GameProps) {
  const { perf, fx, tint } = useGame(); const bump = useBump();
  const S = useRef({ i: 0, phase: "look" as "look" | "live" | "passed" | "missed", t: 0, lives: 3, points: 0, streak: 0, left: 1, spent: 0, chose: null as boolean | null, over: false });
  const s = S.current, gates = TwoGates.gates(seed, s.i), toLeft = TwoGates.goesLeft(seed, s.i), kind = toLeft ? gates[0] : gates[1];
  const miss = (label: string) => { if (s.phase !== "live") return; s.lives--; s.streak = 0; perf.miss(); s.phase = "missed"; s.t = 0; fx.burst(label, "bad"); bump(); };
  useFrame((dtMs) => {
    if (s.over) return; s.t += Math.min(dtMs, 50);
    if (s.phase === "look") { if (s.t >= (s.i === 0 ? 1200 : 1100)) { s.phase = "live"; s.t = 0; s.spent = 0; s.left = 1; bump(); } }
    else if (s.phase === "live") { const lim = TwoGates.limitMs(s.i); s.spent = s.t; const l = Math.max(0, 1 - s.t / lim); if (Math.abs(l - s.left) > 0.004) { s.left = l; bump(); } if (s.t >= lim) miss("Too slow"); }
    else if (s.t >= (s.phase === "passed" ? 220 : 900)) {
      if (s.lives <= 0) { s.over = true; finish(s.points); } else { s.chose = null; const next = s.i + 1; s.spent = 0; s.left = 1; const changed = TwoGates.shifted(seed, next); s.i = next; s.phase = changed ? "look" : "live"; s.t = 0; bump(); }
    }
  });
  const choose = (left: boolean) => {
    if (s.phase !== "live") return; s.chose = left;
    if (left !== TwoGates.goesLeft(seed, s.i)) { miss("Wrong gate"); return; }
    s.streak++; const got = 6 + Math.trunc(s.left * 10) + Math.min(s.streak, 10); s.points += got; perf.hit(); perf.react(s.spent); s.phase = "passed"; s.t = 0; fx.burst(`+${got}`, "good"); bump();
  };
  const field = useCanvas((g, w, h) => { if (S.current.phase === "live" || S.current.phase === "missed") { const x = S.current.phase === "missed" && S.current.chose != null ? (S.current.chose ? w * 0.3 : w * 0.7) : w / 2; light(g, kind, x, h * 0.55, Math.min(w, h) * 0.13); } }, true);
  return (
    <div class="gcol"><RoundHud score={s.points} leftLabel="Lives" leftValue={dots(s.lives)} progress={s.phase === "live" ? s.left : undefined} detail={s.streak >= 3 ? `${s.streak} in a row` : "match the gate"} />
      <div class="title" style={`text-align:center;font-size:17px;padding-top:8px;color:${s.phase === "look" ? tint : "var(--sec)"}`}>{s.phase === "look" ? (s.i === 0 ? "Look at the gates" : "The gates changed") : "Tap the side that matches"}</div>
      <div style="flex:.9;position:relative;min-height:0"><canvas {...field} style="position:absolute;inset:0;height:100%" /></div>
      <div style="flex:1;display:flex;gap:16px;padding:16px;min-height:0"><GateFace kind={gates[0]} hot={s.phase === "missed" && toLeft} onTap={() => choose(true)} /><GateFace kind={gates[1]} hot={s.phase === "missed" && !toLeft} onTap={() => choose(false)} /></div></div>
  );
}

// ------------------------------------------------------------------ Candle Keeper
export function CandleKeeper({ seed, finish }: GameProps) {
  const { perf, fx } = useGame(); const bump = useBump();
  const S = useRef({ levels: Candles.start(seed), lives: 3, points: 0, ms: 0, over: false, w: 0, h: 0 }); const s = S.current;
  const cells = (w: number, h: number) => { const gap = 12, cw = (w - 32 - gap * 2) / 3, ch = (h - 32 - gap) / 2; return { gap, cw, ch }; };
  const cv = useCanvas((g, w, h, _t, dt) => {
    s.w = w; s.h = h;
    if (!s.over) {
      const d = Math.min(dt * 1000, 50); s.ms += d; let out = 0;
      s.levels = s.levels.map((v, k) => { const next = v - (Candles.burnPerSecond(seed, k, s.ms) * d) / 1000; if (next <= 0) { out++; return 1; } return next; });
      if (out > 0) { s.lives -= out; for (let k = 0; k < out; k++) perf.miss(); fx.burst("Went out", "bad"); bump(); if (s.lives <= 0) { s.over = true; setTimeout(() => finish(s.points), 900); } }
    }
    const { gap, cw, ch } = cells(w, h), t = s.ms / 1000;
    s.levels.forEach((v, k) => {
      const x = 16 + (k % 3) * (cw + gap), y = 16 + Math.floor(k / 3) * (ch + gap), low = v < 0.28;
      g.fillStyle = "rgba(255,255,255,.06)"; g.beginPath(); g.roundRect(x, y, cw, ch, 22); g.fill();
      g.strokeStyle = low ? "#ff8fa3" : v < Candles.TEND_BELOW ? "rgba(246,242,255,.45)" : "rgba(255,255,255,.08)"; g.lineWidth = low ? 2 : 1; g.beginPath(); g.roundRect(x, y, cw, ch, 22); g.stroke();
      g.save(); g.beginPath(); g.roundRect(x, y, cw, ch, 22); g.clip(); g.translate(x, y);
      const lv = Math.max(0, Math.min(1, v)), fx0 = cw / 2, fy = ch * 0.9, bw = cw * 0.26, bh = ch * (0.08 + 0.54 * lv);
      const gr = g.createLinearGradient(fx0 - bw / 2, 0, fx0 + bw / 2, 0); gr.addColorStop(0, "#fff1dc"); gr.addColorStop(1, "#d9b58c"); g.fillStyle = gr; g.beginPath(); g.roundRect(fx0 - bw / 2, fy - bh, bw, bh, 6); g.fill();
      g.fillStyle = "#8a6a4a"; g.beginPath(); g.roundRect(fx0 - bw, fy - 2, bw * 2, 6, 3); g.fill();
      const wy = fy - bh, strength = 0.45 + 0.55 * lv, f = strength * (1 + 0.12 * Math.sin(t * 11 + k * 2)), sz = ch * 0.17;
      glowAt(g, fx0, wy - sz * 0.5, sz * 1.9 * f, "#ffb454", 0.5 * strength);
      const fg = g.createLinearGradient(0, wy - sz, 0, wy); fg.addColorStop(0, "#fff3c4"); fg.addColorStop(0.5, "#ffa83c"); fg.addColorStop(1, "#ff6a2a"); g.fillStyle = fg;
      g.beginPath(); g.moveTo(fx0, wy); g.quadraticCurveTo(fx0 + sz * 0.42 * f, wy - sz * 0.15, fx0 + Math.sin(t * 4 + k) * sz * 0.06, wy - sz * f); g.quadraticCurveTo(fx0 - sz * 0.42 * f, wy - sz * 0.15, fx0, wy); g.closePath(); g.fill();
      g.restore();
    });
  }, true, (px, py, w, h) => {
    if (s.over) return; const { gap, cw, ch } = cells(w, h);
    for (let k = 0; k < 6; k++) { const x = 16 + (k % 3) * (cw + gap), y = 16 + Math.floor(k / 3) * (ch + gap); if (px >= x && px <= x + cw && py >= y && py <= y + ch) {
      const got = Candles.points(s.levels[k]); if (got === 0) return; s.points += got; perf.hit(); s.levels[k] = 1; fx.burst(`+${got}`, "good"); bump(); return; } }
  });
  return (
    <div class="gcol"><RoundHud score={s.points} leftLabel="Lives" leftValue={dots(s.lives)} detail="keep them burning" />
      <div class="sub" style="text-align:center;font-size:14px;padding-top:8px">Tap a low candle before it goes out</div>
      <div class="gfield" style="position:relative"><canvas {...cv} style="position:absolute;inset:0;height:100%" /></div></div>
  );
}
