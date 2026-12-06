/*
 * The text recorder, and the check on the board's words. tests/run.js hands it every browser context.
 *
 * WORDS_RECORD=1 node tests/run.js records every text the board's own page shows: text, aria-label, title,
 * placeholder, alt, aria-description, toasts, dialog cards, and the page title. Widget windows are frames, so their
 * words aren't recorded. Spaces are collapsed, and numbers and hashes become #, so times, counts, and the build match
 * between runs. Each suite writes its set to tests/output/words-seen/. node tools/words-seen.js compares two runs.
 *
 * In every run, each suite also reads __board21.wordsReport() before its pages close. A missing row or a value left
 * unfilled fails the suite. A board without wordsReport is skipped.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { ok } = require('./lib');

const RECORD = !!process.env.WORDS_RECORD && process.env.WORDS_RECORD !== '0';
const DIR = path.join(__dirname, 'output', 'words-seen');
// The page sends what it shows as a console.debug line: this prefix, then the batch's JSON in hex. Not a binding, whose
// answer Playwright gives with a user gesture, so the page would seem tapped. Hex holds no word a suite listens for.
const PREFIX = '__wordsSeen:';
const REPORT_MS = 2000;   // (a page stuck in a dialog doesn't hold its context's close up for longer)

let suite = '';
const words = new Map(), misses = new Map(), open = new Map(), written = new Map();
const setOf = (m, k) => m.get(k) || m.set(k, new Set()).get(k);

// A suite's file: a short name from its title, and a hash so two long titles never share one.
const fileOf = t => t.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+/, '').slice(0, 60).replace(/-+$/, '') +
  '-' + crypto.createHash('sha1').update(t).digest('hex').slice(0, 6) + '.txt';

// The page's side. It runs in every frame of every page, and records only the board's own page.
function pageSide(prefix) {
  if (window.top !== window || !/^\/(?:__site\/[^/]+\/)?(?:index\.html)?$/.test(location.pathname)) return;
  const debug = console.debug.bind(console), enc = new TextEncoder();
  const send = batch => debug(prefix + Array.from(enc.encode(JSON.stringify(batch)), b => b.toString(16).padStart(2, '0')).join(''));
  const ATTRS = ['aria-label', 'title', 'placeholder', 'alt', 'aria-description'];
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'TEMPLATE']);
  const OPTS = { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS };
  const sent = new Set(), said = new Set(), roots = new WeakSet();
  let out = [];
  const add = s => {
    if (typeof s !== 'string') return;
    s = s.replace(/\s+/g, ' ').trim().replace(/\b(?=[a-f]*\d)[\da-f]{6,}\b/g, '#').replace(/\d(?:[\d,.]*\d)?/g, '#');
    if (s && /\p{L}/u.test(s) && !sent.has(s)) { sent.add(s); out.push(s); }
  };
  // A text node with the ones beside it, so "Page " and "3" read as "Page #" however the code put them in.
  const text = t => { const p = t.parentNode; if (t.isConnected && p && !(p.nodeType === 1 && SKIP.has(p.nodeName.toUpperCase()))) add(t.wholeText); };
  const attrs = el => { if (el.isConnected) for (const a of ATTRS) if (el.hasAttribute(a)) add(el.getAttribute(a)); };
  const el = n => { attrs(n); if (n.shadowRoot && !roots.has(n.shadowRoot)) { roots.add(n.shadowRoot); mo.observe(n.shadowRoot, OPTS); walk(n.shadowRoot); } };
  const walk = root => {
    if (root.nodeType === 3) { text(root); return; }
    if (root.nodeType === 1) el(root);
    else if (root.nodeType !== 9 && root.nodeType !== 11) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) if (n.nodeType === 3) text(n); else el(n);
  };
  const report = () => {
    const b = window.__board21;
    if (!b || typeof b.wordsReport !== 'function') return [];
    let r;
    try { r = b.wordsReport(); } catch (e) { r = ['wordsReport() failed: ' + e]; }
    return (Array.isArray(r) ? r : []).map(x => (typeof x === 'string' ? x : JSON.stringify(x))).filter(x => !said.has(x) && said.add(x));
  };
  const flush = () => {
    add(document.title);
    const missed = report();
    if (!out.length && !missed.length) return;
    const batch = { words: out, report: missed };
    out = [];
    send(batch);
  };
  const mo = new MutationObserver(records => {
    for (const r of records) {
      if (r.type === 'childList') { for (const n of r.addedNodes) walk(n); }
      else if (r.type === 'characterData') text(r.target);
      else if (r.target.isConnected) add(r.target.getAttribute(r.attributeName));
    }
    flush();
  });
  mo.observe(document, OPTS);
  const all = () => { walk(document); flush(); };
  document.addEventListener('DOMContentLoaded', all);
  addEventListener('load', all);
}

// What a page has in __board21.wordsReport(), kept for the suite that made its context.
async function readPage(p, title) {
  let timer;
  const r = await Promise.race([
    p.evaluate(() => { const b = window.__board21; return b && typeof b.wordsReport === 'function' ? b.wordsReport() : null; }).catch(() => null),
    new Promise(res => { timer = setTimeout(res, REPORT_MS, null); })
  ]);
  clearTimeout(timer);
  for (const x of Array.isArray(r) ? r : []) setOf(misses, title).add(typeof x === 'string' ? x : JSON.stringify(x));
}
const readReports = (c, title) => Promise.all(c.pages().map(p => readPage(p, title)));

// Every context the run makes. Its pages' reports are read before a page or the context closes, and with
// WORDS_RECORD, its board pages send what they show.
async function watch(c) {
  const title = suite;
  setOf(open, title).add(c);
  c.on('close', () => setOf(open, title).delete(c));
  const close = c.close.bind(c);
  c.close = async (...a) => { await readReports(c, title); return close(...a); };
  const page = p => { const pclose = p.close.bind(p); p.close = async (...a) => { await readPage(p, title); return pclose(...a); }; };
  c.pages().forEach(page);
  c.on('page', page);
  if (!RECORD) return;
  c.on('console', m => {
    if (m.type() !== 'debug') return;
    const t = m.text();
    if (!t.startsWith(PREFIX)) return;
    let batch;
    try { batch = JSON.parse(Buffer.from(t.slice(PREFIX.length), 'hex').toString('utf8')); } catch (e) { return; }
    for (const s of (batch && batch.words) || []) setOf(words, title).add(String(s));
    for (const s of (batch && batch.report) || []) setOf(misses, title).add(String(s));
  });
  await c.addInitScript(pageSide, PREFIX);
}

function write(title) {
  fs.mkdirSync(DIR, { recursive: true });
  const seen = setOf(words, title);
  fs.writeFileSync(path.join(DIR, fileOf(title)), ['# ' + title, ...[...seen].sort()].join('\n') + '\n');
  written.set(title, seen.size);
}

const start = title => { suite = title; if (RECORD) setOf(words, title); };

// A failure for each word missing that no suite has failed on yet. One found after its own suite ended (a context
// left open) fails the suite running then, and names its own.
const reported = new Set();
function fail(now) {
  for (const [title, set] of misses) for (const m of set) {
    if (reported.has(title + '\n' + m)) continue;
    reported.add(title + '\n' + m);
    const k = /^(missing|fill) (.+)$/.exec(m);
    const what = !k ? `the board’s words: ${m}` : k[1] === 'missing' ? `board-words.js has no row ${k[2]}` : `${k[2]} was shown with a value missing`;
    ok(false, title === now ? what : `${what} (in “${title}”)`);
  }
}

// A suite's end: the reports of the contexts still open, the failures, and its file.
async function end(title) {
  await Promise.all([...setOf(open, title)].map(c => readReports(c, title)));
  fail(title);
  if (RECORD) write(title);
}

// The run's end: a suite whose windows outlived it writes again with what came later.
function finish() {
  fail(suite);
  if (!RECORD) return;
  for (const [title, n] of written) if (setOf(words, title).size !== n) write(title);
  console.log(`\nWords seen: ${path.relative(process.cwd(), DIR) || DIR}, ${written.size} suite${written.size === 1 ? '' : 's'}`);
}

module.exports = { RECORD, watch, start, end, finish, fileOf };
