import type { Card } from './cards';

/** `null` always means "could not be read", never "zero". */
export interface TableState {
  gameType: string | null;
  /** Pot without the current round's bets. */
  potMain: number | null;
  /** Pot including the current round's bets, used only to cross-check. */
  potTotal: number | null;
  bigBlind: number | null;
  /** `null` when the cards shown are not a valid single board. */
  board: Card[] | null;
  heroCards: Card[] | null;
  players: SeatState[];
}

export interface SeatState {
  stack: number | null;
  bet: number | null;
  isHero: boolean;
  inHand: boolean;
  isTurn: boolean;
  allIn: boolean;
}
