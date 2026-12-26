#!/usr/bin/env node
// Builds What's New in 21Board?: page-src.html with its fonts inlined and the widget icons filled in, into
// dist/page.html. It shares the Teacher Guide's fonts, icons (docs/teacher-guide/tiles.json), and screenshots
// (docs/teacher-guide/shots). dist/files.json maps each screenshot the page uses to its file, for publishing.
// index.html is the same page with a doctype, for GitHub Pages (../static-page.js), its screenshots from the Teacher
// Guide's folder. Commit it.
//   node docs/whats-new/build.js
'use strict';
const fs = require('fs');
const path = require('path');

const HERE = __dirname;
const ROOT = path.resolve(HERE, '..', '..');
const GUIDE = path.join(ROOT, 'docs', 'teacher-guide');
const STATIC = require('../static-page');
const DIST = STATIC.out(HERE).dist;
const b64 = f => fs.readFileSync(path.join(ROOT, f)).toString('base64');

let t = fs.readFileSync(path.join(HERE, 'page-src.html'), 'utf8');
t = t.replace('__INTER__', () => b64('fonts/Inter-21Board.woff2'))
  .replace('__CHALK__', () => b64('widgets/notes/fonts/CrayonLibre-21Board.woff2'));

// [W] is the Widget Picker button, drawn as its 3 x 3 grid, as in the Teacher Guide.
let cells = '';
for (const y of [3, 9.5, 16]) for (const x of [3, 9.5, 16]) cells += `<rect x="${x}" y="${y}" width="5" height="5" rx="1.2"/>`;
t = t.split('[W]').join(`<svg class="waf" viewBox="0 0 24 24" role="img" aria-label="the Widget Picker button">${cells}</svg>`);

// [S] is the screen shade's pull tab, its picture, as in the Teacher Guide.
t = t.split('[S]').join('<svg class="shadetab" viewBox="0 0 24 24" role="img" aria-label="the screen shade’s pull tab"><path d="M3 3.5h18"/><path d="M5 3.5V14h14V3.5"/><path d="M12 14v2.6"/><circle cx="12" cy="18.9" r="2.2"/></svg>');

// {{carrots}} is how many Carrots there are, as in the Teacher Guide.
t = t.split('{{carrots}}').join(String(require('../teacher-guide/carrots.js')()));

// {{icon:id}} is a widget's small icon, from the Teacher Guide's tiles.json.
const tiles = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(GUIDE, 'tiles.json'), 'utf8')).map(w => [w.id, w]));
t = t.replace(/\{\{icon:([\w-]+)\}\}/g, (m, id) => {
  if (!tiles[id]) throw new Error('No tile for ' + id);
  return `<span class="ticon" style="--c:${tiles[id].color}" aria-hidden="true">${tiles[id].icon}</span>`;
});

// A sign never sits alone at a line's end or start: ⌄ keeps to the word before it, › and ‹ to the word after them.
t = t.replace(/>[^<]+</g, s => s.replace(/ ⌄/g, ' ⌄').replace(/([‹›]) /g, '$1 '));

const left = t.match(/\{\{|__[A-Z]+__|\[W\]|\[S\]/);
if (left) throw new Error('Unfilled placeholder: ' + left[0]);

fs.mkdirSync(DIST, { recursive: true });
fs.writeFileSync(path.join(DIST, 'page.html'), t);
STATIC.write(HERE, t, { fix: html => html.replace(/(\s(?:src|srcset)=")shots\//g, '$1../teacher-guide/shots/') });
const used = [...new Set([...t.matchAll(/\b(?:src|srcset)="(shots\/[^"]+)"/g)].map(m => m[1]))].sort();
const files = Object.fromEntries(used.map(u => [u, path.join(GUIDE, u)]));
for (const [u, f] of Object.entries(files)) if (!fs.existsSync(f)) throw new Error('Missing screenshot: ' + u);
fs.writeFileSync(path.join(DIST, 'files.json'), JSON.stringify(files, null, 1) + '\n');
console.log(`dist/page.html: ${t.length} bytes, ${used.length} screenshots`);
