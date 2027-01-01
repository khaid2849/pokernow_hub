// Chạy bản ghi của recon.js qua đúng code của extension và báo những chỗ đáng ngờ.
//   npm run replay -- <file.json>...
//   npm run replay -- <file.json> --show 12              in chi tiết trạng thái #12
//   npm run replay -- <file.json> --fixture 12 all-in    lưu thành test/fixtures/table/all-in.html
import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { build } from 'esbuild';
import { Window } from 'happy-dom';

const { values, positionals } = parseArgs({
  allowPositionals: true, options: { show: { type: 'string' }, fixture: { type: 'string' } },
});
const fixtureName = values.fixture === undefined ? null : positionals.pop();
if (!positionals.length || fixtureName === undefined) {
  console.error('Cách dùng: npm run replay -- <file.json>... [--show N | --fixture N tên]');
  process.exit(1);
}

const { outputFiles } = await build({
  stdin: {
    contents: `export { readTable } from './src/adapter/dom-reader'; export { describeTable } from './src/ui/view';`,
    resolveDir: process.cwd(),
  },
  bundle: true, format: 'esm', write: false,
});
const { readTable, describeTable } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);

const snapshots = positionals.flatMap(file => {
  const data = JSON.parse(readFileSync(file, 'utf8'));
  return data.snapshots ?? [data];
});
const htmlOf = ({ infos, table }) => `${infos ?? ''}\n${table ?? ''}\n`;
const pick = index => snapshots[Number(index)] ?? (console.error(`Không có trạng thái #${index}`), process.exit(1));

const { document } = new Window();
const load = snapshot => {
  document.body.innerHTML = htmlOf(snapshot);
  const state = readTable(document);
  return { state, text: describeTable(state) };
};

if (values.show !== undefined) {
  const { state, text } = load(pick(values.show));
  console.log(text);
  console.log(JSON.stringify(state, null, 2));
} else if (values.fixture !== undefined) {
  const path = `test/fixtures/table/${fixtureName}.html`;
  writeFileSync(path, htmlOf(pick(values.fixture)), { flag: 'wx' });
  console.log(`Đã lưu ${path}`);
} else {
  report();
}

function report() {
  const KNOWN = /^(table-player(-\d+)?|you-player|decision-current|fold)$/;
  const groups = new Map();
  const add = (title, index, text) => {
    if (!groups.has(title)) groups.set(title, []);
    groups.get(title).push(`#${index} ${text}`);
  };
  snapshots.forEach((snapshot, i) => {
    const { state, text } = load(snapshot);
    const hero = state?.players.find(p => p.isHero);
    if (snapshot.marked) add('Người chơi đánh dấu là sai', i, text);
    if (text.startsWith('Không đọc được')) add('Không đọc được dữ liệu', i, text);
    if (text.startsWith('≈')) add('Hai số pot không khớp', i, text);
    if (hero?.inHand && !state.heroCards) add('Không đọc được bài của mình', i, text);
    if (hero?.inHand && !state.board) add('Bài chung bất thường', i, text);
    for (const player of document.querySelectorAll('.table-player')) {
      for (const name of player.classList) if (!KNOWN.test(name)) add(`Class chưa biết trên người chơi: ${name}`, i, text);
    }
    if (state?.players.some(p => p.allIn)) add('Có người all-in (kiểm tra lại)', i, text);
  });
  console.log(`${snapshots.length} trạng thái`);
  for (const [title, lines] of groups) {
    console.log(`\n${title}: ${lines.length}`);
    for (const line of lines.slice(0, 5)) console.log(`  ${line}`);
    if (lines.length > 5) console.log(`  ... còn ${lines.length - 5}`);
  }
  if (!groups.size) console.log('Không thấy gì đáng ngờ.');
}
