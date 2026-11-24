// The couple's cosmos: a stardust wallet, everyone's pet storages, up to three pets and a galaxy seed.
// Pure and deterministic given its inputs, so it can be unit-tested. See docs/superpowers/specs/2026-11-07-pets-and-galaxy-design.md.

export type Kind = "mood" | "note" | "pic" | "round" | "trip";
export interface Event { kind: Kind; user: string; at: number }

export interface Store { food: number; drink: number; love: number }
export interface Pet {
  id: string; species: string; breed: string; coat: number; name: string; born: number;
  hunger: number; thirst: number; love: number;
  bond: Record<string, number>;
  /** Growth points: care makes a pet grow up (with age). Missing on pets adopted before 2.3.0 until their first tick. */
  xp?: number;
  /** Per person: how often they've cared, their care streak and what they did last. */
  care?: Record<string, Care>;
  /** Per person: the day the pet last brought them a gift (soulmates only). */
  gifts?: Record<string, string>;
  /** The day both of you last cared for it (a together bonus, once a day). */
  together?: string;
  /** This pet's own small history: growing up, bonds deepening. Newest first, at most 24. */
  moments?: Moment[];
  lastTick: number;
  pats: Record<string, number>;      // user -> when they last gave a free pat
  /** user -> when they last cuddled it (cuddles are free, once an hour, since 2.4.0). */
  cuddles?: Record<string, number>;
}
/** A home item that runs on stock (need points it can still give), in a style. */
export interface Stocked { stock: number; style: string }
/** The pets' home (since 2.4.0): things that look after them, shared by every pet. */
export interface Home { feeder?: Stocked; fountain?: Stocked; toys?: Stocked; bed?: { style: string } }
export type Item = "feeder" | "fountain" | "toys" | "bed";
type Need = "hunger" | "thirst" | "love";
export interface Entry { at: number; kind: string; text: string }
export interface Care { feed: number; water: number; cuddle: number; pat: number; day: string; streak: number; last: string[] }
/** A moment in a pet's life. [user] is set when it's about one of you (the app shows the name). */
export interface Moment { at: number; kind: string; text: string; user?: string }

/** Bond levels: [from, name]. */
export const BOND_LEVELS: [number, string][] = [[0, "Stranger"], [15, "Acquaintance"], [30, "Friend"], [50, "Close friend"], [70, "Best friend"], [90, "Soulmate"]];
export const bondLevel = (b: number) => { let i = 0; BOND_LEVELS.forEach(([from], k) => { if (b >= from) i = k; }); return i; };
/** Growth stages: [name, growth points needed, days of age needed]. */
export const STAGES: [string, number, number][] = [["baby", 0, 0], ["young", 300, 60], ["adult", 2000, 365]];
/**
 * Growing up on a real-world clock (since 2.3.1): [stage, growth points, days of age]. A kitten is a cat at about
 * a year, a puppy a dog at about 18 months, a hamster grown at about 3 months. Care has to keep pace too: the
 * points are roughly a few cares a day over that time.
 */
export const SPECIES_STAGES: Record<string, [string, number, number][]> = {
  cat: [["baby", 0, 0], ["young", 300, 60], ["adult", 2000, 365]],
  dog: [["baby", 0, 0], ["young", 300, 60], ["adult", 2600, 540]],
  hamster: [["baby", 0, 0], ["young", 120, 21], ["adult", 500, 90]],
  rabbit: [["baby", 0, 0], ["young", 300, 60], ["adult", 1300, 240]],
  parrot: [["baby", 0, 0], ["young", 180, 30], ["adult", 1500, 270]],
};
export const stagesFor = (species: string) => SPECIES_STAGES[species] ?? STAGES;

