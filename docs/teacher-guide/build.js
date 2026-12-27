#!/usr/bin/env node
// Builds the Teacher Guide: page-src.html with its fonts inlined, the Widget Picker icon and the widget tiles filled in,
// into dist/page.html. dist/files.json maps each screenshot the page uses to its file, for publishing. index.html is the
// same page with a doctype, for GitHub Pages (../static-page.js). Commit it.
//   node docs/teacher-guide/build.js
'use strict';
const fs = require('fs');
const path = require('path');

const HERE = __dirname;
const ROOT = path.resolve(HERE, '..', '..');
const STATIC = require('../static-page');
const DIST = STATIC.out(HERE).dist;
const b64 = f => fs.readFileSync(path.join(ROOT, f)).toString('base64');

let t = fs.readFileSync(path.join(HERE, 'page-src.html'), 'utf8');
t = t.replace('__INTER__', () => b64('fonts/Inter-21Board.woff2'))
  .replace('__CHALK__', () => b64('widgets/notes/fonts/CrayonLibre-21Board.woff2'));

// [W] is the Widget Picker button, drawn as its 3 x 3 grid.
let cells = '';
for (const y of [3, 9.5, 16]) for (const x of [3, 9.5, 16]) cells += `<rect x="${x}" y="${y}" width="5" height="5" rx="1.2"/>`;
const waf = `<svg class="waf" viewBox="0 0 24 24" role="img" aria-label="the Widget Picker button">${cells}</svg>`;
t = t.split('[W]').join(waf);
// [L] is the padlock (Lock, and the padlocks in the top corners while the board is locked).
t = t.split('[L]').join('<svg class="padlock" viewBox="0 0 24 24" role="img" aria-label="the padlock"><rect x="5" y="10.5" width="14" height="10.5" rx="2.2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>');
// [S] is the screen shade's pull tab, its picture.
t = t.split('[S]').join('<svg class="shadetab" viewBox="0 0 24 24" role="img" aria-label="the screen shade’s pull tab"><path d="M3 3.5h18"/><path d="M5 3.5V14h14V3.5"/><path d="M12 14v2.6"/><circle cx="12" cy="18.9" r="2.2"/></svg>');
// [H] is Help, the circled question mark in the Widget Picker's bottom row.
t = t.split('[H]').join('<svg class="helpq" viewBox="0 0 24 24" role="img" aria-label="Help"><circle cx="12" cy="12" r="9"/><path d="M9.4 9.4a2.7 2.7 0 1 1 3.8 2.5c-.7.3-1.2 1-1.2 1.8v.5"/><path d="M12 17.2h.01"/></svg>');

// {{version}} is the release's name, VERSION in sw.js.
const version = (/const VERSION = '([^']+)'/.exec(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8')) || [])[1];
if (!version) throw new Error('No VERSION in sw.js');
t = t.split('{{version}}').join(version);

// {{carrots}} is how many Carrots there are, from widgets/carrots/list.js.
t = t.split('{{carrots}}').join(String(require('./carrots.js')()));

// {{tile:id}} is a link to a widget's section, {{icon:id}} its small icon. tiles.json has each widget's name, icon and color.
const tiles = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(HERE, 'tiles.json'), 'utf8')).map(w => [w.id, w]));
const tile = id => { if (!tiles[id]) throw new Error('No tile for ' + id); return tiles[id]; };
const icon = (id, sm) => `<span class="ticon${sm ? ' sm' : ''}" style="--c:${tile(id).color}" aria-hidden="true">${tile(id).icon}</span>`;
// (A hyphenated word stays on one line: "Class / Check-In", as in the Widget Picker.)
const tileName = name => name.replace(/[^\s-]+(?:-[^\s-]+)+/g, w => `<span class="nobr">${w}</span>`);
// A tile also shows its card's line, the <p> under the name in the card's head, word for word, so the two agree.
// It looks only inside that card, up to its own </article> and never past the next <article>, and only inside the
// head, before the head's first </div>. Tiles are plain, so the line leaves any bold behind. The tiles are filled in
// last, after the spaces that don't break, so a tile's line keeps the same ones as its card.
const cardLine = id => {
  const card = new RegExp(`<article class="w" id="w-${id}">((?:(?!</?article\\b)[\\s\\S])*)</article>`).exec(t);
  const m = card && /<div class="head">(?:(?!<\/div>)[\s\S])*?<p>((?:(?!<\/p>)[\s\S])*)<\/p>/.exec(card[1]);
  if (!m || !m[1].trim()) throw new Error('No card line for ' + id);
  return m[1].replace(/<\/?b>/g, '');
};
t = t.replace(/\{\{icon:([\w-]+)\}\}/g, (m, id) => icon(id, true));

