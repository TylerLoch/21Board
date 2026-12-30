// The Helper's rules for websites, in Node:  node --test helper/test/rules.test.js
// tests/suites/helper.js tries the same rules in Chrome.
'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const Rules = require('../sites/rules.js'), ROOT = path.join(__dirname, '..', '..'), TOOL = path.join(ROOT, 'tools', 'helper.js');
const at = (origin, base, keep = '') => ({ origin, host: new URL(origin).hostname, base, keep });
const one = { boards: [at('https://board.example', '/')], test: false }, R = Rules.make(one);

test('a rule needs 21Board on top, 21Board asking, and a website off the never list. 21Board itself is https only', () => {
  const [xfo, csp, pay, safe] = R.built();
  for (const r of [xfo, csp]) {
    assert.deepEqual([r.condition.topDomains, r.condition.initiatorDomains, r.condition.resourceTypes], [['board.example'], ['board.example'], ['sub_frame']]);
    assert.deepEqual(r.condition.excludedRequestDomains, ['board.example'].concat(Rules.NEVER));
    assert.equal(r.action.responseHeaders.length, 1); assert.equal(r.action.responseHeaders[0].operation, 'remove');
  }
  assert.deepEqual([xfo, csp].map(r => r.action.responseHeaders[0].header), ['x-frame-options', 'content-security-policy']);
  assert.deepEqual(csp.condition.responseHeaders[0].values, ['*frame-ancestors*']);
  assert.equal(pay.action.type, 'allow'); assert.ok(pay.priority > xfo.priority && pay.priority > csp.priority);
  // 21Board's own name on http becomes https, over every other rule. A test build for an http address has no such rule.
  assert.deepEqual([safe.action.type, safe.condition.requestDomains, safe.condition.urlFilter, safe.condition.resourceTypes], ['upgradeScheme', ['board.example'], '|http://', ['main_frame', 'sub_frame']]);
  assert.ok(R.hold(5, ['a.example'], []).concat(R.added(R.readSettings({ on: false, neverSites: ['b.example'] }))).every(r => r.priority < safe.priority));
  assert.equal(Rules.make({ boards: [at('http://127.0.0.1:8000', '/')], test: true }).built().length, 3);
});

test('never helped: accounts, money, mail, the district, and 21Board. Never a sign-in page, Drive, or Docs', () => {
  // Written out again, so taking one off is a choice.
  assert.deepEqual(Rules.NEVER.slice().sort(), ['account.live.com', 'account.microsoft.com', 'admin.google.com', 'admin.microsoft.com', 'ccsd21.org', 'chrome.google.com', 'chromewebstore.google.com', 'gmail.com', 'mail.google.com', 'myaccount.google.com', 'myaccount.microsoft.com', 'myactivity.google.com', 'mysignins.microsoft.com', 'outlook.live.com', 'outlook.office.com', 'outlook.office365.com', 'passwords.google.com', 'pay.google.com', 'payments.google.com', 'takeout.google.com']);
  for (const u of ['https://myaccount.google.com/', 'https://mail.google.com/mail', 'https://www.gmail.com', 'https://pay.google.com', 'https://static.ccsd21.org/x', 'https://ccsd21.org', 'https://board.example/', 'https://x.board.example/', 'https://MAIL.google.com./', 'https://mail.google.com:8443/',
    'https://shop.example/checkout', 'https://shop.example/a/Checkout/b', 'https://shop.example/payment?x=1', 'http://shop.example/', 'about:blank', 'nonsense', null]) assert.ok(R.never(u), String(u));
  for (const u of Rules.SIGNIN.map(h => `https://${h}/`).concat('https://drive.google.com/', 'https://docs.google.com/', 'https://shop.example/checkouts', 'https://shop.example/payments', 'https://shop.example/?next=/checkout', 'https://notgmail.com/', 'https://ccsd21.org.example/')) assert.ok(!R.never(u), u);
  const re = new RegExp(R.built()[2].condition.regexFilter, 'i');   // (Chrome's own copy of the path rule)
  for (const u of ['https://a.example/checkout', 'https://a.example/x/y/payment/z', 'https://a.example/PAYMENT#1']) assert.ok(re.test(u) && R.never(u), u);
  for (const u of ['https://a.example/checkouts', 'https://a.example/?u=/checkout', 'https://a.example/#/payment', 'https://checkout.example/']) assert.ok(!re.test(u) && !R.never(u), u);
});

