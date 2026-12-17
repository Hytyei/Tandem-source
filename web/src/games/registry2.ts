import { FunctionComponent } from "preact";
import type { GameProps } from "./games1";
import { CodeBreaker, Echo, MakeTarget, NextNumber, OddOneOut } from "./games2";
import { Blackjack, Stroop, WordDuel } from "./games4";
import { Drift, Orbit, StarPath } from "./games5";
import { Firefly, Pulse, Twins } from "./games6";
import { CandleKeeper, GlowGridGame, TwoGatesGame } from "./games7";
import { Flap, Stack, Whack } from "./games3";

/** Games added by later batches register here. */
export const REGISTRY2: Record<string, FunctionComponent<GameProps>> = { seq: NextNumber, code: CodeBreaker, odd: OddOneOut, target: MakeTarget, echo: Echo, mole: Whack, stack: Stack, flap: Flap, stroop: Stroop, word: WordDuel, bj: Blackjack, path: StarPath, orbit: Orbit, drift: Drift, pulse: Pulse, firefly: Firefly, twins: Twins, grid: GlowGridGame, gates: TwoGatesGame, candle: CandleKeeper };
