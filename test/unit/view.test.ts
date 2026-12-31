import { expect, test } from 'vitest';
import type { SeatState, TableState } from '../../src/core/table';
import { describeTable } from '../../src/ui/view';

const seat = (over: Partial<SeatState>): SeatState =>
  ({ stack: 980, bet: 0, isHero: false, inHand: true, isTurn: false, allIn: false, ...over });
const table = (over: Partial<TableState> = {}, hero: Partial<SeatState> = {}, villain: Partial<SeatState> = {}): TableState => ({
  gameType: 'NLH', potMain: 40, potTotal: 60, bigBlind: 20, board: ['Ks', '6s', '9d'], heroCards: ['5c', '7c'],
  players: [seat({ isHero: true, ...hero }), seat({ bet: 20, ...villain })], ...over,
});

test('shows the required percentage, call and pot', () => {
  expect(describeTable(table())).toBe('Cần 25,0% để call 20 vào pot 60');
});

test('shows decimals with a comma', () => {
  expect(describeTable(table({ potMain: 0.75, potTotal: 1.25 }, {}, { bet: 0.5 }))).toBe('Cần 28,6% để call 0,5 vào pot 1,25');
});

test('says so when there is nothing to call', () => {
  expect(describeTable(table({ potTotal: 40 }, {}, { bet: 0 }))).toBe('Không có gì để call · pot 40');
});

test('marks the result as approximate when the two pots disagree', () => {
  expect(describeTable(table({ potTotal: 75 }))).toBe('≈ Cần 25,0% để call 20 vào pot 60');
});

test('does not flag a table that shows no total', () => {
  expect(describeTable(table({ potTotal: null }))).toBe('Cần 25,0% để call 20 vào pot 60');
});

test('uses the big blind as the minimum call only before the flop', () => {
  const short = { bet: 0 };
  expect(describeTable(table({ board: [], potMain: 0, potTotal: 0 }, {}, short))).toContain('call 20');
  expect(describeTable(table({ potTotal: 40 }, {}, short))).toContain('Không có gì để call');
});

test('names every part that could not be read', () => {
  expect(describeTable(table({ potMain: null }, { stack: null }, { bet: null })))
    .toBe('Không đọc được: pot, stack của bạn, cược');
  expect(describeTable(table({ board: [], bigBlind: null }))).toBe('Không đọc được: blind');
});

test.each([
  ['Đang chờ bàn chơi', null],
  ['Bạn chưa ngồi vào bàn', table({ players: [seat({})] })],
  ['Đang chờ ván mới', table({}, { inHand: false })],
  ['Chỉ hỗ trợ No Limit Hold\'em', table({ gameType: 'PLO' })],
])('shows %j', (text, state) => {
  expect(describeTable(state)).toBe(text);
});
