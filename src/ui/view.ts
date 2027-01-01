import type { Analysis } from '../analyzer';
import type { Card, Suit } from '../core/cards';
import type { Spot } from '../core/equity';
import { potOdds } from '../core/odds';
import type { TableState } from '../core/table';

const chips = (value: number) => String(Math.round(value * 100) / 100).replace('.', ',');
const percent = (value: number) => `${(value * 100).toFixed(1).replace('.', ',')}%`;

export function describeTable(table: TableState | null): string {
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

  const { call, pot, needed } = potOdds({
    potMain,
    minimumBet: preflop ? bigBlind! : 0,
    hero: { bet: hero.bet, stack: hero.stack },
    opponents,
  });
  const expectedTotal = potMain + hero.bet + opponents.reduce((sum, o) => sum + o.bet, 0);
  const approx = potTotal !== null && Math.abs(expectedTotal - potTotal) > 0.01 ? '≈ ' : '';
  return needed === null
    ? `${approx}Không có gì để call · pot ${chips(pot)}`
    : `${approx}Cần ${percent(needed)} để call ${chips(call)} vào pot ${chips(pot)}`;
}

export interface Row { text: string; tooltip?: string }
export interface Section { heading?: Row; rows: Row[] }

const HAND_NAMES = ['High Card', 'Pair', 'Two Pair', 'Three of a Kind', 'Straight', 'Flush', 'Full House', 'Four of a Kind', 'Straight Flush'];
const SUIT_SYMBOLS = { c: '♣', d: '♦', h: '♥', s: '♠' };
const WIN_TOOLTIP = 'Coi bài đối thủ là ngẫu nhiên. Người cược hoặc raise thường có bài tốt hơn, '
  + 'nên khả năng thắng thực tế thường thấp hơn số này.';
const OUTS_TOOLTIP = 'Lên loại bài không chắc là thắng. Ví dụ bài chung ra đôi thì đối thủ cũng có đôi đó.';
/** Rarer hands share one row. */
const OWN_ROW = 0.1;

const isHoldem = (table: TableState) => table.gameType === null || table.gameType === 'NLH';
const isPlaying = (table: TableState) =>
  table.phase === 'playing' && isHoldem(table) && table.players.some(p => p.isHero && p.inHand);
const cardName = (card: Card) => `${card[0] === 'T' ? '10' : card[0]}${SUIT_SYMBOLS[card[1] as Suit]}`;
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

export function describePanel(table: TableState | null, analysis: Analysis | null): Section[] {
  const status: Row = { text: describeTable(table) };
  if (!analysis) {
    const playing = table && isPlaying(table);
    if (playing && !table.heroCards) return [{ rows: [{ text: 'Không đọc được bài của bạn' }, status] }];
    if (playing && !table.board) return [{ rows: [{ text: 'Không tính xác suất: bài chung bất thường' }, status] }];
    return [{ rows: [status] }];
  }

  const { spot, tally, final, outs } = analysis;
  const sections: Section[] = [{
    rows: [
      { text: `Thắng ${roughPercent(tally.wins / tally.trials)} · Hòa ${roughPercent(tally.ties / tally.trials)}`, tooltip: WIN_TOOLTIP },
      { text: `vs ${spot.opponents} đối thủ, bài ngẫu nhiên`, tooltip: WIN_TOOLTIP },
      status,
    ],
  }];

  const hands = final.counts
    .map((count, category) => ({ name: HAND_NAMES[category]!, chance: count / final.total }))
    .filter(h => h.chance > 0)
    .sort((a, b) => b.chance - a.chance);
  if (spot.board.length === 5) {
    sections.push({ heading: { text: 'Bài của bạn' }, rows: hands.map(h => ({ text: h.name })) });
  } else {
    const label = (h: (typeof hands)[number]) => `${h.name} ${smallPercent(h.chance)}`;
    const rare = hands.filter(h => h.chance < OWN_ROW).map(label).join(' · ');
    const rows = hands.filter(h => h.chance >= OWN_ROW).map(h => ({ text: label(h) }));
    sections.push({ heading: { text: 'Khi ra đủ 5 lá' }, rows: rare ? [...rows, { text: rare }] : rows });
  }

  if (outs) {
    const rows = outs.improvements.map(({ category, cards }) => ({
      text: `${HAND_NAMES[category]}: ${cards.length} lá · ${percent(cards.length / outs.unseen)}`,
      tooltip: cards.map(cardName).join(' '),
    }));
    sections.push({
      heading: { text: 'Lá kế tiếp giúp lên bài', tooltip: OUTS_TOOLTIP },
      rows: rows.length ? rows : [{ text: 'Không có lá nào' }],
    });
  }
  return sections;
}
