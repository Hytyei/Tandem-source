// Heart Catch, Memory Match, Math Sprint, Quick Draw.
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { AnswerGrid, Hud, Question, RoundHud, dots, useClock, useGame, useKeyFlash, useLatest, useTimeouts } from "./kit";
import { Rnd, shuffled } from "./rng";

export type GameProps = { seed: number; finish: (score: number) => void };
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

// ------------------------------------------------------------------ Heart Catch
type Spawn = { t: number; x: number; y: number; life: number };
export function HeartCatch({ seed, finish }: GameProps) {
  const horizon = 600000, { perf, fx } = useGame();
  const spawns = useMemo(() => {
    const r = Rnd.long(seed), out: Spawn[] = []; let t = 700;
    while (t < horizon) { out.push({ t, x: Math.fround(0.08 + r.float() * 0.84), y: Math.fround(0.06 + r.float() * 0.88), life: Math.max(Math.trunc(1300 - t / 40), 640) }); t += Math.max(Math.trunc(800 - t / 70), 300); }
    return out;
  }, [seed]);
  const [hits, setHits] = useState<Map<number, number>>(new Map()); const hitsR = useLatest(hits);
  const [over, setOver] = useState(false); const overR = useRef(false);
  const el = useClock(!over, horizon, () => end(hitsR.current.size * 10));
  const elR = useLatest(el);
  const end = (s: number) => { if (overR.current) return; overR.current = true; setOver(true); finish(s); };
  let missed = 0; for (const [i, s] of spawns.entries()) { if (s.t + s.life < el && !hits.has(i)) missed++; if (s.t > el) break; }
  const lives = Math.max(0, 3 - missed);
  const lastMissed = useRef(0);
  useEffect(() => {
    if (missed > lastMissed.current) fx.burst("Missed", "bad"); lastMissed.current = missed;
    if (lives <= 0 && !overR.current) { overR.current = true; setOver(true); for (let k = 0; k < missed; k++) perf.miss(); setTimeout(() => finish(hitsR.current.size * 10), 700); }
  }, [missed]);
  const catchIt = (i: number, sp: Spawn) => { if (hitsR.current.has(i) || overR.current) return; const m = new Map(hitsR.current); m.set(i, elR.current); setHits(m); perf.hit(); perf.react(elR.current - sp.t); fx.burst("+10", "good"); };
  return (
    <div class="gcol">
      <RoundHud score={hits.size * 10} leftLabel="Lives" leftValue={dots(lives)} detail={`${hits.size} hearts`} />
      <div class="gfield">
        {spawns.map((sp, i) => {
          if (sp.t > el + 50 || sp.t + sp.life + 300 < el) return null;
          const caught = hits.get(i), alive = !over && caught == null && el >= sp.t && el < sp.t + sp.life, popping = caught != null && el - caught < 260;
          if (!alive && !popping) return null;
          const age = el - sp.t, inP = 1 - (1 - Math.min(1, age / 260)) ** 3, left = sp.t + sp.life - el;
          const k = caught != null ? (el - caught) / 260 : 0, alpha = caught != null ? 1 - k : inP * Math.max(0, Math.min(1, left / 300));
          const sink = caught == null && left < 300 ? (1 - left / 300) * 10 : 0, sc = (0.85 + 0.15 * inP) * (1 + 0.4 * k);
          return <div key={i} class="heart" style={`left:calc((100% - 88px) * ${sp.x});top:calc((100% - 88px) * ${sp.y});opacity:${alpha};transform:translateY(${sink}px) scale(${sc}) rotate(${7 * Math.sin((age + i * 377) / 600)}deg)`}
            onPointerDown={(e) => { e.preventDefault(); if (alive) catchIt(i, sp); }}>
            <svg viewBox="0 0 100 100"><defs><radialGradient id="hg"><stop offset="0" stop-color="#ff8fb0" /><stop offset="1" stop-color="#f2476f" /></radialGradient></defs>
              <path d="M50 84C14 58 14 28 34 24c9-2 14 3 16 8 2-5 7-10 16-8 20 4 20 34-16 60z" fill="url(#hg)" /></svg></div>;
        })}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ Memory Match
const MEM_COLORS = ["#ffd58a", "#ffe9a8", "#ff8fa3", "#8db6ff", "#9be3a8", "#ffb86b", "#c2a3ff", "#8fe0e8", "#ff9ec4", "#ffd66e", "#7fd8c8", "#e79bff"];
function Face({ kind }: { kind: number }) {
  const c = MEM_COLORS[kind]; let body;
  switch (kind) {
    case 0: body = <><circle cx="48" cy="50" r="28" fill={c} /><circle cx="61" cy="42" r="25" fill="#2a2170" /></>; break;
    case 1: body = <path d="M50 14 58 42 86 50 58 58 50 86 42 58 14 50 42 42Z" fill={c} />; break;
    case 2: body = <path d="M50 82C16 58 16 28 35 24c8-2 13 3 15 8 2-5 7-10 15-8 19 4 19 34-15 58z" fill={c} />; break;
    case 3: body = <path d="M50 14C80 50 78 80 50 80S20 50 50 14z" fill={c} />; break;
    case 4: body = <path d="M22 78Q22 22 78 22Q78 78 22 78Z" fill={c} />; break;
    case 5: body = <><circle cx="50" cy="50" r="17" fill={c} />{range(8).map((k) => { const a = (k / 8) * 6.2832; return <line x1={50 + Math.cos(a) * 26} y1={50 + Math.sin(a) * 26} x2={50 + Math.cos(a) * 36} y2={50 + Math.sin(a) * 36} stroke={c} stroke-width="5" stroke-linecap="round" />; })}</>; break;
    case 6: body = <><circle cx="50" cy="50" r="19" fill={c} /><ellipse cx="50" cy="50" rx="38" ry="8" fill="none" stroke={c} stroke-width="4" /></>; break;
    case 7: body = <path d="M50 18 74 50 50 82 26 50Z" fill={c} />; break;
    case 8: body = <>{range(5).map((k) => { const a = (k / 5) * 6.2832 - 1.57; return <circle cx={50 + Math.cos(a) * 17} cy={50 + Math.sin(a) * 17} r="13" fill={c} />; })}</>; break;
    case 9: body = <path d="M56 16 32 54h17l-8 30 28-42H52z" fill={c} />; break;
    case 10: body = <polyline fill="none" stroke={c} stroke-width="8" stroke-linecap="round" points={range(32).map((i) => `${20 + i * 2.5},${50 + Math.sin(((i * 2.5 - 30) / 50) * 7) * 13}`).join(" ")} />; break;
    default: body = <path d="M50 20 80 72H20Z" fill={c} />;
  }
  return <svg viewBox="0 0 100 100" style={`filter:drop-shadow(0 0 8px ${c}88)`}>{body}</svg>;
}
export function MemoryMatch({ seed, finish }: GameProps) {
  const total = 60000, { perf, fx } = useGame(); const later = useTimeouts();
  const [board, setBoard] = useState(0); const pairs = Math.min(6 + board * 2, 10);
  const faces = useMemo(() => { const r = Rnd.long(seed * 31 + board), pick = shuffled(range(12), r).slice(0, pairs); return shuffled([...pick, ...pick], r); }, [seed, board]);
  const [open, setOpen] = useState<number[]>([]), [matched, setMatched] = useState<Set<number>>(new Set()), [wrong, setWrong] = useState<number[]>([]);
  const [points, setPoints] = useState(0); const pts = useLatest(points); const done = useRef(false);
  const el = useClock(true, total, () => { done.current = true; finish(pts.current); });
  useEffect(() => {
    if (open.length !== 2) return;
    const t = setTimeout(() => {
      if (done.current) return;
      if (faces[open[0]] === faces[open[1]]) { setMatched((m) => new Set([...m, ...open])); setPoints((p) => p + 100); perf.hit(); fx.burst("+100", "good"); }
      else { setPoints((p) => Math.max(0, p - 10)); perf.miss(); setWrong(open); fx.burst("", "bad"); later(() => setWrong([]), 220); }
      setOpen([]);
    }, 480);
    return () => clearTimeout(t);
  }, [open]);
  useEffect(() => {
    if (matched.size === faces.length && faces.length && !done.current) { setPoints((p) => p + 150 + board * 50); fx.burst("Board cleared", "gold"); later(() => { setMatched(new Set()); setBoard((b) => b + 1); }, 500); }
  }, [matched.size, board]);
  const cols = pairs <= 6 ? 3 : 4;
  return (
    <div class="gcol">
      <Hud leftMs={total - el} totalMs={total} score={points} detail={`board ${board + 1} · ${matched.size / 2} of ${pairs} pairs`} />
      <div class="mem" style={`grid-template-columns:repeat(${cols},1fr);grid-template-rows:repeat(${Math.ceil(faces.length / cols)},1fr)`}>
        {faces.map((f, i) => {
          const shown = open.includes(i) || matched.has(i), found = matched.has(i);
          return <button key={`${board}-${i}`} class={`memcard ${shown ? "up" : ""} ${found ? "found" : ""} ${wrong.includes(i) ? "wrong" : ""}`}
            onPointerDown={(e) => { e.preventDefault(); if (!done.current && !shown && open.length < 2) setOpen((o) => [...o, i]); }}>
            <span class="front"><svg viewBox="0 0 100 100"><path d="M50 30 55 45 70 50 55 55 50 70 45 55 30 50 45 45Z" fill="#f6f2ff" opacity=".7" /></svg></span>
            <span class="back"><Face kind={f} /></span></button>;
        })}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ Math Sprint
type Sum = { text: string; options: number[]; answerIdx: number };
function makeSums(seed: number): Sum[] {
  const r = Rnd.long(seed);
  return range(140).map(() => {
    let text: string, answer: number; const k = r.next(3);
    if (k === 0) { const a = r.range(2, 45), b = r.range(2, 45); text = `${a} + ${b}`; answer = a + b; }
    else if (k === 1) { const a = r.range(20, 90), b = r.range(2, a); text = `${a} − ${b}`; answer = a - b; }
    else { const a = r.range(2, 13), b = r.range(2, 13); text = `${a} × ${b}`; answer = a * b; }
    const opts = new Set<number>([answer]);
    while (opts.size < 4) { const d = answer + r.range(-10, 11); if (d >= 0) opts.add(d); }
    const list = shuffled([...opts], r);
    return { text, options: list, answerIdx: list.indexOf(answer) };
  });
}
export function MathSprint({ seed, finish }: GameProps) {
  const total = 45000, { perf, fx } = useGame(); const sums = useMemo(() => makeSums(seed), [seed]);
  const [idx, setIdx] = useState(0), [right, setRight] = useState(0), [wrong, setWrong] = useState(0); const flash = useKeyFlash(); const shown = useRef(performance.now());
  const score = Math.max(0, right * 10 - wrong * 5); const sc = useLatest(score);
  const el = useClock(true, total, () => finish(sc.current));
  const sum = sums[Math.min(idx, sums.length - 1)];
  return (
    <div class="gcol">
      <Hud leftMs={total - el} totalMs={total} score={score} detail="points" />
      <div class="gmid"><Question k={idx}><div class="bignum">{sum.text}</div></Question></div>
      <AnswerGrid options={sum.options.map(String)} flash={flash} onPick={(i) => {
        if (i === sum.answerIdx) { setRight((v) => v + 1); perf.hit(); perf.react(performance.now() - shown.current); fx.burst("+10", "good"); flash.show(i, true); }
        else { setWrong((v) => v + 1); perf.miss(); fx.burst("−5", "bad"); flash.show(i, false); }
        shown.current = performance.now(); setIdx((v) => v + 1);
      }} />
    </div>
  );
}

// ------------------------------------------------------------------ Quick Draw
type DState = "waiting" | "ready" | "early" | "result";
export function QuickDraw({ seed, finish }: GameProps) {
  const { perf, fx } = useGame(); const r = useMemo(() => Rnd.long(seed), [seed]); const delays = useRef<number[]>([]);
  const delayOf = (i: number) => { while (delays.current.length <= i) delays.current.push(Math.trunc((1000 + r.range(0, 2800)) * Math.max(Math.fround(1 - delays.current.length * 0.05), 0.28))); return delays.current[i]; };
  const limitOf = (i: number) => Math.max(650 - i * 20, 290), pauseOf = (i: number) => Math.max(1000 - i * 45, 420);
  const [tryIdx, setTry] = useState(0), [state, setState] = useState<DState>("waiting"), [lastMs, setLast] = useState(0), [points, setPoints] = useState(0), [lives, setLives] = useState(3);
  const readyAt = useRef(0), over = useRef(false), st = useRef<DState>("waiting"); st.current = state; const lv = useLatest(lives), pt = useLatest(points);
  useEffect(() => {
    let t: number;
    if (state === "waiting") t = window.setTimeout(() => { readyAt.current = performance.now(); setState("ready"); }, delayOf(tryIdx));
    else if (state === "ready") t = window.setTimeout(() => { if (st.current === "ready") { setLives((l) => l - 1); perf.miss(); setLast(-1); fx.burst("Too slow", "bad"); setState("early"); } }, limitOf(tryIdx));
    else t = window.setTimeout(() => { if (lv.current <= 0) { if (!over.current) { over.current = true; finish(pt.current); } } else { setTry((v) => v + 1); setState("waiting"); } }, pauseOf(tryIdx));
    return () => clearTimeout(t);
  }, [tryIdx, state]);
  const tap = () => {
    if (over.current) return;
    if (state === "waiting") { setLives((l) => l - 1); setLast(0); setState("early"); perf.miss(); fx.burst("Too early", "bad"); }
    else if (state === "ready") {
      const ms = Math.round(performance.now() - readyAt.current); setLast(ms);
      const got = Math.max(limitOf(tryIdx) - ms, 0) + 50 + tryIdx * 5; setPoints((p) => p + got); setState("result"); perf.hit(); perf.react(ms); fx.burst(`+${got}`, ms < 250 ? "gold" : "good");
    }
  };
  const lit = state === "ready" ? 1 : state === "result" ? 0.5 : 0.08;
  return (
    <div class="gcol tapall" onPointerDown={(e) => { e.preventDefault(); tap(); }}>
      <div class="orb" style={`--lit:${lit};transition:opacity ${state === "ready" ? 0 : 500}ms,transform ${state === "ready" ? 0 : 500}ms`} />
      <RoundHud score={points} leftLabel="Lives" leftValue={dots(Math.max(0, lives))} detail={`try ${tryIdx + 1} · under ${limitOf(tryIdx)} ms`} />
      <div class="gmid" />
      <div class="drawmsg">{state === "waiting" ? "Wait for the light" : state === "ready" ? "Now" : state === "early" ? (lastMs < 0 ? "Too slow" : "Too early") : `${lastMs} ms`}</div>
    </div>
  );
}
