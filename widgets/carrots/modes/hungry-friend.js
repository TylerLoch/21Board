/*
 * Hungry friend.
 * A fuzzy friend sits behind a garden bed with one carrot for each step. Each tap, the next carrot pops out of the
 * ground, the friend nibbles it in three bites, and tosses the leafy top over its shoulder onto a pile.
 * You are what you eat: each carrot tints its fur one step closer to carrot orange.
 * At the goal it is all orange. Big burp: it puffs up, burps, its fur stands on end, and the pile blows away.
 * Polite: it covers its mouth for a tiny hiccup. Either way a carrot sprout pops out of its head.
 * More carrots: the sprout plants itself, and a new row of carrots comes up.
 */
Carrots.mode({
  key: 'hungry-friend',
  again: 'hungryFriend.again',
  css: `
    /* ---- Hungry friend ---- */
    :root {
      --sky-1: #dff0ff; --sky-2: #fff6e4; --grass: #8fca5f; --grass-2: #6fae45; --soil: #8d5c37; --soil-2: #74482a; --soil-3: #5c381f;
      --speck: rgba(60, 32, 14, .35); --hole: #4a2b16; --carrot: #ff8a1f; --carrot-2: #d9650b; --carrot-3: #ffc28a;
      --leaf: #43a64c; --leaf-2: #2b7d35; --count: #fff4e0; --say-bg: #ffffff; --say-fg: #261f38; --say-edge: #261f38;
      --puff: #fff6e8; --puff-2: #f4b26a; --star: #ffffff;
    }
    :root[data-dark="1"] {
      --sky-1: #172036; --sky-2: #2a2436; --grass: #3e7838; --grass-2: #2d5c29; --soil: #533523; --soil-2: #432a1b; --soil-3: #321e12;
      --speck: rgba(0, 0, 0, .35); --hole: #1d120a; --carrot: #fb8a2a; --carrot-2: #c85c0c; --carrot-3: #ffc28a;
      --leaf: #4fb158; --leaf-2: #2f7f38; --count: #f7e9d4; --say-bg: #fdfaf2; --say-fg: #221b31; --say-edge: #0c0912;
      --puff: #f2e8d8; --puff-2: #e59d52;
    }
    #win { background: linear-gradient(var(--sky-1), var(--sky-2)); }
    #art { position: absolute; inset: 0; width: 100%; height: 100%; display: block; overflow: hidden; }
    .star { display: none; }
    [data-dark="1"] .star { display: inline; }
    #row { position: absolute; left: 0; right: 0; bottom: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; z-index: 5; }
    #count {
      box-sizing: border-box; height: 100%; display: flex; align-items: center; justify-content: center; white-space: nowrap; overflow: hidden;
      font-weight: 800; color: var(--count); font-variant-numeric: tabular-nums; letter-spacing: -.01em; text-shadow: 0 1px 0 rgba(0, 0, 0, .25);
    }
    #count[hidden], #say[hidden] { display: none; }
    #say {
      position: absolute; z-index: 6; box-sizing: border-box; display: flex; align-items: center; justify-content: center; overflow: hidden;
      color: var(--say-fg); font-weight: 850; line-height: 1.18; text-align: center; white-space: pre; pointer-events: none; letter-spacing: -.01em;
    }
    .car.next { animation: wig 1.8s ease-in-out infinite; }
    @keyframes wig { 0%, 58%, 100% { transform: rotate(0); } 68% { transform: rotate(-7deg); } 78% { transform: rotate(6deg); } 88% { transform: rotate(-3deg); } }
    .bob { animation: breathe 3.2s ease-in-out infinite alternate; }
    @keyframes breathe { from { transform: scale(1, 1); } to { transform: scale(1.016, .984); } }
    .blink { transform-box: fill-box; transform-origin: center; animation: blink 5.2s infinite; }
    @keyframes blink { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(.08); } }
    .float { animation: float 2.8s ease-in-out infinite alternate; }
    @keyframes float { from { transform: translateY(0); } to { transform: translateY(-4px); } }
    body.rm .car.next, body.rm .bob, body.rm .blink, body.rm .float { animation: none; }
  `,
  html: `
    <svg id="art" aria-hidden="true"></svg>
    <div id="say" hidden></div>
    <div id="row"><div id="count"></div></div>
  `,
  start(C) {
    'use strict';
    const { S, t, clamp, sleep } = C;
    const NS = 'http://www.w3.org/2000/svg';
    const $ = id => document.getElementById(id);
    const win = $('win'), art = $('art'), row = $('row'), countEl = $('count'), say = $('say');
    const n1 = v => Math.round(v * 10) / 10;
    const lerp = (a, b, k) => a + (b - a) * k;

    // The friend is drawn in its own units: feet on the ground at (0, 0), a body of radius 100 centered at (0, BY).
    const BY = -115;
    const KMAX = 1.15, KDONE = 1.08;   // how round it gets before the goal, and after
    const HF = 3.0, WF = 2.86;         // its tallest (with the sprout) and widest, in body radii
    const FUR = { blue: 214, purple: 268, green: 148 };
    const HX = -2, HY = BY + 44, HR = -8; // where it holds a carrot, bitten end at its mouth

    let G = {}, E = {}, ending = 'burp', fur = 'blue', cur = { p: 0, k: 1 }, rumbleT = 0, shownGoal = false, naming = false;
    // An ending stops at a new count, and at a redraw, such as a new size.
    let turn = 0; const now = () => C.gen() + '.' + turn;

    // ---- Words that size the speech bubble ----
    const mctx = document.createElement('canvas').getContext('2d');
    const em = str => { mctx.font = `850 100px ${getComputedStyle(document.body).fontFamily}`; return mctx.measureText(str).width / 100; };
    const known = new Map();
    // The words in one line, and in the narrowest two, three, and four.
    function splits(str) {
      if (known.has(str)) return known.get(str);
      const words = str.split(' ').map(x => [x, em(x)]), out = [{ lines: [str], w: em(str) }], gap = em('a a') - em('aa');
      for (let k = 2; k <= Math.min(4, words.length); k++) {
        let lo = Math.max(...words.map(x => x[1])), hi = out[0].w, best = null;
        const wrap = max => { const l = [[]]; let w = 0; for (const [x, xw] of words) { if (w && w + gap + xw > max) { l.push([]); w = 0; } l[l.length - 1].push(x); w += (w ? gap : 0) + xw; } return l; };
        for (let i = 0; i < 12; i++) { const mid = i ? (lo + hi) / 2 : lo, l = wrap(mid + .001); if (l.length <= k) { best = l; hi = mid; if (!i) break; } else lo = mid; }
        const lines = (best || wrap(hi)).map(l => l.join(' '));
        out.push({ lines, w: Math.max(...lines.map(em)) });
      }
      known.set(str, out);
      return out;
    }
    const PADX = .5, LH = 1.18;
    function fsFor(box, str) {
      const rw = box[2] - box[0], rh = box[3] - box[1];
      let best = { fs: 0, opt: null };
      if (rw <= 0 || rh <= 0) return best;
      for (const o of splits(str)) {
        const fs = Math.min((rw - 8) / (o.w * 1.05 + PADX * 2), (rh - 8) / (o.lines.length * LH + .6));
        if (fs > best.fs) best = { fs, opt: o };
      }
      return best;
    }
    const sayStr = () => (ending === 'burp' ? t('hungryFriend.excuse') : t('hungryFriend.pardon'));

    // ---- Layout: the garden bed along the bottom, the friend on the grass, room for its speech bubble ----
    function layout(w, hh) {
      turn++; known.clear();
      const cs = getComputedStyle(win), btn = parseFloat(cs.getPropertyValue('--btn')) || 40;
      const g = { w, h: hh, btn };
      g.rowH = Math.round(clamp(Math.min(hh * .12, w * .16), 18, 86));
      g.bedH = Math.round(clamp(Math.min(hh * .14, w * .13), 14, 110));
      g.gy = hh - g.rowH - g.bedH;
      g.grassH = Math.round(clamp(hh * .04, 4, 34));
      g.floor = g.gy - g.grassH * .3;
      g.pad = Math.round(clamp(Math.min(w, hh) * .03, 4, 18));
      const N = S.goal;
      g.cl = g.bedH * .76;
      // In a small window Back rises into the bed. Keep the carrots clear of it.
      const gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 10, backTop = hh - Math.max(2, (g.rowH - btn) / 2) - btn;
      const lo = backTop < g.gy + g.cl ? gap + btn + g.pad * .5 : g.pad;
      g.slot = Math.min((w - lo - g.pad) / N, g.bedH * 1.3);
      g.bx0 = clamp(w / 2 - g.slot * N / 2, lo, w - g.pad - g.slot * N);
      g.cw = Math.min(g.slot * .64, g.cl * .42);
      g.lh = Math.min(g.cl * .62, g.slot * 1.25, g.cw * 2.3);
      g.fsMin = clamp(Math.min(w, hh) * .055, 11, 26);
      g.fsMax = clamp(hh * .085, 14, 80);
      // A long reward takes more lines in the same bubble, so the friend stays big.
      const strs = [t('hungryFriend.excuse'), t('hungryFriend.pardon')], top0 = g.pad;
      if (em(C.reward()) < 8) strs.push(C.reward());
      const R0 = Math.min((g.floor - top0) / HF, (w - 2 * g.pad) / (WF + .9));
      const fit = box => ({ fs: Math.min(...strs.map(s => fsFor(box, s).fs)), box });
      let pick = null, fallback = null;
      for (const f of [1, .92, .84, .76, .68, .6, .52, .45, .38]) {
        const R = R0 * f, half = WF / 2 * R, fh = HF * R, cands = [];
        cands.push({ kind: 'top', cx: w / 2, ...fit([g.pad, top0, w - g.pad, g.floor - fh - g.pad * .5]) });
        for (const fx of [.5, .44, .38, .32, .26]) {
          const cx = Math.max(w * fx, g.pad + half);
          cands.push({ kind: 'side', cx, ...fit([cx + half + g.pad * .6, top0, w - g.pad, g.floor - 1.25 * R]) });
        }
        cands.forEach(c => { c.R = R; c.score = Math.min(c.fs, g.fsMax); });
        cands.sort((a, b) => (b.score - a.score) || (Math.abs(a.cx - w / 2) - Math.abs(b.cx - w / 2)));
        if (!fallback || cands[0].score > fallback.score) fallback = cands[0];
        if (cands[0].score >= g.fsMin) {
          // Words a little smaller are fine. Keep the friend near the middle, with room for the heap on its left.
          const ok = cands.filter(c => c.score >= Math.max(g.fsMin, cands[0].score * .82));
          pick = ok.sort((a, b) => Math.abs(a.cx - w / 2) - Math.abs(b.cx - w / 2))[0];
          break;
        }
      }
      pick = pick || fallback;
      Object.assign(g, { R: pick.R, cx: pick.cx, place: pick.kind, box: pick.box, fs: Math.min(pick.fs, g.fsMax) });
      // The pile of leafy tops: beside the friend, or under the bubble when the friend sits to one side.
      const half = WF / 2 * g.R;
      const left = [g.pad, g.floor - g.R * 1.5, g.cx - half - g.pad * .6 - 2, g.floor];
      let pr = left;
      if (g.place === 'side') {
        const rl = [g.box[0], g.box[3] + g.pad * .5, w - g.pad, g.floor];
        if (left[2] - left[0] < Math.min(rl[2] - rl[0], g.R)) pr = rl;
      }
      g.rtl = pr !== left;
      g.pile = packPile(pr, N, g);
      g.scatter = scatterSpots(N, g);
      G = g;
      win.style.setProperty('--btn-bottom', Math.max(2, (g.rowH - btn) / 2) + 'px');
      row.style.height = g.rowH + 'px';
      build();
      drawStatic();
      if (S.count === S.goal) C.showAgain(0);
    }
    // The tops land on their sides in a heap, bottom row first.
    function packPile(r, N, g) {
      const pw = r[2] - r[0], ph = r[3] - r[1];
      if (pw < 8 || ph < 8) return null;
      const rowsOf = cols => { const out = []; let left = N, c = cols; while (left > 0) { const k = Math.min(left, Math.max(1, c)); out.push(k); left -= k; c--; } return out; };
      const cap = Math.min(g.cw * 2, g.R * .34);
      let best = null;
      for (let cols = 1; cols <= N; cols++) {
        const rows = rowsOf(cols).length;
        const ts = Math.min(pw / (cols * .72 + .95), ph / (rows * .3 + .7), cap);
        // The biggest tops win; among equals, the flattest heap that is still a heap.
        if (!best || ts > best.ts + .01 || (Math.abs(ts - best.ts) <= .01 && Math.abs(cols - rows * 2) < Math.abs(best.cols - best.rows * 2))) best = { ts, cols, rows };
      }
      const ts = best.ts;
      if (ts < 8) return null;
      const plan = rowsOf(best.cols), rnd = C.rng(23 + N), spots = [];
      const cx = (r[0] + r[2]) / 2;
      for (let i = 0, rw = 0, c = 0; i < N; i++, c++) {
        if (c >= plan[rw]) { rw++; c = 0; }
        const inRow = plan[rw];
        const sx = cx + (c - (inRow - 1) / 2) * ts * .72, sy = g.floor - ts * .26 - rw * ts * .3;
        const rot = (i % 2 ? 1 : -1) * (62 + rnd() * 36), a = rot * Math.PI / 180;
        // Place the stub so the middle of the leaves lands on the spot.
        spots.push({ x: sx - Math.sin(a) * ts * .42, y: sy + Math.cos(a) * ts * .42, r: rot, s: ts / 50 });
      }
      return { ts, spots };
    }
    function scatterSpots(N, g) {
      const rnd = C.rng(91 + N), ts = Math.max(9, Math.min(g.pile ? g.pile.ts : g.cw * 2, g.R * .3)), out = [];
      for (let i = 0; i < N; i++) out.push({ x: g.pad + ts * .5 + rnd() * (g.w - 2 * g.pad - ts), y: g.floor - rnd() * g.grassH * .5, r: (rnd() < .5 ? -1 : 1) * (55 + rnd() * 50), s: ts * .85 / 50 });
      return out;
    }

    // ---- Pictures ----
    const LEAF = (L, W) => `M0,0 C${n1(W)},${n1(-L * .3)} ${n1(W * .7)},${n1(-L * .8)} 0,${n1(-L)} C${n1(-W * .7)},${n1(-L * .8)} ${n1(-W)},${n1(-L * .3)} 0,0Z`;
    function leaves() {
      return [-32, 32, 0].map(a => `<g transform="rotate(${a})"><path d="${LEAF(a ? 38 : 46, 10)}" fill="var(--leaf)" stroke="var(--leaf-2)" stroke-width="2.6" stroke-linejoin="round"/><path d="M0,-3 L0,${a ? -30 : -37}" stroke="var(--leaf-2)" stroke-width="2" stroke-linecap="round" opacity=".7"/></g>`).join('');
    }
    // A leafy top: what is left when the friend is done. Base at (0, 0), about 50 units across.
    const topSvg = () => leaves() + '<ellipse cx="0" cy="2" rx="13" ry="7" fill="var(--carrot)" stroke="var(--carrot-2)" stroke-width="2.6"/>';
    // A carrot lying on its side, tip (or bitten end) at (0, 0), leaves to the right. rem is how much is left.
    function carrotH(rem, paws) {
      const FULL = 110, Lo = FULL * rem, db = FULL - Lo, hw = d => 2.5 + 13 * d / FULL;
      let o = `<g transform="translate(${n1(Lo + 2)} 0) rotate(90)">${topSvg()}</g>`;
      if (rem > .01) {
        const a = hw(db), b = hw(FULL);
        const d = rem > .995 ? `M0,0 L${n1(Lo)},${n1(-b)} Q${n1(Lo + 9)},0 ${n1(Lo)},${n1(b)} Z`
          : `M0,${n1(-a)} L${n1(Lo)},${n1(-b)} Q${n1(Lo + 9)},0 ${n1(Lo)},${n1(b)} L0,${n1(a)} Q${n1(a * .9)},${n1(a * .5)} 0,0 Q${n1(a * .9)},${n1(-a * .5)} 0,${n1(-a)} Z`;
        o += `<path d="${d}" fill="var(--carrot)" stroke="var(--carrot-2)" stroke-width="2.6" stroke-linejoin="round"/>`;
        [32, 58, 84].forEach(dd => { if (dd > db + 6) o += `<path d="M${n1(dd - db)},${n1(-hw(dd) * .9)} l3,${n1(hw(dd) * .7)}" stroke="var(--carrot-2)" stroke-width="2.4" stroke-linecap="round"/>`; });
        if (rem < .995) o += `<ellipse cx="${n1(a * .25)}" cy="0" rx="${n1(a * .22)}" ry="${n1(a * .55)}" fill="var(--carrot-3)" opacity=".8"/>`;
      }
      if (paws) {
        const xs = Lo > 40 ? [Lo * .3 + 6, Lo * .8] : [Lo + 8, Lo + 26];
        xs.forEach(x => { o += `<circle cx="${n1(x)}" cy="5" r="13.5" fill="var(--fur-l)" stroke="var(--fur-d)" stroke-width="3.6"/><path d="M${n1(x - 5)},12 v5 M${n1(x)},13 v5 M${n1(x + 5)},12 v5" stroke="var(--fur-d)" stroke-width="2.4" stroke-linecap="round"/>`; });
      }
      return o;
    }
    function bedCarrot(g) {
      const cw = g.cw, cl = g.cl, sw = n1(Math.max(1, cw * .07)), k = g.lh / 46;
      let o = `<g transform="translate(0 ${n1(-cw * .12)}) scale(${k.toFixed(3)})">${leaves()}</g>`;
      o += `<path d="M${n1(-cw / 2)},0 C${n1(-cw / 2)},${n1(-cw * .34)} ${n1(cw / 2)},${n1(-cw * .34)} ${n1(cw / 2)},0 L${n1(cw * .08)},${n1(cl)} Q0,${n1(cl + cw * .14)} ${n1(-cw * .08)},${n1(cl)} Z" fill="var(--carrot)" stroke="var(--carrot-2)" stroke-width="${sw}" stroke-linejoin="round"/>`;
      [.3, .52, .72].forEach((f, i) => { const y = cl * f, hw = cw / 2 * (1 - f * .85); o += `<path d="M${n1(i % 2 ? hw * .9 : -hw * .9)},${n1(y)} l${n1(i % 2 ? -hw * .7 : hw * .7)},${n1(cw * .06)}" stroke="var(--carrot-2)" stroke-width="${sw}" stroke-linecap="round"/>`; });
      return o;
    }
    function bedHole(g) {
      const cw = g.cw, cl = g.cl;
      return `<path d="M${n1(-cw / 2)},0 C${n1(-cw / 2)},${n1(-cw * .2)} ${n1(cw / 2)},${n1(-cw * .2)} ${n1(cw / 2)},0 L${n1(cw * .08)},${n1(cl)} Q0,${n1(cl + cw * .14)} ${n1(-cw * .08)},${n1(cl)} Z" fill="var(--hole)" opacity=".7"/>`;
    }
    const EYE = [-38, 38];
    function friendSvg() {
      const r = C.rng(5), P = (ang, rad) => `${n1(Math.cos(ang) * rad)},${n1(BY + Math.sin(ang) * rad)}`;
      let fr = '';
      for (let i = 0, n = 72; i < n; i++) {
        const a = i / n * Math.PI * 2 + (r() - .5) * .04, down = Math.max(0, Math.sin(a));
        const len = (13 + r() * 13) * (1 - .62 * down), wA = .085 + r() * .04, bend = (r() - .5) * .18;
        fr += `M${P(a - wA, 70)} Q${P(a - wA * .45 + bend * .5, 100 + len * .45)} ${P(a + bend, 100 + len)} Q${P(a + wA * .45 + bend * .5, 100 + len * .45)} ${P(a + wA, 70)}Z`;
      }
      let tex = '';
      for (let i = 0; i < 60; i++) {
        const a = r() * Math.PI * 2, rad = 18 + r() * 76, x = Math.cos(a) * rad, y = BY + Math.sin(a) * rad;
        if (Math.abs(x) < 74 && y > BY - 60 && y < BY + 66) continue;
        const ang = Math.atan2(y - BY, x) + (r() - .5) * .7, L = 8 + r() * 8;
        tex += `M${n1(x)},${n1(y)} q${n1(Math.cos(ang) * L * .5 - Math.sin(ang) * 3)},${n1(Math.sin(ang) * L * .5 + Math.cos(ang) * 3)} ${n1(Math.cos(ang) * L)},${n1(Math.sin(ang) * L)} `;
      }
      const eye = (x, i) => `<g class="eyeW"><g class="blink"><g class="open">
          <ellipse cx="${x}" cy="${BY - 22}" rx="27" ry="31" fill="#fff" stroke="var(--fur-d)" stroke-width="3.6"/>
          <g class="pupilG"><circle class="pupil" cx="${x}" cy="${BY - 19}" r="14.5" fill="#1d1a2b"/><circle cx="${x + 5}" cy="${BY - 26}" r="5" fill="#fff"/></g>
          <g clip-path="url(#ec${i})"><rect class="lid" x="${x - 31}" y="${BY - 56}" width="62" height="0" fill="var(--fur)"/><path class="lidEdge" stroke="var(--fur-d)" stroke-width="4.5" stroke-linecap="round" fill="none"/></g></g></g>
          <path class="happy" d="M${x - 18},${BY - 14} Q${x},${BY - 40} ${x + 18},${BY - 14}" stroke="#1d1a2b" stroke-width="7.5" fill="none" stroke-linecap="round" style="display:none"/></g>`;
      const arm = sx => `<ellipse cx="${sx * 100}" cy="${BY + 22}" rx="21" ry="16" transform="rotate(${sx * 28} ${sx * 100} ${BY + 22})" fill="var(--fur)" stroke="var(--fur-d)" stroke-width="4"/>`;
      return `<g id="lick"><path d="M-8,${BY - 88} C-22,${BY - 130} 18,${BY - 152} 27,${BY - 128} C32,${BY - 113} 14,${BY - 108} 12,${BY - 121}" fill="none" stroke="var(--fur-d)" stroke-width="20" stroke-linecap="round"/>
          <path d="M-8,${BY - 88} C-22,${BY - 130} 18,${BY - 152} 27,${BY - 128} C32,${BY - 113} 14,${BY - 108} 12,${BY - 121}" fill="none" stroke="var(--fur)" stroke-width="12" stroke-linecap="round"/></g>
        <g id="sproutG" style="display:none"><g id="sproutIn"><g transform="translate(0 ${BY - 88}) scale(1.62)">${leaves()}</g></g></g>
        <g id="fringe"><path d="${fr}" fill="var(--fur)" stroke="var(--fur-d)" stroke-width="5" stroke-linejoin="round"/></g>
        <circle cx="0" cy="${BY}" r="100" fill="var(--fur)"/>
        <g clip-path="url(#bodyClip)">
          <ellipse cx="24" cy="${BY + 66}" rx="100" ry="58" fill="var(--fur-d)" opacity=".32"/>
          <ellipse cx="-36" cy="${BY - 52}" rx="44" ry="28" fill="var(--fur-l)" opacity=".55"/>
          <path d="${tex}" stroke="var(--fur-d)" stroke-width="3.4" fill="none" stroke-linecap="round" opacity=".5"/>
          <ellipse cx="0" cy="${BY + 82}" rx="48" ry="22" fill="var(--fur-l)" opacity=".42"/>
        </g>
        <g id="feet" fill="var(--fur-d)"><ellipse cx="-40" cy="-12" rx="30" ry="12"/><ellipse cx="40" cy="-12" rx="30" ry="12"/>
          <path d="M-52,-6 v-6 M-40,-4 v-7 M-28,-6 v-6 M28,-6 v-6 M40,-4 v-7 M52,-6 v-6" stroke="var(--fur)" stroke-width="3" stroke-linecap="round" opacity=".6"/></g>
        <g id="cheeks" fill="#ff6f9f" opacity=".3"><ellipse class="ck" cx="-66" cy="${BY + 22}" rx="15" ry="9"/><ellipse class="ck" cx="66" cy="${BY + 22}" rx="15" ry="9"/></g>
        <g id="eyes">${eye(EYE[0], 0)}${eye(EYE[1], 1)}</g>
        <g id="mouth" transform="translate(0 ${BY + 42})"></g>
        <g id="held" transform="translate(${HX} ${HY}) rotate(${HR})" style="display:none"></g>
        <g id="armL">${arm(-1)}</g><g id="armR">${arm(1)}</g>
        <g id="mpaw" style="display:none"><ellipse cx="8" cy="${BY + 44}" rx="25" ry="19" fill="var(--fur-l)" stroke="var(--fur-d)" stroke-width="4"/>
          <path d="M-2,${BY + 52} v7 M8,${BY + 54} v7 M18,${BY + 52} v7" stroke="var(--fur-d)" stroke-width="3" stroke-linecap="round"/></g>`;
    }
    const MD = '#3a1626', MI = '#6b2236', TG = '#ff8aa5';
    const MOUTH = {
      smile: `<path d="M-24,-4 Q0,18 24,-4" stroke="${MD}" stroke-width="6.5" fill="none" stroke-linecap="round"/>`,
      content: `<path d="M-30,-6 Q0,22 30,-6" stroke="${MD}" stroke-width="6.5" fill="none" stroke-linecap="round"/><path d="M-37,-10 q4,5 9,4 M37,-10 q-4,5 -9,4" stroke="${MD}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
      grin: `<path d="M-30,-8 Q0,-2 30,-8 Q26,26 0,27 Q-26,26 -30,-8Z" fill="${MI}" stroke="${MD}" stroke-width="4.5" stroke-linejoin="round"/><path d="M-23,-6 Q0,-2 23,-6 L21,1 Q0,4 -21,1Z" fill="#fff"/><ellipse cx="0" cy="17" rx="12" ry="6.5" fill="${TG}"/>`,
      open: `<ellipse cx="0" cy="4" rx="19" ry="16" fill="${MI}" stroke="${MD}" stroke-width="4.5"/><ellipse cx="0" cy="12" rx="10" ry="5" fill="${TG}"/>`,
      chomp: `<path d="M-20,2 Q-10,-7 0,2 Q10,-7 20,2" stroke="${MD}" stroke-width="6.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
      tiny: `<ellipse cx="0" cy="2" rx="7" ry="6" fill="${MI}" stroke="${MD}" stroke-width="3.5"/>`,
      O: `<ellipse cx="0" cy="10" rx="31" ry="35" fill="${MI}" stroke="${MD}" stroke-width="5"/><ellipse cx="0" cy="29" rx="16" ry="9" fill="${TG}"/>`
    };
    const MOODS = {
      hungry: { lid: 0, mouth: 'grin', cheek: .2, pupil: 1.12 },
      happy: { lid: .1, mouth: 'smile', cheek: .3 },
      full: { lid: .38, mouth: 'content', cheek: .5 },
      eat: { lid: .04, mouth: 'open', cheek: .32 },
      puff: { lid: 0, mouth: 'tiny', cheek: .85, cheekK: 1.55, pupil: .62 },
      burp: { lid: 0, mouth: 'O', cheek: .45, pupil: .62 },
      shy: { lid: .5, mouth: 'tiny', cheek: .9, cheekK: 1.2 },
      proud: { happy: true, mouth: 'grin', cheek: .85, cheekK: 1.15 }
    };
    const kAt = n => 1 + (KMAX - 1) * n / S.goal;
    const lookN = n => n >= S.goal && shownGoal ? { p: 1, k: KDONE } : { p: n / S.goal, k: kAt(n) };
    const moodAt = n => n === 0 ? 'hungry' : n / S.goal < .55 ? 'happy' : 'full';

    function build() {
      const g = G, w = g.w, hh = g.h, N = S.goal;
      art.setAttribute('viewBox', `0 0 ${w} ${hh}`);
      const r = C.rng(3);
      let stars = '';
      for (let i = 0; i < 14; i++) stars += `<circle class="star" cx="${n1(r() * w)}" cy="${n1(r() * g.gy * .55)}" r="${n1(.8 + r() * 1.4)}" fill="var(--star)" opacity="${(.3 + r() * .4).toFixed(2)}"/>`;
      let grass = `M0,${n1(g.gy)} L0,${n1(g.gy - g.grassH)}`;
      const bw = Math.max(8, g.grassH * 1.5);
      for (let x = 0; x < w; x += bw) grass += ` Q${n1(x + bw / 2)},${n1(g.gy - g.grassH * 1.5)} ${n1(Math.min(w, x + bw))},${n1(g.gy - g.grassH)}`;
      grass += ` L${w},${n1(g.gy)} Z`;
      let speck = '';
      const ns = Math.min(140, Math.round(w * (hh - g.gy) / 700));
      for (let i = 0; i < ns; i++) speck += `<ellipse cx="${n1(r() * w)}" cy="${n1(g.gy + 3 + r() * (hh - g.gy - 4))}" rx="${n1(.8 + r() * 2.2)}" ry="${n1(.6 + r() * 1.2)}"/>`;
      // slots[i] is where the carrot for step i grows. The bed empties from the pile's side, so the pile sits over holes.
      const slots = [];
      for (let i = 0; i < N; i++) slots.push(g.bx0 + g.slot * ((g.rtl ? N - 1 - i : i) + .5));
      g.slots = slots;
      const car = bedCarrot(g), hole = bedHole(g);
      let bed = '';
      slots.forEach((x, i) => { bed += `<g class="slot" transform="translate(${n1(x)} ${n1(g.gy)})"><g class="hole" style="display:none">${hole}</g><g class="ci"><g class="car">${car}</g></g></g>`; });
      let pile = '', scat = '';
      if (g.pile) g.pile.spots.forEach(p => { pile += `<g class="top" style="display:none" transform="translate(${n1(p.x)} ${n1(p.y)}) rotate(${n1(p.r)}) scale(${p.s.toFixed(4)})"><g class="ti">${topSvg()}</g></g>`; });
      g.scatter.forEach(p => { scat += `<g transform="translate(${n1(p.x)} ${n1(p.y)}) rotate(${n1(p.r)}) scale(${p.s.toFixed(4)})">${topSvg()}</g>`; });
      art.innerHTML = `<defs>
          <clipPath id="bodyClip"><circle cx="0" cy="${BY}" r="100"/></clipPath>
          ${EYE.map((x, i) => `<clipPath id="ec${i}"><ellipse cx="${x}" cy="${BY - 22}" rx="27" ry="31"/></clipPath>`).join('')}
          <linearGradient id="soilG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--soil)"/><stop offset="1" style="stop-color:var(--soil-3)"/></linearGradient>
        </defs>
        <g id="sky">${stars}</g>
        <path d="${grass}" fill="var(--grass)"/>
        <rect x="0" y="${n1(g.gy - g.grassH * .4)}" width="${w}" height="${n1(g.grassH * .4 + 1)}" fill="var(--grass-2)"/>
        <path id="bubble" fill="var(--say-bg)" stroke="var(--say-edge)" stroke-linejoin="round" style="display:none"/>
        <g id="think" style="display:none"></g><g id="trail" style="display:none"></g>
        <g id="scatter" style="display:none">${scat}</g>
        <g id="pile">${pile}</g>
        <g id="fxb"></g>
        <g id="friend"><g id="fa"><g class="bob">${friendSvg()}</g></g></g>
        <rect x="0" y="${n1(g.gy)}" width="${w}" height="${n1(hh - g.gy)}" fill="url(#soilG)"/>
        <rect x="0" y="${n1(g.gy)}" width="${w}" height="${n1(Math.max(1.5, g.grassH * .14))}" fill="var(--soil-3)" opacity=".6"/>
        <g fill="var(--speck)">${speck}</g>
        <rect x="0" y="${n1(hh - g.rowH)}" width="${w}" height="${g.rowH}" fill="#000" opacity=".1"/>
        <g id="bed">${bed}</g>
        <g id="fx"></g>`;
      const q = s => art.querySelector(s), qa = s => [...art.querySelectorAll(s)];
      E = { friend: q('#friend'), fa: q('#fa'), fringe: q('#fringe'), lick: q('#lick'), sproutG: q('#sproutG'), sproutIn: q('#sproutIn'),
        cheeks: q('#cheeks'), ck: qa('.ck'), mouth: q('#mouth'), held: q('#held'), armL: q('#armL'), armR: q('#armR'), mpaw: q('#mpaw'),
        eyeOpen: qa('.open'), eyeHappy: qa('.happy'), pupils: qa('.pupil'), pupilG: qa('.pupilG'),
        lids: qa('.lid').map((el, i) => ({ rect: el, edge: qa('.lidEdge')[i], x: EYE[i] })),
        bubble: q('#bubble'), think: q('#think'), trail: q('#trail'), scatter: q('#scatter'), pile: q('#pile'), tops: qa('#pile .top'), fx: q('#fx'), fxb: q('#fxb'),
        slots: qa('.slot').map(el => ({ el, hole: el.querySelector('.hole'), ci: el.querySelector('.ci'), car: el.querySelector('.car') })) };
    }

    // ---- The friend's look ----
    // The short way round to carrot orange: blue and purple pass through pink and red, green through yellow.
    function furColor(p) {
      const h0 = FUR[fur] || FUR.blue, d = ((28 - h0) % 360 + 540) % 360 - 180, hue = (h0 + d * p + 360) % 360;
      return { h: hue, s: 58 + 34 * p, l: 60 - 4 * p };
    }
    function setLook(p, k) {
      cur.p = p; cur.k = k;
      const c = furColor(p), f = E.friend, H = c.h.toFixed(1);
      f.style.setProperty('--fur', `hsl(${H} ${c.s.toFixed(1)}% ${c.l.toFixed(1)}%)`);
      f.style.setProperty('--fur-d', `hsl(${H} ${(c.s * .9).toFixed(1)}% ${(c.l - 18).toFixed(1)}%)`);
      f.style.setProperty('--fur-l', `hsl(${H} ${(c.s * .85).toFixed(1)}% ${Math.min(92, c.l + 18).toFixed(1)}%)`);
      f.setAttribute('transform', `translate(${n1(G.cx)} ${n1(G.floor)}) scale(${(G.R / 100 * k).toFixed(4)})`);
    }
    const sk = () => G.R / 100 * cur.k;
    function mood(m) {
      const d = MOODS[m];
      E.lids.forEach(l => {
        const hgt = (d.lid || 0) * 64, y = BY - 53 + hgt;
        l.rect.setAttribute('height', n1(hgt));
        l.edge.setAttribute('d', `M${l.x - 31},${n1(y)} H${l.x + 31}`);
        l.edge.style.display = hgt > 1 ? '' : 'none';
      });
      E.eyeOpen.forEach(e => { e.style.display = d.happy ? 'none' : ''; });
      E.eyeHappy.forEach(e => { e.style.display = d.happy ? '' : 'none'; });
      E.mouth.innerHTML = MOUTH[d.mouth];
      E.cheeks.setAttribute('opacity', d.cheek);
      const ck = d.cheekK || 1;
      E.ck.forEach(c => { c.setAttribute('rx', n1(15 * ck)); c.setAttribute('ry', n1(9 * ck)); });
      E.pupils.forEach(p => p.setAttribute('r', n1(14.5 * (d.pupil || 1))));
    }
    const mouthTo = m => { E.mouth.innerHTML = MOUTH[m]; };
    // Its eyes follow the next carrot in the bed, or the carrot in its paws.
    function look(target) {
      const s = sk();
      E.pupilG.forEach((pg, i) => {
        let dx = 0, dy = 0;
        if (target === 'held') { dx = i ? -3 : 7; dy = 8; }
        else if (target) {
          const ex = G.cx + EYE[i] * s, ey = G.floor + (BY - 22) * s, vx = target[0] - ex, vy = target[1] - ey, l = Math.hypot(vx, vy) || 1;
          dx = vx / l * 8; dy = vy / l * 7;
        }
        pg.setAttribute('transform', `translate(${n1(dx)} ${n1(dy)})`);
      });
    }
    const nextTarget = n => n < S.goal ? [G.slots[n], G.gy] : null;
    function hold(rem) {
      if (rem == null) { E.held.style.display = 'none'; E.armL.style.display = ''; E.armR.style.display = ''; return; }
      E.held.innerHTML = carrotH(rem, true);
      E.held.style.display = ''; E.armL.style.display = 'none'; E.armR.style.display = 'none';
    }

    // ---- Bubbles ----
    function bubblePath(x, y, w, hh, r, tl) {
      const A = (ex, ey) => `A${n1(r)},${n1(r)} 0 0 1 ${n1(ex)},${n1(ey)}`;
      let d = `M${n1(x + r)},${n1(y)} H${n1(x + w - r)} ${A(x + w, y + r)} V${n1(y + hh - r)} ${A(x + w - r, y + hh)}`;
      if (tl.edge === 'bottom') d += ` H${n1(tl.a + tl.b)} L${n1(tl.tip[0])},${n1(tl.tip[1])} L${n1(tl.a - tl.b)},${n1(y + hh)}`;
      d += ` H${n1(x + r)} ${A(x, y + hh - r)}`;
      if (tl.edge === 'left') d += ` V${n1(tl.a + tl.b)} L${n1(tl.tip[0])},${n1(tl.tip[1])} L${n1(x)},${n1(tl.a - tl.b)}`;
      return d + ` V${n1(y + r)} ${A(x + r, y)} Z`;
    }
    function bubble(on) {
      // The reward, once the friend has said sorry (naming). Too long for the bubble: the shell's banner has it.
      const b = G.box, str = naming ? sayStr() : C.reward(), f = fsFor(b, str), small = on && !naming && f.fs < 11;
      C.banner(small);
      E.bubble.style.display = on && !small ? '' : 'none';
      say.hidden = !on || small;
      if (say.hidden) return;
      const fs = Math.max(9, Math.min(f.fs, G.fsMax)), o = f.opt || { lines: [str], w: em(str) };
      const bw = Math.max(24, Math.min(b[2] - b[0], o.w * 1.05 * fs + PADX * 2 * fs + 8));
      const bh = Math.max(16, Math.min(b[3] - b[1], o.lines.length * LH * fs + .6 * fs + 8));
      let x, y, tl;
      if (G.place === 'top') {
        x = clamp(G.cx - bw / 2, b[0], b[2] - bw); y = b[3] - bh;
        const tx = clamp(G.cx + G.R * .3, x + bh * .45, x + bw - bh * .45), len = Math.min(G.pad * 1.4 + 8, G.R * .3);
        tl = { edge: 'bottom', a: tx, b: Math.min(bh * .2, bw * .1), tip: [tx - len * .5, y + bh + len] };
      } else {
        x = b[0]; y = clamp(G.floor - 2.5 * G.R - bh / 2, b[1], b[3] - bh);
        const ty = y + bh * .66, len = Math.min(G.pad * 1.4 + 8, G.R * .34);
        tl = { edge: 'left', a: ty, b: Math.min(bh * .16, bw * .12), tip: [x - len, ty + len * .55] };
      }
      E.bubble.setAttribute('d', bubblePath(x, y, bw, bh, Math.min(bh * .42, fs * .75), tl));
      E.bubble.setAttribute('stroke-width', n1(clamp(fs * .09, 2, 5)));
      Object.assign(say.style, { left: n1(x) + 'px', top: n1(y) + 'px', width: n1(bw) + 'px', height: n1(bh) + 'px', padding: `0 ${n1(PADX * fs * .8)}px` });
      say.textContent = o.lines.join('\n');
      C.fit(say, fs, 9);
    }
    // At the start, a thought: one carrot, please.
    function think(on) {
      E.think.style.display = on ? '' : 'none'; E.trail.style.display = on ? '' : 'none';
      if (!on) return;
      const b = G.box, rw = b[2] - b[0], rh = b[3] - b[1];
      const d = Math.max(18, Math.min(rw / 1.15, rh / .95, G.R * 1.05));
      let cx, cy, head;
      if (G.place === 'top') { cx = clamp(G.cx + G.R * .7, b[0] + d * .58, b[2] - d * .58); cy = b[3] - d * .48; head = [G.cx + G.R * .35, G.floor - 2.4 * G.R]; }
      else { cx = b[0] + d * .58; cy = clamp(G.floor - 2.5 * G.R, b[1] + d * .48, b[3] - d * .48); head = [G.cx + G.R * 1.1, G.floor - 2.1 * G.R]; }
      const bumps = [[0, 0, .34], [-.27, .06, .24], [.28, .07, .24], [-.15, -.18, .25], [.15, -.19, .26], [0, .15, .23]];
      const sw = Math.max(1.5, d * .035);
      let o = bumps.map(([x, y, r]) => `<circle cx="${n1(cx + x * d)}" cy="${n1(cy + y * d)}" r="${n1(r * d)}" fill="var(--say-bg)" stroke="var(--say-edge)" stroke-width="${n1(sw * 2)}"/>`).join('');
      o += bumps.map(([x, y, r]) => `<circle cx="${n1(cx + x * d)}" cy="${n1(cy + y * d)}" r="${n1(r * d)}" fill="var(--say-bg)"/>`).join('');
      const s = d * .64 / 154, a = -38 * Math.PI / 180;
      o += `<g transform="translate(${n1(cx - Math.cos(a) * 77 * s)} ${n1(cy - Math.sin(a) * 77 * s)}) rotate(-38) scale(${s.toFixed(4)})">${carrotH(1, false)}</g>`;
      E.think.innerHTML = `<g class="float">${o}</g>`;
      const near = [cx - (cx - head[0]) * .45, cy + d * .38];
      E.trail.innerHTML = `<g class="float">${[[.25, .085], [.62, .055]].map(([k, rr]) => `<circle cx="${n1(lerp(near[0], head[0], k))}" cy="${n1(lerp(near[1], head[1], k))}" r="${n1(Math.max(2, d * rr))}" fill="var(--say-bg)" stroke="var(--say-edge)" stroke-width="${n1(sw)}"/>`).join('')}</g>`;
    }

    // ---- Drawing a count at rest ----
    const live = new Set();
    function tw(dur, fn, e) { const p = C.tween(dur, fn, e); live.add(p); p.then(() => live.delete(p)); return p; }
    function clearFx() {
      live.forEach(p => p.cancel()); live.clear();
      if (E.fx) E.fx.innerHTML = '';
      if (E.fxb) E.fxb.innerHTML = '';
      art.getAnimations({ subtree: true }).forEach(a => { if (!(a instanceof CSSAnimation) && !(a instanceof CSSTransition)) a.cancel(); });
      say.getAnimations().forEach(a => { if (!(a instanceof CSSAnimation)) a.cancel(); });
    }
    function drawStatic(n = S.count) {
      clearFx();
      naming = false;
      const goal = S.goal, atGoal = n === goal;
      shownGoal = atGoal;
      E.slots.forEach((sl, i) => {
        const eaten = i < n;
        sl.ci.style.display = eaten ? 'none' : ''; sl.hole.style.display = eaten ? '' : 'none';
        sl.car.classList.toggle('next', i === n && !atGoal);
      });
      const blown = atGoal && ending === 'burp';
      E.tops.forEach((tp, i) => { tp.style.display = !blown && i < n ? '' : 'none'; });
      E.scatter.style.display = blown ? '' : 'none';
      const L = lookN(n);
      setLook(L.p, L.k);
      E.sproutG.style.display = atGoal ? '' : 'none'; E.lick.style.display = atGoal ? 'none' : '';
      E.mpaw.style.display = 'none';
      hold(null);
      mood(atGoal ? 'proud' : moodAt(n));
      look(nextTarget(n));
      syncRow();
      bubble(atGoal);
      think(n === 0);
      rumble(n);
    }
    function syncRow() {
      countEl.hidden = shownGoal && S.count === S.goal;
      countEl.style.maxWidth = Math.max(40, G.w - (G.btn + 14) * 2) + 'px';
      countEl.textContent = t('of', { n: S.count, goal: S.goal });
      if (!countEl.hidden) C.fit(countEl, G.rowH * .78, 9);
    }
    // One carrot left: its tummy rumbles now and then.
    function rumble(n) {
      clearInterval(rumbleT);
      if (n !== S.goal - 1 || S.rm) return;
      rumbleT = setInterval(() => {
        if (S.rm || S.count !== S.goal - 1 || C.isBusy()) return;
        E.fa.animate([{ transform: 'none' }, { transform: 'scale(1.035, .965)' }, { transform: 'scale(.985, 1.015)' }, { transform: 'scale(1.02, .98)' }, { transform: 'none' }], { duration: 520, easing: 'ease-in-out' });
      }, 3600);
    }

    // ---- Sounds: made here, quiet ----
    const snd = C.snd;
    const popSnd = () => { snd.tone({ f: 360, f2: 760, dur: .12, vol: .06 }); snd.noise({ type: 'lowpass', freq: 700, dur: .08, vol: .04 }); };
    const chompSnd = k => { snd.noise({ freq: 2100 + k * 350, q: 1.3, dur: .07, vol: .09 }); snd.tone({ f: 150, type: 'triangle', dur: .06, vol: .06 }); };
    const gulpSnd = () => snd.tone({ f: 420, f2: 150, dur: .2, vol: .08 });
    const tossSnd = () => snd.noise({ type: 'highpass', freq: 1800, freq2: 4200, dur: .14, vol: .025 });
    const landSnd = () => snd.tone({ f: 900, type: 'triangle', dur: .05, vol: .035 });
    const backSnd = () => snd.tone({ f: 300, f2: 620, dur: .16, vol: .06, type: 'triangle' });
    const rumbleSnd = () => snd.tone({ f: 72, f2: 55, type: 'sawtooth', dur: .62, vol: .07, lp: 240 });
    const hicSnd = () => { snd.tone({ f: 820, f2: 1500, dur: .08, vol: .07 }); snd.tone({ f: 1500, f2: 1100, dur: .06, vol: .04, at: .07 }); };
    const sproutSnd = () => { snd.tone({ f: 520, f2: 1250, dur: .13, vol: .07 }); snd.bell(1568, { at: .12, vol: .05, dur: 1.2 }); snd.bell(2093, { at: .24, vol: .04, dur: 1.2 }); };
    const plantSnd = () => { snd.noise({ type: 'lowpass', freq: 500, dur: .15, vol: .05 }); [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => snd.tone({ f, f2: f * 1.25, dur: .1, vol: .04, at: .2 + i * .08 })); };
    function burpSnd() {
      const c = snd.ac(); if (!c) return;
      const t0 = c.currentTime + .02, o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), lp = c.createBiquadFilter(), g = c.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(118, t0); o.frequency.exponentialRampToValueAtTime(70, t0 + .85);
      lfo.frequency.setValueAtTime(34, t0); lfo.frequency.linearRampToValueAtTime(17, t0 + .85); lg.gain.value = 22;
      lfo.connect(lg); lg.connect(o.frequency);
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(950, t0); lp.frequency.exponentialRampToValueAtTime(380, t0 + .85); lp.Q.value = 5;
      g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.2, t0 + .04); g.gain.setValueAtTime(.2, t0 + .5); g.gain.exponentialRampToValueAtTime(.0001, t0 + .95);
      o.connect(lp); lp.connect(g); g.connect(snd.out);
      o.start(t0); lfo.start(t0); o.stop(t0 + 1); lfo.stop(t0 + 1);
      snd.noise({ freq: 380, q: .9, dur: .7, vol: .05 });
    }

    // ---- Moving ----
    const tf = p => `translate(${n1(p.x)} ${n1(p.y)}) rotate(${n1(p.r)}) scale(${p.s.toFixed(4)})`;
    const tfc = p => `translate(${n1(p.x)}px, ${n1(p.y)}px) rotate(${n1(p.r)}deg) scale(${p.s.toFixed(4)})`;
    function arc(a, b, lift, k) {
      const mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - lift, u = 1 - k;
      return { x: u * u * a.x + 2 * u * k * mx + k * k * b.x, y: u * u * a.y + 2 * u * k * my + k * k * b.y };
    }
    // Flying pieces go in front of the friend, or behind it with back set.
    function fxAdd(html, back) { const g = document.createElementNS(NS, 'g'); g.innerHTML = html; (back ? E.fxb : E.fx).appendChild(g); return g; }
    // A piece that flies once and is gone.
    const fling = (el, keys, opt) => { el.animate(keys, opt).onfinish = () => el.remove(); };
    const heldPose = () => { const s = sk(); return { x: G.cx + HX * s, y: G.floor + HY * s, r: HR, s }; };
    const mouthPos = () => { const s = sk(); return { x: G.cx, y: G.floor + (BY + 50) * s }; };
    function crumbs() {
      const m = mouthPos(), s = sk(), rnd = C.rng(Math.floor(performance.now()));
      for (let i = 0; i < 4; i++) {
        const sz = Math.max(1.5, 5 * s), el = fxAdd(`<path d="M0,${n1(-sz)} L${n1(sz)},${n1(sz * .7)} L${n1(-sz)},${n1(sz * .7)}Z" fill="var(--carrot)" stroke="var(--carrot-2)" stroke-width="${n1(Math.max(.6, sz * .2))}"/>`);
        const dx = (rnd() - .3) * 60 * s, dy = 40 * s + rnd() * 50 * s;
        fling(el, [{ transform: `translate(${n1(m.x + 14 * s)}px, ${n1(m.y)}px) rotate(0deg)`, opacity: 1 },
          { transform: `translate(${n1(m.x + 14 * s + dx)}px, ${n1(m.y + dy)}px) rotate(${(rnd() - .5) * 400}deg)`, opacity: 0 }],
          { duration: 420 + rnd() * 200, easing: 'cubic-bezier(.3,0,.9,.6)', fill: 'forwards' });
      }
    }
    const squash = (a = .07) => E.fa.animate([{ transform: 'none' }, { transform: `scale(${1 + a}, ${1 - a})` }, { transform: `scale(${1 - a * .4}, ${1 + a * .4})` }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
    const popKeys = () => [{ transform: `translate(0px, ${n1(G.cl * .5)}px) scale(.3)` }, { transform: `translate(0px, ${n1(-G.cw * .3)}px) scale(1.1)`, offset: .6 }, { transform: 'none' }];

    // One step: the next carrot pops out of the bed, three bites, the top goes over its shoulder.
    async function eat(n) {
      const g = now(), i = n - 1, sl = E.slots[i];
      sl.ci.style.display = 'none'; sl.hole.style.display = ''; sl.car.classList.remove('next');
      if (n < S.goal) E.slots[n].car.classList.add('next');
      think(false); mood('eat'); look('held');
      popSnd();
      const a = { x: G.slots[i], y: G.gy + G.cl, r: -90, s: G.cl / 110 }, b = heldPose();
      const fly = fxAdd(carrotH(1, false));
      fly.setAttribute('transform', tf(a));
      await tw(300, e => { const q = arc(a, b, G.R * .5, e); fly.setAttribute('transform', tf({ x: q.x, y: q.y, r: lerp(-90, b.r + 360, e), s: lerp(a.s, b.s, e) })); }, C.ease.inOut);
      if (g !== now()) return false;
      fly.remove();
      hold(1);
      for (let k = 1; k <= 3; k++) {
        mouthTo('open');
        await sleep(60); if (g !== now()) return false;
        hold(1 - k / 3); mouthTo('chomp'); crumbs(); chompSnd(k);
        await sleep(k < 3 ? 105 : 70); if (g !== now()) return false;
      }
      const s0 = heldPose(); s0.r += 90;
      hold(null); mouthTo('chomp');
      // The top goes behind its head and over its shoulder, never across its face.
      const top = fxAdd(topSvg(), true), spot = G.pile ? G.pile.spots[i] : null;
      const to = spot || { x: G.cx - G.R * 2.2, y: -G.R, r: -200, s: s0.s };
      top.setAttribute('transform', tf(s0));
      gulpSnd(); tossSnd(); squash();
      const p0 = lookN(n - 1), p1 = { p: n / S.goal, k: kAt(n) };
      await tw(400, e => {
        setLook(lerp(p0.p, p1.p, e), lerp(p0.k, p1.k, e));
        const q = arc(s0, to, G.R * 3.4, e);
        top.setAttribute('transform', tf({ x: q.x, y: q.y, r: lerp(s0.r, to.r - 360, e), s: lerp(s0.s, to.s, e) }));
      }, C.ease.inOut);
      if (g !== now()) return false;
      top.remove();
      if (spot) {
        E.tops[i].style.display = '';
        E.tops[i].firstElementChild.animate([{ transform: 'scale(1.25, .7)' }, { transform: 'scale(.92, 1.08)', offset: .5 }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
        landSnd();
      }
      mood(n < S.goal ? moodAt(n) : 'full'); look(nextTarget(n));
      return true;
    }
    async function eatStep(n) { C.busy(1150); await eat(n); }

    // The goal: it is all carrot now.
    async function payoff() {
      const g = now(), burp = ending === 'burp';
      C.busy(burp ? 6300 : 5700);
      if (S.rm) { drawStatic(S.goal); if (burp) burpSnd(); else hicSnd(); sproutSnd(); C.showAgain(0); return; }
      if (!await eat(S.goal)) return;
      mood('full');
      await sleep(260); if (g !== now()) return;
      if (!await (burp ? bigBurp(g) : polite(g))) return;
      // A carrot sprout pops out of the top of its head.
      E.lick.style.display = 'none'; E.sproutG.style.display = '';
      const up = `translate(0px, ${BY - 88}px)`, down = `translate(0px, ${88 - BY}px)`;
      E.sproutIn.animate([{ transform: `${up} scale(0) ${down}` }, { transform: `${up} scale(1.35) ${down}`, offset: .55 }, { transform: `${up} scale(.9) ${down}`, offset: .8 }, { transform: 'none' }], { duration: 620, easing: 'ease-out' });
      sproutSnd(); mood('proud'); sparkles();
      await sleep(660); if (g !== now()) return;
      drawStatic(S.goal);
      naming = true; bubble(true); popBubble();
      await sleep(1600); if (g !== now()) return;
      naming = false; bubble(true); popBubble();
      C.showAgain(450);
    }
    function popBubble() {
      [E.bubble, say].forEach(el => {
        if (el === E.bubble) { el.style.transformBox = 'fill-box'; el.style.transformOrigin = G.place === 'top' ? '50% 100%' : '0% 70%'; }
        el.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: .65 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'ease-out' });
      });
    }
    async function bigBurp(g) {
      mood('puff'); rumbleSnd();
      E.fa.animate([0, -3, 3, -4, 4, -3, 3, -2, 0].map(x => ({ transform: `translate(${x}px, 0px)` })), { duration: 640 });
      await tw(640, e => setLook(1, lerp(KMAX, 1.21, e)), C.ease.inOut);
      if (g !== now()) return false;
      mood('burp'); burpSnd();
      const m = mouthPos(), s = sk(), rnd = C.rng(77);
      // The burp: a puff of carroty air, a ring, and the whole picture jumps.
      for (let i = 0; i < 9; i++) {
        const ang = -Math.PI * (.08 + .84 * i / 8) + (rnd() - .5) * .2, dist = G.R * (1 + rnd() * .7), r = G.R * (.16 + rnd() * .12);
        const el = fxAdd(`<circle cx="0" cy="0" r="${n1(r)}" fill="var(--puff)" stroke="var(--puff-2)" stroke-width="${n1(Math.max(1.2, r * .12))}"/>`);
        const ex = m.x + Math.cos(ang) * dist, ey = m.y + Math.sin(ang) * dist * .8;
        fling(el, [{ transform: `translate(${n1(m.x)}px, ${n1(m.y)}px) scale(.2)`, opacity: .95 },
          { transform: `translate(${n1(lerp(m.x, ex, .7))}px, ${n1(lerp(m.y, ey, .7))}px) scale(1)`, opacity: .92, offset: .35 },
          { transform: `translate(${n1(ex)}px, ${n1(ey - G.R * .5)}px) scale(1.3)`, opacity: 0 }], { duration: 1100 + rnd() * 300, easing: 'ease-out', fill: 'forwards' });
      }
      const ring = fxAdd(`<circle cx="0" cy="0" r="${n1(G.R * .25)}" fill="none" stroke="var(--puff-2)" stroke-width="${n1(Math.max(1.5, G.R * .05))}"/>`);
      fling(ring, [{ transform: `translate(${n1(m.x)}px, ${n1(m.y)}px) scale(1)`, opacity: .9 }, { transform: `translate(${n1(m.x)}px, ${n1(m.y)}px) scale(9)`, opacity: 0 }], { duration: 650, easing: 'ease-out', fill: 'forwards' });
      E.fa.animate([{ transform: 'none' }, { transform: 'translate(0px, -36px) scale(.95, 1.06)', offset: .35 }, { transform: 'scale(1.13, .87)', offset: .7 }, { transform: 'none' }], { duration: 760, easing: 'ease-out' });
      const fu = `translate(0px, ${BY}px)`, fd = `translate(0px, ${-BY}px)`;
      E.fringe.animate([{ transform: 'none' }, { transform: `${fu} scale(1.34) ${fd}`, offset: .12 }, { transform: `${fu} scale(1.27) ${fd}`, offset: .62 }, { transform: 'none' }], { duration: 1400, easing: 'ease-out' });
      const amp = clamp(Math.min(G.w, G.h) / 90, 2, 8);
      art.animate([{ transform: 'none' }, { transform: `translate(${-amp}px, ${amp * .6}px)` }, { transform: `translate(${amp}px, ${-amp * .6}px)` }, { transform: `translate(${-amp * .7}px, ${amp * .4}px)` }, { transform: `translate(${amp * .4}px, 0px)` }, { transform: 'none' }], { duration: 440 });
      // The pile of tops blows away and lands all over the grass.
      E.tops.forEach((tp, i) => {
        if (tp.style.display === 'none') return;
        tp.style.display = 'none';
        const P = G.pile.spots[i], Q = G.scatter[i], el = fxAdd(topSvg());
        const mid = { x: lerp(P.x, Q.x, .5) + (rnd() - .5) * G.R, y: Math.min(P.y, Q.y) - G.R * (1.1 + rnd() * 1.1), r: P.r + (rnd() - .5) * 500, s: (P.s + Q.s) / 2 };
        el.animate([{ transform: tfc(P) }, { transform: tfc(mid), offset: .45 }, { transform: tfc(Q) }], { duration: 1150 + rnd() * 350, delay: i * 18, easing: 'cubic-bezier(.25,.7,.45,1)', fill: 'both' });
      });
      tw(260, e => setLook(1, lerp(1.21, KDONE, e)), C.ease.out);
      await sleep(950); if (g !== now()) return false;
      mood('shy');
      await sleep(250); if (g !== now()) return false;
      return true;
    }
    async function polite(g) {
      mood('shy');
      E.armR.style.display = 'none'; E.mpaw.style.display = '';
      E.mpaw.animate([{ transform: 'translate(92px, -22px)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
      await sleep(440); if (g !== now()) return false;
      hicSnd();
      E.fa.animate([{ transform: 'none' }, { transform: 'translate(0px, -14px)' }, { transform: 'none' }], { duration: 280, easing: 'ease-out' });
      const fu = `translate(0px, ${BY}px)`, fd = `translate(0px, ${-BY}px)`;
      E.fringe.animate([{ transform: 'none' }, { transform: `${fu} scale(1.08) ${fd}` }, { transform: 'none' }], { duration: 300 });
      const s = sk(), r = Math.max(2.5, 9 * s), bub = fxAdd(`<circle cx="0" cy="0" r="${n1(r)}" fill="var(--puff)" stroke="var(--puff-2)" stroke-width="${n1(Math.max(1, r * .2))}"/>`);
      const bx = G.cx + 36 * s, by = G.floor + (BY + 30) * s;
      fling(bub, [{ transform: `translate(${n1(bx)}px, ${n1(by)}px) scale(.3)`, opacity: 1 }, { transform: `translate(${n1(bx + 10 * s)}px, ${n1(by - 70 * s)}px) scale(1)`, opacity: 1, offset: .8 },
        { transform: `translate(${n1(bx + 12 * s)}px, ${n1(by - 80 * s)}px) scale(1.7)`, opacity: 0 }], { duration: 900, easing: 'ease-out', fill: 'forwards' });
      tw(500, e => setLook(1, lerp(KMAX, KDONE, e)), C.ease.inOut);
      await sleep(760); if (g !== now()) return false;
      E.mpaw.animate([{ transform: 'none' }, { transform: 'translate(92px, -22px)' }], { duration: 220, fill: 'forwards' });
      await sleep(220); if (g !== now()) return false;
      E.mpaw.style.display = 'none'; E.armR.style.display = '';
      return true;
    }
    function sparkles() {
      const s = sk(), x = G.cx, y = G.floor + (BY - 150) * s, rnd = C.rng(5);
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i - 2.5) * .5, d = 60 * s + rnd() * 30 * s, r = Math.max(3, 9 * s);
        const el = fxAdd(`<path d="M0,${n1(-r)} Q${n1(r * .2)},${n1(-r * .2)} ${n1(r)},0 Q${n1(r * .2)},${n1(r * .2)} 0,${n1(r)} Q${n1(-r * .2)},${n1(r * .2)} ${n1(-r)},0 Q${n1(-r * .2)},${n1(-r * .2)} 0,${n1(-r)}Z" fill="#ffd54a"/>`);
        fling(el, [{ transform: `translate(${n1(x)}px, ${n1(y)}px) scale(0)`, opacity: 1 }, { transform: `translate(${n1(x + Math.cos(a) * d)}px, ${n1(y + Math.sin(a) * d)}px) scale(1.2)`, opacity: 1, offset: .6 },
          { transform: `translate(${n1(x + Math.cos(a) * d * 1.15)}px, ${n1(y + Math.sin(a) * d * 1.15)}px) scale(.4)`, opacity: 0 }], { duration: 700, delay: i * 30, easing: 'ease-out', fill: 'forwards' });
      }
    }
    // Back one step: the last carrot grows back.
    function unstep(from, to) {
      backSnd();
      if (S.rm) return;
      C.busy(480);
      E.slots[to].ci.animate(popKeys(), { duration: 380, easing: 'ease-out' });
      const a = from === S.goal ? { p: 1, k: KDONE } : lookN(from), b = lookN(to);
      tw(320, e => setLook(lerp(a.p, b.p, e), lerp(a.k, b.k, e)), C.ease.out);
    }
    // More carrots: the sprout plants itself, and a new row comes up.
    async function regrow() {
      const g = now(), s = sk(), from = { x: G.cx, y: G.floor + (BY - 88) * s, r: 0, s: s * 1.62 };
      if (S.rm) { drawStatic(0); plantSnd(); return; }
      C.busy(1800);
      drawStatic(0);
      think(false);
      E.slots.forEach(sl => { sl.ci.style.display = 'none'; sl.hole.style.display = ''; });
      setLook(1, KDONE);
      const sp = fxAdd(leaves()), to = { x: G.bx0 + G.slot * S.goal / 2, y: G.gy, r: 0, s: Math.max(.2, G.lh / 46) };
      sp.setAttribute('transform', tf(from));
      plantSnd();
      tw(760, e => setLook(lerp(1, 0, e), lerp(KDONE, 1, e)), C.ease.inOut);
      await tw(440, e => { const q = arc(from, to, G.R * .7, e); sp.setAttribute('transform', tf({ x: q.x, y: q.y, r: Math.sin(e * Math.PI) * 30, s: lerp(from.s, to.s, e) })); }, C.ease.inOut);
      if (g !== now()) return;
      await tw(150, e => sp.setAttribute('transform', tf({ x: to.x, y: to.y + G.cl * .3 * e, r: 0, s: to.s * (1 - e * .9) })));
      if (g !== now()) return;
      sp.remove();
      const mid = (S.goal - 1) / 2, step = Math.min(55, 560 / Math.max(1, mid + 1));
      E.slots.forEach((sl, i) => setTimeout(() => {
        if (g !== now()) return;
        sl.hole.style.display = 'none'; sl.ci.style.display = '';
        sl.ci.animate(popKeys(), { duration: 420, easing: 'ease-out' });
      }, Math.abs(i - mid) * step));
      await sleep(mid * step + 460); if (g !== now()) return;
      drawStatic(0);
    }

    return {
      round() { ending = C.opt('ending'); fur = C.opt('fur'); },
      layout,
      render(o) {
        if (o.reason === 'redraw') { layout(G.w, G.h); return; }
        if (o.reason === 'again') { regrow(); return; }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && S.rm && o.to < S.goal) { drawStatic(o.to); chompSnd(2); gulpSnd(); return; }
        if (o.dir > 0) {
          drawStatic(o.to - 1);
          if (o.to === S.goal) payoff(); else eatStep(o.to);
          return;
        }
        drawStatic(o.to);
        unstep(o.from, o.to);
      },
      bump(dir) {
        if (S.rm) return;
        if (dir > 0 && shownGoal) {
          E.fa.animate([{ transform: 'none' }, { transform: 'translate(0px, -22px) scale(.97, 1.04)' }, { transform: 'scale(1.06, .94)', offset: .75 }, { transform: 'none' }], { duration: 480, easing: 'ease-out' });
          hicSnd();
        } else if (dir < 0 && S.count === 0) {
          E.fa.animate([0, -4, 4, -3, 0].map(r => ({ transform: `rotate(${r}deg)` })), { duration: 420 });
        }
      },
      // Stop whatever is moving, then draw where the count is.
      motion() { C.redraw(); },
      state() {
        return { p: +cur.p.toFixed(3), k: +cur.k.toFixed(3), hue: Math.round(furColor(cur.p).h), sprout: E.sproutG.style.display !== 'none', bubble: say.hidden ? null : say.textContent,
          think: E.think.style.display !== 'none', pile: E.tops.filter(x => x.style.display !== 'none').length, pileOn: !!G.pile, scatter: E.scatter.style.display !== 'none',
          eaten: E.slots.filter(sl => sl.ci.style.display === 'none').length, ending, place: G.place, R: Math.round(G.R), fs: Math.round(G.fs) };
      }
    };
  }
});
