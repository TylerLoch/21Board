#!/usr/bin/env node
/*
 * Waits for GitHub to test a pushed commit, then prints each part and every failure.
 *
 *   node tools/ci-wait.js                  the run for HEAD
 *   node tools/ci-wait.js <commit>         the run for that commit or branch
 *   node tools/ci-wait.js --save-timings   also saves what each suite took and used in this run, to tests/timings.json
 *                                          and tests/uses.json, in place of the old ones. Never from a run started by
 *                                          hand, or one of only some suites.
 *
 * .github/workflows/tests.yml runs tests/quick.js, then tests/run.js in up to 15 parts at once, on every push. This prints
 * nothing while it waits, so Claude can run it in the background for free. If the quick checks failed, it prints them,
 * since the parts never started. If GitHub had already tested the same files, the parts skipped, and it prints the run
 * that tested them. After failures, it says how often each failing suite failed in the last 30 days (tools/flakes.js).
 * It needs the GitHub CLI, gh, signed in.
 * Exits 0 if every test passed, 1 if a check failed or a part stopped, and 2 if there's no run to wait for.
 */
'use strict';
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const TIMINGS = path.join(ROOT, 'tests', 'timings.json'), USES = path.join(ROOT, 'tests', 'uses.json');
const MAX_FAILS = 40;   // past this, something broke everywhere: the log says the rest
const args = process.argv.slice(2);
const save = args.includes('--save-timings');
const ref = args.find(a => !a.startsWith('--')) || 'HEAD';
const QUICK = 'Quick checks', PART = /^Part /;   // tests.yml's first job, and its parts (a skipped one has no number)
const sleep = ms => new Promise(r => setTimeout(r, ms));
const stop = msg => { console.error('ci-wait: ' + msg); process.exit(2); };
const { readLog, history } = require('./flakes.js');

function git(...a) {
  const r = spawnSync('git', a, { cwd: ROOT, encoding: 'utf8' });
  if (r.status) stop(`git ${a.join(' ')}: ${(r.stderr || '').trim()}`);
  return r.stdout.trim();
}

// gh api, tried four times. Returns null if it still fails and quiet is set.
async function gh(api, { text = false, quiet = false } = {}) {
  for (let i = 1; ; i++) {
    const r = spawnSync('gh', ['api', api], { encoding: 'utf8', maxBuffer: 512 << 20 });
    if (r.error && r.error.code === 'ENOENT') stop('needs the GitHub CLI, gh, signed in.');
    if (r.status === 0) return text ? r.stdout : JSON.parse(r.stdout);
    if (i === 4 || /HTTP 4(04|22)/.test(r.stderr || '')) {
      if (quiet) return null;
      stop(`gh api ${api}: ${(r.stderr || '').trim()}`);
    }
    await sleep(5e3 * i);
  }
}

const mins = ms => `${Math.max(1, Math.round(ms / 60e3))} min`;
// What came just before a step's error, the last one in the log.
const errorTail = lines => {
  const end = lines.findLastIndex(s => s.startsWith('##[error]'));
  return (end < 0 ? lines : lines.slice(0, end + 1)).filter(s => s.trim()).slice(-12);
};

