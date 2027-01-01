import { expect, test } from 'vitest';
import type { SeatState, TableState } from '../../src/core/table';
import type { Analysis } from '../../src/analyzer';
import { finalHands, nextCardOuts } from '../../src/core/draws';
import { describePanel, describeTable, spotOf } from '../../src/ui/view';
import { cards } from './helpers';

const seat = (over: Partial<SeatState>): SeatState =>
  ({ stack: 980, bet: 0, isHero: false, inHand: true, isTurn: false, allIn: false, ...over });
const table = (over: Partial<TableState> = {}, hero: Partial<SeatState> = {}, villain: Partial<SeatState> = {}): TableState => ({
  phase: 'playing', gameType: 'NLH', potMain: 40, potTotal: 60, bigBlind: 20, board: ['Ks', '6s', '9d'], heroCards: ['5c', '7c'],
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
  ['Đang chờ ván mới', table({ phase: 'over' })],
  ['Đang lật bài chung', table({ phase: 'dealing', board: null })],
  ['Chỉ hỗ trợ No Limit Hold\'em', table({ gameType: 'PLO' })],
])('shows %j', (text, state) => {
  expect(describeTable(state)).toBe(text);
});

const analysis = (hero: string, board: string, opponents = 1): Analysis => {
  const h = cards(hero), b = cards(board);
  return {
    spot: { hero: h, board: b, opponents },
    tally: { trials: 10000, wins: 7031, ties: 72, counts: [0, 3598, 3967, 1177, 122, 196, 855, 84, 1] },
    final: b.length ? finalHands(h, b) : { total: 10000, counts: [0, 3598, 3967, 1177, 122, 196, 855, 84, 1] },
    outs: b.length === 3 || b.length === 4 ? nextCardOuts(h, b) : null,
  };
};
test('the spot holds the cards and the opponents still in the hand', () => {
  const state = table();
  state.players.push(seat({ inHand: false }), seat({ allIn: true, stack: 0 }));
  expect(spotOf(state)).toEqual({ hero: ['5c', '7c'], board: ['Ks', '6s', '9d'], opponents: 2 });
});

test.each([
  ['there is no table', null],
  ['hero folded', table({}, { inHand: false })],
  ['hero cards are unreadable', table({ heroCards: null })],
  ['the board is abnormal', table({ board: null })],
  ['the flop is being dealt', table({ phase: 'dealing', board: null })],
  ['the hand is over', table({ phase: 'over' })],
  ['the game is not hold\'em', table({ gameType: 'PLO' })],
  ['every opponent folded', table({}, {}, { inHand: false })],
])('there is no spot when %s', (_, state) => {
  expect(spotOf(state)).toBeNull();
});

test('describes the flop', () => {
  const view = describePanel(table({ heroCards: cards('Ah Kh'), board: cards('2h 7h 9c') }), analysis('Ah Kh', '2h 7h 9c'));
  expect(view).toMatchObject({
    message: null,
    odds: { needed: '25,0%', detail: 'Call 20 vào pot 60' },
    win: { chance: 0.7031, win: '70%', tie: '1%', opponents: 1 },
    madeHand: null,
  });
  expect(view.hands!.map(h => [h.name, h.percent])).toEqual([
    ['Flush', '35,0%'], ['Pair', '33,3%'], ['High Card', '23,3%'], ['Two Pair', '7,2%'], ['Three of a Kind', '1,2%'],
  ]);
  expect(view.hands![0]!.chance).toBeCloseTo(378 / 1081);
  expect(view.outs!.map(o => [o.name, o.percent, o.cards.length])).toEqual([['Flush', '19,1%', 9], ['Pair', '29,8%', 14]]);
});

test('lists the helping cards, with tens written as 10', () => {
  expect(describePanel(table(), analysis('7s 7d', '7h Kc 2d')).outs![0]!.cards).toEqual([{ rank: '7', suit: 'c' }]);
  const ranks = describePanel(table(), analysis('Ah Kh', '2h 7h 9c')).outs![0]!.cards.map(c => c.rank);
  expect(ranks).toEqual(['3', '4', '5', '6', '8', '9', '10', 'J', 'Q']);
});

test('keeps tiny chances visible before the flop and has no next-card section', () => {
  const view = describePanel(table({ board: [] }), analysis('As Ah', ''));
  expect(view.hands!.at(-1)).toMatchObject({ name: 'Straight Flush', percent: '<0,1%' });
  expect(view.outs).toBeNull();
});

test('shows only the made hand on the river', () => {
  expect(describePanel(table(), analysis('Ah Kh', '2h 7h 9c 3s Kd'))).toMatchObject({ madeHand: 'Pair', hands: null, outs: null });
});

test('has an empty list when no card improves the hand', () => {
  expect(describePanel(table(), analysis('As Ks', 'Qs Js Ts')).outs).toEqual([]);
});

test('does not round a near certainty to 0% or 100%', () => {
  const a = analysis('Ah Kh', '2h 7h 9c');
  a.tally = { ...a.tally, wins: 9990, ties: 10 };
  expect(describePanel(table(), a).win).toMatchObject({ win: '>99%', tie: '<1%' });
});

test('describes the pot when there is nothing to call', () => {
  expect(describePanel(table({ potTotal: 40 }, {}, { bet: 0 }), null).odds).toEqual({ needed: null, detail: 'Không có gì để call, pot 40' });
});

test('marks approximate odds', () => {
  expect(describePanel(table({ potTotal: 75 }), null).odds!.needed).toBe('≈ 25,0%');
});

test('explains missing probabilities and keeps the pot odds', () => {
  const odds = { needed: '25,0%', detail: 'Call 20 vào pot 60' };
  expect(describePanel(table({ heroCards: null }), null)).toMatchObject({ message: 'Không đọc được bài của bạn', odds, win: null });
  expect(describePanel(table({ board: null }), null)).toMatchObject({ message: 'Không tính xác suất: bài chung bất thường', odds });
});

test('explains missing pot odds and keeps the probabilities', () => {
  const view = describePanel(table({ potMain: null }), analysis('Ah Kh', '2h 7h 9c'));
  expect(view).toMatchObject({ message: 'Không đọc được: pot', odds: null, win: { win: '70%' } });
});

test.each([
  ['Đang chờ ván mới', table({ heroCards: null }, { inHand: false })],
  ['Đang chờ ván mới', table({ phase: 'over' })],
  ['Đang lật bài chung', table({ phase: 'dealing', board: null })],
])('shows only %j while waiting', (message, state) => {
  expect(describePanel(state, null)).toEqual({ message, odds: null, win: null, madeHand: null, hands: null, outs: null });
});
