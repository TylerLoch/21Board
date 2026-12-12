/*
 * Each guide as a page of its own, for GitHub Pages: index.html beside its page-src.html, served at
 * https://tylerloch.github.io/21Board/docs/<guide>/ on every push. It's the built page, dist/page.html, inside the
 * skeleton the Artifact viewer adds: a doctype, html lang, charset, and viewport, with the page's <title> and <meta>
 * tags in its head.
 *
 *   out(dir)               build.js: where to write. dist/ and index.html in the guide's folder, or in BUILD_OUT.
 *   write(dir, page, o)    build.js: writes index.html. o.style adds to the skeleton's style, o.fix changes the page.
 *   stale(dir)             check.js: builds again into a folder of its own and compares. '' when index.html is fresh,
 *                          or what's wrong.
 */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), child = require('child_process');

const BASE = ':root{color-scheme:light}body{margin:0;font:14px system-ui,sans-serif}img{max-width:100%}[hidden]{display:none!important}';

function out(dir) {
  const to = process.env.BUILD_OUT ? path.resolve(process.env.BUILD_OUT) : dir;
  return { dist: path.join(to, 'dist'), index: path.join(to, 'index.html') };
}

function html(page, o = {}) {
  const head = /^(?:\s*<(?:title>[^<]*<\/title|meta\b[^>]*)>)+/.exec(page), top = head ? head[0].trim() : '';
  const rest = page.slice(head ? head[0].length : 0).replace(/^\n/, ''), body = o.fix ? o.fix(rest) : rest;
  return '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n' +
    (top ? top + '\n' : '') + `<style>${BASE}${o.style || ''}</style>\n</head>\n<body>\n` + body.replace(/\n?$/, '\n') + '</body>\n</html>\n';
}

function write(dir, page, o) {
  fs.writeFileSync(out(dir).index, html(page, o));
}

function stale(dir) {
  const file = path.join(dir, 'index.html'), again = 'Run build.js, then commit index.html.';
  if (!fs.existsSync(file)) return `index.html is missing. ${again}`;
  const now = fs.readFileSync(file, 'utf8');
  if (!/^<!doctype html>\n<html lang="en">/.test(now)) return `index.html has no doctype or lang. ${again}`;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'guide-'));
  try {
    const r = child.spawnSync(process.execPath, [path.join(dir, 'build.js')], { encoding: 'utf8', env: Object.assign({}, process.env, { BUILD_OUT: tmp }) });
    if (r.status !== 0) return 'build.js failed: ' + String(r.stderr || r.stdout).trim().split('\n')[0];
    return fs.readFileSync(path.join(tmp, 'index.html'), 'utf8') === now ? '' : `index.html is stale. ${again}`;
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

module.exports = { out, html, write, stale };
