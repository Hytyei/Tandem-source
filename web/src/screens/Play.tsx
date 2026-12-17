import { useEffect, useState } from "preact/hooks";
import { del, get, post, put } from "../api";
import { GAMES, GROUPS, GameInfo, gameInfo } from "../games/catalog";
import { IMPLEMENTED, RoundRunner } from "../games/runner";
import { meId, nameOf, partner, refresh } from "../store";
import { Segmented, Sheet, Spinner, fail, toast } from "../ui";

type Score = { round: number; userId: string; score: number };
type Match = { id: string; game: string; rounds: number; createdBy: string; status: string; winnerId: string | null; seed: number; createdAt: number; finishedAt: number; scores: Score[] };
type Stats = { done: number; draws: number; tandemScore: number; players: { userId: string; wins: number; points: number; rounds: number; streak: number; bestStreak: number }[]; bests: { game: string; userId: string; best: number; plays: number }[] };
type Summary = { matches: Match[]; stats: Stats };

/** Whose move it is in a match: the next round you have not played, and whether you may play it now. */
export function turnOf(m: Match) {
  const me = meId(), other = partner()?.id ?? "";
  const has = (r: number, u: string) => m.scores.find((s) => s.round === r && s.userId === u);
  for (let r = 1; r <= m.rounds; r++) {
    if (has(r, me)) continue;
    const first = r % 2 === 1 ? m.createdBy : m.createdBy === me ? other : me;
    const mine = has(r, other);
    return { round: r, can: first === me || !!mine, beat: mine?.score ?? null };
  }
  return null;
}
const wins = (m: Match, u: string) => { let w = 0; for (let r = 1; r <= m.rounds; r++) { const a = m.scores.find((s) => s.round === r && s.userId === u)?.score ?? -1, o = m.scores.find((s) => s.round === r && s.userId !== u)?.score ?? -1; if (a > o && o >= 0) w++; } return w; };

export function PlayPage() {
  const [data, setData] = useState<Summary | null>(null), [open, setOpen] = useState<Match | null>(null), [pick, setPick] = useState(false), [run, setRun] = useState<{ m: Match; round: number; beat: number | null } | null>(null), [sending, setSending] = useState(false);
  const load = () => get<Summary>("/games").then(setData).catch(fail);
  useEffect(() => { load(); const t = setInterval(load, 20000); return () => clearInterval(t); }, []);
  const me = meId(), pn = partner()?.displayName ?? "Partner";
  if (!data) return <div class="page"><h1 class="title">Play</h1><Spinner /></div>;
  const active = data.matches.filter((m) => m.status === "active"), done = data.matches.filter((m) => m.status === "done");
  const mine = active.filter((m) => turnOf(m)?.can), theirs = active.filter((m) => !turnOf(m)?.can);
  const pl = (u: string) => data.stats.players.find((p) => p.userId === u);
  const submit = async (score: number, perf: any) => {
    if (!run) return; setSending(true);
    try { await put(`/games/matches/${run.m.id}/score`, { round: run.round, score, perf }); setRun(null); setOpen(null); await load(); refresh(); toast("Score sent"); }
    catch (e) { fail(e); } finally { setSending(false); }
  };
  return (
    <div class="page">
      <div class="row between"><h1 class="title">Play</h1><button class="btn sm" onClick={() => setPick(true)}>New match</button></div>
      <div class="card row" style="justify-content:space-around;text-align:center">
        {[me, partner()?.id ?? ""].map((u) => <div><div class="small">{nameOf(u)}</div><div style="font-family:var(--serif);font-size:32px">{pl(u)?.wins ?? 0}</div><div class="small">wins · {pl(u)?.points ?? 0} pts</div></div>)}
      </div>
      {mine.length > 0 && <><h3 class="sec">Your turn</h3>{mine.map((m) => <MatchCard m={m} onTap={() => setOpen(m)} />)}</>}
      {theirs.length > 0 && <><h3 class="sec">Waiting for {pn}</h3>{theirs.map((m) => <MatchCard m={m} onTap={() => setOpen(m)} />)}</>}
      {active.length === 0 && <div class="card center"><p class="sub" style="margin:0">No matches running. Start one and your partner gets the very same round.</p></div>}
      {done.length > 0 && <><h3 class="sec">Recent</h3>{done.slice(0, 8).map((m) => <MatchCard m={m} onTap={() => setOpen(m)} />)}</>}
      <Bests stats={data.stats} />
      {pick && <NewMatch onClose={() => setPick(false)} onMade={(m) => { setPick(false); load(); setOpen(m); }} />}
      {open && !run && <MatchSheet m={open} onClose={() => setOpen(null)} onPlay={(round, beat) => setRun({ m: open, round, beat })} onCancel={async () => { if (!confirm("Cancel this match for both of you?")) return; try { await del(`/games/matches/${open.id}`); setOpen(null); load(); } catch (e) { fail(e); } }} />}
      {run && gameInfo(run.m.game) && <RoundRunner game={gameInfo(run.m.game)!} seed={run.m.seed} round={run.round} rounds={run.m.rounds} partnerName={pn} beat={run.beat} sending={sending} onFinished={submit} onClose={() => setRun(null)} />}
    </div>
  );
}

