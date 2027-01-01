/** Every PokerNow selector and class name lives here. See PLAN.md 3.1 for what is confirmed. */
export const SELECTORS = {
  table: '.table',
  player: '.table-player:not(.table-player-seat)',
  stack: '.table-player-stack',
  bet: '.table-player-bet-value',
  playerCard: '.table-player-cards .card-container',
  boardCard: '.table-cards .card-container',
  winner: '.table-player.winner',
  cardValue: '.value',
  cardSuit: '.sub-suit',
  potMain: '.table-pot-size .main-value',
  potTotal: '.table-pot-size .add-on-container',
  amount: '.normal-value',
  gameType: '.game-infos .current-type',
  blinds: '.game-infos .blind-value .normal-value',
} as const;

export const CLASSES = {
  hero: 'you-player',
  turn: 'decision-current',
  fold: 'fold',
  check: 'check',
  faceUp: 'flipped',
} as const;
