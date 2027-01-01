import { type Card, cardIndex } from '../../src/core/cards';

export const cards = (text: string) => text.split(' ').filter(Boolean) as Card[];
export const indexes = (text: string) => cards(text).map(cardIndex);

/** Mulberry32, so simulations in tests always give the same result. */
export function seeded(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}
