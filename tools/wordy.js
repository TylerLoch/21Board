#!/usr/bin/env node
/*
 * Finds the text in board.js that reads like words a person sees: the ratchet's scan. tools/words.js runs it against
 * tools/words-left.json, the words still written in board.js, so no new ones join them.
 *
 *   node tools/wordy.js board.js         each run that reads as words: its line, why, its place, and its text
 *   node tools/wordy.js board.js --all   every run, with why it was or wasn't flagged (for tuning)
 *
 * wordy(src) gives [{ line, text, before }], one for each run of words, in order. A run is a whole plain string or
 * template, or one text node or label attribute of an HTML string. A template's values show as {} in its text. before
 * is the code just left of the run on its line, so a list can name a run without a line number.
 * Skipped: the "Not words" and "Board words lookup" regions, everything inside console.*() calls, and ui.boot()'s
 * English, which tools/words.js checks against its row.
 * How it decides, in order: the place says code (compared, a key, a selector, a class, an event, a code attribute)
 * and the run is skipped; the run's shape says code (a URL, a path, CSS, a selector, kebab-case, camelCase) and it is
 * skipped unless the place says words and the run reads as a sentence; then the run's shape says words (a typographic
 * apostrophe or quote, a sentence, a capitalized phrase, a phrase with a small grammar word, words beside a value,
 * one capitalized word), or the place says words (a toast, a dialog's title or label, a label attribute, an HTML text
 * node, textContent, a value inside a sentence) and any free word counts. A ternary's branches go together.
 * A value is inside a sentence only when the run around it reads as words or sits where words go, so a class list
 * built in a template is code. An Error whose message starts in lowercase is code: a teacher's starts with a capital.
 * BroadcastChannel and Web Locks names are code too, such as '21Board timer ringing'.
 * It misses words with nothing around them to tell, such as 'MIT' in a list of licenses. No dependencies.
 */
'use strict';

const SKIP_REGIONS = /^\s*\/\/\s*#region\s+(Not words|Board words lookup)\b/;
const PH = '\u0001';   // a template value inside a run, shown as {}

// ---------------------------------------------------------------- context words (structure, not vocabulary)
// Attributes whose values people read. Every other attribute value is code.
const LABEL_ATTRS = new Set(['aria-label', 'title', 'placeholder', 'alt', 'aria-description', 'aria-roledescription',
  'aria-valuetext', 'aria-placeholder', 'label']);
// Calls whose arguments are shown: toasts, dialogs, notes. The last part of the callee counts (this.note, Link.writeNote).
// Not ask: Chan.ask('list') and this.ask('hello') send a code to another board or to the helper.
const WORD_CALLS = /^(toast|dialog|confirm|alert|prompt|note|writeNote)$/;
// Calls whose arguments are code: selectors, events, attributes, storage keys, string tests, locales, SDK replies.
const CODE_CALLS = new RegExp('^(' + [
  'querySelector', 'querySelectorAll', 'getElementById', 'getElementsByClassName', 'getElementsByTagName', 'closest',
  'matches', '\\$', '\\$\\$', 'addEventListener', 'removeEventListener', 'createElement', 'createElementNS',
  'getAttribute', 'hasAttribute', 'removeAttribute', 'toggleAttribute', 'getItem', 'setItem', 'removeItem',
  'startsWith', 'endsWith', 'includes', 'indexOf', 'lastIndexOf', 'split', 'match', 'matchAll', 'search', 'test',
  'replace', 'replaceAll', 'padStart', 'padEnd', 'RegExp', 'Symbol', 'matchMedia', 'getPropertyValue', 'setProperty',
  'removeProperty', 'toLocaleString', 'toLocaleDateString', 'toLocaleTimeString', 'DateTimeFormat', 'NumberFormat',
  'PluralRules', 'Collator', 'supportedValuesOf', 'defineProperty', 'hasOwnProperty', 'BroadcastChannel', 'Worker',
  'fetch', 'import', 'require', 'deleteDatabase', 'transaction', 'objectStore', 'createObjectStore', 'createIndex',
  'execCommand', 'queryCommandState', 'postMessage', 'ack', 'DOMException', 'getType', 'setData', 'getData', 'Blob',
  'File', 'dispatchEvent', 'Event', 'CustomEvent', 'KeyboardEvent', 'PointerEvent', 'MouseEvent', 'URL',
  'URLSearchParams', 'insertAdjacentElement', 'requestPermission', 'queryPermission', 'getDirectoryHandle',
  'getFileHandle', 'removeEntry', 'localeCompare', 'hkdf', 'hmac', 'sha256', 'digest', 'importKey', 'deriveKey', 'deriveBits'
].join('|') + ')$');   // (ack: the board's reply to a widget, which the widget's code reads. hkdf and the rest: key labels)
const CLASSLIST = /(^|\.)classList\.\w+$/;
// Whole names whose arguments are code: lock and channel names, databases, caches.
const CODE_CHAINS = /(^|\.)(locks\.request|serviceWorker\.register|indexedDB\.open|caches\.open|history\.(pushState|replaceState))$/;
// Object keys whose values are shown, and keys whose values are code. Any other key: the value's own shape decides.
const WORD_KEYS = /^(message|title|label|action|dismiss|text|sub|hint|placeholder|description|warnLabel|heading|body|ok|cancel|confirm|ariaLabel|detail|caption|summary|html)$/;
const CODE_KEYS = /^(class|className|cls|id|key|type|mode|act|val|value|icon|role|lang|dir|src|href|url|rel|ns|tag|accept|mime|ext|keyPath|method)$/;
// Assignments whose value is shown, and assignments whose value is code. Only properties count: a.title = …
// A plain variable says too little (const label = … holds a device label, const id = … holds an id),
// except for a few names that only ever hold code.
const WORD_TARGETS = /\.(textContent|innerText|title|placeholder|ariaLabel|alt|ariaDescription|ariaRoleDescription|ariaValueText)$/;
const CODE_TARGETS = /\.(className|id|src|href|type|cssText|key|rel|lang|dir|role|name|download|accept|htmlFor|value|mode|kind|cursor|display|visibility|hash|search|protocol|pathname|effectAllowed|dropEffect|responseType|charset|httpEquiv|content|media|as|crossOrigin|referrerPolicy|loading|decoding|autocomplete|inputMode|enterKeyHint|spellcheck|onmessage|font|fillStyle|strokeStyle|textAlign|textBaseline|globalCompositeOperation|lineCap|lineJoin)$|\.(style|dataset)\.\w+$|^(location|document\.cookie)/;
const CODE_VARS = /^(id|ids|key|keys|type|cls|sel|selector|url|href|src|mime|ext|ns|evt|event|act|css|style|re|pattern|path|attr|prop)$/;
// Calls that hand their text on into the sentence around them: `${esc(…)}`, `${andList(…)}`.
const PASS_CALLS = /^(esc|escape|escHtml|String|q|andList|trim|toUpperCase|toLowerCase)$/;
const STATEMENT_KEYWORDS = /^(if|for|while|switch|catch|with|return|typeof|function|await|yield|throw|new|delete|void|in|of|case|do|else|instanceof)$/;

