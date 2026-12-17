import { useEffect, useRef, useState } from "preact/hooks";
import { get, post } from "../api";
import { PetCanvas, PetPortrait, Reaction, setPetsMuted, petsMuted } from "../pets/petstage";
import { petCoats, petLook } from "../pets/petart";
import { meId, nameOf, partner, refresh, tzMinutes, useStore } from "../store";
import { Field, Full, Icon, Segmented, Sheet, Spinner, fail, toast } from "../ui";

type Pet = {
  id: string; species: string; breed: string; coat: number; name: string; born: number; hunger: number; thirst: number; love: number; bond: Record<string, number>;
  mood: string; patReadyAt: number; cuddleReadyAt: number; xp: number; stage: number; growth: number; next: { xp: number; days: number } | null;
  moments?: { at: number; kind: string; text: string; user?: string }[]; care?: Record<string, any>;
};
type Shop = { id: string; name: string; price: number; owned: boolean; style: string; need: string | null; daysLeft: number | null; full: number | null; refill: number | null; styles: { id: string; name: string; price: number; owned: boolean }[] };
type Cosmos = { cosmos: { coins: number; pets: Pet[]; stardust: number }; species: Record<string, string[]>; adoptCost: number | null; maxPets: number; shop: Shop[]; bondLevels?: any };

const BOND = [[0, "Stranger"], [15, "Acquaintance"], [30, "Friend"], [50, "Close friend"], [70, "Best friend"], [90, "Soulmate"]] as const;
const PERKS = ["Just getting to know each other", "Knows your voice and says your name", "Free pats every 20 minutes instead of 30", "Your food, water and cuddles go 20% further", "Shows you a trick when you tap it", "Brings you a gift once a day when you pat it"];
const bondLevel = (b: number) => BOND.reduce((l, [t], i) => (b >= t ? i : l), 0);
const bondProgress = (b: number) => { const l = bondLevel(b); if (l >= BOND.length - 1) return 1; const a = BOND[l][0], z = BOND[l + 1][0]; return Math.min(1, Math.max(0, (b - a) / (z - a))); };
const STAGE: Record<string, string[]> = { cat: ["Kitten", "Young cat", "Cat"], dog: ["Puppy", "Young dog", "Dog"], hamster: ["Hamster pup", "Young hamster", "Hamster"], rabbit: ["Bunny", "Young rabbit", "Rabbit"], parrot: ["Chick", "Fledgling", "Parrot"] };
const SPECIES_LABEL: Record<string, string> = { cat: "Cats", dog: "Dogs", hamster: "Hamsters", rabbit: "Rabbits", parrot: "Parrots" };
const BREED_LABEL: Record<string, string> = { hollandlop: "Holland lop", winterwhite: "Winter white", robo: "Roborovski" };
const cap = (s: string) => BREED_LABEL[s] ?? s[0].toUpperCase() + s.slice(1);
export function ageText(days: number) {
  if (days < 14) return days === 1 ? "1 day" : `${days} days`;
  if (days < 60) return `${Math.floor(days / 7)} weeks`;
  if (days < 365) return `${Math.floor(days / 30)} months`;
  const y = Math.floor(days / 365), m = Math.floor((days % 365) / 30);
  return (y === 1 ? "1 year" : `${y} years`) + (m ? ` and ${m === 1 ? "1 month" : `${m} months`}` : "");
}

const cosmosUrl = (p: string) => `${p}?tz=${tzMinutes()}`;

// ---- what pets say
const LINES = {
  hungry: ["I'm not saying I'm starving. I'm saying I can see through time", "Food. Now. Please. In that order", "{me}, the bowl is empty. I checked. Twice. With my face", "My tummy just made a noise. It said your name"],
  thirsty: ["My water bowl is a desert. I'm basically a tiny cactus now", "Hydration is a right. I looked it up. With my paws", "I'm parched, {me}. It's a whole tragedy"],
  lonely: ["Pat me. Or don't. (Pat me)", "{me}, I've been very good and nobody noticed", "I miss you both. Mostly whoever has snacks"],
  happy: ["Life is good. Don't tell the other pets I said that", "I love you both equally. {me} slightly more. Don't tell {them}", "Best humans. Ten out of ten. Would adopt again", "I did a little spin when you weren't looking"],
  night: ["Is it bedtime? It feels like bedtime", "Shh. The night is for dreaming and snacks", "I'm up late and it's all your fault"],
  sulk: ["I'm not mad. I'm just... disappointed in everyone", "Don't look at me. I'm having a moment", "I've decided to forgive you. Later"],
};
export function petLine(p: Pet, partnerName: string, meName: string): string {
  const h = new Date().getHours(), pick = (a: string[]) => a[Math.floor(Math.random() * a.length)];
  const pool = p.mood === "sulking" ? LINES.sulk : p.hunger < 25 ? LINES.hungry : p.thirst < 25 ? LINES.thirsty : p.love < 30 ? LINES.lonely : h >= 23 || h < 5 ? LINES.night : LINES.happy;
  return pick(pool).replace(/\{me\}/g, meName).replace(/\{them\}/g, partnerName);
}

