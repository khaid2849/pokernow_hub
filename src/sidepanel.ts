import { type Analysis, createAnalyzer } from './analyzer';
import type { TableState } from './core/table';
import { renderPanel } from './ui/panel';
import { describePanel, spotOf } from './ui/view';

const NO_TABLE = 'Mở một bàn PokerNow trong tab này. Nếu đang ở trong bàn, hãy tải lại trang (F5).';

const root = document.querySelector('main')!;
let port: chrome.runtime.Port | null = null;
let table: TableState | null = null;
let analysis: Analysis | null = null;

const show = () => {
  const view = describePanel(table, analysis);
  renderPanel(root, port ? view : { ...view, message: NO_TABLE });
};
const analyzer = createAnalyzer(result => {
  analysis = result;
  show();
});
function update(next: TableState | null): void {
  table = next;
  analyzer.update(spotOf(table));
  show();
}

function connect(tabId: number): void {
  port?.disconnect();
  const current = chrome.tabs.connect(tabId);
  port = current;
  current.onMessage.addListener((next: TableState | null) => {
    if (port === current) update(next);
  });
  current.onDisconnect.addListener(() => {
    void chrome.runtime.lastError; // Tabs without a content script refuse the connection.
    if (port !== current) return;
    port = null;
    update(null);
  });
  update(null);
}

async function start(): Promise<void> {
  const { id: windowId } = await chrome.windows.getCurrent();
  chrome.tabs.onActivated.addListener(tab => {
    if (tab.windowId === windowId) connect(tab.tabId);
  });
  chrome.runtime.onMessage.addListener((_, { tab }) => {
    if (tab?.id !== undefined && tab.active && tab.windowId === windowId) connect(tab.id);
  });
  const [active] = await chrome.tabs.query({ active: true, windowId });
  if (active?.id !== undefined) connect(active.id);
}

void start();
