#!/usr/bin/env node
/*
 * 21Board — Node check of the tests' waits, no browser:  node tests/waits.js
 *
 * Wait for what you check, not for time. A wait of 1 s or more says why. It reads tests/suites/*.js and tests/lib.js
 * and counts two kinds of case in each file:
 *   waits       A wait of 1 s or more, or of a time it can't read, with no comment on its line. A wait is a
 *               waitForTimeout, or a new Promise that a setTimeout ends, as sleep() and waits in the page are. It reads
 *               numbers and consts, such as IDLE + 2000. A ternary counts its longer time. A time to a deadline, such
 *               as end - Date.now(), is one it can't read. A helper, a function called by its name, counts at each
 *               call, at the time that call gives: settle() with its own 1.6 s, settle(ms), away(p, ms + 500), and
 *               hold(p, { ms }). A suite's call of a helper from tests/lib.js, such as saveData(), counts too.
 *   eventually  A statement that drops the answer of eventually(), also as the last part of a && or ||. eventually()
 *               answers false when time runs out, and never throws. So the check after a dropped answer runs on a
 *               board that never got there.
 * tests/waits.json holds each file's counts, and they only go down. A file with more fails and lists its cases. A file
 * with fewer passes, with a note to lower its count.
 *
 *   node tests/waits.js             every suite file and tests/lib.js
 *   node tests/waits.js --write     lowers the counts in tests/waits.json. It never raises one.
 *   node tests/waits.js <file> …    only those files, each against the count for the suite file of its name
 *
 * First, each rule bites on small cases in memory. It writes no file, but tests/waits.json with --write. No
 * dependencies.
 */
'use strict';
const fs = require('fs'), path = require('path');

const ROOT = path.join(__dirname, '..');
const LIST = 'tests/waits.json';
const LONG = 1000;
const RULES = ['waits', 'eventually'];
const NOTE = 'What each file still has. waits: a wait of 1 s or more, or of a time node tests/waits.js can’t read, with no comment on its line. A helper’s wait counts at each call. eventually: a statement that drops the answer of eventually(). Counts only go down. node tests/waits.js --write lowers them.';

// ---- Tokens ---------------------------------------------------------------------------------------------------------
// The file as tokens: { t: 'id' | 'num' | 'str' | 're' | 'p' | 'tpl', v, line, at, end, nl }, and its comments:
// { line, last, text }. nl: a line ends between this token and the one before. A template with values gives a 'tpl'
// token for each piece of text around them: head, mid, or tail. Strings, templates, and regexes are never read as code.
const PUNCT = ['>>>=', '...', '===', '!==', '**=', '<<=', '>>=', '>>>', '&&=', '||=', '??=', '=>', '==', '!=', '<=', '>=',
  '&&', '||', '??', '?.', '++', '--', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '**', '<<', '>>'];
const ID_START = /[A-Za-z_$\u0080-\uffff]/, ID_RE = /[A-Za-z_$\u0080-\uffff][\w$\u0080-\uffff]*/y;
const NUM_RE = /(?:0[xXbBoO][\da-fA-F_]+|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d+)?)n?/y;
// Words that never end an expression, so a line break after one isn't the end of a statement.
const NOT_END = new Set(['return', 'typeof', 'void', 'delete', 'await', 'yield', 'new', 'in', 'of', 'instanceof', 'case',
  'throw', 'else', 'do', 'if', 'for', 'while', 'switch', 'catch', 'with', 'const', 'let', 'var', 'function', 'async']);
const REGEX_AFTER = new Set(['return', 'typeof', 'case', 'do', 'else', 'in', 'of', 'new', 'delete', 'void', 'throw',
  'instanceof', 'yield', 'await']);

function lex(src) {
  const toks = [], comments = [], n = src.length, braces = [];
  let i = 0, line = 1, nl = false;
  const push = (t, v, at, l = line) => { toks.push({ t, v, line: l, at, end: i, nl }); nl = false; };
  const last = () => toks[toks.length - 1];
  const regexOK = () => {
    const p = last();
    return !p || (p.t === 'p' && !/^[)\]}]$/.test(p.v) && p.v !== '++' && p.v !== '--') || (p.t === 'tpl' && p.v !== 'tail') ||
      (p.t === 'id' && REGEX_AFTER.has(p.v));
  };
  // Template text from i to its ` or ${. Returns true at the `.
  const tplText = () => {
    while (i < n) {
      const c = src[i];
      if (c === '\\') { if (src[i + 1] === '\n') line++; i += 2; continue; }
      if (c === '`') { i++; return true; }
      if (c === '$' && src[i + 1] === '{') { i += 2; return false; }
      if (c === '\n') line++;
      i++;
    }
    throw new Error(`a template that never ends, from line ${line}`);
  };
  if (src.startsWith('#!')) i = src.indexOf('\n') < 0 ? n : src.indexOf('\n');
  while (i < n) {
    const c = src[i], at = i;
    if (c === '\n') { line++; nl = true; i++; continue; }
    if (/\s/.test(c) || c === '\ufeff') { i++; continue; }
    if (c === '/' && src[i + 1] === '/') {
      let e = src.indexOf('\n', i); if (e < 0) e = n;
      comments.push({ line, last: line, text: src.slice(i + 2, e) }); i = e; continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      const e = src.indexOf('*/', i + 2), end = e < 0 ? n : e + 2, l = line;
      for (let k = i; k < end; k++) if (src[k] === '\n') { line++; nl = true; }
      comments.push({ line: l, last: line, text: src.slice(i + 2, end - 2) }); i = end; continue;
    }
    if (c === "'" || c === '"') {
      i++;
      while (i < n && src[i] !== c && src[i] !== '\n') i += src[i] === '\\' ? 2 : 1;
      if (src[i] !== c) throw new Error(`a string that never ends, on line ${line}`);
      i++; push('str', c, at); continue;
    }
    if (c === '`') {
      const l = line; i++;
      if (tplText()) push('str', '`', at, l); else { push('tpl', 'head', at, l); braces.push('tpl'); }
      continue;
    }
    if (c === '}' && braces[braces.length - 1] === 'tpl') {
      braces.pop(); const l = line; i++;
      if (tplText()) push('tpl', 'tail', at, l); else { push('tpl', 'mid', at, l); braces.push('tpl'); }
      continue;
    }
    if (c === '/' && regexOK()) {
      let cls = false; i++;
      while (i < n && (cls || src[i] !== '/')) {
        if (src[i] === '\n') throw new Error(`a regex that never ends, on line ${line}`);
        if (src[i] === '\\') { i += 2; continue; }
        if (src[i] === '[') cls = true; else if (src[i] === ']') cls = false;
        i++;
      }
      i++; while (i < n && /[a-z]/.test(src[i])) i++;
      push('re', '/', at); continue;
    }
    if (ID_START.test(c)) { ID_RE.lastIndex = i; const m = ID_RE.exec(src); i += m[0].length; push('id', m[0], at); continue; }
    if (/\d/.test(c) || (c === '.' && /\d/.test(src[i + 1] || ''))) { NUM_RE.lastIndex = i; const m = NUM_RE.exec(src); i += m[0].length; push('num', m[0], at); continue; }
    let p = c;
    for (const q of PUNCT) if (src.startsWith(q, i)) { p = q; break; }
    if (p === '?.' && /\d/.test(src[i + 2] || '')) p = '?';   // (a ? .5 : 1)
    i += p.length;
    if (p === '{') braces.push('{'); else if (p === '}') braces.pop();
    push('p', p, at);
  }
  return { toks, comments };
}