export function PetsPage({ onBack }: { onBack: () => void }) {
  const { sync: s } = useStore();
  const [data, setData] = useState<Cosmos | null>(null);
  const [sel, setSel] = useState(0), [adopt, setAdopt] = useState(false), [shop, setShop] = useState(false), [busy, setBusy] = useState(false);
  const [reaction, setReaction] = useState<Reaction>(null), [line, setLine] = useState("");
  const [muted, setMuted] = useState(petsMuted());
  const lineTimer = useRef(0);
  const load = () => get<Cosmos>(cosmosUrl("/cosmos")).then(setData).catch(fail);
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, []);
  const pets = data?.cosmos.pets ?? [], pet = pets[Math.min(sel, pets.length - 1)];
  const meName = s!.me.displayName, themName = partner()?.displayName ?? "your partner";
  useEffect(() => { if (!pet) return; const say = () => setLine(petLine(pet, themName, meName)); const first = setTimeout(say, 1500); lineTimer.current = window.setInterval(say, 16000); return () => { clearTimeout(first); clearInterval(lineTimer.current); }; }, [pet?.id]);

  async function act(kind: "feed" | "water" | "cuddle" | "pat") {
    if (!pet || busy) return;
    setBusy(true);
    try {
      const r = await post<Cosmos>(cosmosUrl(`/cosmos/pets/${kind}`), { petId: pet.id });
      setData(r); setReaction({ kind, id: Date.now() });
      if (kind === "cuddle" || kind === "pat") refresh();
    } catch (e) { setReaction({ kind: "nope", id: Date.now() }); fail(e); } finally { setBusy(false); }
  }
  if (!data) return <Full title="Our pets" onBack={onBack}><Spinner /></Full>;
  const night = new Date().getHours() >= 22 || new Date().getHours() < 6;
  const now = Date.now();
  const wait = (t: number) => { const m = Math.ceil((t - now) / 60000); return m > 60 ? `${Math.ceil(m / 60)} h` : `${m} min`; };
  const stageName = pet ? STAGE[pet.species]?.[pet.stage] ?? cap(pet.species) : "";
  return (
    <Full title="Our pets" onBack={onBack} right={<><span class="pill" style="font-size:14px">🪙 {data.cosmos.coins}</span><button class="back" onClick={() => { setPetsMuted(!muted); setMuted(!muted); }} aria-label="Sound">{muted ? "🔇" : "🔊"}</button></>}>
      {pets.length > 1 && <Segmented value={String(sel)} options={pets.map((p, i) => [String(i), p.name])} onChange={(v) => setSel(Number(v))} />}
      {!pet ? (
        <div class="card center"><h3>No pets yet</h3><p class="sub">Your first one is free.</p><button class="btn" onClick={() => setAdopt(true)}>Adopt a pet</button></div>
      ) : (
        <>
          <div class="card" style="padding:0;overflow:hidden;position:relative;background:linear-gradient(#2b1d5e,#46306f 62%,#6d4a78 62%,#4a3560)">
            {line && <div style="position:absolute;top:12px;left:14px;right:14px;z-index:2;background:#fffdf8;color:#2c1b20;border-radius:16px;padding:10px 14px;font-size:14.5px;box-shadow:0 4px 14px #0005;animation:pop .25s var(--ease)">{line}</div>}
            <div style="height:300px;margin-top:20px"><PetCanvas look={{ ...petLook(pet.species, pet.breed, pet.coat), grow: pet.growth }} mood={pet.mood} reaction={reaction} night={night} petId={pet.id} seed={Math.abs(pet.id.split("").reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7))} onTap={() => setLine(petLine(pet, themName, meName))} /></div>
          </div>
          <div class="row between"><div><h2 style="font-size:26px">{pet.name}</h2><div class="sub">{cap(pet.breed)} · {stageName}</div></div><button class="btn ghost sm" onClick={() => setAdopt(true)} hidden={pets.length >= data.maxPets}>Adopt another</button></div>
          <div class="card" style="display:grid;gap:12px">
            <Need label="Hunger" v={pet.hunger} color="#f6a96b" /><Need label="Thirst" v={pet.thirst} color="#6bb6f6" /><Need label="Love" v={pet.love} color="#ff7aa5" />
          </div>
          <div class="grid2">
            <button class="btn" disabled={busy} onClick={() => act("feed")}>Treat · 1 🪙</button>
            <button class="btn" disabled={busy} onClick={() => act("water")}>Water · 1 🪙</button>
            <button class="btn ghost" disabled={busy || pet.cuddleReadyAt > now} onClick={() => act("cuddle")}>{pet.cuddleReadyAt > now ? `Cuddle in ${wait(pet.cuddleReadyAt)}` : "Cuddle · free"}</button>
            <button class="btn ghost" disabled={busy || pet.patReadyAt > now} onClick={() => act("pat")}>{pet.patReadyAt > now ? `Pat in ${wait(pet.patReadyAt)}` : "Pat · free"}</button>
          </div>
          <button class="card row between tap" style="width:100%;text-align:left" onClick={() => setShop(true)}><div><h3 style="font-size:19px">Home &amp; shop</h3><div class="sub">Feeder, fountain, toys and a cosy bed so they look after themselves</div></div><Icon name="chev" /></button>
          <Growth pet={pet} /><Bonds pet={pet} />
          {pet.moments && pet.moments.length > 0 && <div class="card"><h3 style="font-size:19px;margin-bottom:8px">Moments</h3>{pet.moments.slice(0, 8).map((m) => <div class="row" style="margin:6px 0"><span class="grow sub">{m.text}</span><span class="small">{new Date(m.at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span></div>)}</div>}
          <PetSettings pet={pet} onDone={(r) => { setData(r); if (sel > 0) setSel(0); }} />
        </>
      )}
      {adopt && <AdoptSheet data={data} onClose={() => setAdopt(false)} onDone={(r) => { setData(r); setAdopt(false); setSel(r.cosmos.pets.length - 1); }} />}
      {shop && <ShopSheet data={data} onClose={() => setShop(false)} onChange={setData} />}
    </Full>
  );
}

