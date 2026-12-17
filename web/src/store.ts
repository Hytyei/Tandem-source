import { useEffect, useState } from "preact/hooks";
import { get, getToken, setToken, setSignedOutHandler, clearImages, ApiError } from "./api";

export type User = { id: string; username: string; displayName: string; bio: string; avatarVersion: number; hasAvatar: boolean; profile: any };
export type Mood = { id: string; userId: string; mood: string; activity: string | null; note: string; createdAt: number; reactions: { userId: string; emoji: string }[] };
export type Diary = {
  id: string; userId: string; text: string; mood: string | null; createdAt: number; entryDate: string | null; images: string[];
  rating: number | null; dateType: string | null; updatedAt: number; placeId: string | null; placeName: string | null; reactions: { userId: string; emoji: string }[];
};
export type Ev = {
  id: string; createdBy: string; title: string; emoji: string; date: string; time: string | null; repeatYearly: boolean; notes: string;
  kind: string; category: string | null; updatedAt: number; dateType: string | null;
};
export type Couple = { paired: boolean; inviteCode: string | null; anniversary: string | null; partner: User | null };
export type Sync = {
  serverTime: number; me: User; couple: Couple; moods: Mood[]; latestMoods: Record<string, Mood>; diary: Diary[]; events: Ev[];
  stats: { moods: number; diary: number; activeDays: number } | null; awaiting: any[]; cosmos: any | null;
};

type State = { sync: Sync | null; loading: boolean; error: string; signedIn: boolean };
let state: State = { sync: null, loading: false, error: "", signedIn: !!getToken() };
const subs = new Set<() => void>();
const set = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((f) => f()); };

export function useStore(): State {
  const [, force] = useState(0);
  useEffect(() => { const f = () => force((n) => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  return state;
}
export const store = () => state;

export function signIn(token: string) { setToken(token); set({ signedIn: true, sync: null, error: "" }); refresh(); }
export function signOut() {
  setToken(null); clearImages();
  try { localStorage.removeItem("tandem.cache"); } catch { /* ignore */ }
  set({ signedIn: false, sync: null, error: "" });
}
setSignedOutHandler(signOut);

let inflight: Promise<void> | null = null;
export function refresh(): Promise<void> {
  if (!getToken()) return Promise.resolve();
  if (inflight) return inflight;
  if (!state.sync) set({ loading: true });
  inflight = get<Sync>("/sync")
    .then((s) => { set({ sync: s, loading: false, error: "" }); try { localStorage.setItem("tandem.cache", JSON.stringify(s)); } catch { /* quota */ } })
    .catch((e) => { set({ loading: false, error: e instanceof ApiError ? e.message : "Couldn't reach Tandem" }); })
    .finally(() => { inflight = null; });
  return inflight;
}

/** Show the last known state straight away, then refresh. */
export function boot() {
  if (!getToken()) return;
  try { const c = localStorage.getItem("tandem.cache"); if (c) set({ sync: JSON.parse(c) }); } catch { /* ignore */ }
  refresh();
  setInterval(() => { if (document.visibilityState === "visible") refresh(); }, 30_000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") refresh(); });
}

// ---- small helpers used everywhere
export const meId = () => state.sync?.me.id ?? "";
export const partner = () => state.sync?.couple.partner ?? null;
export const nameOf = (id: string) => (id === meId() ? "You" : partner()?.displayName ?? "Partner");

export const pad = (n: number) => String(n).padStart(2, "0");
export const isoDay = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseDay = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
export const tzMinutes = () => -new Date().getTimezoneOffset();

export function ago(ts: number): string {
  const s = Math.max(0, (Date.now() - ts) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  const d = Math.floor(s / 86400);
  return d === 1 ? "yesterday" : d < 14 ? `${d} days ago` : new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
export function daysTogether(anniv: string | null): number | null {
  if (!anniv) return null;
  const a = parseDay(anniv), t = new Date();
  return Math.floor((new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime() - a.getTime()) / 86400000) + 1;
}