// A sign never sits alone at the end or start of a line. In the words between tags, ⌄ keeps to the word before it,
// and ‹ and ▶ to the word after them, with a space that doesn't break. › in a path keeps to the next step. A › you
// tap, with plain words after it, keeps to the word before it: "tap › under them", "‹ Page › at the end".
const words = (html, f) => html.replace(/>[^<]+</g, f);
t = words(t, s => s.replace(/ ⌄/g, ' ⌄').replace(/([‹▶]) /g, '$1 ')
  .replace(/ › (?=\p{Ll})/gu, ' › ').replace(/› (?!\p{Ll})/gu, '› '));

// In a card, math stays on one line: a number keeps the signs and "of" beside it ("15% of 80 = 12"), "press =" stays
// together, and "Grade" keeps its number. In a card's line, "a" keeps to the word after it.
const math = s => s.replace(/(\d%?) ([=+−×÷%]|of) (?=\d)/g, '$1 $2 ');
t = t.replace(/<article class="w"[\s\S]*?<\/article>/g, card => words(card, s => math(math(s))
  .replace(/ = (?=\p{Ll})/gu, ' = ').replace(/\bGrade (?=\d)/g, 'Grade '))
  .replace(/(<div class="head">(?:(?!<\/div>)[\s\S])*?<p)(>(?:(?!<\/p>)[\s\S])*<\/p>)/,
    (m, open, line) => open + words(line, s => s.replace(/\b([Aa]) /g, '$1 '))));

// Beside a card's picture, text-wrap: pretty can't keep a word from sitting alone on the last line. So in each card,
// the last two words of every line item and paragraph stay together, when it has three words or more.
const lastTwo = body => {
  const parts = body.split(/(<[^>]*>)/);
  if (parts.filter((x, i) => i % 2 === 0).join('').split(' ').length < 3) return body;
  for (let i = parts.length - 1; i >= 0; i -= 1) {
    const at = i % 2 === 0 ? parts[i].lastIndexOf(' ') : -1;
    if (at >= 0) { parts[i] = parts[i].slice(0, at) + '\u00a0' + parts[i].slice(at + 1); break; }
  }
  return parts.join('');
};
t = t.replace(/<article class="w"[\s\S]*?<\/article>/g, card => card.replace(/(<(li|p)\b[^>]*>)([\s\S]*?)(<\/\2>)/g, (m, open, tag, body, close) => open + lastTwo(body) + close));

t = t.replace(/\{\{tile:([\w-]+)\}\}/g, (m, id) => `<a class="tile" href="#w-${id}">${icon(id)}<span class="tname">${tileName(tile(id).name)}</span><span class="tline">${cardLine(id)}</span></a>`);
const left = t.replace(/__proto__/g, '').match(/\{\{|__[A-Z]+__/);
if (left) throw new Error('Unfilled placeholder: ' + left[0]);

fs.mkdirSync(DIST, { recursive: true });
fs.writeFileSync(path.join(DIST, 'page.html'), t);
STATIC.write(HERE, t);
const used = [...new Set([...t.matchAll(/src="(shots\/[^"]+)"/g)].map(m => m[1]))].sort();
const files = Object.fromEntries(used.map(u => [u, path.join(HERE, u)]));
for (const [u, f] of Object.entries(files)) if (!fs.existsSync(f)) throw new Error('Missing screenshot: ' + u);
fs.writeFileSync(path.join(DIST, 'files.json'), JSON.stringify(files, null, 1) + '\n');
console.log(`dist/page.html: ${t.length} bytes, ${used.length} screenshots`);
