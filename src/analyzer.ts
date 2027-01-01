import { type FinalHands, finalHands, nextCardOuts, type Outs } from './core/draws';
import { emptyTally, simulate, type Spot, type Tally } from './core/equity';

const TRIALS = 10_000;
const CHUNK = 2_000;

export interface Analysis {
  spot: Spot;
  tally: Tally;
  /** Exact from the flop on, simulated before it. */
  final: FinalHands;
  /** Only on the flop and turn. */
  outs: Outs | null;
}

/** Analyses one spot at a time, in chunks so the page stays responsive. */
export function createAnalyzer(onChange: (analysis: Analysis | null) => void) {
  let key = 'null';
  let timer: ReturnType<typeof setTimeout> | undefined;

  return {
    /** `null` stops the analysis. The same spot again does nothing. */
    update(spot: Spot | null): void {
      const nextKey = JSON.stringify(spot);
      if (nextKey === key) return;
      key = nextKey;
      clearTimeout(timer);
      if (!spot) return onChange(null);

      const { hero, board } = spot;
      const tally = emptyTally();
      const exact = board.length > 0 ? finalHands(hero, board) : null;
      const outs = board.length === 3 || board.length === 4 ? nextCardOuts(hero, board) : null;
      const step = () => {
        simulate(spot, tally, CHUNK);
        if (tally.trials < TRIALS) timer = setTimeout(step);
        onChange({ spot, tally, final: exact ?? { total: tally.trials, counts: tally.counts }, outs });
      };
      step();
    },
  };
}
