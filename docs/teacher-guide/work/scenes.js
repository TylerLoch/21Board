// The guide's screenshots, one scene each (node shoot.js <scene>). Layout rects are in board px: the 16:9 board at the
// default size (80%) is 2400 x 1350, drawn at 1366 x 768 (zoom 0.569).
const path = require('path');
const S = require('./shoot.js');
const { SCENES, newBoard, addWin, frame, setRect, deselect, choose, menuDone, rectOf, around, shot, log, HERE } = S;
const wait = (p, ms) => p.waitForTimeout(ms);

const NAMES = ['Ava', 'Ben', 'Carlos', 'Dana', 'Eli', 'Fatima', 'Gus', 'Hana'];
const AGENDA_LONG = 'Friday\n\n8:30 Morning meeting\n9:00 Reading groups\n10:15 Math: fractions\n11:30 Lunch\n12:15 Recess\n1:00 Science lab\n2:30 Library\n\nSign your reading log!';
const AGENDA = 'Friday\n1. Morning meeting\n2. Reading groups\n3. Math: fractions\n4. Lunch at 11:30\n5. Science lab';

// ---- widget set-ups, each through the widget's own buttons and menu
async function typeNote(p, ik, text) {
  const f = frame(p, ik);
  if (await f.locator('#view').isVisible()) await f.locator('#view').click();
  await f.locator('#t').fill(text);
  await p.evaluate(() => { const a = document.activeElement; if (a && a.tagName === 'IFRAME') a.blur(); });
  await wait(p, 400);
}
async function addNames(p, ik, names = NAMES) {
  const f = frame(p, ik);
  if (!await f.locator('#list').isVisible()) await f.locator('#go').click();   // (a new Picker opens on its list; else "Make a list" opens it)
  await f.locator('#list').fill(names.join('\n'));
  await f.locator('#done').click();
  await wait(p, 400);
}
async function pickName(p, ik, ms = 11000) { await frame(p, ik).locator('#go').click(); await wait(p, ms); }
async function startTimer(p, ik, chip = '5m') {
  const f = frame(p, ik);
  await f.locator(`#chips button[data-min="${parseInt(chip)}"]`).click();
  await f.locator('#go').click();
}
// Start, then Lap after each wait, then a last wait, all through the Stopwatch's own buttons.
async function lapsRun(p, ik, waits, last) {
  const f = frame(p, ik);
  await f.locator('#start').click();
  for (const ms of waits) { await wait(p, ms); await f.locator('#lap').click(); }
  await wait(p, last);
}
async function light(p, ik, c) { await frame(p, ik).locator(`.lamp.${c}`).click(); await wait(p, 200); }
// A schedule from Add activity's sheet: each card tapped in turn, then Done, then each one's minutes typed, then Done.
async function taskSchedule(p, ik, tasks) {
  const f = frame(p, ik);
  await choose(p, ik, 'Edit schedule…', { exact: true });
  await wait(p, 300);
  if (!await f.locator('#sheet:not(.hidden)').count()) await f.locator('.editor-footer button.primary').click();   // (an empty schedule opens it)
  await wait(p, 300);
  for (const t of tasks) await f.locator(`#sheet .sheet-card[data-card="${t.card}"]`).click();
  await f.locator('#sheet-done').click();
  await wait(p, 300);
  for (let i = 0; i < tasks.length; i++) await f.locator('.task-card').nth(i).locator('.task-mins').fill(String(tasks[i].min));
  await wait(p, 400);
  await f.locator('button', { hasText: /^Done$/ }).first().click();
  await wait(p, 400);
}
async function ftCard(p, ik, which, search, label) {
  const f = frame(p, ik);
  await f.locator(`.pen[data-pen="${which}"]`).click();   // (the card's pencil opens the picker)
  await wait(p, 300);
  await f.locator('#search-input').fill(search);
  await wait(p, 300);
  await f.locator('.aac-tile-btn', { hasText: label }).first().click();
  await wait(p, 500);
  if (await f.locator('#picker-modal.active').count()) { await f.locator('#picker-close').click(); await wait(p, 400); }   // (a pick for FIRST moves on to THEN: Done keeps it. THEN's pencil is under Done, and a tap there this soon is the same tap)
}
// A tap on the FIRST or THEN card marks it done, then the settle.
async function ftTap(p, ik, which) {
  await frame(p, ik).locator('#' + which).click();
  await wait(p, 800);
}
// Chance's fair draws stubbed for one throw: each next draw from the list, then the real ones again.
const draws = (p, ik, list) => frame(p, ik).locator('html').evaluate((html, list) => {
  const q = list.slice(), real = window.__realDraw || (window.__realDraw = crypto.getRandomValues.bind(crypto));
  crypto.getRandomValues = a => { if (!q.length) return real(a); a[0] = q.shift(); return a; };
}, list);
// A row of Chance's menu, then the menu closed.
async function chancePick(p, ik, id) { await p.click(`.win[data-ikey="${ik}"] .win-label`); await p.click(`#menu [data-id="${id}"]`); await wait(p, 400); await menuDone(p, ik); }
// Rolls until the dice don't all match (a first roll of all 1s looks like dice that never rolled). With `want`, one
// roll that lands on those values, so the shot keeps matching its alt text.
async function rollDice(p, ik, n = 3, want) {
  if (n !== 1) await chancePick(p, ik, 'count:' + n);   // (Number of dice: a row of choices)
  for (let i = 0; i < 6; i++) {
    // (One draw per die: each face is its draw plus 1. The tumble uses Math.random.)
    if (want) await draws(p, ik, want.map(v => v - 1));
    await frame(p, ik).locator('#roll').click();
    await wait(p, 2500);
    const said = await frame(p, ik).locator('#said').textContent();
    const vals = (/Rolled ([\d, ]+)/.exec(said) || [, ''])[1].split(',').map(v => +v.trim()).filter(Boolean);
    log('  dice', said);
    if (want ? vals.join() === want.join() : new Set(vals).size === vals.length) break;
  }
}
// Zones: counts typed in its Counts view (Zones ⌄ › Edit…), then Done.
async function zonesCounts(p, ik, counts) {
  await choose(p, ik, 'Edit…', { exact: true });
  const f = frame(p, ik);
  for (const [zone, n] of Object.entries(counts)) await f.locator('#n-' + zone).fill(String(n));
  await f.locator('#edit-done').click();
  await wait(p, 900);   // (the bar grows to its place)
}
// This or That: votes tapped on its cards, each a moment after the last (two taps on one card that close are one).
async function totVotes(p, ik, a, b) {
  const f = frame(p, ik);
  for (const [side, n] of [['a', a], ['b', b]]) for (let k = 0; k < n; k++) { await f.locator(`#face .card[data-side="${side}"] .tap`).click(); await wait(p, 420); }
  await wait(p, 600);
}
async function calcType(p, ik, keys) {
  const f = frame(p, ik);
  await f.locator('#app').click({ position: { x: 5, y: 5 } }).catch(() => {});
  for (const k of keys) { await p.keyboard.press(k); await wait(p, 60); }
  await wait(p, 600);
}
async function pickerOpen(p, side = 'left') { if (await p.locator(`#panel.open.${side}`).count()) return; await p.click(`.picker-btn.${side}`); await wait(p, 500); }
async function pickerClose(p) { await p.keyboard.press('Escape'); await wait(p, 300); if (await p.locator('#panel.open').count()) { await p.mouse.click(683, 300); await wait(p, 300); } }
async function darkMode(p) { await openSettings(p); await p.click('#settings [data-act="theme"][data-val="dark"]'); await wait(p, 400); await p.keyboard.press('Escape'); await wait(p, 300); }
async function openSettings(p, groups = [], side = 'left') {
  await pickerOpen(p, side);
  await p.click('.panel.open [data-ctl="settings"]');
  await p.waitForSelector('#settings.open');
  for (const g of groups) {
    const b = p.locator(`#settings [data-act="group"][data-val="${g}"]`);
    if (await b.getAttribute('aria-expanded') !== 'true') await b.click();
  }
  await wait(p, 500);
}
const settingsGroups = p => p.evaluate(() => Array.from(document.querySelectorAll('#settings [data-act="group"]')).map(b => b.dataset.val + '=' + b.innerText.replace(/\s+/g, ' ').trim()));
const union = (...bs) => { const x0 = Math.min(...bs.map(b => b.x)), y0 = Math.min(...bs.map(b => b.y)), x1 = Math.max(...bs.map(b => b.x + b.width)), y1 = Math.max(...bs.map(b => b.y + b.height)); return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 }; };
// The crop c made smaller at the top so that it stays below box h (the hint over an empty board).
const clear = (c, h) => { if (!h || h.y + h.height <= c.y || h.x >= c.x + c.width) return c; const y = Math.ceil(h.y + h.height + 2); return Object.assign({}, c, { y, height: c.y + c.height - y }); };
const padded = (b, pad = 24) => { const x0 = Math.max(0, b.x - pad), y0 = Math.max(0, b.y - pad), x1 = Math.min(1366, b.x + b.width + pad), y1 = Math.min(768, b.y + b.height + pad); return { x: Math.round(x0), y: Math.round(y0), width: Math.round(x1 - x0), height: Math.round(y1 - y0) }; };

// ---- 1. hero-board.jpg: a light board on a school morning
SCENES.hero = async () => {
  const { ctx, p } = await newBoard();
  const ik = {};
  for (const id of ['clock', 'calendar', 'notes', 'name-picker', 'traffic-light', 'timer']) ik[id] = await addWin(p, id);
  await setRect(p, ik.clock, { x: 60, y: 50, w: 470, h: 510 });
  await setRect(p, ik.calendar, { x: 60, y: 600, w: 470, h: 600 });
  await setRect(p, ik.notes, { x: 570, y: 50, w: 820, h: 1150 });
  await setRect(p, ik['name-picker'], { x: 1430, y: 690, w: 910, h: 510 });
  await setRect(p, ik.timer, { x: 1430, y: 50, w: 620, h: 470 });
  await setRect(p, ik['traffic-light'], { x: 2090, y: 50, w: 250, h: 599 });
  await wait(p, 800);
  await typeNote(p, ik.notes, AGENDA_LONG);
  await addNames(p, ik['name-picker']);
  await light(p, ik['traffic-light'], 'green');
  // The wheel lands on Ben, as the guide's alt text says: its fair draw takes this random number.
  await frame(p, ik['name-picker']).locator('html').evaluate(() => { crypto.getRandomValues = a => { a[0] = 1; return a; }; });
  await pickName(p, ik['name-picker']);
  await startTimer(p, ik.timer);
  await wait(p, 9000);
  await deselect(p);
  await shot(p, 'hero-board.jpg');
  await ctx.close();
};

// ---- 2. hero-board-dark.jpg: dark theme, Notes on Chalkboard
SCENES.heroDark = async () => {
  const { ctx, p } = await newBoard();
  await darkMode(p);
  const ik = {};
  for (const id of ['clock', 'notes', 'task-timer', 'first-then-board', 'dice']) ik[id] = await addWin(p, id);
  await setRect(p, ik.clock, { x: 60, y: 50, w: 760, h: 385 });
  await setRect(p, ik.notes, { x: 60, y: 475, w: 760, h: 725 });
  await setRect(p, ik['task-timer'], { x: 860, y: 50, w: 640, h: 1150 });
  await setRect(p, ik['first-then-board'], { x: 1540, y: 50, w: 800, h: 560 });
  await setRect(p, ik.dice, { x: 1540, y: 650, w: 800, h: 550 });
  await wait(p, 800);
  await choose(p, ik.clock, 'Digital', { exact: true });
  await choose(p, ik.clock, 'Analog', { exact: true });   // (digital alone)
  await choose(p, ik.notes, 'Chalkboard', { exact: true });
  await typeNote(p, ik.notes, 'Do now\nWrite three words that rhyme with cat.');
  await taskSchedule(p, ik['task-timer'], [{ card: 'reading', min: 20 }, { card: 'writing', min: 15 }, { card: 'clean-up', min: 5 }]);
  await ftCard(p, ik['first-then-board'], 'first', 'math', 'Math');
  await ftCard(p, ik['first-then-board'], 'then', 'play', 'Playground');
  await rollDice(p, ik.dice, 2);
  await frame(p, ik['task-timer']).locator('#btn-playpause').click();
  await wait(p, 4000);
  await deselect(p);
  await shot(p, 'hero-board-dark.jpg');
  await ctx.close();
};

// ---- 3. picker.jpg: the Widget Picker, all 20 tiles
SCENES.picker = async () => {
  const { ctx, p } = await newBoard();
  await pickerOpen(p, 'left');
  const tiles = await p.locator('#panel .widget-tile').count();
  log('  tiles', tiles, JSON.stringify(await p.$$eval('#panel .widget-tile .widget-name', els => els.map(e => e.textContent))));
  log('  controls', JSON.stringify(await p.$$eval('#panel .panel-controls [data-ctl]', els => els.filter(e => !e.hidden).map(e => e.dataset.ctl + ':' + (e.getAttribute('aria-label') || e.textContent)))));
  // (The hint on the empty board steps aside while the Widget Picker is open: the crop shows the panel alone.)
  const b = await p.locator('#panel').boundingBox(), btn = await p.locator('.picker-btn.left').boundingBox();
  await shot(p, 'picker.jpg', padded(union(b, btn), 24));
  await ctx.close();
};

