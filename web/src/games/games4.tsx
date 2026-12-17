// Colour Clash, Word Duel, Blackjack.
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { GameProps } from "./games1";
import { AnswerGrid, GlassKey, Hud, RoundHud, col, useClock, useGame, useKeyFlash, useLatest, useTimeouts } from "./kit";
import { Rnd, shuffled } from "./rng";
import { WORDS } from "./words";

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

// ------------------------------------------------------------------ Colour Clash
const S_NAMES = ["Red", "Blue", "Green", "Yellow"], S_COLORS = ["#ff6b7d", "#6fa8ff", "#6fd39a", "#ffd05c"];
export function Stroop({ seed, finish }: GameProps) {
  const total = 30000, { perf, fx } = useGame();
  const rounds = useMemo(() => { const r = Rnd.long(seed); return range(300).map(() => { const word = r.next(4), ink = r.next(100) < 75 ? (word + 1 + r.next(3)) % 4 : word; return [word, ink]; }); }, [seed]);
  const [idx, setIdx] = useState(0), [points, setPoints] = useState(0), [streak, setStreak] = useState(0); const flash = useKeyFlash(); const shown = useRef(performance.now());
  const pts = useLatest(points); const el = useClock(true, total, () => finish(Math.max(0, pts.current)));
  const [word, ink] = rounds[Math.min(idx, rounds.length - 1)];
  return (
    <div class="gcol">
      <Hud leftMs={total - el} totalMs={total} score={points} detail={streak >= 2 ? `${streak} in a row` : "points"} />
      <div class="gmid"><div class="sub" style="font-size:14px">Tap the colour you see</div>
        <div style="position:relative;padding:16px 0;text-align:center"><div style={`position:absolute;left:50%;top:50%;width:220px;height:220px;margin:-110px;background:radial-gradient(circle,${col(S_COLORS[ink], 0.22)},transparent 66%)`} />
          <div class="bignum" key={idx} style={`position:relative;font-size:76px;font-weight:600;color:${S_COLORS[ink]}`}>{S_NAMES[word]}</div></div></div>
      <AnswerGrid options={S_NAMES} flash={flash} onPick={(k) => {
        const ms = Math.round(performance.now() - shown.current);
        if (k === ink) { const g = 10 + Math.min(streak, 5) * 2; setPoints((p) => p + g); setStreak((s) => s + 1); perf.hit(); perf.react(ms); fx.burst(`+${g}`, ms < 600 ? "gold" : "good"); flash.show(k, true); }
        else { setPoints((p) => Math.max(0, p - 5)); setStreak(0); perf.miss(); fx.burst("−5", "bad"); flash.show(k, false); }
        shown.current = performance.now(); setIdx((i) => i + 1);
      }} />
    </div>
  );
}