// ---- Structure ------------------------------------------------------------------------------------------------------
const isP = (t, v) => !!t && t.t === 'p' && t.v === v;
const opens = t => !!t && ((t.t === 'p' && (t.v === '(' || t.v === '[' || t.v === '{')) || (t.t === 'tpl' && t.v !== 'tail'));
const endsExpr = t => (t.t === 'id' && !NOT_END.has(t.v)) || t.t === 'num' || t.t === 'str' || t.t === 're' ||
  (t.t === 'tpl' && t.v === 'tail') || (t.t === 'p' && [')', ']', '}', '++', '--'].includes(t.v));
const CONTINUES = new Set(['.', '?.', '?', '??', '&&', '||', '==', '===', '!=', '!==', '+', '-', '*', '/', '%', '**', '<', '>',
  '<=', '>=', '(', '[', '=', '+=', '-=', '*=', '/=', '%=', '**=', '&&=', '||=', '??=', '|', '&', '^', '<<', '>>', '>>>', ',',
  ':', '=>']);
const continues = t => (t.t === 'p' && CONTINUES.has(t.v)) || (t.t === 'id' && (t.v === 'in' || t.v === 'instanceof'));

// The file, read: its tokens, which bracket closes which, its bindings, and its functions.
function parse(src) {
  const { toks, comments } = lex(src);
  const n = toks.length, match = new Array(n).fill(-1), openOf = new Array(n).fill(-1), parent = new Array(n).fill(-1);
  const stack = [];
  for (let k = 0; k < n; k++) {
    const t = toks[k];
    parent[k] = stack.length ? stack[stack.length - 1] : -1;
    const closes = (t.t === 'p' && (t.v === ')' || t.v === ']' || t.v === '}')) || (t.t === 'tpl' && t.v !== 'head');
    if (closes) { const o = stack.pop(); if (o === undefined) throw new Error(`a ${t.v} with nothing open, on line ${t.line}`); match[o] = k; openOf[k] = o; parent[k] = stack.length ? stack[stack.length - 1] : -1; }
    if (opens(t)) stack.push(k);
  }
  if (stack.length) throw new Error(`a ${toks[stack[stack.length - 1]].v} that never closes, from line ${toks[stack[stack.length - 1]].line}`);
  const f = { src, toks, comments, match, openOf, parent, bindings: new Map(), fnAt: new Map(), fns: [] };
  // The token after the bracket that opens at k, and after a whole template.
  f.skip = k => { let m = match[k]; while (toks[m] && toks[m].t === 'tpl' && toks[m].v === 'mid') m = match[m]; return m + 1; };
  // The end of the expression that starts at j: the first token past it.
  f.exprEnd = j => {
    let k = j;
    while (k < n) {
      const t = toks[k];
      if (t.t === 'p' && (t.v === ',' || t.v === ';' || t.v === ')' || t.v === ']' || t.v === '}')) return k;
      if (t.t === 'tpl' && t.v !== 'head') return k;
      if (k > j && t.nl && endsExpr(toks[k - 1]) && !continues(t)) return k;
      k = opens(t) ? f.skip(k) : k + 1;
    }
    return n;
  };
  // The pieces of the list between the brackets at o and match[o], split at its commas: [[from, to), …].
  f.pieces = o => {
    const out = [], end = match[o];
    let a = o + 1;
    for (let k = o + 1; k < end;) {
      if (isP(toks[k], ',')) { out.push([a, k]); a = k + 1; k++; continue; }
      k = opens(toks[k]) ? f.skip(k) : k + 1;
    }
    if (a < end) out.push([a, end]);
    return out;
  };
  bind(f);
  return f;
}

// The range [from, to] of the block a declaration at k belongs to: its { … }, a for's ( … ) to the loop's end, or the
// file.
function blockOf(f, k) {
  for (let o = f.parent[k]; o >= 0; o = f.parent[o]) {
    const t = f.toks[o];
    if (isP(t, '{')) return [o, f.match[o]];
    if (isP(t, '(') && f.toks[o - 1] && f.toks[o - 1].v === 'for') {
      const b = f.match[o] + 1;
      return [o, isP(f.toks[b], '{') ? f.match[b] : f.exprEnd(b)];
    }
  }
  return [-1, f.toks.length];
}

const addBinding = (f, name, b) => { if (!f.bindings.has(name)) f.bindings.set(name, []); const o = Object.assign({ name }, b); f.bindings.get(name).push(o); return o; };
// The names a destructuring pattern in [a, b) binds, roughly: every name not just before a colon. Too many is safe:
// a name bound here only hides a const.
const patternNames = (f, a, b) => {
  const out = [];
  for (let k = a; k < b; k++) if (f.toks[k].t === 'id' && !isP(f.toks[k + 1], ':') && !isP(f.toks[k - 1], '.')) out.push(f.toks[k].v);
  return out;
};

