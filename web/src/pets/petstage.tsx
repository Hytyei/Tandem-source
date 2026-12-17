// The pet's little life (a port of PetStage.kt): breathing, blinking, idle micro-actions and reactions, drawn on a canvas.
import { useEffect, useRef } from "preact/hooks";
import { O, Scope, fitCanvas, hex } from "./draw";
import { PetLook, PetPose, drawPet, easeIO, petHeart, petSparkles, petZzz } from "./petart";

const PI = Math.PI, { sin, abs, max, min } = Math, tau = 2 * PI;
export const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

function mulberry(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const hashStr = (s: string) => { let h = 0; for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0; return h; };

const bell = (x: number, inW = 0.3, outW = 0.3) => (x <= 0 || x >= 1 ? 0 : x < inW ? easeIO(x / inW) : x > 1 - outW ? easeIO((1 - x) / outW) : 1);
const between = (x: number, a: number, b: number) => x >= a && x <= b;

export class PetLife {
  pose = new PetPose(); private rnd: () => number; private act: string | null = null; private actStart = 0; private actDur = 0;
  private nextAct: number; private nextBlink = 1.5; private blinkStart = -9; private doubleBlink = false; private sq = 0; private sqV = 0; private lastT = 0; private idleSince = 0;
  hearts: number[] = []; sparkle = 0; asleep = 0; onSound: (k: string) => void = () => {};
  constructor(public species: string, seed: number) { this.rnd = mulberry(seed); this.nextAct = 2.5 + this.rnd() * 2; }

  private actions(mood: string): [string, number][] {
    const happy = mood === "happy", low = mood === "grumpy" || mood === "sulking";
    const common: [string, number][] = [["look", 3], ["tilt", 2], ["ear", 2], ["yawn", low ? 1.5 : 0.6]];
    const own: Record<string, [string, number][]> = {
      cat: [["lick", 3], ["meow", 2], ["knead", happy ? 2 : 0.5], ["flick", 2], ["slowblink", low ? 0.3 : 1.5]],
      dog: [["wag", low ? 0.6 : 3], ["pant", 2], ["bark", 1.5], ["tilt", 2], ["scratch", 1]],
      hamster: [["nibble", 3], ["stuff", 1.5], ["sniff", 2], ["squeak", 1.5], ["groom", 1.2]],
      rabbit: [["nose", 3], ["hop", low ? 0.4 : 2], ["binky", happy ? 0.8 : 0], ["grunt", 1], ["flop", 0.8]],
      parrot: [["bob", 3], ["flap", 1.6], ["chirp", 2], ["tilt", 2], ["fluff", 1.2]],
    };
    return [...common, ...(own[this.species] ?? own.parrot)];
  }
  private duration(a: string) {
    const d: Record<string, number> = { look: 2.6, tilt: 1.8, ear: 0.5, yawn: 1.6, lick: 3.2, meow: 0.9, knead: 2.8, flick: 0.9, slowblink: 1.5, wag: 2.2, pant: 2.8, bark: 0.8, scratch: 1.4,
      nibble: 2.8, stuff: 3.2, sniff: 1.6, squeak: 0.6, groom: 1.8, nose: 1.8, hop: 0.75, binky: 1, grunt: 0.5, flop: 2.4, bob: 2.2, flap: 1.3, chirp: 0.8, fluff: 1.2,
      feed: 1.8, water: 1.8, cuddle: 2.2, pat: 1.4, poke: 1, nope: 1.1, hello: 1.6, trick: 1.4 };
    return d[a] ?? 1;
  }
  private soundFor(a: string): string | null {
    const sp = this.species, own = (c: string, d: string, h: string, r: string, p: string) => (sp === "cat" ? c : sp === "dog" ? d : sp === "hamster" ? h : sp === "rabbit" ? r : p);
    switch (a) {
      case "meow": return "meow"; case "bark": return "boof"; case "squeak": return "squeak"; case "chirp": return "chirp"; case "grunt": return "grunt"; case "pant": return "pant";
      case "feed": return "nom"; case "water": return "lap";
      case "cuddle": return own("purr", "boof", "squeak", "grunt", "chirp");
      case "pat": case "poke": case "hello": case "trick": return own("trill", "boof", "squeak", "grunt", "chirp");
      case "nope": return own("meow", "boof", "squeak", "grunt", "chirp");
      default: return null;
    }
  }
  react(kind: string, t: number) {
    this.act = kind; this.actStart = t; this.actDur = this.duration(kind); this.idleSince = t; this.nextAct = t + this.actDur + 2 + this.rnd() * 3;
    switch (kind) {
      case "cuddle": this.sqV += 5; this.hearts.push(t, t + 0.35); break;
      case "pat": this.sqV += 3.5; break; case "poke": this.sqV += 6; break; case "trick": this.sqV += 4; break;
      case "feed": case "water": this.sqV += 2.5; break; case "nope": this.sqV -= 3; break;
    }
    const snd = this.soundFor(kind); if (snd) this.onSound(snd);
  }
  step(t: number, mood: string, night: boolean, reduced: boolean) {
    const dt = Math.min(0.05, Math.max(0, t - this.lastT)); this.lastT = t;
    const p = this.pose, low = mood === "sulking" ? 1 : mood === "grumpy" ? 0.5 : 0;
    const wantSleep = night && t - this.idleSince > 25 && this.act == null;
    this.asleep = Math.min(1, Math.max(0, this.asleep + (wantSleep ? dt / 2.5 : -dt / 0.4)));
    p.reset(); p.droop = low; p.sleep = this.asleep;
    p.breathe = sin((t * tau) / (this.asleep > 0.5 ? 4.8 : 3.4));
    if (!reduced) {
      p.lookX = sin(t * 0.31) * 0.35 * (1 - this.asleep); p.lookY = sin(t * 0.23 + 1) * 0.2 * (1 - this.asleep) + low * 0.4;
      p.tail = (this.species === "cat" ? sin(t * 0.9) * 0.55 : this.species === "dog" ? sin(t * 1.7) * (0.35 - low * 0.3) : 0) * (1 - this.asleep * 0.8);
      p.headDy = p.breathe * 0.5 + this.asleep * 2;
    }
    if (t >= this.nextBlink) { this.blinkStart = t; this.doubleBlink = this.rnd() < 0.2; this.nextBlink = t + 2.4 + this.rnd() * 3.4; }
    const bt = t - this.blinkStart, bp = (x: number) => (x < 0 || x > 0.17 ? 0 : sin((x / 0.17) * PI));
    p.blink = max(bp(bt), this.doubleBlink ? bp(bt - 0.24) : 0);
    if (low > 0.9) p.blink = max(p.blink, 0.25);
    if (!reduced && this.asleep < 0.1 && this.act == null && t >= this.nextAct) {
      const opts = this.actions(mood).filter((o) => o[1] > 0); let r = this.rnd() * opts.reduce((a, o) => a + o[1], 0), pick = opts[0][0];
      for (const o of opts) { r -= o[1]; if (r <= 0) { pick = o[0]; break; } }
      this.act = pick; this.actStart = t; this.actDur = this.duration(pick);
      const snd = this.soundFor(pick); if (snd) this.onSound(snd);
      this.nextAct = t + this.actDur + (low > 0 ? 5 : 3) + this.rnd() * 5;
    }
    if (this.act) { const x = (t - this.actStart) / this.actDur; if (x >= 1) this.act = null; else this.perform(this.act, x, t - this.actStart, p); }
    const k = 160, d = 11;
    this.sqV += (-k * this.sq - d * this.sqV) * dt; this.sq += this.sqV * dt;
    p.squash = Math.min(1, Math.max(-1, p.squash + this.sq * 0.12));
    if (reduced) { p.squash = 0; p.hop = 0; }
    this.sparkle += ((mood === "happy" && this.asleep < 0.2 ? 0.55 : 0) - this.sparkle) * min(1, dt * 2);
    this.hearts = this.hearts.filter((h) => t - h <= 1.8);
  }
  private perform(a: string, x: number, s: number, p: PetPose) {
    const env = bell(x), sp = this.species;
    switch (a) {
      case "look": p.lookX = sin(x * tau) * 0.9; p.tilt += sin(x * tau) * 5 * env; break;
      case "tilt": p.tilt += 13 * env; p.earL = env * 0.6; p.lookY = -0.3 * env; break;
      case "ear": { const f = sin(x * PI); p.earR = f; p.earL = f * 0.3; break; }
      case "yawn": p.mouth = bell(x, 0.2, 0.7); p.blink = max(p.blink, bell(x, 0.1, 0.85)); p.headDy -= 2 * env; p.squash -= 0.4 * env; break;
      case "lick": p.paw = bell(x, 0.14, 0.14); p.tongue = between(x, 0.25, 0.8) ? abs(sin(s * 9)) : 0; p.happy = between(x, 0.22, 0.84) ? 1 : 0; p.tilt -= 7 * p.paw; p.headDy += 2 * p.paw; break;
      case "meow": p.mouth = bell(x, 0.25, 0.45); p.headDy -= 2.5 * env; p.tilt += 4 * env; p.earL = -0.3 * env; p.earR = -0.3 * env; break;
      case "knead": p.knead = sin(s * 6) * env; p.happy = env > 0.6 ? 1 : 0; p.squash += 0.25 * env; break;
      case "flick": p.tail += sin(x * tau * 2) * 0.9; break;
      case "slowblink": p.blink = max(p.blink, bell(x, 0.35, 0.35)); p.blush = 0.6 * env; break;
      case "wag": p.tail = sin(s * 24) * env; p.happy = env > 0.5 ? 1 : 0; p.tilt += sin(s * 6) * 3 * env; p.squash += sin(s * 12) * 0.15 * env; break;
      case "pant": p.tongue = env; p.mouth = 0.5 * env; p.headDy += sin(s * 14) * 0.9 * env; p.breathe = sin(s * 14); break;
      case "bark": p.mouth = max(bell(x * 2), bell(x * 2 - 1)); p.squash += 0.5 * p.mouth; p.earL = 0.4 * env; p.earR = 0.4 * env; break;
      case "scratch": p.tilt += 10 * env; p.happy = env > 0.5 ? 1 : 0; p.earL = sin(s * 18) * env; p.knead = sin(s * 18) * env * 0.6; break;
      case "nibble": p.mouth = env; p.nose = (sin(s * 30) * 0.5 + 0.5) * env; p.lookY = 0.5 * env; break;
      case "stuff": p.cheeks = x < 0.6 ? easeIO(x / 0.45) : 1 - easeIO((x - 0.6) / 0.4); p.mouth = x < 0.45 ? abs(sin(s * 16)) * 0.6 : 0; p.happy = between(x, 0.5, 0.8) ? 1 : 0; break;
      case "sniff": p.nose = (sin(s * 34) * 0.5 + 0.5) * env; p.lookY = -0.6 * env; p.headDy -= 2.5 * env; p.squash -= 0.5 * env; break;
      case "squeak": p.mouth = bell(x, 0.2, 0.5); p.squash -= 0.4 * env; p.earL = env; p.earR = env; break;
      case "groom": p.happy = env > 0.4 ? 1 : 0; p.mouth = 0; p.tilt += sin(s * 10) * 4 * env; p.nose = 0.5 * env; break;
      case "nose": p.nose = (sin(s * 28) * 0.5 + 0.5) * env; break;
      case "hop": case "binky": {
        const air = between(x, 0.18, 0.82) ? sin(((x - 0.18) / 0.64) * PI) : 0;
        p.hop = air * (a === "binky" ? 1.25 : 0.8);
        p.squash += x < 0.18 ? 0.9 * sin((x / 0.18) * PI) : x > 0.82 ? 0.8 * sin(((x - 0.82) / 0.18) * PI) : -0.5 * air;
        if (a === "binky") { p.tilt += sin(x * tau) * 14; p.earL = sin(s * 20) * air; p.earR = -sin(s * 20) * air; p.happy = air > 0.2 ? 1 : 0; }
        break;
      }
      case "grunt": p.squash += 0.6 * env; p.earL = -0.6 * env; p.earR = -0.6 * env; break;
      case "flop": p.squash += 0.7 * env; p.happy = env > 0.5 ? 1 : 0; p.tilt += 10 * env; p.headDy += 2 * env; break;
      case "bob": p.headDy += sin(s * 16) * 3.2 * env; p.squash += sin(s * 16) * 0.25 * env; break;
      case "flap": p.wing = env; p.hop = 0.2 * env; p.squash -= 0.3 * env; break;
      case "chirp": p.mouth = max(bell(x * 2), bell(x * 2 - 1)); p.tilt += 8 * env; p.headDy -= 1.5 * env; break;
      case "fluff": p.squash += sin(x * tau) * 0.8; p.happy = between(x, 0.2, 0.7) ? 1 : 0; break;
      case "feed": p.mouth = x < 0.8 ? abs(sin(s * 11)) * 0.7 : 0; p.happy = x < 0.85 ? 1 : 0; p.lookY = 0.5 * env; p.cheeks = sp === "hamster" ? env : 0; break;
      case "water": { const cd = sp === "cat" || sp === "dog"; p.tongue = cd ? abs(sin(s * 12)) * env : 0; p.mouth = cd ? 0 : abs(sin(s * 12)) * 0.5 * env; p.lookY = 0.6 * env; p.headDy += 2.5 * env; p.happy = 0; break; }
      case "cuddle": p.happy = 1; p.blush = env; p.tilt += 8 * env; p.earL = -0.5 * env; p.earR = -0.5 * env; if (sp === "cat") p.knead = sin(s * 6) * env; if (sp === "dog") p.tail = sin(s * 24) * env; break;
      case "pat": p.happy = env > 0.3 ? 1 : 0; p.earL = -0.8 * env; p.earR = -0.8 * env; p.headDy += 2.5 * env; p.blush = 0.5 * env; break;
      case "poke": p.lookX = 0; p.lookY = -0.2; p.earL = env; p.earR = env; p.mouth = bell(x, 0.15, 0.5) * 0.6; break;
      case "nope": p.lookX = -0.9 * env; p.tilt -= 10 * env; p.earL = -0.7 * env; p.earR = -0.7 * env; break;
      case "trick": { const air = sin(x * PI); p.hop = 0.9 * air; p.happy = 1; p.blush = env; p.tilt += sin(x * tau * 2) * 22 * env; p.squash += x < 0.15 ? 0.8 * sin((x / 0.15) * PI) : -0.4 * air; p.tail = sin(s * 22) * env; p.earL = sin(s * 18) * env; p.earR = -sin(s * 18) * env; p.wing = air; break; }
      case "hello": p.happy = between(x, 0.2, 0.8) ? 1 : 0; p.hop = sp === "rabbit" || sp === "parrot" ? 0.4 * sin(x * PI) : 0; p.mouth = bell(x, 0.3, 0.4) * 0.6; p.tail = sin(s * 20) * env; break;
    }
  }
}

// ---- voices: the recorded clips, pitched per pet, unlocked by the first tap (iOS only plays sound after a gesture)
let ctx: AudioContext | null = null; const bufs: Record<string, AudioBuffer> = {};
export const petsMuted = () => { try { return localStorage.getItem("tandem.petmute") === "1"; } catch { return false; } };
export const setPetsMuted = (v: boolean) => { try { localStorage.setItem("tandem.petmute", v ? "1" : "0"); } catch { /* ignore */ } };
export function unlockAudio() {
  if (!ctx) { const AC = window.AudioContext || (window as any).webkitAudioContext; if (!AC) return; ctx = new AC(); }
  if (ctx.state === "suspended") ctx.resume();
  for (const k of ["meow", "trill", "purr", "boof", "pant", "lap"]) if (!bufs[k]) fetch(`/app/sounds/pet_${k}.mp3`).then((r) => r.arrayBuffer()).then((b) => ctx!.decodeAudioData(b)).then((d) => { bufs[k] = d; }).catch(() => {});
}
export function playVoice(kind: string, pitch: number) {
  if (petsMuted() || !ctx || ctx.state !== "running" || !bufs[kind]) return;
  const src = ctx.createBufferSource(); src.buffer = bufs[kind]; src.playbackRate.value = Math.min(2, Math.max(0.5, pitch * (0.97 + Math.random() * 0.06)));
  const g = ctx.createGain(); g.gain.value = 0.7; src.connect(g).connect(ctx.destination); src.start();
}
export const pitchOf = (id: string) => 0.92 + ((hashStr(id) & 0xffff) / 65535) * 0.16;
document.addEventListener("touchend", unlockAudio, { passive: true }); document.addEventListener("click", unlockAudio, { passive: true });

// ---- the canvas
export type Reaction = { kind: string; id: number } | null;
export function PetCanvas({ look, mood, reaction, night = false, sketch = true, seed, petId, onTap, style }: {
  look: PetLook; mood: string; reaction?: Reaction; night?: boolean; sketch?: boolean; seed?: number; petId?: string; onTap?: () => void; style?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef<{ life: PetLife; t0: number; look: PetLook; mood: string; night: boolean; sketch: boolean }>(null as any);
  if (!live.current || live.current.life.species !== look.species) live.current = { life: new PetLife(look.species, seed ?? hashStr(look.breed)), t0: performance.now(), look, mood, night, sketch };
  Object.assign(live.current, { look, mood, night, sketch });
  const pitch = pitchOf(petId ?? look.breed);
  live.current.life.onSound = (k) => playVoice(k, pitch);
  useEffect(() => { if (reaction) live.current.life.react(reaction.kind, (performance.now() - live.current.t0) / 1000); }, [reaction?.id]);
  useEffect(() => {
    let raf = 0; const reduced = reducedMotion();
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const c = ref.current; if (!c || document.visibilityState !== "visible") return;
      const L = live.current, t = (performance.now() - L.t0) / 1000;
      L.life.step(t, L.mood, L.night, reduced);
      const { g, w, h } = fitCanvas(c), s = new Scope(g, w, h);
      drawPet(s, L.look, L.life.pose, w, h, L.sketch, t);
      petSparkles(s, t, L.life.sparkle * (1 - L.life.pose.droop));
      petZzz(s, t, L.life.asleep, hex(0xfff6f2ff));
      const u = s.minDim / 100;
      for (const h0 of L.life.hearts) { const k = (t - h0) / 1.8; if (k < 0 || k > 1) continue; petHeart(s, w / 2 + ((h0 * 7) % 2 > 1 ? 14 : -12) * u + sin(k * 6) * 3 * u, h * 0.38 - k * 30 * u, 4.2 * u, sin(k * PI)); }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} style={`width:100%;height:100%;display:block;touch-action:manipulation;${style ?? ""}`}
    onClick={() => { live.current.life.react("poke", (performance.now() - live.current.t0) / 1000); onTap?.(); }} />;
}

/** A pet holding still, for pickers and thumbnails. */
export function PetPortrait({ look, mood = "happy", style }: { look: PetLook; mood?: string; style?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return; const { g, w, h } = fitCanvas(c), s = new Scope(g, w, h), pose = new PetPose();
    pose.droop = mood === "sulking" ? 1 : mood === "grumpy" ? 0.5 : 0; drawPet(s, look, pose, w, h, false);
  }, [look, mood]);
  return <canvas ref={ref} style={`width:100%;height:100%;display:block;${style ?? ""}`} />;
}
export { O };
