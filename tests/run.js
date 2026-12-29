/*
 * 21Board automated browser tests (optional — the widget itself has no dependencies).
 *
 *   npm install --no-save playwright && npx playwright install chromium   (once)
 *   node tests/run.js           prints each suite's failures and a count. Add --verbose to see every check.
 *   node tests/run.js "<words>" only the suites whose title has those words. A whole title runs just that suite.
 *   node tools/test-halves.js   the same in two halves at once, in about 40 minutes
 *   node tools/ci-wait.js       waits for GitHub to run it on the pushed commit, in 15 parts at once
 *   WORDS_RECORD=1 node tests/run.js   also saves the board's words, per suite. See tests/recorder.js.
 *
 * A title's ’ matches a typed ', and “ ” match ". Words that match no title stop the run before the browser starts.
 * Each suite may run three times its time in tests/timings.json, and at least 10 minutes. Then it fails and stops, and
 * the next suite starts. TEST_LIMIT=<minutes> sets one limit for every suite, and TEST_LIMIT=0 turns it off. A check
 * that fails after its suite ended still fails. A stopped suite's late checks don't count.
 * CHANGED=<list> runs only the suites that use one of these, by tests/uses.json: a widget (widgets/dice), a page of the
 * docs, helper, or a file of suites, with commas between. A suite with no record there always runs. GitHub sets it from
 * tools/changed.js when a push changes only such files.
 * TEST_SUITES=<folder> runs the suites in another folder, such as tests/fixtures/runner/ for the Test runner suite.
 * ENGINE=webkit runs them in Safari's engine. Only tests/safari/ is written for it, and GitHub runs that each night.
 * Exits 1 if a check fails, and 2 for --help, an unknown option, words that match no title, or a TEST_LIMIT that isn't
 * minutes.
 *
 * The suites are in tests/suites/, one file per area. What they share is in tests/lib.js.
 *
 * Starts a static server for the repo, then drives Chromium through the
 * windowing system, storage, multi-tab sync, export/import, offline mode,
 * touch input and the widget SDK. Screenshots go to tests/output/.
 */
'use strict';
const { chromium, webkit } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const lib = require('./lib');
const recorder = require('./recorder');
const { ok, ROOT, TYPES, DEV_ROUTES, SITES, WX_HOSTS, VERBOSE, RUNNING, setBase, setSuite, counts } = lib;
const { norm } = require('./titles');

const USAGE = `node tests/run.js                 every suite
node tests/run.js "<words>"       only the suites whose title has those words
node tests/run.js --verbose       every check, not only the failures
PART=k/n node tests/run.js        the k-th of n parts`;
const ARGS = process.argv.slice(2);
const option = ARGS.find(a => (a.startsWith('--') && a !== '--verbose') || a === '-h');
if (option) { console.error((['--help', '-h'].includes(option) ? '' : `tests/run.js has no ${option}.\n`) + USAGE); process.exit(2); }
const only = ARGS.find(a => !a.startsWith('--'));
const LIMIT = process.env.TEST_LIMIT;
if (LIMIT && !(Number.isFinite(+LIMIT) && +LIMIT >= 0)) { console.error('TEST_LIMIT is minutes, such as 15. 0 turns it off.'); process.exit(2); }

// The suites: every file in tests/suites/, one per area, in alphabetical order, or in the TEST_SUITES folder.
const DIR = process.env.TEST_SUITES ? path.resolve(process.env.TEST_SUITES) : path.join(__dirname, 'suites');
const FILES = fs.readdirSync(DIR).filter(f => f.endsWith('.js')).sort();

// Each suite's seconds on GitHub, which node tools/ci-wait.js --save-timings writes.
let SAVED = {};
try { SAVED = JSON.parse(fs.readFileSync(path.join(__dirname, 'timings.json'), 'utf8')); } catch (e) {}
// What each suite uses, from the same place. changed: only the suites that use what a push changed.
let USES = {};
try { USES = JSON.parse(fs.readFileSync(path.join(__dirname, 'uses.json'), 'utf8')); } catch (e) {}
const CHANGED = process.env.CHANGED && !process.env.TEST_SUITES ? process.env.CHANGED.split(',') : null;
const needed = (t, file) => !CHANGED || !USES[t] || CHANGED.includes(file) || USES[t].uses.some(u => CHANGED.includes(u));
const savedOf = t => Number.isFinite(SAVED[t]) && SAVED[t] >= 0 ? SAVED[t] : null;   // (a suite can take 0 s)