// ---- 4. w-<id>.jpg: one window each
const W = {
  timer: { r: { w: 1040, h: 760 }, set: async (p, ik) => { await startTimer(p, ik); await wait(p, 6000); } },
  // Running with Lap list on, after a lap for each of five runners. (The 16:9 board's default window grows for the list.)
  stopwatch: { r: { w: 1100, h: 660 }, set: async (p, ik) => { await choose(p, ik, 'Lap list', { exact: true }); await lapsRun(p, ik, [5200, 4600, 3900, 5300, 4400], 2600); } },
  'task-timer': { r: { w: 1120, h: 840 }, set: async (p, ik) => { await taskSchedule(p, ik, [{ card: 'reading', min: 20 }, { card: 'writing', min: 15 }, { card: 'clean-up', min: 5 }]); await frame(p, ik).locator('#btn-playpause').click(); await wait(p, 5000); } },
  // On the guide's Friday, through its own menu and taps: a Field trip on December 3 (from November's last row), Count down
  // to › Winter break, and Day of school. (A window this size keeps the days' names readable at the card's size.)
  calendar: { r: { w: 560, h: 520 }, set: async (p, ik) => {
    const f = frame(p, ik);
    const menu = async (id, sub) => {
      await p.click(`.win[data-ikey="${ik}"] .win-label`); await wait(p, 300);
      if (sub) { await p.click(`#menu [data-act="sub"][data-sub="${sub}"]`); await wait(p, 300); await p.click(`#menu-sub [data-id="${id}"]`); } else await p.click(`#menu [data-id="${id}"]`);
      await wait(p, 500);
      await menuDone(p, ik);
    };
    await menu('edit');
    await f.locator('[data-d="2026-12-03"]').click(); await wait(p, 400);
    await f.locator('.kind[data-kind="trip"]').click(); await wait(p, 300);
    await f.locator('#mk-done').click(); await wait(p, 300);
    await f.locator('#done').click(); await wait(p, 300);
    await menu('to:c:winterBreak:2026-12-21', 'count');
    await menu('day-of-school');
  } },
  notes: { r: { w: 820, h: 640 }, set: (p, ik) => typeNote(p, ik, AGENDA) },
  // (The wheel lands on Eli, as the guide's alt text says: its fair draw takes this random number.)
  'name-picker': { r: { w: 900, h: 700 }, set: async (p, ik) => { await addNames(p, ik); await choose(p, ik, 'Spinning wheel', { exact: true });
    await frame(p, ik).locator('html').evaluate(() => { crypto.getRandomValues = a => { a[0] = 4; return a; }; }); await pickName(p, ik); } },
  'first-then-board': { r: { w: 1080, h: 760 }, set: async (p, ik) => { await ftCard(p, ik, 'first', 'math', 'Math'); await ftCard(p, ik, 'then', 'play', 'Playground'); await ftTap(p, ik, 'first'); } },
  'zones-check-in': { r: { w: 560, h: 460 }, set: (p, ik) => zonesCounts(p, ik, { blue: 2, green: 9, yellow: 4, red: 1 }) },   // (the size it opens at)
  'this-or-that': { r: { w: 720, h: 520 }, set: (p, ik) => totVotes(p, ik, 7, 5) },   // (the alt text says Dogs 7, Cats 5)
  dice: { r: { w: 820, h: 560 }, set: (p, ik) => rollDice(p, ik, 3, [5, 6, 1]) },   // (the alt text says 5, 6, and 1)
  'youtube-player': { r: { w: 960, h: 580 } },
  calculator: { r: { w: 900, h: 640 }, at: { x: 200, y: 120 }, set: async (p, ik) => { await choose(p, ik, 'History', { exact: true }); await calcType(p, ik, ['Digit2', 'Digit5', 'Shift+Equal', 'Digit1', 'Digit7', 'Enter']); await calcType(p, ik, ['Digit1', 'Digit2', 'Shift+Digit8', 'Digit4', 'Enter']); } },
  '21sketch': { r: { w: 1400, h: 900 }, ext: true, set: async (p, ik) => { await wait(p, 4000); await sketch(p, ik); } },
  '21doccam': { r: { w: 1280, h: 760 }, ext: true, camera: true, set: async p => { await wait(p, 6000); } }
};
// A few strokes in 21Sketch with its pen: a triangle, a square and a circle (rough, as a hand draws them).
async function sketch(p, ik) {
  const b = await p.locator(`.win[data-ikey="${ik}"] iframe`).boundingBox();
  const at = (fx, fy) => [b.x + b.width * fx, b.y + b.height * fy];
  const stroke = async pts => {
    const [x0, y0] = at(...pts[0]); await p.mouse.move(x0, y0); await p.mouse.down();
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = at(...pts[i - 1]), [bx, by] = at(...pts[i]);
      for (let k = 1; k <= 8; k++) await p.mouse.move(ax + (bx - ax) * k / 8, ay + (by - ay) * k / 8);
    }
    await p.mouse.up(); await wait(p, 500);
  };
  await stroke([[0.22, 0.7], [0.32, 0.3], [0.42, 0.7], [0.22, 0.7]]);
  await stroke([[0.46, 0.32], [0.6, 0.32], [0.6, 0.7], [0.46, 0.7], [0.46, 0.32]]);
  const circle = []; for (let i = 0; i <= 36; i++) { const a = i / 36 * Math.PI * 2; circle.push([0.75 + 0.075 * Math.cos(a), 0.5 + 0.19 * Math.sin(a)]); }
  await stroke(circle);
}
for (const [id, cfg] of Object.entries(W)) {
  SCENES['w-' + id] = async () => {
    const { ctx, p, blocked } = await newBoard({ camera: !!cfg.camera });
    const ik = await addWin(p, id);
    const r = Object.assign({ x: Math.round((2400 - cfg.r.w) / 2), y: Math.round((1290 - cfg.r.h) / 2) }, cfg.at || {}, cfg.r);
    await setRect(p, ik, r);
    await wait(p, 800);
    if (cfg.set) await cfg.set(p, ik);
    await deselect(p);
    await wait(p, 300);
    log('  title', JSON.stringify(await p.locator(`.win[data-ikey="${ik}"] .win-title, .win[data-ikey="${ik}"] .win-label`).first().innerText()), 'rect', JSON.stringify(await p.evaluate(ik => window.__board21.state.insts.get(ik).rect, ik)));
    await shot(p, `w-${id}.jpg`, await around(p, ik, 24));
    if (blocked.length) log('  blocked', JSON.stringify(blocked.slice(0, 10)));
    await ctx.close();
  };
}
// Chance in Coin mode and in D20 mode, the same window as w-dice, set from its menu. The draws are stubbed, so the shots
// keep matching their alt text: four flips of two coins (Heads Heads, Heads Tails, Tails Heads, Heads Tails), so the counts
// read Heads 5, Tails 3; and three D20s on 7, 15, and 3.
const CHANCE = {
  'w-dice-coin': async (p, ik) => {
    await chancePick(p, ik, 'mode:coin'); await chancePick(p, ik, 'coins:2');
    for (const pair of [[0, 0], [0, 1], [1, 0], [0, 1]]) { await draws(p, ik, pair); await frame(p, ik).locator('#roll').click(); await wait(p, 2200); }   // (a flip lands within 2 s)
    log('  coin', await frame(p, ik).locator('#said').textContent(), await frame(p, ik).locator('#counts').textContent());
  },
  'w-dice-d20': async (p, ik) => {
    await chancePick(p, ik, 'mode:d20'); await chancePick(p, ik, 'd20:3');
    await draws(p, ik, [6, 14, 2]); await frame(p, ik).locator('#roll').click(); await wait(p, 2600);   // (three D20s land within 2 s)
    log('  d20', await frame(p, ik).locator('#said').textContent());
  }
};
for (const [name, set] of Object.entries(CHANCE)) {
  SCENES[name] = async () => {
    const { ctx, p } = await newBoard();
    const ik = await addWin(p, 'dice'), r = W.dice.r;
    await setRect(p, ik, Object.assign({ x: Math.round((2400 - r.w) / 2), y: Math.round((1290 - r.h) / 2) }, r));
    await wait(p, 800);
    await set(p, ik);
    await deselect(p);
    await wait(p, 300);
    await shot(p, `${name}.jpg`, await around(p, ik, 24));
    await ctx.close();
  };
}

// ---- w-carrots*.jpg: the Carrots card. Choose a Carrot with Tug of war playing beside the list, then two Carrots partway:
// Volcano 7 steps in, and Long cat 9 steps in.
const carrot = async (p, ik, key, steps) => {
  const f = frame(p, ik);
  await f.locator(`[data-mode="${key}"]`).last().click(); await wait(p, 600);
  await f.getByRole('button', { name: 'Choose', exact: true }).click(); await wait(p, 600);
  await f.getByRole('button', { name: 'Start', exact: true }).click(); await wait(p, 1200);
  await f.locator('html').evaluate(async (h, n) => { for (let i = 0; i < n; i++) { window.__carrots.step(); await new Promise(r => setTimeout(r, 900)); } }, steps);
};
for (const [name, r, set] of [
  ['w-carrots', { w: 1080, h: 800 }, async (p, ik) => { await frame(p, ik).locator('[data-mode="tug-of-war"]').last().click(); await wait(p, 5200); }],
  ['w-carrots-volcano', { w: 820, h: 600 }, (p, ik) => carrot(p, ik, 'volcano', 7)],
  ['w-carrots-long-cat', { w: 820, h: 600 }, async (p, ik) => { await carrot(p, ik, 'long-cat', 9); await wait(p, 1500); }]
]) SCENES[name] = async () => {
  const { ctx, p } = await newBoard();
  const ik = await addWin(p, 'carrots');
  await setRect(p, ik, Object.assign({ x: Math.round((2400 - r.w) / 2), y: Math.round((1290 - r.h) / 2) }, r));
  await wait(p, 900);
  await set(p, ik);
  await deselect(p);
  await wait(p, 300);
  await shot(p, `${name}.jpg`, await around(p, ik, 24));
  await ctx.close();
};

// ---- w-dice-coin.gif: two pennies flipped, for What's New's Chance card. Three flips first, off film, so it ends on the
// still's Heads 5, Tails 3 (w-dice-coin.jpg): then a finger taps Flip, for Heads Tails. (It loops, so one flip is enough.)
SCENES['w-dice-coin-anim'] = async () => {
  const { ctx, p } = await newBoard();
  const ik = await addWin(p, 'dice'), r = W.dice.r;
  await setRect(p, ik, Object.assign({ x: Math.round((2400 - r.w) / 2), y: Math.round((1290 - r.h) / 2) }, r));
  await wait(p, 800);
  await chancePick(p, ik, 'mode:coin'); await chancePick(p, ik, 'coins:2');
  const f = frame(p, ik);
  for (const pair of [[0, 0], [0, 1], [1, 0]]) { await draws(p, ik, pair); await f.locator('#roll').click(); await wait(p, 2200); }   // (a flip lands within 2 s)
  await deselect(p);
  await selectWin(p, ik); await wait(p, 600);
  const F = await finger(p);
  // (At 1.5 times, not 2: the pennies are photos, and every frame of a flip changes most of them.)
  const cam = await film(p, await around(p, ik, 24), 'w-dice-coin.gif', { scale: 1.5 });
  await wait(p, 900);
  for (const pair of [[0, 1]]) {
    await draws(p, ik, pair);
    await F.tap(...await mid(f.locator('#roll')));
    await wait(p, 2600);   // (it lands within 2 s, then rests)
  }
  await wait(p, 1200);
  await cam.stop();
  log('  coin', await f.locator('#said').textContent(), await f.locator('#counts').textContent());
  await ctx.close();
};