// Every const, let, and var, every function's parameters, and the functions themselves. A name that holds a function
// knows it (holds), and the function knows it has a name (named).
function bind(f) {
  const { toks } = f, n = toks.length;
  // Functions first, so a const can know the function it holds.
  const fn = (start, paramsOpen, single, bodyStart, bodyEnd, name) => {
    const rec = { name, start, paramsOpen, bodyStart, bodyEnd, params: [], f, named: false, forms: [] };
    const scope = [paramsOpen - 1, bodyEnd];
    const pieces = single ? [[paramsOpen, paramsOpen + 1]] : f.pieces(paramsOpen);
    pieces.forEach(([a, b], index) => {
      if (isP(toks[a], '...')) a++;
      // p: a name, with its default, or { key = default, key: name = default }, each key's name and default
      const p = { name: null, def: null, binding: null, keys: null };
      if (toks[a] && toks[a].t === 'id') {
        p.name = toks[a].v;
        if (isP(toks[a + 1], '=')) p.def = [a + 2, b];
        p.binding = addBinding(f, p.name, { kind: 'param', fn: rec, index, scope });
      } else if (isP(toks[a], '{')) {
        p.keys = [];
        for (const [x, y] of f.pieces(a)) {
          let j = x;
          const key = toks[j];
          if (isP(key, '...') || key.t !== 'id') { for (const nm of patternNames(f, x, y)) addBinding(f, nm, { kind: 'param', fn: rec, index: -1, scope }); continue; }
          if (isP(toks[j + 1], ':')) j += 2;
          if (!toks[j] || toks[j].t !== 'id') { for (const nm of patternNames(f, j, y)) addBinding(f, nm, { kind: 'param', fn: rec, index: -1, scope }); continue; }
          p.keys.push({ key: key.v, def: isP(toks[j + 1], '=') ? [j + 2, y] : null, binding: addBinding(f, toks[j].v, { kind: 'param', fn: rec, index: -1, scope }) });
        }
      } else for (const nm of patternNames(f, a, b)) addBinding(f, nm, { kind: 'param', fn: rec, index: -1, scope });
      rec.params.push(p);
    });
    f.fns.push(rec); f.fnAt.set(start, rec);
    return rec;
  };
  for (let k = 0; k < n; k++) {
    const t = toks[k];
    if (isP(t, '=>')) {
      const prev = toks[k - 1], single = prev.t === 'id';
      const po = single ? k - 1 : f.openOf[k - 1];
      const start = toks[po - 1] && toks[po - 1].v === 'async' && toks[po - 1].t === 'id' ? po - 1 : po;
      const bs = k + 1, be = isP(toks[bs], '{') ? f.match[bs] + 1 : f.exprEnd(bs);
      fn(start, po, single, bs, be, null);
    } else if (t.t === 'id' && t.v === 'function' && !isP(toks[k - 1], '.')) {
      let j = k + 1;
      if (isP(toks[j], '*')) j++;
      const name = toks[j].t === 'id' ? toks[j].v : null;
      if (name) j++;
      if (!isP(toks[j], '(')) continue;
      const bs = f.match[j] + 1;
      const start = toks[k - 1] && toks[k - 1].v === 'async' ? k - 1 : k;
      const rec = fn(start, j, false, bs, f.match[bs] + 1, name);
      // A declaration, not an expression: its name is bound in the block around it.
      const before = toks[start - 1];
      if (name && (!before || (before.t === 'p' && [';', '{', '}'].includes(before.v)) || before.nl)) { const scope = blockOf(f, k); addBinding(f, name, { kind: 'function', holds: rec, scope, at: k }); rec.named = true; rec.top = scope[0] < 0; }
    } else if (t.t === 'id' && !NOT_END.has(t.v) && !isP(toks[k - 1], '.') && isP(toks[k + 1], '(') && isP(toks[f.match[k + 1] + 1], '{') &&
        toks[k - 1] && (isP(toks[k - 1], '{') || isP(toks[k - 1], ',') || isP(toks[k - 1], '}') || ['async', 'get', 'set', 'static'].includes(toks[k - 1].v))) {
      const bs = f.match[k + 1] + 1;   // a method: name(…) { … }
      fn(k, k + 1, false, bs, f.match[bs] + 1, t.v);
    } else if (t.t === 'id' && t.v === 'catch' && isP(toks[k + 1], '(')) {
      const b = f.match[k + 1] + 1;
      for (const nm of patternNames(f, k + 2, f.match[k + 1])) addBinding(f, nm, { kind: 'let', scope: [k + 1, f.match[b]] });
    }
  }
  // Declarations: each name, and for a const its first value.
  for (let k = 0; k < n; k++) {
    const t = toks[k];
    if (t.t !== 'id' || !['const', 'let', 'var'].includes(t.v) || isP(toks[k - 1], '.')) continue;
    const scope = blockOf(f, k);
    let j = k + 1;
    for (;;) {
      const d = toks[j];
      if (!d) break;
      let names, simple = null;
      if (d.t === 'id') { names = [d.v]; simple = d.v; j++; } else if (opens(d)) { names = patternNames(f, j + 1, f.match[j]); j = f.match[j] + 1; } else break;
      let init = null;
      if (isP(toks[j], '=')) { const e = f.exprEnd(j + 1); init = [j + 1, e]; j = e; }
      // (fromT: a suite's const { … } = T, which takes tests/lib.js's helpers)
      const fromT = !simple && !!init && init[1] - init[0] === 1 && toks[init[0]].t === 'id' && toks[init[0]].v === 'T';
      for (const nm of names) {
        const b = { kind: t.v, scope, at: k, fromT };
        if (nm === simple && init) { b.init = init; const g = f.fnAt.get(init[0]); if (g && g.bodyEnd === init[1]) { b.holds = g; g.name = g.name || nm; g.named = true; g.top = scope[0] < 0; } }
        addBinding(f, nm, b);
      }
      if (!isP(toks[j], ',')) break;
      j++;
    }
  }
}

// The binding a name at token k means: the innermost one whose range holds k, or null.
function resolve(f, name, k) {
  let best = null;
  for (const b of f.bindings.get(name) || []) {
    if (!(b.scope[0] < k && k <= b.scope[1])) continue;
    if (!best || b.scope[0] > best.scope[0] || (b.scope[0] === best.scope[0] && (b.at || 0) <= k && (b.at || 0) > (best.at || 0))) best = b;
  }
  return best;
}

