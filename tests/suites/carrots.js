// Carrots: a class goal in many modes. The two screens, the steps, Recent and the rest of the menu, two tabs, a locked
// board, and what it saves. These use a mode or two to stand for all of them, and never look at what it draws.
// Then a suite for each mode in list.js, `Carrots mode: <key>`: its ending, its smallest window, and a full board. A new
// mode is tested here by being in the list. To test one: node tests/run.js "Carrots mode: volcano"
'use strict';
module.exports = T => {
  const { ok, fs, path, ROOT, BASE, freeBoard, lockBoard, unlockBoard, eventually, boardUp, ZC, setLanguage, wordsOf, leftovers, frameNamed, keepMenu } = T;
  const K = 'carrots:1', F = p => frameNamed(p, K);
  const LIST = (() => { const box = { self: {} }; require('vm').runInNewContext(fs.readFileSync(path.join(ROOT, 'widgets/carrots/list.js'), 'utf8'), box); return box.self.CARROTS_LIST; })();
  const EN = wordsOf('carrots', 'en'), UK = wordsOf('carrots', 'uk');
  const saved = p => ZC.saved(p, K), conf = p => ZC.conf(p, K), menuOf = p => ZC.menuOf(p, K);
  const tf = p => p.frameLocator(`.win[data-ikey="${K}"] iframe`);
  const must = async (step, what) => { if (!(await step)) throw new Error(what + ' did not happen'); };
  const state = p => F(p).evaluate(() => window.__carrots.state());
  const until = (p, fn, arg, ms) => eventually(async () => F(p).evaluate(fn, arg), ms);
  // The mode is drawn, and nothing in it still moves toward a count or an ending.
  const plays = (p, mode, ms) => until(p, m => { const s = window.__carrots && window.__carrots.state(); return !!s && s.up && (!m || s.mode === m); }, mode, ms);
  const idle = (p, ms = 20000) => until(p, () => { const s = window.__carrots.state(); return !window.__carrots.busy() && (s.count < s.goal || s.again); }, null, ms);

  const board = async (browser, opts = {}) => {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 1366, height: 768 } }, opts)), page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    await page.evaluate(() => window.__board21.openWidget('carrots'));
    await must(until(page, () => !!window.__carrots && window.__carrots.screen(), null, 15000), 'Carrots opening on its first screen');
    return { ctx, page, errors };
  };
  const sizeTo = async (p, w, h) => {
    await p.evaluate(([k, w, h]) => { const b = window.__board21; b.setMaximized(k, w === 'fill'); if (w !== 'fill') b.setRect(k, { x: 40, y: 40, w, h: h + 40 }); b.focusWin(k); }, [K, w, h]);
    await must(until(p, ([w, h]) => (w === 'fill' ? innerWidth > 1000 : innerWidth === w && innerHeight === h), [w, h]), `the window at ${w} × ${h}`);
    await p.waitForTimeout(150);
  };
  // Start, with these settings, by the same way the settings screen's Start takes. A mode that plays makes way for a new page.
  const start = async (p, mode, o = {}, how = 'new', empty = false) => {
    await F(p).evaluate(([s, how, empty]) => { window.__was = !!window.__carrots.state().mode; window.Carrots.host.begin(s, how, empty); }, [Object.assign({ mode }, o), how, empty]);
    await must(eventually(async () => await F(p).evaluate(() => !window.__was) && await plays(p, mode, 200), 15000), `${mode} starting`);
  };
  // Tap the window as a class does: away from its buttons and boxes.
  const tap = async (p, n = 1) => {
    const b = await tf(p).locator('#win').boundingBox();
    for (let i = 0; i < n; i++) await p.mouse.click(b.x + b.width / 2, b.y + b.height * .36);
  };
  const back = p => tf(p).locator('#back').click(), again = p => tf(p).locator('#again').click();
  const plain = s => String(s).toUpperCase().replace(/[\s/]/g, '');

  // What's wrong with what the class sees: text cut off, out of the window, under a button, or too small. And all of it.
  const look = p => F(p).evaluate(() => {
    const W = innerWidth, H = innerHeight, bad = [], win = document.getElementById('win');
    const seen = e => { for (let n = e; n && n !== document.body; n = n.parentElement) { const s = getComputedStyle(n); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < .05) return false; } return true; };
    const buttons = ['back', 'again'].map(id => document.getElementById(id)).filter(b => !b.hidden && !b.disabled).map(b => [b.id, b.getBoundingClientRect()]);
    const texts = [], done = new Set(), walk = document.createTreeWalker(win, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const n = walk.currentNode, e = n.parentElement.closest('text') || n.parentElement;
      if (!n.data.trim() || done.has(e) || !seen(e)) continue;
      done.add(e);
      const said = e.textContent.replace(/\s+/g, ' ').trim(), range = document.createRange(); range.selectNodeContents(e);
      const r = range.getBoundingClientRect(), size = parseFloat(getComputedStyle(e).fontSize) * (e instanceof SVGElement ? (e.getScreenCTM() || { d: 1 }).d : 1);
      if (e.closest('button')) { if (e.scrollWidth > e.clientWidth + 1) bad.push(`“${said}” is cut off`); continue; }
      texts.push(said);
      if (r.width < 1) continue;
      if (r.left < -1.5 || r.top < -1.5 || r.right > W + 1.5 || r.bottom > H + 1.5) bad.push(`“${said}” is out of the window`);
      const cs = getComputedStyle(e);
      if (cs.overflowX === 'hidden' && !(e instanceof SVGElement) && e.scrollWidth > e.clientWidth + 1 && cs.display !== 'inline') bad.push(`“${said}” is cut off`);
      if (size < 8.5 && !e.closest('[data-small]')) bad.push(`“${said}” is ${size.toFixed(1)} px`);
      for (const [id, b] of buttons) if (Math.min(r.right, b.right) - Math.max(r.left, b.left) > 3 && Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top) > 3) bad.push(`“${said}” is under #${id}`);
    }
    for (const [id, b] of buttons) if (b.left < 0 || b.top < 0 || b.right > W + .5 || b.bottom > H + .5) bad.push(`#${id} is out of the window`);
    const x = window.__carrots.state().extra || {};
    return { bad: [...new Set(bad)], text: texts.join(' ') + ' ' + (x.painted || '') };
  });

  const LONG = 'A picnic outside with music, games, and popcorn for everyone!';

  // The widget by itself in a page (the SDK on its own), at any size, with something playing when recent has it. many: a
  // list of 67 modes, made of the ones here over and over.
  const alone = async (browser, w, h, { lang = 'en', dark = false, many = false, recent = null } = {}) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: dark ? 'dark' : 'light' }), page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    if (many) {
      await ctx.addInitScript(() => {
        let list;
        Object.defineProperty(window, 'CARROTS_LIST', { configurable: true, get: () => list, set: l => {
          for (let i = 0; l.MODES.length < 67; i++) { const m = { ...l.MODES[i], key: 'x-' + i }; l.MODES.push(m); l.byKey[m.key] = m; }
          list = l;
        } });
      });
      await page.route(/\/pics\/x-/, r => r.fulfill({ path: path.join(ROOT, 'widgets/carrots/pics/moon.webp') }));
      await page.route(/\/modes\/x-/, r => r.fulfill({ path: path.join(ROOT, 'widgets/carrots/modes/moon.js') }));
    }
    if (recent) await ctx.addInitScript(r => { try { localStorage['21board:standalone:carrots'] ||= JSON.stringify({ data: null, config: { mode: r[0], modes: {}, words: {}, sound: 'on', recent: r } }); } catch (e) { /* no storage here */ } }, recent);
    await page.goto(BASE + 'widgets/carrots/index.html#b21-bare&b21-lang=' + lang);
    await must(eventually(() => page.evaluate(() => !!window.__carrots && (window.__carrots.screen() || window.__carrots.state().up))), 'Carrots on its own');
    await page.addStyleTag({ content: '[data-b21-chrome], [data-b21-note] { display: none !important; }' });
    if (recent) await page.evaluate(() => { const m = document.querySelector('select[data-b21-chrome]'); m.value = 'choose'; m.dispatchEvent(new Event('change')); });
    await must(eventually(() => page.evaluate(() => window.__carrots.screen())), 'the first screen');
    return { ctx, page, errors, q: s => page.locator('#crScreen').locator(s) };
  };
  const stored = p => p.evaluate(() => JSON.parse(localStorage['21board:standalone:carrots']));
  // What's wrong with a screen: words cut off, broken inside a word, too small, or out of the window, and buttons too small
  // to tap or under another.
  const fits = p => p.evaluate(() => {
    const root = document.getElementById('crScreen').shadowRoot, bad = [], W = innerWidth, H = innerHeight, shown = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
    const box = root.querySelector('.screen'), scrolls = e => e.closest('.ls, .hits, .sb, .chs');
    if (box.scrollWidth > box.clientWidth + 1 || box.scrollHeight > box.clientHeight + 1) bad.push('the screen is bigger than the window');
    for (const s of root.querySelectorAll('.ls, .hits, .sb')) if (shown(s) && s.scrollWidth > s.clientWidth + 1) bad.push(`.${s.className} scrolls sideways`);
    for (const e of root.querySelectorAll('h1, h2, p, span, small, button, input, select')) {
      if (!shown(e) || e.closest('.sr')) continue;
      const r = e.getBoundingClientRect(), own = [...e.childNodes].filter(n => n.nodeType === 3 && n.data.trim()), said = (e.textContent || e.placeholder || e.getAttribute('aria-label') || '').trim().slice(0, 40), name = `“${said}”`;
      if (own.length || e.matches('input')) {
        if (parseFloat(getComputedStyle(e).fontSize) < 13.9) bad.push(`${name} is ${getComputedStyle(e).fontSize}`);
        if (!e.matches('input') && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') bad.push(`${name} is cut off`);
        if (e.matches('input[placeholder]') && !e.value) { const c = document.createElement('canvas').getContext('2d'), s = getComputedStyle(e); c.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; if (c.measureText(e.placeholder).width > e.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) + 1) bad.push(`${name} doesn’t fit its box`); }
        for (const n of own) for (const w of n.data.matchAll(/[\p{L}\p{N}’]+/gu)) { const g = document.createRange(); g.setStart(n, w.index); g.setEnd(n, w.index + w[0].length); if (g.getClientRects().length > 1) bad.push(`“${w[0]}” breaks`); }
      }
      if (!scrolls(e) && (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1)) bad.push(`${name} is out of the window`);
      if (e.matches('button, select, .tx, .stp input') && (r.width < 43.5 || r.height < 41.5)) bad.push(`${name} is ${Math.round(r.width)} × ${Math.round(r.height)}`);
      if (e.matches('button') && !scrolls(e)) { const top = root.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (top !== e && !e.contains(top)) bad.push(`${name} is under something`); }
    }
    const slot = root.querySelector('.pvf, .lvf'); if (shown(slot) && !slot.closest('.S') && slot.clientHeight < 60) bad.push(`the mode has ${slot.clientHeight} px`);
    return bad;
  });

  // ---- What only one mode does, tested in its own suite, on its own board
  const extra = async p => (await state(p)).extra;
  const OWN = {
    // Where I tap: the bubble that's tapped pops, in two tabs, and ‹ brings back the last one.
    'bubble-wrap': async ({ ctx, page, check, m }) => check('pops where the teacher taps, in two tabs', async wrong => {
      await start(page, m.key, { goal: 6, opts: { order: 'tap' } }); await sizeTo(page, 560, 420);
      const two = await ctx.newPage(); two.on('pageerror', e => wrong.push('second tab: ' + e.message));
      await two.goto(BASE); await boardUp(two); await must(plays(two, m.key), 'the bubbles in the second tab');
      const b = await tf(page).locator('#win').boundingBox(), at = async (x, y) => page.mouse.click(b.x + b.width * x, b.y + b.height * y);
      const is = async (what, want) => { for (const [tab, p] of [['', page], ['second tab: ', two]]) if (!await until(p, w => window.__carrots.state().extra.popped.join() === w, want)) wrong.push(`${tab}${what}: ${(await extra(p)).popped}`); };
      await at(.84, .75); await is('the last bubble', '5'); await at(.5, .25); await is('one in the middle', '5,1');
      await back(page); await is('‹', '5'); await at(.16, .25); await is('the first bubble', '5,0');
      await two.close();
    }),
    // Each carrot stays on the windowsill with what it earned, until the settings' Clear switch.
    'carrot-patch': async ({ ctx, page, check, m }) => check('each carrot stays on the windowsill, in two tabs', async wrong => {
      await start(page, m.key, { goal: 3, reward: 'own', words: { reward: 'Pizza' } });
      const two = await ctx.newPage(); two.on('pageerror', e => wrong.push('second tab: ' + e.message));
      await two.goto(BASE); await boardUp(two); await must(plays(two, m.key), 'the planter in the second tab');
      await tap(page, 3); await must(idle(page), 'the ending'); await again(page);
      if (!await until(two, () => (window.__carrots.state().extra.sill.slice(-1)[0] || {}).words === 'Pizza')) wrong.push('no carrot on the sill in the second tab');
      await two.close();
      await start(page, m.key, { goal: 3 }, 'going', true);
      if ((await extra(page)).sill.length) wrong.push('a carrot is still there after Clear');
    }),
    // The first station can have the finish line's own words, and shows them where the finish line's place is too small.
    'rocket': async ({ page, check, m }) => check('names the first station as the finish line, in the smallest window', async wrong => {
      await start(page, m.key, { goal: 3, reward: 'own', words: { reward: 'Pizza party', st1: 'Pizza party' }, opts: { look: 'go' } }); await sizeTo(page, 200, 160);
      const panel = () => F(page).evaluate(() => [...document.querySelectorAll('#rkPanel text')].map(e => e.textContent.trim()).join());
      if (!await eventually(async () => /^Pizza party,/.test(await panel()))) wrong.push(`the stations are ${await panel()}`);
    }),
    // The pet and its name are the same in two tabs. A new egg puts it on the shelf, and the next one is another pet.
    'egg-hatch': async ({ ctx, page, check, m }) => check('the class names the pet, and it joins the shelf, in two tabs', async wrong => {
      await start(page, m.key, { goal: 3, opts: { pet: 'owl' } });
      const two = await ctx.newPage(); two.on('pageerror', e => wrong.push('second tab: ' + e.message));
      await two.goto(BASE); await boardUp(two); await must(plays(two, m.key), 'the egg in the second tab');
      await tap(page, 3); await must(idle(page), 'the ending');
      await tf(page).locator('#name').fill('Hoot');
      if (!await until(two, () => window.__carrots.state().extra.name === 'Hoot' && window.__carrots.state().extra.kind === 'owl')) wrong.push('another pet or name in the second tab');
      await again(page);
      if (!await until(two, () => window.__carrots.state().extra.shelf.slice(-1).map(p => p.kind + p.name).join() === 'owlHoot')) wrong.push('no owl on the shelf in the second tab');
      const next = [(await extra(page)).kind, (await extra(two)).kind];
      if (next[0] !== next[1] || next[0] === 'owl') wrong.push(`the next pets are ${next}`);
      await two.close();
      // A name goes with its pet: not to the next one, whichever way it comes.
      await tap(page, 3); await must(idle(page), 'the second ending'); await tf(page).locator('#name').fill('Pip');
      await until(page, () => Carrots.kept().name === 'Pip');
      await start(page, m.key, { goal: 3 }, 'back'); await must(idle(page), 'the egg from Recent');
      if ((await extra(page)).name !== 'Pip') wrong.push(`the pet from Recent is “${(await extra(page)).name}”`);
      await ZC.choose(page, 'Start over', K); await must(until(page, () => window.__carrots.state().count === 0), 'Start over'); await tap(page, 3); await must(idle(page), 'the third ending');
      if ((await extra(page)).name) wrong.push(`the next pet is already “${(await extra(page)).name}”`);
    }),
    // One loop draws it, however many rounds it has had.
    'firefly-jar': async ({ page, check, m }) => check('one loop, after many rounds', async wrong => {
      await start(page, m.key, { goal: 4 });
      const rate = () => F(page).evaluate(async () => { const was = window.requestAnimationFrame; let n = 0, frames = 0; window.requestAnimationFrame = f => { n++; return was(f); }; await new Promise(res => { const t = () => (++frames > 30 ? res() : was(t)); was(t); }); window.requestAnimationFrame = was; return n / 30; });
      for (let i = 0; i < 3; i++) { for (let n = 1; n <= 4; n++) { await tap(page); await idle(page); } await again(page); await idle(page); }
      let r = 0;
      if (!await eventually(async () => (r = await rate()) < 1.2, 5000)) wrong.push(`${r.toFixed(1)} draws for each frame`);
    }),
    // The flower goes to the windowsill, in two tabs, and the next seed is another flower.
    garden: async ({ ctx, page, check, m }) => check('each flower stays on the windowsill, in two tabs', async wrong => {
      await start(page, m.key, { goal: 2, opts: { flower: 'poppy' } }, 'new', true);
      const two = await ctx.newPage(); two.on('pageerror', e => wrong.push('second tab: ' + e.message));
      await two.goto(BASE); await boardUp(two); await must(plays(two, m.key), 'the garden in the second tab');
      await tap(page, 2); await must(idle(page), 'the ending'); await again(page);
      for (const [tab, p] of [['', page], ['second tab: ', two]]) if (!await until(p, () => window.__carrots.state().extra.sill.join() === 'poppy')) wrong.push(tab + 'on the sill: ' + (await extra(p)).sill);
      const next = [(await extra(page)).kind, (await extra(two)).kind];
      if (next[0] !== next[1] || next[0] === 'poppy') wrong.push(`the next flowers are ${next}`);
      await two.close();
    }),
    // The squares the class calls clear in two tabs, and are still clear in a window that opens later. ‹ brings one back.
    'fog-of-war': async ({ ctx, page, check, m }) => check('the square the class calls clears, in two tabs', async wrong => {
      await start(page, m.key, { goal: 6 });
      const open = async () => { const p = await ctx.newPage(); p.on('pageerror', e => wrong.push('another tab: ' + e.message)); await p.goto(BASE); await boardUp(p); await must(plays(p, m.key), 'the map in another tab'); return p; };
      const two = await open();
      const is = async (what, want, pages = [page, two]) => { for (const p of pages) if (!await until(p, l => window.__carrots.state().extra.cleared.join() === l, want)) wrong.push(`${what}: ${(await extra(p)).cleared}, not ${want}`); };
      const called = [5, 0, 3];
      for (const i of called) {
        const x = await extra(page), b = await tf(page).locator('#win').boundingBox(), [left, top] = x.squares[i];
        await page.mouse.click(b.x + left + x.size / 2, b.y + top + x.size / 2); await must(idle(page), 'a square');
      }
      await is('three calls', called.join());
      await tap(page); await must(idle(page), 'the parrot’s own pick');
      const all = (await extra(page)).cleared.join(); await is('a tap anywhere', all);
      const three = await open(); await is('a window opened later', all, [three]);
      await back(page); await is('‹', all.split(',').slice(0, -1).join(), [page, two, three]);
      await two.close(); await three.close();
    }),
    // A new potato leaves the last one's portrait on the wall, and has the next number.
    'fancy-potato': async ({ page, check, m }) => check('each potato’s portrait stays on the wall', async wrong => {
      await start(page, m.key, { goal: 3 });
      const was = (await extra(page)).hall.length;
      await tap(page, 3); await must(idle(page), 'the ending'); await again(page);
      const x = await extra(page);
      if (x.hall.length !== was + 1 || x.hall[was] !== 3 || x.round !== was + 1) wrong.push(`the wall is ${x.hall}, and this is potato ${x.round}`);
    }),
    // The teacher's own points stay, in two tabs. ‹ takes back whichever point came last, at 0 too, and Start over takes all.
    'class-vs-me': async ({ ctx, page, check, m }) => check('the teacher scores too, in two tabs', async wrong => {
      await start(page, m.key, { goal: 5, opts: { lead: '2' }, words: { name: 'Ms. Lee' } });
      const two = await ctx.newPage(); two.on('pageerror', e => wrong.push('second tab: ' + e.message));
      await two.goto(BASE); await boardUp(two); await must(plays(two, m.key), 'the race in the second tab');
      const mug = () => tf(page).locator('#mebtn').click();
      const is = async (what, me, count) => {
        for (const [tab, p] of [['', page], ['second tab: ', two]]) if (!await until(p, ([a, b]) => { const s = window.__carrots.state(); return s.extra.me === a && s.count === b && s.extra.name === 'Ms. Lee'; }, [me, count])) wrong.push(`${tab}${what}: ${(await extra(p)).me} to ${(await state(p)).count}`);
      };
      for (let i = 0; i < 3; i++) await mug();
      await is('three taps on the mug, and it naps 2 ahead', 2, 0);
      await back(page); await is('‹ at 0', 1, 0);
      await tap(page); await is('a point for the class', 1, 1);
      await back(page); await is('‹ after the class’s point', 1, 0);
      await mug(); await tap(page); await ZC.choose(page, 'Start over', K); await is('Start over', 0, 0);
      await mug(); await tap(page, 5); await must(idle(page), 'the ending'); await again(page); await is('Race again', 0, 0);
      await two.close();
    }),
    // The usual stops, the teacher's own in any of the ways they're typed, and none.
    elevator: async ({ page, check, m }) => check('stops where the teacher says', async wrong => {
      const at = async o => { await start(page, m.key, Object.assign({ goal: 20 }, o)); return (await extra(page)).stops.map(s => s.join(' ')).join(); };
      const all = [await at({}), await at({ words: { stop1: '12: Reading', stop3: '3 Snack' } }), await at({ words: { stop2: 'Snack' } }), await at({ opts: { stops: false } })];
      if (all.join(' / ') !== [['elevator.stop1', 'elevator.stop2', 'elevator.stop3'].map(k => EN.t(k)).join(), '3 Snack,12 Reading', '10 Snack', ''].join(' / ')) wrong.push(all.join(' / '));
    }),
    // A tap on a tower's number moves the crane. Each tower keeps its floors, a finished one leaves a star, and two tabs agree.
    skyline: async ({ ctx, page, check, m }) => check('each tower keeps its floors and stars, in two tabs', async wrong => {
      await start(page, m.key, { goal: 3, opts: { towers: '4' } }, 'new', true);
      const two = await ctx.newPage(); two.on('pageerror', e => wrong.push('second tab: ' + e.message));
      await two.goto(BASE); await boardUp(two); await must(plays(two, m.key), 'the city in the second tab');
      const city = [[0, 0], [0, 0], [0, 0], [0, 0]], tower = n => tf(page).locator('.lob').nth(n - 1).click();
      const is = async (what, active) => {
        for (const [tab, p] of [['', page], ['second tab: ', two]]) {
          const ok = await until(p, ([a, t]) => { const x = window.__carrots.state(); return x.extra.active === a && x.count === JSON.parse(t)[a - 1][0] && JSON.stringify(x.extra.towers) === t; }, [active, JSON.stringify(city)]);
          if (!ok) wrong.push(`${tab}${what}: ${JSON.stringify((await extra(p)).towers)}, tower ${(await extra(p)).active}, ${(await state(p)).count}`);
        }
      };
      await tap(page, 2); city[0][0] = 2; await is('two floors', 1);
      await tower(3); await is('an empty tower', 3);
      await tap(page, 3); await must(idle(page), 'the ending'); city[2] = [3, 0]; await is('a finished tower', 3);
      await again(page); city[2] = [0, 1]; await is('a new tower', 3);
      await tower(1); await is('back to the first', 1);
      await page.keyboard.press('2'); await is('by a key', 2);
      await two.close();
      // The settings' Clear switch: every tower and star, and the floors of the one the class is on.
      await tap(page); await start(page, m.key, { goal: 3, opts: { towers: '4' } }, 'going', true);
      const x = await state(page);
      if (x.count || x.extra.active !== 1 || x.extra.towers.flat().some(Boolean)) wrong.push(`${JSON.stringify(x.extra.towers)} and ${x.count} after Clear`);
    })
  };

  return [
  ['Carrots: a new window, the two screens, and Start', async browser => {
    const { ctx, page, errors } = await board(browser);
    const f = tf(page), V = LIST.byKey.volcano, [low, usual, most] = V.goal, big = V.goalBy.count.number[1];
    // Every mode is in the list once, under its category, with its name and picture.
    const list = await F(page).evaluate(async () => {
      const root = document.getElementById('crScreen').shadowRoot, all = [...root.querySelectorAll('.li')];
      await Promise.all(all.map(t => { const i = t.querySelector('img'); i.loading = 'eager'; return i.decode().catch(() => {}); }));
      return { title: root.querySelector('h1').textContent, mark: root.querySelector('.mark svg').getBoundingClientRect().width, close: [...root.querySelectorAll('.h.pick button')].length, cats: [...root.querySelectorAll('.lh')].map(x => x.textContent),
        chips: [...root.querySelectorAll('.cp')].map(x => x.textContent), rows: all.map(t => [t.dataset.mode, t.querySelector('span').textContent, t.querySelector('img').naturalWidth]) };
    });
    const cats = LIST.CATS.filter(c => LIST.MODES.some(m => m.cat === c.key)), order = cats.flatMap(c => LIST.MODES.filter(m => m.cat === c.key)), names = cats.map(c => EN.t(c.label)).join();
    ok(list.title === EN.t('choose') && list.mark > 15 && list.close === 2 && list.cats.join() === names && list.chips.join() === names && list.rows.map(t => t[0]).join() === order.map(m => m.key).join() && order.length === LIST.MODES.length,
      `a new window opens on every mode, by category, under the title and the widget's own icon, with nothing to close (${JSON.stringify(list).slice(0, 300)})`);
    ok(list.rows.every(([k, name, w]) => name === EN.t(LIST.byKey[k].name) && w > 100), `each has its mode's name and picture (${list.rows.filter(t => t[2] <= 100).map(t => t[0]) || 'all'})`);
    // A tap shows the mode beside the list, with its line. Choose opens its settings, and back. Nothing is saved yet.
    await page.evaluate(k => window.__board21.setRect(k, { x: 40, y: 40, w: 200, h: 200 }), K);
    ok(await until(page, () => innerWidth >= 700 && innerHeight >= 500), 'the smallest window grows while a screen shows');
    await f.locator('.li[data-mode="volcano"]').click();
    ok(await f.locator('.pvb h2').textContent() === EN.t('mode.volcano') && await f.locator('.pvb p').textContent() === EN.t('mode.volcano.say') && await f.locator('.li[aria-current="true"]').count() === 1, 'a tap on a mode shows it beside the list, with its line');
    await f.locator('.pvb .go').click();
    const box = f.locator('.stp input');
    ok(await f.locator('h1').textContent() === EN.t('mode.volcano') && await box.inputValue() === String(V.goal[1]), 'Choose opens its settings, with its usual goal');
    await f.locator('.lvh button').first().click();
    ok(await f.locator('.li[aria-current="true"]').getAttribute('data-mode') === 'volcano', 'Back comes back to the same row');
    await f.locator('.pvb .go').click();
    ok(!(await saved(page)) && !(await conf(page)), 'nothing is saved before Start');
    // The goal: − and +, a quick one, typed, and kept in the mode's range, which an option can change.
    const less = f.locator('.stp button').nth(0), plus = f.locator('.stp button').nth(1);
    await plus.click(); await plus.click(); await less.click();
    const g1 = await box.inputValue();
    await box.fill('9999'); await box.blur(); const g2 = await box.inputValue();
    await f.locator('[data-goal="20"]').click(); const g0 = await box.inputValue();
    await f.locator('[data-value="number"]').click(); const g3 = await box.inputValue();
    await plus.click(); const g4 = await box.inputValue();
    await f.locator('[data-value="steps"]').click(); await box.fill(String(low)); await box.blur();
    ok([g1, g2, g0, g3, await box.inputValue()].join() === [usual + 1, most, 20, big, low].join() && +g4 > big, `the goal goes up and down, takes a typed number, and stays in range (${[g1, g2, g0, g3, g4]})`);
    // The finish line: a ready-made one, then the teacher's own words.
    await f.locator('[data-reward="movie"]').click();
    const chip = await f.locator('[data-reward][aria-pressed="true"]').textContent();
    await f.locator('.own').fill('  Slime Friday  ');
    ok(await f.locator('.fl', { hasText: EN.t('reward') }).count() === 1 && chip === EN.t('reward.movie') && await f.locator('[data-reward][aria-pressed="true"]').count() === 0, `one finish line at a time: a ready-made one, or the box (${chip})`);
    await f.locator('[data-value="stars"]').click();
    ok(await f.locator('.start').isVisible(), 'Start is in view');
    await f.locator('.start').click();
    await must(plays(page, 'volcano'), 'the volcano playing');
    const c = await conf(page), d = await saved(page), s = await state(page), v = c.modes.volcano;
    ok(c.mode === 'volcano' && v.goal === low && v.reward === 'own' && c.words.volcano.reward === 'Slime Friday' && v.opts.erupt === 'stars' && c.recent.join() === 'volcano',
      `Start saves the mode, its goal, finish line, and options, and puts it in Recent (${JSON.stringify(c)})`);
    ok(d.runs.volcano.count === 0 && d.runs.volcano.seed > 0 && s.count === 0 && s.goal === low && s.reward === 'Slime Friday', `it starts at 0 (${JSON.stringify(d)})`);
    ok(await until(page, () => innerWidth === 200 && innerHeight === 160), 'the window goes back to its own size');
    ok(await page.evaluate(k => window.__board21.state.wins.get(k).subtitle, K) === EN.t('mode.volcano'), 'the title bar names the mode');
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  // Alone in a page of its own, so the window can be any size, with a list as long as it will be one day: 67 modes.
  ['Carrots: the list with 67 modes: categories, search, Surprise me, and the keyboard', async browser => {
    const { ctx, page, q, errors } = await alone(browser, 720, 530, { many: true, recent: ['moon', 'volcano', 'long-cat', 'elevator', 'decrypt'] });
    ok(await q('.li').count() === 72 && await q('.li').first().getAttribute('data-mode') === 'moon' && await q('.lh').first().textContent() === EN.t('recent') && (await q('.li[aria-current="true"]').getAttribute('data-in')) === 'recent', 'Recent is at the top of the list, newest first, and the mode that plays is the one shown');
    // Each category's button brings its heading to the top, down the list and back up, and is marked. So does scrolling.
    const at = () => page.evaluate(() => { const r = document.getElementById('crScreen').shadowRoot, l = r.querySelector('.ls'), top = l.getBoundingClientRect().top; return { on: (r.querySelector('.cp[aria-current="true"]') || { dataset: {} }).dataset.cat, top: [...l.children].filter(s => s.getBoundingClientRect().top <= top + 2).pop().dataset.cat, end: l.scrollTop + l.clientHeight >= l.scrollHeight - 2, seen: [...l.children].filter(s => { const y = s.getBoundingClientRect().top - top; return y > -2 && y < l.clientHeight - 60; }).map(s => s.dataset.cat) }; });
    const wrong = [];
    for (const k of ['silly', 'journey', 'goal', 'music', 'team', 'recent']) {
      await q(`.cp[data-cat="${k}"]`).click();
      if (!await eventually(async () => { const a = await at(); return a.on === k && (a.top === k || a.end) && a.seen.includes(k); }, 3000)) wrong.push(k + ' ' + JSON.stringify(await at()));
    }
    await q('.ls').hover(); await page.mouse.wheel(0, 1500);
    if (!await eventually(async () => { const a = await at(); return a.on !== 'recent' && a.on === a.top; }, 3000)) wrong.push('scrolled ' + JSON.stringify(await at()));
    ok(!wrong.length, 'a category’s button goes to its part of the list, and scrolling marks it: ' + (wrong.join(' | ') || 'all'));
    // The last row can be reached, and shows.
    const last = q('.li').last(); await last.scrollIntoViewIfNeeded(); await last.click();
    ok(await last.getAttribute('aria-current') === 'true' && await q('.pvb h2').textContent() === await last.locator('span').textContent(), 'the last mode of 67 can be reached and shown');
    // A mode whose line isn't written yet shows none.
    await page.evaluate(() => { delete window.CARROTS_WORDS['mode.elevator.say']; });
    await q('.li[data-mode="elevator"]').last().click();
    ok(await q('.pvb h2').textContent() === EN.t('mode.elevator') && !await q('.pvb p').isVisible(), 'a mode with no line yet shows its name alone');
    await last.click();
    // The keyboard: Tab goes to the list once, the arrows go along it, and Enter shows a mode.
    await page.keyboard.press('Home'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowUp'); await page.keyboard.press('Enter');
    const kb = await q('.li[aria-current="true"]').getAttribute('data-mode');
    await page.keyboard.press('Tab');
    const next = await page.evaluate(() => document.getElementById('crScreen').shadowRoot.activeElement.className);
    ok(kb === 'volcano' && next === 'go' && await q('.li[tabindex="0"]').count() === 1, `with a keyboard, the arrows go along the list, Enter shows a mode, and Tab goes on to Choose (${kb}, ${next})`);
    // Search: the start of any word in the name, the line, or the category.
    const hits = () => q('.hit').evaluateAll(all => all.map(b => b.dataset.mode).filter(k => !/^x-/.test(k)));
    const scroll = await page.evaluate(() => { const l = document.getElementById('crScreen').shadowRoot.querySelector('.ls'); l.scrollTop = 1000; return l.scrollTop; }); await page.waitForTimeout(100);
    await q('[data-find]').click();
    const all = await q('.hit').count();
    await page.keyboard.type('mar'); const byName = await hits();
    await q('.sf input').fill('magma'); const byLine = await hits(), t0 = Date.now();
    await q('.sf input').fill(EN.t('cat.calm').toUpperCase()); const byCat = await hits();
    await q('.sf input').fill('zzz'); const none = await q('.none').textContent();
    ok(all === 67 && byName[0] === 'marble-jar' && byLine.join() === 'volcano' && byCat.join() === LIST.MODES.filter(m => m.cat === 'calm').map(m => m.key).join() && none === EN.t('search.none') && await q('[role="status"]').last().textContent() === none && Date.now() - t0 < 2500,
      `Search finds a mode by its name, its line, or its category, and says when there’s none (${byName} / ${byLine} / ${byCat} / ${none})`);
    await page.keyboard.press('Escape');
    const kept = await page.evaluate(() => document.getElementById('crScreen').shadowRoot.querySelector('.ls').scrollTop);
    ok(await q('.ls').isVisible() && !await q('.sf').isVisible() && await page.evaluate(() => window.__carrots.screen()) && kept > 900 && kept === scroll, `Escape closes the search, and the list is back where it was (${kept})`);
    // A result opens its settings, and Back comes back to the results.
    await q('[data-find]').click(); await q('.sf input').fill('egg'); await q('.hit[data-mode="egg-hatch"]').click();
    const h1 = await q('h1').textContent(); await q('.lvh button').first().click();
    ok(h1 === EN.t('mode.eggHatch') && await q('.sf input').inputValue() === 'egg' && (await hits()).includes('egg-hatch'), 'a result opens its settings, and Back comes back to the results');
    await page.keyboard.press('Escape');
    // Surprise me: the settings of one that isn't in Recent, and Another gives another.
    const got = new Set();
    await q('.h.pick .sup').click();
    for (let i = 0; i < 6; i++) { got.add(await q('.lvf > img').getAttribute('src')); await q('.lvh .sup').click(); }
    ok(got.size > 2 && ![...got].some(s => /(moon|volcano|long-cat|elevator|decrypt)\./.test(s)) && !(await stored(page)).config.modes.volcano, `Surprise me opens the settings of a mode that isn’t in Recent, and Another one more (${[...got]})`);
    await q('.lvh button').first().click(); await page.keyboard.press('Escape');
    ok(await eventually(() => page.evaluate(() => !window.__carrots.screen() && window.__carrots.state().mode === 'moon')), 'closed, the mode that was playing still is');
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
    // In another language, the words are found in it, and in English.
    const uk = await alone(browser, 720, 530, { lang: 'uk' });
    await uk.q('[data-find]').click();
    const found = async s => { await uk.q('.sf input').fill(s); return (await uk.q('.hit').evaluateAll(all => all.map(b => b.dataset.mode))).join(); };
    const words = [await found(UK.t('mode.volcano').slice(0, 4)), await found('volc'), await found(UK.t('cat.calm').toLowerCase())];
    ok(words[0] === 'volcano' && words[1] === 'volcano' && words[2] === LIST.MODES.filter(m => m.cat === 'calm').map(m => m.key).join(), `in Ukrainian, Search finds Ukrainian words and English ones (${words.join(' / ')})`);
    await uk.ctx.close();
  }],

  ['Carrots: the mode that plays on the two screens', async browser => {
    const { ctx, page, errors } = await board(browser, { serviceWorkers: 'block' });   // (its copy of preview.html would answer in place of the sealed one below)
    const f = tf(page), pre = () => page.frames().filter(x => /carrots\/preview\.html/.test(x.url()) && !x.isDetached());
    const now = async () => { const p = pre(); if (p.length !== 1) return null; return p[0].evaluate(() => { const c = window.__carrots; return c && { ...c.state(), w: innerWidth, focus: document.hasFocus() }; }).catch(() => null); };
    const showing = (test, ms = 15000) => eventually(async () => { const s = await now(); return !!s && s.up && await f.locator('iframe.on').count() === 1 && test(s); }, ms);
    const first = LIST.MODES.find(m => m.cat === LIST.CATS.find(c => LIST.MODES.some(x => x.cat === c.key)).key).key;
    ok(await showing(s => s.mode === first && s.count > 0), 'the first mode plays beside the list by itself');
    // Another one takes its place. It goes to the goal, and starts again.
    await f.locator('.li[data-mode="moon"]').click();
    ok(await showing(s => s.mode === 'moon' && s.goal === 6), 'another mode takes its place, one at a time');
    await must(eventually(async () => { const p = pre()[0]; return p && await p.evaluate(() => { if (!window.__carrots.state().up) return false; Carrots.setCount(5); return true; }); }), 'the moon at 5');
    ok(await showing(s => s.count === 6 && s.again) && await showing(s => s.run.round === 1), 'it reaches the goal and starts again');
    ok((await now()).sound === 'off' && await pre()[0].evaluate(() => !Carrots.snd.ctx) && !(await saved(page)) && !(await conf(page)), 'it makes no sound and saves nothing');
    // The settings: the same mode, as they are set. A new finish line shows the goal, with its words.
    await f.locator('.pvb .go').click();
    ok(await showing(s => s.mode === 'moon' && s.goal === 10 && s.count >= 5), 'the settings show the mode with its goal, part of the way');
    await f.locator('.own').click(); await page.keyboard.type('Sock');
    ok(await showing(s => s.reward === 'Sock' && s.count === 10 && s.again), 'new words for the finish line show at the goal');
    // The goal stays long enough to read, and no longer.
    const at0 = Date.now(); await must(showing(s => s.run.round === 1 || !s.again, 9000), 'the next round');
    ok(Date.now() - at0 > 1800, `it stays at the goal long enough to read (${Date.now() - at0} ms)`);
    // It starts over by itself, and the box keeps the keyboard.
    ok(await showing(s => s.run.round === 1), 'and it plays on from there');
    await page.keyboard.type('s!');
    ok(await f.locator('.own').inputValue() === 'Socks!' && !(await now() || {}).focus, 'the box keeps the keyboard all along');
    await f.locator('.stp button').nth(1).click();
    ok(await showing(s => s.goal === 11 && s.count < 11), 'a new goal shows part of the way there');
    // None once the screen closes, or while the page is hidden.
    await F(page).evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => window.__hide }); window.__hide = true; document.dispatchEvent(new Event('visibilitychange')); });
    ok(await eventually(async () => !pre().length), 'none plays while the window is hidden');
    await F(page).evaluate(() => { window.__hide = false; document.dispatchEvent(new Event('visibilitychange')); });
    ok(await showing(s => s.goal === 11), 'and it’s back once it shows');
    // A mode with words along its top edge plays below the title.
    await f.locator('.lvh button').first().click(); await f.locator('.li[data-mode="final-drive"]').last().click(); await f.locator('.pvb .go').click();
    const drive = await showing(s => s.mode === 'final-drive'), [title, top, tall] = await F(page).evaluate(() => { const r = document.getElementById('crScreen').shadowRoot, y = q => r.querySelector(q).getBoundingClientRect(); return [y('.lvh').bottom, y('iframe.on').top, y('iframe.on').height].map(Math.round); });
    ok(drive && top >= title && tall > 120, `the title covers none of a mode’s own words (${title}, ${top}, ${tall})`);
    await f.locator('.lvh button').first().click(); await f.locator('.li[data-mode="moon"]').last().click(); await f.locator('.pvb .go').click();
    await f.locator('.start').click(); await must(plays(page, 'moon'), 'the moon');
    ok(await eventually(async () => !pre().length) && (await saved(page)).runs.moon.count === 0, 'none is left once it starts');
    // Reduce motion: the list has the picture, and the settings have the mode, standing still.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await ZC.choose(page, 'Choose a Carrot…', K); await page.waitForTimeout(900);
    const calm = [pre().length, await f.locator('.pvf img').count()];
    await f.locator('.pvb .go').click();
    ok(await showing(s => s.rm && s.count > 0), 'with Reduce motion, the settings show a step');
    const n = (await now()).count; await page.waitForTimeout(1700);   // (a step comes every 1.2 s, where one comes)
    ok(calm.join() === '0,1' && (await now()).count === n, `with Reduce motion, the list has the picture, and nothing plays (${calm}; ${n})`);
    // Where the frame can't reach the window around it, the picture shows.
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
    if (errors.length) ok(false, 'no page errors: ' + errors.splice(0).join(' | '));
    await page.route(/carrots\/preview\.html/, r => r.fulfill({ contentType: 'text/html', headers: { 'Content-Security-Policy': 'sandbox allow-scripts' }, body: fs.readFileSync(path.join(ROOT, 'widgets/carrots/preview.html'), 'utf8') }));
    if (await F(page).evaluate(() => !window.__carrots.screen())) await ZC.choose(page, 'Choose a Carrot…', K);
    await page.waitForTimeout(1200);   // (as long as a frame that works takes to show, and more)
    ok(await f.locator('iframe').count() === 1 && await f.locator('iframe.on').count() === 0 && await f.locator('.pvf img').isVisible(), 'sealed off from the window around it, the picture shows');
    await ctx.close();
  }],

  ['Carrots: each one remembers its own settings and its place', async browser => {
    const { ctx, page, errors } = await board(browser);
    const f = tf(page), pickOne = async k => { if (await F(page).evaluate(() => !window.__carrots.screen())) await ZC.choose(page, 'Choose a Carrot…', K); await f.locator(`.li[data-mode="${k}"]`).last().click(); await f.locator('.pvb .go').click(); };
    await pickOne('elevator');
    await f.locator('.stp input').fill('30'); await f.locator('.own').fill('Kickball'); await f.locator('[data-opt="music"]').click(); await f.locator('[data-opt="stop1"]').fill('4 Snack');
    await f.locator('.start').click(); await must(plays(page, 'elevator'), 'the elevator'); await tap(page, 2); await idle(page);
    // Six more, so it's out of Recent.
    for (const k of ['marble-jar', 'moon', 'long-cat', 'tug-of-war', 'stained-glass', 'volcano']) await start(page, k, { goal: 9, reward: 'dance' });
    const c = await conf(page), runs = (await saved(page)).runs, was = runs.elevator;
    ok(c.recent.join() === 'volcano,stained-glass,tug-of-war,long-cat,moon' && Object.keys(c.modes).length === 7 && !('goal' in c), `Recent is the last 5, and every mode used keeps its settings (${JSON.stringify(c).slice(0, 400)})`);
    const seen = async () => [await f.locator('.stp input').inputValue(), await f.locator('.own').inputValue(), await f.locator('[data-opt="music"]').getAttribute('aria-checked'), await f.locator('[data-opt="stop1"]').inputValue()].join();
    await page.reload(); await boardUp(page); await must(plays(page, 'volcano'), 'the volcano after a reload');
    await pickOne('elevator'); const again1 = await seen();
    await f.locator('.lvh button').first().click(); await f.locator('.li[data-mode="marble-jar"]').last().click(); await f.locator('.pvb .go').click();
    const other = [await f.locator('.stp input').inputValue(), await f.locator('.own').inputValue(), await f.locator('[data-reward][aria-pressed="true"]').getAttribute('data-reward')].join();
    ok(again1 === '30,Kickball,true,4 Snack' && other === '9,,dance', `chosen again, a mode has the goal, finish line, words, and options it had, and another has its own (${again1} / ${other})`);
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
    // Its steps are kept too, however many came after it, and Start carries on from there.
    await pickOne('elevator'); await F(page).evaluate(() => { window.__was = true; }); await f.locator('.start').click();
    await must(eventually(async () => await F(page).evaluate(() => !window.__was) && await plays(page, 'elevator', 200), 15000), 'the elevator again');
    const now = (await saved(page)).runs;
    ok(Object.keys(runs).length === 7 && was.count === 2 && (await state(page)).count === 2 && JSON.stringify(now.elevator) === JSON.stringify(was) && Object.keys(now).length === 7, `every mode used keeps its steps, and carries on from them (${JSON.stringify([was, now.elevator, Object.keys(now)])})`);
    // What was saved before Recent was a list of keys still reads.
    await F(page).evaluate(() => Board21.saveConfig({ mode: 'long-cat', goal: 7, reward: 'own', words: { reward: 'Tacos' }, opts: {}, sound: 'quiet', recent: [{ mode: 'long-cat', goal: 7, reward: 'own', words: { reward: 'Tacos' } }, { mode: 'volcano', goal: 5, reward: 'movie', opts: { erupt: 'lava' }, words: {} }] }));
    await page.reload(); await boardUp(page); await must(plays(page, 'long-cat'), 'the cat from the older shape');
    const s = await state(page), last = await F(page).evaluate(() => Carrots.host.last('volcano'));
    ok(s.goal === 7 && s.reward === 'Tacos' && s.sound === 'quiet' && last.goal === 5 && last.opts.erupt === 'lava' && /Recent.*Long cat.*Volcano/.test(await menuOf(page)), `the older shape reads too (${JSON.stringify([s.goal, s.reward, last])})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['Carrots: the two screens by touch, and to a screen reader', async browser => {
    const { ctx, page, errors } = await board(browser, { hasTouch: true });
    const f = tf(page), cdp = await ctx.newCDPSession(page), mid = async s => { const b = await f.locator(s).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
    const swipe = async (s, dx, dy) => {
      const [x, y] = await mid(s);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
      for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * i / 10, y: y + dy * i / 10, id: 1 }] }); await page.waitForTimeout(16); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(400);
    };
    const place = () => page.evaluate(k => { const r = document.querySelector(`.win[data-ikey="${k}"]`).getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y)].join(); }, K);
    const scrolled = (s, k) => f.locator(s).evaluate((e, k) => Math.round(e[k]), k);
    // (With Recent there, the categories take more room than the window has.)
    await start(page, 'moon'); await ZC.choose(page, 'Choose a Carrot…', K); await must(until(page, () => innerWidth >= 700), 'room for the list');
    await page.waitForTimeout(400); const was = await place();
    // A swipe scrolls the list, the categories, and the settings. It never picks a mode, and never moves the window.
    await swipe('.ls', 0, -110); await swipe('.chs', -120, 0);
    const list = [await scrolled('.ls', 'scrollTop'), await scrolled('.chs', 'scrollLeft')], first = await f.locator('.li[aria-current="true"]').getAttribute('data-mode');
    await f.locator('.cp[data-cat="goal"]').tap(); await f.locator('.li[data-mode="volcano"]').tap();
    const seen = await f.locator('.pvb h2').textContent();
    // (The window takes the settings' own size as they open. A swipe in that same instant would move it.)
    await f.locator('.pvb .go').tap(); await must(until(page, () => innerWidth < 700), 'the settings at their size'); await page.waitForTimeout(100);
    await swipe('.sb', 0, -90);
    const form = await scrolled('.sb', 'scrollTop');
    ok(list[0] > 60 && list[1] > 30 && first === 'moon' && seen === EN.t('mode.volcano') && form > 40 && await place() === was, `a swipe scrolls, a tap picks, and the window stays put (${list}, ${form}, ${was} → ${await place()})`);
    // Options goes down to the mode's own, and back up.
    await f.locator('.sb').evaluate(e => { e.scrollTop = 0; });
    await f.locator('.op').tap(); const down = await eventually(async () => { const [a, b] = await Promise.all([f.locator('[data-value="number"]').boundingBox(), f.locator('.sb').boundingBox()]); return a.y >= b.y && a.y + a.height <= b.y + b.height + 1; }, 3000);
    // (once it has stopped: a tap while it still goes down is a tap to go down)
    let last = -1; await must(eventually(async () => { const at = await scrolled('.sb', 'scrollTop'), still = at === last; last = at; return still; }), 'the scroll at its end');
    await f.locator('.op').tap(); const up = await eventually(async () => await scrolled('.sb', 'scrollTop') < 2, 3000);
    ok(down && up, `Options goes to the mode's own options, and back up (${down}, ${up})`);
    // What a screen reader hears: a heading for each screen and each category, a name for each button, and nothing of the
    // mode that plays.
    await f.locator('.stp button').first().tap(); const goal = await f.locator('.stp').ariaSnapshot();
    const set = await f.locator('#crScreen').ariaSnapshot();
    await f.locator('.lvh button').first().tap(); const all = await f.locator('#crScreen').ariaSnapshot();
    const has = (text, ...rows) => rows.filter(r => !text.includes(r));
    const lost = has(set, `heading "${EN.t('mode.volcano')}" [level=1]`, `button "${EN.t('goBack')}"`, `group "${EN.t('reward')}"`, `button "${EN.t('reward.youDidIt')}" [pressed]`, `textbox "${EN.t('reward.own')}"`, `group "${EN.t('volcano.erupt')}"`, `button "${EN.t('b21.start')}"`)
      .concat(has(goal, `button "${EN.t('goal.less')}"`, `textbox "${EN.t('goal')}"`, `button "${EN.t('goal.more')}"`), has(all, `heading "${EN.t('choose')}" [level=1]`, `button "${EN.t('search')}"`, `button "${EN.t('surpriseMe')}"`, `heading "${EN.t('cat.goal')}" [level=2]`, `button "${EN.t('mode.volcano')}"`, EN.t('mode.volcano.say'), `button "${EN.t('pick')}"`));
    ok(!lost.length && !/iframe|1 of|of 6/.test(set + all), `a screen reader hears each heading, button, and box by name, and nothing of the mode that plays (${lost.join(' | ') || 'all'})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  // Every size a window or an app can have, light and dark, in four languages, with 67 modes in the list.
  ['Carrots: the two screens fit, from the smallest window to a full board', async browser => {
    const SIZES = [[300, 240], [360, 700], [393, 808], [500, 356], [600, 480], [720, 530], [820, 1130], [1000, 700], [2400, 1310]];
    // The longest mode names, lines, and options there are, and one that has them all.
    const modes = LIST.MODES.map(m => m.key).sort((a, b) => LIST.byKey[b].opts.length - LIST.byKey[a].opts.length).slice(0, 2);
    for (const [lang, dark] of [['en', false], ['es', true], ['ru', false], ['uk', true]]) {
      const { ctx, page, q, errors } = await alone(browser, 720, 530, { many: true, lang, dark, recent: ['moon', 'volcano', 'long-cat', 'elevator', 'decrypt'] });
      const bad = [], W = wordsOf('carrots', lang), check = async (what, w, h) => { for (const b of await fits(page)) bad.push(`${w} × ${h} ${what}: ${b}`); };
      // (A slow computer takes a while to show a new size.)
      const size = async (w, h) => { await page.setViewportSize({ width: w, height: h }); await page.waitForFunction(([w, h]) => innerWidth === w && innerHeight === h, [w, h]); await page.waitForTimeout(120); };
      for (const [w, h] of SIZES) {
        await size(w, h);
        if (await q('.h.look').isVisible()) await q('.h.look .ib').click();
        if (await q('h1').textContent() !== W.t('choose') || !await q('h1').isVisible() || !await q('.mark svg').isVisible()) bad.push(`${w} × ${h}: no title, or no icon beside it`);
        await check('the list', w, h);
        await q(`.li[data-mode="tug-of-war"]`).last().click(); await check('a mode', w, h);
        if (await q('.h.look').isVisible()) await q('.h.look .ib').click();
        await q('[data-find]').click(); await check('search', w, h); await q('.sf .ib').click();
      }
      for (const k of modes) {
        await page.setViewportSize({ width: 1000, height: 700 });
        await q(`.li[data-mode="${k}"]`).last().click(); await q('.pvb .go').click();
        for (const [w, h] of SIZES) {
          await size(w, h);
          await check(`${k}’s settings`, w, h);
          if (!await q('.start').isVisible()) bad.push(`${w} × ${h} ${k}: no Start`);
        }
        await page.setViewportSize({ width: 1000, height: 700 }); await q('.lvh button').first().click();
      }
      bad.push(...errors);
      ok(!bad.length, `${lang}, ${dark ? 'dark' : 'light'}: nothing is cut off, covered, or too small to read or tap, from 300 × 240 to a full board ${[...new Set(bad)].slice(0, 12).join(' | ')}${bad.length > 12 ? ` and ${bad.length - 12} more` : ''}`);
      await ctx.close();
    }
  }],

  ['Carrots: a finish line spelled out sets the goal, and a new window in another tab follows', async browser => {
    const { ctx, page, errors } = await board(browser);
    const f = tf(page), goal = () => f.locator('.stp input').inputValue();
    await f.locator('.li[data-mode="split-flap-secret"]').click(); await f.locator('.pvb .go').click();
    const letters = async s => String(EN.t(s).match(/\p{L}/gu).length);
    const g0 = await goal();
    await f.locator('[data-reward="recess"]').click(); const g1 = await goal();
    await f.locator('.own').fill('Hot cocoa 4 all'); const g2 = await goal();
    await f.locator('.stp button').nth(1).click(); await f.locator('.own').fill('Cocoa'); const g3 = await goal();
    ok(g0 === await letters('reward.youDidIt') && g1 === await letters('reward.recess') && g2 === '12' && g3 === '13', `the goal follows the words' letters until the teacher sets it (${[g0, g1, g2, g3]})`);
    // The same window in another tab, where nobody has touched it, makes way for what's started here.
    const two = await ctx.newPage(); two.on('pageerror', e => errors.push(e.message));
    await two.goto(BASE); await boardUp(two); 
    await must(ZC.connected(two, K), 'the window in a second tab');
    await must(until(two, () => !!window.__carrots), 'Carrots in the second tab');
    await f.locator('.start').click();
    ok(await plays(two, 'split-flap-secret'), 'once started here, it plays in the other tab too, over any screen nobody touched there');
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['Carrots: steps, the reward, Again, keys, and a stop in the middle of an ending', async browser => {
    const { ctx, page, errors } = await board(browser);
    await start(page, 'long-cat', { goal: 6, reward: 'own', words: { reward: 'Pajama day' } });
    // Taps faster than a mode moves: each counts, and each is saved as it's tapped.
    await tap(page, 5);
    const fast = (await state(page)).count;
    ok(fast === 5 && await eventually(async () => (await saved(page)).runs['long-cat'].count === 5), `5 quick taps are 5 steps, and saved (${fast})`);
    await idle(page);
    const ahead = async o => { await start(page, 'long-cat', Object.assign({ goal: 6 }, o), 'going'); return F(page).evaluate(() => Carrots.prize()); };
    const prizes = [await ahead({ reward: 'youDidIt' }), await ahead({ reward: 'movie' }), await ahead({ reward: 'own', words: { reward: 'Pajama day' } })];
    ok(prizes.join() === ',' + EN.t('reward.movie') + ',Pajama day' && (await state(page)).count === 5, `a mode hears of a reward to look forward to from the start, and of a cheer only at the goal (${prizes})`);
    await back(page); await back(page); await page.keyboard.press('ArrowRight'); await page.keyboard.press('PageDown');
    ok((await state(page)).count === 5, '‹ goes back a step, and a clicker’s keys go on');
    // The goal: saved before the ending plays, so a new language in the middle of it comes back to its end.
    await tap(page);
    ok(await eventually(async () => (await saved(page)).runs['long-cat'].count === 6) && !(await state(page)).again, 'the goal is saved while its ending still plays');
    await must(setLanguage(page, K, 'es'), 'the window starting again in Español');
    await must(plays(page, 'long-cat'), 'the cat again');
    ok(await idle(page, 3000) && (await state(page)).count === 6 && await tf(page).locator('#again').textContent() === wordsOf('carrots', 'es').t('again') && (await state(page)).reward === 'Pajama day',
      'a new language in the middle of an ending comes back to its end, with its button');
    await tap(page, 2);
    ok((await state(page)).count === 6, 'taps at the goal change nothing');
    // ‹ at the goal takes back the last step. Then the ending plays, and Again starts the next round.
    await back(page); await idle(page);
    ok((await state(page)).count === 5 && !(await state(page)).again, '‹ at the goal takes back the last step');
    await tap(page); await must(idle(page), 'the ending'); await again(page); await idle(page);
    const s = await state(page);
    ok(s.count === 0 && s.run.round === 1 && !s.again, `Again starts the next round at 0 (${JSON.stringify(s.run)})`);
    // The screen reader hears each step, then the reward.
    await tap(page); const said = await F(page).evaluate(() => document.getElementById('crSay').textContent);
    ok(said === '1 de 6', `a screen reader hears the step (${said})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['Carrots: Recent, Change settings…, Start over, and Sound', async browser => {
    const { ctx, page, errors } = await board(browser);
    const f = tf(page), choose = label => ZC.choose(page, label, K);
    for (const [k, o] of [['marble-jar', { goal: 8 }], ['volcano', { goal: 5, opts: { erupt: 'lava' } }], ['egg-hatch', {}], ['the-drop', {}], ['long-cat', {}], ['tug-of-war', {}], ['volcano', { goal: 7, opts: { erupt: 'popcorn' } }]]) await start(page, k, o);
    const recent = async () => (await menuOf(page)).split(' | ').map(x => x.trim());
    await must(eventually(async () => (await recent()).length > 9), 'the menu with Recent');
    const m = await recent();
    ok(/^Choose a Carrot…,—,Change settings…,Start over \(off\),Sound/.test(m.join()), `a line between Choose a Carrot… and the settings of the one that plays (${m})`);
    ok(m.slice(-6).join() === ['[Recent]', '✓ Volcano', '☐ Tug of war', '☐ Long cat', '☐ The drop', '☐ Egg hatch'].join(), `Recent has the last 5 modes, each once, newest first, with the one that shows checked (${m})`);
    // A tap on one plays it with the settings it had, where the class left it.
    await tap(page, 3); await idle(page);
    await choose('Long cat'); await must(plays(page, 'long-cat'), 'the cat from Recent');
    await choose('Volcano'); await must(plays(page, 'volcano'), 'the volcano from Recent');
    const v = await state(page), vc = await conf(page);
    ok(v.goal === 7 && vc.modes.volcano.opts.erupt === 'popcorn' && v.count === 3, `a mode from Recent has its settings and its steps (${v.count} of ${v.goal}, ${vc.modes.volcano.opts.erupt})`);
    // Change settings… keeps the steps. ✕ and Escape change nothing.
    await F(page).evaluate(() => { window.__edits = []; Board21.editing = on => window.__edits.push(on); });
    await choose('Change settings…');
    ok(await f.locator('h1').textContent() === EN.t('mode.volcano') && await f.locator('.stp input').inputValue() === '7' && await f.locator('[data-value="popcorn"]').getAttribute('aria-pressed') === 'true', 'Change settings… shows the ones that play');
    await f.locator('[data-value="stars"]').click(); await page.keyboard.press('Escape');
    ok(await until(page, () => !window.__carrots.screen()) && (await conf(page)).modes.volcano.opts.erupt === 'popcorn' && (await state(page)).count === 3, 'Escape closes it, and nothing changes');
    ok((await F(page).evaluate(() => window.__edits)).join() === 'true,false', 'the board hears of the edit as it starts and ends');
    await choose('Change settings…');
    await f.locator('.stp input').fill('4'); await f.locator('[data-reward="recess"]').click(); await f.locator('.start').click();
    await must(until(page, () => window.__carrots && window.__carrots.state().up && window.__carrots.state().goal === 4), 'the new goal');
    ok((await state(page)).count === 3 && (await state(page)).reward === EN.t('reward.recess'), 'Start carries on with the new settings, from the same step');
    // Choose a Carrot…, then the same mode, carries on. Once it's finished, that's a new start.
    const same = async () => { await choose('Choose a Carrot…'); await f.locator('.li[data-mode="volcano"]').last().click(); await f.locator('.pvb .go').click(); await F(page).evaluate(() => { window.__was = true; }); await f.locator('.start').click(); await must(eventually(async () => await F(page).evaluate(() => !window.__was) && await plays(page, 'volcano', 200), 15000), 'the volcano again'); return (await state(page)).count; };
    const partway = await same(); await tap(page); await idle(page); const top = (await state(page)).count, fresh = await same();
    ok(partway === 3 && top === 4 && fresh === 0 && (await conf(page)).modes.volcano.goal === 4, `a mode chosen again carries on, and a finished one starts at 0, with the settings it had (${[partway, top, fresh]})`);
    // Start over is there once there's a step.
    const has = async s => (await recent()).includes(s);
    const at0 = await has('Start over (off)');
    await tap(page, 2); await idle(page); await choose('Start over');
    ok(at0 && await eventually(async () => (await state(page)).count === 0 && (await saved(page)).runs.volcano.count === 0), 'Start over goes back to 0');
    // Sound: on, quiet, and off, in a list of its own.
    await keepMenu(page);
    await page.click(`.win[data-ikey="${K}"] .win-label`); await page.click('#menu [data-act="sub"][data-sub="sound"]'); await page.waitForSelector('#menu-sub.open');
    const sound = async want => { await page.click(`#menu-sub [data-id="sound:${want}"]`); return eventually(async () => (await conf(page)).sound === want && (await state(page)).sound === want); };
    ok(await sound('off') && await sound('quiet') && (await conf(page)).mode === 'volcano', 'Sound goes off and quiet, and is saved');
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['Carrots: a finish stays until Again, Recent brings back the same picture, and nothing covers Start', async browser => {
    const { ctx, page, errors } = await board(browser), f = tf(page), choose = label => ZC.choose(page, label, K);
    const now = async () => { const s = await state(page); return [s.count, s.goal, s.again].join(); };
    // Start on the settings screen, once the page has started again.
    const go = async () => { await F(page).evaluate(() => { window.__was = true; }); await f.locator('.start').click(); await must(eventually(async () => await F(page).evaluate(() => !window.__was) && await plays(page, null, 200), 15000), 'the new settings'); await idle(page); };
    await start(page, 'moon', { goal: 3 }); await tap(page, 3); await idle(page);
    await choose('Change settings…'); await f.locator('.own').fill('Pajama day'); await go();
    const words = await now(), said = (await state(page)).reward;
    await choose('Change settings…'); await f.locator('.stp input').fill('5'); await go();
    ok(words === '3,3,true' && said === 'Pajama day' && await now() === '3,5,false', `new words at the goal keep the finish, and a longer goal goes on from it (${words}, then ${await now()})`);
    // Left at its goal, or halfway through a surprise, a mode from Recent is as it was.
    await tap(page, 2); await idle(page);
    await start(page, 'coloring-page', { goal: 3, opts: { pic: 'whale' } });
    await tap(page, 3); await idle(page); await again(page); await must(until(page, () => window.__carrots.state().count === 0), 'the next round'); await tap(page); await idle(page);
    const half = await state(page);
    await choose('Moon'); await must(plays(page, 'moon'), 'the moon from Recent');
    const moon = await now();
    await choose(EN.t('mode.coloringPage')); await must(plays(page, 'coloring-page'), 'the page from Recent');
    const same = await state(page);
    ok(moon === '5,5,true', `a mode left at its goal comes back there from Recent, with Again (${moon})`);
    ok(half.count === 1 && half.run.round === 1 && JSON.stringify(same.run) === JSON.stringify(half.run) && same.count === 1, `one left partway comes back to the same picture (${JSON.stringify([half.run, same.run])})`);
    // Another picture picked at the goal is a new start.
    await tap(page, 2); await idle(page); await choose('Change settings…');
    await f.locator('select[data-opt="pic"]').selectOption('lion'); await go();
    ok((await state(page)).count === 0, `another picture picked at the goal starts it (${await now()})`);
    // Back in the browser brings the page as it was: a tap counts again.
    await F(page).evaluate(() => { for (const t of ['pagehide', 'pageshow']) window.dispatchEvent(new PageTransitionEvent(t, { persisted: true })); });
    await tap(page);
    ok(await eventually(async () => (await state(page)).count === 1), 'after another website and Back, a tap still counts');
    // A new size in the middle of an ending ends it, with Again there.
    await start(page, 'volcano', { goal: 3 }); await tap(page, 2); await idle(page); await tap(page);
    await must(until(page, () => window.__carrots.state().count === 3), 'the goal'); await sizeTo(page, 500, 400);
    ok(await until(page, () => window.__carrots.state().again, null, 1500), 'a new size during an ending shows Again at once');
    // By the keyboard, moving past the box for your own words picks nothing.
    await choose('Change settings…'); await f.locator('.own').fill('Tacos'); await f.locator('[data-reward="movie"]').click();
    await f.locator('.own').focus(); await page.keyboard.press('Tab');
    const kept = await f.locator('[data-reward="movie"]').getAttribute('aria-pressed'); await f.locator('.own').click();
    ok(kept === 'true' && await f.locator('[data-reward="movie"]').getAttribute('aria-pressed') === 'false', 'Tab past your own words keeps the finish line picked, and a click in them picks them');
    // On a full board, ▦ has a corner: the buttons at the bottom end above it.
    await page.keyboard.press('Escape');
    const bad = [];
    for (const [w, h] of [[1366, 768], [1024, 600], [768, 1024], [1920, 1080]]) {
      await page.setViewportSize({ width: w, height: h }); await page.evaluate(k => window.__board21.setMaximized(k, true), K); await page.waitForTimeout(500);
      for (const [open, what] of [['Choose a Carrot…', '.pvb .go'], ['Change settings…', '.start']]) {
        await choose(open); await f.locator(what).waitFor(); await page.waitForTimeout(400);
        const b = await f.locator(what).boundingBox();
        for (const x of [b.x + 4, b.x + b.width / 2, b.x + b.width - 4]) for (const y of [b.y + 4, b.y + b.height - 4]) {
          const top = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? e.tagName + '.' + e.className : 'nothing'; }, [x, y]);
          if (!/^IFRAME/.test(top)) bad.push(`${w} × ${h} ${what} at ${Math.round(x)}, ${Math.round(y)}: ${top}`);
        }
        await page.keyboard.press('Escape'); await must(until(page, () => !window.__carrots.screen()), 'the screen closing');
      }
    }
    ok(!bad.length, `on a full board, nothing of the board’s is over Start or Choose (${bad.slice(0, 4).join(' | ')})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['Carrots: two tabs, and only a tap here makes a sound here', async browser => {
    const { ctx, page, errors } = await board(browser);
    await start(page, 'long-cat', { goal: 4 });
    const two = await ctx.newPage(); two.on('pageerror', e => errors.push('second tab: ' + e.message));
    await two.goto(BASE); await boardUp(two); await must(plays(two, 'long-cat'), 'the mode in the second tab');
    const both = async (n, ms) => await eventually(async () => (await state(page)).count === n && (await state(two)).count === n, ms);
    const spy = p => F(p).evaluate(() => { const m = window.__carrots.mode(), was = m.render; window.__seen = []; m.render = o => { window.__seen.push([o.reason, o.from, o.to, o.instant, o.remote]); return was.call(m, o); }; });
    const seen = p => F(p).evaluate(() => { const s = window.__seen; window.__seen = []; return JSON.stringify(s); });
    await spy(two);
    // One step here plays as a step there, in silence.
    await tap(page);
    ok(await both(1) && await seen(two) === '[["step",0,1,false,true]]' && (await state(two)).silent && !(await state(page)).silent, 'a step in one tab plays as a step in the other, with no sound');
    // Several at once are drawn as they stand.
    await F(page).evaluate(() => Carrots.setCount(3));
    ok(await both(3) && await seen(two) === '[["set",1,3,true,true]]', 'a jump is drawn as it stands');
    // Steps on both sides, and an ending that starts there and is taken back here.
    await tap(two); await both(4); await F(page).evaluate(() => new Promise(r => setTimeout(r, 250))); await back(page);
    ok(await both(3) && await idle(page) && await idle(two) && !(await state(two)).again, 'an ending taken back in the other tab stops in both');
    // What a mode keeps between rounds goes with the next round, which starts in both from the same number.
    await tap(page); await idle(page); await idle(two);
    await F(page).evaluate(() => { const m = window.__carrots.mode(); m.again = () => Carrots.keep({ shelf: ['a', 'b'] }); });
    await seen(two); await again(page);
    ok(await both(0) && await until(two, () => (Carrots.kept().shelf || []).join() === 'a,b') && await seen(two) === '[["again",4,0,false,true]]', 'a new round starts in both, with what the mode keeps');
    const nums = [await F(page).evaluate(() => Carrots.seed()), await F(two).evaluate(() => Carrots.seed())];
    ok(nums[0] === nums[1] && nums[0] > 0, `the round's pictures come from the same number in both (${nums})`);
    // A screen open here isn't disturbed by a step there. Closed, it shows the step.
    await ZC.choose(two, 'Change settings…', K);
    await tap(page); await must(eventually(async () => (await saved(two)).runs['long-cat'].count === 1), 'the step reaching the second tab');
    const open = await F(two).evaluate(() => window.__carrots.screen());
    await two.keyboard.press('Escape');
    ok(open && await both(1), 'a step leaves the settings open in the other tab, and shows once they close');
    // Another mode starts the page clean there: nothing of the last is left.
    const css = await F(two).evaluate(() => document.getElementById('crCss').textContent);
    await start(page, 'marble-jar', { goal: 5 });
    ok(await plays(two, 'marble-jar') && css.length > 99 && await F(two).evaluate(c => { const now = document.getElementById('crCss').textContent; return now.length > 99 && !now.includes(c) && !window.__seen; }, css), 'another mode starts clean in both tabs');
    await start(page, 'long-cat', { goal: 4 });
    ok(await F(page).evaluate(() => (Carrots.kept().shelf || []).length) === 2, 'what a mode keeps is still there when the class comes back');
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['Carrots: a locked board, odd saved data, a template, Board history, and Reset', async browser => {
    const { ctx, page, errors } = await board(browser);
    await lockBoard(page);
    ok(await until(page, () => !window.__carrots.screen() && !document.getElementById('crIdle').hidden && document.getElementById('crChoose').hidden), 'a locked board closes the screen, and there is nothing to choose');
    await unlockBoard(page);
    await tf(page).locator('#crChoose').click();
    ok(await until(page, () => window.__carrots.screen()), 'unlocked, the button opens the modes');
    await start(page, 'treasure-chest', { goal: 5, reward: 'own', words: { reward: 'Pizza party' } });
    await lockBoard(page); await tap(page, 2); await idle(page); await back(page);
    const locked = await menuOf(page);
    ok((await state(page)).count === 1 && /Choose a Carrot… \(off\)/.test(locked) && /Treasure chest \(off\)/.test(locked), `a locked board still takes steps, and its menu can't change the mode (${locked})`);
    await unlockBoard(page);
    // Board history names the reward and the steps.
    const line = await page.evaluate(k => { const b = window.__board21, H = b.history; return [H.excerptOf(b.state.data.get(k), 'carrots', b.state.conf.get(k)), H.excerptOf({ runs: { volcano: { count: 7 } } }, 'carrots', { mode: 'volcano', modes: { volcano: { goal: 10, reward: 'movie' } } }), H.excerptOf({}, 'carrots', null)].join(' | '); }, K);
    ok(line === 'Pizza party, 1 of 5 | 7 of 10 | ', `Board history's line (${line})`);
    // A template has the mode, its goal, and its options. The teacher's words and the steps stay out.
    const tpl = await page.evaluate(() => window.__board21.buildExport('template')), one = tpl.instances.find(i => i.widgetId === 'carrots');
    ok(one.config.mode === 'treasure-chest' && one.config.modes['treasure-chest'].goal === 5 && one.config.recent.join() === 'treasure-chest' && !/Pizza/.test(JSON.stringify(one)) && !one.config.words && !one.data, `a template leaves out the teacher's words (${JSON.stringify(one.config)})`);
    // Whatever was saved, it opens: a goal out of range, steps past it, an unknown option, a reward with no words.
    await F(page).evaluate(() => { Board21.save({ runs: { volcano: { count: 1e9, round: -2, seed: 'x' }, nope: 1 }, keep: 'x' }); return Board21.saveConfig({ mode: 'volcano', goal: 999, reward: 'own', words: { reward: 7 }, opts: { erupt: 'toString', count: null }, sound: 3, recent: [null, { mode: 'constructor' }, { mode: 'long-cat', goal: 'x' }] }); });
    await page.reload(); await boardUp(page); await must(plays(page, 'volcano'), 'the volcano after a reload'); await idle(page);
    const odd = await state(page);
    ok(odd.goal === LIST.byKey.volcano.goal[2] && odd.count === 0 && odd.reward === EN.t('reward.youDidIt') && odd.sound === 'on' && (await menuOf(page)).includes('Long cat'), `odd saved data reads as the nearest sound settings (${odd.count} of ${odd.goal}, ${odd.reward}, ${odd.sound})`);
    await page.evaluate(k => window.__board21.resetWin(k), K);
    if (await page.locator('#modal.open .btn').count()) await page.locator('#modal.open .btn', { hasText: /Reset/ }).first().click();
    ok(await until(page, () => !!window.__carrots && !window.__carrots.state().mode && !document.getElementById('crCss').textContent, null, 10000), 'Reset… goes back to no mode');
    // Odd in the new shape too: settings for a mode that isn't here, words that aren't words, and a Recent of anything.
    const read = await F(page).evaluate(async () => { const all = []; for (const c of [{ mode: 'nope', modes: { nope: {}, __proto__: null }, words: 3, recent: 'x' }, { mode: 'moon', modes: { moon: 'x', volcano: { goal: 'x', reward: 'own' } }, words: { volcano: { reward: {} } }, recent: ['moon', 'moon', 4, null, 'constructor', 'volcano'] }]) { await Board21.saveConfig(c); all.push(c); } return all.length; });
    await page.reload(); await boardUp(page); await must(plays(page, 'moon'), 'the moon');
    const kept = await F(page).evaluate(() => [Carrots.host.recent().join(), Carrots.host.last('volcano').reward, Carrots.host.last('moon').goal].join());
    ok(read === 2 && kept === 'moon,volcano,youDidIt,10', `odd settings by mode read as the nearest sound ones (${kept})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  // ---- One mode by itself, on a board of its own: only its own file, its line in list.js, and its words can fail it.
  ...LIST.MODES.map(m => [`Carrots mode: ${m.key}`, async browser => {
    const { ctx, page, errors } = await board(browser), goal = Math.max(3, LIST.range(m, {})[0]);
    const check = async (what, run) => {
      const wrong = [];
      try { await run(wrong); } catch (e) { wrong.push(String(e.message).split('\n')[0]); }
      wrong.push(...errors.splice(0));
      ok(!wrong.length, what + (wrong.length ? ': ' + [...new Set(wrong)].slice(0, 8).join(' | ') : ''));
    };

    // As a class sees it: taps to the goal, the ending, the reward, the next round, and a step back.
    await check('plays to its reward, starts again, and steps back', async wrong => {
      await start(page, m.key, { goal, reward: 'recess' });
      await sizeTo(page, 560, 420);
      await tap(page); await idle(page); wrong.push(...(await look(page)).bad);
      await tap(page); await tap(page); await back(page);   // (faster than it moves)
      if ((await state(page)).count !== 1 + Math.min(1, goal - 2)) wrong.push(`${(await state(page)).count} steps after 3 and one back`);
      await idle(page); await tap(page, goal - 2);
      if (!await idle(page)) wrong.push('no button at the goal');
      await page.waitForTimeout(600);
      const end = await look(page), s = await state(page);
      wrong.push(...end.bad);
      if (s.count !== goal || !s.again) wrong.push(`${s.count} of ${goal} at the end`);
      if (!plain(end.text).includes(plain(EN.t('reward.recess')))) wrong.push(`no reward in “${end.text}”`);
      await again(page); await tap(page); await idle(page);
      const r = await state(page);
      if (r.count !== 1 || r.run.round !== 1 || r.again) wrong.push(`${r.count} steps in round ${r.run.round} after Again and a tap`);
      await back(page);
      if ((await state(page)).count !== 0) wrong.push('no step back to 0');
    });

    // What only this mode does.
    if (OWN[m.key]) await OWN[m.key]({ ctx, page, check, m });

    // With Reduce motion, in Ukrainian, dark, in the smallest window, and then on a full board: a count, one step left, the
    // goal, and a reward as long as one can be.
    await check('fits, with nothing cut off and nothing left in English', async wrong => {
      await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
      if (!await setLanguage(page, K, 'uk')) wrong.push('no Українська');
      await must(plays(page, m.key), 'the mode in Ukrainian');
      if (!await until(page, () => document.documentElement.dataset.dark === '1' && window.__carrots.state().rm)) wrong.push('no dark, or no Reduce motion');
      for (const [size, reward] of [[[200, 160], 'weDidIt'], [['fill'], 'weDidIt'], [[200, 160], 'own'], [[560, 420], 'own']]) {
        const at = `${size.join(' × ')}, ${reward === 'own' ? 'long reward' : 'usual reward'}: `, words = LONG.slice(0, m.rewardMax || 60).trim();
        await start(page, m.key, { goal, reward, words: reward === 'own' ? { reward: words } : {} }, 'new', true);   // (nothing on its shelf)
        await sizeTo(page, ...size);
        for (const n of [1, goal - 1, goal]) {
          while ((await state(page)).count < n) await tap(page);
          if (!await idle(page, 6000)) wrong.push(at + `still busy at ${n}`);
          await page.waitForTimeout(120);
          const x = await look(page);
          wrong.push(...x.bad.map(b => at + b));
          if (n === goal && !plain(x.text).includes(plain(reward === 'own' ? words : UK.t('reward.weDidIt')))) wrong.push(at + `no reward in “${x.text}”`);
        }
        if (reward !== 'own') wrong.push(...(await leftovers(page, K)).map(b => at + b));
      }
    });
    await ctx.close();
  }])
  ];
};