// ---- 4a. w-youtube-player-pdf.jpg and w-youtube-player-sheet.jpg: the Player card. The water cycle PDF from the tests,
// through Select file…, on Whole page with its page toolbar. Then a Sheet's link, pasted on the window, at Text size 150%.
// The Sheet's page is a stand-in (work/sheet.html): nothing reaches Google.
SCENES['w-youtube-player-pdf'] = async () => {
  const { ctx, p } = await newBoard();
  const ik = await addWin(p, 'youtube-player');
  await setRect(p, ik, { x: 820, y: 120, w: 760, h: 900 });
  await wait(p, 800);
  await frame(p, ik).locator('#file').setInputFiles({ name: 'Water cycle.pdf', mimeType: 'application/pdf', buffer: require('fs').readFileSync(path.join(S.ROOT, 'tests', 'fixtures', 'water-cycle.pdf')) });
  await p.waitForFunction(ik => { const f = document.querySelector(`.win[data-ikey="${ik}"] iframe`); const d = f && f.contentDocument; const c = d && d.getElementById('pcount'); return !!c && /1 of 3/.test(c.textContent); }, ik, { timeout: 30000 }).catch(() => {});
  await wait(p, 1500);
  // (It takes the page's shape. Then made taller, in that shape, to be read in the guide.)
  const r0 = await p.evaluate(ik => window.__board21.state.insts.get(ik).rect, ik), h = 1060, w = Math.round(r0.w * h / r0.h);
  await setRect(p, ik, { x: Math.round((2400 - w) / 2), y: Math.round((1290 - h) / 2), w, h });
  await wait(p, 1500);
  const gap = Math.round(await frame(p, ik).locator('#pgarea').evaluate(a => a.clientHeight - document.getElementById('pg').getBoundingClientRect().height));   // (the page bar doesn't grow with it)
  if (gap > 2) { await setRect(p, ik, { x: Math.round((2400 - w) / 2), y: Math.round((1290 - h + gap) / 2), w, h: h - gap }); await wait(p, 1500); }
  await deselect(p);
  log('  shown', JSON.stringify(await frame(p, ik).locator('#pcount').innerText().catch(() => '?')), 'rect', JSON.stringify(await p.evaluate(ik => window.__board21.state.insts.get(ik).rect, ik)));
  await shot(p, 'w-youtube-player-pdf.jpg', await around(p, ik, 24));
  await ctx.close();
};
SCENES['w-youtube-player-sheet'] = async () => {
  const { ctx, p } = await newBoard();
  await ctx.route(/^https:\/\/drive\.google\.com\/file\/d\/[^/?#]+\/preview/, r => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: require('fs').readFileSync(path.join(HERE, 'sheet.html')) }));
  const ik = await addWin(p, 'youtube-player');
  await setRect(p, ik, { x: 760, y: 200, w: 880, h: 660 });
  await wait(p, 800);
  await p.frame({ name: 'b21-board:' + ik }).evaluate(text => { const dt = new DataTransfer(); dt.setData('text/plain', text); (document.activeElement || document.body).dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }, 'https://docs.google.com/spreadsheets/d/1Fq7nZ0yXc9vB8mN2lK3jH4gF5dS6aP7o/edit');
  await wait(p, 1500);
  await setRect(p, ik, { x: 760, y: 200, w: 880, h: 660 });
  await wait(p, 600);
  await choose(p, ik, '150%', { exact: true });
  await wait(p, 1200);
  await deselect(p);
  log('  frame', JSON.stringify(await frame(p, ik).locator('#player iframe').evaluate(f => ({ src: f.src, t: getComputedStyle(f).transform })).catch(() => '?')));
  await shot(p, 'w-youtube-player-sheet.jpg', await around(p, ik, 24));
  await ctx.close();
};
// ---- 4b. w-youtube-player-menu.jpg: a YouTube video with the Player ⌄ menu open, Show captions checked at its top, and
// a History of three, pasted on the window. YouTube's player is a stand-in (work/hills.jpg, with a caption line while the
// address asks for captions), and so is its oEmbed for the titles: nothing reaches YouTube.
SCENES['w-youtube-player-menu'] = async () => {
  const { ctx, p } = await newBoard();
  const hills = require('fs').readFileSync(path.join(HERE, 'hills.jpg')).toString('base64');
  const TITLES = { w4tErCyc1e0: 'The Water Cycle for Kids', mU1t1pl1c8n: 'Multiplication Song: The 3 Times Table', r3adAl0udPd: 'Read Aloud: A Rainy Day at the Pond' };
  await ctx.route(/^https:\/\/www\.youtube\.com\/embed\//, r => {
    const cc = /[?&]cc_load_policy=1(&|$)/.test(r.request().url());
    return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: '<!doctype html><meta charset="utf-8"><style>html,body{margin:0;height:100%;overflow:hidden;background:#000 url(data:image/jpeg;base64,' + hills +
      ') center/cover}p{position:absolute;left:0;right:0;bottom:8%;margin:0;text-align:center}span{background:rgba(8,8,8,.75);color:#fff;font:500 5.2vh/1.4 system-ui,sans-serif;padding:.1em .35em}</style>' +
      (cc ? '<p><span>The sun warms the water, and it rises as vapor.</span></p>' : '') });
  });
  await ctx.route(/^https:\/\/www\.youtube\.com\/oembed\?/, r => {
    const id = (/v%3D([\w-]{11})/.exec(r.request().url()) || [])[1];
    return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ title: TITLES[id] || '', type: 'video', provider_name: 'YouTube' }) });
  });
  const ik = await addWin(p, 'youtube-player');
  await setRect(p, ik, { x: 300, y: 120, w: 1240, h: 740 });
  await wait(p, 800);
  const paste = text => p.frame({ name: 'b21-board:' + ik }).evaluate(text => { const dt = new DataTransfer(); dt.setData('text/plain', text); (document.activeElement || document.body).dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }, text);
  for (const [i, id] of ['r3adAl0udPd', 'mU1t1pl1c8n', 'w4tErCyc1e0'].entries()) {
    if (i) await choose(p, ik, 'Remove video');
    await paste(`https://youtu.be/${id}`); await wait(p, 1500);
  }
  await setRect(p, ik, { x: 300, y: 120, w: 1240, h: 740 });
  await wait(p, 1200);
  await deselect(p);
  await p.click(`.win[data-ikey="${ik}"] .win-label`); await wait(p, 600);
  log('  menu', JSON.stringify(await p.$$eval('#menu .menu-item, #menu .menu-heading', els => els.map(e => e.innerText.replace(/\s+/g, ' ').trim() + (e.getAttribute('aria-checked') === 'true' ? ' ✓' : '')))));
  log('  frame', JSON.stringify(await frame(p, ik).locator('#player iframe').evaluate(f => f.src).catch(() => '?')));
  const b = union(await rectOf(p, ik), await p.locator('#menu').boundingBox());
  await shot(p, 'w-youtube-player-menu.jpg', padded(b, 24));
  await ctx.close();
};

// ---- w-mini-browser*.jpg: a website open from its bookmark, the bookmarks, and Crop partway through. The websites are made
// up, at .example addresses answered here: work/sites/planets.html, and an icon for each. Nothing reaches a real one.
const siteIcon = (bg, d) => `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 48 48"><rect width="48" height="48" fill="${bg}"/>${d}</svg>`;
const SITE_ICONS = {
  planets: siteIcon('#1f2a56', '<circle cx="24" cy="24" r="10" fill="#edd38c"/><ellipse cx="24" cy="24" rx="19" ry="5" fill="none" stroke="#fff" stroke-width="3" transform="rotate(-18 24 24)"/>'),
  fractions: siteIcon('#d9480f', '<path d="M24 24V9a15 15 0 1 1-13 22.5z" fill="#ffc078"/>'),
  maps: siteIcon('#2f7d5b', '<path d="M24 39s-11-10.5-11-19a11 11 0 0 1 22 0c0 8.500-11 19-11 19z" fill="#fff"/><circle cx="24" cy="20" r="4.500" fill="#2f7d5b"/>'),
  music: siteIcon('#7c3aed', '<path d="M19 33V14l16-3v19" fill="none" stroke="#fff" stroke-width="3.500"/><circle cx="15" cy="33" r="5" fill="#fff"/><circle cx="31" cy="30" r="5" fill="#fff"/>'),
  sky: siteIcon('#0ea5e9', '<circle cx="19" cy="19" r="7" fill="#ffd43b"/><path d="M15 35h18a6.500 6.500 0 0 0 0-13 9 9 0 0 0-17 3 5 5 0 0 0-1 10z" fill="#fff"/>')
};
const SITE_MARKS = [['Planet Pages', 'planets'], ['Fraction Kitchen', 'fractions'], ['Map Room', 'maps'], ['Music Lab', 'music'], ['Sky Watch', 'sky'], ['Story Shelf', 'stories'], ['Class Pet Camera', 'petcam', '🐹']]
  .map(([name, h, emoji], i) => Object.assign({ id: 'b' + i, url: `https://${h}.example/`, name }, emoji ? { emoji } : {}));
const MINI = {
  'w-mini-browser': async (p, ik) => { await frame(p, ik).locator('#ribbon').click(); await frame(p, ik).locator('.tile', { hasText: 'Planet Pages' }).click(); await wait(p, 900); await deselect(p); },
  'w-mini-browser-bookmarks': async (p, ik) => { await frame(p, ik).locator('#ribbon').click(); await wait(p, 700); await deselect(p); },
  // (Around the picture of the planets: the top, the bottom, and both sides dragged in. A tap on the board would end it.)
  'w-mini-browser-crop': async (p, ik) => {
    await frame(p, ik).locator('#ribbon').click(); await frame(p, ik).locator('.tile', { hasText: 'Planet Pages' }).click(); await wait(p, 900);
    await frame(p, ik).locator('#crop').click(); await wait(p, 400);
    for (const [h, dx, dy] of [['n', 0, 112], ['s', 0, -138], ['w', 142, 0], ['e', -168, 0]]) {
      const b = await p.locator(`.win[data-ikey="${ik}"] .grip.${h}`).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / (h === 'n' ? 3 : 2);
      await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + dx, y + dy, { steps: 12 }); await p.mouse.up(); await wait(p, 300);
    }
    await p.mouse.move(3, 400); await wait(p, 300);
  }
};
for (const [name, set] of Object.entries(MINI)) {
  SCENES[name] = async () => {
    const { ctx, p, blocked } = await newBoard();
    await ctx.route(/^https:\/\/[^/]*\.example\//, r => {
      const u = new URL(r.request().url()), icon = SITE_ICONS[u.hostname.split('.')[0]];
      if (/\.(png|ico)$/.test(u.pathname)) return r.fulfill(icon ? { status: 200, contentType: 'image/svg+xml', body: icon } : { status: 404, body: '' });
      return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: require('fs').readFileSync(path.join(HERE, 'sites', 'planets.html')) });
    });
    await p.evaluate(d => window.__board21.state.data.set('mini-browser:1', d), { bookmarks: SITE_MARKS, url: '', view: null });
    const ik = await addWin(p, 'mini-browser');
    await setRect(p, ik, { x: 680, y: 300, w: 1040, h: 740 });   // (the size it opens at)
    await wait(p, 600);
    await set(p, ik);
    await wait(p, 300);
    await shot(p, `${name}.jpg`, await around(p, ik, 24));
    if (blocked.length) log('  blocked', JSON.stringify(blocked.slice(0, 10)));
    await ctx.close();
  };
}

// ---- 4a. w-timer-keypad.jpg: the Timer card. The dial pad tapped and 7 3 0 typed, in the window w-timer.jpg shows.
// (The window stays chosen: the keypad closes when another window is.)
SCENES['w-timer-keypad'] = async () => {
  const { ctx, p } = await newBoard();
  const ik = await addWin(p, 'timer');
  await setRect(p, ik, { x: Math.round((2400 - W.timer.r.w) / 2), y: Math.round((1290 - W.timer.r.h) / 2), w: W.timer.r.w, h: W.timer.r.h });
  await wait(p, 800);
  const f = frame(p, ik);
  await f.locator('#typeChip').click();
  for (const k of ['7', '3', '0']) await f.locator(`#keys [data-k="${k}"]`).click();
  await wait(p, 500);
  log('  shown', JSON.stringify(await f.locator('#display').innerText()));
  await shot(p, 'w-timer-keypad.jpg', await around(p, ik, 24));
  await ctx.close();
};

// ---- 4a. w-task-timer-up.jpg: the Task Timer card. Reading's 20 minutes run out (the board's clock moved on), and time's
// up shows over Writing, which Keep going has started, in the window w-task-timer.jpg shows.
SCENES['w-task-timer-up'] = async () => {
  const { ctx, p } = await newBoard();
  const ik = await addWin(p, 'task-timer');
  await setRect(p, ik, { x: Math.round((2400 - W['task-timer'].r.w) / 2), y: Math.round((1290 - W['task-timer'].r.h) / 2), w: W['task-timer'].r.w, h: W['task-timer'].r.h });
  await wait(p, 800);
  await taskSchedule(p, ik, [{ card: 'reading', min: 20 }, { card: 'writing', min: 15 }, { card: 'clean-up', min: 5 }]);
  await frame(p, ik).locator('#btn-playpause').click();
  await wait(p, 1000);
  await S.later(p, 20 * 60000 - 1500);
  await wait(p, 2500);
  await deselect(p);
  log('  shown', JSON.stringify(await frame(p, ik).locator('#times-up').innerText()), JSON.stringify(await frame(p, ik).locator('#up-next').innerText()));
  await shot(p, 'w-task-timer-up.jpg', await around(p, ik, 24));
  await ctx.close();
};

// ---- 4a. w-this-or-that-edit.jpg and w-this-or-that-ideas.jpg: the This or That card. Edit on the cards, from This or
// That ⌄ › Edit…, then Ideas, in the window w-this-or-that.jpg shows.
for (const view of ['edit', 'ideas']) {
  SCENES['w-this-or-that-' + view] = async () => {
    const { ctx, p } = await newBoard();
    const ik = await addWin(p, 'this-or-that'), r = W['this-or-that'].r;
    await setRect(p, ik, { x: Math.round((2400 - r.w) / 2), y: Math.round((1290 - r.h) / 2), w: r.w, h: r.h });
    await wait(p, 800);
    await totVotes(p, ik, 7, 5);
    await choose(p, ik, 'Edit…', { exact: true });
    const f = frame(p, ik);
    if (view === 'ideas') await f.locator('#ideas-btn').click();
    await wait(p, 600);
    await f.locator('html').evaluate(() => { const a = document.activeElement; if (a && a.blur) a.blur(); });   // (no blinking caret or selection in the picture)
    await deselect(p);
    await wait(p, 300);
    log('  view', JSON.stringify(await f.locator('.view.on').getAttribute('id')));
    await shot(p, `w-this-or-that-${view}.jpg`, await around(p, ik, 24));
    await ctx.close();
  };
}

