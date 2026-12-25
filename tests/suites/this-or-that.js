// This or That: a two-choice class vote. Taps, hidden votes and the reveal, Pause, the hold, Edit on the cards, Ideas,
// Undo, a locked board, every size in every language, and what it saves.
'use strict';
module.exports = T => {
  const { ok, freeBoard, lockBoard, unlockBoard, eventually, boardUp, ZC, setLanguage, wordsOf, leftovers, saveData, BASE,
    syncDev, linkFolder, deliver, exchange, winList, copiesOf, ikOf } = T;
  const K = 'this-or-that:1';
  const tf = (p, k = K) => p.frameLocator(`.win[data-ikey="${k}"] iframe`);
  // Zones' helpers, for this window.
  const saved = (p, k = K) => ZC.saved(p, k), conf = (p, k = K) => ZC.conf(p, k), menuOf = (p, k = K) => ZC.menuOf(p, k);
  const choose = (p, label, k = K) => ZC.choose(p, label, k), connected = (p, k = K, ms) => ZC.connected(p, k, ms);

  // The board's own steps (a window opens, connects, or starts again in a language): not checks, but the suite stops
  // if one doesn't happen.
  const must = async (step, what) => { if (!(await step)) throw new Error(what + ' did not happen'); };
  // A board with one This or That window, its content size w × h (opts: more for the browser, such as touch).
  const board = async (browser, w = 540, h = 360, opts = {}) => {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 1366, height: 768 } }, opts));
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    const k = await page.evaluate(() => window.__board21.openWidget('this-or-that'));
    await must(k === K && connected(page, K), `This or That opening as ${K}`);
    await sizeTo(page, K, w, h);
    return { ctx, page, errors };
  };
  const sizeTo = async (p, k, w, h) => {
    await p.evaluate(([k, w, h]) => { const b = window.__board21; b.setMaximized(k, false); b.setRect(k, { x: 40, y: 40, w, h: h + 40 }); b.focusWin(k); }, [k, w, h]);
    await p.waitForTimeout(700);
  };
  const fillBoard = async (p, k = K) => { await p.evaluate(k => window.__board21.setMaximized(k, true), k); await p.waitForTimeout(800); };
  // What the window shows: its view, the question, each card's word, emoji, count and share, and the rest of the face.
  const look = async (p, k = K) => {
    const x = await tf(p, k).locator('html').evaluate(() => {
      const vis = e => { if (!e) return false; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
      const on = id => { const v = document.getElementById(id); return !!v && v.classList.contains('on'); };
      const cards = [...document.querySelectorAll('#face .card')], q = document.getElementById('q');
      const ed = [...document.querySelectorAll('#edit .card')];
      return {
        view: ['face', 'edit', 'ideas'].find(on) || '',
        q: vis(q) ? q.textContent : '',
        names: cards.map(c => c.querySelector('.name').textContent),
        faces: cards.map(c => c.querySelector('.face').textContent),
        counts: cards.map(c => vis(c.querySelector('.count')) ? c.querySelector('.n').textContent : ''),
        pct: cards.map(c => vis(c.querySelector('.pct')) ? c.querySelector('.pct').textContent : ''),
        bar: vis(document.querySelector('#face .bar')),
        pill: vis(document.getElementById('paused')),
        faded: cards.map(c => +getComputedStyle(c.querySelector('.tap')).opacity < 0.9),
        checks: document.querySelectorAll('#face .check').length,
        ring: vis(document.querySelector('#face .ring')),
        emoji: cards.map(c => Math.round(parseFloat(getComputedStyle(c.querySelector('.face')).fontSize))),
        labels: cards.map(c => c.querySelector('.tap').getAttribute('aria-label')),
        qin: (document.getElementById('qin') || {}).value,
        words: ed.map(c => c.querySelector('.word').value),
        emo: ed.map(c => c.querySelector('.emo .e').textContent),
        nums: ed.map(c => c.querySelector('.num').value),
        closed: ed.map(c => c.querySelector('.numbox').classList.contains('closed')),
        focus: document.activeElement ? (document.activeElement.id || document.activeElement.className) : '',
        pair: document.documentElement.dataset.pair,
        w: innerWidth, h: innerHeight
      };
    });
    x.title = await p.evaluate(k => { const w = window.__board21.state.wins.get(k); return w ? w.subtitle : null; }, k);
    return x;
  };
  const tap = async (p, side, k = K) => { await tf(p, k).locator(`#face .card[data-side="${side}"] .tap`).click(); await p.waitForTimeout(450); };
  // (Edit… is in the menu only on the face, once the widget has said so: after Done or a restart, wait for it. If it
  // still can't be chosen, say what the window and the menu showed. Already in Edit: nothing to do.)
  const openEdit = async (p, k = K) => {
    if ((await look(p, k)).view === 'edit') return;
    await eventually(async () => /(^|\| )Edit…( \||$)/.test(await menuOf(p, k)));
    try { await choose(p, 'Edit…', k); } catch (e) {
      const open = await p.evaluate(() => { const m = document.getElementById('menu'); return m ? `${getComputedStyle(m).display}: ${m.textContent.replace(/\s+/g, ' ').slice(0, 160)}` : 'none'; });
      throw new Error(`Edit… couldn't be chosen (view ${(await look(p, k)).view}; menu items ${await menuOf(p, k)}; #menu ${open}): ${String(e.message).split('\n')[0]}`);
    }
    await eventually(async () => (await look(p, k)).view === 'edit'); await p.waitForTimeout(300);
  };
  // Done, until the face shows. (Done takes no press in the first moment after the view changes, a double touch's second
  // touch: a press then, as after Escape in Ideas, is pressed again.) True once the face shows.
  const done = async (p, k = K) => {
    const shut = await eventually(async () => {
      if ((await look(p, k)).view === 'face') return true;
      await tf(p, k).locator('#done').click({ timeout: 3000 });
      await p.waitForTimeout(400);
      return (await look(p, k)).view === 'face';
    }, 10000);
    await p.waitForTimeout(100);
    return shut;
  };
  const typeIn = async (p, sel, text, k = K) => { await tf(p, k).locator(sel).fill(text); await p.waitForTimeout(150); };
  // The counts, typed in Edit as a teacher does.
  const seed = async (p, a, b, k = K) => { await openEdit(p, k); await typeIn(p, '#edit .card[data-side="a"] .num', String(a), k); await typeIn(p, '#edit .card[data-side="b"] .num', String(b), k); await done(p, k); };
  // A press on a card's middle with the mouse, held ms (and moved by move px partway).
  const hold = async (p, side, ms, { move = 0, mid } = {}, k = K) => {
    const b = await tf(p, k).locator(`#face .card[data-side="${side}"] .tap`).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
    await p.mouse.move(x, y); await p.mouse.down();
    let seen = null;
    if (move) { await p.waitForTimeout(300); await p.mouse.move(x + move, y, { steps: 5 }); }
    if (mid) { await p.waitForTimeout(mid); seen = await look(p, k); await p.waitForTimeout(ms - mid); } else await p.waitForTimeout(ms);
    await p.mouse.up(); await p.waitForTimeout(500);
    return seen;
  };
  // The color pairs, each the first card's color and the second's, by their keys.
  const PAIRS = { bo: ['#2563eb', '#c2410c'], pg: ['#7c3aed', '#15803d'], pt: ['#be185d', '#0f766e'], rb: ['#dc2626', '#2563eb'] };
  const rgb = h => `rgb(${[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(', ')})`;
  // A tap on a color square in Edit, by its pair's key. False if Edit has no such square.
  const pick = async (p, key, k = K) => {
    const q = tf(p, k).locator(`#edit .sq[data-pair="${key}"]`);
    if (!(await q.count())) return false;
    await q.click(); await p.waitForTimeout(250);
    return true;
  };
  // Edit's color squares and the two cards around them, as drawn now (the mouse moved off them first: a hover grows one).
  const squares = async (p, k = K) => {
    await p.mouse.move(2, 2);
    await p.waitForTimeout(200);
    return tf(p, k).locator('html').evaluate(() => {
      const R = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height, x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
      const card = s => R(document.querySelector(`#edit .card[data-side="${s}"]`)), g = document.querySelector('#edit [role="group"]');
      return { a: card('a'), b: card('b'), group: g ? g.getAttribute('aria-label') : null, w: innerWidth, h: innerHeight,
        sq: [...document.querySelectorAll('#edit .sq')].map(q => Object.assign(R(q), { key: q.dataset.pair, name: q.getAttribute('aria-label'), pressed: q.getAttribute('aria-pressed') })) };
    });
  };
  // One pixel of the page, as the Apps suite reads one: 'rgb(r, g, b)'.
  const colorAt = async (p, x, y) => {
    const png = await p.screenshot({ clip: { x: Math.round(x), y: Math.round(y), width: 1, height: 1 } });
    return p.evaluate(async b64 => { const i = new Image(); i.src = 'data:image/png;base64,' + b64; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return `rgb(${Array.from(g.getImageData(0, 0, 1, 1).data.slice(0, 3)).join(', ')})`; }, png.toString('base64'));
  };
  // Each square's two halves, as drawn: the middle of its left and right halves, or of its top and bottom.
  const halves = async (p, across, k = K) => {
    const out = {};
    for (const key of Object.keys(PAIRS)) {
      const q = tf(p, k).locator(`#edit .sq[data-pair="${key}"]`);
      const b = (await q.count()) ? await q.boundingBox() : null;
      if (!b) { out[key] = 'none'; continue; }
      const at = across ? [[b.x + b.width * 0.25, b.y + b.height / 2], [b.x + b.width * 0.75, b.y + b.height / 2]] : [[b.x + b.width / 2, b.y + b.height * 0.25], [b.x + b.width / 2, b.y + b.height * 0.75]];
      out[key] = [await colorAt(p, ...at[0]), await colorAt(p, ...at[1])];
    }
    return out;
  };
  const MENU0 = 'Undo (off) | Start over (off) | Edit… | — | ☐ Pause voting | ✓ Show votes | ☐ Show percentages | ✓ Sound';

  // What is wrong with the window as drawn now: text under 14 px, a word, a question, an emoji, or a count cut off,
  // over the colored band, out of its card, or over another, and in Edit and Ideas a box or button cut off, or a box's
  // words, such as a count, under 14 px.
  const problems = (p, k = K) => tf(p, k).locator('html').evaluate(() => {
    const out = [], vis = e => { if (!e) return false; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
    const R = e => e.getBoundingClientRect(), inside = (a, b, s = 0.5) => a.left >= b.left - s && a.right <= b.right + s && a.top >= b.top - s && a.bottom <= b.bottom + s;
    const meet = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
    const view = document.querySelector('.view.on');
    if (!view) return ['no view shows'];
    const walk = document.createTreeWalker(view, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) {
      const e = n.parentElement;
      if (!n.textContent.trim() || !e || e.closest('.sr, .float, .check') || !vis(e)) continue;
      const fs = parseFloat(getComputedStyle(e).fontSize);
      if (fs < 13.95) out.push(`“${n.textContent.trim().slice(0, 16)}” at ${fs.toFixed(1)} px`);
    }
    const page = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    const text = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
    if (view.id === 'face') {
      const q = document.getElementById('q');
      if (vis(q) && q.scrollHeight > q.clientHeight + 1) out.push('the question is cut');
      const cards = [...view.querySelectorAll('.card')];
      if (cards.length === 2 && meet(R(cards[0]), R(cards[1]))) out.push('the cards overlap');
      for (const c of cards) {
        const s = c.dataset.side, tap = R(c.querySelector('.tap')), head = R(c.querySelector('.head')), name = c.querySelector('.name');
        if (!inside(tap, page)) out.push(`${s}: its card runs out of the window`);
        const nb = text(name);
        if (nb.width > R(name).width + 0.5 || nb.height > R(name).height + 1) out.push(`${s}: its word is cut`);
        if (!inside(nb, tap)) out.push(`${s}: its word runs out of the card`);
        const face = c.querySelector('.face'), cnt = c.querySelector('.count');
        for (const [what, e] of [['emoji', face], ['count', cnt]]) {
          if (!vis(e)) continue;
          const r = what === 'count' ? text(e) : R(e), slack = parseFloat(getComputedStyle(e).fontSize) * (what === 'count' ? 0.12 : 0.04);
          if (r.top + slack < head.bottom - 0.5) out.push(`${s}: its ${what} is over the band`);
          if (r.left < tap.left - 0.5 || r.right > tap.right + 0.5 || r.bottom - slack > tap.bottom + 0.5) out.push(`${s}: its ${what} runs out of the card`);
        }
        if (vis(face) && vis(cnt)) { const a = R(face), b = text(cnt); const sa = parseFloat(getComputedStyle(face).fontSize) * 0.04, sb = parseFloat(getComputedStyle(cnt).fontSize) * 0.12;
          if (a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top + sa < b.bottom - sb - 0.5 && b.top + sb < a.bottom - sa - 0.5) out.push(`${s}: its emoji and count overlap`); }
      }
    } else {
      // Every box and button whole, in the window, and clear of each other.
      const parts = [...view.querySelectorAll('input, textarea, button, h2')].filter(vis);
      for (const e of parts) {
        const r = R(e), name = e.id || e.className.split(' ')[0] || e.tagName;
        if (!inside(r, page, 1) && !e.closest('.idea-grid')) out.push(`${name} runs out of the window`);
        if ((e.tagName === 'INPUT' || e.tagName === 'TEXTAREA') && e.value && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1 && !/auto|scroll/.test(getComputedStyle(e).overflowY))) out.push(`${name}: its words are cut`);
        if ((e.tagName === 'INPUT' || e.tagName === 'TEXTAREA') && e.value && parseFloat(getComputedStyle(e).fontSize) < 13.95) out.push(`${name}: “${e.value.slice(0, 16)}” at ${parseFloat(getComputedStyle(e).fontSize).toFixed(1)} px`);
        if ((e.tagName === 'BUTTON' || e.tagName === 'H2') && e.scrollWidth > e.clientWidth + 1) out.push(`${name}: its words are cut`);
        if (e.tagName !== 'INPUT' && e.tagName !== 'TEXTAREA') for (const t of e.querySelectorAll('b, .pn, .e')) if (vis(t) && !inside(text(t), r, 1)) out.push(`${name}: “${t.textContent}” runs out of it`);
      }
      for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
        const a = parts[i], b = parts[j];
        if (a.contains(b) || b.contains(a) || a.closest('.numbox') && a.closest('.numbox') === b.closest('.numbox')) continue;
        if (meet(R(a), R(b))) out.push(`${a.id || a.className.split(' ')[0]} and ${b.id || b.className.split(' ')[0]} overlap`);
      }
    }
    return out;
  });

  return [
  ['This or That: a new window, taps, the title bar, and the menu', async (browser) => {
    const { ctx, page, errors } = await board(browser);
    ok(await eventually(async () => await menuOf(page, K) === MENU0), `its menu: Undo, Start over, Edit…, Pause voting, Show votes (on), Show percentages, and Sound (on) (${await menuOf(page, K)})`);
    let x = await look(page);
    ok(x.view === 'face' && x.q === 'Which pet is best?' && x.names.join() === 'Dogs,Cats' && x.faces.join() === '🐶,🐱' && x.counts.join() === '0,0' && x.title === '',
      `a new window is ready to vote: “Which pet is best?”, Dogs 🐶 and Cats 🐱, 0 each, nothing in the title bar (${JSON.stringify(x)})`);
    ok(x.bar && x.pct.join() === ',' && !x.pill, `the split bar shows, and no percentages (${x.bar}, ${x.pct})`);
    ok(x.emoji.every(e => e >= 130), `each emoji fills the room under its band: about 144 px at 540 × 360 (${x.emoji})`);
    await tap(page, 'a');
    x = await look(page);
    ok(x.counts.join() === '1,0' && x.title === '1 vote', `a tap on Dogs counts one vote, and the title bar says “1 vote” (${x.counts}; ${x.title})`);
    await tap(page, 'a'); await tap(page, 'b');
    x = await look(page);
    ok(x.counts.join() === '2,1' && x.title === '3 votes', `two taps on Dogs 0.45 s apart count two, then one on Cats: “3 votes” (${x.counts}; ${x.title})`);
    await tf(page).locator('#face .card[data-side="b"] .tap').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(450);
    await page.keyboard.press(' '); await page.waitForTimeout(450);
    x = await look(page);
    ok(x.counts.join() === '2,3', `Enter and Space on a card each vote once (${x.counts})`);
    const s = await saved(page);
    ok(s && s.a === 2 && s.b === 3 && Array.isArray(s.undo) && s.undo.length === 5 && s.setup && s.setup.idea === 'pets' && s.setup.question === null && s.setup.a.word === null,
      `the counts, the setup they go with, and 5 steps for Undo are its content (${JSON.stringify(s)})`);
    ok(await menuOf(page, K) === MENU0.replace('Undo (off) | Start over (off)', 'Undo | Start over'), `Undo and Start over can now be chosen (${await menuOf(page, K)})`);
    // The menu as drawn: no colors, and Sound, one line, then the board's Zoom to fill.
    await page.click(`.win[data-ikey="${K}"] .win-label`); await page.waitForSelector('#menu.open');
    const rows = await page.evaluate(() => [...document.querySelectorAll('#menu .menu-item, #menu .menu-sep, #menu .menu-swatches, #menu .menu-heading')]
      .map(e => e.classList.contains('menu-sep') ? '—' : e.classList.contains('menu-swatches') ? 'swatches' : e.classList.contains('menu-heading') ? `[${e.textContent}]` : e.querySelector('.label').textContent.trim()));
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    const at = rows.indexOf('Sound');
    ok(!rows.includes('swatches') && !rows.some(r => r.startsWith('[')) && at > 0 && rows.slice(at + 1, at + 3).join() === '—,Zoom to fill' && !rows.some((r, i) => r === '—' && rows[i + 1] === '—'),
      `the menu has no color swatches and no pair under them: Sound, one line, then Zoom to fill (${rows.join(' | ')})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['This or That: hidden votes, the reveal, percentages, and Pause voting', async (browser) => {
    const { ctx, page, errors } = await board(browser);
    await seed(page, 7, 3);
    await choose(page, 'Show percentages', K);
    let x = await look(page);
    ok(x.counts.join() === '7,3' && x.pct.join() === '70%,30%', `Show percentages: each card's share beside its count (${x.counts}; ${x.pct})`);
    await choose(page, 'Show votes', K);
    x = await look(page);
    ok(x.counts.join() === ',' && x.pct.join() === ',' && !x.bar, `Show votes off: no counts, no percentages, no split bar (${JSON.stringify(x)})`);
    ok((await menuOf(page, K)).includes('☐ Show votes | ✓ Show percentages (off)'), `Show percentages is greyed while votes are hidden (${await menuOf(page, K)})`);
    await tf(page).locator('#face .card[data-side="a"] .tap').click();
    const checked = await look(page);
    await page.waitForTimeout(500);
    ok(checked.checks === 1 && checked.counts.join() === ',' && ((await saved(page)) || {}).a === 8, `a tap shows a check mark on that card, still no counts, and the vote counts (${checked.checks}; ${JSON.stringify(await saved(page))})`);
    await choose(page, 'Show votes', K);
    const during = await look(page);
    await page.waitForTimeout(2200);
    x = await look(page);
    ok(+during.counts[0] < 8 && x.counts.join() === '8,3' && x.pct.join() === '73%,27%', `Show votes on: the counts climb, then end on 8 and 3 (${during.counts} → ${x.counts}; ${x.pct})`);
    await choose(page, 'Pause voting', K);
    x = await look(page);
    ok(x.title === 'Paused' && x.faded.every(Boolean) && x.pill, `Pause voting: the cards fade, “Voting paused” shows, and the title bar says Paused (${x.title}; ${x.faded}; ${x.pill})`);
    await tf(page).locator('#face .card[data-side="a"] .tap').click(); await page.waitForTimeout(400);
    x = await look(page);
    ok(x.counts.join() === '8,3' && ((await saved(page)) || {}).a === 8, `a tap while paused does nothing (${x.counts})`);
    await choose(page, 'Pause voting', K);
    x = await look(page);
    ok(x.title === '11 votes' && !x.faded.some(Boolean), `voting again: “11 votes” in the title bar (${x.title})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['This or That: hold to edit', async (browser) => {
    const { ctx, page, errors } = await board(browser);
    const mid = await hold(page, 'a', 2400, { mid: 900 });
    let x = await look(page);
    ok(mid && mid.ring && mid.view === 'face', `a hold shows a ring around the emoji before Edit opens (${mid && mid.ring})`);
    ok(x.view === 'edit' && x.focus.includes('word') && ((await saved(page)) || { a: 0 }).a === 0, `a 2 s hold opens Edit on its card's word, and counts no vote (${x.view}; ${x.focus}; ${JSON.stringify(await saved(page))})`);
    await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    x = await look(page);
    ok(x.view === 'face' && x.counts.join() === '0,0', `Escape closes Edit, still no votes (${x.view}; ${x.counts})`);
    await hold(page, 'b', 1200);
    x = await look(page);
    ok(x.view === 'face' && x.counts.join() === '0,1', `a 1.2 s hold counts one vote (${x.view}; ${x.counts})`);
    await hold(page, 'a', 2400, { move: 24 });
    x = await look(page);
    ok(x.view === 'face' && x.counts.join() === '0,1', `a press that moves 24 px opens nothing and counts nothing (${x.view}; ${x.counts})`);
    await lockBoard(page, 'widgets');
    const lockedMid = await hold(page, 'a', 2400, { mid: 900 });
    x = await look(page);
    ok(!lockedMid.ring && x.view === 'face' && x.counts.join() === '1,1', `on a locked board, a hold shows no ring and opens nothing: it counts as a tap (${lockedMid.ring}; ${x.view}; ${x.counts})`);
    await unlockBoard(page);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
    // A finger kept down well after Edit opens: when it lifts, it taps nothing in Edit, so no keyboard and no emoji sheet.
    const lifts = [];
    for (const [w, h] of [[540, 360], [280, 200]]) {
      const t = await board(browser, w, h, { hasTouch: true });
      const cdp = await t.ctx.newCDPSession(t.page);
      const b = await tf(t.page).locator('#face .card[data-side="a"] .tap').boundingBox();
      const pt = [{ x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1, radiusX: 4, radiusY: 4, force: 1 }];
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt });
      await t.page.waitForTimeout(3000);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await t.page.waitForTimeout(700);
      const y = await look(t.page), sheet = await t.page.locator('#emoji-sheet .b21ep').count();
      lifts.push({ size: `${w} × ${h}`, view: y.view, focus: y.focus, sheet, nums: y.nums.join(), errors: t.errors.length });
      await t.ctx.close();
    }
    ok(lifts.every(l => l.view === 'edit' && !l.sheet && !/word|num|qin/.test(l.focus) && l.nums === '0,0' && !l.errors),
      `a touch hold kept down for 3 s opens Edit and nothing more: no emoji sheet, no box in focus, no vote (${JSON.stringify(lifts)})`);
  }],

  ['This or That: Edit on the cards', async (browser) => {
    const { ctx, page, errors } = await board(browser, 280, 200);
    await openEdit(page);
    let x = await look(page);
    ok(x.w >= 400 && x.h >= 300 && x.focus === 'qin' && x.qin === 'Which pet is best?' && x.words.join() === 'Dogs,Cats' && x.nums.join() === '0,0',
      `Edit… opens Edit on the cards, 400 × 300 at least, the question box in focus (${x.w} × ${x.h}; ${x.focus}; ${x.qin}; ${x.words}; ${x.nums})`);
    ok(await menuOf(page, K) === 'Done', `while Edit is open, the menu shows only Done (${await menuOf(page, K)})`);
    await typeIn(page, '#edit .card[data-side="a"] .num', '5'); await typeIn(page, '#edit .card[data-side="b"] .num', '3');
    await done(page);
    x = await look(page);
    ok(x.view === 'face' && x.counts.join() === '5,3' && x.w === 280 && x.h === 200 && await menuOf(page, K) !== 'Done', `Done: the counts show, the window is 280 × 200 again, and the menu is back (${x.counts}; ${x.w} × ${x.h})`);
    await sizeTo(page, K, 540, 360);
    // A new word starts its card at 0. The old word, in any case and with spaces, brings the count back.
    await openEdit(page);
    await typeIn(page, '#edit .card[data-side="a"] .word', 'Wolves');
    x = await look(page);
    ok(x.nums[0] === '0' && x.nums[1] === '3', `a new word sets its card's count to 0 (${x.nums})`);
    await typeIn(page, '#edit .card[data-side="a"] .word', ' dogs ');
    x = await look(page);
    ok(x.nums[0] === '5', `the old word, with other capitals and spaces, brings its count back (${x.nums})`);
    await typeIn(page, '#edit .card[data-side="a"] .word', 'Wolves');
    await tf(page).locator('#edit .card[data-side="a"] .plus').click(); await tf(page).locator('#edit .card[data-side="a"] .plus').click();
    await tf(page).locator('#edit .card[data-side="b"] .minus').click(); await page.waitForTimeout(200);
    await typeIn(page, '#edit .card[data-side="a"] .word', 'Dogs');
    x = await look(page);
    ok(x.nums.join() === '2,2', `+ and − change the counts, and after + the old word keeps the count the teacher set (${x.nums})`);
    // A word typed key by key, and Enter at once: Edit closes, and the card still gets the word's emoji.
    const wb = tf(page).locator('#edit .card[data-side="b"] .word');
    await wb.click(); await wb.press('Control+a'); await wb.pressSequentially('Pizza', { delay: 40 }); await wb.press('Enter');
    await page.waitForTimeout(900);
    x = await look(page);
    ok(x.view === 'face' && x.names[1] === 'Pizza' && x.faces[1] === '🍕', `Pizza typed and Enter pressed at once: Edit closes on Pizza 🍕 (${x.view}; ${x.names}; ${x.faces})`);
    // An emoji the teacher picks sticks: typing no longer suggests one.
    await openEdit(page);
    const suggested = (await look(page)).emo[1];
    await tf(page).locator('#edit .card[data-side="b"] .emo').click();
    const up = await page.locator('#emoji-sheet .b21ep').waitFor({ timeout: 5000 }).then(() => true, () => false);
    await page.waitForTimeout(300);
    const pick = up ? await page.locator('#emoji-sheet .b21ep-cell').evaluateAll((cs, not) => (cs.map(c => c.dataset.ch).find(ch => ch && ch !== not) || ''), suggested) : '';
    if (pick) await page.locator(`#emoji-sheet .b21ep-cell[data-ch="${pick}"]`).first().click();
    await page.waitForTimeout(500);
    await typeIn(page, '#edit .card[data-side="b"] .word', 'Tacos');
    await page.waitForTimeout(900);
    x = await look(page);
    ok(suggested === '🍕' && !!pick && x.emo[1] === pick, `typing Pizza suggests 🍕, and an emoji picked from the board's sheet stays when the word changes to Tacos (${suggested}; ${pick}; ${x.emo[1]})`);
    await typeIn(page, '#qin', '');
    await tf(page).locator('#qin').press('Enter'); await page.waitForTimeout(500);
    x = await look(page);
    const c = await conf(page), cs = ((await saved(page)) || {}).setup;
    ok(x.view === 'face' && x.q === '' && x.names.join() === 'Dogs,Tacos' && x.faces[1] === pick && x.counts.join() === '2,0', `Enter in the empty question box closes Edit: no question line, Dogs and Tacos with its emoji, and Tacos, a new word, at 0 (${x.view}; “${x.q}”; ${x.names}; ${x.faces}; ${x.counts})`);
    ok(c && c.question === '' && c.a.word === null && c.b.word === 'Tacos' && c.b.emoji === pick && c.b.picked === true, `the setup is saved: no question, the idea's word for Dogs, Tacos as typed, and its picked emoji (${JSON.stringify(c)})`);
    ok(cs && JSON.stringify(cs) === JSON.stringify({ idea: c.idea, question: c.question, a: c.a, b: c.b }), `the content keeps the same setup with its votes (${JSON.stringify(cs)})`);
    await openEdit(page);
    await typeIn(page, '#edit .card[data-side="a"] .word', '');
    await done(page);
    x = await look(page);
    ok(x.names[0] === 'This', `an empty word shows This (${x.names})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['This or That: colors in Edit, as four squares between the cards', async (browser) => {
    const { ctx, page, errors } = await board(browser);
    await openEdit(page);
    // Side by side at 540 × 360 and at Edit's smallest, then stacked in a tall window: resized while Edit is open.
    const where = [], split = [];
    for (const [w, h, stacked] of [[540, 360, false], [400, 300, false], [400, 640, true]]) {
      await sizeTo(page, K, w, h);
      const g = await squares(page), sq = g.sq, bad = [];
      if (sq.map(q => q.key).join() !== 'bo,pg,pt,rb') bad.push(`the squares: ${sq.map(q => q.key).join() || 'none'}`);
      if (stacked !== (g.b.t >= g.a.b - 0.5)) bad.push(`the cards ${stacked ? "don't stack" : 'stack'}`);
      for (const q of sq) {
        if (q.w < 47.5 || Math.abs(q.w - q.h) > 1) bad.push(`${q.key} is ${q.w.toFixed(1)} × ${q.h.toFixed(1)}`);
        if (q.l < -0.5 || q.t < -0.5 || q.r > g.w + 0.5 || q.b > g.h + 0.5) bad.push(`${q.key} runs out of the window`);
        if (stacked ? !(q.t >= g.a.b - 0.5 && q.b <= g.b.t + 0.5 && q.x > g.a.l && q.x < g.a.r) : !(q.l >= g.a.r - 0.5 && q.r <= g.b.l + 0.5 && q.y > g.a.t && q.y < g.a.b)) bad.push(`${q.key} isn't between the cards`);
      }
      for (let i = 1; i < sq.length; i++) {
        const p0 = sq[i - 1], p1 = sq[i];
        if (stacked ? Math.abs(p1.y - p0.y) > 1 || p1.l < p0.r : Math.abs(p1.x - p0.x) > 1 || p1.t < p0.b) bad.push(`${p0.key} and ${p1.key} aren't in a ${stacked ? 'row' : 'column'}`);
      }
      if (stacked) bad.push(...await problems(page));   // (fits every size checks Edit side by side)
      where.push(`${w} × ${h}: ${bad.join(', ') || 'clear'}`);
      const cut = await halves(page, !stacked);
      split.push(`${w} × ${h}: ${Object.keys(PAIRS).filter(k => String(cut[k]) !== PAIRS[k].map(rgb).join()).map(k => `${k} ${cut[k]}`).join(', ') || 'clear'}`);
    }
    ok(where.every(x => x.endsWith(': clear')), `four squares, Blue and orange to Red and blue, sit between the cards, 48 px at least, in the window, and over nothing: a column while the cards sit side by side at 540 × 360 and 400 × 300, a row while they stack (${where.join(' | ')})`);
    ok(split.every(x => x.endsWith(': clear')), `each square shows its pair half and half, the first card's color first: left and right beside the cards, top and bottom between them stacked (${split.join(' | ')})`);
    // A tap on Pink and teal: both cards and the face's bar change at once, and Edit stays open.
    await sizeTo(page, K, 540, 360);
    const pt = tf(page).locator('#edit .sq[data-pair="pt"]');
    let now = null;
    if (await pt.count()) {
      await pt.click();
      now = await tf(page).locator('html').evaluate(() => ({ view: document.querySelector('.view.on').id, pressed: [...document.querySelectorAll('#edit .sq[aria-pressed="true"]')].map(q => q.dataset.pair).join(),
        bands: [...document.querySelectorAll('#edit .card .head')].map(e => getComputedStyle(e).backgroundColor).join(), bar: ['ba', 'bb'].map(id => getComputedStyle(document.getElementById(id)).backgroundColor).join() }));
    }
    ok(!!now && now.view === 'edit' && now.pressed === 'pt' && now.bands === PAIRS.pt.map(rgb).join() && now.bar === now.bands && await eventually(async () => ((await conf(page)) || {}).pair === 'pt'),
      `a tap on Pink and teal: only it is pressed, both cards and the bar take its colors at once, Edit stays open, and the config saves pt (${JSON.stringify(now)}; ${JSON.stringify(await conf(page))})`);
    // A tap on a square while a word is being typed: the word keeps what's typed, its last space too, and its focus.
    const wa = tf(page).locator('#edit .card[data-side="a"] .word');
    await wa.click(); await wa.press('Control+a'); await wa.pressSequentially('Hot ', { delay: 40 });
    await pick(page, 'bo');
    const typing = await wa.evaluate(e => ({ value: e.value, focus: document.activeElement === e, pair: document.documentElement.dataset.pair }));
    ok(typing.value === 'Hot ' && typing.focus && typing.pair === 'bo', `a tap on Blue and orange while typing “Hot ” picks it, and the word keeps “Hot ” and its focus (${JSON.stringify(typing)})`);
    // The keyboard: Tab goes from the first card's + to the squares, then to the second card. Enter picks one. Its
    // outline is not the chosen square's ring, and clears the cards.
    await tf(page).locator('#edit .card[data-side="a"] .plus').focus();
    const focused = () => tf(page).locator('html').evaluate(() => { const a = document.activeElement, c = a && a.closest('.card'); return a ? a.dataset.pair || (c ? `${c.dataset.side} ${a.className.split(' ')[0]}` : a.id) : ''; });
    const outline = () => tf(page).locator('html').evaluate(() => {
      const a = document.activeElement, cs = getComputedStyle(a), r = a.getBoundingClientRect(), o = parseFloat(cs.outlineOffset) + parseFloat(cs.outlineWidth);
      const meet = c => { const b = c.getBoundingClientRect(); return r.left - o < b.right - 0.5 && b.left < r.right + o - 0.5 && r.top - o < b.bottom - 0.5 && b.top < r.bottom + o - 0.5; };
      return { color: cs.outlineColor, ring: getComputedStyle(document.getElementById('done')).backgroundColor, over: [...document.querySelectorAll('#edit .card')].filter(meet).length };
    });
    const order = [];
    for (let i = 0; i < 5; i++) { await page.keyboard.press('Tab'); order.push(await focused()); }
    await page.keyboard.press('Shift+Tab');
    const off = await outline();
    await page.keyboard.press('Enter'); await page.waitForTimeout(300);
    const kb = await squares(page), kf = await focused(), kv = (await look(page)).view, on = await outline();
    ok(order.join() === 'bo,pg,pt,rb,b word' && kb.sq.filter(q => q.pressed === 'true').map(q => q.key).join() === 'rb' && kf === 'rb' && kv === 'edit' && await eventually(async () => ((await conf(page)) || {}).pair === 'rb'),
      `Tab reaches the squares between the two cards, and Enter on Red and blue picks it, with focus still on it (${order.join(', ')}; ${kb.sq.map(q => q.key + ' ' + q.pressed).join(', ')}; ${kf}; ${kv})`);
    ok(off.color !== off.ring && on.color !== on.ring && !on.over, `the keyboard's outline on a square is another color than the chosen one's ring, and on the chosen one it stays clear of the cards (${JSON.stringify(off)}; ${JSON.stringify(on)})`);
    // Screen readers: the window's words, in its language.
    await done(page);
    await must(setLanguage(page, K, 'es'), 'the window starting again in Español');
    await openEdit(page);
    const ES = wordsOf('this-or-that', 'es'), EN = wordsOf('this-or-that', 'en'), es = await squares(page);
    ok(es.sq.length === 4 && es.group === ES.t('edit.colors') && es.sq.every(q => q.name === ES.t('pair.' + q.key) && q.name !== EN.t('pair.' + q.key)),
      `in Español, the squares are named in Spanish, such as ${ES.t('pair.bo')}, in a group named ${ES.t('edit.colors')} (${es.group}; ${es.sq.map(q => q.name).join(', ')})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['This or That: Ideas', async (browser) => {
    const { ctx, page, errors } = await board(browser);
    await seed(page, 4, 2);
    await openEdit(page);
    const pill = await tf(page).locator('#ideas-btn').evaluate(b => ({ text: b.innerText.trim(), name: b.getAttribute('aria-label') }));
    ok(pill.text === '💡Ideas' || pill.text.endsWith('Ideas'), `Edit has 💡 Ideas beside Done (${JSON.stringify(pill)})`);
    await tf(page).locator('#ideas-btn').click(); await page.waitForTimeout(400);
    const tiles = await tf(page).locator('#ideas .idea').evaluateAll(ts => ts.map(t => ({ id: t.dataset.idea, name: t.querySelector('.pn').textContent, h: t.getBoundingClientRect().height })));
    const NAMES = ['Dogs or cats', 'Summer or winter', 'Pizza or tacos', 'Books or movies', 'Fact or opinion', 'True or false', 'Agree or disagree', 'Yes or no', 'Odd or even', 'Living or nonliving', 'Solid or liquid', 'Fiction or nonfiction'];
    ok((await look(page)).view === 'ideas' && tiles.map(t => t.name).join() === NAMES.join() && tiles.every(t => t.h >= 48), `Ideas shows the twelve pairs in order, each tile 48 px tall at least (${tiles.map(t => `${t.name} ${Math.round(t.h)}`).join(', ')})`);
    await tf(page).locator('#ideas-cancel').click(); await page.waitForTimeout(400);
    let x = await look(page);
    ok(x.view === 'edit' && x.qin === 'Which pet is best?' && x.words.join() === 'Dogs,Cats' && x.nums.join() === '4,2', `Cancel goes back to Edit with nothing changed (${x.view}; ${x.qin}; ${x.words}; ${x.nums})`);
    await tf(page).locator('#ideas-btn').click(); await page.waitForTimeout(400);
    await tf(page).locator('#ideas .idea[data-idea="truefalse"]').click(); await page.waitForTimeout(400);
    x = await look(page);
    ok(x.view === 'edit' && x.qin === 'A spider has 8 legs.' && x.words.join() === 'True,False' && x.emo.join() === '✅,❌' && x.nums.join() === '0,0' && x.focus === 'done',
      `True or false fills the question, the words, and the emoji, sets both counts to 0, and goes back to Edit on Done (${JSON.stringify([x.qin, x.words, x.emo, x.nums, x.focus])})`);
    await done(page);
    x = await look(page);
    const c = await conf(page), s = await saved(page);
    ok(x.q === 'A spider has 8 legs.' && x.names.join() === 'True,False' && x.counts.join() === '0,0' && c.idea === 'truefalse' && c.question === null && c.a.word === null && c.b.word === null
      && s.setup.idea === 'truefalse' && s.setup.question === null && s.setup.a.word === null && s.a === 0, `Done: the face shows the pair, saved as its idea's key with its votes and in config (${x.q}; ${x.names}; ${x.counts}; ${JSON.stringify(c)}; ${JSON.stringify(s.setup)})`);
    await choose(page, 'Undo', K);
    x = await look(page);
    ok(x.q === 'Which pet is best?' && x.names.join() === 'Dogs,Cats' && x.faces.join() === '🐶,🐱' && x.counts.join() === '4,2', `one Undo brings back the old pair and its counts (${x.q}; ${x.names}; ${x.counts})`);
    // Narrow: only the bulb, named Ideas.
    await sizeTo(page, K, 400, 300);
    await openEdit(page);
    const narrow = await tf(page).locator('#ideas-btn').evaluate(b => ({ word: !!b.querySelector('b') && getComputedStyle(b.querySelector('b')).display !== 'none', name: b.getAttribute('aria-label'), w: b.getBoundingClientRect().width }));
    ok(!narrow.word && narrow.name === 'Ideas' && narrow.w >= 48, `under 480 px wide only the bulb shows, named Ideas (${JSON.stringify(narrow)})`);
    await tf(page).locator('#ideas-btn').click(); await page.waitForTimeout(500);
    const p = await problems(page);
    ok(!p.length, `Ideas at 400 × 300: nothing cut off or overlapping (${p.join(', ') || 'clear'})`);
    await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    ok((await look(page)).view === 'edit', 'Escape in Ideas goes back to Edit');
    // Every idea's question, and a long one typed in, whole in Edit at the smallest window. Russian has the longest.
    await done(page);
    await sizeTo(page, K, 280, 200);
    await must(setLanguage(page, K, 'ru'), 'the window starting again in Русский');
    await openEdit(page);
    const cut = [];
    for (const { id } of tiles) {
      await tf(page).locator('#ideas-btn').click(); await page.waitForTimeout(350);
      await tf(page).locator(`#ideas .idea[data-idea="${id}"]`).click(); await page.waitForTimeout(350);
      const q = await problems(page);
      if (q.length) cut.push(`${id}: ${q.join(', ')}`);
    }
    await typeIn(page, '#qin', 'Какое животное быстрее пробежит через всю школьную площадку?'); await page.waitForTimeout(200);
    const lq = await problems(page);
    if (lq.length) cut.push(`a long question: ${lq.join(', ')}`);
    ok(!cut.length, `in Русский at 280 × 200, Edit shows each idea's question, and a long one typed in, whole (${cut.join(' | ') || 'clear'})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['This or That: Undo and Start over', async (browser) => {
    const { ctx, page, errors } = await board(browser);
    await tap(page, 'a'); await tap(page, 'b');
    await choose(page, 'Start over', K);
    let x = await look(page);
    ok(x.counts.join() === '0,0' && (await menuOf(page, K)).includes('Start over (off)'), `Start over clears both counts at once, and is then greyed (${x.counts})`);
    await openEdit(page);
    await typeIn(page, '#qin', 'Which is faster?');
    await typeIn(page, '#edit .card[data-side="a"] .word', 'Cheetah');
    await tf(page).locator('#edit .card[data-side="a"] .plus').click();
    await done(page);
    x = await look(page);
    ok(x.q === 'Which is faster?' && x.names[0] === 'Cheetah' && x.counts.join() === '1,0', `an Edit visit changes the question, a word, and a count (${x.q}; ${x.names}; ${x.counts})`);
    const steps = [];
    for (let i = 0; i < 3; i++) { await choose(page, 'Undo', K); x = await look(page); steps.push(`${x.q}|${x.names}|${x.counts}`); }
    ok(steps.join(' ; ') === 'Which pet is best?|Dogs,Cats|0,0 ; Which pet is best?|Dogs,Cats|1,1 ; Which pet is best?|Dogs,Cats|1,0', `Undo takes back the whole Edit visit, then Start over, then a vote, one step each (${steps.join(' ; ')})`);
    // A visit to Edit cut short, by a reload or by a new language, is still one step for Undo.
    await seed(page, 12, 9);
    await openEdit(page); await typeIn(page, '#edit .card[data-side="a"] .word', 'Wolves'); await page.waitForTimeout(500);
    await page.reload(); await boardUp(page); await must(connected(page, K), 'the window connecting after a reload'); await page.waitForTimeout(600);
    await choose(page, 'Undo', K);
    const reloaded = await look(page);
    await openEdit(page); await typeIn(page, '#edit .card[data-side="b"] .word', 'Ponies'); await page.waitForTimeout(500);
    await must(setLanguage(page, K, 'es'), 'the window starting again in Español');
    await choose(page, 'Undo', K);
    const ES = wordsOf('this-or-that', 'es'), relang = await look(page);
    ok(reloaded.names.join() === 'Dogs,Cats' && reloaded.counts.join() === '12,9' && relang.names.join() === [ES.t('idea.pets.a'), ES.t('idea.pets.b')].join() && relang.counts.join() === '12,9',
      `Edit left by a reload, then by a new language: each time one Undo brings back the words and votes from before (${reloaded.names} ${reloaded.counts}; ${relang.names} ${relang.counts})`);
    // The colors are part of a visit to Edit. (The window is in Español now.)
    const undos = async () => (((await saved(page)) || {}).undo || []).length, n0 = await undos();
    await openEdit(page); const picked = await pick(page, 'pg'); await done(page);
    const pg = await look(page), entry = (((await saved(page)) || {}).undo || []).slice(-1)[0] || {}, n1 = await undos();
    await choose(page, 'Undo', K);
    const unpg = await look(page), n2 = await undos();
    ok(picked && pg.pair === 'pg' && n1 === n0 + 1 && entry.pair === 'bo' && unpg.pair === 'bo' && unpg.counts.join() === '12,9' && n2 === n0 && ((await conf(page)) || {}).pair === 'bo',
      `a visit that only picks Purple and green is one step, kept with the colors Edit opened with, and one Undo brings back Blue and orange and the same counts (${picked}; ${pg.pair}; ${n1 - n0} step, ${JSON.stringify(entry)}; ${unpg.pair} ${unpg.counts}; ${n2 - n0})`);
    await openEdit(page); await pick(page, 'pt'); await typeIn(page, '#edit .card[data-side="a"] .word', 'Lobos'); await done(page);
    const both = await look(page);
    await choose(page, 'Undo', K);
    const unboth = await look(page);
    ok(both.pair === 'pt' && both.names[0] === 'Lobos' && unboth.pair === 'bo' && unboth.names.join() === relang.names.join() && unboth.counts.join() === '12,9' && await undos() === n0,
      `a visit that picks Pink and teal and types a word: one Undo brings back both (${both.pair} ${both.names}; ${unboth.pair} ${unboth.names} ${unboth.counts})`);
    await openEdit(page); await pick(page, 'rb'); await pick(page, 'bo'); await done(page);
    const again = await look(page);
    ok(again.pair === 'bo' && await undos() === n0, `Red and blue, then Blue and orange again: Done adds no step (${again.pair}; ${(await undos()) - n0})`);
    // Undo steps saved before the colors were in Edit have no pair: they leave the colors alone. So does an unknown pair.
    await openEdit(page); await pick(page, 'pg'); await done(page);
    const card = { word: null, emoji: null, picked: false }, setupOf = idea => ({ idea, question: null, a: card, b: card });
    await saveData(page, K, { a: 12, b: 9, setup: setupOf('pets'), undo: [{ a: 1, b: 2, setup: setupOf('truefalse'), pair: 'calm' }, { a: 3, b: 4, setup: setupOf('yesno') }] });
    await page.reload(); await boardUp(page); await must(connected(page, K), 'the window connecting after a reload'); await page.waitForTimeout(600);
    await choose(page, 'Undo', K); const old1 = await look(page);
    await choose(page, 'Undo', K); const old2 = await look(page);
    ok(old1.names.join() === [ES.t('idea.yesno.a'), ES.t('idea.yesno.b')].join() && old1.counts.join() === '3,4' && old1.pair === 'pg'
      && old2.names.join() === [ES.t('idea.truefalse.a'), ES.t('idea.truefalse.b')].join() && old2.counts.join() === '1,2' && old2.pair === 'pg',
      `an Undo step saved without a pair, then one with an unknown pair, each brings back its words and votes and leaves Purple and green alone (${old1.names} ${old1.counts} ${old1.pair}; ${old2.names} ${old2.counts} ${old2.pair})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['This or That: a locked board', async (browser) => {
    const { ctx, page, errors } = await board(browser);
    await tap(page, 'a');
    await lockBoard(page, 'widgets');
    ok(await eventually(async () => (await menuOf(page, K)).startsWith('Undo (off) | Start over (off) | Edit… (off) | — | ☐ Pause voting | ✓ Show votes')), `locked: Undo, Start over, and Edit… are greyed (${await menuOf(page, K)})`);
    await tap(page, 'b');
    let x = await look(page);
    ok(x.counts.join() === '1,1', `votes still count on a locked board (${x.counts})`);
    await choose(page, 'Show votes', K);
    x = await look(page);
    ok(x.counts.join() === ',', `Show votes still works (${x.counts})`);
    await choose(page, 'Show votes', K);
    await unlockBoard(page);
    ok(await eventually(async () => (await menuOf(page, K)).startsWith('Undo | Start over | Edit… |')), `unlocked: they can be chosen again (${await menuOf(page, K)})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['This or That: fits every size, in every language', async (browser) => {
    const { ctx, page, errors } = await board(browser);
    await seed(page, 9999, 1234);
    await choose(page, 'Show percentages', K);
    const bad = [], seen = [], step = {};
    // Each count in Edit to its card's − and + (its font size over their width), and whether it shows whole.
    const counts = () => tf(page).locator('html').evaluate(() => [...document.querySelectorAll('#edit .card')].map(c => {
      const n = c.querySelector('.num');
      return { ratio: parseFloat(getComputedStyle(n).fontSize) / c.querySelector('.minus').getBoundingClientRect().width, whole: n.scrollWidth <= n.clientWidth + 1 };
    }));
    for (const lang of ['en', 'es', 'ru', 'uk']) {
      if (lang !== 'en') await must(setLanguage(page, K, lang), `the window starting again in ${lang}`);
      for (const [w, h] of [[280, 200], [540, 360], ['board']]) {
        if (w === 'board') await fillBoard(page); else await sizeTo(page, K, w, h);
        const where = `${lang} ${w === 'board' ? 'filling the board' : `${w} × ${h}`}`;
        const face = await problems(page);
        (face.length ? bad : seen).push(`${where}: ${face.join(', ') || 'clear'}`);
        await openEdit(page);
        const ed = await problems(page);
        (ed.length ? bad : seen).push(`${where}, Edit: ${ed.join(', ') || 'clear'}`);
        if (lang === 'en' && w !== 280) step[w] = await counts();
        if (w === 540 && (lang === 'ru' || lang === 'uk')) {   // (English left over shows in Cyrillic)
          const left = await leftovers(page, K, { cut: true });
          await tf(page).locator('#ideas-btn').click(); await page.waitForTimeout(400);
          left.push(...(await leftovers(page, K, { cut: true })).map(s => 'Ideas: ' + s));
          await page.keyboard.press('Escape'); await page.waitForTimeout(300);
          if (left.length) bad.push(`${where}: ${left.join(', ')}`);
        }
        if (!(await done(page))) bad.push(`${where}: Done left Edit open`);
      }
      await sizeTo(page, K, 540, 360);
      const back = await problems(page);
      (back.length ? bad : seen).push(`${lang} after Zoom to fill and back: ${back.join(', ') || 'clear'}`);
    }
    ok(!bad.length && seen.length === 28, `nothing cut off or overlapping at 280 × 200, 540 × 360, and filling the board, face and Edit, in all four languages, with 9,999 and 1,234 and their shares, and after Zoom to fill and back (${bad.join(' | ') || seen.length + ' clear'})`);
    // Where 9,999 and 1,234 show whole, they keep their size to the cards' − and +, filling the board as at 540 × 360.
    const was = step[540] || [], big = step.board || [];
    ok(was.length === 2 && big.length === 2 && [...was, ...big].every(c => c.whole) && big.every((c, i) => Math.abs(c.ratio - was[i].ratio) < 0.006),
      `filling the board, the counts in Edit are as big to their − and + as at 540 × 360 (${JSON.stringify(was)}; ${JSON.stringify(big)})`);
    // A narrow, tall Edit, its cards side by side, with long words and 3-digit counts: all whole, 14 px at least.
    await sizeTo(page, K, 400, 560);
    await openEdit(page);
    await typeIn(page, '#edit .card[data-side="a"] .word', 'Rhinoceroses'); await typeIn(page, '#edit .card[data-side="b"] .word', 'Hipopótamos');
    await typeIn(page, '#edit .card[data-side="a"] .num', '999'); await typeIn(page, '#edit .card[data-side="b"] .num', '100');
    await tf(page).locator('#qin').focus(); await page.waitForTimeout(300);
    const tall = await problems(page), side = await squares(page);
    ok(!tall.length && side.b.l > side.a.r, `in Edit at 400 × 560, the cards side by side, Rhinoceroses, Hipopótamos, 999, and 100 show whole, 14 px at least (${tall.join(', ') || 'clear'})`);
    await done(page);
    // A long word that fits whole at 14 px stays whole on one line in the smallest window: it shrinks, never splits.
    await sizeTo(page, K, 280, 200);
    const split = await tf(page).locator('html').evaluate(() => [...document.querySelectorAll('#face .name')].map(n => {
      const r = document.createRange(); r.selectNodeContents(n);
      return `${n.textContent} ${new Set([...r.getClientRects()].filter(x => x.width > 0).map(x => Math.round(x.top))).size} ${parseFloat(getComputedStyle(n).fontSize).toFixed(1)}px`;
    }));
    const p = await problems(page);
    ok(split.every(x => / 1 \d/.test(x)) && !p.length, `at 280 × 200, Rhinoceroses and Hipopótamos each stay whole on one line (${split.join(', ')}; ${p.join(', ') || 'clear'})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['This or That: saved data, a reload, the window’s language, and Board history', async (browser) => {
    const { ctx, page, errors } = await board(browser);
    await seed(page, 3, 2);
    await openEdit(page); await typeIn(page, '#qin', 'Which is better?'); await pick(page, 'pt'); await done(page);
    await choose(page, 'Show percentages', K); await choose(page, 'Sound', K); await choose(page, 'Pause voting', K);
    await page.waitForTimeout(800);
    await page.reload(); await boardUp(page);
    await must(connected(page, K), 'the window connecting after a reload');
    await page.waitForTimeout(600);
    let x = await look(page);
    const menu = await menuOf(page, K);
    ok(x.q === 'Which is better?' && x.names.join() === 'Dogs,Cats' && x.counts.join() === '3,2' && x.pct.join() === '60%,40%' && x.title === 'Paused' && menu.includes('✓ Pause voting | ✓ Show votes | ✓ Show percentages | ☐ Sound') && x.pair === 'pt',
      `a reload keeps the counts, the setup, the colors, and every switch (${x.q}; ${x.names}; ${x.counts}; ${x.pct}; ${x.title}; ${x.pair}; ${menu})`);
    const c = await conf(page), s = await saved(page);
    ok(c.idea === 'pets' && c.question === 'Which is better?' && c.a.word === null && c.pair === 'pt' && c.paused === true && c.showPercent === true && c.sound === false && c.showVotes === true && s.a === 3 && s.b === 2
      && s.setup.idea === 'pets' && s.setup.question === 'Which is better?' && s.setup.a.word === null,
      `it saves keys, not words: the counts with their setup as its content; the setup again and the switches as its config (${JSON.stringify(c)}; ${JSON.stringify(s)})`);
    // A template keeps the ready-made pair, the colors, and the switches. What the teacher typed or picked stays here: the
    // question, the words, the emoji, and the votes.
    const tplOf = async () => { const tpl = await page.evaluate(() => window.__board21.buildExport('template')); return { tpl, text: JSON.stringify(tpl), i: tpl.instances.find(i => i.widgetId === 'this-or-that') }; };
    const T1 = await tplOf(), left = i => ['question', 'a', 'b'].filter(k => k in (i && i.config || {})).join();
    ok(!!T1.i && T1.i.data === null && !T1.text.includes('Which is better') && left(T1.i) === '' && T1.i.config.idea === 'pets' && T1.i.config.pair === 'pt' && T1.i.config.paused === true && T1.i.config.sound === false,
      `a template leaves out the votes and the typed question, and keeps the colors and the switches (${JSON.stringify(T1.i)})`);
    await page.evaluate(f => window.__board21.applyImport(f, 'add'), T1.tpl);
    await must(connected(page, 'this-or-that:2'), 'the template’s window connecting');
    await page.waitForTimeout(500);
    const t2 = await look(page, 'this-or-that:2');
    ok(t2.q === 'Which pet is best?' && t2.names.join() === 'Dogs,Cats' && t2.faces.join() === '🐶,🐱' && t2.counts.join() === '0,0' && t2.title === 'Paused' && t2.pair === 'pt',
      `its window shows the ready-made question, words, and emoji, in the same colors, paused, at 0 votes (${t2.q}; ${t2.names}; ${t2.faces}; ${t2.counts}; ${t2.title}; ${t2.pair})`);
    ok((await saved(page)).setup.question === 'Which is better?' && (await look(page)).q === 'Which is better?' && (await page.evaluate(() => window.__board21.buildExport('full'))).instances.some(i => i.config && i.config.question === 'Which is better?'),
      'the board’s own window and a full backup keep the typed question');
    await page.evaluate(() => window.__board21.closeWin('this-or-that:2')); await page.waitForTimeout(300);
    // True or false with a question, words, and an emoji of the teacher's own, in a pinned window too.
    const MINE = { idea: 'truefalse', question: 'Is Mr. Goat asleep?', a: { word: 'Snoring', emoji: '😴', picked: true }, b: { word: 'Awake', emoji: '🐐', picked: true } };
    await page.evaluate(async m => { const B = window.__board21, wid = (await B.pins.make([{ widgetId: 'this-or-that', name: 'Goat vote', data: { a: 1, b: 2, setup: m, undo: [] }, config: Object.assign({ pair: 'rb', sound: false }, m) }]))[0]; await B.pins.open(wid); }, MINE);
    const pk = await page.evaluate(() => { for (const [k, i] of window.__board21.state.insts) if (i.widgetId === 'this-or-that' && i.pin && i.open) return k; return null; });
    await must(pk && connected(page, pk), 'the pinned window opening');
    const T2 = await tplOf(), pi = T2.tpl.instances.find(i => i.config && i.config.idea === 'truefalse');
    ok(!!pi && pi.data === null && left(pi) === '' && pi.config.pair === 'rb' && !/Goat|Snoring|Awake|😴/u.test(T2.text),
      `a template of a pinned window keeps True or false and its colors, with none of the teacher’s own words or emoji (${JSON.stringify(pi)})`);
    await page.evaluate(k => window.__board21.closeWin(k), pk); await page.waitForTimeout(300);
    // An idea's words follow the window's language until they are edited.
    const ES = wordsOf('this-or-that', 'es');
    await choose(page, 'Pause voting', K);
    await must(setLanguage(page, K, 'es'), 'the window starting again in Español');
    x = await look(page);
    ok(x.names.join() === [ES.t('idea.pets.a'), ES.t('idea.pets.b')].join() && x.q === 'Which is better?', `in Español the idea's words are Spanish, and the typed question stays as typed (${x.names}; ${x.q})`);
    await openEdit(page); await typeIn(page, '#edit .card[data-side="a"] .word', 'Lobos'); await done(page);
    await must(setLanguage(page, K, 'en'), 'the window starting again in English');
    x = await look(page);
    ok(x.names.join() === 'Lobos,Cats', `back in English, the edited word stays Lobos and the other follows the language (${x.names})`);
    // Whatever was saved, it reads counts as whole numbers from 0 to 9999, and an unknown pair as Blue and orange.
    await page.evaluate(([ik]) => { const B = window.__board21; return B.writer.put(`conf:${B.state.boardId}:${ik}`, 'conf', { pair: 'calm', question: 'x'.repeat(500), a: { word: 7, emoji: {} }, sound: 'yes' }); }, [K]);
    await saveData(page, K, { a: 1e9, b: -3, undo: 'x' });
    await page.reload(); await boardUp(page); await must(connected(page, K), 'the window connecting after a reload'); await page.waitForTimeout(600);
    x = await look(page);
    const pair = await tf(page).locator('html').evaluate(() => document.documentElement.dataset.pair);
    ok(x.counts.join() === '9,999,0' && pair === 'bo' && x.q.length <= 120 && x.names[0] === 'Dogs' && x.faces[0] === '🐶' && !errors.length, `odd saved data: 9,999 and 0, Blue and orange, a question cut to 120 characters, and the idea's word and emoji (${x.counts}; ${pair}; ${x.q.length}; ${x.names}; ${x.faces})`);
    // Board history: each card's word and count.
    const lines = await page.evaluate(() => { const H = window.__board21.history; return [
      H.excerptOf({ a: 14, b: 11, undo: [] }, 'this-or-that', null),
      H.excerptOf({ a: 3, b: 0 }, 'this-or-that', { idea: 'truefalse' }),
      H.excerptOf({ a: 5, b: 1 }, 'this-or-that', { idea: 'pets', a: { word: 'Wolves' }, b: { word: '' } }),
      H.excerptOf({ a: 0, b: 0, undo: [{ a: 1, b: 0 }] }, 'this-or-that', null),
      H.excerptOf({ a: 'x', b: 1e9 }, 'this-or-that', { idea: 'nope' }),
      H.excerptOf({ a: 2, b: 1, setup: { idea: 'yesno', question: null, a: { word: null }, b: { word: 'Nope' } } }, 'this-or-that', { idea: 'pets', a: { word: 'Wolves' } })]; });
    ok(lines.join(' | ') === 'Dogs 14, Cats 11 | True 3, False 0 | Wolves 5, That 1 |  | Dogs 0, Cats 9999 | Yes 2, Nope 1',
      `Board history's line: each card's word and count, in English, or none at 0 votes, with the words saved with the votes first (${lines.join(' | ')})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  // Two devices on one folder. The laptop changes the setup in Edit while the class votes on the smartboard: each
  // window's votes stay under the question and words they were cast for (TOT-5).
  ['This or That: Board Sync keeps each window’s votes with its words', async (browser) => {
    const errors = [];
    const A = await syncDev(browser, 'the laptop', errors), B = await syncDev(browser, 'the smartboard', errors);
    const ak = await A.p.evaluate(() => window.__board21.openWidget('this-or-that'));
    await must(ak === K && connected(A.p, K), `This or That opening on the laptop as ${K}`);
    await A.p.evaluate(k => window.__board21.setRect(k, { x: 40, y: 40, w: 540, h: 400 }), K); await A.p.waitForTimeout(600);
    await tap(A.p, 'a'); await tap(A.p, 'a'); await tap(A.p, 'b');
    await linkFolder(A.p); await deliver(A.p, B.p); await linkFolder(B.p); await exchange(A, B);
    const bk = await B.p.evaluate(() => { for (const [k, i] of window.__board21.state.insts) if (i.widgetId === 'this-or-that' && i.open) return k; return null; });
    await must(bk && connected(B.p, bk), 'the window opening on the smartboard');
    await B.p.waitForTimeout(800);
    // What each device shows, window by window: "question|words|counts", in order.
    const shows = async p => {
      const out = [];
      for (const w of (await winList(p)).filter(w => w.widgetId === 'this-or-that' && w.open)) {
        if (!(await connected(p, w.ikey, 8000))) { out.push(`${w.ikey} not connected`); continue; }
        const x = await look(p, w.ikey);
        out.push(`${x.q}|${x.names}|${x.counts}`);
      }
      return out.sort();
    };
    let b = await shows(B.p);
    ok(b.join() === 'Which pet is best?|Dogs,Cats|2,1', `the laptop's votes arrive on the smartboard (${b.join(' + ')})`);
    // A change on one device at a time: no clash, no copy.
    await tap(B.p, 'b', bk); await tap(B.p, 'b', bk);
    await exchange(A, B); await A.p.waitForTimeout(1500);
    let a = await shows(A.p);
    ok(a.join() === 'Which pet is best?|Dogs,Cats|2,3', `the smartboard's votes arrive on the laptop (${a.join(' + ')})`);
    await openEdit(A.p); await typeIn(A.p, '#qin', 'Which pet is cutest?'); await done(A.p);
    await exchange(A, B); await B.p.waitForTimeout(1500);
    a = await shows(A.p); b = await shows(B.p);
    ok(b.join() === 'Which pet is cutest?|Dogs,Cats|2,3' && b.join() === a.join() && !(await copiesOf(A.p)).length && !(await copiesOf(B.p)).length,
      `the laptop's new question arrives on the smartboard over the same votes, with no copy (laptop: ${a.join(' + ')}; smartboard: ${b.join(' + ')})`);
    // At once: Yes or no from Ideas on the laptop, and a vote for Dogs on the smartboard.
    await openEdit(A.p);
    await tf(A.p).locator('#ideas-btn').click(); await A.p.waitForTimeout(400);
    await tf(A.p).locator('#ideas .idea[data-idea="yesno"]').click(); await A.p.waitForTimeout(400);
    await done(A.p);
    await tap(B.p, 'a', bk);
    const LAPTOP = 'Are you ready?|Yes,No|0,0', BOARD = 'Which pet is cutest?|Dogs,Cats|3,3', fits = s => s === LAPTOP || s === BOARD;
    await exchange(A, B); await A.p.waitForTimeout(1500);
    a = await shows(A.p); b = await shows(B.p);
    ok([...a, ...b].every(fits), `just after the merge, each window's votes are under the words they were cast for (laptop: ${a.join(' + ')}; smartboard: ${b.join(' + ')})`);
    // (A copy waits for the device that made it to be idle: a few more rounds.)
    for (let i = 0; i < 6 && !(a.length === 2 && a.join() === b.join()); i++) { await A.p.waitForTimeout(3000); await exchange(A, B); await A.p.waitForTimeout(1500); a = await shows(A.p); b = await shows(B.p); }
    const copies = [(await copiesOf(A.p)).length, (await copiesOf(B.p)).length];
    ok(a.join(' + ') === [BOARD, LAPTOP].sort().join(' + ') && b.join() === a.join() && copies.join() === '1,1',
      `then both devices keep both, one in a copy: the smartboard's Dogs 3 and Cats 3, and the laptop's Yes 0 and No 0, each under its own words (laptop: ${a.join(' + ')}; smartboard: ${b.join(' + ')}; copies ${copies})`);
    // A vote in each window on the laptop: each window's config has the setup it shows again.
    const wins = (await winList(A.p)).filter(w => w.widgetId === 'this-or-that' && w.open).map(w => w.ikey), same = [];
    for (const k of wins) await tap(A.p, 'b', k);
    for (const k of wins) { const c = await conf(A.p, k), s = await saved(A.p, k); same.push(!!c && !!s && JSON.stringify({ idea: c.idea, question: c.question, a: c.a, b: c.b }) === JSON.stringify(s.setup) ? 'same' : `${JSON.stringify(c)} / ${JSON.stringify(s)}`); }
    ok(same.join() === 'same,same', `after a vote in each window, each window's config keeps a copy of the setup it shows (${same.join(' | ')})`);
    // A visit to Edit that only picks colors is a change too, since Undo keeps it: with a vote on the smartboard at
    // once, both devices keep both again, in a third window.
    await exchange(A, B); await A.p.waitForTimeout(1500);
    const wid = ((await winList(A.p)).find(w => w.ikey === K) || {}).wid, bw = wid ? await ikOf(B.p, wid) : null;
    await must(bw && connected(B.p, bw), 'the laptop’s first window on the smartboard');
    await openEdit(A.p); await pick(A.p, 'pg'); await done(A.p);
    await tap(B.p, 'a', bw);
    await exchange(A, B); await A.p.waitForTimeout(1500);
    a = await shows(A.p); b = await shows(B.p);
    for (let i = 0; i < 6 && !(a.length === 3 && a.join() === b.join()); i++) { await A.p.waitForTimeout(3000); await exchange(A, B); await A.p.waitForTimeout(1500); a = await shows(A.p); b = await shows(B.p); }
    ok(a.length === 3 && b.join() === a.join(),
      `Purple and green picked in Edit on the laptop while the smartboard takes a vote: both devices keep both, in a third window (laptop: ${a.join(' + ')}; smartboard: ${b.join(' + ')})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await A.c.close(); await B.c.close();
  }]
  ];
};
