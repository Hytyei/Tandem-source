// Dev-only: #/smoke/<game key> opens one game by itself with a fixed seed.
import { render } from "preact";
import { gameInfo } from "./catalog";
import { RoundRunner } from "./runner";

export function mountSmoke(root: HTMLElement) {
  const key = location.hash.split("/")[2];
  const game = gameInfo(key);
  if (!game) { root.textContent = "unknown game " + key; return; }
  (window as any).__smoke = { scores: [] as number[] };
  render(<RoundRunner game={game} seed={987654321} round={1} rounds={1} partnerName="Ben" beat={null} sending={false} onFinished={(s: number) => { (window as any).__smoke.scores.push(s); }} onClose={() => {}} />, root);
}
