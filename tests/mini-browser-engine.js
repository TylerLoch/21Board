// Tests for the Mini Browser's engine (widgets/mini-browser/engine.js): which addresses it opens, its bookmarks, where a
// site's icon may be, and the view's math for Zoom and Crop. Run: node tests/mini-browser-engine.js
// (plain asserts, no dependencies, nothing on the Internet; prints passed / failed counts.)
'use strict';
const path = require('path');
let passed = 0, failed = 0;
const failures = [];
function test(name, fn) { try { fn(); passed++; } catch (e) { failed++; failures.push(name + '\n      ' + String(e && e.message || e)); } }
const eq = (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
const yes = (cond, what) => { if (!cond) throw new Error(what); };
const near = (a, b, what, by = 1e-6) => { if (!(Math.abs(a - b) <= by)) throw new Error(`${what}: got ${a}, want ${b}`); };

let E;
try { E = require(path.join(__dirname, '..', 'widgets', 'mini-browser', 'engine.js')); } catch (e) { console.log('✗ FAIL the engine doesn’t load: ' + e.message.split('\n')[0]); console.log('0 passed, 1 failed'); process.exit(1); }

// ---- Addresses. Rule 1: only https. Rule 2: never 21Board's own pages.
const SELF = ['boardapp.ccsd21.org'];
const open = (t, self = SELF) => E.address(t, self);
const url = t => open(t).url || null, why = t => open(t).why || null;

test('an https address opens as written', () => {
  eq(url('https://www.desmos.com/calculator'), 'https://www.desmos.com/calculator', 'plain');
  eq(url('  https://kids.nationalgeographic.com/animals?x=1#top \n'), 'https://kids.nationalgeographic.com/animals?x=1#top', 'spaces around, a query, and a hash');
  eq(url('HTTPS://EXAMPLE.org/A'), 'https://example.org/A', 'capitals');
});
test('a typed address with no scheme gets https', () => {
  eq(url('desmos.com'), 'https://desmos.com/', 'a bare site');
  eq(url('desmos.com/calculator'), 'https://desmos.com/calculator', 'with a path');
  eq(url('example.org:8443/a'), 'https://example.org:8443/a', 'with a port, which looks like a scheme');
  eq(url('//example.org/a'), 'https://example.org/a', 'with two slashes first');
  eq(url('www.example.org?q=a:b'), 'https://www.example.org/?q=a:b', 'with a colon in the query');
});
test('an http address is tried as https', () => {
  eq(url('http://example.org/a'), 'https://example.org/a', 'http');
  eq(url('HTTP://example.org:80/a'), 'https://example.org/a', 'http with its own port');
  eq(url('http:example.org'), 'https://example.org/', 'http with no slashes');
});
test('every other scheme opens nothing', () => {
  const bad = ['javascript:alert(1)', 'JaVaScRiPt:alert(1)', ' javascript:alert(1)', 'java\nscript:alert(1)', 'java\tscript:alert(1)', '\u0001javascript:alert(1)', 'javascript://example.org/%0aalert(1)',
    'data:text/html,<script>alert(1)</script>', 'data:text/html;base64,PHNjcmlwdD4=', 'blob:https://example.org/1', 'blob:https://boardapp.ccsd21.org/1', 'file:///etc/passwd', 'about:blank', 'about:srcdoc',
    'view-source:https://example.org', 'chrome://settings', 'chrome-extension://abc/page.html', 'filesystem:https://example.org/t/a', 'ftp://example.org/a', 'ws://example.org', 'wss://example.org', 'mailto:a@example.org', 'tel:5551234', 'intent://example.org'];
  for (const b of bad) eq([b, url(b), why(b)], [b, null, 'scheme'], 'refused');
});
test('21Board’s own pages open nothing, however they’re written', () => {
  const own = ['https://boardapp.ccsd21.org', 'https://boardapp.ccsd21.org/widgets/notes/index.html', 'boardapp.ccsd21.org', 'BOARDAPP.CCSD21.ORG', 'https://BoardApp.ccsd21.org/', 'http://boardapp.ccsd21.org/',
    'https://boardapp.ccsd21.org:443/', 'https://boardapp.ccsd21.org:8443/', 'https://boardapp.ccsd21.org./', 'https://boardapp.ccsd21.org../', 'https://x:y@boardapp.ccsd21.org/', 'https://boardapp%2Eccsd21.org/', 'https://ｂoardapp.ccsd21.org/', '//boardapp.ccsd21.org/a', 'https:\\\\boardapp.ccsd21.org\\a', 'https:boardapp.ccsd21.org'];
  for (const o of own) eq([o, url(o), why(o)], [o, null, 'own'], 'refused');
  eq(E.address('https://localhost:8080/a', ['localhost']).why, 'own', 'the host it runs on now');
  eq(E.address('https://example.org', ['', null]).url, 'https://example.org/', 'a board opened from a file has no host');
});
test('sites near 21Board’s name still open', () => {
  for (const o of ['https://ccsd21.org/', 'https://www.ccsd21.org/', 'https://static.ccsd21.org/21board/', 'https://boardapp.ccsd21.org.example.com/', 'https://example.org/?u=https://boardapp.ccsd21.org/']) eq(url(o), o, 'opens');
});
test('what isn’t an address opens nothing', () => {
  for (const b of ['solar system', 'moon', '...', 'https://', 'https:// /', 'https://exa mple.org', 'a..b']) eq([b, url(b), why(b)], [b, null, 'bad'], 'refused');
  for (const b of ['', '   ', null, undefined, 7, {}, ['https://example.org']]) eq([url(b), why(b)], [null, 'empty'], 'nothing there');
  eq(why('https://example.org/' + 'a'.repeat(3000)), 'bad', 'too long');
});
test('a name and password never stay in an address', () => eq(url('https://me:secret@example.org/a'), 'https://example.org/a', 'taken out'));
test('an address that opens reads the same the second time', () => { for (const t of ['desmos.com', 'http://example.org/a b', 'https://münchen.de/ü']) { const u = url(t); eq(url(u), u, t); } });

// ---- Bookmarks.
let n = 0; const id = () => 'b' + (++n);
const mk = (...urls) => urls.reduce((l, u) => E.addBookmark(l, { url: u }, SELF, id).list, []);
test('add: at the end, with a name from its site', () => {
  const r = E.addBookmark(mk('https://a.org/'), { url: 'www.desmos.com/calculator' }, SELF, id);
  eq([r.ok, r.at, r.list.length, r.list[1].url, r.list[1].name], [true, 1, 2, 'https://www.desmos.com/calculator', 'Desmos'], 'added');
  eq(E.addBookmark([], { url: 'https://phet.colorado.edu/', name: '  PhET   sims ' }, SELF, id).list[0].name, 'PhET sims', 'its own name, tidied');
});
test('add: the same link once, a refused one never, and 60 at most', () => {
  const l = mk('https://a.org/x');
  for (const u of ['https://a.org/x', 'http://a.org/x', 'a.org/x', 'https://a.org/x/', 'https://www.a.org/x']) { const r = E.addBookmark(l, { url: u }, SELF, id); eq([r.ok, r.why, r.at, r.list.length], [false, 'same', 0, 1], u); }
  yes(E.addBookmark(l, { url: 'https://a.org/x?p=2' }, SELF, id).ok, 'another page of the site is another bookmark');
  eq(E.addBookmark(l, { url: 'javascript:alert(1)' }, SELF, id).why, 'scheme', 'refused');
  eq(E.addBookmark(l, { url: 'boardapp.ccsd21.org' }, SELF, id).why, 'own', 'refused');
  const full = mk(...Array.from({ length: E.MAX_BOOKMARKS }, (_, i) => `https://s${i}.org/`));
  eq([full.length, E.addBookmark(full, { url: 'https://more.org' }, SELF, id).why], [60, 'full'], 'full');
});
test('edit, move, and remove', () => {
  const l = mk('https://a.org/', 'https://b.org/', 'https://c.org/'), ids = x => x.map(b => b.name).join('');
  eq(ids(E.moveBookmark(l, l[0].id, 2)), 'BCA', 'to the end'); eq(ids(E.moveBookmark(l, l[2].id, 0)), 'CAB', 'to the start');
  eq(ids(E.moveBookmark(l, l[1].id, 99)), 'ACB', 'past the end'); eq(ids(E.moveBookmark(l, 'none', 0)), 'ABC', 'one that isn’t there');
  eq(ids(E.removeBookmark(l, l[1].id)), 'AC', 'removed'); eq(ids(l), 'ABC', 'the list given is never changed');
  const e = E.editBookmark(l, l[1].id, { name: 'Bee', url: 'b.org/2', emoji: '🐝' }, SELF);
  eq([e.ok, e.list[1].name, e.list[1].url, e.list[1].emoji, e.list[1].id], [true, 'Bee', 'https://b.org/2', '🐝', l[1].id], 'edited');
  eq(E.editBookmark(l, l[1].id, { url: 'https://a.org/' }, SELF).why, 'same', 'another’s link');
  eq(E.editBookmark(l, l[1].id, { url: 'data:text/html,x' }, SELF).why, 'scheme', 'a refused link');
  yes(!('emoji' in E.editBookmark(e.list, l[1].id, { emoji: '' }, SELF).list[1]), 'its site’s icon again');
});
test('saved, synced, and imported bookmarks: a refused one stays, and opens nothing', () => {
  const l = E.readBookmarks([{ id: 'x1', url: 'javascript:parent.alert(1)', name: 'Bad' }, { id: 'x2', url: 'https://boardapp.ccsd21.org/', name: 'Own' }, { id: 'x3', url: 'https://a.org/', name: 'Good' }]);
  eq(l.map(b => b.name), ['Bad', 'Own', 'Good'], 'all kept');
  eq(l.map(b => E.address(b.url, SELF).url || null), [null, null, 'https://a.org/'], 'only the good one opens');
  eq(l.map(b => E.iconUrls(b.url, SELF).length > 0), [false, false, true], 'and only it fetches an icon');
});
test('damaged bookmarks are dropped or tidied', () => {
  eq(E.readBookmarks('x'), [], 'not a list'); eq(E.readBookmarks([null, 5, {}, { url: 5 }, { url: '' }, { name: 'x' }]), [], 'nothing usable');
  const l = E.readBookmarks([{ url: 'https://a.org/' }, { id: 'dup', url: 'https://b.org/', name: 7 }, { id: 'dup', url: 'https://c.org/' }, { id: '<b>', url: 'https://d.org/', name: 'x'.repeat(500), emoji: 'x'.repeat(99), junk: 1 }]);
  eq([l.length, new Set(l.map(b => b.id)).size, l.every(b => /^[A-Za-z0-9]{1,40}$/.test(b.id))], [4, 4, true], 'each has an id of its own');
  eq([l[1].name, l[3].name.length <= E.MAX_NAME, 'emoji' in l[3], 'junk' in l[3]], ['B', true, false, false], 'names and extras');
  eq(E.readBookmarks(Array.from({ length: 200 }, (_, i) => ({ url: `https://s${i}.org/` }))).length, 60, 'at most 60');
  eq(E.readBookmarks(l), l, 'reading twice changes nothing');
});
test('names and letters', () => {
  const name = u => E.nameOf(u);
  eq(['https://www.desmos.com/calculator', 'https://en.wikipedia.org/wiki/Moon', 'https://phet.colorado.edu/', 'https://toytheater.com', 'https://www.bbc.co.uk/news'].map(name), ['Desmos', 'Wikipedia', 'Phet', 'Toytheater', 'Bbc'], 'from the site');
  eq([E.letterOf({ name: 'élan' }), E.letterOf({ name: '  21 things' }), E.letterOf({ name: '“Quoted”' }), E.letterOf({ name: 'космос' }), E.letterOf({ name: '🌙' })], ['É', '2', 'Q', 'К', '•'], 'the letter shown with no icon');
});
test('a site’s icon comes only from the site', () => {
  const l = E.iconUrls('https://www.desmos.com/calculator?x=1', SELF);
  yes(l.length >= 2 && l.every(u => new URL(u).origin === 'https://www.desmos.com' && !new URL(u).search), JSON.stringify(l));
  eq(E.iconUrls('javascript:alert(1)', SELF), [], 'a refused address');
});
test('an icon is drawn no bigger than twice its size, and a blank one is skipped', () => eq([[180, 180], [57, 57], [32, 32], [16, 16], [1, 1], [0, 0], [180, 1], [NaN, 5]].map(([w, h]) => E.iconSize(w, h, 72)), [72, 72, 64, 32, 0, 0, 0, 0], 'sizes'));

// ---- The view. A view is the frame the site is laid out in (pw × ph), the window (w × h), the scale (s), and the page
// point at the window's top left (x, y).
const FITS = [{ how: 'window' }, { how: 'width', width: 1280 }, { how: 'both', width: 1024 }];
const sound = (v, what) => {
  for (const k of ['pw', 'ph', 'w', 'h', 's', 'x', 'y']) yes(Number.isFinite(v[k]), `${what}: ${k} is ${v[k]}`);
  yes(v.s >= 0.02 && v.s <= 60, `${what}: scale ${v.s}`);
  yes(v.x >= -1e-6 && v.y >= -1e-6 && v.x + v.w / v.s <= v.pw + 1e-6 && v.y + v.h / v.s <= v.ph + 1e-6, `${what}: the window shows past the page: ${JSON.stringify(v)}`);
};
const at = (v, px, py) => [v.x + px / v.s, v.y + py / v.s];   // the page point under a window point

test('the three ways to fit', () => {
  const f = (how, w, h, width) => { const v = E.fit({ w, h }, { how, width }); return [v.pw, v.ph, +v.s.toFixed(4)]; };
  eq(f('window', 1040, 640), [1040, 640, 1], 'fits the window'); eq(f('window', 500, 400), [500, 400, 1], 'and a small one');
  eq(f('width', 640, 400, 1280), [1280, 800, 0.5], 'a set width, smaller'); eq(f('width', 1920, 1080, 1280), [1280, 720, 1.5], 'and bigger');
  eq(f('both', 1400, 700, 1024), [1400, 700, 1], 'both: a wide window shows more'); eq(f('both', 512, 400, 1024), [1024, 800, 0.5], 'a narrow one shrinks the page');
});
test('junk settings and sizes still give a sound view', () => {
  for (const o of [undefined, null, {}, { how: 'x' }, { how: 'width' }, { how: 'width', width: -5 }, { how: 'both', width: NaN }, { how: 'width', width: 1e9 }]) for (const z of [{ w: 320, h: 200 }, { w: 1, h: 1 }, { w: 0, h: 0 }, { w: NaN, h: 5 }, {}]) sound(E.fit(z, o), JSON.stringify([o, z]));
});
test('a taller frame lets a drag go further down the page', () => { const v = E.fit({ w: 900, h: 600 }, { how: 'window', reach: 3 }); eq([v.pw, v.ph, v.s], [900, 1800, 1], 'three windows tall'); near(E.pan(v, 0, -5000).y, 1200, 'down to its end'); });
test('zoom keeps the point under the fingers', () => {
  for (const o of FITS) {
    let v = E.fit({ w: 900, h: 600 }, o);
    v = E.zoomTo(v, v.s * 2, 450, 300);
    const p = at(v, 500, 320); const u = E.zoomTo(v, v.s * 1.3, 500, 320), q = at(u, 500, 320);
    near(q[0], p[0], 'x'); near(q[1], p[1], 'y'); sound(u, 'zoomed');
  }
});
test('zoomed out past the whole page, the site gets more room, and nothing blank shows', () => {
  const v = E.fit({ w: 900, h: 600 }, { how: 'window' }), out = E.zoomTo(v, 0.5, 450, 300);
  eq([out.pw, out.ph, out.x, out.y], [1800, 1200, 0, 0], 'twice the room'); sound(out, 'out');
  const back = E.zoomTo(out, 1, 450, 300); eq([back.pw, back.ph], [900, 600], 'and its own size again');
});
test('the scale stops at its limits', () => { const v = E.fit({ w: 900, h: 600 }, {}); eq([E.zoomTo(v, 99, 0, 0).s, E.zoomTo(v, 0.001, 0, 0).s, E.zoomTo(v, NaN, 0, 0).s], [E.MAX_SCALE, E.MIN_SCALE, 1], 'limits'); });
test('+ and - go through the steps, and back', () => {
  let v = E.fit({ w: 900, h: 600 }, {}); const seen = [];
  for (let i = 0; i < 30; i++) { v = E.zoomStep(v, 1); seen.push(v.s); } eq(v.s, E.MAX_SCALE, 'the top');
  yes(seen.slice(0, 5).every((s, i) => i === 0 || s > seen[i - 1]), 'each step is bigger');
  for (let i = 0; i < 60; i++) v = E.zoomStep(v, -1); eq(v.s, E.MIN_SCALE, 'the bottom');
  near(E.zoomStep(Object.assign(E.fit({ w: 900, h: 600 }, {}), { s: 1.13, pw: 900, ph: 600 }), 1).s, 1.25, 'from between two steps, the next one up');
});
test('the slider: its ends, its middle, and there and back', () => {
  eq([E.sliderToScale(0), E.sliderToScale(1)], [E.MIN_SCALE, E.MAX_SCALE], 'ends');
  for (const s of [0.25, 0.5, 1, 1.5, 3, 5]) near(E.sliderToScale(E.scaleToSlider(s)), s, 'back to ' + s);
  let last = 0; for (let t = 0; t <= 1.0001; t += 0.05) { const s = E.sliderToScale(t); yes(s >= last, 'always up'); last = s; }
});
test('a drag moves the page with the finger, and stops at the edges', () => {
  let v = E.zoomTo(E.fit({ w: 900, h: 600 }, {}), 2, 450, 300); const p = at(v, 400, 300), u = E.pan(v, 60, -40), q = at(u, 460, 260);
  near(q[0], p[0], 'x'); near(q[1], p[1], 'y');
  const l = E.pan(v, 1e6, 1e6), r = E.pan(v, -1e6, -1e6); eq([l.x, l.y], [0, 0], 'top left'); near(r.x + r.w / r.s, r.pw, 'right'); near(r.y + r.h / r.s, r.ph, 'bottom');
});
test('a pinch: both fingers stay on what they touched', () => {
  const v = E.zoomTo(E.fit({ w: 900, h: 600 }, {}), 2, 450, 300);
  const a0 = [400, 280], b0 = [500, 320], mid = [470, 310], k = 1.4, a1 = [mid[0] - 50 * k, mid[1] - 20 * k], b1 = [mid[0] + 50 * k, mid[1] + 20 * k];
  const u = E.pinch(v, [a0, b0], [a1, b1]); near(u.s, 2.8, 'scale');
  for (const [f, t] of [[a0, a1], [b0, b1]]) { const p = at(v, ...f), q = at(u, ...t); near(q[0], p[0], 'x', 1e-6); near(q[1], p[1], 'y', 1e-6); }
  sound(E.pinch(v, [a0, a0], [a1, b1]), 'fingers on one spot');
});
test('in Zoom mode, a resize scales the page, as a picture', () => {
  const v = E.pan(E.zoomTo(E.fit({ w: 800, h: 600 }, {}), 2, 400, 300), -50, -30), u = E.scaleWith(v, { w: 1200, h: 900 });
  eq([u.pw, u.ph], [v.pw, v.ph], 'the site isn’t laid out again'); near(u.s, 3, 'scale'); near(u.x, v.x, 'x'); near(u.y, v.y, 'y'); near(u.w / u.s, v.w / v.s, 'the same width shows'); near(u.h / u.s, v.h / v.s, 'and height');
  const back = E.scaleWith(u, { w: 800, h: 600 }); near(back.s, v.s, 'and back'); near(back.x, v.x, 'x back');
  sound(E.scaleWith(v, { w: 1200, h: 400 }), 'another shape'); sound(E.scaleWith(v, { w: 300, h: 900 }), 'a tall one'); sound(E.scaleWith(v, { w: 6000, h: 4500 }), 'far past the limit');
});
test('Crop: the page stays still on the screen, whichever edge moves', () => {
  const v = E.startCrop(E.zoomTo(E.fit({ w: 900, h: 600 }, {}), 1.5, 450, 300));
  for (const [l, t, r, b] of [[80, 0, 0, 0], [0, 50, 0, 0], [0, 0, -120, 0], [0, 0, 0, -70], [30, 40, -50, -60], [-20, -10, 15, 5]]) {
    const u = E.crop(v, { l, t, r, b });   // how far each edge moved, right and down
    eq([u.w, u.h, u.s, u.pw, u.ph], [v.w - l + r, v.h - t + b, v.s, v.pw, v.ph], 'the window’s size, and nothing else');
    const p = at(v, 300, 300), q = at(u, 300 - l, 300 - t); near(q[0], p[0], 'x'); near(q[1], p[1], 'y'); sound(u, 'cropped');
  }
});
test('Crop: an edge stops where the page ends', () => {
  const v = E.startCrop(E.zoomTo(E.fit({ w: 900, h: 600 }, {}), 1.5, 450, 300)), m = E.cropRoom(v);
  const u = E.crop(v, { l: -1e5, t: -1e5, r: 1e5, b: 1e5 }); eq([u.x, u.y], [0, 0], 'the top left'); near(u.w / u.s, v.pw, 'the whole width'); near(u.h / u.s, v.ph, 'the whole height');
  near(u.w - v.w, m.l + m.r, 'as cropRoom says'); near(u.h - v.h, m.t + m.b, 'and down');
  const s = E.crop(v, { l: 1e5, t: 0, r: 0, b: 1e5 }); yes(s.w >= E.MIN_SEE && s.h > 0, 'never cropped to nothing'); sound(s, 'tiny');
});
test('Crop after zooming out keeps the room the site had', () => { const out = E.zoomTo(E.fit({ w: 900, h: 600 }, {}), 0.5, 0, 0), u = E.crop(E.startCrop(out), { l: 100, t: 100, r: -100, b: -100 }); eq([u.pw, u.ph], [out.pw, out.ph], 'the same layout'); });
test('Crop: a new window size keeps the scale and the top left', () => { const v = E.startCrop(E.pan(E.zoomTo(E.fit({ w: 900, h: 600 }, {}), 2, 0, 0), -100, -50)), u = E.cropTo(v, { w: 700, h: 500 }); sound(u, 'smaller'); eq([u.s, u.x, u.y, u.w, u.h], [2, 50, 25, 700, 500], 'the same place'); });
test('after a crop, the cropped part grows with the window', () => {
  const c = E.crop(E.startCrop(E.fit({ w: 900, h: 600 }, {})), { l: 200, t: 100, r: -300, b: -200 }), shape = E.shape(c); near(shape, 400 / 300, 'the crop’s shape, which the window keeps');
  const u = E.scaleWith(c, { w: 800, h: 600 }); near(u.s, 2, 'twice as big'); eq([u.x, u.y], [c.x, c.y], 'the same part'); near(u.w / u.s, 400, 'its width'); near(u.h / u.s, 300, 'its height');
});
test('a saved view comes back the same, on a window of any size', () => {
  const c = E.crop(E.startCrop(E.zoomTo(E.fit({ w: 900, h: 600 }, {}), 1.5, 450, 300)), { l: 200, t: 100, r: -100, b: -200 }), saved = JSON.parse(JSON.stringify(E.saveView(c)));
  const same = E.readView(saved, { w: c.w, h: c.h }), big = E.readView(saved, { w: c.w * 2, h: c.h * 2 });
  near(same.s, c.s, 'scale', 1e-3); near(same.x, c.x, 'x', 0.01); near(big.s, c.s * 2, 'twice', 1e-3); near(big.x, c.x, 'x', 0.01); near(big.w / big.s, c.w / c.s, 'the same part', 0.05); sound(big, 'big');
  for (const j of [null, 5, {}, { pw: 1 }, { pw: 900, ph: 600, x: -5, y: 0, w: 1e9, h: 5 }, { pw: 'a', ph: 600, x: 0, y: 0, w: 100, h: 100 }, { pw: 900, ph: 600, x: 0, y: 0, w: 0, h: 0 }]) { const v = E.readView(j, { w: 500, h: 400 }); if (v) sound(v, JSON.stringify(j)); }
  eq(E.readView({}, { w: 500, h: 400 }), null, 'nothing saved: null');
});
test('a crop fills any window: its shape is kept, in the middle, and nothing else shows', () => {
  const v = E.crop(E.startCrop(E.fit({ w: 1040, h: 644 }, { how: 'both', width: 1024 })), { l: 300, t: 100, r: -440, b: -394 });   // 300 × 150
  eq([v.w, v.h, v.x, v.y], [300, 150, 300, 100], 'the crop');
  const same = E.place(v, { w: 600, h: 301 }, true); eq([same.box, same.view.w, same.view.h], [{ x: 0, y: 0, w: 600, h: 301 }, 600, 301], 'a pixel off its shape fills the window');
  const wide = E.place(v, { w: 1400, h: 600 }, true); near(wide.box.x, 100, 'in the middle'); eq([wide.box.w, wide.box.h, wide.view.x, wide.view.y], [1200, 600, 300, 100], 'as tall as the window, at the same place');
  const tiny = E.crop(E.startCrop(E.fit({ w: 1040, h: 644 }, {})), { l: 500, t: 300, r: -500, b: -304 }), big = E.place(tiny, { w: 1600, h: 1600 }, true);   // 40 × 40
  near(big.view.w / big.view.s, 40, 'a tiny crop still shows just itself on a full board');
});
test('a zoomed page fills a window of another shape', () => {
  const v = E.zoomTo(E.fit({ w: 1040, h: 644 }, { how: 'both', width: 1024 }), 2, 0, 0), p = E.place(v, { w: 1300, h: 644 });
  eq([p.box, p.view.w, p.view.h, p.view.s], [{ x: 0, y: 0, w: 1300, h: 644 }, 1300, 644, 2], 'as big as before, with more at the side');
});
test('+ and − past the last step do nothing', () => { const v = Object.assign({}, E.fit({ w: 900, h: 600 }, {}), { s: 9 }); eq(E.zoomStep(v, 1, 0, 0), v, '+ never makes it smaller'); });
test('how the frame is drawn', () => { const v = E.pan(E.zoomTo(E.fit({ w: 900, h: 600 }, {}), 2, 0, 0), -100, -50); eq(E.css(v), { width: '900px', height: '600px', transform: 'translate(-100px, -50px) scale(2)' }, 'css'); eq(E.css(E.fit({ w: 900, h: 600 }, {})).transform, 'none', 'no transform at 100%, so text stays sharp'); });
// ---- What it knows about websites (sites.js).
const S = require(path.join(__dirname, '..', 'widgets', 'mini-browser', 'sites.js')), L = require(path.join(__dirname, '..', 'widgets', 'youtube-player', 'video-links.js'));
test('a site that refuses is named, and the parts that open aren’t', () => {
  eq(['https://pbskids.org/games', 'https://www.ixl.com/', 'https://science.nasa.gov/', 'https://phet.colorado.edu/', 'https://www.google.com/search?q=a', 'https://classroom.google.com/'].map(S.refuses), ['PBS Kids', 'IXL', 'NASA', 'PhET', 'Google', 'Google Classroom'], 'refuse');
  for (const o of ['https://www.desmos.com/calculator', 'https://phet.colorado.edu/sims/html/build-an-atom/latest/build-an-atom_all.html', 'https://code.org/', 'https://docs.google.com/document/d/x', 'https://notpbskids.org/', 'https://pbskids.org.example.com/', 'https://ixl.com.example.com/', 'https://www.youtube.com/embed/aqz-KE-bpKQ', 'junk'])
    eq([o, S.refuses(o)], [o, ''], 'opens');
});
test('names: the site’s own, or a Wikipedia article’s title', () => {
  eq(['https://www.desmos.com/calculator', 'https://en.wikipedia.org/wiki/Solar_System', 'https://es.wikipedia.org/wiki/Sistema_solar', 'https://pbskids.org/', 'https://example.org/', 'https://en.wikipedia.org/wiki/%E0%A4%A'].map(S.nameOf), ['Desmos', 'Solar System', 'Sistema solar', 'PBS Kids', '', ''], 'names');
});
test('a link with an address made for windows opens that one, and never a site that refuses', () => {
  const w = u => S.windowed(u, L), id = 'a'.repeat(33);
  const pairs = { 'https://www.youtube.com/watch?v=aqz-KE-bpKQ&t=90s': 'https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ?rel=0&playsinline=1&start=90', 'https://youtu.be/aqz-KE-bpKQ': 'https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ?rel=0&playsinline=1',
    'https://vimeo.com/76979871': 'https://player.vimeo.com/video/76979871?dnt=1', ['https://drive.google.com/file/d/' + id + '/view']: `https://drive.google.com/file/d/${id}/preview`, ['https://docs.google.com/document/d/' + id + '/edit']: `https://drive.google.com/file/d/${id}/preview`,
    ['https://docs.google.com/presentation/d/' + id + '/edit']: `https://docs.google.com/presentation/d/${id}/embed`, 'https://scratch.mit.edu/projects/10128407/': 'https://scratch.mit.edu/projects/10128407/embed',
    'https://www.google.com/maps/place/Wheeling,+IL/@42.13,-87.92,12z/data=!3m1': 'https://www.google.com/maps?q=Wheeling%2C+IL&ll=42.13%2C-87.92&z=12&output=embed' };
  for (const [u, want] of Object.entries(pairs)) { eq(w(u), want, u); eq(S.refuses(w(u)), '', 'opens'); eq(E.address(w(u), SELF).url, w(u), 'an address the rules allow'); eq(w(w(u)), w(u), 'and stays the same'); }
  for (const u of ['https://www.desmos.com/calculator', 'https://www.youtube.com/@pbskids', 'https://example.org/maps/@1,2', 'https://scratch.mit.edu/']) eq(w(u), u, 'its own');
});
test('a PDF is told by its address', () => eq(['https://example.org/a.PDF?x=1', 'https://example.org/pdf', 'https://example.org/?f=a.pdf'].map(S.isPdf), [true, false, false], 'PDFs'));
test('10,000 random gestures never lose the page', () => {
  let r = 20261224; const rnd = (a, b) => { r = (r * 1103515245 + 12345) % 2147483648; return a + (b - a) * (r / 2147483648); };
  for (let k = 0; k < 100; k++) {
    let v = E.fit({ w: rnd(160, 2600), h: rnd(120, 1600) }, FITS[k % 3]), log = [];
    for (let i = 0; i < 100; i++) {
      const g = Math.floor(rnd(0, 7)), P = () => [rnd(-50, v.w + 50), rnd(-50, v.h + 50)];
      if (g === 0) v = E.zoomTo(v, rnd(0.05, 8), ...P()); else if (g === 1) v = E.pan(v, rnd(-900, 900), rnd(-900, 900)); else if (g === 2) v = E.pinch(v, [P(), P()], [P(), P()]);
      else if (g === 3) v = E.scaleWith(v, { w: rnd(100, 3000), h: rnd(80, 2000) }); else if (g === 4) v = E.crop(E.startCrop(v), { l: rnd(-300, 300), t: rnd(-300, 300), r: rnd(-300, 300), b: rnd(-300, 300) });
      else if (g === 5) v = E.zoomStep(v, rnd(-1, 1) > 0 ? 1 : -1); else v = E.readView(E.saveView(v), { w: v.w, h: v.h }) || v;
      log.push(g); sound(v, `run ${k}, gestures ${log.slice(-6)}`);
    }
  }
});

for (const f of failures) console.log('✗ FAIL ' + f);
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
