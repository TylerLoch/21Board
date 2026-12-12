#!/usr/bin/env node
/*
 * Builds the Calculator's manual: dist/page.html, one page with nothing to load from anywhere.
 *
 *   node docs/calculator-manual/build.js
 *
 * It takes page-src.html and fills its placeholders from the repo, so the page always shows the Calculator as it
 * ships:
 *   <!--@WIDGET-->  widgets/calculator/index.html, its three scripts (sdk/board21.js, words.js, and calc-engine.js) and its fonts
 *                   inlined, for the live demo's frame (srcdoc). The page plays the board's side of the SDK for that
 *                   one window.
 *   /*@INTER*\/ /*@INTER_LETTERS*\/   the board's font and the Calculator's letters, fonts/Inter-21Board.woff2 and
 *                   widgets/calculator/fonts/InterItalic-21Board.woff2, as base64
 *   /*@ENGINE*\/     calc-engine.js again, for the page's own math examples
 *   /*@CECSS*\/      the engine's stylesheet, scoped to .cx
 *   /*@WINDOW*\/     the widget's name, version and window size, from its manifest
 *   <!--@OPENS--> <!--@SMALLEST--> <!--@HISTORY--> <!--@VERSION-->   facts from the same files and sw.js
 *   <!--@TOTAL--> <!--@SAME--> <!--@WORDS--> <!--@APART--> <!--@OPEN-->   the Desmos figures: tests/calc-engine.js's
 *                   table of answers read from Desmos, each problem once, typed into the engine with the widget's own
 *                   options
 *
 * It also writes index.html, the same page with a doctype, for GitHub Pages (../static-page.js). Commit it.
 *
 * It stops with an error on a missing file, a placeholder left over, text that would end a <script> or <style>
 * early, document tags, alert/confirm/prompt/print, a call to a server, or a new difference from Desmos that the
 * page doesn't explain.
 */
'use strict';
const fs = require('fs'), path = require('path');
const STATIC = require('../static-page');
const HERE = __dirname, ROOT = path.join(HERE, '..', '..'), DIST = STATIC.out(HERE).dist;

function fail(msg) { console.error('build.js: ' + msg); process.exit(1); }
function read(rel, base = ROOT) {
  const f = path.join(base, rel);
  try { return fs.readFileSync(f, 'utf8'); } catch (e) { fail('missing file ' + path.relative(ROOT, f)); }
}
const once = (text, find, what) => {
  const n = text.split(find).length - 1;
  if (n !== 1) fail(`${what}: expected one ${JSON.stringify(find)}, found ${n}`);
};

const src = read('page-src.html', HERE);
const widget0 = read('widgets/calculator/index.html');
const engine = read('widgets/calculator/calc-engine.js');
const words = read('widgets/calculator/words.js');
const sdk = read('sdk/board21.js');
const tests = read('tests/calc-engine.js');
const sw = read('sw.js');

// ---- Script text. "</script" would end the element early: inside JavaScript (a comment, a string, a regex) "<\/script"
// means the same, so it is written that way. "<!--" can start the parser's escaped state, so it stops the build.
function scriptSafe(js, what) {
  const out = js.replace(/<\/(script)/gi, '<\\/$1');
  if (/<!--|<\/script/i.test(out)) fail(what + ': its script holds "<!--"');
  return out;
}

