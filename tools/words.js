#!/usr/bin/env node
/*
 * Checks every words table, lays them out, and moves words to and from the review Sheet.
 *
 *   node tools/words.js                       checks every table: each problem, then a summary (exit 1 on any problem)
 *   node tools/words.js --format [file…]      lays out the words files (all of them without a list) and the SDK's
 *                                             Common words, and rewrites each file's list of the common words it uses
 *   node tools/words.js --list <id>           every row of one table (common: the common words)
 *   node tools/words.js --glossary <id>       each row beside the docs/GLOSSARY.md entries its English uses
 *   node tools/words.js --sheet <id>          one Sheet tab as TSV (emoji-school: the emoji picker's School words)
 *   node tools/words.js --sheet board --area <area>   one area of the board's words, such as sync
 *   node tools/words.js --apply <file.tsv>    brings Sheet edits back into the files, then checks
 *   node tools/words.js --left                how many words board.js still has to move, by section
 *   node tools/words.js --left --write        writes tools/words-left.json again, taking out what's gone. It never adds
 *                                             one: with a new word in board.js it writes nothing. --grow lets it add,
 *                                             for a merge commit only (docs/RELEASING.md)
 *
 * A table is a widget's words.js (or an inline <script> that is one Board21.words(…) call in its page), the common
 * words in sdk/board21.js, the starter's (widgets/_template/index.html, inline), and the words around a widget running
 * as its own app (sdk/app-words.js, id app, shown by sdk/app.js), and the picture cards (widgets/cards.js, id cards: a
 * list of cards that each carry their words, which any widget may load), and the board's own words (board-words.js,
 * id board: English for now, shown by board.js with ui() and by index.html with data-t; see "The board's own words"
 * below). Until they're all there, tools/words-left.json lists the words still written in board.js, and a new one is a
 * problem (see "The ratchet" below). A widget with a table lists its languages in the registry (the starter, in its
 * manifest). The rules: docs/WIDGET-SDK.md, "Languages", and docs/TRANSLATING.md.
 * The emoji picker's School words (tools/emoji-school.js) aren't a table, so the count leaves them out. They're checked
 * too, and they get a Sheet tab, id emoji-school: a line for each picture's class words and each name. --apply puts
 * edits back in that file, keeps its layout, and rebuilds sdk/emoji/school.json.
 * It reads the SDK's own "// #region Words" (as tests/words.js does), so the two never disagree.
 * Required as a module (tests/words.js), it writes nothing. No dependencies.
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const SDK = 'sdk/board21.js';
const HINTS = { one: '1. Russian and Ukrainian: 1, 21, 31.', few: '2-4, 22-24', many: '0, 5-20, 25-30. Spanish: 1000000.', other: 'Every other count. Russian and Ukrainian: 1.5.' };
const COLUMNS = ['Key', 'Form', 'Hint', 'Section', 'Note', 'Max', 'English', 'Español', 'Русский', 'Українська', 'OK es', 'OK ru', 'OK uk', 'Comment', 'Hash'];
const META = ['note', 'max', 'fill', 'to'];
const SECTIONS = ['window', 'board', 'dynamic'];
const FORM_ORDER = ['zero', 'one', 'two', 'few', 'many', 'other'];
const LIST = /,\s+([^,]*?[^,\s])\s+(and|or|nor)\s+([^\s,]+)/gi;   // (tests/suites/board.js, the Oxford comma)
// A comma that opens a phrase, not a list: “, such as A or B”, “, unless A or B”, “, here and on your other devices”.
// Unless the item after the "and" starts the same way, as in “as you work, when it opens and when …”.
const OPENS = /^(and|or|nor|but|so|such|like|unless|including|except|if|here)$/i;
// The Oxford commas a sentence lacks: each "and", "or", or "nor" it needs one before. "2 or more" is a count.
function listMisses(s) {
  const first = t => ((/^[“"‘(]*([^\s“"‘(]+)/.exec(t) || [])[1] || '').toLowerCase(), out = [];
  for (const m of s.matchAll(LIST)) {
    const y = first(m[1]), z = first(m[3]);
    if (OPENS.test(y) && y !== z) continue;
    if (/^or$/i.test(m[2]) && /^(more|less|fewer|later)\b/i.test(z)) continue;
    out.push(m[2]);
  }
  return out;
}
const listMiss = s => listMisses(s)[0] || null;
const HTML_ATTRS = ['aria-label', 'title', 'placeholder', 'alt'];
// Words we never use, by stem, in their own language. es tonto means dumb. The rest carry a sexual sense in
// children's text (docs/GLOSSARY.md).
const NEVER = { es: ['tont', 'atont', 'excitad'], ru: ['возбужд'], uk: ['збудж'] };
const DATA_T = /\bdata-t(-aria-label|-title|-placeholder|-alt|-aria-description)?\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
// The board's own words: one table, English for now. A key starts with its area, one of these, from board.js's sections.
const BOARD_WORDS = 'board-words.js';
const BOARD_AREAS = ['common', 'desk', 'window', 'menu', 'picker', 'emoji', 'pages', 'settings', 'look', 'shape', 'about', 'pin', 'apps',
  'lock', 'awake', 'clock', 'font', 'timers', 'quit', 'fullscreen', 'photo', 'paste', 'dev', 'export', 'import', 'sync', 'save', 'backup',
  'setup', 'history', 'merge', 'chrome', 'live', 'dialog', 'toast', 'update', 'offline', 'startup', 'welcome', 'error'];

// ---- Files, with changes held in memory (opts.files: { 'path': text, or null for none }).
function reader(opts = {}) {
  const root = opts.root || ROOT, over = opts.files || {};
  const has = rel => (Object.prototype.hasOwnProperty.call(over, rel) ? over[rel] != null : fs.existsSync(path.join(root, rel)));
  const read = rel => (Object.prototype.hasOwnProperty.call(over, rel) ? over[rel] : fs.readFileSync(path.join(root, rel), 'utf8'));
  return { root, has, read };
}
const lineAt = (text, i) => text.slice(0, i).split('\n').length;

// ---- The SDK's Words region.
function loadRegion(src) {
  const start = src.indexOf('// #region Words'), end = src.indexOf('// #endregion Words', start);
  if (start < 0 || end < 0) throw new Error('Its // #region Words markers are missing.');
  return vm.compileFunction(src.slice(start, end) + '\nreturn Words;', [], { filename: 'board21.js#words' })();
}
const sentence = s => (/[.!?]$/.test(s) ? s : s + '.');
// The Words region, or one message that names the SDK's file once.
function sdkWords(src) {
  try { return loadRegion(src); } catch (e) { throw new Error(`${SDK}: the Words region can’t be read. ${sentence(String(e && e.message || e))}`); }
}
// A text in quotes that ends a sentence: no second period after one that ends in its own.
const endQuote = s => '“' + s + '”' + (/[.!?…]$/.test(s) ? '' : '.');

// ---- A small reader for words files: tokens, then the one call's object literal, with each key's line.
function lex(text) {
  const toks = [];
  let i = 0, line = 1;
  const n = text.length;
  while (i < n) {
    const c = text[i];
    if (c === '\n') { line++; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (c === '/' && text[i + 1] === '/') { while (i < n && text[i] !== '\n') i++; continue; }
    if (c === '/' && text[i + 1] === '*') { const j = text.indexOf('*/', i + 2); const e = j < 0 ? n : j + 2; line += (text.slice(i, e).match(/\n/g) || []).length; i = e; continue; }
    const s = i, l = line;
    if (c === "'" || c === '"' || c === '`') {
      let j = i + 1, out = '';
      while (j < n && text[j] !== c) {
        if (text[j] === '\\') {
          const d = text[j + 1];
          const SIMPLE = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', 0: '\0' };
          if (d === 'u' && text[j + 2] === '{') { const k = text.indexOf('}', j); out += String.fromCodePoint(parseInt(text.slice(j + 3, k), 16)); j = k + 1; continue; }
          if (d === 'u') { out += String.fromCharCode(parseInt(text.slice(j + 2, j + 6), 16)); j += 6; continue; }
          if (d === 'x') { out += String.fromCharCode(parseInt(text.slice(j + 2, j + 4), 16)); j += 4; continue; }
          if (d === '\n') { line++; j += 2; continue; }
          out += Object.prototype.hasOwnProperty.call(SIMPLE, d) ? SIMPLE[d] : d; j += 2; continue;
        }
        if (text[j] === '\n') line++;
        out += text[j]; j++;
      }
      toks.push({ t: c === '`' ? 'tpl' : 'str', v: out, s, e: j + 1, line: l });
      i = j + 1; continue;
    }
    const id = /^[A-Za-z_$][\w$]*/.exec(text.slice(i, i + 200));
    if (id) { toks.push({ t: 'id', v: id[0], s, e: i + id[0].length, line: l }); i += id[0].length; continue; }
    const num = /^(?:0[xX][0-9a-fA-F]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|\.\d+)/.exec(text.slice(i, i + 60));
    if (num) { toks.push({ t: 'num', v: Number(num[0]), s, e: i + num[0].length, line: l }); i += num[0].length; continue; }
    toks.push({ t: 'p', v: c, s, e: i + 1, line: l }); i++;
  }
  return toks;
}
function parseValue(toks, k) {
  const tok = toks[k.i];
  if (!tok) throw new Error('end');
  if (tok.t === 'p' && tok.v === '{') {
    k.i++;
    const node = { type: 'obj', entries: [], s: tok.s, line: tok.line };
    for (;;) {
      const t = toks[k.i];
      if (!t) throw new Error('end');
      if (t.t === 'p' && t.v === '}') { node.e = t.e; k.i++; return node; }
      if (!(t.t === 'str' || t.t === 'id' || t.t === 'num')) throw new Error('key');
      k.i++;
      if (!(toks[k.i] && toks[k.i].t === 'p' && toks[k.i].v === ':')) throw new Error('colon');
      k.i++;
      const child = parseValue(toks, k);
      node.entries.push({ key: String(t.v), keyTok: t, node: child, line: t.line, s: t.s, e: child.e });
      const sep = toks[k.i];
      if (sep && sep.t === 'p' && sep.v === ',') { k.i++; continue; }
      if (sep && sep.t === 'p' && sep.v === '}') continue;
      throw new Error('separator');
    }
  }
  if (tok.t === 'p' && tok.v === '[') {
    k.i++;
    const node = { type: 'arr', items: [], s: tok.s, line: tok.line };
    for (;;) {
      const t = toks[k.i];
      if (!t) throw new Error('end');
      if (t.t === 'p' && t.v === ']') { node.e = t.e; k.i++; return node; }
      node.items.push(parseValue(toks, k));
      const sep = toks[k.i];
      if (sep && sep.t === 'p' && sep.v === ',') { k.i++; continue; }
      if (sep && sep.t === 'p' && sep.v === ']') continue;
      throw new Error('separator');
    }
  }
  if (tok.t === 'p' && tok.v === '-' && toks[k.i + 1] && toks[k.i + 1].t === 'num') { k.i += 2; return { type: 'val', value: -toks[k.i - 1].v, s: tok.s, e: toks[k.i - 1].e, line: tok.line }; }
  if (tok.t === 'str' || tok.t === 'num') { k.i++; return { type: 'val', value: tok.v, s: tok.s, e: tok.e, line: tok.line }; }
  if (tok.t === 'id' && /^(true|false|null)$/.test(tok.v)) { k.i++; return { type: 'val', value: JSON.parse(tok.v), s: tok.s, e: tok.e, line: tok.line }; }
  throw new Error('value');
}
function valueOf(node) {
  if (node.type === 'val') return node.value;
  if (node.type === 'arr') return node.items.map(valueOf);
  const o = {};
  for (const en of node.entries) if (en.key !== '__proto__') o[en.key] = valueOf(en.node);
  return o;
}
const blankBetween = (text, a, b) => /\n[ \t]*\n/.test(text.slice(a, b));

