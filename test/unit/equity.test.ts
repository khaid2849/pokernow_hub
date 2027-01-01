import { expect, test } from 'vitest';
import { emptyTally, simulate } from '../../src/core/equity';
import { cards, seeded } from './helpers';

const TRIALS = 100_000;
const run = (hero: string, board: string, opponents: number) => {
  const tally = emptyTally();
  simulate({ hero: cards(hero), board: cards(board), opponents }, tally, TRIALS, seeded(1));
  expect(tally.trials).toBe(TRIALS);
  return { win: 100 * tally.wins / TRIALS, tie: 100 * tally.ties / TRIALS, counts: tally.counts.map(c => 100 * c / TRIALS) };
};
const near = (actual: number, expected: number) => expect(Math.abs(actual - expected)).toBeLessThanOrEqual(1);

// PLAN.md 7.2
test.each([
  ['Ah Kh', '2h 7h 9c', 70.31, 0.72],
  ['Ah Kh', '2h 7h 9c 3s', 58.43, 0.69],
  ['Ah Kh', '2h 7h 9c 3s Kd', 89.90, 0.61],
  ['8s 9d', 'Ts Jc 2h', 48.46, 3.89],
])('%s on %s wins %d%% and ties %d%% against one random hand', (hero, board, win, tie) => {
  const result = run(hero, board, 1);
  near(result.win, win);
  near(result.tie, tie);
});

// Ties count as half. Three-way ties are too rare with aces to matter within one point.
test.each([['As Ah', 1, 85.2], ['As Ah', 3, 63.9], ['7h 2c', 1, 34.6]])(
  '%s preflop against %i random hands is worth %d%%', (hero, opponents, expected) => {
    const result = run(hero, '', opponents);
    near(result.win + result.tie / 2, expected);
  });

// PLAN.md 7.3, preflop
test.each([
  ['Ah Kh', [18.22, 43.27, 22.14, 4.34, 3.09, 6.53, 2.22, 0.13, 0.05]],
  ['As Ah', [0, 35.98, 39.67, 11.77, 1.22, 1.96, 8.55, 0.84, 0.01]],
])('%s preflop final hands', (hero, expected) => {
  run(hero, '', 1).counts.forEach((c, i) => near(c, expected[i]!));
});

test('adds to an existing tally', () => {
  const tally = emptyTally();
  const spot = { hero: cards('As Ah'), board: [], opponents: 2 };
  simulate(spot, tally, 100, seeded(1));
  simulate(spot, tally, 50, seeded(2));
  expect(tally.trials).toBe(150);
  expect(tally.counts.reduce((a, b) => a + b)).toBe(150);
});
