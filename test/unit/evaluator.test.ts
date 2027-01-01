import { expect, test } from 'vitest';
import { unseenCards } from '../../src/core/cards';
import * as E from '../../src/core/evaluator';
import { indexes } from './helpers';

const value = (text: string) => E.evaluate(indexes(text));
const category = (text: string) => E.categoryOf(value(text));

test.each([
  ['As Kd 9h 7c 5s 3d 2h', E.HIGH_CARD],
  ['As Ad 9h 7c 5s 3d 2h', E.PAIR],
  ['As Ad 9h 9c 5s 5d 2h', E.TWO_PAIR],
  ['As Ad Ah 9c 7s 5d 2h', E.TRIPS],
  ['As 2d 3h 4c 5s 9d Kh', E.STRAIGHT],
  ['As Kd Qh Jc Ts 2d 2h', E.STRAIGHT],
  ['Ah Kh 9h 7h 5h 3h 2c', E.FLUSH],
  ['As Ad Ah Kc Ks Kd 2h', E.FULL_HOUSE],
  ['As Ad Ah Ac Ks Kd Kh', E.QUADS],
  ['Ah 2h 3h 4h 5h Kd Kc', E.STRAIGHT_FLUSH],
  // straight and flush at once, but not in the same five cards
  ['9h 8h 7h 6c 5d 2h Kh', E.FLUSH],
  ['Qs Kd Ah 2c 3s 7d 8h', E.HIGH_CARD],
])('%s has category %i', (text, expected) => {
  expect(category(text)).toBe(expected);
});

test.each([
  ['the six-high straight beats the wheel', '6s 5d 4h 3c 2s Kd Kh', 'As 2d 3h 4c 5s Kd Kh'],
  ['two sets play as the higher full house', 'As Ad Ah Kc Ks Kd 2h', 'Ks Kd Kh As Ad 3c 2h'],
  ['the fifth flush card counts', 'Ah Kh 9h 7h 5h 2c 2d', 'Ah Kh 9h 7h 4h Ac Ad'],
  ['the higher second pair counts', 'As Ad 9h 9c 2s 3d 4h', 'As Ad 8h 8c Ks Qd Jh'],
  ['the kicker of a pair counts', 'As Ad Kh 7c 5s 3d 2h', 'As Ad Qh Jc 9s 3d 2h'],
  ['the kicker of quads counts', '9s 9d 9h 9c As 2d 2h', '9s 9d 9h 9c Ks Kd Kh'],
])('%s', (_, better, worse) => {
  expect(value(better)).toBeGreaterThan(value(worse));
});

test.each([
  ['a sixth flush card', 'Ah Kh 9h 7h 5h 3h 2c', 'Ah Kh 9h 7h 5h 2h 2c'],
  ['a third pair below the kicker', 'As Ad 9h 9c Ks 5d 5h', 'As Ad 9h 9c Ks 3d 2h'],
  ['a sixth and seventh card', 'As Kd Qh 9c 8s 3d 2h', 'As Kd Qh 9c 8s 4d 2h'],
])('%s does not matter', (_, a, b) => {
  expect(value(a)).toBe(value(b));
});

// PLAN.md 7.2, fixed opponent
test.each([
  ['Ah Kh', 'Qc Qd', '2h 7h 9c 3s', 15, 0, 44],
  ['Ah Kh', 'Qc Qd', '2h 7h 9c', 536, 0, 990],
  ['Ks Ad', '9h 8h', '6h Kc Tc Qh', 32, 0, 44],
  ['As Ks', 'Ad Kd', '2h 7c 9c 3h', 0, 44, 44],
  ['2c 3d', '4h 5s', 'As Ks Qs Js Ts', 0, 1, 1],
])('%s against %s on %s wins %i and ties %i of %i', (hero, villain, board, wins, ties, total) => {
  const seen = indexes(board);
  const rest = unseenCards([...indexes(hero), ...indexes(villain), ...seen]);
  const runouts = seen.length === 5 ? [[]] : seen.length === 4 ? rest.map(c => [c])
    : rest.flatMap((a, i) => rest.slice(i + 1).map(b => [a, b]));
  let won = 0, tied = 0;
  for (const runout of runouts) {
    const h = E.evaluate([...indexes(hero), ...seen, ...runout]);
    const v = E.evaluate([...indexes(villain), ...seen, ...runout]);
    if (h > v) won++; else if (h === v) tied++;
  }
  expect([won, tied, runouts.length]).toEqual([wins, ties, total]);
});
