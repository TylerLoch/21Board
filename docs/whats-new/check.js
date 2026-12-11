#!/usr/bin/env node
/*
 * Checks the built What's New page (dist/page.html and its screenshots, from build.js) in Chromium, wrapped as the
 * Artifact viewer wraps it and served with a Content Security Policy that lets nothing load from anywhere else.
 *
 *   node docs/whats-new/check.js
 *
 * At 1366 × 768, 1920 × 1080, 720 × 900, and 390 × 844, light and dark, it fails on: a console error, a page that
 * scrolls sideways, a screenshot that doesn't load or has no alt text, a link to a section that isn't there, the
 * Inter face not loaded, or a row of minis that ends short. Screenshots of the first screen and the whole page go
 * to dist/check/.
 */
'use strict';
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');

const HERE = __dirname, DIST = path.join(HERE, 'dist'), OUT = path.join(DIST, 'check');
const SIZES = [[1366, 768], [1920, 1080], [720, 900], [390, 844]];
const CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; font-src data:; connect-src 'none'; frame-src 'none'";

let page0;
try { page0 = fs.readFileSync(path.join(DIST, 'page.html'), 'utf8'); } catch (e) { console.error('check.js: no dist/page.html. Run node docs/whats-new/build.js first.'); process.exit(1); }
const files = JSON.parse(fs.readFileSync(path.join(DIST, 'files.json'), 'utf8'));
const wrapped = '<!doctype html><html><head><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">' +
  '<style>:root{color-scheme:light}body{margin:0;font:14px system-ui,sans-serif}img{max-width:100%}[hidden]{display:none!important}</style></head><body>\n' +
  page0 + '\n</body></html>';

const problems = [];
const fail = (where, msg) => { problems.push(`${where}: ${msg}`); console.log(`  FAIL ${msg}`); };
const ok = msg => console.log(`  ok   ${msg}`);

// The page of its own for GitHub Pages (../static-page.js): built from the same sources, and committed.
const staleWhy = require('../static-page').stale(__dirname);
if (staleWhy) fail('index.html', staleWhy); else ok('index.html is up to date');

(async () => {
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Security-Policy': CSP });
      return res.end(wrapped);
    }
    const f = files[p.slice(1)];
    if (!f || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': f.endsWith('.png') ? 'image/png' : 'image/jpeg' });
    fs.createReadStream(f).pipe(res);
  }).listen(0);
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  fs.mkdirSync(OUT, { recursive: true });
  for (const scheme of ['light', 'dark']) for (const [w, h] of SIZES) {
    const where = `${w}x${h} ${scheme}`;
    console.log(where);
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    const errors = [];
    p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(base, { waitUntil: 'load' });
    await p.evaluate(() => Promise.all(Array.from(document.images, i => { i.loading = 'eager'; return i.decode().catch(() => {}); })));
    await p.evaluate(() => document.fonts.ready);
    const r = await p.evaluate(() => ({
      sideways: document.documentElement.scrollWidth - innerWidth,
      broken: Array.from(document.images).filter(i => !i.complete || !i.naturalWidth).map(i => i.getAttribute('src')),
      noAlt: Array.from(document.images).filter(i => !(i.getAttribute('alt') || '').trim()).map(i => i.getAttribute('src')),
      deadLinks: Array.from(document.querySelectorAll('a[href^="#"]')).map(a => a.getAttribute('href')).filter(h => h.length > 1 && !document.getElementById(h.slice(1))),
      inter: document.fonts.check('16px Inter'),
      chalk: document.fonts.check('40px "Crayon Libre"'),
      // Text that runs out of its box: an element whose words are wider than it is.
      overflow: Array.from(document.querySelectorAll('h1, h2, h3, p, li, a, span')).filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow === 'visible' && e.clientWidth > 0).map(e => e.tagName + ': ' + e.textContent.trim().slice(0, 40)).slice(0, 5),
      // A row of minis that ends short, with an empty space after its last one.
      short: Array.from(document.querySelectorAll('.minis')).filter(g => g.lastElementChild && g.getBoundingClientRect().right - g.lastElementChild.getBoundingClientRect().right > 1).map(g => (g.closest('section') || g).id),
    }));
    if (errors.length) fail(where, 'console errors: ' + errors.join(' | ')); else ok('no console errors');
    if (r.sideways > 0) fail(where, `scrolls sideways by ${r.sideways}px`); else ok('no sideways scroll');
    if (r.broken.length) fail(where, 'broken images: ' + r.broken.join(', ')); else ok('every image loads');
    if (r.noAlt.length) fail(where, 'no alt text: ' + r.noAlt.join(', ')); else ok('every image has alt text');
    if (r.deadLinks.length) fail(where, 'links to missing sections: ' + r.deadLinks.join(', ')); else ok('every section link has its section');
    if (!r.inter || !r.chalk) fail(where, `fonts: Inter ${r.inter}, Crayon Libre ${r.chalk}`); else ok('Inter and Crayon Libre loaded');
    if (r.overflow.length) fail(where, 'words run out of their box: ' + r.overflow.join(' | ')); else ok('no words run out of their box');
    if (r.short.length) fail(where, 'a row of minis ends short: ' + r.short.join(', ')); else ok('every row of minis is full');
    await p.screenshot({ path: path.join(OUT, `first-${w}x${h}-${scheme}.png`) });
    if (scheme === 'light' || w === 390) await p.screenshot({ path: path.join(OUT, `full-${w}x${h}-${scheme}.png`), fullPage: true });
    await ctx.close();
  }
  await browser.close();
  server.close();
  console.log(problems.length ? `\n${problems.length} problems` : '\nAll good.');
  process.exit(problems.length ? 1 : 0);
})();
