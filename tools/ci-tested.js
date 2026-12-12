#!/usr/bin/env node
/*
 * Finds a passing GitHub run of the tests that tested the same files as a commit. The first job of
 * .github/workflows/tests.yml runs it on each push, and the parts skip when it finds one. So pushing main after a
 * --no-ff merge of a tested branch, with main unchanged, takes a minute, not 15.
 *
 *   node tools/ci-tested.js [<commit>]
 *
 * Same files means the same tree, or a commit in this checkout whose files differ only in docs/whats-new/, which no
 * test reads. Only runs from a push count, and only the last 100 that passed. On GitHub it sets the step's output run to
 * that run's address and notes it on the run's page. It needs git, and the GitHub CLI, gh, signed in. If GitHub can't
 * be asked, it finds nothing and the parts run. Always exits 0.
 */
'use strict';
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const WHATS_NEW = 'docs/whats-new/';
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
let found = runs.find(r => r.head_commit.tree_id === tree), why = 'the same files';
if (!found) {
  for (const r of runs) {
    if (git('cat-file', '-e', r.head_sha + '^{commit}') === null) continue;
    const changed = git('diff-tree', '-r', '--name-only', '--no-renames', r.head_sha, sha);
    if (changed !== null && changed.split('\n').every(f => !f || f.startsWith(WHATS_NEW))) { found = r; why = 'the same files but docs/whats-new/'; break; }
  }
}
if (!found) { console.log(`No passing run has the files of ${sha.slice(0, 7)}, so the tests run.`); process.exit(0); }

const said = `${found.head_sha.slice(0, 7)} on ${found.head_branch} had ${why}.`;
console.log(`Already tested: ${found.html_url}`);
console.log(said);
if (process.env.GITHUB_ACTIONS) console.log(`::notice title=Already tested::${said} ${found.html_url}`);
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `run=${found.html_url}\n`);
if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `Already tested in [this run](${found.html_url}). ${said} The parts didn’t run.\n`);
}
