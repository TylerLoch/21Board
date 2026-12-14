// N3 and N4. frames.js: the rules from IT's list, scoped to 21Board's tabs; hosts as admins type them; the never list
// wins; no list, no tabs, or a Chrome that lacks a condition: no rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const R = require('../frames.js');

const KEYS = ['domains', 'excludedDomains', 'initiatorDomains', 'requestDomains', 'excludedRequestDomains', 'topDomains', 'excludedTopDomains',
  'resourceTypes', 'tabIds', 'excludedTabIds', 'responseHeaders', 'excludedResponseHeaders'];

test('hosts as admins type them', () => {
  assert.equal(R.normalizeHost('https://PBSKids.org/games?x=1'), 'pbskids.org');
  assert.equal(R.normalizeHost('  www.example.org:443 '), 'www.example.org');
  assert.equal(R.normalizeHost('example.org.'), 'example.org');
  assert.equal(R.normalizeHost('*.example.org'), 'example.org');
  assert.equal(R.normalizeHost('bücher.de'), 'xn--bcher-kva.de');
  assert.equal(R.normalizeHost('not a host'), '');
  assert.equal(R.normalizeHost(''), '');
});

test('rules from a list, scoped to the board\'s tabs, with the top page as a second fence', () => {
  const rules = R.rules({ sites: ['https://pbskids.org/', 'Scratch.MIT.edu', 'pbskids.org'], host: 'board.example.org', tabs: [7, 3], keys: KEYS });
  assert.equal(rules.length, 2);
  const [x, c] = rules;
  assert.deepEqual(x.action, { type: 'modifyHeaders', responseHeaders: [{ header: 'x-frame-options', operation: 'remove' }] });
  assert.deepEqual(x.condition.requestDomains, ['pbskids.org', 'scratch.mit.edu']);
  assert.deepEqual(x.condition.resourceTypes, ['sub_frame']);
  assert.deepEqual(x.condition.tabIds, [3, 7]);
  assert.deepEqual(x.condition.topDomains, ['board.example.org']);
  assert.deepEqual(x.condition.responseHeaders, [{ header: 'x-frame-options' }]);
  assert.deepEqual(c.action.responseHeaders, [{ header: 'content-security-policy', operation: 'remove' }]);
  assert.deepEqual(c.condition.responseHeaders, [{ header: 'content-security-policy', values: ['*frame-ancestors*'] }]);
  assert.deepEqual(c.condition.excludedResponseHeaders, [{ header: 'content-security-policy', values: ['*board.example.org*'] }]);
  for (const r of rules) {
    assert.ok(r.condition.excludedRequestDomains.includes('ccsd21.org'));
    assert.ok(r.condition.excludedRequestDomains.includes('board.example.org'));
    assert.ok(r.condition.excludedRequestDomains.includes('accounts.google.com'));
    assert.ok(r.condition.excludedRequestDomains.includes('drive.google.com'));
  }
});

test('the never list wins, and an empty list or no board tab gives no rules', () => {
  assert.deepEqual(R.sitesOf(['sketchapp.ccsd21.org', 'accounts.google.com', 'board.example.org', 'clever.com', 'pbskids.org'], 'board.example.org'), ['pbskids.org']);
  assert.deepEqual(R.rules({ sites: [], host: 'board.example.org', tabs: [1], keys: KEYS }), []);
  assert.deepEqual(R.rules({ sites: ['ccsd21.org'], host: 'board.example.org', tabs: [1], keys: KEYS }), []);
  assert.deepEqual(R.rules({ sites: ['pbskids.org'], host: 'board.example.org', tabs: [], keys: KEYS }), []);
  assert.deepEqual(R.rules({ sites: ['pbskids.org'], host: 'board.example.org', tabs: null, keys: KEYS }), []);
});

test('N4: no rules where Chrome lacks tabIds, topDomains, responseHeaders, or excludedResponseHeaders', () => {
  for (const k of ['tabIds', 'topDomains', 'responseHeaders', 'excludedResponseHeaders']) {
    assert.deepEqual(R.rules({ sites: ['pbskids.org'], host: 'b.org', tabs: [1], keys: KEYS.filter(x => x !== k) }), [], k);
    assert.equal(R.state({ sites: ['pbskids.org'], host: 'b.org', keys: KEYS.filter(x => x !== k) }).able, false, k);
  }
  // A Chrome that doesn't list its keys (141 to 144, and 140 and older): the rules are tried, always with topDomains.
  // Chrome 140 and older refuse it, and a refusal means off, in sw.js.
  const r = R.rules({ sites: ['pbskids.org'], host: 'b.org', tabs: [1], keys: null });
  assert.equal(r.length, 2);
  for (const x of r) assert.deepEqual(x.condition.topDomains, ['b.org']);
  assert.equal(R.state({ sites: ['pbskids.org'], host: 'b.org', keys: null }).able, true);
});

test('siteOf: the listed site that covers a frame, never the never list or the board', () => {
  const h = (url, sites = ['pbskids.org', 'google.com']) => R.siteOf({ url, sites, host: 'board.example.org' });
  assert.equal(h('https://pbskids.org/games'), 'pbskids.org');
  assert.equal(h('https://www.pbskids.org/'), 'pbskids.org');
  assert.equal(h('https://notpbskids.org/'), '');
  assert.equal(h('https://accounts.google.com/'), '');
  assert.equal(h('https://board.example.org/', ['board.example.org']), '');
  assert.equal(h('chrome-error://chromewebdata/'), '');
  assert.equal(h('not a url'), '');
  assert.equal(h('https://pbskids.org/', []), '');
});

test('state: what status and hello report', () => {
  assert.deepEqual(R.state({ sites: ['pbskids.org', 'ccsd21.org'], host: 'b.org', keys: KEYS }), { sites: 1, able: true });
  assert.deepEqual(R.state({ sites: [], host: 'b.org', keys: KEYS }), { sites: 0, able: true });
  assert.deepEqual(R.state({ sites: ['pbskids.org'], host: 'b.org', keys: ['tabIds'] }), { sites: 1, able: false });
});

test('Chrome 140 and older, by Chrome\'s version: no rules, and status says it needs 141, with or without a board', () => {
  const ua = v => `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${v} Safari/537.36`;
  assert.equal(R.chromeMajor(ua('140.0.0.0')), 140);
  assert.equal(R.chromeMajor(ua('141.0.7390.37')), 141);
  assert.equal(R.chromeMajor('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/153.0.0.0 Safari/537.36'), 153);
  assert.equal(R.chromeMajor(ua('141.0.0.0') + ' Edg/141.0.0.0'), 141);
  assert.equal(R.chromeMajor(''), null);
  assert.equal(R.chromeMajor(undefined), null);
  const at = (major, keys = null) => R.rules({ sites: ['pbskids.org'], host: 'b.org', tabs: [1], keys, major });
  assert.deepEqual(at(140), []);
  assert.deepEqual(at(120), []);
  assert.deepEqual(at(140, KEYS), []);
  assert.equal(at(141).length, 2);
  assert.equal(at(159, KEYS).length, 2);
  assert.equal(at(null).length, 2, 'a version it can\'t read: tried, as before');
  const able = (major, sites = ['pbskids.org'], keys = null) => R.state({ sites, host: 'b.org', keys, major }).able;
  assert.equal(able(140), false);
  assert.equal(able(140, []), false);
  assert.equal(able(141), true);
  assert.equal(able(159, ['pbskids.org'], KEYS), true);
  assert.equal(able(159, ['pbskids.org'], KEYS.filter(x => x !== 'topDomains')), false);
  assert.equal(able(null), true);
});