export interface Cosmos {
  v: 1;
  members: string[];
  tz: number;
  stardust: number;         // the wallet
  lifetime: number;         // everything ever earned: grows the galaxy
  comets: number;           // the re-roll item
  seed: number;             // the galaxy
  candidates: number[];     // re-roll choices waiting to be picked
  scannedAt: number;        // events up to here are counted
  day: string;              // the day the daily caps below belong to
  counts: Record<string, number>;   // "user:kind" -> how many counted today
  conjDay: string;          // the last day you both shared a mood (bonus given)
  streak: number;           // days in a row you both shared
  milestones: string[];
  /** Retired in 2.4.0 (turned into coins); kept so old documents still parse. */
  stores: Record<string, Store>;
  pets: Pet[];
  log: Entry[];
  /** Pet coins (since 2.4.0): one wallet for the two of you, for everything pet related. Stardust is only for the galaxy. */
  coins?: number;
  home?: Home;
  /** Styles you own, as "item:style". */
  styles?: string[];
  /** 1 once the 2.4.0 economy migration ran (storages to coins, adoption stardust refunded). */
  econ?: number;
  /** Days together already turned into stardust. Missing until the first catch-up. */
  daysPaid?: number;
}

export const SPECIES: Record<string, string[]> = {
  cat: ["persian", "scottish", "british", "siamese", "ginger", "tuxedo"],
  dog: ["golden", "shiba", "corgi", "pomeranian", "husky"],
  hamster: ["syrian", "winterwhite", "panda", "robo"],
  rabbit: ["hollandlop", "dwarf", "lionhead", "rex"],
  parrot: ["budgie", "cockatiel", "lovebird", "conure"],
};
/** What adopting cost in stardust before 2.4.0: refunded once by migrateEcon. */
export const ADOPT_COST = [0, 200, 500];
/** Adopting costs coins since 2.4.0: free, then 300, then 800. */
export const ADOPT_COINS = [0, 300, 800];
export const CUDDLE_EVERY = 60 * 60_000;
export const MAX_PETS = 3;
export const PAT_EVERY = 30 * 60_000;
const DAILY_CAP: Record<Kind, number> = { mood: 3, note: 5, pic: 6, round: 30, trip: 3 };
const STAR: Record<Kind, number> = { mood: 3, note: 5, pic: 2, round: 2, trip: 15 };
/** Coins per counted activity (a tracked date pays each of you, so twice). */
export const COIN: Record<Kind, number> = { mood: 5, note: 8, pic: 3, round: 3, trip: 25 };

/** Needs fall this much per hour (per pet, before the more-pets multiplier). */
export const RATE: Record<Need, number> = { hunger: 4.2, thirst: 5, love: 2.8 };
/**
 * Home items: price, the need they look after, the level they hold it at, and the refill price per pet per day.
 * Toys only hold love at 60: content, but the rest of a pet's happiness comes from you. The bed is a one-time
 * buy that makes love fall 25% slower.
 */
export const ITEMS: Record<Item, { price: number; need?: Need; level?: number; perDay?: number; name: string }> = {
  feeder: { price: 120, need: "hunger", level: 80, perDay: 4, name: "Auto feeder" },
  fountain: { price: 100, need: "thirst", level: 80, perDay: 3, name: "Water fountain" },
  toys: { price: 80, need: "love", level: 60, perDay: 2, name: "Toys" },
  bed: { price: 150, name: "Cozy bed" },
};
/** Looks for each item: [id, name, coins]. The first is what you get with the item. */
export const STYLES: Record<Item, [string, string, number][]> = {
  feeder: [["classic", "Classic", 0], ["ceramic", "Ceramic", 60], ["copper", "Copper", 100], ["starry", "Starry", 140]],
  fountain: [["classic", "Classic", 0], ["glass", "Glass", 60], ["lotus", "Lotus", 100], ["moonlit", "Moonlit", 140]],
  toys: [["classic", "Classic", 0], ["pastel", "Pastel", 60], ["rainbow", "Rainbow", 100]],
  bed: [["classic", "Classic", 0], ["velvet", "Velvet", 80], ["cloud", "Cloud", 120]],
};
export const REFILL_DAYS = 7;

