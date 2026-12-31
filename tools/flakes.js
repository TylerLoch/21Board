#!/usr/bin/env node
/*
 * Which suites fail on GitHub, and how often, read from the logs of the test runs that failed. A suite that failed in
 * three runs or more needs fixing, flake or not.
 *
 *   node tools/flakes.js                 the last 30 days
 *   node tools/flakes.js "<words>"       only the suites whose title has those words. A typed ' matches ’, as in
 *                                        tests/run.js.
 *   node tools/flakes.js --days <n>      the last n days
 *
 * Each suite with the number of runs it failed in, most first. Then each of those runs: the day, the branch, the part,
 * the first check that failed, and the part's page. A part that stopped before the end shows as the step it stopped
 * in. A real break fixed by the next push counts once too. GitHub keeps logs for 90 days at most.
 *
 * Nothing is saved. GitHub keeps each failure with its run. tools/ci-wait.js uses the same history to say how often a
 * failing suite failed before. Required as a module, it runs nothing: history(), jobLog(), and readLog(). It needs the
 * GitHub CLI, gh, signed in. No dependencies.
 */
'use strict';
const { spawn, spawnSync } = require('child_process');
const path = require('path');
const { norm } = require('../tests/titles.js');

const ROOT = path.resolve(__dirname, '..');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const day = iso => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'America/Chicago' });

// gh api, tried three times. Null if it still fails, or at once when GitHub has no such thing (404, 410). A log has color
// codes, and a newer gh prints those only when asked. An older one doesn't know the flag. So it's added once gh names it.
let codes = [];
async function gh(api, text = false) {
  for (let i = 1; ; i++) {
    const r = await new Promise(res => {
      const p = spawn('gh', ['api', api, ...codes]), out = [], err = [];
      p.stdout.on('data', d => out.push(d)); p.stderr.on('data', d => err.push(d));
      p.on('error', e => res({ code: -1, err: e.message, missing: e.code === 'ENOENT' }));
      p.on('close', code => res({ code, out: Buffer.concat(out).toString('utf8'), err: Buffer.concat(err).toString('utf8') }));
    });
    if (r.code === 0) return text ? r.out : JSON.parse(r.out);
    if (r.missing) throw new Error('needs the GitHub CLI, gh, signed in.');
    if (/pass --allow-escape-sequences/.test(r.err)) { codes = ['--allow-escape-sequences']; if (i < 3) continue; }
    if (i === 3 || /HTTP 4(04|10)/.test(r.err || '')) return null;
    await sleep(3e3 * i);
  }
}

// Runs fn on each item, n at a time.
async function pool(items, n, fn) {
  let next = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (next < items.length) await fn(items[next++]); }));
}

// A job's log, as GitHub keeps it. Null when it can't be read.
const jobLog = (repo, id) => gh(`repos/${repo}/actions/jobs/${id}/logs`, true);

// One part's log, as tests/run.js writes it: its lines, the count, each suite's seconds, and each failure with its suite.
function readLog(text) {
  const lines = text.split('\n').map(l => l.replace(/^﻿?\d{4}-\d\d-\d\dT[\d:.]+Z ?/, '').replace(/\r$/, ''));
  let suite = '', prev = '', summary = null;
  const times = {}, fails = [];
  for (const s of lines) {
    const m = /^(\d+) passed, (\d+) failed$/.exec(s);
    if (m) summary = { passed: +m[1], failed: +m[2] };
    else if (s.startsWith('Suite times: ')) { try { Object.assign(times, JSON.parse(s.slice(13))); } catch (e) {} }
    else if (prev === '' && /^\S/.test(s)) suite = s;   // run.js prints each title after a blank line
    else if (s.includes('✗ FAIL')) fails.push({ suite, check: s.trim().replace(/^✗ FAIL /, '') });
    prev = s;
  }
  return { lines, summary, times, fails };
}

