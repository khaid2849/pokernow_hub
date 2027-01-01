import type { Card } from '../core/cards';
import type { SeatState, TableState } from '../core/table';
import { CLASSES, SELECTORS } from './selectors';

/** First number in the text: "400 +1200" is a stack of 400 being paid 1200. */
export function parseAmount(text: string): number | null {
  const match = text.replaceAll(',', '').match(/\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : null;
}

export function readTable(root: ParentNode): TableState | null {
  const table = root.querySelector(SELECTORS.table);
  if (!table) return null;

  const hero = table.querySelector(`.${CLASSES.hero}`);
  const heroCards = hero ? readCards(hero.querySelectorAll(`${SELECTORS.playerCard}.${CLASSES.faceUp}`)) : null;
  const boardCards = [...table.querySelectorAll(SELECTORS.boardCard)];
  const faceUp = boardCards.filter(card => card.classList.contains(CLASSES.faceUp));
  // The flop arrives face down and is turned over card by card.
  const dealing = boardCards.length > faceUp.length && faceUp.length < 3;
  const board = dealing ? null : readCards(faceUp);
  const bigBlind = root.querySelectorAll(SELECTORS.blinds)[1];

  return {
    phase: table.querySelector(SELECTORS.winner) ? 'over' : dealing ? 'dealing' : 'playing',
    gameType: root.querySelector(SELECTORS.gameType)?.textContent?.trim() || null,
    potMain: readAmount(table.querySelector(SELECTORS.potMain)),
    potTotal: readAmount(table.querySelector(SELECTORS.potTotal)),
    bigBlind: bigBlind ? parseAmount(bigBlind.textContent ?? '') : null,
    board: board && [0, 3, 4, 5].includes(board.length) ? board : null,
    heroCards: heroCards?.length === 2 ? heroCards : null,
    players: [...table.querySelectorAll(SELECTORS.player)].map(readSeat),
  };
}

function readSeat(seat: Element): SeatState {
  const stackElement = seat.querySelector(SELECTORS.stack);
  const stack = /all.?in/i.test(stackElement?.textContent ?? '') ? 0 : readAmount(stackElement);
  const inHand = !seat.classList.contains(CLASSES.fold) && seat.querySelector(SELECTORS.playerCard) !== null;
  return {
    stack,
    bet: readBet(seat.querySelector(SELECTORS.bet)),
    isHero: seat.classList.contains(CLASSES.hero),
    inHand,
    isTurn: seat.classList.contains(CLASSES.turn),
    allIn: inHand && stack === 0,
  };
}

function readBet(element: Element | null): number | null {
  if (!element || element.classList.contains(CLASSES.check) || !element.textContent?.trim()) return 0;
  return readAmount(element);
}

function readAmount(element: Element | null): number | null {
  return parseAmount(element?.querySelector(SELECTORS.amount)?.textContent ?? '');
}

/** `null` if any card is unreadable or repeated. */
function readCards(elements: Iterable<Element>): Card[] | null {
  const cards: Card[] = [];
  for (const element of elements) {
    const value = element.querySelector(SELECTORS.cardValue)?.textContent?.trim().replace('10', 'T') ?? '';
    const suit = element.querySelector(SELECTORS.cardSuit)?.textContent?.trim() ?? '';
    if (!/^[2-9TJQKA]$/.test(value) || !/^[cdhs]$/.test(suit)) return null;
    cards.push(`${value}${suit}` as Card);
  }
  return new Set(cards).size === cards.length ? cards : null;
}