/** Milestones: [id, what it counts, threshold, stardust, comets]. */
export const MILESTONES: [string, string, number, number, number][] = [
  ["days30", "days", 30, 60, 0], ["days100", "days", 100, 120, 1], ["days200", "days", 200, 150, 0], ["days365", "days", 365, 300, 1],
  ["days500", "days", 500, 200, 1], ["days730", "days", 730, 300, 1], ["days1000", "days", 1000, 300, 1],
  ["moods10", "moods", 10, 40, 0], ["moods100", "moods", 100, 120, 1], ["moods500", "moods", 500, 250, 1],
  ["notes10", "notes", 10, 60, 0], ["notes50", "notes", 50, 150, 1],
  ["dates1", "trips", 1, 40, 0], ["dates5", "trips", 5, 120, 1], ["dates20", "trips", 20, 250, 1],
  ["rounds25", "rounds", 25, 40, 0], ["rounds100", "rounds", 100, 120, 1], ["rounds500", "rounds", 500, 250, 1],
];

export class CosmosError extends Error { constructor(public status: number, msg: string) { super(msg); } }

export const dayOf = (ms: number, tz: number) => new Date(ms + tz * 60_000).toISOString().slice(0, 10);
const clamp = (v: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
const r1 = (v: number) => Math.round(v * 10) / 10;
const randSeed = (rand: () => number) => Math.floor(rand() * 2_147_483_000) + 1;

function log(c: Cosmos, at: number, kind: string, text: string) {
  c.log.unshift({ at, kind, text });
  if (c.log.length > 60) c.log.length = 60;
}

export function newCosmos(members: string[], now: number, tz: number, carry: number, rand: () => number): Cosmos {
  const [a, b] = [...members].sort();
  const c: Cosmos = {
    v: 1, members: [a, b], tz, stardust: carry, lifetime: carry + 300, comets: 1, seed: randSeed(rand), candidates: [],
    scannedAt: now, day: dayOf(now, tz), counts: {}, conjDay: "", streak: 0, milestones: [],
    stores: {}, pets: [], log: [],
  };
  log(c, now, "born", "A galaxy began to spin");
  migrateEcon(c, now);
  return c;
}

const petMult = (c: Cosmos) => 1 + .35 * Math.max(0, c.pets.length - 1);
/** Need points an item gives in a day for all your pets now. */
const perDayPoints = (c: Cosmos, item: Item) => { const n = ITEMS[item].need; return n ? RATE[n] * 24 * petMult(c) * Math.max(1, c.pets.length) : 0; };
/** A full item: a week for the pets you have now. */
export const capacity = (c: Cosmos, item: Item) => r1(perDayPoints(c, item) * REFILL_DAYS);
export const daysLeft = (c: Cosmos, item: Item) => { const it = c.home?.[item] as Stocked | undefined; const d = perDayPoints(c, item); return it && d > 0 ? Math.round(it.stock / d * 10) / 10 : 0; };
/** Coins to fill [item] back up: its price per pet per day, for what's missing. */
export function refillPrice(c: Cosmos, item: Item): number {
  const def = ITEMS[item]; const it = c.home?.[item] as Stocked | undefined;
  if (!def.need || !it) return 0;
  const missing = Math.max(0, capacity(c, item) - it.stock);
  return Math.ceil(def.perDay! * missing / (RATE[def.need] * 24));
}

/**
 * The 2.4.0 economy, once per couple: every food, drink and love item left in either storage becomes 3 coins,
 * plus 100 to start; a free feeder and fountain, filled for 3 days; and the stardust spent adopting the pets
 * you have comes back to the galaxy.
 */
export function migrateEcon(c: Cosmos, now: number) {
  if (c.econ) return;
  c.econ = 1;
  let items = 0;
  for (const st of Object.values(c.stores ?? {})) items += (st.food ?? 0) + (st.drink ?? 0) + (st.love ?? 0);
  const coins = items * 3 + 100;
  c.coins = (c.coins ?? 0) + coins;
  c.stores = {};
  c.home = c.home ?? {};
  c.styles = c.styles ?? [];
  for (const item of ["feeder", "fountain"] as Item[]) {
    c.home[item] = { stock: r1(perDayPoints(c, item) * 3), style: "classic" };
    if (!c.styles.includes(`${item}:classic`)) c.styles.push(`${item}:classic`);
  }
  const refund = c.pets.reduce((a, _, i) => a + (ADOPT_COST[i] ?? 0), 0);
  if (refund > 0) { c.stardust += refund; log(c, now, "refund", `The ${refund} stardust you spent on pets came back to your galaxy`); }
  log(c, now, "home", `Your pets got a feeder and a water fountain, and you have ${coins} coins to spend on them`);
  settle(c);
}

/**
 * Days together grow the galaxy: the first time, 1 stardust for every day so far (at most 1000), then every
 * new day 2 plus 1 for each full year together (at most 7).
 */
export function applyDays(c: Cosmos, days: number, now: number) {
  if (!(days > 0)) return;
  if (c.daysPaid === undefined) {
    const n = Math.min(days, 1000);
    earn(c, n); c.daysPaid = days;
    log(c, now, "days", `${days} days together turned into ${n} stardust`);
    return;
  }
  if (days < c.daysPaid) { c.daysPaid = days; return; }   // the anniversary moved
  let got = 0;
  for (let d = c.daysPaid + 1; d <= days && d <= c.daysPaid + 400; d++) got += 2 + Math.min(5, Math.floor(d / 365));
  if (got) earn(c, got);
  c.daysPaid = days;
}

const earn = (c: Cosmos, n: number) => { c.stardust += n; c.lifetime += n; };

/** Counts new events (in time order), within each person's daily caps. */
export function applyEvents(c: Cosmos, events: Event[]) {
  const sorted = [...events].sort((x, y) => x.at - y.at);
  for (const e of sorted) {
    if (e.at <= c.scannedAt || !c.members.includes(e.user)) continue;
    const d = dayOf(e.at, c.tz);
    if (d !== c.day) { c.day = d; c.counts = {}; }
    const k = `${e.user}:${e.kind}`;
    const n = c.counts[k] ?? 0;
    if (n < DAILY_CAP[e.kind]) {
      c.counts[k] = n + 1;
      earn(c, STAR[e.kind]);
      c.coins = (c.coins ?? 0) + COIN[e.kind] * (e.kind === "trip" ? 2 : 1);
    }
    // both shared a mood today: a bonus, and a streak toward a comet
    if (e.kind === "mood" && c.conjDay !== d && c.members.every((m) => (c.counts[`${m}:mood`] ?? 0) > 0)) {
      const yesterday = new Date(Date.parse(d + "T00:00:00Z") - 86_400_000).toISOString().slice(0, 10);
      c.streak = c.conjDay === yesterday ? c.streak + 1 : 1;
      c.conjDay = d;
      earn(c, 5);
      if (c.streak % 7 === 0) { c.comets++; log(c, e.at, "comet", `${c.streak} days in a row you both shared. A comet for you`); }
    }
    c.scannedAt = Math.max(c.scannedAt, e.at);
  }
}

/** Unlocks every milestone the totals have reached that wasn't unlocked yet. */
export function applyMilestones(c: Cosmos, totals: Record<string, number>, at: number) {
  for (const [id, what, n, stars, comets] of MILESTONES) {
    if (c.milestones.includes(id) || (totals[what] ?? 0) < n) continue;
    c.milestones.push(id);
    earn(c, stars); c.comets += comets;
    log(c, at, "milestone", `Milestone: ${n} ${what === "days" ? "days together" : what === "trips" ? (n === 1 ? "tracked date" : "tracked dates") : what === "rounds" ? "game rounds" : what}. +${stars} stardust${comets ? " and a comet" : ""}`);
  }
}

/**
 * A need falls by [drop]; the home item for it gives back whatever brings it up to the item's level, as far as
 * its stock goes. Worked out before clamping at 0, so a long gap spends the stock the whole gap would have.
 */
function fallWith(c: Cosmos, p: Pet, need: Need, drop: number, item: Item) {
  let v = p[need] - drop;
  const it = c.home?.[item] as Stocked | undefined; const level = ITEMS[item].level!;
  if (it && it.stock > 0 && v < level) {
    const add = Math.min(level - v, it.stock);
    v += add; it.stock = r1(Math.max(0, it.stock - add));
  }
  p[need] = r1(clamp(v));
}
/** Right after something is added or filled: the pets get what it gives at once. */
function settle(c: Cosmos) {
  for (const p of c.pets) { fallWith(c, p, "hunger", 0, "feeder"); fallWith(c, p, "thirst", 0, "fountain"); fallWith(c, p, "love", 0, "toys"); }
}

/**
 * Needs fall with time; every extra pet makes them all fall faster. The home's feeder, fountain and toys hold
 * their need at their level while they have stock (the bed slows love). Deep bonds fade slower.
 */
export function tickPets(c: Cosmos, now: number) {
  const mult = petMult(c);
  const fall = (p: Pet, need: Need, drop: number, item: Item) => fallWith(c, p, need, drop, item);
  for (const p of c.pets) {
    // pets from before growing existed: give them the growth their age would have earned
    if (p.xp === undefined) p.xp = Math.floor(Math.max(0, now - p.born) / 86_400_000) * 30;
    const h = Math.max(0, now - p.lastTick) / 3_600_000;
    if (h <= 0) continue;
    fall(p, "hunger", RATE.hunger * h * mult, "feeder");
    fall(p, "thirst", RATE.thirst * h * mult, "fountain");
    fall(p, "love", RATE.love * h * mult * (c.home?.bed ? .75 : 1), "toys");
    const sulking = (p.hunger + p.thirst + p.love) / 3 < 15;
    for (const m of c.members) {
      const b = p.bond[m] ?? 30;
      // trust is hard to lose: the deeper the bond, the slower it fades (sulking still costs)
      const fade = sulking ? .25 : Math.max(.012, .05 - bondLevel(b) * .007);
      p.bond[m] = r1(clamp(b - h * fade));
    }
    p.lastTick = now;
    checkGrowth(p, now);
  }
}

/** The stage this pet is at (0 baby, 1 young, 2 adult): growth points and age both have to be there. */
export function stageOf(p: Pet, now: number): number {
  const days = Math.max(0, now - p.born) / 86_400_000;
  let st = 0;
  stagesFor(p.species).forEach(([, xp, d], k) => { if ((p.xp ?? 0) >= xp && days >= d) st = k; });
  return st;
}

/** 0..1 across the whole life: 0 a newborn, 1 grown up. Smooth, so the art can grow gradually. */
export function growth(p: Pet, now: number): number {
  const st = stageOf(p, now);
  if (st >= 2) return 1;
  const S = stagesFor(p.species);
  const [, x0, d0] = S[st]; const [, x1, d1] = S[st + 1];
  const days = Math.max(0, now - p.born) / 86_400_000;
  const fx = Math.min(1, Math.max(0, ((p.xp ?? 0) - x0) / (x1 - x0)));
  // growth on screen follows age smoothly, held back only when care hasn't kept pace
  const fd = Math.min(1, Math.max(0, (days - d0) / (d1 - d0)));
  return (st + Math.min(fx, fd)) / 2;
}

/** What the next stage needs, as totals: growth points and age in days. Null when grown. */
export function nextStage(p: Pet, now: number): { xp: number; days: number } | null {
  const st = stageOf(p, now);
  const S = stagesFor(p.species);
  return st >= 2 ? null : { xp: S[st + 1][1], days: S[st + 1][2] };
}

function moment(p: Pet, at: number, kind: string, text: string, user?: string) {
  p.moments = [{ at, kind, text, ...(user ? { user } : {}) }, ...(p.moments ?? [])].slice(0, 24);
}

function checkGrowth(p: Pet, now: number) {
  const st = stageOf(p, now);
  const seen = (p.moments ?? []).filter((m) => m.kind === "grow").length;
  if (st > seen) moment(p, now, "grow", st === 1 ? `${p.name} is growing up` : `${p.name} is all grown up`);
}

export const mood = (p: Pet) => {
  const avg = (p.hunger + p.thirst + p.love) / 3;
  return avg >= 70 ? "happy" : avg >= 40 ? "okay" : avg >= 15 ? "grumpy" : "sulking";
};

// ------------------------------------------------------------------ actions
function pet(c: Cosmos, id: string): Pet {
  const p = c.pets.find((x) => x.id === id);
  if (!p) throw new CosmosError(404, "No such pet");
  return p;
}

export function adopt(c: Cosmos, species: string, breed: string, name: string, id: string, now: number, coat = 0) {
  if (!SPECIES[species]?.includes(breed)) throw new CosmosError(400, "Unknown pet");
  if (c.pets.length >= MAX_PETS) throw new CosmosError(409, "Three pets is the most you can look after");
  pay(c, ADOPT_COINS[c.pets.length], "Adopting another pet");
  c.pets.push({ id, species, breed, coat: Math.max(0, Math.min(2, Math.floor(coat) || 0)), name, born: now, hunger: 80, thirst: 80, love: 70, bond: Object.fromEntries(c.members.map((m) => [m, 15])), lastTick: now, pats: {}, xp: 0, care: {}, gifts: {}, moments: [{ at: now, kind: "adopt", text: `${name} came home` }] });
  log(c, now, "adopt", `${name} came home`);
}

/** Spends coins, or says how many more are needed. */
function pay(c: Cosmos, n: number, what: string) {
  if (n <= 0) return;
  const have = c.coins ?? 0;
  if (have < n) throw new CosmosError(409, `${what} takes ${n} coins and you have ${have}. Share a mood, write a note or play a game to earn more`);
  c.coins = have - n;
}

type CareKind = "feed" | "water" | "cuddle" | "pat";
const CARE_BOND: Record<CareKind, number> = { feed: 3, water: 2, cuddle: 5, pat: 1 };
const CARE_XP: Record<CareKind, number> = { feed: 6, water: 5, cuddle: 8, pat: 3 };

/**
 * Care from [user]: bond grows more with a care streak (days in a row) and with variety (not the same thing
 * three times running), and less as it gets deep (each level is harder). Growth points too, and a bonus the
 * first time in a day that both of you have cared. Crossing a bond level is a moment in the pet's life.
 */
function cared(c: Cosmos, p: Pet, user: string, kind: CareKind, now: number) {
  const day = dayOf(now, c.tz);
  p.care = p.care ?? {};
  const cr = p.care[user] ?? { feed: 0, water: 0, cuddle: 0, pat: 0, day: "", streak: 0, last: [] };
  if (cr.day !== day) {
    const yesterday = new Date(Date.parse(day + "T00:00:00Z") - 86_400_000).toISOString().slice(0, 10);
    cr.streak = cr.day === yesterday ? cr.streak + 1 : 1;
    cr.day = day;
  }
  cr[kind] += 1;
  const variety = !(cr.last.length >= 2 && cr.last.every((k) => k === kind));
  cr.last = [kind, ...cr.last].slice(0, 2);
  p.care[user] = cr;

  const before = p.bond[user] ?? 15;
  const gain = CARE_BOND[kind] * (1 + .08 * Math.min(cr.streak - 1, 6)) * (variety ? 1.25 : .8) * (1 - before / 160);
  p.bond[user] = r1(clamp(before + gain));
  const lb = bondLevel(before), la = bondLevel(p.bond[user]);
  if (la > lb) moment(p, now, "bond", `${BOND_LEVELS[la][1]}`, user);

  p.xp = (p.xp ?? 0) + CARE_XP[kind];
  // both of you cared today: a together bonus
  if (p.together !== day && c.members.every((m) => p.care?.[m]?.day === day)) {
    p.together = day; p.xp += 10;
    moment(p, now, "together", "You both looked after it today");
  }
  checkGrowth(p, now);
}

/** Close friends and closer get more out of each bit of care. */
const boost = (p: Pet, user: string) => bondLevel(p.bond[user] ?? 15) >= 3 ? 1.2 : 1;

/** A treat or fresh water by hand: 1 coin. */
export function feed(c: Cosmos, user: string, id: string, now = Date.now()) { const p = pet(c, id); pay(c, 1, "A treat"); p.hunger = r1(clamp(p.hunger + 22 * boost(p, user))); cared(c, p, user, "feed", now); }
export function water(c: Cosmos, user: string, id: string, now = Date.now()) { const p = pet(c, id); pay(c, 1, "Fresh water"); p.thirst = r1(clamp(p.thirst + 25 * boost(p, user))); cared(c, p, user, "water", now); }
/** A cuddle is free, once an hour each. */
export function cuddle(c: Cosmos, user: string, id: string, now = Date.now()) {
  const p = pet(c, id);
  p.cuddles = p.cuddles ?? {};
  if (now - (p.cuddles[user] ?? 0) < CUDDLE_EVERY) throw new CosmosError(409, `${p.name} just had a cuddle. Try again in a little while`);
  p.cuddles[user] = now;
  p.love = r1(clamp(p.love + 18 * boost(p, user))); cared(c, p, user, "cuddle", now);
}
export const cuddleReadyAt = (p: Pet, user: string) => (p.cuddles?.[user] ?? 0) + CUDDLE_EVERY;

// ------------------------------------------------------------------ the shop
function item(x: string): Item { if (!(x in ITEMS)) throw new CosmosError(400, "No such thing in the shop"); return x as Item; }

/** Buys a home item. Feeder, fountain and toys come full. */
export function buy(c: Cosmos, what: string, now: number) {
  const it = item(what); const def = ITEMS[it];
  c.home = c.home ?? {}; c.styles = c.styles ?? [];
  if (c.home[it]) throw new CosmosError(409, `You already have the ${def.name.toLowerCase()}`);
  pay(c, def.price, `The ${def.name.toLowerCase()}`);
  if (it === "bed") c.home.bed = { style: "classic" };
  else c.home[it] = { stock: capacity(c, it), style: "classic" };
  if (!c.styles.includes(`${it}:classic`)) c.styles.push(`${it}:classic`);
  log(c, now, "home", `New for the pets: ${def.name.toLowerCase()}`);
  settle(c);
}

/** Fills an item back up to a week for the pets you have now. */
export function refill(c: Cosmos, what: string) {
  const it = item(what); const h = c.home?.[it] as Stocked | undefined;
  if (!h || !ITEMS[it].need) throw new CosmosError(404, "Buy it first");
  const price = refillPrice(c, it);
  if (price <= 0) throw new CosmosError(409, "It's already full");
  pay(c, price, "Filling it up");
  h.stock = capacity(c, it);
  settle(c);
}

/** Changes an item's look, buying the style the first time. */
export function setStyle(c: Cosmos, what: string, style: string) {
  const it = item(what);
  const h = c.home?.[it];
  if (!h) throw new CosmosError(404, "Buy it first");
  const def = STYLES[it].find(([id]) => id === style);
  if (!def) throw new CosmosError(400, "No such style");
  c.styles = c.styles ?? [];
  const key = `${it}:${style}`;
  if (!c.styles.includes(key)) { pay(c, def[2], `The ${def[1].toLowerCase()} look`); c.styles.push(key); }
  h.style = style;
}

/** The shop as the app shows it: each item with whether you have it, its stock in days and its refill price. */
export function shop(c: Cosmos) {
  return (Object.keys(ITEMS) as Item[]).map((id) => {
    const def = ITEMS[id]; const h = c.home?.[id];
    return {
      id, name: def.name, price: def.price, owned: !!h, style: h?.style ?? "classic", need: def.need ?? null, level: def.level ?? null,
      daysLeft: def.need ? daysLeft(c, id) : null, full: def.need ? REFILL_DAYS : null, refill: def.need && h ? refillPrice(c, id) : null,
      styles: STYLES[id].map(([sid, name, price]) => ({ id: sid, name, price, owned: (c.styles ?? []).includes(`${id}:${sid}`) || (price === 0 && !!h) })),
    };
  });
}

/** How long [user] waits between free pats: friends and closer wait 20 minutes instead of 30. */
export const patWait = (p: Pet, user: string) => bondLevel(p.bond[user] ?? 15) >= 2 ? 20 * 60_000 : PAT_EVERY;

/**
 * A free pat: a little love, a little bond. Returns false when it's too soon. A soulmate's pat, once a day,
 * comes back with a gift of coins.
 */
export function pat(c: Cosmos, user: string, id: string, now: number): boolean {
  const p = pet(c, id);
  if (now - (p.pats[user] ?? 0) < patWait(p, user)) return false;
  p.pats[user] = now;
  p.love = r1(clamp(p.love + 2));
  cared(c, p, user, "pat", now);
  const day = dayOf(now, c.tz);
  p.gifts = p.gifts ?? {};
  if (bondLevel(p.bond[user] ?? 0) >= 5 && p.gifts[user] !== day) {
    p.gifts[user] = day;
    c.coins = (c.coins ?? 0) + 15;
    moment(p, now, "gift", "Brought you a gift: 15 coins", user);
  }
  return true;
}

export function rename(c: Cosmos, id: string, name: string) { pet(c, id).name = name; }

export function release(c: Cosmos, id: string, now: number) {
  const p = pet(c, id);
  c.pets = c.pets.filter((x) => x.id !== id);
  log(c, now, "release", `${p.name} went to live with a nice family upstate`);
}

/** Spend a comet for three new galaxies to choose from. */
export function reroll(c: Cosmos, rand: () => number) {
  if (c.comets < 1) throw new CosmosError(409, "Re-rolling the galaxy takes a comet");
  c.comets -= 1;
  c.candidates = [randSeed(rand), randSeed(rand), randSeed(rand)];
}

export function choose(c: Cosmos, seed: number, now: number) {
  if (seed !== c.seed && !c.candidates.includes(seed)) throw new CosmosError(400, "That galaxy isn't one of your choices");
  c.seed = seed; c.candidates = [];
  log(c, now, "galaxy", "A new galaxy took shape");
}

export function summary(c: Cosmos) {
  return {
    stardust: c.stardust, lifetime: c.lifetime, comets: c.comets, seed: c.seed, coins: c.coins ?? 0,
    home: (["feeder", "fountain", "toys"] as Item[]).filter((i) => c.home?.[i]).map((i) => ({ id: i, daysLeft: daysLeft(c, i) })),
    pets: c.pets.map((p) => ({ id: p.id, species: p.species, breed: p.breed, coat: p.coat ?? 0, name: p.name, born: p.born, hunger: p.hunger, thirst: p.thirst, love: p.love, bond: p.bond, mood: mood(p), growth: growth(p, Date.now()), stage: stageOf(p, Date.now()) })),
  };
}