// ---- 4a. w-first-then-board-choices.jpg: the First/Then card. Math on FIRST, and Choices in THEN's picker with
// iPad / tablet, Building blocks, and Bubble popping. A tap on THEN opens them, in the window w-first-then-board.jpg shows.
SCENES['w-first-then-board-choices'] = async () => {
  const { ctx, p } = await newBoard();
  const ik = await addWin(p, 'first-then-board'), r = W['first-then-board'].r;
  await setRect(p, ik, { x: Math.round((2400 - r.w) / 2), y: Math.round((1290 - r.h) / 2), w: r.w, h: r.h });
  await wait(p, 800);
  await ftCard(p, ik, 'first', 'math', 'Math');
  const f = frame(p, ik);
  await f.locator('.pen[data-pen="then"]').click(); await wait(p, 400);
  await f.locator('#choices-switch').click(); await wait(p, 400);   // (on, it ticks the card on THEN, Free choice)
  for (const [search, key] of [['tablet', 'tablet'], ['blocks', 'blocks'], ['free', 'free-play'], ['bubble', 'bubbles']]) {   // (a tap on Free choice takes its tick off)
    await f.locator('#search-input').fill(search); await wait(p, 300);
    await f.locator(`.aac-tile-btn[data-key="${key}"]`).first().click(); await wait(p, 400);
  }
  await f.locator('#picker-close').click(); await wait(p, 400);
  await f.locator('#then').click(); await wait(p, 800);
  await deselect(p);
  await wait(p, 300);
  log('  choices', JSON.stringify(await f.locator('#chooser .choice').evaluateAll(b => b.map(x => x.dataset.key))));
  await shot(p, 'w-first-then-board-choices.jpg', await around(p, ik, 24));
  await ctx.close();
};

