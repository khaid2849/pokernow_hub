import { expect, test } from 'vitest';
import { potOdds } from '../../src/core/odds';

const active = (...bets: number[]) => bets.map(bet => ({ bet, canAct: true }));

// PLAN.md 7.1
test.each([
  { potMain: 180, bets: [135], heroBet: 0, stack: 880, call: 135, needed: 30.0 },
  { potMain: 0.75, bets: [0.5], heroBet: 0, stack: 20.25, call: 0.5, needed: 28.6 },
  { potMain: 100, bets: [500], heroBet: 0, stack: 100, call: 100, needed: 33.3 },
  { potMain: 100, bets: [500, 300], heroBet: 0, stack: 100, call: 100, needed: 25.0 },
  { potMain: 60, bets: [150], heroBet: 50, stack: 800, call: 100, needed: 27.8 },
])('pot $potMain, bets $bets, hero $heroBet/$stack needs $needed%', c => {
  const odds = potOdds({
    potMain: c.potMain, minimumBet: 0,
    hero: { bet: c.heroBet, stack: c.stack }, opponents: active(...c.bets),
  });
  expect(odds.call).toBeCloseTo(c.call, 6);
  expect(odds.needed! * 100).toBeCloseTo(c.needed, 1);
});

test('has no required percentage when there is nothing to call', () => {
  const odds = potOdds({ potMain: 180, minimumBet: 0, hero: { bet: 0, stack: 880 }, opponents: active(0) });
  expect(odds).toEqual({ call: 0, pot: 180, needed: null });
});

test('never asks for a negative call when hero has the largest bet', () => {
  const odds = potOdds({ potMain: 0, minimumBet: 0, hero: { bet: 50, stack: 10 }, opponents: active(20) });
  expect(odds.call).toBe(0);
});

test('calls the full big blind when the big blind is all-in for less', () => {
  const odds = potOdds({
    potMain: 0, minimumBet: 20, hero: { bet: 0, stack: 500 },
    opponents: [{ bet: 8, canAct: false }, { bet: 10, canAct: true }],
  });
  expect(odds.call).toBe(20);
  expect(odds.pot).toBe(18);
});

test('ignores the big blind minimum when no opponent can still act', () => {
  const odds = potOdds({
    potMain: 0, minimumBet: 20, hero: { bet: 10, stack: 500 }, opponents: [{ bet: 8, canAct: false }],
  });
  expect(odds.call).toBe(0);
});