function MatchCard({ m, onTap }: { m: Match; onTap: () => void }) {
  const g = gameInfo(m.game), me = meId(), t = turnOf(m), other = partner()?.id ?? "";
  const status = m.status === "done" ? (m.winnerId == null ? "Draw" : m.winnerId === me ? "You won" : `${nameOf(m.winnerId)} won`) : t?.can ? `Round ${t.round} of ${m.rounds}` : `Round ${t?.round ?? m.rounds} · their move`;
  return (
    <button class="card tap row" style="width:100%;text-align:left" onClick={onTap}>
      <div class="gmark" style={`--tint:${g?.tint ?? "#999"}`}>{g?.emoji ?? "🎲"}</div>
      <div class="grow"><b>{g?.label ?? m.game}</b><div class="small">{m.rounds > 1 ? `Best of ${m.rounds}` : "One round"} · {status}</div></div>
      {m.status === "done" ? <div class="sub">{wins(m, me)} – {wins(m, other)}</div> : t?.can && <span class="pill" style="background:var(--label);color:#1a1240">Play</span>}
    </button>
  );
}

function MatchSheet({ m, onClose, onPlay, onCancel }: { m: Match; onClose: () => void; onPlay: (r: number, beat: number | null) => void; onCancel: () => void }) {
  const g = gameInfo(m.game), me = meId(), other = partner()?.id ?? "", t = m.status === "active" ? turnOf(m) : null;
  const sc = (r: number, u: string) => m.scores.find((s) => s.round === r && s.userId === u)?.score;
  return (
    <Sheet onClose={onClose}>
      <div class="row"><div class="gmark" style={`--tint:${g?.tint}`}>{g?.emoji}</div><div class="grow"><h2>{g?.label ?? m.game}</h2><div class="sub">{g?.blurb}</div></div></div>
      <div class="card" style="display:grid;grid-template-columns:auto 1fr 1fr;gap:8px 14px;align-items:center">
        <span /><b>{nameOf(me)}</b><b>{nameOf(other)}</b>
        {Array.from({ length: m.rounds }, (_, i) => i + 1).flatMap((r) => [<span class="small">Round {r}</span>, <span>{sc(r, me) ?? "–"}</span>, <span>{sc(r, other) ?? "–"}</span>])}
      </div>
      {m.status === "done" && <div class="sub" style="text-align:center">{m.winnerId == null ? "A draw" : m.winnerId === me ? "You won this one" : `${nameOf(m.winnerId)} won this one`}</div>}
      {t?.can && g && IMPLEMENTED[m.game] && <button class="btn block" onClick={() => onPlay(t.round, t.beat)}>Play round {t.round}</button>}
      {t?.can && g && !IMPLEMENTED[m.game] && <p class="sub">This game isn't on the iPhone app yet. You can play it on Android.</p>}
      {m.status === "active" && !t?.can && <p class="sub" style="text-align:center">Waiting for {nameOf(other)}</p>}
      {m.status === "active" && <button class="btn ghost block" onClick={onCancel}>Cancel match</button>}
    </Sheet>
  );
}

function NewMatch({ onClose, onMade }: { onClose: () => void; onMade: (m: Match) => void }) {
  const [rounds, setRounds] = useState("1"), [busy, setBusy] = useState(false);
  const go = async (g: GameInfo) => { setBusy(true); try { onMade(await post<Match>("/games/matches", { game: g.key, rounds: Number(rounds) })); } catch (e) { fail(e); setBusy(false); } };
  return (
    <Sheet onClose={onClose}>
      <h2>New match</h2>
      <Segmented value={rounds} options={[["1", "One round"], ["3", "Best of 3"], ["5", "Best of 5"]]} onChange={setRounds} />
      {GROUPS.map((grp) => { const list = GAMES.filter((x) => x.group === grp && !x.retired && IMPLEMENTED[x.key]); return list.length ? (
        <div><h3 class="sec">{grp}</h3><div class="gamegrid">{list.map((g) => <button class="gtile" disabled={busy} style={`--tint:${g.tint}`} onClick={() => go(g)}><span class="e">{g.emoji}</span><b>{g.label}</b><span class="small">{g.blurb}</span></button>)}</div></div>) : null; })}
    </Sheet>
  );
}

function Bests({ stats }: { stats: Stats }) {
  const me = meId(), other = partner()?.id ?? "";
  const rows = GAMES.filter((g) => !g.retired).map((g) => ({ g, a: stats.bests.find((b) => b.game === g.key && b.userId === me), b: stats.bests.find((b) => b.game === g.key && b.userId === other) })).filter((r) => r.a || r.b);
  if (!rows.length) return null;
  return (
    <div class="card"><h3 style="font-size:19px;margin-bottom:8px">Best scores</h3>
      <div style="display:grid;grid-template-columns:1fr auto auto;gap:8px 16px;align-items:center">
        <span /><b class="small">{nameOf(me)}</b><b class="small">{nameOf(other)}</b>
        {rows.flatMap(({ g, a, b }) => [<span>{g.emoji} {g.label}</span>, <span style={(a?.best ?? 0) >= (b?.best ?? 0) ? "color:#ffd58a" : ""}>{a?.best ?? "–"}</span>, <span style={(b?.best ?? 0) > (a?.best ?? 0) ? "color:#ffd58a" : ""}>{b?.best ?? "–"}</span>])}
      </div></div>
  );
}