// ------------------------------------------------------------------ Word Duel
const KEY_ROWS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"], GREEN = "#52be92", YELLOW = "#ddae52", GRAY = "#2e2960";
function grade(guess: string, answer: string): number[] {
  const res = [0, 0, 0, 0, 0], left = answer.split("");
  for (let i = 0; i < 5; i++) if (guess[i] === answer[i]) { res[i] = 2; left[i] = "."; }
  for (let i = 0; i < 5; i++) if (res[i] === 0) { const k = left.indexOf(guess[i]); if (k >= 0) { res[i] = 1; left[k] = "."; } }
  return res;
}
function Tile({ ch, res, typing, c }: { ch?: string; res?: number; typing: boolean; c: number }) {
  const bg = res == null ? undefined : res === 2 ? GREEN : res === 1 ? YELLOW : GRAY;
  return <div class={`wtile ${res != null ? "turned" : ""} ${typing ? "typing" : ""}`} style={`--bg:${bg ?? "transparent"};--d:${c * 110}ms`}><span>{ch ?? ""}</span></div>;
}
export function WordDuel({ seed, finish }: GameProps) {
  const ROUNDS = 3, { perf, fx } = useGame(); const later = useTimeouts();
  const [wordIdx, setWordIdx] = useState(0); const answer = useMemo(() => WORDS[Rnd.long(seed * 13 + wordIdx).next(WORDS.length)], [seed, wordIdx]);
  const [guesses, setGuesses] = useState<string[]>([]), [cur, setCur] = useState(""), [between, setBetween] = useState<string | null>(null), [points, setPoints] = useState(0), [solved, setSolved] = useState(0), [shake, setShake] = useState(false);
  const wordStart = useRef(performance.now()), done = useRef(false);
  const nextWord = (gs: string[], ok: boolean) => {
    const secs = Math.trunc((performance.now() - wordStart.current) / 1000); let add = 0;
    if (ok) { add = 300 + (7 - gs.length) * 60 + Math.min(60, Math.max(0, 60 - secs)); setSolved((s) => s + 1); perf.hit(); perf.react(secs * 1000); setBetween(`Solved in ${gs.length}`); }
    else { let best = 0; for (const g of gs) { const r = grade(g, answer); best = Math.max(best, r.filter((x) => x === 2).length * 15 + r.filter((x) => x === 1).length * 5); } add = best; perf.miss(); setBetween(`The word was ${answer}`); }
    const total = points + add; setPoints(total);
    later(() => { if (wordIdx >= ROUNDS - 1) { done.current = true; finish(total); } else { setBetween(null); setCur(""); setGuesses([]); setWordIdx((i) => i + 1); wordStart.current = performance.now(); } }, ok ? 1300 : 1800);
  };
  const letters = useMemo(() => { const m: Record<string, number> = {}; for (const g of guesses) { const r = grade(g, answer); for (let i = 0; i < 5; i++) m[g[i]] = Math.max(m[g[i]] ?? 0, r[i] + 1); } return m; }, [guesses, answer]);
  const submit = () => {
    if (done.current || between != null) return;
    if (cur.length < 5) { setShake(true); later(() => setShake(false), 300); fx.burst("5 letters", "bad"); return; }
    const gs = [...guesses, cur]; setGuesses(gs); setCur(""); const r = grade(cur, answer);
    later(() => { if (r.every((x) => x === 2)) fx.burst("Solved", "gold"); }, 5 * 110 + 200);
    if (r.every((x) => x === 2)) nextWord(gs, true); else if (gs.length >= 6) nextWord(gs, false);
  };
  return (
    <div class="gcol">
      <RoundHud score={points} leftLabel="Word" leftValue={`${wordIdx + 1} / ${ROUNDS}`} detail={`${solved} solved`} />
      <div class="gmid"><div class="wgrid">{range(6).map((row) => { const w = guesses[row], typing = row === guesses.length && between == null ? cur : "", res = w ? grade(w, answer) : null;
        return <div class={`wrow ${shake && row === guesses.length ? "shake" : ""}`}>{range(5).map((c) => <Tile key={`${wordIdx}-${row}-${c}-${w ?? ""}`} ch={w ? w[c] : typing[c]} res={res?.[c]} typing={!w && c < typing.length} c={c} />)}</div>; })}</div></div>
      <div class="kbd">
        {between != null && <div style="text-align:center;font-weight:600;padding-bottom:4px">{between}</div>}
        {KEY_ROWS.map((keys, r) => <div class="krow">
          {r === 2 && <button class="kc wide enter" onPointerDown={(e) => { e.preventDefault(); submit(); }}>Enter</button>}
          {keys.split("").map((ch) => <button class={`kc ${letters[ch] === 3 ? "g" : letters[ch] === 2 ? "y" : letters[ch] === 1 ? "x" : ""}`} onPointerDown={(e) => { e.preventDefault(); if (!done.current && between == null && cur.length < 5) setCur(cur + ch); }}>{ch}</button>)}
          {r === 2 && <button class="kc wide" onPointerDown={(e) => { e.preventDefault(); if (!done.current && cur) setCur(cur.slice(0, -1)); }}>⌫</button>}
        </div>)}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ Blackjack
const rank = (id: number) => (id % 13) + 1, suit = (id: number) => Math.trunc(id / 13) % 4;
const rankText = (id: number) => { const k = rank(id); return k === 1 ? "A" : k === 11 ? "J" : k === 12 ? "Q" : k === 13 ? "K" : String(k); };
const suitText = (id: number) => ["♠", "♥", "♦", "♣"][suit(id)];
function total(cards: number[]) { let t = 0, aces = 0; for (const c of cards) { const r = rank(c); if (r === 1) { aces++; t += 11; } else t += Math.min(r, 10); } while (t > 21 && aces > 0) { t -= 10; aces--; } return t; }
const isBj = (c: number[]) => c.length === 2 && total(c) === 21;
function CardView({ id, hidden }: { id: number; hidden?: boolean }) {
  const red = suit(id) === 1 || suit(id) === 2, ink = red ? "#d23f63" : "#231b4d";
  return <div class={`bjcard ${hidden ? "hid" : ""}`}>{hidden ? <svg viewBox="0 0 58 84"><path d="M29 24 31 40 47 42 31 44 29 60 27 44 11 42 27 40Z" fill="#ffe2a8" /></svg>
    : <><b style={`color:${ink}`}>{rankText(id)}</b><i style={`color:${ink}`}>{suitText(id)}</i></>}</div>;
}
export function Blackjack({ seed, finish }: GameProps) {
  const HANDS = 10, { perf, fx } = useGame(); const later = useTimeouts(); const bets = [25, 50, 100, 250];
  const shoe = useMemo(() => shuffled(range(104).map((i) => i % 52), Rnd.long(seed)), [seed]); const pos = useRef(0);
  const [chips, setChips] = useState(500), [handNo, setHandNo] = useState(1), [bet, setBet] = useState(50), [player, setPlayer] = useState<number[]>([]), [dealer, setDealer] = useState<number[]>([]);
  const [phase, setPhase] = useState<"bet" | "player" | "dealer" | "result" | "end">("bet"), [doubled, setDoubled] = useState(false), [message, setMessage] = useState("Place your bet"), [delta, setDelta] = useState(0), [revealed, setRevealed] = useState(false);
  const chipsR = useLatest(chips), handR = useLatest(handNo);
  const draw = () => shoe[pos.current++ % shoe.length];
  const settle = (text: string, net: number, kind: "good" | "bad" | "gold" | null) => {
    const nc = Math.max(0, chipsR.current + net); chipsR.current = nc;
    setDelta(net); setChips(nc); setMessage(text); setRevealed(true); if (net > 0) perf.hit(); else if (net < 0) perf.miss();
    if (kind) fx.burst(net > 0 ? `+${net}` : net < 0 ? `−${-net}` : "Push", kind);
    setPhase(handR.current >= HANDS || nc <= 0 ? "end" : "result");
  };
  const deal = () => {
    const b = Math.min(bet, chips); setBet(b);
    const p = [draw()], d = [draw()]; p.push(draw()); d.push(draw()); setPlayer(p); setDealer(d); setDoubled(false); setRevealed(false); setDelta(0);
    const pb = isBj(p), db = isBj(d);
    if (pb && db) settle("Both have blackjack. Push", 0, null); else if (pb) settle("Blackjack, pays 3 to 2", Math.trunc((b * 3) / 2), "gold"); else if (db) settle("Dealer has blackjack", -b, "bad"); else { setPhase("player"); setMessage("Hit, stand or double"); }
  };
  const stand = () => { setPhase("dealer"); setMessage("Dealer plays"); };
  const hit = () => { const p = [...player, draw()]; setPlayer(p); const t = total(p); if (t > 21) settle(`Bust with ${t}`, -(doubled ? bet * 2 : bet), "bad"); else if (t === 21) stand(); };
  const dbl = () => { setDoubled(true); const p = [...player, draw()]; setPlayer(p); const t = total(p); if (t > 21) settle(`Bust with ${t}`, -bet * 2, "bad"); else stand(); };
  useEffect(() => {
    if (phase !== "dealer") return; let cancel = false; const sl = (ms: number) => new Promise((r) => setTimeout(r, ms));
    (async () => {
      setRevealed(true); await sl(600); let d = [...dealer]; while (total(d) < 17) { await sl(650); if (cancel) return; d = [...d, draw()]; setDealer(d); } await sl(450); if (cancel) return;
      const pt = total(player), dt = total(d), stake = doubled ? bet * 2 : bet;
      if (dt > 21) settle(`Dealer busts with ${dt}`, stake, "gold"); else if (pt > dt) settle(`You win, ${pt} to ${dt}`, stake, "gold"); else if (pt < dt) settle(`Dealer wins, ${dt} to ${pt}`, -stake, "bad"); else settle(`Push at ${pt}`, 0, null);
    })();
    return () => { cancel = true; };
  }, [phase]);
  return (
    <div class="gcol">
      <RoundHud score={chips} leftLabel="Hand" leftValue={`${handNo} / ${HANDS}`} detail="chips" />
      <div class="gmid" style="justify-content:space-evenly">
        <div><div class="sub" style="text-align:center;font-size:14px">Dealer{dealer.length && revealed ? ` · ${total(dealer)}` : ""}</div><div class="bjrow">{dealer.map((c, i) => <CardView key={`${i}-${c}`} id={c} hidden={i === 1 && !revealed} />)}</div></div>
        <div class="title" style={`font-size:20px;text-align:center;padding:0 16px;color:${delta > 0 ? "#ffd58a" : delta < 0 ? "#ff9db2" : "var(--label)"}`}>{message}</div>
        <div><div class="bjrow">{player.map((c, i) => <CardView key={`${i}-${c}`} id={c} />)}</div><div class="sub" style="text-align:center;font-size:14px">You{player.length ? ` · ${total(player)}` : ""}</div></div>
      </div>
      <div style="padding:0 20px calc(16px + var(--sab));display:flex;flex-direction:column;gap:10px">
        {phase === "bet" && <><div class="row" style="gap:8px">{bets.map((b) => { const ok = b <= chips; return <GlassKey lit={b === bet && ok ? "on" : "idle"} style={`flex:1;min-height:48px;${ok ? "" : "opacity:.4"}`} onTap={() => ok && setBet(b)}><b>{b}</b></GlassKey>; })}</div><button class="btn block" onClick={deal}>Deal · bet {Math.min(bet, chips)}</button></>}
        {phase === "player" && <div class="row"><button class="btn grow" onClick={hit}>Hit</button><GlassKey style="flex:1;min-height:52px" onTap={stand}><b>Stand</b></GlassKey>{player.length === 2 && chips >= bet * 2 && <GlassKey style="flex:1;min-height:52px;color:#ffd58a" onTap={dbl}><b>Double</b></GlassKey>}</div>}
        {phase === "dealer" && <div style="height:52px" />}
        {phase === "result" && <button class="btn block" onClick={() => { setBet(bets.filter((b) => b <= chips && b <= bet).pop() ?? Math.min(bet, chips)); setHandNo((h) => h + 1); setPlayer([]); setDealer([]); setRevealed(false); setDelta(0); setMessage("Place your bet"); setPhase("bet"); }}>Next hand</button>}
        {phase === "end" && <button class="btn block" onClick={() => finish(Math.max(0, chips))}>See my score · {chips} chips</button>}
      </div>
    </div>
  );
}
