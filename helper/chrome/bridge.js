// 21Board Helper, Board in Chrome: the bridge. Runs only in the board's top frame, at its address. It can't read what's
// kept. It passes the board's requests to the background page and the answers back, says ready, and passes on changes.
// The page and this script share the window, so they find each other with window.postMessage and no extension ID.
//   page → here   { b21x: 1, id, op, … }
//   here → page   { b21x: 1, re: id, … }   and events { b21x: 1, ev: 'ready' | 'changed', … }
(() => {
  if (self.__b21cs) return;   // (injected at install into a tab that has it already)
  self.__b21cs = true;
  const ORIGIN = location.origin;
  const OPS = new Set(['hello', 'list', 'get', 'put', 'drop', 'board', 'mine', 'off', 'on']);
  // After an update, this copy is orphaned: chrome.runtime.id is undefined (it doesn't throw). It goes quiet.
  const alive = () => !!(chrome.runtime && chrome.runtime.id);
  const say = o => window.postMessage(Object.assign({ b21x: 1 }, o), ORIGIN);
  window.addEventListener('message', e => {
    const m = e.data;
    if (e.source !== window || e.origin !== ORIGIN || !m || typeof m !== 'object' || m.b21x !== 1) return;
    if ('re' in m || 'ev' in m || !OPS.has(m.op) || typeof m.id !== 'number') return;
    if (!alive()) return;
    const rest = Object.assign({}, m);
    delete rest.b21x; delete rest.op; delete rest.id;
    chrome.runtime.sendMessage({ b21: 'chrome', op: m.op, m: rest }).then(r => {
      if (alive() && r && typeof r === 'object') say(Object.assign({}, r, { re: m.id }));
    }, () => {});
  });
  chrome.runtime.onMessage.addListener(m => {
    if (!alive() || !m) return;
    if (m.b21ev === 'changed' && Array.isArray(m.keys)) say({ ev: 'changed', keys: m.keys });
    else if (m.b21ev === 'ready') say({ ev: 'ready', ext: chrome.runtime.getManifest().version });
  });
  // At document_start the page's own scripts haven't run, so they couldn't hear it yet: it says ready once they have.
  // (Injected into a board already open, it says it at once. A board says hello on its own as well.)
  const ready = () => { if (alive()) say({ ev: 'ready', ext: chrome.runtime.getManifest().version }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, { once: true });
  else ready();
})();
