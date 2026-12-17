// Next Number, Code Breaker, Odd One Out, Make the Target, Echo.
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { AnswerGrid, GlassKey, Hud, Orb, Question, RoundHud, dots, mix, useClock, useGame, useKeyFlash, useLatest, useTimeouts } from "./kit";
import { GameProps } from "./games1";
import { Rnd, shuffled } from "./rng";

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

// ------------------------------------------------------------------ Next Number
type Puzzle = { shown: number[]; options: number[]; answerIdx: number };
function makeSequences(seed: number): Puzzle[] {
  const r = Rnd.long(seed);
  return range(60).map((n) => {
    const kind = r.next(n < 5 ? 3 : n < 12 ? 6 : 8); let seq: number[];
    switch (kind) {
      case 0: { const a = r.range(1, 20), d = r.range(2, 8); seq = range(6).map((i) => a + d * i); break; }
      case 1: { const a = r.range(1, 5); seq = range(6).map((i) => a << i); break; }
      case 2: { const d = r.range(2, 8), a = d * 5 + r.range(3, 20); seq = range(6).map((i) => a - d * i); break; }
      case 3: { const o = r.range(1, 6); seq = range(6).map((i) => (i + o) * (i + o)); break; }
      case 4: { const l = [r.range(1, 5), r.range(1, 5)]; while (l.length < 6) l.push(l[l.length - 1] + l[l.length - 2]); seq = l; break; }
      case 5: { const a = r.range(8, 16), d1 = r.range(3, 7), d2 = r.range(1, 3), l = [a]; for (let i = 1; i < 6; i++) l.push(l[l.length - 1] + (i % 2 === 1 ? d1 : -d2)); seq = l; break; }
      case 6: { const l = [r.range(1, 8)]; let d = r.range(1, 4); const st = r.range(1, 3); for (let i = 1; i < 6; i++) { l.push(l[l.length - 1] + d); d += st; } seq = l; break; }
      default: { const l = [r.range(3, 10)], k = r.range(1, 4); for (let i = 1; i < 6; i++) l.push(l[l.length - 1] * 2 - k); seq = l; }
    }
    const answer = seq[5];
    const pool = shuffled([...new Set([seq[4] + (seq[4] - seq[3]), answer + 1, answer - 1, answer + 2, answer - 2, answer + 10, answer * 2, answer + 3, answer - 3, answer + 4, answer + 5, answer + 6].filter((v) => v > 0 && v !== answer))], r).slice(0, 3);
    const opts = [...new Set([...pool, answer])]; let pad = answer + 7;
    while (opts.length < 4) { if (!opts.includes(pad)) opts.push(pad); pad++; }
    const list = shuffled(opts, r);
    return { shown: seq.slice(0, 5), options: list, answerIdx: list.indexOf(answer) };
  });
}
export function NextNumber({ seed, finish }: GameProps) {
  const total = 60000, { perf, fx } = useGame(); const puzzles = useMemo(() => makeSequences(seed), [seed]);
  const [idx, setIdx] = useState(0), [points, setPoints] = useState(0), [streak, setStreak] = useState(0); const flash = useKeyFlash(); const shown = useRef(performance.now());
  const pts = useLatest(points); const el = useClock(true, total, () => finish(pts.current));
  const pz = puzzles[Math.min(idx, puzzles.length - 1)];
  return (
    <div class="gcol">
      <Hud leftMs={total - el} totalMs={total} score={points} detail={streak >= 2 ? `${streak} in a row` : "points"} />
      <div class="gmid">
        <div class="sub" style="font-size:14px">What comes next</div>
        <Question k={idx}><div class="seqrow">{pz.shown.map((v) => <><b>{v}</b><i>·</i></>)}<b class="q">?</b></div></Question>
      </div>
      <AnswerGrid options={pz.options.map(String)} flash={flash} onPick={(i) => {
        if (i === pz.answerIdx) { const g = 10 + Math.min(streak, 5) * 2; setPoints((p) => p + g); setStreak((s) => s + 1); perf.hit(); perf.react(performance.now() - shown.current); fx.burst(`+${g}`, "good"); flash.show(i, true); }
        else { setPoints((p) => Math.max(0, p - 3)); setStreak(0); perf.miss(); fx.burst("−3", "bad"); flash.show(i, false); }
        shown.current = performance.now(); setIdx((v) => v + 1);
      }} />
    </div>
  );
}