// ---- Times ----------------------------------------------------------------------------------------------------------
// The milliseconds the tokens in [a, b) give, or null when it can't read them. It reads numbers, consts that hold
// numbers, + - * / % **, || and ??, brackets, Math.max and the like, and a ternary, whose longer branch counts. env:
// what a helper's parameters hold at one call ({ binding: ms, UNREAD, or UNDEF for one the call leaves out }).
// timeAt: { ms }, { unread }, or { left } when it takes a parameter the call left out (as in if (mid) wait(mid)).
const UNREAD = Symbol('unread'), UNDEF = Symbol('undefined'), LEFT = Symbol('left out');
const num = x => { if (x === UNDEF) throw LEFT; if (typeof x !== 'number') throw UNREAD; return x; };
function timeAt(f, a, b, env = null) {
  try { const x = read(f, a, b, { seen: new Set(), env }); return x === UNDEF ? { left: true } : typeof x === 'number' && Number.isFinite(x) ? { ms: x } : { unread: true }; } catch (e) { if (e === UNREAD) return { unread: true }; if (e === LEFT) return { left: true }; throw e; }
}
const timeOf = (f, a, b, env = null) => { const r = timeAt(f, a, b, env); return 'ms' in r ? r.ms : null; };
function read(f, a, b, cx) {
  const { toks } = f;
  if (a >= b) throw UNREAD;
  // A ternary at the top: its longer branch.
  let q = -1, colon = -1, depth = 0;
  for (let k = a; k < b;) {
    const t = toks[k];
    if (isP(t, '?')) { if (q < 0) q = k; else depth++; } else if (isP(t, ':') && q >= 0) { if (depth) depth--; else { colon = k; break; } }
    k = opens(t) ? f.skip(k) : k + 1;
  }
  if (q >= 0 && colon > q) return Math.max(num(read(f, q + 1, colon, cx)), num(read(f, colon + 1, b, cx)));
  let k = a;
  const peek = () => (k < b ? toks[k] : null);
  const op = (...vs) => { const t = peek(); return t && t.t === 'p' && vs.includes(t.v) ? (k++, t.v) : null; };
  const primary = () => {
    const t = peek();
    if (!t) throw UNREAD;
    if (t.t === 'num') {
      k++;
      if (/n$/.test(t.v)) throw UNREAD;
      const x = Number(t.v.replace(/_/g, ''));
      if (!Number.isFinite(x)) throw UNREAD;
      return x;
    }
    if (isP(t, '(')) { const e = f.match[k]; const x = read(f, k + 1, e, cx); k = e + 1; return x; }
    if (t.t === 'id' && t.v === 'Math' && isP(toks[k + 1], '.') && toks[k + 2] && /^(max|min|round|floor|ceil|abs)$/.test(toks[k + 2].v) && isP(toks[k + 3], '(') && k + 3 < b) {
      const fnName = toks[k + 2].v, o = k + 3, args = f.pieces(o).map(([x, y]) => num(read(f, x, y, cx)));
      k = f.match[o] + 1;
      return Math[fnName](...args);
    }
    if (t.t === 'id' && !isP(toks[k + 1], '(') && !isP(toks[k + 1], '.') && !isP(toks[k + 1], '?.') && !isP(toks[k + 1], '[')) {
      const bnd = resolve(f, t.v, k);
      if (bnd && cx.env && cx.env.has(bnd)) { const v = cx.env.get(bnd); if (v === UNREAD) throw UNREAD; k++; return v; }
      if (!bnd || bnd.kind !== 'const' || !bnd.init || cx.seen.has(bnd)) throw UNREAD;
      cx.seen.add(bnd);
      const x = read(f, bnd.init[0], bnd.init[1], cx);
      cx.seen.delete(bnd);
      k++;
      return x;
    }
    throw UNREAD;
  };
  const unary = () => { const o = op('-', '+'); if (!o) return primary(); const x = num(unary()); return o === '-' ? -x : x; };
  const power = () => { const x = unary(); return op('**') ? num(x) ** num(power()) : x; };
  const mul = () => { let x = power(); for (let o; (o = op('*', '/', '%'));) { const y = num(power()); x = num(x); x = o === '*' ? x * y : o === '/' ? x / y : x % y; } return x; };
  const add = () => { let x = mul(); for (let o; (o = op('+', '-'));) { const y = num(mul()); x = num(x); x = o === '+' ? x + y : x - y; } return x; };
  // (ms || 250: the other when ms is left out, or 0 for ||)
  const either = () => { let x = add(); for (let o; (o = op('||', '??'));) { const y = add(); if (x === UNDEF || (o === '||' && x === 0)) x = y; } return x; };
  const x = either();
  if (k !== b) throw UNREAD;
  return x;
}

// ---- The two rules --------------------------------------------------------------------------------------------------
const said = (f, from, to) => f.comments.some(c => c.line <= to && c.last >= from && /[\p{L}\p{N}]/u.test(c.text));
const textOf = (f, a, b) => { const s = f.src.slice(f.toks[a].at, f.toks[b - 1].end).replace(/\s+/g, ' '); return s.length > 90 ? s.slice(0, 89) + '…' : s; };
const secs = ms => `${+(ms / 1000).toFixed(2)} s`;
const CANT = 'a time it can’t read';
// A call at token k (its name), not a method or a definition.
const plainCall = (toks, k) => isP(toks[k + 1], '(') && !isP(toks[k - 1], '.') && !isP(toks[k - 1], '?.') &&
  !(toks[k - 1] && toks[k - 1].t === 'id' && (toks[k - 1].v === 'function' || toks[k - 1].v === 'get' || toks[k - 1].v === 'set'));
const ASSIGN = new Set(['=', '+=', '-=', '*=', '/=', '%=', '**=', '<<=', '>>=', '>>>=', '&=', '|=', '^=', '&&=', '||=', '??=']);
const logic = t => !!t && t.t === 'p' && (t.v === '&&' || t.v === '||' || t.v === '??');

// Where a file waits for time: waitForTimeout(t), and a new Promise that setTimeout(r, t) resolves, as sleep(ms) and
// waits in the page do. Each: { k: the call's name, end: its ")", a, b: its time }.
function waitsIn(f) {
  const { toks, match } = f, out = [];
  for (let k = 0; k < toks.length; k++) {
    const t = toks[k];
    if (t.t !== 'id' || !isP(toks[k + 1], '(')) continue;
    if (isP(toks[k - 1], '.') && t.v === 'setTimeout' && !(toks[k - 2] && toks[k - 2].v === 'window')) continue;
    const args = f.pieces(k + 1);
    if (t.v === 'waitForTimeout' && args[0]) out.push({ k, end: match[k + 1], a: args[0][0], b: args[0][1] });
    else if (t.v === 'setTimeout' && args.length >= 2 && args[0][1] - args[0][0] === 1 && toks[args[0][0]].t === 'id') {
      const r = resolve(f, toks[args[0][0]].v, args[0][0]), s = r && r.kind === 'param' && r.index === 0 ? r.fn.start : -1;
      if (s > 2 && isP(toks[s - 1], '(') && toks[s - 2].v === 'Promise' && toks[s - 3].v === 'new') out.push({ k, end: match[k + 1], a: args[1][0], b: args[1][1] });
    }
  }
  return out;
}

