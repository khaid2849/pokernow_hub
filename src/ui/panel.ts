import type { Row, Section } from './view';

export interface Position { x: number; y: number }

const STYLE = `
  .panel {
    position: fixed; z-index: 2147483647; box-sizing: border-box; width: 280px; max-width: 100vw;
    max-height: 100vh; overflow-y: auto;
    padding: 8px 10px;
    font: 14px/1.4 system-ui, sans-serif; color: #f2f2f2; background: #1c1f24;
    border: 1px solid #4a505a; border-radius: 6px; cursor: move; user-select: none; touch-action: none;
  }
  .panel[hidden] { display: none; }
  section + section { margin-top: 6px; padding-top: 6px; border-top: 1px solid #4a505a; }
  h2 { margin: 0; font: inherit; font-size: 12px; color: #aab1bc; }
  .lead { font-size: 17px; font-weight: 600; }
  [title] { cursor: help; }
  button {
    float: right; margin-left: 8px;
    font: inherit; color: inherit; background: #343a43; border: 0; border-radius: 4px;
    padding: 2px 8px; cursor: pointer;
  }
`;

export interface Panel {
  setContent(sections: Section[]): void;
  setHidden(hidden: boolean): void;
}

export function createPanel(start: Position, on: { hide(): void; move(position: Position): void }): Panel {
  const host = document.createElement('div');
  host.id = 'pokernow-odds';
  const shadow = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = STYLE;
  const panel = document.createElement('div');
  panel.className = 'panel';
  panel.hidden = true;
  const content = document.createElement('div');
  const hide = document.createElement('button');
  hide.type = 'button';
  hide.textContent = 'Ẩn';
  hide.title = 'Alt+H để hiện lại';
  hide.addEventListener('click', on.hide);
  panel.append(hide, content);
  shadow.append(style, panel);
  document.body.append(host);

  let shown = '';
  let position = start;
  const place = () => {
    const { width, height } = panel.getBoundingClientRect();
    const x = Math.max(0, Math.min(position.x, innerWidth - width));
    const y = Math.max(0, Math.min(position.y, innerHeight - height));
    panel.style.left = `${x}px`;
    panel.style.top = `${y}px`;
    return { x, y };
  };
  addEventListener('resize', place);

  let grab: Position | null = null;
  panel.addEventListener('pointerdown', event => {
    if (event.button !== 0 || event.target === hide) return;
    const box = panel.getBoundingClientRect();
    grab = { x: event.clientX - box.x, y: event.clientY - box.y };
    panel.setPointerCapture(event.pointerId);
  });
  panel.addEventListener('pointermove', event => {
    if (!grab) return;
    position = { x: event.clientX - grab.x, y: event.clientY - grab.y };
    place();
  });
  panel.addEventListener('lostpointercapture', () => {
    if (!grab) return;
    grab = null;
    position = place();
    on.move(position);
  });

  return {
    setContent(sections) {
      // Rebuilding identical content would close an open tooltip.
      const key = JSON.stringify(sections);
      if (key === shown) return;
      shown = key;
      content.replaceChildren(...sections.map(renderSection));
      place();
    },
    setHidden(hidden) {
      panel.hidden = hidden;
      if (!hidden) place();
    },
  };
}

function renderSection({ heading, rows }: Section, index: number): HTMLElement {
  const section = document.createElement('section');
  if (heading) section.append(renderRow('h2', heading));
  section.append(...rows.map(row => renderRow('div', row)));
  if (index === 0) section.querySelector('div')?.classList.add('lead');
  return section;
}

function renderRow(tag: 'h2' | 'div', { text, tooltip }: Row): HTMLElement {
  const element = document.createElement(tag);
  element.textContent = text;
  if (tooltip) element.title = tooltip;
  return element;
}
