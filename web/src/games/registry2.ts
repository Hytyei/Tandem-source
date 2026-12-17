import { FunctionComponent } from "preact";
import type { GameProps } from "./games1";
import { CodeBreaker, Echo, MakeTarget, NextNumber, OddOneOut } from "./games2";

/** Games added by later batches register here. */
export const REGISTRY2: Record<string, FunctionComponent<GameProps>> = { seq: NextNumber, code: CodeBreaker, odd: OddOneOut, target: MakeTarget, echo: Echo };
