// Ghi lại bàn PokerNow để kiểm tra extension. Dán vào DevTools Console một lần rồi chơi bình thường.
// - Alt+M: đánh dấu lúc panel hiện sai.
// - reconSave(): tải bản ghi về máy. Gõ trước khi đóng hoặc tải lại trang.
// Script chỉ đọc trang, thay tên người chơi bằng "Player N" và không gửi gì ra ngoài.
(() => {
  if (window.reconSave) return console.warn('Đang ghi rồi. Gõ reconSave() để lưu.');
  const MAX_SNAPSHOTS = 1000;
  // Clocks would create a new state every second; the rest is private or irrelevant.
  const NOISE = 'img, svg, .emoji-container, .time-bank, .normal-time, .next-blind-counter, .table-player-chat-message';
  const names = new Map();
  let snapshots = [];
  let last = '';
  let timer = 0;

  const clean = selector => {
    const node = document.querySelector(selector)?.cloneNode(true);
    if (!node) return null;
    for (const e of node.querySelectorAll(NOISE)) e.remove();
    for (const e of node.querySelectorAll('.table-player-name, .owner-table-name')) {
      const name = e.textContent.trim();
      if (!names.has(name)) names.set(name, `Player ${names.size + 1}`);
      e.textContent = names.get(name);
    }
    return node.outerHTML;
  };

  const capture = () => {
    timer = 0;
    const state = { table: clean('.table'), infos: clean('.game-infos') };
    const key = JSON.stringify(state);
    if (!state.table || key === last) return;
    last = key;
    snapshots.push({ at: new Date().toISOString(), ...state });
    if (snapshots.length >= MAX_SNAPSHOTS) window.reconSave();
  };

  window.reconSave = () => {
    capture();
    if (!snapshots.length) return console.warn('Chưa ghi được gì. Bạn có đang ở trong bàn chơi không?');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify({ snapshots })], { type: 'application/json' }));
    link.download = `recon-${Date.now()}.json`;
    link.click();
    console.log(`Đã lưu ${snapshots.length} trạng thái vào ${link.download}. Vẫn đang ghi tiếp.`);
    snapshots = [];
    last = '';
  };

  new MutationObserver(() => { timer ||= setTimeout(capture, 150); }).observe(document.body, {
    subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class'],
  });
  addEventListener('keydown', event => {
    if (event.code !== 'KeyM' || !event.altKey) return;
    event.preventDefault();
    capture();
    if (!snapshots.length) return;
    snapshots.at(-1).marked = true;
    console.log('Đã đánh dấu.');
  }, { capture: true });
  capture();
  console.log('Đang ghi. Alt+M để đánh dấu lúc panel sai, reconSave() để lưu.');
})();
