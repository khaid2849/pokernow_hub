export interface OddsInput {
  potMain: number;
  /** Lowest amount a player must match this round; the big blind preflop, otherwise 0. */
  minimumBet: number;
  hero: { bet: number; stack: number };
  /** Includes players who folded this round: their bets stay in the pot. */
  opponents: { bet: number; canAct: boolean }[];
}

export interface PotOdds {
  call: number;
  pot: number;
  /** Break-even win probability, `null` when there is nothing to call. */
  needed: number | null;
}

export function potOdds({ potMain, minimumBet, hero, opponents }: OddsInput): PotOdds {
  // A big blind who is all-in for less still leaves a full big blind to call.
  const floor = opponents.some(o => o.canAct) ? minimumBet : 0;
  const level = Math.max(floor, hero.bet, ...opponents.map(o => o.bet));
  const call = Math.min(level - hero.bet, hero.stack);
  // Hero can only win as much from each opponent as hero puts in.
  const cap = hero.bet + call;
  const pot = potMain + hero.bet + opponents.reduce((sum, o) => sum + Math.min(o.bet, cap), 0);
  return { call, pot, needed: call > 0 ? call / (pot + call) : null };
}
