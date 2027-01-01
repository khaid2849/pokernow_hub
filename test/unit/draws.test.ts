import { expect, test } from 'vitest';
import { finalHands, nextCardOuts } from '../../src/core/draws';
import { cards } from './helpers';

// PLAN.md 7.3. Order: high card, pair, two pair, trips, straight, flush, full house, quads, straight flush
test.each([
  ['Ah Kh', '2h 7h 9c', 1081, [252, 360, 78, 13, 0, 378, 0, 0, 0]],
  ['8s 9d', 'Ts Jc 2h', 1081, [240, 396, 90, 15, 340, 0, 0, 0, 0]],
  ['7s 7d', '7h Kc 2d', 1081, [0, 0, 0, 720, 0, 0, 315, 46, 0]],
  ['Ah Kh', '2h 7h 9c 3s', 46, [21, 16, 0, 0, 0, 9, 0, 0, 0]],
  ['Ah Kh', '2h 7h 9c 3s Kd', 1, [0, 1, 0, 0, 0, 0, 0, 0, 0]],
])('final hands of %s on %s', (hero, board, total, counts) => {
  expect(finalHands(cards(hero), cards(board))).toEqual({ total, counts });
});

test.each([
  ['Ah Kh', '2h 7h 9c', 47, [[5, 9], [1, 14]]],
  ['8s 9d', 'Ts Jc 2h', 47, [[4, 8], [1, 15]]],
  ['7s 7d', '7h Kc 2d', 47, [[7, 1], [6, 6]]],
  ['Ah Kh', '2h 7h 9c 3s', 46, [[5, 9], [1, 16]]],
])('next card outs of %s on %s, best first', (hero, board, unseen, expected) => {
  const outs = nextCardOuts(cards(hero), cards(board));
  expect(outs.unseen).toBe(unseen);
  expect(outs.improvements.map(i => [i.category, i.cards.length])).toEqual(expected);
});

test('names the cards that help', () => {
  const outs = nextCardOuts(cards('7s 7d'), cards('7h Kc 2d'));
  expect(outs.improvements[0]!.cards).toEqual(['7c']);
  expect(outs.improvements[1]!.cards.sort()).toEqual(['2c', '2h', '2s', 'Kd', 'Kh', 'Ks']);
});
