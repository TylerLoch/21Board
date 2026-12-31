// Notes, Chance, First/Then, Standards picks, and the district apps.
'use strict';
module.exports = T => {
  const {
    fs, path, ROOT, OUT, ok, freeBoard, openSettings, setTheme, driveDevice, linkFolder, addWin, heard, eventually,
    release, stamped, STAMPED, boardUp, endWelcome, contrast, wordsOf, pictureCards, setLanguage, fillNote, leftovers, BASE, setCornerClock, lockBoard, unlockBoard,
    drawPic, picFile, copyPic, copyText, sendFiles, picWins, syncDev, deliver, exchange, readPhotos, ownJSON, ikOf, saveData, skip, copiesOf, syncWaits, hear, CH_AUDIO, CH_WATCH, frameNamed, keepMenu,
    ttIn, ttUp, ttPlan, ttRun
  } = T;
  // A window's menu as one line: a line as —, a heading in [ ], a row of swatches in { }, ✓ where ticked, (off) where greyed.
  // (A no-break space reads as a space.)
  const ftMenuOf = (p, k) => p.evaluate(k => window.__board21.state.wins.get(k).menuItems.map(i => i.separator ? '—' : i.heading ? `[${i.label}]`
    : i.swatches ? `{${i.swatches.map(s => (s.checked ? '✓ ' : '') + s.label).join(', ')}}` : (i.checked ? '✓ ' : '') + i.label + (i.disabled ? ' (off)' : '')).join(' | ').replace(/\u00A0/g, ' '), k);
  // First/Then content, as another tab saves it: the board keeps it, and the window shows it.
  const ftPut = (p, k, data) => p.evaluate(([k, d]) => { const B = window.__board21; B.state.data.set(k, d); B.writer.put(`data:${B.state.boardId}:${k}`, 'data', d); B.state.wins.get(k).post('data', { data: d, reason: 'remote' }); }, [k, data]);
  // Counts the chimes a copy plays (each chime makes one AudioContext): window.__chimes in its frame.
  const FT_CHIMES = () => { const A = window.AudioContext; if (A) window.AudioContext = class extends A { constructor(...a) { super(...a); window.__chimes = (window.__chimes || 0) + 1; } }; };
  // What a First/Then window shows, measured in it, in CSS px of the window (zoom turns them into screen px): the layout,
  // each card (its name and lines, the picture's em and ink, the check, FIRST or THEN, the pencil, and what a screen reader
  // hears), All done, and the question at All done. Colors as rgb(), over white where they're see-through.
  const ftFace = async (p, k) => Object.assign(await p.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('html').evaluate(() => {
    const $ = id => document.getElementById(id), body = document.body;
    const R = e => { const q = e.getBoundingClientRect(); return { l: q.left, t: q.top, r: q.right, b: q.bottom, w: q.width, h: q.height }; };
    const css = (e, prop) => getComputedStyle(e)[prop], px = (e, prop = 'fontSize') => parseFloat(css(e, prop)) || 0;
    const shown = e => !!e && e.getClientRects().length > 0 && css(e, 'visibility') !== 'hidden';
    const boxes = e => { const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()].filter(q => q.width > 0.5); };
    const lines = e => new Set(boxes(e).map(q => Math.round(q.top))).size;
    const spreads = e => (css(e, 'boxShadow').match(/(?:-?[\d.]+px\s+){3}-?[\d.]+px/g) || []).map(s => parseFloat(s.trim().split(/\s+/)[3]));
    const g2 = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
    const rgb = c => { g2.fillStyle = '#fff'; g2.fillRect(0, 0, 1, 1); g2.fillStyle = c; g2.fillRect(0, 0, 1, 1); const d = g2.getImageData(0, 0, 1, 1).data; return `rgb(${d[0]}, ${d[1]}, ${d[2]})`; };
    const probe = v => { const i = document.createElement('i'); i.style.color = `var(${v})`; body.appendChild(i); const c = rgb(css(i, 'color')); i.remove(); return c; };
    // (a word broken across lines: a letter on another line than the one before it, unless right after a hyphen or a soft hyphen)
    const broken = e => {
      const t = e.firstChild, out = []; let at = 0;
      if (!t || t.nodeType !== 3) return out;
      for (const w of t.data.split(' ')) {
        let top = null;
        for (let i = 0; i < w.length; i++) {
          if (w[i] === '\u00AD') continue;
          const g = document.createRange(); g.setStart(t, at + i); g.setEnd(t, at + i + 1);
          const q = [...g.getClientRects()].filter(x => x.width > 0.5).pop();
          if (!q) continue;
          if (top !== null && Math.abs(q.top - top) > 2 && !/[-\u00AD]$/.test(w.slice(0, i))) { out.push(w.replace(/\u00AD/g, '')); break; }
          top = q.top;
        }
        at += w.length + 1;
      }
      return out;
    };
    // (whole: nothing cut sideways, and every letter inside its box, but for the font's own room above and below its line)
    const text = e => ({ text: e.textContent.replace(/\u00AD/g, '').trim(), fs: px(e), weight: css(e, 'fontWeight'), lines: lines(e), rect: R(e), color: rgb(css(e, 'color')),
      whole: e.scrollWidth <= e.clientWidth + 1 && boxes(e).every(q => q.left >= R(e).l - 0.5 && q.right <= R(e).r + 0.5 && q.top >= R(e).t - 0.1 * px(e) && q.bottom <= R(e).b + 0.1 * px(e)) });
    const cardOf = id => {
      const c = $(id), slot = $('slot-' + id);
      if (!c || !slot) return null;
      const word = c.querySelector('.band .word'), band = c.querySelector('.band'), name = c.querySelector('.name'), e = c.querySelector('.pic .glyph .e'), ck = c.querySelector('.check'), pen = slot.querySelector(`.pen[data-pen="${id}"]`);
      const box = R(c), bw = px(c, 'borderTopWidth'), eb = R(e), em = px(e), mid = (eb.t + eb.b) / 2, ends = boxes(word).map(q => q.right);
      return { id, rect: box, inner: { l: box.l + bw, t: box.t + bw, r: box.r - bw, b: box.b - bw }, edge: rgb(css(c, 'borderTopColor')), shadow: css(c, 'boxShadow'), surface: rgb(css(c, 'backgroundColor')),
        band: Object.assign(R(band), { bg: rgb(css(band, 'backgroundColor')) }),
        word: { text: word.innerText, fs: px(word), lines: lines(word), cut: word.scrollWidth > word.clientWidth + 1, end: ends.length ? Math.max(...ends) : 0, color: rgb(css(word, 'color')) },
        name: Object.assign(text(name), { cut: name.scrollWidth > name.clientWidth + 1 || R(name).b > box.b - bw + 0.5 || boxes(name).some(q => q.left < R(name).l + px(name, 'paddingLeft') - 0.5 || q.right > R(name).r - px(name, 'paddingRight') + 1), broken: broken(name) }),   // (a word that runs into the name's side room is cut too: scrollWidth can't see it)
        em, ink: { l: eb.l, r: eb.r, t: mid - 0.6 * em, b: mid + 0.6 * em }, fade: { opacity: css(e, 'opacity'), filter: css(e, 'filter') },
        check: shown(ck) ? Object.assign(R(ck), { ring: spreads(ck).pop() || 0, bg: rgb(css(ck, 'backgroundColor')), tick: rgb(css(ck.querySelector('svg'), 'stroke')), path: ck.querySelector('path').getAttribute('d') }) : null,
        pen: shown(pen) ? { rect: R(pen), chip: R(pen.querySelector('.chip')), label: pen.getAttribute('aria-label') } : null,
        now: c.classList.contains('now'), done: c.classList.contains('done'), role: c.getAttribute('role'), pressed: c.getAttribute('aria-pressed'), disabled: c.getAttribute('aria-disabled'), label: c.getAttribute('aria-label') };
    };
    const ad = document.querySelector('.alldone'), ask = $('ask'), face = $('face');
    const button = id => { const b = $(id); return b && shown(b) ? Object.assign(text(b), { bg: rgb(css(b, 'backgroundColor')) }) : null; };
    // The words the face shows outside the pictures, and its controls in order.
    const words = [];
    if (face) for (const w = document.createTreeWalker(face, NodeFilter.SHOW_TEXT); w.nextNode();) { const n = w.currentNode; if (n.data.trim() && shown(n.parentElement) && !n.parentElement.closest('.pic')) words.push(n.parentElement.innerText.trim()); }
    return { W: innerWidth, H: innerHeight, scroll: document.scrollingElement.scrollWidth, layout: body.classList.contains('stack') ? 'stack' : body.classList.contains('side') ? 'side' : '',
      nopens: body.classList.contains('nopens'), theme: body.dataset.theme, bg: rgb(css(body, 'backgroundColor')), anims: document.getAnimations().length,
      vars: { accent: probe('--b21-accent'), onAccent: probe('--b21-on-accent'), surface2: probe('--b21-surface-2'), bg: probe('--b21-bg') },
      cards: ['first', 'then'].map(cardOf), words, arrow: shown(document.querySelector('.arrow')),
      controls: face ? [...face.querySelectorAll('button, [role="button"]')].filter(shown).map(b => b.id ? '#' + b.id : '.pen ' + (b.dataset.pen || b.textContent)) : [],
      allDone: shown(ad) ? (() => { const q = R(ad), g = spreads(ad)[0] || 0; return Object.assign(text(ad), { rect: { l: q.l - g, t: q.t - g, r: q.r + g, b: q.b + g }, hidden: [...ad.querySelectorAll('[aria-hidden="true"]')].map(x => x.textContent).join(''), bg: rgb(css(ad, 'backgroundColor')) }); })() : null,
      ask: ask && shown(ask) ? { role: ask.getAttribute('role'), modal: ask.getAttribute('aria-modal'), name: (ask.getAttribute('aria-labelledby') || '').split(' ').map(i => ($(i) || {}).textContent || '').join(' ').trim(),
        box: Object.assign(R($('ask-box')), { bg: rgb(css($('ask-box'), 'backgroundColor')) }), line: text($('ask-line')), start: button('ask-start'), cancel: button('ask-cancel'), tab: [...ask.querySelectorAll('button')].map(b => b.id) } : null,
      inert: !!(face && face.inert), focus: document.activeElement ? document.activeElement.id || document.activeElement.tagName : '', said: ($('said') || {}).textContent || '', chimes: window.__chimes || 0 };
  }), { zoom: await p.evaluate(k => { const f = document.querySelector(`.win[data-ikey="${k}"] iframe`); return f.getBoundingClientRect().width / f.clientWidth; }, k) });
  // The middle of what sel finds in a First/Then window, in the board's coordinates. over: only where it lies under this
  // other element (the middle of the two's overlap). null where it shows nothing.
  const ftAt = (p, k, sel, over) => p.evaluate(([k, sel, over]) => {
    const f = document.querySelector(`.win[data-ikey="${k}"] iframe`), r = f.getBoundingClientRect(), z = r.width / f.clientWidth, d = f.contentDocument;
    let b = d.querySelector(sel).getBoundingClientRect();
    if (over) { const o = d.querySelector(over).getBoundingClientRect(); b = { left: Math.max(b.left, o.left), top: Math.max(b.top, o.top), width: Math.min(b.right, o.right) - Math.max(b.left, o.left), height: Math.min(b.bottom, o.bottom) - Math.max(b.top, o.top) }; }
    return b.width > 0 && b.height > 0 ? { x: r.left + (b.left + b.width / 2) * z, y: r.top + (b.top + b.height / 2) * z } : null;
  }, [k, sel, over || null]);
  // A real tap there, so the board's drag from inside and its focus run.
  const ftTap = async (p, k, sel, over) => {
    const at = await ftAt(p, k, sel, over);
    if (!at) return false;
    await p.mouse.click(at.x, at.y);
    return true;
  };
  // Tyler's boards: a Chromebook, 1366 × 768 with the default 16:9 board at Size 80% (zoom about 0.57), or the panel, 1920 ×
  // 1080 at Size 200% (zoom 2). A First/Then window opens on it, with its chimes counted. touch: a touch screen.
  const ftBoard = async (browser, errors, panel = false, touch = false) => {
    const ctx = await browser.newContext({ viewport: panel ? { width: 1920, height: 1080 } : { width: 1366, height: 768 }, hasTouch: touch });
    await ctx.addInitScript(FT_CHIMES);
    const p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message));
    await p.goto(BASE); await boardUp(p);
    if (panel) { await p.evaluate(() => window.__board21.setBoardScale(2)); await p.waitForTimeout(300); }
    const k = await addWin(p, 'first-then-board');
    await eventually(() => p.evaluate(k => { const w = window.__board21.state.wins.get(k); return !!(w && w.connected && w.menuItems.length); }, k));
    return { ctx, p, k };
  };
  // A First/Then window's content size, w × h in CSS px, or 'fill' to fill the board. Waits until its frame has it (the
  // panel's board holds 500 CSS px at most: a taller window stops there).
  const ftSize = async (p, k, w, h) => {
    await p.evaluate(([k, w, h]) => { const B = window.__board21; if (w === 'fill') { B.setMaximized(k, true); return; } B.setMaximized(k, false); B.setRect(k, { x: 40, y: 40, w, h: h + 40 }); B.focusWin(k); }, [k, w, h]);
    let was = '';
    await eventually(async () => { const s = await p.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('html').evaluate(() => innerWidth + ' × ' + innerHeight); const same = s === was; was = s; return s === `${w} × ${h}` || (same && w === 'fill') || (same && s.startsWith(w + ' ')); }, 4000);
    await p.mouse.move(1, 1); await p.waitForTimeout(200);
  };
  // The card sheet of a First/Then window (New card, or a card's pencil) as it shows: its heading, the picture (▣ width ×
  // height for an image, or the emoji, faded or not), the name, Done on or off, Delete card, and what has the keyboard.
  const ftSheet = (p, k) => p.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('html').evaluate(() => {
    const $ = id => document.getElementById(id), vis = e => !!e && e.getClientRects().length > 0, e = $('card-pic').querySelector('.e'), im = e.querySelector('img');
    return vis($('card-sheet')) ? { title: vis($('card-title')) ? $('card-title').textContent : '', pic: im ? `▣${im.naturalWidth}×${im.naturalHeight}` : e.textContent, faded: +getComputedStyle(e).opacity < 1, label: $('card-pic').getAttribute('aria-label'),
      name: $('card-name').value, done: !$('card-done').disabled, del: vis($('card-delete')), ask: vis($('card-ask')) ? $('card-ask-line').textContent : '', at: (document.activeElement || {}).id || '' } : null;
  }).catch(() => null);
  // Add image… in the emoji picker, opened from the card sheet: a file, its name (name: another one), then Add. Resolves
  // with the name it had there.
  const ftAddImage = async (p, k, file, name) => {
    const S = sel => p.locator('#emoji-sheet ' + sel);
    await p.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('#card-pic').click();
    await S('.b21ep-cell').first().waitFor({ timeout: 5000 });
    const [fc] = await Promise.all([p.waitForEvent('filechooser', { timeout: 5000 }), S('.b21ep-add').click()]);
    await fc.setFiles(file);
    return ftNameImage(p, name);
  };
  const ftNameImage = async (p, name) => {
    const S = sel => p.locator('#emoji-sheet ' + sel);
    await S('.b21ep-step').waitFor({ timeout: 10000 });
    const was = await S('.b21ep-name').inputValue();
    if (name !== undefined) await S('.b21ep-name').fill(name);
    await S('.b21ep-yes').click();
    await S('.b21ep').waitFor({ state: 'detached', timeout: 5000 });
    return was;
  };
  // Mine in the emoji picker: each image's name and id, newest first.
  const ftMine = p => p.evaluate(() => window.__board21.images.list().map(x => ({ id: x.id, name: x.name, src: x.src })));
  // Today on this computer, as '2026-12-01', and n days from it.
  const ftDay = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  // To Do. The 🎉s a window has shown, counted in its frame: window.__party, and the most sparks at once, window.__sparks.
  const TD_PARTY = () => addEventListener('DOMContentLoaded', () => {
    const fx = document.getElementById('fx');
    if (!fx || !document.getElementById('list')) return;
    window.__party = 0; window.__sparks = 0;
    new MutationObserver(() => { if (fx.querySelector('.party')) window.__party++; window.__sparks = Math.max(window.__sparks, fx.querySelectorAll('.spark').length); }).observe(fx, { childList: true });
  });
  // Tyler's Chromebook board (as ftBoard's), with a To Do window on it, its 🎉s counted.
  const tdBoard = async (browser, errors) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx.addInitScript(TD_PARTY);
    const p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message));
    await p.goto(BASE); await boardUp(p);
    const k = await addWin(p, 'todo');
    await eventually(() => p.evaluate(k => { const w = window.__board21.state.wins.get(k); return !!(w && w.connected && w.menuItems.length); }, k));
    return { ctx, p, k };
  };
  const tdSaved = (p, k) => p.evaluate(k => window.__board21.state.data.get(k) || null, k);
  const tdConf = (p, k) => p.evaluate(k => window.__board21.state.conf.get(k) || null, k);
  // A row of To Do ⌄, tapped as a teacher does (a menu that stays open closes with Escape), and its own rows before the
  // board's: each its label, ✓ where ticked, (off) where greyed.
  const tdChoose = async (p, k, id) => { await p.click(`.win[data-ikey="${k}"] .win-label`); await p.waitForSelector('#menu.open'); await p.click(`#menu [data-id="${id}"]`); await p.waitForTimeout(400); if (await p.locator('#menu.open').count()) await p.keyboard.press('Escape'); };
  const tdRows = async (p, k) => (await ftMenuOf(p, k)).split(' | ').filter(x => x !== '—').slice(0, 5).join(' | ');
  const tdBox = i => `#list .row:nth-child(${i + 1}) .check`;
  // What a To Do window shows, in its CSS px: each row (its name and emoji, checked, its lines, cut off or not, the name's
  // size, the box's width and corner, the emoji's size and whether it shows, the box's fill and the ✓'s ink, typed in or
  // not, and the pointer over its box, name, emoji, and row), the title row, Add item, the ⋯ showing, the 🎉s so far, and
  // the board's accent. Colors as rgb().
  const tdLook = (p, k) => p.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('html').evaluate(() => {
    const css = (e, prop) => getComputedStyle(e)[prop], R = e => e.getBoundingClientRect();
    const shown = e => !!e && e.getClientRects().length > 0 && css(e, 'visibility') !== 'hidden';
    const lines = e => { const g = document.createRange(); g.selectNodeContents(e); return new Set([...g.getClientRects()].filter(q => q.width > 0.5).map(q => Math.round(q.top))).size; };
    const rows = [...document.querySelectorAll('#list .row')].map(li => {
      const n = li.querySelector('.name'), b = li.querySelector('.box'), g = li.querySelector('.glyph'), e = li.querySelector('.emoji'), c = li.querySelector('.check');
      return { name: n.textContent, emoji: g.textContent, done: li.classList.contains('done') && c.getAttribute('aria-checked') === 'true', lines: lines(n),
        cut: n.scrollWidth > n.clientWidth + 1 || R(n).right > innerWidth + 0.5 || R(li).right > innerWidth + 0.5, f: parseFloat(css(n, 'fontSize')),
        box: R(b).width, round: css(b, 'borderTopLeftRadius'), glyph: parseFloat(css(g, 'fontSize')), emojiShown: shown(e), fill: css(b, 'backgroundColor'),
        ink: css(li.querySelector('.tick'), 'stroke'), editable: n.isContentEditable, cursor: { box: css(c, 'cursor'), name: css(n, 'cursor'), emoji: css(e, 'cursor'), row: css(li, 'cursor') } };
    });
    const i = document.createElement('i'); i.style.color = 'var(--b21-accent)'; document.body.appendChild(i); const accent = css(i, 'color'); i.remove();
    return { rows, head: shown(document.getElementById('head')), title: document.getElementById('title').textContent, titleEditable: document.getElementById('title').isContentEditable,
      add: shown(document.getElementById('add')), more: [...document.querySelectorAll('.more')].filter(shown).length, party: window.__party || 0, sparks: window.__sparks || 0,
      focus: document.activeElement ? document.activeElement.className : '', accent };
  });
  const tdNames = L => L.rows.map(r => r.name).join(' | ');
  // To Do's smallest window, from the board's catalog: { w, h } in CSS px.
  const tdMin = p => p.evaluate(() => { const w = window.__board21.catalog().find(c => c.id === 'todo').win; return { w: w.minWidth, h: w.minHeight }; });
  // The words of a To Do window's names that break across two lines, each with its name. Words joined by a no-break space
  // count as one, as the browser keeps them on one line.
  const tdBroken = (p, k) => p.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('html').evaluate(() => [...document.querySelectorAll('#list .name')].flatMap(n => {
    const t = n.firstChild, out = [];
    if (!t || t.nodeType !== 3) return out;
    for (const m of t.data.matchAll(/(?:\S|[   ﻿])+/g)) {
      const g = document.createRange(); g.setStart(t, m.index); g.setEnd(t, m.index + m[0].length);
      if (new Set([...g.getClientRects()].filter(q => q.width > 0.5).map(q => Math.round(q.top))).size > 1) out.push(`${m[0]} (${t.data})`);
    }
    return out;
  }));
  // A point in row i's own padding, after its name, in the board's coordinates.
  const tdPad = (p, k, i) => p.evaluate(([k, i]) => {
    const f = document.querySelector(`.win[data-ikey="${k}"] iframe`), r = f.getBoundingClientRect(), z = r.width / f.clientWidth;
    const row = f.contentDocument.querySelectorAll('#list .row')[i], b = row.getBoundingClientRect(), n = row.querySelector('.name').getBoundingClientRect();
    return { x: r.left + (n.right + (b.right - n.right) / 2) * z, y: r.top + (b.top + b.height / 2) * z, w: (b.right - n.right) * z };
  }, [k, i]);
  const TD_LIST = (o = {}) => ({ title: o.title || '', items: [['a1', 'Line up', '🚶'], ['a2', o.long || 'Snack', '🍎'], ['a3', 'Read', '📚']].map(([id, name, emoji], i) => ({ id, name, emoji, done: !!(o.done && o.done.includes(i)) })) });
  const TD_NAMES = ['Unpack', 'Morning work', 'Reading', 'Math', 'Lunch', 'Recess', 'Science', 'Art', 'Music', 'Library', 'Clean up', 'Line up', 'Spelling', 'Snack', 'Gym', 'Writing'];
  // Where a To Do window's rows are, in its CSS px ([left, top, width, height] each), the size its text shows at, and
  // whether all of it shows: nothing scrolled, and Add item (or the last row, locked) inside the list. slack: the room
  // left below it. With the window's place on the board.
  const tdGeo = async (p, k) => Object.assign(await p.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('html').evaluate(() => {
    const R = e => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height]; };
    const sc = document.getElementById('scroller'), end = sc.getBoundingClientRect().bottom, add = document.getElementById('add');
    const rows = [...document.querySelectorAll('#list .row')], last = add.getClientRects().length ? add : rows[rows.length - 1];
    const b = last ? last.getBoundingClientRect().bottom : 0;
    return { rows: rows.map(R), f: parseFloat(document.body.dataset.f), slack: end - b,
      whole: sc.scrollHeight <= sc.clientHeight + 1 && sc.scrollTop === 0 && b <= end + 0.5 };
  }), { win: await p.evaluate(k => { const w = window.__board21.state.wins.get(k), d = w.disp; return { x: d.x, y: d.y, w: d.w, h: d.h, max: !!w.inst.maximized }; }, k) });
  // The same, once it has stopped changing.
  const tdSettle = async (p, k) => { let was = '', g = null; await eventually(async () => { g = await tdGeo(p, k); const s = JSON.stringify(g), same = s === was; was = s; return same; }, 5000); return g; };
  // Nothing that showed in a moved or changed size (each row within half a pixel), the text the same size, and the window's
  // left, top, and width the same.
  const tdStill = (a, b) => a.rows.every((r, i) => !!b.rows[i] && r.every((v, j) => Math.abs(v - b.rows[i][j]) <= 0.5)) && Math.abs(a.f - b.f) < 0.01 && ['x', 'y', 'w'].every(q => Math.abs(a.win[q] - b.win[q]) <= 0.5);
  // Each row's number, as a teacher sees it (or '' for none), its right edge and left, the box's left, whether it's part of
  // the box's button, and that button's name for screen readers.
  const tdNums = (p, k) => p.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('html').evaluate(() => [...document.querySelectorAll('#list .row')].map(r => {
    const n = r.querySelector('.num'), c = r.querySelector('.check'), b = r.querySelector('.box').getBoundingClientRect();
    const shown = !!n && n.getClientRects().length > 0 && getComputedStyle(n).visibility !== 'hidden' && !!n.textContent.trim(), q = shown ? n.getBoundingClientRect() : null;
    return { n: shown ? n.textContent.trim() : '', left: q ? q.left : null, right: q ? q.right : null, boxL: b.left, inCheck: !!n && c.contains(n), label: c.getAttribute('aria-label'), name: r.querySelector('.name').textContent };
  }));
  // ---- To Do following a Task Timer. Three activities: a typed one, a picture card, and one with no name.
  const TF_TASKS = [['📚', 'Buddy read', 20, '#4f8ef7'], ['🧹', 'Clean up', 5, '#14b8a6', 'clean-up'], ['⭐', '', 10, '#a78bfa']];
  const TF_FOUR = [['📚', 'Reading', 20, '#4f8ef7'], ['✏️', 'Writing', 15, '#14b8a6'], ['🔢', 'Math', 10, '#a78bfa'], ['🧹', 'Tidy', 5, '#34d399']];
  const TF_OTHER = [['🎨', 'Paint', 20, '#4f8ef7'], ['🎵', 'Sing', 15, '#14b8a6']];
  // A Task Timer's content, saved by its own window.
  const tfSet = async (p, tt, data) => {
    await ttIn(p, tt, d => Board21.save(d), data);
    await p.evaluate(([k, d]) => window.__board21.state.wins.get(k).post('data', { data: d, reason: 'remote' }), [tt, data]);
  };
  // A new Task Timer at the board's top left, with this content (none: empty). The To Do goes to its right.
  const tfTimer = async (p, k, data) => {
    const tt = await addWin(p, 'task-timer'); await ttUp(p, tt);
    await p.evaluate(([tt, k]) => { const B = window.__board21; B.setRect(tt, { x: 40, y: 40, w: 760, h: 620 }); if (k) { B.setRect(k, { x: 1000, y: 40, w: 640, h: 520 }); B.focusWin(k); } }, [tt, k]);
    if (data) await tfSet(p, tt, data);
    return tt;
  };
  const tfHas = (p, k) => p.evaluate(k => window.__board21.state.wins.get(k).menuItems.some(i => i.id === 'follow'), k);
  // Follow Task Timer, tapped in To Do ⌄ once the row is there.
  const tfFollow = async (p, k) => { if (!await eventually(() => tfHas(p, k))) throw new Error('To Do ⌄ has no Follow Task Timer row'); await tdChoose(p, k, 'follow'); };
  // The list as it shows, one line: ✓ or · for each box, its emoji, and its name. tfIs waits for it.
  const tfList = async (p, k) => (await tdLook(p, k)).rows.map(r => `${r.done ? '✓' : '·'}${r.emoji} ${r.name}`.trim()).join(' | ');
  const tfIs = (p, k, want, ms) => eventually(async () => await tfList(p, k) === want, ms);
  const tfSay = (checks, tasks = TF_FOUR) => tasks.map(([emoji, name], i) => `${checks[i]}${emoji} ${name}`.trim()).join(' | ');
  const tfBox = async (p, k, i) => { await ftTap(p, k, tdBox(i)); await p.waitForTimeout(450); };   // (a second tap within 350 ms is the same tap)
  // The To Dos on the page: each its key, open or not, its config, its language, and whether it's in front.
  const tfAll = p => p.evaluate(() => { const S = window.__board21.state; return [...S.insts].filter(([, i]) => i.widgetId === 'todo').map(([k, i]) => ({ k, open: i.open, conf: S.conf.get(k) || null, language: i.language || 'en', front: S.focused === k })); });
  // ---- Chance (widgets/dice): Dice, a coin, and a D20 in one window. Its helpers.
  const chF = (p, k) => p.frameLocator(`.win[data-ikey="${k}"] iframe`);
  // Runs fn(arg) in the window's page, found by its frame's name (with or without a language).
  const chIn = async (p, k, fn, arg) => { let f = null; for (let i = 0; i < 80 && !(f = frameNamed(p, k)); i++) await p.waitForTimeout(100); return f.evaluate(fn, arg); };
  const chUp = (p, k, ms) => eventually(() => p.evaluate(k => { const w = window.__board21.state.wins.get(k); return !!(w && w.connected); }, k), ms);
  // The board's own steps (a window opens or connects): not checks, but the suite stops if one doesn't happen.
  const chMust = async (step, what) => { if (!(await step)) throw new Error(what + ' did not happen'); };
  const chSize = async (p, k, w, h) => {
    await p.evaluate(([k, w, h]) => { const b = window.__board21; b.setMaximized(k, false); b.setRect(k, { x: 40, y: 40, w, h: h + 40 }); b.focusWin(k); }, [k, w, h]);
    await p.waitForTimeout(450);
  };
  const chFill = async (p, k) => { await p.evaluate(k => window.__board21.setMaximized(k, true), k); await p.waitForTimeout(700); };
  // A board with one Chance window of content w × h (w 0: its own size). init: scripts for every frame, such as CH_AUDIO.
  const chBoard = async (browser, { w = 420, h = 380, viewport = { width: 1366, height: 768 }, init = [], motion = 'no-preference' } = {}) => {
    const ctx = await browser.newContext({ viewport, reducedMotion: motion });
    for (const s of init) await ctx.addInitScript(s);
    const page = await ctx.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    const k = await addWin(page, 'dice');
    await chMust(k && chUp(page, k), 'the Chance window opening');
    if (w) await chSize(page, k, w, h);
    return { ctx, page, errors, k };
  };
  // A row of its menu, tapped as a teacher does. Resolves true if the menu stayed open (keepMenu: the board's own rule
  // decides). Unless keep, it's then closed.
  const chPick = async (p, k, id, { keep = false } = {}) => {
    await keepMenu(p);
    if (!(await p.locator('#menu.open').count())) { await p.click(`.win[data-ikey="${k}"] .win-label`); await p.waitForSelector('#menu.open'); }
    await p.click(`#menu [data-act="widget"][data-id="${id}"]`); await p.waitForTimeout(300);
    const open = await p.locator('#menu.open').count() > 0;
    if (open && !keep) { await p.keyboard.press('Escape'); await p.waitForTimeout(150); }
    return open;
  };
  // Its menu as one line: a heading in [ ], a row of choices in { }, ✓ checked, ☐ unchecked, (off) greyed.
  const chMenu = (p, k) => p.evaluate(k => { const w = window.__board21.state.wins.get(k); return w ? w.menuItems.map(i => i.separator ? '—' : i.heading ? `[${i.label}]`
    : i.choices ? '{' + i.choices.map(c => (c.checked ? '✓' : '') + c.label).join(' ') + '}' : (i.checked === true ? '✓ ' : i.checked === false ? '☐ ' : '') + i.label + (i.disabled ? ' (off)' : '')).join(' | ') : ''; }, k);
  const chSaved = (p, k) => p.evaluate(k => window.__board21.state.data.get(k) || null, k);
  const chConf = (p, k) => p.evaluate(k => window.__board21.state.conf.get(k) || null, k);
  const chTitle = (p, k) => p.evaluate(k => { const w = window.__board21.state.wins.get(k); return w ? w.subtitle : null; }, k);
  // What the window shows: the button, the total, the counts, the D20s' number, Tap to flip, what a screen reader
  // last heard, each die's and coin's name, each coin's word, and the drawing.
  const chLook = (p, k) => chIn(p, k, () => {
    const $ = id => document.getElementById(id);
    const vis = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0.01;
    const text = e => vis(e) ? e.textContent.replace(/\u00AD/g, '').replace(/\s+/g, ' ').trim() : '';
    return {
      roll: $('roll').textContent.replace(/\u00AD/g, ''), rollShown: vis($('roll')), total: text($('total')), counts: text($('counts')), readout: text($('readout')), hint: text($('hint')),
      said: $('said').textContent, dice: [...document.querySelectorAll('.die')].map(d => d.getAttribute('aria-label')),
      coins: [...document.querySelectorAll('.coin')].map(c => c.getAttribute('aria-label')), words: [...document.querySelectorAll('.label span')].map(text),
      imgs: document.querySelectorAll('img').length, renderer: window.__chance ? window.__chance.renderer : null, w: innerWidth, h: innerHeight
    };
  });
  // Roll or Flip, tapped as a teacher does (or the dice, where a short D20 window has no Roll). Resolves true once #said
  // has the result (every throw lands within 2 s).
  const chThrow = async (p, k, tap = '#roll') => {
    await chIn(p, k, () => { document.getElementById('said').textContent = ''; });
    const b = chF(p, k).locator(tap).first();
    await ((await b.isVisible()) ? b : chF(p, k).locator('#tray')).click();
    return eventually(async () => !!(await chIn(p, k, () => document.getElementById('said').textContent)), 4000);
  };
  // The window's mode, through its menu.
  const chMode = (p, k, mode) => chPick(p, k, 'mode:' + mode);
  // Content and config as another copy saves them: the board keeps them, and the window shows them.
  const chPut = (p, k, data, config) => p.evaluate(([k, d, c]) => { const B = window.__board21, w = B.state.wins.get(k);
    if (c) { B.state.conf.set(k, c); B.writer.put(`conf:${B.state.boardId}:${k}`, 'conf', c); w.post('config', { config: c, reason: 'remote' }); }
    if (d) { B.state.data.set(k, d); B.writer.put(`data:${B.state.boardId}:${k}`, 'data', d); w.post('data', { data: d, reason: 'remote' }); } }, [k, data, config]);
  // What the stand-in heard, from time `since` (performance.now() in the window): its oscillators, and every filter.
  const chHeard = (p, k, since = 0) => chIn(p, k, since => { const a = window.__audio || { oscs: [], filters: [] }, o = a.oscs.filter(x => x.at >= since);
    return { n: o.length, low: o.length ? Math.min(...o.map(x => x.f)) : 0, long: o.length ? Math.max(...o.map(x => (x.end || 0) - x.t)) : 0, first: o.length ? Math.min(...o.map(x => x.at)) : 0,
      last: o.length ? Math.max(...o.map(x => x.at)) : 0, band: a.filters.filter(f => f.type === 'bandpass').map(f => f.frequency.value), high: a.filters.filter(f => f.type === 'highpass').map(f => f.frequency.value), low8: a.filters.filter(f => f.type === 'lowpass' && f.frequency.value < 8000).length }; }, since);
  const chAir = (p, k) => chIn(p, k, () => window.__air || 0);
  // Every box that shows in the window now, in its CSS px: each die or D20 as drawn (__chance), each coin, each coin's
  // word, Tap to flip, the D20s' number, and the footer's button, total, and counts.
  const chBoxes = (p, k) => chIn(p, k, () => {
    const vis = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0.01 && e.textContent !== null;
    const box = (name, e) => { const r = e.getBoundingClientRect(); return { name, l: r.left, t: r.top, r: r.right, b: r.bottom }; };
    const out = [];
    for (const [i, d] of window.__chance.state().entries()) out.push({ name: 'die ' + i, l: d.rect.x, t: d.rect.y, r: d.rect.x + d.rect.w, b: d.rect.y + d.rect.h });
    document.querySelectorAll('.coin').forEach((c, i) => out.push(box('coin ' + i, c)));
    document.querySelectorAll('.label span').forEach((s, i) => { if (vis(s) && s.textContent.trim()) { const g = document.createRange(); g.selectNodeContents(s); const r = g.getBoundingClientRect(); out.push({ name: 'word ' + i, l: r.left, t: r.top, r: r.right, b: r.bottom }); } });
    for (const sel of ['#hint', '#readout .line', '#roll', '#total', '#counts']) { const e = document.querySelector(sel); if (vis(e) && e.textContent.trim()) out.push(box(sel, e)); }
    const f = document.querySelector('footer');
    return { boxes: out, w: innerWidth, h: innerHeight, footer: vis(f) ? f.getBoundingClientRect().top : innerHeight, cut: Board21.__audit().cut,
      corners: (Board21.context.window || {}).corners || null, theme: document.documentElement.getAttribute('data-b21-theme'),
      word: (() => { const s = [...document.querySelectorAll('.label span')].find(x => x.textContent.trim()); return s ? parseFloat(getComputedStyle(s).fontSize) : 0; })(),
      big: (() => { const s = document.querySelector('#readout .sum') || document.querySelector('#readout .val'); return s ? parseFloat(getComputedStyle(s).fontSize) : 0; })() };
  });
  // What's wrong with the boxes: one outside the window, one overlapping another, and (corners) one under the board's
  // buttons, clock, or padlocks.
  const chProblems = (x, { corners = false } = {}) => {
    const out = [], o = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 0.5 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 0.5;
    for (const b of x.boxes) if (b.l < -0.5 || b.t < -0.5 || b.r > x.w + 0.5 || b.b > x.h + 0.5) out.push(`${b.name} outside`);
    for (let i = 0; i < x.boxes.length; i++) for (let j = i + 1; j < x.boxes.length; j++) if (o(x.boxes[i], x.boxes[j])) out.push(`${x.boxes[i].name} over ${x.boxes[j].name}`);
    const c = x.corners, px = v => Math.max(0, Number(v) || 0);
    if (corners && c) {
      const marks = [{ name: '▦ left', l: 0, t: x.h - px(c.height), r: px(c.left), b: x.h }, { name: '▦ right', l: x.w - px(c.right), t: x.h - px(c.height), r: x.w, b: x.h }];
      if (c.top) marks.push({ name: 'padlock left', l: 0, t: 0, r: px(c.top.left), b: px(c.top.height) }, { name: 'padlock right', l: x.w - px(c.top.right), t: 0, r: x.w, b: px(c.top.height) });
      for (const m of marks) for (const b of x.boxes) if (m.r > m.l && m.b > m.t && o(m, b) && !/^die|^coin/.test(b.name)) out.push(`${b.name} under ${m.name}`);
    }
    return out;
  };
  return [
  ['Dice roll and Reset icon', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    const page = await ctx.newPage(), page2 = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message)); page2.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await page.waitForTimeout(500); await freeBoard(page);
    await page.evaluate(() => window.__board21.openWidget('dice')); await page.waitForTimeout(1200);
    await page2.goto(BASE); await page2.waitForTimeout(1500); await freeBoard(page2);
    const dice = page.frameLocator('.win[data-ikey="dice:1"] iframe'), dice2 = page2.frameLocator('.win[data-ikey="dice:1"] iframe');
    const look = f => f.locator('html').evaluate(() => ({ n: document.querySelectorAll('.die').length, tops: window.__chance ? window.__chance.state().map(d => d.top).join(',') : '',
      labels: [...document.querySelectorAll('.die')].map(d => d.getAttribute('aria-label')).join(','), total: getComputedStyle(document.getElementById('total')).visibility }));
    await dice.locator('#roll').click();
    await page.waitForTimeout(250);
    let a = await look(dice), b = await look(dice2);
    ok(a.n === 2 && a.labels === 'Rolling,Rolling' && a.total === 'hidden', `while rolling each die is named Rolling and the total is hidden (${a.labels})`);
    ok(b.n === 2 && b.labels === 'Rolling,Rolling', `another open copy rolls too (${b.labels})`);
    await dice.locator('#roll').click();   // ignored until the dice land
    await page.waitForTimeout(1500);
    a = await look(dice); b = await look(dice2);
    const vals = await page.evaluate(() => window.__board21.state.data.get('dice:1').values.join(','));
    ok(a.labels === vals && a.tops === vals && a.total === 'visible', `when the dice land they show the saved values on top (${vals}; ${a.tops})`);
    ok(b.labels === vals, 'and the other copy lands on the same values');
    // The Reset icon is a circular arrow with a solid head.
    await page.click('.win[data-ikey="dice:1"] .win-label'); await page.waitForTimeout(200);
    ok(await page.locator('#menu [data-act="reset"] svg path[fill="currentColor"]').count() === 1, 'Reset icon has a solid arrowhead');
    await page.keyboard.press('Escape');
    // Number of dice: a heading, then a row of 1 to 6, as Names at a time in the Name Picker.
    const items = () => page.evaluate(() => window.__board21.state.wins.get('dice:1').menuItems.map(i => i.separator ? '—' : i.heading ? '# ' + i.label
      : i.choices ? '[' + i.choices.map(c => c.label + (c.checked ? ' ✓' : '')).join(' ') + ']' : i.label + (i.checked ? ' ✓' : '')).join(' | '));
    ok(await items() === '# Use | Dice ✓ | Coin | D20 | — | # Number of dice | [1 2 ✓ 3 4 5 6] | — | Show total ✓', `the menu: Use, then Number of dice, a row of 1 to 6, then Show total (${await items()})`);
    await page.click('.win[data-ikey="dice:1"] .win-label'); await page.click('#menu [data-id="count:3"]'); await page.waitForTimeout(300);
    ok(await eventually(async () => (await look(dice)).n === 3 && (await look(dice2)).n === 3) && await items() === '# Use | Dice ✓ | Coin | D20 | — | # Number of dice | [1 2 3 ✓ 4 5 6] | — | Show total ✓',
      `tapping 3 shows 3 dice here and in the other tab, and checks 3 (${await items()})`);
    await page2.close();

    // A file made on purpose (imported from "a colleague", or put in a shared folder): what it says the widgets
    // saved is never turned into markup, and no script in it runs.
    const evil = '"><img src=x onerror="top.document.title=\'PWNED\'"><svg onload="top.document.title=\'PWNED\'">';
    const today = (t => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`)(new Date());   // (the test's own day: the Calendar's marks show on it)
    const win = (widgetId, i, data, config, instance = 1) => ({ widgetId, instance, open: true, z: i + 1, rect: { x: 20 + (i % 4) * 290, y: 20 + Math.floor(i / 4) * 330, w: 280, h: 300 }, data, config });
    const crafted = { format: '21board', formatVersion: 1, kind: 'full', board: { name: 'Math games' }, instances: [
      win('dice', 0, { values: [evil, 3] }, null),
      win('dice', 7, { values: ['<b>6</b>', 7, { toString: 1 }, 4, 5, 6, 1, 2] }, { count: evil, showTotal: evil }, 2),
      win('name-picker', 1, { names: [evil, 'Ana', 5, null, ['x']], left: [evil, 'Zed', 7], current: evil }, { noRepeats: evil }),
      win('notes', 2, { text: evil }, { theme: evil, color: evil, chalk: evil, px: evil, fit: evil }),
      win('timer', 3, { duration: evil, remaining: evil, endsAt: evil }, { sound: evil }),
      win('clock', 4, null, { style: 'digital', hour24: evil, seconds: evil, date: evil }),
      win('calendar', 5, { v: 1, marks: [{ id: evil, d: today, kind: 'trip', label: evil }, { d: evil, kind: evil }], imports: [{ id: 'file', src: 'file', name: evil, events: [{ d: today, label: evil }] },
        { id: 'l00000000', src: 'link', url: 'javascript:top.document.title=1', name: evil, events: [] }] }, { v: 2, view: evil, countTo: { day: evil }, weekStart: evil }),
      win('traffic-light', 6, { active: evil }, null),
      win('dice', 8, { coins: [evil, 'heads', 'tails', 'tails'], heads: evil, tails: -3, throwId: evil }, { mode: evil, coinCount: 9, showCounts: evil, sound: evil }, 3),
      win('dice', 9, { d20: [21, 0, '7', 2.5] }, { mode: 'd20', d20Count: evil }, 4)
    ] };
    fs.writeFileSync(OUT + 'crafted.21board', JSON.stringify(crafted));
    await page.setInputFiles('#import-input', OUT + 'crafted.21board'); await page.waitForTimeout(300);
    await page.click('#modal .btn:has-text("Replace this page")');   // Replace this page
    const inFrame = (id, fn) => page.frameLocator(`.win[data-ikey="${id.includes(':') ? id : id + ':1'}"] iframe`).locator('html').evaluate(fn);
    const ids = crafted.instances.map(i => i.widgetId + ':' + i.instance);
    ok(await eventually(async () => (await Promise.all(ids.map(id => inFrame(id, () => !!(window.Board21 && Board21.context))))).every(Boolean)), 'a crafted file opens: all its windows start');
    await page.waitForTimeout(700);
    const marks = await Promise.all(ids.map(id => inFrame(id, () => document.querySelectorAll('img, [onerror], [onload], b').length)));
    ok(await page.title() !== 'PWNED' && marks.every(n => n === 0), `nothing in the file runs as script or becomes markup in any widget (page title: ${await page.title()}; elements made: ${marks.join(',')})`);
    a = await look(dice); b = await look(page.frameLocator('.win[data-ikey="dice:2"] iframe'));
    ok(a.n === 2 && a.labels === '1,3' && await inFrame('dice', () => document.getElementById('total').textContent) === '= 4', `Dice shows ordinary dice: only whole numbers 1 to 6 count as rolled (${a.labels})`);
    ok(b.n === 2 && b.labels === '1,2', `and the number of dice is 1 to 6, or the usual 2 (${b.labels})`);
    // Chance's crafted Coin window shows Dice. Switched to Coin, it shows one coin, Tap to flip, and Heads 0 Tails 0. Its
    // crafted D20 window shows one D20 on 20.
    const c0 = await inFrame('dice:3', () => document.querySelectorAll('.die').length);
    await page.evaluate(() => window.__board21.focusWin('dice:3')); await page.waitForTimeout(200);
    await page.click('.win[data-ikey="dice:3"] .win-label'); await page.click('#menu [data-act="widget"][data-id="mode:coin"]'); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    const cw = await inFrame('dice:3', () => ({ coins: document.querySelectorAll('.coin').length, hint: document.getElementById('hint').textContent, counts: document.getElementById('counts').textContent.replace(/\s+/g, ' ').trim(), b: document.querySelectorAll('[onerror], [onload], b').length }));
    const d20s = await inFrame('dice:4', () => window.__chance ? window.__chance.state().map(d => d.top).join() : '');
    ok(c0 === 2 && cw.coins === 1 && cw.hint === 'Tap to flip' && cw.counts === 'Heads 0 Tails 0' && cw.b === 0 && d20s === '20',
      `Chance's crafted windows: one shows Dice, then as Coin one coin, Tap to flip, and Heads 0 Tails 0. The other shows one D20 on 20 (${c0}; ${JSON.stringify(cw)}; ${d20s})`);
    const shown = await Promise.all([
      inFrame('name-picker', () => { const n = [...document.querySelectorAll('.bn-name')]; return [n.map(e => e.textContent).join(), n.reduce((k, e) => k + e.children.length, 0), document.getElementById('status').textContent].join(' | '); }),
      inFrame('notes', () => document.getElementById('view').textContent),
      inFrame('timer', () => document.getElementById('display').textContent),
      inFrame('clock', () => document.getElementById('time').textContent),
      inFrame('calendar', () => document.querySelectorAll('.dow')[0].title),   // (its long name: a narrow column shows "S")
      inFrame('traffic-light', () => document.querySelectorAll('.lamp.on').length)
    ]);
    ok(shown[0] === evil + ' | 0 | 1 of 2 left' && shown[1] === evil, 'Name Picker and Notes show such text as plain text (a name is whatever was typed)');
    ok(shown[2] === '5:00' && /^\d\d?:\d\d[AP]M$/.test(shown[3]) && /^Sun/.test(shown[4]) && shown[5] === 0, `Timer, Clock, Calendar and Traffic Light fall back to their usual settings (${shown.slice(2).join(', ')})`);
    const calNow = await inFrame('calendar', () => ({ label: (document.querySelector('.day.today') || {}).getAttribute ? document.querySelector('.day.today').getAttribute('aria-label') : '', view: document.body.dataset.view,
      links: Array.from(document.querySelectorAll('a, [href]')).length, download: !!document.getElementById('ics-download') && !document.getElementById('ics-download').hidden }));
    ok(calNow.label.includes(evil.slice(0, 40)) && calNow.view === 'month' && !calNow.download && calNow.links === 0,   // (a mark's name keeps 40 characters)
      `the Calendar shows the crafted mark’s and import’s words as plain text on today, on the Month with its usual settings, and drops the javascript: link (${calNow.view}; ${calNow.label.slice(0, 60)}…)`);

    // Six dice in a tall, thin window: in English, Roll and the total share a row. In Русский the window speaks its
    // table's words, and the button and the total stay inside the footer, apart.
    const RU = wordsOf('dice', 'ru'), dk = await addWin(page, 'dice'), dw = page.frameLocator(`.win[data-ikey="${dk}"] iframe`);
    await page.click(`.win[data-ikey="${dk}"] .win-label`); await page.click('#menu [data-id="count:6"]'); await page.waitForTimeout(300);
    const sizeDice = async (w, h) => { await page.evaluate(([ik, w, h]) => window.__board21.setRect(ik, { x: 40, y: 20, w, h: h + 40 }), [dk, w, h]); await page.waitForTimeout(400); };
    const foot = () => dw.locator('html').evaluate(() => {
      const box = e => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; }, f = document.querySelector('footer'), cs = getComputedStyle(f), fb = box(f);
      const roll = box(document.getElementById('roll')), total = box(document.getElementById('total')), mid = b => (b.t + b.b) / 2;
      const inBox = b => b.l >= fb.l + parseFloat(cs.paddingLeft) - 0.5 && b.r <= fb.r - parseFloat(cs.paddingRight) + 0.5;
      return { size: innerWidth + ' × ' + innerHeight, row: Math.abs(mid(roll) - mid(total)) <= 4, inside: inBox(roll) && inBox(total),
        apart: roll.r <= total.l + 0.5 || total.r <= roll.l + 0.5 || roll.b <= total.t + 0.5 || total.b <= roll.t + 0.5,
        roll: document.getElementById('roll').textContent, total: document.getElementById('total').textContent, said: document.getElementById('said').textContent,
        names: [...document.querySelectorAll('.die')].map(d => d.getAttribute('aria-label')) };
    });
    const landed = async n => eventually(async () => { const v = (await page.evaluate(ik => window.__board21.state.data.get(ik), dk) || {}).values || [];
      const x = await foot(); return v.length === n && (x.total !== '') === (n > 1) && x.names.join() === v.join() && !!x.said; }, 5000);
    const rollDice = async n => { await dw.locator('#said').evaluate(e => { e.textContent = ''; }); await dw.locator('#roll').click(); await page.waitForTimeout(200); const a = await foot(); await landed(n); return a; };
    await sizeDice(200, 480);
    await rollDice(6);
    let ft = await foot();
    ok(ft.size === '200 × 480' && ft.total.startsWith('= ') && ft.row, `English, six dice at 200 × 480: Roll and the total share a row (${JSON.stringify(ft)})`);
    ok(await setLanguage(page, dk, 'ru'), 'Dice switches to Русский from its menu');
    const tumbling = await rollDice(6);
    let rolled = (await page.evaluate(ik => window.__board21.state.data.get(ik), dk)).values;
    ft = await foot();
    ok(tumbling.names.length === 6 && tumbling.names.every(n => n === RU.t('die.rolling')), `Русский: each die in the air is named ${RU.t('die.rolling')} (${tumbling.names.join()})`);
    ok(ft.said === RU.t('say.rolledTotal', { values: rolled.join(', '), sum: rolled.reduce((a, b) => a + b, 0) }) && ft.inside && ft.apart,
      `Русский, six dice at 200 × 480: the screen reader hears “${ft.said}”, and ${ft.roll} and the total are inside the footer, apart (${JSON.stringify(ft)})`);
    await sizeDice(360, 240);
    ft = await foot();
    ok(ft.size === '360 × 240' && ft.row && ft.inside, `Русский at 360 × 240: ${ft.roll} and the total share a row again (${JSON.stringify(ft)})`);
    await page.click(`.win[data-ikey="${dk}"] .win-label`); await page.click('#menu [data-id="count:1"]'); await page.waitForTimeout(300);
    await rollDice(1);
    rolled = (await page.evaluate(ik => window.__board21.state.data.get(ik), dk)).values;
    ft = await foot();
    ok(rolled.length === 1 && ft.said === RU.t('say.rolled', { values: String(rolled[0]) }), `Русский, one die: the screen reader hears “${ft.said}”`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Chance: an old Dice window, a new window, the menu in each mode, Reset…, and Pin…', async (browser) => {
    const { ctx, page, errors, k } = await chBoard(browser, { w: 360, h: 240 });
    // An old Dice window: its content and config as Dice saved them, then a reload.
    await page.evaluate(k => { const B = window.__board21; B.writer.put(`data:${B.state.boardId}:${k}`, 'data', { values: [5, 6, 1] }); B.writer.put(`conf:${B.state.boardId}:${k}`, 'conf', { count: 3, showTotal: true }); }, k);
    await page.evaluate(() => window.__board21.writer.settled(3000));
    const recs = () => page.evaluate(k => window.__board21.store.getAll().then(all => { const B = window.__board21; return all.filter(r => r.key === `data:${B.state.boardId}:${k}` || r.key === `conf:${B.state.boardId}:${k}`).map(r => JSON.stringify(r)).sort().join(' '); }), k);
    const before = await recs();
    await page.reload(); await boardUp(page);
    await chMust(chUp(page, k), 'the old window connecting after a reload');
    await page.waitForTimeout(1200);   // (anything it would save, saved)
    let x = await chLook(page, k);
    const rect = await page.evaluate(k => window.__board21.state.insts.get(k).rect, k);
    const name = await page.locator(`.win[data-ikey="${k}"] .win-label`).innerText();
    ok(x.dice.join() === '5,6,1' && x.total === '= 12' && await chTitle(page, k) === 'Dice' && /^Chance/.test(name.trim()) && rect.w === 360 && rect.h === 280
      && await chMenu(page, k) === '[Use] | ✓ Dice | ☐ Coin | ☐ D20 | — | [Number of dice] | {1 2 ✓3 4 5 6} | — | ✓ Show total' && await recs() === before && before.includes('[5,6,1]'),
    `an old Dice window opens as Chance · Dice with its three dice on 5, 6, and 1, = 12, at 360 × 280, its menu with Use, Dice, 3, and Show total checked, and its records as they were (${x.dice}; ${x.total}; ${name.replace(/\s+/g, ' ')}; ${rect.w} × ${rect.h}; ${await chMenu(page, k)})`);

    // A new window: 420 × 380, Dice, two dice.
    const k2 = await addWin(page, 'dice');
    await chMust(chUp(page, k2), 'a new Chance window');
    x = await chLook(page, k2);
    const r2 = await page.evaluate(k => window.__board21.state.insts.get(k).rect, k2);
    ok(r2.w === 420 && r2.h === 420 && x.dice.length === 2 && await chTitle(page, k2) === 'Dice' && !(await chConf(page, k2)), `a new window opens at 420 × 380 as Chance · Dice with 2 dice, and saves nothing (${r2.w} × ${r2.h - 40}; ${x.dice}; ${await chTitle(page, k2)})`);
    await page.evaluate(k => window.__board21.closeWin(k, { quiet: true }), k2); await page.waitForTimeout(300);

    // Each mode's menu. Dice, Coin, and D20 keep it open and change the rows below in place.
    await chSize(page, k, 420, 380);
    ok(await chPick(page, k, 'mode:coin', { keep: true }) === true, 'Coin keeps the menu open');
    const coinMenu = await page.$$eval('#menu.open [data-act="widget"]', els => els.map(e => e.dataset.id).join(' '));
    await page.keyboard.press('Escape'); await page.waitForTimeout(150);
    ok(await chMenu(page, k) === '[Use] | ☐ Dice | ✓ Coin | ☐ D20 | — | [Number of coins] | {✓1 2 3} | — | ✓ Show counts | Start over (off) | ✓ Sound' && /coins:1/.test(coinMenu) && await chTitle(page, k) === 'Coin',
      `Coin: Number of coins 1 to 3, Show counts, Start over greyed at 0, and Sound, shown in the open menu at once, titled Chance · Coin (${await chMenu(page, k)}; ${coinMenu})`);
    ok(await chMode(page, k, 'd20') === true && await chMenu(page, k) === '[Use] | ☐ Dice | ☐ Coin | ✓ D20 | — | [Number of dice] | {✓1 2 3} | — | ✓ Show total' && await chTitle(page, k) === 'D20',
      `D20 keeps the menu open: Number of dice 1 to 3, and Show total, titled Chance · D20 (${await chMenu(page, k)})`);
    const shuts = [await chPick(page, k, 'd20:2'), await chPick(page, k, 'total')];
    await chMode(page, k, 'coin');
    shuts.push(await chPick(page, k, 'coins:2'), await chPick(page, k, 'counts'), await chPick(page, k, 'sound'));
    ok(shuts.every(s => s === false), `a number, Show total, Show counts, and Sound each close the menu (${shuts})`);
    await chPick(page, k, 'counts'); await chPick(page, k, 'sound');
    ok(await chThrow(page, k), '(a flip)');
    ok(/Start over \|/.test(await chMenu(page, k)) && await chPick(page, k, 'startOver') === false && /Start over \(off\)/.test(await chMenu(page, k)), `after a flip, Start over works and closes the menu, and is greyed again at 0 (${await chMenu(page, k)})`);
    // The title hides in a window 250 px wide, as every window's does.
    await chSize(page, k, 250, 300);
    const sub = await page.evaluate(k => { const s = document.querySelector(`.win[data-ikey="${k}"] .win-label .sub`); return s ? s.getClientRects().length > 0 && getComputedStyle(s).display !== 'none' && getComputedStyle(s).visibility !== 'hidden' : false; }, k);
    await chSize(page, k, 420, 380);
    ok(!sub && await chTitle(page, k) === 'Coin', `in a window 250 px wide the title bar hides Coin (${sub})`);
    // Dice, Coin, and back: the dice show their saved faces again. The mode is saved as a key.
    await chMode(page, k, 'dice');
    ok(await chThrow(page, k), '(a roll)');
    const rolled = (await chSaved(page, k)).values.join();
    await chMode(page, k, 'coin');
    const asKey = (await chConf(page, k)).mode;
    await chMode(page, k, 'dice');
    x = await chLook(page, k);
    ok(asKey === 'coin' && x.dice.join() === rolled && (await chConf(page, k)).mode === 'dice', `Dice, Coin, then Dice: the dice show ${rolled} again, and config saves the mode as a key (${asKey}; ${x.dice})`);
    // Reset… on a Coin window: Dice, 2 dice, 420 × 380.
    await chMode(page, k, 'coin');
    await chSize(page, k, 300, 260);
    await page.click(`.win[data-ikey="${k}"] .win-label`); await page.click('#menu [data-act="reset"]'); await page.click('#menu [data-act="reset-yes"]');
    await chMust(chUp(page, k), 'the window starting again after Reset…');
    await page.waitForTimeout(600);
    x = await chLook(page, k);
    const r3 = await page.evaluate(k => window.__board21.state.insts.get(k).rect, k);
    ok(x.dice.length === 2 && await chTitle(page, k) === 'Dice' && r3.w === 420 && r3.h === 420, `Reset… on a Coin window gives Dice with 2 dice at 420 × 380 (${x.dice}; ${await chTitle(page, k)}; ${r3.w} × ${r3.h - 40})`);
    // Pin… a Coin window, then open the pin on another page: Coin with its counts.
    await chMode(page, k, 'coin');
    ok(await chThrow(page, k), '(a flip)');
    const counts = (await chLook(page, k)).counts;
    const wid = await page.evaluate(k => window.__board21.pins.pin(k, 'Coin toss'), k);
    await page.evaluate(async () => { await window.__board21.pages.create(); }); await page.waitForTimeout(700);
    const pk = await page.evaluate(w => window.__board21.pins.open(w, { side: 'left' }), wid);
    await chMust(pk && chUp(page, pk), 'the pin opening on the new page');
    await page.waitForTimeout(500);
    x = await chLook(page, pk);
    ok(x.counts === counts && /^Heads 1 Tails 0$|^Heads 0 Tails 1$/.test(x.counts) && await chTitle(page, pk) === 'Coin', `the pinned Coin window opens on another page as Coin with its counts (${x.counts}; ${counts})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['Chance: the coin (the penny, Tap to flip, a flip, the counts, Start over, and Number of coins)', async (browser) => {
    const { ctx, page, errors, k } = await chBoard(browser, { init: [CH_WATCH] });
    // Tyler's penny, byte for byte, decoded at 750 px. In Dice mode the page has no picture.
    const penny = fs.readFileSync(path.join(ROOT, 'widgets', 'dice', 'penny.js'), 'utf8');
    const urls = [...penny.matchAll(/data:image\/avif;base64,([A-Za-z0-9+/=]+)/g)].map(m => require('crypto').createHash('sha256').update(Buffer.from(m[1], 'base64')).digest('hex'));
    const inDice = (await chLook(page, k)).imgs;
    await chMode(page, k, 'coin'); await chPick(page, k, 'coins:3');
    const faces = await chIn(page, k, () => [...document.querySelectorAll('.coin img')].map(i => `${i.complete && i.naturalWidth}`));
    ok(urls.join() === 'd7020f72ee91426def6140c4d3f5800c4fb11fb517f9339a10b92924caa9fe2c,e4e6dd59f7b4f2001eb4e65f18c4c26531d8cfb1ed0a4be44210b46c929d3249' && inDice === 0 && faces.length === 6 && faces.every(f => f === '750'),
      `penny.js holds Tyler's heads and tails, byte for byte. The coins show them, decoded at 750 px, and Dice mode has no picture (${urls.map(u => u.slice(0, 8))}; Dice ${inDice}; ${faces})`);
    // Before the first flip, three coins: one grey Tap to flip, each coin named Coin, and Heads 0 Tails 0.
    let x = await chLook(page, k);
    const grey = await chIn(page, k, () => { const h = document.getElementById('hint'), i = document.createElement('i'); i.style.color = 'var(--b21-muted)'; document.body.append(i); const m = getComputedStyle(i).color; i.remove(); return getComputedStyle(h).color === m && document.querySelectorAll('#hint').length === 1; });
    ok(x.hint === 'Tap to flip' && grey && x.coins.join() === 'Coin,Coin,Coin' && x.words.every(w => !w) && x.counts === 'Heads 0 Tails 0' && x.roll === 'Flip',
      `three coins before the first flip: one grey Tap to flip, each coin named Coin, and Heads 0 Tails 0 beside Flip (${JSON.stringify(x)})`);
    // A flip of three: each named Flipping in the air, its word hidden, then Heads or Tails, with its word above it.
    const id0 = (await chSaved(page, k) || {}).throwId;
    await chIn(page, k, () => { document.getElementById('said').textContent = ''; });
    await chF(page, k).locator('#roll').click(); await page.waitForTimeout(250);
    const air = await chLook(page, k);
    ok(await eventually(async () => !!(await chLook(page, k)).said, 4000), '(the flip lands)');
    x = await chLook(page, k);
    const s = await chSaved(page, k);
    const above = await chIn(page, k, () => [...document.querySelectorAll('.cell')].every(c => { const w = c.querySelector('.label span').getBoundingClientRect(), o = c.querySelector('.coin').getBoundingClientRect(); return w.bottom <= o.top + 1 && Math.abs((w.left + w.right) / 2 - (o.left + o.right) / 2) < 2; }));
    ok(air.coins.join() === 'Flipping,Flipping,Flipping' && air.words.every(w => !w) && !air.hint && x.coins.join() === s.coins.map(c => c === 'heads' ? 'Heads' : 'Tails').join() && x.words.join() === x.coins.join() && above
      && s.heads + s.tails === 3 && s.throwId !== id0 && x.said === x.coins.join(', ') && x.counts === `Heads ${s.heads} Tails ${s.tails}`,
    `three coins: Flipping in the air, then each shows its side in a word above it, the counts grow by 3, and a screen reader hears “${x.said}” (${air.coins}; ${x.words}; ${JSON.stringify(s)})`);
    // The next flip starts once every word shows.
    const id1 = s.throwId;
    await chF(page, k).locator('#roll').click(); await page.waitForTimeout(200);
    ok((await chSaved(page, k)).throwId !== id1 && (await chLook(page, k)).coins[0] === 'Flipping', 'once every word shows, Flip flips again');
    ok(await eventually(async () => !!(await chLook(page, k)).said, 4000), '(it lands)');
    // Counts beside Flip, on one row. Show counts hides them. At 999,999, a flip leaves them there.
    const row = await chIn(page, k, () => { const a = document.getElementById('roll').getBoundingClientRect(), b = document.getElementById('counts').getBoundingClientRect(); return Math.abs((a.top + a.bottom) / 2 - (b.top + b.bottom) / 2) < 4 && b.left >= a.right; });
    await chPick(page, k, 'counts');
    const off = (await chLook(page, k)).counts;
    await chPick(page, k, 'counts');
    await chPut(page, k, { coins: [], heads: 999999, tails: 7, throwId: '' });
    await page.waitForTimeout(300);
    ok(await chThrow(page, k), '(a flip)');
    const big = await chSaved(page, k);
    ok(row && off === '' && big.heads === 999999 && big.tails >= 7 && /^Heads 999,999 Tails \d/.test((await chLook(page, k)).counts),
      `the counts sit beside Flip, Show counts off hides them, and heads stop at 999,999 (${off}; ${JSON.stringify(big)}; ${(await chLook(page, k)).counts})`);
    // Start over: counts 0, Tap to flip again, “Counts cleared”, and another open copy doesn't flip.
    const page2 = await ctx.newPage(); page2.on('pageerror', e => errors.push('tab 2: ' + e.message));
    await page2.goto(BASE); await boardUp(page2);
    await chMust(chUp(page2, k), 'the window in a second tab');
    await page2.waitForTimeout(500);
    const air0 = await chAir(page2, k);
    await chPick(page, k, 'startOver');
    await page.waitForTimeout(1200);   // (a flip in the other tab would be in the air by now)
    x = await chLook(page, k);
    const y = await chLook(page2, k);
    ok(x.counts === 'Heads 0 Tails 0' && x.hint === 'Tap to flip' && x.said === 'Counts cleared' && x.coins.join() === 'Coin,Coin,Coin' && y.counts === 'Heads 0 Tails 0' && y.hint === 'Tap to flip' && await chAir(page2, k) === air0,
      `Start over: Heads 0 Tails 0, Tap to flip, and “Counts cleared”, and the other tab shows the same with no flip (${JSON.stringify(x)}; tab 2 ${y.counts}, ${y.hint})`);
    await page2.close();
    // 1 to 3 coins. A new number shows fresh coins and keeps the counts.
    ok(await chThrow(page, k), '(a flip)');
    const kept = (await chLook(page, k)).counts, fresh = [];
    for (const n of [2, 3, 2, 1]) { await chPick(page, k, 'coins:' + n); const l = await chLook(page, k); fresh.push(`${l.coins.length}:${l.coins.every(c => c === 'Coin') && l.hint === 'Tap to flip' && l.counts === kept}`); }
    ok(fresh.join() === '2:true,3:true,2:true,1:true' && (await chConf(page, k)).coinCount === 1, `2, 3, 2, then 1 coin: each shows fresh coins with Tap to flip and keeps the counts, ${kept} (${fresh})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['Chance: in the air (the coin tosses straight up and down, the dice and D20s stay inside the window)', async (browser) => {
    const { ctx, page, errors, k } = await chBoard(browser, { viewport: { width: 1920, height: 1080 } });
    // Each coin and its shadow, sampled every frame of a toss, and the hook's x: where each rests, and what went wrong.
    const toss = () => chIn(page, k, async () => {
      const coins = [...document.querySelectorAll('.coin')], shadows = [...document.querySelectorAll('.shadow')], mid = e => { const r = e.getBoundingClientRect(); return (r.left + r.right) / 2; };
      const rest = coins.map(mid), restS = shadows.map(mid), f = document.querySelector('footer'), floor = f && f.getClientRects().length ? f.getBoundingClientRect().top : innerHeight, bad = new Set();
      document.getElementById('said').textContent = '';
      document.getElementById('roll').click();
      for (const end = performance.now() + 1900; performance.now() < end;) {
        await new Promise(r => requestAnimationFrame(r));
        const box = coins.map(c => c.getBoundingClientRect());
        box.forEach((b, i) => {
          if (Math.abs((b.left + b.right) / 2 - rest[i]) > 1) bad.add(`coin ${i} moved sideways`);
          if (Math.abs(mid(shadows[i]) - restS[i]) > 1) bad.add(`shadow ${i} moved sideways`);
          if (b.top < -0.5) bad.add(`coin ${i} above the window`);
          if (b.bottom > floor + 0.5) bad.add(`coin ${i} below the footer`);
          if (getComputedStyle(coins[i]).opacity !== '1') bad.add(`coin ${i} faded`);
          for (let j = i + 1; j < box.length; j++) if (Math.min(b.right, box[j].right) - Math.max(b.left, box[j].left) > 0.5 && Math.min(b.bottom, box[j].bottom) - Math.max(b.top, box[j].top) > 0.5) bad.add(`coins ${i} and ${j} overlap`);
        });
        if (window.__chance.coins().some(c => c.x !== 0)) bad.add('the hook’s x moved');
      }
      return { bad: [...bad], said: document.getElementById('said').textContent, size: innerWidth + ' × ' + innerHeight };
    });
    await chMode(page, k, 'coin');
    for (const [w, h, n] of [[200, 160, 3], [420, 380, 1], [420, 380, 3], [280, 480, 3], [0, 0, 3]]) {
      if (w) await chSize(page, k, w, h); else await chFill(page, k);
      await chPick(page, k, 'coins:' + n);
      const t = await toss();
      ok(!t.bad.length && !!t.said, `${n} coin${n > 1 ? 's' : ''} at ${t.size}: straight up and down, inside the window and above the footer, apart, and never faded (${t.bad.join(', ')})`);
    }
    // Dice and D20s: every die as drawn stays inside the window and above the footer.
    const roll = () => chIn(page, k, async () => {
      const f = document.querySelector('footer'), floor = f && f.getClientRects().length ? f.getBoundingClientRect().top : innerHeight, bad = new Set();
      document.getElementById('said').textContent = '';
      document.getElementById('roll').click();
      let up = 0;
      for (const end = performance.now() + 2200; performance.now() < end;) {
        await new Promise(r => requestAnimationFrame(r));
        const fb = f && f.getClientRects().length ? f.getBoundingClientRect() : null;
        for (const [i, d] of window.__chance.state().entries()) {
          up = Math.max(up, d.h);
          if (d.rect.x < -0.5 || d.rect.y < -0.5 || d.rect.x + d.rect.w > innerWidth + 0.5 || d.rect.y + d.rect.h > innerHeight + 0.5) bad.add(`die ${i} outside the window`);
          // (the footer under the dice: beside them, in a wide D20 window, it's no floor)
          if (fb && d.rect.x < fb.right && d.rect.x + d.rect.w > fb.left && d.rect.y + d.rect.h > floor + 0.5) bad.add(`die ${i} below the footer`);
        }
      }
      return { bad: [...bad], up, said: document.getElementById('said').textContent, size: innerWidth + ' × ' + innerHeight };
    });
    for (const [mode, n] of [['dice', 'count:6'], ['d20', 'd20:3']]) {
      await chMode(page, k, mode); await chPick(page, k, n);
      for (const at of [[200, 160], null]) {
        if (at) await chSize(page, k, ...at); else await chFill(page, k);
        const r = await roll();
        ok(!r.bad.length && r.up > 0.5 && !!r.said, `${mode === 'dice' ? 'six dice' : 'three D20s'} at ${r.size}: they hop, and stay inside the window and above the footer (${r.bad.join(', ')}; hop ${r.up.toFixed(2)})`);
      }
    }
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['Chance: the coin’s sound (higher and lighter, only when this window’s throw lands, and Sound in the menu)', async (browser) => {
    const { ctx, page, errors, k } = await chBoard(browser, { init: [CH_AUDIO, CH_WATCH] });
    await chMode(page, k, 'coin');
    await page.waitForTimeout(600);
    const quiet = await chHeard(page, k);
    // A tap in the window, then a flip: it plays as the coin lands, a short, high dink. Its ring is 4,500 Hz or more, and
    // its tap comes through a high-pass filter, with nothing low.
    const t0 = await chIn(page, k, () => performance.now());
    ok(await chThrow(page, k), '(a flip)');
    const plan = await chIn(page, k, () => window.__chance.plan());
    const a = await chHeard(page, k, t0);
    ok(quiet.n === 0 && a.n > 0 && a.first - t0 >= plan.lands[0] * 0.7 && a.low >= 4500 && a.long <= 0.25 && !a.band.length && a.high.length > 0 && a.high.every(f => f >= 6000) && a.low8 === 0,
      `nothing plays on load. A flip plays as the coin lands, at ${Math.round(a.first - t0)} ms of a landing at ${Math.round(plan.lands[0])}: its lowest note ${Math.round(a.low)} Hz, each over within ${a.long.toFixed(3)} s, high-pass at ${a.high.map(Math.round)} Hz, bandpass at ${a.band.map(Math.round)} Hz, no lowpass under 8 kHz`);
    // After a reload, nothing plays until the next flip.
    await page.reload(); await boardUp(page); await chMust(chUp(page, k), 'the window after a reload');
    await page.waitForTimeout(1500);   // (nothing lands after a reload)
    const r = await chHeard(page, k);
    ok(r.n === 0, `after a reload, nothing plays (${r.n})`);
    // Sound off: a flip plays nothing, and the row is unchecked.
    await chPick(page, k, 'sound');
    const t1 = await chIn(page, k, () => performance.now());
    ok(await chThrow(page, k), '(a flip)');
    await page.waitForTimeout(300);
    ok((await chHeard(page, k, t1)).n === 0 && /☐ Sound$/.test(await chMenu(page, k)) && (await chConf(page, k)).sound === false, `Sound off: a flip plays nothing, and Sound is unchecked (${await chMenu(page, k)})`);
    // Checking Sound plays it once, after a tap in the window.
    const t2 = await chIn(page, k, () => performance.now());
    await chPick(page, k, 'sound'); await page.waitForTimeout(400);
    const once = await chHeard(page, k, t2);
    ok(once.n > 0 && once.last - once.first < 300 && once.low >= 4500, `after a tap in the window, checking Sound plays it once (${once.n} notes in ${Math.round(once.last - once.first)} ms)`);
    // With no tap since the window opened, checking it plays nothing, and nothing goes wrong. (The board sends the pick,
    // and the window says it hasn't been tapped: the test's browser counts the window as tapped from the start.)
    await page.reload(); await boardUp(page); await chMust(chUp(page, k), 'the window after a reload');
    await page.waitForTimeout(400);
    await chIn(page, k, () => Object.defineProperty(navigator, 'userActivation', { configurable: true, get: () => ({ hasBeenActive: false, isActive: false }) }));
    for (let i = 0; i < 2; i++) { await page.evaluate(k => window.__board21.state.wins.get(k).post('menu', { id: 'sound' }), k); await page.waitForTimeout(300); }
    ok((await chHeard(page, k)).n === 0 && /✓ Sound$/.test(await chMenu(page, k)) && !errors.length, `with no tap in the window since it opened, checking Sound plays nothing (${(await chHeard(page, k)).n}; ${errors.join(' | ')})`);
    // Another tab's copy flips in silence. A hidden tab's flip plays nothing. The thrower's plays.
    const page2 = await ctx.newPage(); page2.on('pageerror', e => errors.push('tab 2: ' + e.message));
    await page2.goto(BASE); await boardUp(page2); await chMust(chUp(page2, k), 'the window in a second tab');
    await page2.waitForTimeout(500);
    const t3 = await chIn(page, k, () => performance.now()), air = await chAir(page2, k);
    ok(await chThrow(page, k), '(a flip)');
    await page.waitForTimeout(2000);   // (the other tab's flip lands too)
    const mine = await chHeard(page, k, t3), theirs = await chHeard(page2, k);
    await chIn(page, k, () => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    const t4 = await chIn(page, k, () => performance.now());
    ok(await chThrow(page, k), '(a flip in a hidden tab)');
    await page.waitForTimeout(300);
    const hidden = await chHeard(page, k, t4);
    ok(mine.n > 0 && mine.low >= 4500 && theirs.n === 0 && await chAir(page2, k) > air && hidden.n === 0,
      `the thrower's flip plays at ${Math.round(mine.low)} Hz, the other tab's copy flips in silence (${theirs.n}), and a hidden tab's flip plays nothing (${hidden.n})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['Chance: the D20 and the dice in 3D, and fair draws', async (browser) => {
    const { ctx, page, errors, k } = await chBoard(browser);
    const hook = (fn, arg) => chIn(page, k, fn, arg);
    // Draws from a known list: crypto.getRandomValues stubbed in the window.
    const draws = list => hook(list => {
      const q = list.slice(), real = window.__realDraw || (window.__realDraw = crypto.getRandomValues.bind(crypto));
      crypto.getRandomValues = a => { if (!q.length) return real(a); for (let i = 0; i < a.length; i++) a[i] = q.length ? q.shift() : 0; return a; };   // (then the real ones again)
    }, list);
    // The D20 before its first roll: 20 on top, and Tap to roll in grey.
    await chMode(page, k, 'd20');
    let x = await chLook(page, k);
    const top20 = (await hook(() => window.__chance.state())).map(d => d.top).join();
    const grey = await hook(() => { const h = document.querySelector('#readout .hint'), i = document.createElement('i'); i.style.color = 'var(--b21-muted)'; document.body.append(i); const m = getComputedStyle(i).color; i.remove(); return !!h && getComputedStyle(h).color === m; });
    ok(top20 === '20' && x.readout === 'Tap to roll' && grey && x.dice.join() === '20', `before the first roll the D20 shows 20 on top, and Tap to roll in grey (${top20}; ${x.readout})`);
    // 1 to 3 D20s, and the number under them: 7 + 15 + 3 = 25, or the numbers in a row, or one D20's number.
    await chPick(page, k, 'd20:3');
    await draws([4294967290, 6, 14, 22]);
    ok(await chThrow(page, k), '(a roll)');
    x = await chLook(page, k);
    const sum = x.readout, said = x.said;
    await chPick(page, k, 'total');
    const row = (await chLook(page, k)).readout;
    await chPick(page, k, 'total'); await chPick(page, k, 'd20:1');
    await draws([16]);
    ok(await chThrow(page, k), '(a roll)');
    const one = (await chLook(page, k)).readout;
    ok(sum.replace(/\s+/g, '') === '7+15+3=25' && row.replace(/\s+/g, ' ') === '7 15 3' && one === '17' && said === 'Rolled 7, 15, 3. Total 25' && (await chSaved(page, k)).d20.join() === '17',
      `three D20s on 7, 15, and 3: “${sum}”, or “${row}” with Show total off. One D20 shows its number, ${one}. A screen reader hears “${said}”`);
    // Ten rolls of three D20s: each lands on its saved face, all within 2 s.
    await chPick(page, k, 'd20:3');
    const tops = [];
    for (let i = 0; i < 10; i++) {
      ok(await chThrow(page, k), '(a roll)');
      const st = await hook(() => ({ s: window.__chance.state().map(d => d.top), p: window.__chance.plan() }));
      tops.push(st.s.join() === (await chSaved(page, k)).d20.join() && Math.max(...st.p.lands) <= 2000 && st.p.said >= Math.max(...st.p.lands) ? 'ok' : `${st.s} / ${JSON.stringify(st.p)}`);
    }
    const faces20 = await hook(() => window.__chance.faces());
    const near = (a, b) => a.n[0] * b.n[0] + a.n[1] * b.n[1] + a.n[2] * b.n[2];
    const opp20 = faces20.every(f => faces20.some(g => near(f, g) < -0.999 && f.num + g.num === 21));
    const touch20 = faces20.every(f => faces20.filter(g => g !== f && near(f, g) > 0.7).every(g => Math.abs(f.num - g.num) !== 1));
    ok(tops.every(t => t === 'ok') && faces20.length === 20 && opp20 && touch20, `ten rolls of three D20s land on their saved faces within 2 s, opposite faces add up to 21, and no faces that touch are one apart (${tops.filter(t => t !== 'ok').join(' | ')})`);
    // Dice: ten rolls of six land on their saved faces within 1.6 s.
    await chMode(page, k, 'dice'); await chPick(page, k, 'count:6');
    tops.length = 0;
    for (let i = 0; i < 10; i++) {
      ok(await chThrow(page, k), '(a roll)');
      const st = await hook(() => ({ s: window.__chance.state().map(d => d.top), p: window.__chance.plan() }));
      tops.push(st.s.join() === (await chSaved(page, k)).values.join() && Math.max(...st.p.lands) <= 1600 ? 'ok' : `${st.s} / ${JSON.stringify(st.p)}`);
    }
    const f6 = await hook(() => window.__chance.faces()), by = n => f6.find(f => f.num === n).n;
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    ok(tops.every(t => t === 'ok') && f6.length === 6 && f6.every(f => f6.some(g => dot(f.n, g.n) < -0.999 && f.num + g.num === 7)) && dot(cross(by(1), by(2)), by(3)) > 0.5,
      `ten rolls of six dice land on their saved faces within 1.6 s, opposite faces add up to 7, and 1, 2, and 3 go counterclockwise (${tops.filter(t => t !== 'ok').join(' | ')})`);
    // Fair draws: 200,000 of each within chi-square bounds.
    const chi = await hook(() => [2, 6, 20].map(n => { const c = new Array(n).fill(0), N = 200000; for (let i = 0; i < N; i++) c[window.__chance.randInt(n)]++; return c.reduce((a, o) => a + (o - N / n) ** 2 / (N / n), 0); }));
    ok(chi[0] < 15 && chi[1] < 25 && chi[2] < 50, `randInt(2), randInt(6), and randInt(20), 200,000 times each, stay within chi-square bounds (${chi.map(c => c.toFixed(1))})`);
    // One draw per die, coin, and D20, in order, skipping a draw at or above the limit.
    await chPick(page, k, 'count:3');
    await draws([4294967295, 0, 7, 2]);
    ok(await chThrow(page, k), '(a roll)');
    const d = (await chSaved(page, k)).values.join(), ds = (await chLook(page, k)).dice.join();
    await chMode(page, k, 'coin'); await chPick(page, k, 'coins:3');
    await draws([1, 0, 3]);
    ok(await chThrow(page, k), '(a flip)');
    const c = (await chSaved(page, k)).coins.join(), cs = (await chLook(page, k)).words.join();
    await chMode(page, k, 'd20');
    const same = [];
    for (const q of [[4294967290, 6, 14, 22], [4294967290, 6, 14, 22], [1, 2, 3]]) { await draws(q); ok(await chThrow(page, k), '(a roll)'); same.push((await chSaved(page, k)).d20.join() + '/' + (await hook(() => window.__chance.state().map(d => d.top).join()))); }
    ok(d === '1,2,3' && ds === d && c === 'tails,heads,tails' && cs === 'Tails,Heads,Tails' && same[0] === '7,15,3/7,15,3' && same[1] === same[0] && same[2] === '2,3,4/2,3,4',
      `each draw makes one die, coin, or D20, in order, and a draw at the limit is skipped: dice ${d} (${ds}), coins ${c} (${cs}), D20s ${same.join(' then ')}`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['Chance: during a throw (a second tap, a mode change, a new size, Reduce motion, a hidden tab)', async (browser) => {
    const { ctx, page, errors, k } = await chBoard(browser, { init: [CH_AUDIO] });
    const id = async () => ((await chSaved(page, k)) || {}).throwId;
    // A second tap on Flip, and on the D20s, throws nothing more.
    await chMode(page, k, 'coin');
    let id0 = await id();
    await chF(page, k).locator('#roll').click(); await page.waitForTimeout(150); await chF(page, k).locator('#roll').click();
    const coinOnce = (await id()) !== id0 && (await id()) === (await chSaved(page, k)).throwId;
    const id1 = await id();
    await page.waitForTimeout(200); await chF(page, k).locator('#roll').click();
    const coinStill = (await id()) === id1;
    ok(await eventually(async () => !!(await chLook(page, k)).said, 4000), '(the flip lands)');
    await chMode(page, k, 'd20');
    id0 = await id();
    await chF(page, k).locator('#tray').click(); await page.waitForTimeout(200); await chF(page, k).locator('#tray').click();
    const d20Once = (await id()) !== id0;
    const id2 = await id();
    await page.waitForTimeout(150); await chF(page, k).locator('#tray').click();
    ok(coinOnce && coinStill && d20Once && (await id()) === id2, 'a second tap on Flip, or on the D20s, while one is in the air changes throwId once');
    ok(await eventually(async () => !!(await chLook(page, k)).said, 4000), '(the roll lands)');
    // Picking D20 mid-flip lands the flip at once, with its counts saved and shown, then switches. No sound after.
    await chMode(page, k, 'coin');
    await chIn(page, k, () => { document.getElementById('said').textContent = ''; });
    await chF(page, k).locator('#roll').click(); await page.waitForTimeout(300);
    const s = await chSaved(page, k);
    await chMode(page, k, 'coin');   // (no change: still flipping)
    await page.click(`.win[data-ikey="${k}"] .win-label`); await page.waitForSelector('#menu.open');
    const tSwitch = await chIn(page, k, () => performance.now());
    await page.click('#menu [data-act="widget"][data-id="mode:d20"]'); await page.waitForTimeout(100);
    const said = (await chLook(page, k)).said;
    await page.keyboard.press('Escape'); await page.waitForTimeout(1600);   // (the flip would have landed by now)
    await chMode(page, k, 'coin');
    const back = await chLook(page, k);
    ok(said === s.coins.map(c => c === 'heads' ? 'Heads' : 'Tails').join(', ') && back.counts === `Heads ${s.heads} Tails ${s.tails}` && (await chHeard(page, k, tSwitch)).n === 0,
      `D20 picked mid-flip: the flip lands at once (“${said}”), its counts saved and shown (${back.counts}), and no sound starts after (${(await chHeard(page, k, tSwitch)).n})`);
    // A new size mid-roll keeps the result and when it shows.
    await chMode(page, k, 'd20'); await chPick(page, k, 'd20:3');
    await chIn(page, k, () => { document.getElementById('said').textContent = ''; });
    await chF(page, k).locator('#roll').click(); await page.waitForTimeout(300);
    const p0 = await chIn(page, k, () => JSON.stringify(window.__chance.plan())), v0 = (await chSaved(page, k)).d20.join();
    await chSize(page, k, 260, 200);
    ok(await eventually(async () => !!(await chLook(page, k)).said, 4000), '(the roll lands)');
    const st = await chIn(page, k, () => window.__chance.state().map(d => d.top).join());
    ok(await chIn(page, k, () => JSON.stringify(window.__chance.plan())) === p0 && st === v0 && (await chSaved(page, k)).d20.join() === v0, `260 × 200 mid-roll: the same result, ${v0}, at the same times (${st})`);
    // Reduce motion turned on mid-roll lands it at once.
    await chSize(page, k, 420, 380);
    await chIn(page, k, () => { document.getElementById('said').textContent = ''; });
    await chF(page, k).locator('#roll').click(); await page.waitForTimeout(200);
    const t0 = await chIn(page, k, () => performance.now()), plan = await chIn(page, k, () => window.__chance.plan());
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const early = await eventually(async () => !!(await chLook(page, k)).said, 400);
    const at = await chIn(page, k, () => performance.now());
    ok(early && at - t0 + 200 < plan.said, `Reduce motion turned on mid-roll: the result shows at once, ${Math.round(at - t0 + 200)} ms after the tap, before ${Math.round(plan.said)}`);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    // A hidden tab mid-roll still gets the result.
    await chIn(page, k, () => { document.getElementById('said').textContent = ''; });
    await chF(page, k).locator('#roll').click(); await page.waitForTimeout(150);
    await chIn(page, k, () => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    ok(await eventually(async () => !!(await chLook(page, k)).said, 4000) && (await chLook(page, k)).said.startsWith('Rolled'), `a hidden tab mid-roll: a screen reader still hears “${(await chLook(page, k)).said}”`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['Chance: WebGL and the canvas (one context, released in Coin mode and while hidden, and canvas when WebGL is off or lost)', async (browser) => {
    // Every frame: counts each webgl context made and each one let go (WEBGL_lose_context), and asks for frames.
    const COUNT = () => {
      const w = window.__gl = { made: 0, asked: [], lost: 0, frames: 0 }, get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...a) {
        w.asked.push(type);
        const c = window.__noGL && /webgl/.test(type) ? null : get.call(this, type, ...a);
        if (c && type === 'webgl' && !this.__counted) { this.__counted = true; w.made++; const ext = c.getExtension.bind(c); c.getExtension = n => { const e = ext(n); if (e && n === 'WEBGL_lose_context' && !e.__w) { const lose = e.loseContext.bind(e); e.loseContext = () => { w.lost++; lose(); }; e.__w = 1; } return e; }; }
        return c;
      };
      const raf = window.requestAnimationFrame; window.requestAnimationFrame = f => { w.frames++; return raf.call(window, f); };
    };
    const { ctx, page, errors, k } = await chBoard(browser, { init: [COUNT], viewport: { width: 1920, height: 1080 } });
    const gl = () => chIn(page, k, () => Object.assign({}, window.__gl, { renderer: window.__chance.renderer, px: (c => c ? c.width * c.height : 0)(document.querySelector('#layer canvas')) }));
    let g = await gl();
    if (g.renderer !== 'webgl') { skip(`no WebGL in this browser (${g.renderer}; asked ${g.asked})`); await ctx.close(); return; }
    await chMode(page, k, 'd20');
    const d20 = (await gl()).renderer;
    await chMode(page, k, 'dice');
    g = await gl();
    ok(g.renderer === 'webgl' && d20 === 'webgl' && g.made === 1 && !g.asked.includes('experimental-webgl'), `at 420 × 380 Dice and D20 draw with WebGL, in one context (${JSON.stringify(g)})`);
    await chMode(page, k, 'coin');
    const coin = await gl();
    await chMode(page, k, 'd20');
    const again = await gl();
    await chIn(page, k, () => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    const hid = await gl();
    await chIn(page, k, () => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
    await page.waitForTimeout(300);
    const shown = await gl();
    ok(coin.renderer === '' && coin.lost === 1 && again.made === 2 && hid.lost === 2 && shown.made === 3 && shown.renderer === 'webgl',
      `Coin mode lets the context go, D20 makes one again, a hidden tab lets it go, and shown again it makes one new WebGL context (${[coin, again, hid, shown].map(x => `${x.renderer || 'none'} ${x.made}/${x.lost}`).join(', ')})`);
    // Still: no frame asked for and no animation once a throw has landed.
    ok(await chThrow(page, k), '(a roll)');
    await page.waitForTimeout(1000);   // (a second after it lands)
    const f0 = (await gl()).frames;
    await page.waitForTimeout(600);
    const still = await chIn(page, k, () => document.getAnimations().length);
    ok((await gl()).frames === f0 && still === 0, `still: no frame asked for and no animation running after the throw lands (${(await gl()).frames - f0} frames; ${still} animations)`);
    // Lost mid-throw, by the test's own WEBGL_lose_context: canvas from then on, landing on the saved faces.
    await chPick(page, k, 'd20:3');
    await chIn(page, k, () => { document.getElementById('said').textContent = ''; document.getElementById('roll').click(); });
    await page.waitForTimeout(300);
    await chIn(page, k, () => { const c = document.querySelector('#layer canvas'); c.getContext('webgl').getExtension('WEBGL_lose_context').loseContext(); });
    ok(await eventually(async () => !!(await chLook(page, k)).said, 4000), '(the roll lands)');
    const lost = await chIn(page, k, () => ({ r: window.__chance.renderer, tops: window.__chance.state().map(d => d.top).join() }));
    ok(lost.r === 'canvas' && lost.tops === (await chSaved(page, k)).d20.join(), `lost mid-throw: canvas from then on, landing on the saved faces (${JSON.stringify(lost)})`);
    // Maximized at 1920 × 1080 with three D20s: at most 2.3 million pixels, on canvas and on WebGL.
    await chFill(page, k);
    const big = await gl();
    await page.reload(); await boardUp(page); await chMust(chUp(page, k), 'the window after a reload');
    await page.waitForTimeout(600);
    const bigGL = await gl();
    ok(big.renderer === 'canvas' && big.px > 0 && big.px <= 2.3e6 && bigGL.renderer === 'webgl' && bigGL.px > 0 && bigGL.px <= 2.3e6,
      `filling a 1920 × 1080 board with three D20s, the drawing is ${big.px} px on canvas and ${bigGL.px} px on WebGL`);
    // No WebGL: canvas, the same results, no message, and no page error.
    await page.evaluate(() => window.__board21.setMaximized('dice:1', false));
    const ctx2 = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx2.addInitScript(COUNT); await ctx2.addInitScript(() => { window.__noGL = true; });
    const p2 = await ctx2.newPage(), e2 = []; p2.on('pageerror', e => e2.push(e.message));
    await p2.goto(BASE); await boardUp(p2); await freeBoard(p2);
    const k2 = await addWin(p2, 'dice');
    await chMust(chUp(p2, k2), 'a window with no WebGL');
    ok(await chThrow(p2, k2), '(a roll)');
    const no = await chIn(p2, k2, () => ({ r: window.__chance.renderer, tops: window.__chance.state().map(d => d.top).join(), text: ['tray', 'readout'].map(id => document.getElementById(id).innerText).concat(document.querySelector('footer').innerText).join(' ').replace(/\s+/g, ' ').trim() }));
    const v = (await chSaved(p2, k2)).values.join();
    ok(no.r === 'canvas' && no.tops === v && no.text === `Roll = ${v.split(',').reduce((a, b) => a + +b, 0)}` && !e2.length, `with no WebGL: canvas, the saved faces (${no.tops}), no message (${no.text}), and no page error (${e2.join(' | ')})`);
    await ctx2.close();
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['Chance: every size, light and dark, and the board’s corners', async (browser) => {
    const { ctx, page, errors, k } = await chBoard(browser, { viewport: { width: 1920, height: 1080 }, motion: 'reduce' });
    let dark = false;
    const sizes = [[200, 160], [420, 380], [280, 480], [640, 360], null];
    for (const [mode, rows] of [['dice', ['count:1', 'count:6']], ['coin', ['coins:1', 'coins:3']], ['d20', ['d20:1', 'd20:3']]]) {
      await chMode(page, k, mode);
      for (const n of rows) {
        await chPick(page, k, n);
        for (const at of sizes) {
          dark = !dark;
          await setTheme(page, dark ? 'dark' : 'light');
          if (at) await chSize(page, k, ...at); else await chFill(page, k);
          ok(await chThrow(page, k), '(a throw)');
          await page.waitForTimeout(350);   // (Reduce motion: everything has shown)
          const x = await chBoxes(page, k), bad = chProblems(x);
          const many = /:[36]$/.test(n), want = at && at[0] === 420 ? (mode === 'coin' ? (many ? x.word >= 32 : x.word >= 48) : mode === 'd20' ? x.big >= 80 : true) : true;
          ok(!bad.length && !x.cut.length && want, `${mode} ${n.split(':')[1]} at ${x.w} × ${x.h}, ${x.theme}: nothing cut off, outside the window, or overlapping${at && at[0] === 420 && mode !== 'dice' ? `, ${mode === 'coin' ? 'its word ' + x.word : 'its number ' + x.big} px` : ''} (${bad.concat(x.cut).join(', ')})`);
        }
      }
    }
    // Filling the board in full screen, with the clock: nothing under ▦, the clock, or (locked) the padlocks.
    await setCornerClock(page, 'on');
    for (const locked of [false, true]) {
      if (locked) await lockBoard(page, 'widgets');
      for (const mode of ['dice', 'coin', 'd20']) {
        await chMode(page, k, mode); await chFill(page, k);
        ok(await chThrow(page, k), '(a throw)');
        await page.waitForTimeout(350);   // (Reduce motion: everything has shown)
        const x = await chBoxes(page, k), bad = chProblems(x, { corners: true });
        ok(!bad.length && x.corners && x.corners.height > 0 && (!locked || (x.corners.top && x.corners.top.height > 0)), `${mode} filling the board${locked ? ', locked' : ''}: nothing under the board's buttons, clock, or padlocks (${bad.join(', ')}; ${JSON.stringify(x.corners)})`);
      }
    }
    // Locked, a Coin window at the board's top-left, 200 × 160 with three coins: nothing in the padlocks' corners.
    await page.evaluate(k => { const b = window.__board21; b.setMaximized(k, false); b.setRect(k, { x: 0, y: 0, w: 200, h: 200 }); }, k); await page.waitForTimeout(500);
    await chMode(page, k, 'coin'); await chPick(page, k, 'coins:3');
    const x = await chBoxes(page, k), t = x.corners && x.corners.top;
    const inTop = t ? x.boxes.filter(b => /^coin|^word|#hint/.test(b.name) && ((b.l < t.left && b.t < t.height) || (b.r > x.w - t.right && b.t < t.height))) : [];
    ok(!!t && t.height > 0 && !inTop.length, `locked, 200 × 160 at the board's top-left with three coins: no coin, word, or Tap to flip in the padlocks' corners (${inTop.map(b => b.name).join(', ')}; ${JSON.stringify(t)})`);
    await unlockBoard(page);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['Chance: Español, Русский, and Українська', async (browser) => {
    const { ctx, page, errors, k } = await chBoard(browser, { motion: 'reduce' });
    const rows = [];
    for (const lang of ['es', 'ru', 'uk']) {
      const W0 = wordsOf('dice', lang), W = { t: (k, v) => W0.t(k, v).replace(/\s+/g, ' ') };   // (a no-break space reads as a space)
      await chMust(setLanguage(page, k, lang), 'the window in ' + lang);
      await chMode(page, k, 'coin'); await chPick(page, k, 'coins:2');
      let x = await chLook(page, k);
      const s0 = await chSaved(page, k) || { heads: 0, tails: 0 };
      const before = x.hint === W.t('coin.tap') && x.roll === W.t('flip') && x.counts === `${W.t('heads')} ${s0.heads || 0} ${W.t('tails')} ${s0.tails || 0}`;
      ok(await chThrow(page, k), '(a flip)');
      await page.waitForTimeout(300);
      x = await chLook(page, k);
      const s = await chSaved(page, k), side = c => W.t(c);
      const after = x.words.join() === s.coins.map(side).join() && x.said === s.coins.map(side).join(', ');
      await chMode(page, k, 'd20'); await chPick(page, k, 'd20:1');   // (a number of D20s shows them fresh)
      x = await chLook(page, k);
      const d20 = x.readout === W.t('d20.tap') && x.roll === W.t('roll');
      ok(await chThrow(page, k), '(a roll)');
      const said = (await chLook(page, k)).said === W.t('say.rolled', { values: String((await chSaved(page, k)).d20[0]) });
      const menu = await chMenu(page, k);
      rows.push(`${lang} ${before}/${after}/${d20}/${said}/${menu.startsWith('[Use] | ☐ Dice | ☐ Coin | ✓ D20')}`);
      await chMode(page, k, 'dice');
    }
    ok(rows.every(r => !r.includes('false')), `in Español, Русский, and Українська the window's words come from its table, and its menu stays English (${rows.join('; ')})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],

  ['Chance: other copies and Board Sync (a throw, a mode, Start over, two at once, an old throw, offline, and an older release)', async (browser) => {
    const errors = [];
    // Two tabs: two flips within 0.3 s end on one result, the saved one. An old throw, or a throw with no flip in it,
    // redraws with no throw.
    {
      const { ctx, page, k } = await chBoard(browser, { init: [CH_WATCH] });
      await chMode(page, k, 'coin'); await chPick(page, k, 'coins:3');
      const page2 = await ctx.newPage(); page2.on('pageerror', e => errors.push('tab 2: ' + e.message));
      await page2.goto(BASE); await boardUp(page2); await chMust(chUp(page2, k), 'the window in a second tab');
      await page2.waitForTimeout(500);
      // A flip's save goes to the board before its toss is built: the tap's own task builds nothing. A flip in the other
      // tab 150 ms later then ends on the saved flip too.
      const [built] = await Promise.all([chIn(page, k, () => { document.getElementById('roll').click(); return document.getAnimations().length; }),
        page2.waitForTimeout(150).then(() => chF(page2, k).locator('#roll').click())]);
      await page.waitForTimeout(3600);   // (both flips, and the later one again in the other tab, land)
      const a = await chLook(page, k), b = await chLook(page2, k), s = await chSaved(page, k), shows = s.coins.map(c => c === 'heads' ? 'Heads' : 'Tails').join();
      ok(built === 0 && a.words.join() === shows && b.words.join() === shows && a.counts === b.counts && a.counts === `Heads ${s.heads} Tails ${s.tails}`,
        `two tabs flip within 0.3 s: the tap's own task builds no toss (${built} animations), and both end on the saved flip, ${shows}, ${a.counts} (${a.words} / ${b.words} / ${b.counts})`);
      const air = await chAir(page2, k);
      await chPut(page, k, Object.assign({}, s, { coins: ['tails', 'tails', 'tails'], throwId: (Date.now() - 20000).toString(36) + '-abcd-coin' }));
      await page.waitForTimeout(800);
      ok((await chLook(page, k)).words.join() === 'Tails,Tails,Tails', '(an old throw saved)');
      const air2 = await chAir(page2, k);
      ok(air2 === air && (await chLook(page2, k)).words.join() === 'Tails,Tails,Tails', `content from another copy whose throw is 20 s old redraws with no throw (${air} → ${air2})`);
      // A fresh throwId with no flip or roll in it, as when one sync brings a flip and then Start over: no throw.
      await chPut(page, k, { values: [], coins: [], heads: 0, tails: 0, d20: [], throwId: Date.now().toString(36) + '-abce-coin' });
      await page.waitForTimeout(1600);   // (a flip would have landed)
      const air3 = await chAir(page, k), c = await chLook(page, k);
      await chMode(page, k, 'd20'); await chIn(page, k, () => { document.getElementById('said').textContent = ''; });
      await chPut(page, k, { values: [], coins: [], heads: 0, tails: 0, d20: [], throwId: Date.now().toString(36) + '-abcf-d20' });
      await page.waitForTimeout(1600);   // (a roll would be showing)
      const d = await chLook(page, k);
      ok(air3 === await chAir(page, k) && c.hint === 'Tap to flip' && c.coins.join() === 'Coin,Coin,Coin' && c.words.join() === ',,' && d.readout === 'Tap to roll' && d.dice.join() === '20' && !d.said,
        `a fresh throw with no flip in it shows Tap to flip, and with no roll Tap to roll, with no throw (${JSON.stringify(c)}; ${JSON.stringify(d)})`);
      // A new number of dice starts over from 1, 2, 3, … in every copy, and after a reload: none keep the last roll.
      await chMode(page, k, 'dice'); await chPut(page, k, { values: [6, 5], coins: [], heads: 0, tails: 0, d20: [], throwId: '' });
      await chMust(eventually(async () => (await chLook(page2, k)).dice.join() === '6,5', 4000), 'the roll in the second tab');
      await chPick(page, k, 'count:4');
      const heard = await eventually(async () => (await chLook(page2, k)).dice.join() === '1,2,3,4', 4000), four = [await chLook(page, k), await chLook(page2, k)];
      await page2.reload(); await boardUp(page2); await chMust(chUp(page2, k), 'the window after a reload');
      await chMust(eventually(() => chIn(page2, k, () => !!document.querySelector('.die'))), 'its dice');   // (it connects before its page has loaded)
      four.push(await chLook(page2, k));
      ok(heard && four.every(x => x.dice.join() === '1,2,3,4'), `four dice after a roll of two show 1, 2, 3, 4 here, in the other tab, and after a reload (${four.map(x => x.dice.join()).join(' / ')})`);
      await ctx.close();
    }
    // Two devices on one folder.
    const A = await syncDev(browser, 'the laptop', errors), B = await syncDev(browser, 'the smartboard', errors);
    for (const d of [A, B]) { await d.c.addInitScript(CH_AUDIO); await d.c.addInitScript(CH_WATCH); }
    await A.p.reload(); await boardUp(A.p); await B.p.reload(); await boardUp(B.p);
    const k = await A.p.evaluate(() => window.__board21.openWidget('dice'));
    await chMust(k && chUp(A.p, k), 'Chance on the laptop');
    await chSize(A.p, k, 420, 380);
    await linkFolder(A.p); await deliver(A.p, B.p); await linkFolder(B.p); await exchange(A, B);
    const bk = await B.p.evaluate(() => { for (const [k, i] of window.__board21.state.insts) if (i.widgetId === 'dice' && i.open) return k; return null; });
    await chMust(bk && chUp(B.p, bk), 'the window on the smartboard');
    await B.p.waitForTimeout(600);
    const was = await chTitle(B.p, bk), airB = await chAir(B.p, bk);
    await chMode(A.p, k, 'coin'); await chPick(A.p, k, 'coins:2');
    await exchange(A, B); await B.p.waitForTimeout(600);
    ok(was === 'Dice' && await chTitle(B.p, bk) === 'Coin' && (await chLook(B.p, bk)).coins.length === 2 && await chAir(B.p, bk) === airB, `Coin picked on the laptop: the smartboard shows Coin, with no throw (${was} → ${await chTitle(B.p, bk)})`);
    // A flip on the laptop shows on the smartboard: thrown there, the same sides and counts, in silence.
    ok(await chThrow(A.p, k), '(a flip on the laptop)');
    await exchange(A, B); await B.p.waitForTimeout(2500);   // (the flip lands on the smartboard too)
    let a = await chLook(A.p, k), b = await chLook(B.p, bk);
    ok(b.words.join() === a.words.join() && b.counts === a.counts && await chAir(B.p, bk) > airB && (await chHeard(B.p, bk)).n === 0,
      `a flip on the laptop shows on the smartboard: thrown there, ${b.words} and ${b.counts}, with no sound (${(await chHeard(B.p, bk)).n})`);
    // Start over on one device redraws the other at once, with no throw.
    const air1 = await chAir(B.p, bk);
    await chPick(A.p, k, 'startOver');
    await exchange(A, B); await B.p.waitForTimeout(1200);   // (a flip would be in the air)
    b = await chLook(B.p, bk);
    ok(b.counts === 'Heads 0 Tails 0' && b.hint === 'Tap to flip' && await chAir(B.p, bk) === air1, `Start over on the laptop: the smartboard shows Heads 0 Tails 0 and Tap to flip, with no throw (${b.counts})`);
    // Both flip at once while offline, then sync: both show the later device's flip, with no copy, and no sound for it.
    // The laptop's flip is heads twice, and the smartboard's tails twice.
    await A.p.context().setOffline(true); await B.p.context().setOffline(true);
    const t0 = [await chIn(A.p, k, () => performance.now()), await chIn(B.p, bk, () => performance.now())];
    const draws = (p, ik, list) => chIn(p, ik, list => { const real = crypto.getRandomValues.bind(crypto); crypto.getRandomValues = a => { if (!list.length) return real(a); for (let i = 0; i < a.length; i++) a[i] = list.length ? list.shift() : 0; return a; }; }, list);
    await draws(A.p, k, [0, 0]); await draws(B.p, bk, [1, 1]);
    ok(await chThrow(A.p, k), '(a flip on the laptop)');
    await A.p.waitForTimeout(300);
    ok(await chThrow(B.p, bk), '(a flip on the smartboard)');
    const later = await chSaved(B.p, bk), heardA = (await chHeard(A.p, k, t0[0])).n, heardB = (await chHeard(B.p, bk, t0[1])).n;
    await A.p.context().setOffline(false); await B.p.context().setOffline(false);
    for (let i = 0; i < 3; i++) { await exchange(A, B); await A.p.waitForTimeout(1500); }   // (both devices settle)
    a = await chLook(A.p, k); b = await chLook(B.p, bk);
    const want = later.coins.map(c => c === 'heads' ? 'Heads' : 'Tails').join();
    // (the laptop's Board history keeps its own flip, Heads 2, Tails 0, in the version before the smartboard's)
    const hist = await A.p.evaluate(async k => { const H = window.__board21.history; await H.reload(); return H.metas.filter(m => m.reason === 'merge').map(m => (m.wins && m.wins[k] && m.wins[k][5]) || ''); }, k);
    ok(want === 'Tails,Tails' && a.words.join() === want && b.words.join() === want && a.counts === `Heads ${later.heads} Tails ${later.tails}` && b.counts === a.counts && !(await copiesOf(A.p)).length && !(await copiesOf(B.p)).length
      && (await chHeard(A.p, k, t0[0])).n === heardA && (await chHeard(B.p, bk, t0[1])).n === heardB && hist.includes('Heads 2, Tails 0'),
    `two devices flip at once offline, then sync: both show the later flip, ${want} and ${a.counts}, with no copy window, neither plays the other's sound, and the laptop's Board history keeps its own flip (${a.words} / ${b.words}; ${b.counts}; versions ${JSON.stringify(hist)})`);
    await A.c.close(); await B.c.close();
    // An older release on one device: a Coin window shows there as Dice. A roll there leaves this device in Coin with
    // counts 0, no throw, and no sound. A Number of dice change there turns this window into Dice at once.
    const OLD = fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'dice-2026.12.12-4.html'));
    const N = await syncDev(browser, 'the new laptop', errors), O = await syncDev(browser, 'the old board', errors);
    await N.c.addInitScript(CH_AUDIO); await N.c.addInitScript(CH_WATCH);
    await O.c.route(/\/widgets\/dice\/index\.html(\?.*)?$/, route => route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: OLD }));
    await N.p.reload(); await boardUp(N.p); await O.p.reload(); await boardUp(O.p);
    const nk = await N.p.evaluate(() => window.__board21.openWidget('dice'));
    await chMust(nk && chUp(N.p, nk), 'Chance on the new laptop');
    await chSize(N.p, nk, 420, 380);
    await chMode(N.p, nk, 'coin');
    ok(await chThrow(N.p, nk), '(a flip)');
    await linkFolder(N.p); await deliver(N.p, O.p); await linkFolder(O.p); await exchange(N, O);
    const ok2 = await O.p.evaluate(() => { for (const [k, i] of window.__board21.state.insts) if (i.widgetId === 'dice' && i.open) return k; return null; });
    await chMust(ok2 && chUp(O.p, ok2), 'the window on the old board');
    await O.p.waitForTimeout(600);
    const old = await chIn(O.p, ok2, () => ({ dice: document.querySelectorAll('.die').length, roll: document.getElementById('roll').textContent }));
    ok(old.dice === 2 && old.roll === 'Roll', `the older release shows the Coin window as Dice (${JSON.stringify(old)})`);
    const air3 = await chAir(N.p, nk), tN = await chIn(N.p, nk, () => performance.now());
    await chF(O.p, ok2).locator('#roll').click(); await O.p.waitForTimeout(1800);   // (the old dice land)
    await exchange(N, O); await N.p.waitForTimeout(1200);   // (a throw would show)
    let n = await chLook(N.p, nk);
    ok(await chTitle(N.p, nk) === 'Coin' && n.counts === 'Heads 0 Tails 0' && await chAir(N.p, nk) === air3 && (await chHeard(N.p, nk, tN)).n === 0, `a roll on the older release leaves this window in Coin, at Heads 0 Tails 0, with no throw and no sound (${n.counts})`);
    await O.p.click(`.win[data-ikey="${ok2}"] .win-label`); await O.p.click('#menu [data-id="count:3"]'); await O.p.waitForTimeout(400);
    await exchange(N, O); await N.p.waitForTimeout(1000);   // (the change arrives)
    n = await chLook(N.p, nk);
    ok(await chTitle(N.p, nk) === 'Dice' && n.dice.length === 3 && await chAir(N.p, nk) === air3, `3 dice picked on the older release turn this window into Dice at once, with no throw (${n.dice})`);
    await N.c.close(); await O.c.close();
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],

  ['Chance: a template, an export, and no outside requests', async (browser) => {
    const { ctx, page, errors, k } = await chBoard(browser, { init: [CH_AUDIO] });
    const asked = new Set(); page.on('request', r => { const u = new URL(r.url()); if (!/^(data|blob):/.test(r.url())) asked.add(u.origin); });
    // Every mode, a throw in each, with Sound on.
    for (const mode of ['dice', 'd20', 'coin']) { await chMode(page, k, mode); ok(await chThrow(page, k), `(a throw in ${mode})`); }
    ok(await chThrow(page, k), '(another flip)');
    const s = await chSaved(page, k);
    const outside = [...asked].filter(o => o !== new URL(BASE).origin);
    ok(!outside.length, `every request goes to 21Board's own address (${outside.join(', ')})`);
    // A template keeps the mode and drops the flips.
    const tpl = await page.evaluate(() => window.__board21.buildExport('template')), ti = tpl.instances.find(i => i.widgetId === 'dice');
    await page.evaluate(f => window.__board21.applyImport(f, 'add'), tpl);
    await chMust(chUp(page, 'dice:2'), 'the template’s window');
    await page.waitForTimeout(500);
    const t = await chLook(page, 'dice:2');
    ok(!!ti && ti.data === null && await chTitle(page, 'dice:2') === 'Coin' && t.counts === 'Heads 0 Tails 0' && t.hint === 'Tap to flip', `a template of a Coin window opens as Coin with no flips (${t.counts}; ${t.hint})`);
    await page.evaluate(() => window.__board21.closeWin('dice:2', { quiet: true }));
    // A full export and back keeps the mode, the counts, the last flip, and the D20s.
    const full = await page.evaluate(() => window.__board21.buildExport('full'));
    await page.evaluate(f => window.__board21.applyImport(f, 'replace'), full);
    await chMust(chUp(page, k), 'the window after the import');
    await page.waitForTimeout(600);
    const x = await chLook(page, k), back = await chSaved(page, k);
    ok(await chTitle(page, k) === 'Coin' && back.heads === s.heads && back.tails === s.tails && back.coins.join() === s.coins.join() && back.d20.join() === s.d20.join() && x.counts === `Heads ${s.heads} Tails ${s.tails}`,
      `a full export and back keeps Coin, ${x.counts}, the last flip, and the D20s (${JSON.stringify(back)})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['Reduce motion: the board and the widgets calm down with the device’s own setting off (Chance dims and changes with no turn, Name Picker draws at once, Zones’ +1 fades in place, a title bar asking for attention holds the accent and its name reads under the pointer, the Widget Picker’s pill scrolls at once, a Timer that starts calm fits as one that doesn’t), and the start-up error card shows at once while the device asks', async (browser) => {
    const errors = [];
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'no-preference' });
    await ctx.addInitScript(`if (/\\/widgets\\/dice\\//.test(location.pathname)) (${CH_AUDIO})();`);
    const page = await ctx.newPage(); page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    const fr = ik => page.frameLocator(`.win[data-ikey="${ik}"] iframe`);
    // A Timer opened before, and one opened after: the same size, so the same presets and the word on Start.
    const timerFit = ik => fr(ik).locator('html').evaluate(() => ({ chips: [...document.querySelectorAll('#chips button')].filter(b => !b.hidden).map(b => b.textContent).join(' '), go: document.getElementById('go').textContent.trim() }));
    const tk1 = await addWin(page, 'timer');
    await page.evaluate(ik => window.__board21.setRect(ik, { x: 900, y: 80, w: 720, h: 460 }), tk1); await page.waitForTimeout(500);
    const fit1 = await timerFit(tk1);
    await openSettings(page, ['advanced']); await page.click('#settings [data-act="motion"]');
    await page.waitForFunction(() => window.__board21.state.settings.motion === 'less'); await page.keyboard.press('Escape');
    // Chance: Dice and D20s dim, change, and come back, with no turn and no hop. Everything shows 150 ms after the tap.
    const dk = await addWin(page, 'dice');
    const calmRoll = () => fr(dk).locator('html').evaluate(async () => {
      const layer = document.getElementById('layer'), before = window.__chance.state().map(d => d.top), seen = new Set();
      let dim = 1, hop = 0;
      document.getElementById('roll').click();
      for (const end = performance.now() + 700; performance.now() < end;) {
        await new Promise(r => requestAnimationFrame(r));
        dim = Math.min(dim, +getComputedStyle(layer).opacity);
        window.__chance.state().forEach((d, i) => { hop = Math.max(hop, d.h); seen.add(i + ':' + d.top); });
      }
      const after = window.__chance.state().map(d => d.top), plan = window.__chance.plan();
      return { dim, hop, plan, only: [...seen].every(x => { const [i, t] = x.split(':').map(Number); return t === before[i] || t === after[i]; }), said: document.getElementById('said').textContent };
    });
    const calmDice = [await calmRoll()];
    await page.click(`.win[data-ikey="${dk}"] .win-label`); await page.click('#menu [data-act="widget"][data-id="mode:d20"]'); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    calmDice.push(await calmRoll());
    ok(calmDice.every(c => c.only && c.hop === 0 && c.dim <= 0.2 && c.plan.lands.every(t => t === 150) && c.plan.said === 150 && !!c.said),
      `Chance: Dice and D20s show only the old face or the new one, never hop, and dim to 0.2 or less, with everything at 150 ms (${JSON.stringify(calmDice)})`);
    // The coin: its box dims and it shows its new side, with no turn. The word fades in with no pop. One tap plays.
    for (const id of ['mode:coin', 'coins:3']) { await page.click(`.win[data-ikey="${dk}"] .win-label`); await page.click(`#menu [data-act="widget"][data-id="${id}"]`); await page.waitForTimeout(300); }
    const [coin] = await Promise.all([fr(dk).locator('html').evaluate(async () => {
      const coins = [...document.querySelectorAll('.coin')], boxes = coins.map(c => c.closest('.arena') || c.parentElement), bad = new Set(), t0 = performance.now();
      let dim = 1;
      for (const end = performance.now() + 900; performance.now() < end;) {
        await new Promise(r => requestAnimationFrame(r));
        for (const c of window.__chance.coins()) { if (![0, 180].includes(((Math.round(c.angle) % 360) + 360) % 360)) bad.add('turned ' + c.angle); if (c.x !== 0 || c.y !== 0) bad.add('moved'); }
        coins.forEach(c => { if (getComputedStyle(c).opacity !== '1') bad.add('the coin faded'); });
        document.querySelectorAll('.label span').forEach(s => { if (getComputedStyle(s).transform !== 'none') bad.add('the word popped'); });
        dim = Math.min(dim, ...boxes.map(b => +getComputedStyle(b).opacity));
      }
      const a = (window.__audio || { oscs: [] }).oscs.filter(o => o.at >= t0);
      return { bad: [...bad], dim, taps: a.length ? Math.max(...a.map(o => o.at)) - Math.min(...a.map(o => o.at)) : -1, said: document.getElementById('said').textContent, words: [...document.querySelectorAll('.label span')].map(s => s.textContent).join() };
    }), page.waitForTimeout(60).then(() => fr(dk).locator('#roll').click())]);
    ok(!coin.bad.length && coin.dim <= 0.2 && coin.taps >= 0 && coin.taps < 30 && !!coin.said && coin.words.split(',').length === 3,
      `Chance's coins: each shows only heads or tails, never moves, its box dims to ${coin.dim.toFixed(2)} while the coin itself never fades, the word fades in with no pop, and one tap plays (${JSON.stringify(coin)})`);
    // Name Picker: no show, the winner at once.
    const nk = await addWin(page, 'name-picker');
    await fr(nk).locator('#list').fill('Ava\nLeo\nMia\nNoah\nZoe'); await fr(nk).locator('#done').click(); await page.waitForTimeout(300);
    await fr(nk).locator('#go').click();
    const np = await fr(nk).locator('body').evaluate(b => ({ showing: b.classList.contains('showing') }));
    const npSaid = await eventually(async () => (await fr(nk).locator('#said').textContent()).startsWith('Picked:'), 1000);
    ok(!np.showing && npSaid, `Name Picker: no show, the winner is on screen at once (${JSON.stringify(np)}, ${await fr(nk).locator('#said').textContent()})`);
    // Zones: a tap's +1 fades where it is, long enough to see, and the card doesn't shrink.
    const zk = await addWin(page, 'zones-check-in');
    await fr(zk).locator('.zone[data-z="green"] .tap').click();
    const zone = await fr(zk).locator('html').evaluate(() => { const fl = document.querySelector('.float'), s = fl && getComputedStyle(fl); return fl ? { name: s.animationName, secs: parseFloat(s.animationDuration), card: getComputedStyle(document.querySelector('.zone[data-z="green"] .tap')).transform } : null; });
    ok(!!zone && zone.name === 'fade' && zone.secs >= 0.9 && zone.card === 'none', `Zones: the +1 fades in place for a second, and the card holds still (${JSON.stringify(zone)})`);
    // A window asking for attention: its title bar holds the accent, with no flashing.
    await fr(dk).locator('html').evaluate(() => Board21.window.requestAttention()); await page.waitForTimeout(400);
    const bar = await page.evaluate(ik => { const t = document.querySelector(`.win[data-ikey="${ik}"] .win-title`), e = document.createElement('i'); e.style.color = 'var(--primary)'; document.body.append(e); const acc = getComputedStyle(e).color; e.remove();
      const s = getComputedStyle(t); return { on: t.closest('.win').matches('.attention'), name: s.animationName, accent: s.backgroundColor === acc }; }, dk);
    ok(bar.on && bar.name === 'none' && bar.accent, `a title bar asking for attention holds the accent, with no flashing (${JSON.stringify(bar)})`);
    // The pointer resting on the window's name: the name still reads.
    await page.hover(`.win[data-ikey="${dk}"] .win-label`); await page.waitForTimeout(150);
    const hov = await page.evaluate(ik => { const l = document.querySelector(`.win[data-ikey="${ik}"] .win-label`), s = getComputedStyle(l), bg = s.backgroundColor;
      return { on: l.closest('.win').matches('.attention'), fg: s.color, bg: bg === 'transparent' || /,\s*0\)$/.test(bg) ? getComputedStyle(l.closest('.win-title')).backgroundColor : bg }; }, dk);
    ok(hov.on && contrast(hov.fg, hov.bg) >= 4.5, `with the pointer on its name, the name still reads (${hov.fg} on ${hov.bg}, ${contrast(hov.fg, hov.bg).toFixed(2)}:1)`);
    // The Widget Picker's pill, where its widgets scroll (1024 × 768 at Size 200%): a tap scrolls them at once.
    await page.setViewportSize({ width: 1024, height: 768 }); await page.evaluate(() => window.__board21.setBoardScale(2)); await page.waitForTimeout(300);
    await page.click('.picker-btn.left'); await page.waitForSelector('#panel.open'); await page.waitForTimeout(300);
    const pill = await page.evaluate(() => { const P = document.getElementById('panel'), g = P.querySelector('.panel-widgets'), b = P.querySelector('.pin-below');
      if (!b || b.hidden) return { pill: false }; b.click(); return { pill: true, top: g.scrollTop }; });
    ok(pill.pill && pill.top > 0, `the Widget Picker’s pill scrolls its widgets at once, with no glide (${JSON.stringify(pill)})`);
    await page.keyboard.press('Escape'); await page.setViewportSize({ width: 1366, height: 768 }); await page.evaluate(() => window.__board21.setBoardScale(0.8)); await page.waitForTimeout(300);
    const tk2 = await addWin(page, 'timer');
    await page.evaluate(ik => window.__board21.setRect(ik, { x: 120, y: 600, w: 720, h: 460 }), tk2); await page.waitForTimeout(500);
    const fit2 = await timerFit(tk2);
    ok(fit2.chips === fit1.chips && fit2.go === fit1.go && /Start/.test(fit2.go), `a Timer that starts calm fits as one that doesn’t: the same presets, and Start in words (${JSON.stringify([fit1, fit2])})`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
    // The device asks for less motion, and the board can't be opened: the card that says so shows at once.
    const c2 = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
    await c2.addInitScript(() => { try { Object.defineProperty(IDBFactory.prototype, 'open', { value() { throw new Error('blocked'); } }); } catch (e) { /* ignore */ } });
    const p2 = await c2.newPage();
    await p2.goto(BASE); await p2.waitForSelector('#startup .modal-card', { timeout: 15000 });
    const card = await p2.evaluate(() => parseFloat(getComputedStyle(document.querySelector('#startup .modal-card')).animationDuration));
    ok(card < 0.001, `while the device asks for less motion, the card that says the board couldn’t open shows at once (${card} s)`);
    await c2.close();
  }],
  ['Notes: fit, links, chalkboard', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await page.waitForTimeout(500); await freeBoard(page);
    await page.evaluate(() => window.__board21.openWidget('notes')); await page.waitForTimeout(1200);
    await page.evaluate(() => window.__board21.setRect('notes:1', { x: 60, y: 60, w: 420, h: 340 })); await page.waitForTimeout(400);
    const f = page.frameLocator('.win[data-ikey="notes:1"] iframe');
    const info = () => f.locator('body').evaluate(() => { const t = document.getElementById('t'), v = document.getElementById('view'); const ed = document.body.classList.contains('editing'); const el = ed ? t : v; return { size: parseFloat(getComputedStyle(t).fontSize), editing: ed, overflowY: el.scrollHeight > el.clientHeight + 1, overflowX: el.scrollWidth > el.clientWidth + 1 }; });
    // Auto-fit: short text is big, long text shrinks, nothing overflows, resizing re-fits.
    await f.locator('#view').click(); await page.waitForTimeout(150);
    ok((await info()).editing, 'tapping the note starts editing');
    await f.locator('#t').fill('Line up!'); await page.waitForTimeout(300);
    const short = await info();
    await f.locator('#t').fill('Today: finish the reading log, then pages 42-45 in the math workbook. Quiet voices during centers, please. Library at 1:30.'); await page.waitForTimeout(300);
    const long = await info();
    ok(short.size > long.size * 1.8, `text gets as big as fits (short ${short.size}px, long ${long.size}px)`);
    ok(!long.overflowY && !long.overflowX, 'all the text fits in the window');
    await page.evaluate(() => window.__board21.setRect('notes:1', { x: 60, y: 60, w: 700, h: 520 })); await page.waitForTimeout(500);
    ok((await info()).size > long.size, 'resizing the window re-fits the text');
    // A note too long even for the smallest letters: it scrolls at 12 px, and each key tries that size alone.
    await f.locator('#t').fill('Open your math book to page twelve. '.repeat(300)); await page.waitForTimeout(300);
    const full = await info();
    await f.locator('#sizer').evaluate(s => { window.__sizes = new Set(); new MutationObserver(l => { for (const m of l) window.__sizes.add((/font-size: ([^;]+)/.exec(m.oldValue) || [])[1]); window.__sizes.add(s.style.fontSize); }).observe(s, { attributes: true, attributeFilter: ['style'], attributeOldValue: true }); });
    await page.keyboard.press('a');
    const laid = await eventually(() => f.locator('body').evaluate(() => window.__sizes.size > 0), 3000), sizes = await f.locator('body').evaluate(() => [...window.__sizes].join(', '));
    ok(laid && full.size === 12 && sizes === '12px', `a note too long for the window is 12 px, and a key tries no other size (${full.size}px; ${sizes})`);
    // Links.
    await f.locator('#t').fill('Class site: www.example.org/room12 and https://ccsd21.org/calendar. Bring library books.');
    await page.mouse.click(1000, 700); await page.waitForTimeout(300);
    ok(!(await info()).editing, 'tapping elsewhere leaves editing');
    const links = await f.locator('#view a').evaluateAll(as => as.map(a => [a.textContent, a.href, a.target]));
    ok(links.length === 2 && links[0][1] === 'https://www.example.org/room12' && links[1][0] === 'https://ccsd21.org/calendar' && links.every(l => l[2] === '_blank'), 'web addresses become links (www. and https://, trailing period left out)');
    await ctx.route(/example\.org/, r => r.fulfill({ body: 'ok', contentType: 'text/html' }));
    const [popup] = await Promise.all([ctx.waitForEvent('page', { timeout: 5000 }).catch(() => null), f.locator('#view a').first().click()]);
    ok(!!popup && /example\.org\/room12/.test(popup.url()), 'tapping a link opens it in a new tab');
    if (popup) await popup.close();
    ok(!(await info()).editing, 'tapping a link does not start editing');
    const word = await f.locator('#view').evaluate(v => { const n = Array.from(v.childNodes).pop(); const r = document.createRange(); const i = n.nodeValue.indexOf('library'); r.setStart(n, i + 2); r.setEnd(n, i + 3); const b = r.getBoundingClientRect(); return { x: b.left + 1, y: b.top + b.height / 2, idx: v.textContent.indexOf('library') + 2 }; });
    const fr = await page.locator('.win[data-ikey="notes:1"] iframe').boundingBox();
    await page.mouse.click(fr.x + word.x, fr.y + word.y); await page.waitForTimeout(200);
    const caret = await f.locator('#t').evaluate(t => t.selectionStart);
    ok((await info()).editing && Math.abs(caret - word.idx) <= 1, `tapping text starts editing with the cursor there (caret ${caret}, expected ~${word.idx})`);
    // Chalkboard theme with the bundled font.
    await page.mouse.click(1000, 700); await page.waitForTimeout(200);
    await page.click('.win[data-ikey="notes:1"] .win-label'); await page.click('#menu [data-id="theme:chalkboard"]'); await page.waitForTimeout(800);
    const chalk = await f.locator('body').evaluate(b => ({ bg: getComputedStyle(b).backgroundColor, font: getComputedStyle(document.getElementById('view')).fontFamily, chalk: b.classList.contains('chalk'), loaded: document.fonts.check('32px "Crayon Libre"') && Array.from(document.fonts).some(x => x.family.replace(/"/g, '') === 'Crayon Libre' && x.status === 'loaded') }));
    ok(chalk.chalk && chalk.bg === 'rgb(47, 74, 58)' && /^"?Crayon Libre/.test(chalk.font), 'Chalkboard theme: green board and the bundled chalk font');
    ok(chalk.loaded, 'the chalk font file loads (works on any device, no system font needed)');
    ok(!(await info()).overflowY, 'text still fits in the chalk font');
    const glyphs = await f.locator('body').evaluate(async () => {
      await document.fonts.load('200px "Crayon Libre"');
      const c = document.createElement('canvas').getContext('2d'); c.font = '200px "Crayon Libre"';
      return { colonBelow: c.measureText(':').actualBoundingBoxDescent, I: c.measureText('I').width, one: c.measureText('1').width, l: c.measureText('l').width, o: c.measureText('o').width, lacute: c.measureText('ĺ').width, Lslash: c.measureText('Ł').width, L: c.measureText('L').width };
    });
    ok(glyphs.colonBelow < 3, `the chalk colon is two dots with nothing below the line, so 3:15 doesn't read 3;15 (${glyphs.colonBelow.toFixed(1)}px below)`);
    ok(glyphs.I > glyphs.l * 1.4 && glyphs.one > glyphs.l * 1.3, `the chalk I has bars and the 1 has a flag, so neither looks like the l (I ${Math.round(glyphs.I)}, 1 ${Math.round(glyphs.one)}, l ${Math.round(glyphs.l)}px)`);
    ok(glyphs.l < glyphs.o * 0.55, `the chalk lowercase l is a plain print stick, not the looped cursive one (${Math.round(glyphs.l)}px wide)`);
    ok(glyphs.lacute < glyphs.l * 1.7 && glyphs.Lslash < glyphs.L * 1.25, 'accented l letters (ĺ ľ ł...) and Ł use the print shapes too');
    // Whiteboard theme with its marker font.
    await page.click('.win[data-ikey="notes:1"] .win-label'); await page.click('#menu [data-id="theme:whiteboard"]'); await page.waitForTimeout(800);
    const wb = await f.locator('body').evaluate(async b => { await document.fonts.load('32px "Excalifont"'); return { bg: getComputedStyle(b).backgroundColor, ink: getComputedStyle(b).color, font: getComputedStyle(document.getElementById('view')).fontFamily, cls: b.classList.contains('whiteboard') && !b.classList.contains('chalk'), loaded: document.fonts.check('32px "Excalifont"') }; });
    ok(wb.cls && wb.bg === 'rgb(251, 252, 253)' && wb.ink === 'rgb(27, 31, 36)' && /^"?Excalifont/.test(wb.font) && wb.loaded, 'Whiteboard theme: white board, dark marker ink and the bundled marker font');
    ok(!(await info()).overflowY, 'text fits in the whiteboard font');
    await page.click('.win[data-ikey="notes:1"] .win-label'); await page.click('#menu [data-id="theme:chalkboard"]'); await page.waitForTimeout(300);
    // Themes are listed apart from colors; each theme has its own color row and remembers its color.
    const openMenu = async () => { await page.click('.win[data-ikey="notes:1"] .win-label'); await page.waitForTimeout(200); };
    const menuState = () => page.evaluate(() => ({
      headings: [...document.querySelectorAll('#menu .menu-heading')].map(h => h.textContent),
      themes: [...document.querySelectorAll('#menu [data-id^="theme:"]')].map(b => b.textContent.trim() + (b.getAttribute('aria-checked') === 'true' ? '*' : '')),
      swatches: [...document.querySelectorAll('#menu .swatch')].map(b => b.dataset.id + (b.getAttribute('aria-checked') === 'true' ? '*' : ''))
    }));
    const ink = () => f.locator('body').evaluate(b => getComputedStyle(b).color);
    await openMenu();
    let ms = await menuState();
    ok(ms.headings.join('|') === 'Theme|Chalk color' && ms.themes.join('|') === 'Sticky note|Chalkboard*|Whiteboard', `the menu lists themes separately: ${ms.themes.join(', ')}`);
    ok(ms.swatches.length === 6 && ms.swatches.includes('chalk:white*'), 'Chalkboard offers a row of chalk colors (white chosen)');
    const themePics = await page.evaluate(() => ({ ids: window.__board21.state.wins.get('notes:1').menuItems.filter(i => i.icon).map(i => i.id), svgs: new Set(window.__board21.state.wins.get('notes:1').menuItems.filter(i => i.icon).map(i => i.icon)).size, drawn: document.querySelectorAll('#menu [data-id^="theme:"] .icon-slot svg').length }));
    ok(themePics.ids.join() === 'theme:sticky,theme:chalkboard,theme:whiteboard' && themePics.svgs === 3 && themePics.drawn === 3, `each theme has a picture of its own, and no other item has one (${themePics.ids.join(', ')}; ${themePics.drawn} drawn)`);
    await page.click('#menu [data-id="chalk:yellow"]'); await page.waitForTimeout(300);
    ok(await ink() === 'rgb(253, 230, 138)' && (await page.evaluate(() => window.__board21.state.conf.get('notes:1').chalk)) === 'yellow', 'picking yellow chalk writes in yellow chalk');
    await openMenu(); await page.click('#menu [data-id="theme:whiteboard"]'); await page.waitForTimeout(400);
    await openMenu(); ms = await menuState();
    ok(ms.headings[1] === 'Marker color' && ms.swatches.length === 5 && ms.swatches.includes('marker:black*'), 'Whiteboard offers marker colors');
    await page.click('#menu [data-id="marker:red"]'); await page.waitForTimeout(300);
    ok(await ink() === 'rgb(200, 30, 30)', 'picking a red marker writes in red');
    await openMenu(); await page.click('#menu [data-id="theme:sticky"]'); await page.waitForTimeout(400);
    await openMenu(); ms = await menuState();
    const bg = await f.locator('body').evaluate(b => getComputedStyle(b).backgroundColor);
    ok(ms.headings[1] === 'Paper color' && ms.swatches.includes('color:yellow*') && bg === 'rgb(254, 240, 138)' && !(await f.locator('body').evaluate(b => b.classList.contains('chalk') || b.classList.contains('whiteboard'))),
      'Sticky note is the plain note again: the color is the paper, in the normal font');
    await page.click('#menu [data-id="color:pink"]'); await page.waitForTimeout(300);
    await openMenu(); await page.click('#menu [data-id="theme:chalkboard"]'); await page.waitForTimeout(400);
    ok(await ink() === 'rgb(253, 230, 138)', 'each theme remembers its own color (back to yellow chalk)');
    // A note saved when Chalkboard/Whiteboard were colors opens in that theme.
    await page.evaluate(() => window.__board21.state.wins.get('notes:1').post('config', { config: { color: 'whiteboard', fit: true } })); await page.waitForTimeout(400);
    await openMenu(); ms = await menuState();
    ok(ms.themes.includes('Whiteboard*') && await f.locator('body').evaluate(b => b.classList.contains('whiteboard')), 'an older note saved with the Whiteboard color opens in the Whiteboard theme');
    await page.keyboard.press('Escape');
    // The board only accepts plain colors for swatches (nothing can be smuggled into the page's styles).
    await f.locator('body').evaluate(() => Board21.menu.set([{ label: 'X', swatches: [{ id: 'a', label: 'A', color: 'red;background:url(https://example.com/x)' }, { id: 'b', label: 'B', color: '#123456' }] }]));
    await page.waitForTimeout(300); await openMenu();
    ok((await page.evaluate(() => [...document.querySelectorAll('#menu .swatch')].map(b => b.dataset.id).join(','))) === 'b', 'swatches with anything but a plain color are dropped');
    await page.keyboard.press('Escape');
    await page.evaluate(() => window.__board21.state.wins.get('notes:1').post('config', { config: { theme: 'chalkboard', chalk: 'white', fit: true } })); await page.waitForTimeout(400);
    // Fixed size; saved config; older notes.
    await page.click('.win[data-ikey="notes:1"] .win-label'); await page.click('#menu [data-id="smaller"]'); await page.waitForTimeout(300);
    const conf = await page.evaluate(() => window.__board21.state.conf.get('notes:1'));
    ok(conf.fit === false && conf.px > 0 && conf.theme === 'chalkboard', 'Smaller text switches to a fixed size and is saved');
    await page.click('.win[data-ikey="notes:1"] .win-label'); await page.click('#menu [data-id="fit"]'); await page.waitForTimeout(300);
    ok((await page.evaluate(() => window.__board21.state.conf.get('notes:1'))).fit === true, '"Fit text" turns fitting back on');
    // The menu's words: "Fit text", and the chalk colors by their color alone (the heading says Chalk color).
    const nm = await page.evaluate(() => { const m = window.__board21.state.wins.get('notes:1').menuItems; return { fit: (m.find(i => i.id === 'fit') || {}).label, colors: ((m.find(i => i.id === 'colors') || {}).swatches || []).map(w => w.label).join() }; });
    ok(nm.fit === 'Fit text' && nm.colors === 'White,Yellow,Pink,Blue,Green,Orange', `the menu says “Fit text”, and names the chalk colors in one word each (${nm.fit}; ${nm.colors})`);
    await page.evaluate(() => window.__board21.state.wins.get('notes:1').post('config', { config: { color: 'pink', size: 3 } })); await page.waitForTimeout(400);
    ok(!(await info()).overflowY, 'a note saved before this update fits its text automatically');
    // Clear note can be undone, from a bar inside the note.
    const agenda = 'Morning work:\n1. Read chapter 4\n2. Math page 31';
    const savedNote = () => page.evaluate(() => (window.__board21.state.data.get('notes:1') || {}).text);
    const clearNote = async () => { await page.mouse.click(1000, 700); await page.waitForTimeout(500); await page.click('.win[data-ikey="notes:1"] .win-label'); await page.click('#menu [data-id="clear"]'); };
    await f.locator('#view').click({ position: { x: 4, y: 4 } }); await f.locator('#t').fill(agenda);   // (in the margin: the note has links in it)
    await clearNote();
    ok(await eventually(async () => await savedNote() === '') && await f.locator('#undo').isVisible() && await f.locator('#undo').textContent() === 'Note cleared.Undo', 'Clear note empties the note and offers Undo inside it');
    await page.evaluate(() => window.__board21.setRect('notes:1', { x: 60, y: 60, w: 180, h: 120 }));   // the smallest a note can be
    ok(await eventually(() => f.locator('#undo button').evaluate(b => { const r = b.getBoundingClientRect(); return innerWidth < 200 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }), 3000), 'the Undo button fits in the smallest note');
    await f.locator('#undo button').click();
    ok(await eventually(async () => await savedNote() === agenda) && await f.locator('#view').textContent() === agenda && await f.locator('#undo').isHidden(), 'Undo puts the note back, and the bar goes away');
    await page.evaluate(() => window.__board21.setRect('notes:1', { x: 60, y: 60, w: 420, h: 340 }));
    await clearNote();
    await f.locator('#view').click({ position: { x: 4, y: 4 } }); await f.locator('#t').pressSequentially('New');
    ok(await eventually(async () => await savedNote() === 'New') && await f.locator('#undo').isHidden(), 'typing a new note after Clear note takes the Undo away (the old note is not put back over the new one)');
    // The chalk font is part of the offline cache.
    ok(await page.evaluate(() => window.BOARD21_WIDGETS.find(a => a.id === 'notes').files.includes('widgets/notes/fonts/CrayonLibre-21Board.woff2') && window.BOARD21_WIDGETS.find(a => a.id === 'notes').files.includes('widgets/notes/fonts/Excalifont-Regular.woff2')), 'the chalk and marker fonts are listed for offline use');

    // The Undo bar's words show whole, in English and in Русский: where they don't fit beside Undo, Undo goes under them.
    const bar = () => f.locator('html').evaluate(() => { const u = document.getElementById('undo'), s = u.querySelector('span'), b = u.querySelector('button'), sr = s.getBoundingClientRect(), br = b.getBoundingClientRect();
      return { size: innerWidth + ' × ' + innerHeight, shown: !u.hidden, text: s.textContent, whole: s.scrollWidth <= s.clientWidth, inside: br.left >= 0 && br.top >= 0 && br.right <= innerWidth && br.bottom <= innerHeight,
        row: Math.abs((sr.top + sr.bottom) / 2 - (br.top + br.bottom) / 2) <= 4 }; });
    const barAt = async (w, h, want) => { await page.evaluate(([w, h]) => window.__board21.setRect('notes:1', { x: 60, y: 60, w, h: h + 40 }), [w, h]); await eventually(async () => { const b = await bar(); return b.size === `${w} × ${h}` && want(b); }, 3000); return bar(); };
    await page.evaluate(() => window.__board21.setRect('notes:1', { x: 60, y: 60, w: 180, h: 160 }));
    await clearNote();
    let ub = await barAt(180, 120, b => b.shown && b.whole && b.inside);
    ok(ub.shown && ub.whole && ub.inside, `English, the smallest note: the Undo bar’s words show whole, and Undo is inside the note (${JSON.stringify(ub)})`);
    const sizeNote = async (w, h) => { await page.evaluate(([w, h]) => window.__board21.setRect('notes:1', { x: 60, y: 60, w, h: h + 40 }), [w, h]);
      await eventually(() => f.locator('html').evaluate((_, [w, h]) => innerWidth === w && innerHeight === h, [w, h]), 3000); await page.waitForTimeout(300); };
    await sizeNote(320, 280);
    const cutEn = await f.locator('html').evaluate(() => Board21.__audit().cut);
    ok(!cutEn.length, `English, an empty note at 320 × 280: its placeholder stays inside the note (${JSON.stringify(cutEn)})`);
    ok(await setLanguage(page, 'notes:1', 'ru'), 'Notes switches to Русский from its menu');
    await fillNote(f, 'Тест'); await page.waitForTimeout(300);
    await clearNote();
    ub = await barAt(180, 120, b => b.shown && b.whole && b.inside);
    ok(ub.shown && ub.whole && ub.inside, `Русский, the smallest note: the Undo bar’s words show whole, and Undo is inside the note (${JSON.stringify(ub)})`);
    ub = await barAt(320, 280, b => b.shown && b.row);
    ok(ub.shown && ub.whole && ub.row, `Русский at 320 × 280: the words and Undo share one row (${JSON.stringify(ub)})`);
    // Chalk in Русский: Crayon Libre has no Cyrillic letters, so Excalifont comes next.
    await page.click('.win[data-ikey="notes:1"] .win-label'); await page.click('#menu [data-id="theme:chalkboard"]'); await page.waitForTimeout(500);
    const ruChalk = await f.locator('#view').evaluate(v => getComputedStyle(v).fontFamily);
    ok(/^"?Crayon Libre"?,\s*"?Excalifont/.test(ruChalk), `Chalkboard in Русский: Crayon Libre, then Excalifont for Cyrillic letters (${ruChalk})`);
    // Its wider letters still fit: at each size the placeholder shows whole, and no word is broken in two.
    const cutRu = [];
    for (const [w, h] of [[300, 200], [660, 400], [720, 500]]) {
      await sizeNote(w, h);
      const v = await f.locator('#view').evaluate(v => { const tn = v.querySelector('.placeholder').firstChild, rg = document.createRange();
        const split = [...tn.data.matchAll(/\S+/g)].filter(m => { rg.setStart(tn, m.index); rg.setEnd(tn, m.index + m[0].length); return rg.getClientRects().length > 1; }).map(m => m[0]);
        return { size: innerWidth + ' × ' + innerHeight, px: getComputedStyle(v).fontSize, over: v.scrollHeight - v.clientHeight, split }; });
      if (v.over > 1 || v.split.length) cutRu.push(JSON.stringify(v));
    }
    ok(!cutRu.length, `Chalkboard in Русский at 300 × 200, 660 × 400, and 720 × 500: the placeholder shows whole, no word broken${cutRu.length ? ' (not: ' + cutRu.join('; ') + ')' : ''}`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['First/Then: cards, done marks, two tabs, a crafted file', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    // Counts the chimes each copy plays (each chime makes one AudioContext).
    await ctx.addInitScript(() => { const A = window.AudioContext; if (A) window.AudioContext = class extends A { constructor(...a) { super(...a); window.__chimes = (window.__chimes || 0) + 1; } }; });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    const KEY = 'first-then-board:1';
    const ft = (p, k = KEY) => p.frameLocator(`.win[data-ikey="${k}"] iframe`);
    const connected = (p, k = KEY) => eventually(() => p.evaluate(k => { const w = window.__board21.state.wins.get(k); return !!(w && w.connected); }, k));
    const saved = p => p.evaluate(k => window.__board21.state.data.get(k) || null, KEY);
    const look = (p, k) => ft(p, k).locator('html').evaluate(() => {
      const one = sel => document.querySelector(sel);
      return { first: one('#first .name').textContent, then: one('#then .name').textContent, firstDone: one('#first').classList.contains('done'),
        thenDone: one('#then').classList.contains('done'), chimes: window.__chimes || 0 };
    });
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    await page.evaluate(() => window.__board21.openWidget('first-then-board'));
    ok(await connected(page), 'the First/Then opens and connects');
    ok(await eventually(async () => { const x = await look(page); return x.first === 'Classwork' && x.then === 'Free choice' && !x.firstDone; }), 'it starts with Classwork, then Free choice');
    // For children: the cards in sentence case (iPad keeps its capital), FIRST and THEN in capitals on the bands, and
    // “All done!” as it is. No pill at the top, and no badge.
    await ftPut(page, KEY, { first: { id: 'classwork' }, then: { id: 'free-play' }, firstDone: true, thenDone: true, undo: [] });
    await eventually(async () => (await look(page)).thenDone);
    const caps = await ft(page).locator('html').evaluate(() => ({ first: document.querySelector('#first .band .word').innerText, then: document.querySelector('#then .band .word').innerText,
      stamp: (e => e.textContent + '/' + getComputedStyle(e).textTransform)(document.querySelector('.alldone [data-t="stamp"]')),
      extra: document.querySelectorAll('.board-title-pill, [id$="-badge"], .badge').length }));
    ok(caps.first === 'FIRST' && caps.then === 'THEN' && caps.stamp === 'All done!/none' && caps.extra === 0,
      `FIRST and THEN in capitals on the bands, “All done!” as it is, and no pill or badge (${JSON.stringify(caps)})`);
    await ftPut(page, KEY, { first: { id: 'classwork' }, then: { id: 'free-play' }, firstDone: false, thenDone: false, undo: [] });
    await eventually(async () => !(await look(page)).firstDone);
    let a;
    // Pick a card and mark it done.
    const f = ft(page);
    await f.locator('.pen[data-pen="first"]').click();
    // The card picker: in every row the pictures share one top, whether a label takes one line or two.
    await page.mouse.move(1, 1); await page.waitForTimeout(400);
    const cards = await f.locator('html').evaluate(() => {
      const rows = new Map();
      for (const t of document.querySelectorAll('.aac-tile-btn')) {
        const k = Math.round(t.getBoundingClientRect().top), lb = t.querySelector('.aac-tile-label'), g = document.createRange(); g.selectNodeContents(lb);
        rows.set(k, (rows.get(k) || []).concat({ top: t.querySelector('.aac-tile-icon').getBoundingClientRect().top, two: new Set([...g.getClientRects()].map(q => Math.round(q.top))).size > 1, name: lb.textContent }));
      }
      return { off: [...rows.values()].map(r => Math.max(...r.map(t => t.top)) - Math.min(...r.map(t => t.top))), two: [...rows.values()].flat().filter(t => t.two).map(t => t.name) };
    });
    ok(cards.two.length > 0 && cards.off.every(d => d < 0.5), `in the card picker the pictures in each row share one top, two-line labels (${cards.two.join(', ')}) or not (rows off by ${cards.off.filter(d => d >= 0.5).map(d => d.toFixed(1)).join(', ') || 'none'} px)`);
    const tiles = await f.locator('.aac-tile-label').allTextContents();
    const titled = tiles.filter(t => /[ /&][A-Z]/.test(t.replace(/\biPad\b/g, 'ipad')) || !/^[A-Zi]/.test(t));
    ok(tiles.length > 50 && !titled.length && tiles.includes('Sit at table') && tiles.includes('Free choice') && tiles.includes('iPad / tablet'),
      `every card in the picker is in sentence case (${titled.join(', ') || tiles.slice(0, 8).join(', ') + '…'})`);
    await f.locator('#search-input').fill('zebra');
    const pickerSays = await f.locator('html').evaluate(() => [document.getElementById('picker-title').textContent, document.getElementById('search-input').placeholder, document.getElementById('search-input').getAttribute('aria-label'), document.getElementById('aac-grid').textContent].join(' | '));
    ok(pickerSays === 'Choose a First card | 🔍 Search cards | Search cards | No cards match.', `the card picker’s words (${pickerSays})`);
    await f.locator('#search-input').fill('math');
    await f.locator('.aac-tile-btn', { hasText: 'Math' }).click();
    await f.locator('#picker-close').click();   // (a pick on First moves on to Then: Done keeps Then)
    await page.waitForTimeout(400);
    await f.locator('#first').click();
    ok(await eventually(async () => { const s = await saved(page);
      return s && s.first.id === 'math' && s.firstDone === true && s.thenDone === false && !['sound', 'theme', 'motion', 'themeTrayOpen', 'doneTrayOpen'].some(k => k in s) && /^\d{4}-\d{2}-\d{2}$/.test(s.day); }),
      'the chosen card and its done mark are saved with the day');
    a = await look(page);
    ok(a.first === 'Math' && a.firstDone && a.chimes === 1, `and shown: Math, done, and a chime, as Sound starts on (${a.chimes})`);
    // What a screen reader hears: each card by its place, its picture's name and whether it is done; each pencil by the
    // picker it opens.
    const words = await f.locator('html').evaluate(() => ['#first', '#then', '.pen[data-pen="first"]', '.pen[data-pen="then"]'].map(sel => document.querySelector(sel).getAttribute('aria-label')).join(' | '));
    ok(words === 'First, Math, done | Then, Free choice | Choose a First card | Choose a Then card', `each card is heard by its place, its picture and whether it’s done, and each pencil by what it opens (${words})`);
    const pressed = () => f.locator('html').evaluate(() => ['first', 'then'].map(id => document.getElementById(id).getAttribute('aria-pressed')).join(' | '));
    ok(await pressed() === 'true | false', `each card is heard as pressed or not (${await pressed()})`);
    // A second tab shows the same board; a change there comes back here, and the chime plays only where it was tapped.
    const page2 = await ctx.newPage(); page2.on('pageerror', e => errors.push(e.message));
    await page2.goto(BASE); await boardUp(page2);
    ok(await connected(page2), 'the board opens in a second tab');
    ok(await eventually(async () => { const b = await look(page2); return b.first === 'Math' && b.firstDone; }), 'the second tab shows the same cards and done mark');
    await ft(page2).locator('#then').click();
    ok(await eventually(async () => (await look(page)).thenDone), 'marking Then done in one tab shows it done in the other');
    ok(await eventually(async () => await pressed() === 'true | true'), `and Then done is heard as pressed there too (${await pressed()})`);
    const s1 = JSON.stringify(await saved(page)); await page.waitForTimeout(1200);
    const s2 = JSON.stringify(await saved(page)), s3 = JSON.stringify(await saved(page2));
    ok(s1 === s2 && s2 === s3 && JSON.parse(s2).thenDone === true, 'the two tabs agree and stay that way (no saving back and forth)');
    a = await look(page); const b2 = await look(page2);
    ok(a.chimes === 1 && b2.chimes === 1, `the chime plays once, in the tab where it was tapped (this tab still ${a.chimes}, other tab ${b2.chimes})`);
    await page2.close();
    // Loaded again, and closed and opened again: still the same.
    await page.reload(); await boardUp(page);
    ok(await connected(page), 'after the page is loaded again the widget connects');
    ok(await eventually(async () => { const x = await look(page); return x.first === 'Math' && x.firstDone && x.thenDone; }), 'and shows the saved board (Math, both done)');
    await page.evaluate(k => window.__board21.closeWin(k), KEY); await page.waitForTimeout(500);
    await page.evaluate(() => window.__board21.openWidget('first-then-board'));
    ok(await connected(page) && await eventually(async () => { const x = await look(page); return x.first === 'Math' && x.thenDone; }), 'closing the window and opening it again keeps the board');
    // The window menu: within the board's limit.
    await page.click(`.win[data-ikey="${KEY}"] .win-label`); await page.waitForTimeout(200);
    const items = await page.locator('#menu [data-id]').count();
    ok(items > 0 && items <= 24, `the window menu has ${items} of the widget's items (24 at most)`);
    // The menu's ticks where something is on: Clear each day, Show pencils, and Sound. (The pairs suite checks its order.)
    const ftMenu = () => ftMenuOf(page, KEY);
    ok(/\| ✓ Clear each day \| ✓ Show pencils \| ✓ Sound$/.test(await ftMenu()), `the window menu ticks what is on (${await ftMenu()})`);
    await page.click('#menu [data-id="sound"]');
    ok(await eventually(async () => /\| Sound$/.test(await ftMenu())), `the ticks follow: Sound off (${await ftMenu()})`);
    // The smallest window: both cards fit.
    await page.evaluate(k => window.__board21.setRect(k, { x: 40, y: 40, w: 100, h: 100 }), KEY);
    ok(await eventually(() => ft(page).locator('html').evaluate(() => { const r = id => document.getElementById(id).getBoundingClientRect(); return innerWidth <= 300 && innerHeight <= 220 && ['first', 'then'].every(id => r(id).left >= 0 && r(id).right <= innerWidth && r(id).bottom <= innerHeight); })), 'in the smallest window both cards fit');

    // A file made on purpose: markup and javascript: addresses in every saved field. Nothing runs, no element is
    // made, and damaged values fall back to the usual board.
    const evil = '"><img src=x onerror="top.document.title=\'PWNED\'"><svg onload="top.document.title=\'PWNED\'">';
    const js = 'javascript:top.document.title=\'PWNED\'';
    const win = (instance, data, config = { theme: evil, sound: js, daily: evil, pencils: js }) => ({ widgetId: 'first-then-board', instance, open: true, z: instance, rect: { x: 20 + (instance - 1) * 300, y: 20, w: 290, h: 300 }, data, config });
    const crafted = { format: '21board', formatVersion: 1, kind: 'full', board: { name: 'Schedules' }, instances: [
      win(1, { first: { id: evil, label: evil, icon: evil, category: evil }, then: { id: js, label: js, icon: js, category: '__proto__' }, firstDone: evil, thenDone: js, isDone: true,
        sound: evil, theme: evil, motion: evil, themeTrayOpen: evil, doneTrayOpen: js, day: evil }),
      win(2, { first: evil, then: [evil], firstDone: 1, theme: 'constructor', sound: js,
        undo: [evil, { first: 'math' }, ['math', js, true, false], ['math', 'snack', 'yes', false], ['__proto__', 'constructor', true, true], ['desk', 'snack', true, false], 7] }, [evil]),
      win(3, { first: { id: 'math', label: evil, icon: evil, category: 'toString' }, then: { id: 'snack', label: js, icon: js, category: js }, theme: 'calm', firstDone: true })
    ] };
    fs.writeFileSync(OUT + 'crafted-first-then.21board', JSON.stringify(crafted));
    await page.setInputFiles('#import-input', OUT + 'crafted-first-then.21board'); await page.waitForTimeout(300);
    await page.click('#modal .btn:has-text("Replace this page")');   // Replace this page
    const keys = [1, 2, 3].map(i => 'first-then-board:' + i);
    ok(await eventually(async () => (await Promise.all(keys.map(k => connected(page, k)))).every(Boolean)), 'a crafted file opens: all its windows start');
    await page.waitForTimeout(500);
    const made = () => Promise.all(keys.map(k => ft(page, k).locator('html').evaluate(() => [...document.querySelectorAll('img, svg, iframe, object, embed, a, [onerror], [onload]')].filter(e => !e.closest('.arrow, .check, .chip, .pick-arrow, .mine-new')).length)));   // (the face's own arrow, checks, and pencils aside, and the picker's arrow)
    let marks = await made();
    ok(await page.title() !== 'PWNED' && marks.every(n => n === 0), `nothing in the file runs as script or becomes markup (page title: ${await page.title()}; elements made: ${marks.join(',')})`);
    const shown = await Promise.all(keys.map(k => look(page, k)));
    ok(shown.slice(0, 2).every(x => x.first === 'Classwork' && x.then === 'Free choice' && !x.firstDone && !x.thenDone),
      `damaged cards and done marks fall back to the usual board (${shown.slice(0, 2).map(x => [x.first, x.then, x.firstDone].join('/')).join('; ')})`);
    ok(shown[2].first === 'Math' && shown[2].then === 'Snack time' && shown[2].firstDone, `a card is drawn from the card library, not from the file's text (${shown[2].first}, ${shown[2].then})`);
    // A damaged Clear each day and Show pencils read as on, and a damaged day as none: checks with it still show.
    const m1 = await ftMenuOf(page, keys[0]), pens1 = await ft(page, keys[0]).locator('html').evaluate(() => [...document.querySelectorAll('.pen')].filter(e => e.getClientRects().length).length);
    await ftPut(page, keys[0], { first: { id: 'math' }, then: { id: 'snack' }, firstDone: true, thenDone: true, undo: [], day: evil });
    ok(/✓ Clear each day \| ✓ Show pencils/.test(m1) && pens1 === 2 && await eventually(async () => (await look(page, keys[0])).thenDone),
      `a damaged Clear each day and Show pencils read as on, and a damaged day as none (${m1.split(' | ').slice(-3).join(' | ')}; ${pens1} pencils)`);
    // Undo keeps only the good change in the file: Sit at table, done, then Snack time.
    await page.click(`.win[data-ikey="${keys[1]}"] .win-label`); await page.click('#menu [data-id="undo"]');
    ok(await eventually(async () => { const x = await look(page, keys[1]); return x.first === 'Sit at table' && x.firstDone && x.then === 'Snack time' && !x.thenDone; }),
      `Undo brings back the one good change in the file, and drops the rest (${JSON.stringify(await look(page, keys[1]))})`);
    // A window saved before the cards were in sentence case shows them in sentence case: a card is found by its id.
    await page.evaluate(k => window.__board21.state.wins.get(k).post('data', { data: { first: { id: 'desk', label: 'Sit at Table', icon: '🪑', category: 'Academic' },
      then: { id: 'free-play', label: 'Free Choice', icon: '🧩', category: 'Reward' }, firstDone: true }, reason: 'remote' }), keys[2]);
    ok(await eventually(async () => { const x = await look(page, keys[2]); return x.first === 'Sit at table' && x.then === 'Free choice'; }) &&
      await ft(page, keys[2]).locator('html').evaluate(() => document.getElementById('first').getAttribute('aria-label')) === 'First, Sit at table, done',
      'a window saved with the old labels shows the new ones, and is heard by them');
    // The same through a change from another tab (the 'data' event).
    await page.evaluate(([k, d]) => window.__board21.state.wins.get(k).post('data', { data: d, reason: 'remote' }), [keys[2], crafted.instances[0].data]);
    ok(await eventually(async () => { const x = await look(page, keys[2]); return x.first === 'Classwork' && x.then === 'Free choice'; }), 'a damaged change from another tab falls back to the usual cards too');
    // The card picker draws its cards as text.
    await ft(page, keys[0]).locator('.pen[data-pen="first"]').click({ force: true });
    ok(await ft(page, keys[0]).locator('html').evaluate(() => { const t = [...document.querySelectorAll('.aac-tile-btn')]; return t.length > 50 && t.every(b => b.children.length === 2 && [...b.children].every(c => c.tagName === 'SPAN')); }), 'the card picker shows its cards (icon and label as text)');
    marks = await made();
    ok(await page.title() !== 'PWNED' && marks.every(n => n === 0), 'still nothing made after the change and with the picker open');

    // ---- In Українська, a new window: Classwork, then Free choice. In the smallest window both cards are whole and
    // inside. Every word from the table; what it saves stays English.
    const UK = wordsOf('first-then-board', 'uk'), cap = k => UK.t(k).toLocaleUpperCase('uk');
    const K4 = await page.evaluate(() => window.__board21.openWidget('first-then-board'));
    ok(await connected(page, K4), `a new First/Then opens (${K4})`);
    const f4 = ft(page, K4), savedOf = () => page.evaluate(k => window.__board21.state.data.get(k) || null, K4);
    const sizeTo = async (w, h) => { await page.evaluate(([k, w, h]) => { window.__board21.setRect(k, { x: 40, y: 40, w, h: h + 40 }); window.__board21.focusWin(k); }, [K4, w, h]); await page.waitForTimeout(600); };   // (in front: a tap goes to the window on top)
    ok(await setLanguage(page, K4, 'uk'), 'it switches to Українська from its menu');
    await sizeTo(280, 200);
    const small = await f4.locator('html').evaluate(() => ({ word: document.querySelector('#first .band .word').innerText, cards: ['first', 'then'].map(id => {
      const c = document.getElementById(id), n = c.querySelector('.name'), r = c.getBoundingClientRect();
      return { name: n.textContent, whole: n.scrollWidth <= n.clientWidth + 1 && n.getBoundingClientRect().bottom <= r.bottom + 0.5, inside: r.left >= -0.5 && r.top >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5 };
    }) }));
    ok(small.word === cap('first') && small.cards[0].name === UK.t('card.classwork') && small.cards.every(c => c.whole && c.inside), `Українська at 280 × 200: “${small.word}” on First’s band, and both cards whole and inside the window (${JSON.stringify(small)})`);
    await sizeTo(540, 360);
    const sub4 = await page.locator(`.win[data-ikey="${K4}"] .win-label .sub`).textContent();
    ok(sub4 === 'First: Classwork', `and its title bar says “${sub4}”, in English as title bars are`);
    // The picker: its title, a long name inside its tile, and a search in English or Ukrainian.
    await f4.locator('.pen[data-pen="first"]').click({ force: true }); await page.waitForTimeout(400);
    const pick4 = await f4.locator('html').evaluate((h, want) => {
      const tile = [...document.querySelectorAll('.aac-tile-btn')].find(b => b.querySelector('.aac-tile-label').textContent === want), cs = tile && getComputedStyle(tile);
      return { title: document.getElementById('picker-title').textContent, label: tile ? tile.querySelector('.aac-tile-label').offsetWidth : null, room: tile ? tile.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) : null };
    }, UK.t('card.science'));
    ok(pick4.title === UK.t('picker.first') && pick4.label !== null && pick4.label <= pick4.room + 1, `the picker reads “${pick4.title}”, and “${UK.t('card.science')}” stays inside its tile (${pick4.label} px in ${pick4.room})`);
    const found = async q => { await f4.locator('#search-input').fill(q); await page.waitForTimeout(200); return f4.locator('.aac-tile-label').allTextContents(); };
    const q2 = UK.t('card.ball').split(' ').pop().replace('’', "'").toUpperCase(), byUk = await found(q2), byEn = await found('math');   // (' as a keyboard types it, for ’)
    ok(byUk.includes(UK.t('card.ball')) && byEn.includes(UK.t('card.math')), `“${q2}” finds ${UK.t('card.ball')}, and “math” finds ${UK.t('card.math')} (${byUk.join(', ')}; ${byEn.join(', ')})`);
    await f4.locator('.aac-tile-btn', { hasText: UK.t('card.math') }).first().click();
    ok(await eventually(async () => JSON.stringify((await savedOf() || {}).first) === '{"id":"math","label":"Math","icon":"🔢","category":"Academic"}'), `the card is saved in English, as before (${JSON.stringify((await savedOf() || {}).first)})`);
    await f4.locator('#picker-close').click(); await page.waitForTimeout(300);   // (a pick on First moves on to Then)
    // The sweep: the picker for First and for Then, a search with no match, both cards done, and the question at All done.
    const swept = [], sweep = async what => swept.push(...(await leftovers(page, K4, { allow: ['iPad'] })).map(x => `${what}: ${x}`));
    for (const t of ['first', 'then']) {
      await f4.locator(`.pen[data-pen="${t}"]`).click({ force: true }); await page.waitForTimeout(400);
      await sweep('the picker for ' + t);
      if (t === 'then') { await found('zzz'); await sweep('no match'); }
      await f4.locator('.close-btn').click(); await page.waitForTimeout(400);   // (Then's pencil is under Done: a tap there this soon is the same tap)
    }
    await ftPut(page, K4, { first: { id: 'math' }, then: { id: 'free-play' }, firstDone: true, thenDone: true, undo: [] }); await page.waitForTimeout(600);
    await sweep('both done');
    await f4.locator('#first').click(); await page.waitForTimeout(400);
    await sweep('the question at All done');
    ok(!swept.length && await f4.locator('#ask-line').isVisible(), `Українська, the picker, both cards done, and the question at All done: no English left and no word missing (${swept.join(' | ') || 'clean'})`);
    ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await ctx.close();
  }],
  ['First/Then: Undo, Sound in templates, an older theme in the board’s accent, the title bar, still pictures, the picker’s room, dragging, and clear of the board’s buttons', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    // Counts the chimes each copy plays (each chime makes one AudioContext).
    await ctx.addInitScript(() => { const A = window.AudioContext; if (A) window.AudioContext = class extends A { constructor(...a) { super(...a); window.__chimes = (window.__chimes || 0) + 1; } }; });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    const B = (fn, arg) => page.evaluate(fn, arg);
    const ft = (k, p = page) => p.frameLocator(`.win[data-ikey="${k}"] iframe`);
    const inFrame = (k, fn, arg, p = page) => ft(k, p).locator('html').evaluate(fn, arg);   // (fn gets the page's html, then arg)
    const connected = (k, p = page) => eventually(() => p.evaluate(k => { const w = window.__board21.state.wins.get(k); return !!(w && w.connected); }, k));
    const saved = k => B(k => window.__board21.state.data.get(k) || null, k);
    const conf = k => B(k => window.__board21.state.conf.get(k) || null, k);
    const status = k => page.locator(`.win[data-ikey="${k}"] .win-label .sub`).textContent();
    const look = (k, p = page) => inFrame(k, () => {
      const $ = id => document.getElementById(id);
      return { first: $('first').querySelector('.name').textContent, then: $('then').querySelector('.name').textContent, firstDone: $('first').classList.contains('done'), thenDone: $('then').classList.contains('done'),
        picker: $('picker-modal').classList.contains('active'), chimes: window.__chimes || 0 };
    }, null, p);
    const shows = async (k, first, firstDone, then, thenDone) => eventually(async () => { const x = await look(k); return x.first === first && x.firstDone === firstDone && x.then === then && x.thenDone === thenDone; });
    const choose = async (k, id) => { await page.click(`.win[data-ikey="${k}"] .win-label`); await page.click(`#menu [data-id="${id}"]`); };   // (from the window menu, as a teacher does)
    const post = (k, ids) => B(([k, ids]) => { const w = window.__board21.state.wins.get(k); for (const id of ids) w.post('menu', { id }); }, [k, ids]);
    const open = async () => { const k = await B(() => window.__board21.openWidget('first-then-board', { fresh: true })); await connected(k); await page.waitForFunction(k => window.__board21.state.wins.get(k).menuItems.length > 0, k); return k; };
    const close = k => B(k => window.__board21.closeWin(k), k);
    const finite = k => inFrame(k, () => document.getAnimations().every(a => a.effect.getComputedTiming().iterations !== Infinity));
    await page.goto(BASE); await boardUp(page); await freeBoard(page);

    // ---- 1. A new window: Undo greyed, Sound on, and where the class is in the title bar.
    let k = await open();
    const m1 = await ftMenuOf(page, k);
    ok(m1.startsWith('Undo (off) | Change cards… | Start over (off) |') && m1.endsWith('| ✓ Sound'), `a new window’s menu: Undo and Start over greyed, and Sound on (${m1})`);
    ok(await eventually(async () => await status(k) === 'First: Classwork'), `its title bar says “${await status(k)}”`);
    // In the smallest window the status gives way, and the name shows whole beside it.
    const bar = () => B(k => { const w = document.querySelector(`.win[data-ikey="${k}"]`), n = w.querySelector('.win-label .name'), s = w.querySelector('.win-label .sub'), r = document.createRange(); r.selectNodeContents(n);
      return { w: w.querySelector('iframe').clientWidth, name: n.textContent, short: +(r.getBoundingClientRect().width - n.getBoundingClientRect().width).toFixed(3), sub: getComputedStyle(s).display === 'none' ? '' : s.textContent }; }, k);
    await B(k => window.__board21.setRect(k, { x: 40, y: 40, w: 280, h: 240 }), k);
    let b1 = null;
    ok(await eventually(async () => { b1 = await bar(); return b1.w === 280 && b1.sub === 'First: Classwork' && b1.short <= 0.01; }), `at 280 × 200, “${b1 && b1.name}” shows whole beside “${b1 && b1.sub}” (${JSON.stringify(b1)})`);
    await B(k => window.__board21.setRect(k, { x: 40, y: 40, w: 540, h: 400 }), k);
    await ft(k).locator('#first').click();
    ok(await eventually(async () => await status(k) === 'Then: Free choice' && (await ftMenuOf(page, k)).startsWith('Undo | Change cards…')), `a tap on First: “${await status(k)}”, and Undo can be chosen`);
    await ft(k).locator('#then').click();
    ok(await eventually(async () => await status(k) === 'All done'), `a tap on Then: “${await status(k)}”`);
    await choose(k, 'undo');
    ok(await eventually(async () => await status(k) === 'Then: Free choice'), `Undo: “${await status(k)}” again`);

    // ---- 2. Still pictures: nothing repeats, and the Then card takes the ring once First is done.
    const CW = { id: 'classwork', label: 'Classwork', icon: '📝', category: 'Academic' }, FC = { id: 'free-play', label: 'Free choice', icon: '🧩', category: 'Reward' };
    const fresh = async () => { await ftPut(page, k, { first: CW, then: FC, firstDone: false, thenDone: false, undo: [] }); await shows(k, 'Classwork', false, 'Free choice', false); await page.waitForTimeout(400); };
    await fresh();
    await ft(k).locator('#first').click();
    await shows(k, 'Classwork', true, 'Free choice', false);
    await eventually(() => inFrame(k, () => document.getAnimations().length === 0));
    const lit = await inFrame(k, () => { const t = document.getElementById('then'); return { now: t.classList.contains('now'), shadow: getComputedStyle(t).boxShadow }; });
    ok(await finite(k) && lit.now && lit.shadow !== 'none', `First done: every animation ends, and the Then card is current, with its ring (${JSON.stringify(lit)}; ${await inFrame(k, () => document.getAnimations().filter(a => a.effect.getComputedTiming().iterations === Infinity).map(a => a.animationName).join(', ')) || 'none repeats'})`);
    await ft(k).locator('#first').hover();
    ok(await finite(k), 'over the First card, every animation still ends');
    await page.mouse.move(1, 1);

    // ---- 3. Reduce motion: nothing moves at all. A tap on the waiting Then widens First's ring for about 0.8 s instead.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await fresh();
    await ft(k).locator('#then').click({ force: true });   // (the waiting Then is aria-disabled, which Playwright won't tap unless told)
    const still = await inFrame(k, () => ({ moving: document.getAnimations().length, ring: document.getElementById('first').classList.contains('cue-still') }));
    await page.waitForTimeout(1100);
    const back = await inFrame(k, () => !document.getElementById('first').classList.contains('cue-still'));
    await ft(k).locator('#first').click();
    await shows(k, 'Classwork', true, 'Free choice', false);
    const moving = await inFrame(k, () => document.getAnimations().length);
    ok(still.moving === 0 && still.ring && back && moving === 0, `with Reduce motion, a tap on the waiting Then and one on First move nothing, and First’s ring steps wider for about 0.8 s (${JSON.stringify({ still, back, moving })})`);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await close(k);

    // ---- 4. Undo takes back one change at a time, the cards and their checks, and a reload keeps it.
    k = await open();
    await ftPut(page, k, { first: CW, then: FC, firstDone: false, thenDone: false, undo: [], pairs: [['classwork', 'free-play'], ['clean-up', 'playground'], ['math', 'snack']] });
    await eventually(async () => (await ftMenuOf(page, k)).includes('Math ➔ Snack time'));
    await ft(k).locator('#first').click();
    await choose(k, 'pair:3');
    await shows(k, 'Math', false, 'Snack time', false);
    const BUBBLES = wordsOf('first-then-board', 'en').t('card.bubbles');
    await ft(k).locator('.pen[data-pen="then"]').click(); await ft(k).locator('.filter-tab-btn', { hasText: /^All$/ }).click(); await ft(k).locator('.aac-tile-btn', { hasText: BUBBLES }).first().click();   // (it opens on Recent)
    await shows(k, 'Math', false, BUBBLES, false);
    await choose(k, 'undo');
    ok(await shows(k, 'Math', false, 'Snack time', false), 'Undo: Math, then Snack time, no checks');
    await page.waitForTimeout(400);   // (GUARD: a second Undo within 350 ms is one double touch)
    await choose(k, 'undo');
    ok(await shows(k, 'Classwork', true, 'Free choice', false), 'Undo again: Classwork, done, then Free choice');
    await page.reload(); await boardUp(page); await connected(k);
    await choose(k, 'undo');
    ok(await shows(k, 'Classwork', false, 'Free choice', false) && await eventually(async () => (await ftMenuOf(page, k)).startsWith('Undo (off) |')), 'after a reload, Undo takes back the first change too, and then has nothing left');

    // ---- 5. A double touch on Undo takes back one change.
    await ft(k).locator('#first').click(); await ft(k).locator('#then').click();
    await shows(k, 'Classwork', true, 'Free choice', true);
    await page.waitForTimeout(400);   // (GUARD)
    await post(k, ['undo', 'undo']);
    ok(await shows(k, 'Classwork', true, 'Free choice', false) && await eventually(async () => ((await saved(k)) || {}).undo.length === 1), `two Undos at once take back one change (${JSON.stringify(((await saved(k)) || {}).undo)})`);

    // ---- 6. Undo keeps the last 20 changes.
    await post(k, Array.from({ length: 22 }, (x, i) => i % 2 ? 'pair:1' : 'pair:3'));
    await inFrame(k, () => 0);   // (the widget has had all 22)
    ok(await eventually(async () => ((await saved(k)) || {}).undo.length === 20), `22 changes: Undo keeps the last 20 (${((await saved(k)) || {}).undo.length})`);

    // ---- 7. Sound is the window’s setting, and a template keeps the settings, never the cards.
    await choose(k, 'sound');
    const three = '[["daily",true],["pencils",true],["sound",false]]';
    ok(await eventually(async () => JSON.stringify(Object.entries(await conf(k) || {}).sort()) === three), `Sound: the window’s settings have Clear each day and Show pencils on, and Sound off (${JSON.stringify(await conf(k))})`);
    ok(JSON.stringify(Object.keys(await saved(k)).sort()) === '["day","first","firstDone","pairs","recent","then","thenDone","undo"]', `the cards are saved with their checks, Undo, the day, Recent, and the pairs, nothing else (${Object.keys(await saved(k)).join(', ')})`);
    const tpl = await B(k => { const n = +k.split(':')[1]; return window.__board21.buildExport('template').then(e => e.instances.find(i => i.widgetId === 'first-then-board' && i.instance === n)); }, k);
    ok(!!tpl && tpl.data === null && JSON.stringify(Object.entries(tpl.config || {}).sort()) === three, `a template keeps all three settings, never the cards (${JSON.stringify(tpl && { data: tpl.data, config: tpl.config })})`);

    // ---- 8. A window saved by an earlier release, Spring in its content and Autumn in its settings: the board's accent,
    // and Sound on. Its settings, once saved, have no theme.
    const MATH = { id: 'math', label: 'Math', icon: '🔢', category: 'Academic' }, PLAY = { id: 'playground', label: 'Playground / swings', icon: '🛝', category: 'Reward' };
    const before = { format: '21board', formatVersion: 1, kind: 'full', board: { name: 'Before' }, instances: [{ widgetId: 'first-then-board', instance: 1, open: true, z: 1, rect: { x: 40, y: 40, w: 540, h: 400 }, config: { theme: 'autumn' },
      data: { first: MATH, then: PLAY, firstDone: true, thenDone: false, sound: true, theme: 'spring', motion: false, themeTrayOpen: true, doneTrayOpen: true } }] };
    fs.writeFileSync(OUT + 'first-then-before.21board', JSON.stringify(before));
    await page.setInputFiles('#import-input', OUT + 'first-then-before.21board');
    await page.click('#modal .btn:has-text("Replace this page")');
    k = 'first-then-board:1';
    let f8 = null;
    ok(await connected(k) && await shows(k, 'Math', true, 'Playground / swings', false) && await eventually(async () => { f8 = await ftFace(page, k); return f8.cards[1].now && f8.cards[1].band.bg === f8.vars.accent && f8.bg === f8.vars.bg; }),
      `a window saved by an earlier release shows Math, done, and Then in the board’s accent on the window’s own color (${JSON.stringify(f8 && { band: f8.cards[1].band.bg, bg: f8.bg, vars: f8.vars })})`);
    const m8 = await ftMenuOf(page, k);
    ok(m8.startsWith('Undo (off) |') && m8.endsWith('| ✓ Sound'), `with Undo greyed and Sound on (${m8})`);
    await post(k, ['sound']);
    ok(await eventually(async () => JSON.stringify(Object.entries(await conf(k) || {}).sort()) === three), `its settings, once saved, have no theme (${JSON.stringify(await conf(k))})`);
    await ft(k).locator('#then').click();
    ok(await eventually(async () => { const s = await saved(k); return !!s && s.thenDone === true && !('theme' in s); }), 'once it changes, its cards are saved without the theme');

    // ---- 9. Dragging: the cards move the window and mark nothing, and a tap on a pencil still opens the picker. Not while it is open.
    await choose(k, 'startOver');
    const frameIs = (w, h) => eventually(() => inFrame(k, (html, [w, h]) => innerWidth === w && innerHeight === h, [w, h]));
    await B(k => { window.__board21.setRect(k, { x: 40, y: 40, w: 540, h: 400 }); window.__board21.focusWin(k); }, k); await frameIs(540, 360);
    const winAt = () => page.locator(`.win[data-ikey="${k}"]`).boundingBox();
    const middle = sel => B(([k, sel]) => { const f = document.querySelector(`.win[data-ikey="${k}"] iframe`), r = f.getBoundingClientRect(), z = r.width / f.clientWidth, b = f.contentDocument.querySelector(sel).getBoundingClientRect();
      return { x: r.left + (b.left + b.width / 2) * z, y: r.top + (b.top + b.height / 2) * z }; }, [k, sel]);
    const drag = async (sel, dx) => { const p = await middle(sel); await page.mouse.move(p.x, p.y); await page.mouse.down();
      for (let i = 1; i <= 10; i++) { await page.mouse.move(p.x + dx * i / 10, p.y); await page.waitForTimeout(16); }   // (paced as tests/suites/board.js's mouseDrag)
      await page.mouse.up(); };
    let r0 = await winAt();
    await drag('#first', 120);
    let r1 = null;
    ok(await eventually(async () => { r1 = await winAt(); return Math.abs(r1.x - r0.x - 120) <= 14 && Math.abs(r1.y - r0.y) <= 14; }) && !(await look(k)).picker && !(await look(k)).firstDone && !(await saved(k)).firstDone,
      `a drag on the First card moves the window ${Math.round(r1.x - r0.x)} px, opens no picker, and marks nothing`);
    await ft(k).locator('.pen[data-pen="first"]').click();
    ok(await eventually(async () => (await look(k)).picker), 'a tap on its pencil opens the picker');
    // (The board hears the picker is open a moment after it shows. The drag waits up to a second for that. Any longer,
    // and a teacher's drag could move the window.)
    const held = await eventually(() => B(k => !window.__board21.state.wins.get(k).canDragFromContent(), k), 1000);
    r0 = await winAt();
    await drag('.picker-topbar', 120);
    r1 = await winAt();
    ok(held && Math.abs(r1.x - r0.x) <= 2 && Math.abs(r1.y - r0.y) <= 2 && (await look(k)).picker, `with the picker open, a drag moves nothing (${Math.round(r1.x - r0.x)} px${held ? '' : '; the board never heard it opened'}), and the picker stays`);
    await ft(k).locator('#picker-close').click();
    await eventually(async () => !(await look(k)).picker);

    // ---- 10. The picker has room in the smallest window, and closes with Escape.
    await B(k => { window.__board21.setRect(k, { x: 40, y: 40, w: 280, h: 240 }); window.__board21.focusWin(k); }, k); await frameIs(280, 200);
    const rect0 = await B(k => JSON.stringify(window.__board21.state.insts.get(k).rect), k);
    // Each group tab inside the frame, the row not scrolling sideways, and the tiles shown whole.
    const room = () => inFrame(k, () => {
      const box = e => e.getBoundingClientRect(), g = box(document.getElementById('aac-grid')), row = document.getElementById('filter-tabs');
      return { w: innerWidth, h: innerHeight, tabsIn: [...row.children].every(t => box(t).left >= -0.5 && box(t).right <= innerWidth + 0.5), rowScrolls: row.scrollWidth > row.clientWidth + 1,
        whole: [...document.querySelectorAll('.aac-tile-btn')].filter(t => { const b = box(t); return b.top >= g.top - 0.5 && b.bottom <= g.bottom + 0.5 && b.left >= g.left - 0.5 && b.right <= g.right + 0.5; }).length };
    });
    const roomy = r => r.w >= 560 && r.h >= 440 && r.tabsIn && !r.rowScrolls && r.whole >= 10;
    await ft(k).locator('.pen[data-pen="first"]').click();
    let r10 = null;
    ok(await eventually(async () => roomy(r10 = await room())), `in a 280 × 200 window the picker has ${r10 && r10.w} × ${r10 && r10.h}: every tab inside, no sideways scroll, ${r10 && r10.whole} whole cards (${JSON.stringify(r10)})`);
    const hints = ['en', 'es', 'ru', 'uk'].map(l => wordsOf('first-then-board', l).t('search.hint'));
    const fits = await inFrame(k, (html, hints) => {
      const i = document.getElementById('search-input'), cs = getComputedStyle(i), c = document.createElement('canvas').getContext('2d');
      c.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const room = i.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      return hints.map(h => ({ h, w: Math.ceil(c.measureText(h).width), room }));
    }, hints);
    ok(fits.every(x => x.w <= x.room), `the search hint fits its box in all four languages (${fits.map(x => `${x.h}: ${x.w} of ${x.room}`).join('; ')})`);
    const a11y = await inFrame(k, () => ({ name: document.getElementById('picker-modal').getAttribute('aria-labelledby'), inert: document.getElementById('face').inert }));
    ok(a11y.name === 'picker-title' && a11y.inert, `the picker is named by its title, and the board behind it can’t be reached (${JSON.stringify(a11y)})`);
    const focus = () => inFrame(k, () => { const a = document.activeElement, t = [...document.querySelectorAll('.aac-tile-btn')]; return a === t[t.length - 1] ? 'last card' : a.id || a.className; });
    const keys10 = [await focus()];
    for (const key of ['Shift+Tab', 'Tab', 'Shift+Tab']) { await page.keyboard.press(key); keys10.push(await focus()); }
    ok(keys10.join(' › ') === 'picker-box › last card › pick-first › last card', `focus starts on the picker, and Tab and Shift+Tab stay inside it (${keys10.join(' › ')})`);
    await inFrame(k, () => document.querySelectorAll('.filter-tab-btn')[2].focus());
    await page.keyboard.press('Enter');
    const group = await inFrame(k, () => { const a = document.activeElement; return a.matches('.filter-tab-btn.active') ? 'the chosen group' : a.id || a.tagName; });
    ok(group === 'the chosen group', `Enter on a group shows it and keeps the focus there (${group})`);
    await inFrame(k, () => document.querySelector('.filter-tab-btn').click());   // (back to All)
    await page.keyboard.press('Escape');
    ok(await eventually(async () => { const x = await inFrame(k, () => ({ w: innerWidth, h: innerHeight, open: document.getElementById('picker-modal').classList.contains('active'), at: document.activeElement.matches('.pen[data-pen="first"]') })); return !x.open && x.w === 280 && x.h === 200 && x.at; }) &&
      await B(k => JSON.stringify(window.__board21.state.insts.get(k).rect), k) === rect0, 'Escape closes it: back to 280 × 200, the saved size the same, and focus on the pencil that opened it');
    await setLanguage(page, k, 'uk');
    await choose(k, 'change');
    ok(await eventually(async () => roomy(r10 = await room())), `in Українська, from Change cards…, the picker has every tab inside, no sideways scroll, and ${r10 && r10.whole} whole cards (${JSON.stringify(r10)})`);
    await ft(k).locator('#picker-close').click();

    // ---- 11. Filling the board, the face and the picker keep clear of ▦, the clock, and the padlocks.
    await setCornerClock(page, 'on');
    // Each part of the face that shows (or the picker), against the board's corner buttons that show: under one, or within
    // air CSS px of one.
    const clear = (sel, air) => B(([k, sel, air]) => {
      const vis = e => { const s = getComputedStyle(e), b = e.getBoundingClientRect(); return !e.hidden && s.display !== 'none' && s.visibility !== 'hidden' && b.width > 0; };
      const f = document.querySelector(`.win[data-ikey="${k}"] iframe`), r = f.getBoundingClientRect(), z = r.width / f.clientWidth, els = [...f.contentDocument.querySelectorAll(sel)].filter(vis);
      const d = document.getElementById('desk').getBoundingClientRect(), full = r.left <= d.left + 1 && r.right >= d.right - 1 && r.bottom >= d.bottom - 1;   // (the window has filled the board)
      const marks = [...document.querySelectorAll('.picker-btn, .corner-clock, .lock-pad')].filter(vis).map(e => { const b = e.getBoundingClientRect(); return { name: e.className, x: b.left, y: b.top, w: b.width, h: b.height }; });
      if (!els.length) return { full, marks: marks.length, hit: ['nothing to see'] };
      const a = air * z, hit = [];
      for (const el of els) {
        const b = el.getBoundingClientRect(), x = r.left + b.left * z, y = r.top + b.top * z, w = b.width * z, h = b.height * z;
        for (const m of marks) if (Math.min(m.x + m.w + a, x + w) - Math.max(m.x - a, x) > 0.5 && Math.min(m.y + m.h + a, y + h) - Math.max(m.y - a, y) > 0.5) hit.push(`${el.id || el.className} by ${m.name}`);
      }
      return { full, marks: marks.length, hit };
    }, [k, sel, air]);
    const covered = [], seen = [], face = '#first, #then, .band, .pen, .name, .check, .alldone';
    for (const [w, h, sc] of [[1366, 768, 0.8], [1920, 1080, 2]]) {
      await page.setViewportSize({ width: w, height: h });
      await B(([k, sc]) => { window.__board21.setBoardScale(sc); window.__board21.setMaximized(k, true); }, [k, sc]);
      for (const locked of [false, true]) {
        if (locked) await lockBoard(page, 'widgets');
        const checks = [['First current', face, 4, false], ['All done', face, 4, true]].concat(locked ? [] : [['the picker', '.picker-box', 0, false]]);
        for (const [what, sel, air, done] of checks) {
          await ftPut(page, k, { first: MATH, then: PLAY, firstDone: done, thenDone: done, undo: [] });
          if (sel === '.picker-box') await ft(k).locator('.pen[data-pen="first"]').click();
          let c = null;
          const want = locked ? 5 : 3, at = `${w} × ${h} at ${sc * 100}%${locked ? ', locked' : ''}, ${what}`;
          await eventually(async () => { c = await clear(sel, air); return c.full && c.marks >= want && !c.hit.length; }, 4000);
          (c.full && c.marks >= want && !c.hit.length ? seen : covered).push(`${at}: ${!c.full ? 'not filling the board' : c.marks < want ? c.marks + ' buttons seen' : c.hit.length ? c.hit.join(', ') : c.marks + ' buttons clear'}`);
          if (sel === '.picker-box') { await ft(k).locator('#picker-close').click(); await page.waitForTimeout(300); }
        }
        if (locked) await unlockBoard(page);
      }
      await B(k => window.__board21.setMaximized(k, false), k);
    }
    ok(!covered.length, `filling the board, unlocked and locked: no card, band, pencil, name, check, or All done under or within 4 px of ▦, the clock, or the padlocks, and the picker under none (${covered.concat(seen).join('; ')})`);

    // ---- 12. On a touch board, a tap leaves no button lifted.
    const tctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, hasTouch: true, isMobile: true });
    const tp = await tctx.newPage(); tp.on('pageerror', e => errors.push(e.message));
    await tp.goto(BASE); await boardUp(tp); await freeBoard(tp);
    const tk = await tp.evaluate(() => window.__board21.openWidget('first-then-board', { fresh: true })); await connected(tk, tp);
    const lifted = [];
    for (const which of ['first', 'then']) {
      await ft(tk, tp).locator(`.pen[data-pen="${which}"]`).tap();
      let t = null;
      await eventually(async () => (t = await inFrame(tk, (html, which) => document.getAnimations().length ? null : getComputedStyle(document.querySelector(`.pen[data-pen="${which}"] .chip`)).transform, which, tp)) !== null);   // (once it has settled)
      if (t !== 'none') lifted.push(`${which}: ${t}`);
      await inFrame(tk, () => document.getElementById('picker-close').click(), null, tp); await tp.waitForTimeout(300);
    }
    ok(!lifted.length, `on a touch board, a tap on each pencil leaves no chip pressed (${lifted.join('; ') || 'none'})`);
    await ft(tk, tp).locator('#first').tap();
    let ts = null;
    ok(await eventually(async () => (ts = await tp.evaluate(k => window.__board21.state.data.get(k) || null, tk)) && ts.firstDone === true) && (await tp.waitForTimeout(500), ts = await tp.evaluate(k => window.__board21.state.data.get(k), tk), ts.firstDone === true && ts.undo.length === 1),
      `a touch tap on First marks it once (${JSON.stringify(ts && [ts.firstDone, ts.undo.length])})`);
    await tctx.close();
    ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await ctx.close();
  }],
  ['First/Then: two big cards the back row can read, at every size and in every language', async (browser) => {
    const errors = [];
    // Each part runs on its own: one that stops early is reported, and the next still runs.
    const part = async (name, fn) => { try { await fn(); } catch (err) { ok(false, `${name}: crashed: ${(err && err.stack) || err}`); } };
    const EN = wordsOf('first-then-board', 'en');
    // Every card First/Then shows, by its id, from the picture cards (widgets/cards.js): its words key in camel case
    // (free-play is card.freePlay), saved with its English name.
    const IDS = pictureCards().filter(c => !c.only || c.only.includes('first-then-board')).map(c => c.key);
    const keyOf = id => 'card.' + id.replace(/-(\w)/g, (m, c) => c.toUpperCase());
    const content = (first, then, firstDone = false, thenDone = false) => ({ first: { id: first, label: EN.t(keyOf(first)) }, then: { id: then, label: EN.t(keyOf(then)) }, firstDone, thenDone, undo: [] });
    // The face once it shows these cards and checks, and nothing moves.
    const settled = (p, k, fd, td, names) => { let f = null; return eventually(async () => { f = await ftFace(p, k); return !!f.cards[0] && f.cards[0].done === fd && f.cards[1].done === td && !f.anims && (!names || f.cards.map(c => c.name.text).join(' ➔ ') === names); }).then(() => f); };
    const gap = (a, b) => Math.max(b.l - a.r, a.l - b.r, b.t - a.b, a.t - b.b);
    // What's wrong with a face, by section 6: FIRST and THEN on one line, whole, 14 px or more, and 6 px from the pencil's
    // chip; both pencils or neither, each a 44 px target; the names on one or two lines, 14 px or more, no "…", nothing cut,
    // and no word broken but after its hyphen or at its soft hyphen; no sideways scroll; and 4 px of air between the
    // picture's ink and the band and name, the check and the card's edges, the two cards, the cards and the window's edge,
    // and All done and the bands, checks, names, and pencils. Both cards the same size.
    const wrong = f => {
      const out = [], [a, b] = f.cards, air = (d, what) => { if (d < 4 - 0.05) out.push(`${what} ${d.toFixed(1)} px`); };
      if (!a || !b) return ['no cards'];
      if (f.scroll > f.W + 1) out.push('sideways scroll');
      if (!!a.pen !== !!b.pen) out.push('one pencil shows, the other hides');
      if (Math.abs(a.rect.w - b.rect.w) > 0.5 || Math.abs(a.rect.h - b.rect.h) > 0.5) out.push(`cards differ in size (${a.rect.w.toFixed(1)} × ${a.rect.h.toFixed(1)}, ${b.rect.w.toFixed(1)} × ${b.rect.h.toFixed(1)})`);
      air(gap(a.rect, b.rect), 'card to card');
      for (const c of f.cards) {
        const id = c.id;
        if (c.word.lines !== 1 || c.word.cut) out.push(`${id}: “${c.word.text}” ${c.word.cut ? 'cut' : 'on ' + c.word.lines + ' lines'}`);
        if (c.word.fs < 14 - 0.01) out.push(`${id}: “${c.word.text}” ${c.word.fs} px`);
        if (c.pen) {
          if (c.pen.rect.w < 44 - 0.5 || c.pen.rect.h < 44 - 0.5) out.push(`${id}: pencil ${c.pen.rect.w.toFixed(0)} × ${c.pen.rect.h.toFixed(0)}`);
          if (c.pen.chip.l - c.word.end < 6 - 0.05) out.push(`${id}: “${c.word.text}” ${(c.pen.chip.l - c.word.end).toFixed(1)} px from the pencil’s chip`);
        }
        if (c.name.lines < 1 || c.name.lines > 2 || c.name.cut || /…/.test(c.name.text)) out.push(`${id}: “${c.name.text}” ${c.name.cut ? 'cut' : c.name.lines + ' lines'}`);
        if (c.name.fs < 14 - 0.01) out.push(`${id}: “${c.name.text}” ${c.name.fs} px`);
        if (c.name.broken.length) out.push(`${id}: “${c.name.broken.join(', ')}” broken across lines`);
        air(c.ink.t - c.band.b, `${id}: picture to band`); air(c.name.rect.t - c.ink.b, `${id}: picture to name`);
        air(Math.min(c.ink.l - c.inner.l, c.inner.r - c.ink.r), `${id}: picture to the card’s side`);
        if (c.check) {
          air(Math.min(c.check.l - c.inner.l, c.inner.r - c.check.r, c.check.t - c.inner.t, c.inner.b - c.check.b), `${id}: check to the card’s edge`);
          if (c.check.t < c.band.b - 0.5 || c.check.b > c.name.rect.t + 0.5) out.push(`${id}: check on the band or the name`);
        } else if (c.done) out.push(`${id}: done, with no check`);
        air(Math.min(c.rect.l, c.rect.t, f.W - c.rect.r, f.H - c.rect.b), `${id}: card to the window’s edge`);
        if (f.allDone) {
          const ring = c.check ? { l: c.check.l - c.check.ring, t: c.check.t - c.check.ring, r: c.check.r + c.check.ring, b: c.check.b + c.check.ring } : null;
          for (const [what, r] of [['band', c.band], ['name', c.name.rect], ['check', ring], ['pencil', c.pen && c.pen.chip]]) if (r) air(gap(f.allDone.rect, r), `All done to ${id}’s ${what}`);
        }
      }
      if (f.allDone) { const r = f.allDone.rect; if (r.l < -0.5 || r.t < -0.5 || r.r > f.W + 0.5 || r.b > f.H + 0.5) out.push('All done outside the window'); }
      return out;
    };
    const STATES = [['First current', false, false], ['First done', true, false], ['All done', true, true]];

    // ---- The Chromebook board (zoom about 0.57): the layout, the face, nothing wrong, and no cap filling the board.
    const C = await ftBoard(browser, errors);
    await part('the Chromebook board', async () => {
      const { p, k } = C;
      await setCornerClock(p, 'on');
      const misses = [], layouts = [], checks = [], dones = [];
      let zoom = 0, controls = '', words = '', fill = null;
      for (const [w, h] of [[280, 200], [540, 360], [300, 600], ['fill']]) {
        await ftSize(p, k, w, h);
        for (const [st, fd, td] of STATES) {
          await ftPut(p, k, content('math', 'snack', fd, td));
          const f = await settled(p, k, fd, td, 'Math ➔ Snack time'), at = `${w === 'fill' ? 'filling' : w + ' × ' + h}, ${st}`;
          zoom = f.zoom;
          misses.push(...wrong(f).map(m => `${at}: ${m}`));
          if (st === 'First current') {
            if (w !== 280) layouts.push(`${w === 'fill' ? 'filling' : w + ' × ' + h}: ${f.layout}`);
            if (w === 540) { controls = f.controls.join(' '); words = f.words.join(' | '); }
            if (w === 'fill') fill = f;
          }
          for (const c of f.cards.filter(c => c.check)) checks.push({ at, size: c.check.w, screen: c.check.w * f.zoom });
          if (st === 'All done') dones.push({ at, ad: f.allDone, words: Math.max(...f.cards.map(c => c.word.fs)), now: f.cards.filter(c => c.now).map(c => c.id), plain: f.cards.every(c => c.band.bg === f.vars.surface2) });
        }
      }
      ok(Math.abs(zoom - 0.57) < 0.03, `the Chromebook board’s zoom is about 0.57 (${zoom.toFixed(3)})`);
      ok(layouts.join('; ') === '540 × 360: side; 300 × 600: stack; filling: side', `side by side at 540 × 360 and filling, stacked at 300 × 600 (${layouts.join('; ')})`);
      ok(controls === '#first .pen first #then .pen then' && words === 'FIRST | Math | THEN | Snack time', `the face is two cards, each with its pencil, and no ⭐, ⇄, 🌈, or badge (${controls}; ${words})`);
      ok(!misses.length, `at 280 × 200, 540 × 360, 300 × 600, and filling, at First current, First done, and All done: nothing cut, overlapping, or outside, and 4 px of air (${misses.slice(0, 12).join(' | ') || 'none'}${misses.length > 12 ? ` and ${misses.length - 12} more` : ''})`);
      const pic = fill ? Math.min(...fill.cards.map(c => c.em)) * fill.zoom : 0, name = fill ? Math.min(...fill.cards.map(c => c.name.fs)) * fill.zoom : 0;
      ok(pic >= 318, `filling the board, the smaller picture is ${pic.toFixed(1)} screen px, 318 or more: no cap`);
      ok(name >= 24, `filling the board, the names are ${name.toFixed(1)} screen px, 24 or more`);
      const small = checks.filter(c => c.size < 25 - 0.05 || c.screen < 14 - 0.05);
      ok(checks.length >= 12 && !small.length, `every check is 25 CSS px and 14 screen px or more (${small.map(c => `${c.at}: ${c.size.toFixed(1)} CSS, ${c.screen.toFixed(1)} screen`).join('; ') || checks.length + ' checks'})`);
      const badDone = dones.filter(d => !d.ad || d.ad.text !== '🎉All done!' || d.ad.hidden !== '🎉' || d.ad.fs < Math.max(14, d.words) - 0.05 || d.now.length || !d.plain);
      ok(dones.length === 4 && !badDone.length, `All done: “All done!” after a 🎉 screen readers skip, as big as FIRST and THEN and 14 px or more, no card current, both bands plain (${JSON.stringify(badDone.map(d => ({ at: d.at, text: d.ad && d.ad.text, hidden: d.ad && d.ad.hidden, fs: d.ad && d.ad.fs, words: d.words, now: d.now, plain: d.plain })))})`);
      // Long names filling the board, the brief's floor for the middle of the room.
      const longs = [];
      for (const [lang, a, b] of [['es', 'computer', 'sticker'], ['uk', 'science', 'fidget']]) {
        await setLanguage(p, k, lang); await ftSize(p, k, 'fill');
        await ftPut(p, k, content(a, b));
        const f = await settled(p, k, false, false);
        longs.push({ lang, names: f.cards.map(c => c.name.text).join(' ➔ '), px: Math.min(...f.cards.map(c => c.name.fs)) * f.zoom });
      }
      await setLanguage(p, k, 'en');
      ok(longs.length === 2 && longs.every(l => l.px >= 24), `filling the board, long names are 24 screen px or more (${longs.map(l => `${l.names}: ${l.px.toFixed(1)}`).join('; ')})`);
    });

    // ---- Colors at 540 × 360: First current, text on color, and the done check and fade.
    await part('colors', async () => {
      const { p, k } = C;
      await ftSize(p, k, 540, 360);
      await ftPut(p, k, content('math', 'snack'));
      let f = await settled(p, k, false, false);
      const [a, b] = f.cards;
      ok(a.now && !b.now && a.band.bg === f.vars.accent && a.word.color === f.vars.onAccent && a.shadow.includes(f.vars.accent) && a.edge === 'rgb(37, 99, 235)' && b.edge === 'rgb(147, 51, 234)',
        `First current: the accent band with its word in the accent’s letters, a ring in the accent, and each card’s edge in its group’s color (${JSON.stringify({ now: [a.now, b.now], band: a.band.bg, word: a.word.color, vars: f.vars, shadow: a.shadow, edges: [a.edge, b.edge] })})`);
      const low = [], done = [];
      for (const theme of ['light', 'dark']) {
        await setTheme(p, theme);
        for (const accent of ['blue', 'purple', 'red', 'orange', 'green', 'slate']) {
          await openSettings(p, ['bg']); await p.click(`#settings [data-act="accent"][data-val="${accent}"]`); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
          await ftPut(p, k, content('math', 'snack'));
          f = await settled(p, k, false, false);
          const c = f.cards[0], r = contrast(c.word.color, c.band.bg);
          if (r < 4.5) low.push(`${theme} ${accent}: FIRST ${r.toFixed(2)}:1`);
          if (accent === 'blue') {
            const plain = contrast(f.cards[1].word.color, f.cards[1].band.bg), names = Math.min(...f.cards.map(c => contrast(c.name.color, c.surface)));
            if (plain < 4.5) low.push(`${theme}: the plain band’s THEN ${plain.toFixed(2)}:1`);
            if (names < 4.5) low.push(`${theme}: a name ${names.toFixed(2)}:1`);
            await ftPut(p, k, content('math', 'snack', true, true));
            f = await settled(p, k, true, true);
            const all = f.allDone ? contrast(f.allDone.color, f.allDone.bg) : 0;
            if (all < 4.5) low.push(`${theme}: All done ${all.toFixed(2)}:1`);
            done.push({ theme, cards: f.cards.map(c => ({ fade: c.fade, check: c.check })), zoom: f.zoom });
          }
        }
        await openSettings(p, ['bg']); await p.click('#settings [data-act="accent"][data-val="blue"]'); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
      }
      ok(!low.length, `text on color reaches 4.5:1: FIRST on each of the six accents, light and dark; the plain band, the names, and All done (${low.join('; ') || 'all'})`);
      // Done: the Task Timer's fade, and its check on a disc in the family green.
      const bad = [];
      for (const d of done) for (const c of d.cards) {
        const want = d.theme === 'light' ? 'rgb(22, 101, 52)' : 'rgb(74, 222, 128)';
        if (c.fade.opacity !== '0.55' || c.fade.filter !== 'grayscale(0.35)') bad.push(`${d.theme}: fade ${c.fade.opacity}, ${c.fade.filter}`);
        if (!c.check) { bad.push(`${d.theme}: no check`); continue; }
        if (c.check.bg !== want || c.check.path !== 'M4.5 12.8l4.6 4.6L19.5 6.9' || contrast(c.check.tick, c.check.bg) < 3) bad.push(`${d.theme}: disc ${c.check.bg}, ✓ ${c.check.path}, ${contrast(c.check.tick, c.check.bg).toFixed(2)}:1`);
      }
      ok(done.length === 2 && !bad.length, `done, light and dark: the picture at opacity 0.55 and grayscale 0.35, a disc of #166534 or #4ade80, and the Task Timer’s ✓ at 3:1 on it (${bad.join('; ') || 'both'})`);
      // The disc against what's around it, in the screen's pixels: the mean of a 3 CSS px ring just outside it.
      const around = [];
      for (const theme of ['light', 'dark']) {
        await setTheme(p, theme);
        await ftPut(p, k, content('math', 'snack', true, true));
        f = await settled(p, k, true, true);
        const fr = await p.evaluate(k => { const q = document.querySelector(`.win[data-ikey="${k}"] iframe`).getBoundingClientRect(); return { x: q.left, y: q.top }; }, k);
        for (const c of f.cards.filter(c => c.check)) {
          const z = f.zoom, pad = 6, ck = c.check, png = await p.screenshot({ clip: { x: fr.x + (ck.l - pad) * z, y: fr.y + (ck.t - pad) * z, width: (ck.w + 2 * pad) * z, height: (ck.h + 2 * pad) * z } });
          const ring = await p.evaluate(async ([b64, r, pad]) => {
            const i = new Image(); i.src = 'data:image/png;base64,' + b64; await i.decode();
            const cv = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height }), g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0);
            const d = g.getImageData(0, 0, i.width, i.height).data, s = i.width / (2 * r + 2 * pad), sum = [0, 0, 0];
            let n = 0;
            for (let y = 0; y < i.height; y++) for (let x = 0; x < i.width; x++) { const dd = Math.hypot(x + 0.5 - i.width / 2, y + 0.5 - i.height / 2) / s; if (dd > r + 0.5 && dd <= r + 3) { const o = (y * i.width + x) * 4; sum[0] += d[o]; sum[1] += d[o + 1]; sum[2] += d[o + 2]; n++; } }
            return `rgb(${sum.map(v => Math.round(v / n)).join(', ')})`;
          }, [png.toString('base64'), ck.w / 2, pad]);
          around.push({ theme, id: c.id, r: contrast(ck.bg, ring) });
        }
      }
      ok(around.length === 4 && around.every(x => x.r >= 3), `each check’s disc reaches 3:1 on what’s around it, light and dark (${around.map(x => `${x.theme} ${x.id} ${x.r.toFixed(2)}:1`).join('; ')})`);
      await setTheme(p, 'light');
      // At First done: no emoji but the pictures.
      await ftPut(p, k, content('math', 'snack', true, false));
      f = await settled(p, k, true, false);
      const emoji = f.words.filter(w => /\p{Extended_Pictographic}/u.test(w));
      ok(!emoji.length, `at First done, no emoji but the pictures (${emoji.join(' ') || 'none'})`);
    });

    // ---- Every card's name, two at a time, in all four languages at 280 × 200 and 540 × 360: one or two lines, 14 px
    // or more, nothing cut, no word broken but at a hyphen; FIRST and THEN in capitals, whole; the pencils together.
    await part('every name', async () => {
      const { p, k } = C;
      const misses = [], seen = { pairs: 0 }, uk540 = [], ruSmall = [], pics = [];
      for (const lang of ['en', 'es', 'ru', 'uk']) {
        await setLanguage(p, k, lang);
        const W = wordsOf('first-then-board', lang), F = W.t('first').toLocaleUpperCase(lang), T = W.t('then').toLocaleUpperCase(lang);
        for (const [w, h] of [[280, 200], [540, 360]]) {
          await ftSize(p, k, w, h);
          for (let i = 0; i < IDS.length; i += 2) {
            const a = IDS[i], b = IDS[i + 1] || IDS[0], want = [a, b].map(id => W.t(keyOf(id)).replace(/\u00AD/g, '')).join(' ➔ ');
            await ftPut(p, k, content(a, b));
            const f = await settled(p, k, false, false, want), at = `${lang} ${w} × ${h}, ${want}`;
            const cut = await p.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('html').evaluate(() => Board21.__audit().cut);
            seen.pairs++;
            misses.push(...wrong(f).map(m => `${at}: ${m}`), ...cut.map(c => `${at}: cut ${c}`));
            if (f.cards[0].word.text !== F || f.cards[1].word.text !== T) misses.push(`${at}: “${f.cards[0].word.text}”, “${f.cards[1].word.text}”`);
            const j = [a, b].indexOf('science');
            if (lang === 'uk' && w === 540 && j >= 0) uk540.push(f.cards[j].name);
          }
        }
      }
      ok(seen.pairs === 4 * 2 * Math.ceil(IDS.length / 2) && !misses.length, `all ${IDS.length} names, two at a time, in English, Español, Русский, and Українська at 280 × 200 and 540 × 360: whole, on one or two lines, 14 px or more, nothing cut, FIRST and THEN in capitals, and both pencils or neither (${misses.slice(0, 12).join(' | ') || seen.pairs + ' pairs'}${misses.length > 12 ? ` and ${misses.length - 12} more` : ''})`);
      ok(uk540.length && uk540.every(n => n.text === 'Природознавство' && n.lines === 1), `at 540 × 360, Природознавство is whole on one line (${JSON.stringify(uk540.map(n => [n.text, n.lines]))})`);
      // Russian long names in the smallest window: both pencils step aside. At 540 × 360 both show.
      await setLanguage(p, k, 'ru');
      for (const [w, h] of [[280, 200], [540, 360]]) {
        await ftSize(p, k, w, h);
        await ftPut(p, k, content('computer', 'sticker'));
        const f = await settled(p, k, false, false);
        ruSmall.push(`${w} × ${h}: ${f.cards.map(c => c.pen ? 'pencil' : 'none').join(', ')}`);
      }
      ok(ruSmall.join('; ') === '280 × 200: none, none; 540 × 360: pencil, pencil', `Работа за компьютером ➔ Наклейка-звёздочка: both pencils step aside at 280 × 200, both show at 540 × 360 (${ruSmall.join('; ')})`);
      // The distance floors with the longest names: pictures 26 screen px at 280 × 200, and 40 at 540 × 360 and 300 × 600.
      for (const [lang, a, b] of [['es', 'computer', 'sticker'], ['uk', 'science', 'fidget']]) {
        await setLanguage(p, k, lang);
        for (const [w, h, floor] of [[280, 200, 26], [540, 360, 40], [300, 600, 40]]) {
          await ftSize(p, k, w, h);
          await ftPut(p, k, content(a, b));
          const f = await settled(p, k, false, false), px = Math.min(...f.cards.map(c => c.em)) * f.zoom;
          pics.push({ at: `${lang} ${w} × ${h}`, px, floor, wrong: wrong(f) });
        }
      }
      await setLanguage(p, k, 'en');
      ok(pics.length === 6 && pics.every(x => x.px >= x.floor && !x.wrong.length), `long names: pictures 26 screen px or more at 280 × 200, and 40 or more at 540 × 360 and 300 × 600 (${pics.map(x => `${x.at}: ${x.px.toFixed(1)}${x.wrong.length ? ' ' + x.wrong.join(', ') : ''}`).join('; ')})`);
    });
    await C.ctx.close();

    // ---- The panel (zoom 2): filling the board, nothing wrong, and no cap. (A smaller window's CSS layout is the same as
    // on the Chromebook board, so it isn't checked again.)
    const P = await ftBoard(browser, errors, true);
    await part('the panel', async () => {
      const { p, k } = P;
      await setCornerClock(p, 'on');
      const misses = [];
      let zoom = 0, fill = null;
      await ftSize(p, k, 'fill');
      for (const [st, fd, td] of STATES) {
        await ftPut(p, k, content('math', 'snack', fd, td));
        const f = await settled(p, k, fd, td, 'Math ➔ Snack time');
        zoom = f.zoom;
        misses.push(...wrong(f).map(m => `${st}: ${m}`));
        if (!fd) fill = f;
      }
      ok(Math.abs(zoom - 2) < 0.02, `the panel’s zoom is 2 (${zoom.toFixed(3)})`);
      ok(!misses.length, `filling the panel: nothing cut, overlapping, or outside, and 4 px of air (${misses.slice(0, 12).join(' | ') || 'none'})`);
      const pic = fill ? Math.min(...fill.cards.map(c => c.em)) * fill.zoom : 0, names = [fill ? Math.min(...fill.cards.map(c => c.name.fs)) * fill.zoom : 0];
      ok(pic >= 355, `filling the panel, the smaller picture is ${pic.toFixed(1)} screen px, 355 or more: no cap`);
      for (const [lang, a, b] of [['es', 'computer', 'sticker'], ['uk', 'science', 'fidget']]) {
        await setLanguage(p, k, lang); await ftSize(p, k, 'fill');
        await ftPut(p, k, content(a, b));
        const f = await settled(p, k, false, false);
        names.push(Math.min(...f.cards.map(c => c.name.fs)) * f.zoom);
      }
      ok(names.length === 3 && names.every(n => n >= 33), `filling the panel, the names are 33 screen px or more, long ones too (${names.map(n => n.toFixed(1)).join(', ')})`);
    });
    await P.ctx.close();
    ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  }],
  ['First/Then: one tap marks a card done, Then waits for First, Start over asks first, and Clear each day', async (browser) => {
    const errors = [];
    // Each part runs on its own: one that stops early is reported, and the next still runs.
    const part = async (name, fn) => { try { await fn(); } catch (err) { ok(false, `${name}: crashed: ${(err && err.stack) || err}`); } };
    const MATH = { id: 'math', label: 'Math', icon: '🔢', category: 'Academic' }, SNACK = { id: 'snack', label: 'Snack time', icon: '🍎', category: 'Snack' };
    const at = (firstDone, thenDone, more = {}) => Object.assign({ first: MATH, then: SNACK, firstDone, thenDone, undo: [], day: ftDay() }, more);
    const STEPS = [['math', 'snack', false, false], ['math', 'snack', true, false]];
    // The Chromebook board (zoom about 0.57), a 540 × 360 window, English, light.
    const { ctx, p, k } = await ftBoard(browser, errors);
    const F = (fn, arg) => p.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('html').evaluate(fn, arg);
    const saved = () => p.evaluate(k => window.__board21.state.data.get(k) || null, k);
    const title = () => p.locator(`.win[data-ikey="${k}"] .win-label .sub`).textContent();
    const choose = async id => { await p.click(`.win[data-ikey="${k}"] .win-label`); await p.waitForSelector('#menu.open'); await p.click(`#menu [data-id="${id}"]`); await p.waitForTimeout(300); };
    const post = id => p.evaluate(([k, id]) => window.__board21.state.wins.get(k).post('menu', { id }), [k, id]);
    const picker = () => F(() => document.getElementById('picker-modal').classList.contains('active') ? document.getElementById('picker-title').textContent : '');
    // Content as another tab saves it, then the face once it shows these checks and nothing moves. (Then 400 ms, so the
    // next tap on a card isn't a double touch.)
    const put = async (d, fd = d.firstDone, td = d.firstDone && d.thenDone) => {
      await ftPut(p, k, d);
      let f = null;
      await eventually(async () => { f = await ftFace(p, k); return !!f.cards[0] && f.cards[0].done === fd && f.cards[1].done === td && !f.ask && !f.anims; });
      await p.waitForTimeout(400);
      return f;
    };
    const asking = async (yes = true) => { let f = null; await eventually(async () => !!(f = await ftFace(p, k)).ask === yes, 3000); return f; };
    const middle = sel => p.evaluate(([k, sel]) => { const f = document.querySelector(`.win[data-ikey="${k}"] iframe`), r = f.getBoundingClientRect(), z = r.width / f.clientWidth, b = f.contentDocument.querySelector(sel).getBoundingClientRect(); return { x: r.left + (b.left + b.width / 2) * z, y: r.top + (b.top + b.height / 2) * z }; }, [k, sel]);
    const holdEnter = async () => { await p.keyboard.down('Enter'); for (let i = 0; i < 10; i++) { await p.waitForTimeout(100); await p.keyboard.down('Enter'); } await p.keyboard.up('Enter'); await p.waitForTimeout(300); };
    await ftSize(p, k, 540, 360);
    const zoom = (await ftFace(p, k)).zoom;
    ok(Math.abs(zoom - 0.57) < 0.03, `the Chromebook board’s zoom is about 0.57 (${zoom.toFixed(3)})`);

    // ---- 1. A tap on First marks it done.
    await part('a tap on First', async () => {
      await put(at(false, false));
      await ftTap(p, k, '#first');
      let s = null, f = null;
      const marked = await eventually(async () => { s = await saved(); f = await ftFace(p, k); return !!s && s.firstDone === true && f.cards[0].done && f.cards[1].now && f.said === 'Then, Snack time'; });
      ok(marked && s.undo.length === 1 && !!f.cards[0].check && await title() === 'Then: Snack time' && f.cards[0].pressed === 'true' && f.cards[0].label === 'First, Math, done',
        `a tap on First: saved done with one Undo step, its check shows, Then is current, the title bar says “${await title()}”, screen readers hear “${f && f.said}”, and First is pressed, “${f && f.cards[0] && f.cards[0].label}” (${JSON.stringify(s && { firstDone: s.firstDone, undo: s.undo.length })})`);
    });

    // ---- 2. Then waits for First: a tap on it too soon changes nothing, and points to First.
    await part('Then waits for First', async () => {
      let f = await put(at(false, false));
      const before = JSON.stringify(await saved()), chimes = f.chimes, waiting = f.cards[1].disabled;
      // (the animations the tap starts, read in the frame at the next frame)
      await F(() => { window.__cue = null; document.getElementById('then').addEventListener('click', () => requestAnimationFrame(() => { window.__cue = document.getAnimations().map(a => ({ on: a.effect.target.id, name: a.animationName || a.transitionProperty, end: a.effect.getComputedTiming().endTime })); }), { once: true }); });
      await ftTap(p, k, '#then');
      let cue = null;
      await eventually(async () => !!(cue = await F(() => window.__cue)));
      await p.waitForTimeout(800);
      f = await ftFace(p, k);
      ok(waiting === 'true' && JSON.stringify(await saved()) === before && f.chimes === chimes && f.said === 'First, Math' && !f.cards[1].done,
        `a tap on the waiting Then, which is aria-disabled (${waiting}): nothing saved, no Undo step, no chime, and screen readers hear “${f.said}”`);
      const names = (cue || []).map(a => `${a.on} ${a.name}`).sort().join(', ');
      ok(names === 'first cue, slot-then shake' && cue.every(a => a.end <= 700) && f.anims === 0, `Then shakes and First’s ring lights, both over within 0.7 s (${JSON.stringify(cue)}; ${f.anims} left after 0.8 s)`);
      await ftTap(p, k, '#first');
      await eventually(async () => (f = await ftFace(p, k)).cards[0].done);
      ok(f.cards[1].disabled === null, `once First is done, Then isn’t aria-disabled (${f.cards[1].disabled})`);
    });

    // ---- 3. A second tap on a done First takes its check back.
    await part('a second tap', async () => {
      await put(at(true, false));
      await ftTap(p, k, '#first');
      let s = null, f = null;
      ok(await eventually(async () => { s = await saved(); f = await ftFace(p, k); return !!s && s.firstDone === false && s.thenDone === false && !f.cards[0].done && f.cards[0].now; }),
        `a second tap on a done First takes its check back, saved, and First is current (${JSON.stringify(s && [s.firstDone, s.thenDone])})`);
    });

    // ---- 4. A double touch counts once, on each card. (Both taps from the frame, so the gap is its own.)
    await part('double touches', async () => {
      await put(at(false, false));
      await F(() => new Promise(r => { const c = document.getElementById('first'); c.click(); setTimeout(() => { c.click(); r(); }, 100); }));
      await p.waitForTimeout(500);
      let s = await saved();
      ok(s.firstDone === true && s.undo.length === 1, `two taps on First 100 ms apart: one change (${JSON.stringify([s.firstDone, s.undo.length])})`);
      await put(at(false, false));
      await F(() => new Promise(r => { document.getElementById('first').click(); setTimeout(() => { document.getElementById('then').click(); r(); }, 200); }));
      await p.waitForTimeout(500);
      s = await saved();
      const f = await ftFace(p, k);
      ok(s.firstDone === true && s.thenDone === true && s.undo.length === 2 && !!f.allDone, `a tap on First, then one on Then 200 ms later: both count, All done (${JSON.stringify([s.firstDone, s.thenDone, s.undo.length])})`);
    });

    // ---- 5. A held key counts once.
    await part('a held key', async () => {
      await put(at(false, false));
      await F(() => document.getElementById('first').focus());
      await holdEnter();
      const s = await saved();
      ok(s.firstDone === true && s.undo.length === 1, `Enter held on First for about 1 s marks it once, with one Undo step (${JSON.stringify([s.firstDone, s.undo.length])})`);
    });

    // ---- 6. A long hold counts once, on the lift, and a window in front doesn't stop a tap.
    await part('a long hold, and a window in front', async () => {
      await put(at(false, false));
      const m = await middle('#first');
      await p.mouse.move(m.x, m.y); await p.mouse.down(); await p.waitForTimeout(800);
      const during = await saved();
      await p.mouse.up(); await p.waitForTimeout(400);
      const after = await saved();
      ok(during.firstDone === false && after.firstDone === true && after.undo.length === 1, `a 0.8 s hold on First marks it once, after the lift (${JSON.stringify([during.firstDone, after.firstDone, after.undo.length])})`);
      await put(at(false, false));
      const other = await addWin(p, 'notes');
      await p.evaluate(([k, o]) => { const B = window.__board21, r = B.state.insts.get(k).rect; B.setRect(o, { x: r.x + r.w / 2 + 20, y: r.y, w: r.w / 2, h: r.h }); B.focusWin(o); }, [k, other]);
      await p.waitForTimeout(500);
      const front = await p.evaluate(([k, o]) => window.__board21.state.insts.get(o).z > window.__board21.state.insts.get(k).z, [k, other]);
      await ftTap(p, k, '#first');
      await p.waitForTimeout(400);
      const s = await saved();
      ok(front && s.firstDone === true, `a tap on First while another window covers Then still counts (${JSON.stringify({ front, firstDone: s.firstDone })})`);
      await p.evaluate(o => window.__board21.closeWin(o, { quiet: true }), other);
      await p.evaluate(k => window.__board21.focusWin(k), k); await p.waitForTimeout(300);
    });

    // ---- 7. Each pencil opens the picker for its card, and a pick changes that card.
    await part('the pencils', async () => {
      await put(at(true, true));
      const titles = [];
      for (const which of ['first', 'then']) {
        await ftTap(p, k, `.pen[data-pen="${which}"]`);
        let t = '';
        await eventually(async () => !!(t = await picker()));
        titles.push(t);
        if (which === 'first') { await F(() => document.getElementById('picker-close').click()); await p.waitForTimeout(300); }
      }
      let s = await saved();
      ok(titles.join(' | ') === 'Choose a First card | Choose a Then card' && s.firstDone && s.thenDone, `each pencil opens the picker for its card and marks nothing (${titles.join(' | ')})`);
      const EN = wordsOf('first-then-board', 'en'), tile = name => p.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('.aac-tile-btn', { hasText: name }).first().click();
      await tile(EN.t('card.bubbles'));
      ok(await eventually(async () => { s = await saved(); return s.then.id === 'bubbles' && s.thenDone === false && s.firstDone === true && !await picker(); }), `a pick on Then changes Then and takes its check off (${JSON.stringify(s && [s.then.id, s.firstDone, s.thenDone])})`);
      await ftTap(p, k, '.pen[data-pen="first"]');
      await eventually(async () => !!await picker());
      await p.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('.filter-tab-btn', { hasText: /^All$/ }).click();   // (it opens on Recent)
      await tile(EN.t('card.juice'));
      ok(await eventually(async () => { s = await saved(); return s.first.id === 'juice' && s.firstDone === false && s.thenDone === false; }), `a pick on First takes both checks off (${JSON.stringify(s && [s.first.id, s.firstDone, s.thenDone])})`);
    });

    // ---- 8. Show pencils off hides both; Change cards… still opens the picker on First.
    await part('Show pencils', async () => {
      await put(at(true, false));
      await choose('pencils');
      let f = null;
      ok(await eventually(async () => (f = await ftFace(p, k)).cards.every(c => !c.pen)), 'Show pencils off: no pencil on either card');
      await choose('change');
      let t = '';
      ok(await eventually(async () => (t = await picker()) === 'Choose a First card'), `Change cards… opens the picker on First (${t})`);
      await F(() => document.getElementById('picker-close').click()); await p.waitForTimeout(300);
      await choose('pencils');
      ok(await eventually(async () => (f = await ftFace(p, k)).cards.every(c => !!c.pen)), 'Show pencils on: both pencils again');
    });

    // ---- 9. At All done, a tap on First asks first.
    await part('Start over asks first', async () => {
      const allDone = () => put(at(true, true, { undo: STEPS }));
      let f = await allDone();
      const before = JSON.stringify(await saved()), chimes = f.chimes;
      await ftTap(p, k, '#first');
      f = await asking();
      const a = f.ask;
      ok(!!a && a.role === 'alertdialog' && a.modal === 'true' && a.name === 'Start over?' && !!a.start && a.start.text === 'Start over' && !!a.cancel && a.cancel.text === 'Cancel' && f.focus === 'ask-cancel' && f.inert,
        `at All done, a tap on First asks “${a && a.name}” with ${a && a.cancel && a.cancel.text} and ${a && a.start && a.start.text}, focus on Cancel, and the face behind can’t be reached (${JSON.stringify(a && { role: a.role, modal: a.modal, focus: f.focus, inert: f.inert })})`);
      ok(JSON.stringify(await saved()) === before && f.chimes === chimes && await title() === 'All done' && f.anims === 0, `opening it saves nothing, adds no Undo step, plays nothing, moves nothing, and the title bar still says “${await title()}” (${f.anims} animations)`);
      await p.waitForTimeout(400);   // (nothing in it takes a tap for 350 ms)
      await ftTap(p, k, '#ask-cancel');
      f = await asking(false);
      ok(!f.ask && !!f.allDone && f.focus === 'first' && JSON.stringify(await saved()) === before, `Cancel closes it: still All done, nothing saved, and focus on the First card (${f.focus})`);
      await p.waitForTimeout(400);
      await ftTap(p, k, '#first'); await asking(); await p.waitForTimeout(400);
      await p.keyboard.press('Escape');
      f = await asking(false);
      ok(!f.ask && !!f.allDone && f.focus === 'first' && JSON.stringify(await saved()) === before, `Escape does the same (${f.focus})`);
      // A tap on the box, away from its buttons, leaves it open with the focus on Cancel, so Enter still answers it.
      await p.waitForTimeout(400);
      await ftTap(p, k, '#first'); await asking(); await p.waitForTimeout(400);
      await ftTap(p, k, '#ask-line'); await p.waitForTimeout(300);
      const onBox = await ftFace(p, k);
      await p.keyboard.press('Enter');
      f = await asking(false);
      ok(!!onBox.ask && onBox.focus === 'ask-cancel' && !f.ask && !!f.allDone && f.focus === 'first' && JSON.stringify(await saved()) === before,
        `a tap on the box, away from its buttons, leaves it open with the focus on Cancel, and Enter then cancels (${JSON.stringify({ open: !!onBox.ask, focus: onBox.focus, then: f.focus })})`);
      // Reduce motion, and a tap where All done's pill covers First.
      await p.emulateMedia({ reducedMotion: 'reduce' });
      await allDone();
      await ftTap(p, k, '#first');
      f = await asking();
      ok(!!f.ask && f.anims === 0, `with Reduce motion it opens with nothing moving (${f.anims} animations)`);
      await p.keyboard.press('Escape'); await asking(false);
      await p.emulateMedia({ reducedMotion: 'no-preference' });
      await allDone();
      const overPill = await ftTap(p, k, '#first', '.alldone');
      f = await asking();
      ok(overPill && !!f.ask, 'a tap on the part of First that All done’s pill covers asks too');
      // A tap on the dim over Then closes it, and Then keeps its check.
      await p.waitForTimeout(400);
      await ftTap(p, k, '#then .band');
      f = await asking(false);
      ok(!f.ask && f.cards[1].done && JSON.stringify(await saved()) === before, 'a tap on the dim over Then closes it, and Then keeps its check');
      // Start over: both checks off, one Undo step, no chime, and the First card takes the focus.
      await p.waitForTimeout(400);
      await ftTap(p, k, '#first'); await asking(); await p.waitForTimeout(400);
      await ftTap(p, k, '#ask-start');
      let s = null;
      await eventually(async () => { s = await saved(); return s.firstDone === false && s.thenDone === false; });
      await p.waitForTimeout(400);
      f = await ftFace(p, k);
      ok(!f.ask && s.firstDone === false && s.thenDone === false && s.undo.length === STEPS.length + 1 && await title() === 'First: Math' && f.chimes === chimes && f.focus === 'first' && f.cards[0].label === 'First, Math' && f.cards[0].now && f.said === '',
        `Start over: both checks off with one Undo step, the title bar “${await title()}”, no chime, focus on the First card, “${f.cards[0] && f.cards[0].label}”, and nothing more said (${JSON.stringify({ undo: s.undo.length, chimes: f.chimes - chimes, focus: f.focus, said: f.said })})`);
      await choose('undo');
      ok(await eventually(async () => !!(f = await ftFace(p, k)).allDone), 'Undo brings All done back');
      // A double touch never starts over: a tap on Start over 100 ms after it opens does nothing. 500 ms after, it does.
      await allDone();
      await F(() => new Promise(r => { document.getElementById('first').click(); setTimeout(() => { const b = document.getElementById('ask-start'); if (b) b.click(); r(); }, 100); }));
      f = await ftFace(p, k);
      ok(!!f.ask && JSON.stringify(await saved()) === before, 'a tap on Start over 100 ms after it opens does nothing, and the question stays');
      await p.waitForTimeout(500);
      await ftTap(p, k, '#ask-start');
      ok(await eventually(async () => { s = await saved(); return s.firstDone === false && s.thenDone === false; }), 'a real tap on Start over 500 ms after it opens starts over');
      // The keyboard: Enter on First asks, Tab and Shift+Tab stay on its two buttons, and a held Enter asks once.
      await allDone();
      await F(() => document.getElementById('first').focus());
      await p.keyboard.press('Enter');
      const tabs = [(await asking()).focus];
      for (const key of ['Tab', 'Tab', 'Shift+Tab', 'Shift+Tab']) { await p.keyboard.press(key); tabs.push((await ftFace(p, k)).focus); }
      ok(tabs.join(' › ') === 'ask-cancel › ask-start › ask-cancel › ask-start › ask-cancel', `Enter on the First card asks, and Tab and Shift+Tab stay on its two buttons (${tabs.join(' › ')})`);
      await p.keyboard.press('Escape'); await asking(false); await p.waitForTimeout(400);
      await F(() => document.getElementById('first').focus());
      await holdEnter();
      f = await ftFace(p, k);
      ok(!!f.ask && JSON.stringify(await saved()) === before, 'Enter held on First asks once, and its repeats neither close it nor start over');
      await p.keyboard.press('Escape'); await asking(false);
      // From the menu: Sound leaves it open, and so does the same content from another tab. Undo closes it.
      await p.waitForTimeout(400);
      await ftTap(p, k, '#first'); await asking();
      await choose('sound'); const t2 = !!(await ftFace(p, k)).ask;
      await ftPut(p, k, await saved()); await p.waitForTimeout(400); const t3 = !!(await ftFace(p, k)).ask;
      ok(t2 && t3, `Sound from the menu, and the same content from another tab, leave it open (${[t2, t3].join(', ')})`);
      await choose('undo');
      ok(await eventually(async () => { f = await ftFace(p, k); return !f.ask && !f.allDone && f.cards[0].done; }), 'Undo from the menu closes it, and takes back the last change');
      await post('sound');
      // The menu's Start over asks nothing, nor does a tap on Then at All done, which takes only Then's check.
      await allDone();
      await choose('startOver');
      ok(await eventually(async () => { s = await saved(); f = await ftFace(p, k); return s.firstDone === false && s.thenDone === false && !f.ask; }), 'the menu’s Start over takes both checks off with no question');
      await allDone();
      await ftTap(p, k, '#then');
      ok(await eventually(async () => { s = await saved(); f = await ftFace(p, k); return s.firstDone === true && s.thenDone === false && !f.ask; }), 'a tap on Then at All done takes its check off with no question');
      // A second tab: All done, no question. Its Start over closes this tab's question, and the focus stays on the board.
      await allDone();
      await ftTap(p, k, '#first'); await asking();
      const p2 = await ctx.newPage(); p2.on('pageerror', e => errors.push('second tab: ' + e.message));
      await p2.goto(BASE); await boardUp(p2);
      let f2 = null;
      await eventually(async () => !!(f2 = await ftFace(p2, k)).allDone);
      ok(!!f2.allDone && !f2.ask, 'a second tab shows All done, and no question');
      await p.mouse.click(1100, 600); await p.waitForTimeout(300);   // (the board, away from the window)
      const outside = await p.evaluate(() => document.activeElement.tagName);
      await p2.click(`.win[data-ikey="${k}"] .win-label`); await p2.waitForSelector('#menu.open'); await p2.click('#menu [data-id="startOver"]');
      f = await asking(false);
      const focus = await p.evaluate(k => document.activeElement === document.querySelector(`.win[data-ikey="${k}"] iframe`), k);
      ok(outside !== 'IFRAME' && !f.ask && !f.allDone && !focus, `the second tab’s Start over closes this tab’s question, and the focus stays on the board (${outside}, ${focus ? 'moved into the window' : 'stayed'})`);
      await p2.close();
    });

    // ---- 10. The question's room: every word whole and inside, big buttons, clear of the board's corners.
    await part('the question’s room', async () => {
      const looks = [], bad = [], low = [];
      let asked = 0;
      // (look: record side by side or stacked, where a rule sets it)
      const ask = async (where, lang, look = true) => {
        await put(at(true, true));
        await ftTap(p, k, '#first');
        const f = await asking(), a = f.ask, W = wordsOf('first-then-board', lang);
        if (!a || !a.start || !a.cancel) { bad.push(`${where}: no question`); return f; }
        asked++;
        const s = a.start.rect, c = a.cancel.rect, gap = Math.max(s.l - c.r, c.l - s.r, s.t - c.b, c.t - s.b);
        const side = Math.abs(s.t - c.t) < 1 && c.r <= s.l, stacked = s.b <= c.t && a.tab.join() === 'ask-cancel,ask-start';
        if (look) looks.push(`${where}: ${side ? 'side by side' : stacked ? 'stacked, Start over on top' : 'neither'}`);
        if (a.line.text !== W.t('ask.startOver') || a.start.text !== W.t('startOver') || a.cancel.text !== W.t('b21.cancel')) bad.push(`${where}: words ${a.line.text} | ${a.cancel.text} | ${a.start.text}`);
        for (const [what, x] of [['the line', a.line], ['Start over', a.start], ['Cancel', a.cancel]]) {
          if (!x.whole || x.lines !== 1) bad.push(`${where}: ${what} not whole on one line (${JSON.stringify({ whole: x.whole, lines: x.lines, rect: x.rect })})`);
          if (x.rect.l < -0.5 || x.rect.t < -0.5 || x.rect.r > f.W + 0.5 || x.rect.b > f.H + 0.5) bad.push(`${where}: ${what} outside the window`);
        }
        for (const [what, r] of [['Start over', s], ['Cancel', c]]) if (r.w < 48 - 0.5 || r.h < 48 - 0.5) bad.push(`${where}: ${what} ${r.w.toFixed(0)} × ${r.h.toFixed(0)}`);
        if (gap < 4 - 0.05) bad.push(`${where}: the buttons ${gap.toFixed(1)} px apart`);
        const under = await p.evaluate(([k, b]) => {
          const f = document.querySelector(`.win[data-ikey="${k}"] iframe`), r = f.getBoundingClientRect(), z = r.width / f.clientWidth, x = r.left + b.l * z, y = r.top + b.t * z, w = b.w * z, h = b.h * z;
          return [...document.querySelectorAll('.picker-btn, .corner-clock, .lock-pad')].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden')
            .filter(e => { const m = e.getBoundingClientRect(); return Math.min(m.right, x + w) - Math.max(m.left, x) > 0.5 && Math.min(m.bottom, y + h) - Math.max(m.top, y) > 0.5; }).map(e => e.className);
        }, [k, a.box]);
        if (under.length) bad.push(`${where}: under ${under.join(', ')}`);
        return f;
      };
      const close = async () => { await p.keyboard.press('Escape'); await asking(false); };
      for (const theme of ['light', 'dark']) {
        await setTheme(p, theme);
        const f = await ask(`540 × 360, ${theme}`, 'en', theme === 'light'), a = f.ask;
        if (a && a.start && a.cancel) for (const [what, x, bg] of [['the line', a.line, a.box.bg], ['Start over', a.start, a.start.bg], ['Cancel', a.cancel, a.cancel.bg]]) { const r = contrast(x.color, bg); if (r < 4.5) low.push(`${theme}: ${what} ${r.toFixed(2)}:1`); }
        await close();
      }
      await setTheme(p, 'light');
      await ftSize(p, k, 280, 200); await ask('280 × 200, English', 'en'); await close();
      await setLanguage(p, k, 'es'); await ftSize(p, k, 280, 200); await ask('280 × 200, Español', 'es'); await close();
      await setLanguage(p, k, 'en');
      await setCornerClock(p, 'on'); await ftSize(p, k, 'fill'); await ask('filling the board', 'en', false); await close();
      await ftSize(p, k, 540, 360);
      ok(looks.join('; ') === '540 × 360, light: side by side; 280 × 200, English: side by side; 280 × 200, Español: stacked, Start over on top',
        `side by side in English, stacked in Español at 280 × 200 with Start over on top and Cancel first for Tab (${looks.join('; ')})`);
      ok(asked === 5 && !bad.length, `at 540 × 360, 280 × 200 in English and Español, and filling the board with the clock on: the line and both labels whole on one line and inside the window, both buttons 48 × 48 or more and 4 px apart, and nothing under ▦ or the clock (${bad.join('; ') || 'all'})`);
      ok(!low.length, `the line and both labels reach 4.5:1, light and dark (${low.join('; ') || 'all'})`);
    });

    // ---- 11. Clear each day: an earlier day's checks show as none, Undo starts empty, and the first change saves today.
    await part('Clear each day', async () => {
      let f = await put(at(true, true, { day: ftDay(-1), undo: STEPS }), false, false);
      const m = await ftMenuOf(p, k);
      ok(f.cards.every(c => !c.done) && f.cards[0].now && /^Undo \(off\) \| Change cards… \| Start over \(off\) \|/.test(m) && await title() === 'First: Math',
        `yesterday’s content, both checked, with 2 Undo steps: no checks show, First is current, Undo and Start over are greyed, and the title bar says “${await title()}” (${m.split(' | ').slice(0, 3).join(' | ')})`);
      const was = JSON.stringify(await saved());
      await post('startOver'); await p.waitForTimeout(400);
      ok(JSON.stringify(await saved()) === was, 'the menu’s Start over, sent anyway, changes nothing and saves nothing');
      await choose('daily');
      ok(await eventually(async () => !!(f = await ftFace(p, k)).allDone), 'Clear each day off: the same content shows All done again');
      await choose('daily');
      await eventually(async () => { f = await ftFace(p, k); return !f.allDone && !f.anims; });
      await p.waitForTimeout(400);
      await ftTap(p, k, '#first');
      let s = null;
      ok(await eventually(async () => { s = await saved(); return s.day === ftDay() && s.firstDone === true; }) && s.thenDone === false && s.undo.length === 1 && JSON.stringify(s.undo[0]) === '["math","snack",false,false]',
        `Clear each day on, a tap on First saves today, First done, and one Undo step with both checks off (${JSON.stringify(s && { day: s.day, firstDone: s.firstDone, thenDone: s.thenDone, undo: s.undo })})`);
      const old = at(true, true); delete old.day;
      f = await put(old);
      ok(!!f.allDone, 'content with no day shows its checks');
    });

    // ---- 12. A board left open overnight clears on its own, and saves nothing.
    await part('overnight', async () => {
      await put(at(true, true));
      const was = JSON.stringify(await saved());
      await F(() => { const D = window.__RealDate = Date, ahead = 864e5; window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + ahead); } static now() { return D.now() + ahead; } }; document.dispatchEvent(new Event('visibilitychange')); });
      let f = null;
      const cleared = await eventually(async () => (f = await ftFace(p, k)).cards.every(c => !c.done), 3000);
      await p.waitForTimeout(300);
      ok(cleared && JSON.stringify(await saved()) === was, 'the next day, when the board shows again, no checks show, and nothing is saved');
      await F(() => { window.Date = window.__RealDate; document.dispatchEvent(new Event('visibilitychange')); });
    });

    // ---- 13. Then checked alone (release 1 allowed it) waits for First.
    await part('Then checked alone', async () => {
      const f = await put(at(false, true), false, false);
      ok(!f.cards[1].done && f.cards[1].disabled === 'true' && f.cards[0].now, 'Then checked and First not: Then waits, with no check');
      await ftTap(p, k, '#first');
      let s = null;
      ok(await eventually(async () => { s = await saved(); return s.firstDone === true && s.thenDone === false; }), `the next tap on First saves Then’s check off (${JSON.stringify(s && [s.firstDone, s.thenDone])})`);
    });

    // ---- 14. A hand resting on the board: a tap still counts when the finger lifts. (The browser sends no click while
    // another finger is down.) Real touches, through Chromium's own input: touchEnd lists the fingers that lift.
    await part('a hand resting on the board', async () => {
      const cdp = await ctx.newCDPSession(p);
      const T = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
      const rest = { x: 1250, y: 650, id: 7 };   // (the empty board, beside the window)
      const touch = async (sel, hand = true) => {
        const m = await middle(sel), pt = { x: Math.round(m.x), y: Math.round(m.y), id: 8 };
        if (hand) { await T('touchStart', [rest]); await p.waitForTimeout(150); }
        await T('touchStart', hand ? [rest, pt] : [pt]); await p.waitForTimeout(80);
        await T('touchEnd', [pt]); await p.waitForTimeout(150);
        if (hand) await T('touchEnd', []);
        await p.waitForTimeout(450);
      };
      await put(at(false, false));
      await touch('#first');
      let s = await saved(), f = await ftFace(p, k);
      ok(s.firstDone === true && s.undo.length === 1 && f.cards[0].done, `a tap on First while a hand rests on the board marks it once (${JSON.stringify([s.firstDone, s.undo.length])})`);
      f = await put(at(false, false));
      const was = JSON.stringify(await saved());
      await touch('#then');
      f = await ftFace(p, k);
      ok(f.said === 'First, Math' && JSON.stringify(await saved()) === was, `a tap on the waiting Then while a hand rests on the board points to First, and changes nothing (“${f.said}”)`);
      await put(at(true, true));
      await touch('#first'); f = await asking();
      await p.waitForTimeout(400);
      await touch('#ask-start');
      s = await saved(); f = await ftFace(p, k);
      ok(!!f.cards[0] && !f.ask && s.firstDone === false && s.thenDone === false && s.undo.length === 1 && f.focus === 'first',
        `at All done with a hand resting on the board, a tap on First asks, and a tap on Start over starts over, with the focus on the First card (${JSON.stringify({ ask: !!f.ask, done: [s.firstDone, s.thenDone], undo: s.undo.length, focus: f.focus })})`);
      // With no hand: the question closes under the finger, and the card under Start over (THEN) doesn't take the tap.
      await put(at(true, true));
      await touch('#first', false); await asking(); await p.waitForTimeout(400);
      await touch('#ask-start', false);
      s = await saved(); f = await ftFace(p, k);
      ok(!f.ask && f.focus === 'first' && s.firstDone === false && s.thenDone === false && s.undo.length === 1,
        `a touch on Start over starts over once, nothing under it takes the tap, and the focus is on the First card (${JSON.stringify({ ask: !!f.ask, focus: f.focus, saved: [s.firstDone, s.thenDone, s.undo.length] })})`);
      await cdp.detach();
    });
    ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await ctx.close();
  }],
  ['First/Then: the picture cards it shares with the Task Timer', async (browser) => {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const p = await ctx.newPage(); const errors = []; p.on('pageerror', e => errors.push(e.message));
    await p.goto(BASE); await boardUp(p); await freeBoard(p);
    const k = await addWin(p, 'first-then-board');
    const f = p.frameLocator(`.win[data-ikey="${k}"] iframe`), saved = () => p.evaluate(k => window.__board21.state.data.get(k) || null, k);
    const connected = () => eventually(() => p.evaluate(k => { const w = window.__board21.state.wins.get(k); return !!(w && w.connected); }, k));
    ok(await connected(), '(the First/Then opens)');
    // 1. The picker: the new cards in their groups, the three new pictures, and the three new names. The Task Timer's own
    // activities stay out.
    await f.locator('.pen[data-pen="first"]').click(); await f.locator('#picker-modal.active').waitFor();
    const tab = async name => {
      await f.locator('.filter-tab-btn', { hasText: name }).first().click();
      return f.locator('html').evaluate(() => [...document.querySelectorAll('.aac-tile-btn:not(.mine-new)')].map(t => t.querySelector('.aac-tile-icon').textContent + ' ' + t.querySelector('.aac-tile-label').textContent));
    };
    const groups = { Academic: ['🏀 PE', '📚 Library', '📖 Reading', '🎨 Art', '🧑‍🤝‍🧑 Circle time'], Sensory: ['🧘 Break', '🛋️ Calm corner', '🔅 Dim lights'], Routine: ['🩺 Nurse', '🏠 Go home'],
      Snack: ['🍽️ Lunch', '🥪 Lunch box'], Reward: ['🏃 Recess', '🎁 Surprise'], Social: ['👫 Partner work'], Seasonal: ['🥾 Rain boots'] };
    const missing = [];
    for (const [g, want] of Object.entries(groups)) { const got = await tab(g); for (const w of want) if (!got.includes(w)) missing.push(`${g}: ${w}`); }
    const all = await tab('All');
    const gone = ['Reading book', 'Art & coloring', 'Quiet corner', 'Social studies', 'Read aloud', 'Small group', 'Center', 'Morning meeting'].filter(n => all.some(t => t.endsWith(' ' + n)));
    const shown = pictureCards().filter(c => !c.only || c.only.includes('first-then-board')).length;
    ok(!missing.length && !gone.length && all.length === shown, `the picker shows the 9 new cards in their groups, the new pictures and names, and none of the Task Timer’s own (${all.length} of ${shown} cards; missing ${missing.join(', ') || 'none'}; left ${gone.join(', ') || 'none'})`);
    // No Warm cocoa, Sand castle, or Swim time in All, a search, or Seasonal.
    const found = [];
    for (const q of ['cocoa', 'castle', 'swim']) { await f.locator('#search-input').fill(q); found.push(...await f.locator('.aac-tile-label').allTextContents()); }
    await f.locator('#search-input').fill('');
    const seasonal = await tab('Seasonal'), three = all.concat(seasonal).map(t => t.replace(/^\S+ /, '')).concat(found).filter(n => ['Warm cocoa', 'Sand castle', 'Swim time'].includes(n));
    ok(seasonal.length > 0 && !three.length, `no Warm cocoa, Sand castle, or Swim time in All, a search, or Seasonal (${three.join(', ') || seasonal.join(', ')})`);
    await f.locator('#picker-close').click();
    // 2. An older release's cards: shown by their key, with today's name and picture. A change saves the new English name.
    await p.evaluate(([k, d]) => { const B = window.__board21; B.state.wins.get(k).post('data', { data: d, reason: 'remote' }); }, [k, { first: { id: 'quiet-corner', label: 'Quiet corner', icon: '🛋️', category: 'Sensory' }, then: { id: 'circle-time', label: 'Circle time', icon: '⭕', category: 'Academic' }, firstDone: false, thenDone: false, undo: [] }]);
    const card = slot => f.locator('html').evaluate((html, slot) => { const c = document.getElementById(slot); return c.querySelector('.glyph .e').textContent + ' ' + c.querySelector('.name').textContent; }, slot);
    ok(await eventually(async () => await card('first') === '🛋️ Calm corner' && await card('then') === '🧑‍🤝‍🧑 Circle time'), `an older release’s cards show today’s name and picture (${await card('first')}, ${await card('then')})`);
    await f.locator('#first').click();
    ok(await eventually(async () => { const s = await saved(); return !!s && s.firstDone && s.first.label === 'Calm corner' && s.first.id === 'quiet-corner'; }), `marked done, it saves its key with the new English name (${JSON.stringify((await saved() || {}).first)})`);
    // A card that's gone: Classwork on First, and Free choice on Then.
    await p.evaluate(([k, d]) => window.__board21.state.wins.get(k).post('data', { data: d, reason: 'remote' }), [k, { first: { id: 'hot-cocoa', label: 'Warm cocoa', icon: '☕', category: 'Seasonal' }, then: { id: 'swimming', label: 'Swim time', icon: '🏊', category: 'Seasonal' }, firstDone: false, thenDone: false, undo: [] }]);
    ok(await eventually(async () => await card('first') === '📝 Classwork' && await card('then') === '🧩 Free choice'), `Warm cocoa on First shows Classwork, and Swim time on Then shows Free choice (${await card('first')}, ${await card('then')})`);
    // 3. The same key, the same picture and words, in First/Then and in the Task Timer.
    const tt = await addWin(p, 'task-timer');
    ok(await setLanguage(p, k, 'uk') && await setLanguage(p, tt, 'uk'), 'both in Українська from their menus');
    await p.evaluate(([k, d]) => window.__board21.state.wins.get(k).post('data', { data: d, reason: 'remote' }), [k, { first: { id: 'clean-up', label: 'Clean up', icon: '🧹', category: 'Routine' }, then: { id: 'free-play' }, firstDone: false, thenDone: false, undo: [] }]);
    await p.evaluate(([k, d]) => window.__board21.state.wins.get(k).post('data', { data: d, reason: 'remote' }), [tt, { totalMode: 'sum', totalMinutes: 60, tasks: [{ card: 'clean-up', emoji: '🧹', name: '🧹 Clean up', minutes: 5, color: '#4f8ef7' }], activeIndex: 0, secondsLeft: 300, running: false, endsAt: null, alarm: false }]);
    const inTT = () => p.frameLocator(`.win[data-ikey="${tt}"] iframe`).locator('html').evaluate(() => { const t = document.querySelector('#names .name-tile .name'); return state.tasks[0] && t ? state.tasks[0].emoji + ' ' + t.textContent.trim() : ''; });
    const UK = wordsOf('first-then-board', 'uk');
    ok(await eventually(async () => await card('first') === '🧹 ' + UK.t('card.cleanUp') && await inTT() === await card('first')), `Clean up: “${await card('first')}” in First/Then, “${await inTT()}” in the Task Timer`);
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['First/Then: the picker changes both cards in two taps, Recent cards come first, and pairs in the menu', async (browser) => {
    const errors = [];
    const part = async (name, fn) => { try { await fn(); } catch (err) { ok(false, `${name}: crashed: ${(err && err.stack) || err}`); } };
    // The Chromebook board (zoom about 0.57), a 540 × 360 window, English, light.
    const { ctx, p, k } = await ftBoard(browser, errors);
    const CARDS = pictureCards(), EN = wordsOf('first-then-board', 'en'), nameOf = (key, W = EN) => W.t(CARDS.find(c => c.key === key).word);
    const saved = (pg = p, ik = k) => pg.evaluate(k => window.__board21.state.data.get(k) || null, ik);
    // (a menu that stays open after a pick closes with Escape)
    const choose = async id => { await p.click(`.win[data-ikey="${k}"] .win-label`); await p.waitForSelector('#menu.open'); await p.click(`#menu [data-id="${id}"]`); await p.waitForTimeout(400); if (await p.locator('#menu.open').count()) await p.keyboard.press('Escape'); };
    const post = id => p.evaluate(([k, id]) => window.__board21.state.wins.get(k).post('menu', { id }), [k, id]);
    const menu = () => ftMenuOf(p, k);
    // The window menu open on pg: its pair rows, and what's wrong: a scroll, a part off the screen, or a row cut.
    const menuFits = async (pg, ik) => {
      await pg.click(`.win[data-ikey="${ik}"] .win-label`); await pg.waitForSelector('#menu.open'); await pg.waitForTimeout(300);
      const r = await pg.evaluate(() => {
        const m = document.getElementById('menu'), b = m.getBoundingClientRect(), bad = [];
        if (m.scrollHeight > m.clientHeight + 1 || m.scrollWidth > m.clientWidth + 1) bad.push('scrolls');
        if (b.left < -0.5 || b.top < -0.5 || b.right > innerWidth + 0.5 || b.bottom > innerHeight + 0.5) bad.push('off the screen');
        for (const e of m.querySelectorAll('.menu-item, .menu-heading')) {
          const l = e.querySelector('.label') || e, q = l.getBoundingClientRect();
          if (q.width && (l.scrollWidth > l.clientWidth + 1 || q.left < b.left - 0.5 || q.right > b.right + 0.5 || q.top < b.top - 0.5 || q.bottom > b.bottom + 0.5)) bad.push('cut: ' + l.textContent);
        }
        return { rows: m.querySelectorAll('[data-id^="pair:"]').length, cols: m.classList.contains('cols'), bad };
      });
      await pg.keyboard.press('Escape');
      return r;
    };
    // Ten pairs of a window's own, the last a long one.
    const TEN = [['classwork', 'free-play'], ['clean-up', 'playground'], ['math', 'snack'], ['math', 'lunch-time'], ['math', 'pe'], ['reading', 'recess'], ['writing', 'art'], ['science', 'music'], ['desk', 'snack'], ['trains', 'playground']];
    // The picker as it shows: open or not, its two slots (▸ on the one a pick fills, its word, and its card's name), its
    // tabs ([ ] on the one shown), and its cards in order.
    const picker = (pg = p, ik = k) => pg.frameLocator(`.win[data-ikey="${ik}"] iframe`).locator('html').evaluate(() => {
      const m = document.getElementById('picker-modal'), vis = e => !!e && e.getClientRects().length > 0;
      return { open: m.classList.contains('active'),
        slots: [...m.querySelectorAll('.pick-slot')].filter(vis).map(s => (s.getAttribute('aria-pressed') === 'true' ? '▸' : '') + s.querySelector('.pick-word').innerText + ' ' + s.querySelector('.pick-name').textContent),
        tabs: [...m.querySelectorAll('.filter-tab-btn')].filter(vis).map(t => t.classList.contains('active') ? `[${t.textContent}]` : t.textContent),
        cards: [...m.querySelectorAll('#aac-grid .aac-tile-btn:not(.mine-new) .aac-tile-label')].map(t => t.textContent) };
    });
    // A card picked as a teacher does: from the tab that shows, or from All when it isn't there.
    const pick = async key => {
      const f = p.frameLocator(`.win[data-ikey="${k}"] iframe`), t = f.locator('#aac-grid').getByText(nameOf(key), { exact: true });
      if (!await t.count()) await f.locator('.filter-tab-btn', { hasText: new RegExp('^' + EN.t('cat.all') + '$') }).click();
      await t.first().click();
    };
    const faceIs = (first, then, W = EN) => eventually(() => p.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('html').evaluate((h, w) => ['first', 'then'].map(id => document.querySelector(`#${id} .name`).textContent).join() === w, [first, then].map(x => nameOf(x, W)).join()));
    const pen = async which => { await ftTap(p, k, `.pen[data-pen="${which}"]`); await eventually(async () => (await picker()).open); };
    const done = async () => { await ftTap(p, k, '#picker-close'); await eventually(async () => !(await picker()).open); await p.waitForTimeout(400); };   // (Then's pencil is under Done)
    const has = (s, first, then, firstDone = false, thenDone = false) => !!s && s.first.id === first && s.then.id === then && s.firstDone === firstDone && s.thenDone === thenDone;

    // ---- 1. A new window starts with three pairs, and its cards are the first of them, so the row after Start over is
    // Remove this pair, an action with no check. A tap takes that pair off and the row turns to Save this pair, and a tap
    // on that puts it back where it was. Two taps at once count as one.
    await part('Save this pair and Remove this pair', async () => {
      const NEW = 'Undo (off) | Change cards… | Start over (off) | Remove this pair | — | [Pairs] | Classwork ➔ Free choice | Clean up ➔ Playground / swings | Math ➔ Snack time | — | ✓ Clear each day | ✓ Show pencils | ✓ Sound';
      const OFF = 'Undo (off) | Change cards… | Start over (off) | Save this pair | — | [Pairs] | Clean up ➔ Playground / swings | Math ➔ Snack time | — | ✓ Clear each day | ✓ Show pencils | ✓ Sound';
      const START = '[["classwork","free-play"],["clean-up","playground"],["math","snack"]]';
      const m0 = await menu();
      let m1 = '', m2 = '';
      await choose('remove');
      await eventually(async () => (m1 = await menu()) === OFF);
      await choose('save');
      ok(m0 === NEW && m1 === OFF && await eventually(async () => (m2 = await menu()) === NEW && JSON.stringify(((await saved()) || {}).pairs) === START),
        `a new window has the three starting pairs and Remove this pair after Start over, with no check; a tap takes Classwork ➔ Free choice off and shows Save this pair, and a tap on that puts it back first (${[m0, m1, m2].join(' ‖ ')})`);
      await post('remove'); await post('remove');
      let s1 = null, s2 = null;
      await eventually(async () => (await menu()) === OFF && JSON.stringify((s1 = (await saved()) || {}).pairs) === '[["clean-up","playground"],["math","snack"]]');
      await post('save'); await post('save');
      ok(await eventually(async () => (await menu()) === NEW && JSON.stringify((s2 = (await saved()) || {}).pairs) === START),
        `two taps at once on Remove this pair take the pair off once, and two on Save this pair save it once (${JSON.stringify([s1 && s1.pairs, s2 && s2.pairs])})`);
    });

    // ---- 2. Two taps: First’s pencil shows both cards on top as slots. A pick fills First and moves to Then, and a pick
    // there closes the picker. Then’s pencil takes one pick. A tap on a slot chooses that one.
    await part('two taps', async () => {
      await pen('first');
      const a = await picker();
      await pick('math');
      let b = null, s = null;
      await eventually(async () => { b = await picker(); s = await saved(); return has(s, 'math', 'free-play'); });
      await pick('snack');
      let c = null;
      await eventually(async () => { c = await picker(); s = await saved(); return !c.open && has(s, 'math', 'snack'); });
      ok(a.open && a.slots.join(' | ') === '▸FIRST Classwork | THEN Free choice' && b.open && b.slots.join(' | ') === 'FIRST Math | ▸THEN Free choice' && !c.open && has(s, 'math', 'snack'),
        `First’s pencil shows both cards on top, a pick fills First and moves to Then, and a pick there closes it (${JSON.stringify([a.slots, b.open && b.slots, c.open, s && [s.first.id, s.then.id]])})`);
      await pen('then');
      const d = await picker();
      await pick('recess');
      ok(d.slots.join(' | ') === 'FIRST Math | ▸THEN Snack time' && await eventually(async () => !(await picker()).open && has(await saved(), 'math', 'recess')),
        `Then’s pencil chooses Then, and one pick closes it (${d.slots.join(' | ')}; ${JSON.stringify(((await saved()) || {}).then)})`);
      await pen('first');
      await ftTap(p, k, '#pick-then');
      let e = null;
      await eventually(async () => (e = await picker()).slots.join(' | ') === 'FIRST Math | ▸THEN Recess');
      await pick('lunch-time');
      ok(e.slots.join(' | ') === 'FIRST Math | ▸THEN Recess' && await eventually(async () => !(await picker()).open && has(await saved(), 'math', 'lunch-time')),
        `a tap on the THEN slot chooses Then, and its pick closes the picker (${e.slots.join(' | ')}; ${JSON.stringify(((await saved()) || {}).then)})`);
    });

    // ---- 3. A double touch on a card is one pick. From First's pencil, the second touch leaves Then as it was, though the
    // same card is under the finger. After a pick for Then, it marks nothing on the card under it.
    await part('a double touch', async () => {
      const { ctx: tc, p: tp, k: tk } = await ftBoard(browser, errors, false, true);
      try {
        const touch = async sel => { const at = await ftAt(tp, tk, sel); await tp.touchscreen.tap(at.x, at.y); return at; };
        const twice = async sel => { const at = await touch(sel); await tp.waitForTimeout(100); await tp.touchscreen.tap(at.x, at.y); await tp.waitForTimeout(700); };
        await ftPut(tp, tk, { first: { id: 'classwork' }, then: { id: 'free-play' }, firstDone: false, thenDone: false, undo: [], recent: ['recess', 'lunch-time', 'pe', 'library', 'math'] });
        await tp.waitForTimeout(400);
        await touch('.pen[data-pen="first"]');
        await eventually(async () => (await picker(tp, tk)).tabs[0] === '[Recent]');
        await twice('#aac-grid > [data-key="pe"]');   // (PE, the third card in Recent)
        const a = await picker(tp, tk), s1 = await saved(tp, tk);
        if (a.open) await twice('#aac-grid > [data-key="recess"]');   // (Recess, over the FIRST card once the picker closes)
        const b = await picker(tp, tk), s2 = await saved(tp, tk);
        ok(a.open && a.slots.join(' | ') === 'FIRST PE | ▸THEN Free choice' && has(s1, 'pe', 'free-play') && !b.open && has(s2, 'pe', 'recess'),
          `a double touch on a card picks once: First is PE and the picker waits on Then, and on Then it fills Then and marks nothing (${JSON.stringify([a.open, a.slots, s1 && [s1.first.id, s1.then.id], b.open, s2 && [s2.first.id, s2.then.id, s2.firstDone, s2.thenDone]])})`);
      } finally { await tc.close(); }
    });

    // ---- 4. A pair fills both cards in one tap, checks off, and Undo brings back what it replaced.
    await part('a pair and Undo', async () => {
      await ftPut(p, k, Object.assign({}, await saved(), { pairs: TEN.slice(0, 3) }));
      await eventually(async () => (await menu()).includes('Math ➔ Snack time'));
      await ftTap(p, k, '#first');
      await eventually(async () => has(await saved(), 'math', 'lunch-time', true));
      await choose('pair:2');
      ok(await eventually(async () => has(await saved(), 'clean-up', 'playground')), `Clean up ➔ Playground / swings fills both cards in one tap, both checks off (${JSON.stringify(await saved())})`);
      await choose('undo');
      ok(await eventually(async () => has(await saved(), 'math', 'lunch-time', true)), `Undo brings back what the pair replaced, First’s check too (${JSON.stringify(await saved())})`);
    });

    // ---- 5. Save this pair keeps the cards on the face, last, and the row turns to Remove this pair. Ten is the most: then Save this pair is greyed for cards
    // that aren't one, and pair 10 fills both cards. Ten rows fit the menu, whole, and a long one wraps only at ➔.
    await part('Save this pair', async () => {
      const m0 = await menu();
      await choose('save');
      let m1 = '', s1 = null;
      ok(/Math ➔ Snack time \| — /.test(m0) && await eventually(async () => { m1 = await menu(); s1 = await saved(); return /\| Remove this pair \| — \| \[Pairs\] \|.* Math ➔ Snack time \| Math ➔ Lunch \| — /.test(m1) && JSON.stringify(s1.pairs[3]) === '["math","lunch-time"]'; }),
        `Save this pair keeps Math ➔ Lunch as the fourth pair, and the row turns to Remove this pair (${[m0, m1].join(' ‖ ')})`);
      await pen('then'); await pick('pe');
      await eventually(async () => has(await saved(), 'math', 'pe', true));
      await choose('save');
      await eventually(async () => ((await saved()) || {}).pairs.length === 5);
      await ftPut(p, k, Object.assign({}, await saved(), { pairs: (await saved()).pairs.concat(TEN.slice(5, 9).concat([['unpack', 'lunch']])) }));
      await pen('then'); await pick('library');
      await eventually(async () => has(await saved(), 'math', 'library', true));
      await post('save');
      await p.waitForTimeout(400);
      const m10 = await menu(), s10 = await saved();
      await choose('pair:10');
      ok(m10.startsWith('Undo | Change cards… | Start over | Save this pair (off) | — | [Pairs] |') && m10.split(' ➔ ').length === 11 && s10.pairs.length === 10 &&
        await eventually(async () => has(await saved(), 'unpack', 'lunch')),
        `ten pairs: Save this pair is greyed for Math ➔ Library and saves nothing, and pair 10 fills both cards (${m10}; ${s10.pairs.length} saved; ${JSON.stringify(((await saved()) || {}).first)})`);
      // (ten rows, the last with the two longest names, in English as menu rows are)
      await ftPut(p, k, Object.assign({}, s10, { pairs: TEN }));
      await eventually(async () => (await menu()).includes(`${nameOf('trains')} ➔ ${nameOf('playground')}`));
      await p.click(`.win[data-ikey="${k}"] .win-label`); await p.waitForSelector('#menu.open');
      // (each card's name on one line; menuFits checks that no row is cut)
      const rows = await p.evaluate(() => [...document.querySelectorAll('#menu [data-id^="pair:"]')].map(r => {
        const l = r.querySelector('.label') || r, t = l.firstChild, at = t.data.indexOf(' ➔ ');
        const lines = (from, to) => { const g = document.createRange(); g.setStart(t, from); g.setEnd(t, to); return new Set([...g.getClientRects()].filter(q => q.width > 0.5).map(q => Math.round(q.top))).size; };
        return { t: l.textContent, apart: at < 0 || lines(0, at) > 1 || lines(at + 3, t.data.length) > 1, lines: lines(0, t.data.length) };
      }));
      await p.keyboard.press('Escape');
      const fit = await menuFits(p, k);
      ok(rows.length === 10 && rows.every(r => !r.apart) && rows[9].lines === 2 && fit.rows === 10 && !fit.bad.length,
        `at 1366 × 768, Size 80%, ten pair rows fit the menu with no scroll and nothing cut, and the long one wraps only at ➔ (${rows.map(r => r.t + ` (${r.lines})` + (r.apart ? ' split' : '')).join(' | ')}; ${JSON.stringify(fit)})`);
      await ftPut(p, k, s10);
      await eventually(async () => (await menu()).includes('Math ➔ PE'));
    });

    // ---- 6. The picker opens on Recent, the last 10 cards this window used, newest first.
    await part('Recent keeps 10', async () => {
      await choose('pair:1'); await choose('pair:3');
      await pen('then'); await pick('break');
      const want = ['break', 'math', 'snack', 'classwork', 'free-play', 'library', 'pe', 'clean-up', 'playground', 'lunch-time'];
      await eventually(async () => has(await saved(), 'math', 'break'));
      await pen('first');
      const a = await picker(), s = await saved();
      ok(JSON.stringify(s.recent) === JSON.stringify(want) && a.tabs[0] === '[Recent]' && a.cards.join(' | ') === want.map(x => nameOf(x)).join(' | '),
        `the picker opens on Recent, its first tab: the last 10 cards used, a pair’s and a pick’s, newest first, without Recess (${a.tabs.slice(0, 2).join(', ')}: ${a.cards.join(', ')}; saved ${JSON.stringify(s.recent)})`);
      await done();
    });

    // ---- 7. A window saved by an earlier release: the picker opens on All, the menu shows the three starting pairs, and
    // a change saves Recent and the pairs. With no pairs, the menu has no Pairs heading.
    await part('an earlier release’s window', async () => {
      await ftPut(p, k, { first: { id: 'math', label: 'Math', icon: '🔢', category: 'Academic' }, then: { id: 'playground', label: 'Playground / swings', icon: '🛝', category: 'Reward' }, firstDone: false, thenDone: false, undo: [] });
      await faceIs('math', 'playground');
      const START = '| Save this pair | — | [Pairs] | Classwork ➔ Free choice | Clean up ➔ Playground / swings | Math ➔ Snack time | — |';
      let m = '';
      await eventually(async () => (m = await menu()).includes(START));
      await pen('first');
      const a = await picker();
      await done();
      await pen('then'); await pick('snack');
      let s = null;
      await eventually(async () => has(s = await saved(), 'math', 'snack'));
      ok(m.includes(START) && a.tabs.includes('[All]') && !a.tabs.some(t => /Recent/.test(t)) &&
        JSON.stringify(s.recent) === '["snack"]' && JSON.stringify(s.pairs) === '[["classwork","free-play"],["clean-up","playground"],["math","snack"]]',
        `an earlier release’s window shows the three starting pairs, opens the picker on All, and a change saves Recent and the pairs (${m}; ${a.tabs.slice(0, 2).join(', ')}; ${JSON.stringify(s && { recent: s.recent, pairs: s.pairs })})`);
      await ftPut(p, k, Object.assign({}, s, { pairs: [] }));
      let m0 = '';
      ok(await eventually(async () => /Start over( \(off\))? \| Save this pair \| — \| ✓ Clear each day/.test(m0 = await menu()) && !m0.includes('[Pairs]')), `with no pairs, the menu has Save this pair after Start over and no Pairs heading (${m0})`);
    });

    // ---- 8. The picker’s top at the smallest window, in Русский, and filling the panel's board at Size 200%, in
    // Українська, each with the two longest names: the slots and Done inside the window, they, the tabs, and the search
    // 48 px tall or more, no words under 14 px, and every word whole.
    const longest = lang => CARDS.filter(c => !c.only || c.only.includes('first-then-board')).sort((a, b) => b[lang].length - a[lang].length).slice(0, 2).map(c => c.key);
    const top = (pg, ik) => pg.frameLocator(`.win[data-ikey="${ik}"] iframe`).locator('html').evaluate(() => {
      const R = e => e.getBoundingClientRect(), bad = [];
      const whole = e => { const g = document.createRange(); g.selectNodeContents(e); const r = R(e); return e.scrollWidth <= e.clientWidth + 1 && [...g.getClientRects()].every(q => q.left >= r.left - 0.5 && q.right <= r.right + 0.5); };
      for (const e of document.querySelectorAll('.pick-slot, #picker-close, .filter-tab-btn, .picker-search-wrap')) {
        const r = R(e), what = e.id || e.textContent.trim() || e.className;
        if (r.height < 47.5 || r.width < 47.5) bad.push(`${what} ${r.width.toFixed(0)} × ${r.height.toFixed(0)}`);
        if (e.matches('.pick-slot, #picker-close') && (r.left < -0.5 || r.right > innerWidth + 0.5 || r.top < -0.5 || r.bottom > innerHeight + 0.5)) bad.push(`${what} outside`);
      }
      for (const e of document.querySelectorAll('.pick-word, .pick-name, #picker-close, .filter-tab-btn, #search-input, .aac-tile-label')) {
        const fs = parseFloat(getComputedStyle(e).fontSize);
        if (fs < 13.95) bad.push(`${e.textContent || e.placeholder} at ${fs} px`);
        if (!e.matches('#search-input') && !whole(e)) bad.push('cut: ' + e.textContent);
      }
      return { size: innerWidth + ' × ' + innerHeight, slots: [...document.querySelectorAll('.pick-name')].map(e => e.textContent), first: (document.querySelector('.filter-tab-btn') || {}).textContent, bad };
    });
    await part('the picker’s top at the smallest window', async () => {
      const RU = wordsOf('first-then-board', 'ru'), [a, b] = longest('ru');
      await setLanguage(p, k, 'ru');
      await ftSize(p, k, 280, 200);
      await ftPut(p, k, { first: { id: a }, then: { id: b }, firstDone: false, thenDone: false, undo: [], recent: [a, b, 'math'] });
      await faceIs(a, b, RU);
      await choose('change');   // (the pencils step aside for these names at this size)
      let t = null;
      ok(await eventually(async () => { t = await top(p, k); return t.slots.join() === [nameOf(a, RU), nameOf(b, RU)].join() && !t.bad.length; }) && t.first === RU.t('cat.recent'),
        `Русский at the smallest window: “${t && t.first}” first, the slots and Done inside the picker, they, the tabs, and the search 48 px or more, no words under 14 px, and all whole (${JSON.stringify(t)})`);
      await done();
    });
    await part('the picker’s top filling the panel', async () => {
      const { ctx: pc, p: pp, k: pk } = await ftBoard(browser, errors, true);
      try {
        const [a, b] = longest('uk');
        await setLanguage(pp, pk, 'uk');
        await ftSize(pp, pk, 'fill');
        await ftPut(pp, pk, { first: { id: a }, then: { id: b }, firstDone: false, thenDone: false, undo: [], recent: [a, b] });
        await eventually(async () => has(await saved(pp, pk), a, b));
        await ftTap(pp, pk, '.pen[data-pen="first"]');
        let t = null;
        ok(await eventually(async () => { t = await top(pp, pk); return (await picker(pp, pk)).open && t.slots.length === 2 && !t.bad.length; }), `Українська filling the panel’s board at Size 200%: the slots and Done inside the window, they, the tabs, and the search 48 px or more, no words under 14 px, and all whole (${JSON.stringify(t)})`);
        // Ten pairs: the menu fits with no scroll and nothing cut.
        await ftTap(pp, pk, '#picker-close'); await eventually(async () => !(await picker(pp, pk)).open);
        await ftPut(pp, pk, Object.assign({}, await saved(pp, pk), { pairs: TEN }));
        await eventually(async () => (await ftMenuOf(pp, pk)).includes(`${nameOf('trains')} ➔ ${nameOf('playground')}`));
        const fit = await menuFits(pp, pk);
        ok(fit.rows === 10 && !fit.bad.length, `at 1920 × 1080, Size 200%, ten pair rows fit the menu with no scroll and nothing cut (${JSON.stringify(fit)})`);
      } finally { await pc.close(); }
    });
    ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await ctx.close();
  }],
  ['First/Then: My cards, a teacher’s own cards with a photo or an emoji (New card, a new name or picture, Delete, 12 at most, on the face, in Recent and a pair, a locked board, older content, Board Sync’s Photos folder, and a template and a pin leave them out)', async (browser) => {
    const errors = [];
    const part = async (name, fn) => { try { await fn(); } catch (err) { ok(false, `${name}: crashed: ${(err && err.stack) || err}`); } };
    // The Chromebook board (zoom about 0.57), a 540 × 360 window, English, light. The clipboard is allowed, as after Allow.
    const { ctx, p, k } = await ftBoard(browser, errors);
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(BASE).origin });
    const EN = wordsOf('first-then-board', 'en');
    const F = (pg = p, ik = k) => pg.frameLocator(`.win[data-ikey="${ik}"] iframe`);
    const saved = (pg = p, ik = k) => pg.evaluate(k => window.__board21.state.data.get(k) || null, ik);
    const mineOf = s => (s && Array.isArray(s.mine) ? s.mine : []);
    // (an image in the content: b21pics, by its id. A photo field of an earlier release would be "pic:<key>")
    const picsOf = s => Object.keys((s && s.b21pics) || {}).concat(Object.keys(s || {}).filter(x => x.startsWith('pic:')));
    const imgOf = (s, key) => { const c = mineOf(s).find(x => x.key === key), id = c && String(c.emoji).slice(4); return (id && (s.b21pics || {})[id]) || ''; };
    // (a menu that stays open after a pick closes with Escape)
    const choose = async id => { await p.click(`.win[data-ikey="${k}"] .win-label`); await p.waitForSelector('#menu.open'); await p.click(`#menu [data-id="${id}"]`); await p.waitForTimeout(400); if (await p.locator('#menu.open').count()) await p.keyboard.press('Escape'); };
    // A picture as the page decodes it: its type, width, and height.
    const picSize = src => p.evaluate(async src => { const i = new Image(); i.src = src; await i.decode(); return { type: /^data:([^;,]+)/.exec(src)[1], w: i.naturalWidth, h: i.naturalHeight }; }, src);
    // The picker as it shows: open or not, its tabs ([ ] on the one shown), its cards in order (+ New card, or each card's
    // key, its picture as ▣ width×height for an image or its emoji, and its name), the line that says 12 is the most, and
    // the card sheet: its heading, picture, name, Done on or off, Delete card, and its question.
    const look = (pg = p, ik = k) => F(pg, ik).locator('html').evaluate(() => {
      const $ = id => document.getElementById(id), vis = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
      const m = $('picker-modal'), s = $('card-sheet');
      const picOf = el => { const im = el && el.querySelector('img'); return im ? `▣${im.naturalWidth}×${im.naturalHeight}` : el ? el.textContent.trim() : ''; };
      return { open: m.classList.contains('active'),
        tabs: [...m.querySelectorAll('.filter-tab-btn')].filter(vis).map(t => t.classList.contains('active') ? `[${t.textContent}]` : t.textContent),
        tiles: [...m.querySelectorAll('#aac-grid .aac-tile-btn')].map(b => b.id === 'mine-new' ? '+ ' + b.textContent.trim() : `${b.dataset.key} ${picOf(b.querySelector('.aac-tile-icon'))} ${b.querySelector('.aac-tile-label').textContent}`.trim()),
        full: vis($('mine-full')) ? $('mine-full').textContent : '',
        sheet: vis(s) ? { title: vis($('card-title')) ? $('card-title').textContent : '', pic: picOf($('card-pic').querySelector('.e') || $('card-pic')), name: $('card-name').value, done: !$('card-done').disabled,
          del: vis($('card-delete')), ask: vis($('card-ask')) ? $('card-ask-line').textContent : '' } : null };
    }).catch(() => ({ tabs: [], tiles: [], sheet: null }));
    // The two cards on the face: each its picture (▣ width×height for a photo, as it shows: its shape kept), its name, what
    // a screen reader hears, now or done, the photo faded, and the check on the photo's lower right.
    const faceOf = (pg = p, ik = k) => F(pg, ik).locator('html').evaluate(() => ['first', 'then'].map(id => {
      const c = document.getElementById(id), im = c.querySelector('.glyph img'), ck = c.querySelector('.check'), R = e => e.getBoundingClientRect();
      const ir = im && R(im), cr = getComputedStyle(ck).display !== 'none' ? R(ck) : null, cx = cr && cr.left + cr.width / 2, cy = cr && cr.top + cr.height / 2;
      return { pic: im ? `▣${im.naturalWidth}×${im.naturalHeight}` : c.querySelector('.glyph .e').textContent, src: im ? im.src : '',
        shape: ir && im.naturalHeight ? Math.abs(ir.width / ir.height - im.naturalWidth / im.naturalHeight) < 0.03 : null, name: c.querySelector('.name').textContent, label: c.getAttribute('aria-label'),
        now: c.classList.contains('now'), done: c.classList.contains('done'), fade: getComputedStyle(c.querySelector('.glyph .e')).opacity,
        check: !cr ? 'none' : !ir ? 'on' : cx > ir.left + ir.width / 2 && cy > ir.top + ir.height / 2 && cx < ir.right + cr.width / 2 && cy < ir.bottom + cr.height / 2 ? 'corner' : 'apart' };
    }));
    const pen = async which => { await ftTap(p, k, `.pen[data-pen="${which}"]`); await eventually(async () => (await look()).open); };
    const tab = async cat => { await F().locator(`.filter-tab-btn[data-cat="${cat}"]`).click(); await p.waitForTimeout(150); };
    const close = async () => { await F().locator('#picker-close').click(); await eventually(async () => !(await look()).open); await p.waitForTimeout(300); };
    const sheetOpen = async () => eventually(async () => !!(await look()).sheet);
    const sheetDone = async () => { await F().locator('#card-done').click(); await eventually(async () => !(await look()).sheet); };
    const photoFor = (w, h, o = {}) => drawPic(p, w, h, o.type || 'image/jpeg', Object.assign({ noise: 15, q: 0.9 }, o));
    let A = '', B = '';   // the photo card's key, and the emoji card's

    // ---- 1. My cards follows Recent (none yet: it comes first), and starts with New card. An image added in the emoji
    // picker, from the card's picture, is saved as the teacher's own, 512 × 512 at most, and goes with the window.
    await part('New card with an image', async () => {
      await pen('first');
      const a = await look();
      await tab('Mine');
      const b = await look();
      await F().locator('#mine-new').click();
      await sheetOpen();
      const c = await ftSheet(p, k);
      await p.keyboard.type('Sensory room');
      const given = await ftAddImage(p, k, picFile('photo.jpg', await photoFor(1600, 1200), 'image/jpeg'));
      let d = null;
      await eventually(async () => (d = await ftSheet(p, k)).pic === '▣512×384');
      await sheetDone();
      let s = null, e = null;
      await eventually(async () => { s = await saved(); e = await look(); return mineOf(s).length === 1; });
      A = (mineOf(s)[0] || {}).key || '';
      const src = imgOf(s, A), size = src ? await picSize(src) : {}, all = await ftMine(p);
      ok(a.tabs[0] === EN.t('cat.mine') && a.tabs[1] === `[${EN.t('cat.all')}]` && b.tabs[0] === `[${EN.t('cat.mine')}]` && b.tiles.join(' | ') === '+ ' + EN.t('mine.new') &&
        !!c && c.title === EN.t('mine.new') && c.pic === '✨' && c.faded && c.at === 'card-name' && !c.done && !c.del && !!d && d.done && !d.faded,
        `My cards comes first while there’s no Recent, with New card alone. New card has a faded ✨, the keyboard in the name, and Done off, and an image from Add image… shows (${JSON.stringify([a.tabs.slice(0, 2), b.tiles, c, d])})`);
      ok(/^mine-[a-z0-9]+$/.test(A) && JSON.stringify(mineOf(s)) === JSON.stringify([{ key: A, name: 'Sensory room', emoji: all[0].id, picked: true }]) && picsOf(s).length === 1 && size.type === 'image/webp' && size.w === 512 && size.h === 384 &&
        given === 'Sensory room' && all.length === 1 && all[0].name === 'Sensory room' && all[0].src === src && e.tiles.join(' | ') === `+ ${EN.t('mine.new')} | ${A} ▣512×384 Sensory room`,
        `the card is saved as its key, its name, and its image, a WebP of 512 × 384 that’s in Mine too, with the card’s name, and its tile follows New card (${JSON.stringify(mineOf(s))}; ${JSON.stringify(size)}; ${given}; ${e.tiles.join(' | ')})`);
    });

    // ---- 2. An emoji, from the board's emoji sheet beside the window. With no name, the card is only its picture.
    await part('New card with an emoji', async () => {
      await F().locator('#mine-new').click();
      await sheetOpen();
      await F().locator('#card-pic').click();
      const up = await p.locator('#emoji-sheet .b21ep').waitFor({ timeout: 5000 }).then(() => true, () => false);
      await p.waitForTimeout(300);
      const w = await p.locator(`.win[data-ikey="${k}"]`).boundingBox(), es = up ? await p.locator('#emoji-sheet .b21ep').boundingBox() : null;
      if (up) { await p.locator('#emoji-sheet .b21ep-tab[data-tab="school"]').click(); await p.locator('#emoji-sheet .b21ep-cell[data-ch="📚"]').first().click(); }
      let a = null;
      await eventually(async () => ((a = await look()).sheet || {}).pic === '📚');
      await sheetDone();
      let s = null, b = null;
      await eventually(async () => { s = await saved(); b = await look(); return mineOf(s).length === 2; });
      B = (mineOf(s)[1] || {}).key || '';
      ok(up && !!es && (es.x >= w.x + w.width - 1 || es.x + es.width <= w.x + 1) && a.sheet && a.sheet.done && a.sheet.name === '',
        `a tap on the picture opens the board’s emoji sheet beside the window, clear of New card, and a pick shows; Done takes no name (${JSON.stringify({ win: w, sheet: es, card: a && a.sheet })})`);
      ok(JSON.stringify(mineOf(s)[1]) === JSON.stringify({ key: B, name: '', emoji: '📚', picked: true }) && picsOf(s).length === 1 && b.tiles[2] === `${B} 📚`,
        `it is saved as its key, no name, and its emoji, with no image, and its tile is only its picture (${JSON.stringify(mineOf(s))}; ${b.tiles.join(' | ')})`);
    });

    // ---- 3. A teacher's card on the face, done with its check on the photo, in Recent, and in a pair.
    await part('on the face, checked, in Recent, and in a pair', async () => {
      await F().locator(`#aac-grid .aac-tile-btn[data-key="${A}"]`).click();
      await eventually(async () => ((await saved()) || {}).first.id === A);
      const a = await look();
      await tab('Mine');
      await F().locator(`#aac-grid .aac-tile-btn[data-key="${B}"]`).click();
      await eventually(async () => !(await look()).open);
      await p.waitForTimeout(400);
      const f1 = await faceOf();
      await ftTap(p, k, '#first');
      let s = null, f2 = null;
      await eventually(async () => { s = await saved(); f2 = await faceOf(); return s.firstDone === true && f2[0].done && f2[0].check !== 'none'; });
      ok(f1[0].pic === '▣512×384' && f1[0].shape && f1[0].name === 'Sensory room' && f1[0].label === EN.t('say.first', { card: 'Sensory room' }) && f1[0].now &&
        f1[1].pic === '📚' && f1[1].name === '' && f1[1].label === EN.t('say.then', { card: EN.t('mine.picture') }) && s.first.id === A && s.then.id === B,
        `on the face the photo keeps its shape with its name, and the emoji card is only its picture (${JSON.stringify(f1.map(c => [c.pic, c.shape, c.name, c.label, c.now]))})`);
      ok(f2[0].done && f2[0].fade === '0.55' && f2[0].check === 'corner' && f2[1].now, `First done: the photo fades, the check sits on its lower right, and Then lights (${JSON.stringify(f2.map(c => [c.done, c.fade, c.check, c.now]))})`);
      await pen('then');
      const r = await look();
      await close();
      ok(r.tabs[0] === `[${EN.t('cat.recent')}]` && r.tabs[1] === EN.t('cat.mine') && r.tiles[0] === '+ ' + EN.t('mine.new') && r.tiles[1] === `${B} 📚` && r.tiles[2] === `${A} ▣512×384 Sensory room`,
        `Recent comes first, then My cards, and Recent has both after New card, newest first (${r.tabs.slice(0, 2).join(', ')}; ${r.tiles.slice(0, 3).join(' | ')})`);
      await choose('save');
      let m = '';
      await eventually(async () => (m = await ftMenuOf(p, k)).includes(`Sensory room ➔ ${EN.t('mine.picture')}`));
      await ftPut(p, k, Object.assign({}, await saved(), { first: { id: 'classwork' }, then: { id: 'free-play' } }));
      await eventually(async () => ((await saved()) || {}).first.id === 'classwork');
      await choose('pair:4');
      let s2 = null, f3 = null;
      await eventually(async () => { s2 = await saved(); f3 = await faceOf(); return s2.first.id === A && f3[0].pic === '▣512×384'; });
      ok(JSON.stringify(s2.pairs[3]) === JSON.stringify([A, B]) && s2.then.id === B && !s2.firstDone && f3[1].pic === '📚',
        `Save this pair keeps them as a pair, “Sensory room ➔ ${EN.t('mine.picture')}” in the menu, and the pair puts both back (${m}; ${JSON.stringify(s2.pairs)})`);
      // (two names of 40 letters: the menu shows 80 letters of a row at most, so each name ends in … where the row would pass that)
      const long1 = 'Our sensory room with the comfy beanbags', long2 = 'Quiet reading corner by the tall windows', back = await saved();
      await ftPut(p, k, Object.assign({}, back, { mine: mineOf(back).concat([{ key: 'mine-long1', name: long1, emoji: '🛋️' }, { key: 'mine-long2', name: long2, emoji: '📚' }]), pairs: [['mine-long1', 'mine-long2']] }));
      let row = '';
      await eventually(async () => !!(row = await p.evaluate(k => (window.__board21.state.wins.get(k).menuItems.find(i => i.id === 'pair:1') || {}).label || '', k)) && row.replace(/ /g, ' ').startsWith('Our sensory'));
      const [r1, r2] = row.replace(/ /g, ' ').split(' ➔ ');
      ok(row.length <= 80 && r1.endsWith('…') && r2.endsWith('…') && long1.startsWith(r1.slice(0, -1).trim()) && long2.startsWith(r2.slice(0, -1).trim()) && r1.length > 30 && r2.length > 30,
        `a pair of two 40-letter names fits the menu’s 80 letters, each name ending in … (${row.length}: ${row})`);
      await ftPut(p, k, back);
      await eventually(async () => JSON.stringify(mineOf(await saved())) === JSON.stringify(mineOf(back)));
    });

    // ---- 3b. New card comes first in Recent and All too, though not while searching. A card made from Recent shows
    // there at once, after New card, and in All after the teacher's other cards. The keyboard goes back to New card.
    await part('New card in Recent and All', async () => {
      const back = await saved(), NEW = '+ ' + EN.t('mine.new');
      await pen('first');
      const a = await look();
      await tab('All');
      const b = await look();
      await F().locator('#search-input').fill('sens');
      await p.waitForTimeout(200);
      const c = await look();
      await F().locator('#search-input').fill('');
      await tab('Recent');
      await F().locator('#mine-new').click();
      await sheetOpen();
      await ftAddImage(p, k, picFile('Lunch.png', await drawPic(p, 300, 300, 'image/png'), 'image/png'));
      await F().locator('#card-name').fill('Lunch');
      await F().locator('#card-done').press('Enter');
      await eventually(async () => !(await look()).sheet);
      let s = null, d = null;
      await eventually(async () => { s = await saved(); d = await look(); return mineOf(s).length === 3; });
      const L = (mineOf(s)[2] || {}).key || '';
      const at = await F().locator('html').evaluate(() => (document.activeElement || {}).id || '');
      await tab('All');
      const e = await look();
      await close();
      ok(a.tabs[0] === `[${EN.t('cat.recent')}]` && a.tiles[0] === NEW && a.tiles.includes(`${A} ▣512×384 Sensory room`) && a.tiles.includes(`${B} 📚`) &&
        b.tiles.slice(0, 3).join(' | ') === `${NEW} | ${A} ▣512×384 Sensory room | ${B} 📚` && c.tiles[0] === `${A} ▣512×384 Sensory room` && !c.tiles.includes(NEW),
        `New card comes first in Recent and in All, before the teacher’s cards, and a search shows no New card (${a.tiles.slice(0, 3).join(' | ')}; ${b.tiles.slice(0, 3).join(' | ')}; ${c.tiles.slice(0, 2).join(' | ')})`);
      ok(/^mine-[a-z0-9]+$/.test(L) && d.tabs[0] === `[${EN.t('cat.recent')}]` && d.tiles.slice(0, 2).join(' | ') === `${NEW} | ${L} ▣300×300 Lunch` && at === 'mine-new' &&
        e.tiles.slice(0, 4).join(' | ') === `${NEW} | ${A} ▣512×384 Sensory room | ${B} 📚 | ${L} ▣300×300 Lunch`,
        `a card made from Recent shows there at once, after New card, and in All after the other cards, and the keyboard goes back to New card (${d.tiles.slice(0, 3).join(' | ')}; ${at}; ${e.tiles.slice(0, 4).join(' | ')})`);
      await ftPut(p, k, back);
      await eventually(async () => JSON.stringify(mineOf(await saved())) === JSON.stringify(mineOf(back)));
    });

    // ---- 4. A tile's pencil: a new name, and a new image, pasted. A small one is never made larger.
    await part('a new name and a new picture', async () => {
      await pen('first'); await tab('Mine');
      await F().locator(`.mine-edit[data-key="${A}"]`).click();
      await sheetOpen();
      const a = await look();
      await copyPic(p, await drawPic(p, 300, 200, 'image/png'));
      await p.keyboard.press('Control+V');
      await ftNameImage(p);
      let b = null;
      await eventually(async () => ((b = await look()).sheet || {}).pic === '▣300×200', 10000);
      await F().locator('#card-name').fill('Quiet corner');
      await sheetDone();
      let s = null;
      await eventually(async () => { s = await saved(); return ((mineOf(s)[0]) || {}).name === 'Quiet corner'; });
      const size = await picSize(imgOf(s, A));
      await close();
      const f = await faceOf();
      ok(a.sheet && a.sheet.title === '' && a.sheet.del && a.sheet.name === 'Sensory room' && a.sheet.pic === '▣512×384' && b.sheet.pic === '▣300×200',
        `the pencil opens the card with its name and image, and Delete card (${JSON.stringify([a.sheet, b && b.sheet])})`);
      ok(mineOf(s).length === 2 && mineOf(s)[0].key === A && size.type === 'image/webp' && size.w === 300 && size.h === 200 && f[0].pic === '▣300×200' && f[0].name === 'Quiet corner',
        `the new name and the pasted image are saved, a WebP of 300 × 200, no larger, and the face shows them (${JSON.stringify([mineOf(s)[0], size, f[0].pic, f[0].name])})`);
    });

    // ---- 5. Delete card asks first. Cancel keeps the card; Delete card takes it out of My cards, Recent, the pairs, and
    // Undo, with its image, and First shows Classwork in its place.
    await part('Delete asks first', async () => {
      await pen('first'); await tab('Mine');
      await F().locator(`.mine-edit[data-key="${A}"]`).click();
      await sheetOpen();
      await F().locator('#card-delete').click();
      let a = null;
      await eventually(async () => !!((a = await look()).sheet || {}).ask);
      await F().locator('#card-ask-cancel').click();
      let b = null;
      await eventually(async () => (b = await look()).sheet && !b.sheet.ask);
      const kept = mineOf(await saved()).length;
      await F().locator('#card-delete').click();
      await eventually(async () => !!((await look()).sheet || {}).ask);
      await F().locator('#card-ask-delete').click();
      let s = null, c = null;
      await eventually(async () => { s = await saved(); c = await look(); return !c.sheet && mineOf(s).length === 1; });
      await close();
      const f = await faceOf(), all = JSON.stringify(s);
      ok(a.sheet.ask === EN.t('mine.ask') && kept === 2 && b.sheet.name === 'Quiet corner', `Delete card asks “${a.sheet.ask}”, and Cancel keeps the card (${kept} cards; ${JSON.stringify(b.sheet)})`);
      ok(mineOf(s)[0].key === B && !picsOf(s).length && !all.includes(A) && s.first.id === 'classwork' && s.then.id === B && f[0].name === 'Classwork' && c.tiles.length === 2,
        `Delete card takes it out with its image, from Recent, the pairs, and Undo too, and First shows Classwork (${JSON.stringify({ mine: s.mine, recent: s.recent, pairs: s.pairs, first: s.first.id })})`);
    });

    // ---- 6. Twelve is the most: New card says so, and opens nothing.
    await part('12 at most', async () => {
      const twelve = [mineOf(await saved())[0]].concat(Array.from({ length: 11 }, (_, i) => ({ key: 'mine-test' + i, name: 'Card ' + (i + 2), emoji: '⭐' })));
      await ftPut(p, k, Object.assign({}, await saved(), { mine: twelve }));
      await pen('first'); await tab('Mine');
      const a = await look();
      await F().locator('#mine-new').click();
      let b = null;
      await eventually(async () => !!(b = await look()).full);
      await p.waitForTimeout(300);
      const s = await saved();
      ok(a.tiles.length === 13 && b.full === EN.t('mine.full') && !(await look()).sheet && mineOf(s).length === 12, `with 12 cards, New card says “${b && b.full}” and opens nothing (${a.tiles.length - 1} cards)`);
      await tab('All');
      const c = await look();
      await F().locator('#mine-new').click();
      let d = null;
      await eventually(async () => !!(d = await look()).full);
      await p.waitForTimeout(300);
      ok(!c.full && d.full === EN.t('mine.full') && !(await look()).sheet && mineOf(await saved()).length === 12, `in All too, New card says so and opens nothing (${c.full ? 'the line stayed' : 'the line went with the tab'}; ${d && d.full})`);
      await close();
      await ftPut(p, k, Object.assign({}, s, { mine: twelve.slice(0, 1) }));
    });

    // ---- 7. A locked board: the picker and New card close, and the keyboard stays on the board's Lock notice. Then no
    // pencils, and Change cards… opens nothing, so neither the picker nor New card opens.
    await part('a locked board', async () => {
      await pen('first'); await tab('Mine');
      await F().locator('#mine-new').click();
      await sheetOpen();
      await lockBoard(p, 'widgets', 'left', true);
      await p.waitForTimeout(250);
      const at = await p.evaluate(() => { const a = document.activeElement; return !a ? 'nothing' : a.closest('.lock-notice') ? 'the Lock notice' : a.closest('.win') ? 'the window ' + a.closest('.win').dataset.ikey : a.tagName; }), z = await look();
      await p.waitForSelector('.lock-notice', { state: 'detached', timeout: 12000 }).catch(() => {});
      ok(at === 'the Lock notice' && !z.open && !z.sheet, `Lock closes New card and the picker, and the keyboard stays on the board’s Lock notice (${at}; ${z.open ? 'the picker open' : 'closed'}${z.sheet ? ', New card open' : ''})`);
      await p.waitForTimeout(300);
      const pens = await F().locator('.pen').evaluateAll(els => els.filter(e => e.getClientRects().length > 0).length);
      await p.evaluate(k => window.__board21.state.wins.get(k).post('menu', { id: 'change' }), k);
      await p.waitForTimeout(500);
      const a = await look(), m = await ftMenuOf(p, k);
      await unlockBoard(p);
      ok(pens === 0 && !a.open && /Change cards…? \(off\)/.test(m), `locked, the pencils step aside, Change cards… is greyed, and nothing opens (${pens} pencils; ${a.open ? 'the picker opened' : 'closed'}; ${m.split(' | ')[1]})`);
    });

    // ---- 8. Content from an earlier release: no My cards. It opens, My cards has only New card, and a change saves none.
    // A crafted file: 14 cards and broken ones, a photo that isn't a picture, and a card on First that isn't in My cards.
    await part('older content', async () => {
      await ftPut(p, k, { first: { id: 'math', label: 'Math', icon: '🔢', category: 'Academic' }, then: { id: 'snack', label: 'Snack time', icon: '🍎', category: 'Snack' }, firstDone: false, thenDone: false, undo: [], day: null, recent: ['math'], pairs: [['math', 'snack']] });
      await eventually(async () => (await faceOf())[0].name === 'Math');
      await pen('then'); await tab('Mine');
      const a = await look();
      await tab('All');
      await F().locator('#aac-grid .aac-tile-btn[data-key="recess"]').click();
      let s = null;
      await eventually(async () => ((s = await saved()) || {}).then.id === 'recess');
      ok(a.tiles.join() === '+ ' + EN.t('mine.new') && !('mine' in s) && !picsOf(s).length, `an earlier release’s content opens, My cards has only New card, and a change saves no cards (${a.tiles.join(' | ')}; ${Object.keys(s).join(', ')})`);
      const many = Array.from({ length: 14 }, (_, i) => ({ key: 'mine-many' + i, name: 'Many ' + i, emoji: '🌟' }));
      await ftPut(p, k, Object.assign({}, s, { first: { id: 'mine-gone1', label: 'Gone' }, mine: [{ key: 'bad key', name: 'Bad' }, { key: 'mine-x1', name: 5 }, 'text', null].concat(many), 'pic:mine-many0': 'javascript:alert(1)', 'pic:mine-many1': '<img src=x onerror=alert(1)>' }));
      await eventually(async () => (await faceOf())[0].name === 'Classwork');
      await pen('then'); await tab('Mine');
      const b = await look(), f = await faceOf();
      await close();
      ok(b.tiles.length === 13 && b.tiles[1] === 'mine-many0 🌟 Many 0' && b.tiles[12] === 'mine-many11 🌟 Many 11' && f[0].name === 'Classwork',
        `a crafted file: the first 12 good cards, a photo that isn’t a picture left out, and a card that isn’t there shows Classwork (${b.tiles.slice(0, 3).join(' | ')} … ${b.tiles[12]})`);
    });

    // ---- 9. A template keeps no content: no teacher's cards. Their photos are in Mine, which every export has.
    await part('a template', async () => {
      const photo = await photoFor(400, 300, { type: 'image/webp', q: 0.85 });
      const src = 'data:image/webp;base64,' + photo.toString('base64');
      await ftPut(p, k, { first: { id: 'mine-tpl1', label: 'Reading nook', icon: '', category: 'Mine' }, then: { id: 'free-play' }, firstDone: false, thenDone: false, undo: [], day: null, recent: ['mine-tpl1'], pairs: [], mine: [{ key: 'mine-tpl1', name: 'Reading nook' }], 'pic:mine-tpl1': src });
      await eventually(async () => (await faceOf())[0].name === 'Reading nook');
      await eventually(async () => (await ftMine(p)).some(x => x.name === 'Reading nook'));
      const tpl = await p.evaluate(() => window.__board21.buildExport('template')), one = tpl.instances.find(i => i.widgetId === 'first-then-board'), text = JSON.stringify(tpl.instances);
      ok(!!one && one.data === null && !text.includes('mine-tpl1') && !text.includes('Reading nook') && !text.includes(photo.toString('base64').slice(0, 200)) && tpl.pinned.instances.some(e => e.name === 'Reading nook' && e.data.src === src), `a template keeps the window but none of its cards, and has the photo as it has all of Mine (${one ? JSON.stringify(one.data) : 'no window'})`);
    });

    // ---- 10. Layout, with an image card and twelve cards of long names, two of them in Recent: Recent, and My cards and
    // its line, in Українська at the smallest window, and in Русский filling the panel's board at Size 200%. Each button
    // 48 px or more, no words under 14 px, every word whole, every name inside its card and level with the others in its
    // row, a whole row of cards, and an image clear of its tile's pencil. (The card sheet has a suite of its own.)
    const sheetLook = (pg, ik) => F(pg, ik).locator('html').evaluate(() => {
      const R = e => e.getBoundingClientRect(), bad = [], vis = e => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
      const whole = e => { const g = document.createRange(); g.selectNodeContents(e); const r = R(e); return e.scrollWidth <= e.clientWidth + 1 && [...g.getClientRects()].every(q => q.left >= r.left - 0.5 && q.right <= r.right + 0.5); };
      for (const e of [...document.querySelectorAll('#aac-grid button')].filter(vis)) {
        const r = R(e);
        if (r.height < 47.5 || r.width < 47.5) bad.push(`${e.id || e.textContent.trim() || e.className} ${r.width.toFixed(0)} × ${r.height.toFixed(0)}`);
      }
      for (const e of [...document.querySelectorAll('#mine-full, #aac-grid .aac-tile-label')].filter(vis)) {
        const fs = parseFloat(getComputedStyle(e).fontSize);
        if (fs < 13.95) bad.push(`${e.textContent.trim()} at ${fs} px`);
        if (e.textContent.trim() && !whole(e)) bad.push('cut: ' + e.textContent.trim());
      }
      // (each card's name inside its card, and level with the names beside it; the cards whole in the grid's view)
      const g = R(document.getElementById('aac-grid')), tiles = [...document.querySelectorAll('#aac-grid .aac-tile-btn')].filter(vis), rows = new Map();
      for (const b of tiles) {
        const l = b.querySelector('.aac-tile-label'), rb = R(b), rl = R(l), inner = rb.bottom - parseFloat(getComputedStyle(b).borderBottomWidth);
        if (l.textContent.trim() && (l.scrollHeight > l.clientHeight + 1 || rl.bottom > inner + 0.5)) bad.push('past its card: ' + l.textContent.trim());
        const row = Math.round(rb.top); rows.set(row, (rows.get(row) || []).concat(Math.round(rl.top)));
      }
      for (const tops of rows.values()) if (Math.max(...tops) - Math.min(...tops) > 1) bad.push(`names not level: ${tops.join(', ')}`);
      // (an image clear of its tile's pencil)
      const apart = (a, b) => a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5;
      for (const c of document.querySelectorAll('#aac-grid .mine-cell')) {
        const im = c.querySelector('.aac-tile-icon img'), chip = c.querySelector('.mine-edit .chip');
        if (im && chip && vis(im) && !apart(R(im), R(chip))) bad.push('pencil on the image: ' + c.querySelector('.aac-tile-label').textContent.trim());
      }
      const cards = tiles.filter(b => { const r = R(b); return r.top >= g.top - 0.5 && r.bottom <= g.bottom + 0.5; }).length;
      return { size: innerWidth + ' × ' + innerHeight, bad, cards };
    });
    const twelveWith = async (pg, ik, name) => {
      const photo = await drawPic(pg, 640, 480, 'image/webp', { noise: 15, q: 0.85 });
      const mine = [{ key: 'mine-photo1', name }].concat(Array.from({ length: 11 }, (_, i) => ({ key: 'mine-lay' + i, name: name + ' ' + (i + 1), emoji: '🎨' })));
      await ftPut(pg, ik, { first: { id: 'mine-photo1', label: name, icon: '', category: 'Mine' }, then: { id: 'mine-lay0', label: name + ' 1', icon: '🎨', category: 'Mine' }, firstDone: false, thenDone: false, undo: [], day: null, recent: ['mine-photo1', 'mine-lay0'], pairs: [], mine, 'pic:mine-photo1': 'data:image/webp;base64,' + photo.toString('base64') });
    };
    const sweep = async (pg, ik, where) => {
      const seen = [['Recent', await sheetLook(pg, ik)]];
      await F(pg, ik).locator('.filter-tab-btn[data-cat="Mine"]').click();
      await F(pg, ik).locator('#mine-new').click();
      await eventually(async () => !!(await look(pg, ik)).full);
      seen.push(['My cards', await sheetLook(pg, ik)]);
      ok(seen.every(([, x]) => !x.bad.length) && seen[0][1].cards >= 1 && seen[1][1].cards >= 1,
        `${where}: Recent and My cards show whole, with a whole row of cards, each name inside its card and level, an image clear of its pencil, 48 px targets, nothing under 14 px (${seen.map(([w, x]) => `${w} ${x.size}, ${x.cards} whole cards: ${x.bad.join(', ') || 'fine'}`).join('; ')})`);
    };
    await part('Українська at the smallest window', async () => {
      const name = 'Сенсорна кімната з мʼякими кріслами';
      await setLanguage(p, k, 'uk');
      await ftSize(p, k, 280, 200);
      await twelveWith(p, k, name);
      await eventually(async () => (await faceOf())[0].name === name);
      await choose('change');   // (the smallest window has no room for its pencils)
      await eventually(async () => (await look()).open);
      await sweep(p, k, 'Українська at the smallest window');
      await close();
    });
    await part('Русский filling the panel', async () => {
      const { ctx: pc, p: pp, k: pk } = await ftBoard(browser, errors, true);
      try {
        await setLanguage(pp, pk, 'ru');
        await ftSize(pp, pk, 'fill');
        await twelveWith(pp, pk, 'Сенсорная комната с мягкими креслами');
        await ftTap(pp, pk, '.pen[data-pen="first"]');
        await eventually(async () => (await look(pp, pk)).open);
        await sweep(pp, pk, 'Русский filling the panel’s board at Size 200%');
      } finally { await pc.close(); }
    });

    // ---- 11. A pin keeps no teacher's cards: not My cards, no photo, and the usual card where one of theirs showed. The
    // Pin box says so, and Board history keeps a version with them first. The pinned window has no My cards.
    await part('a pin', async () => {
      await setLanguage(p, k, 'en');
      await ftSize(p, k, 540, 360);
      await twelveWith(p, k, 'Sensory room');
      await eventually(async () => (await faceOf())[0].name === 'Sensory room');
      await p.click(`.win[data-ikey="${k}"] .win-label`); await p.waitForSelector('#menu.open');
      await p.click('#menu [data-act="pin"]');
      await p.waitForSelector('#modal.open');
      const box = (await p.locator('#modal.open .modal-card').innerText()).replace(/\s+/g, ' ');
      await p.locator('#modal.open input').fill('Our cards');
      await p.locator('#modal.open .btn', { hasText: /^Pin$/ }).click();
      let wid = null;
      await eventually(async () => !!(wid = await p.evaluate(k => (window.__board21.state.insts.get(k) || {}).pin || null, k)), 8000);
      await p.waitForTimeout(800);
      const pd = await p.evaluate(wid => { for (const e of window.__board21.state.pins.values()) if (e.inst && e.inst.wid === wid) return e.data === undefined ? null : e.data; return null; }, wid);
      // (the versions Board history keeps for a while, from before an action: the one from before the pin holds the window
      // with its 12 cards and the photo)
      const kept = await p.evaluate(async () => { const H = window.__board21.history; await H.reload(); const out = [];
        for (const m of H.metas.filter(m => m.keepUntil > Date.now())) { const i = ((await H.get(m.id)).body.exp.instances || []).find(x => x.widgetId === 'first-then-board'), d = (i && i.data) || {};
          out.push({ reason: m.reason, cards: Array.isArray(d.mine) ? d.mine.length : 0, photo: Object.keys(d.b21pics || {}).length === 1 }); }
        return out; });
      const f = await faceOf();
      await pen('first');
      const a = await look();
      await close();
      ok(/without your own cards/.test(box) && kept.some(x => x.reason === 'pin' && x.cards === 12 && x.photo), `the Pin box says the pin is without the teacher’s cards, and Board history keeps a version with them and the photo first (${box}; ${JSON.stringify(kept)})`);
      ok(!!wid && !!pd && !('mine' in pd) && !picsOf(pd).length && !JSON.stringify(pd).includes('mine-') && pd.first.id === 'classwork' && f[0].name === 'Classwork' && !a.tabs.some(t => t.includes(EN.t('cat.mine'))) && a.tiles.length > 0 && !a.tiles.some(t => t.startsWith('+ ')),
        `the pin keeps no teacher’s cards or photos, First shows Classwork, and its picker has no My cards and no New card (${JSON.stringify(pd && Object.keys(pd))}; ${a.tabs.slice(0, 2).join(', ')})`);
    });
    ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await ctx.close();

    // ---- 12. Board Sync: the image goes to the Photos folder once; the device file names it in its place; and the other
    // device shows it on the face.
    const errs = [];
    const D1 = await syncDev(browser, 'the laptop', errs), D2 = await syncDev(browser, 'the smartboard', errs);
    try {
      const photo = await drawPic(D1.p, 512, 384, 'image/webp', { noise: 63, q: 0.85 }), src = 'data:image/webp;base64,' + photo.toString('base64');
      const ik = await addWin(D1.p, 'first-then-board');
      const id = await D1.p.evaluate(s => window.__board21.images.add(s, 'Sensory room'), src);
      await ftPut(D1.p, ik, { first: { id: 'mine-sync1', label: 'Sensory room', icon: id, category: 'Mine' }, then: { id: 'free-play', label: 'Free choice', icon: '🧩', category: 'Reward' }, firstDone: false, thenDone: false, undo: [], day: null, recent: ['mine-sync1'], pairs: [], mine: [{ key: 'mine-sync1', name: 'Sensory room', emoji: id, picked: true }], b21pics: { [id.slice(4)]: src } });
      await linkFolder(D1.p); await deliver(D1.p, D2.p); await linkFolder(D2.p); await exchange(D1, D2);
      const ph = await readPhotos(D1.p) || {}, j = await ownJSON(D1.p) || {}, name = Object.keys(ph)[0];
      const inst = (j.instances || (j.pages || []).flatMap(pg => pg.instances || [])).find(i => i.widgetId === 'first-then-board') || {};
      const wid = await D1.p.evaluate(ik => window.__board21.state.insts.get(ik).wid, ik), ik2 = await ikOf(D2.p, wid);
      let f = null;
      await eventually(async () => !!ik2 && (f = await faceOf(D2.p, ik2))[0].src === src);
      ok(ph[name] === photo.toString('base64') && Object.keys(ph).length === 1 && JSON.stringify(Object.values((inst.data || {}).b21pics || {})) === JSON.stringify([{ b21photo: name }]) && !JSON.stringify(j).includes(photo.toString('base64').slice(0, 200)),
        `the image is in the Photos folder once, as ${name}, and the laptop’s file names it in its place (${Object.keys(ph).join(', ')}; ${JSON.stringify((inst.data || {}).b21pics)})`);
      ok(!!f && f[0].src === src && f[0].name === 'Sensory room', `the smartboard shows the teacher’s card with its image (${f ? f[0].pic + ' ' + f[0].name : 'no window'})`);
    } finally { await D1.c.close(); await D2.c.close(); }
    ok(errs.length === 0, 'no page errors on the two devices' + (errs.length ? ': ' + errs.join(' | ') : ''));
  }],
  ['First/Then: on a touch screen, a name waits for a tap, and typing goes in at once (New card, a card’s pencil, and an image’s name in the emoji picker)', async (browser) => {
    const errors = [], { ctx, p, k } = await ftBoard(browser, errors, false, true);
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(BASE).origin });
    const F = p.frameLocator(`.win[data-ikey="${k}"] iframe`), S = sel => p.locator('#emoji-sheet ' + sel);
    const cards = () => p.evaluate(k => (window.__board21.state.data.get(k) || {}).mine || [], k);
    const touch = async sel => { const at = await ftAt(p, k, sel); await p.touchscreen.tap(at.x, at.y); await p.waitForTimeout(500); };
    // The name box: whether the keyboard is in it (on a touch screen, that brings the on-screen one), its outline, and its words.
    const box = el => el.evaluate(e => { const cs = getComputedStyle(e); return { in: e.getRootNode().activeElement === e, ring: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2 || cs.boxShadow.includes('2px'), name: e.value }; });
    const card = () => box(F.locator('#card-name'));
    const goat = await p.evaluate(s => window.__board21.images.add(s, 'Mr. Goat'), 'data:image/png;base64,' + (await drawPic(p, 80, 80, 'image/png')).toString('base64'));
    await touch('.pen[data-pen="first"]'); await touch('.filter-tab-btn[data-cat="Mine"]');

    // ---- New card: outlined, with no keyboard. Typing goes in the name from the first letter, and Enter saves.
    await touch('#mine-new'); const a = await card();
    await p.keyboard.type('Story time'); const b = await card(), pic = await eventually(async () => (await ftSheet(p, k)).pic === '📖');
    await p.keyboard.press('Enter'); const saved = await eventually(async () => (await cards()).length === 1), first = (await cards())[0];
    ok(!a.in && a.ring && b.name === 'Story time' && pic && saved && first.name === 'Story time' && first.emoji === '📖', `New card waits with its name outlined, and typing goes in from the first letter (${JSON.stringify([a, b, first])})`);

    // ---- A card's pencil: the same, and the first letter takes the old name's place. After the picture, typing goes on
    // where it was. A delete and pasted words go in too, and a space still presses the button that has the keyboard.
    await touch('.mine-edit'); const c = await card();
    await p.keyboard.type('Snack'); await touch('#card-pic'); await S('.b21ep-cell').first().waitFor({ timeout: 5000 }); await p.keyboard.press('Escape'); await S('.b21ep').waitFor({ state: 'detached' });
    await p.keyboard.type('y time'); const d = await card();   // (from a letter: the picture's button has the keyboard again, and takes a space as a press)
    await touch('#card-cancel'); await touch('.mine-edit');
    await p.keyboard.press('Backspace'); const e = await card();
    await touch('#card-cancel'); await touch('.mine-edit');
    await p.evaluate(() => navigator.clipboard.writeText('Quiet reading')); await p.keyboard.press('Control+V'); await p.waitForTimeout(200); const f = await card();
    await touch('#card-cancel'); await touch('.mine-edit'); await touch('#card-name'); const g = await card();
    ok(!c.in && c.ring && c.name === 'Story time' && d.name.replace(/\s+/g, ' ') === 'Snacky time' && e.name === '' && f.name === 'Quiet reading' && g.in && g.name === 'Story time', `a card's pencil waits too: a letter, a delete, or a paste goes in its name, and a tap on it brings the keyboard (${JSON.stringify([c, d, e, f, g])})`);

    // ---- An image's name in the picker, from its pencil on Mine, the same way.
    await touch('#card-pic'); await S('.b21ep-tab[data-tab="mine"]').tap(); await S('.b21ep-edit').tap();
    const step = async () => { await S(`.b21ep-cell[data-ch="${goat}"]`).tap(); await S('.b21ep-step').waitFor(); await p.waitForTimeout(200); return box(S('.b21ep-name')); };
    const h = await step();
    await p.keyboard.type('Ms. Goat'); const i = await box(S('.b21ep-name')); await p.keyboard.press('Enter');
    const named = await eventually(async () => (await ftMine(p))[0].name === 'Ms. Goat');
    await step(); await p.evaluate(() => navigator.clipboard.writeText('Goat')); await p.keyboard.press('Control+V'); await p.waitForTimeout(200); const j = await box(S('.b21ep-name'));
    await S('.b21ep-name').tap(); const l = await box(S('.b21ep-name'));
    ok(!h.in && h.ring && h.name === 'Mr. Goat' && i.name === 'Ms. Goat' && named && j.name === 'Goat' && l.in, `an image’s name waits for a tap, and typing goes in at once (${JSON.stringify([h, i, named, j, l])})`);
    ok(!errors.length, 'no page errors: ' + errors.join(' | '));
    await ctx.close();
  }],
  ['First/Then: a card’s picture follows its name until the teacher picks one (an emoji, then an image by its name, a pick that stays, a card saved before, a paste and a drop with no Player, Escape, and the card sheet at every size in four languages and the pseudo language)', async (browser) => {
    const errors = [], { ctx, p, k } = await ftBoard(browser, errors);
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(BASE).origin });
    const EN = wordsOf('first-then-board', 'en'), F = p.frameLocator(`.win[data-ikey="${k}"] iframe`), S = sel => p.locator('#emoji-sheet ' + sel), sheet = () => ftSheet(p, k);
    const cards = () => p.evaluate(k => (window.__board21.state.data.get(k) || {}).mine || [], k), wins = () => p.evaluate(() => window.__board21.state.wins.size);
    const shows = async (pic, ms) => eventually(async () => (await sheet() || {}).pic === pic, ms);
    const newCard = async () => { await F.locator('#mine-new').click(); return eventually(async () => !!await sheet()); };
    const edit = async i => { await F.locator('.mine-edit').nth(i).click(); return eventually(async () => !!await sheet()); };
    // (Done, and the board has the card: the content it had is another one now)
    const done = async () => { const was = JSON.stringify(await cards()); await F.locator('#card-done').click(); return eventually(async () => !await sheet() && JSON.stringify(await cards()) !== was); };
    const png = (w, h) => drawPic(p, w, h, 'image/png');
    const goat = await p.evaluate(s => window.__board21.images.add(s, 'Mr. Goat'), 'data:image/png;base64,' + (await png(120, 80)).toString('base64'));
    await ftTap(p, k, '.pen[data-pen="first"]'); await F.locator('.filter-tab-btn[data-cat="Mine"]').click();

    // ---- Typing: an emoji for the name, then the image whose name is in it, once typing stops. Nothing typed: a faded ✨.
    // A name nothing matches: ✨. Done right after typing still gets the name's picture.
    await newCard();
    await p.keyboard.type('Story time');
    const early = (await sheet()).pic, story = await shows('📖'), a = await sheet();
    await F.locator('#card-name').fill('Feed Mr. Goat'); const image = await shows('▣120×80');
    await F.locator('#card-name').fill('Zzyzx'); const none = await shows('✨') && !(await sheet()).faded;
    await F.locator('#card-name').fill(''); await p.waitForTimeout(100); const empty = await sheet();
    // (the empty picture's dashed edge, against the card around it)
    const edge = contrast(...await F.locator('#card-pic').evaluate(e => { const g = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d'), rgb = c => { g.fillStyle = c; g.fillRect(0, 0, 1, 1); return `rgb(${[...g.getImageData(0, 0, 1, 1).data].slice(0, 3)})`; };
      return [rgb(getComputedStyle(e.closest('.card-box')).backgroundColor), rgb(getComputedStyle(e).borderTopColor)]; }));
    await F.locator('#card-name').fill('Feed Mr. Goat'); await done();
    const first = await cards();
    ok(early === '✨' && story && a.done && !a.faded && a.label === EN.t('mine.change', { card: 'Story time' }) && image && none && empty.faded && !empty.done && edge >= 2, `the picture follows the name: 📖 for Story time, the image named Mr. Goat for Feed Mr. Goat, ✨ for no match, and a faded ✨ with no name, in an edge that shows (2 to 1 or more), when Done waits (${JSON.stringify([early, a, image, none, empty, edge.toFixed(2)])})`);
    ok(first.length === 1 && first[0].emoji === goat && first[0].picked === false && first[0].name === 'Feed Mr. Goat', `Done at once after typing saves the name’s picture (${JSON.stringify(first)})`);

    // ---- Edit: this card still follows its name. A picked one stays, whatever is typed, and so does one saved before
    // cards said which it was. A card with a name and no picture, as an older release can leave one, gets its name's.
    await edit(0); await F.locator('#card-name').fill('Story time'); const again = await shows('📖');
    await F.locator('#card-pic').click(); await S('.b21ep-cell').first().waitFor({ timeout: 5000 });
    await S('.b21ep-search input').fill('bus'); await S('.b21ep-cell[data-ch="🚌"]').click(); await shows('🚌');
    await F.locator('#card-name').fill('Snack time'); await p.waitForTimeout(1200);   // (well past the 0.4 s a name's picture takes)
    const kept = (await sheet()).pic; await done();
    const picked = (await cards())[0];
    await edit(0); await F.locator('#card-name').fill('Recess'); await p.waitForTimeout(1200); const still = (await sheet()).pic; await F.locator('#card-cancel').click();
    ok(again && kept === '🚌' && picked.emoji === '🚌' && picked.picked === true && picked.name === 'Snack time' && still === '🚌', `a card whose picture followed its name goes on following it. A picked one stays (${JSON.stringify([again, kept, picked, still])})`);
    await ftPut(p, k, Object.assign({}, await p.evaluate(k => window.__board21.state.data.get(k), k), { mine: [{ key: 'mine-before1', name: 'Art', emoji: '🎨' }, { key: 'mine-before2', name: 'Story time' }] }));
    await F.locator('.mine-edit[data-key="mine-before1"]').waitFor();
    await edit(0); await F.locator('#card-name').fill('Snack time'); await done();
    await edit(1); const got = await shows('📖'); await done();
    ok(got && JSON.stringify(await cards()) === JSON.stringify([{ key: 'mine-before1', name: 'Snack time', emoji: '🎨', picked: true }, { key: 'mine-before2', name: 'Story time', emoji: '📖', picked: false }]), `a card saved before counts as picked, and one with no picture gets its name’s when it opens (${got}; ${JSON.stringify(await cards())})`);

    // ---- An image pasted or dropped on the card: the picker at its name step, the card's name in it. No Player. Words
    // copied with a picture of them are words. Escape closes the picker, then the card, and saves nothing.
    const before = await wins(), had = (await ftMine(p)).length;
    await newCard(); await p.keyboard.type('Class plant');
    await copyPic(p, await png(90, 60)); await p.keyboard.press('Control+V');
    const pasted = await ftNameImage(p), one = await shows('▣90×60');
    await done();
    await newCard();
    const at = await F.locator('#card-pic').evaluate(e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await sendFiles(p, k, 'drop', [picFile('school-bus.png', await png(70, 70), 'image/png')], at);
    const dropped = await ftNameImage(p, 'Bus'), two = await shows('▣70×70');
    await F.locator('#card-name').focus();
    await p.evaluate(async () => { const c = document.createElement('canvas'); c.width = 80; c.height = 20; await navigator.clipboard.write([new ClipboardItem({ 'text/plain': new Blob(['Bus line'], { type: 'text/plain' }), 'image/png': await new Promise(r => c.toBlob(r)) })]); });
    await p.keyboard.press('Control+V'); await p.waitForTimeout(400);
    const words = [(await sheet()).name, await S('.b21ep').count()];
    await F.locator('#card-pic').click(); await S('.b21ep-cell').first().waitFor({ timeout: 5000 }); await p.keyboard.press('Escape'); await S('.b21ep').waitFor({ state: 'detached' });
    const open = !!await sheet(); await p.keyboard.press('Escape'); const shut = await eventually(async () => !await sheet());
    const names = (await ftMine(p)).slice(0, 2).map(x => x.name), last = await cards();
    ok(pasted === 'Class plant' && one && dropped === 'School bus' && two && names.join() === 'Bus,Class plant' && (await ftMine(p)).length === had + 2 && await wins() === before && last.length === 3 && last[2].name === 'Class plant' && last[2].picked === true,
      `an image pasted or dropped on the card gets its name in the picker, shows on the card, and is in Mine, with no Player (${JSON.stringify([pasted, one, dropped, two, names, last])})`);
    ok(words[0] === 'Bus line' && words[1] === 0 && open && shut && last.length === 3, `words copied with a picture go in the name, and Escape closes the picker, then the card, which isn’t saved (${JSON.stringify([words, open, shut])})`);
    await p.keyboard.press('Escape');

    // ---- The card sheet, new and changed, and its question: every word whole and every target 48 px or more, inside the
    // window, at the smallest window and the whole board. (The picker makes the smallest window the size of the usual one.)
    const cut = () => F.locator('html').evaluate(() => {
      const bad = [], vis = e => e.getClientRects().length > 0, R = e => e.getBoundingClientRect();
      for (const e of [...document.querySelectorAll('#card-sheet :is(button, input, h2, p)')].filter(vis)) {
        const r = R(e), what = e.textContent.trim() || e.id, g = document.createRange(); g.selectNodeContents(e);
        if (e.matches('button, input') && (r.width < 47.5 || r.height < 47.5)) bad.push(`${what} is ${Math.round(r.width)} × ${Math.round(r.height)}`);
        if (r.left < -0.5 || r.top < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) bad.push(`${what} is past the edge`);
        if (e.scrollWidth > e.clientWidth + 1 || [...g.getClientRects()].some(q => q.left < r.left - 0.5 || q.right > r.right + 0.5)) bad.push(`${what} is cut`);
      }
      const box = document.querySelector('.card-box'); if (box.scrollHeight > box.clientHeight + 1) bad.push('the card scrolls');
      const im = document.querySelector('#card-pic'); if (R(im).height < 95.5) bad.push('the picture is small');
      // (the gray words in the empty name box, in its own font)
      const n = document.getElementById('card-name'), cs = getComputedStyle(n), c = document.createElement('canvas').getContext('2d'); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      if (c.measureText(n.placeholder).width > n.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) bad.push(n.placeholder + ' is cut');
      return bad;
    });
    const bad = [];
    await openSettings(p, ['advanced']); await p.click('#settings [data-act="devmode"]'); await p.keyboard.press('Escape');   // (the pseudo language needs Developer mode)
    for (const lang of ['en', 'es', 'ru', 'uk', 'qps']) {
      if (lang === 'qps') { await p.evaluate(k => window.__board21.pseudo(k, true), k); if (!await eventually(async () => frameNamed(p, k).name().endsWith(';qps'))) bad.push('no pseudo language'); } else if (lang !== 'en') await setLanguage(p, k, lang);
      await p.waitForFunction(k => (window.__board21.state.wins.get(k) || {}).connected, k); await p.waitForTimeout(400);
      for (const size of [[280, 200], ['fill']]) {
        await ftSize(p, k, ...size);
        await p.evaluate(k => window.__board21.state.wins.get(k).post('menu', { id: 'change' }), k);   // (the smallest window has no room for its pencils)
        await F.locator('.filter-tab-btn[data-cat="Mine"]').click(); await newCard(); await p.waitForTimeout(250);
        const mark = async what => { for (const x of await cut()) bad.push(`${lang}, ${size.join(' × ')}, ${what}: ${x}`); };
        await mark('New card'); await F.locator('#card-cancel').click(); await edit(1); await mark('its card'); await F.locator('#card-delete').click(); await mark('Delete'); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
        await F.locator('#picker-modal').waitFor({ state: 'hidden' });
      }
    }
    ok(!bad.length, `the card sheet shows whole at the smallest window and the whole board, in four languages and the pseudo language (${bad.slice(0, 12).join(' | ') || 'nothing cut'})`);
    ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await ctx.close();
  }],
  // The content is a window's own export from 2026.12.25-1, made by that release: a photo, a see-through one saved as a
  // PNG, an emoji card, and a photo with no name, with two on the face, in Recent, in Undo, and as a pair.
  ['First/Then: photos from an older release move to the teacher’s own images (every card as it was, Mine, a second open that saves nothing, one deleted from Mine, one that can’t be moved, a locked board, Import, Board history, and two Board Sync devices at once)', async (browser) => {
    const errors = [], FILE = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/fixtures/first-then-2026.12.25-1.json'), 'utf8')), OLD = FILE.instances[0].data, k = 'first-then-board:1';
    const photos = OLD.mine.map(c => OLD['pic:' + c.key] || c.emoji), NAMES = OLD.mine.map(c => c.name);
    const { ctx, p } = await ftBoard(browser, errors);
    const saved = (pg = p, ik = k) => pg.evaluate(k => window.__board21.state.data.get(k) || null, ik);
    const old = s => Object.keys(s || {}).filter(x => x.startsWith('pic:')).length;
    const moved = (pg = p, ik = k) => eventually(async () => { const s = await saved(pg, ik); return !!s && !old(s) && Object.keys(s.b21pics || {}).length === 3; });
    // Each card in the picker, in order: its image's bytes, or its emoji, and its name. And the face's two.
    const seen = (pg = p, ik = k) => pg.frameLocator(`.win[data-ikey="${ik}"] iframe`).locator('html').evaluate(async () => {
      const pic = async e => { const im = e.querySelector('img'); if (!im) return e.textContent; await im.decode(); return im.src; };
      const wait = () => new Promise(r => setTimeout(r, 200)), $ = s => document.querySelector(s);
      const face = [await pic($('#first .glyph .e')), await pic($('#then .glyph .e'))], big = [...document.querySelectorAll('.glyph img')].every(im => { const r = im.getBoundingClientRect(), s = im.closest('.pic').getBoundingClientRect(); return Math.abs(r.width / r.height - im.naturalWidth / im.naturalHeight) < 0.03 && (r.height > s.height * 0.7 || r.width > s.width * 0.7); });
      return { face, big, names: [$('#first .name').textContent, $('#then .name').textContent] };
    }).catch(() => ({ face: [], names: [] }));
    const tiles = async () => { await ftTap(p, k, '.pen[data-pen="first"]'); const F = p.frameLocator(`.win[data-ikey="${k}"] iframe`); await F.locator('.filter-tab-btn[data-cat="Mine"]').click();
      const l = await F.locator('#aac-grid .aac-tile-btn.mine').evaluateAll(l => l.map(b => [(b.querySelector('img') || {}).src || b.querySelector('.aac-tile-icon').textContent, b.querySelector('.aac-tile-label').textContent]));
      await F.locator('#picker-close').click(); return l; };
    const revs = () => p.evaluate(() => window.__board21.store.getAll().then(l => l.filter(r => /^(data|conf|pin|pdata|inst):/.test(r.key)).map(r => r.key + r.rev).join()));
    const mineNames = async pg => (await ftMine(pg)).map(x => x.name).join('|');

    // ---- An import of it: every card and the face as they were, the old fields gone, Undo as it was, and Mine has them.
    await p.evaluate(j => window.__board21.applyImport(j, 'replace'), FILE);
    const went = await moved(), s = await saved(), all = await tiles(), f = await seen(), M = await ftMine(p);
    ok(went && all.every(([pic, name], i) => pic === photos[i] && name === NAMES[i]) && all.length === 4 && f.big && f.face[0] === photos[0] && f.face[1] === photos[1] && f.names.join() === NAMES.slice(0, 2).join(),
      `each card has its own picture and name, and the face its two photos, big and in their own shapes (${all.map(([p, n]) => p.slice(0, 20) + ' ' + n).join(' | ')}; ${f.big} ${f.names})`);
    ok(old(s) === 0 && ['undo', 'recent', 'pairs', 'firstDone', 'day'].every(x => JSON.stringify(s[x]) === JSON.stringify(OLD[x])) && s.mine.every((c, i) => c.key === OLD.mine[i].key && (i === 2 ? !('picked' in c) && c.emoji === '📚' : c.picked === true && s.b21pics[c.emoji.slice(4)] === photos[i])),
      `the photos are images now, their bytes as they were, and nothing else changed, Undo too (${JSON.stringify(s.mine)})`);
    ok(M.length === 3 && M.map(x => x.name).join('|') === '|Class plant|Sensory room' && M.every(x => photos.includes(x.src)), `Mine has the three photos, with the cards’ names (${M.map(x => x.name).join('|')})`);

    // ---- A second open saves nothing. One deleted from Mine stays with its card, and never comes back, not even when the
    // same content does.
    await p.waitForTimeout(500); const r0 = await revs();
    await p.reload(); await boardUp(p); await p.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('#first .glyph img').waitFor(); await p.waitForTimeout(1500);   // (long enough for a save to show)
    const r1 = await revs(), f2 = await seen();
    ok(r0 === r1 && JSON.stringify(f2) === JSON.stringify(f), 'opened again, it looks the same and nothing is saved');
    await p.evaluate(id => window.__board21.images.remove(id), s.mine[0].emoji);
    await ftPut(p, k, OLD); const back = await moved(), f3 = await seen();
    ok(back && await mineNames(p) === '|Class plant' && f3.face[0] === photos[0], `deleted from Mine, a photo stays on its card and never comes back there, though the old content does (${await mineNames(p)})`);

    // ---- One with no room for its image shows as it is, on a locked board too, and moves the next time the window opens,
    // into Mine too. (A new photo: the browser refuses every image's bytes, as when storage is nearly full.)
    const fresh = 'data:image/png;base64,' + (await drawPic(p, 200, 150, 'image/png', { noise: 20 })).toString('base64'), NEWER = Object.assign({}, OLD, { ['pic:' + OLD.mine[0].key]: fresh });
    await p.evaluate(() => { const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function (v, ...a) { if (/^pdata:/.test(v.key || '')) throw new DOMException('full', 'QuotaExceededError'); return put.call(this, v, ...a); }; });
    await ftPut(p, k, NEWER); await p.waitForTimeout(1200);   // (longer than a save takes, and the tries after it)
    const stuck = [old(await p.evaluate(k => window.__board21.store.getAll().then(l => l.find(r => r.key === 'data:1:' + k).value), k)), (await seen()).face[0] === fresh, await mineNames(p)];
    await lockBoard(p, 'all'); await p.reload(); await boardUp(p);
    await p.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('#first .glyph img').waitFor();
    const locked = await seen(), late = await moved(); await unlockBoard(p);
    ok(stuck.join() === '3,true,|Class plant' && locked.face[0] === fresh && locked.face[1] === photos[1] && late && await mineNames(p) === 'Sensory room||Class plant', `a photo with no room for its image keeps its old field and shows. The next open, on a locked board, shows and moves it, into Mine too (${stuck}; ${late}; ${await mineNames(p)})`);

    // ---- Board history's Go back to a version with the old photos moves them too, and Mine has each once.
    const at = await p.evaluate(async ([k, d]) => { const B = window.__board21; B.state.data.set(k, d); await B.writer.put(`data:${B.state.boardId}:${k}`, 'data', d); return B.history.capture('manual', { label: 'Old photos' }); }, [k, OLD]);
    await ftPut(p, k, { first: { id: 'math' }, then: { id: 'snack' }, firstDone: false, thenDone: false, undo: [], day: null, recent: [], pairs: [] }); await p.waitForTimeout(400);
    const emptyNow = !(await saved()).mine; await p.evaluate(id => window.__board21.history.restore(id, {}), at);
    const again = await moved(), f4 = await seen();
    ok(emptyNow && again && f4.face[0] === photos[0] && await mineNames(p) === 'Sensory room||Class plant', `Go back brings the cards back, and their photos move (${again}; ${await mineNames(p)})`);
    ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await ctx.close();

    // ---- Two Board Sync devices with the same window, not moved on either yet, each open it: no clash, no copy, no
    // message, the same content, and one of each photo in Mine.
    const errs = [], D1 = await syncDev(browser, 'the laptop', errs), D2 = await syncDev(browser, 'the smartboard', errs);
    try {
      for (const D of [D1, D2]) await D.p.evaluate(() => { window.__board21.images.can = () => false; });   // (as an older release, which moves none)
      const ik = await addWin(D1.p, 'first-then-board');
      await ftPut(D1.p, ik, OLD); await D1.p.waitForTimeout(400);
      await linkFolder(D1.p); await deliver(D1.p, D2.p); await linkFolder(D2.p); await exchange(D1, D2);
      const wid = await D1.p.evaluate(ik => window.__board21.state.insts.get(ik).wid, ik), ik2 = await ikOf(D2.p, wid), before = [old(await saved(D1.p, ik)), old(await saved(D2.p, ik2))];
      for (const D of [D1, D2]) { await D.p.reload(); await boardUp(D.p); await syncWaits(D.p); await hear(D.p); }
      const each = [await moved(D1.p, ik), await moved(D2.p, ik2)];
      for (const D of [D1, D2]) await linkFolder(D.p);   // (the stand-in folder is picked again after a reload)
      await exchange(D1, D2); await exchange(D1, D2);
      const file = await ownJSON(D1.p), wrote = !!file && JSON.stringify(file).includes('"moved":1') && file.sync.v === 5;
      const [a, b] = [await saved(D1.p, ik), await saved(D2.p, ik2)], copies = (await copiesOf(D1.p)).length + (await copiesOf(D2.p)).length, said = (await heard(D1.p)).concat(await heard(D2.p)), mine = [await mineNames(D1.p), await mineNames(D2.p)];
      ok(before.join() === '3,3' && each.every(Boolean) && wrote && !copies && JSON.stringify(a) === JSON.stringify(b) && !old(a), `each device moves the same window, with no copy and the same content (${before}; ${each}; ${wrote}; ${copies} copies)`);
      ok(mine[0] === '|Class plant|Sensory room' && mine[1].split('|').sort().join() === mine[0].split('|').sort().join() && !said.length, `Mine has one of each photo on both, and neither device says anything (${mine.join(' / ')}; ${said.join(' | ') || 'nothing said'})`);
    } finally { await D1.c.close(); await D2.c.close(); }
    ok(!errs.length, 'no page errors on the two devices' + (errs.length ? ': ' + errs.join(' | ') : ''));
  }],
  ['First/Then: the student chooses Then (Choices in the picker, small pictures on Then, the choices across the window, a double touch, Start over, Clear each day, Undo, a pair, a locked board, older content, every size and language, and Board Sync)', async (browser) => {
    const errors = [];
    const part = async (name, fn) => { try { await fn(); } catch (err) { ok(false, `${name}: crashed: ${(err && err.stack) || err}`); } };
    // The Chromebook board (zoom about 0.57), a 540 × 360 window, English, light.
    const { ctx, p, k } = await ftBoard(browser, errors);
    const CARDS = pictureCards(), EN = wordsOf('first-then-board', 'en'), nameOf = (key, W = EN) => W.t(CARDS.find(c => c.key === key).word);
    const F = (pg = p, ik = k) => pg.frameLocator(`.win[data-ikey="${ik}"] iframe`);
    const saved = (pg = p, ik = k) => pg.evaluate(k => window.__board21.state.data.get(k) || null, ik);
    const choose = async id => { await p.click(`.win[data-ikey="${k}"] .win-label`); await p.waitForSelector('#menu.open'); await p.click(`#menu [data-id="${id}"]`); await p.waitForTimeout(400); };
    const title = () => p.locator(`.win[data-ikey="${k}"] .win-label .sub`).textContent();
    // What shows: the picker (its Choices switch, the hint, the cards ticked, and the THEN slot's name), the Then card
    // (what a screen reader hears, its name, lit or done, and its small pictures, ▣ for a photo), and the choices across
    // the window (their band's word, lit or not, and each card: its key, the name it shows, and its picture), the focus,
    // whether a card or a choice shows the focus ring, and what was said. edged: each ticked card keeps its own edge
    // inside the accent ring.
    const look = (pg = p, ik = k) => F(pg, ik).locator('html').evaluate(() => {
      const $ = id => document.getElementById(id), vis = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
      const R = e => { const q = e.getBoundingClientRect(); return { l: q.left, t: q.top, r: q.right, b: q.bottom, w: q.width, h: q.height }; };
      const picOf = el => { const im = el && el.querySelector('img'); return im ? '▣' : el ? el.textContent.trim() : ''; };
      const m = $('picker-modal'), th = $('then'), ch = $('chooser'), sw = $('choices-switch');
      const lit = el => { const i = document.createElement('i'); i.style.background = 'var(--band)'; el.appendChild(i); const want = getComputedStyle(i).backgroundColor; i.remove(); return getComputedStyle(el).backgroundColor === want; };
      const colorOf = (el, v) => { const i = document.createElement('i'); i.style.color = v; el.appendChild(i); const c = getComputedStyle(i).color; i.remove(); return c; };
      const ticked = [...m.querySelectorAll('#aac-grid .aac-tile-btn[aria-pressed="true"]')];
      return {
        picker: m.classList.contains('active') ? { sw: vis(sw) ? sw.getAttribute('aria-checked') : null, hint: vis($('choices-hint')) ? $('choices-hint').textContent : '',
          ticked: ticked.map(b => b.dataset.key), slot: $('pick-then').querySelector('.pick-name').textContent,
          edged: ticked.every(b => getComputedStyle(b).borderTopColor === colorOf(b, 'var(--tile-border)') && getComputedStyle(b).boxShadow.includes(colorOf(b, 'var(--b21-accent, #2563eb)'))) } : null,
        then: { label: th.getAttribute('aria-label'), name: th.querySelector('.name').textContent, now: th.classList.contains('now'), done: th.classList.contains('done'),
          minis: [...th.querySelectorAll('.minis .mini')].filter(vis).map(e => Object.assign(R(e), { pic: picOf(e) })), pic: R(th.querySelector('.pic')) },
        chooser: vis(ch) ? { word: ch.querySelector('.ch-word').innerText, lit: lit(ch.querySelector('.ch-band')), label: ch.getAttribute('aria-label'),
          tiles: [...ch.querySelectorAll('.choice')].map(b => Object.assign(R(b), { key: b.dataset.key, name: vis(b.querySelector('.ch-name')) ? b.querySelector('.ch-name').textContent : '', pic: picOf(b.querySelector('.ch-pic')) })) } : null,
        focus: document.activeElement ? document.activeElement.dataset.key || document.activeElement.id : '', ring: !!document.querySelector('.card:focus-visible, .choice:focus-visible'), said: $('said').textContent };
    }).catch(() => ({ picker: null, then: {}, chooser: null }));
    // The Then card's small pictures: inside its picture's room, the same size, in one row or one column, and apart.
    const minisBad = th => {
      const m = th.minis || [], bad = [];
      for (const x of m) if (x.l < th.pic.l - 0.5 || x.r > th.pic.r + 0.5 || x.t < th.pic.t - 0.5 || x.b > th.pic.b + 0.5) bad.push(`${x.pic} outside`);
      for (let i = 1; i < m.length; i++) {
        if (Math.abs(m[i].w - m[0].w) > 0.5 || Math.abs(m[i].h - m[0].h) > 0.5) bad.push('not the same size');
        if (!(m[i - 1].r <= m[i].l + 0.5 || m[i - 1].b <= m[i].t + 0.5)) bad.push('overlapping');
      }
      if (m.length > 1 && !m.every(x => Math.abs(x.t - m[0].t) < 0.5) && !m.every(x => Math.abs(x.l - m[0].l) < 0.5)) bad.push('not in a line');
      return bad;
    };
    // The choices' room: each card 48 px or more and inside the window, no word under 14 px or cut, each picture inside
    // its card with its name right under it, no farther than the name's size, and nothing under the board's ▦, clock, or
    // padlocks.
    const room = async (pg, ik) => {
      const r = await F(pg, ik).locator('html').evaluate(() => {
        const R = e => e.getBoundingClientRect(), bad = [], vis = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const whole = e => { const g = document.createRange(), r = R(e), fs = parseFloat(getComputedStyle(e).fontSize); g.selectNodeContents(e); return e.scrollWidth <= e.clientWidth + 1 && [...g.getClientRects()].every(q => q.left >= r.left - 0.5 && q.right <= r.right + 0.5 && q.top >= r.top - 0.15 * fs && q.bottom <= r.bottom + 0.15 * fs); };
        const ch = document.getElementById('chooser');
        if (!vis(ch)) return { bad: ['the choices aren’t open'], names: [] };
        for (const b of ch.querySelectorAll('.choice')) {
          const q = R(b), pic = R(b.querySelector('.ch-pic')), what = b.dataset.key;
          if (q.width < 47.5 || q.height < 47.5) bad.push(`${what} ${q.width.toFixed(0)} × ${q.height.toFixed(0)}`);
          if (q.left < -0.5 || q.top < -0.5 || q.right > innerWidth + 0.5 || q.bottom > innerHeight + 0.5) bad.push(`${what} outside the window`);
          if (pic.left < q.left - 0.5 || pic.right > q.right + 0.5 || pic.top < q.top - 0.5 || pic.bottom > q.bottom + 0.5) bad.push(`${what}’s picture past its card`);
          const nm = b.querySelector('.ch-name'), e = b.querySelector('.ch-pic .e'), drawn = R(e.querySelector('img') || e), gap = R(nm).top - drawn.bottom;
          if (vis(nm) && gap > parseFloat(getComputedStyle(nm).fontSize) + 0.5) bad.push(`${what}’s name ${gap.toFixed(0)} px under its picture`);
        }
        for (const e of [...ch.querySelectorAll('.ch-word, .ch-name')].filter(vis)) {
          const fs = parseFloat(getComputedStyle(e).fontSize);
          if (fs < 13.95) bad.push(`${e.textContent} at ${fs} px`);
          if (!whole(e)) bad.push('cut: ' + e.textContent);
        }
        return { bad, names: [...ch.querySelectorAll('.choice')].map(b => vis(b.querySelector('.ch-name')) ? b.querySelector('.ch-name').textContent : ''), size: innerWidth + ' × ' + innerHeight };
      });
      const under = await pg.evaluate(ik => {
        const f = document.querySelector(`.win[data-ikey="${ik}"] iframe`), r = f.getBoundingClientRect(), z = r.width / f.clientWidth, d = f.contentDocument;
        return [...d.querySelectorAll('#chooser .choice, #chooser .ch-band')].flatMap(el => {
          const b = el.getBoundingClientRect(), x = r.left + b.left * z, y = r.top + b.top * z, w = b.width * z, h = b.height * z;
          return [...document.querySelectorAll('.picker-btn, .corner-clock, .lock-pad')].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden')
            .filter(e => { const m = e.getBoundingClientRect(); return Math.min(m.right, x + w) - Math.max(m.left, x) > 0.5 && Math.min(m.bottom, y + h) - Math.max(m.top, y) > 0.5; }).map(e => 'under ' + e.className);
        });
      }, ik);
      r.bad = r.bad.concat(under);
      return r;
    };
    const pending = (choices, more = {}) => Object.assign({ first: { id: 'math' }, then: { id: choices[0] }, firstDone: false, thenDone: false, undo: [], day: ftDay(), recent: [], pairs: [], choices, chosen: false }, more);
    const opened = async (pg = p, ik = k) => { let a = null; await eventually(async () => !!(a = await look(pg, ik)).chooser); return a; };
    const closed = async (pg = p, ik = k) => { let a = null; await eventually(async () => !(a = await look(pg, ik)).chooser); return a; };
    let PHOTO = '';

    // ---- 1. Choices in the picker for Then: off until the teacher turns it on, with the Then card ticked. Each tap ticks
    // or unticks a card, 3 at most, and the picker stays open. Two or three ticked are saved as choices, the first one on
    // Then. A teacher's photo card is one like any. Off again, Then keeps the card it shows.
    await part('Choices in the picker', async () => {
      const photo = await drawPic(p, 400, 300, 'image/webp', { noise: 15, q: 0.85 });
      PHOTO = 'data:image/webp;base64,' + photo.toString('base64');
      await ftPut(p, k, { first: { id: 'math' }, then: { id: 'tablet' }, firstDone: false, thenDone: false, undo: [], day: ftDay(), recent: ['tablet', 'blocks', 'bubbles', 'mine-room1'], pairs: [],
        mine: [{ key: 'mine-room1', name: 'Sensory room' }], 'pic:mine-room1': PHOTO });
      await eventually(async () => (await look()).then.name === nameOf('tablet'));
      await ftTap(p, k, '.pen[data-pen="then"]');
      await eventually(async () => !!(await look()).picker);
      // (400 ms: the next tap isn't a double touch. The mouse moves off, so no card shows its hover edge.)
      const tile = async key => { await F().locator(`#aac-grid .aac-tile-btn[data-key="${key}"]`).first().click(); await p.mouse.move(1, 1); await p.waitForTimeout(400); };
      const flip = async () => { await F().locator('#choices-switch').click(); await p.waitForTimeout(400); };
      const a = await look();
      await flip();
      const b = await look(), s0 = await saved();
      await tile('blocks');
      let s2 = null;
      await eventually(async () => JSON.stringify((s2 = await saved()).choices) === '["tablet","blocks"]');
      const c = await look();
      await tile('bubbles'); await tile('mine-room1');
      const s3 = await saved(), d = await look();
      await tile('tablet'); await tile('mine-room1');
      let s4 = null;
      await eventually(async () => JSON.stringify((s4 = await saved()).choices) === '["blocks","bubbles","mine-room1"]');
      const e = await look();
      ok(a.picker && a.picker.sw === 'false' && !a.picker.hint && !a.picker.ticked.length && b.picker.sw === 'true' && b.picker.hint === EN.t('choices.hint') && JSON.stringify(b.picker.ticked) === '["tablet"]' && !('choices' in s0) &&
        JSON.stringify(c.picker.ticked) === '["tablet","blocks"]' && c.picker.slot === EN.t('choices') && JSON.stringify(d.picker.ticked) === '["tablet","blocks","bubbles"]' && JSON.stringify(e.picker.ticked) === '["blocks","bubbles","mine-room1"]' && d.picker.edged && e.picker.edged,
        `the picker for Then has Choices, off; on, it says “${b.picker && b.picker.hint}” and ticks the Then card; each tap ticks a card, three at most, a tap on a ticked one unticks it, each ticked card keeps its own edge inside the accent ring, and the THEN slot says “${c.picker && c.picker.slot}” (${JSON.stringify([a.picker, b.picker, c.picker, d.picker, e.picker].map(x => x && [x.sw, x.ticked.join(), x.edged]))})`);
      ok(JSON.stringify(s2.then) === JSON.stringify({ id: 'tablet', label: nameOf('tablet'), icon: '📱', category: 'Reward' }) && s2.chosen === false && JSON.stringify(s3.choices) === '["tablet","blocks","bubbles"]' &&
        s4.then.id === 'blocks' && s4.chosen === false && !!e.picker,
        `two cards are saved as choices, chosen false, and Then holds the first, whole, so an older release shows it; a fourth tap changes nothing, and the picker stays open (${JSON.stringify([s2.choices, s2.then, s3.choices, s4.choices, s4.then.id])})`);
      await flip();
      let s5 = null, f = null;
      await eventually(async () => { s5 = await saved(); f = await look(); return !('choices' in s5) && f.picker.sw === 'false'; });
      await flip(); await tile('bubbles'); await tile('mine-room1');
      await eventually(async () => JSON.stringify((await saved()).choices) === '["blocks","bubbles","mine-room1"]');
      await F().locator('#picker-close').click();
      await eventually(async () => !(await look()).picker);
      await p.waitForTimeout(400);   // (the window gives back the picker's room, and the face fits it at the next frame)
      ok(s5.then.id === 'blocks' && !('chosen' in s5) && !f.picker.ticked.length, `Choices off again saves no choices, and Then keeps Building blocks (${JSON.stringify({ then: s5.then.id, keys: Object.keys(s5) })})`);
    });

    // ---- 2. The Then card shows the choices' pictures, small and side by side, with no name. Screen readers hear them.
    // 3. A tap on Then opens them across the window under a lit THEN band, before First is done too. A pick fills Then,
    // and the window goes back to two cards. Then waits for First, as before.
    await part('a tap opens the choices, and a pick fills Then', async () => {
      const a = await look(), t0 = await title(), s0 = await saved();
      await ftTap(p, k, '#then');
      const b = await opened(), s1 = await saved();
      await p.waitForTimeout(400);
      await ftTap(p, k, '#chooser .choice[data-key="bubbles"]');
      await closed(); await p.waitForTimeout(300);
      const c = await look(), s2 = await saved();
      ok(a.then.minis.map(x => x.pic).join(' ') === '🧱 🫧 ▣' && !minisBad(a.then).length && a.then.name === '' && !a.then.now &&
        a.then.label === EN.t('say.choose', { cards: 'Building blocks, Bubble popping, or Sensory room' }) && t0 === 'First: Math',
        `Then shows the three pictures, small and side by side, no name, and screen readers hear “${a.then.label}” (${JSON.stringify(a.then.minis.map(x => [x.pic, Math.round(x.l), Math.round(x.t), Math.round(x.w)]))}; ${minisBad(a.then).join(', ')})`);
      ok(!!b.chooser && b.chooser.word === EN.t('then').toUpperCase() && b.chooser.lit && b.chooser.tiles.map(x => `${x.key} ${x.pic} ${x.name}`).join(' | ') === `blocks 🧱 ${nameOf('blocks')} | bubbles 🫧 ${nameOf('bubbles')} | mine-room1 ▣ Sensory room` &&
        b.focus === 'chooser' && !b.ring && JSON.stringify(s1) === JSON.stringify(s0),
        `a tap on Then, First not done, opens the choices under a lit ${b.chooser && b.chooser.word} band, each a picture and its name, the focus on the choices with no ring on any, and saves nothing (${JSON.stringify(b.chooser && b.chooser.tiles.map(x => x.key + ' ' + x.name))}; focus ${b.focus}, ring ${b.ring})`);
      ok(!c.chooser && s2.then.id === 'bubbles' && s2.chosen === true && JSON.stringify(s2.choices) === JSON.stringify(s0.choices) && s2.undo.length === s0.undo.length + 1 && c.then.name === nameOf('bubbles') && !c.then.minis.length && c.said === 'Then, Bubble popping',
        `a pick fills Then with Bubble popping, saved as chosen with one Undo step, and the window shows two cards again (${JSON.stringify({ then: s2.then.id, chosen: s2.chosen, undo: s2.undo.length, said: c.said })})`);
      await p.waitForTimeout(400);
      await ftTap(p, k, '#then');
      await p.waitForTimeout(500);
      const d = await look();
      ok(!d.chooser && d.said === 'First, Math' && JSON.stringify(await saved()) === JSON.stringify(s2), `once chosen, a tap on Then waits for First, as before (“${d.said}”)`);
    });

    // ---- 4. A double touch is one tap: the touch that opens the choices picks none, and the touch that picks one marks
    // nothing on the card under it. A tap outside the choices closes them. From the keyboard, Enter opens them, Tab moves
    // between them, Escape closes them, and Enter picks one.
    await part('a double touch, a tap outside, and the keyboard', async () => {
      const { ctx: tc, p: tp, k: tk } = await ftBoard(browser, errors, false, true);
      try {
        const touch = async sel => { const at = await ftAt(tp, tk, sel); await tp.touchscreen.tap(at.x, at.y); return at; };
        const twice = async sel => { const at = await touch(sel); await tp.waitForTimeout(100); await tp.touchscreen.tap(at.x, at.y); await tp.waitForTimeout(700); };
        await ftPut(tp, tk, pending(['tablet', 'blocks', 'bubbles']));
        await eventually(async () => (await look(tp, tk)).then.minis.length === 3);
        await tp.waitForTimeout(400);
        await twice('#then');
        const a = await look(tp, tk), s1 = await saved(tp, tk);
        await twice('#chooser .choice:first-child');   // (iPad / tablet, over the FIRST card once the choices close)
        const b = await look(tp, tk), s2 = await saved(tp, tk);
        ok(!!a.chooser && !s1.chosen && !b.chooser && s2.then.id === 'tablet' && s2.chosen === true && s2.firstDone === false && s2.undo.length === 1,
          `a double touch on Then opens the choices and picks none, and a double touch on a choice picks it and marks nothing under it (${JSON.stringify([!!a.chooser, s1.chosen, !!b.chooser, s2.then.id, s2.chosen, s2.firstDone, s2.undo.length])})`);
        await ftPut(tp, tk, pending(['tablet', 'blocks', 'bubbles']));
        await eventually(async () => (await look(tp, tk)).then.minis.length === 3);
        await tp.waitForTimeout(400);
        await touch('#then'); await tp.waitForTimeout(400); const o = await opened(tp, tk);
        await touch('#chooser .ch-band');
        const c = await closed(tp, tk), s3 = await saved(tp, tk);
        ok(!o.ring && !c.chooser && s3.chosen === false && c.then.minis.length === 3 && !c.ring,
          `a touch on Then opens the choices with no focus ring on any, and a tap outside closes them, picks none, and leaves no ring on Then (${JSON.stringify([o.focus, o.ring, c.focus, c.ring])})`);
      } finally { await tc.close(); }
      await ftPut(p, k, pending(['tablet', 'blocks', 'bubbles']));
      await eventually(async () => (await look()).then.minis.length === 3);
      await F().locator('#then').focus();
      await p.keyboard.press('Enter');
      const keys = [(await opened()).focus];
      await p.keyboard.press('Tab'); keys.push((await look()).focus);
      await ftPut(p, k, pending(['tablet', 'blocks', 'snack']));   // (another device changes the choices: the keyboard keeps its place)
      await eventually(async () => ((await look()).chooser || { tiles: [] }).tiles.some(x => x.key === 'snack')); keys.push((await look()).focus);
      await p.keyboard.press('Escape'); const e = await closed(); keys.push(e.focus);
      await p.keyboard.press('Enter'); await opened(); await p.waitForTimeout(400);
      await p.keyboard.press('Tab'); await p.keyboard.press('Enter');
      const f = await closed();
      let s = null;
      await eventually(async () => (s = await saved()).chosen === true);   // (the board has the save a moment after the choices close)
      ok(keys.join(' › ') === 'tablet › blocks › blocks › then' && s.then.id === 'blocks' && s.chosen === true && f.focus === 'then',
        `from the keyboard: Enter on Then opens the choices, Tab moves to the next, which keeps the focus when another device changes the choices, Escape closes them, and Enter picks one, the focus back on Then (${keys.join(' › ')}; ${s.then.id}, ${f.focus})`);
    });

    // ---- 5. Start over and Clear each day open the choice again, the first choice back on Then. Undo takes a pick back,
    // and takes back Choices turned on. A pair sets one card on Then, and Save this pair waits while Choices is on.
    await part('Start over, Clear each day, Undo, and a pair', async () => {
      const all = pending(['blocks', 'bubbles', 'tablet'], { then: { id: 'tablet' }, chosen: true, firstDone: true, thenDone: true });
      await ftPut(p, k, all);
      await eventually(async () => (await look()).then.done);
      await choose('startOver');
      let s = null, a = null;
      await eventually(async () => { s = await saved(); a = await look(); return s.chosen === false && a.then.minis.length === 3; });
      await ftPut(p, k, Object.assign({}, all, { day: ftDay(-1) }));
      let b = null;
      await eventually(async () => (b = await look()).then.minis.length === 3);
      ok(s.then.id === 'blocks' && !s.firstDone && !s.thenDone && a.then.label === EN.t('say.choose', { cards: 'Building blocks, Bubble popping, or iPad / tablet' }) && b.then.minis.length === 3 && !b.then.done,
        `Start over takes both checks off and opens the choice again, Building blocks back on Then, and so does a new day with Clear each day (${JSON.stringify({ then: s.then.id, chosen: s.chosen, minis: [a.then.minis.length, b.then.minis.length] })})`);
      await ftPut(p, k, pending(['blocks', 'bubbles', 'tablet']));
      await eventually(async () => (await look()).then.minis.length === 3);
      await p.waitForTimeout(400);
      await ftTap(p, k, '#then'); await opened(); await p.waitForTimeout(400);
      await ftTap(p, k, '#chooser .choice[data-key="tablet"]'); await closed();
      await eventually(async () => (await saved()).chosen === true);
      await choose('undo');
      let c = null;
      ok(await eventually(async () => { s = await saved(); c = await look(); return s.chosen === false && s.then.id === 'blocks' && c.then.minis.length === 3; }), `Undo takes the pick back, and the choices show on Then again (${JSON.stringify(s && { then: s.then.id, chosen: s.chosen })})`);
      await ftPut(p, k, { first: { id: 'math' }, then: { id: 'tablet' }, firstDone: false, thenDone: false, undo: [], day: ftDay(), recent: ['tablet', 'blocks'], pairs: [['math', 'snack']] });
      await eventually(async () => (await look()).then.name === nameOf('tablet'));
      await ftTap(p, k, '.pen[data-pen="then"]'); await eventually(async () => !!(await look()).picker);
      await F().locator('#choices-switch').click(); await p.waitForTimeout(400);
      await F().locator('#aac-grid .aac-tile-btn[data-key="blocks"]').first().click();
      await eventually(async () => !!(await saved()).choices);
      const m = await ftMenuOf(p, k);
      await choose('undo');   // (from the menu, while the picker is open)
      let u = null;
      const undone = await eventually(async () => { s = await saved(); u = await look(); return !s.choices && s.then.id === 'tablet' && !!u.picker && u.picker.sw === 'false' && !u.picker.ticked.length; });
      await F().locator('#aac-grid .aac-tile-btn[data-key="blocks"]').first().click();
      const plain = await eventually(async () => { s = await saved(); return s.then.id === 'blocks' && !s.choices && !(await look()).picker; });
      if ((await look()).picker) { await F().locator('#picker-close').click(); await eventually(async () => !(await look()).picker); }
      ok(undone && plain && /Save this pair \(off\)/.test(m), `Undo from the menu, with the picker open, takes back Choices turned on and shows the switch off, so the next tap picks one card for Then; Save this pair waits while Choices is on (${JSON.stringify({ choices: s && s.choices, then: s && s.then.id, picker: u && u.picker && [u.picker.sw, u.picker.ticked.join()] })}; ${m.split(' | — | ')[1]})`);
      await ftPut(p, k, Object.assign(pending(['blocks', 'bubbles']), { pairs: [['math', 'snack']] }));
      await eventually(async () => (await look()).then.minis.length === 2);
      await choose('pair:1');
      let d = null;
      ok(await eventually(async () => { s = await saved(); d = await look(); return !s.choices && s.then.id === 'snack' && d.then.name === nameOf('snack'); }), `a pair sets one card on Then, and Choices is off (${JSON.stringify(s && { choices: s.choices, then: s.then.id })})`);
    });

    // ---- 6. A locked board: Widgets still work lets the student choose. Lock everything doesn't.
    await part('a locked board', async () => {
      await ftPut(p, k, pending(['blocks', 'bubbles']));
      await eventually(async () => (await look()).then.minis.length === 2);
      await lockBoard(p, 'widgets');
      await ftTap(p, k, '#then'); const a = await opened(); await p.waitForTimeout(400);
      await ftTap(p, k, '#chooser .choice[data-key="bubbles"]'); await closed();
      let s = null;
      const chose = await eventually(async () => (s = await saved()).chosen === true && s.then.id === 'bubbles');
      await unlockBoard(p);
      await ftPut(p, k, pending(['blocks', 'bubbles']));
      await eventually(async () => (await look()).then.minis.length === 2);
      await lockBoard(p, 'all');
      const before = JSON.stringify(await saved());
      await ftTap(p, k, '#then'); await p.waitForTimeout(600);
      const b = await look(), after = JSON.stringify(await saved());
      await unlockBoard(p);
      ok(!!a.chooser && chose && !b.chooser && before === after, `Widgets still work: a tap on Then opens the choices and a pick fills it. Lock everything: nothing opens (${JSON.stringify({ opened: !!a.chooser, chose, locked: !!b.chooser })})`);
    });

    // ---- 7. Delete card in My cards takes the card out of the choices. Where the student had chosen it, the choice
    // opens again.
    await part('Delete the chosen card', async () => {
      await ftPut(p, k, pending(['blocks', 'bubbles', 'mine-room1'], { then: { id: 'mine-room1' }, chosen: true, mine: [{ key: 'mine-room1', name: 'Sensory room' }], 'pic:mine-room1': PHOTO }));
      await eventually(async () => (await look()).then.name === 'Sensory room');
      await ftTap(p, k, '.pen[data-pen="then"]'); await eventually(async () => !!(await look()).picker);
      await F().locator('.filter-tab-btn[data-cat="Mine"]').click(); await p.waitForTimeout(150);
      await F().locator('.mine-edit[data-key="mine-room1"]').click();
      await F().locator('#card-delete').click();
      await F().locator('#card-ask-delete').click();
      let s = null, a = null;
      await eventually(async () => JSON.stringify((s = await saved()).choices) === '["blocks","bubbles"]');
      await F().locator('#picker-close').click(); await eventually(async () => !(await look()).picker);
      await eventually(async () => (a = await look()).then.minis.length === 2);
      ok(s.chosen === false && s.then.id === 'blocks' && a.then.minis.length === 2,
        `Delete card takes the chosen card out of the choices, and the choice opens again (${JSON.stringify({ choices: s.choices, chosen: s.chosen, then: s.then.id, minis: a.then.minis.length })})`);
    });

    // ---- 8. Older content. A window saved before Choices shows one card on Then (part 1). A crafted file: the first
    // three cards it knows, once each, and chosen only when true; one card isn't a choice.
    await part('older content', async () => {
      await ftPut(p, k, { first: { id: 'math' }, then: { id: 'ball' }, firstDone: false, thenDone: false, undo: [['math', 'ball', false, false, ['blocks', 'nope'], 'yes'], ['math', 'ball', true, false]], choices: ['blocks', 'nope', 'blocks', 7, 'bubbles', 'tablet', 'ball'], chosen: 'yes' });
      let a = null;
      await eventually(async () => (a = await look()).then.minis.length === 3);
      await ftPut(p, k, { first: { id: 'math' }, then: { id: 'ball' }, firstDone: false, thenDone: false, undo: [], choices: ['blocks'], chosen: false });
      let b = null;
      await eventually(async () => (b = await look()).then.name === nameOf('ball'));
      ok(a.then.minis.map(x => x.pic).join(' ') === '🧱 🫧 📱' && b.then.minis.length === 0, `a crafted file shows its first three known cards, once each, and one card alone is no choice (${a.then.minis.map(x => x.pic).join(' ')}; ${b.then.name})`);
    });

    // ---- 9. Every size: Русский at the smallest window (the choices keep only their pictures), Español at 540 × 360,
    // First done, with the title bar whole, and Українська filling the panel's board at Size 200% with the clock on. The small pictures inside Then; the choices
    // 48 px or more, inside the window, no word under 14 px or cut, and clear of ▦, the clock, and the padlocks. Screen
    // readers hear the list with no comma before “or” in Spanish, Russian, and Ukrainian.
    const noOxford = label => !/,\s+(o|или|або)\s/.test(label) && /\s(o|или|або)\s/.test(label);
    await part('Русский at the smallest window', async () => {
      const RU = wordsOf('first-then-board', 'ru');
      await setLanguage(p, k, 'ru');
      await ftSize(p, k, 280, 200);
      await ftPut(p, k, pending(['blocks', 'bubbles', 'tablet']));
      let a = null;
      await eventually(async () => (a = await look()).then.minis.length === 3);
      await p.waitForTimeout(400);
      await ftTap(p, k, '#then'); const b = await opened(); const r = await room(p, k);
      await p.keyboard.press('Escape'); await closed();
      ok(!minisBad(a.then).length && a.then.label.startsWith(RU.t('say.choose', { cards: '' }).trim()) && noOxford(a.then.label) && b.chooser.word === RU.t('then').toLocaleUpperCase('ru') && r.names.every(n => n === '') && !r.bad.length,
        `Русский at the smallest window: the small pictures inside Then, “${a.then.label}”, and the choices keep only their pictures, whole and inside (${r.size}: ${r.bad.join(', ') || 'fine'}; ${minisBad(a.then).join(', ')})`);
    });
    await part('Español at 540 × 360', async () => {
      await setLanguage(p, k, 'es');
      await ftSize(p, k, 540, 360);
      await ftPut(p, k, pending(['blocks', 'bubbles', 'tablet'], { firstDone: true }));
      let a = null;
      await eventually(async () => (a = await look()).then.minis.length === 3);
      await p.waitForTimeout(400);
      const t = await title(), cut = await p.locator(`.win[data-ikey="${k}"] .win-label .sub`).evaluate(e => e.scrollWidth > e.clientWidth + 1);
      await ftTap(p, k, '#then'); await opened(); const r = await room(p, k);
      await p.keyboard.press('Escape'); await closed();
      ok(noOxford(a.then.label) && r.names.every(n => !!n) && !r.bad.length && t === 'Then: 3 choices' && !cut,
        `Español at 540 × 360, First done: “${a.then.label}”, the choices show their names, whole, and the title bar reads “${t}”${cut ? ', cut' : ', whole'} (${r.bad.join(', ') || 'fine'})`);
      await setLanguage(p, k, 'en');
    });
    await part('Українська filling the panel', async () => {
      const { ctx: pc, p: pp, k: pk } = await ftBoard(browser, errors, true);
      try {
        await setCornerClock(pp, 'on');
        await setLanguage(pp, pk, 'uk');
        await ftSize(pp, pk, 'fill');
        await ftPut(pp, pk, pending(['blocks', 'bubbles', 'tablet'], { firstDone: true }));
        let a = null;
        await eventually(async () => (a = await look(pp, pk)).then.minis.length === 3);
        await pp.waitForTimeout(400);
        await ftTap(pp, pk, '#then'); await opened(pp, pk); const r = await room(pp, pk);
        ok(a.then.now && !minisBad(a.then).length && noOxford(a.then.label) && r.names.every(n => !!n) && !r.bad.length,
          `Українська filling the panel’s board at Size 200%: Then lit with its small pictures, “${a.then.label}”, and the choices with their names, whole, clear of ▦ and the clock (${r.size}: ${r.bad.join(', ') || 'fine'}; ${minisBad(a.then).join(', ')})`);
      } finally { await pc.close(); }
    });
    ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await ctx.close();

    // ---- 10. Board Sync: the laptop's choices show on the smartboard. The smartboard's pick reaches the laptop, and
    // closes the choices open there.
    const errs = [];
    const D1 = await syncDev(browser, 'the laptop', errs), D2 = await syncDev(browser, 'the smartboard', errs);
    try {
      const ik = await addWin(D1.p, 'first-then-board');
      await ftPut(D1.p, ik, pending(['blocks', 'bubbles', 'tablet'])); await D1.p.waitForTimeout(1000);
      await linkFolder(D1.p); await deliver(D1.p, D2.p); await linkFolder(D2.p); await exchange(D1, D2);
      const wid = await D1.p.evaluate(ik => window.__board21.state.insts.get(ik).wid, ik), ik2 = await ikOf(D2.p, wid);
      let a = null;
      await eventually(async () => !!ik2 && (a = await look(D2.p, ik2)).then.minis.length === 3);
      await ftTap(D1.p, ik, '#then'); const b = await opened(D1.p, ik);
      await D2.p.waitForTimeout(400);
      await ftTap(D2.p, ik2, '#then'); await opened(D2.p, ik2); await D2.p.waitForTimeout(400);
      await ftTap(D2.p, ik2, '#chooser .choice[data-key="tablet"]'); await closed(D2.p, ik2);
      await eventually(async () => ((await saved(D2.p, ik2)) || {}).chosen === true);
      await exchange(D1, D2);
      let c = null, s = null;
      const got = await eventually(async () => { s = await saved(D1.p, ik); c = await look(D1.p, ik); return !!s && s.chosen === true && !c.chooser; });
      ok(!!a && a.then.minis.length === 3 && !!b.chooser && got && s.then.id === 'tablet' && c.then.name === nameOf('tablet'),
        `the laptop’s choices show on the smartboard; its pick, iPad / tablet, reaches the laptop and closes the choices open there (${JSON.stringify({ minis: a && a.then.minis.length, then: s && s.then.id, open: !!(c && c.chooser) })})`);
    } finally { await D1.c.close(); await D2.c.close(); }
    ok(errs.length === 0, 'no page errors on the two devices' + (errs.length ? ': ' + errs.join(' | ') : ''));
  }],
  ['District apps (21Sketch, 21DocCam)', async (browser) => {
    // The tests never reach the real sites: every ccsd21.org address gets a stand-in from here, or nothing (and is
    // counted in `stray`). Each stand-in counts the taps that reach it and, on loading, tries what any page from
    // another site could: the SDK's "hello" and a "save" to the board. 21Sketch's (like the real one) keeps every
    // press on its drawing surface to itself, so the keyboard focus never moves into it; 21DocCam's 'load' never
    // comes (an image that never answers, as a page that waits on a video of its own).
    const APPS = { '21sketch': ['21Sketch', 'https://sketchapp.ccsd21.org/'], '21doccam': ['21DocCam', 'https://doccamapp.ccsd21.org/'] };
    const SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-downloads allow-storage-access-by-user-activation';
    const STANDIN = name => `<!doctype html><html><head><meta charset="utf-8"><title>${name} stand-in</title>
<style>html,body{margin:0;height:100%;background:#fde68a;font:700 24px system-ui;color:#1f2937}body{display:grid;place-items:center}canvas{position:fixed;inset:0;width:100%;height:100%}</style></head>
<body><div>${name} stand-in</div>${name === '21Sketch' ? '<canvas id="board"></canvas>' : ''}${name === '21DocCam' ? '<img src="slow.png" alt=""><button style="position:fixed;left:8px;top:8px;width:140px;height:48px">Take a picture</button>' : ''}<script>
window.__taps = 0; addEventListener('pointerdown', e => { window.__taps++; if (e.target.id === 'board') e.preventDefault(); }, true);
try { localStorage.setItem('standin', '${name}'); } catch (e) { /* ignore */ }
parent.postMessage({ b21: 1, type: 'hello' }, '*');
parent.postMessage({ b21: 1, type: 'save', data: { from: '${name}' }, reqId: 1 }, '*');
parent.postMessage({ b21: 1, type: 'window', op: 'maximize', args: [] }, '*');
</script></body></html>`;
    const stray = [], down = new Set();   // down: apps whose site can't be reached
    const standIns = async c => {
      await c.route(/^https?:\/\/([^/]*\.)?(ccsd21\.org|evil\.example)(:\d+)?\//, route => {
        const u = new URL(route.request().url()), id = Object.keys(APPS).find(k => APPS[k][1] === u.origin + '/'), app = APPS[id];
        if (app && down.has(id)) return route.abort('internetdisconnected');
        if (app && u.pathname === '/') return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: STANDIN(app[0]) });
        if (app && u.pathname === '/slow.png') return;   // never answers
        if (app && u.pathname === '/favicon.ico') return route.fulfill({ status: 404, body: '' });
        stray.push(u.href); return route.abort();
      });
    };
    const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
    await standIns(ctx);
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(BASE); await boardUp(page); await freeBoard(page);
    const B = (fn, arg) => page.evaluate(fn, arg);
    const frameOf = (p, id) => p.frames().find(f => f.url() === APPS[id][1]);
    const focused = () => B(() => window.__board21.state.focused);
    const taps = id => frameOf(page, id).evaluate(() => window.__taps);
    const center = async ik => { const r = await page.locator(`.win[data-ikey="${ik}"] .win-body`).boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
    const onTop = (ik, p = page) => center(ik).then(c => p.evaluate(([ik, c]) => { const e = document.elementFromPoint(c.x, c.y); return !!e && e.tagName === 'IFRAME' && e.closest('.win').dataset.ikey === ik; }, [ik, c]));

    // ---- In the Widget Picker, each opens a window showing its own site, sandboxed as any widget is.
    await page.click('.picker-btn.left'); await page.waitForTimeout(200);
    ok(await B(names => names.every(n => Array.from(document.querySelectorAll('.widget-tile')).some(t => t.textContent.trim() === n)), Object.values(APPS).map(a => a[0])), 'the Widget Picker lists 21Sketch and 21DocCam');
    await page.keyboard.press('Escape');
    for (const id of Object.keys(APPS)) { await page.click('.picker-btn.left'); await page.click(`[data-widget="${id}"]`); await page.waitForTimeout(250); }
    await page.waitForTimeout(1500);
    const frames = await B(() => Object.fromEntries(Array.from(document.querySelectorAll('.win iframe')).map(f => [f.closest('.win').dataset.ikey, { src: f.getAttribute('src'), sandbox: f.getAttribute('sandbox'), allow: f.getAttribute('allow').split('; '), name: f.name }])));
    ok(Object.entries(APPS).every(([id, [, url]]) => { const f = frames[id + ':1']; return f && f.src === url && f.sandbox === SANDBOX && f.allow.includes('camera') === (id === '21doccam') && f.allow.includes('fullscreen') && f.allow.includes('clipboard-write') && f.name === ''; }),
      'each opens at its live address, in the same sandbox as every widget, with the camera allowed for 21DocCam only: ' + JSON.stringify(frames));
    ok(await Promise.all(Object.keys(APPS).map(id => frameOf(page, id) && frameOf(page, id).title())).then(t => t.every((x, i) => x === Object.values(APPS)[i][0] + ' stand-in')), 'the windows show the apps (stand-ins here)');
    // No endless loading: the page goes over the spinner, even though 21DocCam's 'load' never comes.
    await B(() => { const b = window.__board21; b.setRect('21sketch:1', { x: 20, y: 20, w: 720, h: 500 }); b.setRect('21doccam:1', { x: 760, y: 370, w: 600, h: 440 }); b.focusWin('21doccam:1'); });
    await page.waitForTimeout(400);
    ok(!(await B(() => document.querySelector('.win[data-ikey="21doccam:1"] .win-loading').classList.contains('done'))) && await onTop('21doccam:1'),
      'a page whose ‘load’ never comes still shows: the spinner is under it, not over it');
    ok(await B(() => document.querySelector('.win[data-ikey="21sketch:1"] .win-loading').classList.contains('done')) && !(await page.locator('.toast').count()), 'no error, and the spinner goes once a page has loaded');
    // The board takes nothing from them (they posted hello, save and maximize when they loaded) and sends them nothing.
    const recs = await B(async () => (await window.__board21.store.getAll()).map(r => r.key));
    ok(await B(() => Array.from(window.__board21.state.wins.values()).every(w => !w.connected && !w.inst.maximized && !window.__board21.state.data.has(w.ikey))) && !recs.some(k => /^(data|conf):.*:21/.test(k)),
      'the board takes no SDK messages from them: never connected, nothing saved, nothing maximized');

    // ---- Taps inside (a page from another site doesn't tell the board it was tapped).
    // Nothing over it: every tap reaches the app at once (two people can draw in 21Sketch and use another window).
    let c = await center('21sketch:1');
    await page.mouse.click(c.x, c.y); await page.waitForTimeout(300);
    ok(await taps('21sketch') === 1 && await onTop('21sketch:1') && await focused() === '21doccam:1', 'a tap inside 21Sketch, behind but with nothing over it, reaches the app at once (the board doesn’t see it)');
    // A tap on one of its buttons moves the focus into it: that the board sees, and brings its window forward.
    await B(() => { window.__board21.focusWin('21sketch:1'); if (document.activeElement) document.activeElement.blur(); }); await page.waitForTimeout(200);
    const btn = await page.locator('.win[data-ikey="21doccam:1"] iframe').boundingBox();
    await page.mouse.click(btn.x + 60, btn.y + 30); await page.waitForTimeout(300);
    ok(await focused() === '21doccam:1' && await taps('21doccam') === 1, 'a tap on a button in 21DocCam reaches it and brings its window to the front');
    // Partly behind another window: the first tap only brings it forward.
    await B(() => { window.__board21.setRect('21doccam:1', { x: 600, y: 300, w: 600, h: 440 }); window.__board21.focusWin('21doccam:1'); });
    await page.waitForTimeout(300);
    await page.mouse.click(c.x, c.y); await page.waitForTimeout(300);
    ok(await focused() === '21sketch:1' && await taps('21sketch') === 1, 'tapping inside 21Sketch while 21DocCam is partly over it brings it to the front; that tap goes no further');
    await page.mouse.click(c.x, c.y); await page.waitForTimeout(300);
    ok(await focused() === '21sketch:1' && await taps('21sketch') === 2 && await onTop('21sketch:1'), 'in front, the next tap reaches the app, with nothing over it');
    await B(() => window.__board21.setRect('21doccam:1', { x: 760, y: 370, w: 600, h: 440 })); await page.waitForTimeout(300);
    c = await center('21doccam:1');
    await page.click('.picker-btn.left'); await page.waitForTimeout(200);
    await page.mouse.click(c.x, c.y); await page.waitForTimeout(300);
    ok(!(await B(() => document.getElementById('panel').classList.contains('open'))) && await taps('21doccam') === 1, 'with the Widget Picker open, a tap on an app closes it (and goes no further)');

    // ---- One window per app: the Widget Picker brings it forward, or opens it again.
    await page.click('.picker-btn.left'); await page.click('[data-widget="21sketch"]'); await page.waitForTimeout(400);
    ok(await page.locator('.win[data-ikey^="21sketch:"]').count() === 1 && await focused() === '21sketch:1' && await page.locator('.win[data-ikey="21sketch:1"].attention').count() === 1,
      'choosing 21Sketch again brings its window forward (and shows which it is) instead of opening a second one');
    await B(() => window.__board21.closeWin('21sketch:1')); await page.waitForTimeout(400);
    await page.click('.picker-btn.left'); await page.click('[data-widget="21sketch"]'); await page.waitForTimeout(800);
    ok(await B(() => Array.from(window.__board21.state.insts.keys()).filter(k => k.startsWith('21sketch:')).join()) === '21sketch:1' && await page.locator('.win[data-ikey="21sketch:1"]').count() === 1, 'closed, it opens again as the same window');
    ok(await page.locator('.toast', { hasText: '21Sketch closed. Open it again' }).count() === 1, 'closing it doesn’t claim the board saved its content');

    // ---- The window menu: open it in a new tab; nothing to reset or go back to.
    await page.click('.win[data-ikey="21sketch:1"] .win-label'); await page.waitForTimeout(250);
    await page.screenshot({ path: OUT + '90-district-apps-light.png' });
    const acts = await B(() => Array.from(document.querySelectorAll('#menu [data-act]')).map(b => b.dataset.act + ':' + b.textContent.trim()));
    ok(JSON.stringify(acts) === JSON.stringify(['maximize:Zoom to fill', 'reload:Refresh 21Sketch', 'own:Open in new tab', 'close:Close']), 'its menu: Zoom to fill, “Refresh 21Sketch”, “Open in new tab”, Close (no Reset…, no Go back…): ' + acts.join(', '));
    const popup = ctx.waitForEvent('page', { timeout: 5000 }).catch(() => null);
    await page.click('#menu [data-act="own"]');
    const pop = await popup;
    if (pop) await pop.waitForLoadState().catch(() => {});
    ok(!!pop && pop.url() === APPS['21sketch'][1] && await pop.evaluate(() => window.opener === null), '“Open in new tab” opens its site in a new tab, cut off from the board');
    if (pop) await pop.close();
    // A window that opened while its site couldn't be reached stays on the browser's error page: Reload loads it again.
    down.add('21doccam');
    await page.click('.win[data-ikey="21doccam:1"] .win-label'); await page.click('#menu [data-act="reload"]'); await page.waitForTimeout(800);
    ok(!frameOf(page, '21doccam') && page.frames().some(f => /^chrome-error:/.test(f.url())), '(while 21DocCam’s site can’t be reached, its window shows the browser’s error page)');
    down.delete('21doccam');
    await page.click('.win[data-ikey="21doccam:1"] .win-label'); await page.click('#menu [data-act="reload"]'); await page.waitForTimeout(800);
    ok(!!frameOf(page, '21doccam') && await frameOf(page, '21doccam').title() === '21DocCam stand-in' && await focused() === '21doccam:1', '“Refresh 21DocCam” in its menu loads it again once the site answers');

    // ---- Settings says the app keeps its own work; deleting the window leaves that work alone.
    await openSettings(page, ['saved']);
    const row = await page.locator('#settings .inst', { hasText: '21Sketch' }).first().innerText();
    ok(/21Sketch keeps its own work on this device/.test(row) && !/\d B|saved/.test(row), 'Settings’ window list says 21Sketch keeps its own work on this device (no size, no “saved”): ' + row.replace(/\n/g, ' '));
    await page.locator('#settings .inst', { hasText: '21DocCam' }).locator('[data-act="inst-delete"]').click(); await page.waitForTimeout(300);
    const delApp = (await page.locator('#modal.open p').innerText()).replace(/\s+/g, ' ');
    ok(/^Its window is deleted from this page\. Your work in 21DocCam isn’t touched\. 21DocCam keeps it on this device\. /.test(delApp), `deleting its window says the window is deleted and the work in 21DocCam isn’t touched (${delApp})`);
    await page.locator('#modal.open .btn', { hasText: 'Cancel' }).click(); await page.waitForTimeout(200);
    // Erase everything and Export don't reach the apps' work, and say so.
    const allNamed = t => Object.values(APPS).every(([name]) => t.includes(name));
    await openSettings(page, ['advanced']);
    await page.click('#settings [data-act="erase"]'); await page.waitForTimeout(300);
    let said = await page.locator('#modal.open').innerText();
    ok(allNamed(said) && /Work in 21Sketch and 21DocCam isn’t erased here\. Clear it in each app\./.test(said), 'Erase everything says the apps keep their own work, which it doesn’t erase: ' + said.replace(/\n/g, ' '));
    await page.locator('#modal.open .btn', { hasText: 'Cancel' }).click(); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    await page.click('.picker-btn.left'); await page.click('[data-ctl="export"]'); await page.waitForTimeout(300);
    said = await page.locator('#modal.open').innerText();
    ok(allNamed(said) && /Work in 21Sketch and 21DocCam isn’t in the file\. Save it in each app\./.test(said), 'so does Export: their work isn’t in the file');
    await page.locator('#modal.open .btn', { hasText: 'Cancel' }).click(); await page.waitForTimeout(200);

    // ---- Exports and Board history keep the window, never content.
    const full = await B(() => window.__board21.buildExport('full')), tpl = await B(() => window.__board21.buildExport('template'));
    const inExp = (e, id) => e.instances.find(i => i.widgetId === id);
    ok(Object.keys(APPS).every(id => { const i = inExp(full, id); return i && i.open && i.rect.w > 0 && i.data === null && i.config === null; }) && Object.keys(APPS).every(id => inExp(tpl, id)) && !/ccsd21/.test(JSON.stringify(full)),
      'a full backup and a template keep each window (where, open), with no content and no address');
    await B(() => window.__board21.history.cfg({ quiet: 300, every: 900, skipOpen: true }));
    const hid = await B(() => window.__board21.history.save('District apps'));
    const hexp = hid && await B(async id => (await window.__board21.history.get(id)).body.exp, hid);
    ok(!!hexp && Object.keys(APPS).every(id => { const i = inExp(hexp, id); return i && i.data === null; }), 'a Board history version keeps the windows too, with no content');

    // ---- A crafted file can't point a window anywhere else: the address comes from the registry only.
    const crafted = JSON.parse(JSON.stringify(full));
    crafted.instances.forEach(i => { if (APPS[i.widgetId]) Object.assign(i, { entry: 'https://evil.example/', src: 'https://evil.example/', url: 'https://evil.example/', data: { entry: 'https://evil.example/' } }); });
    crafted.widgets = [{ id: '21sketch', entry: 'https://evil.example/', external: true }];
    await B(o => window.__board21.applyImport(o, 'replace'), crafted); await page.waitForTimeout(1500);
    const srcs = await B(() => Array.from(document.querySelectorAll('.win iframe')).map(f => f.getAttribute('src')));
    ok(Object.values(APPS).every(([, url]) => srcs.includes(url)) && !srcs.some(s => /evil/.test(s)), 'a crafted .21board file with another address still opens the real ones: ' + srcs.join(' '));
    ok(await B(() => Array.from(window.__board21.state.wins.values()).every(w => !w.connected)), 'and the windows still take no messages (the data it carried is never handed to the app)');

    // ---- "Add to this page" adds no second window of an app the board has.
    const addFile = JSON.parse(JSON.stringify(tpl));
    addFile.instances.push(Object.assign({}, inExp(tpl, '21doccam'), { widgetId: 'dice', n: 1 }), Object.assign({}, inExp(tpl, '21doccam'), { widgetId: '21timer', instance: 1, wid: '21timer@1794460416170', createdAt: 1794460416170 }));
    fs.writeFileSync(OUT + 'district-apps-add.21board', JSON.stringify(addFile));
    await page.setInputFiles('#import-input', OUT + 'district-apps-add.21board'); await page.waitForTimeout(300);
    await page.locator('#modal.open .btn', { hasText: 'Add to this page' }).click(); await page.waitForTimeout(1500);
    const keys = await B(() => Array.from(window.__board21.state.insts.keys()).sort().join());
    ok(keys === '21doccam:1,21sketch:1,dice:1,timer:1' && await page.locator('.toast', { hasText: 'Added 2 windows.' }).count() === 1, 'adding a file with the three apps and Dice adds a Timer and Dice (“Added 2 windows.”): ' + keys);
    await B(() => { window.__board21.closeWin('dice:1', { quiet: true }); window.__board21.closeWin('timer:1', { quiet: true }); }); await page.waitForTimeout(300);

    // ---- Offline: a hint beside the name and once in a toast, never over the app; gone when back online.
    await B(() => { const b = window.__board21; b.openWidget('dice'); b.setRect('dice:1', { x: 1200, y: 20, w: 360, h: 280 }); b.focusWin('21sketch:1'); });
    await page.waitForTimeout(600);
    const subs = () => B(() => Object.fromEntries(Array.from(document.querySelectorAll('.win')).map(w => [w.dataset.ikey, w.querySelector('.sub').textContent])));
    await ctx.setOffline(true); await page.waitForTimeout(800);
    let s = await subs();
    ok(s['21sketch:1'] === 'Offline' && s['21doccam:1'] === 'Offline' && s['dice:1'] !== 'Offline', 'offline, each district app’s title bar says Offline (not other widgets’): ' + JSON.stringify(s));
    const told = page.locator('.toast', { hasText: 'work only if they’re saved on this device' });
    const toldText = await told.count() === 1 ? await told.locator('span').innerText() : '';
    ok(Object.values(APPS).every(([name]) => toldText.includes(name)) && / and /.test(toldText) && /^You’re offline\. .+ work only if they’re saved on this device\.$/.test(toldText), 'and one toast says you’re offline, and they work only if they’re saved on this device: ' + toldText);
    ok(await onTop('21sketch:1'), 'nothing covers the app (it may well work offline)');
    await page.screenshot({ path: OUT + '91-district-apps-offline.png' });
    await ctx.setOffline(false); await page.waitForTimeout(800);
    s = await subs();
    ok(s['21sketch:1'] === '' && s['21doccam:1'] === '' && s['dice:1'] !== 'Offline', 'back online, the hint goes: ' + JSON.stringify(s));

    // ---- Not part of 21Board's offline copy or its release stamp. (Their addresses are on ccsd21.org. CCSD21's school
    // years, widgets/ccsd21.js, are in both, as they should be.)
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    const listed = Object.keys(require('vm').runInNewContext('(' + /\bconst FILES = (\{[^}]*\});/.exec(sw)[1] + ')'));
    ok(stamped() && listed.length > 10 && !listed.some(f => /ccsd21\.org|^https?:/.test(f)), 'the release stamp lists none of their addresses (and matches the files)');
    const ctl = await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 }).then(() => true, () => false);
    const cached = ctl ? await B(async () => { const out = []; for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) out.push(r.url); return out; }) : [];
    ok(ctl && cached.length === listed.length && !cached.some(u => /ccsd21\.org/.test(u)), `the offline copy saves without them (${cached.length} files)`);

    // ---- Dark theme: the board’s chrome follows it; the apps keep their own look.
    await B(() => window.__board21.focusWin('21doccam:1'));
    await setTheme(page, 'dark');
    await page.screenshot({ path: OUT + '92-district-apps-dark.png' });
    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
    await ctx.close();

    // ---- Kiosk on a flat panel (touch): one person draws in 21Sketch while another uses Dice; no “Open in new tab”
    // (a kiosk can’t open tabs).
    const kctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, hasTouch: true });
    await standIns(kctx);
    const k = await kctx.newPage();
    await k.goto(BASE + '?kiosk=yes'); await boardUp(k); await freeBoard(k);
    await k.evaluate(() => { const b = window.__board21; b.openWidget('21sketch'); b.openWidget('dice'); b.setRect('21sketch:1', { x: 20, y: 20, w: 700, h: 480 }); b.setRect('dice:1', { x: 760, y: 20, w: 360, h: 280 }); b.focusWin('dice:1'); });
    await k.waitForTimeout(1500);
    const kr = await k.locator('.win[data-ikey="21sketch:1"] .win-body').boundingBox(), kd = await k.locator('.win[data-ikey="dice:1"] .win-body').boundingBox();
    const ktaps = () => frameOf(k, '21sketch').evaluate(() => window.__taps);
    for (let i = 0; i < 2; i++) {
      await k.touchscreen.tap(kd.x + kd.width / 2, kd.y + kd.height / 2); await k.waitForTimeout(250);
      await k.touchscreen.tap(kr.x + kr.width / 2, kr.y + kr.height / 2); await k.waitForTimeout(250);
    }
    ok(await ktaps() === 2 && await k.evaluate(() => window.__board21.state.focused) === 'dice:1', 'with nothing over 21Sketch, each touch in it reaches the app, however often Dice is touched in between');
    await k.evaluate(() => { const b = window.__board21; b.setRect('dice:1', { x: 600, y: 20, w: 360, h: 280 }); b.focusWin('dice:1'); }); await k.waitForTimeout(300);
    await k.touchscreen.tap(kr.x + kr.width / 2, kr.y + kr.height / 2); await k.waitForTimeout(300);
    ok(await k.evaluate(() => window.__board21.state.focused) === '21sketch:1' && await ktaps() === 2, 'with Dice partly over it, a touch inside 21Sketch brings it to the front');
    await k.tap('.win[data-ikey="21sketch:1"] .win-label'); await k.waitForTimeout(250);
    ok(await k.locator('#menu [data-act="own"]').count() === 0 && await k.locator('#menu [data-act="reload"]').count() === 1 && await k.locator('#menu [data-act="close"]').count() === 1, 'in kiosk mode its menu has “Refresh 21Sketch” but no “Open in new tab”');
    await kctx.close();

    // ---- Opened from disk there is no origin to check messages by: the board still takes none from these apps.
    const fctx = await browser.newContext({ viewport: { width: 1400, height: 860 } });
    await standIns(fctx);
    const fp = await fctx.newPage();
    await fp.goto('file://' + path.join(ROOT, 'index.html').split(path.sep).join('/').replace(/^\/?/, '/')); await fp.waitForTimeout(600); await endWelcome(fp);
    await fp.evaluate(() => { window.__board21.openWidget('21sketch'); window.__board21.openWidget('notes'); }); await fp.waitForTimeout(2000);
    ok(!!frameOf(fp, '21sketch') && await fp.evaluate(() => { const w = window.__board21.state.wins; return !w.get('21sketch:1').connected && !w.get('21sketch:1').inst.maximized && !window.__board21.state.data.has('21sketch:1') && w.get('notes:1').connected; }),
      'opened from disk, Notes connects as usual but 21Sketch’s hello, save and maximize are ignored');
    await fctx.close();
    ok(!stray.length, 'nothing went to the real sites (or anywhere else): ' + stray.join(' '));
  }],

  // Release 2026.11.22-1: Tyler's Yes picks from the Standards Alignment doc. Steps light four rule cells in Amplify's
  // order, ( ), xⁿ √, × ÷, and + −, in place of the PEMDAS letters (6.EE.A.2c). ± leaves 0 alone (6.NS.C.6a). 21Board
  // says "your school Google Drive" where it tells a teacher where their work goes (5:125-AP1 G.3). The Teacher Guide's
  // grade labels follow where the Illinois standards place each skill.
  ['Standards picks: rule cells, ± and 0, school Drive, and grade labels', async (browser) => {
    const errors = [];
    // Each part runs on its own: one that stops early is reported, and the next still runs.
    const part = async (name, fn) => { try { await fn(); } catch (err) { ok(false, `${name}: crashed: ${(err && err.stack) || err}`); } };
    const CELLS = ['( )', 'xⁿ √', '× ÷', '+ −'];
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    // A board with one Calculator, and what to do with it: its keys, its menu, its size, and the Steps row as it shows.
    const calcBoard = async (opts = {}) => {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      const page = await ctx.newPage();
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(BASE); await boardUp(page); await freeBoard(page);
      const ik = await addWin(page, 'calculator');
      await eventually(() => page.evaluate(ik => { const w = window.__board21.state.wins.get(ik); return !!w && w.connected; }, ik));
      await page.waitForTimeout(600);
      const W = page.frameLocator(`.win[data-ikey="${ik}"] iframe`);
      const front = () => page.evaluate(ik => { if (window.__board21.state.focused !== ik) window.__board21.focusWin(ik); }, ik);
      const press = async keys => { await front(); for (const k of keys) await W.locator(`#keys .key[data-key="${k}"]`).click({ timeout: 3000 }); await page.waitForTimeout(200); };
      const choose = async label => {
        await front();
        await page.click(`.win[data-ikey="${ik}"] .win-label`);
        await page.locator('#menu [data-act="widget"]').filter({ has: page.locator('.label', { hasText: new RegExp('^' + label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }) }).click({ timeout: 3000 });
        await page.waitForTimeout(600);
      };
      const setSize = (w, h) => page.evaluate(([ik, w, h]) => window.__board21.setRect(ik, Object.assign({}, window.__board21.state.insts.get(ik).rect, { w, h: h + 40 })), [ik, w, h]).then(() => page.waitForTimeout(700));
      const next = async () => { await W.locator('#next').click(); await page.waitForTimeout(250); };
      // The Steps row: each cell's label as drawn (a <sup> n is ⁿ), which are lit and soft, whether all of it shows, and
      // the rule's words.
      const rules = () => W.locator('html').evaluate(() => {
        const $ = id => document.getElementById(id), row = document.querySelector('#player .rules');
        const label = b => Array.from(b.childNodes).map(n => n.nodeName === 'SUP' ? n.textContent.replace(/n/g, 'ⁿ') : n.textContent).join('').replace(/\s+/g, ' ').trim();
        const out = { cells: [], lit: [], soft: [], words: $('rule').textContent, count: $('count').textContent, cv: $('canvas').getBoundingClientRect().width,
          old: !!document.querySelector('.pemdas') || /\bP\s*E\s*M\s*D\s*A\s*S\b/.test($('player').textContent) };
        if (!row) return out;
        const cells = Array.from(row.children), r = row.getBoundingClientRect(), back = $('back').getBoundingClientRect();
        const x = row.querySelector('i'), sup = row.querySelector('sup');
        return Object.assign(out, {
          cells: cells.map(label), lit: cells.filter(b => b.classList.contains('lit')).map(label), soft: cells.filter(b => b.classList.contains('soft')).map(label),
          aria: row.getAttribute('aria-hidden'), shown: $('player').getClientRects().length > 0 && getComputedStyle(row).visibility !== 'hidden',
          // Every cell whole inside the row, and the row clear of Back.
          fit: cells.every(b => { const c = b.getBoundingClientRect(); return c.width > 0 && c.left >= r.left - 0.5 && c.right <= r.right + 0.5; }) && r.right <= back.left + 0.5 && row.scrollWidth <= row.clientWidth + 0.5,
          room: Math.round((r.right - Math.max(...cells.map(b => b.getBoundingClientRect().right))) * 10) / 10,
          italic: !!x && x.textContent === 'x' && getComputedStyle(x).fontStyle === 'italic', sup: !!x && !!sup && sup.textContent === 'n' && !!sup.closest('b') && sup.closest('b') === x.closest('b'),
          px: parseFloat(getComputedStyle(cells[0]).fontSize)
        });
      });
      return { ctx, page, ik, W, press, choose, setSize, next, rules };
    };
    const show = r => `${r.cells.join(' | ')}; lit ${r.lit.join(' | ') || 'none'}; soft ${r.soft.join(' | ') || 'none'}; “${r.words}”`;

    // ---- 1. The Steps row: four rule cells, lit as each step's rule says.
    await part('Rule cells', async () => {
      const C = await calcBoard();
      let r = await C.rules();
      ok(same(r.cells, CELLS) && r.aria === 'true' && !r.old, `the Steps row has four cells, ( ), xⁿ √, × ÷, and + −, hidden from a screen reader, and no PEMDAS letters (${r.cells.join(' | ')}; aria-hidden ${r.aria})`);
      ok(r.italic && r.sup, `the x is italic and the n a superscript, as the keys draw a and b (italic ${r.italic}, sup ${r.sup})`);
      // 2 + 3 × 4: × ÷, then + −, then none on the answer.
      await C.press(['clear', '2', 'add', '3', 'multiply', '4', 'equals']); await C.next(); r = await C.rules();
      ok(same(r.lit, ['× ÷']) && !r.soft.length && r.words === 'Multiply and divide, left to right', `2 + 3 × 4, step 1: × ÷ lights (${show(r)})`);
      await C.next(); r = await C.rules();
      ok(same(r.lit, ['+ −']) && !r.soft.length && r.words === 'Add and subtract, left to right', `step 2: + − lights (${show(r)})`);
      await C.next(); r = await C.rules();
      ok(same(r.cells, CELLS) && !r.lit.length && !r.soft.length, `the answer lights none (${show(r)})`);
      // (2 + 3) × 4: ( ) lights with + − soft, then × ÷.
      await C.press(['clear', 'open', '2', 'add', '3', 'close', 'multiply', '4', 'equals']); await C.next(); r = await C.rules();
      ok(same(r.lit, ['( )']) && same(r.soft, ['+ −']) && r.words === 'Parentheses first', `(2 + 3) × 4, step 1: ( ) lights, + − soft (${show(r)})`);
      await C.next(); r = await C.rules();
      ok(same(r.lit, ['× ÷']) && !r.soft.length, `step 2: × ÷ lights (${show(r)})`);
      // 2³ and √9: xⁿ √.
      await C.choose('Advanced keys');
      await C.press(['clear', '2', 'power', '3', 'equals']); await C.next(); r = await C.rules();
      ok(same(r.lit, ['xⁿ √']) && !r.soft.length && r.words === 'Exponents and roots', `2³: xⁿ √ lights (${show(r)})`);
      await C.press(['clear', 'sqrt', '9', 'equals']); await C.next(); r = await C.rules();
      ok(same(r.lit, ['xⁿ √']), `√9: xⁿ √ lights (${show(r)})`);
      // √(9 + 16): inside the root, + − soft and nothing on ( ). Then the root.
      await C.press(['clear', 'sqrt', '9', 'add', '1', '6', 'equals']); await C.next(); r = await C.rules();
      ok(!r.lit.length && same(r.soft, ['+ −']) && r.words === 'Inside first', `√(9 + 16), step 1: + − soft, nothing on ( ) (${show(r)})`);
      await C.next(); r = await C.rules();
      ok(same(r.lit, ['xⁿ √']), `step 2, √25: xⁿ √ lights (${show(r)})`);
      // 10% of 50: × ÷.
      await C.press(['clear', '1', '0', 'percent', '5', '0', 'equals']); await C.next(); r = await C.rules();
      ok(same(r.lit, ['× ÷']), `10% of 50: × ÷ lights (${show(r)})`);
      await C.choose('Advanced keys');
      // −(−3): the opposite lights none.
      await C.press(['clear', 'subtract', 'open', 'subtract', '3', 'close', 'equals']); await C.next(); r = await C.rules();
      ok(same(r.cells, CELLS) && !r.lit.length && !r.soft.length && r.words === 'The opposite', `−(−3) lights none (${show(r)})`);
      // An error shows soft: 5 + 3 ÷ (2 − 2), at Can't divide by 0.
      await C.press(['clear', '5', 'add', '3', 'divide', 'open', '2', 'subtract', '2', 'close', 'equals']); await C.next(); await C.next(); r = await C.rules();
      ok(!r.lit.length && same(r.soft, ['× ÷']) && /divide by 0/.test(r.words), `an error shows its cell soft (${show(r)})`);
      await C.ctx.close();
    });

    // ---- 2. The cells fit wherever the letters showed: from a canvas 400 px wide. Below that they hide. Light and dark,
    // and every accent.
    await part('Rule cells: size and colors', async () => {
      const C = await calcBoard();
      await C.press(['clear', '2', 'add', '3', 'multiply', '4', 'equals']); await C.next();
      // The window width where the canvas is first 400 px wide, beside the keys at 600 px tall.
      let at400 = null, below = null;
      for (let w = 696; w <= 712 && !at400; w++) { await C.setSize(w, 600); const r = await C.rules(); if (r.cv >= 400) at400 = [w, r]; else below = [w, r]; }
      ok(!!at400 && at400[1].cv < 401 && at400[1].shown && at400[1].fit, `a canvas ${at400 && at400[1].cv.toFixed(1)} px wide: all four cells show, whole, clear of Back (${at400 && at400[1].room} px to spare)`);
      ok(!!below && below[1].cv < 400 && below[1].cells.length === 4 && !below[1].shown, `a canvas ${below && below[1].cv.toFixed(1)} px wide: they hide, as the letters did (${below && below[1].cells.length} cells)`);
      // The stacked layout, a canvas just over 400 px wide, and big windows.
      for (const [w, h] of [[420, 900], [900, 600], [1300, 640]]) {
        await C.setSize(w, h); const r = await C.rules();
        ok(r.shown && r.fit, `${w} × ${h}, a canvas ${r.cv.toFixed(1)} px wide: the cells fit (${r.room} px to spare, ${(r.px || 0).toFixed(1)} px type)`);
      }
      // At the narrowest canvas that shows them, the four cells.
      {
        await C.setSize(at400 ? at400[0] : 704, 600); const r = await C.rules();
        ok(r.shown && r.fit && same(r.cells, CELLS), `a canvas ${r.cv.toFixed(1)} px wide: the four cells fit (${r.room} px to spare)`);
      }
      await C.setSize(900, 600);
      // Colors: the lit cell, a soft cell, and a plain one read on the canvas, light and dark, in every accent.
      await C.press(['clear', 'open', '2', 'add', '3', 'close', 'multiply', '4', 'equals']); await C.next();
      const inks = () => C.W.locator('html').evaluate(() => {
        const g = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        const over = (c, bg) => { g.clearRect(0, 0, 1, 1); g.fillStyle = bg; g.fillRect(0, 0, 1, 1); g.fillStyle = c; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return `rgb(${d[0]}, ${d[1]}, ${d[2]})`; };
        const card = getComputedStyle(document.getElementById('card')).backgroundColor, theme = document.documentElement.getAttribute('data-b21-theme');
        const one = sel => { const b = document.querySelector(sel); if (!b) return null; b.style.transition = 'none'; const cs = getComputedStyle(b), bg = over(cs.backgroundColor, card); return { fg: over(cs.color, bg), bg }; };
        return { theme, lit: one('.rules b.lit'), soft: one('.rules b.soft'), plain: one('.rules b:not(.lit):not(.soft)') };
      });
      const bad = [];
      for (const theme of ['light', 'dark']) {
        await setTheme(C.page, theme);
        for (const accent of ['blue', 'purple', 'red', 'orange', 'green', 'slate']) {
          await openSettings(C.page, ['bg']); await C.page.click(`#settings [data-act="accent"][data-val="${accent}"]`); await C.page.keyboard.press('Escape'); await C.page.waitForTimeout(400);
          const k = await inks();
          if (!k.lit || !k.soft || !k.plain || k.theme !== theme || contrast(k.lit.fg, k.lit.bg) < 4.5 || contrast(k.soft.fg, k.soft.bg) < 4.5 || contrast(k.plain.fg, k.plain.bg) < 3)
            bad.push(`${theme} ${accent}: ${JSON.stringify(k)}`);
        }
      }
      ok(!bad.length, `light and dark, in all six accents: the lit cell and a soft one read 4.5:1 or more, a plain one 3:1${bad.length ? ': ' + bad.join(' | ') : ''}`);
      await C.ctx.close();
    });

    // ---- 3. ± leaves 0 alone; right after an operator it starts a lone −.
    await part('± and 0', async () => {
      const C = await calcBoard();
      await C.choose('In words');
      const said = [];
      const look = async () => {
        const l = await C.W.locator('html').evaluate(() => {
          const t = id => { const e = document.getElementById(id); if (!e) return ''; const c = e.cloneNode(true); c.querySelectorAll('.ce-anslabel, .ce-cursor, .heq').forEach(n => n.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); };
          return { eq: t('eq'), big: t('big'), x: t('x'), said: t('said'), live: t('live') };
        });
        said.push(l.said, l.live);
        return l;
      };
      const NEG0 = /−\s?0(?:\.0*)?(?![.0-9])/;
      const neg0 = l => [l.eq, l.big, l.x, l.said].some(s => NEG0.test(s));
      await C.press(['clear']); let a = await look();
      await C.press(['negate']); let b = await look();
      ok(same(a, b) && !neg0(b), `AC, then ± changes nothing (${b.eq || b.big})`);
      await C.press(['0']); a = await look(); await C.press(['negate']); b = await look();
      ok(same(a, b) && !neg0(b), `0 ± changes nothing (${b.eq})`);
      await C.press(['point']); a = await look(); await C.press(['negate']); b = await look();
      ok(same(a, b) && !neg0(b) && /0\./.test(b.eq), `0. ± changes nothing (${b.eq})`);
      await C.press(['clear', '5', 'add', 'negate']); b = await look();
      ok(!neg0(b), `5 + ± shows no −0 (${b.eq})`);
      await C.press(['3', 'equals']); b = await look();
      ok(b.eq === '5 + (−3) = 2', `5 + ± 3 = is 2 (${b.eq})`);
      await C.press(['clear', '5', 'add', 'negate', 'negate', '3', 'equals']); b = await look();
      ok(b.eq === '5 + 3 = 8', `5 + ± ± 3 = is 8 (${b.eq})`);
      await C.press(['clear', '5', 'add', 'negate', '3', 'negate', 'equals']); b = await look();
      ok(b.eq === '5 + 3 = 8', `5 + ± 3 ± = is 5 + 3 = 8, as before (${b.eq})`);
      await C.press(['clear', '5', 'add', 'negate', '0', 'equals']); b = await look();
      ok(b.eq === '5 + 0 = 5' && !neg0(b), `5 + ± 0 = is 5 + 0 = 5, with no −0 (${b.eq})`);
      await C.press(['clear', '0', 'point', '5', 'negate', 'backspace', 'backspace', 'equals']); b = await look();
      ok(b.eq === '0 = 0' && !neg0(b), `0.5 ± ⌫ ⌫ = is 0 = 0, with no −0 (${b.eq})`);
      await C.choose('Advanced keys');
      await C.press(['clear', '5', 'multiply', 'negate', '3', 'square', 'equals']); b = await look();
      ok(b.eq === '5 × (−3)2 = 45', `5 × ± 3 a² = is 5 × (−3)² = 45, as before: ± makes the number itself negative (${b.eq}, the 2 a power)`);
      await C.choose('Advanced keys');
      await C.press(['clear', '3', 'negate']); b = await look();
      await C.press(['negate']); const b2 = await look();
      ok(b.eq === '−3' && b2.eq === '3', `3 ± is −3, and 3 ± ± is 3 (${b.eq}, ${b2.eq})`);
      await C.press(['clear', '5', 'subtract', '5', 'equals']); a = await look(); await C.press(['negate']); b = await look();
      ok(a.eq === '5 − 5 = 0' && same(a, b), `an answer of 0, then ±, stays 0 (${b.eq})`);
      ok(!said.some(s => /negative 0(?:\.0*)?(?![.0-9])/.test(s)), `In words never says “negative 0” (${said.filter(Boolean).slice(-3).join(' | ')})`);
      await C.choose('History');
      const hist = await C.W.locator('html').evaluate(() => Array.from(document.querySelectorAll('#hlist .hline')).map(li => [li.textContent, ...Array.from(li.querySelectorAll('[aria-label]')).map(b => b.getAttribute('aria-label'))].join(' ')).join(' | '));
      const z = /−\s?0(?:\.0*)?(?![.0-9])|negative 0(?:\.0*)?(?![.0-9])/.exec(hist);
      ok(/Change 5 \+ 0\b/.test(hist) && !z, `History has 5 + 0, with no −0 (${z ? hist.slice(Math.max(0, z.index - 60), z.index + 20) : hist.split(' | ').filter(l => /\+ 0\b/.test(l)).join(' | ')})`);
      await C.choose('History');
      await C.ctx.close();
    });

    // ---- 4. "your school Google Drive": README, the Teacher Guide, Board Sync's set-up, and Settings › About.
    await part('Drive words', async () => {
      const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8').replace(/\s+/g, ' ');
      // The guide sets every word on screen in bold, so the lines are read without their <b> tags.
      const guide = fs.readFileSync(path.join(ROOT, 'docs', 'teacher-guide', 'page-src.html'), 'utf8').replace(/<\/?b>/g, '').replace(/\s+/g, ' ');
      const OWN = /your own (Google )?Drive|your Drive folder|and your Google Drive|in your own Drive/i;
      ok(!OWN.test(readme), 'README: no “your own Google Drive”');
      const card = id => { const i = guide.indexOf(`id="${id}"`); return i < 0 ? '' : guide.slice(i, guide.indexOf('</article>', i)); };
      const lines = [
        [card('w-name-picker'), 'Names are only stored on your computer, and in your school Google account if Board Sync or Board in Chrome is on.'],
        [card('w-zones-check-in'), 'Counts are only stored on your computer, and in your school Google account if Board Sync or Board in Chrome is on.'],
        [guide, 'Board Sync keeps one board on all your devices, through a folder in your school Google Drive.'],
        [guide, 'With Board Sync, the copy is in a folder you choose in Google Drive.'],
        [guide, 'Settings › Advanced › Back up now saves every page in one .21board file. Keep it in your school Google Drive or on a USB drive.']];
      for (const [where, line] of lines) ok(where.includes(line), `the Teacher Guide: “${line}”`);
      ok(!OWN.test(guide), 'the Teacher Guide never says “your own Google Drive” or “your Google Drive”');
      const app = ['board.js', 'board-words.js', 'board-merge.js', 'index.html'].map(f => fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n').filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n')).join('\n');
      ok(!OWN.test(app), 'board.js, board-words.js, board-merge.js, and index.html say no “your own Google Drive” or “your Drive folder” to a teacher');
      // Board Sync's set-up says it.
      const D = await driveDevice(browser); D.p.on('pageerror', e => errors.push('[sync] ' + e.message));
      await D.p.goto(BASE); await boardUp(D.p);
      await openSettings(D.p);
      await D.p.click('#settings [data-act="link-setup"]'); await D.p.waitForSelector('#sync-setup.open[data-step="start"]');
      const setup = (await D.p.locator('#sync-setup .ss-card').innerText()).replace(/\s+/g, ' ');
      ok(setup.includes('Use one board on your laptop and smartboard. It’s stored in your Google Drive.'), `Board Sync’s set-up: “Use one board on your laptop and smartboard. It’s stored in your Google Drive.” (${setup.slice(0, 160)})`);
      await D.p.locator('#sync-setup .ss-x').click(); await D.p.keyboard.press('Escape'); await D.p.waitForTimeout(300);
      // Settings › About, once linked.
      await linkFolder(D.p, 'the laptop');
      await openSettings(D.p, ['about']);
      const about = (await D.p.locator('#settings .about').innerText()).replace(/\s+/g, ' ');
      ok(about.includes('Your work is stored only on this device and in your school Google Drive.') && !/your Drive folder/.test(about), `Settings › About with Board Sync: “… and in your school Google Drive.” (${about.slice(-90)})`);
      await D.c.close();
    });

    // ---- 5. The Teacher Guide's grade labels follow the standards; the docs name each step's rule, not PEMDAS.
    await part('Grade labels and docs', async () => {
      const guide = fs.readFileSync(path.join(ROOT, 'docs', 'teacher-guide', 'page-src.html'), 'utf8').replace(/<\/?b>/g, '');
      const ideas = id => { const i = guide.indexOf(`id="${id}"`), j = guide.indexOf('<ul class="ideas">', i), k = guide.indexOf('</ul>', j);
        return i < 0 || j < 0 ? [] : Array.from(guide.slice(j, k).matchAll(/<li><span class="grade">([^<]*)<\/span><span>([^<]*)<\/span><\/li>/g)).map(m => [m[1], m[2]]); };
      const want = {
        'w-calculator': [['K–2', 'Choral count. Type 10 + 10, then press = again and again. Grade 2 can try 5 + 5.'], ['3–6', 'Order of operations. Type 2 + 3 × 4, then Next step. Each step lights its rule.'], ['4–5', 'Remainders. Pick With remainders in the Calculator ⌄ menu, then type 17 ÷ 5.'], ['6–7', 'Percent. Turn on Advanced keys in the Calculator ⌄ menu, then type 15 % 80. It shows 15% of 80 = 12.']],
        'w-dice': [['K–2', 'Turn off Show total. Students add, then turn it on to check.'], ['2–3', 'Roll 3 dice. Who can make the biggest three-digit number?'], ['4', 'Roll a D20. Is the number prime, composite, or neither?'], ['4–5', 'Roll 6 dice. Who can make the biggest six-digit number?'], ['6–7', 'Predict the most common total. Then roll 2 dice 30 times and tally.'], ['7', 'Flip 2 coins 30 times. How often do you get one of each?']]
      };
      for (const [id, list] of Object.entries(want)) { const got = ideas(id); ok(same(got, list), `the guide’s ${id.slice(2)} ideas: ${got.map(g => g[0] + ' ' + g[1]).join(' / ')}`); }
      const clock = ideas('w-clock'), hour = clock.find(c => c[1] === 'Teaching with Hour hand only. Read the hour first, then add the minute hand.');
      const gradeKey = g => g.split('–').map(x => x === 'K' ? 0 : +x).concat(g.includes('–') ? [] : [+g]).slice(0, 2);
      const inOrder = clock.every((c, i) => !i || (([a1, b1], [a2, b2]) => a1 < a2 || (a1 === a2 && b1 <= b2))(gradeKey(clock[i - 1][0]), gradeKey(c[0])));
      ok(!!hour && hour[0] === '1' && clock.length >= 5 && inOrder,
        `the guide’s Clock ideas: Hour hand only is grade 1, and the chips run in grade order (${clock.map(c => c[0]).join(', ')})`);
      ok(/\[1, 2, 3, 4, 5, 6\]\.map\(n => \(\{ id: 'count:' \+ n/.test(fs.readFileSync(path.join(ROOT, 'widgets', 'dice', 'index.html'), 'utf8')), 'the Dice rolls up to 6 dice, as the new idea asks');
      // PEMDAS is gone from the widget, the guides, and README. The manual draws the four cells.
      const files = ['widgets/calculator/index.html', 'widgets/calculator/calc-engine.js', 'README.md', 'docs/teacher-guide/page-src.html', 'docs/calculator-manual/page-src.html'];
      const named = files.filter(f => /pemdas/i.test(fs.readFileSync(path.join(ROOT, f), 'utf8')));
      ok(!named.length, `nothing says PEMDAS${named.length ? ': ' + named.join(', ') : ''}`);
      const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8').replace(/\s+/g, ' ');
      const man = fs.readFileSync(path.join(ROOT, 'docs', 'calculator-manual', 'page-src.html'), 'utf8'), manText = man.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
      ok(['( )', '<i>x</i><sup><i>n</i></sup> √', '× ÷', '+ −'].every(c => man.includes(c)) && /class="rules"/.test(man), 'the manual draws the four rule cells in its own steps');
      ok(stamped(), STAMPED);
    });

    if (errors.length) ok(false, 'no page errors: ' + errors.join(' | '));
  }],
  ['To Do: a new list is empty, typing, a tap on the box checks it in the accent, a checked item stays put, the 🎉, Title and Emoji symbols, Uncheck all and Clear checked…, one size for box, emoji, and name, and what it saves', async (browser) => {
    const errors = [];
    const part = async (name, fn) => { try { await fn(); } catch (err) { ok(false, `${name}: crashed: ${(err && err.stack) || err}`); } };
    const { ctx, p, k } = await tdBoard(browser, errors);
    const EN = wordsOf('todo', 'en'), MENU = key => EN.table.board[key].en;
    const LONG = 'Put your library book back on the cart by the door';
    const tap = async i => { await ftTap(p, k, tdBox(i)); await p.waitForTimeout(450); };   // (a second tap within 350 ms is the same tap)
    const custom = async hex => {
      await openSettings(p);
      await p.locator('#set-accent-custom').evaluate((el, hex) => { el.value = hex; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, hex);
      await p.waitForTimeout(500); await p.keyboard.press('Escape'); await p.waitForTimeout(400);
    };

    // ---- 1. A new window: no items, and nothing saved. Add item makes the first item, typing names it, and Enter makes
    // the next one. A long name wraps and is never cut off, at the smallest size and the usual one, and at the smallest
    // size no word breaks in two. ⋯'s menu stays inside the window.
    const MIN = await tdMin(p);
    // A teacher can make To Do 320 px wide, and no narrower.
    await part('the narrowest window', async () => {
      await p.evaluate(k => { const B = window.__board21; B.setMaximized(k, false); B.setRect(k, { x: 40, y: 40, w: 100, h: 340 }); B.focusWin(k); }, k);
      await p.waitForTimeout(500);
      const w = await p.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('html').evaluate(() => innerWidth);
      ok(MIN.w === 320 && w === 320, `To Do can be made 320 px wide, and no narrower (${MIN.w} px in the catalog; ${w} px when asked for 100)`);
    });
    await part('an empty list, typing, and a long name', async () => {
      await ftSize(p, k, 640, 480);
      const broken = [];
      const a = await tdLook(p, k), was = await tdSaved(p, k);
      ok(a.rows.length === 0 && a.add && !was, `a new window shows no items, only Add item, and saves nothing (${tdNames(a) || 'no items'}; Add item ${a.add}; ${JSON.stringify(was)})`);
      // Add item's words: beside its + in an empty list, and in line with the names once there are items.
      const addAt = () => p.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('html').evaluate(() => {
        const R = e => e.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(document.querySelector('#add .words'));
        const n = document.querySelector('#list .name');
        return { gap: Math.round(g.getBoundingClientRect().left - R(document.querySelector('#add svg')).right), words: Math.round(g.getBoundingClientRect().left), name: n ? Math.round(R(n).left) : null, f: parseFloat(document.body.dataset.f) };
      });
      const e0 = await addAt();
      ok(e0.gap > 0 && e0.gap < e0.f, `in an empty list, Add item’s words sit beside its + (${e0.gap} px apart, the text ${e0.f} px)`);
      // Add item stays on one line and whole, in each language, at the smallest size and the usual one.
      const addLine = () => p.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('html').evaluate(() => {
        const w = document.querySelector('#add .words'), g = document.createRange(); g.selectNodeContents(w);
        return { lines: new Set([...g.getClientRects()].filter(q => q.width > 0.5).map(q => Math.round(q.top))).size, right: Math.round(g.getBoundingClientRect().right), W: innerWidth, text: w.textContent };
      });
      const wide = [];
      for (const lang of ['es', 'ru', 'uk', 'en']) {
        await setLanguage(p, k, lang);
        for (const [w, h] of [[MIN.w, MIN.h], [640, 480]]) { await ftSize(p, k, w, h); await p.waitForTimeout(300); const r = await addLine(); wide.push(`${lang} ${w} × ${h}: ${r.text}, ${r.lines} line${r.lines > 1 ? 's' : ''}${r.right > r.W ? ', CUT' : ''}`); }
      }
      ok(!wide.some(x => / lines|CUT/.test(x)), `in an empty list, Add item stays on one line and whole (${wide.join('; ')})`);
      await ftSize(p, k, 640, 480); await p.waitForTimeout(300);
      ok(await tdRows(p, k) === `${MENU('menu.title')} | ${MENU('menu.numbers')} | ✓ ${MENU('menu.emoji')} | ${MENU('menu.uncheck')} (off) | ${MENU('menu.clear')} (off)`,
        `To Do ⌄: Title (off), Numbers (off), Emoji symbols (on), then Uncheck all and Clear checked…, greyed with nothing checked (${await tdRows(p, k)})`);
      await ftTap(p, k, '#add'); await p.waitForTimeout(200);
      await p.keyboard.type('Line up'); await p.waitForTimeout(300);
      const s1 = await tdSaved(p, k);
      await p.keyboard.press('Enter'); await p.keyboard.type('Snack'); await p.waitForTimeout(300);
      const s2 = await tdSaved(p, k);
      await p.keyboard.press('Escape'); await p.waitForTimeout(300);
      const e1 = await addAt();
      ok(Math.abs(e1.words - e1.name) <= 1, `with items, Add item’s words line up with the names (${e1.words} and ${e1.name})`);
      ok(!!s1 && s1.items.map(x => x.name).join(' | ') === 'Line up' && !!s2 && s2.items.map(x => x.name).join(' | ') === 'Line up | Snack',
        `Add item makes the first item, typing names it, and Enter makes the next one (${s1 && s1.items.map(x => x.name).join(' | ')}; ${s2 && s2.items.map(x => x.name).join(' | ')})`);
      await ftPut(p, k, TD_LIST({ long: LONG })); await p.waitForTimeout(400);
      const menus = [];
      for (const [w, h] of [[MIN.w, MIN.h], [640, 480]]) {
        await ftSize(p, k, w, h); await p.waitForTimeout(300);
        const L = await tdLook(p, k), r = L.rows[1] || {};
        ok(r.name === LONG && r.lines >= 2 && !L.rows.some(x => x.cut), `${w} × ${h}: the long name wraps, on ${r.lines} lines, and no name is cut off (${L.rows.map(x => `${x.name.slice(0, 12)} ${x.lines} lines${x.cut ? ' CUT' : ''}`).join('; ')})`);
        await p.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('#list .row:nth-child(2)').evaluate(r => r.scrollIntoView({ block: 'start' }));
        await ftTap(p, k, '#list .row:nth-child(2) .name'); await p.waitForTimeout(200); await ftTap(p, k, '#list .row:nth-child(2) .more'); await p.waitForTimeout(300);
        const m = await p.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('html').evaluate(() => { const e = document.getElementById('rowmenu'), b = e.getBoundingClientRect(); return { shown: !e.hidden, l: b.left, r: b.right, W: innerWidth, cut: [...e.querySelectorAll('button')].some(x => x.scrollWidth > x.clientWidth + 1) }; });
        menus.push(`${w} × ${h}: ${Math.round(m.l)}–${Math.round(m.r)} of ${m.W}${m.cut ? ', a row cut off' : ''}`);
        if (!m.shown || m.l < 0 || m.r > m.W || m.cut) menus.push('OUT');
        await p.keyboard.press('Escape'); await p.waitForTimeout(300);
      }
      await ftPut(p, k, { title: '', items: ['Homework', 'Backpack', 'Breakfast'].map((name, i) => ({ id: 'w' + i, name, emoji: '', done: false })) }); await ftSize(p, k, MIN.w, MIN.h); await p.waitForTimeout(300);
      broken.push(...(await tdBroken(p, k)).map(w => `en: ${w}`));
      ok(!broken.length, `${MIN.w} × ${MIN.h}: no word breaks in two in Homework, Backpack, or Breakfast (${broken.join('; ') || 'none'})`);
      ok(!menus.includes('OUT'), `with a long name, ⋯’s menu stays inside the window and shows all of Delete: {name} (${menus.join('; ')})`);
    });

    // ---- 2. A tap on the box checks and unchecks, saved as done. The box fills with the board's accent, and follows a new
    // one; the ✓'s ink stands out on it, on a pale accent and a near-black one. A checked item keeps its place.
    await part('checking in the accent', async () => {
      await ftSize(p, k, 640, 480);
      await ftPut(p, k, TD_LIST()); await p.waitForTimeout(400);
      await tap(0);
      let L = await tdLook(p, k), s = await tdSaved(p, k);
      const on = [L.rows[0].done, s.items[0].done, L.rows[0].fill === L.accent, contrast(L.rows[0].fill, L.rows[0].ink)];
      await tap(0);
      L = await tdLook(p, k); s = await tdSaved(p, k);
      ok(on[0] && on[1] === true && on[2] && on[3] >= 3 && !L.rows[0].done && s.items[0].done === false,
        `a tap on the box checks it, saved as done, filled with the accent and a ✓ at ${on[3].toFixed(2)}:1; a second tap unchecks it (${JSON.stringify(on)}; then ${s.items[0].done})`);
      await tap(0);
      const before = (await tdLook(p, k)).rows[0].fill;
      for (const hex of ['#fff59d', '#141414']) {
        await custom(hex);
        L = await tdLook(p, k);
        const c = contrast(L.rows[0].fill, L.rows[0].ink);
        ok(L.rows[0].fill === L.accent && L.rows[0].fill !== before && c >= 3, `Custom accent ${hex}: the box follows it, and its ✓ reads at ${c.toFixed(2)}:1 (${L.rows[0].fill} under ${L.rows[0].ink})`);
      }
      await tap(1); await p.waitForTimeout(2000);
      L = await tdLook(p, k);
      ok(tdNames(L) === 'Line up | Snack | Read' && L.rows[0].done && L.rows[1].done, `checked items keep their places (${tdNames(L)})`);
    });

    // ---- 3. The 🎉, when the last unchecked item is checked: once, with sparks, and none with reduced motion.
    await part('the 🎉', async () => {
      const p0 = (await tdLook(p, k)).party;
      await tap(2);
      const L = await tdLook(p, k);
      await tap(2);
      await p.emulateMedia({ reducedMotion: 'reduce' });
      await tap(2);
      const R = await tdLook(p, k);
      await p.emulateMedia({ reducedMotion: 'no-preference' });
      ok(p0 === 0 && L.party === 1 && L.sparks >= 4 && L.rows.every(r => r.done), `the last check shows the 🎉 once, with ${L.sparks} sparks, and the checks before it show none (${p0}, then ${L.party})`);
      ok(R.party === 1 && R.rows.every(r => r.done), `with reduced motion, the last check shows no 🎉 (${R.party - L.party} more)`);
    });

    // ---- 4. Uncheck all and Clear checked…: they do what they say, and are greyed with nothing checked.
    await part('Uncheck all and Clear checked…', async () => {
      const on = await tdRows(p, k);
      await tdChoose(p, k, 'uncheck');
      let s = await tdSaved(p, k);
      const off = await tdRows(p, k);
      ok(!/\(off\)/.test(on) && s.items.every(x => !x.done) && (await tdLook(p, k)).rows.every(r => !r.done),
        `Uncheck all unchecks every item (${on}; then ${off})`);
      await tap(1);
      await tdChoose(p, k, 'clear');
      await ftTap(p, k, '#yes'); await p.waitForTimeout(400);
      s = await tdSaved(p, k);
      ok(s.items.map(x => x.name).join(' | ') === 'Line up | Read' && tdNames(await tdLook(p, k)) === 'Line up | Read', `Clear checked…, then Clear, removes the checked item (${s.items.map(x => x.name).join(' | ')})`);
    });

    // ---- 5. Emoji symbols off hides the emoji and keeps them; on brings them back. Title on shows the title row, and
    // its words are saved.
    await part('Emoji symbols and Title', async () => {
      await ftPut(p, k, TD_LIST()); await p.waitForTimeout(400);
      await tdChoose(p, k, 'emoji');
      const off = await tdLook(p, k), s = await tdSaved(p, k), c = await tdConf(p, k), m = await tdRows(p, k);
      await tdChoose(p, k, 'emoji');
      const back = await tdLook(p, k);
      ok(!off.rows.some(r => r.emojiShown) && s.items.map(x => x.emoji).join('') === '🚶🍎📚' && c.emoji === false && m.includes(`| ${MENU('menu.emoji')} |`) && back.rows.every(r => r.emojiShown),
        `Emoji symbols off hides every emoji and keeps them saved; on brings them back (${off.rows.map(r => r.emojiShown).join(',')}; ${s.items.map(x => x.emoji).join('')}; ${JSON.stringify(c)}; then ${back.rows.map(r => r.emojiShown).join(',')})`);
      await tdChoose(p, k, 'title');
      await ftTap(p, k, '#title'); await p.keyboard.type('Morning jobs'); await p.waitForTimeout(300); await p.keyboard.press('Escape');
      const t = await tdLook(p, k), st = await tdSaved(p, k), ct = await tdConf(p, k);
      ok(t.head && t.title === 'Morning jobs' && st.title === 'Morning jobs' && ct.title === true, `Title on shows the title row, and its words are saved (${t.head}, ${JSON.stringify(st.title)}, ${JSON.stringify(ct)})`);
      // A long title in the smallest window still leaves the first item in view.
      await ftPut(p, k, Object.assign(TD_LIST(), { title: 'Our morning jobs for the whole class' })); await ftSize(p, k, MIN.w, MIN.h); await p.waitForTimeout(400);
      const room = await p.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('html').evaluate(() => { const sc = document.getElementById('scroller').getBoundingClientRect(), r = document.querySelector('#list .row').getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), end: Math.round(sc.bottom) }; });
      ok(room.bottom <= room.end, `${MIN.w} × ${MIN.h}: under a long title, the first item shows whole (its row ends at ${room.bottom}, the list at ${room.end})`);
      await ftSize(p, k, 640, 480);
      // Keys only: the content's and the config's, never the words shown.
      const conf = await tdConf(p, k), keys = o => Object.keys(o).sort().join(',');
      ok(keys(st) === 'items,title' && st.items.every(x => keys(x) === 'done,emoji,id,name') && keys(conf) === 'emoji,numbers,title' && typeof conf.emoji === 'boolean' && typeof conf.title === 'boolean' && typeof conf.numbers === 'boolean',
        `it saves keys only: content ${keys(st)} (each item ${keys(st.items[0])}), config ${JSON.stringify(conf)}`);
      await tdChoose(p, k, 'title');
    });

    // ---- 6. One factor sizes the box, the emoji, and the name: at the smallest size and the usual one, they keep their
    // ratio, and the name is bigger in the bigger window.
    await part('one size for box, emoji, and name', async () => {
      const at = [];
      for (const [w, h] of [[MIN.w, MIN.h], [640, 480]]) { await ftSize(p, k, w, h); await p.waitForTimeout(500); const r = (await tdLook(p, k)).rows[0]; at.push({ w, f: r.f, box: r.box / r.f, glyph: r.glyph / r.f }); }
      ok(at[1].f > at[0].f && Math.abs(at[0].box - at[1].box) < 0.02 && Math.abs(at[0].glyph - at[1].glyph) < 0.02,
        `the box, the emoji, and the name grow together (${at.map(a => `${a.w} wide: name ${a.f.toFixed(1)} px, box ${a.box.toFixed(2)}×, emoji ${a.glyph.toFixed(2)}×`).join('; ')})`);
    });

    // ---- 7. An import from the mockup's days, with checked, box, and cheer in its config, reads as today's defaults:
    // square boxes, checked items stay put, the 🎉 shows, and the config saved next has only Title and Emoji symbols.
    await part('an older config', async () => {
      await ftSize(p, k, 640, 480);
      await ftPut(p, k, TD_LIST()); await p.waitForTimeout(300);
      const old = { title: false, emoji: true, checked: 'drop', box: 'circle', cheer: false };
      await p.evaluate(([k, c]) => { const B = window.__board21; B.state.conf.set(k, c); B.state.wins.get(k).post('config', { config: c, reason: 'remote' }); }, [k, old]);
      await p.waitForTimeout(400);
      const p0 = (await tdLook(p, k)).party;
      await tap(0); await p.waitForTimeout(2000);
      const L = await tdLook(p, k);
      await tap(1); await tap(2);
      const all = await tdLook(p, k);
      await tdChoose(p, k, 'title'); await tdChoose(p, k, 'title');
      const conf = await tdConf(p, k);
      ok(L.rows[0].round !== '50%' && tdNames(L) === 'Line up | Snack | Read' && all.party === p0 + 1 && Object.keys(conf).sort().join(',') === 'emoji,numbers,title',
        `checked, box, and cheer are ignored: a square box (${L.rows[0].round}), the checked item stays put (${tdNames(L)}), the 🎉 shows (${all.party - p0}), and the config saved next is ${JSON.stringify(conf)}`);
    });

    ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await ctx.close();
  }],
  ['To Do on a locked board: with Widgets still work a tap on the box checks it and nothing else does, and Lock everything checks nothing', async (browser) => {
    const errors = [];
    const { ctx, p, k } = await tdBoard(browser, errors);
    const EN = wordsOf('todo', 'en'), MENU = key => EN.table.board[key].en;
    await ftSize(p, k, 640, 480);
    await ftPut(p, k, TD_LIST()); await p.waitForTimeout(400);
    const tap = async i => { await ftTap(p, k, tdBox(i)); await p.waitForTimeout(450); };
    const done = async () => ((await tdSaved(p, k)) || { items: [] }).items.map(x => (x.done ? '✓' : '·')).join('');
    await lockBoard(p, 'widgets');

    // A tap on the box toggles it, with the accent's fill.
    await tap(0);
    let L = await tdLook(p, k);
    const on = [await done(), L.rows[0].done, L.rows[0].fill === L.accent, L.party];
    await tap(0);
    const off = await done();
    await tap(0);
    ok(on[0] === '✓··' && on[1] && on[2] && on[3] === 0 && off === '···' && await done() === '✓··', `Widgets still work: a tap on the box checks it in the accent, and unchecks it (${on.join(', ')}; ${off})`);

    // The name, the emoji, and the row's padding do nothing. Names can't be typed in.
    const pad = await tdPad(p, k, 1);
    await ftTap(p, k, '#list .row:nth-child(2) .name'); await p.waitForTimeout(400);
    await p.keyboard.type('xy'); await p.waitForTimeout(300);
    const afterName = [await done(), (await tdSaved(p, k)).items[1].name, (await tdLook(p, k)).focus];
    await ftTap(p, k, '#list .row:nth-child(2) .emoji'); await p.waitForTimeout(700);
    const sheet = await p.locator('#emoji-sheet').count(), afterEmoji = await done();
    await p.mouse.click(pad.x, pad.y); await p.waitForTimeout(450);
    const afterPad = await done();
    ok(afterName[0] === '✓··' && afterName[1] === 'Snack' && !/name/.test(afterName[2]) && afterEmoji === '✓··' && !sheet && afterPad === '✓··' && pad.w > 1,
      `a tap on the name, the emoji, or the row’s padding changes nothing, and no name takes typing (${afterName.join(', ')}; ${afterEmoji}, ${sheet} sheets; ${afterPad})`);
    L = await tdLook(p, k);
    ok(!L.titleEditable && L.more === 0 && !L.add, `the title can’t be typed in, and ⋯ and Add item are gone (${L.titleEditable}, ${L.more} ⋯, Add item ${L.add})`);
    const cur = L.rows[1].cursor;
    ok(cur.box === 'pointer' && ![cur.name, cur.emoji, cur.row].includes('pointer') && ![cur.name, cur.emoji].includes('text'), `only the box shows the pointer (${JSON.stringify(cur)})`);
    const rows = await tdRows(p, k);
    ok(rows === `${MENU('menu.title')} | ${MENU('menu.numbers')} | ✓ ${MENU('menu.emoji')} | ${MENU('menu.uncheck')} (off) | ${MENU('menu.clear')} (off)`, `Uncheck all and Clear checked… are greyed while locked, with an item checked; Title, Numbers, and Emoji symbols stay (${rows})`);

    // The last check shows the 🎉, as unlocked.
    await tap(1); await tap(2);
    L = await tdLook(p, k);
    ok(await done() === '✓✓✓' && L.party === 1, `the last check shows the 🎉 (${await done()}, ${L.party})`);

    // Lock everything: a tap on the box changes nothing.
    await unlockBoard(p);
    await tap(2);
    await lockBoard(p, 'all');
    await tap(2);
    const all = await done();
    await unlockBoard(p);
    ok(all === '✓✓·', `Lock everything: a tap on the box changes nothing (${all})`);
    ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await ctx.close();
  }],
  ['To Do: Board Sync carries a list to the smartboard, and a check made there comes back', async (browser) => {
    const errs = [];
    const D1 = await syncDev(browser, 'the laptop', errs), D2 = await syncDev(browser, 'the smartboard', errs);
    try {
      const ik = await addWin(D1.p, 'todo');
      await eventually(() => D1.p.evaluate(k => { const w = window.__board21.state.wins.get(k); return !!(w && w.connected); }, ik));
      await ftPut(D1.p, ik, TD_LIST({ title: 'Morning jobs', done: [0] })); await D1.p.waitForTimeout(1000);
      await linkFolder(D1.p); await deliver(D1.p, D2.p); await linkFolder(D2.p); await exchange(D1, D2);
      const wid = await D1.p.evaluate(ik => window.__board21.state.insts.get(ik).wid, ik), ik2 = await ikOf(D2.p, wid);
      let L = null;
      await eventually(async () => !!ik2 && tdNames(L = await tdLook(D2.p, ik2)) === 'Line up | Snack | Read');
      ok(!!L && tdNames(L) === 'Line up | Snack | Read' && L.rows.map(r => (r.done ? '✓' : '·')).join('') === '✓··', `the smartboard shows the list, with its check (${L ? tdNames(L) + ' ' + L.rows.map(r => (r.done ? '✓' : '·')).join('') : 'no window'})`);
      if (ik2) { await ftTap(D2.p, ik2, tdBox(1)); await D2.p.waitForTimeout(600); }
      await exchange(D1, D2);
      let s = null, back = null;
      await eventually(async () => (s = await tdSaved(D1.p, ik)) && s.items[1].done === true && (back = await tdLook(D1.p, ik)).rows[1].done);
      ok(!!s && s.items.map(x => (x.done ? '✓' : '·')).join('') === '✓✓·' && !!back && back.rows[1].done && s.title === 'Morning jobs', `a check made on the smartboard comes back to the laptop (${s && s.items.map(x => (x.done ? '✓' : '·')).join('')})`);
    } finally { await D1.c.close(); await D2.c.close(); }
    ok(errs.length === 0, 'no page errors on the two devices' + (errs.length ? ': ' + errs.join(' | ') : ''));
  }],
  ['To Do: every item always shows (a new item, or Unlock, grows the window down and nothing on screen moves, and a typed name grows it at the pause; the text shrinks only at the board’s bottom edge, filling the board, after the teacher makes the window smaller, or to keep a word whole, never for a link; it never scrolls)', async (browser) => {
    const errors = [];
    const part = async (name, fn) => { try { await fn(); } catch (err) { ok(false, `${name}: crashed: ${(err && err.stack) || err}`); } };
    const { ctx, p, k } = await tdBoard(browser, errors);
    const MIN = await tdMin(p), B = await p.evaluate(() => { const b = window.__board21.boundsRect(); return { w: b.w, h: b.h }; });
    const place = (r, max = false) => p.evaluate(([k, r, max]) => { const B = window.__board21; B.setMaximized(k, false); if (r) B.setRect(k, r); if (max) B.setMaximized(k, true); B.focusWin(k); }, [k, r, max]).then(() => p.waitForTimeout(500));
    const clear = () => ftPut(p, k, { title: '', items: [] }).then(() => p.waitForTimeout(300));
    // Adds n items, by turns with Add item and Enter, each named as typed. After each: { n, still (nothing that showed moved,
    // the text and the window's left, top, and width the same), grew (px), f, whole, the window's y and bottom, slack }.
    const adds = async n => {
      const steps = [];
      let was = await tdSettle(p, k);
      for (let i = 0; i < n; i++) {
        if (i % 2 === 0) await ftTap(p, k, '#add'); else await p.keyboard.press('Enter');
        await p.keyboard.type(TD_NAMES[was.rows.length % TD_NAMES.length]); await p.waitForTimeout(700);   // (a name typed onto another line grows the window at the pause)
        const now = await tdSettle(p, k);
        steps.push({ n: now.rows.length, still: tdStill(was, now), grew: now.win.h - was.win.h, f: now.f, whole: now.whole, y: now.win.y, bottom: now.win.y + now.win.h, slack: now.slack });
        was = now;
      }
      await p.keyboard.press('Escape'); await p.waitForTimeout(300);
      return steps;
    };
    const say = s => s.map(x => `${x.n}: ${x.still ? 'still' : 'MOVED'}, ${x.grew > 0.5 ? '+' + Math.round(x.grew) + ' px' : 'same height'}, ${x.f} px${x.whole ? '' : ', CUT OFF'}`).join('; ');

    // ---- At the usual size: each item added past the window's room grows it down, and nothing moves. At the smallest, a
    // long word may make the text smaller instead, and every item still shows.
    for (const [w, h, n] of [[640, 480, 6], [MIN.w, MIN.h, 5]]) {
      await part(`${w} × ${h}`, async () => {
        await clear(); await ftSize(p, k, w, h);
        const s = await adds(n);
        if (w === MIN.w) ok(s.length === n && s.every(x => x.whole), `${w} × ${h}: every new item shows, though a long word may make the text smaller (${say(s)})`);
        else ok(s.length === n && s.every(x => x.still && x.whole) && s.some(x => x.grew > 0.5),
          `${w} × ${h}: each new item that needs room grows the window down; every row stays where it was, the text keeps its size, the window keeps its left, top, and width, and every item shows (${say(s)})`);
      });
    }

    // ---- With another window just below: To Do grows down over it, its left and top kept. Then the teacher makes it shorter:
    // it isn't grown back, the text shrinks, and nothing scrolls.
    await part('a window below, then shorter by hand', async () => {
      await clear(); await ftSize(p, k, 640, 480);
      const nk = await addWin(p, 'notes');
      await p.evaluate(nk => window.__board21.setRect(nk, { x: 40, y: 40 + 520 + 8, w: 640, h: 340 }), nk);
      await place(null);
      const s = await adds(5);
      const over = await p.evaluate(([k, nk]) => { const a = window.__board21.state.wins.get(k).disp, b = window.__board21.state.wins.get(nk).disp; return Math.round(a.y + a.h - b.y); }, [k, nk]);
      ok(s.every(x => x.still && x.whole) && s.some(x => x.grew > 0.5) && over > 0, `with a window just below, To Do grows down over it by ${over} px and keeps its left and top (${say(s)})`);
      const was = await tdSettle(p, k);
      await place({ x: 40, y: 40, w: 640, h: 380 + 40 }); await p.waitForTimeout(1200);
      const now = await tdSettle(p, k);
      ok(Math.abs(now.win.h - 420) <= 0.5 && now.f < was.f && now.whole, `made shorter by hand, the window stays that height (${Math.round(now.win.h)}), the text shrinks (${was.f} to ${now.f} px), and every item shows (${now.whole})`);
      await p.evaluate(nk => window.__board21.closeWin(nk), nk);
    });

    // ---- Near the board's bottom edge: the window grows to the edge, then each new item shrinks the text just enough.
    // Removing items then keeps the window's size, and the text grows back to the list's size, never past it.
    await part('the board’s bottom edge, then removing items', async () => {
      await clear(); await place({ x: 40, y: B.h - 520 - 150, w: 640, h: 520 });
      await ftSize(p, k, 640, 480).catch(() => {});
      await place({ x: 40, y: B.h - 520 - 150, w: 640, h: 520 });
      const y0 = (await tdSettle(p, k)).win.y;
      const s = await adds(6);
      const edge = s.findIndex(x => x.f < s[0].f - 0.01), last = s[s.length - 1];
      ok(edge > 0 && s.slice(0, edge).every(x => x.still) && s.every(x => x.whole && Math.abs(x.y - y0) <= 0.5) && Math.abs(last.bottom - B.h) <= 0.5 && s.slice(edge).every(x => x.slack < x.f),
        `at the board’s bottom edge the window grows to the edge (${Math.round(last.bottom)} of ${B.h}), its top kept; then each new item shrinks the text just enough, and every item shows (${say(s)}; room left ${s.map(x => Math.round(x.slack)).join(', ')} px)`);
      const listF = s[0].f, h = last.bottom - y0, fs = [];
      let held = true;
      for (let i = 0; i < 4; i++) {
        const n = (await tdGeo(p, k)).rows.length;
        await ftTap(p, k, `#list .row:nth-child(${n}) .more`); await p.waitForTimeout(300);
        await ftTap(p, k, '#rowmenu [data-act="delete"]');
        const g = await tdSettle(p, k);
        fs.push(g.f);
        if (Math.abs(g.win.h - h) > 0.5 || !g.whole) held = false;
      }
      ok(held && fs.every((f, i) => f <= listF + 0.01 && (!i || f >= fs[i - 1] - 0.01)) && Math.abs(fs[fs.length - 1] - listF) < 0.01,
        `removing items keeps the window’s size, and the text grows back to the list’s size, ${listF} px, never past it (${fs.join(', ')} px)`);
    });

    // ---- A window that fills the board never grows: the text shrinks instead.
    await part('filling the board', async () => {
      await clear(); await place(null, true);
      const before = await p.evaluate(k => JSON.stringify(window.__board21.state.insts.get(k).rect), k);
      const s = await adds(6);
      const g = await tdSettle(p, k), after = await p.evaluate(k => JSON.stringify(window.__board21.state.insts.get(k).rect), k);
      ok(g.win.max && after === before && s.every(x => x.whole && x.grew <= 0.5) && s[s.length - 1].f < s[0].f, `a window that fills the board never grows: the text shrinks and every item shows (${say(s)})`);
      await place({ x: 40, y: 40, w: MIN.w, h: MIN.h + 40 });
    });

    // ---- A long list loaded in a small window: it shrinks to fit, and the window doesn't grow.
    await part('a long list loaded', async () => {
      const LONG = TD_NAMES.slice(0, 10);   // (13 px at 560 × 260, far under the floor; MIN_F, 10 px, holds 14 at most there)
      await saveData(p, k, { title: '', items: LONG.map((name, i) => ({ id: 'l' + i, name, emoji: '', done: false })) });
      await p.reload(); await boardUp(p);
      await eventually(() => p.evaluate(k => { const w = window.__board21.state.wins.get(k); return !!(w && w.connected && w.menuItems.length); }, k));
      await p.waitForTimeout(800);
      const g = await tdSettle(p, k);
      ok(g.rows.length === LONG.length && Math.abs(g.win.h - (MIN.h + 40)) <= 0.5 && g.whole, `${LONG.length} items loaded at ${MIN.w} × ${MIN.h}: the window keeps its size (${Math.round(g.win.w)} × ${Math.round(g.win.h - 40)}), and all of them show at ${g.f} px (${g.whole})`);
    });

    // ---- In a second tab of the board, the items added in the first grow the window there too, and nothing moves.
    await part('a second tab', async () => {
      await clear(); await place({ x: 40, y: 40, w: 640, h: 520 });
      const q = await ctx.newPage(); q.on('pageerror', e => errors.push('second tab: ' + e.message));
      await q.goto(BASE); await boardUp(q);
      await eventually(() => q.evaluate(k => { const w = window.__board21.state.wins.get(k); return !!(w && w.connected && w.menuItems.length); }, k));
      await p.bringToFront(); await p.waitForTimeout(500);
      const steps = [];
      let was = await tdSettle(q, k);
      await ftTap(p, k, '#add');
      for (let i = 0; i < 6; i++) {
        if (i) await p.keyboard.press('Enter');
        await p.keyboard.type(TD_NAMES[i]);
        await tdSettle(p, k); await p.waitForTimeout(500);
        const now = await tdSettle(q, k);
        steps.push({ n: now.rows.length, still: tdStill(was, now), grew: now.win.h - was.win.h, f: now.f, whole: now.whole });
        was = now;
      }
      await p.keyboard.press('Escape');
      await q.close();
      ok(steps.length === 6 && steps.every(x => x.still && x.whole) && steps.some(x => x.grew > 0.5), `in a second tab, each item added in the first keeps every row where it was and the text’s size there too (${say(steps)})`);
    });

    // ---- Items that came while the board was locked: Unlock grows the window down by Add item's row, and nothing on screen
    // moves. Filling the board, it can't grow, so the text shrinks instead.
    await part('unlocked after items came', async () => {
      const four = { title: '', items: TD_NAMES.slice(0, 4).map((name, i) => ({ id: 'u' + i, name, emoji: '', done: false })) };
      await clear(); await place({ x: 40, y: 40, w: 640, h: 520 });
      await lockBoard(p, 'widgets'); await ftPut(p, k, four);
      const was = await tdSettle(p, k);
      await unlockBoard(p);
      const now = await tdSettle(p, k);
      ok(tdStill(was, now) && now.win.h - was.win.h > 0.5 && now.whole, `four items that came while locked: Unlock grows the window down by ${Math.round(now.win.h - was.win.h)} px for Add item, and every row and the text keep their place and size (${was.f} then ${now.f} px; every item shows: ${now.whole})`);
      await clear(); await place(null, true);
      await lockBoard(p, 'widgets'); await ftPut(p, k, { title: '', items: TD_NAMES.slice(0, 12).map((name, i) => ({ id: 'u' + i, name, emoji: '', done: false })) });
      const a = await tdSettle(p, k);
      await unlockBoard(p);
      const b = await tdSettle(p, k);
      ok(b.win.max && Math.abs(b.win.h - a.win.h) <= 0.5 && b.f <= a.f && b.whole, `filling the board, Unlock doesn’t grow the window: the text makes room for Add item instead (${a.f} then ${b.f} px; every item shows: ${b.whole})`);
      await place({ x: 40, y: 40, w: 640, h: 520 });
    });

    // ---- Near the board's top corner: locking the board moves nothing.
    await part('locked near a corner', async () => {
      await place({ x: 8, y: 8, w: 640, h: 520 });
      const was = await tdSettle(p, k);
      await lockBoard(p, 'widgets'); await p.waitForTimeout(600);
      const now = await tdSettle(p, k);
      await unlockBoard(p); await p.waitForTimeout(400);
      ok(now.rows.length === was.rows.length && tdStill(was, now), `near the board’s top-left corner, locking the board moves no row (${now.rows.map((r, i) => Math.round(r[1] - was.rows[i][1])).join(', ')} px)`);
    });

    // ---- Whole words: no word breaks in half above the smallest size. A word too wide for its line shrinks the text just
    // enough, and the text settles back when the word goes. Add item stays on one line. English, Русский, and Українська,
    // the usual window and 560 wide, Numbers and Emoji symbols on and off.
    const frame = p.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('html');
    const wlist = names => ({ title: '', items: names.map((name, i) => ({ id: 'w' + i, name, emoji: '🎒', done: false })) });
    // What shows once it has settled and typing has stopped: the text's size and the list's, the words broken across two
    // lines (tdBroken), Add item's lines, and the most of its line any one word takes (1 is all of it).
    const look = async () => {
      await tdSettle(p, k); await p.waitForTimeout(700);
      const g = await tdSettle(p, k);
      return Object.assign(await frame.evaluate(() => {
        const lines = e => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].filter(q => q.width > 0.5).map(q => Math.round(q.top))).size; };
        let widest = 0;
        for (const n of document.querySelectorAll('#list .name')) {
          const t = n.firstChild, room = n.clientWidth;
          if (!t || t.nodeType !== 3) continue;
          for (const m of t.data.matchAll(/\S+/g)) { const r = document.createRange(); r.setStart(t, m.index); r.setEnd(t, m.index + m[0].length); widest = Math.max(widest, [...r.getClientRects()].reduce((w, q) => w + q.width, 0) / room); }
        }
        return { f: +document.body.dataset.f, listF: +document.body.dataset.listF, add: lines(document.querySelector('#add .words')), widest };
      }), { broken: await tdBroken(p, k), win: g.win, whole: g.whole, slack: g.slack });
    };
    const sayW = x => `${x.f} px of the list’s ${x.listF}, ${x.broken.length ? 'BROKEN: ' + x.broken.join(', ') : 'every word whole'}, Add item on ${x.add} line${x.add === 1 ? '' : 's'}`;
    const fine = x => !x.broken.length && x.add === 1 && x.whole && x.f <= x.listF + 0.01;

    // ---- English, a new list in the usual window: Handwriting, typed. Nothing changes size on a key. Once typing stops,
    // the text shrinks just enough for it, and the window keeps its left, top, and width. Lock and Unlock keep that size,
    // and deleting it brings the list's size back.
    await part('whole words, typed', async () => {
      await clear(); await ftSize(p, k, 600, 480); await ftSize(p, k, 640, 480);   // (a new size for the new list)
      const g0 = await tdSettle(p, k);
      await ftTap(p, k, '#add'); await p.keyboard.type('Unpack'); await p.keyboard.press('Enter');
      const fs = [];
      for (const ch of 'Handwriting') { await p.keyboard.type(ch); fs.push(+(await frame.evaluate(() => document.body.dataset.f))); }
      const a = await look();
      ok(fs.every(f => f === fs[0]) && fine(a) && a.f < a.listF && a.widest > 0.9 && ['x', 'y', 'w'].every(q => Math.abs(a.win[q] - g0.win[q]) <= 0.5),
        `Handwriting typed into a new list: no key changes the text’s size (${[...new Set(fs)].join(', ')} px); once typing stops, it shrinks just enough for the word, which takes ${Math.round(a.widest * 100)}% of its line, and the window keeps its left, top, and width (${sayW(a)})`);
      await p.keyboard.press('Escape');
      const b = await look();
      await lockBoard(p, 'widgets');
      const c = await look();
      await unlockBoard(p);
      const d = await look();
      ok(fine(b) && !c.broken.length && c.f === b.f && fine(d) && d.f === b.f, `locked and unlocked, the text keeps that size (${b.f}, ${c.f}, then ${d.f} px)`);
      await ftTap(p, k, '#list .row:nth-child(2) .more'); await p.waitForTimeout(300);
      await ftTap(p, k, '#rowmenu [data-act="delete"]');
      const e = await look();
      ok(fine(e) && e.f === e.listF, `Handwriting deleted, the text settles back to the list’s size (${sayW(e)})`);
    });

    // ---- English: Unpack, Morning work, and Handwriting, with Numbers and Emoji symbols turned on and off.
    await part('whole words, Numbers and Emoji symbols', async () => {
      await ftPut(p, k, wlist(['Unpack', 'Morning work', 'Handwriting']));
      const seen = [];
      for (const [what, id] of [['as it came', null], ['Numbers on', 'numbers'], ['Emoji symbols off', 'emoji'], ['Numbers off', 'numbers'], ['Emoji symbols on', 'emoji']]) {
        if (id) await tdChoose(p, k, id);
        seen.push([what, await look()]);
      }
      const f = seen.map(([, x]) => x.f);
      ok(seen.every(([, x]) => fine(x)) && f[1] < f[0] && f[2] >= f[1] && f[3] >= f[2] && f[4] === f[0],
        `every word whole as Numbers and Emoji symbols turn on and off: smaller for Numbers, larger again as each goes, and back to ${f[0]} px (${seen.map(([w, x]) => `${w}: ${sayW(x)}`).join('; ')})`);
    });

    // ---- A new size picked with a long word there, as after the teacher's resize or at load: the text is only as small as
    // the word needs, and once the word goes, it settles back to the size picked without it.
    await part('whole words at a new size', async () => {
      await ftSize(p, k, 640, 480);
      await ftPut(p, k, wlist(['Unpack', 'Lunch', 'Handwriting']));
      await ftSize(p, k, 660, 500);
      const a = await look();
      await ftTap(p, k, '#list .row:nth-child(3) .more'); await p.waitForTimeout(300);
      await ftTap(p, k, '#rowmenu [data-act="delete"]');
      const b = await look();
      await ftSize(p, k, 640, 480); await ftSize(p, k, 660, 500);
      const c = await look();
      ok(fine(a) && a.f < c.f && fine(b) && Math.abs(b.f - c.f) < 0.01,
        `resized with Handwriting there, the text is only as small as the word needs (${sayW(a)}); Handwriting deleted, it settles back to the size picked without it (${sayW(b)}; picked without it ${c.f} px)`);
    });

    // ---- A link too long for its line even at the smallest size breaks in its own row. The text keeps the list's size,
    // or shrinks only for height once the window has grown to the board's bottom edge. Words joined by a no-break space,
    // as pasted from a web page, stay whole together. The usual window and the smallest.
    for (const w of [640, MIN.w]) {
      await part(`whole words, a link and no-break spaces, ${w} wide`, async () => {
        await ftSize(p, k, w, 480);
        await ftPut(p, k, wlist(['Unpack', 'Morning work', 'Read https://docs.google.com/document/d/1PMg4nqUaJc9xYzAbCdEfGhIjKlMnOpQrStUvWxYz0123456/edit', 'Lunch']));
        const a = await look();
        await ftPut(p, k, wlist(['Unpack', 'Mrs.\u00a0Garcia’s reading group', 'Lunch']));
        const b = await look();
        const edge = Math.abs(a.win.y + a.win.h - B.h) <= 0.5;
        const narrow = w === MIN.w;   // (at the smallest, the other words may make the text smaller)
        ok((a.f === a.listF || (edge && a.slack < a.f) || (narrow && a.f < a.listF)) && a.broken.length > 0 && a.broken.every(x => x.startsWith('https:')) && a.add === 1 && a.whole,
          `${w} wide: a link too long for its line even at 10 px breaks in its own row, and every other word stays whole; the text keeps the list’s size${narrow ? ', or shrinks for a long word' : ''}, or at the board’s bottom edge shrinks only to fit every row (${sayW(a)}${edge ? ', at the board’s bottom edge' : ''})`);
        ok(fine(b), `${w} wide: words joined by a no-break space stay whole together (${sayW(b)})`);
      });
    }

    // ---- Every link breaks in its own row, even one that could stay whole at a smaller size: its row grows taller, and the
    // text keeps the size it has without it. Alone and in a name, the bare, www., and https:// forms, with a period after
    // it, and in brackets. A web address without a path, and an email, count too. Long real words stay whole beside them. The usual width, a wide window, and the smallest. Then,
    // resized with a link there, as by the teacher: a new item keeps the text's size and grows the window by its row.
    const DOCS = 'docs.google.com/document/d/1PMg4nqUaJc9xYzAbCdEfGhIjKlMnOpQrStUvWxYz0123456/edit', CLS = 'classroom.google.com/c/NjI0MjM1';
    const LINKS = {
      alone: [CLS, DOCS],
      'in a name': [`Read ${DOCS}`, `Post it on ${CLS} today`],
      forms: [`See ${CLS}.`, 'www.youtube.com/watch?v=dQw4w9WgXcQ', `https://${CLS}`, 'Watch (youtu.be/dQw4w9WgXcQ)'],
      'addresses and emails': ['Go to classroom.google.com', 'Go to classroom.google.com.', 'Email ms.lee@example.org']
    };
    const REAL = ['Handwriting', 'Математика', 'Прибирання'];
    const linky = s => /\.(com|be)\/|classroom\.google\.com|@example\.org/.test(s), linkWord = b => linky(b.slice(0, b.indexOf(' (')));   // (tdBroken: 'word (name)')
    for (const [w, h, sets] of [[640, 300, ['alone', 'in a name', 'forms', 'addresses and emails']], [1000, 400, ['alone', 'in a name']], [MIN.w, MIN.h, ['alone', 'in a name', 'forms', 'addresses and emails']]]) {
      await part(`links, ${w} wide`, async () => {
        await clear(); await place({ x: 40, y: 40, w, h: h + 40 });
        await ftPut(p, k, wlist(REAL));
        const base = await look(), seen = [];
        for (const s of sets) {
          await ftPut(p, k, wlist([...REAL, ...LINKS[s]]));
          const x = await look(), rows = (await tdLook(p, k)).rows.filter(r => linky(r.name));
          seen.push({ s, x, rows });
        }
        // (At the smallest, with Emoji symbols on, a word as long as Математика may break in two on a Chromebook.)
        const narrow = w === MIN.w, realWord = b => narrow && REAL.some(r => b.startsWith(r + ' ('));
        const good = ({ x, rows }) => Math.abs(x.f - base.f) <= 0.25 && x.broken.every(b => linkWord(b) || realWord(b)) && x.add === 1 && x.whole && rows.length >= 2 && rows.every(r => r.lines > 1 && !r.cut);
        ok((narrow ? base.broken.every(realWord) && base.add === 1 && base.whole : fine(base)) && seen.every(good),
          `${w} wide: each link breaks in its own row, which grows taller and shows whole, and the text keeps its size without the links${narrow ? ', though a long word may break' : ''} (${sayW(base)}; ${seen.map(({ s, x, rows }) => `${s}: ${x.f} px, ${rows.map(r => `${r.lines} lines${r.cut ? ' CUT' : ''}`).join(' and ')}, broken ${x.broken.map(b => b.slice(0, 14)).join(', ') || 'none'}${x.whole ? '' : ', NOT ALL SHOWN'}`).join('; ')})`);
        await ftPut(p, k, wlist(['Unpack', 'Morning work', 'Lunch', `Read ${DOCS}`])); await look();
        await ftSize(p, k, w, 400);
        const was = await tdSettle(p, k);
        await ftTap(p, k, '#add'); await p.keyboard.type('Art'); await p.keyboard.press('Escape'); await p.waitForTimeout(700);
        const now = await tdSettle(p, k), grew = now.win.h - was.win.h;
        ok(tdStill(was, now) && grew > 0.5 && grew <= (now.rows[now.rows.length - 1][3] || 0) + 1 && now.whole,
          `${w} wide, resized with a link there: a new item keeps every row where it was and the text’s size (${was.f} then ${now.f} px), and grows the window by its own row (${Math.round(grew)} px)`);
      });
    }

    // Every frame in the window from start() to stop(): its height, the text's size, and whether the caret shows inside the
    // list (null with none). at(): the window's clock now. changes(): how many times key changed.
    const tracer = {
      start: () => frame.evaluate(() => {
        const sc = document.getElementById('scroller');
        const caret = () => {
          const s = getSelection(), a = document.activeElement;
          if (!document.hasFocus() || !s.rangeCount || !a || !a.isContentEditable) return null;
          const g = s.getRangeAt(0).cloneRange(); g.collapse(false);
          const q = [...g.getClientRects()].pop() || a.getBoundingClientRect(), b = sc.getBoundingClientRect();
          return q.top >= b.top - 1 && q.bottom <= Math.min(b.bottom, innerHeight) + 1;
        };
        window.__trace = []; window.__tracing = true;
        const tick = () => { if (!window.__tracing) return; window.__trace.push({ t: performance.now(), h: innerHeight, f: +document.body.dataset.f, caret: caret() }); requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
      }),
      at: () => frame.evaluate(() => performance.now()),
      stop: () => frame.evaluate(() => { window.__tracing = false; return window.__trace; })
    };
    const changes = (tr, key) => tr.reduce((n, x, i) => n + (i && x[key] !== tr[i - 1][key] ? 1 : 0), 0);
    // No more than a row's own padding under Add item. fresh: the height a fresh fit gives the window that was h0 tall before
    // typing, now that the list shows g (its room under Add item, past the list's bottom padding, is room it didn't need).
    const gap = x => x.slack <= x.f * 0.48 + 1;
    const fresh = (h0, h, g) => Math.max(h0, h - (g.slack - g.f * 0.14));   // (0.14: the list's bottom padding, in --f)

    // ---- Typing waits for the pause, in the usual window: Tyler's list, its first four names typed, then a long Russian name
    // typed key by key. Until the pause, the window keeps its height and the text its size, and the caret stays in view.
    // At the pause, the long word shrinks the text just enough, and the window grows only by the room still needed. Then,
    // in a new list, that name, Handwriting practice, and a long link: no room left over under Add item. Last, a short
    // window with the board open in a second tab too, which hears each key: the window still waits for the pause.
    await part('typing waits for the pause', async () => {
      await clear(); await place({ x: 40, y: 40, w: 640, h: 520 });
      await ftTap(p, k, '#add');
      for (const [i, name] of ['Разобрать рюкзак', 'Утреннее задание', 'Математика', 'Чистописание'].entries()) { if (i) await p.keyboard.press('Enter'); await p.keyboard.type(name); await p.waitForTimeout(800); }
      await p.keyboard.press('Enter'); await tdSettle(p, k);
      await tracer.start(); await p.waitForTimeout(100);
      await p.keyboard.type('Самостоятельное чтение', { delay: 120 });
      const t1 = await tracer.at();
      await p.waitForTimeout(1500);
      const a = await look(), tr = await tracer.stop();
      const before = tr.filter(x => x.t <= t1 + 300), h0 = before[0].h, h = tr[tr.length - 1].h, want = fresh(h0, h, a);
      const still = before.length > 10 && before.every(x => x.h === h0 && x.f === before[0].f);
      ok(still && tr.every(x => x.caret !== false) && Math.abs(h - want) <= 1.5 && a.whole && !a.broken.length,
        `Самостоятельное чтение typed key by key: until the pause the window keeps its height (${[...new Set(before.map(x => x.h))].join(', ')} px) and the text its size (${[...new Set(before.map(x => x.f))].join(', ')} px), and the caret stays in view (${tr.filter(x => x.caret === false).length} frames hidden); after it the window is ${h} px, as a fresh fit gives (${Math.round(want)} px) (${sayW(a)})`);
      await p.keyboard.press('Escape');
      await clear(); await place({ x: 40, y: 40, w: 640, h: 520 });
      await ftTap(p, k, '#add');
      for (const [i, name] of ['Самостоятельное чтение', 'Handwriting practice', 'https://' + DOCS].entries()) { if (i) await p.keyboard.press('Enter'); await p.keyboard.type(name, { delay: 20 }); await p.waitForTimeout(900); }
      const b = await look();
      await p.keyboard.press('Escape');
      ok(gap(b) && b.whole && b.broken.every(linkWord), `typed into a new list, Самостоятельное чтение, Handwriting practice, and a long link leave ${Math.round(b.slack)} px under Add item, and every item shows (${sayW(b)})`);
      const q = await ctx.newPage(); q.on('pageerror', e => errors.push('second tab: ' + e.message));
      try {
        await q.goto(BASE); await boardUp(q);
        await eventually(() => q.evaluate(k => { const w = window.__board21.state.wins.get(k); return !!(w && w.connected && w.menuItems.length); }, k));
        await p.bringToFront();
        await clear(); await place({ x: 40, y: 40, w: 640, h: 360 });
        await ftPut(p, k, wlist(['Unpack', 'Morning work'])); await tdSettle(p, k);
        await ftTap(p, k, '#add'); await tdSettle(p, k); await p.waitForTimeout(600);
        await tracer.start(); await p.waitForTimeout(100);
        await p.keyboard.type('Самостоятельное чтение', { delay: 120 });
        const t2 = await tracer.at();
        await p.waitForTimeout(1500);
        const c = await look(), tr2 = await tracer.stop(), b2 = tr2.filter(x => x.t <= t2 + 300);
        await p.keyboard.press('Escape');
        ok(b2.length > 10 && b2.every(x => x.h === b2[0].h) && c.whole, `with the board in a second tab too, the window keeps its height until the pause (${[...new Set(b2.map(x => x.h))].join(', ')} px), then fits (${tr2[tr2.length - 1].h} px, ${sayW(c)})`);
      } finally { await q.close(); }
    });

    // ---- Typing, then Enter or a tap elsewhere, in the smallest window: nothing changes while typing, then the window fits
    // once, its height changing in one step at most and the text's size at most once, to what a fresh fit gives.
    await part('typing, then Enter or a tap elsewhere', async () => {
      await clear(); await place({ x: 40, y: 40, w: MIN.w, h: MIN.h + 40 });
      await ftPut(p, k, wlist(['Unpack', 'Morning work', 'Reading'])); await tdSettle(p, k);
      await ftTap(p, k, '#add'); await tdSettle(p, k);
      const once = async end => {
        await tracer.start(); await p.waitForTimeout(100);
        await p.keyboard.type('Самостоятельное чтение', { delay: 60 });
        const t1 = await tracer.at();
        await end(); await p.waitForTimeout(1500);
        const g = await tdSettle(p, k), tr = await tracer.stop();
        const before = tr.filter(x => x.t <= t1), after = tr.filter(x => x.t > t1), from = before[0].h, to = tr[tr.length - 1].h;
        return { still: before.length > 5 && before.every(x => x.h === from && x.f === before[0].f), h: changes(after, 'h'), f: changes(after, 'f'), from, to, want: fresh(from, to, g), g };
      };
      const sayO = x => `${x.still ? 'nothing changed while typing' : 'CHANGED WHILE TYPING'}; then ${x.from} to ${x.to} px in ${x.h} step${x.h === 1 ? '' : 's'}, as a fresh fit gives (${Math.round(x.want)} px), and the text’s size changed ${x.f} time${x.f === 1 ? '' : 's'}`;
      const good = x => x.still && x.h <= 1 && x.f <= 1 && Math.abs(x.to - x.want) <= 1.5 && x.g.whole;
      const e = await once(() => p.keyboard.press('Enter'));
      const t = await once(() => p.mouse.click(1250, 690));
      ok(good(e), `${MIN.w} × ${MIN.h}, typing then Enter fits once (${sayO(e)})`);
      ok(good(t), `${MIN.w} × ${MIN.h}, typing then a tap elsewhere fits once (${sayO(t)})`);
    });

    // ---- Add item, a paste into a name, and Numbers still grow the window straight away, well before a pause would.
    await part('Add item, a paste, and Numbers grow the window straight away', async () => {
      await p.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
      await clear(); await place({ x: 40, y: 40, w: 640, h: 520 });
      await ftPut(p, k, wlist(['Line up', 'Snack', 'Go to gym'])); await tdSettle(p, k);
      const soon = async act => { const h = (await tdGeo(p, k)).win.h; await act(); await p.waitForTimeout(300); return Math.round((await tdGeo(p, k)).win.h - h); };
      const add = await soon(() => ftTap(p, k, '#add'));
      await p.keyboard.type('Read'); await p.waitForTimeout(800);
      await copyText(p, ' a book, then put it back on the cart by the door');
      const paste = await soon(() => p.keyboard.press('Control+V'));
      await p.keyboard.press('Escape'); await tdSettle(p, k); await p.waitForTimeout(600);
      const numbers = await soon(async () => { await p.click(`.win[data-ikey="${k}"] .win-label`); await p.waitForSelector('#menu.open'); await p.click('#menu [data-id="numbers"]'); });
      if (await p.locator('#menu.open').count()) await p.keyboard.press('Escape');
      const g = await tdSettle(p, k);
      await tdChoose(p, k, 'numbers');
      ok(add > 0 && paste > 0 && numbers > 0 && g.whole, `within 300 ms the window grows for Add item (${add} px), a paste into a name (${paste} px), and Numbers (${numbers} px), and every item shows (${g.whole})`);
    });

    // ---- Русский, in a new list in the usual window: Add item stays on one line once the first items come.
    await part('Русский', async () => {
      await clear(); await place({ x: 40, y: 40, w: 640, h: 520 });
      await setLanguage(p, k, 'ru'); await p.waitForTimeout(800);
      await ftTap(p, k, '#add');
      for (const [i, name] of ['Обед', 'Чтение'].entries()) { if (i) await p.keyboard.press('Enter'); await p.keyboard.type(name); }
      await p.keyboard.press('Escape');
      await tdSettle(p, k);
      const lines = await p.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('html').evaluate(() => { const g = document.createRange(); g.selectNodeContents(document.querySelector('#add .words')); return new Set([...g.getClientRects()].filter(q => q.width > 0.5).map(q => Math.round(q.top))).size; });
      ok(lines === 1, `in Русский, Add item stays on one line once there are items (${lines} lines)`);
    });

    // ---- Русский, the usual window: Математика in a list that came from another tab, with Numbers off, on, and off.
    await part('whole words, Русский', async () => {
      await ftPut(p, k, { title: '', items: [] });
      await setLanguage(p, k, 'ru'); await p.waitForTimeout(800);
      await ftPut(p, k, wlist(['Разобрать', 'Утреннее задание', 'Чтение', 'Математика', 'Обед']));
      const a = await look();
      await tdChoose(p, k, 'numbers');
      const b = await look();
      await tdChoose(p, k, 'numbers');
      const c = await look();
      ok([a, b, c].every(fine) && b.f <= a.f && c.f === a.f, `Русский: every word whole, Математика too, and Add item on one line, with Numbers off, on, and off again (${[a, b, c].map(sayW).join('; ')})`);
    });

    // ---- Українська, the smallest width: twelve items, so two-digit Numbers, with Emoji symbols on. As they come, after
    // the teacher resizes the window, and with Emoji symbols, then Numbers, turned off. With Emoji symbols on, a word as
    // long as Математика may break in two on a Chromebook.
    await part('whole words, Українська, the smallest width', async () => {
      await ftPut(p, k, { title: '', items: [] });
      await setLanguage(p, k, 'uk'); await p.waitForTimeout(800);
      await ftSize(p, k, MIN.w, 1100);
      await ftPut(p, k, wlist(['Прибирання', 'Математика', 'Рюкзак', 'Читання', 'Обід', 'Музика', 'Спорт', 'Перерва', 'Наука', 'Письмо', 'Співи', 'Гра']));
      await tdChoose(p, k, 'numbers');
      const a = await look();
      await ftSize(p, k, MIN.w, 1100);
      const b = await look();
      await tdChoose(p, k, 'emoji');
      const c = await look();
      await tdChoose(p, k, 'numbers');
      const d = await look();
      const shows = x => x.add === 1 && x.whole && x.broken.every(w => /^Математика /.test(w));
      ok([a, b].every(shows) && [c, d].every(fine) && c.f >= b.f && d.f >= c.f, `${MIN.w} wide, Українська: every name shows and Add item stays on one line as the items come with Numbers on, and after a resize, where only Математика may break; with Emoji symbols off, and with Numbers off too, every word is whole (${[a, b, c, d].map(sayW).join('; ')})`);
    });

    ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await ctx.close();
  }],
  ['To Do: ⋯ on every item, very muted (a tap opens its menu, a drag moves the item, Escape puts it back)', async (browser) => {
    const errors = [];
    const { ctx, p, k } = await tdBoard(browser, errors);
    const EN = wordsOf('todo', 'en');
    const frame = p.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('html');
    await ftSize(p, k, 640, 480);
    await ftPut(p, k, TD_LIST()); await p.waitForTimeout(400);
    // Each row's ⋯: how strong it shows (its opacity, with its dots'), or 0 where it doesn't.
    const dots = () => frame.evaluate(() => [...document.querySelectorAll('#list .row')].map(r => {
      const m = r.querySelector('.more'), s = m && m.querySelector('svg'), cs = e => getComputedStyle(e);
      return m && m.getClientRects().length && cs(m).visibility !== 'hidden' ? Math.round(+cs(m).opacity * +cs(s).opacity * 100) / 100 : 0;
    }));
    const menu = () => frame.evaluate(() => { const m = document.getElementById('rowmenu'); return m.hidden ? null : [...m.querySelectorAll('button')].map(b => b.textContent + (b.disabled ? ' (off)' : '')).join(' | '); });
    const saves = () => p.evaluate(k => window.__board21.state.wins.get(k).lastSaveAt || 0, k);
    const where = () => p.evaluate(k => JSON.stringify(window.__board21.state.wins.get(k).disp), k);
    const muted = a => a.length === 3 && a.every(o => o > 0 && o < 0.5);

    // ---- Not selected, selected, and while an item is typed in: ⋯ on every row, muted.
    await p.mouse.click(1250, 690); await p.waitForTimeout(300);
    const off = await dots(), sel = await p.evaluate(() => window.__board21.state.focused);
    await p.evaluate(k => window.__board21.focusWin(k), k); await p.waitForTimeout(300);
    const on = await dots();
    await ftTap(p, k, '#list .row:nth-child(2) .name'); await p.waitForTimeout(300);
    const typing = await dots();
    ok(sel !== k && muted(off) && muted(on) && muted(typing), `⋯ shows on every item, muted, with the window not selected (${off.join(', ')}), selected (${on.join(', ')}), and while an item is typed in (${typing.join(', ')})`);
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);

    // ---- A tap opens its item's menu; a second tap closes it.
    await ftTap(p, k, '#list .row:nth-child(1) .more'); await p.waitForTimeout(300);
    const m1 = await menu();
    await ftTap(p, k, '#list .row:nth-child(1) .more'); await p.waitForTimeout(300);
    const m2 = await menu();
    ok(m1 === `${EN.t('up')} (off) | ${EN.t('down')} | ${EN.t('emoji.remove')} | ${EN.t('delete', { name: 'Line up' })}` && m2 === null, `a tap on ⋯ opens its item’s menu (${m1}), and a second tap closes it (${m2 === null ? 'closed' : m2})`);

    // ---- A drag of the third item's ⋯ above the first moves it there, saved; no menu opens, and the window stays put.
    const win0 = await where();
    const a = await ftAt(p, k, '#list .row:nth-child(3) .more'), top = await ftAt(p, k, '#list .row:nth-child(1) .name');
    if (a && top) {
      await p.mouse.move(a.x, a.y); await p.mouse.down();
      for (let i = 1; i <= 12; i++) await p.mouse.move(a.x, a.y + (top.y - 30 - a.y) * i / 12);
      await p.waitForTimeout(250); await p.mouse.up(); await p.waitForTimeout(600);
    }
    let s = await tdSaved(p, k), L = await tdLook(p, k);
    ok(!!a && s.items.map(x => x.name).join(' | ') === 'Read | Line up | Snack' && tdNames(L) === 'Read | Line up | Snack' && await menu() === null && await where() === win0,
      `a drag of the third item’s ⋯ above the first moves it there and saves the order (${s.items.map(x => x.name).join(' | ')}); no menu opens, and the window stays put`);

    // ---- Escape mid-drag puts it back and saves nothing, with the keyboard on the board before the drag.
    await p.mouse.click(1250, 690); await p.waitForTimeout(300);
    const b = await ftAt(p, k, '#list .row:nth-child(1) .more'), n0 = await saves(), s0 = JSON.stringify(await tdSaved(p, k));
    if (b) {
      await p.mouse.move(b.x, b.y); await p.mouse.down();
      for (let i = 1; i <= 8; i++) await p.mouse.move(b.x, b.y + 18 * i);
      await p.keyboard.press('Escape'); await p.waitForTimeout(300);
      await p.mouse.up(); await p.waitForTimeout(600);
    }
    s = await tdSaved(p, k); L = await tdLook(p, k);
    ok(!!b && JSON.stringify(s) === s0 && await saves() === n0 && tdNames(L) === 'Read | Line up | Snack' && await menu() === null && await where() === win0,
      `Escape mid-drag puts the item back and saves nothing, after a tap on the board (${tdNames(L)}; ${await saves() === n0 ? 'no save' : 'SAVED'})`);
    ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await ctx.close();
  }],
  ['To Do: Numbers (in To Do ⌄ between Title and Emoji symbols; 1 to n before the boxes, lined up; a tap on a number checks its item; kept in config)', async (browser) => {
    const errors = [];
    const part = async (name, fn) => { try { await fn(); } catch (err) { ok(false, `${name}: crashed: ${(err && err.stack) || err}`); } };
    const { ctx, p, k } = await tdBoard(browser, errors);
    const EN = wordsOf('todo', 'en'), RU = wordsOf('todo', 'ru'), MENU = key => (EN.table.board[key] || {}).en;
    const seq = n => Array.from({ length: n }, (_, i) => String(i + 1)).join(',');
    const nums = N => N.map(x => x.n || '·').join(',');
    await ftSize(p, k, 640, 480);
    await ftPut(p, k, TD_LIST()); await p.waitForTimeout(400);
    await part('the menu row', async () => {
      const rows = await tdRows(p, k), N = await tdNums(p, k);
      ok(rows === `${MENU('menu.title')} | ${MENU('menu.numbers')} | ✓ ${MENU('menu.emoji')} | ${MENU('menu.uncheck')} (off) | ${MENU('menu.clear')} (off)` && N.every(x => !x.n),
        `To Do ⌄: Title, Numbers, then Emoji symbols; Numbers is off at first, and no number shows (${rows}; ${nums(N)})`);
      await tdChoose(p, k, 'numbers');
      const M = await tdNums(p, k), c = await tdConf(p, k);
      ok(nums(M) === seq(3) && M.every(x => x.inCheck && x.right <= x.boxL + 0.5) && !!c && c.numbers === true && Object.keys(c).sort().join(',') === 'emoji,numbers,title' && (await tdRows(p, k)).includes(`✓ ${MENU('menu.numbers')}`),
        `Numbers on: 1, 2, and 3 before the boxes, each part of its box’s button, and kept in config (${nums(M)}; ${JSON.stringify(c)})`);
      ok(M.every((x, i) => x.label === EN.t('item.numbered', { n: i + 1, name: x.name })), `screen readers hear each number before its name (${M.map(x => x.label).join(' | ')})`);
    });
    await part('a tap on a number', async () => {
      await ftTap(p, k, '#list .row:nth-child(2) .num'); await p.waitForTimeout(450);
      const s = await tdSaved(p, k);
      ok(s.items.map(x => (x.done ? '✓' : '·')).join('') === '·✓·', `a tap on 2 checks the second item (${s.items.map(x => (x.done ? '✓' : '·')).join('')})`);
    });
    await part('ten items, a move, and Emoji symbols off', async () => {
      await ftPut(p, k, { title: '', items: TD_NAMES.slice(0, 10).map((name, i) => ({ id: 'n' + i, name, emoji: '', done: i === 3 })) }); await p.waitForTimeout(800);
      let N = await tdNums(p, k);
      ok(nums(N) === seq(10) && N.every(x => x.left >= 0 && x.right <= x.boxL + 0.5) && Math.abs(N[8].right - N[9].right) < 0.5,
        `with ten items, 1 to 10 before the boxes, 9 and 10 lined up on the right (${nums(N)}; right edges ${N.slice(7).map(x => (x.right == null ? '–' : x.right.toFixed(1))).join(', ')})`);
      await ftTap(p, k, '#list .row:nth-child(1) .more'); await p.waitForTimeout(300);
      await ftTap(p, k, '#rowmenu [data-act="down"]'); await p.waitForTimeout(500);
      N = await tdNums(p, k);
      ok(N[0].name === TD_NAMES[1] && N[1].name === TD_NAMES[0] && nums(N) === seq(10), `a move renumbers: ${N.slice(0, 2).map(x => x.n + ' ' + x.name).join(', ')} (${nums(N)})`);
      await tdChoose(p, k, 'emoji');
      N = await tdNums(p, k);
      ok(nums(N) === seq(10) && N.every(x => x.right <= x.boxL + 0.5), `with Emoji symbols off too, the numbers show (${nums(N)})`);
      await tdChoose(p, k, 'emoji');
    });
    await part('Русский', async () => {
      await setLanguage(p, k, 'ru'); await p.waitForTimeout(800);
      const rows = await tdRows(p, k), N = await tdNums(p, k);
      ok(rows.includes(`✓ ${MENU('menu.numbers')}`) && nums(N) === seq(10) && N[0].label === RU.t('item.numbered', { n: 1, name: N[0].name }),
        `Русский: the menu row stays Numbers, the numbers show, and the box’s name is ${N[0] && N[0].label} (${rows})`);
    });
    ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await ctx.close();
  }],
  ['To Do: pasting lines (each line an item with its own emoji, bullets and numbers dropped; into a name, the title, or the window; one link stays the board’s; at most 60; nothing while locked)', async (browser) => {
    const errors = [];
    const part = async (name, fn) => { try { await fn(); } catch (err) { ok(false, `${name}: crashed: ${(err && err.stack) || err}`); } };
    const { ctx, p, k } = await tdBoard(browser, errors);
    const EN = wordsOf('todo', 'en');
    const frame = p.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('html');
    const paste = text => sendFiles(p, k, 'paste', [], { text });
    const list = s => (s ? s.items : []).map(x => (x.emoji ? x.emoji + ' ' : '') + x.name).join(' | ');
    const suggested = names => frame.evaluate((html, names) => Promise.all(names.map(n => Board21.suggestEmoji(n))), names);
    const blur = () => frame.evaluate(() => { if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); });
    await ftSize(p, k, 640, 480);
    await ftPut(p, k, TD_LIST()); await p.waitForTimeout(400);

    // ---- Into a name, at its caret: the first line joins it, each other line is a new item after it, and every new item
    // gets the emoji Board21.suggestEmoji gives for its name. A line that starts with an emoji keeps it.
    await part('into a name', async () => {
      await ftTap(p, k, '#list .row:nth-child(2) .name'); await p.keyboard.press('End'); await p.waitForTimeout(200);
      const took = await paste('s\n• Reading\r\n2) Lunch\n\n(3)\tMath\r🦄 Art - [ ] Recess *');
      await p.waitForTimeout(1500);
      const s = await tdSaved(p, k), e = await suggested(['Reading', 'Lunch', 'Math', 'Recess']);
      const caret = await frame.evaluate(() => { const a = document.activeElement, g = getSelection(); return { name: a && a.classList.contains('name') ? a.textContent : '', at: g.rangeCount ? g.getRangeAt(0).startOffset : -1 }; });
      ok(took && !!s && s.items.map(x => x.name).join(' | ') === 'Line up | Snacks | Reading | Lunch | Math | Art | Recess | Read',
        `a paste of seven lines into Snack’s name: the first joins it at the caret, each other line is an item after it, its bullet or number gone, and the empty lines make none (${list(s)})`);
      ok(!!s && e.every(Boolean) && s.items.slice(2, 7).map(x => x.emoji).join(' ') === [e[0], e[1], e[2], '🦄', e[3]].join(' '),
        `every pasted item gets the emoji Board21.suggestEmoji gives for its name, and Art keeps the 🦄 it started with (${list(s)}; suggested ${e.join(' ')})`);
      ok(caret.name === 'Recess' && caret.at === 6, `the caret ends at the end of the last new item (${JSON.stringify(caret)})`);
      await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    });

    // ---- Into the title: the first line goes in the title, and the others become items at the top.
    await part('into the title', async () => {
      await tdChoose(p, k, 'title');
      await ftTap(p, k, '#title'); await p.waitForTimeout(200);
      const n = ((await tdSaved(p, k)) || { items: [] }).items.length;
      const took = await paste('Friday jobs\nUnpack\nMorning work');
      await p.waitForTimeout(800);
      const s = await tdSaved(p, k);
      ok(took && s.title === 'Friday jobs' && s.items.slice(0, 2).map(x => x.name).join(' | ') === 'Unpack | Morning work' && s.items.length === n + 2,
        `a paste into the title: Friday jobs goes in the title, and the other lines are items at the top (${JSON.stringify(s.title)}; ${list(s)})`);
      await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    });

    // ---- With nothing typed in: the lines go at the end, even one, pasted with Ctrl+V after a tap on the board and one on
    // the window's title bar (the keyboard stays on the board). One link alone stays the board's, with or without its https://.
    // A web address with no path, or an email, alone is an item.
    await part('nothing typed in', async () => {
      await p.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
      await p.mouse.click(1250, 690); await p.waitForTimeout(200);   // (the keyboard on the board)
      const bar = await p.locator(`.win[data-ikey="${k}"] .win-title`).boundingBox();
      await p.mouse.click(bar.x + bar.width * 0.7, bar.y + bar.height / 2); await p.waitForTimeout(300);
      const n = (await tdSaved(p, k)).items.length;
      for (const t of ['Spelling\nGym', 'Writing']) { await copyText(p, t); await p.keyboard.press('Control+V'); await p.waitForTimeout(600); }
      await p.waitForTimeout(400);
      let s = await tdSaved(p, k);
      ok(s.items.length === n + 3 && s.items.slice(-3).map(x => x.name).join(' | ') === 'Spelling | Gym | Writing', `with the window selected by its title bar, Ctrl+V puts pasted lines at the end, even one (${list(s)})`);
      const links = [];
      for (const t of ['https://example.com/lesson', 'example.com/lesson', 'www.example.com']) links.push(await paste(t));
      await p.waitForTimeout(400);
      s = await tdSaved(p, k);
      ok(links.every(x => !x) && s.items.length === n + 3, `one link alone isn’t taken, with or without its https://, so it goes to the board (${links.map(x => (x ? 'taken' : 'not taken')).join(', ')}; ${s.items.length} items)`);
      const plain = [];
      for (const t of ['classroom.google.com', 'ms.lee@example.org']) plain.push(await paste(t));
      await p.waitForTimeout(400);
      s = await tdSaved(p, k);
      ok(plain.every(Boolean) && s.items.slice(-2).map(x => x.name).join(' | ') === 'classroom.google.com | ms.lee@example.org',
        `a web address without a path, or an email, pasted alone is still an item (${plain.map(x => (x ? 'taken' : 'not taken')).join(', ')}; ${list(s)})`);
    });

    // ---- Past 60: the rest are dropped, and the board says how many went in. A list already full takes none, and says so.
    await part('at most 60', async () => {
      await blur();
      const toasts = async () => { const t = await p.locator('#toasts .toast').allTextContents(); await p.evaluate(() => document.querySelectorAll('#toasts .toast').forEach(t => t.remove())); return t; };
      await toasts();
      const n = (await tdSaved(p, k)).items.length;
      await paste(Array.from({ length: 70 }, (_, i) => 'Job ' + (i + 1)).join('\n')); await p.waitForTimeout(1500);
      const s = await tdSaved(p, k), t = await toasts(), g = await tdSettle(p, k);
      ok(s.items.length === 60 && s.items[59].name === 'Job ' + (60 - n) && t.some(x => x.includes(EN.ui('toast.max', { n: 60 - n }))) && g.whole,
        `a paste past 60 items keeps the first ${60 - n} lines (${s.items.length} items, the last ${s.items[59] && s.items[59].name}), the board says “${EN.ui('toast.max', { n: 60 - n })}” (${t.join(' | ')}), and every item shows (${g.whole}, ${g.f} px)`);
      await paste('Spelling\nGym'); await p.waitForTimeout(800);
      const s2 = await tdSaved(p, k), t2 = await toasts();
      ok(s2.items.length === 60 && s2.items[59].name === 'Job ' + (60 - n) && t2.length === 1 && t2[0].includes(EN.ui('toast.full')),
        `a paste into a full list adds nothing, and the board says “${EN.ui('toast.full')}” (${s2.items.length} items; ${t2.join(' | ')})`);
    });

    // ---- Locked: a paste adds nothing and isn't taken.
    await part('locked', async () => {
      await ftPut(p, k, TD_LIST()); await p.waitForTimeout(400);
      await lockBoard(p, 'widgets'); await blur();
      const took = await paste('Read\nWrite'); await p.waitForTimeout(600);
      const s = await tdSaved(p, k);
      await unlockBoard(p);
      ok(!took && s.items.length === 3, `locked, a paste adds nothing and isn’t taken (${took ? 'taken' : 'not taken'}, ${list(s)})`);
    });
    ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await ctx.close();
  }],
  ['To Do: Follow Task Timer (its row in To Do ⌄, the list and its boxes, edits to the schedule, and off)', async (browser) => {
    const errors = [];
    const part = async (name, fn) => { try { await fn(); } catch (err) { ok(false, `${name}: crashed: ${(err && err.stack) || err}`); } };
    const { ctx, p, k } = await tdBoard(browser, errors);
    const ROW = (wordsOf('todo', 'en').table.board['menu.follow'] || {}).en;
    let tt = null;

    // ---- 1. The row: only while a Task Timer has an activity, open or closed.
    await part('the menu row', async () => {
      const none = await tfHas(p, k);
      tt = await tfTimer(p, k);
      const empty = await tfHas(p, k);
      await tfSet(p, tt, ttPlan(TF_TASKS));
      const some = await eventually(() => tfHas(p, k)), menu = await ftMenuOf(p, k);
      ok(!none && !empty && some && menu.includes(` | ✓ Emoji symbols | ${ROW} | — | Uncheck all (off) | `), `${ROW} shows once a Task Timer has an activity, after Emoji symbols and above the line (no Task Timer ${none}, an empty one ${empty}; ${menu})`);
      await p.evaluate(k => window.__board21.closeWin(k), tt); await p.waitForTimeout(500);
      const closed = await tfHas(p, k);
      await p.evaluate(() => window.__board21.openWidget('task-timer')); await ttUp(p, tt);
      await tfSet(p, tt, ttPlan([])); const gone = await eventually(async () => !await tfHas(p, k));
      await tfSet(p, tt, ttPlan(TF_TASKS)); await eventually(() => tfHas(p, k)) || ok(false, 'the row comes back');
      await lockBoard(p, 'widgets'); const locked = await ftMenuOf(p, k); await unlockBoard(p);
      ok(closed && gone && locked.includes(`${ROW} (off)`), `it stays with the Task Timer closed, goes once its activities do, and is greyed on a locked board (closed ${closed}, emptied ${gone}; ${locked})`);
    });

    // ---- 2. An empty To Do follows: the schedule's emoji, names, and order, and nothing to edit.
    await part('an empty list follows', async () => {
      await tfFollow(p, k);
      const want = tfSay('···', TF_TASKS), got = await tfIs(p, k, want), L = await tdLook(p, k), c = await tdConf(p, k), menu = await ftMenuOf(p, k);
      ok(got && !L.add && !L.more && L.rows.every(r => !r.editable) && c.follow === true, `the list is the schedule, with no Add item, no ⋯, and no typing (${await tfList(p, k)}; Add item ${L.add}, ${L.more} ⋯; ${JSON.stringify(c)})`);
      await tfBox(p, k, 0);
      const checked = await ftMenuOf(p, k);
      await tfBox(p, k, 0);
      ok(menu.includes(`✓ ${ROW}`) && /Uncheck all \(off\) \| Clear checked… \(off\)/.test(checked), `the row is checked, and Uncheck all and Clear checked… stay greyed with a box checked (${checked})`);
      await setLanguage(p, k, 'es');
      const es = [['📚', 'Buddy read'], ['🧹', wordsOf('todo', 'es').t('card.cleanUp')], ['⭐', '']];
      ok(await tfIs(p, k, tfSay('···', es)), `in a Spanish window, a picture card’s name is in Spanish, and a typed one stays as typed (${await tfList(p, k)})`);
      await setLanguage(p, k, 'en');
    });

    // ---- 3. The boxes: each activity is checked once it ends. A tap still works.
    const step = async (checks, what) => ok(await tfIs(p, k, tfSay(checks)), `${what}: ${checks} (${await tfList(p, k)})`);
    const next = async () => { await ftTap(p, tt, '#btn-next'); };
    await part('the boxes', async () => {
      await tfSet(p, tt, ttRun(1200000, 0, TF_FOUR));
      await step('····', 'a schedule that has just started');
      await next(); await step('✓···', 'Next checks the first');
      await tfBox(p, k, 2); await step('✓·✓·', 'a tap checks a box early');
      await next(); await step('✓✓✓·', 'Next checks the second, and the box checked early stays checked');
      await tfBox(p, k, 0); await step('·✓✓·', 'a tap unchecks a box');
      await next(); await step('·✓✓·', 'Next checks only what just ended');
      await tdChoose(p, tt, 'start_over'); await step('····', 'Start over clears every box');
      await tdChoose(p, tt, 'undo'); await step('✓✓✓·', 'Undo brings the checks back');
      await tdChoose(p, tt, 'autoNext');   // (Keep going off: time's up waits)
      await tfSet(p, tt, ttRun(1500, 0, TF_FOUR)); await step('····', 'the first activity again');
      await step('✓···', 'time’s up checks the current one');
      const party = (await tdLook(p, k)).party;
      await tfSet(p, tt, ttRun(1500, 3, TF_FOUR)); await step('✓✓✓·', 'the last activity runs');
      await step('✓✓✓✓', 'All done checks them all');
      const after = (await tdLook(p, k)).party, f0 = (await tdSettle(p, k)).f;
      await p.reload(); await boardUp(p);
      const again = await tfIs(p, k, tfSay('✓✓✓✓')), f1 = (await tdSettle(p, k)).f;
      ok(again && Math.abs(f1 - f0) <= 1, `after a reload the list is the same, at the same size (${await tfList(p, k)}; ${f0} and ${f1} px)`);
      ok(party === 0 && after === 1 && (await tdLook(p, k)).party === 0, `the 🎉 shows as the last activity ends, and never as the window opens (${party}, then ${after}; after a reload ${(await tdLook(p, k)).party})`);
    });

    // ---- Edits to the schedule: a box checked early keeps its activity.
    await part('edits', async () => {
      await tfSet(p, tt, ttRun(1200000, 1, TF_FOUR)); await step('✓···', 'the second activity runs');
      await tfBox(p, k, 3);
      const E = [['📚', 'Reading', 20, '#4f8ef7'], ['✏️', 'Spelling', 15, '#14b8a6'], ['🧹', 'Tidy', 5, '#34d399'], ['🔢', 'Math', 10, '#a78bfa'], ['🎨', 'Paint', 5, '#38bdf8']];
      await tfSet(p, tt, ttRun(1200000, 1, E));
      ok(await tfIs(p, k, tfSay('✓·✓··', E)), `renamed, moved, and added activities show, and the box checked early goes with its activity (${await tfList(p, k)})`);
      await tfSet(p, tt, ttRun(1200000, 0, E.slice(1)));
      ok(await tfIs(p, k, tfSay('·✓··', E.slice(1))), `a deleted activity goes, and the others keep their boxes (${await tfList(p, k)})`);
    });

    // ---- Title still works. Enter there ends the typing, as the names take none.
    await part('the title', async () => {
      const was = await tfList(p, k);
      await tdChoose(p, k, 'title'); await ftTap(p, k, '#title'); await p.keyboard.type('Today'); await p.keyboard.press('Enter'); await p.keyboard.type('zz'); await p.waitForTimeout(300);
      const s = await tdSaved(p, k), at = await p.frameLocator(`.win[data-ikey="${k}"] iframe`).locator('html').evaluate(() => document.activeElement.id || document.activeElement.tagName);
      ok(s.title === 'Today' && at === 'BODY' && await tfList(p, k) === was && (await tdConf(p, k)).follow === true, `with Title on, Enter in the title ends the typing, and the list still follows (“${s.title}”; the keyboard is in ${at}; ${await tfList(p, k)})`);
    });

    // ---- 7. Off: the list stays, and it's an ordinary To Do again.
    await part('off', async () => {
      const was = await tfList(p, k);
      await tfFollow(p, k); await p.waitForTimeout(300);
      const L = await tdLook(p, k), c = await tdConf(p, k), now = await tfList(p, k);
      await ftTap(p, k, '#list .row:nth-child(1) .name'); await p.keyboard.press('End'); await p.keyboard.type(' words'); await p.keyboard.press('Escape');
      await tfSet(p, tt, ttRun(1200000, 1, TF_FOUR)); await p.waitForTimeout(500);
      ok(now === was && L.add && L.more === 4 && !c.follow && (await tfList(p, k)).startsWith('·✏️ Spelling words | ✓🧹 Tidy'), `turned off, the items and their checks stay and can be edited, and the schedule changes nothing (${await tfList(p, k)}; Add item ${L.add}; ${JSON.stringify(c)})`);
    });
    ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await ctx.close();
  }],
  ['To Do: Follow Task Timer with a list already there (a new To Do follows, and nothing typed is ever replaced)', async (browser) => {
    const errors = [];
    const part = async (name, fn) => { try { await fn(); } catch (err) { ok(false, `${name}: crashed: ${(err && err.stack) || err}`); } };
    const { ctx, p, k } = await tdBoard(browser, errors);
    let tt = null, f = null;

    // ---- 4. This window stays exactly as it is. A new one follows, near it, in its language, with its Numbers.
    await part('a new To Do', async () => {
      const old = await addWin(p, 'todo');
      await ftPut(p, old, TD_LIST({ title: 'Old jobs' })); await p.waitForTimeout(300);
      await p.evaluate(k => window.__board21.closeWin(k), old); await p.waitForTimeout(300);
      tt = await tfTimer(p, k, ttPlan(TF_FOUR));
      await ftPut(p, k, TD_LIST({ title: 'Jobs', done: [0] })); await tdChoose(p, k, 'numbers'); await setLanguage(p, k, 'ru');
      const all = q => p.evaluate(k => { const S = window.__board21.state; return JSON.stringify([S.data.get(k), S.conf.get(k), S.insts.get(k).rect]); }, q);
      const was = [await all(k), await all(old)];
      await tfFollow(p, k);
      const opened = await eventually(async () => !!(f = ((await tfAll(p)).find(x => x.k !== k && x.k !== old) || {}).k));
      const list = opened && await tfIs(p, f, tfSay('····')), T = await tfAll(p), n = T.find(x => x.k === f) || {};
      ok(list && T.length === 3 && n.language === 'ru' && n.conf.numbers === true && n.conf.follow === true && n.front, `a new To Do follows, in front, in this window’s language with its Numbers (${JSON.stringify(T)})`);
      ok(await all(k) === was[0] && await all(old) === was[1] && !T.find(x => x.k === old).open, `the list that was there, and a closed one, don’t change at all (${await all(k)})`);
    });
    await part('a second pick', async () => {
      await p.evaluate(k => window.__board21.focusWin(k), k);
      await tfFollow(p, k);
      const pulse = await p.locator(`.win[data-ikey="${f}"].attention`).count(), T = await tfAll(p);
      ok(T.length === 3 && T.find(x => x.k === f).front && pulse === 1, `a second pick brings that one to the front with a pulse, and opens no other (${T.length} To Dos, ${pulse} pulsing)`);
      await p.evaluate(k => window.__board21.closeWin(k), f); await p.waitForTimeout(300);
      await tfFollow(p, k);
      const back = await eventually(async () => (await tfAll(p)).some(x => x.k === f && x.open && x.front)), T2 = await tfAll(p);
      ok(back && T2.length === 3 && await tfIs(p, f, tfSay('····')), `closed and picked again, the same one opens, and no other (${JSON.stringify(T2.map(x => [x.k, x.open]))})`);
    });
    // The message that opens one: only from To Do, and never on a locked board.
    await part('the message', async () => {
      await p.evaluate(k => window.__board21.deleteInstance(k), f); await p.waitForTimeout(300);
      const n = (await tfAll(p)).length, note = await addWin(p, 'notes');
      for (const q of [note, tt]) await ttIn(p, q, () => parent.postMessage({ b21: 1, type: 'followTasks' }, '*'));
      await lockBoard(p, 'widgets');
      await ttIn(p, k, () => parent.postMessage({ b21: 1, type: 'followTasks' }, '*')); await p.waitForTimeout(500);
      await unlockBoard(p);
      const kept = (await tfAll(p)).length;
      await ttIn(p, k, () => parent.postMessage({ b21: 1, type: 'followTasks' }, '*'));
      ok(kept === n && await eventually(async () => (await tfAll(p)).length === n + 1), `another widget, or a locked board, opens none, and To Do on an unlocked one does (${n}, ${kept}, then ${(await tfAll(p)).length})`);
    });

    // ---- 9. A board made from a template: an empty To Do that follows nothing yet. An item added there turns it off.
    await part('a template', async () => {
      for (const typed of [false, true]) {
        const tpl = await p.evaluate(() => window.__board21.buildExport('template')), one = tpl.instances.filter(i => i.widgetId === 'task-timer' || (i.config && i.config.follow));
        await p.evaluate(j => window.__board21.applyImport(j, 'replace'), Object.assign(tpl, { instances: one })); await p.waitForTimeout(800);
        const T = await tfAll(p), q = T[0].k, t2 = await p.evaluate(() => [...window.__board21.state.insts.keys()].find(x => x.startsWith('task-timer:')));
        await ttUp(p, t2);
        const L = await tdLook(p, q);
        if (typed) { await ftTap(p, q, '#add'); await p.keyboard.type('Bring glue'); await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
        await tfSet(p, t2, ttPlan(TF_OTHER));
        if (typed && !await eventually(() => tfHas(p, q))) ok(false, 'the schedule reaches it');
        const got = await tfIs(p, q, tfSay('··', TF_OTHER), typed ? 600 : 3000), c = await tdConf(p, q);
        if (typed) ok(L.add && !L.rows.length && !got && /^·\S* Bring glue$/.test(await tfList(p, q)) && !c.follow, `an item typed there turns following off, and the schedule never replaces it (${await tfList(p, q)}; ${JSON.stringify(c)})`);
        else ok(one.length === 2 && one.every(i => i.data === null) && T.length === 1 && L.add && !L.rows.length && got && c.follow === true, `from a template, To Do is empty with Add item, then follows once the Task Timer has activities (Add item ${L.add}; ${await tfList(p, q)})`);
      }
    });
    ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await ctx.close();
  }],
  ['To Do: Follow Task Timer with two Task Timers, on another page, and in two tabs', async (browser) => {
    const errors = [];
    const part = async (name, fn) => { try { await fn(); } catch (err) { ok(false, `${name}: crashed: ${(err && err.stack) || err}`); } };
    const { ctx, p, k } = await tdBoard(browser, errors);
    let one = null, two = null;

    // ---- 5. The one that's running wins, and starting the other switches the list.
    await part('two Task Timers', async () => {
      two = await tfTimer(p, k, ttPlan(TF_FOUR));
      one = await tfTimer(p, k, ttPlan(TF_OTHER));
      await tfFollow(p, k);
      const idle = await tfIs(p, k, tfSay('····'));
      await tfSet(p, one, ttRun(1200000, 1, TF_OTHER));
      const ran = await tfIs(p, k, tfSay('✓·', TF_OTHER));
      await tfSet(p, one, ttPlan(TF_OTHER, { activeIndex: 1, secondsLeft: 60 })); await tfSet(p, two, ttRun(1200000, 0, TF_FOUR));
      ok(idle && ran && await tfIs(p, k, tfSay('····')), `the first Task Timer’s list, then the running one’s, then the other’s once it starts (${idle}, ${ran}; ${await tfList(p, k)})`);
      await p.evaluate(k => window.__board21.deleteInstance(k), one);
    });

    // ---- 8. Two tabs: one move, the same list in both, and no saves after it settles.
    await part('two tabs', async () => {
      const B = await ctx.newPage(); B.on('pageerror', e => errors.push(e.message));
      await B.goto(BASE); await boardUp(B);
      for (const q of [p, B]) await q.evaluate(k => { const W = window.__board21.writer, put = W.put; window.__puts = 0; W.put = function (key, ...a) { if (key.startsWith('data:') && key.endsWith(':' + k)) window.__puts++; return put.call(this, key, ...a); }; }, k);
      const puts = async () => await p.evaluate(() => window.__puts) + await B.evaluate(() => window.__puts);
      await tfIs(B, k, tfSay('····')) || ok(false, 'the other tab shows the list');
      await tfBox(B, k, 3);
      const early = await tfIs(p, k, tfSay('···✓'));
      await ftTap(p, two, '#btn-next');
      const both = await tfIs(p, k, tfSay('✓··✓')) && await tfIs(B, k, tfSay('✓··✓'));
      await p.waitForTimeout(600); const n = await puts();
      await p.waitForTimeout(3000);   // (longer than a list that's behind waits to catch up)
      const more = await puts() - n, same = await tdSaved(p, k), other = await tdSaved(B, k);
      ok(early && both && n <= 3 && more === 0 && JSON.stringify(same) === JSON.stringify(other), `a tap in one tab and Next in the other: both show it, and neither saves again (${n} saves, then ${more}; ${await tfList(B, k)})`);
      await B.close();
    });

    // ---- 6. A Task Timer on another page, with Keep going: the list moves on as it does there.
    await part('another page', async () => {
      await p.evaluate(() => window.__board21.pages.create({ end: true, name: 'Two' })); await p.waitForTimeout(800);
      const q = await addWin(p, 'todo'); await tfFollow(p, q);
      const there = await tfIs(p, q, tfSay('✓···'));
      const b1 = await p.evaluate(() => window.__board21.pages.ids()[0]);
      await p.evaluate(([b, k, d]) => window.__board21.writer.put(`data:${b}:${k}`, 'data', d), [b1, two, ttRun(6000, 1, TF_FOUR)]);
      ok(there && await tfIs(p, q, tfSay('✓✓··'), 12000), `it follows a Task Timer on another page, and moves on with it (${there}; ${await tfList(p, q)})`);
      // One open on this page comes before one at All done, or partway, on another. Closed, it doesn't.
      await p.evaluate(([b, k, d]) => window.__board21.writer.put(`data:${b}:${k}`, 'data', d), [b1, two, ttPlan(TF_FOUR, { activeIndex: 3, secondsLeft: 0, endedAt: Date.now() })]);
      const over = await tfIs(p, q, tfSay('✓✓✓✓')), here = await tfTimer(p, q, ttPlan(TF_OTHER)), own = await tfIs(p, q, tfSay('··', TF_OTHER));
      await p.evaluate(k => window.__board21.closeWin(k), here);
      ok(over && own && await tfIs(p, q, tfSay('✓✓✓✓')), `a ready Task Timer open on this page comes before one at All done on another, and a closed one doesn’t (${over}, ${own}; ${await tfList(p, q)})`);
    });
    ok(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await ctx.close();
  }],
  ['To Do: Follow Task Timer with Board Sync settles on one list, and saves nothing more', async (browser) => {
    const errs = [];
    const D1 = await syncDev(browser, 'the laptop', errs), D2 = await syncDev(browser, 'the smartboard', errs);
    try {
      const k = await addWin(D1.p, 'todo');
      const tt = await tfTimer(D1.p, k, ttRun(1200000, 0, TF_FOUR));
      await tfFollow(D1.p, k); await tfIs(D1.p, k, tfSay('····')) || ok(false, 'the laptop’s list follows');
      await D1.p.waitForTimeout(500);
      await linkFolder(D1.p); await deliver(D1.p, D2.p); await linkFolder(D2.p); await exchange(D1, D2);
      const on = async ik => ikOf(D2.p, await D1.p.evaluate(ik => window.__board21.state.insts.get(ik).wid, ik));
      const k2 = await on(k), tt2 = await on(tt);
      ok(!!k2 && !!tt2 && await ttUp(D2.p, tt2) && await tfIs(D2.p, k2, tfSay('····')), `the smartboard shows the list (${k2 ? await tfList(D2.p, k2) : 'no window'})`);
      await ftTap(D2.p, tt2, '#btn-next'); await tfIs(D2.p, k2, tfSay('✓···')) || ok(false, 'Next on the smartboard checks the first there');
      await exchange(D1, D2);
      const back = await tfIs(D1.p, k, tfSay('✓···'));
      // A box checked on one, and Next on the other, before they meet.
      await tfBox(D1.p, k, 3); await ftTap(D2.p, tt2, '#btn-next'); await tfIs(D2.p, k2, tfSay('✓✓··')) || ok(false, 'Next on the smartboard checks the second there');
      await exchange(D1, D2); await exchange(D1, D2);
      const saved = async () => JSON.stringify([await tdSaved(D1.p, k), await tdSaved(D2.p, k2)]);
      const met = await eventually(async () => { const a = await tfList(D1.p, k); return a === await tfList(D2.p, k2) && a.startsWith('✓📚 Reading | ✓✏️ Writing | ·🔢 Math'); });
      await D1.p.waitForTimeout(2500);   // (longer than a list that's behind waits to catch up)
      await exchange(D1, D2);
      const s1 = await saved(); await exchange(D1, D2); const s2 = await saved(), [a, b] = JSON.parse(s2);
      const lists = [(await tfAll(D1.p)).length, (await tfAll(D2.p)).length];
      ok(back && met && s1 === s2 && JSON.stringify(a) === JSON.stringify(b) && lists.join() === '1,1', `a change on each device: both settle on one list, in one window each (${back}, ${await tfList(D1.p, k)}; ${await tfList(D2.p, k2)}; ${lists.join(' and ')} To Dos)`);
    } finally { await D1.c.close(); await D2.c.close(); }
    ok(errs.length === 0, 'no page errors on the two devices' + (errs.length ? ': ' + errs.join(' | ') : ''));
  }],
  ];
};
