import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { type BrowserContext, chromium, test as base, expect, type Page } from '@playwright/test';

const fixture = (name: string) => readFileSync(`test/fixtures/table/${name}.html`, 'utf8');
const page = (body: string) => `<!doctype html><meta charset="utf-8"><body><div id="app">${body}</div></body>`;
const COM = 'https://www.pokernow.com/games/test';
const CLUB = 'https://www.pokernow.club/games/test';

const test = base.extend<{ context: BrowserContext; panel: Page; requests: string[]; errors: string[] }>({
  requests: async ({}, use) => use([]),
  errors: async ({}, use) => use([]),
  context: async ({ requests, errors }, use) => {
    const dist = resolve('dist');
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`],
    });
    context.on('console', m => m.type() === 'error' && errors.push(m.text()));
    context.on('weberror', e => errors.push(e.error().message));
    await context.route(/^https?:/, route => {
      requests.push(route.request().url());
      return route.fulfill({ contentType: 'text/html', body: page(fixture('flop-bet')) });
    });
    await use(context);
    await context.close();
  },
  // The panel page in its own tab: it follows the active tab exactly like the real side panel.
  panel: async ({ context }, use) => {
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
    const panel = await context.newPage();
    await panel.goto(`chrome-extension://${new URL(worker.url()).host}/sidepanel.html`);
    await expect(panel.locator('main')).toContainText('Mở một bàn PokerNow');
    await use(panel);
  },
  page: async ({ context, panel: _ }, use) => use(await context.newPage()),
});

const FLOP = 'Call 20 vào pot 60';
const show = (p: Page, name: string) =>
  p.evaluate(html => { document.querySelector('#app')!.innerHTML = html; }, fixture(name));

for (const url of [COM, CLUB]) {
  test(`shows the table on ${new URL(url).host} without requests, errors or page changes`, async ({ page, panel, requests, errors }) => {
    await page.goto(url);
    await expect(panel.locator('main')).toContainText('25,0%');
    await expect(panel.locator('main')).toContainText(FLOP);
    await expect(page.locator('body > *')).toHaveCount(1);
    expect(requests.filter(r => !r.endsWith('/favicon.ico'))).toEqual([url]);
    expect(errors).toEqual([]);
  });
}

test('updates when the table changes or is replaced', async ({ page, panel }) => {
  await page.goto(COM);
  await expect(panel.locator('main')).toContainText(FLOP);
  await page.locator('.table-player-2 .table-player-bet-value .normal-value').evaluate(e => { e.firstChild!.nodeValue = '40'; });
  await expect(panel.locator('main')).toContainText('Call 40 vào pot 80');
  await show(page, 'preflop');
  await expect(panel.locator('main')).toContainText('Không có gì để call, pot 40');
});

test('works when the table appears 5 seconds late', async ({ page, panel }) => {
  await page.goto(COM);
  await page.evaluate(() => { document.querySelector('#app')!.innerHTML = ''; });
  await expect(panel.locator('main')).toHaveText('Đang chờ bàn chơi');
  await page.waitForTimeout(5000);
  await show(page, 'flop-bet');
  await expect(panel.locator('main')).toContainText(FLOP);
});

test('follows the active tab, a reload and leaving the table', async ({ context, page, panel }) => {
  await page.goto(COM);
  await expect(panel.locator('main')).toContainText(FLOP);
  const other = await context.newPage();
  await expect(panel.locator('main')).toContainText('Mở một bàn PokerNow');
  await other.goto(CLUB);
  await show(other, 'preflop');
  await expect(panel.locator('main')).toContainText('pot 40');
  await page.bringToFront();
  await expect(panel.locator('main')).toContainText(FLOP);
  await page.reload();
  await expect(panel.locator('main')).toContainText(FLOP);
  await page.goto('https://www.pokernow.com/');
  await expect(panel.locator('main')).toHaveText(/^Mở một bàn PokerNow/);
});

test('shows probabilities and updates them when a board card comes', async ({ page, panel }) => {
  await page.goto(COM);
  await expect(panel.locator('main')).toContainText('Trước 1 đối thủ cầm bài ngẫu nhiên');
  await expect(panel.locator('.figure').first()).toHaveText(/^\d+% Hòa \d+%$/);
  // 5c 7c on Ks 6s 9d: the four eights make a straight
  const straight = panel.locator('.outs li', { hasText: 'Straight' });
  await expect(straight).toContainText('4 lá');
  await expect(straight).toContainText('8,5%');
  await expect(straight.locator('.card')).toHaveText(['8♣', '8♦', '8♥', '8♠']);
  await page.locator('.table-cards').evaluate(board => {
    const card = board.querySelector('.card-container')!.cloneNode(true) as Element;
    card.querySelector('.value')!.textContent = '8';
    board.append(card);
  });
  await expect(panel.locator('.hands li').first()).toHaveText('Straight100,0%');
  await show(page, 'preflop');
  await expect(panel.locator('main')).not.toContainText('Lá kế tiếp');
});
