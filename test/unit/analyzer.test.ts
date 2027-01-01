import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { type Analysis, createAnalyzer } from '../../src/analyzer';
import { cards } from './helpers';

const spot = (board = '2h 7h 9c', opponents = 1) => ({ hero: cards('Ah Kh'), board: cards(board), opponents });
let seen: (Analysis | null)[];
let analyzer: ReturnType<typeof createAnalyzer>;
const trials = () => seen.at(-1)?.tally.trials;

beforeEach(() => {
  vi.useFakeTimers();
  seen = [];
  analyzer = createAnalyzer(a => seen.push(a && structuredClone(a)));
});
afterEach(() => { vi.useRealTimers(); });

test('reports a first estimate at once and refines it to 10,000 trials', () => {
  analyzer.update(spot());
  expect(trials()).toBe(2000);
  vi.runAllTimers();
  expect(seen.map(a => a!.tally.trials)).toEqual([2000, 4000, 6000, 8000, 10000]);
});

test('does not restart for the same spot', () => {
  analyzer.update(spot());
  vi.runAllTimers();
  analyzer.update(spot());
  vi.runAllTimers();
  expect(seen).toHaveLength(5);
});

test('drops the running simulation when the spot changes', () => {
  analyzer.update(spot());
  analyzer.update(spot('2h 7h 9c', 2));
  vi.runAllTimers();
  expect(seen.slice(1).every(a => a!.spot.opponents === 2)).toBe(true);
  expect(trials()).toBe(10000);
});

test('stops and clears without a spot', () => {
  analyzer.update(spot());
  analyzer.update(null);
  vi.runAllTimers();
  expect(seen).toHaveLength(2);
  expect(seen[1]).toBeNull();
});

test('final hands are exact after the flop and simulated before it', () => {
  analyzer.update(spot());
  expect(seen[0]!.final.total).toBe(1081);
  expect(seen[0]!.outs!.unseen).toBe(47);
  analyzer.update(spot(''));
  expect(seen[1]!.final.total).toBe(2000);
  expect(seen[1]!.outs).toBeNull();
  analyzer.update(spot('2h 7h 9c 3s Kd'));
  expect(seen[2]!.final.total).toBe(1);
  expect(seen[2]!.outs).toBeNull();
});
