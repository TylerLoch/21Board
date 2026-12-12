// The test tools themselves: tests/run.js and tools/test-halves.js, run on the suites in tests/fixtures/runner/, and
// tests/waits.js on the suites here.
'use strict';
module.exports = T => {
  const { ROOT, ok, path } = T;
  const { spawn, spawnSync } = require('child_process');
  // node <args> in the repo, on the fixtures' suites, with these settings and none of this run's own, such as PART.
  // Its output and exit code.
  const node = (args, env = {}) => new Promise(res => {
    const base = Object.assign({}, process.env, { TEST_SUITES: 'tests/fixtures/runner' });
    for (const k of ['PART', 'TEST_LIMIT', 'WORDS_RECORD', 'GITHUB_ACTIONS']) delete base[k];
    const p = spawn(process.execPath, args, { cwd: ROOT, env: Object.assign(base, env), timeout: 3 * 60e3 });
    let out = '', err = '';
    p.stdout.on('data', d => { out += d; });
    p.stderr.on('data', d => { err += d; });
    p.on('close', code => res({ code, out, err }));
  });
  const said = r => `exit ${r.code}: ${(r.out + r.err).trim().split('\n').slice(-8).join(' / ').slice(0, 800)}`;
  return [
  ['Test runner: late checks, a suite that runs over, calls left waiting, help, and TEST_LIMIT', async () => {
    // (never inside one of its own runs)
    if (process.env.TEST_SUITES) return ok(false, 'the Test runner suite ran on the fixtures');
    let r = await node(['tests/run.js', 'Runner fixture'], { TEST_LIMIT: '0.05' });
    ok(r.code === 1 && /^3 passed, 2 failed$/m.test(r.out), `the fixtures: 3 passed, and 2 failed, a late failure and a suite that ran over (${said(r)})`);
    ok(/✗ FAIL late, after “Runner fixture: a check fails after its suite ends” ended: a late failure$/m.test(r.out),
      `a check that fails after its suite ended still fails, and names its suite (${said(r)})`);
    ok(/✗ FAIL ran over 3 seconds$/m.test(r.out) && !/after the suite was stopped/.test(r.out),
      `a suite that runs over fails once, and its checks after that don't count (${said(r)})`);
    r = await node(['tests/run.js', 'Crash fixture'], { TEST_LIMIT: '0.05' });
    ok(r.code !== 0 && !/^\d+ passed, \d+ failed$/m.test(r.out) && /has been closed/.test(r.err),
      `a suite that closes its own window under a waiting call still stops the run (${said(r)})`);
    for (const a of ['-h', '--help']) {
      r = await node(['tests/run.js', a]);
      ok(r.code === 2 && r.out === '' && r.err.includes('node tests/run.js "<words>"'), `tests/run.js ${a} shows how to use it, runs nothing, and exits 2 (${said(r)})`);
    }
    r = await node(['tools/test-halves.js', '-h']);
    ok(r.code === 2 && r.err.includes('node tools/test-halves.js "<words>"') && !(r.out + r.err).includes('node tests/run.js "<words>"'),
      `tools/test-halves.js -h shows its own usage, and exits 2 (${said(r)})`);
    r = await node(['tests/run.js', 'Runner fixture: the suite after one that ran over'], { TEST_LIMIT: '10m' });
    ok(r.code === 2 && r.out === '' && r.err.includes('TEST_LIMIT is minutes'), `TEST_LIMIT=10m stops before any suite runs (${said(r)})`);
    r = await node(['tests/run.js', 'zzz no such suite']);
    ok(r.code === 2 && r.out === '' && !r.err.includes('The closest'), `words that share almost nothing with a title list no closest titles (${said(r)})`);
  }],
  ['Waits: the Node check of the tests’ long waits (tests/waits.js)', async () => {
    const r = spawnSync(process.execPath, [path.join(ROOT, 'tests', 'waits.js')], { encoding: 'utf8', timeout: 60e3 });
    const m = /(\d+) passed, (\d+) failed/.exec(r.stdout || '');
    for (const line of String(r.stdout || '').split('\n').filter(l => /^FAIL |^ {6}line /.test(l)).slice(0, 20)) console.log('   ' + line.trim());
    ok(r.status === 0 && m && +m[2] === 0 && +m[1] > 0, `tests/waits.js: ${m ? `${m[1]} passed, ${m[2]} failed` : 'no result'}${!m ? ': ' + String(r.stderr || '').split('\n').slice(0, 4).join(' ') : ''}`);
  }],
  ];
};
