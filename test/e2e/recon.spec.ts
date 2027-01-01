import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const html = readFileSync('test/fixtures/table/flop-bet.html', 'utf8')
  .replaceAll('Player 1', 'Secret Hero').replaceAll('Player 2', 'Secret Villain');

test('records each table state once, without names, and replays it', async ({ page }, info) => {
  await page.setContent(`<div id="app">${html}</div>`);
  await page.evaluate(readFileSync('scripts/recon.js', 'utf8'));
  const settle = () => page.waitForTimeout(400);
  await settle();

  await page.locator('.table-player-2').evaluate(e => e.classList.add('mystery'));
  await settle();
  await page.keyboard.press('Alt+m');
  // Only the clock moves: not a new state.
  await page.locator('.time-bank').evaluate(e => { (e as HTMLElement).style.width = '1%'; e.classList.add('x'); e.classList.remove('x'); });
  await page.locator('.game-infos').evaluate(e => e.insertAdjacentHTML('beforeend', '<p class="next-blind-counter">in 03:19</p>'));
  await settle();
  await page.locator('.main-value .normal-value').evaluate(e => { e.textContent = '999'; });
  await settle();

  const download = page.waitForEvent('download');
  await page.evaluate('reconSave()');
  const file = info.outputPath('recording.json');
  await (await download).saveAs(file);

  const text = readFileSync(file, 'utf8');
  expect(text).not.toContain('Secret');
  const { snapshots } = JSON.parse(text);
  expect(snapshots).toHaveLength(3);
  expect(snapshots.map((s: { marked?: boolean }) => !!s.marked)).toEqual([false, true, false]);

  const report = execFileSync('node', ['scripts/replay.mjs', file], { encoding: 'utf8' });
  expect(report).toContain('3 trạng thái');
  expect(report).toMatch(/#1 .*Cần 25,0% để call 20 vào pot 60/);
  expect(report).toContain('mystery');
  expect(report).toContain('≈');
  expect(execFileSync('node', ['scripts/replay.mjs', file, '--show', '0'], { encoding: 'utf8' })).toContain('"Ks"');
});
