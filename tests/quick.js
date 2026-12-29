#!/usr/bin/env node
/*
 * The checks that need no browser, in about 10 seconds: the release stamp, the built files, the words, the third-party
 * files, the tests' waits, the Calculator's and Calendar's engines, and the 21Board Helper. Run it before each push. On
 * GitHub it runs first, and the parts start only once it passes.
 *
 *   node tests/quick.js
 *
 * The checks run at once, each in its own process. Each one that fails prints its output. Then a count, and exit 1 if
 * any failed. Most of them run in a suite too. No dependencies.
 */
'use strict';
const { spawn } = require('child_process');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const CHECKS = [
  ['tools/release.js', '--check'],
  ['tools/build-sdk.js', '--check'],
  ['tools/apps.js', '--check'],
  ['tools/ai-prompt.js', '--check'],
  ['tools/emoji.js', '--check'],
  ['tools/vendor.js', '--check'],
  ['tools/words.js'],
  ['tests/words.js'],
  ['tests/waits.js'],
  ['tests/docs.js'],
  ['tests/changed.js'],
  ['tests/calc-engine.js'],
  ['tests/calendar-engine.js'],   // in Central time, as its suite runs it
  ['tests/mini-browser-engine.js'],
  ['tests/release-tool.js'],
  ['tools/helper.js', '--check'],
  ['--test', 'helper/test/rules.test.js', 'helper/test/messages.test.js', 'helper/test/format.test.mjs', 'helper/test/store.test.mjs'],
];
const ENV = { 'tests/calendar-engine.js': { TZ: 'America/Chicago' } };
const LIMIT = 2 * 60e3;

const runOne = ([file, ...args]) => new Promise(res => {
  const t0 = Date.now();
  let out = '';
  const p = spawn(process.execPath, [file, ...args], { cwd: ROOT, env: Object.assign({}, process.env, ENV[file]) });
  const timer = setTimeout(() => { out += `\nStopped after ${LIMIT / 60e3} minutes.`; p.kill(); }, LIMIT);
  p.stdout.on('data', d => out += d);
  p.stderr.on('data', d => out += d);
  p.on('close', code => { clearTimeout(timer); res({ name: [file, ...args].join(' '), ok: code === 0, out, took: Date.now() - t0 }); });
});

(async () => {
  const t0 = Date.now();
  const results = await Promise.all(CHECKS.map(runOne));
  const failed = results.filter(r => !r.ok);
  for (const r of failed) {
    const lines = r.out.split('\n').filter(l => l.trim());
    console.log(`✗ FAIL node ${r.name}`);
    for (const l of lines.slice(0, 40)) console.log('    ' + l.slice(0, 400));
    if (lines.length > 40) console.log(`    and ${lines.length - 40} more lines. Run it alone to see them.`);
    if (process.env.GITHUB_ACTIONS) {
      const msg = (lines.find(l => /FAIL|✗|rror|isn’t|doesn’t|out of date|missing/.test(l)) || lines[lines.length - 1] || 'failed').trim();
      console.log(`::error title=node ${r.name.replace(/[:,]/g, ' ')}::${msg.replace(/%/g, '%25').slice(0, 400)}`);
    }
  }
  console.log(`${results.length - failed.length} passed, ${failed.length} failed in ${Math.round((Date.now() - t0) / 1000)} s`);
  process.exit(failed.length ? 1 : 0);
})();
