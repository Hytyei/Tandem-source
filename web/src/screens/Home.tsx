import { useState } from "preact/hooks";
import { post, put } from "../api";
import { ACTIVITIES, ACTIVITY_GROUPS, MOODS, REACTIONS, find, moodArt, moodHeadline, moodTint } from "../catalog";
import { Mood, ago, daysTogether, meId, nameOf, refresh, useStore } from "../store";
import { Sheet, fail, toast } from "../ui";
import { upcoming } from "../occasions";
import { PetsPage } from "./Pets";
import { PetPortrait } from "../pets/petstage";
import { petLook } from "../pets/petart";

export function Home({ go }: { go: (to: string) => void }) {
  const { sync: s } = useStore();
  const [share, setShare] = useState(false), [pets, setPets] = useState(false);
  if (!s) return null;
  const partner = s.couple.partner!;
  const days = daysTogether(s.couple.anniversary);
  const hour = new Date().getHours();
  const greet = hour < 5 ? "Still up" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const next = upcoming(s.events, 30)[0];
  return (
    <div class="page">
      <div>
        <p class="sub" style="margin:0">{greet}, {s.me.displayName}</p>
        {days != null
          ? <h1 class="title" style="font-size:54px;margin-top:2px">{days.toLocaleString()}<span class="sub" style="font-size:18px;font-family:var(--sans)"> days together</span></h1>
          : <h1 class="title">You & {partner.displayName}</h1>}
      </div>

      <div class="grid4" style="grid-template-columns:repeat(3,1fr)">
        <Stat n={s.stats?.moods ?? 0} l="moods" /><Stat n={s.stats?.diary ?? 0} l="notes" /><Stat n={s.stats?.activeDays ?? 0} l="active days" />
      </div>

      <div class="row between"><h2 style="font-size:22px">Right now</h2>
        <button class="btn sm" onClick={() => setShare(true)}>Share your mood</button></div>
      <div class="grid2">
        <MoodCard m={s.latestMoods[s.me.id]} who="You" empty="Nothing shared yet" />
        <MoodCard m={s.latestMoods[partner.id]} who={partner.displayName} empty="Nothing shared yet" />
      </div>

      {s.awaiting.length > 0 && (
        <button class="card tap row between" style="width:100%;text-align:left" onClick={() => go("play")}>
          <div><h3 style="font-size:18px">Your turn</h3><p class="sub" style="margin:2px 0 0">{s.awaiting.length} game{s.awaiting.length > 1 ? "s" : ""} waiting for you</p></div>
          <span class="pill">Play</span>
        </button>
      )}

      {next && (
        <div class="card row">
          <span class="emoji">{next.emoji}</span>
          <div class="grow"><h3 style="font-size:18px">{next.title}</h3><p class="sub" style="margin:2px 0 0">{next.when}</p></div>
        </div>
      )}
      {s.cosmos && (
        <button class="card tap" style="width:100%;text-align:left" onClick={() => setPets(true)}>
          <div class="row between"><h3 style="font-size:19px">Our little world</h3><span class="pill">{s.cosmos.pets?.length ? `${s.cosmos.coins ?? 0} coins` : "Adopt a pet"}</span></div>
          {s.cosmos.pets?.length > 0
            ? <div class="row" style="gap:6px;margin-top:6px;justify-content:space-around">{s.cosmos.pets.map((p: any) => (
              <div class="center" style="flex:1"><div style="height:96px"><PetPortrait look={{ ...petLook(p.species, p.breed, p.coat), grow: p.growth }} mood={p.mood} /></div><div class="small">{p.name}</div></div>))}</div>
            : <p class="sub" style="margin:6px 0 0">Your first pet is free. Look after it together.</p>}
        </button>
      )}
      {share && <MoodSheet onClose={() => setShare(false)} />}
      {pets && <PetsPage onBack={() => setPets(false)} />}
    </div>
  );
}

