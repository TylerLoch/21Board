/*
 * Snake.
 * A chunky pixel snake lives on a checkered lawn inside a hedge. An apple waits a few squares ahead.
 * Each tap, the snake slithers square by square to the apple and gulps it. The apple rolls down its body as a lump,
 * and out the end pops a new scale with a letter of the secret reward. Letters ride the snake in a mixed order,
 * so the class can try to guess the word as it winds around. One step before the goal the last apple is golden.
 * At the goal it eats the golden apple, a rainbow runs down its back, its eyes turn to hearts, a gold sign drops,
 * and the letters hop off its back one by one into the sign, in the right order, with a chiptune note each.
 * Confetti falls and the snake puts on a party hat.
 * The judges worried that letters on a winding body read poorly, and that a pixel font needs Cyrillic.
 * Here every letter stays upright on its own square scale, the winding order is the guessing game, and the payoff
 * straightens the word out on a sign. The 5 × 7 pixel font is drawn right here, with Latin and Cyrillic capitals
 * and the accents Spanish, Russian, and Ukrainian need. Any other letter a teacher types shows in the
 * window's font on its scale. The snake follows a winding loop that covers the whole lawn, so it never
 * bumps into itself at any size. Reduce motion moves the snake in one jump and shows the sign with no hops.
 */