(async () => {
  const repo = process.env.GITHUB_REPOSITORY ||
    (/([^/:]+)\/([^/]+?)(?:\.git)?\/?$/.exec(git('remote', 'get-url', 'origin')) || []).slice(1).join('/');
  if (!repo) stop('can’t tell the GitHub repository from the origin remote.');
  const sha = git('rev-parse', ref + '^{commit}'), short = sha.slice(0, 7);
  // The branch whose run to prefer: the one named, else this checkout's.
  const here = git('rev-parse', '--abbrev-ref', 'HEAD');
  const branch = ref === 'HEAD' || /^[0-9a-f]{7,40}$/.test(ref) ? (here === 'HEAD' ? '' : here) : ref.replace(/^origin\//, '');
  if (!await gh(`repos/${repo}/commits/${sha}`, { quiet: true })) stop(`GitHub doesn’t have ${short}. Push it first.`);

  // GitHub starts the run a few seconds after the push.
  let run;
  for (const t0 = Date.now(); ;) {
    // The same commit pushed to two branches has a run on each: this branch's first, then one that wasn't stopped.
    const runs = (await gh(`repos/${repo}/actions/runs?head_sha=${sha}&per_page=30`)).workflow_runs
      .filter(r => (r.path || '').startsWith('.github/workflows/tests.yml'));
    run = runs.find(r => r.head_branch === branch) || runs.find(r => r.conclusion !== 'cancelled') || runs[0];
    if (run) break;
    if (Date.now() - t0 > 3 * 60e3) stop(`GitHub hasn’t started a test run for ${short}.`);
    await sleep(15e3);
  }
  console.log(`Waiting for the tests of ${short}: ${run.html_url}`);
  while (run.status !== 'completed') { await sleep(30e3); run = await gh(`repos/${repo}/actions/runs/${run.id}`); }

  const jobsOf = async run => (await gh(`repos/${repo}/actions/runs/${run.id}/jobs?per_page=100`)).jobs
    .sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
  const logOf = async job => readLog(await gh(`repos/${repo}/actions/jobs/${job.id}/logs`, { text: true, quiet: true }) || '');
  let jobs = await jobsOf(run);
  // The run that tested the same files, as tools/ci-tested.js named it: in the quick job's log, or else in its note on
  // the run's page. Its address, its id, and the line that says why.
  const testedBy = async (quick, lines) => {
    const RUN = /(\S+\/actions\/runs\/(\d+))/;
    const at = lines.findIndex(s => s.startsWith('Already tested: ') && RUN.test(s));
    let text = at >= 0 ? lines.slice(at, at + 2).join('\n') : '';
    if (!text) {
      const notes = await gh(`repos/${repo}/check-runs/${quick.id}/annotations`, { quiet: true }) || [];
      text = (notes.find(a => a.title === 'Already tested' && RUN.test(a.message)) || {}).message || '';
    }
    const m = RUN.exec(text);
    if (!m) return null;
    const why = text.replace(m[1], '').split('\n').map(s => s.trim()).find(s => s.includes(' had the same files')) || '';
    return { url: m[1], id: m[2], why };
  };
  // The quick checks run first. If they failed, the parts never started. If GitHub had tested the same files, the parts
  // skipped, and the run that tested them has the results. That run may have skipped too, so follow a few.
  for (let hops = 0; ; hops++) {
    const quick = jobs.find(j => j.name === QUICK);
    if (!quick) break;
    const { lines } = await logOf(quick);
    if (quick.conclusion === 'cancelled' || run.conclusion === 'cancelled') {
      console.log('The run was stopped. A newer push stops an older run.');
      process.exit(1);
    }
    if (quick.conclusion !== 'success') {
      console.log(`The quick checks failed, so the parts didn’t run. ${quick.html_url}`);
      const from = lines.findIndex(s => s.startsWith('✗ FAIL ')), to = lines.findIndex(s => /^\d+ passed, \d+ failed in /.test(s));
      for (const s of from < 0 ? errorTail(lines) : lines.slice(from, to < 0 ? undefined : to + 1)) console.log('    ' + s.slice(0, 300));
      process.exit(1);
    }
    // The parts skip only when GitHub had tested the same files.
    const parts = jobs.filter(j => PART.test(j.name));
    if (!parts.length || parts.some(j => j.conclusion !== 'skipped') || hops === 5) break;
    const tested = await testedBy(quick, lines);
    if (!tested) {
      console.log(`The parts skipped, since GitHub had tested these files. Its log couldn’t be read: ${quick.html_url}`);
      process.exit(1);
    }
    console.log(`Already tested: ${tested.url}` + (tested.why ? '\n' + tested.why : ''));
    run = await gh(`repos/${repo}/actions/runs/${tested.id}`);
    jobs = await jobsOf(run);
  }

  let passed = 0, failed = 0, broken = 0, shown = 0, more = 0, longest = 0;
  const times = {}, uses = {}, fails = [], failing = new Map();
  let some = '';   // (only some suites ran: the line that says which)
  for (const job of jobs.filter(j => PART.test(j.name))) {
    const k = (/\d+/.exec(job.name) || [job.name])[0];
    if (job.conclusion === 'skipped') { broken++; console.log(`Part ${k}: didn’t run.`); continue; }
    const took = job.started_at && job.completed_at ? new Date(job.completed_at) - new Date(job.started_at) : 0;
    longest = Math.max(longest, took);
    const log = await logOf(job), { lines, summary } = log;
    Object.assign(times, log.times);
    for (const s of lines) {
      if (s.startsWith('Suite uses: ')) try { const [t, file, list] = JSON.parse(s.slice(12)); uses[t] = { file, uses: list }; } catch (e) { /* cut off */ }
      else if (/^Only the \d+ suites that use /.test(s)) some = s;
    }
    let said = '';
    for (const f of log.fails) {
      if (shown >= MAX_FAILS) { more++; continue; }
      if (said !== f.suite) fails.push(`[part ${k}] ${f.suite}`), said = f.suite;
      fails.push(`[part ${k}] ✗ FAIL ${f.check}`); shown++;
      if (f.suite && !failing.has(f.suite)) failing.set(f.suite, k);
    }
    if (summary) {
      passed += summary.passed; failed += summary.failed;
      console.log(`Part ${k}: ${summary.passed} passed, ${summary.failed} failed in ${mins(took)}`);
      continue;
    }
    // Stopped before the end: show what came just before the step's error.
    broken++;
    console.log(`Part ${k}: stopped before the end (${job.conclusion || job.status}). ${job.html_url}`);
    const step = (job.steps || []).find(s => s.conclusion === 'failure');
    if (step) failing.set(`Stopped in “${step.name}”`, k);
    for (const s of errorTail(lines)) console.log('    ' + s.slice(0, 300));
  }
  if (some) console.log(some);
  if (fails.length) console.log('\n' + fails.join('\n'));
  if (more) console.log(`and ${more} more failures. See ${run.html_url}`);
  // A suite that failed in other runs too may be a flake. node tools/flakes.js has the details.
  if (failing.size) {
    const past = await history(repo, { days: 30, skip: run.id }).catch(() => null);
    if (past) {
      console.log('\nIn the last 30 days:');
      for (const [key, k] of failing) {
        const other = past.get(key) || [], n = other.length, runs = `${n} other run${n > 1 ? 's' : ''}`;
        const since = n && new Date(other[n - 1].date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'America/Chicago' });
        const said = key.startsWith('Stopped in') ? (n ? `${runs} stopped there since ${since}.` : 'no other run stopped there.') : (n ? `failed in ${runs} since ${since}.` : 'no other failures.');
        console.log(`[part ${k}] ${key}: ${said}`);
      }
    }
  }
  console.log(`\n${passed} passed, ${failed} failed.${longest ? ` The longest part took ${mins(longest)}.` : ''} ${run.html_url}`);
  if (run.conclusion === 'cancelled') console.log('The run was stopped. A newer push stops an older run.');

  // Only this run's times, so a suite renamed or removed leaves no old time behind.
  const whole = !broken && !some && Object.keys(times).length > 0;
  if (save) {
    if (some) console.log('Timings not saved. Only some suites ran. Use a run of them all, such as the one each morning.');
    else if (!whole) console.log('Timings not saved. Every part has to finish.');
    else if (run.event === 'workflow_dispatch') console.log('Timings not saved. A run started by hand can record words, which slows it. Use one from a push.');
    else {
      const all = Object.entries(times).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      fs.writeFileSync(TIMINGS, JSON.stringify(Object.fromEntries(all), null, 2) + '\n');
      // One suite to a line, so a change shows.
      const used = Object.keys(uses).sort((a, b) => a.localeCompare(b));
      if (used.length) fs.writeFileSync(USES, '{\n' + used.map(t => `  ${JSON.stringify(t)}: ${JSON.stringify(uses[t])}`).join(',\n') + '\n}\n');
      console.log(`Saved ${all.length} suites’ times to tests/timings.json, and what ${used.length} of them use to tests/uses.json. Commit both.`);
    }
  } else if (whole) {
    let old = {};
    try { old = JSON.parse(fs.readFileSync(TIMINGS, 'utf8')); } catch (e) {}
    const missing = Object.keys(times).filter(t => !(t in old)).length, gone = Object.keys(old).filter(t => !(t in times)).length;
    if (missing || gone) {
      console.log(['tests/timings.json is out of date.', missing && `${missing} ${missing === 1 ? 'suite has' : 'suites have'} no time.`,
        gone && `${gone} saved ${gone === 1 ? 'suite is' : 'suites are'} gone.`, 'Add --save-timings.'].filter(Boolean).join(' '));
    }
  }
  process.exit(failed || broken || !passed ? 1 : 0);
})();
