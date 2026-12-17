import { Ev, isoDay, parseDay, pad } from "./store";

export type Holiday = { key: string; name: string; emoji: string; greeting: string; line: string };
const H = (key: string, name: string, emoji: string, greeting: string, line: string): Holiday => ({ key, name, emoji, greeting, line });
export const HOLIDAYS: Record<string, Holiday> = Object.fromEntries([
  H("newyearseve", "New Year's Eve", "🥂", "Happy New Year's Eve", "One more sunset this year. Spend it close"),
  H("newyear", "New Year's Day", "🎆", "Happy New Year", "A whole new year of the two of you"),
  H("valentine", "Valentine's Day", "💘", "Happy Valentine's Day", "Today is a very good day to say it out loud"),
  H("sepandarmazgan", "Sepandarmazgan", "🌹", "Happy Sepandarmazgan", "The old Persian day of love. Say something kind"),
  H("womensday", "International Women's Day", "💐", "Happy Women's Day", "For every woman who makes the world softer and stronger"),
  H("chaharshanbesuri", "Chaharshanbe Suri", "🔥", "Happy Chaharshanbe Suri", "Jump over the fire and leave the year's worries behind"),
  H("nowruz", "Nowruz", "🌱", "Nowruz mobarak", "A new spring, a new year. Eid-etoon mobarak"),
  H("sizdahbedar", "Sizdah Bedar", "🌿", "Happy Sizdah Bedar", "Go outside together and tie a knot in the grass"),
  H("kissday", "International Kissing Day", "💋", "Happy Kissing Day", "You know what to do"),
  H("girlfriendday", "International Girlfriend Day", "💗", "Happy Girlfriend Day", "A good day to spoil her a little"),
  H("boyfriendday", "National Boyfriend Day", "💙", "Happy Boyfriend Day", "A good day to spoil him a little"),
  H("girlsdayiran", "Girls' Day", "🌸", "Happy Girls' Day", "Roozet mobarak to the girl who lights up this app"),
  H("dayofthegirl", "Day of the Girl", "🌷", "Happy Day of the Girl", "Here's to every girl, and one in particular"),
  H("halloween", "Halloween", "🎃", "Happy Halloween", "Trick or treat. Preferably treat"),
  H("yalda", "Yalda Night", "🍉", "Happy Yalda", "The longest night of the year. Make it last"),
  H("christmas", "Christmas", "🎄", "Merry Christmas", "Warm socks, warm drinks, warm hands"),
].map((h) => [h.key, h]));

const day = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
const utc = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d));
const iso = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

/** Persian / Islamic month and day of a UTC date, via the browser's calendars (pinned to UTC so time zones don't shift them). */
function calParts(cal: string) {
  const f = new Intl.DateTimeFormat(`en-u-ca-${cal}-nu-latn`, { timeZone: "UTC", month: "numeric", day: "numeric" });
  return (d: Date) => {
    const p = f.formatToParts(d); const g = (t: string) => Number(p.find((x) => x.type === t)?.value);
    return { m: g("month"), d: g("day") };
  };
}

const cache: Record<number, [Holiday, string][]> = {};
/** Every occasion's date inside Gregorian [year]. */
export function datesIn(year: number): [Holiday, string][] {
  if (cache[year]) return cache[year];
  const out: [Holiday, string][] = [];
  const add = (k: string, d: string) => out.push([HOLIDAYS[k], d]);
  add("newyear", day(year, 1, 1)); add("valentine", day(year, 2, 14)); add("womensday", day(year, 3, 8));
  add("kissday", day(year, 7, 6)); add("girlfriendday", day(year, 8, 1)); add("boyfriendday", day(year, 10, 3));
  add("dayofthegirl", day(year, 10, 11)); add("halloween", day(year, 10, 31)); add("christmas", day(year, 12, 25)); add("newyearseve", day(year, 12, 31));
  try {
    const per = calParts("persian"), isl = calParts("islamic-umalqura");
    let nowruz: Date | null = null;
    for (let t = utc(year, 1, 1); t.getUTCFullYear() === year; t = new Date(t.getTime() + 86400000)) {
      const p = per(t);
      if (p.m === 1 && p.d === 1) { nowruz = t; add("nowruz", iso(t)); add("sizdahbedar", iso(new Date(t.getTime() + 12 * 86400000))); }
      if (p.m === 11 && p.d === 29) add("sepandarmazgan", iso(t));
      if (p.m === 9 && p.d === 30) add("yalda", iso(t));
      const i = isl(t);
      if (i.m === 11 && i.d === 1) add("girlsdayiran", iso(t));
    }
    if (nowruz) { // the Tuesday before the last Wednesday before Nowruz
      const wed = new Date(nowruz.getTime() - 86400000);
      while (wed.getUTCDay() !== 3) wed.setUTCDate(wed.getUTCDate() - 1);
      add("chaharshanbesuri", iso(new Date(wed.getTime() - 86400000)));
    }
  } catch { /* an old browser without those calendars just skips the Persian days */ }
  return (cache[year] = out.sort((a, b) => (a[1] < b[1] ? -1 : 1)));
}

export const occasionToday = (d = isoDay()): Holiday | null => {
  const y = Number(d.slice(0, 4));
  return datesIn(y).find(([, x]) => x === d)?.[0] ?? null;
};

/** Occasions as read-only calendar events for this year and next. */
export function occasionEvents(now = new Date()): Ev[] {
  const y = now.getFullYear();
  return [...datesIn(y), ...datesIn(y + 1)].map(([h, d]) => ({
    id: `occ:${h.key}:${d.slice(0, 4)}`, createdBy: "", title: h.name, emoji: h.emoji, date: d, time: null, repeatYearly: false, notes: "",
    kind: "occasion", category: null, updatedAt: 0, dateType: null,
  }));
}

/** The next dates of every event within [days] days (yearly ones recur), soonest first. */
export function upcoming(events: Ev[], days: number) {
  const today = parseDay(isoDay()); const out: { id: string; title: string; emoji: string; date: string; when: string; ev: Ev }[] = [];
  const end = today.getTime() + days * 86400000;
  for (const e of [...events, ...occasionEvents()]) {
    let d = parseDay(e.date);
    if (e.repeatYearly) { d = new Date(today.getFullYear(), d.getMonth(), d.getDate()); if (d < today) d = new Date(today.getFullYear() + 1, d.getMonth(), d.getDate()); }
    if (d < today || d.getTime() > end) continue;
    const n = Math.round((d.getTime() - today.getTime()) / 86400000);
    out.push({ id: e.id, title: e.title, emoji: e.emoji, date: isoDay(d), when: n === 0 ? "Today" : n === 1 ? "Tomorrow" : `In ${n} days`, ev: e });
  }
  return out.sort((a, b) => (a.date < b.date ? -1 : 1));
}
