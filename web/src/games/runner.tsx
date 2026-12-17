// One round of a game, full screen: rules, 3-2-1, play, then the score. Both partners get the same seed.
import { ComponentChildren, FunctionComponent } from "preact";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { GameInfo } from "./catalog";
import { Fx, FxKind, GameEnv, PerfLog } from "./kit";
import { GameProps, HeartCatch, MathSprint, MemoryMatch, QuickDraw } from "./games1";
import { REGISTRY2 } from "./registry2";

export const IMPLEMENTED: Record<string, FunctionComponent<GameProps>> = {
  heart: HeartCatch, memory: MemoryMatch, math: MathSprint, draw: QuickDraw, ...REGISTRY2,
};

type Floater = { id: number; text: string; kind: FxKind; x: number; y: number };
type Perf = { bestMs: number; avgMs: number; n: number; hits: number; misses: number } | null;
type Phase = "intro" | "count" | "play" | "done";

export function RoundRunner({ game, seed, round, rounds, partnerName, beat, sending, onFinished, onClose }: {
  game: GameInfo; seed: number; round: number; rounds: number; partnerName: string; beat: number | null; sending: boolean;
  onFinished: (score: number, perf: Perf) => void; onClose: () => void;
}) {
  const [phase, setPhase] = useState<Phase>("intro"); const [score, setScore] = useState(0); const [quit, setQuit] = useState(false);
  const [floats, setFloats] = useState<Floater[]>([]); const shellRef = useRef<HTMLDivElement>(null);
  const perf = useRef(new PerfLog()); const id = useRef(0); const Game = IMPLEMENTED[game.key];
  const shakeIt = () => { if (!matchMedia("(prefers-reduced-motion: reduce)").matches) shellRef.current?.animate([{ transform: "translate(0,0)" }, { transform: "translate(-5px,2px)" }, { transform: "translate(4px,-2px)" }, { transform: "translate(-2px,1px)" }, { transform: "translate(0,0)" }], { duration: 220 }); };
  const fx = useMemo<Fx>(() => ({
    burst(text = "", kind = "good", x, y) {
      if (!text) { if (kind === "bad") shakeIt(); return; }
      const f = { id: ++id.current, text, kind, x: x ?? 50 + (Math.random() - 0.5) * 30, y: y ?? 42 };
      setFloats((l) => [...l.slice(-5), f]); setTimeout(() => setFloats((l) => l.filter((q) => q.id !== f.id)), 900);
      if (kind === "bad") shakeIt();
    },
    shake: shakeIt,
  }), []);
  const env = useMemo(() => ({ perf: perf.current, fx, beat, rival: partnerName, tint: game.tint }), [beat, partnerName]);
  const finish = (s: number) => { setScore(s); setPhase("done"); };
  useEffect(() => { document.body.classList.add("playing"); return () => document.body.classList.remove("playing"); }, []);
  const won = beat != null && score > beat;
  return (
    <div class="full runner" style={`--tint:${game.tint}`}>
      <div class="sky" /><div class="vignette" />
      <div class="shell" ref={shellRef}>
        {phase === "intro" && (
          <div class="intro">
            <div class="grow" />
            <div class="mark">{game.emoji}</div>
            <h1 class="title" style="text-align:center">{game.label}</h1>
            <div class="sub" style="text-align:center">{rounds > 1 ? `Round ${round} of ${rounds}` : "One round"}</div>
            <p class="rules">{game.rules}</p>
            <div class="beatline">{beat != null ? `${partnerName} scored ${beat}. Beat it` : "You go first this round"}</div>
            <div class="grow" />
            <button class="btn block" onClick={() => setPhase("count")}>Ready</button>
            <button class="btn ghost block" style="margin-top:8px;background:none;border:0" onClick={onClose}>Not now</button>
          </div>
        )}
        {phase === "count" && <Countdown onDone={() => setPhase("play")} />}
        {phase === "play" && (
          <GameEnv.Provider value={env}>
            <div class="playarea">
              <button class="quitbtn" onClick={() => setQuit(true)} aria-label="Quit">✕</button>
              <Game seed={seed} finish={finish} />
              {floats.map((f) => <div key={f.id} class={`floater ${f.kind}`} style={`left:${f.x}%;top:${f.y}%`}>{f.text}</div>)}
            </div>
          </GameEnv.Provider>
        )}
        {phase === "done" && (
          <div class="intro done">
            <div class="grow" />
            <div class="sub" style="font-size:20px;text-align:center">{game.doneLabel}</div>
            <div class="bigscore">{score}</div>
            <div class="sub" style="text-align:center">{game.unit}</div>
            {beat != null && <div class="beatline" style={won ? "color:#ffd58a" : ""}>{score > beat ? `That beats ${partnerName}'s ${beat}` : score === beat ? `A tie with ${partnerName}'s ${beat}` : `${partnerName} scored ${beat}`}</div>}
            {(perf.current.samples > 0 || perf.current.hits + perf.current.misses > 0) && (
              <div class="perfrow">
                {perf.current.samples > 0 && <><div><b>{perf.current.best} ms</b><span>Fastest</span></div><div><b>{perf.current.avg} ms</b><span>Average</span></div></>}
                {perf.current.hits + perf.current.misses > 0 && <div><b>{Math.floor((perf.current.hits * 100) / (perf.current.hits + perf.current.misses))}%</b><span>Accuracy</span></div>}
              </div>
            )}
            <div class="grow" />
            <button class="btn block" disabled={sending} onClick={() => onFinished(score, perf.current.toBody())}>{sending ? "Sending…" : "Send score"}</button>
          </div>
        )}
        {quit && (
          <div class="sheet-wrap" style="z-index:60"><div class="sheet"><div class="grab" />
            <h2>Quit this round?</h2><p class="sub">Leaving now counts as a score of 0 for this round.</p>
            <button class="btn danger block" onClick={() => { setQuit(false); perf.current.clear(); setScore(0); setPhase("done"); }}>Quit</button>
            <button class="btn ghost block" onClick={() => setQuit(false)}>Keep playing</button></div></div>
        )}
      </div>
    </div>
  );
}

function Countdown({ onDone }: { onDone: () => void }) {
  const [n, setN] = useState(3);
  useEffect(() => { const t = setTimeout(() => (n > 1 ? setN(n - 1) : onDone()), 720); return () => clearTimeout(t); }, [n]);
  return <div class="countdown"><span key={n}>{n}</span></div>;
}
export type { ComponentChildren };