// ------------------------------------------------------------------ Code Breaker
export const CODE_COLORS = ["#ff8fa3", "#ffc56e", "#9be3a8", "#8db6ff", "#c2a3ff"];
type Guess = { pegs: number[]; exact: number; near: number };
const Peg = ({ c, size, onTap }: { c: number | null; size: number; onTap?: () => void }) => (
  <button class="peg" style={`width:${size}px;height:${size}px`} onPointerDown={(e) => { if (onTap) { e.preventDefault(); onTap(); } }}>
    {c == null ? <span class="empty" /> : <Orb color={CODE_COLORS[c]} lit={0.7} r={0.41} />}
  </button>
);
export function CodeBreaker({ seed, finish }: GameProps) {
  const rounds = 2, maxG = 8, { perf, fx } = useGame(); const later = useTimeouts();
  const [codeIdx, setCodeIdx] = useState(0); const secret = useMemo(() => shuffled(range(5), Rnd.long(seed * 17 + codeIdx)).slice(0, 4), [seed, codeIdx]);
  const [cur, setCur] = useState<number[]>([]), [guesses, setGuesses] = useState<Guess[]>([]), [points, setPoints] = useState(0), [cracked, setCracked] = useState(0);
  const [reveal, setReveal] = useState(false), [resolving, setResolving] = useState(false); const done = useRef(false);
  const submit = () => {
    if (cur.length !== 4 || done.current || reveal || resolving) return;
    const exact = cur.filter((c, i) => c === secret[i]).length; let common = 0;
    for (let c = 0; c < 5; c++) common += Math.min(cur.filter((x) => x === c).length, secret.filter((x) => x === c).length);
    const g = [...guesses, { pegs: cur, exact, near: common - exact }]; setGuesses(g); setCur([]);
    if (exact === 4) fx.burst("Cracked", "gold"); 
    if (exact === 4 || g.length >= maxG) {
      setResolving(true); const solved = exact === 4;
      let add = 0; if (solved) { add = 300 + (maxG - g.length) * 40; setCracked((c) => c + 1); perf.hit(); } else { add = Math.max(...g.map((x) => x.exact)) * 25; perf.miss(); setReveal(true); }
      const total = points + add; setPoints(total);
      later(() => { if (codeIdx >= rounds - 1) { done.current = true; finish(total); } else { setReveal(false); setCur([]); setGuesses([]); setResolving(false); setCodeIdx((i) => i + 1); } }, solved ? 900 : 1600);
    }
  };
  return (
    <div class="gcol">
      <RoundHud score={points} leftLabel="Code" leftValue={`${codeIdx + 1} / ${rounds}`} detail={`${cracked} cracked · guess ${Math.min(guesses.length + 1, maxG)} of ${maxG}`} />
      <div class="codegrid">
        {range(maxG).map((row) => { const g = guesses[row]; return (
          <div class="coderow"><span class="n">{row + 1}</span>{range(4).map((k) => <Peg c={g ? g.pegs[k] : null} size={28} />)}<span class="grow" />
            {g && <span class="fb">{range(g.exact).map(() => <i class="ex" />)}{range(g.near).map(() => <i class="nr" />)}</span>}</div>); })}
      </div>
      {reveal ? <div class="row" style="justify-content:center;margin-bottom:6px"><span class="sub">It was</span>{secret.map((c) => <Peg c={c} size={24} />)}</div>
        : <div class="small" style="text-align:center;padding:0 20px 4px">Lit dot: right colour, right place. Ring: right colour, wrong place</div>}
      <div class="row" style="justify-content:center;padding:12px 16px 4px">{range(4).map((k) => <Peg c={cur[k] ?? null} size={46} onTap={() => cur.length > k && setCur(cur.filter((_, i) => i !== k))} />)}</div>
      <div class="row" style="justify-content:center;padding:4px 16px">{range(5).map((c) => <Peg c={c} size={46} onTap={() => !done.current && !reveal && cur.length < 4 && setCur([...cur, c])} />)}</div>
      <div class="row" style="padding:12px 16px calc(20px + var(--sab))"><button class="btn ghost grow" style="background:none;border:0;color:var(--sec)" onClick={() => setCur([])}>Clear</button>
        <button class="btn" style="flex:2" disabled={cur.length !== 4 || reveal || resolving} onClick={submit}>Guess</button></div>
    </div>
  );
}

