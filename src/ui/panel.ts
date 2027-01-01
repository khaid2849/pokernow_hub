import type { Suit } from '../core/cards';
import type { PanelView } from './view';

const SUITS: Record<Suit, string> = { c: '♣', d: '♦', h: '♥', s: '♠' };

export function renderPanel(root: HTMLElement, view: PanelView): void {
  const { message, odds, win, madeHand, hands, outs } = view;
  const sections: HTMLElement[] = [];
  if (message) sections.push(element('p', 'message', message));
  if (win) {
    sections.push(section('Khả năng thắng',
      figure(win.win, `Hòa ${win.tie}`),
      bar(win.chance),
      element('p', 'note', `Trước ${win.opponents} đối thủ cầm bài ngẫu nhiên. Người cược lớn thường có bài tốt hơn, nên thực tế thường thấp hơn.`)));
  }
  if (odds) sections.push(section('Cần thắng để hòa vốn', odds.needed === null ? element('p', 'plain', odds.detail) : figure(odds.needed, odds.detail)));
  if (madeHand) sections.push(section('Bài của bạn', element('p', 'made', madeHand)));
  if (hands) {
    sections.push(section('Khi ra đủ 5 lá', list('hands', hands.map(h =>
      [element('span', 'name', h.name), bar(h.chance), element('span', 'percent', h.percent)]))));
  }
  if (outs) {
    sections.push(section('Lá kế tiếp giúp lên bài', outs.length
      ? list('outs', outs.map(o => [
        element('span', 'name', o.name),
        element('span', 'count', `${o.cards.length} lá`),
        element('span', 'percent', o.percent),
        cards(o.cards),
      ]))
      : element('p', 'note', 'Không có lá nào')));
  }
  root.replaceChildren(...sections);
}

function element(tag: string, className: string, content: string | Node[]): HTMLElement {
  const node = document.createElement(tag);
  node.className = className;
  if (typeof content === 'string') node.textContent = content;
  else node.append(...content);
  return node;
}

const section = (title: string, ...content: Node[]) => element('section', '', [element('h2', '', title), ...content]);

const figure = (value: string, detail: string) =>
  element('p', 'figure', [element('strong', '', value), document.createTextNode(' '), element('span', '', detail)]);

const list = (className: string, rows: Node[][]) => element('ul', className, rows.map(row => element('li', '', row)));

/** Decorative: the percentage is always written next to it. */
function bar(chance: number): HTMLElement {
  const fill = element('span', '', '');
  fill.style.width = `${chance * 100}%`;
  const track = element('span', 'bar', [fill]);
  track.ariaHidden = 'true';
  return track;
}

const cards = (items: { rank: string; suit: Suit }[]) => element('span', 'cards', items.map(({ rank, suit }) =>
  element('span', suit === 'h' || suit === 'd' ? 'card red' : 'card', rank + SUITS[suit])));