// ---- The widget's document, its scripts inlined
const SDK_TAG = '<script src="../../sdk/board21.js"></script>', WORDS_TAG = '<script src="words.js"></script>', ENGINE_TAG = '<script src="calc-engine.js"></script>';
// (Its fonts as data: URLs: the letters in place of their file, and Inter before the SDK, as the board gives it.)
const b64 = f => fs.readFileSync(path.join(ROOT, f)).toString('base64');
const INTER = b64('fonts/Inter-21Board.woff2'), INTER_LETTERS = b64('widgets/calculator/fonts/InterItalic-21Board.woff2');
const LETTERS_URL = 'url("fonts/InterItalic-21Board.woff2")';
once(widget0, LETTERS_URL, 'widgets/calculator/index.html');
const widget = widget0.replace(LETTERS_URL, () => 'url(data:font/woff2;base64,' + INTER_LETTERS + ')');
const INTER_FACE = '<style>@font-face { font-family: "Inter"; src: url(data:font/woff2;base64,' + INTER + ') format("woff2"); font-weight: 100 900; font-display: swap; }</style>';
once(widget, SDK_TAG, 'widgets/calculator/index.html');
once(widget, WORDS_TAG, 'widgets/calculator/index.html');
once(widget, ENGINE_TAG, 'widgets/calculator/index.html');
// (Its markup, without what its scripts say, may load nothing else.)
const markup = widget.replace(SDK_TAG, '').replace(WORDS_TAG, '').replace(ENGINE_TAG, '').replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, '$1</script>');
if (/<script[^>]*\ssrc=|<link\b|<iframe\b|<img\b|url\((?!data:font\/woff2;base64,)/i.test(markup)) fail('the widget loads a file the build doesn\'t inline');
const doc = widget
  .replace(SDK_TAG, () => INTER_FACE + '<script>\n' + scriptSafe(sdk, 'sdk/board21.js') + '\n</script>')
  .replace(WORDS_TAG, () => '<script>\n' + scriptSafe(words, 'words.js') + '\n</script>')
  .replace(ENGINE_TAG, () => '<script>\n' + scriptSafe(engine, 'calc-engine.js') + '\n</script>');
// Every script of the widget's own must end where it should.
for (const m of widget.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) if (/<!--|<\/script/i.test(m[1])) fail('the widget\'s own script holds "<!--"');
const attr = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ---- Facts from the widget
let manifest;
try { manifest = JSON.parse((/<script type="application\/json" id="board21-widget">([\s\S]*?)<\/script>/.exec(widget) || [])[1]); } catch (e) { manifest = null; }
const win = manifest && manifest.window;
if (!win || !(win.width > 0 && win.height > 0 && win.minWidth > 0 && win.minHeight > 0)) fail('no window size in the widget\'s manifest');
const historySize = +((/historySize: (\d+)/.exec(widget) || [])[1]);
if (!historySize) fail('no historySize in the widget');
const version = (/^const VERSION = '([^']+)'/m.exec(sw) || [])[1];
if (!version) fail('no VERSION in sw.js');

