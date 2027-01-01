import { expect, test } from 'vitest';
import type { SeatState, TableState } from '../../src/core/table';
import type { Analysis } from '../../src/analyzer';
import { finalHands, nextCardOuts } from '../../src/core/draws';
import { describePanel, describeTable, spotOf } from '../../src/ui/view';
import { cards } from './helpers';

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

const analysis = (hero: string, board: string, opponents = 1): Analysis => {
  const h = cards(hero), b = cards(board);
  return {
    spot: { hero: h, board: b, opponents },
    tally: { trials: 10000, wins: 7031, ties: 72, counts: [0, 3598, 3967, 1177, 122, 196, 855, 84, 1] },
    final: b.length ? finalHands(h, b) : { total: 10000, counts: [0, 3598, 3967, 1177, 122, 196, 855, 84, 1] },
    outs: b.length === 3 || b.length === 4 ? nextCardOuts(h, b) : null,
  };
};
const text = (sections: ReturnType<typeof describePanel>) =>
  sections.map(s => [...(s.heading ? [`# ${s.heading.text}`] : []), ...s.rows.map(r => r.text)]);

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
  ['the game is not hold\'em', table({ gameType: 'PLO' })],
  ['every opponent folded', table({}, {}, { inHand: false })],
])('there is no spot when %s', (_, state) => {
  expect(spotOf(state)).toBeNull();
});

test('describes the flop like the example in PLAN.md', () => {
  const a = analysis('Ah Kh', '2h 7h 9c');
  const sections = describePanel(table({ heroCards: cards('Ah Kh'), board: cards('2h 7h 9c') }), a);
  expect(text(sections)).toEqual([
    ['Thắng 70% · Hòa 1%', 'vs 1 đối thủ, bài ngẫu nhiên', 'Cần 25,0% để call 20 vào pot 60'],
    ['# Khi ra đủ 5 lá', 'Thùng 35,0%', 'Đôi 33,3%', 'Mậu thầu 23,3%', 'Hai đôi 7,2% · Sám cô 1,2%'],
    ['# Lá kế tiếp giúp lên bài', 'Thùng: 9 lá · 19,1%', 'Đôi: 14 lá · 29,8%'],
  ]);
  expect(sections[2]!.rows[0]!.tooltip).toBe('3♥ 4♥ 5♥ 6♥ 8♥ 9♥ 10♥ J♥ Q♥');
  expect(sections[0]!.rows[0]!.tooltip).toContain('ngẫu nhiên');
});

test('lists the helping cards in the tooltip', () => {
  const sections = describePanel(table(), analysis('7s 7d', '7h Kc 2d'));
  expect(sections[2]!.rows.map(r => r.tooltip)).toEqual(['7♣', '2♣ 2♥ 2♠ K♦ K♥ K♠']);
});

test('keeps tiny chances visible before the flop and has no next-card section', () => {
  const sections = text(describePanel(table({ board: [] }), analysis('As Ah', '')));
  expect(sections).toHaveLength(2);
  expect(sections[1]!.at(-1)).toBe('Cù lũ 8,6% · Thùng 2,0% · Sảnh 1,2% · Tứ quý 0,8% · Thùng phá sảnh <0,1%');
});

test('shows only the made hand on the river', () => {
  const sections = text(describePanel(table(), analysis('Ah Kh', '2h 7h 9c 3s Kd')));
  expect(sections.slice(1)).toEqual([['# Bài của bạn', 'Đôi']]);
});

test('says so when no card improves the hand', () => {
  const sections = text(describePanel(table(), analysis('As Ks', 'Qs Js Ts')));
  expect(sections[2]).toEqual(['# Lá kế tiếp giúp lên bài', 'Không có lá nào']);
});

test('does not round a near certainty to 0% or 100%', () => {
  const a = analysis('Ah Kh', '2h 7h 9c');
  a.tally = { ...a.tally, wins: 9990, ties: 10 };
  expect(describePanel(table(), a)[0]!.rows[0]!.text).toBe('Thắng >99% · Hòa <1%');
});

test('explains missing probabilities and keeps the pot odds', () => {
  const odds = 'Cần 25,0% để call 20 vào pot 60';
  expect(text(describePanel(table({ heroCards: null }), null))).toEqual([['Không đọc được bài của bạn', odds]]);
  expect(text(describePanel(table({ board: null }), null))).toEqual([['Không tính xác suất: bài chung bất thường', odds]]);
});

test('shows only the status while waiting', () => {
  expect(text(describePanel(table({ heroCards: null }, { inHand: false }), null))).toEqual([['Đang chờ ván mới']]);
});
