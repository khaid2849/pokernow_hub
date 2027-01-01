import type { Card } from './cards';

/** `null` always means "could not be read", never "zero". */
export interface TableState {
  /** `dealing`: the flop is being turned over. `over`: the pot has a winner. */
  phase: 'playing' | 'dealing' | 'over';
  gameType: string | null;
  /** Pot without the current round's bets. */
  potMain: number | null;
  /** Pot including the current round's bets, used only to cross-check. */
  potTotal: number | null;
  bigBlind: number | null;
  /** `null` when the cards shown are not a valid single board, or the flop is not fully shown. */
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