const Need = ({ label, v, color }: { label: string; v: number; color: string }) => (
  <div><div class="row between small" style="margin-bottom:4px"><span>{label}</span><span>{Math.round(v)}</span></div>
    <div style="height:10px;border-radius:5px;background:rgba(255,255,255,.08);overflow:hidden"><div style={`height:100%;width:${Math.max(0, Math.min(100, v))}%;background:${color};border-radius:5px;transition:width .6s var(--ease)`} /></div></div>
);

function Growth({ pet }: { pet: Pet }) {
  const age = Math.floor((Date.now() - pet.born) / 86400000);
  return (
    <div class="card"><div class="row between"><h3 style="font-size:19px">{STAGE[pet.species]?.[pet.stage]}</h3><span class="sub">{ageText(age)} old</span></div>
      <div style="height:10px;border-radius:5px;background:rgba(255,255,255,.08);margin:10px 0 6px;overflow:hidden"><div style={`height:100%;width:${pet.growth * 100}%;background:#9ad7a8;border-radius:5px`} /></div>
      <div class="small">{pet.next ? `Next stage: ${Math.max(0, pet.next.xp - pet.xp)} more growth points, and ${Math.max(0, pet.next.days - age)} more days` : "Fully grown"}</div></div>
  );
}
function Bonds({ pet }: { pet: Pet }) {
  const ids = [meId(), partner()?.id ?? ""];
  return (
    <div class="card" style="display:grid;gap:14px"><h3 style="font-size:19px">Bonds</h3>
      {ids.map((id) => { const b = pet.bond[id] ?? 30, l = bondLevel(b); return (
        <div><div class="row between"><b>{nameOf(id)}</b><span class="sub">{BOND[l][1]}</span></div>
          <div style="height:8px;border-radius:4px;background:rgba(255,255,255,.08);margin:6px 0 4px;overflow:hidden"><div style={`height:100%;width:${bondProgress(b) * 100}%;background:#ff9bbd;border-radius:4px`} /></div>
          <div class="small">{PERKS[l]}</div></div>); })}
    </div>
  );
}

function PetSettings({ pet, onDone }: { pet: Pet; onDone: (r: Cosmos) => void }) {
  const [open, setOpen] = useState(false), [name, setName] = useState(pet.name);
  async function rename() { try { onDone(await post(cosmosUrl("/cosmos/pets/rename"), { petId: pet.id, name: name.trim() })); setOpen(false); } catch (e) { fail(e); } }
  async function release() { if (!confirm(`Say goodbye to ${pet.name}? Released pets are not refunded.`)) return; try { onDone(await post(cosmosUrl("/cosmos/pets/release"), { petId: pet.id })); setOpen(false); } catch (e) { fail(e); } }
  return (
    <>
      <button class="btn ghost block" onClick={() => setOpen(true)}>Rename or release</button>
      {open && <Sheet onClose={() => setOpen(false)}><h2>{pet.name}</h2>
        <Field label="Name"><input type="text" maxLength={24} value={name} onInput={(e) => setName((e.target as HTMLInputElement).value)} /></Field>
        <button class="btn block" disabled={!name.trim()} onClick={rename}>Save name</button>
        <button class="btn danger block" onClick={release}>Release {pet.name}</button></Sheet>}
    </>
  );
}

