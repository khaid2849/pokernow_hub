import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { type BrowserContext, chromium, test as base, expect, type Page } from '@playwright/test';

const fixture = (name: string) => readFileSync(`test/fixtures/table/${name}.html`, 'utf8');
const page = (body: string) => `<!doctype html><meta charset="utf-8"><body><div id="app">${body}</div></body>`;
const COM = 'https://www.pokernow.com/games/test';
const CLUB = 'https://www.pokernow.club/games/test';

const test = base.extend<{ context: BrowserContext; requests: string[]; errors: string[] }>({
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
    await context.route('**/*', route => {
      requests.push(route.request().url());
      return route.fulfill({ contentType: 'text/html', body: page(fixture('flop-bet')) });
    });
    await use(context);
    await context.close();
  },
  page: async ({ context }, use) => use(await context.newPage()),
});

const FLOP = 'Cần 25,0% để call 20 vào pot 60';
const panel = (p: Page) => p.locator('#pokernow-odds .panel');
const show = (p: Page, name: string) =>
  p.evaluate(html => { document.querySelector('#app')!.innerHTML = html; }, fixture(name));

for (const url of [COM, CLUB]) {
  test(`shows pot odds on ${new URL(url).host} without requests or errors`, async ({ page, requests, errors }) => {
    await page.goto(url);
    await expect(panel(page)).toContainText(FLOP);
    expect(requests.filter(r => !r.endsWith('/favicon.ico'))).toEqual([url]);
    expect(errors).toEqual([]);
  });
}

test('updates when the table changes or is replaced', async ({ page }) => {
  await page.goto(COM);
  await expect(panel(page)).toContainText(FLOP);
  await page.locator('.table-player-2 .table-player-bet-value .normal-value').evaluate(e => { e.firstChild!.nodeValue = '40'; });
  await expect(panel(page)).toContainText('call 40 vào pot 80');
  await show(page, 'preflop');
  await expect(panel(page)).toContainText('Không có gì để call · pot 40');
});

test('works when the table appears 5 seconds late', async ({ page }) => {
  await page.goto(COM);
  await page.evaluate(() => { document.querySelector('#app')!.innerHTML = ''; });
  await expect(panel(page)).toContainText('Đang chờ bàn chơi');
  await page.waitForTimeout(5000);
  await show(page, 'flop-bet');
  await expect(panel(page)).toContainText(FLOP);
});

test('Alt+H and the button toggle the panel, and the choice survives a reload', async ({ page }) => {
  await page.goto(COM);
  await panel(page).getByRole('button', { name: 'Ẩn' }).click();
  await expect(panel(page)).toBeHidden();
  await page.reload();
  await expect(page.locator('#pokernow-odds')).toBeAttached();
  await expect(panel(page)).toBeHidden();
  await show(page, 'preflop');
  await page.keyboard.press('Alt+h');
  await expect(panel(page)).toContainText('pot 40');
  await page.keyboard.press('Alt+h');
  await expect(panel(page)).toBeHidden();
});

test('remembers where the panel was dragged and keeps it on screen', async ({ page }) => {
  await page.goto(COM);
  const before = (await panel(page).boundingBox())!;
  await page.mouse.move(before.x + 10, before.y + 10);
  await page.mouse.down();
  await page.mouse.move(before.x + 210, before.y + 110, { steps: 4 });
  await page.mouse.up();
  const moved = (await panel(page).boundingBox())!;
  expect([moved.x - before.x, moved.y - before.y]).toEqual([200, 100]);
  await page.reload();
  await expect(panel(page)).toBeVisible();
  expect(await panel(page).boundingBox()).toMatchObject({ x: moved.x, y: moved.y });
  await page.setViewportSize({ width: 300, height: 90 });
  await expect.poll(async () => {
    const box = (await panel(page).boundingBox())!;
    return box.x >= 0 && box.y >= 0 && box.x + box.width <= 300 && box.y + box.height <= 90;
  }).toBe(true);
});

test('shows probabilities and updates them when a board card comes', async ({ page }) => {
  await page.goto(COM);
  await expect(panel(page)).toContainText('vs 1 đối thủ, bài ngẫu nhiên');
  await expect(panel(page)).toContainText(/Thắng \d+% · Hòa/);
  // 5c 7c on Ks 6s 9d: the four eights make a straight
  await expect(panel(page).getByText('Straight: 4 lá · 8,5%')).toHaveAttribute('title', '8♣ 8♦ 8♥ 8♠');
  await page.locator('.table-cards').evaluate(board => {
    const card = board.querySelector('.card-container')!.cloneNode(true) as Element;
    card.querySelector('.value')!.textContent = '8';
    board.append(card);
  });
  await expect(panel(page)).toContainText('Straight 100,0%');
  await show(page, 'preflop');
  await expect(panel(page)).not.toContainText('Lá kế tiếp');
});