// The suites in part k of n. Each part gets about the same share of the saved seconds. A suite with no time counts as
// the average. The longest suite goes first, each to the part with the least time so far. Within a part, suites run in
// file order.
function partOf(suites, k, n) {
  const known = suites.map(([t]) => savedOf(t)).filter(x => x !== null);
  const avg = known.length ? known.reduce((a, b) => a + b, 0) / known.length : 1;
  const secs = suites.map(([t]) => savedOf(t) ?? avg);
  const load = Array(n).fill(0), owner = [];
  for (const i of [...suites.keys()].sort((a, b) => secs[b] - secs[a] || a - b)) {
    const j = load.indexOf(Math.min(...load));
    load[j] += secs[i]; owner[i] = j;
  }
  return new Set([...suites.keys()].filter(i => owner[i] === k - 1));
}

// The suites the words pick: the one whose whole title they are, or else every one whose title has them.
function pick(suites, words) {
  const all = [...suites.keys()];
  if (words === undefined) return new Set(all);
  const q = norm(words), whole = all.filter(i => norm(suites[i][0]) === q);
  return new Set(whole.length ? whole : all.filter(i => norm(suites[i][0]).includes(q)));
}

// Up to three titles that share the most words with the ones typed, of three letters or more, and at least half of
// them. A word one letter off still counts.
function closest(titles, words) {
  const split = s => norm(s).match(/[\p{L}\p{N}]+/gu) || [];
  const near = (a, b) => {
    if (a === b) return true;
    if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (a[i] === b[i]) i++;
    const x = a.slice(i), y = b.slice(i);
    return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
  };
  const typed = [...new Set(split(words))].filter(w => w.length > 2);
  return titles.map(t => { const w = split(t); return [t, typed.filter(a => w.some(b => near(a, b))).length]; })
    .filter(([, n]) => n && n * 2 >= typed.length).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t]) => t);
}

// Waits for p, or ms at most.
const within = (p, ms) => { let t; return Promise.race([p, new Promise(r => { t = setTimeout(r, ms); })]).finally(() => clearTimeout(t)); };

// How long a suite may run: three times its saved time, and at least 10 minutes. A spawnSync can't be cut short, so
// each suite that runs a Node test that way gives it a timeout of its own. (A timer waits 24 days at most.)
const limitOf = t => Math.min(2 ** 31 - 1, LIMIT ? +LIMIT * 60e3 : Math.max(10 * 60e3, 3e3 * (savedOf(t) || 0)));
const OVER = Symbol('over');
const spell = ms => { const [n, unit] = ms >= 60e3 ? [Math.round(ms / 60e3), 'minute'] : [Math.round(ms / 1e3), 'second']; return `${n} ${unit}${n === 1 ? '' : 's'}`; };

// When a suite ends or is stopped, the windows it left open close, with this reason. A call it left waiting there fails
// with nothing to catch it, so that error is dropped. So is one from a stopped suite's later calls. Any other error
// still stops the run, as it would without this, such as one from a window a suite closed itself too soon.
const CLOSED = 'tests/run.js closed the windows a suite left open';
const closeAll = s => within(Promise.allSettled([...s.contexts].map(c => c.close({ reason: CLOSED }))), 30e3);
const closedError = e => !!e && (e.name === 'TargetClosedError' ||
  /Target page, context or browser has been closed|Page has been closed/.test(String(e.message)));
process.on('unhandledRejection', e => {
  const s = RUNNING.getStore();
  if (String(e && e.message).includes(CLOSED) || (closedError(e) && s && s.stopped)) return;
  throw e;
});

