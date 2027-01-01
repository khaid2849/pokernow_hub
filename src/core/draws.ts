import { type Card, cardFromIndex, cardIndex, unseenCards } from './cards';
import { CATEGORY_COUNT, categoryOf, evaluate } from './evaluator';

/** How many of `total` ways end in each hand category. */
export interface FinalHands { total: number; counts: number[] }

export interface Outs {
  unseen: number;
  /** Cards that raise the hand category, best category first. */
  improvements: { category: number; cards: Card[] }[];
}

/** Exact, by listing every way to complete a board of 3 to 5 cards. */
export function finalHands(hero: readonly Card[], board: readonly Card[]): FinalHands {
  const counts: number[] = Array(CATEGORY_COUNT).fill(0);
  const cards = [...hero, ...board].map(cardIndex);
  const unseen = unseenCards(cards);
  let total = 0;
  const complete = (from: number) => {
    if (cards.length === 7) {
      counts[categoryOf(evaluate(cards))]!++;
      total++;
      return;
    }
    for (let i = from; i < unseen.length; i++) {
      cards.push(unseen[i]!);
      complete(i + 1);
      cards.pop();
    }
  };
  complete(0);
  return { total, counts };
}

/** For a board of 3 or 4 cards. */
export function nextCardOuts(hero: readonly Card[], board: readonly Card[]): Outs {
  const cards = [...hero, ...board].map(cardIndex);
  const unseen = unseenCards(cards);
  const current = categoryOf(evaluate(cards));
  const byCategory: Card[][] = Array.from({ length: CATEGORY_COUNT }, () => []);
  for (const card of unseen) byCategory[categoryOf(evaluate([...cards, card]))]!.push(cardFromIndex(card));
  const improvements = byCategory
    .map((cards, category) => ({ category, cards }))
    .filter(i => i.category > current && i.cards.length > 0)
    .reverse();
  return { unseen: unseen.length, improvements };
}
