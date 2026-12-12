// Suites with mistakes on purpose, for the Test runner suite in tests/suites/runner.js. It runs them with
// TEST_SUITES=tests/fixtures/runner and TEST_LIMIT=0.05, a limit of 3 seconds. Never in a real run.
'use strict';
module.exports = T => {
  const { ok } = T;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  return [
    ['Runner fixture: a check fails after its suite ends', async () => {
      setTimeout(() => { ok(false, 'a late failure'); ok(true, 'a late pass'); }, 300);
    }],
    ['Runner fixture: the suite after a late check', async () => {
      await wait(1500);
      ok(true, 'the next suite runs');
    }],
    ['Runner fixture: runs over, with calls left waiting', async browser => {
      const ctx = await browser.newContext(), p = await ctx.newPage();
      p.waitForEvent('dialog', { timeout: 0 });
      try { await p.evaluate(() => new Promise(() => {})); } catch (e) {}
      ok(false, 'a check after the suite was stopped');
    }],
    ['Runner fixture: the suite after one that ran over', async () => {
      ok(true, 'the next suite runs');
    }],
    ['Runner fixture: leaves a window open, with a call left waiting', async browser => {
      const ctx = await browser.newContext(), p = await ctx.newPage();
      p.waitForEvent('dialog', { timeout: 0 });
      ok(true, 'its window is left open');
    }],
    ['Crash fixture: closes its own window, with a call left waiting', async browser => {
      const ctx = await browser.newContext(), p = await ctx.newPage();
      p.waitForEvent('dialog', { timeout: 0 });
      await ctx.close();
      ok(true, 'its window is closed');
    }],
  ];
};
