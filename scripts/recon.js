// Dán vào DevTools Console khi đang ở bàn PokerNow. Chỉ đọc trang và lưu một file JSON về máy.
(() => {
  const html = s => document.querySelector(s)?.outerHTML ?? null;
  const out = { at: new Date().toISOString(), table: html('.table'), infos: html('.game-infos') };
  if (!out.table) console.warn('Không tìm thấy .table, báo lại cho Claude');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' }));
  a.download = `recon-${Date.now()}.json`;
  a.click();
})();