// A helper is a function with a name that is called by it: its waits count at each call, at the time that call gives.
// (One only called as a method, such as C.reload(), isn't: its waits count where they are.) The function a plain call
// at token k calls: one of this file's, or one of tests/lib.js's that a suite takes from T. Or null.
function calleeOf(f, k) {
  const { toks, match } = f, t = toks[k];
  if (t.t !== 'id' || !plainCall(toks, k) || isP(toks[match[k + 1] + 1], '{')) return null;   // (name(…) { … } is a method)
  const b = resolve(f, t.v, k);
  if (b && b.holds) return b.holds;
  return b && b.fromT && f.lib && f.lib.has(t.v) ? f.lib.get(t.v) : null;
}
// Each helper's forms (its waits, and its calls of helpers), and what waits outside any helper: { top, calls }.
// A wait or call belongs to the function it is in, if that is a helper. One in a callback, such as a route's or a
// page.evaluate's, counts where it is: the callback may run at another time, or many times. A new Promise's own
// function runs at once, so it isn't one. own: this is tests/lib.js, whose functions at the top are the suites' helpers.
function helpers(f, own = false) {
  const { toks } = f, fns = f.fns.slice().sort((x, y) => x.start - y.start), cs = [];
  for (let k = 0; k < toks.length; k++) { const g = calleeOf(f, k); if (g) { cs.push({ call: g, args: f.pieces(k + 1), k, end: f.match[k + 1] }); g.called = true; } }
  for (const r of fns) r.helper = r.named && (!!r.called || (own && !!r.top));
  const exec = r => r.start > 2 && isP(toks[r.start - 1], '(') && toks[r.start - 2].v === 'Promise' && toks[r.start - 3].v === 'new';
  const owner = k => { let o = null; for (const r of fns) { if (r.start > k) break; if (k < r.bodyEnd && !exec(r)) o = r; } return o && o.helper ? o : null; };
  // (Whether the tokens in [a, b) take a time from a helper's parameter, also through a const.)
  const fromParam = (a, b, seen = new Set()) => {
    for (let k = a; k < b; k++) {
      const t = f.toks[k];
      if (t.t !== 'id' || isP(f.toks[k - 1], '.')) continue;
      const bnd = resolve(f, t.v, k);
      if (!bnd || seen.has(bnd)) continue;
      if ((bnd.kind === 'param' && bnd.fn.helper) || (bnd.kind === 'const' && bnd.init && (seen.add(bnd), fromParam(bnd.init[0], bnd.init[1], seen)))) return true;
    }
    return false;
  };
  const top = [], calls = [];
  // (A time in a helper that it can't read, and that no parameter gives, counts on its own line: no call changes it.)
  for (const w of waitsIn(f)) { const o = owner(w.k); (o && (fromParam(w.a, w.b) || timeOf(f, w.a, w.b) !== null) ? o.forms : top).push(w); }
  for (const c of cs) { const o = owner(c.k); (o ? o.forms : calls).push(c); }
  return { top, calls };
}
// What a call of helper g holds in its parameters: the caller's values (read in its file, with its own env), or the
// defaults.
function envFor(g, args, cf, cenv) {
  const env = new Map(cenv), val = r => ('ms' in r ? r.ms : r.left ? UNDEF : UNREAD);   // (UNDEF: left out, with no default)
  g.params.forEach((p, i) => {
    const arg = args[i];
    if (p.binding) env.set(p.binding, arg ? val(timeAt(cf, arg[0], arg[1], cenv)) : p.def ? val(timeAt(g.f, p.def[0], p.def[1], env)) : UNDEF);
    else if (p.keys) {
      const lit = arg && isP(cf.toks[arg[0]], '{') && cf.match[arg[0]] === arg[1] - 1 ? cf.pieces(arg[0]) : null;
      for (const key of p.keys) {
        const got = lit && lit.find(([a, b]) => cf.toks[a].v === key.key && (b - a === 1 || isP(cf.toks[a + 1], ':')));
        env.set(key.binding, got ? val(timeAt(cf, got[1] - got[0] === 1 ? got[0] : got[0] + 2, got[1], cenv)) : !lit && arg ? UNREAD : key.def ? val(timeAt(g.f, key.def[0], key.def[1], env)) : UNDEF);
      }
    }
  });
  return env;
}
// The longest a call of helper h waits, and whether some time in it can't be read: { ms, unread }.
function waitOf(h, env, stack = new Set()) {
  let ms = null, unread = false;
  if (stack.has(h)) return { ms, unread };
  stack.add(h);
  for (const w of h.forms) {
    const r = w.call ? waitOf(w.call, envFor(w.call, w.args, h.f, env), stack) : (x => ({ ms: 'ms' in x ? x.ms : null, unread: !!x.unread }))(timeAt(h.f, w.a, w.b, env));   // (left out: no wait)
    if (r.ms !== null && (ms === null || r.ms > ms)) ms = r.ms;
    unread = unread || r.unread;
  }
  stack.delete(h);
  return { ms, unread };
}

