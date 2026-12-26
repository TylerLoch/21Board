/*
 * Name Picker style: Bracket.
 * Everyone goes into a tournament bracket, drawn at random, and the teacher taps the winner of each match. Before the
 * first draw every name waits on the stage as a tile, as in Groups. The bracket's two halves meet at a trophy in the
 * middle, seed 1's half on the left, one column for each round. A student with a bye sits in round 2, and each half
 * takes one row for each student in it. On a draw the names gather into a stack, then deal out one at a time into their
 * first spots, with a pop as each lands and a zap with the last: about 3 seconds for any class (with Quick about
 * 1½). A tap on a name in a ready match slides it on to its next spot. Every name is one size, as large as fits.
 * Before the first match, a name can be dragged onto another, and the two trade places (host.swap). The arrow keys do it
 * too. The host draws and saves the bracket, each tap (host.tap), and each swap; this file only lays it out and puts on
 * the shows. How a style plugs in, and how the spots are numbered: the comment at the top of index.html.
 */
NamePicker.register('bracket', {
  css: `
/* --bracket-line: the lines, the dashed spots, and the grey trophy, at 3:1 on the stage. --bracket-halo: around a ready spot. */
.bracket { position: absolute; inset: 0; overflow: hidden; line-height: 1; --bracket-line: #7c8a9e; --bracket-halo: color-mix(in srgb, var(--b21-accent) 18%, transparent); }
[data-b21-theme="dark"] .bracket { --bracket-line: #6b7280; --bracket-halo: color-mix(in srgb, var(--b21-accent) 25%, transparent); }
.bracket *, .bracket *::before, .bracket *::after { box-sizing: border-box; }
/* A name: waiting on the stage before the first draw, in a spot of the bracket, in the stack, on its way, or lifted. */
.bracket-tile, .bracket-spot, .bracket-stack i, .bracket-top, .bracket-fly, .bracket-up {
  position: absolute; display: flex; align-items: center; justify-content: center; white-space: nowrap; font-weight: 700;
  background: var(--b21-bg); border: 1px solid var(--b21-border); color: var(--b21-text);
}
[data-b21-theme="dark"] .bracket-tile, [data-b21-theme="dark"] .bracket-spot, [data-b21-theme="dark"] .bracket-stack i,
[data-b21-theme="dark"] .bracket-top, [data-b21-theme="dark"] .bracket-fly, [data-b21-theme="dark"] .bracket-up { background: var(--b21-surface-2); }
.bracket-spot { overflow: hidden; transition: opacity .2s; }
.bracket-spot.bracket-empty { background: transparent; border: 1.5px dashed var(--bracket-line); }
.bracket-spot.bracket-ready { border: 2px solid var(--b21-accent); box-shadow: 0 0 0 var(--bracket-halo-w, 3px) var(--bracket-halo); cursor: pointer; }
/* A student who lost: dimmed by its color, which stays readable (4.5:1). */
.bracket-spot.bracket-out { color: var(--b21-muted); background: transparent; }
.bracket-spot.bracket-champ { border-width: 2px; }
.bracket-spot.bracket-champ:not(.bracket-empty):not(.bracket-wait) { background: var(--np-win); color: var(--np-ink); border: 0; box-shadow: 0 6px 18px rgba(245, 158, 11, .35); }
/* A spot a name is on its way to: empty until it lands. */
.bracket-spot.bracket-wait { background: transparent; border: 1.5px dashed var(--bracket-line); box-shadow: none; color: transparent; }
.bracket-spot.bracket-champ.bracket-wait { border-width: 2px; }
.bracket-spot.bracket-hide { color: transparent; }
.bracket-spot:focus { outline: none; }
.bracket-spot:focus-visible { outline: 3px solid var(--b21-accent); outline-offset: 3px; }
.bracket-lines { position: absolute; left: 0; top: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
.bracket-lines path { fill: none; stroke: var(--bracket-line); stroke-width: 2; stroke-linejoin: round; }
.bracket-lines path.bracket-won { stroke: var(--b21-accent); stroke-width: 3; }
.bracket-trophy { position: absolute; color: var(--bracket-line); pointer-events: none; }
.bracket-trophy.bracket-gold { color: var(--np-win); }
.bracket-trophy svg { display: block; width: 100%; height: 100%; fill: currentColor; }
.bracket-stack, .bracket-ghost, .bracket-fly { position: absolute; z-index: 2; pointer-events: none; }
.bracket-top { z-index: 1; }
.bracket-ghost { white-space: nowrap; font-weight: 700; color: var(--b21-text); display: flex; align-items: center; justify-content: center; }
.bracket-fly { z-index: 3; border: 2px solid var(--b21-accent); box-shadow: 0 10px 24px rgba(0, 0, 0, .18); }
.bracket-land { animation: bracket-land var(--bracket-pop, .3s) ease-out; }
.bracket-fade { animation: bracket-fade .3s ease-out; }
@keyframes bracket-land { 0% { transform: scale(.8); } 60% { transform: scale(1.08); } 100% { transform: scale(1); } }
@keyframes bracket-fade { from { opacity: 0; } to { opacity: 1; } }
/* Swaps. A name takes every move of a finger (a full window's page would cancel a finger's drag after two moves), so a
   drag from a name never moves the window. Before the first match, a starting name can be grabbed. */
.bracket-spot:not(.bracket-empty) { touch-action: none; }
.bracket.bracket-can .bracket-spot[data-first]:not(.bracket-empty) { cursor: grab; }
:root.bracket-grabbing, :root.bracket-grabbing * { cursor: grabbing !important; }
/* Pressed: a little smaller and tinted, until it lifts or lets go. */
.bracket .bracket-spot.bracket-press { transform: scale(.96); background-color: color-mix(in srgb, var(--b21-accent) 14%, var(--b21-bg)); transition: transform .08s ease-out, opacity .2s; }
[data-b21-theme="dark"] .bracket .bracket-spot.bracket-press { background-color: color-mix(in srgb, var(--b21-accent) 22%, var(--b21-surface-2)); }
/* While a name is lifted: no halos, so the lifted name and the one under the finger stand out. */
.bracket.bracket-dragging .bracket-spot.bracket-ready:not(.bracket-home):not(.bracket-over) { border: 1px solid var(--b21-border); box-shadow: none; }
.bracket.bracket-dragging .bracket-spot { transition: opacity .2s, background-color .1s, color .1s, transform .1s; }
/* The lifted name's own spot: a dashed outline, as an empty spot has. */
.bracket .bracket-spot.bracket-home { background: transparent; border: 1.5px dashed var(--bracket-line); box-shadow: none; color: transparent; transform: none; }
.bracket .bracket-spot.bracket-home:focus-visible { outline: none; }
/* The starting name under the finger: filled with the accent, a little larger. */
.bracket.bracket-dragging .bracket-spot.bracket-over { background: var(--b21-accent); color: var(--b21-on-accent); border: 2px solid var(--b21-accent); box-shadow: 0 0 0 4px color-mix(in srgb, var(--b21-accent) 28%, transparent); transform: scale(1.05); }
/* The lifted name. With the keyboard, it glides from name to name. */
.bracket-up { z-index: 4; overflow: hidden; border: 2px solid var(--b21-accent); pointer-events: none; box-shadow: 0 16px 34px rgba(0, 0, 0, .26), 0 4px 10px rgba(0, 0, 0, .16); }
[data-b21-theme="dark"] .bracket-up { box-shadow: 0 16px 34px rgba(0, 0, 0, .6), 0 4px 10px rgba(0, 0, 0, .4); }
.bracket-up.bracket-keys { transition: left .12s ease-out, top .12s ease-out; }
:root[data-b21-motion="less"] .bracket-land { animation: none; }
:root[data-b21-motion="less"] .bracket-spot, :root[data-b21-motion="less"] .bracket.bracket-dragging .bracket-spot,
:root[data-b21-motion="less"] .bracket .bracket-spot.bracket-press, :root[data-b21-motion="less"] .bracket-up.bracket-keys { transition: none; }
`,
  mount(root, host) {
    const P_ = 'bracket-';
    // How long the draw takes (ms): the names gather into the stack, then each flies to its first spot. The last one lands
    // at about `all`, whatever the number of names. A tap's slide, a swap's, and a name going home: `move`. A name lifting
    // off its spot: `lift`.
    const NORMAL = { all: 2900, gather: 300, fly: 450, move: 300, lift: 140 }, QUICK = { all: 1400, gather: 150, fly: 260, move: 150, lift: 90 };
    // The middle column, for the champion and the trophy, is this many columns wide. A spot takes `spotW` of its column
    // (the rest is for the lines), and the champion's spot `champW` columns.
    const MID = 1.6, spotW = 0.86, champW = 1.35;
    const TROPHY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v2h3v3a4 4 0 0 1-4.2 4A5 5 0 0 1 13 14.9V18h3v3H8v-3h3v-3.1A5 5 0 0 1 8.2 12 4 4 0 0 1 4 8V5h3zm0 4H6v1a2 2 0 0 0 1.3 1.9A5 5 0 0 1 7 8zm10 0v1a5 5 0 0 1-.3 1.9A2 2 0 0 0 18 8V7z"/></svg>';
    const SVG = 'http://www.w3.org/2000/svg';
    const EASE = 'cubic-bezier(.3, .7, .4, 1)';
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const px = v => (Math.round(v * 10) / 10) + 'px';
    const depth = s => 31 - Math.clz32(s);

    const box = host.el('div', P_.slice(0, -1), root);
    box.translate = false;   // (names, as typed)
    let names = [];       // view.names
    let B = null;         // view.bracket
    let key = '';         // what the stage shows: the names, or the bracket's seeds
    let tiles = [];       // before the first draw: one for each name
    let spots = [];       // the bracket's spots, in reading order: { s, el, half (0 left, 1 right, 2 the champion), L (its column), u (its row) }
    let at = new Map();   // spot number → its entry in spots
    let lines = [];       // { from, to, el }
    let svg = null, trophy = null;
    let geo = null;       // the bracket's shape: { D (rounds before the champion), most (rows in the taller half) }
    let L = null;         // the layout: { W, H, fs, cfs, sw, sh, cw, ch, x(s), y(s) } or, before the first draw, { tiles, fs, radius }
    let run = null;       // the draw running: { t0, T, ev, ei, anims, extra, deck, top, order, landed, popAt }
    let slid = null;      // a slide running (a tap's, a swap's, or a name going home): { anims, extra, to, on, waits, cls }
    let raf = 0, dead = false, quick = false;
    let canSwap = false;  // names can trade places: view.bracket.swappable, or a deal here has just ended with no taps
    let press = null;     // a press on a name: { id, type, s, el, sx, sy, x, y, last, lifted, dead, can, tap, up, k, w, h, gx, gy, over, name }
    let keys = null;      // a name lifted with the arrow keys: { s, el, name, up, k, w, h, over }
    let mine = null;      // the drop that called host.swap(): the show() it makes slides from here. { a, b, from, up, keys }
    let quietUntil = 0;   // a press's click, if one comes, is already done: it's not a tap

    // ---- Measuring names in the board's letters, on a canvas that is never shown.
    const measure = document.createElement('canvas').getContext('2d');
    const widths = new Map();
    let fam = '';
    function em(text, weight) {
      const k = weight + '|' + text;
      let v = widths.get(k);
      if (v === undefined) { measure.font = weight + ' 100px ' + fam; v = measure.measureText(text).width / 100; widths.set(k, v); }
      return v;
    }
    function letters() { const f = host.token('font') || 'system-ui, sans-serif'; if (f !== fam) { fam = f; widths.clear(); } }
    const nameAt = s => B && B.at[s] >= 0 ? B.seeds[B.at[s]] : '';

    // ---- The bracket's shape, in columns and rows, worked out once for each bracket. A spot drawn with nothing feeding it
    // (a first-round spot, or a bye's student in round 2) takes one row; any other sits halfway between the two that
    // feed it. Byes make a half shorter, not emptier. The halves line up on their last spots (2 and 3), so the lines into
    // the champion's spot run straight across.
    function shape() {
      const P = B.P, D = depth(P), rows = new Map();
      const lone = s => s >= P || !B.shown[2 * s];
      const units = s => lone(s) ? 1 : units(2 * s) + units(2 * s + 1);
      const place = (s, top) => {
        if (lone(s)) { rows.set(s, top + 0.5); return; }
        place(2 * s, top); place(2 * s + 1, top + units(2 * s));
        rows.set(s, (rows.get(2 * s) + rows.get(2 * s + 1)) / 2);
      };
      place(2, 0); place(3, 0);
      const R = Math.max(rows.get(2), rows.get(3)), down = [R - rows.get(2), R - rows.get(3)];
      if (down[0] || down[1]) { rows.clear(); place(2, down[0]); place(3, down[1]); }
      const most = Math.max(down[0] + units(2), down[1] + units(3));
      const out = [];
      for (let s = 2; s < 2 * P; s++) if (B.shown[s]) out.push({ s, half: s >> (depth(s) - 1) === 2 ? 0 : 1, L: D - depth(s), u: rows.get(s) });
      // Reading order: the left half top to bottom, then the right half (and the champion's spot last).
      out.sort((a, b) => a.half - b.half || a.u - b.u || (a.half ? b.L - a.L : a.L - b.L));
      out.push({ s: 1, half: 2, L: D, u: (rows.get(2) + rows.get(3)) / 2 });
      return { D, most, spots: out };
    }

    // ---- Drawing the stage as it is (no show).
    function clear() { box.replaceChildren(); tiles = []; spots = []; at = new Map(); lines = []; svg = trophy = geo = null; }
    function build() {
      clear();
      if (!B) { tiles = names.map(n => host.el('div', P_ + 'tile', box, n)); return; }
      const sh = shape();
      svg = document.createElementNS(SVG, 'svg');
      svg.setAttribute('class', P_ + 'lines'); svg.setAttribute('aria-hidden', 'true');
      box.appendChild(svg);
      trophy = host.el('div', P_ + 'trophy', box);
      trophy.innerHTML = TROPHY;
      for (const sp of sh.spots) {
        const e = host.el('div', P_ + 'spot', box);
        e.dataset.spot = sp.s; e.dataset.round = sh.D - depth(sp.s) + 1; e.dataset.half = ['L', 'R', 'C'][sp.half];
        if (sp.s === 1) e.classList.add(P_ + 'champ');
        if (sp.s < B.P && sp.s >= B.P / 2 && !B.shown[2 * sp.s]) e.setAttribute('data-bye', '');
        // (A starting spot: on the first round, or a bye's student in round 2. Before the first match, these swap.)
        if (sp.s >= B.P || e.hasAttribute('data-bye')) e.setAttribute('data-first', '');
        const o = Object.assign({ el: e }, sp);
        spots.push(o); at.set(sp.s, o);
        if (sp.s > 1) { const l = document.createElementNS(SVG, 'path'); l.dataset.from = sp.s; l.dataset.to = sp.s >> 1; svg.appendChild(l); lines.push({ from: sp.s, to: sp.s >> 1, el: l }); }
      }
      L = null;
      geo = { D: sh.D, most: sh.most };
    }
    // Who is in each spot, and how it looks: ready to tap (a button for the keyboard and screen readers), out, or empty.
    // Before the first match, every starting name is a button too, a bye's student as well, and says the arrow keys
    // swap it. The winners' lines in the accent color, drawn over the others; the trophy gold once there is a champion.
    function update() {
      if (!B) return;
      const ready = new Set(B.ready), won = new Set(B.picks), out = new Set(B.picks.map(s => s ^ 1)), can = swappable();
      box.classList.toggle(P_ + 'can', can);
      for (const sp of spots) {
        const e = sp.el, name = nameAt(sp.s), first = can && !!name && e.hasAttribute('data-first');
        if (e.textContent !== name) e.textContent = name;
        e.classList.toggle(P_ + 'empty', !name);
        e.classList.toggle(P_ + 'ready', ready.has(sp.s));
        e.classList.toggle(P_ + 'out', out.has(sp.s));
        if (ready.has(sp.s)) { e.tabIndex = 0; e.setAttribute('role', 'button'); e.setAttribute('aria-label', Board21.t('bracket.moveOn', { name })); }
        else if (first) { e.tabIndex = 0; e.setAttribute('role', 'button'); e.setAttribute('aria-label', name); }   // (a bye's student)
        else { e.removeAttribute('tabindex'); e.removeAttribute('role'); e.removeAttribute('aria-label'); }
        if (first) e.setAttribute('aria-description', Board21.t('bracket.swapKeys')); else e.removeAttribute('aria-description');
      }
      for (const l of lines) l.el.classList.toggle(P_ + 'won', won.has(l.from));
      svg.append(...lines.filter(l => !won.has(l.from)).map(l => l.el), ...lines.filter(l => won.has(l.from)).map(l => l.el));
      trophy.classList.toggle(P_ + 'gold', B.at[1] >= 0);
    }

    // ---- Layout. The bracket: columns of one width (the middle one wider), rows of one height, and every name one size,
    // the largest at which the longest name fits its spot.
    function bracketLayout() {
      const W = box.clientWidth, H = box.clientHeight;
      if (!W || !H || !geo) return null;
      const { D, most } = geo;
      const padX = clamp(W * 0.015, 3, 16), padY = clamp(H * 0.04, 3, 20);
      const colW = (W - 2 * padX) / (2 * D + MID), rowH = (H - 2 * padY) / most;
      const longest = Math.max(1.5, ...B.seeds.map(n => em(n, 700)));
      // (A name's letters reach about 1.2 of its size from top to bottom: they stay inside the spot's border.)
      const sw = colW * spotW, sh = Math.min(rowH * 0.84, colW * 0.42, H * 0.16);
      const fs = Math.max(1, Math.min(sh * 0.6, (sh - 3) / 1.2, (sw * 0.88 - 6) / longest));
      // The champion's spot: a little larger than the others, and never tiny, as the middle column has the room.
      const cw = colW * champW, ch = Math.min(H * 0.3, Math.max(sh * 1.4, Math.min(cw * 0.32, H * 0.09)));
      const cfs = Math.max(1, Math.min(Math.max(fs * 1.3, ch * 0.45), ch * 0.56, (ch - 4) / 1.25, (cw * 0.88 - 6) / longest));
      const x = sp => sp.half === 2 ? W / 2 : sp.half === 0 ? padX + sp.L * colW + colW / 2 : W - padX - sp.L * colW - colW / 2;
      const y0 = sp => padY + sp.u * rowH;
      // The trophy above the champion's spot, as large as the middle column and the room above allow.
      const champ = spots[spots.length - 1], cy = y0(champ), gap = Math.max(3, sh * 0.3);
      const ts = Math.max(0, Math.min(colW * 0.9, Math.max(sh * 2.4, ch * 1.3), cy - ch / 2 - gap - padY * 0.5));
      // With room to spare below (a small class), the bracket and its trophy sit in the middle of the stage together.
      const top = cy - ch / 2 - gap - ts, bottom = Math.max(...spots.map(sp => y0(sp) + (sp.s === 1 ? ch : sh) / 2));
      const dy = Math.max(0, (H - bottom - top) / 2);
      return { W, H, colW, rowH, sw, sh, cw, ch, fs, cfs, x, y: sp => y0(sp) + dy, padY, trophy: { x: W / 2 - ts / 2, y: top + dy, w: ts, h: ts } };
    }
    // Tiles, before the first draw: every grid is tried, and the one with the largest names wins. Every name one size.
    function tileLayout() {
      const W = box.clientWidth, H = box.clientHeight, N = names.length;
      if (!W || !H || !N) return null;
      const m = Math.min(W, H), pad = clamp(m * 0.035, 5, 20), g = clamp(m * 0.018, 3, 12);
      const longest = Math.max(0.5, ...names.map(n => em(n, 700)));
      let best = null;
      for (let c = 1; c <= N; c++) {
        const r = Math.ceil(N / c);
        if (c > 1 && Math.ceil(N / (c - 1)) === r) continue;
        const tw = (W - 2 * pad - (c - 1) * g) / c, th = Math.min((H - 2 * pad - (r - 1) * g) / r, tw * 0.62);
        if (tw <= 2 || th <= 2) continue;
        const fs = Math.min(th * 0.5, (tw * 0.86 - 4) / longest, H * 0.2);
        if (fs > 0 && (!best || fs > best.fs)) best = { c, r, tw, th, fs };
      }
      if (!best) return null;
      const { c, r, tw, th, fs } = best, y0 = (H - (r * th + (r - 1) * g)) / 2;
      return { W, H, fs, tiles: names.map((_, i) => {
        const row = Math.floor(i / c), inRow = row === r - 1 ? N - row * c : c, col = i % c;
        return { x: (W - (inRow * tw + (inRow - 1) * g)) / 2 + col * (tw + g), y: y0 + row * (th + g), w: tw, h: th };
      }), radius: clamp(th * 0.2, 4, 14) };
    }
    const place = (e, r) => { const s = e.style; s.left = px(r.x); s.top = px(r.y); s.width = px(Math.max(0, r.w)); s.height = px(Math.max(0, r.h)); };
    // Where a spot is, and its size: { x, y, w, h } (x, y its top left corner).
    function rectOf(sp) {
      const c = sp.s === 1, w = c ? L.cw : L.sw, h = c ? L.ch : L.sh;
      return { x: L.x(sp) - w / 2, y: L.y(sp) - h / 2, w, h };
    }
    function relayout() {
      letters();
      if (!B) {
        const T = tileLayout();
        L = T;
        if (!T) return;
        tiles.forEach((t, i) => { place(t, T.tiles[i]); t.style.fontSize = px(T.fs); t.style.borderRadius = px(T.radius); });
        // A last check in the page itself, in case the letters measured differently: every name whole.
        const over = Math.max(1, ...tiles.map(t => t.scrollWidth / Math.max(1, t.clientWidth - 4)));
        if (over > 1) { T.fs = T.fs / over * 0.97; for (const t of tiles) t.style.fontSize = px(T.fs); }
        return;
      }
      for (let pass = 0; pass < 2; pass++) {
        L = bracketLayout();
        if (!L) return;
        box.style.setProperty('--bracket-halo-w', px(clamp((L.rowH - L.sh) / 2 - 0.5, 0, 3)));   // (halos never meet)
        const radius = px(clamp(L.sh * 0.3, 3, 10));
        for (const sp of spots) {
          place(sp.el, rectOf(sp));
          sp.el.style.fontSize = px(sp.s === 1 ? L.cfs : L.fs);
          sp.el.style.borderRadius = sp.s === 1 ? px(clamp(L.ch * 0.3, 4, 14)) : radius;
        }
        // The lines: from a spot's outer edge across to the middle of the gap, then up or down, then into the spot its
        // winner goes to.
        for (const l of lines) {
          const a = at.get(l.from), b = at.get(l.to), dir = a.half === 0 ? 1 : -1, ra = rectOf(a), rb = rectOf(b);
          const x0 = dir > 0 ? ra.x + ra.w : ra.x, y0 = ra.y + ra.h / 2, mid = L.x(a) + dir * L.colW / 2, x1 = dir > 0 ? rb.x : rb.x + rb.w, y1 = rb.y + rb.h / 2;
          const r = n => Math.round(n * 10) / 10;
          l.el.setAttribute('d', `M${r(x0)},${r(y0)} H${r(mid)} V${r(y1)} H${r(x1)}`);
        }
        place(trophy, L.trophy);
        // (The same check for the spots: if a name is wider than its spot, every name gets smaller.)
        const over = Math.max(1, ...spots.map(sp => sp.el.textContent ? sp.el.scrollWidth / Math.max(1, sp.el.clientWidth) : 1));
        if (over <= 1.001) return;
        widths.forEach((v, k) => widths.set(k, v * over * 1.03));
      }
    }
    const keyOf = v => v.bracket ? 'b|' + v.bracket.seeds.join('\n') : 't|' + v.names.join('\n');
    function take(view) {
      names = view.names.slice(); B = view.bracket || null; quick = !!view.quick;
      canSwap = !!(B && B.swappable);
      box.style.setProperty('--bracket-pop', view.quick ? '.15s' : '.3s');   // (the pop as a name lands: shorter with Quick)
    }
    const times = () => quick ? QUICK : NORMAL;
    const calm = () => !!(window.Board21 && Board21.lessMotion);   // (reduce motion, now: it can change during a drag)

    // ---- The keyboard. A spot that had the focus and can't be tapped (or swapped) any more passes it on to the next ready
    // spot in reading order (round again from the top), or lets it go when none is left (the host then puts it on the
    // main button).
    function focused() { const a = document.activeElement; return a && box.contains(a) && a.dataset.spot ? +a.dataset.spot : 0; }
    function keepFocus(was) {
      if (!was || !B) return;
      const cur = at.get(was);
      if (cur && document.activeElement === cur.el && cur.el.tabIndex >= 0) return;
      const order = spots.map(sp => sp.s), i = order.indexOf(was), ready = order.filter(s => B.ready.includes(s));
      const next = ready.find(s => order.indexOf(s) > i) || ready[0];
      if (next) at.get(next).el.focus({ preventScroll: true });
      else if (box.contains(document.activeElement)) document.activeElement.blur();
    }
    // A click with no press of ours (a screen reader's, say) taps. A press's own click is done already, on its release,
    // and another finger's click while a name is pressed does nothing.
    box.addEventListener('click', e => {
      if (press) return;
      if (performance.now() < quietUntil) { quietUntil = 0; return; }
      const t = e.target.closest && e.target.closest('.' + P_ + 'spot');
      if (t && box.contains(t)) host.tap(+t.dataset.spot);
    });
    // Enter or Space taps a ready name. Before the first match, an arrow key lifts the name and moves it over the others,
    // Enter or Space swaps the two, and Escape or Tab puts it back. Enter on a bye's student, which can't move on, lifts it.
    const ARROWS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
    box.addEventListener('keydown', e => {
      const t = e.target.closest && e.target.closest('.' + P_ + 'spot');
      if (!t || !box.contains(t)) return;
      const dir = ARROWS[e.key], s = +t.dataset.spot, sp = at.get(s), stop = () => { e.preventDefault(); e.stopPropagation(); };
      if (keys) {
        if (dir) { stop(); moveKeys(dir); }
        else if (e.key === 'Enter' || e.key === ' ') { stop(); if (!e.repeat) dropKeys(true); }
        else if (e.key === 'Escape') { stop(); dropKeys(false, true); }
        else if (e.key === 'Tab') dropKeys(false);
        return;
      }
      if (dir) { if (swappable() && starts(sp)) { stop(); liftKeys(sp); moveKeys(dir); } return; }
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      if (e.repeat) return;
      if (swappable() && starts(sp) && !B.ready.includes(s)) liftKeys(sp);
      else host.tap(s);
    });
    box.addEventListener('focusout', e => { if (keys && e.target === keys.el) dropKeys(false); });

    // ---- A tap's slide: the name goes from its spot on to the next (or, for Undo, back), and the spot it lands in shows it
    // with a pop. The last tap lands in the champion's spot, with the champion's zap.
    function anim(list, el, frames, opts) {
      if (!el.animate) return null;
      try { const a = el.animate(frames, opts); list.push(a); return a; } catch (e) { return null; }
    }
    function pop(e) {
      e.classList.remove(P_ + 'land'); void e.offsetWidth; e.classList.add(P_ + 'land');
      e.addEventListener('animationend', () => e.classList.remove(P_ + 'land'), { once: true });
    }
    function landed(to, on) {
      const e = at.get(to).el;
      e.classList.remove(P_ + 'wait', P_ + 'hide');
      if (!on) return;
      pop(e);
      if (to === 1) trophy.classList.add(P_ + 'gold');
      host.sound('pop');
      if (to === 1) host.sound('champion');
    }
    function slide(s, on, view) {
      const from = at.get(on ? s : s >> 1), to = at.get(on ? s >> 1 : s);
      if (!from || !to) return;
      if (!L || view.reduced || !box.animate) { landed(to.s, on); return; }   // (at once: no stage to slide on, or less motion)
      const T = view.quick ? QUICK : NORMAL, a = rectOf(from), b = rectOf(to);
      to.el.classList.add(on ? P_ + 'wait' : P_ + 'hide');
      if (on && to.s === 1) trophy.classList.remove(P_ + 'gold');
      const f = host.el('div', P_ + 'fly', box, nameAt(to.s));
      f.setAttribute('aria-hidden', 'true');
      place(f, { x: a.x + a.w / 2 - L.sw / 2, y: a.y + a.h / 2 - L.sh / 2, w: L.sw, h: L.sh }); f.style.fontSize = px(L.fs); f.style.borderRadius = at.get(2).el.style.borderRadius;
      const dx = b.x + b.w / 2 - (a.x + a.w / 2), dy = b.y + b.h / 2 - (a.y + a.h / 2);
      const run = slid = { anims: [], extra: [f], to: to.s, on };
      const done = () => { if (slid !== run) return; endSlide(); landed(to.s, on); };
      const m = anim(run.anims, f, [{ transform: 'none' }, { transform: `translate(${px(dx)}, ${px(dy)})` }], { duration: T.move, easing: EASE, fill: 'forwards' });
      if (m) m.onfinish = done; else done();
    }
    // A swap's slide: the two names cross into each other's spots, the one dropped from where it was let go. Both spots
    // wait dashed, then pop as the names land, with one pop sound (none for a swap from another window).
    function slideSwap(how, own, view) {
      const A = at.get(how.swapped[0]), Z = at.get(how.swapped[1]);
      if (!A || !Z || A === Z) { if (own) own.up.remove(); return; }
      const land = () => {
        for (const sp of [A, Z]) { sp.el.classList.remove(P_ + 'wait'); if (!view.reduced) pop(sp.el); }
        if (!how.remote) host.sound('pop');
      };
      if (!L || view.reduced || !box.animate) { if (own) own.up.remove(); land(); return; }   // (at once, with its pop)
      const T = view.quick ? QUICK : NORMAL, a = rectOf(A), z = rectOf(Z);
      A.el.classList.add(P_ + 'wait'); Z.el.classList.add(P_ + 'wait');
      const run = slid = { anims: [], extra: [], waits: [A.el, Z.el], cls: [P_ + 'wait'] };
      const cross = (name, from, to, top) => {
        const f = host.el('div', P_ + 'fly', box, name);
        f.setAttribute('aria-hidden', 'true');
        place(f, to); f.style.fontSize = px(L.fs); f.style.borderRadius = A.el.style.borderRadius;
        if (top) f.style.zIndex = 4;
        run.extra.push(f);
        const dx = from.x + from.w / 2 - (to.x + to.w / 2), dy = from.y + from.h / 2 - (to.y + to.h / 2);
        return anim(run.anims, f, [{ transform: `translate(${px(dx)}, ${px(dy)}) scale(${from.w / to.w})` }, { transform: 'none' }], { duration: T.move, easing: EASE, fill: 'forwards' });
      };
      const m = cross(nameAt(Z.s), own ? own.from : a, z, true);
      cross(nameAt(A.s), z, a, false);
      if (own) own.up.remove();
      const done = () => { if (slid !== run) return; endSlide(); land(); };
      if (m) m.onfinish = done; else done();
    }
    // A slide ends at once: every name in the spot it was going to, nothing left on the stage, nothing running.
    function endSlide() {
      const r = slid;
      if (!r) return;
      slid = null;
      for (const a of r.anims) { a.onfinish = null; try { a.cancel(); } catch (e) { /* gone */ } }
      for (const e of r.extra) e.remove();
      if (r.waits) for (const e of r.waits) e.classList.remove(...r.cls);
      if (r.to === undefined) return;
      const t = at.get(r.to);
      if (t) t.el.classList.remove(P_ + 'wait', P_ + 'hide');
      if (r.on && r.to === 1 && B && B.at[1] >= 0 && trophy) trophy.classList.add(P_ + 'gold');
    }

    // ---- Swaps. Before the first match (no picks, and no deal running), a starting name lifts off its spot once a press
    // on it moves past the board's slop, and follows the finger, the mouse, or the pen where it was grabbed. Its spot
    // shows a dashed outline, and the starting name under the pointer lights up. Let go there, and host.swap() trades the
    // two. Anywhere else, the name slides home. A press that moves less is a tap: it moves the name on as it lets go (a
    // finger's click right after a fast swipe never comes). Every press on a name is ours, so the board never moves the
    // window from a name. After a match, a drag on a name does nothing.
    const SLOP = { mouse: 6, pen: 10, touch: 16 };   // screen px: the board's (board.js TAP_SLOP), so a tap here is a tap there
    const swappable = () => canSwap && !run && !!B && !B.picks.length;
    const starts = sp => !!sp && sp.el.hasAttribute('data-first') && !!nameAt(sp.s);
    const put = (e, p) => { e.style.left = px(p.x); e.style.top = px(p.y); };
    const rectNow = e => ({ x: parseFloat(e.style.left) || 0, y: parseFloat(e.style.top) || 0, w: parseFloat(e.style.width) || 1, h: parseFloat(e.style.height) || 1 });
    const grabbing = on => { box.classList.toggle(P_ + 'dragging', on); document.documentElement.classList.toggle(P_ + 'grabbing', on && !!press); };
    // The lifted name, made from its spot: 1.25 times its size, with letters of 20 px at least, never wider than 45% of the
    // stage (or taller than 30%), and never smaller than its spot.
    function makeUp(d, sp) {
      const r = rectOf(sp), fs = parseFloat(sp.el.style.fontSize) || L.fs, rad = parseFloat(sp.el.style.borderRadius) || 6;
      const k = Math.max(1, Math.min(Math.max(1.25, 20 / fs), box.clientWidth * 0.45 / r.w, box.clientHeight * 0.3 / r.h));
      const e = d.up || host.el('div', P_ + 'up', box, nameAt(sp.s));
      e.setAttribute('aria-hidden', 'true');
      Object.assign(d, { up: e, k, w: r.w * k, h: r.h * k });
      Object.assign(e.style, { width: px(d.w), height: px(d.h), fontSize: px(fs * k), borderRadius: px(rad * k) });
      return e;
    }
    // The starting name under a point (client px), or near its edge, other than `home`.
    function under(x, y, home) {
      const b = box.getBoundingClientRect(), X = x - b.left, Y = y - b.top;
      let best = null, bd = Infinity;
      for (const sp of spots) {
        if (!starts(sp)) continue;
        const r = rectOf(sp), ex = Math.min(10, r.w * 0.08), ey = Math.min(14, r.h * 0.3);
        if (X < r.x - ex || X > r.x + r.w + ex || Y < r.y - ey || Y > r.y + r.h + ey) continue;
        const dd = Math.abs(X - (r.x + r.w / 2)) / r.w + Math.abs(Y - (r.y + r.h / 2)) / r.h;
        if (dd < bd) { bd = dd; best = sp; }
      }
      return best && best.s !== home ? best : null;
    }
    function light(s) {
      for (const sp of spots) sp.el.classList.toggle(P_ + 'over', sp.s === s);
    }
    function target(d, x, y) { const sp = under(x, y, d.s); d.over = sp ? sp.s : 0; light(d.over); return d.over; }
    // Where the lifted name sits for a pointer at client x, y: where it was grabbed, kept inside the stage.
    function placeFor(d, x, y) {
      const b = box.getBoundingClientRect(), cx = x - b.left - d.gx * d.k, cy = y - b.top - d.gy * d.k;
      return { x: clamp(cx - d.w / 2, 0, Math.max(0, b.width - d.w)), y: clamp(cy - d.h / 2, 0, Math.max(0, b.height - d.h)) };
    }
    function lift(d, x, y) {
      const sp = at.get(d.s);
      if (!sp || !L || !starts(sp)) { d.dead = true; return; }
      endSlide();
      const r = rectOf(sp), b = box.getBoundingClientRect();
      d.gx = d.x - b.left - (r.x + r.w / 2); d.gy = d.y - b.top - (r.y + r.h / 2); d.name = nameAt(sp.s);
      const e = makeUp(d, sp), p = placeFor(d, x, y);
      sp.el.classList.add(P_ + 'home');
      grabbing(true);
      put(e, p);
      if (!calm()) anim([], e, [{ transform: `translate(${px(r.x + r.w / 2 - p.x - d.w / 2)}, ${px(r.y + r.h / 2 - p.y - d.h / 2)}) scale(${1 / d.k})` }, { transform: 'none' }], { duration: times().lift, easing: 'ease-out' });
      target(d, x, y);
    }
    function follow(d, x, y) { if (!d.up) return; put(d.up, placeFor(d, x, y)); target(d, x, y); }
    // Let go: on another starting name, the two swap (the show() that host.swap() makes slides them); anywhere else, the
    // name goes home.
    function drop(d, over) {
      light(0); grabbing(false);
      if (over && d.up && swappable()) {
        mine = { a: d.s, b: over, from: rectNow(d.up), up: d.up, keys: !!d.keys };
        const done = host.swap(d.s, over), own = mine;
        mine = null;
        if (done && !own) { d.el.classList.remove(P_ + 'home'); return; }   // (its show() slid it: both spots wait for their names)
      }
      goHome(d);
    }
    // The lifted name slides back to its spot.
    function goHome(d) {
      const e = d.up, sp = at.get(d.s);
      d.up = null;
      if (!e || !sp || !e.isConnected || !L || calm() || !e.animate) { if (e) e.remove(); if (sp) sp.el.classList.remove(P_ + 'home'); return; }
      endSlide();
      const r = rectOf(sp), a = rectNow(e);
      e.classList.remove(P_ + 'keys');
      const run = slid = { anims: [], extra: [e], waits: [sp.el], cls: [P_ + 'home'] };
      const m = anim(run.anims, e, [{ transform: 'none' }, { transform: `translate(${px(r.x + r.w / 2 - a.x - a.w / 2)}, ${px(r.y + r.h / 2 - a.y - a.h / 2)}) scale(${r.w / a.w})` }],
        { duration: times().move, easing: EASE, fill: 'forwards' });
      if (m) m.onfinish = () => { if (slid === run) endSlide(); }; else endSlide();
    }
    // A drag under way ends at once, its name back home with nothing running. A lifted press keeps the box's capture until
    // it lets go, and then does nothing.
    function stopDrag() {
      const d = press;
      if (!d) return;
      if (d.up) { d.up.remove(); d.up = null; }
      d.el.classList.remove(P_ + 'home', P_ + 'press');
      light(0); grabbing(false);
      if (d.lifted) d.dead = true; else press = null;
    }

    box.addEventListener('pointerdown', e => {
      if (dead) return;
      if (keys) dropKeys(false);
      const t = e.target.closest && e.target.closest('.' + P_ + 'spot'), sp = t && box.contains(t) ? at.get(+t.dataset.spot) : null;
      if (!sp || !nameAt(sp.s) || (e.pointerType === 'mouse' && e.button !== 0)) return;   // (the stage, or an empty spot: the board's, to move the window)
      e.preventDefault();   // (a name's: so the window never moves from it, and a mouse selects nothing)
      if (press) {
        if (press.lifted && press.id !== e.pointerId) return;   // (one drag at a time)
        // (The same pointer again: the last press is over. Another one: it takes over from a palm or a finger resting on a
        // name, which never taps.)
        if (press.id === e.pointerId) stopDrag(); else press.el.classList.remove(P_ + 'press');
        press = null;
      }
      try { if (!document.hasFocus()) window.focus(); } catch (err) { /* no focus */ }   // (so Escape reaches a drag)
      const can = swappable() && starts(sp);
      // A tap is one finger alone, as a click is, and never a press that began during the deal.
      const tap = e.isPrimary !== false && !run;
      press = { id: e.pointerId, type: e.pointerType || 'mouse', s: sp.s, el: sp.el, sx: e.screenX, sy: e.screenY, x: e.clientX, y: e.clientY, lifted: false, dead: false, can, tap, up: null, over: 0 };
      if (can) sp.el.classList.add(P_ + 'press');
    });
    const onMove = e => {
      const d = press;
      if (!d || e.pointerId !== d.id || d.dead) return;
      d.last = { x: e.clientX, y: e.clientY };
      if (!d.lifted) {
        if (Math.hypot(e.screenX - d.sx, e.screenY - d.sy) < (SLOP[d.type] || SLOP.mouse)) return;
        d.lifted = true;   // (from here on it's a drag, never a tap)
        d.el.classList.remove(P_ + 'press');
        try { box.setPointerCapture(d.id); } catch (err) { /* gone */ }
        if (d.can && swappable()) lift(d, e.clientX, e.clientY); else d.dead = true;
        return;
      }
      follow(d, e.clientX, e.clientY);
    };
    const onUp = e => {
      const d = press;
      if (!d || e.pointerId !== d.id) return;
      press = null;
      d.el.classList.remove(P_ + 'press');
      quietUntil = performance.now() + 600;
      if (!d.lifted) { if (e.type === 'pointerup' && !dead && d.tap) host.tap(d.s); return; }
      if (d.dead) return;
      drop(d, e.type === 'pointerup' ? target(d, e.clientX, e.clientY) : 0);
    };
    // Escape sends a lifted name home.
    const onKey = e => {
      const d = press;
      if (e.key !== 'Escape' || !d || !d.lifted || d.dead) return;
      e.preventDefault(); e.stopImmediatePropagation();
      d.dead = true;
      drop(d, 0);
      host.say(Board21.t('say.stays', { name: d.name }));
    };
    // A hidden page ends a drag at once.
    const onHide = () => { if (document.hidden) { stopDrag(); stopKeys(); } };
    addEventListener('pointermove', onMove);
    addEventListener('pointerup', onUp);
    addEventListener('pointercancel', onUp);
    addEventListener('keydown', onKey, true);
    document.addEventListener('visibilitychange', onHide);
    // (The box's own capture only: a finger's capture on the name it pressed ends when the box takes it.)
    box.addEventListener('lostpointercapture', e => { if (e.target === box && press && press.lifted && e.pointerId === press.id) onUp({ type: 'pointercancel', pointerId: e.pointerId }); });

    // ---- The keyboard's swap: an arrow key lifts the focused name over the nearest starting name that way, just above it
    // (below it on the top row) so both show. Enter or Space swaps the two, and the keyboard follows the name.
    function liftKeys(sp) {
      if (!starts(sp) || !L) return;
      endSlide();
      keys = { s: sp.s, el: sp.el, name: nameAt(sp.s), over: sp.s, up: null, keys: true };
      const e = makeUp(keys, sp), r = rectOf(sp), p = keysAt(keys, sp);
      sp.el.classList.add(P_ + 'home');
      grabbing(true);
      put(e, p);
      if (!calm()) anim([], e, [{ transform: `translate(${px(r.x + r.w / 2 - p.x - keys.w / 2)}, ${px(r.y + r.h / 2 - p.y - keys.h / 2)}) scale(${1 / keys.k})` }, { transform: 'none' }], { duration: times().lift, easing: 'ease-out' });
      e.classList.add(P_ + 'keys');
    }
    function keysAt(k, sp) {
      const r = rectOf(sp), lap = Math.min(r.h * 0.12, 5);
      let y = r.y - k.h + lap;
      if (y < 0) y = r.y + r.h - lap;
      return { x: clamp(r.x + r.w / 2 - k.w / 2, 0, Math.max(0, box.clientWidth - k.w)), y: clamp(y, 0, Math.max(0, box.clientHeight - k.h)) };
    }
    function moveKeys(dir) {
      const k = keys;
      if (!k) return;
      const n = nextSpot(k.over, dir);
      if (!n) { if (k.over === k.s) host.say(Board21.t('say.stays', { name: k.name })); return; }
      k.over = n.s;
      light(n.s === k.s ? 0 : n.s);
      put(k.up, keysAt(k, n));
      host.say(n.s === k.s ? Board21.t('say.stays', { name: k.name }) : Board21.t('say.swapPreview', { a: k.name, b: nameAt(n.s) }));
    }
    // The nearest starting name that way: up and down in the same half, left and right anywhere.
    function nextSpot(from, [dx, dy]) {
      const cur = at.get(from);
      if (!cur) return null;
      const rc = rectOf(cur), cx = rc.x + rc.w / 2, cy = rc.y + rc.h / 2;
      let best = null, bs = Infinity;
      for (const sp of spots) {
        if (sp.s === from || !starts(sp) || (dy && sp.half !== cur.half)) continue;
        const r = rectOf(sp), ox = r.x + r.w / 2 - cx, oy = r.y + r.h / 2 - cy;
        const along = dx ? ox * dx : oy * dy, across = dx ? Math.abs(oy) : Math.abs(ox);
        if (along <= 1) continue;
        const score = dx ? along + 2 * across : along + 0.25 * across;
        if (score < bs) { bs = score; best = sp; }
      }
      return best;
    }
    // Enter: the two swap. Otherwise, or with Escape, the name goes home.
    function dropKeys(doSwap, sayIt) {
      const k = keys;
      if (!k) return;
      keys = null;
      light(0); grabbing(false);
      if (doSwap && k.over !== k.s) {
        drop(k, k.over);
        return;
      }
      goHome(k);
      if (doSwap || sayIt) host.say(Board21.t('say.stays', { name: k.name }));
    }
    function stopKeys() {
      const k = keys;
      if (!k) return;
      keys = null;
      if (k.up) k.up.remove();
      k.el.classList.remove(P_ + 'home');
      light(0); grabbing(false);
    }

    // ---- The draw. Events at set times, played by animation frames; the flights are the browser's own animations.
    // The names deal out to the two halves in turn, top to bottom.
    function schedule(T) {
      const first = spots.filter(sp => sp.s >= B.P || sp.el.hasAttribute('data-bye'));
      const sides = [first.filter(sp => sp.half === 0), first.filter(sp => sp.half === 1)], order = [];
      for (let i = 0; i < Math.max(sides[0].length, sides[1].length); i++) for (const side of sides) if (side[i]) order.push(side[i].s);
      const n = order.length, step = n > 1 ? (T.all - T.gather - T.fly) / (n - 1) : 0;
      const ev = order.map((s, j) => ({ t: T.gather + j * step, fn: () => fly(s, j, n) }));
      ev.push({ t: T.gather - 1, fn: () => nextUp(0) });
      return { ev: ev.sort((a, b) => a.t - b.t), order };
    }
    // The stack waits on the champion's spot: a few cards, the next name on top.
    function stackRect() { const c = rectOf(at.get(1)); return { x: c.x + c.w / 2 - L.sw / 2, y: c.y + c.h / 2 - L.sh / 2, w: L.sw, h: L.sh }; }
    function openStack() {
      const s = stackRect(), deck = host.el('div', P_ + 'stack', box), radius = at.get(2).el.style.borderRadius;
      deck.setAttribute('aria-hidden', 'true');
      place(deck, s);
      for (let d = 3; d >= 1; d--) { const i = host.el('i', null, deck); place(i, { x: d * 2, y: d * 2, w: s.w, h: s.h }); i.style.borderRadius = radius; }
      run.top = host.el('div', P_ + 'top', deck, '');
      place(run.top, { x: 0, y: 0, w: s.w, h: s.h }); run.top.style.fontSize = px(L.fs); run.top.style.borderRadius = radius;
      run.deck = deck; run.extra.push(deck);
    }
    function nextUp(j) {
      if (!run || !run.top) return;
      const s = run.order[j];
      if (s === undefined) { run.deck.remove(); run.deck = run.top = null; return; }
      run.top.textContent = nameAt(s);
    }
    // The names on the stage now gather into the stack.
    function gather(from, T) {
      const s = stackRect(), cx = s.x + s.w / 2, cy = s.y + s.h / 2;
      for (const f of from) {
        const g = host.el('div', P_ + 'ghost' + (f.tile ? ' ' + P_ + 'tile' : ''), box, f.text);
        g.setAttribute('aria-hidden', 'true');
        place(g, f.r); g.style.fontSize = px(f.fs); if (f.radius) g.style.borderRadius = px(f.radius);
        run.extra.push(g);
        const dx = cx - (f.r.x + f.r.w / 2), dy = cy - (f.r.y + f.r.h / 2);
        const a = anim(run.anims, g, [{ transform: 'none', opacity: 1 }, { transform: `translate(${px(dx)}, ${px(dy)}) scale(.6)`, opacity: 0 }], { duration: T.gather, easing: 'ease-in', fill: 'forwards' });
        if (!a) g.remove();
      }
    }
    // One name flies from the stack to its first spot, and lands with a pop. The last one lands with the zap.
    function fly(s, j, n) {
      const T = run.T, sp = at.get(s), st = stackRect(), r = rectOf(sp);
      nextUp(j + 1);
      const f = host.el('div', P_ + 'fly', box, nameAt(s));
      f.setAttribute('aria-hidden', 'true');
      place(f, st); f.style.fontSize = px(L.fs); f.style.borderRadius = sp.el.style.borderRadius;
      run.extra.push(f);
      const dx = r.x + r.w / 2 - (st.x + st.w / 2), dy = r.y + r.h / 2 - (st.y + st.h / 2);
      const land = () => {
        f.remove();
        if (!run || dead) return;
        sp.el.classList.remove(P_ + 'wait'); sp.el.classList.add(P_ + 'land');
        sp.el.addEventListener('animationend', () => sp.el.classList.remove(P_ + 'land'), { once: true });
        run.landed++;
        // (No more than about 30 pops a second, for a big class with Quick.)
        const now = performance.now();
        if (now - run.popAt >= 34 || run.landed === n) { run.popAt = now; host.sound('pop', { pitch: 0.9 + 0.25 * (j / Math.max(1, n - 1)) }); }
        if (run.landed === n) { host.sound('zap'); end(false); }
      };
      const a = anim(run.anims, f, [{ transform: 'none', opacity: 1 }, { transform: `translate(${px(dx)}, ${px(dy)})`, opacity: 1, offset: 0.85 }, { transform: `translate(${px(dx)}, ${px(dy)})`, opacity: 0 }],
        { duration: T.fly, easing: EASE, fill: 'forwards' });
      if (a) a.onfinish = land; else land();
    }
    function frame(now) {
      raf = 0;
      if (dead || !run) return;
      const t = now - run.t0;
      while (run && run.ei < run.ev.length && run.ev[run.ei].t <= t) run.ev[run.ei++].fn();
      if (run && run.ei < run.ev.length) raf = requestAnimationFrame(frame);
    }
    // The draw ends: by itself (the last name has landed), or at once (skip): every name in its spot, nothing running.
    // A new draw has no taps, so its names can swap now.
    function end(skipping) {
      const r = run;
      if (!r) return;
      run = null;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      for (const a of r.anims) { a.onfinish = null; try { a.cancel(); } catch (e) { /* gone */ } }
      for (const e of r.extra) e.remove();
      for (const sp of spots) { sp.el.classList.remove(P_ + 'wait'); if (skipping) sp.el.classList.remove(P_ + 'land'); }
      box.removeAttribute('aria-hidden');
      canSwap = !!B && !B.picks.length;
      if (!dead) update();
      if (!skipping) host.done();
    }

    // ---- What the host calls
    function show(view, how) {
      if (dead) return;
      how = how || {};
      const was = focused();
      // (A drag or a keyboard lift ends here, but for this drop's own swap.)
      const own = how.swapped && mine && mine.a === how.swapped[0] && mine.b === how.swapped[1] ? mine : null;
      mine = null;
      if (!own) { stopDrag(); stopKeys(); }
      end(true); endSlide();
      const k = keyOf(view), fade = !!how.fade;
      // A swap keeps the spots (and the focus, and a pointer's capture): only their names change.
      const keep = !!(how.swapped && !fade && B && view.bracket && spots.length && B.seeds.length === view.bracket.seeds.length);
      take(view);
      if (keep) key = k;
      else if (k !== key || fade || (B ? !spots.length : !tiles.length)) { key = k; build(); }
      relayout();
      update();
      if (fade) { box.classList.remove(P_ + 'fade'); void box.offsetWidth; box.classList.add(P_ + 'fade'); }
      if (B && how.moved) slide(how.moved, true, view);
      else if (B && how.back) slide(how.back, false, view);
      else if (keep) slideSwap(how, own, view);
      if (own && !keep) own.up.remove();
      keepFocus(was);
      if (own && own.keys && keep) { const t = at.get(how.swapped[1]); if (t) t.el.focus({ preventScroll: true }); }   // (the keyboard follows the name)
    }
    function play(view) {
      if (dead) return;
      stopDrag(); stopKeys(); mine = null;
      end(true); endSlide();
      // Where every name on the stage is now: they gather into the stack from there.
      const from = [];
      const rel = e => { const b = box.getBoundingClientRect(), r = e.getBoundingClientRect(); return { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height }; };
      for (const t of tiles) from.push({ text: t.textContent, r: rel(t), fs: parseFloat(t.style.fontSize) || 12, radius: parseFloat(t.style.borderRadius) || 0, tile: true });
      for (const sp of spots) if (sp.el.textContent) from.push({ text: sp.el.textContent, r: rel(sp.el), fs: parseFloat(sp.el.style.fontSize) || 12 });
      take(view);
      key = keyOf(view);
      box.classList.remove(P_ + 'fade');
      build();
      relayout();
      update();
      if (!B || !L || !box.animate) { host.done(); return; }
      const T = view.quick ? QUICK : NORMAL, plan = schedule(T);
      for (const s of plan.order) at.get(s).el.classList.add(P_ + 'wait');
      // (No spot can be tabbed to, or heard, until the names have landed. A press on a name is still the style's, so it
      // never moves the window, and its click skips the deal as the stage's does.)
      box.setAttribute('aria-hidden', 'true');
      for (const sp of spots) { sp.el.removeAttribute('tabindex'); sp.el.removeAttribute('role'); }
      run = { t0: performance.now(), T, ev: plan.ev, order: plan.order, ei: 0, anims: [], extra: [], landed: 0, popAt: -1e9, deck: null, top: null };
      openStack();
      gather(from, T);
      raf = requestAnimationFrame(frame);
    }
    return {
      show,
      play,
      skip() { end(true); },
      resize() {
        if (dead) return;
        fam = ''; widths.clear();   // (a font may have finished loading: measure again)
        endSlide();
        relayout();
        if (run && run.deck) place(run.deck, stackRect());   // (a draw running: the names still to come deal from here)
        // (A name lifted: its size and place again, over the spots where they are now.)
        if (press && press.up && press.last) { const sp = at.get(press.s); if (sp) { makeUp(press, sp); follow(press, press.last.x, press.last.y); } }
        if (keys && keys.up) { const sp = at.get(keys.s), o = at.get(keys.over); if (sp && o) { makeUp(keys, sp); put(keys.up, keysAt(keys, o)); } }
      },
      destroy() {
        dead = true; stopDrag(); stopKeys(); end(true); endSlide();
        removeEventListener('pointermove', onMove); removeEventListener('pointerup', onUp); removeEventListener('pointercancel', onUp);
        removeEventListener('keydown', onKey, true); document.removeEventListener('visibilitychange', onHide);
        box.remove();
      }
    };
  }
});
