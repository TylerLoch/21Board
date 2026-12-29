// 21Board's PDF reader: PDF.js (sdk/pdfjs/, version 6.5.438, the modern build), set up once, safely. The only file a
// widget touches. A widget gets it with Board21.pdf(), which loads this module the first time (docs/WIDGET-SDK.md,
// "PDFs from a file"). Nothing loads until a widget asks, so windows without a PDF pay nothing.
//   supported            false below the floor (iPadOS 26.0, Chrome 140), with WebAssembly off, or in a sealed widget
//   MAX_BYTES            10 MB, 10,485,760 bytes. Board Sync carries up to 11,999,976; 10 MB leaves room
//   read(file)           a File or Blob → { src, bytes }: src a data: URL typed exactly application/pdf
//   open(src)            a data: URL, Blob, or bytes → a document, with one worker of its own
//     doc.pages          its page count
//     doc.size(n)        a promise of page n's { w, h } in points, turned as it shows
//     doc.draw(n, canvas, { width, height, dpr, region })   draws page n sharp at width × height CSS px, never over
//                        MAX_PIXELS. region: only that part, { x, y, w, h } in CSS px of the page, for a page zoomed
//                        in past it
//     doc.close()        ends its worker
// Every error carries why: 'type' (not a PDF inside), 'big' (over MAX_BYTES), 'password', 'broken', 'old' (the device
// can't), or 'cancelled' (a newer draw of the same canvas took over). The widget picks the words.
// The settings never change: the PDF's own bytes (never a URL, so PDF.js fetches no document), WebAssembly and color
// files from this address only, no PDF scripts, no XFA forms, system fonts (no font files fetched), pictures up to
// 50 million pixels, and errors in one part don't stop the rest. No annotation layer: links in a PDF don't open, and
// form fields show what was saved in them.
// After a load that failed, Board21.pdf() asks for this file as "pdf.mjs?try=1" and so on, since a browser keeps a
// module that failed by its address. The files it loads go with it.
const tried = new URL(import.meta.url).search;
await import('./pdfjs/shims.mjs' + tried);
const pdfjs = await import('./pdfjs/pdf.min.mjs' + tried);

const MAX_BYTES = 10 * 1048576;
const MAX_PIXELS = 16777216;   // one canvas: iPadOS's limit, 4096 × 4096
const here = p => new URL(p, import.meta.url).href;
const no = (why, cause) => Object.assign(new Error('PDF: ' + why), { why, cause });

// The floor: WebAssembly, module workers, Uint8Array.toHex (Chrome 140, iPadOS 18.2), and an origin of its own (a
// sealed widget's frame has none, so its worker can't start).
const supported = (() => {
  try {
    return typeof WebAssembly === 'object' && typeof Worker === 'function' && typeof Uint8Array.prototype.toHex === 'function'
      && typeof OffscreenCanvas === 'function' && self.origin !== 'null';
  } catch (e) { return false; }
})();

const dataUrl = blob => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => rej(fr.error); fr.readAsDataURL(blob); });

// A file made ready to save: the size first (nothing is read past 10 MB), then %PDF- at its start. PDF.js checks the
// rest when it opens.
async function read(file) {
  if (!file || typeof file.arrayBuffer !== 'function') throw no('type');
  if (file.size > MAX_BYTES) throw no('big');
  if (!file.size) throw no('type');
  const head = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  if (String.fromCharCode.apply(null, head) !== '%PDF-') throw no('type');
  const src = await dataUrl(new Blob([file], { type: 'application/pdf' }));
  return { src, bytes: file.size };
}

async function bytesOf(src) {
  if (src instanceof Uint8Array) return src.slice();
  if (src instanceof ArrayBuffer) return new Uint8Array(src.slice(0));
  if (src && typeof src.arrayBuffer === 'function') return new Uint8Array(await src.arrayBuffer());
  if (typeof src === 'string' && /^data:application\/pdf;base64,/.test(src)) return new Uint8Array(await (await fetch(src)).arrayBuffer());
  throw no('type');
}

async function open(src) {
  if (!supported) throw no('old');
  const data = await bytesOf(src);
  let worker, port;
  try {
    worker = new Worker(here('./pdfjs/worker.mjs'), { type: 'module' });
    port = new pdfjs.PDFWorker({ port: worker });
  } catch (e) { if (worker) worker.terminate(); throw no('old', e); }
  const task = pdfjs.getDocument({
    data, worker: port,
    wasmUrl: here('./pdfjs/wasm/'), iccUrl: here('./pdfjs/iccs/'),
    isEvalSupported: false, enableScripting: false, enableXfa: false,
    useSystemFonts: true, maxImageSize: 50e6, stopAtErrors: false
  });
  let doc;
  try { doc = await task.promise; } catch (e) {
    try { task.destroy(); port.destroy(); } catch (e2) { /* gone */ }
    worker.terminate();
    throw no(e && e.name === 'PasswordException' ? 'password' : 'broken', e);
  }
  const pages = new Map(), drawing = new WeakMap(), latest = new WeakMap();
  const page = n => { if (!pages.has(n)) pages.set(n, doc.getPage(n)); return pages.get(n); };
  let closed = false;
  return {
    pages: doc.numPages,
    async size(n) {
      const vp = (await page(n)).getViewport({ scale: 1 });
      return { w: vp.width, h: vp.height };
    },
    // Drawn on a canvas of its own, then copied at once: the old drawing stays until the new one is ready. With a
    // region, the canvas holds only that part of the page, as sharp.
    async draw(n, canvas, o = {}) {
      if (closed) throw no('cancelled');
      const before = drawing.get(canvas), mine = {};
      latest.set(canvas, mine);
      if (before) { try { before.cancel(); } catch (e) { /* done */ } }
      let p;
      try { p = await page(n); } catch (e) { throw no('broken', e); }
      if (latest.get(canvas) !== mine) throw no('cancelled');   // (another drawing was asked for here while this page loaded)
      const one = p.getViewport({ scale: 1 }), dpr = o.dpr || self.devicePixelRatio || 1, r = o.region;
      let k = (o.width || one.width) / one.width * dpr, x = 0, y = 0, w = one.width * k, h = one.height * k;
      if (r) { x = r.x * dpr; y = r.y * dpr; w = r.w * dpr; h = r.h * dpr; }
      if (w * h > MAX_PIXELS) { const c = Math.sqrt(MAX_PIXELS / (w * h)) * 0.999; k *= c; x *= c; y *= c; w *= c; h *= c; }
      const vp = p.getViewport({ scale: k, offsetX: -x, offsetY: -y }), spare = document.createElement('canvas');
      spare.width = Math.max(1, Math.floor(w)); spare.height = Math.max(1, Math.floor(h));
      const job = p.render({ canvas: spare, viewport: vp });   // (annotations drawn on the page: form fields show what was saved)
      drawing.set(canvas, job);
      try { await job.promise; } catch (e) {
        if (e && e.name === 'RenderingCancelledException') throw no('cancelled', e);
        throw no('broken', e);
      } finally { if (drawing.get(canvas) === job) drawing.delete(canvas); }
      canvas.width = spare.width; canvas.height = spare.height;
      canvas.getContext('2d').drawImage(spare, 0, 0);
      spare.width = spare.height = 0;
      return { w: canvas.width, h: canvas.height };
    },
    close() {
      if (closed) return;
      closed = true;
      try { task.destroy(); } catch (e) { /* gone */ }
      try { port.destroy(); } catch (e) { /* gone */ }
      worker.terminate();
    }
  };
}

export default Object.freeze({ supported, MAX_BYTES, MAX_PIXELS, read, open, version: pdfjs.version });
