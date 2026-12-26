#!/usr/bin/env node
/*
 * Says how much of the tests a commit needs, next to what GitHub has tested already. The first job of
 * .github/workflows/tests.yml runs it on each push.
 *   - A passing run had the same files: the parts skip. So pushing main after a --no-ff merge of a tested branch, with
 *     main unchanged, takes a minute, not 15.
 *   - Only some widgets or docs differ from one that passed: only the suites that use them run, in as few parts as they
 *     need (tools/changed.js).
 *   - Anything else: every suite runs.
 *
 *   node tools/ci-tested.js [<commit>]
 *
 * Same files means the same tree, or a commit in this checkout with no difference a suite uses. Only runs from a push
 * count, and only the last 100 that passed. On GitHub it sets the step's outputs and notes them on the run's page: run,
 * the address of the run that tested the same files, or changed, what the suites are picked by, and parts, a list of the
 * parts' numbers. It needs git, and the GitHub CLI, gh, signed in. If GitHub can't be asked, it finds nothing and every
 * part runs. Always exits 0.
 */
'use strict';
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const { changed, suites, unknown, minutes } = require('./changed.js');
const PARTS = 15, EACH = 6;   // (minutes of tests a part takes on, when only some run)
const nap = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const git = (...a) => { const r = spawnSync('git', a, { cwd: ROOT, encoding: 'utf8' }); return r.status === 0 ? r.stdout.trim() : null; };

// gh api, tried three times.
function gh(api) {
  for (let i = 1; ; i++) {
    const r = spawnSync('gh', ['api', api], { encoding: 'utf8', maxBuffer: 256 << 20 });
    if (r.status === 0) return JSON.parse(r.stdout);
    if (i === 3 || (r.error && r.error.code === 'ENOENT')) throw new Error(((r.error && r.error.message) || r.stderr || '').trim());
    nap(5e3 * i);
  }
}

const ref = process.argv[2] || 'HEAD';
const sha = git('rev-parse', ref + '^{commit}'), tree = git('rev-parse', ref + '^{tree}');
const repo = process.env.GITHUB_REPOSITORY ||
  (/([^/:]+)\/([^/]+?)(?:\.git)?\/?$/.exec(git('remote', 'get-url', 'origin') || '') || []).slice(1).join('/');
if (!sha || !repo) { console.log(`Can’t tell the commit or the repository, so the tests run.`); process.exit(0); }

let runs;
try {
  runs = gh(`repos/${repo}/actions/workflows/tests.yml/runs?status=success&event=push&per_page=100`).workflow_runs
    .filter(r => r.head_commit && String(r.id) !== process.env.GITHUB_RUN_ID);
} catch (e) {
  console.log(`Couldn’t ask GitHub, so the tests run. ${e.message}`);
  process.exit(0);
}
const out = (k, v) => { if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `${k}=${v}\n`); };
const json = f => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', f), 'utf8')); } catch (e) { return {}; } };
let found = runs.find(r => r.head_commit.tree_id === tree), why = 'the same files';
if (!found) {
  // The run this commit is least different from: the one that leaves the fewest minutes of suites.
  const records = json('uses.json'), times = json('timings.json'), seen = new Set();
  let best = null;
  for (const r of Object.keys(records).length ? runs : []) {
    if (seen.has(r.head_commit.tree_id) || git('cat-file', '-e', r.head_sha + '^{commit}') === null) continue;
    seen.add(r.head_commit.tree_id);
    const c = changed(r.head_sha, sha);
    if (c.all) continue;
    const need = suites(c.uses, records), fresh = unknown(c.uses, records).length, left = need.length || fresh ? minutes(need.concat(Object.keys(times).filter(t => !records[t])), times) : 0;
    if (!best || left < best.left) best = { r, c, need, left, fresh };
    if (!left && !fresh) break;
  }
  if (best && !best.need.length && !best.fresh) { found = best.r; why = 'the same files but some no suite uses'; }
  else if (best) {
    const n = Math.min(PARTS, Math.max(best.fresh ? 5 : 1, Math.ceil(best.left / EACH)));   // (how long new suites take isn't known)
    const text = `Since ${best.r.head_sha.slice(0, 7)} on ${best.r.head_branch}, which passed, only these changed: ${best.c.uses.join(', ')}. ${best.need.length} suites use them${best.fresh ? ', and so may the ones with no record yet' : ''}.`;
    console.log(text + `\n${best.r.html_url}`);
    out('changed', best.c.uses.join(',')); out('parts', JSON.stringify(Array.from({ length: n }, (_, i) => i + 1)));
    if (process.env.GITHUB_ACTIONS) console.log(`::notice title=Only what changed::${text}`);
    if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, text + '\n');
    process.exit(0);
  }
}
if (!found) { console.log(`No passing run is close to ${sha.slice(0, 7)}, so every suite runs.`); process.exit(0); }

const said = `${found.head_sha.slice(0, 7)} on ${found.head_branch} had ${why}.`;
console.log(`Already tested: ${found.html_url}`);
console.log(said);
if (process.env.GITHUB_ACTIONS) console.log(`::notice title=Already tested::${said} ${found.html_url}`);
out('run', found.html_url);
if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `Already tested in [this run](${found.html_url}). ${said} The parts didn’t run.\n`);
}