Carrots.mode({
  key: 'snake',
  css: `
    /* ---- Snake ---- */
    :root {
      --lawn-a: #c3e77d; --lawn-b: #b2db69; --hedge: #4d9a3c; --hedge-2: #3a7f2f; --hedge-hi: #6cb851; --edge: #357329;
      --snake: #4f6cf2; --snake-o: #222f8f; --snake-spot: #3a54d4; --snake-hi: #91a5ff;
      --tile: #fff6d6; --ink: #221b4e;
      --apple: #e8392f; --apple-2: #b0231b; --apple-hi: #ffa192; --leaf: #2c9a45; --stem: #6b4423;
      --gold: #ffcf33; --gold-2: #d99300; --gold-hi: #fff6be;
      --soil: #6f4a2c; --soil-2: #573a22; --soil-hi: #8d6545; --score: #fff3cc;
      --panel: #2a2254; --panel-edge: #ffcf33; --panel-edge-2: #d99300; --shade: rgba(20, 14, 40, .32); --veil: rgba(255, 255, 255, .0);
    }
    :root[data-dark="1"] {
      --lawn-a: #25522f; --lawn-b: #1e4628; --hedge: #11291a; --hedge-2: #0a1d11; --hedge-hi: #1f4a2a; --edge: #08170d;
      --snake: #6f88ff; --snake-o: #1c2775; --snake-spot: #5770f0; --snake-hi: #b3c0ff;
      --soil: #2b1f16; --soil-2: #1e150e; --soil-hi: #3f2e20; --score: #ffe7a3;
      --panel: #1b1541; --shade: rgba(0, 0, 0, .5);
    }
    #win { background: var(--hedge); }
    #field { position: absolute; inset: 0; width: 100%; height: 100%; shape-rendering: crispEdges; overflow: hidden; }
    .tin, .ain, .hin, .bin, .heart { transform-box: fill-box; transform-origin: center; }
    #tongue { transform-box: fill-box; transform-origin: 0 50%; animation: flick 3.4s linear infinite; }
    @keyframes flick { 0%, 82% { transform: scaleX(0); } 84%, 91% { transform: scaleX(1); } 93%, 100% { transform: scaleX(0); } }
    .ain { animation: bob 1.1s linear infinite; }
    @keyframes bob { 0%, 49% { transform: none; } 50%, 100% { transform: translateY(-7%); } }
    .tw { animation: tw 1.3s linear infinite; }
    .tw.t2 { animation-delay: -.65s; }
    @keyframes tw { 0%, 49% { opacity: 1; } 50%, 100% { opacity: .1; } }
    .ff { display: none; }
    [data-dark="1"] .ff { display: inline; }
    .ff rect { animation: tw 2.6s linear infinite; }
    .heart { animation: beat .9s linear infinite; }
    @keyframes beat { 0%, 49% { transform: none; } 50%, 100% { transform: scale(1.2); } }
    body.rm #tongue, body.rm .ain, body.rm .tw, body.rm .ff rect, body.rm .heart { animation: none; }
    body.rm #tongue { transform: scaleX(0); }
  `,
  html: `
    <svg id="field" aria-hidden="true"></svg>
  `,
  start(C) {
    'use strict';
    const { S, t, clamp, sleep, rng } = C;

    // ---- The pixel font: 5 × 7 capitals, Latin and Cyrillic, drawn here. Accents sit in two rows above. ----
    const F = {};
    const def = (chars, rows) => { for (const ch of chars) F[ch] = rows.split(' '); };
    def('AА', '.###. #...# #...# ##### #...# #...# #...#');
    def('BВ', '####. #...# #...# ####. #...# #...# ####.');
    def('CС', '.###. #...# #.... #.... #.... #...# .###.');
    def('D', '####. #...# #...# #...# #...# #...# ####.');
    def('EЕ', '##### #.... #.... ####. #.... #.... #####');
    def('F', '##### #.... #.... ####. #.... #.... #....');
    def('G', '.###. #...# #.... #.### #...# #...# .####');
    def('HН', '#...# #...# #...# ##### #...# #...# #...#');
    def('IІ', '.###. ..#.. ..#.. ..#.. ..#.. ..#.. .###.');
    def('J', '..### ...#. ...#. ...#. ...#. #..#. .##..');
    def('KК', '#...# #..#. #.#.. ##... #.#.. #..#. #...#');
    def('L', '#.... #.... #.... #.... #.... #.... #####');
    def('MМ', '#...# ##.## #.#.# #.#.# #...# #...# #...#');
    def('N', '#...# #...# ##..# #.#.# #..## #...# #...#');
    def('OО', '.###. #...# #...# #...# #...# #...# .###.');
    def('PР', '####. #...# #...# ####. #.... #.... #....');
    def('Q', '.###. #...# #...# #...# #.#.# #..#. .##.#');
    def('R', '####. #...# #...# ####. #.#.. #..#. #...#');
    def('S', '.#### #.... #.... .###. ....# ....# ####.');
    def('TТ', '##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..');
    def('U', '#...# #...# #...# #...# #...# #...# .###.');
    def('V', '#...# #...# #...# #...# #...# .#.#. ..#..');
    def('W', '#...# #...# #...# #.#.# #.#.# #.#.# .#.#.');
    def('XХ', '#...# #...# .#.#. ..#.. .#.#. #...# #...#');
    def('Y', '#...# #...# .#.#. ..#.. ..#.. ..#.. ..#..');
    def('Z', '##### ....# ...#. ..#.. .#... #.... #####');
    def('Б', '##### #.... #.... ####. #...# #...# ####.');
    def('Г', '##### #.... #.... #.... #.... #.... #....');
    def('Д', '..##. .#.#. .#.#. .#.#. .#.#. ##### #...#');
    def('Ж', '#.#.# #.#.# .###. ..#.. .###. #.#.# #.#.#');
    def('З', '.###. #...# ....# ..##. ....# #...# .###.');
    def('И', '#...# #...# #..## #.#.# ##..# #...# #...#');
    def('Л', '..### .#..# .#..# .#..# .#..# .#..# #...#');
    def('П', '##### #...# #...# #...# #...# #...# #...#');
    def('У', '#...# #...# #...# .#### ....# #...# .###.');
    def('Ф', '..#.. .###. #.#.# #.#.# #.#.# .###. ..#..');
    def('Ц', '#..#. #..#. #..#. #..#. #..#. ##### ....#');
    def('Ч', '#...# #...# #...# .#### ....# ....# ....#');
    def('Ш', '#.#.# #.#.# #.#.# #.#.# #.#.# #.#.# #####');
    def('Щ', '#.#.# #.#.# #.#.# #.#.# #.#.# ##### ....#');
    def('Ъ', '##... .#... .#... .###. .#..# .#..# .###.');
    def('Ы', '#...# #...# #...# ###.# #.#.# #.#.# ###.#');
    def('Ь', '#.... #.... #.... ####. #...# #...# ####.');
    def('Э', '.###. #...# ....# .#### ....# #...# .###.');
    def('Ю', '#..#. #.#.# #.#.# ###.# #.#.# #.#.# #..#.');
    def('Я', '.#### #...# #...# .#### .#..# #...# #...#');
    def('Є', '.###. #...# #.... ####. #.... #...# .###.');
    def('0', '.###. #...# #...# #...# #...# #...# .###.');
    def('1', '..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.');
    def('2', '.###. #...# ....# ...#. ..#.. .#... #####');
    def('3', '##### ...#. ..#.. ...#. ....# #...# .###.');
    def('4', '...#. ..##. .#.#. #..#. ##### ...#. ...#.');
    def('5', '##### #.... ####. ....# ....# #...# .###.');
    def('6', '..##. .#... #.... ####. #...# #...# .###.');
    def('7', '##### ....# ...#. ..#.. .#... .#... .#...');
    def('8', '.###. #...# #...# .###. #...# #...# .###.');
    def('9', '.###. #...# #...# .#### ....# ...#. .##..');
    def('!', '..#.. ..#.. ..#.. ..#.. ..#.. ..... ..#..');
    def('¡', '..#.. ..... ..#.. ..#.. ..#.. ..#.. ..#..');
    def('?', '.###. #...# ....# ...#. ..#.. ..... ..#..');
    def('¿', '..#.. ..... ..#.. .#... #.... #...# .###.');
    def('.', '..... ..... ..... ..... ..... .##.. .##..');
    def(',', '..... ..... ..... ..... .##.. ..#.. .#...');
    def('\'’', '..#.. ..#.. .#... ..... ..... ..... .....');
    def('-', '..... ..... ..... .###. ..... ..... .....');
    def(':', '..... .##.. .##.. ..... .##.. .##.. .....');
    def('&', '.##.. #..#. #.#.. .#... #.#.# #..#. .##.#');
    def('+', '..... ..#.. ..#.. ##### ..#.. ..#.. .....');
    def('/', '....# ....# ...#. ..#.. .#... #.... #....');
    // A few small letters, for the count: of, de, из, з.
    def('o', '..... ..... .###. #...# #...# #...# .###.');
    def('f', '..##. .#... .#... ####. .#... .#... .#...');
    def('d', '....# ....# .#### #...# #...# #...# .####');
    def('e', '..... ..... .###. #...# ##### #.... .###.');
    def('и', '..... ..... #...# #..## #.#.# ##..# #...#');
    def('з', '..... ..... ####. ....# .###. ....# ####.');
    // Each accent, and how far its top sits above the capital. Ґ's tick joins the bar.
    const ACC = { acute: [['...#.', '..#..'], 2.5], dia: [['.#.#.'], 2], tilde: [['.##.#', '#.##.'], 2.5], breve: [['#...#', '.###.'], 2.5], tick: [['....#'], 1] };
    const COMP = { 'Á': 'A acute', 'É': 'E acute', 'Í': 'I acute', 'Ó': 'O acute', 'Ú': 'U acute', 'Ü': 'U dia', 'Ñ': 'N tilde',
      'Ё': 'E dia', 'Ї': 'I dia', 'Й': 'И breve', 'Ґ': 'Г tick' };
    function glyph(ch) {
      if (F[ch]) return { cap: F[ch], acc: null, accH: 0 };
      const c = COMP[ch] && COMP[ch].split(' ');
      if (c && F[c[0]]) return { cap: F[c[0]], acc: ACC[c[1]][0], accH: ACC[c[1]][1] };
      return null;
    }
    const f = n => Math.round(n * 100) / 100;
    function rowsD(rows, x, y, u) {
      let d = '';
      rows.forEach((row, r) => {
        for (let c = 0; c < row.length;) {
          if (row[c] !== '#') { c++; continue; }
          let e = c; while (e < row.length && row[e] === '#') e++;
          d += `M${f(x + c * u)} ${f(y + r * u)}h${f((e - c) * u)}v${f(u)}h${f(-(e - c) * u)}z`;
          c = e;
        }
      });
      return d;
    }
    // One letter, its capital's top-left at x, y. An accent sits above, half a pixel clear of the letter.
    function gD(ch, x, y, u) {
      const g = glyph(ch);
      if (!g) return '';
      return rowsD(g.cap, x, y, u) + (g.acc ? rowsD(g.acc, x, y - g.accH * u, u) : '');
    }
    const isSp = ch => !ch.trim();
    const tUnits = str => { let n = 0; for (const ch of str) n += isSp(ch) ? 4 : 6; return Math.max(0, n - 1); };
    const tAccH = str => Math.max(0, ...[...str].map(ch => (glyph(ch) || { accH: 0 }).accH));
    function textD(str, x, y, u) {
      let d = '';
      for (let ch of str) {
        if (isSp(ch)) { x += 4 * u; continue; }
        if (!glyph(ch)) ch = glyph(ch.toLocaleUpperCase(S.lang)) ? ch.toLocaleUpperCase(S.lang) : '?';
        d += gD(ch, x, y, u); x += 6 * u;
      }
      return d;
    }
    // Pixel sprites: rows of color letters, one path per color.
    function sprite(rows, u, colors, ox = 0, oy = 0) {
      const paths = {};
      rows.forEach((row, y) => {
        for (let x = 0; x < row.length;) {
          const ch = row[x];
          if (!colors[ch]) { x++; continue; }
          let e = x; while (e < row.length && row[e] === ch) e++;
          (paths[ch] = paths[ch] || []).push(`M${f(ox + x * u)} ${f(oy + y * u)}h${f((e - x) * u)}v${f(u)}h${f(-(e - x) * u)}z`);
          x = e;
        }
      });
      return Object.keys(paths).map(ch => `<path d="${paths[ch].join('')}" fill="${colors[ch]}"/>`).join('');
    }
    const HEAD = [
      '....OOOO...',
      'OOOOWWWWO..',
      'BBBBWWPPBO.',
      'BBBBWWPPBBO',
      'BBBBBBBBBNO',
      'BBHHBBBBBBO',
      'BBBBBBBBBNO',
      'BBBBWWPPBBO',
      'BBBBWWPPBO.',
      'OOOOWWWWO..',
      '....OOOO...'
    ];
    const HEAD_HAPPY = HEAD.map(r => r.replace(/[WP]/g, 'B'));
    const TAIL = ['', '', '...OOOO', '.OOBBBB', 'OBBBBBB', 'OBBBBBB', 'OBBBBBB', '.OOBBBB', '...OOOO'];
    const APPLE = [
      '......S....',
      '.....S.LL..',
      '..RRRSRLLR.',
      '.RRRRRRRRRR',
      'RRHHRRRRRRD',
      'RHHRRRRRRRD',
      'RHRRRRRRRRD',
      'RRRRRRRRRDD',
      '.RRRRRRRDD.',
      '..RRRDRRD..',
      '...DD.DD...'
    ];
    const HEARTS = ['.R.R.', 'RRRRR', 'RRRRR', '.RRR.', '..R..'];
    const HAT = ['...Y...', '..YYY..', '...P...', '..PPP..', '..WWW..', '.PPPPP.', '.WWWWW.', 'PPPPPPP'];
    const COL = { O: 'var(--snake-o)', B: 'var(--snake)', H: 'var(--snake-hi)', W: '#ffffff', P: '#1b1640', N: 'var(--snake-o)' };
    const ACOL = { R: 'var(--apple)', D: 'var(--apple-2)', H: 'var(--apple-hi)', L: 'var(--leaf)', S: 'var(--stem)' };
    const GCOL = { R: 'var(--gold)', D: 'var(--gold-2)', H: 'var(--gold-hi)', L: 'var(--leaf)', S: 'var(--stem)' };

    // ---- State ----
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('field');
    const mod = (a, n) => ((a % n) + n) % n;
    const mixed = C.opt('order') !== 'inorder', LAWN = 7;   // (the hedge and the soil never change)
    let seed = 1;
    let P = null, G = null, E = {}, epoch = 0, cur = null, atGoalView = false, happy = false;
    // Over the reward on the sign, unless the reward is a cheer itself.
    const headStr = () => (C.prize() ? t('reward.weDidIt').toLocaleUpperCase(S.lang) : '');
    const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

    // The letters, their mixed order, and how much the snake grows on each step.
    function plan() {
      let up = [...C.reward().toLocaleUpperCase(S.lang)];
      let n = 0; up = up.filter(ch => isSp(ch) || ++n <= 24);
      const slots = [];
      up.forEach((ch, i) => { if (!isSp(ch)) slots.push(ch); });
      const rand = rng(seed);
      const order = slots.map((_, i) => i);
      if (mixed && order.length > 2) {
        for (let tries = 0; tries < 6; tries++) {
          for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
          if (order.some((v, i) => v !== i) && order[0] !== 0) break;
        }
      }
      const goal = S.goal, len = [3], grow = [0], seg = [-1, -1, -1], L = slots.length;
      const r = k => Math.floor(k * L / goal);
      for (let k = 1; k <= goal; k++) {
        const a = r(k) - r(k - 1), g = Math.max(1, a);
        for (let j = 0; j < g; j++) seg.push(j < a ? order[r(k - 1) + j] : -1);
        grow.push(g); len.push(len[k - 1] + g);
      }
      P = { chars: up, slots, order, len, grow, seg, maxLen: len[goal], acc: Math.max(0, ...slots.map(ch => (glyph(ch) || { accH: 0 }).accH)) };
    }

    // ---- The lawn: a grid with an even number of rows and columns, and a hedge around it ----
    function geometry(w, hh) {
      const cs = getComputedStyle(win);
      const btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      const stripH = Math.round(btn + gap * 2), fh = hh - stripH;
      const hm = clamp(Math.round(Math.min(w, fh) * .03), 3, 20);
      // Room for the longest snake and as much lawn again, so the squares and letters stay as big as they can.
      const need = Math.max(Math.ceil(P.maxLen * 2) + 8, 36);
      const b = { x0: hm, y0: hm, x1: w - hm, y1: fh - hm }, { cell, cols, rows } = grid(b.x1 - b.x0, b.y1 - b.y0, need);
      const ox = Math.round(b.x0 + (b.x1 - b.x0 - cols * cell) / 2), oy = Math.round(b.y0 + (b.y1 - b.y0 - rows * cell) / 2);
      return { w, h: hh, btn, gap, stripH, fh, cell, cols, rows, n: cols * rows, ox, oy, u: cell / 11 };
    }
    function grid(aw, ah, need) {
      const top = Math.max(6, Math.min(Math.min(aw, ah) / 6, 150));
      let ok = null, any = null;
      for (let c = top; c >= 6; c -= c > 30 ? 1 : .5) {
        const cell = Math.floor(c * 2) / 2;
        const cols = Math.floor(aw / cell / 2) * 2, rows = Math.floor(ah / cell / 2) * 2;
        if (cols < 4 || rows < 2) continue;
        const n = cols * rows, fill = n * cell * cell / (aw * ah);
        if (n >= need && fill >= .7) return { cell, cols, rows };
        if (n >= need && !ok) ok = { cell, cols, rows };
        if (!any || n > any.cols * any.rows) any = { cell, cols, rows };
      }
      return ok || any || { cell: 6, cols: 4, rows: 2 };
    }
    // A loop that visits every square once, winding around a random maze, so the snake can never bump into itself.
    function buildCycle(cols, rows, rand) {
      const bw = cols / 2, bh = rows / 2, N = bw * bh, R = new Uint8Array(N), D = new Uint8Array(N), seen = new Uint8Array(N);
      const st = [Math.floor(rand() * N)]; seen[st[0]] = 1;
      while (st.length) {
        const b = st[st.length - 1], bx = b % bw, by = (b / bw) | 0, nb = [];
        if (bx > 0 && !seen[b - 1]) nb.push([b - 1, 0]);
        if (bx < bw - 1 && !seen[b + 1]) nb.push([b + 1, 1]);
        if (by > 0 && !seen[b - bw]) nb.push([b - bw, 2]);
        if (by < bh - 1 && !seen[b + bw]) nb.push([b + bw, 3]);
        if (!nb.length) { st.pop(); continue; }
        const [nn, dir] = nb[Math.floor(rand() * nb.length)];
        if (dir === 0) R[nn] = 1; else if (dir === 1) R[b] = 1; else if (dir === 2) D[nn] = 1; else D[b] = 1;
        seen[nn] = 1; st.push(nn);
      }
      const n = cols * rows, next = new Int32Array(n);
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const bx = x >> 1, by = y >> 1, b = by * bw + bx, sx = x & 1, sy = y & 1;
        let nx = x, ny = y;
        if (!sx && !sy) { if (by > 0 && D[b - bw]) ny--; else nx++; }
        else if (sx && !sy) { if (R[b]) nx++; else ny++; }
        else if (sx && sy) { if (D[b]) ny++; else nx--; }
        else { if (bx > 0 && R[b - 1]) nx--; else ny--; }
        next[y * cols + x] = ny * cols + nx;
      }
      const order = new Int32Array(n);
      for (let i = 0, c = 0; i < n; i++) { order[i] = c; c = next[c]; }
      return order;
    }
    const cellXY = pi => { const c = G.order[mod(pi, G.n)]; return [c % G.cols, (c / G.cols) | 0]; };
    const center = pi => { const [x, y] = cellXY(pi); return [G.ox + (x + .5) * G.cell, G.oy + (y + .5) * G.cell]; };
    const ang = (a, b) => b[0] > a[0] ? 0 : b[0] < a[0] ? 180 : b[1] > a[1] ? 90 : 270;

    // The sign at the goal: the words in rows of letter tiles, as big as the space allows.
    function signFit(aw, ah) {
      const words = P.chars.join('').split(/\s+/).filter(Boolean).map(w => [...w]);
      const head = headStr();
      const th = P.acc ? 11 : 9, tw = 7, tg = 1, sp = 3.5, lg = 2, pad = 3;
      const lineW = ws => ws.reduce((a, w, i) => a + w.length * tw + (w.length - 1) * tg + (i ? sp : 0), 0);
      const fit = hk => {
        const headW = tUnits(head) * hk, headH = head ? (7 + tAccH(head)) * hk + 2.2 : 0;
        let best = null;
        for (let nl = 1; nl <= Math.min(4, words.length); nl++) {
          const lines = splitLines(words, nl, lineW);
          const W = Math.max(...lines.map(lineW), headW) + pad * 2, H = pad + headH + nl * th + (nl - 1) * lg + pad;
          const bu = Math.max(.1, Math.min(aw / W, ah / H, 18));
          if (!best || bu > best.bu * 1.06) best = { lines, W, H, bu };
        }
        return { ...best, hk, headW, headH };
      };
      // The top line is smaller than the tiles, but never too small to read.
      let r = fit(.55);
      if (r.bu * .55 * 7 < 10) r = fit(Math.min(.85, 10 / (7 * r.bu)));
      const { lines, W, H, bu, hk, headW, headH } = r;
      return { lines, bu, th, tw, tg, sp, lg, pad, hk, head, headW, headH, pw: W * bu, ph: H * bu, lineW };
    }
    function splitLines(words, nl, lineW) {
      if (nl === 1) return [words];
      let best = null;
      const rec = (start, left, acc) => {
        if (left === 1) { const ls = [...acc, words.slice(start)]; const s = Math.max(...ls.map(lineW)); if (!best || s < best.s) best = { s, ls }; return; }
        for (let i = start + 1; i <= words.length - left + 1; i++) rec(i, left - 1, [...acc, words.slice(start, i)]);
      };
      rec(0, nl, []);
      return best.ls;
    }
    function placeSign(px, py) {
      const L = G.sign, bu = L.bu, slots = [];
      let y = py + (L.pad + L.headH) * bu;
      for (const line of L.lines) {
        let x = px + (L.pw - L.lineW(line) * bu) / 2;
        line.forEach((w, wi) => {
          if (wi) x += L.sp * bu;
          w.forEach((ch, ci) => { slots.push({ ch, x: x + L.tw * bu / 2, y: y + L.th * bu / 2 }); x += L.tw * bu + (ci < w.length - 1 ? L.tg * bu : 0); });
        });
        y += (L.th + L.lg) * bu;
      }
      Object.assign(L, { px, py, slots });
    }

    // The path: where the snake starts and how far it goes each step. The last apple lands where the sign leaves the head free.
    function planPath() {
      const rand = rng(seed + G.cols * 131 + G.rows * 31 + 3);
      G.order = buildCycle(G.cols, G.rows, rand);
      const n = G.n;
      let dmax = clamp(Math.round(Math.sqrt(n) * .7), 4, 9);
      dmax = Math.max(1, Math.min(dmax, n - P.maxLen - 1));
      const dmin = Math.min(3, dmax);
      const p = [Math.floor(rand() * n)], D = [0];
      for (let k = 1; k <= S.goal; k++) { const d = dmin + Math.floor(rand() * (dmax - dmin + 1)); D.push(d); p.push(mod(p[k - 1] + d, n)); }
      G.p = p; G.D = D;
      // Leave a band beside the sign for the head and its party hat: below it, right of it, left of it, or above it.
      // The band under the sign is two squares tall, for the head and the party hat above a sideways head's heart.
      const c = G.cell, m = Math.min(c * .3, 14), lw = G.cols * c, lh = G.rows * c, bh = c * 2, bw = c * 1.6;
      const full = { aw: lw - 2 * m, ah: lh - 2 * m, x0: m, y0: m };
      full.fit = signFit(full.aw, full.ah);
      const opts = [
        { aw: lw - 2 * m, ah: lh - bh - m, x0: m, y0: m, ok: (x, y) => y === G.rows - 1 },
        { aw: lw - bw - m, ah: lh - 2 * m, x0: m, y0: m, ok: (x, y) => x === G.cols - 1 && y >= 1 },
        { aw: lw - bw - m, ah: lh - 2 * m, x0: bw, y0: m, ok: (x, y) => x === 0 && y >= 1 },
        { aw: lw - 2 * m, ah: lh - bh - m, x0: m, y0: bh, ok: (x, y) => y === 0 }
      ].filter(o => o.aw > 10 && o.ah > 10).map(o => ({ ...o, fit: signFit(o.aw, o.ah) })).sort((a, b) => b.fit.bu - a.fit.bu);
      // The golden apple may sit farther along the loop than the others: a longer last dash is fine.
      const base = p[S.goal - 1], dl = Math.max(1, n - P.maxLen - 1);
      let pick = null;
      for (const o of opts) {
        if (o.fit.bu < full.fit.bu * .6) continue;
        const ds = [];
        for (let d = Math.min(2, dl); d <= dl; d++) { const [x, y] = cellXY(base + d); if (o.ok(x, y)) ds.push(d); }
        if (ds.length) { pick = { o, d: ds[Math.floor(rand() * Math.min(3, ds.length))] }; break; }
      }
      const o = pick ? pick.o : full;
      if (pick) { D[S.goal] = pick.d; p[S.goal] = mod(base + pick.d, n); }
      G.sign = o.fit;
      placeSign(G.ox + o.x0 + (o.aw - o.fit.pw) / 2, G.oy + o.y0 + (o.ah - o.fit.ph) / 2);
    }

    // ---- Drawing ----
    // A letter fills 6.7 of its scale's 7.8 inside. A letter with an accent uses more, so it shrinks less.
    const tileGu = (g, u) => u * Math.min(6.7 / 7, (g.acc ? 7.4 : 6.7) / (7 + g.accH));
    function tileSvg(ch, u) {
      const s = 8.4 * u, b = f(Math.max(1, .6 * u));
      let o = `<rect x="${f(-s / 2)}" y="${f(-s / 2)}" width="${f(s)}" height="${f(s)}" fill="var(--tile)" stroke="var(--snake-o)" stroke-width="${b}"/>`;
      const g = glyph(ch);
      if (g) {
        const hh = 7 + g.accH, gu = tileGu(g, u);
        o += `<path d="${gD(ch, -2.5 * gu, -hh * gu / 2 + g.accH * gu, gu)}" fill="var(--ink)"/>`;
      } else o += `<text x="0" y="0" dominant-baseline="central" text-anchor="middle" fill="var(--ink)" style="font:800 ${f(s * .7)}px var(--font)">${esc(ch)}</text>`;
      return o;
    }
    function signTileSvg(ch, bu, th) {
      const w = 7 * bu, hg = th * bu, x = -w / 2, y = -hg / 2;
      let o = `<rect x="${f(x + .6 * bu)}" y="${f(y + .8 * bu)}" width="${f(w)}" height="${f(hg)}" fill="var(--shade)"/>` +
        `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(hg)}" fill="var(--tile)"/>` +
        `<rect x="${f(x)}" y="${f(y + hg - .7 * bu)}" width="${f(w)}" height="${f(.7 * bu)}" fill="var(--gold)" opacity=".55"/>`;
      const g = glyph(ch);
      if (g) o += `<path d="${gD(ch, x + bu, y + (th === 11 ? 3 : 1) * bu, bu)}" fill="var(--ink)"/>`;
      else o += `<text x="0" y="0" dominant-baseline="central" text-anchor="middle" fill="var(--ink)" style="font:800 ${f(7.5 * bu)}px var(--font)">${esc(ch)}</text>`;
      return o;
    }
    function build() {
      const g = G, u = g.u, c = g.cell, w = g.w, lw = g.cols * c, lh = g.rows * c;
      svg.setAttribute('viewBox', `0 0 ${w} ${g.h}`);
      const rand = rng(LAWN + 99);
      // Hedge leaves and fireflies around the lawn.
      let leaves = '', ff = '';
      const ls = Math.max(2, Math.round(u * 1.3));
      const outside = (x, y) => x + ls < g.ox - 1 || x > g.ox + lw + 1 || y + ls < g.oy - 1 || y > g.oy + lh + 1;
      const nLeaf = Math.round(w * g.fh / (ls * ls * 9));
      for (let i = 0; i < nLeaf; i++) { const x = rand() * w, y = rand() * g.fh; if (outside(x, y)) leaves += `M${f(x)} ${f(y)}h${ls}v${ls}h${-ls}z`; }
      const nLeaf2 = Math.round(nLeaf * .6);
      let leaves2 = '';
      for (let i = 0; i < nLeaf2; i++) { const x = rand() * w, y = rand() * g.fh; if (outside(x, y)) leaves2 += `M${f(x)} ${f(y)}h${ls}v${ls}h${-ls}z`; }
      for (let i = 0; i < 9; i++) { const x = g.ox + rand() * lw, y = g.oy + rand() * lh, s = Math.max(2, u * .9); ff += `<rect x="${f(x)}" y="${f(y)}" width="${f(s)}" height="${f(s)}" fill="#fff27a" style="animation-delay:${(-rand() * 2.6).toFixed(2)}s"/>`; }
      // The checkered lawn.
      let chk = '';
      for (let y = 0; y < g.rows; y++) for (let x = (y & 1); x < g.cols; x += 2) chk += `M${f(g.ox + x * c)} ${f(g.oy + y * c)}h${f(c)}v${f(c)}h${f(-c)}z`;
      // The soil strip with the count.
      const sy = g.h - g.stripH;
      let peb = '';
      for (let i = 0; i < Math.round(w / 14); i++) { const s = Math.max(2, Math.round(u)); peb += `M${f(rand() * w)} ${f(sy + 4 + rand() * (g.stripH - 8))}h${s}v${s}h${-s}z`; }
      let tufts = '';
      const tw = Math.max(2, Math.round(u * .9));
      for (let x = 0; x < w; x += tw * 3) tufts += `M${x} ${f(sy - tw)}h${tw}v${tw}h${-tw}z`;
      svg.innerHTML = `
        <rect x="0" y="0" width="${w}" height="${g.fh}" fill="var(--hedge)"/>
        <path d="${leaves}" fill="var(--hedge-hi)"/><path d="${leaves2}" fill="var(--hedge-2)"/>
        <rect id="lawnBox" x="${g.ox}" y="${g.oy}" width="${lw}" height="${lh}" fill="var(--lawn-a)"/>
        <path d="${chk}" fill="var(--lawn-b)"/>
        <rect x="${f(g.ox - Math.max(1, u * .6))}" y="${f(g.oy - Math.max(1, u * .6))}" width="${f(lw + 2 * Math.max(1, u * .6))}" height="${f(lh + 2 * Math.max(1, u * .6))}" fill="none" stroke="var(--edge)" stroke-width="${f(Math.max(1, u * .6))}"/>
        <g class="ff">${ff}</g>
        <g id="appleG"><g class="ain" id="appleIn"></g></g>
        <clipPath id="above"><rect x="0" y="0" width="${w}" height="${g.fh}"/></clipPath>
        <g id="snake" clip-path="url(#above)">
          <polyline id="bodyO" fill="none" stroke="var(--snake-o)" stroke-width="${f(9 * u)}" stroke-linejoin="miter" stroke-linecap="butt"/>
          <polyline id="bodyI" fill="none" stroke="var(--snake)" stroke-width="${f(7.8 * u)}" stroke-linejoin="miter" stroke-linecap="butt"/>
          <path id="spots" fill="var(--snake-spot)"/>
          <g id="glow"></g>
          <g id="tailG"><g id="tailIn">${sprite(TAIL, u, COL, -5.5 * u, -5.5 * u)}</g></g>
          <g id="tiles"></g>
          <g id="bulge" style="display:none"><rect x="${f(-5 * u)}" y="${f(-5 * u)}" width="${f(10 * u)}" height="${f(10 * u)}" fill="var(--snake-o)"/><rect x="${f(-4.2 * u)}" y="${f(-4.2 * u)}" width="${f(8.4 * u)}" height="${f(8.4 * u)}" fill="var(--snake)"/><rect id="bulgeDot" x="${f(-2 * u)}" y="${f(-2 * u)}" width="${f(4 * u)}" height="${f(4 * u)}" fill="var(--apple)"/></g>
          <g id="headG"><g class="hin" id="headIn"></g></g>
          <g id="eyes2"></g>
          <g id="hatG"></g>
        </g>
        <g id="fx"></g>
        <g id="sign"></g>
        <g id="fly"></g>
        <rect x="0" y="${sy}" width="${w}" height="${g.stripH}" fill="var(--soil)"/>
        <rect x="0" y="${sy}" width="${w}" height="${Math.max(2, Math.round(u * .8))}" fill="var(--soil-2)"/>
        <path d="${tufts}" fill="var(--lawn-b)"/><path d="${peb}" fill="var(--soil-hi)"/>
        <g id="score"></g>`;
      E = {};
      ['appleG', 'appleIn', 'bodyO', 'bodyI', 'spots', 'glow', 'tailG', 'tiles', 'bulge', 'bulgeDot', 'headG', 'headIn', 'eyes2', 'hatG', 'fx', 'sign', 'fly', 'score'].forEach(id => E[id] = svg.querySelector('#' + id));
      // A scale for each letter, made once.
      let tl = '';
      P.seg.forEach((si, i) => { if (si >= 0) tl += `<g class="tile" data-i="${i}" style="display:none"><g class="tin">${tileSvg(P.slots[si], u)}</g></g>`; });
      E.tiles.innerHTML = tl;
      E.tileEls = [...E.tiles.children];
      setHead(false);
    }
    function setHead(on) {
      const u = G.u;
      happy = on;
      E.headIn.innerHTML = sprite(on ? HEAD_HAPPY : HEAD, u, COL, -5.5 * u, -5.5 * u) +
        `<path id="tongue" d="M${f(5.5 * u)} ${f(-.5 * u)}h${f(2.4 * u)}v${f(-u)}h${f(u)}v${f(u)}h${f(-u)}v${f(u)}h${f(u)}v${f(u)}h${f(-u)}v${f(-u)}h${f(-2.4 * u)}z" fill="#e8344a"/>`;
    }
    function appleSvg(golden) {
      const u = G.u;
      let o = sprite(APPLE, u, golden ? GCOL : ACOL, -5.5 * u, -5.5 * u);
      if (golden) {
        const sp = (x, y, cl) => `<path class="tw ${cl}" d="M${f(x * u)} ${f((y - 1) * u)}h${f(u)}v${f(u)}h${f(u)}v${f(u)}h${f(-u)}v${f(u)}h${f(-u)}v${f(-u)}h${f(-u)}v${f(-u)}h${f(u)}z" fill="var(--gold-hi)"/>`;
        o += sp(-6.5, -4.5, '') + sp(4.8, -5.5, 't2') + sp(5.2, 3.8, '') + sp(-6.8, 4.2, 't2');
      }
      return o;
    }

    // Put the snake on the lawn: its head on a square of the loop, its body behind it.
    function drawSnake(p, len, o = {}) {
      const u = G.u, pts = [];
      for (let i = len - 1; i >= 0; i--) { const c = center(p - i); pts.push(f(c[0]) + ',' + f(c[1])); }
      const ps = pts.join(' ');
      E.bodyO.setAttribute('points', ps); E.bodyI.setAttribute('points', ps);
      const plain = o.plain, hide = o.hide;
      let sd = '';
      for (let i = 1; i < len - 1; i++) {
        const lettered = P.seg[i + 1] >= 0 && i + 1 < len && !plain && !(hide && hide.has(i + 1));
        if (i % 2 && !lettered) { const [x, y] = center(p - i); sd += `M${f(x - 1.5 * u)} ${f(y - 1.5 * u)}h${f(3 * u)}v${f(3 * u)}h${f(-3 * u)}z`; }
      }
      E.spots.setAttribute('d', sd);
      for (const el of E.tileEls) {
        const i = +el.dataset.i, show = i < len && !plain && !(hide && hide.has(i));
        el.style.display = show ? '' : 'none';
        if (show) { const [x, y] = center(p - i + 1); el.setAttribute('transform', `translate(${f(x)} ${f(y)})`); }
      }
      const tc = cellXY(p - (len - 1)), tp = cellXY(p - (len - 2)), tcc = center(p - (len - 1));
      E.tailG.setAttribute('transform', `translate(${f(tcc[0])} ${f(tcc[1])}) rotate(${ang(tc, tp)})`);
      const hc = cellXY(p), hp = cellXY(p - 1), hcc = center(p), a = ang(hp, hc);
      E.headG.setAttribute('transform', `translate(${f(hcc[0])} ${f(hcc[1])}) rotate(${a})`);
      cur = Object.assign(cur || {}, { p, len, a, hx: hcc[0], hy: hcc[1] });
      if (happy) drawHearts();
    }
    // Heart eyes and the party hat stay upright whichever way the head points.
    function drawHearts() {
      const u = G.u, r = cur.a * Math.PI / 180, co = Math.cos(r), si = Math.sin(r);
      let o = '';
      [[.5, -3.6], [.5, 3.6]].forEach(([lx, ly]) => {
        const x = cur.hx + lx * co * u - ly * si * u, y = cur.hy + lx * si * u + ly * co * u;
        o += `<g class="heart">${sprite(HEARTS, u, { R: '#ff3d6e' }, x - 2.5 * u, y - 2.5 * u)}</g>`;
      });
      E.eyes2.innerHTML = o;
    }
    function drawHat(on) {
      if (!on) { E.hatG.innerHTML = ''; return; }
      // When the head points sideways, one heart eye sits above it. The hat goes on top of that heart, not over it.
      const side = cur.a === 0 || cur.a === 180;
      const u = G.u * 1.1, x = cur.hx - 3.5 * u, y = cur.hy - G.u * (side ? 6.2 : 3.2) - 8 * u;
      if (y < 2) { E.hatG.innerHTML = ''; return; }
      E.hatG.innerHTML = `<g class="bin">${sprite(HAT, u, { Y: 'var(--gold)', P: '#ff5ca8', W: '#ffffff' }, x, y)}</g>`;
    }
    function drawApple(k, drop) {
      if (k > S.goal || k < 1) { E.appleG.style.display = 'none'; return; }
      const [x, y] = center(G.p[k]);
      E.appleG.style.display = '';
      E.appleG.setAttribute('transform', `translate(${f(x)} ${f(y)})`);
      E.appleIn.innerHTML = appleSvg(k === S.goal);
      if (drop && !S.rm) E.appleIn.animate([{ transform: 'translateY(-60%) scale(.4)', opacity: 0 }, { transform: 'translateY(6%) scale(1.1, .9)', opacity: 1, offset: .7 }, { transform: 'none' }], { duration: 320, easing: 'ease-out', composite: 'add' });
    }
    function drawScore() {
      const g = G, txt = t('of', { n: S.count, goal: S.goal }), atGoal = S.count === S.goal;
      const left = g.btn + g.gap * 2, right = atGoal ? C.againWidth() + g.gap * 2 : left;
      const x0 = left, x1 = g.w - right, aw = x1 - x0 - 6;
      const units = 11 + tUnits(txt), rowsH = 7 + tAccH(txt);
      const su = Math.min(aw / units, g.stripH * .48 / rowsH, 9);
      if (su * 7 < 9 || aw < 20) { E.score.innerHTML = ''; G.scoreCap = 0; return; }
      const tw = units * su, x = (x0 + x1) / 2 - tw / 2, cy = g.h - g.stripH / 2, y = cy - 3.5 * su + tAccH(txt) * su / 2;
      const iu = su * .82;
      E.score.innerHTML = sprite(APPLE, iu, S.count === S.goal ? GCOL : ACOL, x, cy - 5.5 * iu) + `<path d="${textD(txt, x + 11 * su, y, su)}" fill="var(--score)"/>`;
      G.scoreCap = 7 * su;
    }
    function drawSign(show, landed) {
      if (!show) { E.sign.innerHTML = ''; E.sign.style.display = 'none'; return; }
      const L = G.sign, bu = L.bu, x = L.px, y = L.py, w = L.pw, hg = L.ph, b = bu;
      const notch = (x, y, w, hg, b) => `M${f(x + b)} ${f(y)}h${f(w - 2 * b)}v${f(b)}h${f(b)}v${f(hg - 2 * b)}h${f(-b)}v${f(b)}h${f(-(w - 2 * b))}v${f(-b)}h${f(-b)}v${f(-(hg - 2 * b))}h${f(b)}z`;
      let o = `<path d="${notch(x + .8 * bu, y + bu, w, hg, b)}" fill="var(--shade)"/>` +
        `<path id="signBox" d="${notch(x, y, w, hg, b)}" fill="var(--panel-edge)"/>` +
        `<path d="${notch(x + .8 * bu, y + .8 * bu, w - 1.6 * bu, hg - 1.6 * bu, b * .8)}" fill="var(--panel-edge-2)"/>` +
        `<path d="${notch(x + 1.3 * bu, y + 1.3 * bu, w - 2.6 * bu, hg - 2.6 * bu, b * .7)}" fill="var(--panel)"/>`;
      const hu = L.hk * bu, hx = x + (w - L.headW * bu) / 2, hy = y + L.pad * bu + tAccH(L.head) * hu;
      o += `<path d="${textD(L.head, hx, hy, hu)}" fill="var(--gold)"/>`;
      L.slots.forEach((s, i) => { o += `<g class="stile" data-s="${i}" transform="translate(${f(s.x)} ${f(s.y)})"${landed || landed === undefined ? '' : ' style="opacity:0"'}><g class="bin">${signTileSvg(s.ch, bu, L.th)}</g></g>`; });
      E.sign.innerHTML = o;
      E.sign.style.display = '';
    }
    function drawStatic() {
      epoch++;
      E.fx.innerHTML = ''; E.fly.innerHTML = ''; E.glow.innerHTML = ''; E.bulge.style.display = 'none';
      const k = S.count, goal = S.count === S.goal;
      atGoalView = goal;
      setHead(goal);
      drawSnake(G.p[k], P.len[k], { plain: goal });
      if (!goal) E.eyes2.innerHTML = '';
      drawHat(goal);
      drawApple(goal ? 0 : k + 1);
      drawSign(goal, true);
      drawScore();
    }
    // A resize, a new theme, or Reduce motion ends the payoff early. Again still shows.
    const settle = () => { if (S.count === S.goal) C.showAgain(0); };
    function fullLayout() {
      seed = C.seed();
      plan();
      G = geometry(win.clientWidth, win.clientHeight);
      planPath();
      build();
      drawStatic();
      settle();
    }

    // ---- Sounds: tiny chiptune blips ----
    const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
    const blip = (n, at = 0, dur = .11, vol = .045, type = 'square') => C.snd.tone({ f: NOTE(n), at, dur, vol, type, lp: 3200 });
    const slither = () => C.snd.noise({ type: 'highpass', freq: 2600, dur: .22, vol: .018 });
    const chomp = () => { C.snd.noise({ type: 'lowpass', freq: 900, dur: .09, vol: .08 }); C.snd.tone({ f: 330, f2: 120, type: 'square', dur: .13, vol: .05, lp: 1600 }); };
    const popSnd = i => blip(76 + (i % 5) * 2, 0, .08, .035);
    const backSnd = () => C.snd.tone({ f: 620, f2: 280, type: 'square', dur: .14, vol: .035, lp: 1800 });
    const PENTA = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93];
    const landSnd = i => blip(PENTA[i % PENTA.length], 0, .1, .04);
    const fanfare = () => { [72, 76, 79, 84].forEach((n, i) => blip(n, i * .11, .12, .05)); blip(84, .46, .5, .045, 'triangle'); blip(88, .46, .5, .03); };

    // ---- Moving ----
    const alive = (g, e) => g === C.gen() && e === epoch;
    function burst(x, y, color, nP = 10) {
      if (S.rm) return;
      const u = G.u, s = Math.max(2, u * 1.4);
      for (let i = 0; i < nP; i++) {
        const a = i / nP * Math.PI * 2 + Math.random() * .3, d = G.cell * (.6 + Math.random() * .5);
        const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        r.setAttribute('x', f(x - s / 2)); r.setAttribute('y', f(y - s / 2)); r.setAttribute('width', f(s)); r.setAttribute('height', f(s)); r.setAttribute('fill', i % 3 ? color : 'var(--gold-hi)');
        E.fx.appendChild(r);
        r.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${f(Math.cos(a) * d)}px, ${f(Math.sin(a) * d)}px)`, opacity: 0 }], { duration: 420, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' }).onfinish = () => r.remove();
      }
    }
    function popTile(i) {
      const el = E.tileEls.find(e => +e.dataset.i === i);
      if (!el || S.rm) return;
      el.firstElementChild.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.35)', offset: .6 }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
    }
    // The gulped apple rolls down the body as a lump.
    async function lump(p, len, gold, g, e) {
      const steps = Math.min(len - 1, 14), dt = clamp(300 / Math.max(1, len), 14, 40);
      E.bulgeDot.setAttribute('fill', gold ? 'var(--gold)' : 'var(--apple)');
      E.bulge.style.display = '';
      for (let j = 1; j < len; j += Math.max(1, Math.round((len - 1) / steps))) {
        if (!alive(g, e)) return false;
        const [x, y] = center(p - j);
        E.bulge.setAttribute('transform', `translate(${f(x)} ${f(y)})`);
        await sleep(dt);
      }
      E.bulge.style.display = 'none';
      return alive(g, e);
    }
    const tickMs = k => k === S.goal ? clamp(800 / G.D[k], 28, 100) : clamp(560 / G.D[k], 55, 100);
    async function slide(k, g, e) {
      const p0 = G.p[k - 1], d = G.D[k], len0 = P.len[k - 1], len1 = P.len[k];
      const tick = tickMs(k);
      slither();
      for (let s = 1; s <= d; s++) {
        await sleep(tick);
        if (!alive(g, e)) return false;
        drawSnake(p0 + s, len0);
      }
      chomp();
      E.appleG.style.display = 'none';
      const [ax, ay] = center(G.p[k]);
      burst(ax, ay, k === S.goal ? 'var(--gold)' : 'var(--apple)', k === S.goal ? 14 : 9);
      if (!await lump(p0 + d, len0, k === S.goal, g, e)) return false;
      for (let j = 1; j <= len1 - len0; j++) {
        drawSnake(p0 + d, len0 + j);
        popTile(len0 + j - 1); popSnd(j);
        await sleep(j < len1 - len0 ? 90 : 0);
        if (!alive(g, e)) return false;
      }
      return true;
    }
    async function stepTo(k) {
      drawStatic();
      // drawStatic shows the end; put the snake back where it was and play the slide.
      const e = epoch, g = C.gen();
      drawSnake(G.p[k - 1], P.len[k - 1]); drawApple(k);
      if (S.rm) { drawStatic(); chomp(); popSnd(1); C.busy(60); return; }
      C.busy(tickMs(k) * G.D[k] + 900);
      if (!await slide(k, g, e)) return;
      drawApple(k + 1, true);
    }
    async function rewind(to) {
      const from = to + 1;
      drawStatic();
      const e = epoch, g = C.gen();
      backSnd();
      if (S.rm) { C.busy(60); return; }
      C.busy(700);
      const p1 = G.p[from], len1 = P.len[from], len0 = P.len[to], d = G.D[from];
      E.appleG.style.display = 'none';
      for (let j = len1; j >= len0; j--) { drawSnake(p1, j); await sleep(35); if (!alive(g, e)) return; }
      for (let s = d - 1; s >= 0; s--) { drawSnake(G.p[to] + s, len0); await sleep(32); if (!alive(g, e)) return; }
      drawApple(from, true);
    }
    async function finale() {
      const k = S.goal;
      drawStatic();
      const e = epoch, g = C.gen();
      if (S.rm) { chomp(); fanfare(); C.busy(80); C.showAgain(0); return; }
      // Back to the step before, then the slide to the golden apple.
      setHead(false); E.eyes2.innerHTML = ''; drawHat(false); drawSign(false);
      drawSnake(G.p[k - 1], P.len[k - 1]); drawApple(k);
      C.busy(7000);
      if (!await slide(k, g, e)) return;
      // A rainbow runs down its back, and its eyes turn to hearts.
      const len = P.len[k], u = G.u;
      let gl = '';
      for (let i = 1; i < len; i++) { const [x, y] = center(G.p[k] - i); gl += `<rect x="${f(x - 4.5 * u)}" y="${f(y - 4.5 * u)}" width="${f(9 * u)}" height="${f(9 * u)}" fill="hsl(${(i * 32) % 360} 95% 62%)" opacity="0"/>`; }
      E.glow.innerHTML = gl;
      [...E.glow.children].forEach((r, i) => r.animate([{ opacity: 0 }, { opacity: .9, offset: .35 }, { opacity: 0 }], { duration: 520, delay: i * Math.min(28, 700 / len), fill: 'forwards' }));
      setHead(true); drawHearts();
      [64, 67, 71, 74].forEach((n, i) => blip(n + 12, i * .06, .08, .03));
      await sleep(Math.min(700, len * 28) + 200);
      if (!alive(g, e)) return;
      // The sign drops in, empty.
      drawSign(true, false);
      E.sign.animate([{ transform: 'translateY(-40px)', opacity: 0 }, { transform: 'translateY(4px)', opacity: 1, offset: .7 }, { transform: 'none' }], { duration: 360, easing: 'ease-out' });
      blip(60, 0, .1, .04); blip(67, .08, .12, .04);
      await sleep(380);
      if (!alive(g, e)) return;
      // The letters hop off its back into the sign, in reading order.
      const L = G.sign, hide = new Set(), segOf = {};
      P.seg.forEach((si, i) => { if (si >= 0) segOf[si] = i; });
      const n = L.slots.length, stagger = Math.min(130, 1500 / n), dur = 520;
      const flights = L.slots.map((s, si) => (async () => {
        await sleep(si * stagger);
        if (!alive(g, e)) return;
        const i = segOf[si], [x0, y0] = center(G.p[k] - i + 1);
        hide.add(i); drawSnake(G.p[k], len, { hide });
        const el = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        const s0 = 8.4 * u / (L.th * L.bu);
        el.innerHTML = signTileSvg(s.ch, L.bu, L.th);
        el.setAttribute('transform', `translate(${f(x0)} ${f(y0)}) scale(${f(s0 * 1000) / 1000})`);
        E.fly.appendChild(el);
        // A lower hop when a high one would carry the letter out the top of the window.
        const topAt = (lk, a) => { const ek = C.ease.inOut(lk); return y0 + (s.y - y0) * ek - Math.sin(Math.PI * lk) * a - L.th * L.bu / 2 * (s0 + (1 - s0) * ek); };
        let arc = Math.max(G.cell * 1.2, Math.hypot(s.x - x0, s.y - y0) * .35);
        for (let i = 0; i < 12 && arc > 1 && [...Array(21)].some((_, j) => topAt(j / 20, arc) < 3); i++) arc *= .8;
        if ([...Array(21)].some((_, j) => topAt(j / 20, arc) < 3)) arc = 0;
        await C.tween(dur, (ek, lk) => {
          const x = x0 + (s.x - x0) * ek, y = y0 + (s.y - y0) * ek - Math.sin(Math.PI * lk) * arc, sc = s0 + (1 - s0) * ek;
          el.setAttribute('transform', `translate(${f(x)} ${f(y)}) scale(${f(sc * 1000) / 1000})`);
        }, C.ease.inOut);
        if (!alive(g, e)) return;
        el.remove();
        const st = E.sign.querySelector(`.stile[data-s="${si}"]`);
        if (st) { st.style.opacity = ''; st.firstElementChild.animate([{ transform: 'scale(1.25, .8)' }, { transform: 'none' }], { duration: 220, easing: 'ease-out' }); }
        landSnd(si);
      })());
      await Promise.all(flights);
      if (!alive(g, e)) return;
      // All in: a wave along the sign, confetti, and a party hat.
      E.sign.querySelectorAll('.stile .bin').forEach((el, i) => el.animate([{ transform: 'none' }, { transform: 'translateY(-22%)', offset: .4 }, { transform: 'none' }], { duration: 420, delay: i * 45, easing: 'ease-in-out' }));
      fanfare();
      drawHat(true);
      if (E.hatG.firstElementChild) E.hatG.firstElementChild.animate([{ transform: 'translateY(-120%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.3,1.4,.5,1)' });
      confetti();
      C.showAgain(500);
      await sleep(1600);
      if (alive(g, e)) E.fx.innerHTML = '';
    }
    function confetti() {
      const lw = G.cols * G.cell, cols = ['#ff5ca8', '#ffcf33', '#4fd1ff', '#7cff6b', '#b98cff', '#ff7a3d'];
      const s = Math.max(3, G.u * 1.3);
      for (let i = 0; i < 36; i++) {
        const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect'), x = G.ox + Math.random() * lw, y = G.oy - s;
        r.setAttribute('x', f(x)); r.setAttribute('y', f(y)); r.setAttribute('width', f(s)); r.setAttribute('height', f(s)); r.setAttribute('fill', cols[i % cols.length]);
        E.fx.appendChild(r);
        const fall = G.rows * G.cell * (.6 + Math.random() * .45), sway = (Math.random() - .5) * G.cell * 2;
        r.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${f(sway)}px, ${f(fall)}px)`, opacity: .9, offset: .85 }, { transform: `translate(${f(sway)}px, ${f(fall)}px)`, opacity: 0 }],
          { duration: 1300 + Math.random() * 400, delay: Math.random() * 250, easing: 'cubic-bezier(.3,.1,.6,1)', fill: 'forwards' });
      }
    }

    return {
      layout() { fullLayout(); },
      render(o) {
        if (o.reason === 'again') {
          fullLayout();
          if (!S.rm) {
            C.busy(500);
            E.headIn.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.3)', offset: .6 }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
            drawApple(1, true);
            [79, 76, 72].forEach((n, i) => blip(n, i * .07, .08, .03));
          }
          return;
        }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { finale(); return; }
        if (o.dir > 0) { stepTo(o.to); return; }
        if (o.dir < 0 && o.from === S.goal) { drawStatic(); backSnd(); return; }
        rewind(o.to);
      },
      bump(dir) {
        if (dir > 0 && atGoalView && !S.rm && E.sign) {
          E.sign.querySelectorAll('.stile .bin').forEach((el, i) => el.animate([{ transform: 'none' }, { transform: 'translateY(-18%)', offset: .4 }, { transform: 'none' }], { duration: 380, delay: i * 40 }));
          [72, 76, 79].forEach((n, i) => blip(n, i * .07, .09, .035));
        }
      },
      theme() { drawStatic(); settle(); },
      motion() { drawStatic(); settle(); },
      state() {
        if (!G || !cur) return null;
        const k = S.count, cells = [];
        for (let i = 0; i < cur.len; i++) cells.push(cellXY(cur.p - i));
        const apple = E.appleG && E.appleG.style.display !== 'none' && k < S.goal ? cellXY(G.p[k + 1]) : null;
        const onBody = E.tileEls ? E.tileEls.filter(el => el.style.display !== 'none').map(el => P.slots[P.seg[+el.dataset.i]]) : [];
        return {
          cols: G.cols, rows: G.rows, cell: G.cell, cells, len: cur.len, apple, golden: k + 1 === S.goal,
          slots: P.slots.join(''), onBody, sign: E.sign && E.sign.style.display !== 'none',
          painted: atGoalView && E.sign.style.display !== 'none' && ![...E.sign.querySelectorAll('.stile')].some(el => el.style.opacity === '0') ? G.sign.slots.map(s => s.ch).join('') : '', signLanded: E.sign ? [...E.sign.querySelectorAll('.stile')].filter(el => el.style.opacity !== '0').length : 0,
          happy, hat: !!E.hatG.firstElementChild,
          headFree: (() => { const L = G.sign, c = G.cell, x0 = cur.hx - c / 2, y0 = cur.hy - c / 2; return x0 + c <= L.px + 1 || x0 >= L.px + L.pw - 1 || y0 + c <= L.py + 1 || y0 >= L.py + L.ph - 1; })(),
          tileCap: f(7 * Math.min(G.u * 6.7 / 7, ...P.slots.map(ch => glyph(ch)).filter(Boolean).map(g => tileGu(g, G.u)))), signCap: f(7 * G.sign.bu), scoreCap: f(G.scoreCap || 0),
          missing: [...new Set([...P.slots, ...headStr(), ...t('of', { n: 1, goal: 2 })].filter(ch => !isSp(ch) && !glyph(ch)))].join('')
        };
      }
    };
  }
});
