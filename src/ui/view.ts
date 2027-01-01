import type { Analysis } from '../analyzer';
import type { Card, Suit } from '../core/cards';
import type { Spot } from '../core/equity';
import { type PotOdds, potOdds } from '../core/odds';
import type { TableState } from '../core/table';

const chips = (value: number) => String(Math.round(value * 100) / 100).replace('.', ',');
const percent = (value: number) => `${(value * 100).toFixed(1).replace('.', ',')}%`;

type Odds = PotOdds & { approx: boolean };

/** Pot odds, or the reason there are none. */
function oddsOf(table: TableState | null): Odds | string {
  if (!table) return 'Đang chờ bàn chơi';
  if (!isHoldem(table)) return "Chỉ hỗ trợ No Limit Hold'em";
  const hero = table.players.find(p => p.isHero);
  if (!hero) return 'Bạn chưa ngồi vào bàn';
  if (!hero.inHand || table.phase === 'over') return 'Đang chờ ván mới';
  if (table.phase === 'dealing') return 'Đang lật bài chung';

  const { potMain, potTotal, bigBlind } = table;
  const preflop = table.board?.length === 0;
  const opponents = table.players
    .filter(p => !p.isHero)
    .flatMap(p => (p.bet === null ? [] : [{ bet: p.bet, canAct: p.inHand && !p.allIn }]));
  const betsReadable = hero.bet !== null && opponents.length === table.players.length - 1;

  if (potMain === null || hero.stack === null || hero.bet === null || !betsReadable || (preflop && bigBlind === null)) {
    const missing = [
      potMain === null && 'pot',
      hero.stack === null && 'stack của bạn',
      !betsReadable && 'cược',
      preflop && bigBlind === null && 'blind',
    ].filter(Boolean);
    return `Không đọc được: ${missing.join(', ')}`;
  }

  const odds = potOdds({
    potMain,
    minimumBet: preflop ? bigBlind! : 0,
    hero: { bet: hero.bet, stack: hero.stack },
    opponents,
  });
  const expectedTotal = potMain + hero.bet + opponents.reduce((sum, o) => sum + o.bet, 0);
  return { ...odds, approx: potTotal !== null && Math.abs(expectedTotal - potTotal) > 0.01 };
}

/** One-line summary, used by the replay tool. */
export function describeTable(table: TableState | null): string {
  const odds = oddsOf(table);
  if (typeof odds === 'string') return odds;
  const { call, pot, needed } = odds;
  const approx = odds.approx ? '≈ ' : '';
  return needed === null
    ? `${approx}Không có gì để call · pot ${chips(pot)}`
    : `${approx}Cần ${percent(needed)} để call ${chips(call)} vào pot ${chips(pot)}`;
}

export interface PanelView {
  /** Why something is missing. */
  message: string | null;
  odds: { needed: string | null; detail: string } | null;
  win: { chance: number; win: string; tie: string; opponents: number } | null;
  /** Only on the river. */
  madeHand: string | null;
  /** Final hands before the river, most likely first. */
  hands: { name: string; chance: number; percent: string }[] | null;
  /** Next cards that raise the hand category, on the flop and turn. */
  outs: { name: string; percent: string; cards: { rank: string; suit: Suit }[] }[] | null;
}

const HAND_NAMES = ['High Card', 'Pair', 'Two Pair', 'Three of a Kind', 'Straight', 'Flush', 'Full House', 'Four of a Kind', 'Straight Flush'];

const isHoldem = (table: TableState) => table.gameType === null || table.gameType === 'NLH';
const isPlaying = (table: TableState) =>
  table.phase === 'playing' && isHoldem(table) && table.players.some(p => p.isHero && p.inHand);
const splitCard = (card: Card) => ({ rank: card[0] === 'T' ? '10' : card[0]!, suit: card[1] as Suit });
const smallPercent = (value: number) => (value < 0.001 ? '<0,1%' : percent(value));

/** Whole percent for simulated values; never rounds to a false 0% or 100%. */
function roughPercent(value: number): string {
  const rounded = Math.round(value * 100);
  if (rounded === 0 && value > 0) return '<1%';
  if (rounded === 100 && value < 1) return '>99%';
  return `${rounded}%`;
}

/** What to analyse, or `null` when hero has no hand to analyse. */
export function spotOf(table: TableState | null): Spot | null {
  if (!table || !isPlaying(table)) return null;
  const opponents = table.players.filter(p => !p.isHero && p.inHand).length;
  const { heroCards: hero, board } = table;
  return hero && board && opponents > 0 ? { hero, board, opponents } : null;
}

export function describePanel(table: TableState | null, analysis: Analysis | null): PanelView {
  const odds = oddsOf(table);
  const view: PanelView = { message: null, odds: null, win: null, madeHand: null, hands: null, outs: null };
  if (typeof odds === 'string') {
    view.message = odds;
  } else {
    const approx = odds.approx ? '≈ ' : '';
    view.odds = odds.needed === null
      ? { needed: null, detail: `Không có gì để call, pot ${approx}${chips(odds.pot)}` }
      : { needed: approx + percent(odds.needed), detail: `Call ${chips(odds.call)} vào pot ${chips(odds.pot)}` };
  }
  if (!analysis) {
    if (table && isPlaying(table)) {
      if (!table.heroCards) view.message = 'Không đọc được bài của bạn';
      else if (!table.board) view.message = 'Không tính xác suất: bài chung bất thường';
    }
    return view;
  }

  const { spot, tally, final, outs } = analysis;
  const chance = tally.wins / tally.trials;
  view.win = { chance, win: roughPercent(chance), tie: roughPercent(tally.ties / tally.trials), opponents: spot.opponents };

  const hands = final.counts
    .map((count, category) => ({ name: HAND_NAMES[category]!, chance: count / final.total }))
    .filter(h => h.chance > 0)
    .sort((a, b) => b.chance - a.chance);
  if (spot.board.length === 5) view.madeHand = hands[0]!.name;
  else view.hands = hands.map(h => ({ ...h, percent: smallPercent(h.chance) }));

  view.outs = outs && outs.improvements.map(({ category, cards }) => ({
    name: HAND_NAMES[category]!, percent: percent(cards.length / outs.unseen), cards: cards.map(splitCard),
  }));
  return view;
}