function AdoptSheet({ data, onClose, onDone }: { data: Cosmos; onClose: () => void; onDone: (r: Cosmos) => void }) {
  const species = Object.keys(data.species);
  const [sp, setSp] = useState(species[0]), [breed, setBreed] = useState(data.species[species[0]][0]), [coat, setCoat] = useState(0), [name, setName] = useState(""), [busy, setBusy] = useState(false);
  const cost = data.adoptCost ?? 0;
  async function go() { setBusy(true); try { onDone(await post(cosmosUrl("/cosmos/pets/adopt"), { species: sp, breed, coat, name: name.trim() })); toast("Welcome home"); } catch (e) { fail(e); setBusy(false); } }
  return (
    <Sheet onClose={onClose}>
      <h2>Adopt a pet</h2>
      <div class="row wrap" style="gap:6px">{species.map((x) => <button class={"chip" + (sp === x ? " on" : "")} onClick={() => { setSp(x); setBreed(data.species[x][0]); setCoat(0); }}>{SPECIES_LABEL[x]}</button>)}</div>
      <div class="grid4" style="grid-template-columns:repeat(3,1fr)">{data.species[sp].map((b) => (
        <button class={"pick" + (breed === b ? " on" : "")} onClick={() => { setBreed(b); setCoat(0); }}><div style="width:84px;height:84px"><PetPortrait look={petLook(sp, b, 0)} /></div>{cap(b)}</button>))}</div>
      <div class="row" style="justify-content:center;gap:10px">{petCoats(sp, breed).map((_, i) => <button class={"pick" + (coat === i ? " on" : "")} style="padding:6px" onClick={() => setCoat(i)}><div style="width:64px;height:64px"><PetPortrait look={petLook(sp, breed, i)} /></div></button>)}</div>
      <Field label="Name"><input type="text" maxLength={24} value={name} onInput={(e) => setName((e.target as HTMLInputElement).value)} /></Field>
      <button class="btn block" disabled={busy || !name.trim()} onClick={go}>{cost ? `Adopt for ${cost} 🪙` : "Adopt for free"}</button>
    </Sheet>
  );
}

const ICON: Record<string, string> = { feeder: "🥣", fountain: "⛲", toys: "🧸", bed: "🛏️" };
function ShopSheet({ data, onClose, onChange }: { data: Cosmos; onClose: () => void; onChange: (r: Cosmos) => void }) {
  const [busy, setBusy] = useState(false);
  async function call(path: string, body: any) { setBusy(true); try { onChange(await post(cosmosUrl(path), body)); } catch (e) { fail(e); } finally { setBusy(false); } }
  return (
    <Sheet onClose={onClose}>
      <div class="row between"><h2>Home &amp; shop</h2><span class="pill" style="font-size:14px">🪙 {data.cosmos.coins}</span></div>
      <p class="sub" style="margin:0">Things you buy for the pets' home keep them fed, watered and happy by themselves. Refills last a week.</p>
      {data.shop.map((it) => (
        <div class="card">
          <div class="row"><span class="emoji" style="font-size:30px">{ICON[it.id]}</span><div class="grow"><b>{it.name}</b>
            <div class="small">{it.owned ? (it.daysLeft != null ? `${it.daysLeft < 1 ? "Under a day" : `${Math.floor(it.daysLeft)} days`} of stock left` : "In their home") : `${it.price} 🪙`}</div></div>
            {!it.owned && <button class="btn sm" disabled={busy} onClick={() => call("/cosmos/shop/buy", { item: it.id })}>Buy</button>}
            {it.owned && it.need && (it.refill ?? 0) > 0 && <button class="btn sm" disabled={busy} onClick={() => call("/cosmos/shop/refill", { item: it.id })}>Refill · {it.refill} 🪙</button>}</div>
          {it.owned && <div class="row wrap" style="gap:6px;margin-top:10px">{it.styles.map((st) => (
            <button class={"chip" + (it.style === st.id ? " on" : "")} disabled={busy} onClick={() => it.style !== st.id && call("/cosmos/shop/style", { item: it.id, style: st.id })}>{st.name}{!st.owned ? ` · ${st.price} 🪙` : ""}</button>))}</div>}
        </div>
      ))}
    </Sheet>
  );
}