test('a pop-up gets a window only to sign in, by the host’s real name', () => {
  for (const u of ['https://accounts.google.com/o/oauth2/auth?x=1', 'https://login.microsoftonline.com/common', 'https://login.live.com/', 'https://appleid.apple.com/auth', 'https://clever.com/oauth', 'https://schools.clever.com/', 'https://launchpad.classlink.com/']) assert.ok(R.popup(u, 'https://kids.example/'), u);
  for (const u of ['https://kids.example/auth', 'https://accounts.google.com.kids.example/', 'https://kids.example/accounts.google.com', 'https://xclever.com/', 'http://accounts.google.com/', 'https://google.com/', 'about:blank', 'javascript:1', '']) assert.ok(!R.popup(u, 'https://kids.example/'), u);
  assert.ok(!R.popup('https://clever.com/app', 'https://clever.com/portal'), 'Clever’s own pages open in the window');
  assert.ok(!R.popup('https://clever.com/', 'https://kids.example/', ['clever.com']), 'and not one IT listed');
});

test('IT’s settings, read back from the rules they make', () => {
  assert.deepEqual(R.readSettings(undefined), { on: true, never: [] });
  assert.deepEqual(R.readSettings({ on: 'no', neverSites: 'example.org' }), { on: true, never: [] });
  const s = R.readSettings({ on: false, neverSites: ['https://A.example.org/x', '*.b.example.org', 'c.example.org:443', 'c.example.org', '', 7, 'two words', 'localhost', 'bücher.example'] });
  assert.deepEqual(s, { on: false, never: ['a.example.org', 'b.example.org', 'c.example.org', 'xn--bcher-kva.example'] });
  const rules = R.added(s), most = Math.max(...R.built().filter(r => r.action.type !== 'upgradeScheme').map(r => r.priority));
  assert.deepEqual(R.settingsIn(rules), s); assert.deepEqual(R.settingsIn([]), { on: true, never: [] }); assert.deepEqual(R.added({ on: true, never: [] }), []);
  assert.ok(rules.every(r => r.action.type === 'allow' && r.priority > most && r.condition.topDomains[0] === 'board.example'));
});

test('a page counts as 21Board, or as the Mini Browser, only at its own address', () => {
  const B = Rules.make({ boards: [at('https://board.example', '/21Board/')], test: false });
  for (const u of ['https://board.example/21Board/', 'https://board.example/21Board/index.html?kiosk=yes#x']) assert.ok(B.board(u), u);
  for (const u of ['https://board.example/', 'https://board.example/21Board/sdk/lab.html', 'https://board.example:8443/21Board/', 'http://board.example/21Board/', 'https://x.board.example/21Board/', 'https://board.example.evil.example/21Board/', undefined]) assert.ok(!B.board(u), String(u));
  assert.ok(B.widget('https://board.example/21Board/widgets/mini-browser/index.html'));
  for (const u of ['https://board.example/21Board/widgets/notes/index.html', 'https://board.example/widgets/mini-browser/index.html', 'https://evil.example/21Board/widgets/mini-browser/index.html']) assert.ok(!B.widget(u), u);
});

test('two addresses: each is 21Board at its own path, and neither is ever helped', () => {
  const T = Rules.make({ boards: [at('https://board.example', '/'), at('https://try.example', '/21Board/', 'try.example:')], test: false });
  for (const u of ['https://board.example/', 'https://try.example/21Board/', 'https://try.example/21Board/index.html']) assert.ok(T.board(u), u);
  for (const u of ['https://board.example/21Board/', 'https://try.example/', 'https://try.example/other/', 'https://other.example/21Board/']) assert.ok(!T.board(u), u);
  assert.ok(T.widget('https://try.example/21Board/widgets/mini-browser/index.html') && T.player('https://board.example/widgets/youtube-player/index.html') && !T.widget('https://try.example/widgets/mini-browser/index.html'));
  assert.ok(T.never('https://try.example/x') && T.never('https://a.board.example/') && !T.never('https://kids.example/'));
  assert.equal(T.ours('https://try.example').keep, 'try.example:'); assert.equal(T.ours('https://kids.example'), null);
  const both = ['board.example', 'try.example'], [xfo, csp, pay, safe] = T.built();
  for (const r of [xfo, csp]) assert.deepEqual([r.condition.topDomains, r.condition.initiatorDomains, r.condition.excludedRequestDomains.slice(0, 2)], [both, both, both]);
  assert.deepEqual([pay.condition.topDomains, safe.condition.requestDomains, T.added({ on: false, never: [] })[0].condition.topDomains], [both, both, both]);
});

