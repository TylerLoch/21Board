// Four small stand-ins for built-ins PDF.js 6.5.438's modern build uses, which iPadOS 26.0 and 26.1 and Chrome 140 to
// 146 lack: Math.sumPrecise (iPadOS 26.2, Chrome 147), and getOrInsert and getOrInsertComputed on Map and WeakMap
// (iPadOS 26.2, Chrome 145). Each is added only where the browser has none. They run in the page (sdk/pdf.mjs imports
// this first) and in PDF.js's worker (sdk/pdfjs/worker.mjs). Not part of PDF.js: 21Board's own, Apache 2.0.
if (typeof Math.sumPrecise !== 'function') {
  // A Neumaier sum: as exact as doubles allow, for the sizes PDF.js adds up (glyph widths, table offsets).
  Object.defineProperty(Math, 'sumPrecise', {
    configurable: true, writable: true,
    value(items) {
      let sum = 0, c = 0, any = false;
      for (const x of items) {
        if (typeof x !== 'number') throw new TypeError('Math.sumPrecise: not a number');
        any = true;
        const t = sum + x;
        c += Math.abs(sum) >= Math.abs(x) ? (sum - t) + x : (x - t) + sum;
        sum = t;
      }
      return any ? sum + c : -0;
    }
  });
}
for (const M of [Map, WeakMap]) {
  if (typeof M.prototype.getOrInsert !== 'function') {
    Object.defineProperty(M.prototype, 'getOrInsert', {
      configurable: true, writable: true,
      value(key, value) { if (!this.has(key)) this.set(key, value); return this.get(key); }
    });
  }
  if (typeof M.prototype.getOrInsertComputed !== 'function') {
    Object.defineProperty(M.prototype, 'getOrInsertComputed', {
      configurable: true, writable: true,
      value(key, make) { if (!this.has(key)) this.set(key, make(key)); return this.get(key); }
    });
  }
}
