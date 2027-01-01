import { type Card, cardIndex, unseenCards } from './cards';
import { CATEGORY_COUNT, categoryOf, evaluate } from './evaluator';

export interface Spot {
  hero: readonly Card[];
  board: readonly Card[];
  /** Opponents still in the hand, each holding two random cards. */
  opponents: number;
}

export interface Tally {
  trials: number;
  /** Hero alone has the best hand. */
  wins: number;
  /** Hero shares the best hand. */
  ties: number;
  /** Hero's final hand categories. */
  counts: number[];
}

export const emptyTally = (): Tally => ({ trials: 0, wins: 0, ties: 0, counts: Array(CATEGORY_COUNT).fill(0) });

/** Deals `trials` random runouts and adds the results to `tally`. */
export function simulate(spot: Spot, tally: Tally, trials: number, random: () => number = Math.random): void {
  const board = spot.board.map(cardIndex);
  const hero = [...spot.hero.map(cardIndex), 0, 0, 0, 0, 0];
  const villain = [0, 0, 0, 0, 0, 0, 0];
  const deck = unseenCards([...hero.slice(0, 2), ...board]);
  const missing = 5 - board.length;
  const needed = missing + spot.opponents * 2;
  board.forEach((card, i) => { hero[2 + i] = villain[2 + i] = card; });

  for (let trial = 0; trial < trials; trial++) {
    // Partial shuffle: the first `needed` cards of the deck are the deal.
    for (let i = 0; i < needed; i++) {
      const j = i + Math.floor(random() * (deck.length - i));
      const card = deck[j]!;
      deck[j] = deck[i]!;
      deck[i] = card;
    }
    for (let i = 0; i < missing; i++) hero[2 + board.length + i] = villain[2 + board.length + i] = deck[i]!;

    const value = evaluate(hero);
    tally.counts[categoryOf(value)]!++;
    let best = -1;
    for (let i = missing; i < needed && best <= value; i += 2) {
      villain[0] = deck[i]!;
      villain[1] = deck[i + 1]!;
      best = Math.max(best, evaluate(villain));
    }
    if (best < value) tally.wins++;
    else if (best === value) tally.ties++;
  }
  tally.trials += trials;
}