// ---- The Desmos figures. The widget's options, with As decimals and Desmos % (its first settings); if the widget
// changes them, check the figures and the page's "Different on purpose" against the new ones, then change both lines here.
const OPTIONS_LINE = "{ digits: 10, keys: null, toggle: true, answerAs: cfg.answers, slash: cfg.advanced ? 'fraction' : 'divide', percent: cfg.percent }";
// (words: the window's language. The figures are English, the engine's own.)
const CREATE_LINE = "E.create(Object.assign({ separators: 'faint', historySize: " + historySize + ", words: { t, lang } }, engineOptions()))";
once(widget, OPTIONS_LINE, 'the widget\'s engine options');
once(widget, CREATE_LINE, 'the widget\'s engine');
const OPTIONS = { separators: 'faint', historySize, digits: 10, keys: null, toggle: true, answerAs: 'decimal', slash: 'divide', percent: 'of' };
// Where the widget differs from Desmos on purpose, each kind explained under "Different on purpose".
const ON_PURPOSE = {
  '10^−400': 'Too small to show (Desmos shows 0)',
  '×2': 'a problem that starts with ×, ÷ or + works on the 0 on screen',
  '÷5': 'a problem that starts with ×, ÷ or + works on the 0 on screen',
  '+5': 'a problem that starts with ×, ÷ or + works on the 0 on screen',
  '1a/b2↓3': '= after a lone number shows its value',
  '−1a/b1↓2': '= after a lone number shows its value'
};
const table = (/\nconst DESMOS = \[\n([\s\S]*?)\n\];/.exec(tests) || [])[1];
if (!table) fail('no DESMOS table in tests/calc-engine.js');
const parsed = table.split('\n').map(line => {
  try { return JSON.parse(line.replace(/\s*\/\/.*$/, '').replace(/,\s*$/, '')); } catch (e) { fail('tests/calc-engine.js: a DESMOS row isn\'t [keys, answer, fraction]: ' + line); }
});
// Each problem counts once. (The table lists a few twice; both rows must agree.)
const byKeys = new Map();
for (const r of parsed) {
  const had = byKeys.get(r[0]);
  if (had && JSON.stringify(had) !== JSON.stringify(r)) fail('tests/calc-engine.js: two DESMOS rows for ' + r[0] + ' disagree');
  byKeys.set(r[0], r);
}
const rows = [...byKeys.values()];
const E = require(path.join(ROOT, 'widgets/calculator/calc-engine.js'));
const SUP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '−' };
const canon = s => s == null ? null : String(s).replace(/[\s  ,]/g, '').replace(/×10([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)/g, (_, e) => '×10^(' + Array.from(e, c => SUP[c]).join('') + ')');
// same: the same answer. words: kind words where Desmos says "undefined". apart: on purpose (ON_PURPOSE). open: an
// unfinished problem, such as 2 +, where neither shows an answer.
const figures = { total: rows.length, same: 0, words: 0, apart: 0, open: 0 };
const apartSeen = new Set();
for (const [keys, value, frac] of rows) {
  const c = E.create(OPTIONS);
  c.input(keys);
  if (c.state().mode === 'edit') c.press('equals');
  const s = c.state();
  let f = null;
  if (s.mode === 'done' && s.answer && s.answer.canToggle) { c.toggleFraction(); f = c.state().display; c.toggleFraction(); }
  const valueSame = value !== null && s.mode === 'done' && canon(s.display) === canon(value);
  const fracSame = !!frac === !!f && (!frac || canon(frac) === canon(f));
  if (s.mode === 'error' && value === 'undefined') figures.words++;
  else if (value === null && !frac && s.mode === 'edit') figures.open++;
  else if (valueSame && fracSame) figures.same++;
  else if (Object.prototype.hasOwnProperty.call(ON_PURPOSE, keys)) { figures.apart++; apartSeen.add(keys); }
  else fail(`a new difference from Desmos: ${keys} is ${s.mode === 'done' ? s.display : s.mode}${f ? ' (⇄ ' + f + ')' : ''}, Desmos ${value}${frac ? ' (⇄ ' + frac + ')' : ''}. Explain it on the page and in ON_PURPOSE, or fix the engine.`);
}
const stale = Object.keys(ON_PURPOSE).filter(k => !apartSeen.has(k));
if (stale.length) fail('ON_PURPOSE lists what no longer differs from Desmos: ' + stale.join(', ') + '. Take it off the page and out of ON_PURPOSE.');
if (figures.same + figures.words + figures.apart + figures.open !== figures.total) fail('the Desmos figures don\'t add up');

// ---- The engine's stylesheet, every selector under .cx (the page's examples). A selector that starts at :root, such as
// :root[data-b21-motion="less"] .ce-cursor, keeps :root first: .cx goes after it.
const under = s => { s = s.trim(); const r = s.match(/^:root(?:\[[^\]]*\])*/); return r ? r[0] + ' .cx' + s.slice(r[0].length) : '.cx ' + s; };
const scoped = E.CSS.trim().split('\n').map(line => {
  const m = line.match(/^([^@{][^{]*)\{(.*)$/);
  if (!m) {
    const media = line.match(/^(@media[^{]*\{\s*)([^{]+)\{(.*)$/);   // @media (…) { .ce-cursor { … } }
    if (media) return media[1] + media[2].split(',').map(under).join(', ') + ' {' + media[3];
    return line;
  }
  return m[1].split(',').map(under).join(', ') + ' {' + m[2];
}).join('\n');
if (/<\/style/i.test(scoped)) fail('calc-engine.js: its stylesheet holds "</style", which would end the page\'s <style> early');

// ---- The page
const fill = {
  '<!--@WIDGET-->': attr(doc),
  '/*@ENGINE*/': scriptSafe(engine.trim(), 'calc-engine.js'),
  '/*@INTER*/': INTER,
  '/*@INTER_LETTERS*/': INTER_LETTERS,
  '/*@CECSS*/': scoped,
  '/*@WINDOW*/': JSON.stringify({ id: manifest.id, name: manifest.name, version: manifest.version, width: win.width, height: win.height, minWidth: win.minWidth, minHeight: win.minHeight }),
  '<!--@OPENS-->': `${win.width} × ${win.height}`,
  '<!--@SMALLEST-->': `${win.minWidth} × ${win.minHeight}`,
  '<!--@HISTORY-->': String(historySize),
  '<!--@VERSION-->': version,
  '<!--@TOTAL-->': String(figures.total),
  '<!--@SAME-->': String(figures.same),
  '<!--@WORDS-->': String(figures.words),
  '<!--@APART-->': String(figures.apart),
  '<!--@OPEN-->': String(figures.open)
};
let out = src;
for (const [k, v] of Object.entries(fill)) {
  if (!out.includes(k)) fail('page-src.html has no ' + k);
  out = out.split(k).join(v);
}
const left = /<!--\s*@[^>]*>|\/\*\s*@\S*/.exec(out);
if (left) fail('a placeholder is left: ' + left[0]);
if (!out.startsWith('<title>21Board Calculator</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n<style>')) fail('the page must start with its <title>, the viewport-fit meta, then <style>');
const tag = /<(!doctype|html|head|body)[\s>]/i.exec(out);
if (tag) fail('document tag <' + tag[1] + '>: the page is wrapped in one when published');
const api = /(^|[^.\w])(alert|confirm|prompt|print)\s*\(|window\.(alert|confirm|prompt|print)\b/m.exec(out);
if (api) fail(api[0].trim() + ' does nothing in the viewer');
const call = /\b(fetch|importScripts|sendBeacon)\s*\(|\bnew\s+(XMLHttpRequest|WebSocket|EventSource)\b/.exec(out);
if (call) fail(call[0] + ': the page may call no server');
for (const m of out.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) if (/<!--|<\/script/i.test(m[1])) fail('a script on the page holds "<!--"');
const markupOnly = out.replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, '$1</script>');
// A "</style" in a stylesheet ends it early, and leaves one more "</style" than "<style".
if ((markupOnly.match(/<style\b/gi) || []).length !== (markupOnly.match(/<\/style/gi) || []).length) fail('a <style> on the page holds "</style", or never ends');
if (/<script[^>]*\ssrc=|<link\b|<iframe[^>]*\ssrc=|<img\b|url\((?!data:font\/woff2;base64,)/i.test(markupOnly.replace(/ data-doc="[^"]*"/, ''))) fail('the page loads a file');
if (out.length > 16 * 1024 * 1024) fail('the page is over 16 MB');

fs.mkdirSync(DIST, { recursive: true });
fs.writeFileSync(path.join(DIST, 'page.html'), out);
STATIC.write(HERE, out, { style: ':root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}' });
console.log(`dist/page.html, ${(out.length / 1024).toFixed(0)} KB. Desmos: ${figures.total} problems, ${figures.same} the same, ${figures.words} in words, ${figures.apart} on purpose, ${figures.open} unfinished in both.`);
console.log('Publish ' + path.join(DIST, 'page.html') + ' to https://claude.ai/artifact/8p3dg4r8xSduSD2DmNVjXB. It has no other files.');