// ---------------------------------------------------------------- the lexer
// One pass over the source. Records every string literal and template with its place: the frames around it
// (calls, objects with the current key, arrays, template values), the tokens beside it, and the assignment it feeds.
const PUNCT = ['>>>=', '...', '===', '!==', '**=', '<<=', '>>=', '>>>', '&&=', '||=', '??=', '=>', '==', '!=', '<=', '>=',
  '&&', '||', '??', '?.', '++', '--', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<', '>>', '**'];
const PUNCT_START = new Set(PUNCT.map(q => q[0]));
const ASSIGN_OPS = new Set(['=', '+=', '-=', '||=', '??=', '&&=']);
const BREAK_OPS = new Set(['=>', '&&', '||', '??', '!', '===', '!==', '==', '!=']);
const ID_START = /[A-Za-z_$\u00c0-\uffff]/;
const ID_RE = /[A-Za-z_$\u00c0-\uffff][\w$\u00c0-\uffff]*/y;
const NUM_RE = /(?:0[xXoObB][0-9a-fA-F_]+|\d[\d_]*(?:\.[\d_]*)?(?:[eE][+-]?\d+)?|\.\d[\d_]*(?:[eE][+-]?\d+)?)n?/y;

function lex(src) {
  const lits = [];   // { id, kind: 'str'|'tpl', line, pos, text | chunks, frames, prev, next, carry }
  const n = src.length;
  let i = 0, line = 1;
  let prev = null, prev2 = null;   // the last two significant tokens: { t, v }
  let chain = '';                  // the dotted name that ends at prev: a.b.c, $(…).classList.add
  const stack = [{ type: 'top', arg: 0, assign: null, last: null }];
  const waiting = [];              // literals waiting to learn the token after them
  let skipDepth = 0;               // inside a skipped region
  let ternIds = 0;                 // ternaries: a ? 'x' : 'y' share an id, so one branch's words speak for the other
  const regionStack = [];          // for nested #region markers inside a skipped region

  const top = () => stack[stack.length - 1];
  const regexOK = () => !prev || (prev.t === 'p' && !/^[)\]}]$/.test(prev.v) && prev.v !== '++' && prev.v !== '--') ||
    (prev.t === 'id' && /^(return|typeof|case|do|else|in|of|new|delete|void|throw|instanceof|yield|await)$/.test(prev.v));
  const snapshot = () => {
    const out = [];
    for (let k = stack.length - 1; k >= 0; k--) {
      const f = stack[k];
      out.push({ type: f.type, callee: f.callee, arg: f.arg, arg0: f.arg0, obj: f.obj, key: f.afterColon ? f.key : null,
        assign: f.assign, tpl: f.tpl, ph: f.ph, index: f.index });
    }
    return out;
  };
  const token = (t, v) => {
    if (waiting.length) { for (const w of waiting) w.next = v; waiting.length = 0; }
    const f = top();
    if (t === 'p') {
      if (v === ',' ) { f.arg = (f.arg || 0) + 1; f.afterColon = false; f.key = null; f.assign = null; f.last = null; f.keyNext = true; f.tern = null; }
      else if (v === ';') { f.assign = null; f.last = null; f.tern = null; }
      else if (v === '?') { if (!f.tern) f.tern = { id: ++ternIds, pending: 0 }; f.tern.pending++; f.last = null; }
      else if (v === '?:') { f.last = null; }
      else if (v === ':' ) {
        if (f.type === '{' && f.obj && f.keyNext && prev) { f.key = prev.t === 'str' ? prev.text : prev.v; f.afterColon = true; }
        f.last = null;
      }
      else if (ASSIGN_OPS.has(v)) { f.assign = chain || (prev && prev.v) || null; f.last = null; }
      else if (BREAK_OPS.has(v)) f.last = null;
      if (v !== ',' && f.keyNext && !(v === '[' || v === ']')) f.keyNext = false;
    } else if (f.keyNext && t !== 'str' && t !== 'id' && t !== 'num') f.keyNext = false;
    // the dotted name
    if (t === 'id') chain = (prev && (prev.v === '.' || prev.v === '?.') && chain) ? chain + '.' + v : (prev && prev.t === 'p' && (prev.v === '.' || prev.v === '?.') ? '' : v);
    else if (t === 'p' && (v === '.' || v === '?.')) { /* keep chain */ }
    else if (t === 'close') { /* set by the caller */ }
    else chain = '';
    prev2 = prev; prev = { t: t === 'close' ? 'p' : t, v };
  };
  const pushLit = rec => {
    rec.id = lits.length;
    rec.prev = prev ? prev.v : null;
    rec.keyPos = top().type === '{' && top().obj && !!top().keyNext;
    rec.frames = snapshot();
    rec.skip = skipDepth > 0;
    // a + chain: the literal before this one at the same level, for HTML that spans pieces
    const f = top();
    rec.carry = prev && prev.v === '+' && f.last != null ? f.last : null;
    rec.tern = prev && (prev.v === '?' || prev.v === '?:') && f.tern ? f.tern.id : null;
    lits.push(rec);
    return rec;
  };

  function readTpl(rec) {   // at the char after ` or after the } that closes ${; ends at ` or ${
    let start = i, l = line, text = '';
    while (i < n) {
      const c = src[i];
      if (c === '\\') { text += src.slice(i, i + 2); if (src[i + 1] === '\n') line++; i += 2; continue; }
      if (c === '`') { rec.chunks.push({ text, line: l, pos: start }); i++; return true; }
      if (c === '$' && src[i + 1] === '{') { rec.chunks.push({ text, line: l, pos: start }); i += 2; return false; }
      if (c === '\n') line++;
      text += c; i++;
    }
    throw new Error('wordy: unterminated template at line ' + l + ' (' + start + ')');
  }
  const endTpl = rec => { top().last = rec.id; token('str', '`'); prev.text = null; waiting.push(rec); };

  while (i < n) {
    const c = src[i];
    if (c === '\n') { line++; i++; continue; }
    if (c === ' ' || c === '\t' || c === '\r' || c === '\f' || c === '\v' || c === ' ' || c === '﻿') { i++; continue; }
    if (c === '/' && src[i + 1] === '/') {
      let e = src.indexOf('\n', i); if (e < 0) e = n;
      const com = src.slice(i, e);
      if (SKIP_REGIONS.test(com)) { skipDepth++; regionStack.push(true); }
      else if (/^\/\/\s*#region\b/.test(com)) regionStack.push(false);
      else if (/^\/\/\s*#endregion\b/.test(com) && regionStack.length) { if (regionStack.pop()) skipDepth--; }
      i = e; continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      const e = src.indexOf('*/', i + 2); const end = e < 0 ? n : e + 2;
      for (let k = i; k < end; k++) if (src[k] === '\n') line++;
      i = end; continue;
    }
    if (c === "'" || c === '"') {
      let j = i + 1, l = line, text = '';
      while (j < n && src[j] !== c) {
        if (src[j] === '\\') { if (src[j + 1] === '\n') line++; text += src.slice(j, j + 2); j += 2; continue; }
        if (src[j] === '\n') break;   // a broken string: stop at the line end
        text += src[j]; j++;
      }
      const rec = pushLit({ kind: 'str', line: l, pos: i, text });
      i = j + 1;
      top().last = rec.id;
      token('str', c); prev.text = text;
      waiting.push(rec);
      continue;
    }
    if (c === '`') {
      const rec = pushLit({ kind: 'tpl', line, pos: i, chunks: [] });
      i++;
      if (readTpl(rec)) endTpl(rec);
      else { stack.push({ type: '${', tpl: rec.id, ph: 0, arg: 0, last: null }); prev = { t: 'p', v: '${' }; chain = ''; }
      continue;
    }
    if (c === '}' && top().type === '${') {
      for (const w of waiting) w.next = '}';
      waiting.length = 0;
      const f = stack.pop();
      const rec = lits[f.tpl];
      i++;
      if (readTpl(rec)) endTpl(rec);
      else { stack.push({ type: '${', tpl: rec.id, ph: f.ph + 1, arg: 0, last: null }); prev = { t: 'p', v: '${' }; chain = ''; }
      continue;
    }
    if (c === '/' && regexOK()) {
      let j = i + 1, cls = false;
      while (j < n) {
        const d = src[j];
        if (d === '\\') { j += 2; continue; }
        if (d === '[') cls = true; else if (d === ']') cls = false;
        else if (d === '/' && !cls) break;
        else if (d === '\n') throw new Error('wordy: regex across lines at ' + line);
        j++;
      }
      j++; while (j < n && /[a-z]/.test(src[j])) j++;
      i = j; token('re', '/re/'); continue;
    }
    if (ID_START.test(c)) { ID_RE.lastIndex = i; const id = ID_RE.exec(src); i += id[0].length; token('id', id[0]); continue; }
    if ((c >= '0' && c <= '9') || c === '.') {
      NUM_RE.lastIndex = i;
      const num = NUM_RE.exec(src);
      if (num && num[0] !== '.') { i += num[0].length; token('num', num[0]); continue; }
    }
    // punctuators
    let p = c;
    if (PUNCT_START.has(c)) for (const q of PUNCT) if (src.startsWith(q, i)) { p = q; break; }
    if (p === '?.' && /\d/.test(src[i + 2])) p = '?';
    i += p.length;
    if (p === '(' ) {
      const callee = prev && (prev.t === 'id' && !STATEMENT_KEYWORDS.test(prev.v) || prev.v === ')' || prev.v === ']') ? (chain || prev.v) : null;
      token('p', p);
      stack.push({ type: '(', callee, arg: 0, assign: null, last: null });
      chain = '';
      continue;
    }
    if (p === ':' && top().tern && top().tern.pending > 0 && !(top().type === '{' && top().obj && top().keyNext)) {
      top().tern.pending--; token('p', '?:'); continue;
    }
    if (p === '[') {
      const f0 = top();
      const index = (f0.type === '{' && f0.obj && f0.keyNext) ||   // a computed key: { [k + 'At']: … }
        !!prev && (prev.t === 'id' && !STATEMENT_KEYWORDS.test(prev.v) || prev.v === ')' || prev.v === ']' || prev.t === 'str');
      token('p', p);
      stack.push({ type: '[', index, arg: 0, assign: null, last: null });
      continue;
    }
    if (p === '{') {
      const obj = !!prev && !(prev.v === ')' || prev.v === '=>' || prev.v === ';' || prev.v === '{' || prev.v === '}' ||
        (prev.t === 'id' && /^(else|try|do|finally|class|static)$/.test(prev.v)) || (prev.t === 'id' && prev2 && prev2.v === 'class') ||
        (prev.t === 'id' && prev2 && prev2.t === 'id' && prev2.v === 'extends'));
      token('p', p);
      stack.push({ type: '{', obj, arg: 0, assign: null, last: null, keyNext: obj, key: null, afterColon: false });
      continue;
    }
    if (p === ')' || p === ']' || p === '}') {
      let f = stack.length > 1 ? stack.pop() : top();
      const ch = p === ')' && f.callee ? f.callee + '()' : p === ']' ? (chain || '') + '[]' : '';
      token('close', p);
      chain = ch;
      continue;
    }
    if (p === ',' && top().type === '(' && top().arg === 0) {
      // remember a lone literal first argument: setAttribute('aria-label', …)
      const f = top();
      if (prev && prev.t === 'str' && prev2 && prev2.v === '(') f.arg0 = prev.text;
    }
    token('p', p);
  }
  return lits;
}

// ---------------------------------------------------------------- HTML inside strings
// A small HTML reader. It runs over a template's chunks joined with PH and can start where the + piece before it,
// or the template value around it, left off: inside a tag, or inside an attribute's value.
// It returns the runs a person reads (text nodes and label attribute values) and the state at each template value.
function readHtml(text, state) {
  const runs = [], phs = [];
  const s = state ? { ...state } : { mode: 'text', tag: '', attr: '', q: '', closing: false };
  let buf = '', bufStart = 0, kind = 'text';
  const flush = () => { if (buf) runs.push({ text: buf, at: bufStart, kind }); buf = ''; };
  const label = () => LABEL_ATTRS.has(s.attr);
  const N = text.length;
  let k = 0;
  if ((s.mode === 'val' || s.mode === 'uval') && label()) { bufStart = 0; kind = 'attr'; }
  while (k < N) {
    const c = text[k];
    if (c === PH) {
      phs.push({ at: k, where: s.mode === 'text' ? 'text' : (s.mode === 'val' || s.mode === 'uval') && label() ? 'attr' : 'code', state: { ...s } });
    }
    if (s.mode === 'text') {
      if (c === '<' && /[A-Za-z\/!]/.test(text[k + 1] || '')) {
        flush();
        if (text.startsWith('<!--', k)) { const e = text.indexOf('-->', k); k = e < 0 ? N : e + 3; continue; }
        const m = /^<\/?([A-Za-z][\w:-]*)/.exec(text.slice(k, k + 40));
        s.tag = m ? m[1].toLowerCase() : ''; s.closing = text[k + 1] === '/';
        s.mode = 'tag'; k += m ? m[0].length : 2; continue;
      }
      if (!buf) { bufStart = k; kind = 'text'; }
      buf += c; k++; continue;
    }
    if (s.mode === 'raw') {   // <style>, <script>: skip to the closing tag
      const e = text.toLowerCase().indexOf('</' + s.tag, k);
      const end = e < 0 ? N : e;
      for (let z = k + 1; z < end; z++) if (text[z] === PH) phs.push({ at: z, where: 'code', state: { ...s } });
      s.mode = 'text'; k = end; continue;
    }
    if (s.mode === 'tag') {
      if (c === '>') { s.mode = (!s.closing && /^(style|script)$/.test(s.tag)) ? 'raw' : 'text'; s.attr = ''; k++; continue; }
      if (c === '=') { s.mode = 'eq'; k++; continue; }
      if (c === PH || /[\s\/"']/.test(c)) { k++; continue; }
      const m = /^[^\s=>\/"'\u0001]+/.exec(text.slice(k, k + 80));
      s.attr = m ? m[0].toLowerCase() : ''; k += m ? m[0].length : 1; continue;
    }
    if (s.mode === 'eq') {
      if (/\s/.test(c)) { k++; continue; }
      if (c === '"' || c === "'") { s.mode = 'val'; s.q = c; k++; if (label()) { buf = ''; bufStart = k; kind = 'attr'; } continue; }
      s.mode = 'uval'; continue;
    }
    // inside an attribute's value
    const end = s.mode === 'val' ? c === s.q : /[\s>]/.test(c);
    if (end) {
      if (label()) flush();
      const quoted = s.mode === 'val';
      s.mode = 'tag'; s.q = '';
      if (quoted || c !== '>') k++;
      continue;
    }
    if (label()) { if (!buf) { bufStart = k; kind = 'attr'; } buf += c; }
    k++;
  }
  if (s.mode === 'text' || ((s.mode === 'val' || s.mode === 'uval') && label())) flush();
  return { runs, phs, state: s };
}
const looksHtml = t => /<\/?[A-Za-z][\w:-]*(\s|>|\/|$|\u0001)/.test(t) || /<!--/.test(t) || /&(nbsp|amp|lt|gt|quot|#\d+);/.test(t);

// ---------------------------------------------------------------- shape
const LETTERS = 'A-Za-z\\u00c0-\\u024f\\u0370-\\u03ff\\u0400-\\u04ff';
const L2 = new RegExp('[' + LETTERS + ']{2,}');
// English's small grammar words: a run of lowercase words that holds one reads as a phrase, not a class list.
const FUNCTION_WORDS = /^(the|a|an|this|that|these|those|another|other|each|every|all|no|not|some|any|of|on|in|at|to|from|by|with|for|and|or|but|so|if|than|then|is|are|was|were|be|been|has|have|had|do|does|did|can|could|will|would|may|might|should|it|its|it’s|they|them|their|you|your|we|our|my|me|he|she|his|her|here|there|now|yet|still|only|again|more|less|one|ago|today|yesterday|back|up|down|out|off|over|away|into|onto|about|after|before|until|while|when|where|how|what|which|who|everything|nothing|something|anything|everyone|without)$/i;
function codeShape(t) {   // t: a run, PH for values
  const s = t.replace(/\u0001/g, 'X').trim();
  if (/^(https?:|mailto:|data:|blob:|about:|file:|chrome:|javascript:|\.\.?\/|\/\/)/i.test(s)) return 'url';
  if (!/\s/.test(s) && /^[\w.$@~-]*[\w$]\/[\w.\/$@~-]*$/.test(s)) return 'path';
  if (/^[\w.-]+\.(js|mjs|json|css|html?|png|svg|jpe?g|gif|webp|woff2?|ttf|txt|md|21board|webmanifest|ico|mp3|wav|ogg|zip)$/i.test(s)) return 'file';
  if (/^\(?\s*(prefers-|display-|max-|min-|orientation|hover|pointer|any-|forced-colors)/.test(s)) return 'media query';
  if (/^@[a-z-]+\b/.test(s) || /\{[^}]*:[^}]*\}/.test(s)) return 'css';
  if (/(^|;)\s*-{0,2}[a-z][a-z-]*\s*:\s*[^;]+(;|$)/.test(s) && !/[.!?’…]\s*$/.test(s) && (/;/.test(s) || /\b(px|em|rem|vh|vw|deg|ms|var\(|rgba?\(|hsla?\(|calc\(|url\(|none|auto|flex|grid|block|inline|absolute|relative|fixed|hidden|visible|solid|transparent|inherit|nowrap|pointer|bold|normal|italic|center)\b|#[0-9a-f]{3}|\d%/.test(s))) return 'css';
  if (/^[a-z-]+-src\b|'(none|self|unsafe-inline|unsafe-eval)'/.test(s)) return 'csp';
  if (/(sans-serif|serif|monospace|system-ui|-apple-system)\s*(,|$)/.test(s)) return 'font stack';
  if (/^\d+(\.\d+)?(px|em|rem|pt)\s/.test(s)) return 'css font';
  if (/^([.#][A-Za-z_-]|\[[\w-]|:[a-z]|\*|>)|\[[\w-]+([~|^$*]?=[^\]]*)?\]|[\w)\]]\s*[>~+]\s*[.#\[a-z]|:(not|scope|is|where|has|hover|focus|focus-visible|checked|disabled|first-child|last-child|nth-child|empty)\b/.test(s) && !/[’“”…]/.test(s) && !/\s[a-z]{2,}\s[a-z]{2,}\s[a-z]{2,}/.test(s)) return 'selector';
  if (/^[a-z][a-z0-9]*(-[a-z0-9]+)+$/.test(s)) return 'kebab';
  if (/^[A-Z][a-z0-9]+(-[A-Z][a-z0-9]*)+$/.test(s)) return 'header';
  if (!/\s/.test(s) && /^[a-z_$][\w$]*([.:#][\w$-]+)+$/i.test(s) && !/^[A-Z][a-z]+\.$/.test(s)) return 'key path';
  if (/^[a-z]+[A-Z][\w$]*$/.test(s)) return 'camel';
  if (/^[A-Z][a-z0-9]+([A-Z][a-z0-9]*)*(Error|Exception|Event|Channel|Element|Handle|Observer|Worker|Context|Request|Response|Array|Buffer|Stream)$/.test(s) || /^(Arrow|Page|Numpad|Key|Digit|Media|Audio|Browser)[A-Z]\w*$/.test(s) || /^[A-Z][a-z]+[A-Z][a-z]+[A-Z]/.test(s)) return 'pascal';
  if (/^[A-Z0-9_]{2,}$/.test(s) && /_/.test(s)) return 'constant';
  if (/^[\w$]+_[\w$]+$/.test(s)) return 'snake';
  if (/^[a-z]{2,}\/[a-z0-9.+-]+$/i.test(s)) return 'mime';
  if (/^[A-Z][a-z]+\/[A-Z][A-Za-z_]+/.test(s)) return 'time zone';
  if (/^[\w$.]+\(.*\)$/.test(s) && !/\s[a-z]{2,}\s/.test(s)) return 'code';
  if (/^[a-z]{2,3}(-[A-Z]{2,})$/.test(s)) return 'locale';
  if (/[=;{}<]|[^\s]>|>[^\s]|=>|&&|\|\|/.test(s) && !/[’“”…]/.test(s)) return 'code';   // a spaced > is a menu path: Settings > Board Sync
  return '';
}
// The words of a run that stand free: spaces or punctuation around them, not glued to a value or to code.
// A word glued to a value on its right after a space is the old plural pattern: `${n} page${s}`.
function freeWords(t) {
  const out = [];
  const re = new RegExp('[' + LETTERS + '’\'][' + LETTERS + '’\'-]*', 'g');
  let m;
  while ((m = re.exec(t))) {
    const a = t[m.index - 1], b = t[m.index + m[0].length];
    if (a === PH && !/^\p{Lu}\p{Ll}/u.test(m[0])) continue;   // {}px is code; {}Back is an icon, then a label
    if (a === '-' && t[m.index - 2] === PH && !b) { out.push(m[0]); continue; }   // {}-page: a count joined to a word
    if (a && /[\w$.\/#@=-]/.test(a)) continue;                // part of a code token
    if (b === PH && !(a === undefined || /\s/.test(a))) continue;
    if (b && b !== PH && /[\w$\/#@(=]/.test(b)) continue;
    if (b === '.' && /[A-Za-z]/.test(t[m.index + m[0].length + 1] || '')) continue;   // a.b
    out.push(m[0]);
  }
  return out;
}
function shape(t) {
  t = t.replace(/\{[A-Za-z]\w*\}/g, PH);   // a {name} slot, as in board-words.js, is a value too
  const plain = t.split(PH).join(' ').trim();
  const words = freeWords(t);
  const real = words.filter(w => w.replace(/['-]/g, '').length >= 2);
  if (!real.length || !L2.test(plain.replace(/’/g, 'xx'))) return { words: 0 };
  const xt = t.replace(/\u0001/g, 'X').replace(/\d+(\.\d+)?/g, 'X').trim();   // values and numbers as tokens
  return {
    code: codeShape(t),
    words: real.length,
    typographic: /[’“”…]/.test(t),
    sentence: /[\p{L}’”)][.!?]$/u.test(plain) && real.length >= 2 || /[\p{L}’”)]:$/u.test(plain) && real.length >= 2,
    capPhrase: /^[\p{Lu}]/u.test(plain) && real.length >= 2 && /\s/.test(plain),
    capWord: real.length === 1 && /^\p{Lu}[\p{L}’']*\p{Ll}[\p{L}’']*[.…]?$/u.test(plain),
    lowPhrase: /^[,.;]?\s?[a-z]{3,}( [a-z]{3,})+[.,]?$/.test(plain) && plain.match(/[a-z]+/g).every(w => /[aeiouy]/.test(w)),
    glued: L2.test(plain),
    phrase: /\S\s+\S/.test(xt) && words.length >= 2 && words.some(w => FUNCTION_WORDS.test(w)),
    withValue: /X/.test(xt) && /\S\s+\S/.test(xt) && real.length >= 1,
    lower: real.length >= 1
  };
}

// ---------------------------------------------------------------- context
// Walk out from the literal through neutral frames to the first that says words or code.
// Returns 'skip' (console), 'code', 'word', 'neutral', or { tpl, ph } for a value inside a template.
function frameCtx(frames) {
  // console.*() never reaches a person; ui.boot(key, 'English') is checked against its row by tools/words.js (design 7.7)
  for (const f of frames) if (f.type === '(' && f.callee && /^(console\.\w+|ui\.boot)$/.test(f.callee.replace(/\(\)/g, ''))) return 'skip';
  let passedCall = false;
  for (const f of frames) {
    if (f.type === '(') {
      if (!f.callee) continue;   // a group: ( … )
      const name = f.callee.replace(/\(\)/g, '').split('.').pop();
      if (name === 'setAttribute' || name === 'setAttributeNS') {
        if (f.arg === 0) return 'code';
        return LABEL_ATTRS.has(String(f.arg0 || '').toLowerCase()) ? 'word' : 'code';
      }
      if (CLASSLIST.test(f.callee) || CODE_CHAINS.test(f.callee.replace(/\(\)/g, ''))) return 'code';
      // An error a teacher may read starts with a capital: 'This isn’t a 21Board file.' One that starts in lowercase,
      // 'no picker' or 'chunk out of order', is for the code that catches it.
      if (/^(Error|TypeError|RangeError)$/.test(name) && f.arg === 0) return 'error';
      if (CODE_CALLS.test(name)) return 'code';
      if (WORD_CALLS.test(name)) return 'word';
      if (!PASS_CALLS.test(name)) passedCall = true;
      continue;
    }
    if (f.type === '[') { if (f.index) return 'code'; continue; }
    if (f.type === '{' && f.obj) {
      if (f.key != null) {
        if (WORD_KEYS.test(f.key)) return 'word';
        if (CODE_KEYS.test(f.key)) return 'code';
        return 'neutral';
      }
      continue;
    }
    if (f.type === '${') return passedCall ? 'neutral' : { tpl: f.tpl, ph: f.ph };
    // a statement: a block, the top, or the frame that holds an assignment
    if (f.assign && !passedCall) return target(f.assign);
    if (f.type === '{' || f.type === 'top') return 'neutral';
  }
  return 'neutral';
}
function target(name) {
  if (WORD_TARGETS.test(name)) return 'word';
  if (CODE_TARGETS.test(name)) return 'code';
  if (!/\./.test(name) && CODE_VARS.test(name)) return 'code';
  return 'neutral';
}
function adjacency(lit) {
  // Code by the tokens beside it: compared, a key, a case, `in`.
  if (/^(===|!==|==|!=)$/.test(lit.prev || '') || /^(===|!==|==|!=)$/.test(lit.next || '')) return 'compare';
  if (lit.prev === 'case') return 'case';
  if (lit.next === 'in') return 'in';
  if (lit.keyPos && lit.next === ':') return 'key';
  return '';
}
// The innermost ${ around a literal with nothing but groups, arrays, and ternaries between: its text joins the template's.
function directPh(frames) {
  for (const f of frames) {
    if (f.type === '${') return f;
    if (f.type === '(' && f.callee && !PASS_CALLS.test(f.callee.replace(/\(\)/g, '').split('.').pop())) return null;
    if (f.type === '{') return null;
  }
  return null;
}

// ---------------------------------------------------------------- deciding
const STRONG = new Set(['typographic', 'sentence', 'capitalized phrase', 'phrase', 'word place', 'words with a value', 'sentence in a word place']);
function decide(sh, ctx, src) {
  // src: 'plain' a whole string or template, 'text' an HTML text node, 'attr' a label attribute, 'piece' a value in a run of words
  if (!sh.words) return '';
  if (ctx === 'code' || ctx === 'skip') return '';
  const strong = ctx === 'word' || src === 'text' || src === 'attr' || src === 'piece';
  if (sh.code) {
    // Code shapes lose, unless the place says words and the text reads as a sentence.
    if (strong && (sh.typographic || sh.sentence) && !/^(url|path|file|css|csp|font stack|media query)$/.test(sh.code)) return 'sentence in a word place';
    return '';
  }
  if (sh.typographic) return 'typographic';
  if (sh.sentence) return 'sentence';
  if (sh.capPhrase) return 'capitalized phrase';
  if (strong) return 'word place';
  if (sh.phrase) return 'phrase';
  if (sh.withValue) return 'words with a value';
  if (sh.capWord) return 'capitalized word';
  if (sh.lowPhrase) return 'lowercase phrase';
  return '';
}

function analyze(src) {
  const lits = lex(src);
  const runText = r => r.text.replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  const lineAt = (lit, at) => {
    if (lit.kind === 'str') return lit.line;
    let pos = 0;
    for (const ch of lit.chunks) {
      if (at <= pos + ch.text.length) return ch.line + (ch.text.slice(0, Math.max(0, at - pos)).match(/\n/g) || []).length;
      pos += ch.text.length + 1;
    }
    return lit.line;
  };
  // where a run starts in src: a string's text is its source between the quotes, a template's is its chunks
  const posAt = (lit, at) => {
    if (lit.kind === 'str') return lit.pos + 1 + at;
    let pos = 0;
    for (const ch of lit.chunks) {
      if (at <= pos + ch.text.length) return ch.pos + Math.max(0, at - pos);
      pos += ch.text.length + 1;
    }
    return lit.pos;
  };
  // first pass, in source order: each literal's runs. A + piece carries the HTML state of the piece before it;
  // a literal set straight into a template value starts in that value's state (inside a tag, or an attribute).
  for (const lit of lits) {
    const joined = lit.kind === 'str' ? lit.text : lit.chunks.map(c => c.text).join(PH);
    let start = null;
    const ph = directPh(lit.frames);
    if (ph) { const p = lits[ph.tpl].info.phs[ph.ph]; if (p && p.state.mode !== 'text') start = p.state; }
    else if (lit.carry != null && lits[lit.carry].info.state && lits[lit.carry].info.state.mode !== 'text') start = lits[lit.carry].info.state;
    let info;
    if (start || looksHtml(joined)) info = readHtml(joined, start);
    else {
      info = { runs: [{ text: joined, at: 0, kind: 'plain' }], phs: [], state: null };
      for (let k = joined.indexOf(PH); k >= 0; k = joined.indexOf(PH, k + 1)) info.phs.push({ at: k, where: 'text', state: { mode: 'text' } });
    }
    info.html = !!(start || looksHtml(joined)); info.started = !!start;
    for (const p of info.phs) p.run = info.runs.find(r => p.at >= r.at && p.at <= r.at + r.text.length) || null;
    lit.info = info;
  }
  // a value's place in its template: inside words, inside code, or neither
  const phCtx = ({ tpl, ph }) => {
    const info = lits[tpl].info, p = info.phs[ph];
    if (!p) return 'neutral';
    if (p.where === 'code') return 'code';
    if (p.where === 'attr') return 'piece';
    // a piece of a sentence only when the run around the value reads as words, or sits where words go:
    // `${on ? 'max' : ''}` in a class list set as className is not
    return p.run && (p.run.why || p.run.ctx === 'word') ? 'piece' : 'neutral';
  };
  const out = [];
  for (const lit of lits) {
    if (lit.skip || (lit.kind === 'str' && lit.text === 'use strict' && lit.next === ';')) continue;
    let ctx = frameCtx(lit.frames);
    if (ctx === 'skip') continue;
    if (typeof ctx === 'object') ctx = lit.info.started ? 'neutral' : phCtx(ctx);
    const adj = adjacency(lit);
    lit.runs = [];
    for (const r of lit.info.runs) {
      const text = runText(r);
      if (!text) continue;
      let c = ctx, kind = r.kind;
      if (c === 'piece') { c = 'neutral'; if (kind === 'plain') kind = 'piece'; }
      if (c === 'error') c = /^\p{Ll}/u.test(text) ? 'code' : 'neutral';   // (not after a value: `${name} is too big.`)
      if (adj && !lit.info.html) c = 'code';
      const sh = shape(text);
      const why = decide(sh, c, kind);
      r.why = why; r.ctx = c;   // (read by phCtx for the values inside this run)
      const at = r.at + (r.text.length - r.text.trimStart().length);
      const run = { line: lineAt(lit, at), text: text.split(PH).join('{}'), pos: posAt(lit, at),
        ctx: adj || c, src: kind, code: sh.code || '', why, words: sh.words, lit: lit.id };
      lit.runs.push(run); out.push(run);
    }
  }
  // ternaries: when one branch reads as words, the other branches are the same kind of thing
  const groups = new Map();
  for (const lit of lits) if (lit.tern != null && lit.runs && lit.runs.length === 1 && /^(\?:|,|\)|\]|\}|;)$/.test(lit.next || '')) {
    if (!groups.has(lit.tern)) groups.set(lit.tern, []);
    groups.get(lit.tern).push(lit);
  }
  for (const g of groups.values()) {
    if (g.length < 2 || !g.some(l => STRONG.has(l.runs[0].why))) continue;
    for (const l of g) { const r = l.runs[0]; if (!r.why && r.words && !r.code && r.ctx !== 'code') r.why = 'ternary branch'; }
  }
  for (const r of out) r.flagged = !!r.why;
  return out;
}

// The code just left of a run, at most 40 characters: enough to find it, with no line number, which moves with every
// change. While that holds no letter, such as a quote that starts its line, the line before comes in too, without its
// comment.
function before(src, pos) {
  let end = pos, out = '';
  for (let k = 0; k < 3 && end > 0 && !/[A-Za-z]/.test(out); k++) {
    const start = src.lastIndexOf('\n', end - 1) + 1;
    let line = src.slice(start, end);
    if (k) line = line.replace(/\s\/\/\s.*$/, '').replace(/^\s*(\/\/|\/?\*).*$/, '');
    out = (line.replace(/\s+/g, ' ').trim() + ' ' + out).trim();
    end = start - 1;
  }
  if (out.length > 40) {
    const cut = out.slice(-40), sp = cut.indexOf(' ');
    out = '…' + (sp >= 0 && cut.length - sp > 12 ? cut.slice(sp + 1) : cut);   // (from a space, when that leaves enough)
  }
  return out;
}

function wordy(src) {
  return analyze(src).filter(r => r.flagged).map(r => ({ line: r.line, text: r.text, before: before(src, r.pos) }));
}

module.exports = { wordy, analyze, lex, codeShape, shape, before };

if (require.main === module) {
  const fs = require('fs');
  const src = fs.readFileSync(process.argv[2], 'utf8');
  const all = process.argv.includes('--all');
  for (const r of analyze(src)) if (all || r.flagged) process.stdout.write([r.line, r.flagged ? 'W' : '-', r.why || r.code || '', r.ctx, r.src, r.text].join('\t') + '\n');
}
