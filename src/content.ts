import { readTable } from './adapter/dom-reader';
import { type Analysis, createAnalyzer } from './analyzer';
import type { TableState } from './core/table';
import { createPanel, type Position } from './ui/panel';
import { describePanel, spotOf } from './ui/view';

async function start(): Promise<void> {
  const saved = await chrome.storage.local.get({ hidden: false, position: { x: 12, y: 12 } });
  let hidden = saved.hidden as boolean;

  const panel = createPanel(saved.position as Position, {
    hide: () => setHidden(true),
    move: position => void chrome.storage.local.set({ position }),
  });

  let table: TableState | null = null;
  let analysis: Analysis | null = null;
  const show = () => panel.setContent(describePanel(table, analysis));
  const analyzer = createAnalyzer(result => {
    analysis = result;
    show();
  });

  let scheduled = false;
  const render = () => {
    scheduled = false;
    if (hidden) return;
    table = readTable(document);
    analyzer.update(spotOf(table));
    show();
  };
  // Watching the whole document covers a table that appears late or is replaced.
  new MutationObserver(() => {
    if (hidden || scheduled) return;
    scheduled = true;
    requestAnimationFrame(render);
  }).observe(document.documentElement, {
    subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class'],
  });

  function setHidden(value: boolean): void {
    hidden = value;
    if (hidden) analyzer.update(null);
    render();
    panel.setHidden(hidden);
    void chrome.storage.local.set({ hidden });
  }

  addEventListener('keydown', event => {
    if (event.code !== 'KeyH' || !event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) setHidden(!hidden);
  }, { capture: true });

  render();
  panel.setHidden(hidden);
}

void start();
