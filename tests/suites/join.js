// The join page (join/): a student types the board's code or opens its link, answers what the board has open, and stays
// in through drops, a dead link, a second tab, and a server restart. A stand-in answers as 21Cast's rooms do, and opens
// each sealed answer with the board's key, as docs/JOIN.md gives the recipe. No suite reaches a real server.
'use strict';
const { webcrypto } = require('crypto');
module.exports = T => {
  const { ok, eventually, BASE } = T;
  const subtle = webcrypto.subtle, enc = new TextEncoder();
  const b64u = b => Buffer.from(b).toString('base64url');
  const EC = { name: 'ECDH', namedCurve: 'P-256' };

  // A board's key pair, its fingerprint, and how it opens a slot: written from the recipe, not from join/room.js
  const boardKey = async () => {
    const pair = await subtle.generateKey(EC, false, ['deriveBits']);
    const pub = b64u(await subtle.exportKey('raw', pair.publicKey));
    const fp = b64u(Buffer.from(await subtle.digest('SHA-256', Buffer.from(pub, 'base64url'))).subarray(0, 16));
    return { pair, pub, fp };
  };
  const openSlot = async (board, code, memberId, activity, v, data) => {
    const m = JSON.parse(data);
    const other = await subtle.importKey('raw', Buffer.from(m.s, 'base64url'), EC, false, []);
    const z = await subtle.deriveBits({ name: 'ECDH', public: other }, board.pair.privateKey, 256);
    const hkdf = await subtle.importKey('raw', z, 'HKDF', false, ['deriveKey']);
    const key = await subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode(code), info: enc.encode(`21board-room/1|${board.pub}|${m.s}`) },
      hkdf, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const plain = await subtle.decrypt({ name: 'AES-GCM', iv: Buffer.from(m.iv, 'base64url'), additionalData: enc.encode(`${code}|${memberId}|${activity}|${v}`) },
      key, Buffer.from(m.box, 'base64url'));
    return JSON.parse(Buffer.from(plain).toString());
  };

  // The stand-in: one room on one code, with one member for the page under test
  const standIn = (code, board) => {
    const R = {
      code, memberId: 'm_AAAAAAAAAAAA', state: null, slots: {}, host: true, show: 'none', sockets: [], joins: 0, puts: [], beats: 0,
      silent: false, gone: false, answer: null,
      accept(ws) {
        R.sockets.push(ws);
        ws.onMessage(raw => {
          if (R.silent) return;
          const m = JSON.parse(raw);
          if (m.type === 'hb') { R.beats++; ws.send(JSON.stringify({ type: 'hb.ok' })); }
          if (m.type === 'room.join') {
            R.joins++;
            if (R.answer) return ws.send(JSON.stringify(R.answer));
            if (R.gone || m.code !== R.code) return ws.send(JSON.stringify({ type: 'error', errorType: 'general', message: `Code ${m.code} not found or expired.` }));
            R.live = ws;
            ws.send(JSON.stringify({ type: 'room.joined', memberId: R.memberId, show: R.show, locked: false, host: R.host, state: R.state,
              slots: Object.fromEntries(Object.entries(R.slots).map(([a, s]) => [a, s.v])) }));
          }
          if (m.type === 'slot.put') {
            R.puts.push(m);
            if (!R.slots[m.activity] || m.v > R.slots[m.activity].v) R.slots[m.activity] = { v: m.v, data: m.data };
            ws.send(JSON.stringify({ type: 'slot.ok', activity: m.activity, v: R.slots[m.activity].v }));
          }
        });
        ws.send(JSON.stringify({ type: 'config', codeLength: 4, codeChars: 'ACEHKMPRWY234679' }));
      },
      say(m) { if (R.live) R.live.send(JSON.stringify(m)); },
      put(data) { R.state = { v: (R.state ? R.state.v : 0) + 1, data: JSON.stringify(data) }; R.say({ type: 'state', v: R.state.v, data: R.state.data }); },
      drop() { for (const ws of R.sockets.splice(0)) ws.close({ code: 1006 }).catch(() => {}); R.live = null; },
      // What the board reads in a slot
      read: a => openSlot(board, code, R.memberId, a, R.slots[a].v, R.slots[a].data)
    };
    return R;
  };

  const question = (board, totals) => ({ key: board.pub, acts: [{ id: 'q1', kind: 'choice', q: 'Cats or dogs?', options: [{ t: 'Cats', e: '🐱' }, { t: 'Dogs', e: '🐶' }], totals }] });
  // A page on the join address, its sockets answered by the stand-in. rest: what follows join/ in the address.
  const open = async (browser, R, rest, opts = {}) => {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 390, height: 780 } }, opts));
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.routeWebSocket(/rooms\.test/, ws => R.accept(ws));
    const [path, hash = ''] = rest.split('#');
    await page.goto(`${BASE}join/index.html${path}${path.includes('?') ? '&' : '?'}server=ws://rooms.test/ws&beat=300${hash ? '#' + hash : ''}`);
    return { ctx, page, errors };
  };
  const look = p => p.evaluate(() => {
    const vis = e => !!e && !e.hidden && e.getBoundingClientRect().height > 0;
    return {
      status: document.getElementById('status').textContent,
      enter: vis(document.getElementById('enter')), me: vis(document.getElementById('me')),
      again: vis(document.getElementById('again')) ? document.getElementById('again').textContent : '',
      note: vis(document.getElementById('note')) ? document.getElementById('note').textContent : '',
      q: [...document.querySelectorAll('.act h2')].map(e => e.textContent),
      picks: [...document.querySelectorAll('.pick')].map(b => ({ t: b.querySelector('.t').textContent, n: (b.querySelector('.n') || {}).textContent || '', on: b.getAttribute('aria-pressed') === 'true', ok: !!b.querySelector('.ok'), off: b.disabled })),
      lang: document.documentElement.lang
    };
  });
  const shows = (p, check, ms) => eventually(async () => check(await look(p)), ms);

  return [
  ['Join page: the code, a question, a sealed answer, live totals, and who can see a name', async browser => {
    const board = await boardKey(), R = standIn('K7RA', board);
    const D = await open(browser, R, ''), p = D.page;
    // 1. With no code in its address, it asks for one.
    ok(await shows(p, x => x.enter && x.q.length === 0), 'with no code, the page asks for the code on the board');
    ok(await p.locator('#join').isDisabled(), 'Join waits for a code');
    await p.fill('#code', 'k7ra');
    await p.click('#join');
    ok(await shows(p, x => !x.enter && x.status === 'You’re in. Watch the board.'), 'a typed code joins, in any case, and says to watch the board');
    ok(R.joins === 1, 'it asked to join once');
    // 2. The board opens a question.
    R.put(question(board));
    ok(await shows(p, x => x.q[0] === 'Cats or dogs?' && x.picks.length === 2 && x.status === ''), 'the board’s question shows, with its two choices');
    // 3. A tap is sealed for the board, and ticks once the server has it.
    await p.locator('.pick').nth(1).click();
    ok(await shows(p, x => x.picks[1].on && x.picks[1].ok && !x.picks[0].on), 'the tapped choice is picked, and ticks once it’s saved');
    ok(R.puts.length === 1 && !/Dogs|"c"/.test(R.puts[0].data), 'one slot went out, and the server can’t read it');
    const first = await R.read('q1').catch(e => String(e));
    ok(first && first.c === 1, `the board opens it with its key (${JSON.stringify(first)})`);
    const moved = await openSlot(board, 'K7RA', 'm_BBBBBBBBBBBB', 'q1', R.slots.q1.v, R.slots.q1.data).then(() => 'opened', () => 'refused');
    ok(moved === 'refused', 'the same slot under another member doesn’t open');
    // 4. A change of mind replaces it.
    await p.locator('.pick').nth(0).click();
    ok(await shows(p, x => x.picks[0].on && x.picks[0].ok && !x.picks[1].on), 'a second tap moves the pick');
    ok(await eventually(async () => (await R.read('q1')).c === 0), 'the board reads the new choice');
    // 5. Totals move as the board publishes them.
    R.put(question(board, [12, 9]));
    ok(await shows(p, x => x.picks[0].n === '12' && x.picks[1].n === '9' && x.picks[0].on), 'the board’s totals show, and the pick stays');
    // 6. It says when the teacher can see names, and when the board is away.
    R.show = 'account'; R.say({ type: 'room.info', locked: false, show: 'account', host: true });
    ok(await shows(p, x => x.note === 'Your teacher can see your name.'), 'it says the teacher can see the student’s name');
    R.say({ type: 'room.info', locked: false, show: 'account', host: false });
    ok(await shows(p, x => x.status === 'Waiting for the board'), 'with no board, it says it’s waiting for the board');
    R.say({ type: 'room.info', locked: false, show: 'account', host: true });
    ok(await shows(p, x => x.status === ''), 'and stops saying so once the board is back');
    // 7. A closed question takes no more.
    R.say({ type: 'slot.ok', activity: 'q1', closed: true });
    ok(await shows(p, x => x.picks.every(b => b.off)), 'a closed question can’t be tapped');
    ok(D.errors.length === 0, 'no page errors: ' + D.errors.join(' | '));
    await D.ctx.close();
  }],

  ['Join page: drops, a dead link, a reload, a second tab, a restart, and a room that ends', async browser => {
    const board = await boardKey(), R = standIn('M2P4', board);
    R.put(question(board));
    const D = await open(browser, R, '?c=M2P4'), p = D.page;
    ok(await shows(p, x => x.q[0] === 'Cats or dogs?'), 'a code in the address joins with nothing typed');
    await p.locator('.pick').nth(1).click();
    ok(await shows(p, x => x.picks[1].ok), 'the answer is saved');
    // 1. The link drops. It comes back by itself, and sends nothing the server has.
    R.drop();
    ok(await shows(p, x => x.status === 'Reconnecting…'), 'a dropped link says Reconnecting…');
    ok(await shows(p, x => x.status === '' && x.picks[1].on && x.picks[1].ok) && R.joins === 2, 'it joins again by itself, with its pick');
    ok(R.puts.length === 1, 'it doesn’t send again what the server holds');
    // 2. The link dies without closing. The page notices by itself.
    const before = R.joins;
    R.silent = true;
    ok(await shows(p, x => x.status === 'Reconnecting…', 5000), 'a link that goes quiet is noticed without the browser’s help');
    R.silent = false;
    ok(await shows(p, x => x.status === '' && x.picks[1].ok, 12000) && R.joins > before, 'and the page comes back once the server answers');
    ok(await eventually(async () => R.beats > 0), 'it checks its link with a heartbeat');
    // 3. The server restarts: the room is back under a new member ID with nothing in it. The page sends its answer again.
    R.slots = {}; R.memberId = 'm_CCCCCCCCCCCC';
    R.drop();
    ok(await eventually(async () => R.slots.q1 && (await R.read('q1')).c === 1), 'after a restart, the page seals its answer again for its new ID');
    ok(await shows(p, x => x.picks[1].ok), 'and it ticks again');
    // 4. A reload keeps the pick.
    await p.reload();
    ok(await shows(p, x => x.picks.length === 2 && x.picks[1].on && x.picks[1].ok), 'a reload shows the same pick, saved');
    // 5. Its board is slow to come back after a restart: the page asks again, and gets in.
    R.gone = true; R.drop();
    ok(await shows(p, x => x.status === 'Reconnecting…'), 'a room that’s gone for a moment says Reconnecting…');
    R.gone = false;
    ok(await shows(p, x => x.status === '' && x.picks[1].on, 12000), 'and the page is back in once the room is');
    // 6. A newer tab takes the room. This one stands aside, and doesn’t fight for it.
    const joins = R.joins;
    R.say({ type: 'replaced' }); R.drop();
    ok(await shows(p, x => x.status === 'This is open in another tab.' && x.again === 'Use this tab' && x.q.length === 0), 'replaced, it says so and offers Use this tab');
    await p.waitForTimeout(900);
    ok(R.joins === joins, 'and it doesn’t reconnect by itself');
    await p.click('#again');
    ok(await shows(p, x => x.status === '' && x.picks[1].on), 'Use this tab joins again');
    // 7. The room ends.
    R.say({ type: 'room.closed', why: 'closed' });
    ok(await shows(p, x => x.status === 'This room ended.' && x.q.length === 0), 'a closed room says it ended');
    ok(D.errors.length === 0, 'no page errors: ' + D.errors.join(' | '));
    await D.ctx.close();
  }],

  ['Join page: a link that names the board, wrong codes, a typed name, and four languages', async browser => {
    const board = await boardKey(), other = await boardKey(), R = standIn('C3HW', board);
    // 1. A link carries the board’s fingerprint. A state from any other board is refused, and no answer goes out.
    R.put(question(other));
    let D = await open(browser, R, `?c=C3HW#k=${board.fp}`), p = D.page;
    ok(await shows(p, x => x.status === 'This isn’t your teacher’s board.' && x.q.length === 0 && x.again === ''), 'a board with another key is refused');
    ok(R.puts.length === 0, 'and nothing is sent to it');
    await D.ctx.close();
    R.state = null; R.put(question(board));
    D = await open(browser, R, `?c=C3HW#k=${board.fp}`); p = D.page;
    ok(await shows(p, x => x.q[0] === 'Cats or dogs?'), 'the teacher’s own board passes the check');
    await D.ctx.close();
    // 2. A wrong code goes back to asking, with a reason.
    D = await open(browser, R, '?c=ZZZZ'); p = D.page;
    ok(await shows(p, x => x.enter && x.status === 'That code didn’t work. Check the board and try again.'), 'a wrong code says so and asks again');
    await p.fill('#code', 'C3HW'); await p.click('#join');
    ok(await shows(p, x => x.q[0] === 'Cats or dogs?'), 'the right code then joins');
    await D.ctx.close();
    for (const [answer, words, again] of [
      [{ type: 'error', errorType: 'roomLocked', message: 'This room is locked.' }, 'This room is locked. Ask your teacher.', 'Try again'],
      [{ type: 'error', errorType: 'roomFull', message: 'This room is full.' }, 'This room is full. Ask your teacher.', 'Try again'],
      [{ type: 'error', errorType: 'removed', message: 'You were removed from this room.' }, 'Your teacher took you out of this room.', ''],
      [{ type: 'error', errorType: 'rateLimited', message: 'Too many tries. Wait a minute, then try again.' }, 'Too many tries. Wait a minute, then try again.', 'Try again']]) {
      R.answer = answer;
      D = await open(browser, R, '?c=C3HW'); p = D.page;
      ok(await shows(p, x => x.status === words && x.again === again && !x.enter), `${answer.errorType} says “${words}”`);
      await D.ctx.close();
    }
    R.answer = { type: 'error', errorType: 'otherApp', message: 'That code is for another app.' };
    D = await open(browser, R, '?c=C3HW'); p = D.page;
    ok(await shows(p, x => x.enter && x.status === 'That code is for something else. Check the board.'), 'a display’s code asks for the code again');
    await D.ctx.close();
    R.answer = null;
    // 3. A board that asks for names gets one first, sealed like any answer.
    R.put(Object.assign(question(board), { names: true }));
    D = await open(browser, R, '?c=C3HW'); p = D.page;
    ok(await shows(p, x => x.me && x.q.length === 0), 'a board that asks for names gets the name first');
    await p.fill('#name', '  Ada   L. ');
    await p.click('#me button');
    ok(await shows(p, x => !x.me && x.q[0] === 'Cats or dogs?'), 'then the question shows');
    const me = await R.read('me').catch(e => String(e));
    ok(me && me.name === 'Ada L.' && !/Ada/.test(R.slots.me.data), `the name reaches the board sealed (${JSON.stringify(me)})`);
    await D.ctx.close();
    // 4. Every language has every word, and the page follows the device.
    const words = await (async () => { const c = await browser.newContext(), q = await c.newPage(); await q.goto(BASE + 'join/index.html'); const x = await q.evaluate(() => self.JOIN_WORDS); await c.close(); return x; })();
    const thin = Object.entries(words).filter(([, x]) => !['en', 'es', 'ru', 'uk'].every(l => typeof x[l] === 'string' && x[l].trim()));
    ok(thin.length === 0, 'every word has English, Spanish, Russian, and Ukrainian: ' + thin.map(x => x[0]).join(', '));
    for (const l of ['es', 'ru', 'uk']) {
      D = await open(browser, R, '', { locale: l }); p = D.page;
      ok(await shows(p, x => x.lang === l) && await p.locator('#join').textContent() === words['code.join'][l], `a device in ${l} gets the page in ${l}`);
      await D.ctx.close();
    }
  }]
  ];
};