// ------------------------------------------------------------------ Odd One Out
const ODD_HUES = ["#b9a7ff", "#ff8fa3", "#7fd8c8", "#ffc56e", "#8db6ff", "#e79bff", "#9be3a8", "#ffae7a"];
export function OddOneOut({ seed, finish }: GameProps) {
  const total = 45000, { perf, fx } = useGame(); const [level, setLevel] = useState(0), [points, setPoints] = useState(0), [streak, setStreak] = useState(0), [wrong, setWrong] = useState(-1); const shown = useRef(performance.now()); const later = useTimeouts();
  const pts = useLatest(points); const el = useClock(true, total, () => finish(Math.max(0, pts.current)));
  const size = level < 3 ? 3 : level < 7 ? 4 : 5;
  const pz = useMemo(() => { const r = Rnd.long(seed * 31 + level), base = ODD_HUES[(Math.trunc(level / 2) + r.next(2)) % ODD_HUES.length], shift = Math.max(Math.fround(0.62 - level * 0.03), 0.24); return { base, odd: mix(base, "#ffffff", shift), at: r.next(size * size) }; }, [level, seed]);
  return (
    <div class="gcol">
      <Hud leftMs={total - el} totalMs={total} score={Math.max(0, points)} detail={streak >= 2 ? `${streak} in a row` : "points"} />
      <div class="gmid">
        <div class="sub" style="font-size:14px;margin-bottom:16px">Tap the one that's different</div>
        <Question k={level}><div class="oddgrid" style={`grid-template-columns:repeat(${size},1fr)`}>
          {range(size * size).map((i) => <button class="oddcell" onPointerDown={(e) => { e.preventDefault();
            if (i === pz.at) { const g = 10 + Math.min(streak, 5) * 2; setPoints((p) => p + g); setStreak((s) => s + 1); setLevel((l) => l + 1); perf.hit(); perf.react(performance.now() - shown.current); shown.current = performance.now(); fx.burst(`+${g}`, "good"); }
            else { setPoints((p) => Math.max(0, p - 3)); setStreak(0); setWrong(i); later(() => setWrong(-1), 350); perf.miss(); fx.burst("−3", "bad"); } }}>
            <Orb color={i === pz.at ? pz.odd : pz.base} lit={0.35} r={0.36} ring={wrong === i ? "#ff7d96" : undefined} /></button>)}
        </div></Question>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ Make the Target
function makeTarget(seed: number, idx: number) {
  const r = Rnd.long(seed * 131 + idx), maxN = Math.min(12 + idx, 30);
  const numbers = shuffled(range(maxN).map((i) => i + 1), r).slice(0, 6);
  const k = idx < 4 ? 2 : idx < 10 ? 3 : 3 + r.next(2);
  const picks = shuffled(range(6), r).slice(0, k);
  return { numbers, target: picks.reduce((a, i) => a + numbers[i], 0) };
}
export function MakeTarget({ seed, finish }: GameProps) {
  const total = 60000, { perf, fx } = useGame(); const later = useTimeouts();
  const [idx, setIdx] = useState(0), [points, setPoints] = useState(0), [streak, setStreak] = useState(0), [picked, setPicked] = useState<number[]>([]), [flash, setFlash] = useState<boolean | null>(null); const shown = useRef(performance.now());
  const pz = useMemo(() => makeTarget(seed, idx), [seed, idx]); const sum = picked.reduce((a, i) => a + pz.numbers[i], 0);
  const pts = useLatest(points); const el = useClock(true, total, () => finish(Math.max(0, pts.current)));
  useEffect(() => {
    if (!picked.length) return;
    if (sum === pz.target) { setFlash(true); const g = 25 + Math.min(streak, 5) * 3; perf.hit(); perf.react(performance.now() - shown.current); fx.burst(`+${g}`, "gold");
      later(() => { setPoints((p) => p + g); setStreak((s) => s + 1); setIdx((i) => i + 1); setPicked([]); setFlash(null); shown.current = performance.now(); }, 350); }
    else if (sum > pz.target) { setFlash(false); perf.miss(); fx.burst("Too much", "bad"); later(() => { setPicked([]); setFlash(null); }, 500); }
  }, [sum, idx]);
  return (
    <div class="gcol">
      <Hud leftMs={total - el} totalMs={total} score={points} detail={streak >= 2 ? `${streak} in a row` : "points"} />
      <div style="text-align:center;padding:8px 0 4px"><div class="sub" style="font-size:14px">Make</div><Question k={idx}><div class="bignum" style="font-size:56px">{pz.target}</div></Question>
        <div style={`padding:2px 16px;color:${flash === true ? "var(--accent)" : flash === false ? "#ff9db2" : "var(--sec)"}`}>{flash === true ? "Made it" : flash === false ? "Too much, try again" : picked.length ? `${picked.map((i) => pz.numbers[i]).join(" + ")} = ${sum}` : "Tap tiles that add up to it"}</div></div>
      <div class="gmid"><div class="tgrid">{pz.numbers.map((n, i) => { const on = picked.includes(i); return <GlassKey lit={on && flash === true ? "good" : on && flash === false ? "bad" : on ? "on" : "idle"} onTap={() => flash == null && setPicked(on ? picked.filter((x) => x !== i) : [...picked, i])} style="min-height:76px"><span class="ans">{n}</span></GlassKey>; })}</div></div>
      <div class="row" style="padding:4px 20px calc(12px + var(--sab))"><button class="btn grow" style="background:none;color:var(--sec)" onClick={() => setPicked([])}>Clear</button>
        <button class="btn grow" style="background:none;color:var(--sec)" onClick={() => { setStreak(0); setIdx((i) => i + 1); setPicked([]); shown.current = performance.now(); }}>Skip this one</button></div>
    </div>
  );
}

// ------------------------------------------------------------------ Echo
const ECHO = ["#ff9db5", "#9fb4ff", "#8edcc4", "#ffd08a"];
export function Echo({ seed, finish }: GameProps) {
  const maxLen = 14, { fx } = useGame(); const full = useMemo(() => { const r = Rnd.long(seed); return range(maxLen).map(() => r.next(4)); }, [seed]);
  const [length, setLength] = useState(3), [lives, setLives] = useState(2), [score, setScore] = useState(0), [replay, setReplay] = useState(0), [lit, setLit] = useState(-1), [msg, setMsg] = useState("Watch");
  const accepting = useRef(false), inputIdx = useRef(0), done = useRef(false), alive = useRef(true); const later = useTimeouts(); const sc = useLatest(score), lv = useLatest(lives);
  useEffect(() => () => { alive.current = false; }, []);
  useEffect(() => {
    let cancel = false; accepting.current = false; inputIdx.current = 0; setMsg("Watch");
    const sl = (ms: number) => new Promise((r) => setTimeout(r, ms));
    (async () => { await sl(700); for (let k = 0; k < length; k++) { if (cancel) return; setLit(full[k]); await sl(480); setLit(-1); await sl(220); } if (!cancel) { setMsg("Your turn"); accepting.current = true; } })();
    return () => { cancel = true; };
  }, [length, replay]);
  const end = (s: number) => { if (!done.current) { done.current = true; finish(Math.max(0, s)); } };
  const tap = (pad: number) => {
    if (!accepting.current || done.current) return;
    setLit(pad); later(() => setLit(-1), 180);
    if (pad === full[inputIdx.current]) {
      inputIdx.current++;
      if (inputIdx.current === length) { accepting.current = false; const s = sc.current + length * 10; setScore(s); fx.burst(`+${length * 10}`, "good"); later(() => { setMsg("Yes"); }, 0); later(() => { if (length >= maxLen) end(s); else setLength(length + 1); }, 800); }
    } else {
      accepting.current = false; fx.burst("", "bad"); const l = lv.current - 1; setLives(l);
      if (l <= 0) { setMsg("That's the end"); later(() => end(sc.current), 900); } else { setMsg("Watch again"); later(() => setReplay((r) => r + 1), 900); }
    }
  };
  return (
    <div class="gcol">
      <RoundHud score={score} leftLabel="Lives" leftValue={dots(Math.max(0, lives))} detail={`pattern of ${length}`} />
      <div class="gmid"><div class="moons">{range(4).map((p) => <button class="moon" onPointerDown={(e) => { e.preventDefault(); tap(p); }}>
        <div style={`width:100%;height:100%;transform:scale(${1 + (lit === p ? 0.06 : 0)});transition:transform ${lit === p ? 70 : 380}ms`}><Orb color={ECHO[p]} lit={lit === p ? 1 : 0.12} r={0.4} /></div></button>)}</div>
        <div class="title" style="margin-top:32px;font-size:28px">{msg}</div></div>
    </div>
  );
}
