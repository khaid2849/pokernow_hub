import { readFileSync } from 'node:fs';
import { beforeEach, expect, test } from 'vitest';
import { parseAmount, readTable } from '../../src/adapter/dom-reader';

const load = (name: string) => {
  document.body.innerHTML = readFileSync(`test/fixtures/table/${name}.html`, 'utf8');
};
const read = () => readTable(document)!;
const el = (selector: string) => document.querySelector(selector)!;

beforeEach(() => load('flop-bet'));

test.each([
  ['1,000', 1000], ['400 +1200', 400], ['0.25', 0.25], ['1,234.5', 1234.5], ['', null], ['abc', null],
])('parses amount %j as %j', (text, expected) => {
  expect(parseAmount(text)).toBe(expected);
});

test('reads the preflop page', () => {
  load('preflop');
  expect(read()).toEqual({
    gameType: 'NLH', potMain: 0, potTotal: 40, bigBlind: 20, board: [], heroCards: ['5c', '7c'],
    players: [
      { stack: 980, bet: 20, isHero: true, inHand: true, isTurn: true, allIn: false },
      { stack: 980, bet: 20, isHero: false, inHand: true, isTurn: false, allIn: false },
    ],
  });
});

test('reads the flop page, with a check counted as a zero bet', () => {
  expect(read()).toEqual({
    gameType: 'NLH', potMain: 40, potTotal: 60, bigBlind: 20, board: ['Ks', '6s', '9d'], heroCards: ['5c', '7c'],
    players: [
      { stack: 980, bet: 0, isHero: true, inHand: true, isTurn: true, allIn: false },
      { stack: 960, bet: 20, isHero: false, inHand: true, isTurn: false, allIn: false },
    ],
  });
});

test('returns null when there is no table', () => {
  document.body.innerHTML = '';
  expect(readTable(document)).toBeNull();
});

test('returns null for amounts it cannot read', () => {
  el('.main-value').innerHTML = '';
  el('.table-player-2 .table-player-stack').innerHTML = '';
  el('.table-player-2 .table-player-bet-value').innerHTML = '???';
  const state = read();
  expect(state.potMain).toBeNull();
  expect(state.players[1]).toMatchObject({ stack: null, bet: null });
});

test('treats a missing bet element as no bet', () => {
  el('.table-player-2 .table-player-bet-value').remove();
  expect(read().players[1]!.bet).toBe(0);
});

test('reads an all-in stack as zero', () => {
  el('.table-player-2 .table-player-stack').textContent = 'All In';
  expect(read().players[1]).toMatchObject({ stack: 0, allIn: true });
});

test('a folded player and a player without cards are not in the hand', () => {
  el('.table-player-2').classList.add('fold');
  el('.you-player .table-player-cards').innerHTML = '';
  expect(read().players.map(p => p.inHand)).toEqual([false, false]);
  expect(read().heroCards).toBeNull();
});

test('skips empty seats', () => {
  el('.table-player-2').classList.add('table-player-seat');
  expect(read().players).toHaveLength(1);
});

test.each(['10', 'T'])('reads a ten written as %s', text => {
  el('.table-cards .value').textContent = text;
  expect(read().board).toEqual(['Ts', '6s', '9d']);
});

test('rejects a board with a repeated card', () => {
  const second = document.querySelectorAll('.table-cards .value')[1]!;
  second.textContent = 'K';
  expect(read().board).toBeNull();
});

test('rejects a board with an impossible number of cards', () => {
  el('.table-cards .card-container').remove();
  expect(read().board).toBeNull();
});