// The cases in one file's source: [{ rule, line, text }], by line. lib: tests/lib.js's helpers by name (libOf).
function scan(src, lib = null, own = false) {
  const f = parse(src), { toks, match } = f, out = [];
  f.lib = lib;
  const { top, calls } = helpers(f, own);
  // waits: a wait outside any helper, of 1 s or more or of a time it can't read.
  for (const w of top) {
    const ms = timeOf(f, w.a, w.b);
    if ((ms === null || ms >= LONG) && !said(f, toks[w.k].line, toks[w.end].line)) out.push({ rule: 'waits', line: toks[w.k].line, text: `${textOf(f, w.k, w.end + 1)}, ${ms === null ? CANT : secs(ms)}` });
  }
  // waits: each call of a helper, outside any helper, at the time it gives.
  for (const c of calls) {
    const r = waitOf(c.call, envFor(c.call, c.args, f, new Map())), long = r.ms !== null && r.ms >= LONG;
    if ((long || r.unread) && !said(f, toks[c.k].line, toks[c.end].line)) out.push({ rule: 'waits', line: toks[c.k].line, text: `${textOf(f, c.k, c.end + 1)}, ${[long && secs(r.ms), r.unread && CANT].filter(Boolean).join(' and ')}` });
  }
  // eventually: its answer dropped. A statement of its own, or a part of one made of && and ||, but one a || follows
  // (that || checks it).
  const startsAt = i => { const b = toks[i - 1]; return !b || (b.t === 'p' && [';', '{', '}', ')'].includes(b.v)) || (b.t === 'id' && (b.v === 'else' || b.v === 'do')) || (toks[i].nl && endsExpr(b) && !continues(toks[i])); };
  const endsAt = t => !t || (t.t === 'p' && [';', '}', ','].includes(t.v)) || (t.nl && !continues(t));
  // The first token of the part of a && or || that ends before the operator at j, or -1 when that part is in
  // something else: a value, an argument, an assignment.
  const partFrom = j => {
    let i = j - 1;
    for (; i >= 0; i--) {
      const t = toks[i];
      if (toks[i + 1].nl && endsExpr(t) && !continues(toks[i + 1])) break;
      if (logic(t) || isP(t, ';') || isP(t, '{') || isP(t, '}') || (t.t === 'id' && (t.v === 'else' || t.v === 'do'))) break;
      if (isP(t, ')') || isP(t, ']') || (t.t === 'tpl' && t.v === 'tail')) {
        let o = f.openOf[i];
        while (toks[o].t === 'tpl' && toks[o].v === 'mid') o = f.openOf[o];
        if (isP(t, ')') && toks[o - 1] && toks[o - 1].t === 'id' && ['if', 'for', 'while', 'with'].includes(toks[o - 1].v)) break;
        i = o;
        continue;
      }
      if (opens(t) || isP(t, ',') || isP(t, '?') || isP(t, ':') || isP(t, '=>') || (t.t === 'p' && ASSIGN.has(t.v)) ||
        (t.t === 'id' && ['return', 'throw', 'yield', 'case', 'const', 'let', 'var'].includes(t.v))) return -1;
    }
    return i + 1;
  };
  for (let k = 0; k < toks.length; k++) {
    const t = toks[k];
    if (t.t !== 'id' || t.v !== 'eventually' || !plainCall(toks, k)) continue;
    const s = toks[k - 1] && toks[k - 1].t === 'id' && toks[k - 1].v === 'await' ? k - 1 : k;
    let i = s, first = false;
    for (;;) {
      if (startsAt(i)) { first = true; break; }
      if (!logic(toks[i - 1])) break;
      const p = partFrom(i - 1);
      if (p < 0 || p >= i - 1) break;
      i = p;
    }
    if (!first) continue;
    const e = match[k + 1] + 1, a = toks[e];
    let lastOne = endsAt(a);
    if (!lastOne && (isP(a, '&&') || isP(a, '??'))) {
      const z = f.exprEnd(e + 1);
      lastOne = endsAt(toks[z]);
      for (let j = e; lastOne && j < z; j = opens(toks[j]) ? f.skip(j) : j + 1) if (isP(toks[j], '||') || isP(toks[j], '?') || ASSIGN.has(toks[j].v)) lastOne = false;
    }
    if (lastOne) out.push({ rule: 'eventually', line: toks[s].line, text: textOf(f, s, match[k + 1] + 1) });
  }
  return out.sort((x, y) => x.line - y.line);
}
// tests/lib.js's helpers, by name: the functions bound at its top, which the suites take from T.
function libOf(src) {
  const f = parse(src), lib = new Map();
  helpers(f, true);
  for (const [name, bs] of f.bindings) for (const b of bs) if (b.holds && b.holds.top) lib.set(name, b.holds);
  return lib;
}

// ---- The list -------------------------------------------------------------------------------------------------------
const FILES = () => fs.readdirSync(path.join(ROOT, 'tests', 'suites')).filter(x => x.endsWith('.js')).sort().map(x => 'tests/suites/' + x).concat('tests/lib.js');
// The list's key for a file given on the command line: tests/lib.js for lib.js, else the suite file with its name.
const keyOf = file => {
  const rel = path.relative(ROOT, path.resolve(file)).split(path.sep).join('/');
  if (rel === 'tests/lib.js' || /^tests\/suites\/[^/]+\.js$/.test(rel)) return rel;
  return path.basename(file) === 'lib.js' ? 'tests/lib.js' : 'tests/suites/' + path.basename(file);
};
const countsOf = cases => { const c = {}; for (const x of cases) c[x.rule] = (c[x.rule] || 0) + 1; return c; };
function listText(counts) {
  const files = {};
  for (const k of Object.keys(counts).sort()) {
    const c = {};
    for (const r of RULES) if (counts[k][r]) c[r] = counts[k][r];
    if (Object.keys(c).length) files[k] = c;
  }
  const rows = Object.entries(files).map(([k, c]) => `    ${JSON.stringify(k)}: { ${Object.entries(c).map(([r, x]) => `${JSON.stringify(r)}: ${x}`).join(', ')} }`);
  return `{\n  "note": ${JSON.stringify(NOTE)},\n  "files": {${rows.length ? '\n' + rows.join(',\n') + '\n  ' : ''}}\n}\n`;
}
function readList() {
  const file = path.join(ROOT, LIST);
  if (!fs.existsSync(file)) return { files: {}, text: null };
  const text = fs.readFileSync(file, 'utf8');
  let data;
  try { data = JSON.parse(text); } catch (e) { return { problem: `${LIST} can’t be read: ${e.message}` }; }
  const ok = data && data.files && typeof data.files === 'object' &&
    Object.values(data.files).every(c => c && typeof c === 'object' && Object.entries(c).every(([r, x]) => RULES.includes(r) && Number.isInteger(x) && x > 0));
  return ok ? { files: data.files, text } : { problem: `${LIST} holds a note and files, each file with a count of waits, eventually, or both.` };
}
const WHAT = {
  waits: n => `${n} ${n === 1 ? 'wait' : 'waits'} of 1 s or more, or of a time it can’t read, with no comment on ${n === 1 ? 'its line' : 'their lines'}`,
  eventually: n => `${n} ${n === 1 ? 'statement drops' : 'statements drop'} the answer of eventually()`
};
const FIX = {
  waits: 'Wait for what you check. A wait that must stay says why in a comment on its line.',
  eventually: 'Check what it answers, such as ok(await eventually(…), …).'
};

