import { potOdds } from '../core/odds';
import type { TableState } from '../core/table';

const chips = (value: number) => String(Math.round(value * 100) / 100).replace('.', ',');
const percent = (value: number) => `${(value * 100).toFixed(1).replace('.', ',')}%`;

export function describeTable(table: TableState | null): string {
  if (!table) return 'Đang chờ bàn chơi';
  if (table.gameType !== null && table.gameType !== 'NLH') return "Chỉ hỗ trợ No Limit Hold'em";
  const hero = table.players.find(p => p.isHero);
  if (!hero) return 'Bạn chưa ngồi vào bàn';
  if (!hero.inHand) return 'Đang chờ ván mới';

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