// ---- 4a. w-todo.jpg and w-todo-search.jpg: the To Do card. Title on, Morning jobs, and five items typed in with Add
// item and Enter, their emoji suggested. The window grows down as they come, so it's set back to the card's size after,
// as a teacher would. Unpack and Morning work checked, and ⋯ faint on every item. Then a tap on Reading's emoji: the
// picker beside the window, its search starting with Reading, which finds five.
const TODO_R = { w: 900, h: 780 };
async function todoList(p, ik, rect) {
  const f = frame(p, ik);
  await choose(p, ik, 'Title', { exact: true });
  await f.locator('#title').click(); await p.keyboard.type('Morning jobs'); await wait(p, 300);
  await f.locator('#add').click(); await wait(p, 300);
  const names = ['Unpack', 'Morning work', 'Reading', 'Clean up', 'Line up'];
  for (let i = 0; i < names.length; i++) { if (i) await p.keyboard.press('Enter'); await p.keyboard.type(names[i]); await wait(p, 900); }
  await p.keyboard.press('Escape'); await wait(p, 600);
  await setRect(p, ik, rect); await wait(p, 800);
  for (const i of [1, 2]) { await f.locator(`#list .row:nth-child(${i}) .check`).click(); await wait(p, 600); }
  await wait(p, 600);
  log('  items', JSON.stringify(await f.locator('#list .row').evaluateAll(rs => rs.map(r => (r.classList.contains('done') ? '✓ ' : '') + r.querySelector('.emoji').textContent + ' ' + r.querySelector('.name').textContent))));
}
SCENES['w-todo'] = async () => {
  const { ctx, p } = await newBoard();
  const ik = await addWin(p, 'todo');
  const rect = { x: Math.round((2400 - TODO_R.w) / 2), y: Math.round((1290 - TODO_R.h) / 2), w: TODO_R.w, h: TODO_R.h };
  await setRect(p, ik, rect);
  await wait(p, 800);
  await todoList(p, ik, rect);
  await deselect(p);
  await wait(p, 300);
  await shot(p, 'w-todo.jpg', await around(p, ik, 24));
  await ctx.close();
};
// ---- 4a. w-todo-follow.jpg: the To Do card, and What's New. A Task Timer partway through Math, beside a To Do that follows
// it (Follow Task Timer), with Reading and Writing checked.
SCENES['w-todo-follow'] = async () => {
  const { ctx, p } = await newBoard();
  const tt = await addWin(p, 'task-timer'), td = await addWin(p, 'todo');
  await setRect(p, tt, { x: 380, y: 300, w: 940, h: 700 });
  await setRect(p, td, { x: 1360, y: 300, w: 660, h: 700 });
  await wait(p, 800);
  await taskSchedule(p, tt, [{ card: 'reading', min: 20 }, { card: 'writing', min: 15 }, { card: 'math', min: 20 }, { card: 'clean-up', min: 5 }]);
  await choose(p, td, 'Follow Task Timer', { exact: true });
  await frame(p, tt).locator('#btn-playpause').click();
  await wait(p, 600);
  await S.later(p, 20 * 60000); await wait(p, 1200);
  await S.later(p, 23 * 60000); await wait(p, 2500);
  await p.evaluate(() => document.querySelectorAll('#toasts .toast').forEach(t => t.remove()));
  await setRect(p, td, { x: 1360, y: 300, w: 660, h: 700 });
  await deselect(p);
  await wait(p, 11000);   // (Time's up! shows for 10 seconds)
  log('  items', JSON.stringify(await frame(p, td).locator('#list .row').evaluateAll(rs => rs.map(r => (r.classList.contains('done') ? '✓ ' : '') + r.querySelector('.name').textContent))));
  await shot(p, 'w-todo-follow.jpg', await around(p, [tt, td], 24));
  await ctx.close();
};
// ---- Moving pictures for What's New: a finger's soft shadow shows each touch, only while it touches. The board is
// driven with the mouse, parked out of the way between touches so nothing shows hover. Frames are taken as fast as
// Chromium gives them and played at 25 fps (gif.js).
const PARK = [683, 5];
async function finger(p) {
  await p.evaluate(() => {
    const d = document.createElement('div');
    // (A popover, so it sits in the top layer, over the windows.)
    d.id = '__touch'; d.setAttribute('popover', 'manual');
    d.style.cssText = 'position:fixed;inset:auto;left:0;top:0;width:46px;height:46px;margin:-23px 0 0 -23px;padding:0;border:0;overflow:visible;border-radius:50%;pointer-events:none;opacity:0;transform:scale(.6);' +
      'background:radial-gradient(circle,rgba(30,41,59,.46) 0,rgba(30,41,59,.40) 55%,rgba(30,41,59,.30) 100%);box-shadow:0 0 0 2px rgba(255,255,255,.75),0 3px 12px rgba(15,23,42,.32);' +
      'transition:opacity 120ms ease-out,transform 160ms cubic-bezier(.2,.9,.3,1.2)';
    document.body.appendChild(d); d.showPopover();
    window.__touch = { at(x, y) { d.style.left = x + 'px'; d.style.top = y + 'px'; }, down() {
        d.hidePopover(); d.showPopover();   // (last in the top layer, over anything opened since)
        d.style.transition = 'none'; d.style.opacity = '0'; d.style.transform = 'scale(.6)'; void d.offsetWidth;
        d.style.transition = 'opacity 90ms ease-out,transform 140ms cubic-bezier(.2,.9,.3,1.2)'; d.style.opacity = '1'; d.style.transform = 'scale(1)';
      },
      up() { d.style.transition = 'opacity 260ms ease-in,transform 260ms ease-out'; d.style.opacity = '0'; d.style.transform = 'scale(1.18)'; } };
  });
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  let fx = 0, fy = 0;
  const touchAt = (x, y) => p.evaluate(([x, y]) => window.__touch.at(x, y), [x, y]);
  const park = () => p.mouse.move(...PARK);
  const F = {
    park,
    async down(x, y) { fx = x; fy = y; await touchAt(x, y); await p.mouse.move(x, y); await p.evaluate(() => window.__touch.down()); await p.mouse.down(); },
    async up() { await p.mouse.up(); await p.evaluate(() => window.__touch.up()); await park(); },
    async glide(x, y, ms) {
      const x0 = fx, y0 = fy, t0 = Date.now();
      for (;;) {
        const k = Math.min(1, (Date.now() - t0) / ms), e = ease(k), nx = x0 + (x - x0) * e, ny = y0 + (y - y0) * e;
        await Promise.all([p.mouse.move(nx, ny), touchAt(nx, ny)]);
        if (k >= 1) break;
        await wait(p, 12);
      }
      fx = x; fy = y;
    },
    async tap(x, y) { await F.down(x, y); await wait(p, 110); await F.up(); }
  };
  return F;
}
const mid = async loc => { const b = await loc.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
// The window selected, as a touch leaves it: its frame shows from the start, not from the first touch.
async function selectWin(p, ik) { const b = await rectOf(p, ik); await p.mouse.click(b.x + 40, b.y + 8); await p.mouse.move(...PARK); }
// Frames of the clip, as fast as they come, with when each was asked for. stop() writes the GIF to shots/.
async function film(p, clip, name, { scale = 2, fps = 25 } = {}) {   // (scale: screen pixels for each board px on screen)
  const { makeGif } = require('./gif.js');
  const fs = require('fs');
  const cdp = await p.context().newCDPSession(p);
  const frames = [];
  let rec = true;
  const taking = (async () => {
    while (rec) {
      const t = Date.now();
      const r = await cdp.send('Page.captureScreenshot', { format: 'png', clip: Object.assign({ scale }, clip), optimizeForSpeed: true });
      frames.push({ t, png: Buffer.from(r.data, 'base64') });
    }
  })();
  return {
    async stop() {
      rec = false; await taking;
      const span = frames[frames.length - 1].t - frames[0].t;
      log(`  ${frames.length} frames in ${(span / 1000).toFixed(1)} s, ${(frames.length / span * 1000).toFixed(1)} a second`);
      const gif = makeGif(frames, { fps, dip: 0.5, log });
      fs.writeFileSync(path.join(S.SHOTS, name), gif);
      log(`  wrote ${name} (${gif.length} bytes) clip ${JSON.stringify(clip)}`);
    }
  };
}

// ---- w-todo.gif: a teacher puts the morning in order and checks two off, for What's New's To Do card.
SCENES['w-todo-anim'] = async () => {
  const { ctx, p } = await newBoard();
  const ik = await addWin(p, 'todo');
  const rect = { x: Math.round((2400 - TODO_R.w) / 2), y: Math.round((1290 - TODO_R.h) / 2), w: TODO_R.w, h: TODO_R.h };
  await setRect(p, ik, rect);
  await wait(p, 800);
  // The list, out of order: Reading, Unpack, Clean up, Morning work, Line up.
  const f = frame(p, ik);
  await choose(p, ik, 'Title', { exact: true });
  await f.locator('#title').click(); await p.keyboard.type('Morning jobs'); await wait(p, 300);
  await f.locator('#add').click(); await wait(p, 300);
  const names = ['Reading', 'Unpack', 'Clean up', 'Morning work', 'Line up'];
  for (let i = 0; i < names.length; i++) { if (i) await p.keyboard.press('Enter'); await p.keyboard.type(names[i]); await wait(p, 900); }
  await p.keyboard.press('Escape'); await wait(p, 600);
  await setRect(p, ik, rect); await wait(p, 800);
  await deselect(p);
  await selectWin(p, ik); await wait(p, 600);
  const F = await finger(p);
  const row = n => f.locator('#list .row', { has: f.locator('.name', { hasText: new RegExp('^' + n + '$') }) });
  async function drag(nameFrom, nameTo) {
    const [mx, my] = await mid(row(nameFrom).locator('.more'));
    const toBox = await row(nameTo).boundingBox(), fromBox = await row(nameFrom).boundingBox();
    const ty = my + (toBox.y - fromBox.y);
    await F.down(mx, my); await wait(p, 160);
    await F.glide(mx, my - 6, 60);
    await F.glide(mx + 2, ty, 750);
    await wait(p, 220);
    await F.up();
  }
  const cam = await film(p, await around(p, ik, 24), 'w-todo.gif');
  await wait(p, 900);
  await drag('Unpack', 'Reading');                       // Unpack to the top
  await wait(p, 650);
  await drag('Morning work', 'Reading');                 // Morning work up under it
  await wait(p, 700);
  await F.tap(...await mid(row('Unpack').locator('.check')));
  await wait(p, 750);
  await F.tap(...await mid(row('Morning work').locator('.check')));
  await wait(p, 2400);
  await cam.stop();
  log('  items', JSON.stringify(await f.locator('#list .row').evaluateAll(rs => rs.map(r => (r.classList.contains('done') ? '✓ ' : '') + r.querySelector('.name').textContent))));
  await ctx.close();
};

SCENES['w-todo-search'] = async () => {
  const { ctx, p } = await newBoard();
  const ik = await addWin(p, 'todo');
  const rect = { x: 420, y: Math.round((1290 - TODO_R.h) / 2), w: TODO_R.w, h: TODO_R.h };
  await setRect(p, ik, rect);
  await wait(p, 800);
  await todoList(p, ik, rect);
  await frame(p, ik).locator('#list .row:nth-child(3) .emoji').click();
  await p.waitForSelector('#emoji-sheet'); await wait(p, 900);
  log('  search', JSON.stringify(await p.locator('#emoji-sheet').evaluate(h => { const r = h.shadowRoot; const i = r.querySelector('.b21ep-search input'), c = r.querySelector('.b21ep-cell[aria-current]'); return [i && i.value, c && c.dataset.ch, Array.from(r.querySelectorAll('.b21ep-cell')).slice(0, 8).map(x => x.dataset.ch).join('')]; })));
  await shot(p, 'w-todo-search.jpg', padded(union(await rectOf(p, ik), await p.locator('#emoji-sheet').boundingBox()), 24));
  await ctx.close();
};
// ---- 4a. w-todo-images.jpg: the To Do card, and What's New. A To Do titled Class jobs with three items typed in, two of
// them named for the teacher's own images (work/images.js), so those show by themselves. Then a tap on the goat: the picker
// beside the window, on Mine.
SCENES['w-todo-images'] = async () => {
  const { ctx, p } = await newBoard();
  await p.evaluate(async list => {
    const I = window.__board21.images;
    for (const [file, name, svg] of list) { const x = await I.prepare(new File([svg], file, { type: 'image/svg+xml' })); await I.add(x.src, name); }
  }, require('./images.js'));
  const ik = await addWin(p, 'todo'), f = frame(p, ik), sheet = p.locator('#emoji-sheet');
  const rect = { x: 420, y: Math.round((1290 - TODO_R.h) / 2), w: TODO_R.w, h: TODO_R.h };
  await setRect(p, ik, rect);
  await wait(p, 800);
  await choose(p, ik, 'Title', { exact: true });
  await f.locator('#title').click(); await p.keyboard.type('Class jobs'); await wait(p, 300);
  await f.locator('#add').click(); await wait(p, 300);
  const names = ['Feed Mr. Goat', 'Water the class plant', 'Clean up'];
  for (let i = 0; i < names.length; i++) { if (i) await p.keyboard.press('Enter'); await p.keyboard.type(names[i]); await wait(p, 900); }
  await p.keyboard.press('Escape'); await wait(p, 600);
  await setRect(p, ik, rect); await wait(p, 800);
  log('  items', JSON.stringify(await f.locator('#list .row').evaluateAll(rs => rs.map(r => (r.querySelector('.emoji img') ? '(image)' : r.querySelector('.emoji').textContent) + ' ' + r.querySelector('.name').textContent))));
  await f.locator('#list .row:nth-child(1) .emoji').click();
  await sheet.waitFor(); await wait(p, 900);
  await sheet.locator('.b21ep-clear').click(); await sheet.locator('.b21ep-tab[data-tab="mine"]').click(); await wait(p, 600);
  await shot(p, 'w-todo-images.jpg', padded(union(await rectOf(p, ik), await sheet.boundingBox()), 24));
  await ctx.close();
};

// ---- 4b. w-name-picker-groups.jpg: the guide's eight names in two groups, beside the wheel in the Picker's card.
SCENES['w-name-picker-groups'] = async () => {
  const { ctx, p } = await newBoard();
  const ik = await addWin(p, 'name-picker');
  await setRect(p, ik, { x: 750, y: 295, w: 900, h: 700 });   // (the wheel's size and place: W['name-picker'])
  await wait(p, 800);
  await addNames(p, ik);
  await choose(p, ik, 'Groups', { exact: true });
  await choose(p, ik, '2', { exact: true });
  // The same groups every time: the fair draw takes this random number.
  await frame(p, ik).locator('html').evaluate(() => { crypto.getRandomValues = a => { a[0] = 1; return a; }; });
  await pickName(p, ik, 5000);
  await deselect(p);
  await wait(p, 300);
  log('  groups', JSON.stringify(await frame(p, ik).locator('html').evaluate(() => [...document.querySelectorAll('.groups-card')].map(c => c.innerText.replace(/\s+/g, ' ').trim()))));
  log('  foot', JSON.stringify(await frame(p, ik).locator('.foot').innerText()));
  await shot(p, 'w-name-picker-groups.jpg', await around(p, ik, 24));
  await ctx.close();
};

// ---- 4c. w-name-picker-versus.jpg: two of the guide's eight names face off after the slam, in the Lightning look, beside
// the wheel and the groups in the card.
SCENES['w-name-picker-versus'] = async () => {
  const { ctx, p } = await newBoard();
  const ik = await addWin(p, 'name-picker');
  await setRect(p, ik, { x: 750, y: 295, w: 900, h: 700 });   // (the wheel's size and place: W['name-picker'])
  await wait(p, 800);
  await addNames(p, ik);
  await choose(p, ik, 'Versus', { exact: true });
  await frame(p, ik).locator('html').evaluate(() => {
    // The same pair every time, Fatima versus Ben: the fair draw takes these random numbers.
    const seq = [5, 0];
    crypto.getRandomValues = a => { a[0] = seq.length ? seq.shift() : 1; return a; };
    // The Lightning look: the deck of looks is shuffled with Math.random, and this leaves it in order, Lightning first.
    Math.random = () => 0.9999;
  });
  await pickName(p, ik, 5000);
  await deselect(p);
  await wait(p, 300);
  log('  look', await frame(p, ik).locator('.versus').getAttribute('data-look'), 'names', JSON.stringify(await frame(p, ik).locator('html').evaluate(() => [...document.querySelectorAll('.versus-name')].map(n => n.textContent))));
  log('  foot', JSON.stringify(await frame(p, ik).locator('.foot').innerText()));
  await shot(p, 'w-name-picker-versus.jpg', await around(p, ik, 24));
  await ctx.close();
};

// ---- 4d. w-name-picker-bracket.jpg: 24 names partway through a bracket, under the wheel and the groups in the card.
const NAMES24 = NAMES.concat(['Ivy', 'Jamal', 'Kai', 'Lena', 'Mateo', 'Nora', 'Omar', 'Priya', 'Quinn', 'Rosa', 'Sam', 'Tariq', 'Uma', 'Vic', 'Wen', 'Zoe']);
SCENES['w-name-picker-bracket'] = async () => {
  const { ctx, p } = await newBoard();
  const ik = await addWin(p, 'name-picker');
  await setRect(p, ik, { x: 450, y: 250, w: 1500, h: 790 });
  await wait(p, 800);
  await addNames(p, ik, NAMES24);
  await choose(p, ik, 'Bracket', { exact: true });
  // The same bracket every time: the fair draw takes this random number.
  await frame(p, ik).locator('html').evaluate(() => { crypto.getRandomValues = a => { a[0] = 1; return a; }; });
  await pickName(p, ik, 5000);
  // Partway, as a class plays it: the first round, then the left half's first two matches of round 2.
  const f = frame(p, ik);
  const ready = () => f.locator('html').evaluate(() => [...document.querySelectorAll('.bracket-ready')].map(e => +e.dataset.spot).sort((a, b) => b - a));
  for (let i = 0; i < 10; i++) {
    const r = await ready(), first = r.filter(s => s >= 32), next = first.length ? first : r.filter(s => s < 24).reverse();
    // (Each match's winner: the top name, or the bottom one, by turns.)
    const s = (next[0] & ~1) + (i % 3 === 1 ? 1 : 0);
    await f.locator(`.bracket-spot[data-spot="${s}"]`).click();
    await wait(p, 450);
  }
  await deselect(p);
  await wait(p, 300);
  log('  foot', JSON.stringify(await f.locator('.foot').innerText()));
  await shot(p, 'w-name-picker-bracket.jpg', await around(p, ik, 24));
  await ctx.close();
};

// ---- 4d2. w-name-picker-bracket-swap.jpg: the guide's eight names in a bracket before the first match. The mouse drags
// Ava down onto Eli and holds there: Ava lifted, Eli lit under her, Ava's own spot dashed, and the hint in the status
// line. The window's left part only, for the card's Good to know, and What's New.
SCENES['w-name-picker-bracket-swap'] = async () => {
  const { ctx, p } = await newBoard();
  const ik = await addWin(p, 'name-picker');
  await setRect(p, ik, { x: 750, y: 295, w: 900, h: 700 });   // (the wheel's size and place: W['name-picker'])
  await wait(p, 800);
  await addNames(p, ik);
  await choose(p, ik, 'Bracket', { exact: true });
  // The same bracket every time: the fair draw takes this random number.
  await frame(p, ik).locator('html').evaluate(() => { crypto.getRandomValues = a => { a[0] = 1; return a; }; });
  await pickName(p, ik, 5000);
  await deselect(p);
  // Where a name is on the screen: across and down its spot, as a share of it.
  const spotAt = (name, fx, fy) => p.evaluate(([ik, name, fx, fy]) => {
    const f = document.querySelector(`.win[data-ikey="${ik}"] iframe`), r = f.getBoundingClientRect(), k = r.width / f.clientWidth;
    const e = [...f.contentDocument.querySelectorAll('.bracket-spot[data-first]')].find(x => x.textContent === name).getBoundingClientRect();
    return { x: r.left + (e.left + e.width * fx) * k, y: r.top + (e.top + e.height * fy) * k };
  }, [ik, name, fx, fy]);
  // (Ava is grabbed near her top, and the mouse stops on Eli's lower edge: Ava sits where she was grabbed, over the edge,
  // and Eli shows whole above her.)
  const from = await spotAt('Ava', 0.5, 0.2), to = await spotAt('Eli', 0.5, 1.05);
  await p.mouse.move(from.x, from.y); await p.mouse.down();
  for (let i = 1; i <= 12; i++) { await p.mouse.move(from.x + (to.x - from.x) * i / 12, from.y + (to.y - from.y) * i / 12); await wait(p, 30); }
  await wait(p, 400);
  log('  lifted', JSON.stringify(await frame(p, ik).locator('html').evaluate(() => ({ up: (document.querySelector('.bracket-up') || {}).textContent, lit: (document.querySelector('.bracket-over') || {}).textContent }))));
  log('  foot', JSON.stringify(await frame(p, ik).locator('.foot').innerText()));
  // (The window's left part, so the names and the line beside Shuffle again read in the card: from above Ben to below the
  // foot, and across to just past the right half's last spot before the champion's.)
  const win = await around(p, ik, 24);
  const cut = await p.evaluate(ik => {
    const f = document.querySelector(`.win[data-ikey="${ik}"] iframe`), r = f.getBoundingClientRect(), k = r.width / f.clientWidth;
    const at = s => f.contentDocument.querySelector(`.bracket-spot[data-spot="${s}"]`).getBoundingClientRect();
    return { top: r.top + at(8).top * k, right: r.left + (at(3).right + 4) * k };
  }, ik);
  const top = Math.round(cut.top - 24);
  await shot(p, 'w-name-picker-bracket-swap.jpg', { x: win.x, y: top, width: Math.round(cut.right - win.x), height: win.y + win.height - top });
  await p.mouse.up();
  await ctx.close();
};

// ---- 4e. w-name-picker-absent.jpg: Absent… with the same 24 names, Ben, Dana, and Omar tapped absent, under the bracket in
// the card.
SCENES['w-name-picker-absent'] = async () => {
  const { ctx, p } = await newBoard();
  const ik = await addWin(p, 'name-picker');
  await setRect(p, ik, { x: 450, y: 250, w: 1500, h: 790 });   // (the bracket's size and place)
  await wait(p, 800);
  await addNames(p, ik, NAMES24);
  await choose(p, ik, 'Absent…', { exact: true });
  const f = frame(p, ik);
  for (const n of ['Ben', 'Dana', 'Omar']) { await f.locator('#tiles .nm', { hasText: new RegExp('^' + n + '$') }).click(); await wait(p, 200); }
  await deselect(p);
  await wait(p, 400);
  log('  absent', JSON.stringify(await f.locator('html').evaluate(() => [...document.querySelectorAll('.tile[aria-pressed="true"]')].map(t => t.innerText.replace(/\s+/g, ' ')))));
  await shot(p, 'w-name-picker-absent.jpg', await around(p, ik, 24));
  await ctx.close();
};

// ---- 4f. w-name-picker-breaks.jpg: the wheel with a list of brain breaks, not names, for What's New's Picker card.
const BREAKS = ['Stretch', 'Dance party', 'Jumping jacks', 'Simon says', 'Freeze', 'Yoga pose', 'Deep breaths', 'Air guitar'];
SCENES['w-name-picker-breaks'] = async () => {
  const { ctx, p } = await newBoard();
  const ik = await addWin(p, 'name-picker');
  await setRect(p, ik, { x: 750, y: 295, w: 900, h: 700 });   // (the wheel's size and place: W['name-picker'])
  await wait(p, 800);
  await addNames(p, ik, BREAKS);
  await choose(p, ik, 'Spinning wheel', { exact: true });
  // The wheel lands on Dance party every time: the fair draw takes this random number.
  await frame(p, ik).locator('html').evaluate(() => { crypto.getRandomValues = a => { a[0] = 1; return a; }; });
  await pickName(p, ik);
  await deselect(p);
  await wait(p, 300);
  log('  foot', JSON.stringify(await frame(p, ik).locator('.foot').innerText()));
  await shot(p, 'w-name-picker-breaks.jpg', await around(p, ik, 24));
  await ctx.close();
};

// The Traffic Light on its side, following a Timer in its warning (Follow timers): yellow beside the amber Timer.
SCENES['w-traffic-light'] = async () => {
  const { ctx, p, blocked } = await newBoard();
  const tl = await addWin(p, 'traffic-light'), tm = await addWin(p, 'timer');
  await setRect(p, tl, { x: 600, y: 470, w: 520, h: 290 });
  await setRect(p, tm, { x: 1160, y: 400, w: 640, h: 430 });
  await wait(p, 800);
  await startTimer(p, tm);   // 5 minutes
  await choose(p, tl, 'Follow timers', { exact: true });
  await S.later(p, 4 * 60000 + 15000);   // 45 seconds left: the Timer's warning
  await wait(p, 2500);
  await deselect(p);
  await wait(p, 300);
  log('  titles', JSON.stringify(await p.$$eval('.win .win-label', els => els.map(e => e.innerText))));
  await shot(p, 'w-traffic-light.jpg', await around(p, [tl, tm], 24));
  if (blocked.length) log('  blocked', JSON.stringify(blocked.slice(0, 10)));
  await ctx.close();
};

// The Clock card: Choose the time with the Teaching face and the digital time beside it, set to 2:50 p.m.
SCENES['w-clock'] = async () => {
  const { ctx, p } = await newBoard();
  const ik = await addWin(p, 'clock');
  await setRect(p, ik, { x: 700, y: 365, w: 1000, h: 560 });
  await wait(p, 800);
  await choose(p, ik, 'Teaching', { exact: true, sub: 'look' });
  await choose(p, ik, 'Digital', { exact: true });
  await choose(p, ik, 'Choose the time', { exact: true });
  await choose(p, ik, 'Snap to 5-minute steps', { exact: true });
  const tap = async (k, n) => { for (let i = 0; i < n; i++) { await frame(p, ik).locator(`#dig .arrow[data-k="${k}"]`).click(); await wait(p, 500); } };
  await tap('hu', 6); await tap('mu', 6);   // 8:20 a.m. → 2:50 p.m.
  await deselect(p);
  await wait(p, 600);
  log('  menu', JSON.stringify(await p.evaluate(ik => window.__board21.state.wins.get(ik).menuItems.map(i => i.label), ik)));
  await shot(p, 'w-clock.jpg', await around(p, ik, 24));
  await ctx.close();
};
// Set the clock at Half hours: 4:30 to match, and the hands dragged there by a student. The time is green, with a ✓
// on the rim, and New time is lit. (New time lands on 4:30: its pick takes this random number.)
SCENES['w-clock-set'] = async () => {
  const { ctx, p } = await newBoard();
  const ik = await addWin(p, 'clock');
  await setRect(p, ik, { x: 700, y: 365, w: 1000, h: 560 });
  await wait(p, 800);
  await choose(p, ik, 'Digital', { exact: true });
  await choose(p, ik, 'Set the clock', { exact: true });
  await choose(p, ik, 'Half hours', { exact: true, sub: 'level' });
  const f = frame(p, ik);
  await f.locator('html').evaluate(() => { Math.random = () => 9.5 / 24; });
  await f.locator('#newtime').click(); await wait(p, 600);
  // The minute hand, from where it stands round to 4:30, as a finger drags it.
  const b = await f.locator('#analog').boundingBox(), cx = b.x + b.width / 2, cy = b.y + b.height / 2, r = b.width * .35;
  const at = deg => [cx + r * Math.sin(deg * Math.PI / 180), cy - r * Math.cos(deg * Math.PI / 180)];
  const now = await f.locator('#analog').evaluate(svg => +svg.getAttribute('aria-valuenow'));
  const from = (now % 60) * 6, to = from + ((((270 - now) % 720) + 1080) % 720 - 360) * 6, n = Math.ceil(Math.abs(to - from) / 3);   // (the shorter way round)
  await p.mouse.move(...at(from)); await p.mouse.down();
  for (let i = 1; i <= n; i++) await p.mouse.move(...at(from + (to - from) * i / n));
  await p.mouse.up(); await wait(p, 900);
  await deselect(p);
  await wait(p, 600);
  log('  set', JSON.stringify(await f.locator('html').evaluate(() => ({ time: document.querySelector('#time').textContent, ok: document.getElementById('clock').classList.contains('ok') }))));
  await shot(p, 'w-clock-set.jpg', await around(p, ik, 24));
  await ctx.close();
};
// Set the clock in words, for What's New: Words on, Digital off, 4:30 to match, and the hands dragged there. The words
// are green, with a ✓ on the rim. (New time lands on 4:30, as in w-clock-set.)
SCENES['w-clock-words'] = async () => {
  const { ctx, p } = await newBoard();
  const ik = await addWin(p, 'clock');
  await wait(p, 800);
  await choose(p, ik, 'Words', { exact: true });
  await choose(p, ik, 'Set the clock', { exact: true });
  await choose(p, ik, 'Half hours', { exact: true, sub: 'level' });
  await setRect(p, ik, { x: 650, y: 130, w: 620, h: 850 });   // (Its shape: the words and New time under the dial.)
  await wait(p, 800);
  log('  rect', JSON.stringify(await rectOf(p, ik)));
  const f = frame(p, ik);
  await f.locator('html').evaluate(() => { Math.random = () => 9.5 / 24; });
  await f.locator('#newtime').click(); await wait(p, 600);
  const b = await f.locator('#analog').boundingBox(), cx = b.x + b.width / 2, cy = b.y + b.height / 2, r = b.width * .35;
  const at = deg => [cx + r * Math.sin(deg * Math.PI / 180), cy - r * Math.cos(deg * Math.PI / 180)];
  const now = await f.locator('#analog').evaluate(svg => +svg.getAttribute('aria-valuenow'));
  const from = (now % 60) * 6, to = from + ((((270 - now) % 720) + 1080) % 720 - 360) * 6, n = Math.ceil(Math.abs(to - from) / 3);
  await p.mouse.move(...at(from)); await p.mouse.down();
  for (let i = 1; i <= n; i++) await p.mouse.move(...at(from + (to - from) * i / n));
  await p.mouse.up(); await wait(p, 900);
  await deselect(p);
  await wait(p, 600);
  log('  set', JSON.stringify(await f.locator('html').evaluate(() => ({ words: (document.querySelector('#words') || {}).textContent, digital: !!document.querySelector('#dig:not([hidden])'), ok: document.getElementById('clock').classList.contains('ok') }))));
  await shot(p, 'w-clock-words.jpg', await around(p, ik, 24));
  await ctx.close();
};
// The three faces at 8:20: Simple, Old, and Teaching.
SCENES['w-clock-faces'] = async () => {
  const { ctx, p } = await newBoard();
  const iks = [];
  for (const [i, face] of ['Simple', 'Old', 'Teaching'].entries()) {
    const ik = await addWin(p, 'clock');
    await setRect(p, ik, { x: 380 + i * 560, y: 365, w: 520, h: 560 });
    await wait(p, 500);
    if (face !== 'Simple') await choose(p, ik, face, { exact: true, sub: 'look' });
    iks.push(ik);
  }
  await deselect(p);
  await wait(p, 600);
  await shot(p, 'w-clock-faces.jpg', await around(p, iks, 24));
  await ctx.close();
};
// The LED look in dark theme, with seconds and the date.
SCENES['w-clock-led'] = async () => {
  const { ctx, p } = await newBoard();
  await darkMode(p);
  const ik = await addWin(p, 'clock');
  await setRect(p, ik, { x: 750, y: 400, w: 900, h: 450 });
  await wait(p, 800);
  await choose(p, ik, 'Digital', { exact: true });
  await choose(p, ik, 'Analog', { exact: true });
  await choose(p, ik, 'LED look', { exact: true, sub: 'look' });
  await choose(p, ik, 'Show seconds', { exact: true, sub: 'look' });
  await choose(p, ik, 'Date', { exact: true });
  await deselect(p);
  await wait(p, 800);
  await p.waitForFunction(() => Date.now() % 1000 > 400 && Date.now() % 1000 < 700, null, { polling: 20 });   // (no segment mid-fade)
  await shot(p, 'w-clock-led.jpg', await around(p, ik, 24));
  await ctx.close();
};

// The Weather card: Large, on a school morning before 2 PM (Tue Dec 1, the tests' answers moved 8 days), so What to
// wear opens on Today with Wednesday a tap away.
SCENES['w-weather'] = async () => {
  const { ctx, p, blocked } = await newBoard({ at: Date.parse('2026-12-01T11:50:00-06:00'), weatherDays: 8 });
  const ik = await addWin(p, 'weather');
  await setRect(p, ik, { x: 650, y: 285, w: 1100, h: 720 });   // (Large: its content under 1300 × 760)
  await wait(p, 3000);   // (the answers in, the sky drawn)
  await deselect(p);
  await wait(p, 300);
  log('  text', JSON.stringify((await frame(p, ik).locator('#app').innerText()).replace(/\s+/g, ' ').slice(0, 160)));
  await shot(p, 'w-weather.jpg', await around(p, ik, 24));
  if (blocked.length) log('  blocked', JSON.stringify(blocked.slice(0, 10)));
  await ctx.close();
};

// ---- Noise Meter: one window through its own buttons and menu, at each level the stand-in microphone sets (dBFS; it
// learns -60 as the room's quiet, and Whisper's goal is 12 dB above it). A new window Paused, then Start: Level at Just
// right, Face at Getting loud, Dial at Too loud, and its menu with Goal open.
SCENES['w-noise-meter'] = async () => {
  const { ctx, p, blocked } = await newBoard();
  const ik = await addWin(p, 'noise-meter');
  await setRect(p, ik, { x: 750, y: 300, w: 900, h: 620 });
  await wait(p, 800);
  await deselect(p);
  const settle = async ms => { await wait(p, ms); await deselect(p); await wait(p, 300); };
  const state = () => frame(p, ik).locator('body').evaluate(b => b.dataset.state + ' ' + b.dataset.level + ' ' + b.dataset.look);
  log('  new', await state());
  await shot(p, 'w-noise-meter-paused.jpg', await around(p, ik, 24));
  await S.micDb(p, -60);   // (the room's quiet, which it learns in 2 seconds)
  await frame(p, ik).locator('#card button').click();
  await wait(p, 3000);
  await S.micDb(p, -56);   // (4 dB: Just right)
  await settle(4000);
  log('  level', await state());
  await shot(p, 'w-noise-meter.jpg', await around(p, ik, 24));
  await choose(p, ik, 'Face', { exact: true, sub: 'look' });
  await S.micDb(p, -50);   // (10 dB: Getting loud)
  await settle(7000);
  log('  face', await state());
  await shot(p, 'w-noise-meter-face.jpg', await around(p, ik, 24));
  await choose(p, ik, 'Dial', { exact: true, sub: 'look' });
  await S.micDb(p, -42);   // (18 dB: Too loud)
  await settle(7000);
  log('  dial', await state());
  await shot(p, 'w-noise-meter-dial.jpg', await around(p, ik, 24));
  await choose(p, ik, 'Level', { exact: true, sub: 'look' });
  await S.micDb(p, -56);
  await settle(6000);
  await p.click(`.win[data-ikey="${ik}"] .win-label`); await wait(p, 400);
  await p.click('#menu [data-act="sub"][data-sub="goal"]'); await wait(p, 600);
  log('  menu', JSON.stringify(await p.$$eval('#menu .menu-item', els => els.map(e => e.innerText.replace(/\s+/g, ' ').trim()))));
  log('  goal', JSON.stringify(await p.$$eval('#menu-sub .menu-item', els => els.map(e => e.innerText.trim() + (e.getAttribute('aria-checked') === 'true' ? ' ✓' : '')))));
  const b = union(await rectOf(p, ik), await p.locator('#menu').boundingBox(), await p.locator('#menu-sub').boundingBox());
  await shot(p, 'w-noise-meter-menu.jpg', padded(b, 24));
  if (blocked.length) log('  blocked', JSON.stringify(blocked.slice(0, 10)));
  await ctx.close();
};

// ---- 5. menu.jpg: the Notes window's menu
SCENES.menu = async () => {
  const { ctx, p } = await newBoard();
  const ik = await addWin(p, 'notes');
  await setRect(p, ik, { x: 600, y: 120, w: 820, h: 640 });
  await wait(p, 600);
  await typeNote(p, ik, AGENDA);
  await deselect(p);
  await p.click(`.win[data-ikey="${ik}"] .win-label`);
  await wait(p, 500);
  log('  menu', JSON.stringify(await p.$$eval('#menu .menu-item, #menu .menu-heading', els => els.map(e => e.innerText.replace(/\s+/g, ' ').trim()))));
  const b = union(await rectOf(p, ik), await p.locator('#menu').boundingBox());
  await shot(p, 'menu.jpg', padded(b, 24));
  await ctx.close();
};

// ---- 5b. language.jpg: a Timer switched to Español through its menu; its menu open again with Language tapped and the
// four languages beside it. The window sits low enough that the menu opens beside its title, so the Spanish chips and
// Iniciar show on its left.
SCENES.language = async () => {
  const { ctx, p } = await newBoard();
  const ik = await addWin(p, 'timer');
  await setRect(p, ik, { x: 160, y: 640, w: 1240, h: 400 });
  await wait(p, 800);
  await deselect(p);
  await p.click(`.win[data-ikey="${ik}"] .win-label`); await wait(p, 400);
  await p.click('#menu [data-act="lang"]'); await wait(p, 400);
  await p.click('#menu-sub [data-id="es"]'); await wait(p, 2500);   // (the window starts again in Spanish)
  await deselect(p);
  await p.click(`.win[data-ikey="${ik}"] .win-label`); await wait(p, 400);
  await p.click('#menu [data-act="lang"]'); await wait(p, 600);
  log('  flyout', JSON.stringify(await p.$$eval('#menu-sub .menu-item', els => els.map(e => e.innerText.trim() + (e.getAttribute('aria-checked') === 'true' ? ' ✓' : '')))));
  const b = union(await rectOf(p, ik), await p.locator('#menu').boundingBox(), await p.locator('#menu-sub').boundingBox());
  await shot(p, 'language.jpg', padded(b, 24));
  await ctx.close();
};

// ---- 6. settings.jpg: Settings, as it opens
SCENES.settings = async () => {
  const { ctx, p } = await newBoard();
  const a = await addWin(p, 'clock'); await setRect(p, a, { x: 1000, y: 120, w: 520, h: 560 });
  const b = await addWin(p, 'notes'); await setRect(p, b, { x: 1560, y: 120, w: 700, h: 560 });
  await typeNote(p, b, AGENDA);
  await deselect(p);
  await openSettings(p);
  log('  groups', JSON.stringify(await settingsGroups(p)));
  await shot(p, 'settings-board.jpg');
  await shot(p, 'settings.jpg', padded(union(await p.locator('#settings').boundingBox(), await p.locator('.picker-btn.left').boundingBox()), 20));
  await ctx.close();
};
// settings-appearance.jpg: Settings with Appearance open (Theme, Background, Accent color, Board shape)
SCENES.settingsLook = async () => {
  const { ctx, p } = await newBoard();
  await openSettings(p, ['bg']);
  log('  groups', JSON.stringify(await settingsGroups(p)));
  await shot(p, 'settings-appearance.jpg');
  await ctx.close();
};

// ---- build-dev.jpg and build-board.jpg: Build your own widget's last step. Settings › Advanced with Developer mode on,
// cropped to its Developer rows, then Coinflip (work/coinflip.html, a stand-in for a widget a teacher made with Gemini)
// uploaded with Upload file… and flipped once, landing on Heads.
SCENES['build-dev'] = async () => {
  const fs = require('fs'), os = require('os');
  const penny = fs.readFileSync(path.join(S.ROOT, 'widgets', 'dice', 'penny.js'), 'utf8');
  const pic = side => new RegExp(side + ":\\s*'([^']+)'").exec(penny)[1];
  const file = path.join(os.tmpdir(), 'Coinflip.html');
  fs.writeFileSync(file, fs.readFileSync(path.join(HERE, 'coinflip.html'), 'utf8').split('__HEADS__').join(pic('heads')).split('__TAILS__').join(pic('tails')));
  const { ctx, p } = await newBoard();
  await openSettings(p, ['advanced']);
  await p.click('#settings [data-act="devmode"]'); await wait(p, 600);
  const rows = p.locator('#settings .row', { has: p.locator('[data-act="devmode"], [data-act="dev-upload"]') });
  await p.locator('#settings [data-act="dev-upload"]').scrollIntoViewIfNeeded(); await wait(p, 400);   // (the last rows of Advanced)
  const boxes = []; for (let i = 0; i < await rows.count(); i++) boxes.push(await rows.nth(i).boundingBox());
  const head = await p.locator('#settings h4', { hasText: /^Developer$/ }).boundingBox();
  await shot(p, 'build-dev.jpg', padded(union(head, ...boxes), 16));
  const chooser = await Promise.all([p.waitForEvent('filechooser'), p.click('#settings [data-act="dev-upload"]')]).then(([c]) => c);
  await chooser.setFiles(file);
  await p.waitForFunction(() => Array.from(window.__board21.state.wins.values()).some(w => w.widget.dev && w.connected), null, { timeout: 8000 });
  await p.keyboard.press('Escape'); await wait(p, 500);
  if (await p.locator('#settings.open').count()) { await p.click('#settings .level-1 [data-close]'); await wait(p, 500); }
  const ik = await p.evaluate(() => Array.from(window.__board21.state.wins.values()).find(w => w.widget.dev).ikey);
  await setRect(p, ik, { x: 700, y: 260, w: 1000, h: 640 }); await wait(p, 900);
  const f = frame(p, ik);
  await f.locator('html').evaluate(() => { crypto.getRandomValues = a => { a[0] = 0; return a; }; });   // (Heads)
  await f.locator('#coin').click(); await wait(p, 2000);
  log('  coinflip', JSON.stringify(await f.locator('#say').textContent()), JSON.stringify(await p.locator(`.win[data-ikey="${ik}"] .win-label`).textContent()));
  await deselect(p);
  await shot(p, 'build-board.jpg', await around(p, ik, 24));
  await ctx.close();
};

// ---- 7. pages.jpg: three pages, the Pages menu open above ‹ Page ›
SCENES.pages = async () => {
  const { ctx, p } = await newBoard();
  const rename = async name => { await p.evaluate(() => { window.__board21.pages.rename(); }); await p.waitForSelector('#modal.open input'); await p.fill('#modal.open input', name); await p.click('#modal.open .btn.primary', { timeout: 8000 }); await wait(p, 400); log('  renamed', name); };
  const n1 = await addWin(p, 'notes'); await setRect(p, n1, { x: 700, y: 100, w: 1000, h: 640 }); await typeNote(p, n1, AGENDA);
  await rename('Morning');
  for (const [name, id, text] of [['Math', 'calculator'], ['Science', 'youtube-player']]) {
    await pickerOpen(p); await p.click('#panel [data-ctl="next"]'); await wait(p, 1500);   // + on the last page: a new page
    await rename(name);
    const w = await addWin(p, id); await setRect(p, w, { x: 1400, y: 60, w: 900, h: 640 });
  }
  await pickerOpen(p); await p.click('#panel [data-ctl="prev"]'); await wait(p, 2500);
  await pickerOpen(p);
  await p.click('#panel [data-ctl="pages"]'); await wait(p, 500);
  log('  pages menu', JSON.stringify(await p.$$eval('#pages-menu .menu-item, #pages-menu .menu-heading', els => els.map(e => e.innerText.replace(/\s+/g, ' ').trim()))));
  log('  indicator', JSON.stringify(await p.locator('#panel [data-ctl="pages"]').innerText()));
  const b = union(await p.locator('#panel').boundingBox(), await p.locator('#pages-menu').boundingBox(), await p.locator('.picker-btn.left').boundingBox());
  await shot(p, 'pages.jpg', padded(b, 24));
  await ctx.close();
};

// ---- 7b. pinned.jpg: five pins at the top of the Widget Picker, open from the right, and Period 3 open on the page
SCENES.pinned = async () => {
  const { ctx, p } = await newBoard();
  const names = [['Ava', 'Ben', 'Chloe', 'Diego', 'Emma', 'Finn'], ['Grace', 'Hugo', 'Isla', 'Jamal', 'Kai', 'Lena'], ['Mia', 'Noah', 'Olivia', 'Priya', 'Quinn', 'Rosa', 'Sam', 'Tariq']];
  const wids = await p.evaluate(n => window.__board21.pins.make([
    { widgetId: 'name-picker', name: 'Period 1', data: { names: n[0] } }, { widgetId: 'name-picker', name: 'Period 2', data: { names: n[1] } },
    { widgetId: 'name-picker', name: 'Period 3', data: { names: n[2] }, config: { style: 'wheel' } }, { widgetId: 'task-timer', name: 'Morning routine' }, { widgetId: 'timer', name: 'Transition' }]), names);
  const ik = await p.evaluate(w => window.__board21.pins.open(w, { side: 'right' }), wids[2]);
  await wait(p, 1500);
  await setRect(p, ik, { x: 900, y: 400, w: 700, h: 620 });   // (right beside the picker, so the picture is all picker and window)
  await wait(p, 1200);
  await deselect(p);
  await pickerOpen(p, 'right');
  log('  pinned', JSON.stringify(await p.$$eval('#panel [data-pin] .widget-name', els => els.map(e => e.textContent))));
  const b = union(await rectOf(p, ik), await p.locator('#panel').boundingBox(), await p.locator('.picker-btn.right').boundingBox());
  await shot(p, 'pinned.jpg', padded(b, 24));
  await ctx.close();
};

// ---- 7c. pinned-many.jpg: for What's New. A middle school teacher's forty-two pins fill the Widget Picker, open from the
// right. Pinned scrolls on its own, with its pill on the band's line saying how many more are below.
SCENES['pinned-many'] = async () => {
  const { ctx, p } = await newBoard();
  const list = [];
  for (let n = 1; n <= 7; n++) list.push({ widgetId: 'name-picker', name: `Period ${n}` });
  list.push({ widgetId: 'task-timer', name: 'Morning routine' }, { widgetId: 'timer', name: 'Transition' }, { widgetId: 'timer', name: 'Clean up' },
    { widgetId: 'name-picker', name: 'Class jobs' }, { widgetId: 'name-picker', name: 'Brain breaks' }, { widgetId: 'todo', name: 'Morning jobs' },
    { widgetId: 'this-or-that', name: 'Lunch vote' }, { widgetId: 'notes', name: 'Agenda' }, { widgetId: 'first-then-board', name: 'Math stations' },
    { widgetId: 'stopwatch', name: 'Fluency' }, { widgetId: 'traffic-light', name: 'Voice level' }, { widgetId: 'dice', name: 'Game dice' },
    { widgetId: 'zones-check-in', name: 'Check-in' }, { widgetId: 'name-picker', name: 'Spelling words' }, { widgetId: 'name-picker', name: 'Line leader' },
    { widgetId: 'name-picker', name: 'Reading groups' }, { widgetId: 'timer', name: 'Science lab' }, { widgetId: 'timer', name: 'Quiz' },
    { widgetId: 'this-or-that', name: 'Exit ticket' }, { widgetId: 'todo', name: 'Homework' }, { widgetId: 'notes', name: 'Bell work' },
    { widgetId: 'timer', name: 'Recess' }, { widgetId: 'task-timer', name: 'Pack up' });
  for (let n = 1; n <= 4; n++) list.push({ widgetId: 'timer', name: `Station ${n}` });
  list.push({ widgetId: 'timer', name: 'Partner talk' }, { widgetId: 'name-picker', name: 'Read aloud' }, { widgetId: 'notes', name: 'Word of the day' },
    { widgetId: 'name-picker', name: 'Helpers' }, { widgetId: 'name-picker', name: 'Snack' }, { widgetId: 'traffic-light', name: 'Hallway' },
    { widgetId: 'stopwatch', name: 'Fact race' }, { widgetId: 'todo', name: 'Field trip' });
  await p.evaluate(l => window.__board21.pins.make(l), list);
  await wait(p, 800);
  await pickerOpen(p, 'right');
  await wait(p, 800);
  log('  pins', (await p.$$('#panel [data-pin]')).length, 'pill', JSON.stringify(await p.locator('#panel [data-pin-below="pins"]').evaluate(e => e.hidden ? null : e.innerText.trim())));
  const b = union(await p.locator('#panel').boundingBox(), await p.locator('.picker-btn.right').boundingBox());
  await shot(p, 'pinned-many.jpg', padded(b, 24));
  await ctx.close();
};

// ---- 8. history.jpg: Board history inside Settings, beside the list, with a version open. The story: the board was
// set up at 7:45, saved by hand, then a curious student closed every window at 8:05. At 8:20 the teacher opens Board
// history.
async function untilQuiet(p, ms = 30000) { for (const end = Date.now() + ms; Date.now() < end; await wait(p, 500)) if (!(await S.toastsShown(p)).length) return true; return false; }
SCENES.history = async () => {
  const { ctx, p } = await newBoard({ at: S.MORNING - 35 * 60000 });   // 7:45 AM
  const ik = {};
  for (const id of ['clock', 'notes', 'name-picker', 'timer', 'traffic-light']) ik[id] = await addWin(p, id);
  await setRect(p, ik.clock, { x: 60, y: 50, w: 470, h: 510 });
  await setRect(p, ik.notes, { x: 570, y: 50, w: 820, h: 1150 });
  await setRect(p, ik['name-picker'], { x: 1430, y: 690, w: 910, h: 510 });
  await setRect(p, ik.timer, { x: 1430, y: 50, w: 620, h: 470 });
  await setRect(p, ik['traffic-light'], { x: 2090, y: 50, w: 250, h: 599 });
  await typeNote(p, ik.notes, AGENDA_LONG);
  await addNames(p, ik['name-picker']);
  await light(p, ik['traffic-light'], 'green');
  await frame(p, ik.timer).locator('#chips button[data-min="10"]').click(); await wait(p, 300);
  await deselect(p);
  // Board history → Save this version now → "Friday setup"
  await openSettings(p);
  await p.click('#settings [data-act="hist-open"]'); await wait(p, 1200);
  await p.click('#history [data-act="save"]'); await p.waitForSelector('#modal.open input');
  await p.fill('#modal.open input', 'Friday setup'); await p.click('#modal.open .btn.primary'); await wait(p, 800);
  await p.keyboard.press('Escape'); await wait(p, 300);
  await untilQuiet(p);
  // 8:05: everything closed (Settings → Close all)
  await S.later(p, 20 * 60000);
  await openSettings(p);
  await p.click('#settings [data-act="close-all"]'); await wait(p, 1200);
  if (await p.locator('#modal.open').count()) { log('  close-all asks', JSON.stringify(await p.locator('#modal.open').innerText())); await p.click('#modal.open .btn.primary, #modal.open .btn.danger'); await wait(p, 800); }
  await p.keyboard.press('Escape'); await wait(p, 300);
  log('  after close all', JSON.stringify(await S.toastsShown(p)));
  await untilQuiet(p);
  log('  empty hint', JSON.stringify(await p.locator('#empty-hint').innerText()));
  await S.later(p, 15 * 60000);   // 8:20
  await p.evaluate(() => { const a = document.activeElement; if (a && a.blur) a.blur(); }); await wait(p, 300);
  await shot(p, 'history-empty.jpg');
  await openSettings(p);
  await p.click('#settings [data-act="hist-open"]'); await wait(p, 1500);
  const rows = await p.$$eval('#history button', els => els.map(e => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean));
  log('  history', JSON.stringify(rows));
  await p.locator('#history [data-act="sel"]').first().click(); await wait(p, 1500);
  log('  detail', JSON.stringify((await p.locator('#history-detail').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 600)));
  await shot(p, 'history.jpg');
  await ctx.close();
};

// ---- 9b. appearance.jpg: a photo behind the board and a Purple accent, with Settings › Appearance › Background open
// beside the list. The windows sit to the right of both columns, so their purple title bars show.
SCENES.appearance = async () => {
  const { ctx, p } = await newBoard();
  const ik = {};
  for (const id of ['clock', 'notes', 'timer']) ik[id] = await addWin(p, id);
  await setRect(p, ik.clock, { x: 1380, y: 120, w: 520, h: 400 });
  await setRect(p, ik.notes, { x: 1380, y: 560, w: 820, h: 620 });
  await setRect(p, ik.timer, { x: 1940, y: 120, w: 420, h: 400 });
  await wait(p, 800);
  await choose(p, ik.clock, 'Digital', { exact: true });
  await choose(p, ik.clock, 'Analog', { exact: true });   // (digital alone)
  await typeNote(p, ik.notes, 'Field trip Friday\nBring a water bottle.');
  await startTimer(p, ik.timer, '10m');
  await p.setInputFiles('#photo-input', path.join(__dirname, 'hills.jpg')); await wait(p, 1500);
  await deselect(p);
  await openSettings(p, ['bg']);
  await p.click('#settings [data-act="accent"][data-val="purple"]'); await wait(p, 1200);
  // Scroll Settings so Appearance starts at the top: Theme, every background color, the photo, and Accent color. When
  // the list can't scroll that far, it stops as near as it can with no row or heading cut off at its top or bottom.
  log('  list', JSON.stringify(await p.evaluate(() => {
    const r = document.querySelector('#settings [data-act="theme"]').closest('.row'), b = r.closest('.sheet-body');
    const h = r.previousElementSibling && /Appearance/.test(r.previousElementSibling.textContent) ? r.previousElementSibling : r;
    const k = b.getBoundingClientRect().height / b.offsetHeight, H = b.clientHeight, max = b.scrollHeight - H;   // (k: the Size it's drawn at)
    const y = e => (e.getBoundingClientRect().top - b.getBoundingClientRect().top) / k + b.scrollTop;   // (where it sits in the list)
    const all = [...b.querySelectorAll('.row, h3')].filter(e => e.getClientRects().length), parts = all.map(e => [y(e), y(e) + e.getBoundingClientRect().height / k]);
    const cut = at => parts.some(([t, u]) => t < at - 0.5 && u > at + 0.5), clean = s => s >= 0 && s <= max && !cut(s) && !cut(s + H);
    const want = Math.min(max, y(h) - 8), at = parts.flat().flatMap(e => [e, e - H]).filter(s => s <= want && clean(s));
    b.scrollTop = clean(want) || !at.length ? want : Math.max(...at);
    const seen = all.filter(e => { const q = e.getBoundingClientRect(), bb = b.getBoundingClientRect(); return q.bottom > bb.top && q.top < bb.bottom; }).map(e => (e.querySelector('.lbl') || e).textContent.trim());
    return [seen[0], seen[seen.length - 1]];
  })));
  await wait(p, 500);
  await shot(p, 'appearance.jpg');
  await ctx.close();
};

// ---- 10. kiosk.jpg: the Widget Picker in kiosk mode
SCENES.kiosk = async () => {
  const { ctx, p } = await newBoard({ query: '?kiosk=yes' });
  await pickerOpen(p, 'left');
  log('  controls', JSON.stringify(await p.$$eval('#panel .panel-controls [data-ctl]', els => els.filter(e => !e.hidden).map(e => e.dataset.ctl + ':' + (e.getAttribute('aria-label') || e.textContent)))));
  const b = await p.locator('#panel').boundingBox(), btn = await p.locator('.picker-btn.left').boundingBox();
  await shot(p, 'kiosk.jpg', clear(padded(union(b, btn), 24), await p.locator('#empty-hint .tap').boundingBox()));
  await ctx.close();
};

// ---- 11. lock.jpg: the whole screen right after Lock everything, chosen from the left ▦: the notice, both padlocks
// lit, and a dotted line to each. The windows sit low, clear of the card and the lines. Frozen first, since shot() can
// wait up to 3 s a frame for fonts: the bar half full, and each padlock's ring partway out.
SCENES.lock = async () => {
  const { ctx, p } = await newBoard();
  const ik = {};
  for (const id of ['clock', 'notes', 'timer']) ik[id] = await addWin(p, id);
  await setRect(p, ik.clock, { x: 110, y: 620, w: 500, h: 560 });
  await setRect(p, ik.notes, { x: 1790, y: 620, w: 520, h: 560 });
  await setRect(p, ik.timer, { x: 880, y: 990, w: 640, h: 330 });
  await wait(p, 600);
  await typeNote(p, ik.notes, 'Quiet reading\nBack at 10:15');
  await startTimer(p, ik.timer, '10m');
  await deselect(p);
  await pickerOpen(p, 'left');
  log('  controls', JSON.stringify(await p.$$eval('#panel .panel-controls [data-ctl]', els => els.filter(e => !e.hidden).map(e => e.dataset.ctl + ':' + (e.getAttribute('aria-label') || e.textContent)))));
  await p.click('#panel [data-ctl="lock"]'); await wait(p, 600);
  await p.locator('#modal.open .btn', { hasText: 'Lock everything' }).click();
  await wait(p, 300);
  const frozen = await p.evaluate(() => {
    const h = window.__board21, n = h.lockNotice, card = document.querySelector('.lock-notice:not(.out) .ln-card');
    if (!n || !n.open || !card) return null;
    cancelAnimationFrame(n.raf); n.frame(h.lockNoticeMs / 2);
    for (const a of document.getAnimations()) if (a.animationName === 'ln-pulse') { a.pause(); a.currentTime = 500; }
    const f = document.activeElement; if (f && f.blur) f.blur();
    return { bar: new DOMMatrix(getComputedStyle(card.querySelector('.ln-bar i')).transform).a, text: card.innerText.replace(/\s+/g, ' ').trim() };
  });
  if (!frozen) throw new Error('the notice isn’t up');
  log('  notice', JSON.stringify(frozen));
  await shot(p, 'lock.jpg');
  await ctx.close();
};

// ---- shade.jpg: the hero's board on a school morning, the screen shade held about halfway down from the left pull tab
SCENES.shade = async () => {
  const { ctx, p } = await newBoard();
  await p.waitForSelector('.shade-tab.left:not([hidden])', { timeout: 3000 });
  const ik = {};
  for (const id of ['clock', 'calendar', 'notes', 'name-picker', 'traffic-light', 'timer']) ik[id] = await addWin(p, id);
  await setRect(p, ik.clock, { x: 60, y: 50, w: 470, h: 510 });
  await setRect(p, ik.calendar, { x: 60, y: 600, w: 470, h: 600 });
  await setRect(p, ik.notes, { x: 570, y: 50, w: 820, h: 1150 });
  await setRect(p, ik['name-picker'], { x: 1430, y: 690, w: 910, h: 510 });
  await setRect(p, ik.timer, { x: 1430, y: 50, w: 620, h: 470 });
  await setRect(p, ik['traffic-light'], { x: 2090, y: 50, w: 250, h: 599 });
  await wait(p, 800);
  await typeNote(p, ik.notes, AGENDA_LONG);
  await addNames(p, ik['name-picker']);
  await light(p, ik['traffic-light'], 'green');
  await startTimer(p, ik.timer);
  await deselect(p);
  // The mouse pulls the left pull tab down to about 55% of the screen and holds it there.
  const f = await p.locator('.shade-tab.left .face').boundingBox();
  if (!f) throw new Error('no pull tab');
  await p.mouse.move(f.x + f.width / 2, f.y + f.height / 2); await p.mouse.down();
  await p.mouse.move(f.x + f.width / 2, 768 * 0.55, { steps: 12 });
  await wait(p, 400);
  log('  shade', JSON.stringify(await p.evaluate(() => window.__board21.shade.state())));
  await shot(p, 'shade.jpg');
  await p.mouse.up();
  await ctx.close();
};

// ---- shade.gif: for What's New's Screen shade card. The same board as shade.jpg. A finger pulls the left pull tab down
// past the middle and lets go, and the shade keeps going down. The class sees a plain board. Then a finger pushes it up
// from its bottom corner, lets go, and the board is back. (Filmed at 1 screen pixel for each board px: the shade's move
// changes most of the picture.)
SCENES['shade-anim'] = async () => {
  const { ctx, p } = await newBoard();
  await p.waitForSelector('.shade-tab.left:not([hidden])', { timeout: 3000 });
  const ik = {};
  for (const id of ['clock', 'calendar', 'notes', 'name-picker', 'traffic-light', 'timer']) ik[id] = await addWin(p, id);
  await setRect(p, ik.clock, { x: 60, y: 50, w: 470, h: 510 });
  await setRect(p, ik.calendar, { x: 60, y: 600, w: 470, h: 600 });
  await setRect(p, ik.notes, { x: 570, y: 50, w: 820, h: 1150 });
  await setRect(p, ik['name-picker'], { x: 1430, y: 690, w: 910, h: 510 });
  await setRect(p, ik.timer, { x: 1430, y: 50, w: 620, h: 470 });
  await setRect(p, ik['traffic-light'], { x: 2090, y: 50, w: 250, h: 599 });
  await wait(p, 800);
  await typeNote(p, ik.notes, AGENDA_LONG);
  await addNames(p, ik['name-picker']);
  await light(p, ik['traffic-light'], 'green');
  await startTimer(p, ik.timer);
  await wait(p, 800);   // (the Timer's Start selects its window a moment later: then the tap away)
  await deselect(p);
  await p.mouse.move(...PARK); await wait(p, 400);
  const F = await finger(p);
  const face = async () => { const b = await p.locator('.shade-tab.left .face').boundingBox(); if (!b) throw new Error('no pull tab'); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const cam = await film(p, { x: 0, y: 0, width: 1366, height: 768 }, 'shade.gif', { scale: 1 });
  await wait(p, 1000);
  // Down: press the pull tab, pull past the middle, let go. It keeps going down.
  let [x, y] = await face();
  await F.down(x, y); await wait(p, 140);
  await F.glide(x, 768 * 0.62, 700);
  await F.up();
  await wait(p, 2200);
  log('  down', JSON.stringify(await p.evaluate(() => window.__board21.shade.state())));
  // Up: press the pull tab at the bottom corner, push it up past the middle, let go. The board is back.
  [x, y] = await face();
  await F.down(x, y); await wait(p, 140);
  await F.glide(x, 768 * 0.36, 650);
  await F.up();
  await wait(p, 1800);
  await cam.stop();
  log('  up', JSON.stringify(await p.evaluate(() => window.__board21.shade.state())));
  await ctx.close();
};

// ---- welcome.jpg: a new board, the first thing a teacher sees (the welcome, close enough to read)
SCENES.welcome = async () => {
  const { ctx, p } = await newBoard({ welcome: true });
  if (!await p.evaluate(() => window.__board21.welcome.on)) throw new Error('the welcome isn’t up');
  await p.evaluate(() => { const a = document.activeElement; if (a && a.blur) a.blur(); });
  log('  tiles', JSON.stringify(await p.locator('#welcome .wl-btn b').allInnerTexts()));
  await p.locator('#welcome .wc').evaluate(e => Promise.all(e.getAnimations().map(a => a.finished)));   // (it comes in, growing)
  await wait(p, 300);
  await shot(p, 'welcome.jpg', padded(await p.locator('#welcome .wc').boundingBox(), 24));
  await ctx.close();
};

// ---- sync.jpg: Board Sync's set-up at its folder step, Make your folder
SCENES.sync = async () => {
  const { ctx, p } = await newBoard();
  await openSettings(p);
  await p.click('#settings [data-act="link-setup"]');
  await p.waitForSelector('#sync-setup.open[data-step="start"]');
  await p.locator('#sync-setup .ss-tile', { hasText: 'Make a 21Board folder' }).click();
  await p.waitForSelector('#sync-setup.open[data-step="pick"]');
  await p.locator('#sync-setup .ss-card').evaluate(e => Promise.all(e.getAnimations().map(a => a.finished)));
  await p.evaluate(() => { const a = document.activeElement; if (a && a.blur) a.blur(); });
  const title = await p.locator('#ss-title').innerText();
  log('  step', JSON.stringify(title));
  if (title !== 'Make your folder') throw new Error(`set-up’s folder step says “${title}”`);
  await p.addStyleTag({ content: '#settings { visibility: hidden; }' });   // (around the card: only the dim, no cut-off Settings)
  await shot(p, 'sync.jpg', padded(await p.locator('#sync-setup .ss-card').boundingBox(), 28));
  await ctx.close();
};

// ---- apps.jpg: 21Timer on its own in a 520 × 400 Chromebook window, its name ⌄ in the window's title bar (a stand-in
// for Chrome's, 33 px tall, with the space where Chrome draws its buttons left empty), a 5-minute Timer running, and its
// list open.
SCENES.apps = async () => {
  const { ctx, p } = await newBoard();
  const base = new URL('./', p.url()).href;
  await p.close();
  await ctx.addInitScript(() => {
    if (window.top !== window) return;
    const o = new EventTarget();
    Object.defineProperty(o, 'visible', { get: () => true });
    o.getTitlebarAreaRect = () => new DOMRect(0, 0, Math.max(0, innerWidth - 138), 33);
    Object.defineProperty(navigator, 'windowControlsOverlay', { value: o, configurable: true });
  });
  const a = await ctx.newPage();
  a.on('pageerror', e => log('  pageerror:', e.message));
  await a.setViewportSize({ width: 520, height: 400 });
  await a.goto(base + 'widgets/timer/app/');
  await a.waitForFunction(() => { const f = document.getElementById('frame'); try { return !!(f && f.contentWindow.Board21 && f.contentWindow.Board21.context); } catch (e) { return false; } }, null, { timeout: 15000 });
  const f = a.frameLocator('#frame');
  await f.locator('#chips button[data-min="5"]').click();
  await f.locator('#go').click();
  await wait(a, 3000);
  await a.click('#barbtn');
  await wait(a, 500);
  const rows = await a.$$eval('#pop > *', els => els.map(e => (e.tagName === 'HR' ? '—' : e.innerText.trim())));
  log('  list', JSON.stringify(rows));
  await shot(a, 'apps.jpg');
  await ctx.close();
};
