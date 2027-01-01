export type Rank = '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'T' | 'J' | 'Q' | 'K' | 'A';
export type Suit = 'c' | 'd' | 'h' | 's';
export type Card = `${Rank}${Suit}`;

const RANKS = '23456789TJQKA';
const SUITS = 'cdhs';

/** 0-51: rank * 4 + suit, with deuces lowest. */
export const cardIndex = (card: Card): number => RANKS.indexOf(card[0]!) * 4 + SUITS.indexOf(card[1]!);

export const cardFromIndex = (index: number): Card => `${RANKS[index >> 2]}${SUITS[index & 3]}` as Card;

export function unseenCards(seen: readonly number[]): number[] {
  return Array.from({ length: 52 }, (_, i) => i).filter(i => !seen.includes(i));
}