(async () => {
  // PART=k/n runs the k-th of n parts. tools/test-halves.js runs PART=1/2 and 2/2 at once, and GitHub runs 15 parts.
  const part = /^(\d+)\/(\d+)$/.exec(process.env.PART || '');
  if (process.env.PART && !(part && +part[1] >= 1 && +part[1] <= +part[2])) { console.error(`PART must be k/n, such as 1/2. It is ${process.env.PART}.`); process.exit(2); }
  const server = http.createServer(async (req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.startsWith('/__dev/') && DEV_ROUTES[p]) { res.writeHead(200, { 'Content-Type': 'text/html', 'Cache-Control': 'no-cache', 'Access-Control-Allow-Origin': '*' }); res.end(DEV_ROUTES[p](new URL(req.url, 'http://x').searchParams)); return; }
    const sm = /^\/__site\/([^/]+)(\/.*)$/.exec(p);   // a release under test: see deploy()
    if (sm) p = sm[2];
    if (p.endsWith('/')) p += 'index.html';
    if (sm) {
      const f = p.slice(1), site = SITES[sm[1]];
      if (!site) { res.writeHead(404); res.end('Not found'); return; }
      site.asked.push(f);
      if (site.fault[f] && await site.fault[f](res) === true) return;
      const body = SITES[sm[1]].files[f];   // (the release may have changed while a fault waited)
      if (body) { res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); res.end(body); return; }
    }
    const file = path.join(ROOT, p);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const BASE = `http://127.0.0.1:${server.address().port}/`;
  setBase(BASE);
  // Each file gives its suites once the board's address is known.
  // What a suite uses, for tests/uses.json: each widget it opens, and each file of the repository it reads itself. What
  // its file reads as it loads counts for every suite in it.
  const uses = {}, loads = {}; let loading = '';
  const use = (f, s = RUNNING.getStore()) => { if (s) (uses[s.title] = uses[s.title] || new Set()).add(f); else if (loading) (loads[loading] = loads[loading] || new Set()).add(f); };
  // (The suite is noted as its window opens: Playwright's events come from outside every suite.)
  const opens = (c, s = RUNNING.getStore()) => c.on('request', r => {
    const m = /^https?:\/\/[^/]+\/(?:__site\/[^/]+\/)?(widgets\/[\w-]+)\/(?:(modes\/[\w-]+)\.js)?/.exec(r.url());
    // (The board keeps a copy of every file for offline. That's no use of them.)
    if (m && (m[2] ? !r.serviceWorker() : r.isNavigationRequest())) use(m[2] ? m[1] + '/' + m[2] : m[1], s);
  });
  const reads = f => {
    if (typeof f !== 'string') return;
    const at = path.relative(ROOT, path.resolve(f)).split(path.sep).join('/'), m = /^(widgets\/[\w-]+)\/|^(helper)(?:\/|$)|^(docs\/.+|[A-Z]+(?:\.md)?)$/.exec(at);
    if (m) use(m[1] || m[2] || m[3]);
  };
  for (const k of ['readFileSync', 'readFile', 'cpSync', 'copyFileSync', 'readdirSync']) { const was = fs[k]; fs[k] = function (f, ...a) { reads(f); return was.call(fs, f, ...a); }; }
  const js = require.extensions['.js']; require.extensions['.js'] = (m, f) => { reads(f); return js(m, f); };
  const fileOf = new Map(), SUITES = FILES.flatMap(f => { loading = f; const all = require(path.join(DIR, f))(Object.assign({}, lib, { BASE })); loading = ''; for (const [t] of all) fileOf.set(t, 'tests/suites/' + f); return all; }).filter(([t]) => needed(t, fileOf.get(t)));
  if (CHANGED) console.log(`Only the ${SUITES.length} suites that use ${CHANGED.join(', ')}`);   // (tools/ci-wait.js reads this line)
  if (!SUITES.length) { console.log('\n0 passed, 0 failed'); process.exit(0); }
  const mine = part ? partOf(SUITES, +part[1], +part[2]) : new Set(SUITES.keys());
  // Words are checked against every suite, not only this part's, so each half of tools/test-halves.js agrees.
  const chosen = pick(SUITES, only);
  if (!chosen.size) {
    const near = closest(SUITES.map(([t]) => t), only);
    console.error(`No suite has “${only}” in its title.` + (near.length ? '\nThe closest:\n' + near.map(t => '  ' + t).join('\n') : ''));
    process.exit(2);
  }
  // Letters snap to whole pixels, as on GitHub's runner, so a cut that shows there shows here too.
  const browser = process.env.ENGINE === 'webkit' ? await webkit.launch() : await chromium.launch({ args: ['--font-render-hinting=full'] });
  // Each suite runs in a store of its own, lib.js's RUNNING, which keeps the contexts it opens. What it leaves open is
  // closed when it ends, which ends its pages' timers, videos, and sync rounds.
  const keep = async c => {
    const s = RUNNING.getStore();
    if (!s) return c;
    s.contexts.add(c);
    c.on('close', () => s.contexts.delete(c));
    if (s.done) await c.close({ reason: CLOSED }).catch(() => {});   // (a suite that has ended gets no new windows)
    return c;
  };
  // Headless Chromium can't answer a native Save dialog, so contexts use the download fallback by default.
  // The "Review fixes" suite stubs showSaveFilePicker itself to test that path.
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async opts => {
    const c = await newContext(opts);
    opens(c);
    await c.addInitScript(() => { window.showSaveFilePicker = undefined; });
    // After a pick, a window menu closes, as it did (keepMenu in a suite keeps it open).
    await c.addInitScript(lib.MENU_PICKS);
    // No suite reaches the weather sites. A Weather suite answers them with stubWeather, whose route runs first.
    await c.route(WX_HOSTS, r => r.abort('internetdisconnected').catch(() => {}));
    // No suite reaches 21Cast's matching service. A Live sync suite answers it with its stand-in, routed later (it wins).
    await c.routeWebSocket(/21cast\.ccsd21\.org/, ws => { lib.castHits.push(String(ws.url())); ws.close({ code: 4000 }).catch(() => {}); });
    await recorder.watch(c);
    return keep(c);
  };
  // A device with a profile of its own, and the installed app's real Chrome window, are watched too.
  const persistent = chromium.launchPersistentContext.bind(chromium);
  chromium.launchPersistentContext = async (...a) => { const c = await persistent(...a); opens(c); await recorder.watch(c); return keep(c); };
  const times = {}, skipped = [];
  for (const [i, [title, fn]] of SUITES.entries()) {
    if (!mine.has(i) || !chosen.has(i)) continue;
    console.log('\n' + title);
    setSuite(title);
    recorder.start(title);
    const t0 = Date.now(), c0 = counts(), limit = limitOf(title);
    // done: the suite has ended. stopped: it ran over. lib.js's ok() reads both for a late check.
    const store = { title, done: false, stopped: false, contexts: new Set() };
    const run = RUNNING.run(store, async () => fn(browser));
    let timer;
    const over = new Promise(r => { if (limit) timer = setTimeout(r, limit, OVER); });
    try {
      if (await Promise.race([run, over]) === OVER) {
        ok(false, `ran over ${spell(limit)}`);
        store.done = store.stopped = true;
        await closeAll(store);   // (its waiting calls fail)
        await within(run.catch(() => {}), 30e3);
      }
    } catch (err) { ok(false, 'suite crashed: ' + (err && err.stack || err)); }
    clearTimeout(timer);
    store.done = true;
    await closeAll(store);
    await recorder.end(title);
    times[title] = Math.round((Date.now() - t0) / 1000);
    const c = counts();
    if (c.skips > c0.skips) skipped.push(title);
    if (!VERBOSE) console.log(`  ${c.passes - c0.passes} passed${c.fails > c0.fails ? `, ${c.fails - c0.fails} failed` : ''}${c.skips > c0.skips ? `, ${c.skips - c0.skips} skipped` : ''}`);
  }
  recorder.finish();
  await browser.close();
  server.close();
  // On GitHub, each suite's seconds, for node tools/ci-wait.js --save-timings.
  if (process.env.GITHUB_ACTIONS) console.log('\nSuite times: ' + JSON.stringify(times));
  if (process.env.GITHUB_ACTIONS || process.env.SHOW_USES) for (const t of Object.keys(times)) console.log('Suite uses: ' + JSON.stringify([t, fileOf.get(t), [...new Set([...(uses[t] || []), ...(loads[path.basename(fileOf.get(t))] || [])])].sort()]));
  const { passes, fails, skips } = counts();
  // tools/ci-wait.js and tools/test-halves.js read these two lines.
  console.log(`\n${passes} passed, ${fails} failed`);
  if (skips) console.log(`${skips} skipped\n` + skipped.map(t => '  ' + t).join('\n'));
  // Exit once all of it is written: exiting sooner cuts off the end of a long log on GitHub.
  process.stdout.write('', () => process.exit(fails ? 1 : 0));
})();