// A table's model, from its object literal: its sections and rows in order, each with its lines.
function modelOf(text, root) {
  const sections = [];
  for (const en of root.entries) {
    const sec = { name: en.key, line: en.line };
    if (en.node.type === 'obj' && en.key !== 'dynamic') {
      let prevEnd = null;
      sec.rows = en.node.entries.map((r, i) => {
        const row = { key: r.key, line: r.line, blank: i > 0 && blankBetween(text, prevEnd, r.s), value: valueOf(r.node), lines: {}, isObj: r.node.type === 'obj' };
        // (a // ---- header on its own line before the row, which --format keeps)
        const heads = text.slice(prevEnd == null ? en.node.s + 1 : prevEnd, r.s).match(/^[ \t]*\/\/ ?----.*$/gm);
        if (heads) row.heads = heads.map(h => h.trim());
        prevEnd = r.e;
        if (r.node.type === 'obj') for (const f of r.node.entries) row.lines[f.key] = f.line;
        return row;
      });
    } else if (en.node.type === 'arr') sec.items = en.node.items.map(it => ({ value: valueOf(it), line: it.line }));
    else sec.value = valueOf(en.node);
    sections.push(sec);
  }
  return { sections };
}

// Reads a words file (or inline table): one Board21.words(…) call of plain text, numbers, lists, and braces, and
// comments. The file never runs. It is only compiled, which runs nothing, to find the line a JavaScript error is on;
// then the tokens prove it holds nothing else. Returns { model, header, trailer } or { problem }. The board's own words
// (board: true) are one self.BOARD21_WORDS = { … }; instead, then the build line tools/release.js writes.
function readTable(rel, text, offset = 0, board = false) {
  const at = n => `${rel} line ${n + offset}`;
  const shape = board ? `${rel}: it holds one self.BOARD21_WORDS = { … };, its build line, and comments. Nothing else.` : `${rel}: a words file holds one Board21.words(…) call and comments. Nothing else.`;
  try { new vm.Script(text, { filename: rel }); } catch (e) {
    if (e && e.name === 'SyntaxError') {
      const m = /:(\d+)\n/.exec(String(e.stack || '')), n = m ? +m[1] : 1;
      const src = (text.split('\n')[n - 1] || '').replace(/\/\/.*$/, '');
      const quotes = (src.replace(/\\./g, '').match(/'/g) || []).length;
      // A ' inside the text: a word's apostrophe, or a third quote on the line. A single one is a text never closed.
      return { problem: /\p{L}'\p{L}/u.test(src) || (quotes % 2 && quotes > 1) ? `${at(n)}: a ' ends the text early. Type ’ instead.` : `${at(n)}: this line can’t be read. Check its quotes, commas, and braces.` };
    }
    return { problem: shape };
  }
  const toks = lex(text), k = { i: 0 };
  const isTok = (t, type, v) => t && t.t === type && t.v === v;
  const isSelf = (i, name) => isTok(toks[i], 'id', 'self') && isTok(toks[i + 1], 'p', '.') && isTok(toks[i + 2], 'id', name) && isTok(toks[i + 3], 'p', '=');
  let root = null, close = null;
  try {
    if (board) {
      if (!isSelf(0, 'BOARD21_WORDS')) throw new Error('shape');
      k.i = 4;
      root = parseValue(toks, k);
      if (root.type !== 'obj') throw new Error('shape');
      close = toks[k.i - 1];
      if (isTok(toks[k.i], 'p', ';')) k.i++;
      if (k.i < toks.length) {   // (the build line)
        if (!isSelf(k.i, 'BOARD21_WORDS_BUILD') || !(toks[k.i + 4] && toks[k.i + 4].t === 'str')) throw new Error('shape');
        k.i += 5;
        if (isTok(toks[k.i], 'p', ';')) k.i++;
      }
    } else {
      if (!isTok(toks[0], 'id', 'Board21') || !isTok(toks[1], 'p', '.') || !isTok(toks[2], 'id', 'words') || !isTok(toks[3], 'p', '(')) throw new Error('shape');
      k.i = 4;
      root = parseValue(toks, k);
      if (root.type !== 'obj' || !isTok(toks[k.i], 'p', ')')) throw new Error('shape');
      k.i++;
      if (isTok(toks[k.i], 'p', ';')) k.i++;
      close = toks[k.i - 1];
    }
    if (k.i !== toks.length) throw new Error('shape');
  } catch (e) { return { problem: shape }; }
  return { model: modelOf(text, root), header: text.slice(0, toks[0].s), trailer: text.slice(close.e), offset, board };
}

// A words file's table as the SDK gets it, { window, board, dynamic }, read without running it.
function parse(rel, text) {
  const t = readTable(rel, text, 0, rel === BOARD_WORDS);
  if (t.problem) throw new Error(t.problem);
  const out = {};
  for (const s of t.model.sections) out[s.name] = s.rows ? Object.fromEntries(s.rows.map(r => [r.key, r.value])) : s.items ? s.items.map(x => x.value) : s.value;
  return out;
}

// ---- The picture cards: widgets/cards.js, one var BOARD21_CARDS = [ … ]; of cards, then the line that adds their
// words. Each card is a row whose key is its word, with its card fields (key, pic, group, min, only) beside note and
// the languages. Like a words file, it never runs.
const CARDS = 'widgets/cards.js';
const CARD_FIELDS = ['key', 'word', 'pic', 'group', 'min', 'only'];
const CARD_GROUPS = ['Academic', 'Sensory', 'Routine', 'Snack', 'Reward', 'Social', 'Seasonal'];
const CARDS_TAIL = 'Board21.words({ window: Object.fromEntries(BOARD21_CARDS.map(c => [c.word, c])) });';
function readCards(rel, text) {
  const shape = `${rel}: it holds one var BOARD21_CARDS = [ … ]; of cards, then ${CARDS_TAIL} Nothing else.`;
  try { new vm.Script(text, { filename: rel }); } catch (e) {
    const m = /:(\d+)\n/.exec(String(e.stack || '')), n = m ? +m[1] : 1;
    const src = (text.split('\n')[n - 1] || '').replace(/\/\/.*$/, ''), quotes = (src.replace(/\\./g, '').match(/'/g) || []).length;
    return { problem: /\p{L}'\p{L}/u.test(src) || (quotes % 2 && quotes > 1) ? `${rel} line ${n}: a ' ends the text early. Type ’ instead.` : `${rel} line ${n}: this line can’t be read. Check its quotes, commas, and braces.` };
  }
  const toks = lex(text), tail = lex(CARDS_TAIL), k = { i: 0 };
  const isTok = (x, type, v) => x && x.t === type && x.v === v;
  let root;
  try {
    if (!isTok(toks[0], 'id', 'var') || !isTok(toks[1], 'id', 'BOARD21_CARDS') || !isTok(toks[2], 'p', '=')) throw new Error('shape');
    k.i = 3;
    root = parseValue(toks, k);
    if (root.type !== 'arr' || !isTok(toks[k.i], 'p', ';')) throw new Error('shape');
    k.i++;
    const rest = toks.slice(k.i);
    if (rest.length !== tail.length || rest.some((x, i) => x.t !== tail[i].t || x.v !== tail[i].v)) throw new Error('shape');
  } catch (e) { return { problem: shape }; }
  let prevEnd = null;
  const rows = root.items.map((it, i) => {
    const value = valueOf(it), lines = {};
    if (it.type === 'obj') for (const f of it.entries) lines[f.key] = f.line;
    const row = { key: value && typeof value.word === 'string' ? value.word : '', line: it.line, blank: i > 0 && blankBetween(text, prevEnd, it.s), value, lines, isObj: it.type === 'obj' };
    prevEnd = it.e;
    return row;
  });
  return { model: { sections: [{ name: 'window', line: root.line, rows }] }, header: text.slice(0, toks[0].s), trailer: '', offset: 0, cards: true };
}
// The picture cards' words as the SDK gets them: { window: { word: { note, en, es, ru, uk } } }.
function parseCards(rel, text) {
  const t = readCards(rel, text);
  if (t.problem) throw new Error(t.problem);
  const pick = v => Object.fromEntries(Object.keys(v).filter(f => !CARD_FIELDS.includes(f)).map(f => [f, v[f]]));
  return { window: Object.fromEntries(t.model.sections[0].rows.map(r => [r.key, pick(r.value)])) };
}
// The picture cards themselves, as the file lists them: { key, word, pic, group, min, only, en, es, ru, uk }.
function cards(rel, text) {
  const t = readCards(rel, text);
  if (t.problem) throw new Error(t.problem);
  return t.model.sections[0].rows.map(r => r.value);
}
// The picture cards laid out: each card's fields on its first line (key, word, pic, group, min, only, then note, max,
// fill, and to), then each language on its own line; a blank line between groups, as the file had.
function cardsText(t, LANGS) {
  const head = tidyLines(t.header);
  while (head.length && !head[head.length - 1]) head.pop();
  const ORDER = CARD_FIELDS.concat(META);
  const card = r => {
    const v = r.value, keys = Object.keys(v), langs = LANGS.filter(l => keys.includes(l));
    const first = ORDER.filter(f => keys.includes(f)).concat(keys.filter(f => !ORDER.includes(f) && !LANGS.includes(f))).map(f => keyText(f) + ': ' + lit(v[f]));
    return '  { ' + first.join(', ') + (langs.length ? ',\n' + langs.map(l => '    ' + l + ': ' + lit(v[l], true)).join(',\n') : '') + ' }';
  };
  const rows = t.model.sections[0].rows;
  return (head.length ? head.join('\n') + '\n' : '') + 'var BOARD21_CARDS = [\n' + rows.map((r, i) => (i && r.blank ? '\n' : '') + card(r)).join(',\n') + '\n];\n' + CARDS_TAIL + '\n';
}

// The common words: `var COMMON_WORDS = {…};` inside // #region Common words in the SDK.
function commonRegion(src) {
  const start = src.indexOf('// #region Common words'), endMark = src.indexOf('// #endregion Common words', start);
  if (start < 0 || endMark < 0) return null;
  const s = src.lastIndexOf('\n', start) + 1, e = src.indexOf('\n', endMark);
  return { s, e: e < 0 ? src.length : e, text: src.slice(s, e < 0 ? src.length : e), line: lineAt(src, s) };
}
function readCommon(src) {
  const reg = commonRegion(src);
  if (!reg) return { problem: `${SDK}: the Common words region is missing.` };
  const toks = lex(reg.text), k = { i: 0 };
  const v = toks.findIndex((t, i) => t.t === 'id' && t.v === 'var' && toks[i + 1] && toks[i + 1].v === 'COMMON_WORDS');
  try {
    if (v < 0 || toks[v + 2].v !== '=') throw new Error('shape');
    k.i = v + 3;
    const root = parseValue(toks, k);
    if (root.type !== 'obj' || !(toks[k.i] && toks[k.i].v === ';')) throw new Error('shape');
    const varLine = reg.text.lastIndexOf('\n', toks[v].s) + 1;
    return { model: modelOf(reg.text, root), region: reg, indent: reg.text.slice(varLine, toks[v].s), head: reg.text.slice(0, varLine), tail: reg.text.slice(toks[k.i].e), offset: reg.line - 1 };
  } catch (e) { return { problem: `${SDK}: Common words holds one var COMMON_WORDS = { window: { … } }; and comments.` }; }
}

// ---- Layout (source spec §1.2): note, max, fill, and to on a row's first line, then en, es, ru, and uk each on its own
// line; rows with only English on one line, but the board's own words, whose en goes on its own line after its note; a
// blank line between groups, as the file had, and each // ---- header before its row.
const IDENT = /^[A-Za-z_$][\w$]*$/;
const q = s => "'" + String(s).replace(/[\\'\n\r\t\u2028\u2029]/g, c => ({ '\\': '\\\\', "'": "\\'", '\n': '\\n', '\r': '\\r', '\t': '\\t', '\u2028': '\\u2028', '\u2029': '\\u2029' })[c]) + "'";
const keyText = k => (IDENT.test(k) ? k : q(k));
function lit(v, forms) {
  if (typeof v === 'string') return q(v);
  if (v === null || typeof v !== 'object') return String(v);
  if (Array.isArray(v)) return '[' + v.map(x => lit(x)).join(', ') + ']';
  let keys = Object.keys(v);
  if (forms) keys = FORM_ORDER.filter(f => keys.includes(f)).concat(keys.filter(f => !FORM_ORDER.includes(f)));
  return keys.length ? '{ ' + keys.map(k => keyText(k) + ': ' + lit(v[k], false)).join(', ') + ' }' : '{}';
}
function rowText(row, ind, LANGS, board) {
  const v = row.value;
  if (!v || typeof v !== 'object' || Array.isArray(v)) return ind + keyText(row.key) + ': ' + lit(v);
  const keys = Object.keys(v);
  const meta = META.filter(f => keys.includes(f)).concat(keys.filter(f => !META.includes(f) && !LANGS.includes(f)));
  const langs = LANGS.filter(l => keys.includes(l));
  const field = f => keyText(f) + ': ' + lit(v[f], LANGS.includes(f));
  if (!langs.length || (langs.length === 1 && langs[0] === 'en' && !(board && meta.length))) {
    const all = meta.concat(langs).map(field);
    return ind + keyText(row.key) + ': ' + (all.length ? '{ ' + all.join(', ') + ' }' : '{}');
  }
  const first = ind + keyText(row.key) + ': {' + (meta.length ? ' ' + meta.map(field).join(', ') + ',' : '');
  return first + '\n' + langs.map(l => ind + '  ' + field(l)).join(',\n') + ' }';
}
function tableText(model, ind, LANGS, board) {
  const order = SECTIONS.filter(n => model.sections.some(s => s.name === n)).map(n => model.sections.find(s => s.name === n))
    .concat(model.sections.filter(s => !SECTIONS.includes(s.name)));
  const out = order.map(sec => {
    if (sec.rows) {
      if (!sec.rows.length) return ind + '  ' + keyText(sec.name) + ': {}';
      const row = (r, i) => (i && r.blank ? '\n' : '') + (r.heads || []).map(h => ind + '    ' + h + '\n').join('') + rowText(r, ind + '    ', LANGS, board);
      return ind + '  ' + keyText(sec.name) + ': {\n' + sec.rows.map(row).join(',\n') + '\n' + ind + '  }';
    }
    return ind + '  ' + keyText(sec.name) + ': ' + lit(sec.items ? sec.items.map(x => x.value) : sec.value);
  });
  return '{\n' + out.join(',\n') + '\n' + ind + '}';
}
const tidyLines = text => text.split('\n').map(l => l.replace(/[ \t]+$/, ''));
function fileText(t, Words, used) {
  const head = tidyLines(t.header);
  while (head.length && !head[head.length - 1]) head.pop();
  const tail = tidyLines(t.trailer.replace(/^\s*;?/, ''));
  const keep = [];
  for (let i = 0; i < tail.length; i++) {
    if (/^\/\/ Common words used here/.test(tail[i])) { while (i + 1 < tail.length && /^\/\/\s*b21\./.test(tail[i + 1])) i++; continue; }
    if (tail[i]) keep.push(tail[i]);
  }
  const common = Words.COMMON_WORDS.window, keys = Object.keys(common).filter(k => used.includes(k));
  const width = Math.max(0, ...keys.map(k => k.length)) + 2;
  const show = v => (typeof v === 'string' ? v : v && typeof v === 'object' ? v.other || '' : '');
  const list = keys.length ? ['// Common words used here (edit them in sdk/board21.js):'].concat(keys.map(k => '// ' + k.padEnd(width) + ['en', 'es', 'ru', 'uk'].map(l => show(common[k][l])).join(' | '))) : [];
  return (head.length ? head.join('\n') + '\n' : '') + 'Board21.words(' + tableText(t.model, '', Words.LANGS) + ');\n' + keep.concat(list).map(l => l + '\n').join('');
}
// The board's own words laid out: the header, self.BOARD21_WORDS = { … };, then the build line and anything after it.
function boardText(t, LANGS) {
  const head = tidyLines(t.header);
  while (head.length && !head[head.length - 1]) head.pop();
  const tail = tidyLines(t.trailer.replace(/^\s*;?/, '')).filter(Boolean);
  return (head.length ? head.join('\n') + '\n' : '') + 'self.BOARD21_WORDS = ' + tableText(t.model, '', LANGS, true) + ';\n' + tail.map(l => l + '\n').join('');
}
function commonText(src, c, Words) {
  const head = tidyLines(c.head).join('\n');
  const region = head + c.indent + 'var COMMON_WORDS = ' + tableText(c.model, c.indent, Words.LANGS) + ';\n' + c.indent + '// #endregion Common words';
  return src.slice(0, c.region.s) + region + src.slice(c.region.e);
}

// ---- The widgets and their tables.
function registry(r) {
  const box = vm.createContext(Object.create(null), { codeGeneration: { strings: false, wasm: false } });
  vm.runInContext('var self = this;', box);
  vm.runInContext(r.read('widgets/registry.js'), box, { filename: 'widgets/registry.js', timeout: 1000 });
  return Array.from(box.BOARD21_WIDGETS || []).filter(w => w && !w.external);
}
// Every table: { id, file, files (the widget's own, with its table taken out), text, offset, langs (the languages it
// lists), read: readTable's result }. Then the starter's (id _template), with its manifest's languages, and last the
// apps' (id app), whose words sdk/app.js shows.
const TEMPLATE = 'widgets/_template/index.html';
const APP_WORDS = 'sdk/app-words.js';
function inlineTable(r, id, entry, files, langs) {
  const html = r.read(entry);
  for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
    if (!/^\s*Board21\.words\(/.test(m[1])) continue;
    const s = m.index + '<script>'.length;
    return { id, file: entry, inline: true, files, text: m[1], offset: lineAt(html, s) - 1, cut: [s, s + m[1].length], langs };
  }
  return null;
}
function tables(r) {
  const out = [];
  for (const w of registry(r)) {
    const dir = path.posix.dirname(w.entry), file = dir + '/words.js';
    const files = (w.files && w.files.length ? w.files : [w.entry]).filter(f => f !== file && r.has(f));
    if (r.has(file)) { out.push({ id: w.id, file, files, text: r.read(file), offset: 0, langs: w.languages }); continue; }
    if (!r.has(w.entry)) continue;
    const t = inlineTable(r, w.id, w.entry, files, w.languages);
    if (t) out.push(t);
  }
  if (r.has(TEMPLATE)) {
    let langs;
    try { const m = /<script type="application\/json" id="board21-widget">([\s\S]*?)<\/script>/.exec(r.read(TEMPLATE)); langs = m ? JSON.parse(m[1]).languages : undefined; } catch (e) { langs = undefined; }
    const t = inlineTable(r, '_template', TEMPLATE, [TEMPLATE], langs);
    if (t) out.push(Object.assign(t, { template: true }));
  }
  if (r.has(APP_WORDS)) out.push({ id: 'app', file: APP_WORDS, files: ['sdk/app.js'].filter(f => r.has(f)), text: r.read(APP_WORDS), offset: 0, langs: ['en', 'es', 'ru', 'uk'] });
  if (r.has(CARDS)) out.push({ id: 'cards', file: CARDS, cards: true, files: [], text: r.read(CARDS), offset: 0, langs: ['en', 'es', 'ru', 'uk'] });
  // (the board's own words: English only, so no languages)
  if (r.has(BOARD_WORDS)) out.push({ id: 'board', file: BOARD_WORDS, boardTable: true, files: ['board.js', 'index.html', 'sw.js'].filter(f => r.has(f)), text: r.read(BOARD_WORDS), offset: 0 });
  return out;
}

// ---- What the widget's files name: keys in t(…), ui(…), and data-t*; and every quoted string.
function scanCode(text) {
  const named = [], quoted = new Set();
  const call = /(?:^|[^\w$.])(?:Board21\.)?(t|ui)\(/g;
  let m;
  while ((m = call.exec(text))) {
    let i = m.index + m[0].length, depth = 1;
    while (i < text.length && depth) {
      const c = text[i];
      if (c === "'" || c === '"' || c === '`') {
        let j = i + 1;
        while (j < text.length && text[j] !== c) j += text[j] === '\\' ? 2 : 1;
        const s = text.slice(i + 1, j);
        if (/^[a-z][a-zA-Z0-9]*(\.[a-z][a-zA-Z0-9]*)*$/.test(s)) named.push({ key: s, how: m[1], line: lineAt(text, i) });
        i = j + 1; continue;
      }
      if (c === '(') depth++;
      if (c === ')') depth--;
      i++;
    }
  }
  for (const d of text.matchAll(DATA_T)) named.push({ key: d[2] != null ? d[2] : d[3], how: 'data-t', line: lineAt(text, d.index) });
  for (const s of text.matchAll(/(['"`])([^'"`\n]*)\1/g)) quoted.add(s[2]);
  return { named, quoted };
}
// HTML outside <title>, <script>, <style>, and translate="no": its text and labels with a letter in them.
function scanHtml(text) {
  const out = [], stack = [{ tag: '', attrs: {}, off: false }];
  const VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i;
  const decode = s => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (m, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' })[e.toLowerCase()] ||
    String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)));
  const re = /<!--[\s\S]*?-->|<!(?:[^>]*)>|<(script|style|title)\b[^>]*>[\s\S]*?<\/\1\s*>|<\/([A-Za-z][\w-]*)\s*>|<([A-Za-z][\w-]*)((?:\s+[^\s=/>]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|[^<]+/g;
  let m;
  while ((m = re.exec(text))) {
    const top = stack[stack.length - 1];
    if (m[3]) {
      const attrs = {};
      for (const a of m[4].matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) attrs[a[1].toLowerCase()] = decode(a[2] != null ? a[2] : a[3] != null ? a[3] : a[4] != null ? a[4] : '');
      const el = { tag: m[3].toLowerCase(), attrs, off: top.off || attrs.translate === 'no', line: lineAt(text, m.index) };
      if (!el.off) for (const a of HTML_ATTRS) if (attrs[a] != null && /\p{L}/u.test(attrs[a])) out.push({ kind: a, text: attrs[a].replace(/\s+/g, ' ').trim(), el, line: el.line });
      if (!m[5] && !VOID.test(el.tag)) stack.push(el);
    } else if (m[2]) {
      const tag = m[2].toLowerCase();
      for (let i = stack.length - 1; i > 0; i--) if (stack[i].tag === tag) { stack.length = i; break; }
    } else if (!/^</.test(m[0])) {
      const s = decode(m[0]).replace(/\s+/g, ' ').trim();
      if (s && /\p{L}/u.test(s) && !top.off && top.tag) out.push({ kind: 'text', text: s, el: top, line: lineAt(text, m.index + m[0].search(/\S/)) });
    }
  }
  return out;
}

// ---- The board's own words: where board.js, index.html, and sw.js name them.
// A line number for each place in a long file, without counting from the start each time.
function lineFinder(text) {
  const starts = [0];
  for (let i = text.indexOf('\n'); i >= 0; i = text.indexOf('\n', i + 1)) starts.push(i + 1);
  return at => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= at) lo = mid; else hi = mid - 1; } return lo + 1; };
}
// The text inside a JavaScript string literal, with its escapes read.
const SIMPLE_ESC = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', 0: '\0' };
const unquote = s => s.replace(/\\(?:u\{([0-9a-fA-F]+)\}|u([0-9a-fA-F]{4})|x([0-9a-fA-F]{2})|([\s\S]))/g,
  (m, cp, u, x, c) => (cp ? String.fromCodePoint(parseInt(cp, 16)) : u || x ? String.fromCharCode(parseInt(u || x, 16)) : c === '\n' ? '' : SIMPLE_ESC[c] || c));
// board.js: ui('key'), ui.html('key'), ui.has('key'), and ui.boot('key', 'English'), by their first argument only, on
// lines that aren't comments. A key built in code, ui('look.' + mode), is left to dynamic. A t( scan would misread
// board.js, where t is a message, a time, and a counter. Each with how (ui, html, has, or boot) and, for ui.boot, its
// English (null when it isn't in quotes).
function scanBoardCode(text) {
  const out = [], line = lineFinder(text);
  for (const m of text.matchAll(/(?<![\w$.])ui(?:\.(html|has|boot))?\(\s*(['"])([^'"\n]+)\2(?=\s*[,)])/g)) {
    if (/^\s*(\/\/|\*|\/\*)/.test(text.slice(text.lastIndexOf('\n', m.index) + 1, m.index))) continue;   // (a comment)
    const u = { key: m[3], how: m[1] || 'ui', line: line(m.index) };
    if (u.how === 'boot') { const b = /^\s*,\s*(['"])((?:\\.|(?!\1)[^\\\n])*)\1\s*\)/.exec(text.slice(m.index + m[0].length, m.index + m[0].length + 2000)); u.en = b ? unquote(b[2]) : null; }
    out.push(u);
  }
  return out;
}
// sw.js runs with no table, so its words stay there, each marked with its row: /* words: offline.notYet */ 'Not available
// offline yet'. Each with its key, its English, and its line.
function scanMirrors(text) {
  const line = lineFinder(text);
  return Array.from(text.matchAll(/\/\*\s*words:\s*([^\s*]+)\s*\*\/\s*(['"])((?:\\.|(?!\2)[^\\\n])*)\2/g), m => ({ key: m[1], en: unquote(m[3]), line: line(m.index) }));
}
// index.html, for the board's table: as scanHtml, but translate="no" doesn't hide text (it keeps the browser's
// translator off names), and data-t-none does: text shown before board.js runs, or with scripts off, stays English.
// Returns each element: its tag, attributes, line, own text runs (each with its line), and its data-t-part children,
// whose text belongs to them, not to it.
function scanBoardHtml(text) {
  const els = [], stack = [{ tag: '', attrs: {}, off: false, runs: [], parts: [] }];
  const VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i;
  const decode = s => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (m, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' })[e.toLowerCase()] ||
    String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)));
  const re = /<!--[\s\S]*?-->|<!(?:[^>]*)>|<(script|style|title)\b[^>]*>[\s\S]*?<\/\1\s*>|<\/([A-Za-z][\w-]*)\s*>|<([A-Za-z][\w-]*)((?:\s+[^\s=/>]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|[^<]+/g;
  const line = lineFinder(text);
  let m;
  while ((m = re.exec(text))) {
    const top = stack[stack.length - 1];
    if (m[3]) {
      const attrs = {};
      for (const a of m[4].matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) attrs[a[1].toLowerCase()] = decode(a[2] != null ? a[2] : a[3] != null ? a[3] : a[4] != null ? a[4] : '');
      const el = { tag: m[3].toLowerCase(), attrs, off: top.off || attrs['data-t-none'] != null, line: line(m.index), runs: [], parts: [], parent: top };
      if (attrs['data-t-part'] != null) top.parts.push(el);
      els.push(el);
      if (!m[5] && !VOID.test(el.tag)) stack.push(el);
    } else if (m[2]) {
      const tag = m[2].toLowerCase();
      for (let i = stack.length - 1; i > 0; i--) if (stack[i].tag === tag) { stack.length = i; break; }
    } else if (!/^</.test(m[0])) {
      const s = decode(m[0]).replace(/\s+/g, ' ').trim();
      if (s && top.tag) top.runs.push({ text: s, line: line(m.index + m[0].search(/\S/)) });
    }
  }
  return els;
}

// The board's own words in board.js, index.html, and sw.js: every key named has a row, ui.boot's English and sw.js's
// copies match their rows, a row that holds HTML is shown with ui.html(), and index.html's words have data-t. Adds every
// key named, and every quoted string, to quoted (for "isn't used"). Then the apps' words that say they're the same as a
// board row. Returns the problems.
function boardFiles(r, t, rows, quoted, Words) {
  const out = [], byKey = new Map(rows.map(x => [x.key, x.value]));
  const texts = v => (v && typeof v.en === 'string' ? [v.en] : v && v.en && typeof v.en === 'object' ? Object.values(v.en).filter(x => typeof x === 'string') : []);
  const named = (f, key, line) => { quoted.add(key); if (!byKey.has(key)) { out.push(`${f} line ${line}: no row for ${key}.`); return null; } return byKey.get(key) || {}; };
  const differs = (f, line, text, key, v) => { if (typeof v.en === 'string' && v.en !== text) out.push(`${f} line ${line}: “${text}” doesn’t match ${key} in English, ${endQuote(v.en)}`); };
  for (const f of t.files) {
    const text = r.read(f);
    for (const s of text.matchAll(/(['"`])([^'"`\n]*)\1/g)) quoted.add(s[2]);
    if (/\.html?$/.test(f)) { out.push(...boardHtml(f, text, named, differs)); continue; }
    for (const u of scanMirrors(text)) { const v = named(f, u.key, u.line); if (v) differs(f, u.line, u.en, u.key, v); }
    for (const u of scanBoardCode(text)) {
      const v = named(f, u.key, u.line);
      if (!v) continue;
      if ((u.how === 'ui' || u.how === 'boot') && texts(v).some(x => /[<&]/.test(x))) out.push(`${f} line ${u.line}: ${u.key} holds HTML. Show it with ui.html().`);
      if (u.how === 'boot') { if (u.en == null) out.push(`${f} line ${u.line}: ui.boot('${u.key}', …) needs its English in quotes.`); else differs(f, u.line, u.en, u.key, v); }
    }
  }
  // The apps' words (sdk/app-words.js): a row whose note says "Same as the board’s key." has that row's English.
  if (r.has(APP_WORDS)) {
    const app = readTable(APP_WORDS, r.read(APP_WORDS));
    for (const s of app.problem ? [] : app.model.sections) for (const row of s.rows || []) {
      const v = row.value || {}, m = typeof v.note === 'string' && /Same as the board’s ([a-z][a-zA-Z0-9.]*[a-zA-Z0-9])\./.exec(v.note), at = `${APP_WORDS} line ${row.lines.note || row.line}`;
      if (!m) continue;
      const b = byKey.get(m[1]), show = x => (typeof x === 'string' ? x : x && typeof x === 'object' ? x.other || '' : '');
      if (!byKey.has(m[1])) out.push(`${at}: ${row.key}’s note names the board’s ${m[1]}, which has no row.`);
      else if (JSON.stringify(v.en) !== JSON.stringify(b && b.en)) out.push(`${at}: “${show(v.en)}” doesn’t match the board’s ${m[1]} in English, ${endQuote(show(b && b.en))}`);
    }
  }
  return out;
}
// index.html: each data-t key has a row, and each element's text and labels match it. An element's text is its own runs
// joined with one space, against its row with each {part} its data-t-part children fill taken out. Text with no data-t
// is a problem once the page has data-t: until then its English stays as it is.
function boardHtml(f, text, named, differs) {
  const out = [], tagged = /\sdata-t(-aria-label|-title|-placeholder|-alt|-aria-description)?\s*=/.test(text);
  for (const el of scanBoardHtml(text)) {
    if (el.off) continue;
    const key = el.attrs['data-t'], part = el.attrs['data-t-part'];
    if (part != null && el.parent.attrs['data-t'] == null) out.push(`${f} line ${el.line}: data-t-part="${part}" needs data-t on its parent.`);
    for (const a of HTML_ATTRS.concat('aria-description')) {
      const said = el.attrs[a], k = el.attrs['data-t-' + a];
      if (k != null) { const v = named(f, k, el.line); if (v && said != null) differs(f, el.line, said.replace(/\s+/g, ' ').trim(), k, v); }
      else if (tagged && said != null && /\p{L}/u.test(said)) out.push(`${f} line ${el.line}: “${said.replace(/\s+/g, ' ').trim()}” isn’t in the words table. Add data-t-${a} with its key.`);
    }
    if (key == null) {
      if (tagged) for (const run of el.runs) if (/\p{L}/u.test(run.text)) out.push(`${f} line ${run.line}: “${run.text}” isn’t in the words table. Add data-t with its key.`);
      continue;
    }
    const v = named(f, key, el.line);
    if (!v || typeof v.en !== 'string') continue;
    const parts = el.parts.map(p => p.attrs['data-t-part']), has = Words_placeholders(v.en);
    for (const p of el.parts) if (!has.includes(p.attrs['data-t-part'])) out.push(`${f} line ${p.line}: ${key} has no {${p.attrs['data-t-part']}}. Add it where the part goes.`);
    if (!el.runs.length && !parts.length) continue;
    const own = el.runs.map(x => x.text).join(' '), want = v.en.replace(/\{([A-Za-z0-9]+)\}/g, (m, n) => (parts.includes(n) ? ' ' : m)).replace(/\s+/g, ' ').trim();
    if (own !== want) out.push(`${f} line ${el.line}: “${own}” doesn’t match ${key} in English, ${endQuote(v.en)}`);
  }
  return out;
}
const Words_placeholders = s => Array.from(new Set(Array.from(String(s).matchAll(/\{([A-Za-z0-9]+)\}/g), m => m[1])));

// ---- The ratchet: the words still written in board.js, until each has a row. tools/wordy.js finds the text in board.js
// that reads like words. tools/words-left.json lists what it found, each text with the code just before it when it was
// listed, sorted, with no line numbers, so it changes only when words do. Text the list doesn't hold is a problem, by its
// line. So is an entry board.js no longer has, until --left --write takes it out. The list only shrinks: a merge commit
// may grow it with --grow (docs/RELEASING.md). No list is an empty one. It counts by text, so a word that moves to ui()
// while a copy of it turns up elsewhere in the same change goes unseen.
const LEFT = 'tools/words-left.json';
const LEFT_NOTE = 'Words still written in board.js, each with the code just before it. Give each a row in board-words.js, then run node tools/words.js --left --write. The list only shrinks.';
let wordyLast = null;   // (the last board.js scanned: tests/words.js checks the real files more than once)
function wordyRuns(src) {
  if (!wordyLast || wordyLast.src !== src) wordyLast = { src, runs: require('./wordy.js').wordy(src) };
  return wordyLast.runs;
}
const byText = (a, b) => (a.text !== b.text ? (a.text < b.text ? -1 : 1) : a.before === b.before ? 0 : a.before < b.before ? -1 : 1);
function leftText(entries) {
  const rows = entries.map(e => ({ text: e.text, before: e.before })).sort(byText).map(e => `    { "text": ${JSON.stringify(e.text)}, "before": ${JSON.stringify(e.before)} }`);
  return `{\n  "note": ${JSON.stringify(LEFT_NOTE)},\n  "left": [${rows.length ? '\n' + rows.join(',\n') + '\n  ' : ''}]\n}\n`;
}
// The list: { entries, text }, or { problem }. With no file, an empty list.
function readLeft(r) {
  if (!r.has(LEFT)) return { entries: [], text: null };
  const text = r.read(LEFT);
  let data;
  try { data = JSON.parse(text); } catch (e) { return { problem: `${LEFT} can’t be read. ${sentence(String(e && e.message || e))}` }; }
  if (!data || !Array.isArray(data.left) || data.left.some(e => !e || typeof e.text !== 'string' || typeof e.before !== 'string')) return { problem: `${LEFT}: it holds a note and left, a list of { "text", "before" }.` };
  return { entries: data.left, text };
}
// Each run takes an entry with its text and the code before it, then any entry left with its text. So a run board.js
// has beyond the list is the new one, by its line, and an entry keeps the code it was listed with until it goes.
// Returns { added: runs, kept: entries, gone: [{ text, n }] }.
function leftCompare(entries, runs) {
  const free = new Map(), used = new Set(), added = [], rest = [];
  for (const e of entries) for (const k of [e.text + '\u0000' + e.before, e.text]) { if (!free.has(k)) free.set(k, []); free.get(k).push(e); }
  const claim = k => { const a = free.get(k); while (a && a.length) { const e = a.shift(); if (!used.has(e)) { used.add(e); return e; } } return null; };
  for (const x of runs) if (!claim(x.text + '\u0000' + x.before)) rest.push(x);
  for (const x of rest) if (!claim(x.text)) added.push(x);
  const kept = entries.filter(e => used.has(e)), gone = new Map();
  for (const e of entries) if (!used.has(e)) gone.set(e.text, (gone.get(e.text) || 0) + 1);
  return { added, kept, gone: [...gone].map(([text, n]) => ({ text, n })) };
}
const newWords = added => added.map(x => `board.js line ${x.line}: “${x.text}” has no row. Add it to board-words.js and show it with ui().`);
const goneText = gone => { const n = gone.reduce((a, g) => a + g.n, 0); return `${LEFT} lists ${n.toLocaleString('en-US')} ${n === 1 ? 'text' : 'texts'} board.js no longer has, such as ${endQuote(gone[0].text)}`; };
function ratchet(r) {
  if (!r.has('board.js')) return [];
  const rd = readLeft(r);
  if (rd.problem) return [rd.problem];
  const { added, gone } = leftCompare(rd.entries, wordyRuns(r.read('board.js'))), out = newWords(added);
  if (gone.length) out.push(goneText(gone) + ' Run node tools/words.js --left --write.');
  else if (rd.text != null && !added.length && leftText(rd.entries) !== rd.text) out.push(`${LEFT} isn’t laid out. Run node tools/words.js --left --write.`);
  return out;
}
// board.js's numbered sections: “  // 10. Widget Picker panel” under a line of = or -, named up to a colon or a
// bracket. A part's end, such as “// ---- (end of section 12b)”, goes back to the section it was in. [{ line, name }]
function sectionsOf(src) {
  const lines = src.split('\n'), out = [], open = [];
  for (let i = 1; i < lines.length; i++) {
    const m = /^ {2}\/\/ (\d+[a-z]?\. [^:(]*[^:(\s])/.exec(lines[i]);
    if (m && /^ {2}\/\/ [=-]{20,}$/.test(lines[i - 1])) { open.push(m[1]); out.push({ line: i + 1, name: m[1] }); }
    else if (/^ {2}\/\/ -+ \(?end of /.test(lines[i]) && open.length > 1) { open.pop(); out.push({ line: i + 1, name: open[open.length - 1] }); }
  }
  return out;
}
// --left: what's left now, by section, and how it stands against the list. Returns { runs, counts: [[section, n]],
// added, gone, problem, text: the list as --left --write would write it, was: the list's own text }.
function left(opts = {}) {
  const r = reader(opts), src = r.has('board.js') ? r.read('board.js') : '', runs = wordyRuns(src), rd = readLeft(r);
  const secs = sectionsOf(src), counts = new Map();
  for (const x of runs) {
    let name = 'Before the first section';
    for (const sec of secs) { if (sec.line > x.line) break; name = sec.name; }
    counts.set(name, (counts.get(name) || 0) + 1);
  }
  const cmp = rd.problem ? { added: runs, kept: [], gone: [] } : leftCompare(rd.entries, runs);
  return { runs, counts: [...counts], added: cmp.added, gone: cmp.gone, problem: rd.problem || null, text: leftText(cmp.kept.concat(cmp.added)), was: rd.problem ? null : rd.text };
}
// --left --write: the list less what's gone, or nothing when board.js has a word it doesn't hold (with grow, a merge
// commit's way in, it adds them). What stays is written as it was, so the list changes only when words do.
// Returns { text: what to write, or null, messages, refused }.
function leftWrite(opts = {}) {
  const l = left(opts), fmt = n => n.toLocaleString('en-US');
  if (l.added.length && !opts.grow) {
    return { text: null, refused: true, messages: (l.problem ? [l.problem] : newWords(l.added)).concat(`Nothing was written: ${LEFT} only shrinks. A merge commit may pass --grow.`) };
  }
  if (l.added.length) return { text: l.text, refused: false, messages: [`${LEFT}: ${fmt(l.added.length)} added, ${fmt(l.runs.length)} left. Name them in the merge commit:`].concat(l.added.map(x => `  “${x.text}” (board.js line ${x.line})`)) };
  if (l.text === l.was || (!l.runs.length && l.was == null)) return { text: null, refused: false, messages: [`${LEFT} is up to date. ${fmt(l.runs.length)} left.`] };
  const n = l.gone.reduce((a, g) => a + g.n, 0);
  return { text: l.text, refused: false, messages: [n ? `${LEFT}: ${fmt(n)} gone, ${fmt(l.runs.length)} left.` : `${LEFT}: written again. ${fmt(l.runs.length)} left.`] };
}

// ---- The check.
function check(opts = {}) {
  const r = reader(opts), problems = [], list = [];
  let Words;
  const sdkText = r.read(SDK);
  try { Words = sdkWords(sdkText); } catch (e) { return { tables: [], rows: 0, problems: [e.message] }; }
  const LANGS = Words.LANGS, NAME = Words.IN_ENGLISH, common = Words.COMMON_WORDS.window;
  const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('en', { granularity: 'grapheme' }) : null;
  const graphemes = s => (seg ? [...seg.segment(s)].length : [...s].length);
  const names = set => (set.length ? Words.andList(set.map(p => '{' + p + '}')) : 'none');
  const strings = v => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.keys(v).map(f => v[f]).filter(x => typeof x === 'string') : []);
  const sentences = s => s.split(/\n+|(?<=[.!?;:])\s+/);

  const commonRead = readCommon(sdkText);
  const all = [{ id: 'common', file: SDK, common: true, read: commonRead }].concat(tables(r).map(t => Object.assign(t, { read: t.cards ? readCards(t.file, t.text) : readTable(t.file, t.text, t.offset, !!t.boardTable) })));
  // The picture cards' words: a widget can name one (each widget loads the file), and never takes one for its own row.
  const cardsT = all.find(t => t.cards && !t.read.problem), cardWords = new Set(cardsT ? cardsT.read.model.sections[0].rows.map(x => x.key) : []);
  for (const t of all) {
    const rd = t.read;
    if (rd.problem) { problems.push(rd.problem); list.push({ id: t.id, file: t.file, inline: !!t.inline, rows: 0 }); continue; }
    const off = rd.offset || 0, at = n => `${t.file} line ${n + off}`;
    // (a widget whose page loads the picture cards: <script src="../cards.js"></script>)
    const loads = !t.cards && !t.common && !t.boardTable && (t.files || []).some(f => /\.html?$/.test(f) && /<script src="\.\.\/cards\.js"><\/script>/.test(r.read(f)));
    const secs = rd.model.sections, rowsOf = n => (secs.find(s => s.name === n && s.rows) || { rows: [] }).rows;
    let count = 0;
    for (const s of secs) if (!SECTIONS.includes(s.name)) problems.push(`${at(s.line)}: “${s.name}” isn’t a section. Use window, board, or dynamic.`);
    // (the board's own words: board rows, English for now, each key starting with its area)
    if (t.boardTable) for (const s of secs) if (s.name === 'window') problems.push(`${at(s.line)}: the board’s words are English for now. Put them in board, not window.`);
    const seen = new Map();
    for (const sec of ['window', 'board']) {
      for (const row of rowsOf(sec)) {
        count++;
        const k = row.key, v = row.value, ln = f => at(row.lines[f] || row.line);
        if (seen.has(k)) problems.push(seen.get(k) === sec ? `${at(row.line)}: ${k} is in ${sec} twice. Keep one.` : `${at(row.line)}: ${k} is in ${seen.get(k)} and ${sec}. Keep it in one.`);
        seen.set(k, sec);
        if (!Words.KEY_RE.test(k)) problems.push(`${at(row.line)}: “${k}” isn’t a key. Use words joined by dots, such as chip.min.`);
        else if (!t.common && /^b21\./.test(k)) problems.push(`${at(row.line)}: ${k} is a common word. Use it without a row.`);
        else if (t.boardTable && !BOARD_AREAS.includes(k.split('.')[0])) problems.push(`${at(row.line)}: ${k} needs one of the board’s areas first, such as common or picker. BOARD_AREAS in tools/words.js lists them.`);
        if (!row.isObj || !v || typeof v !== 'object' || Array.isArray(v)) { problems.push(`${at(row.line)}: ${k} needs braces: ${sec === 'board' ? '{ en: … }' : '{ en: …, es: …, ru: …, uk: … }'}.`); continue; }
        if (t.cards) for (const f of Object.keys(v)) { if (!META.includes(f) && !CARD_FIELDS.includes(f) && !LANGS.includes(f)) problems.push(`${at(row.line)}: ${k || 'a card'} has “${f}”. A card takes key, word, pic, group, min, only, note, and its languages.`); }
        else for (const f of Object.keys(v)) if (!META.includes(f) && !LANGS.includes(f) && !(t.boardTable && f === 'noList')) problems.push(`${at(row.line)}: ${k} has “${f}”. A row takes note, max, fill, to, and its languages.`);
        if (loads && cardWords.has(k)) problems.push(`${at(row.line)}: ${k} is a picture card’s word too, in ${CARDS}. Use another key.`);
        if (v.to !== undefined && v.to !== 'teacher') problems.push(`${ln('to')}: ${k}’s to can only be 'teacher'.`);
        // (a board row whose English only looks like a list to the comma check: its English can't change)
        if (t.boardTable && v.noList !== undefined && v.noList !== true) problems.push(`${ln('noList')}: ${k}’s noList can only be true.`);
        if (v.max !== undefined && !(Number.isInteger(v.max) && v.max > 0)) problems.push(`${ln('max')}: ${k}’s max is a number of characters, such as 6.`);
        // Languages: window rows all four, board rows English only, and all the board's own words.
        const langs = sec === 'window' && !t.boardTable ? LANGS : ['en'];
        for (const l of langs) {
          if (v[l] === undefined) { problems.push(`${at(row.line)}: ${k} has no ${NAME[l]}.`); continue; }
          if (typeof v[l] !== 'string' && !(v[l] && typeof v[l] === 'object' && !Array.isArray(v[l]))) { problems.push(`${ln(l)}: ${k}’s ${NAME[l]} isn’t text in quotes.`); continue; }
          if (typeof v[l] === 'string' ? !v[l].trim() : Object.keys(v[l]).some(f => typeof v[l][f] !== 'string' || !v[l][f].trim())) problems.push(`${ln(l)}: ${k}’s ${NAME[l]} is empty.`);
        }
        if (sec === 'board' || t.boardTable) {
          const extra = LANGS.filter(l => l !== 'en' && v[l] !== undefined);
          if (extra.length) problems.push(t.boardTable ? `${ln(extra[0])}: ${k} has ${NAME[extra[0]]}. The board’s words are English for now.` : `${ln(extra[0])}: ${k} is a menu or title bar row. It takes English only for now.`);
        }
        const present = langs.filter(l => v[l] && (typeof v[l] === 'string' || typeof v[l] === 'object'));
        // Plural forms, exactly as each language needs them.
        const plural = v.en && typeof v.en === 'object';
        for (const l of present) {
          const val = v[l], need = Words.FORMS[l], may = (Words.OPTIONAL_FORMS && Words.OPTIONAL_FORMS[l]) || [];
          if (typeof val === 'object') {
            const have = Object.keys(val), lack = need.filter(f => !have.includes(f)), extra = have.filter(f => !need.includes(f) && !may.includes(f));
            if (!plural && l !== 'en') problems.push(`${ln(l)}: ${k} in ${NAME[l]} has plural forms. English has none.`);
            else if (lack.length) problems.push(`${ln(l)}: ${k} in ${NAME[l]} needs ${Words.andList(need)}.`);
            else if (extra.length) problems.push(`${ln(l)}: ${k} in ${NAME[l]} has ${Words.andList(extra)}. ${NAME[l]} uses ${Words.andList(need)}.`);
          } else if (plural) problems.push(`${ln(l)}: ${k} in ${NAME[l]} needs ${Words.andList(need)}.`);
        }
        // Placeholders, the same in every language.
        const enSet = Words.placeholders(v.en);
        for (const l of present) {
          if (l === 'en') continue;
          const set = Words.placeholders(v[l]);
          if (set.join() !== enSet.join()) problems.push(`${ln(l)}: ${k} in ${NAME[l]} has ${names(set)}. English has ${names(enSet)}. Use the same ones.`);
        }
        // The most characters, with each placeholder filled from fill (else 2 characters).
        if (Number.isInteger(v.max) && v.max > 0) {
          const fill = v.fill && typeof v.fill === 'object' ? v.fill : {};
          for (const l of present) {
            let worst = null;
            for (const s of strings(v[l])) {
              const filled = Words.fill(s, fill), len = graphemes(filled.text.replace(/\{[A-Za-z0-9]+\}/g, 'xx'));
              if (len > v.max && (!worst || len > worst.len)) worst = { len, ps: Words.placeholders(s) };
            }
            if (worst) {
              const how = worst.ps.map(p => (Object.prototype.hasOwnProperty.call(fill, p) ? `{${p}} as ${fill[p]}` : `{${p}} as 2 characters`));
              problems.push(`${ln(l)}: ${k} in ${NAME[l]} is ${worst.len} characters${how.length ? ' with ' + Words.andList(how) : ''}. The most is ${v.max}.`);
            }
          }
        }
        // Letters.
        for (const l of present) {
          const s = strings(v[l]).join('\n');
          let x;
          if (l === 'uk' && (x = /[ыэъёЫЭЪЁ]/.exec(s))) problems.push(`${ln(l)}: ${k} in Ukrainian has ${x[0]}, a Russian letter.`);
          if (l === 'ru' && (x = /[іїєґІЇЄҐ]/.exec(s))) problems.push(`${ln(l)}: ${k} in Russian has ${x[0]}, a Ukrainian letter.`);
          if (l === 'es' && /[Ѐ-ӿ]/.test(s)) problems.push(`${ln(l)}: ${k} in Spanish has Cyrillic letters.`);
          if (l === 'uk' && /ʼ/.test(s)) problems.push(`${ln(l)}: ${k} in Ukrainian has ʼ. Type ’ instead.`);
          if (l === 'uk' && /'/.test(s)) problems.push(`${ln(l)}: ${k} in Ukrainian has '. Type ’ instead.`);
          const never = NEVER[l] && new RegExp(`(?<!\\p{L})(?:${NEVER[l].join('|')})\\p{L}*`, 'iu').exec(s);
          if (never) problems.push(`${ln(l)}: ${k} in ${NAME[l]} has “${never[0]}”. Never use it.`);
        }
        // English voice: the Oxford comma. A board row with noList: true lets the first "and" or "or" the check would
        // flag in each English form through, such as “To leave, restart the device or ask …”. It must need it.
        let c;
        const noList = t.boardTable && v.noList === true, misses = s => sentences(s).flatMap(listMisses);
        if (noList && !strings(v.en).some(s => misses(s).length)) problems.push(`${ln('noList')}: ${k} doesn’t need noList. Take it out.`);
        for (const s of strings(v.en)) if ((c = misses(s)[noList ? 1 : 0])) problems.push(`${ln('en')}: ${k} in English needs a comma before “${c.toLowerCase()}”.`);
        if (typeof v.note === 'string') for (const sn of sentences(v.note)) if ((c = listMiss(sn))) { problems.push(`${ln('note')}: ${k}’s note needs a comma before “${c.toLowerCase()}”.`); break; }
      }
    }
    // dynamic: key prefixes the code builds.
    const dyn = secs.find(s => s.name === 'dynamic');
    const allKeys = rowsOf('window').concat(rowsOf('board')).map(x => x.key);
    const prefixes = [];
    if (dyn) {
      for (const it of dyn.items || [{ value: dyn.value, line: dyn.line }]) {
        const p = it.value;
        if (typeof p !== 'string' || !p.endsWith('.')) problems.push(`${at(it.line)}: dynamic “${p}” needs a dot at the end.`);
        else if (!allKeys.some(key => key.startsWith(p))) problems.push(`${at(it.line)}: dynamic “${p}” covers no row.`);
        else prefixes.push(p);
      }
    }
    list.push({ id: t.id, file: t.file, inline: !!t.inline, rows: count });
    if (t.cards) {
      // Each card: a key a widget can save, once; a picture; one of First/Then's groups; whole minutes; widgets that exist.
      const ids = new Set(registry(r).map(w => w.id)), keys = new Map();
      for (const row of rowsOf('window')) {
        const v = row.value, ln = f => at(row.lines[f] || row.line), who = row.key || 'a card';
        if (!v || typeof v !== 'object' || Array.isArray(v)) continue;
        if (typeof v.key !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v.key)) problems.push(`${ln('key')}: ${who}’s key must be lowercase words joined by hyphens, such as clean-up.`);
        else if (keys.has(v.key)) problems.push(`${ln('key')}: the key ${v.key} is on two cards. Keep one.`);
        else keys.set(v.key, row);
        if (typeof v.pic !== 'string' || !/\p{Extended_Pictographic}/u.test(v.pic)) problems.push(`${ln('pic')}: ${who} needs an emoji for its pic.`);
        if (!CARD_GROUPS.includes(v.group)) problems.push(`${ln('group')}: ${who}’s group must be ${CARD_GROUPS.slice(0, -1).join(', ')}, or ${CARD_GROUPS[CARD_GROUPS.length - 1]}.`);
        if (v.min !== undefined && !(Number.isInteger(v.min) && v.min >= 1 && v.min <= 720)) problems.push(`${ln('min')}: ${who}’s min is whole minutes, from 1 to 720.`);
        if (v.only !== undefined && !(Array.isArray(v.only) && v.only.length && v.only.every(x => ids.has(x)))) problems.push(`${ln('only')}: ${who}’s only lists widgets by their id, such as ['task-timer'].`);
      }
      if (cardsText(rd, LANGS) !== t.text) problems.push(`${t.file} isn’t laid out. Run node tools/words.js --format.`);
      continue;
    }
    if (t.common) {
      if (commonText(sdkText, rd, Words) !== sdkText) problems.push(`${SDK}’s Common words aren’t laid out. Run node tools/words.js --format.`);
      continue;
    }
    // The widget's files: every key named has a row, every row is used, no English left in its pages, numbers and dates.
    const rowSec = new Map();
    for (const sec of ['window', 'board']) for (const x of rowsOf(sec)) rowSec.set(x.key, sec);
    if (loads) for (const w of cardWords) if (!rowSec.has(w)) rowSec.set(w, 'window');
    const quoted = new Set();
    if (t.boardTable) problems.push(...boardFiles(r, t, rowsOf('board'), quoted, Words), ...ratchet(r));
    for (const f of t.boardTable ? [] : t.files) {
      let text = r.read(f);
      if (t.inline && f === t.file) text = text.slice(0, t.cut[0]) + text.slice(t.cut[0], t.cut[1]).replace(/[^\n]/g, ' ') + text.slice(t.cut[1]);
      const sc = scanCode(text);
      sc.quoted.forEach(x => quoted.add(x));
      for (const u of sc.named) {
        quoted.add(u.key);
        const sec = /^b21\./.test(u.key) && Object.prototype.hasOwnProperty.call(common, u.key) ? 'window' : rowSec.get(u.key);
        if (!sec) problems.push(`${f} line ${u.line}: no row for ${u.key}.`);
        else if (sec === 'board' && u.how !== 'ui') problems.push(`${f} line ${u.line}: ${u.key} is a board row. Show it with Board21.ui().`);
      }
      if (/\.html?$/.test(f)) {
        for (const h of scanHtml(text)) {
          const attr = h.kind === 'text' ? 'data-t' : 'data-t-' + h.kind, key = h.el.attrs[attr];
          if (key == null) { problems.push(`${f} line ${h.line}: “${h.text}” isn’t in the words table. Add ${attr} with its key.`); continue; }
          const row = Object.prototype.hasOwnProperty.call(common, key) ? common[key] : (rowsOf('window').concat(rowsOf('board')).find(x => x.key === key) || {}).value;
          if (row && typeof row.en === 'string' && row.en !== h.text) problems.push(`${f} line ${h.line}: “${h.text}” doesn’t match ${key} in English, ${endQuote(row.en)}`);
        }
      }
      for (const n of text.matchAll(/\b(toLocaleString|toLocaleDateString|toLocaleTimeString|Intl\.NumberFormat|Intl\.DateTimeFormat)\(/g)) {
        let i = n.index + n[0].length, depth = 1;
        while (i < text.length && depth) { if (text[i] === '(') depth++; if (text[i] === ')') depth--; i++; }
        const args = text.slice(n.index + n[0].length, i), number = /^(toLocaleString|Intl\.NumberFormat)$/.test(n[1]);
        if (number && !/['"]en-US['"]/.test(args)) problems.push(`${f} line ${lineAt(text, n.index)}: ${n[1]}( needs 'en-US'. Numbers always use English rules.`);
        if (!number && !/Board21\.(locale|uiLocale)\b|['"]en-US['"]/.test(args)) problems.push(`${f} line ${lineAt(text, n.index)}: ${n[1]}( needs Board21.locale, or use Board21.format.date.`);
      }
    }
    for (const sec of ['window', 'board']) for (const x of rowsOf(sec)) {
      if (!quoted.has(x.key) && !prefixes.some(p => x.key.startsWith(p)) && !/^b21\./.test(x.key)) problems.push(`${at(x.line)}: ${x.key} isn’t used. Remove it, or add its prefix to dynamic.`);
    }
    if (t.boardTable) { if (boardText(rd, LANGS) !== t.text) problems.push(`${t.file} isn’t laid out. Run node tools/words.js --format.`); }
    else if (!t.inline) {
      const used = [...quoted].filter(x => /^b21\./.test(x));
      if (fileText(rd, Words, used) !== t.text) problems.push(`${t.file} isn’t laid out. Run node tools/words.js --format.`);
    }
  }
  // The languages a widget lists go with its table: one whose table has window rows lists all four, English first (its
  // registry entry, or the starter's manifest), and one that lists them has a table. (Its files aren't checked here:
  // the Offline suite does that.)
  const FOUR = JSON.stringify(LANGS);
  for (const t of all) {
    if (t.common || t.boardTable || !t.read || t.read.problem) continue;
    const win = ((t.read.model.sections.find(x => x.name === 'window' && x.rows) || { rows: [] }).rows.length > 0);
    const listed = t.langs === undefined ? undefined : JSON.stringify(Array.from(t.langs || []));
    if (t.template) {
      if (listed === undefined) { if (win) problems.push(`${t.file}: the manifest has no languages. Add "languages": ["en", "es", "ru", "uk"].`); }
      else if (listed !== FOUR) problems.push(`${t.file}: the manifest’s languages must be ["en", "es", "ru", "uk"].`);
    } else if (listed === undefined) { if (win) problems.push(`widgets/registry.js: ${t.id} has a words table but no languages. Add languages: ['en', 'es', 'ru', 'uk'].`); }
    else if (listed !== FOUR) problems.push(`widgets/registry.js: ${t.id}’s languages must be ['en', 'es', 'ru', 'uk'].`);
  }
  const withTable = new Set(all.map(t => t.id));
  for (const w of registry(r)) if (w.languages !== undefined && !withTable.has(w.id)) problems.push(`widgets/registry.js: ${w.id} lists languages but has no words table.`);
  problems.push(...schoolProblems(r, LANGS, NAME));
  return { tables: list, rows: list.reduce((a, x) => a + x.rows, 0), problems };
}
// The emoji picker's School tab (tools/emoji-school.js): each picture's class words and its name, in all four languages,
// with the same letter and word rules as a table. And sdk/emoji/ as tools/emoji.js --check sees it.
const SCHOOL = 'tools/emoji-school.js', SCHOOL_ID = 'emoji-school', SCHOOL_JSON = 'sdk/emoji/school.json';
const runSchool = text => { const m = { exports: {} }; vm.runInNewContext(text, { module: m, exports: m.exports }, { filename: SCHOOL }); return m.exports; };
// The School list as data, read without running it: 'use strict'; then module.exports = { … }; and comments. Each group
// is a list of [emoji, en, es, ru, uk], and names maps an emoji to 'en|es|ru|uk'. Each text keeps its place in the file,
// so --apply changes only the words it brings back. Each picture is in one group or in extra, once. A row the check
// turns away is left out.
function readSchool(rel, text) {
  const toks = lex(text), k = { i: 0 }, isTok = (x, type, v) => x && x.t === type && x.v === v;
  let root;
  try {
    if (isTok(toks[0], 'str', 'use strict')) k.i = isTok(toks[1], 'p', ';') ? 2 : 1;
    if (!isTok(toks[k.i], 'id', 'module') || !isTok(toks[k.i + 1], 'p', '.') || !isTok(toks[k.i + 2], 'id', 'exports') || !isTok(toks[k.i + 3], 'p', '=')) throw new Error('shape');
    k.i += 4;
    root = parseValue(toks, k);
    if (root.type !== 'obj') throw new Error('shape');
    if (isTok(toks[k.i], 'p', ';')) k.i++;
    if (k.i !== toks.length) throw new Error('shape');
  } catch (e) { return { problem: `${rel}: it holds 'use strict'; and one module.exports = { … }; of lists and text in quotes. Nothing else.` }; }
  const groups = [], names = new Map(), problems = [], seen = new Map();
  for (const en of root.entries) {
    if (en.key === 'names' && en.node.type === 'obj') { for (const n of en.node.entries) if (n.node.type === 'val' && typeof n.node.value === 'string') names.set(n.key, n.node); continue; }
    if (en.node.type !== 'arr') continue;
    const rows = [];
    for (const it of en.node.items) {
      if (it.type !== 'arr' || it.items.length !== 5 || it.items.some(x => x.type !== 'val' || typeof x.value !== 'string')) continue;
      const emoji = it.items[0].value;
      const was = seen.get(emoji);
      if (was) { problems.push(`${rel} line ${it.line}: ${emoji} is in ${was === en.key ? `${was} twice` : `${was} and ${en.key}`}. Keep one.`); continue; }
      seen.set(emoji, en.key);
      rows.push({ emoji, cells: it.items.slice(1) });
    }
    groups.push({ name: en.key, rows });
  }
  return { groups, names, problems };
}
// The School list as a Sheet tab: a line for each picture's class words, keyed words.📖, then one for its name when it
// has one, keyed names.📖. A key holds no group, so a picture moved to another group keeps its keys. The Note names the
// group. write() puts the words back in place, and skip() turns away a name that holds |.
function schoolTable(r, Words) {
  const text = r.read(SCHOOL), sc = readSchool(SCHOOL, text);
  if (sc.problem) throw new Error(sc.problem);
  const LANGS = ['en', 'es', 'ru', 'uk'], common = Words.COMMON_WORDS.window, rows = [], named = new Set();
  const group = g => (g === 'extra' ? 'Search only. ' : ((common['b21.emoji.group.' + g] || {}).en || g[0].toUpperCase() + g.slice(1)) + '. ');
  const add = (key, note, words, at) => rows.push({ key, line: 1, value: Object.assign({ note }, ...LANGS.map((l, i) => ({ [l]: words[i] }))), lines: {}, isObj: true, at });
  const name = (emoji, where) => {
    const node = sc.names.get(emoji), parts = node.value.split('|');
    named.add(emoji);
    if (parts.length === 4) add('names.' + emoji, where + 'The picture’s name.', parts, { node, was: parts });
  };
  for (const g of sc.groups) {
    for (const x of g.rows) {
      const has = sc.names.has(x.emoji) && !named.has(x.emoji);
      add('words.' + x.emoji, group(g.name) + 'Class words, split by commas.' + (sc.names.has(x.emoji) || g.name === 'extra' ? '' : ' The first is its name.'), x.cells.map(c => c.value), { cells: x.cells });
      if (has) name(x.emoji, group(g.name));
    }
  }
  for (const emoji of sc.names.keys()) if (!named.has(emoji)) name(emoji, '');
  const write = () => {
    const edits = [];
    for (const row of rows) {
      const now = LANGS.map(l => row.value[l]);
      if (row.at.node) { if (now.some((v, i) => v !== row.at.was[i])) edits.push([row.at.node, now.join('|')]); }
      else row.at.cells.forEach((c, i) => { if (now[i] !== c.value) edits.push([c, now[i]]); });
    }
    return edits.sort((a, b) => b[0].s - a[0].s).reduce((out, [n, v]) => out.slice(0, n.s) + q(v) + out.slice(n.e), text);
  };
  const skip = (key, word) => (key.startsWith('names.') && word.includes('|') ? `${key}: a name can’t hold |. Skipped.` : '');
  return { id: SCHOOL_ID, file: SCHOOL, model: { sections: [{ name: 'window', rows }] }, Words, write, skip };
}
function schoolProblems(r, LANGS, NAME) {
  if (!r.has(SCHOOL)) return [];
  const out = [], text = r.read(SCHOOL);
  let s;
  try { s = runSchool(text); } catch (e) { return [`${SCHOOL} doesn’t run: ${sentence(String(e && e.message || e))}`]; }
  const sc = readSchool(SCHOOL, text);
  out.push(...(sc.problem ? [sc.problem] : sc.problems));
  const lineOf = needle => { const i = text.indexOf(needle); return i < 0 ? 1 : lineAt(text, i); };
  const letters = (l, v, where) => {
    let x;
    if (l === 'uk' && (x = /[ыэъёЫЭЪЁ]/.exec(v))) out.push(`${where} in Ukrainian has ${x[0]}, a Russian letter.`);
    if (l === 'ru' && (x = /[іїєґІЇЄҐ]/.exec(v))) out.push(`${where} in Russian has ${x[0]}, a Ukrainian letter.`);
    if (l === 'es' && /[Ѐ-ӿ]/.test(v)) out.push(`${where} in Spanish has Cyrillic letters.`);
    if (l === 'uk' && /['ʼ]/.test(v)) out.push(`${where} in Ukrainian has ${/'/.test(v) ? "'" : 'ʼ'}. Type ’ instead.`);
    const never = NEVER[l] && new RegExp(`(?<!\\p{L})(?:${NEVER[l].join('|')})\\p{L}*`, 'iu').exec(v);
    if (never) out.push(`${where} in ${NAME[l]} has “${never[0]}”. Never use it.`);
  };
  for (const sec of ['subjects', 'supplies', 'routines', 'feelings', 'food', 'play', 'places', 'people', 'extra']) {
    if (!Array.isArray(s[sec])) { out.push(`${SCHOOL}: ${sec} is missing. It’s a list of rows: [emoji, en, es, ru, uk].`); continue; }
    for (const row of s[sec]) {
      const at = `${SCHOOL} line ${lineOf(`'${row && row[0]}'`)}: ${row && row[0]}`;
      if (!Array.isArray(row) || row.length !== 5) { out.push(`${at} needs its emoji and four lists of words: [emoji, en, es, ru, uk].`); continue; }
      LANGS.forEach((l, i) => { const v = row[i + 1]; if (typeof v !== 'string' || !v.trim()) out.push(`${at} has no ${NAME[l]}.`); else letters(l, v, at); });
    }
  }
  for (const [ch, v] of Object.entries(s.names || {})) {
    const at = `${SCHOOL} line ${lineOf(`'${ch}': `)}: ${ch}’s name`, parts = String(v).split('|');
    if (parts.length !== 4 || parts.some(x => !x.trim())) { out.push(`${at} needs four names: en|es|ru|uk.`); continue; }
    LANGS.forEach((l, i) => letters(l, parts[i], at));
  }
  if (r.root === ROOT) {
    try { out.push(...require('./emoji.js').check()); } catch (e) { out.push(`tools/emoji.js --check can’t run: ${sentence(String(e && e.message || e))}`); }
  }
  return out;
}
function summary(res) {
  const n = res.problems.length;
  return `Words: ${res.tables.length} tables, ${res.rows} rows. ${n ? `${n} problem${n === 1 ? '' : 's'}.` : 'No problems.'}`;
}

// ---- Layout of one file: a words file, or sdk/board21.js (its Common words). Returns the text laid out.
function usedCommon(r, rel) {
  const t = tables(r).find(x => x.file === rel);
  const used = new Set();
  if (t) for (const f of t.files) { const sc = scanCode(r.read(f)); sc.quoted.forEach(x => used.add(x)); sc.named.forEach(u => used.add(u.key)); }
  return [...used].filter(x => /^b21\./.test(x));
}
function layout(rel, text, opts = {}) {
  const r = reader(opts);
  if (rel === SDK) {
    const Words = sdkWords(text), c = readCommon(text);
    if (c.problem) throw new Error(c.problem);
    return commonText(text, c, Words);
  }
  const Words = sdkWords(r.read(SDK));
  if (rel === CARDS) { const c = readCards(rel, text); if (c.problem) throw new Error(c.problem); return cardsText(c, Words.LANGS); }
  if (rel === BOARD_WORDS) { const b = readTable(rel, text, 0, true); if (b.problem) throw new Error(b.problem); return boardText(b, Words.LANGS); }
  const t = readTable(rel, text);
  if (t.problem) throw new Error(t.problem);
  return fileText(t, Words, usedCommon(r, rel));
}

// ---- One table by id, for --list, --glossary, --sheet, and --apply.
function table(id, r) {
  const sdkText = r.read(SDK), Words = sdkWords(sdkText);
  if (id === 'common') {
    const c = readCommon(sdkText);
    if (c.problem) throw new Error(c.problem);
    return { id, file: SDK, model: c.model, Words, write: () => commonText(r.read(SDK), c, Words), read: c };
  }
  if (id === SCHOOL_ID && r.has(SCHOOL)) return schoolTable(r, Words);
  const t = tables(r).find(x => x.id === id);
  if (!t) throw new Error(`No words table for “${id}”.`);
  if (t.inline) throw new Error(`${t.file}: its table is inline. Edit it there.`);
  if (t.cards) {
    const c = readCards(t.file, t.text);
    if (c.problem) throw new Error(c.problem);
    return { id, file: t.file, model: c.model, Words, write: () => cardsText(c, Words.LANGS), read: c };
  }
  const rd = readTable(t.file, t.text, 0, !!t.boardTable);
  if (rd.problem) throw new Error(rd.problem);
  return { id, file: t.file, model: rd.model, Words, write: () => (t.boardTable ? boardText(rd, Words.LANGS) : fileText(rd, Words, usedCommon(r, t.file))), read: rd };
}
const rowsIn = model => model.sections.filter(s => s.rows && (s.name === 'window' || s.name === 'board')).flatMap(s => s.rows.map(row => ({ section: s.name, row })));
const cell = (v, form) => (form ? (v && typeof v === 'object' && typeof v[form] === 'string' ? v[form] : '') : typeof v === 'string' ? v : '');
const hash = (key, form, cells) => crypto.createHash('sha256').update(JSON.stringify([key, form].concat(cells))).digest('hex').slice(0, 12);
// A cell holds a tab, a new line, or a backslash as \t, \n, or \\, so a Sheet tab keeps one line per row. The Hash is
// taken from the words themselves.
const toCell = s => String(s).replace(/[\\\t\n\r]/g, c => ({ '\\': '\\\\', '\t': '\\t', '\n': '\\n', '\r': '\\r' })[c]);
const fromCell = s => String(s).replace(/\\([\\tnr])/g, (m, c) => ({ '\\': '\\', t: '\t', n: '\n', r: '\r' })[c]);
const formsOf = v => { const set = new Set(); for (const l of ['en', 'es', 'ru', 'uk']) if (v[l] && typeof v[l] === 'object') Object.keys(v[l]).forEach(f => set.add(f)); return FORM_ORDER.filter(f => set.has(f)); };

function list(id, opts = {}) {
  const tb = table(id, reader(opts)), out = [];
  for (const { section, row } of rowsIn(tb.model)) {
    out.push(row.key + '  (' + section + ')');
    for (const l of ['en', 'es', 'ru', 'uk']) {
      const v = row.value[l];
      if (v === undefined) continue;
      out.push('  ' + l + '  ' + (v && typeof v === 'object' ? Object.keys(v).map(f => f + ': ' + v[f]).join(' | ') : v));
    }
  }
  return out.join('\n') + '\n';
}
function glossary(id, opts = {}) {
  const r = reader(opts), tb = table(id, r);
  let entries = [];
  try { entries = JSON.parse(r.read('tools/glossary.json')); } catch (e) { /* (no glossary: rows only) */ }
  const terms = entries.map(g => ({ g, terms: String(g.en).replace(/\([^)]*\)/g, ' ').split(/\s*[;/]\s*/).map(s => s.trim().toLowerCase()).filter(Boolean) }));
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const show = v => (v && typeof v === 'object' ? Object.values(v).join(' / ') : v || '');
  const out = [];
  for (const { row } of rowsIn(tb.model)) {
    const v = row.value, en = show(v.en).toLowerCase();
    out.push(row.key, '  ' + ['en', 'es', 'ru', 'uk'].map(l => show(v[l]) || '—').join(' | '));
    for (const { g, terms: ts } of terms) if (ts.some(t => new RegExp('(^|[^a-z])' + esc(t) + '([^a-z]|$)').test(en))) out.push('  glossary, ' + g.en + ': ' + [g.es, g.ru, g.uk].join(' | '));
  }
  return out.join('\n') + '\n';
}
// opts.area: only the rows of one of the board's areas, the part of each key before its first dot.
function sheet(id, opts = {}) {
  const tb = table(id, reader(opts)), lines = [COLUMNS];
  for (const { section, row } of rowsIn(tb.model)) {
    if (opts.area && row.key.split('.')[0] !== opts.area) continue;
    const v = row.value || {}, forms = formsOf(v);
    for (const form of forms.length ? forms : ['']) {
      const cells = ['en', 'es', 'ru', 'uk'].map(l => cell(v[l], form));
      lines.push([row.key, form, form ? HINTS[form] || '' : '', section, v.note || '', v.max != null ? String(v.max) : ''].concat(cells, ['', '', '', '', hash(row.key, form, cells)]));
    }
  }
  return lines.map(l => l.map(toCell).join('\t')).join('\n') + '\n';
}
// Sheet edits back into a file: Spanish, Russian, and Ukrainian cells. A line's Hash is of its words when the Sheet was
// made. Each cell then had the Sheet's word or the file's, so the one mix of the two that matches the Hash shows which
// side changed each cell: the Sheet's change comes in where the file kept the old word. When no mix matches, a word
// changed in both places, and the line's differing cells are named and left alone.
function apply(tsv, opts = {}) {
  const r = reader(opts), messages = [], writes = {};
  const rows = tsv.split(/\r?\n/).filter(l => l.trim()).map(l => l.split('\t'));
  const head = rows.shift() || [], col = name => head.indexOf(name);
  if (COLUMNS.some(c => col(c) < 0)) return { writes, messages: ['That file isn’t a Sheet tab from --sheet. Its first line names the columns.'], changes: 0, conflicts: 0 };
  const keys = [...new Set(rows.map(x => fromCell(x[col('Key')] || '')))];
  const ids = ['common'].concat(tables(r).filter(t => !t.inline).map(t => t.id), r.has(SCHOOL) ? [SCHOOL_ID] : []);
  let tb = null;
  for (const id of ids) { try { const x = table(id, r); if (keys.every(k => rowsIn(x.model).some(y => y.row.key === k))) { tb = x; break; } } catch (e) { /* (a table that can't be read is checked on its own) */ } }
  if (!tb) return { writes, messages: ['No words table has every key in that file.'], changes: 0, conflicts: 0 };
  const LANG_COLS = { en: 'English', es: 'Español', ru: 'Русский', uk: 'Українська' }, LANGS = ['en', 'es', 'ru', 'uk'];
  let changes = 0, conflicts = 0;
  const english = new Set(), skipped = new Map();
  for (const line of rows) {
    const key = fromCell(line[col('Key')] || ''), form = fromCell(line[col('Form')] || ''), found = rowsIn(tb.model).find(y => y.row.key === key);
    const v = found.row.value, sheetCells = LANGS.map(l => fromCell(line[col(LANG_COLS[l])] || '')), fileCells = LANGS.map(l => cell(v[l], form));
    const was = line[col('Hash')];
    if (hash(key, form, sheetCells) === was) continue;   // (nobody changed this line in the Sheet)
    let made = null;
    for (let mix = 0; mix < 16 && !made; mix++) {
      const cells = LANGS.map((l, i) => (mix & (1 << i) ? fileCells[i] : sheetCells[i]));
      if (hash(key, form, cells) === was) made = cells;
    }
    if (!made) {
      const differ = LANGS.slice(1).map((l, i) => [l, fileCells[i + 1], sheetCells[i + 1]]).filter(([, f, s]) => s && s !== f);
      if (differ.length) {
        conflicts++;
        messages.push(`Conflict: ${key} changed in the file and in the Sheet. ` + differ.map(([l, f, s]) => `${tb.Words.IN_ENGLISH[l]}: file “${f}”, Sheet ${endQuote(s)}`).join(' ') + ' Pick one by hand.');
      } else if (sheetCells[0] !== fileCells[0]) english.add(key);   // (only the English changed in both)
      continue;
    }
    if (sheetCells[0] !== made[0]) english.add(key);
    LANGS.forEach((l, i) => {
      const s = sheetCells[i];
      if (!i || !s || s === made[i] || s === fileCells[i]) return;   // (English, an emptied cell, or no edit)
      const no = tb.skip && tb.skip(key, s);   // (a word the table can't hold, such as a School name with |)
      if (no) { skipped.set(key, no); return; }
      if (form) { if (!v[l] || typeof v[l] !== 'object') v[l] = {}; v[l][form] = s; } else v[l] = s;
      changes++;
    });
  }
  for (const k of english) messages.push(`${k}: English changes come from the code, not the Sheet. Skipped.`);
  messages.push(...skipped.values());
  if (changes) {
    writes[tb.file] = tb.write();
    messages.push(`${tb.file}: ${changes} change${changes === 1 ? '' : 's'}.`);
    // (the School list: sdk/emoji/school.json follows it, as node tools/emoji.js --school writes it)
    if (tb.id === SCHOOL_ID) { writes[SCHOOL_JSON] = require('./emoji.js').schoolJSON(runSchool(writes[tb.file])); messages.push(`${SCHOOL_JSON}: rebuilt.`); }
  }
  return { writes, messages, changes, conflicts };
}

module.exports = { ROOT, HINTS, COLUMNS, LEFT, loadRegion, parse, parseCards, cards, check, summary, layout, list, glossary, sheet, apply, left, leftWrite };

// ---- The command line.
if (require.main === module) {
  const args = process.argv.slice(2), cmd = args[0];
  const USAGE = 'Usage: node tools/words.js [--format [file…] | --list <id> | --glossary <id> | --sheet <id> [--area <area>] | --apply <file.tsv> | --left [--write [--grow]]]';
  const run = () => { const res = check(); res.problems.forEach(p => console.log(p)); console.log(summary(res)); return res.problems.length ? 1 : 0; };
  try {
    if (!cmd) process.exitCode = run();
    else if (cmd === '--format') {
      const r = reader();
      const files = args.length > 1 ? args.slice(1).map(f => path.relative(ROOT, path.resolve(f)).split(path.sep).join('/')) : tables(r).filter(t => !t.inline).map(t => t.file).concat([SDK]);
      for (const f of files) {
        if (!r.has(f)) { console.log(`${f} isn’t there.`); process.exitCode = 1; continue; }
        const text = r.read(f), out = layout(f, text);
        if (out !== text) { fs.writeFileSync(path.join(ROOT, f), out); console.log(`${f}: laid out.`); }
      }
    } else if (cmd === '--sheet' && args[1] && (args.length === 2 || (args.length === 4 && args[2] === '--area'))) {
      if (args[3] && !BOARD_AREAS.includes(args[3])) { console.log(`${args[3]} isn’t one of the board’s areas. BOARD_AREAS in tools/words.js lists them.`); process.exitCode = 1; }
      else process.stdout.write(sheet(args[1], { area: args[3] }));
    } else if ((cmd === '--list' || cmd === '--glossary') && args[1]) process.stdout.write({ '--list': list, '--glossary': glossary }[cmd](args[1]));
    else if (cmd === '--apply' && args[1] && !fs.existsSync(args[1])) { console.log(`${args[1]} isn’t there.`); process.exitCode = 1; }
    else if (cmd === '--apply' && args[1]) {
      const res = apply(fs.readFileSync(args[1], 'utf8'));
      res.messages.forEach(m => console.log(m));
      for (const [f, text] of Object.entries(res.writes)) fs.writeFileSync(path.join(ROOT, f), text);
      process.exitCode = run() || (res.conflicts ? 1 : 0);
    } else if (cmd === '--left' && (args.length === 1 || (args[1] === '--write' && (args.length === 2 || (args.length === 3 && args[2] === '--grow'))))) {
      if (args[1] === '--write') {
        const res = leftWrite({ grow: args[2] === '--grow' });
        res.messages.forEach(m => console.log(m));
        if (res.text != null) fs.writeFileSync(path.join(ROOT, LEFT), res.text);
        process.exitCode = res.refused ? 1 : 0;
      } else {
        const l = left(), fmt = n => n.toLocaleString('en-US'), width = Math.max(0, ...l.counts.map(([name]) => name.length));
        console.log(`${fmt(l.runs.length)} left in board.js${l.runs.length ? ', by section:' : '.'}`);
        for (const [name, n] of l.counts) console.log(`  ${name.padEnd(width)}  ${String(n).padStart(4)}`);
        if (l.problem) console.log(l.problem);
        else {
          if (l.added.length) console.log(`${fmt(l.added.length)} of them ${l.added.length === 1 ? 'isn’t' : 'aren’t'} in ${LEFT}. Run node tools/words.js to see ${l.added.length === 1 ? 'it' : 'them'}.`);
          if (l.gone.length) console.log(goneText(l.gone) + ' Run node tools/words.js --left --write.');
        }
      }
    } else { console.log(USAGE); process.exitCode = 2; }
  } catch (e) { console.log(e.message); process.exitCode = 1; }
}