// The failures of the last `days` days, leaving out the run `skip`: a Map from each suite's title (or "Stopped in
// “<step>”") to its failures, one for each run, newest first: { run, date, branch, part, check, url }.
async function history(repo, { days = 30, skip } = {}) {
  const since = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10), runs = [];
  for (let page = 1; ; page++) {
    const got = await gh(`repos/${repo}/actions/workflows/tests.yml/runs?status=failure&created=%3E%3D${since}&per_page=100&page=${page}`);
    if (!got) throw new Error('couldn’t read the test runs from GitHub.');
    runs.push(...got.workflow_runs.filter(r => r.id !== skip));
    if (got.workflow_runs.length < 100) break;
  }
  const parts = [], found = new Map();
  await pool(runs, 6, async run => {
    const jobs = await gh(`repos/${repo}/actions/runs/${run.id}/jobs?per_page=100`);
    for (const job of (jobs && jobs.jobs) || []) if (job.conclusion === 'failure' && /^Part \d+$/.test(job.name)) parts.push({ run, job });
  });
  await pool(parts, 6, async ({ run, job }) => {
    const log = await jobLog(repo, job.id);
    if (log === null) return;
    const { summary, fails } = readLog(log), seen = new Set();
    const add = (key, check) => {
      if (seen.has(key)) return;
      seen.add(key);
      if (!found.has(key)) found.set(key, []);
      found.get(key).push({ run: run.id, date: run.created_at, branch: run.head_branch, part: +job.name.slice(5), check, url: job.html_url });
    };
    for (const f of fails) add(f.suite || '(no suite)', f.check);
    if (!summary) {
      const step = (job.steps || []).find(s => s.conclusion === 'failure');
      add(`Stopped in “${step ? step.name : 'a step'}”`, '');
    }
  });
  for (const list of found.values()) {
    const one = new Map();
    for (const f of list.sort((a, b) => b.date.localeCompare(a.date))) if (!one.has(f.run)) one.set(f.run, f);
    list.splice(0, list.length, ...one.values());
  }
  return Object.assign(found, { runs: runs.length, since });
}

async function main() {
  const args = process.argv.slice(2), at = args.indexOf('--days');
  const days = at >= 0 ? +args[at + 1] : 30;
  const words = args.filter((a, i) => !a.startsWith('--') && !(at >= 0 && i === at + 1)).join(' ');
  if (!(days > 0) || args.some(a => a.startsWith('--') && a !== '--days')) {
    console.error('Usage: node tools/flakes.js ["<words>"] [--days <n>]');
    process.exit(2);
  }
  const r = spawnSync('git', ['remote', 'get-url', 'origin'], { cwd: ROOT, encoding: 'utf8' });
  const repo = process.env.GITHUB_REPOSITORY || (/([^/:]+)\/([^/]+?)(?:\.git)?\/?$/.exec((r.stdout || '').trim()) || []).slice(1).join('/');
  if (!repo) { console.error('flakes: can’t tell the GitHub repository from the origin remote.'); process.exit(2); }
  const found = await history(repo, { days });
  const rows = [...found].filter(([k]) => norm(k).includes(norm(words))).sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
  console.log(`${found.runs} failed test run${found.runs === 1 ? '' : 's'} since ${day(found.since + 'T12:00:00Z')}.`);
  if (!rows.length) console.log(words ? `No suite with “${words}” in its title failed.` : 'Nothing failed.');
  for (const [key, list] of rows) {
    console.log(`\n${key}: ${list.length} run${list.length === 1 ? '' : 's'}.${list.length >= 3 ? ' Fix this one.' : ''}`);
    for (const f of list) {
      console.log(`  ${day(f.date)}, ${f.branch}, part ${f.part}${f.check ? ': ' + (f.check.length > 140 ? f.check.slice(0, 139) + '…' : f.check) : ''}\n    ${f.url}`);
    }
  }
}

if (require.main === module) main().catch(e => { console.error('flakes: ' + e.message); process.exit(2); });
module.exports = { history, jobLog, readLog };
