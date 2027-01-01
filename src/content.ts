import { readTable } from './adapter/dom-reader';

// The page is only read while the side panel is connected to this tab.
chrome.runtime.onConnect.addListener(port => {
  let frame = 0;
  let sent = '';
  const send = () => {
    frame = 0;
    const table = readTable(document);
    const key = JSON.stringify(table);
    if (key === sent) return;
    sent = key;
    port.postMessage(table);
  };
  // Watching the whole document covers a table that appears late or is replaced.
  const observer = new MutationObserver(() => { frame ||= requestAnimationFrame(send); });
  observer.observe(document.documentElement, {
    subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class'],
  });
  port.onDisconnect.addListener(() => {
    observer.disconnect();
    cancelAnimationFrame(frame);
  });
  send();
});

// Tells an open side panel to connect. Fails when none is open, which is fine.
chrome.runtime.sendMessage('table-ready').catch(() => {});