const Stat = ({ n, l }: { n: number; l: string }) => <div class="card center" style="padding:12px 6px"><div class="title" style="font-size:26px">{n}</div><div class="small">{l}</div></div>;

export function MoodCard({ m, who, empty }: { m?: Mood; who: string; empty: string }) {
  const [open, setOpen] = useState(false);
  if (!m) return <div class="card center" style="display:grid;place-items:center;min-height:160px"><div><div class="sub">{who}</div><div class="small">{empty}</div></div></div>;
  return (
    <div>
      <button class="poster" style="width:100%;display:block" onClick={() => setOpen(true)}>
        <img src={moodArt(m)} alt="" loading="lazy" />
        <div class="cap" style={`border-bottom:3px solid ${moodTint(m)}`}><b>{who}</b><br />{moodHeadline(m)}<br /><span class="small">{ago(m.createdAt)}</span></div>
      </button>
      {m.note && <p class="sub" style="margin:6px 4px 0;font-size:13.5px">“{m.note}”</p>}
      <Reactions type="mood" id={m.id} list={m.reactions} owner={m.userId} />
      {open && <Sheet onClose={() => setOpen(false)}><div class="poster" style="aspect-ratio:1.2"><img src={moodArt(m)} alt="" /></div>
        <h2>{moodHeadline(m)}</h2>{m.note && <p class="sub">{m.note}</p>}<p class="small">{who} · {ago(m.createdAt)}</p></Sheet>}
    </div>
  );
}

export function Reactions({ type, id, list, owner }: { type: "mood" | "diary"; id: string; list: { userId: string; emoji: string }[]; owner: string }) {
  const [pick, setPick] = useState(false);
  const mine = list.find((r) => r.userId === meId());
  async function react(emoji: string | null) {
    setPick(false);
    try { await put("/reactions", { type, id, emoji }); await refresh(); } catch (e) { fail(e); }
  }
  return (
    <div class="row wrap" style="margin-top:6px;gap:6px">
      {list.map((r) => <span class="react" title={nameOf(r.userId)}>{r.emoji}</span>)}
      {owner !== meId() && <button class="react" onClick={() => (mine ? react(null) : setPick(!pick))} aria-label="React">{mine ? "Remove" : "+"}</button>}
      {pick && <div class="row" style="gap:4px">{REACTIONS.map((e) => <button class="react" style="font-size:18px" onClick={() => react(e)}>{e}</button>)}</div>}
    </div>
  );
}

export function MoodSheet({ onClose }: { onClose: () => void }) {
  const [mood, setMood] = useState("happy"), [act, setAct] = useState<string | null>(null), [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  async function send() {
    setBusy(true);
    try { await post("/moods", { mood, activity: act, note: note.trim() }); await refresh(); toast("Shared"); onClose(); }
    catch (e) { fail(e); setBusy(false); }
  }
  return (
    <Sheet onClose={onClose}>
      <h2>How are you?</h2>
      <div class="grid4">{MOODS.map((m) => (
        <button class={"pick" + (mood === m.key ? " on" : "")} onClick={() => setMood(m.key)}>
          <img src={`/app/art/mood_${m.key}.webp`} alt="" loading="lazy" />{m.label}</button>))}</div>
      <h3 style="font-size:17px">What are you up to?</h3>
      {ACTIVITY_GROUPS.map(([g, keys]) => (
        <div><p class="small" style="margin:0 0 6px">{g}</p>
          <div class="grid4">{keys.map((k) => (
            <button class={"pick" + (act === k ? " on" : "")} onClick={() => setAct(act === k ? null : k)}>
              <img src={`/app/art/act_${k}.webp`} alt="" loading="lazy" />{find(ACTIVITIES, k)!.label}</button>))}</div></div>
      ))}
      <input type="text" placeholder="Add a few words" maxLength={140} value={note} onInput={(e) => setNote((e.target as HTMLInputElement).value)} />
      <button class="btn block" disabled={busy} onClick={send}>Share</button>
    </Sheet>
  );
}

