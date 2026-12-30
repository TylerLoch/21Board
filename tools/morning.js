#!/usr/bin/env node
/*
 * Tells the owner of the repository when the morning test failed. The last job of .github/workflows/tests.yml runs it
 * after the run of every suite each night (set for 9:20 PM Central, and often hours late).
 *
 *   node tools/morning.js            reads this run, on GitHub
 *   node tools/morning.js <run id>   shows what it would say about a run, and changes nothing
 *
 * After a failure it opens an issue, labeled "morning test" and assigned to the owner, so GitHub sends an email. The
 * issue names each suite and check that failed. While one is open, the next failure adds a comment to it. Once a morning
 * passes, it says so there and closes it. It needs the GitHub CLI, gh, signed in. No dependencies.
 */
'use strict';
const { spawnSync } = require('child_process');
const { readLog, jobLog, history } = require('./flakes.js');

const LABEL = 'morning test', MOST = 30;   // (failures named. The run has the rest.)
const repo = process.env.GITHUB_REPOSITORY || 'TylerLoch/21Board', dry = process.argv[2], id = dry || process.env.GITHUB_RUN_ID;

function gh(api, { method, body } = {}) {
  const r = spawnSync('gh', ['api', api].concat(method ? ['-X', method, '--input', '-'] : []), { encoding: 'utf8', input: body ? JSON.stringify(body) : undefined, maxBuffer: 256 << 20 });
  if (r.status !== 0) throw new Error(`gh api ${api}: ${(r.stderr || '').trim()}`);
  return JSON.parse(r.stdout || 'null');
}

// Names and checks can hold what GitHub reads as markup, or as someone's name.
const plain = s => s.replace(/[\\`*_{}[\]<>|~]/g, '\\$&').replace(/@/g, '@\u200b').slice(0, 300);

// jobs: [{ name, conclusion, log: readLog's, or null when it couldn't be read }]. How it went, and the words for the issue.
function report(jobs, url, past = new Map()) {
  const tests = jobs.filter(j => /^(Part \d+|Quick checks|Safari)$/.test(j.name)), bad = tests.filter(j => j.conclusion !== 'success');
  if (tests.length && !bad.length) return { ok: true };
  const fails = new Map(), stopped = [], dark = [];
  let passed = 0, failed = 0, n = 0;
  for (const j of tests) if (j.log && j.log.summary) { passed += j.log.summary.passed; failed += j.log.summary.failed; }
  for (const j of bad) {
    if (!j.log && j.conclusion === 'failure') { dark.push(j.name); continue; }
    if (!j.log || !j.log.fails.length) { stopped.push(j.name); continue; }
    for (const f of j.log.fails) { if (n++ >= MOST) continue; const t = f.suite || j.name; if (!fails.has(t)) fails.set(t, []); fails.get(t).push(f.check); }
  }
  const lines = [failed ? `${failed.toLocaleString('en-US')} of ${(passed + failed).toLocaleString('en-US')} checks failed this morning.` : dark.length ? 'The morning test failed.' : 'The morning test stopped before the end.', ''];
  for (const [t, checks] of fails) {
    const often = (past.get(t) || []).length;
    lines.push(`- **${plain(t)}**${often ? ` This one also failed ${often} ${often === 1 ? 'time' : 'times'} in the last 30 days.` : ''}`, ...checks.map(c => '  - ' + plain(c)));
  }
  if (n > MOST) lines.push(`- And ${n - MOST} more.`);
  if (stopped.length) lines.push(`- Stopped before the end: ${stopped.join(', ')}.`);
  if (dark.length) lines.push(`- Couldn’t read what failed: ${dark.join(', ')}.`);
  lines.push('', `[See the run](${url}). To fix it, ask Claude to look at the morning test.`);
  return { ok: false, text: lines.join('\n') };
}

async function main() {
  const run = gh(`repos/${repo}/actions/runs/${id}`), jobs = gh(`repos/${repo}/actions/runs/${id}/jobs?per_page=100`).jobs;
  for (const j of jobs) if (/^(Part \d+|Quick checks|Safari)$/.test(j.name)) { const log = await jobLog(repo, j.id); if (log !== null) j.log = readLog(log); else console.log(`Couldn’t read the log of ${j.name}.`); }
  const r = report(jobs, run.html_url, await history(repo, { days: 30, skip: run.id }).catch(() => new Map()));
  if (dry) { console.log(r.ok ? 'It passed.' : r.text); return; }
  const open = gh(`repos/${repo}/issues?state=open&labels=${encodeURIComponent(LABEL)}&per_page=1`)[0];
  if (r.ok) {
    if (!open) { console.log('It passed.'); return; }
    gh(`repos/${repo}/issues/${open.number}/comments`, { method: 'POST', body: { body: `Everything passed this morning. [See the run](${run.html_url}).` } });
    gh(`repos/${repo}/issues/${open.number}`, { method: 'PATCH', body: { state: 'closed', state_reason: 'completed' } });
    console.log(`Closed ${open.html_url}`);
  } else if (open) {
    gh(`repos/${repo}/issues/${open.number}/comments`, { method: 'POST', body: { body: r.text } });
    console.log(`Added to ${open.html_url}`);
  } else {
    const day = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'America/Chicago' });
    const made = gh(`repos/${repo}/issues`, { method: 'POST', body: { title: `The morning test failed on ${day}`, body: r.text, labels: [LABEL], assignees: [repo.split('/')[0]] } });
    console.log(`Opened ${made.html_url}`);
  }
}

module.exports = { report };
if (require.main === module) main().catch(e => { console.error(e.message); process.exit(1); });