// ---- Checks ---------------------------------------------------------------------------------------------------------
let passed = 0, failed = 0;
const failures = [], notes = [];
function test(name, fn) {
  try { fn(); passed++; } catch (e) { failed++; failures.push(name + '\n  ' + String(e && e.message || e).split('\n').join('\n  ')); }
}
const eq = (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
const rules = (src, lib = null, own = false) => { const c = countsOf(scan(src, lib, own)); return [c.waits || 0, c.eventually || 0]; };

// 1. Each rule bites, on small cases.
function bites() {
  test('a wait of 1 s or more with no comment counts, and one that says why doesn’t', () => {
    eq(rules('await page.waitForTimeout(1500);'), [1, 0], 'a bare 1.5 s');
    eq(rules('await page.waitForTimeout(1500);   // (nothing may move)'), [0, 0], 'with a comment');
    eq(rules('await page.waitForTimeout(1500); /* (a second ring) */ ok(x);'), [0, 0], 'with a block comment');
    eq(rules('await page.waitForTimeout(999);\nawait page.waitForTimeout(1e3);\nawait page.waitForTimeout(60e3); //'), [2, 0], 'under 1 s, 1e3, and an empty comment');
  });
  test('a new Promise that a setTimeout ends is a wait too, as sleep() and waits in the page are', () => {
    eq(rules('await new Promise(r => setTimeout(r, 1500));\nawait p.evaluate(() => new Promise(res => { setTimeout(res, 2000); }));   // (why)\nawait new Promise(r => setTimeout(r, 300));'), [1, 0], 'in Node and in the page');
    eq(rules('setTimeout(() => go(), 5000);\nconst t = setTimeout(stop, 9000);\nawait new Promise(r => { setTimeout(() => r(), 3000); });'), [0, 0], 'a timer that does something else');
    eq(rules('const sleep = ms => new Promise(r => setTimeout(r, ms));\nawait sleep(1200);\nawait sleep(300);\nawait sleep(2000);   // (why)'), [1, 0], 'sleep(1200)');
  });
  test('a const, a sum, Math.max, ||, and a ternary’s longer branch are read', () => {
    eq(rules('const IDLE = 6000, F = "x";\nawait a.waitForTimeout(IDLE + 2000);'), [1, 0], 'IDLE + 2000');
    eq(rules('const A = 400, B = A * 3;\nawait a.waitForTimeout(B);\nawait a.waitForTimeout(Math.max(200, A));'), [1, 0], 'a const from a const, and Math.max');
    eq(rules('await page.waitForTimeout(reduce ? 600 : 1200);\nawait page.waitForTimeout(r ? 600 : 700);'), [1, 0], 'ternaries');
    eq(rules('const key = async (k, o) => { await page.waitForTimeout(o || 250); };\nawait key("a");\nawait key("b", 1500);'), [1, 0], 'o || 250');
    eq(rules('const hold = async (p, ms, { mid } = {}) => { if (mid) { await p.waitForTimeout(mid); await p.waitForTimeout(ms - mid); } else await p.waitForTimeout(ms); };\nawait hold(p, 300);\nawait hold(p, 400, { mid: 1200 });'), [1, 0], 'a parameter left out');
  });
  test('a time it can’t read counts, as a time to a deadline does', () => {
    eq(rules('await page.waitForTimeout(end - Date.now());\nlet L = 5000;\nawait page.waitForTimeout(L);'), [2, 0], 'Date.now() and a let');
    eq(rules('await page.waitForTimeout(Math.max(0, end + 1500 - Date.now()));\nawait page.waitForTimeout(Math.max(0, t0 + 300 - Date.now()));   // (to 0.3 s after the tap)'), [1, 0], 'to a deadline');
    eq(rules('const f = async (p, ms) => { await p.waitForTimeout(ms); };\nawait f(p, later - Date.now());\nfor (const ms of [500, 2000]) await page.waitForTimeout(ms);'), [2, 0], 'a helper given one, and a loop’s');
    eq(rules('const ms = 5000;\nconst f = async (p, ms) => { await p.waitForTimeout(ms); };\nawait f(p, 200);'), [0, 0], 'a parameter hides a const');
  });
  test('a helper’s wait counts at each call of 1 s or more, at the time that call gives', () => {
    const helper = 'const settle = (ms = 600) => page.waitForTimeout(ms);\n';
    eq(rules(helper + 'await settle();\nawait settle(1500);\nawait settle(2000);   // (why)'), [1, 0], 'settle(1500)');
    eq(rules('const settle = (ms = 1600) => page.waitForTimeout(ms);\nawait settle();'), [1, 0], 'a default of 1.6 s');
    eq(rules('const settle = () => page.waitForTimeout(1600);\nawait settle();\nawait settle();\nawait settle();   // (why)'), [2, 0], 'a helper with its own 1.6 s');
    eq(rules('const away = async (p, ms) => { await p.waitForTimeout(ms + 500); };\nawait away(p, 300);\nawait away(p, 600);'), [1, 0], 'ms + 500');
    eq(rules('const hold = async (p, { ms = 1500, why } = {}) => p.waitForTimeout(ms);\nawait hold(p);\nawait hold(p, { ms: 300 });\nawait hold(p, { why: 1 });\nawait hold(p, { ms: 2000 });   // (why)'), [2, 0], '{ ms }');
    eq(rules('async function away(p, ms) { await p.waitForTimeout(ms); }\nconst rest = (p, t) => away(p, t);\nawait rest(p, 3000);\nawait x.away(p, 3000);'), [1, 0], 'a helper of a helper, and a method of the same name');
    eq(rules('const a = async p => { await p.waitForTimeout(1200); };\nconst b = async p => { await a(p); await p.waitForTimeout(100); };\nawait b(p);\nawait b(p);'), [2, 0], 'a helper of a helper with its own 1.2 s');
    eq(rules('{ const settle = (ms) => p.waitForTimeout(ms); settle(300); }\n{ const settle = async (count, n) => count(n); await settle(c, 5000); }'), [0, 0], 'another function of the same name');
    eq(rules('const C = { reload: async () => { await p.waitForTimeout(1500); } };\nconst look = async () => { await p.waitForTimeout(1200); };\nconst X = { look };\nawait C.reload();\nawait X.look();'), [2, 0], 'a method: where it waits');
    eq(rules('const stub = async c => { await c.route("**", async r => { await new Promise(res => setTimeout(res, 3000)); r.continue(); }); };\nawait stub(c);\nawait stub(c);'), [1, 0], 'a callback in a helper: where it waits');
  });
  test('a helper of tests/lib.js counts at each call in a suite', () => {
    const lib = libOf('const saveData = async (p, ik, v) => { await p.evaluate(() => 0); await p.waitForTimeout(1000); };\nconst quick = async p => { await p.waitForTimeout(200); };\nmodule.exports = { saveData, quick };');
    eq(rules('module.exports = T => {\n  const { ok, saveData, quick } = T;\n  await saveData(p, k, 1);\n  await saveData(p, k, 2);   // (why)\n  await quick(p);\n};', lib), [1, 0], 'saveData');
    eq(rules('const saveData = async p => { await p.waitForTimeout(1000); };\nmodule.exports = { saveData };', null, true), [0, 0], 'in tests/lib.js itself, where nothing calls it');
    eq(rules('module.exports = T => {\n  const { saveData } = other;\n  await saveData(p);\n};', lib), [0, 0], 'a name from something else');
  });
  test('a statement that drops the answer of eventually() counts, and one that keeps it doesn’t', () => {
    eq(rules('await eventually(() => done(p));'), [0, 1], 'a bare await');
    eq(rules('if (x) await eventually(f)\nfor (const k of ks) await eventually(f, 9000);\neventually(f);'), [0, 3], 'after if and for, and with no await');
    eq(rules('let n = 0\nawait eventually(f)\nn++\nconst s = "x"\nawait eventually(f)'), [0, 2], 'lines with no semicolons');
    eq(rules('ok(await eventually(f), "y");\nconst a = await eventually(f);\nreturn eventually(f);\nawait eventually(f) || ok(false, "z");\nconst g = () => eventually(f);\nlet up = false; up = await eventually(f);'), [0, 0], 'answers kept');
    eq(rules('const h = `<b>${await eventually(f)}</b>`;\nawait Promise.all([eventually(f)]);'), [0, 0], 'inside a template and a list');
  });
  test('a && or || that drops the answer of eventually() counts, and a || after it that checks it doesn’t', () => {
    eq(rules('x && await eventually(f);\ny || await eventually(f)\nawait eventually(f) && ok(true, "a");\nif (z) a.b(c) && await eventually(f);'), [0, 4], 'dropped');
    eq(rules('await eventually(f) || ok(false, "b");\nx && await eventually(f) || ok(false, "c");\nconst z = x && await eventually(f);\nif (a && await eventually(f)) ok(1);\nreturn x && eventually(f);\nconst g = () => x && eventually(f);'), [0, 0], 'kept');
  });
  test('words in strings, templates, regexes, and comments are not code', () => {
    eq(rules("const s = 'waitForTimeout(5000)'; // await page.waitForTimeout(5000)\nconst r = /waitForTimeout\\(5000\\)/g, d = a / 2 / b;\nconst t = `await eventually(x) ${1} waitForTimeout(5000)`;\n/* await eventually(f); */"), [0, 0], 'no cases');
  });
}

// 2. Each file against its count. A file with more fails, with its cases by line.
function files(given) {
  const list = readList();
  if (list.problem) { failed++; failures.push(list.problem); return null; }
  const counts = {};
  let lib = null;
  try { lib = libOf(fs.readFileSync(path.join(ROOT, 'tests', 'lib.js'), 'utf8')); } catch (e) { failed++; failures.push(`tests/lib.js can’t be read: ${e.message}`); return null; }
  for (const file of given || FILES()) {
    const key = given ? keyOf(file) : file, own = key === 'tests/lib.js';
    let cases;
    try { cases = scan(fs.readFileSync(given ? path.resolve(file) : path.join(ROOT, file), 'utf8'), own ? null : lib, own); } catch (e) { failed++; failures.push(`${file} can’t be read: ${e.message}`); continue; }
    const c = counts[key] = countsOf(cases), allowed = list.files[key] || {};
    for (const r of RULES) {
      const has = c[r] || 0, may = allowed[r] || 0;
      if (has > may) {
        failed++;
        failures.push(`${file}: ${WHAT[r](has)}, and ${LIST} allows ${may}${key !== file ? ` for ${key}` : ''}. ${FIX[r]} ` +
          `${has - may === 1 ? 'The new one is' : `The ${has - may} new ones are`} among these:\n` +
          cases.filter(x => x.rule === r).map(x => `  line ${x.line}: ${x.text}`).join('\n'));
        continue;
      }
      passed++;
      if (has < may) notes.push(`NOTE ${file}: ${WHAT[r](has)}, and ${LIST} allows ${may}. Lower it to ${has}, or run node tests/waits.js --write.`);
    }
  }
  if (!given) for (const k of Object.keys(list.files)) if (!counts[k]) notes.push(`NOTE ${LIST} lists ${k}, which isn’t there. node tests/waits.js --write takes it out.`);
  return { list, counts };
}

if (require.main === module) {
  const args = process.argv.slice(2), write = args.includes('--write'), given = args.filter(a => !a.startsWith('--'));
  const bad = args.find(a => a.startsWith('--') && a !== '--write');
  if (bad || (write && given.length)) { console.error(`node tests/waits.js [--write | <file> …]${bad ? `\ntests/waits.js has no ${bad}.` : ''}`); process.exit(2); }
  bites();
  const r = files(given.length ? given : null);
  if (write && r && !failed) {
    const text = listText(r.counts);
    notes.length = 0;
    if (text !== r.list.text) { fs.writeFileSync(path.join(ROOT, LIST), text); notes.push(`Wrote ${LIST}.`); }
  } else if (write && failed) notes.push(`Nothing was written: ${LIST} only goes down.`);
  for (const x of notes) console.log(x);
  for (const x of failures) console.log('FAIL ' + x.split('\n').join('\n    '));
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exitCode = failed ? 1 : 0;
}

module.exports = { lex, scan, libOf, listText, keyOf };
