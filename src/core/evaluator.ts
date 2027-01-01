export const HIGH_CARD = 0;
export const PAIR = 1;
export const TWO_PAIR = 2;
export const TRIPS = 3;
export const STRAIGHT = 4;
export const FLUSH = 5;
export const FULL_HOUSE = 6;
export const QUADS = 7;
export const STRAIGHT_FLUSH = 8;
export const CATEGORY_COUNT = 9;

const WHEEL = 0b1_0000_0000_1111;

// Reused between calls: this runs up to 100,000 times per update.
const rankCounts = new Uint8Array(13);
const suitMasks = new Uint16Array(4);
const suitCounts = new Uint8Array(4);

/**
 * Value of the best five-card hand among 5 to 7 card indexes. Higher is better, equal is a tie.
 * The category sits above bit 20, ranks that break ties below it.
 */
export function evaluate(cards: ArrayLike<number>): number {
  rankCounts.fill(0);
  suitMasks.fill(0);
  suitCounts.fill(0);
  let ranks = 0;
  for (let i = 0; i < cards.length; i++) {
    const rank = cards[i]! >> 2;
    const suit = cards[i]! & 3;
    rankCounts[rank]!++;
    suitCounts[suit]!++;
    suitMasks[suit]! |= 1 << rank;
    ranks |= 1 << rank;
  }

  let flush = 0;
  for (let suit = 0; suit < 4; suit++) if (suitCounts[suit]! >= 5) flush = suitMasks[suit]!;
  if (flush) {
    const high = straightHigh(flush);
    if (high >= 0) return hand(STRAIGHT_FLUSH, high);
  }

  let quads = -1, trips = -1, pair = -1, secondPair = -1;
  for (let rank = 12; rank >= 0; rank--) {
    const count = rankCounts[rank]!;
    if (count === 4) quads = rank;
    else if (count === 3 && trips < 0) trips = rank;
    else if (count >= 2) {
      // A second set counts as a pair.
      if (pair < 0) pair = rank;
      else if (secondPair < 0) secondPair = rank;
    }
  }

  if (quads >= 0) return hand(QUADS, (quads << 13) | highest(ranks & ~(1 << quads), 1));
  if (trips >= 0 && pair >= 0) return hand(FULL_HOUSE, (trips << 4) | pair);
  if (flush) return hand(FLUSH, highest(flush, 5));
  const high = straightHigh(ranks);
  if (high >= 0) return hand(STRAIGHT, high);
  if (trips >= 0) return hand(TRIPS, (trips << 13) | highest(ranks & ~(1 << trips), 2));
  if (secondPair >= 0) {
    const kicker = highest(ranks & ~(1 << pair) & ~(1 << secondPair), 1);
    return hand(TWO_PAIR, (((pair << 4) | secondPair) << 12) | (31 - Math.clz32(kicker)));
  }
  if (pair >= 0) return hand(PAIR, (pair << 13) | highest(ranks & ~(1 << pair), 3));
  return hand(HIGH_CARD, highest(ranks, 5));
}

export const categoryOf = (value: number): number => value >> 20;

const hand = (category: number, tiebreak: number): number => (category << 20) | tiebreak;

/** Rank of the top card of the best straight, or -1. */
function straightHigh(ranks: number): number {
  const runs = ranks & (ranks << 1) & (ranks << 2) & (ranks << 3) & (ranks << 4);
  if (runs) return 31 - Math.clz32(runs);
  return (ranks & WHEEL) === WHEEL ? 3 : -1;
}

/** Keeps only the `count` highest ranks of a mask. */
function highest(ranks: number, count: number): number {
  let kept = 0;
  for (; count > 0 && ranks; count--) {
    const bit = 1 << (31 - Math.clz32(ranks));
    kept |= bit;
    ranks ^= bit;
  }
  return kept;
}
