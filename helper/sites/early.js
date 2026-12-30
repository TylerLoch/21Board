// 21Board Helper, websites: no service workers in a website window (page.js says why). It runs in the website's own world,
// before any of its scripts. It loads in other tabs of that website too. There it finds no 21Board around it, and does nothing.
(() => {
  'use strict';
  const b21 = self.B21, up = location.ancestorOrigins, sw = self.ServiceWorkerContainer && ServiceWorkerContainer.prototype;
  delete self.B21;   // (from origin.js: nothing is left for the website to see)
  if (!sw || up.length !== 2 || up[0] !== up[1] || !b21.boards.some(b => b.origin === up[0])) return;
  sw.register = function register() { return Promise.reject(new DOMException('Service workers are off here.', 'SecurityError')); };
})();