test('tools/helper.js: it builds a copy for one 21Board, gives the ID its key makes, and finds a stale file and a key', () => {
  const run = (...a) => { try { return [0, execFileSync(process.execPath, [TOOL, ...a], { encoding: 'utf8', stdio: 'pipe' })]; } catch (e) { return [e.status, e.stderr]; } };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'b21helper-')), out = path.join(dir, 'x'), read = f => fs.readFileSync(path.join(out, f), 'utf8');
  try {
    const key = path.join(dir, 'k.pem'), pair = require('crypto').generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'der' } }); fs.writeFileSync(key, pair.privateKey);
    const id = require('crypto').createHash('sha256').update(pair.publicKey).digest('hex').slice(0, 32).replace(/./g, c => 'abcdefghijklmnop'[parseInt(c, 16)]);   // (how Chrome makes it)
    const [code, says] = run('--out', out, '--origin', 'https://board.example', '--base', '21Board', '--version', '1.2', '--key', key);
    assert.equal(code, 0); assert.ok(says.includes(id) && read('update.xml').includes(`appid='${id}'`), says); assert.ok(!fs.readdirSync(out).some(f => /\.pem$/.test(f)), 'and the key stays where it was');
    const m = JSON.parse(read('manifest.json'));
    assert.deepEqual([m.name, m.version, m.update_url, m.host_permissions], ['21Board Helper', '1.2', 'https://board.example/21Board/helper/update.xml', ['https://*/*', 'http://*.board.example/*']]);
    assert.deepEqual(m.permissions, ['declarativeNetRequestWithHostAccess', 'enterprise.deviceAttributes', 'scripting', 'storage', 'webNavigation']);
    assert.deepEqual(m.content_scripts.map(s => s.matches), [['https://board.example/21Board/widgets/mini-browser/*', 'https://board.example/21Board/widgets/youtube-player/*'], ['https://board.example/21Board/*']], 'no script runs in every website');
    assert.equal(m.content_scripts[1].all_frames, false, 'and Board in Chrome’s only on top');
    // Another address beside the first, and the copy for the Chrome Web Store: nothing in it that the store refuses.
    const shop = path.join(dir, 'shop'), had = f => fs.readFileSync(path.join(shop, f), 'utf8');
    assert.equal(run('--store', '--out', shop, '--origin', 'https://board.example', '--also', 'https://try.example/21Board/', '--version', '1.3')[0], 0);
    const s = JSON.parse(had('manifest.json'));
    assert.deepEqual([s.name, 'update_url' in s, 'key' in s, s.permissions], ['21Board Helper', false, false, ['declarativeNetRequestWithHostAccess', 'scripting', 'storage', 'webNavigation']]);
    assert.ok(s.description.length <= 132, 'the store takes 132 characters'); assert.deepEqual(Object.keys(s.icons), ['16', '32', '48', '128']);
    for (const [n, f] of Object.entries(s.icons)) { const png = fs.readFileSync(path.join(shop, f)); assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [+n, +n], f); }
    assert.deepEqual(s.host_permissions, ['https://*/*', 'http://*.board.example/*', 'http://*.try.example/*']);
    assert.deepEqual(s.content_scripts[1].matches, ['https://board.example/*', 'https://try.example/21Board/*']);
    const box = { self: {} }; require('vm').runInNewContext(had('origin.js'), box); assert.deepEqual(JSON.parse(JSON.stringify(box.self.B21.boards)), [at('https://board.example', '/'), at('https://try.example', '/21Board/', 'try.example:')]);
    assert.match(run('--store')[1], /need --out/); assert.match(run('--out', shop, '--origin', 'https://board.example', '--also', 'https://board.example/two/')[1], /host of its own/); assert.match(run('--out', shop, '--origin', 'https://board.example', '--also', 'http://try.example/')[1], /https/);
    assert.match(read('update.xml'), /21Board\/helper\/21board-helper\.crx' version='1\.2'/);
    assert.equal(run('--check', '--out', out)[0], 0);
    fs.appendFileSync(path.join(out, 'sites', 'rules.json'), ' '); assert.match(run('--check', '--out', out)[1], /rules\.json is stale/);
    fs.writeFileSync(path.join(out, 'sites', 'k.pem'), ''); assert.match(run('--check', '--out', out)[1], /k\.pem: a key/);
    assert.match(run('--out', out, '--origin', 'http://board.example')[1], /https/);
    const t = path.join(dir, 't'); assert.equal(run('--test', '--out', t, '--origin', 'http://board.example:81')[0], 0);
    const tm = JSON.parse(fs.readFileSync(path.join(t, 'manifest.json'), 'utf8')); assert.equal(tm.name, '21Board Helper (test build)'); assert.equal(tm.update_url, undefined);
    const u = path.join(dir, 'u'); assert.equal(run('--unpacked', '--out', u, '--origin', 'https://board.example')[0], 0);
    const um = JSON.parse(fs.readFileSync(path.join(u, 'manifest.json'), 'utf8')); assert.deepEqual([um.name, um.update_url, um.permissions.includes('enterprise.deviceAttributes'), typeof um.key], ['21Board Helper (unpacked)', undefined, false, 'string']);
    assert.match(run('--unpacked')[1], /need --out/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
