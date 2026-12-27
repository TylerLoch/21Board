/*
 * Decrypt.
 * A secret message waits on an old computer screen, written in a secret alphabet. Each tap cracks one more letter
 * and fills in the code key at the bottom, so the class can crack the matching symbols on their own. The next letter
 * to crack wears brackets, and its line fills as the class gets closer. A padlock with a face watches; one step
 * before the goal it starts to sweat. At the goal it pops open, a scan line sweeps the message, the screen floods
 * with color, and pixel fireworks go off.
 * Light mode is a pale calculator screen with dark letters. Dark mode glows green. Reduce motion swaps each letter
 * with no scramble, and the goal shows its colors with no fireworks.
 */
Carrots.mode({
  key: 'decrypt',
  again: 'decrypt.newCode',
  canvas: true,
  css: `
    /* ---- Decrypt ---- */
    :root {
      --mono: "DejaVu Sans Mono", "Noto Sans Mono", "Cousine", "Liberation Mono", Menlo, Consolas, "Cascadia Mono", "Courier New", monospace;
      --desk-1: #f7f4ed; --desk-2: #e6e0d2;
      --case-1: #f3eee3; --case-2: #d9d0bd; --case-edge: #c2b7a0; --case-hi: rgba(255, 255, 255, .75); --case-shadow: rgba(70, 55, 25, .24);
      --scr-1: #e7efd8; --scr-2: #c9d8b3; --scr-rim: rgba(40, 60, 30, .3);
      --ink: #132a16; --dim: #4c6e3c; --faint: rgba(19, 42, 22, .18); --hi: rgba(19, 42, 22, .1);
      --glow: none; --gfilter: none; --grid: rgba(19, 42, 22, .05); --grid-v: rgba(19, 42, 22, .035);
      --cnt-bg: #cfdcba; --cnt-ink: #132a16; --cnt-rim: rgba(40, 60, 30, .35);
      --drop: #3d8fd6; --face: #dfe8cf; --shine: rgba(255, 255, 255, .5);
    }
    :root[data-dark="1"] {
      --desk-1: #1b1c1e; --desk-2: #0e0f10;
      --case-1: #3a3d42; --case-2: #222428; --case-edge: #4b5057; --case-hi: rgba(255, 255, 255, .09); --case-shadow: rgba(0, 0, 0, .6);
      --scr-1: #0c2716; --scr-2: #020b05; --scr-rim: rgba(0, 0, 0, .65);
      --ink: #7dffa8; --dim: #36b36c; --faint: rgba(125, 255, 168, .22); --hi: rgba(125, 255, 168, .13);
      --glow: 0 0 .14em rgba(90, 255, 150, .6); --gfilter: drop-shadow(0 0 2px rgba(90, 255, 150, .55)); --grid: rgba(0, 0, 0, .34); --grid-v: transparent;
      --cnt-bg: #03100a; --cnt-ink: #7dffa8; --cnt-rim: rgba(0, 0, 0, .6);
      --drop: #8fd3ff; --face: #04130a; --shine: rgba(255, 255, 255, .06);
    }
    #win { background: linear-gradient(var(--desk-1), var(--desk-2)); }
    #mon {
      position: absolute; box-sizing: border-box; border: 1px solid var(--case-edge);
      background: linear-gradient(var(--case-1), var(--case-2));
      box-shadow: 0 4px 16px var(--case-shadow), inset 0 1px 0 var(--case-hi);
    }
    #screen {
      position: absolute; overflow: hidden; box-sizing: border-box;
      background:
        repeating-linear-gradient(0deg, var(--grid) 0 1px, transparent 1px 4px),
        repeating-linear-gradient(90deg, var(--grid-v) 0 1px, transparent 1px 4px),
        radial-gradient(55% 40% at 80% 8%, var(--shine), transparent 70%),
        radial-gradient(130% 110% at 50% 38%, var(--scr-1), var(--scr-2));
      box-shadow: inset 0 0 0 2px var(--scr-rim), inset 0 0 2.4em rgba(0, 0, 0, .22);
    }
    #head { position: absolute; display: flex; align-items: center; color: var(--ink); font-family: var(--mono); font-weight: 800; white-space: nowrap; }
    #head[hidden], #keyrow[hidden], #count[hidden] { display: none; }
    #lock { flex: none; overflow: visible; filter: var(--gfilter); }
    #title { flex: none; overflow: hidden; white-space: nowrap; text-shadow: var(--glow); }
    #cur { flex: none; background: var(--ink); box-shadow: var(--glow); animation: blink 1.2s steps(1) infinite; }
    @keyframes blink { 50% { opacity: 0; } }
    #lock .shk { transform-box: view-box; transform-origin: 29px 21px; transition: transform .35s cubic-bezier(.3, 1.6, .5, 1); }
    #lock.open .shk { transform: translate(0, -7px) rotate(28deg); }
    #lock .f-calm, #lock .f-worry, #lock .f-happy { display: none; }
    #lock.calm .f-calm, #lock.worry .f-worry, #lock.happy .f-happy { display: inline; }
    #lock .look { animation: look 5s ease-in-out infinite; }
    @keyframes look { 0%, 30% { transform: translateX(0); } 38%, 55% { transform: translateX(-2px); } 63%, 82% { transform: translateX(2px); } 90%, 100% { transform: translateX(0); } }
    #lock .sweat { transform-box: fill-box; transform-origin: 50% 0; animation: drip 2.4s ease-in infinite; }
    @keyframes drip { 0%, 40% { transform: translateY(0); opacity: 1; } 90% { transform: translateY(5px); opacity: 0; } 100% { opacity: 0; } }
  
    #msg { position: absolute; }
    .cell { position: absolute; transform-origin: 0 0; }
    .cell .gl { position: absolute; left: 8%; width: 84%; top: 11%; height: 70%; color: var(--dim); overflow: visible; filter: var(--gfilter); }
    .cell .ch {
      position: absolute; left: -10%; right: -10%; top: 8%; bottom: 2%; display: flex; align-items: center; justify-content: center;
      font-family: var(--mono); font-weight: 800; line-height: 1; color: var(--ink); text-shadow: var(--glow);
    }
    .cell .ul { position: absolute; left: 6%; right: 6%; bottom: 0; height: var(--ulh, 4px); border-radius: 99px; background: var(--faint); overflow: hidden; }
    .cell .ul b { display: block; height: 100%; width: calc(var(--f, 0) * 100%); background: var(--ink); border-radius: 99px; transition: width .4s cubic-bezier(.3, .7, .3, 1); }
    .cell:not(.tgt) .ul b { transition: none; }
    .cell:not(.on) .ch { visibility: hidden; }
    .cell.on .gl { visibility: hidden; }
    .cell.on .ul { background: var(--faint); }
    .cell.scr .ch { color: var(--dim); }
    .cell.p .ch { color: var(--dim); }
    .cell.new::before { content: ""; position: absolute; left: -8%; right: -8%; top: -6%; bottom: -10%; border-radius: 16%; background: var(--hi); }
    .cell .br {
      position: absolute; left: -12%; right: -12%; top: -9%; bottom: -14%; display: none; --bw: max(2px, calc(var(--ulh, 4px) * .9)); --bl: 26%;
      background:
        linear-gradient(var(--ink), var(--ink)) left top / var(--bl) var(--bw) no-repeat,
        linear-gradient(var(--ink), var(--ink)) left top / var(--bw) var(--bl) no-repeat,
        linear-gradient(var(--ink), var(--ink)) right top / var(--bl) var(--bw) no-repeat,
        linear-gradient(var(--ink), var(--ink)) right top / var(--bw) var(--bl) no-repeat,
        linear-gradient(var(--ink), var(--ink)) left bottom / var(--bl) var(--bw) no-repeat,
        linear-gradient(var(--ink), var(--ink)) left bottom / var(--bw) var(--bl) no-repeat,
        linear-gradient(var(--ink), var(--ink)) right bottom / var(--bl) var(--bw) no-repeat,
        linear-gradient(var(--ink), var(--ink)) right bottom / var(--bw) var(--bl) no-repeat;
      filter: var(--gfilter);
    }
    .cell.tgt .br { display: block; }
    .cell.rb .ch { color: var(--rb); text-shadow: none; animation: bob 3.2s ease-in-out infinite; animation-delay: var(--bd, 0s); }
    :root[data-dark="1"] .cell.rb .ch { text-shadow: 0 0 .12em var(--rb); }
    .cell.rb .ul { background: var(--rb); opacity: .5; }
    @keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4%); } }
    #scan { position: absolute; top: -3%; height: 106%; display: none; pointer-events: none; border-radius: 99px;
      background: linear-gradient(90deg, transparent, var(--ink) 45%, var(--ink) 55%, transparent); opacity: .55; filter: blur(1px); }
  
    #keyrow { position: absolute; box-sizing: border-box; border-top: 2px dashed var(--faint); }
    #keylbl { position: absolute; left: 0; overflow: hidden; white-space: nowrap; font-family: var(--mono); font-weight: 800; color: var(--dim); }
    .kc { position: absolute; border-radius: 12%; background: var(--hi); }
    .kc svg { position: absolute; left: 14%; top: 7%; width: 72%; height: 44%; color: var(--dim); overflow: visible; filter: var(--gfilter); }
    .kc .kl { position: absolute; left: -10%; right: -10%; bottom: 3%; height: 46%; display: flex; align-items: center; justify-content: center;
      font-family: var(--mono); font-weight: 800; line-height: 1; color: var(--ink); text-shadow: var(--glow); }
    .kc .ku { position: absolute; left: 26%; right: 26%; bottom: 16%; height: max(2px, 5%); border-radius: 9px; background: var(--faint); }
    .kc:not(.got) .kl { visibility: hidden; }
    .kc.got .ku { display: none; }
  
    #count {
      position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center; white-space: nowrap; overflow: hidden;
      font-family: var(--mono); font-weight: 800; font-variant-numeric: tabular-nums; color: var(--cnt-ink); text-shadow: var(--glow);
      background: var(--cnt-bg); border-radius: 10px; box-shadow: inset 0 0 0 1.5px var(--cnt-rim), inset 0 2px 6px rgba(0, 0, 0, .18);
    }
    #fx { position: absolute; left: 0; top: 0; pointer-events: none; }
    #stars { position: absolute; inset: 0; pointer-events: none; }
    .star { position: absolute; transform-box: fill-box; animation: twinkle 2.6s ease-in-out infinite; }
    @keyframes twinkle { 0%, 100% { opacity: .35; transform: scale(.7); } 50% { opacity: 1; transform: scale(1); } }
    body.rm #cur, body.rm #lock .look, body.rm #lock .sweat, body.rm .cell.rb .ch, body.rm .star { animation: none; }
    body.rm #lock .shk, body.rm .cell .ul b { transition: none; }
  `,
  html: `
    <svg id="sprite" width="0" height="0" aria-hidden="true" style="position:absolute"><defs></defs></svg>
    <div id="mon"></div>
    <div id="screen">
      <div id="head">
        <svg id="lock" class="calm" viewBox="0 0 40 48" aria-hidden="true">
          <path class="shk" d="M11,22 V14 a9,9 0 0 1 18,0 V22" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>
          <rect x="3" y="20" width="34" height="27" rx="7" fill="currentColor"/>
          <g class="f-calm"><g class="look"><circle cx="14" cy="31" r="2.8" fill="var(--face)"/><circle cx="26" cy="31" r="2.8" fill="var(--face)"/></g>
            <path d="M16,39 h8" stroke="var(--face)" stroke-width="2.4" stroke-linecap="round"/></g>
          <g class="f-worry"><circle cx="14" cy="30.5" r="3.4" fill="var(--face)"/><circle cx="26" cy="30.5" r="3.4" fill="var(--face)"/>
            <path d="M10,25 l6,2 M30,25 l-6,2" stroke="var(--face)" stroke-width="2" stroke-linecap="round"/>
            <path d="M14,40 q2,-2.4 4,0 t4,0 t4,0" fill="none" stroke="var(--face)" stroke-width="2.2" stroke-linecap="round"/>
            <path class="sweat" d="M38,17 q3.6,5.4 0,7.6 q-3.6,-2.2 0,-7.6Z" fill="var(--drop)"/></g>
          <g class="f-happy"><path d="M10.5,32 q3.5,-5 7,0 M22.5,32 q3.5,-5 7,0" fill="none" stroke="var(--face)" stroke-width="2.4" stroke-linecap="round"/>
            <path d="M13,36.5 q7,7 14,0 Z" fill="var(--face)"/></g>
        </svg>
        <span id="title"></span><span id="cur"></span>
      </div>
      <div id="msg"><div id="scan"></div></div>
      <div id="keyrow"><div id="keylbl"></div></div>
      <div id="stars"></div>
      <canvas id="fx" aria-hidden="true"></canvas>
    </div>
    <div id="count"></div>
  `,
  start(C) {
    'use strict';
    const { S, t, h, clamp, sleep } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), mon = $('mon'), scr = $('screen'), head = $('head'), lockEl = $('lock'), title = $('title'), cur = $('cur');
    const msgEl = $('msg'), scan = $('scan'), keyRow = $('keyrow'), keyLbl = $('keylbl'), starsEl = $('stars'), fx = $('fx'), countEl = $('count');

    // ---- The secret alphabet: 13 shapes, each plain, with a dot, or with a ring. 39 symbols. ----
    const SHAPES = [
      ['M80,20V80H20', 50, 50], ['M20,20V80H80V20', 50, 50], ['M20,20V80H80', 50, 50], ['M20,20H80V80H20', 50, 50],
      ['M20,20H80V80H20Z', 50, 50], ['M80,20H20V80H80', 50, 50], ['M20,20H80V80', 50, 50], ['M20,80V20H80V80', 50, 50],
      ['M80,20H20V80', 50, 50], ['M18,20L50,82L82,20', 50, 38], ['M82,18L18,50L82,82', 62, 50], ['M18,80L50,18L82,80', 50, 62],
      ['M18,18L82,50L18,82', 38, 50]
    ];
    const NG = SHAPES.length * 3;
    (() => {
      let out = '';
      for (let v = 0; v < 3; v++) SHAPES.forEach(([d, x, y], k) => {
        const mark = v === 1 ? `<circle cx="${x}" cy="${y}" r="9" fill="currentColor"/>` : v === 2 ? `<circle cx="${x}" cy="${y}" r="9.5" fill="none" stroke="currentColor" stroke-width="7"/>` : '';
        out += `<symbol id="g${v * SHAPES.length + k}" viewBox="0 0 100 100"><path d="${d}" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>${mark}</symbol>`;
      });
      $('sprite').querySelector('defs').innerHTML = out;
    })();
    const PAL = {
      light: ['#d62839', '#d9480f', '#a8650a', '#2b8a3e', '#1971c2', '#6741d9', '#c2255c'],
      dark: ['#ff6b81', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#b197fc', '#f783ac']
    };
    const pal = () => PAL[C.dark() ? 'dark' : 'light'];

    let code = null, cells = [], keyCards = [], G = {}, crackShown = false, tgtIdx = -1;
    const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const isLetter = c => /[\p{L}\p{N}]/u.test(c);
    
    function makeCode(sd) {
      const text = C.reward().replace(/\s+/g, ' ').trim().toLocaleUpperCase(S.lang);
      const r = C.rng(sd), glyphs = shuffle([...Array(NG).keys()], r), glyphOf = new Map(), uniq = [];
      const chars = [...text].map(c => {
        const letter = isLetter(c);
        if (letter && !glyphOf.has(c)) { glyphOf.set(c, glyphs[uniq.length % NG]); uniq.push({ c, g: glyphOf.get(c) }); }
        return { c, letter, space: c === ' ', g: letter ? glyphOf.get(c) : -1 };
      });
      const letters = chars.map((x, i) => x.letter ? i : -1).filter(i => i >= 0);
      return { seed: sd, text, chars, letters, uniq, order: shuffle(letters.slice(), r), L: letters.length };
    }
    // How many letters show at a count. Steps share the letters out evenly; the goal shows them all.
    const exact = c => c * code.L / S.goal;
    const rc = c => c >= S.goal ? code.L : Math.floor(exact(c) + 1e-9);
    const frac = c => c >= S.goal ? 0 : exact(c) - rc(c);

    function build() {
      msgEl.querySelectorAll('.cell').forEach(el => el.remove());
      cells = code.chars.map(x => {
        if (x.space) return null;
        const el = h('div', { class: 'cell' + (x.letter ? '' : ' p on') });
        el.innerHTML = (x.letter ? `<svg class="gl" viewBox="0 0 100 100" aria-hidden="true"><use href="#g${x.g}"/></svg><i class="ul"><b></b></i><i class="br"></i>` : '') + '<span class="ch"></span>';
        el.querySelector('.ch').textContent = x.c;
        msgEl.insertBefore(el, scan);
        return el;
      });
      keyRow.querySelectorAll('.kc').forEach(el => el.remove());
      keyCards = code.uniq.map(u => {
        const el = h('div', { class: 'kc' });
        el.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#g${u.g}"/></svg><span class="kl"></span><i class="ku"></i>`;
        el.querySelector('.kl').textContent = u.c;
        keyRow.appendChild(el);
        return el;
      });
      msgEl.setAttribute('aria-hidden', 'true');
    }

    // ---- Layout ----
    const mctx = document.createElement('canvas').getContext('2d');
    const monoW = (str, fs) => { mctx.font = `800 ${fs}px ${getComputedStyle(document.documentElement).getPropertyValue('--mono')}`; return mctx.measureText(str).width; };
    const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const place = (el, x, y, w, hh) => Object.assign(el.style, { left: x + 'px', top: y + 'px', width: Math.max(0, w) + 'px', height: Math.max(0, hh) + 'px' });
    function geo() {
      const w = win.clientWidth, hh = win.clientHeight, mn = Math.min(w, hh);
      const btn = parseFloat(getComputedStyle(win).getPropertyValue('--btn')) || 40;
      const m = Math.round(clamp(mn * .025, 3, 22)), b = Math.round(clamp(mn * .035, 5, 28));
      // On a full board the window's buttons stand above the board's own, so the chin is taller there.
      const cr = Math.max(...['--cr-l', '--cr-r'].map(k => parseFloat(getComputedStyle(win).getPropertyValue(k)) || 0));
      const chinH = Math.round(Math.max(btn + 8, clamp(hh * .1, 34, 96), cr ? cr + btn + 6 - m : 0)), low = Math.max(m + (chinH - btn) / 2, cr);
      const g = { w, h: hh, btn, m, b, chinH, low };
      g.mon = [m, m, w - 2 * m, hh - 2 * m];
      g.scr = [m + b, m + b, w - 2 * (m + b), hh - 2 * m - b - chinH];
      const [, , sw, sh] = g.scr;
      const p = Math.round(clamp(Math.min(sw, sh) * .05, 4, 26));
      g.p = p;
      g.hr = sh >= 90 ? Math.round(clamp(sh * .11, 16, 58)) : 0;
      g.head = [p, p, sw - 2 * p, g.hr];
      const top = g.hr ? p + g.hr + Math.round(p * .6) : p;
      const U = code.uniq.length;
      g.keyOn = false;
      if (C.opt('key') && !crackShown && sh >= 200 && U > 0) {
        const availW = sw - 2 * p, kpad = Math.round(clamp(sh * .02, 3, 12));
        let kr = clamp(sh * .19, 40, 124), gapC = Math.max(3, kr * .05);
        let kf = clamp(kr * .26, 10, 28), lblW = Math.ceil(monoW(t('decrypt.key'), kf) + kf * .9);
        let cardW = Math.min((kr - kpad * 2) / 1.5, (availW - lblW - gapC * U) / U);
        kf = clamp(cardW * .5, 10, 28); lblW = Math.ceil(monoW(t('decrypt.key'), kf) + kf * .9);
        cardW = Math.min((kr - kpad * 2) / 1.5, (availW - lblW - gapC * U) / U);
        if (cardW >= 16) {
          kr = Math.round(cardW * 1.5 + kpad * 2);
          Object.assign(g, { keyOn: true, key: [p, sh - p - kr, availW, kr], kf, lblW, cardW, gapC });
        }
      }
      const bottom = g.keyOn ? g.key[1] - Math.round(p * .6) : sh - p;
      g.area = [p, top, sw - 2 * p, Math.max(10, bottom - top)];
      return g;
    }
    // Lay the message out in rows of cells, wrapping between words, as big as the area allows.
    function wrap(words, c) {
      const lines = []; let line = [];
      words.forEach(w => {
        let wd = w;
        while (wd.length > c) { if (line.length) lines.push(line); lines.push(wd.slice(0, c)); line = []; wd = wd.slice(c); }
        if (!wd.length) return;
        if (!line.length) line = wd.slice();
        else if (line.length + 1 + wd.length <= c) line = line.concat([-1], wd);
        else { lines.push(line); line = wd.slice(); }
      });
      if (line.length) lines.push(line);
      return lines;
    }
    const GX = .16, GY = .3, AR = 1.3;
    function plan(W, H) {
      const words = []; let cw = [];
      code.chars.forEach((x, i) => { if (x.space) { if (cw.length) words.push(cw); cw = []; } else cw.push(i); });
      if (cw.length) words.push(cw);
      const longest = Math.max(1, ...words.map(w => w.length)), total = code.chars.length;
      // Words stay whole, unless that leaves the letters too small to read.
      let best = null, broken = null;
      for (let c = 1; c <= Math.max(1, total); c++) {
        const lines = wrap(words, c), n = lines.length;
        // A window with height to spare lets letters grow up to 30% wider than their cells' usual share.
        const cwW = W / (c + (c - 1) * GX), cwH = H / (n * AR + (n - 1) * GY), size = Math.min(cwW, cwH), k = clamp(cwH / cwW, 1, 1.3);
        const eff = size * k;
        if (c < longest) { if (!broken || eff > broken.eff + .01) broken = { lines, size, k, eff }; }
        else if (!best || eff > best.eff + .01) best = { lines, size, k, eff };
      }
      if (!best || (best.eff < 14 && broken && broken.eff > best.eff * 1.15)) best = broken;
      const s = Math.min(best.size, 260), k = best.k, gx = s * GX, rh = s * AR * k, gy = s * GY * k, n = best.lines.length;
      const widths = best.lines.map(l => l.length * s + (l.length - 1) * gx), bw = Math.max(...widths), bh = n * rh + (n - 1) * gy;
      const pos = {};
      best.lines.forEach((l, r) => { const x0 = (bw - widths[r]) / 2; l.forEach((ci, k) => { if (ci >= 0) pos[ci] = [x0 + k * (s + gx), r * (rh + gy)]; }); });
      const rows = best.lines.map((l, r) => [(bw - widths[r]) / 2, r * (rh + gy), widths[r], rh]);
      return { cw: s, rh, k, fs: s * .98 * k, bw, bh, pos, rows, x: (W - bw) / 2, y: (H - bh) / 2, lines: n };
    }

    function draw() {
      G = geo();
      const { m, b, w, h: hh, btn, chinH } = G;
      place(mon, ...G.mon);
      mon.style.borderRadius = Math.round(clamp(Math.min(w, hh) * .04, 6, 30)) + 'px';
      place(scr, ...G.scr);
      scr.style.borderRadius = Math.round(clamp(Math.min(w, hh) * .03, 4, 24)) + 'px';
      win.style.setProperty('--btn-gap', (m + b) + 'px');
      win.style.setProperty('--btn-bottom', (m + (chinH - btn) / 2) + 'px');
      // The count sits in the computer's chin, between the window's buttons.
      countEl.hidden = S.count >= S.goal;
      if (!countEl.hidden) {
        const ch = Math.round(clamp(chinH * .62, 18, 60)), avail = w - 2 * (m + b + btn + 10);
        countEl.textContent = t('of', { n: S.count, goal: S.goal });
        place(countEl, m + b + btn + 10, hh - G.low - btn / 2 - ch / 2, avail, ch);
        countEl.style.padding = '0 ' + Math.round(ch * .3) + 'px';
        C.fit(countEl, ch * .66, 9);
        countEl.style.width = 'auto';
        const tw = Math.min(avail, Math.ceil(countEl.getBoundingClientRect().width) + 2);
        countEl.style.width = tw + 'px'; countEl.style.left = (w - tw) / 2 + 'px';
      }
      drawHead();
      // The message
      const [ax, ay, aw, ah] = G.area, P = plan(aw, ah);
      G.cw = P.cw; G.rh = P.rh; G.fs = P.fs; G.k = P.k; G.lines = P.lines;
      G.msg = [ax + P.x, ay + P.y, P.bw, P.bh];
      G.rows = P.rows.map(([x, y, rw, rh]) => [G.msg[0] + x, G.msg[1] + y, rw, rh]);
      place(msgEl, ...G.msg);
      const ulh = Math.max(2, P.cw * .07);
      G.pos = {};
      let k = 0;
      cells.forEach((el, i) => {
        if (!el) return;
        const [x, y] = P.pos[i];
        place(el, x, y, P.cw, P.rh);
        el.style.setProperty('--ulh', ulh.toFixed(1) + 'px');
        el.querySelector('.ch').style.fontSize = P.fs.toFixed(1) + 'px';
        el.style.setProperty('--rb', pal()[k % pal().length]);
        el.style.setProperty('--bd', (-k * .21).toFixed(2) + 's');
        G.pos[i] = [G.msg[0] + x + P.cw / 2, G.msg[1] + y + P.rh * .45];
        k++;
      });
      scan.style.width = Math.max(4, P.cw * .22) + 'px';
      states();
      drawKey();
      drawStars();
      sizeFx();
    }
    function drawHead() {
      head.hidden = !G.hr;
      title.textContent = crackShown ? t('decrypt.cracked') : t('decrypt.title');
      lockEl.setAttribute('class', crackShown ? 'open happy' : S.count === S.goal - 1 && S.count > 0 ? 'worry' : 'calm');
      if (!G.hr) return;
      const [hx, hy, hw, hr] = G.head;
      place(head, hx, hy, hw, hr);
      const lh = hr * .9, lw = lh * 40 / 48, gap = hr * .26;
      lockEl.style.width = lw + 'px'; lockEl.style.height = lh + 'px'; lockEl.style.marginRight = gap + 'px';
      const curW = hr * .3, avail = hw - lw - gap - curW - gap * .6 - 2;
      title.style.width = Math.max(10, avail) + 'px'; title.style.height = hr + 'px'; title.style.lineHeight = hr + 'px';
      if (crackShown) title.innerHTML = [...t('decrypt.cracked')].map((c, i) => `<span style="color:${pal()[i % pal().length]}">${c === ' ' ? ' ' : esc(c)}</span>`).join('');
      const fs = C.fit(title, hr * .62, 9);
      title.style.width = 'auto';
      title.style.width = Math.min(Math.max(10, avail), Math.ceil(title.getBoundingClientRect().width) + 1) + 'px';
      cur.style.width = Math.max(4, fs * .5) + 'px'; cur.style.height = fs * .95 + 'px'; cur.style.marginLeft = gap * .5 + 'px';
    }
    // Each cell: a symbol, a cracked letter, the one cracking next, or the newest.
    function states() {
      const n = rc(S.count), shown = new Set(code.order.slice(0, n));
      const fresh = S.count > 0 && !crackShown ? new Set(code.order.slice(rc(S.count - 1), n)) : new Set();
      const f = frac(S.count);
      tgtIdx = !crackShown && f > 1e-6 && n < code.L ? code.order[n] : -1;
      cells.forEach((el, i) => {
        if (!el) return;
        const x = code.chars[i];
        el.classList.remove('scr');
        el.classList.toggle('rb', crackShown);
        if (!x.letter) return;
        const on = crackShown || shown.has(i);
        el.classList.toggle('on', on);
        el.classList.toggle('new', fresh.has(i));
        el.classList.toggle('tgt', i === tgtIdx);
        el.querySelector('use').setAttribute('href', '#g' + x.g);
        el.querySelector('.ch').textContent = x.c;
        el.querySelector('.ul b').style.setProperty('--f', i === tgtIdx ? f.toFixed(3) : 0);
      });
      G.shown = shown;
    }
    function keyGot() {
      const got = new Set();
      (G.shown || new Set()).forEach(i => got.add(code.chars[i].c));
      return got;
    }
    function drawKey() {
      keyRow.hidden = !G.keyOn;
      if (!G.keyOn) return;
      const [kx, ky, kw, kh] = G.key, U = code.uniq.length, cwk = G.cardW, gap = G.gapC;
      place(keyRow, kx, ky, kw, kh);
      keyLbl.textContent = t('decrypt.key');
      const total = U * cwk + (U - 1) * gap, l0 = Math.max(0, (kw - G.lblW - total) / 2), x0 = l0 + G.lblW, got = keyGot();
      place(keyLbl, l0, 0, G.lblW, kh); keyLbl.style.lineHeight = kh + 'px';
      C.fit(keyLbl, G.kf, 9);
      code.uniq.forEach((u, k) => {
        const el = keyCards[k];
        place(el, x0 + k * (cwk + gap), (kh - cwk * 1.5) / 2 + 1, cwk, cwk * 1.5);
        el.querySelector('.kl').style.fontSize = (cwk * .7).toFixed(1) + 'px';
        el.classList.toggle('got', got.has(u.c));
      });
    }
    // At the goal, pixel stars twinkle in the space beside each line and in the header.
    function drawStars() {
      starsEl.innerHTML = '';
      if (!crackShown) return;
      const [ax, ay, aw, ah] = G.area, sz = Math.round(clamp(G.fs * .34, 9, 40)), P = pal(), spots = [];
      G.rows.forEach(([x, y, rw, rh], r) => {
        const left = x - ax, right = ax + aw - (x + rw), dy = (r % 2 ? .18 : -.18) * rh;
        if (left >= sz * 1.8) spots.push([ax + left / 2, y + rh * .45 + dy]);
        if (right >= sz * 1.8) spots.push([x + rw + right / 2, y + rh * .45 - dy]);
      });
      const [mx, my, mw, mh] = G.msg;
      if (my - ay >= sz * 1.6) spots.push([mx + mw * .3, ay + (my - ay) / 2], [mx + mw * .7, ay + (my - ay) / 2]);
      if (ay + ah - (my + mh) >= sz * 1.6) spots.push([mx + mw * .45, my + mh + (ay + ah - my - mh) / 2]);
      if (G.hr) {
        const sr = scr.getBoundingClientRect(), endX = cur.getBoundingClientRect().right - sr.left, room = G.head[0] + G.head[2] - endX;
        if (room >= sz * 3) spots.push([endX + room * .55, G.head[1] + G.hr / 2]);
      }
      spots.slice(0, 8).forEach(([x, y], k) => {
        const el = C.s('svg', { class: 'star', viewBox: '0 0 5 5', width: sz, height: sz });
        el.innerHTML = `<path d="M2,0h1v2h2v1h-2v2h-1v-2h-2v-1h2z" fill="${P[(k * 3) % P.length]}"/>`;
        Object.assign(el.style, { left: (x - sz / 2) + 'px', top: (y - sz / 2) + 'px', animationDelay: (-k * .55).toFixed(2) + 's', shapeRendering: 'crispEdges' });
        starsEl.appendChild(el);
      });
    }
    function drawStatic() {
      stopFx();
      crackShown = S.count >= S.goal;
      draw();
    }

    // ---- Pixel fireworks and sparks, drawn on a canvas over the screen ----
    const FX = { parts: [], raf: 0, ctx: null, px: 4, t: 0 };
    function sizeFx() {
      const [, , sw, sh] = G.scr, d = C.dpr() || 1;
      fx.width = Math.round(sw * d); fx.height = Math.round(sh * d);
      fx.style.width = sw + 'px'; fx.style.height = sh + 'px';
      FX.ctx = fx.getContext('2d'); FX.ctx.setTransform(d, 0, 0, d, 0, 0);
      FX.px = Math.max(3, Math.round(Math.min(sw, sh) * .015));
    }
    function burst(x, y, n, k, colors) {
      if (S.rm) return;
      const r = C.rng(Math.round(x * 13 + y * 7 + n)), sp = Math.min(G.scr[2], G.scr[3]) * k;
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2 + r() * .3, v = (.4 + r() * .6) * sp;
        FX.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: colors[i % colors.length], life: 0, max: .55 + r() * .6 * Math.min(1.6, k * 2.4), px: k < .3 ? Math.max(2, FX.px * .7) : FX.px });
      }
      if (!FX.raf) { FX.t = performance.now(); FX.raf = requestAnimationFrame(fxTick); }
    }
    function fxTick(now) {
      const dt = Math.min(.05, (now - FX.t) / 1000), ctx = FX.ctx, [, , sw, sh] = G.scr;
      FX.t = now;
      ctx.clearRect(0, 0, sw, sh);
      FX.parts = FX.parts.filter(p => (p.life += dt) < p.max);
      FX.parts.forEach(p => {
        p.vx *= 1 - 1.8 * dt; p.vy = p.vy * (1 - 1.8 * dt) + sh * .5 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        ctx.globalAlpha = Math.max(0, 1 - Math.pow(p.life / p.max, 2));
        ctx.fillStyle = p.c;
        ctx.fillRect(Math.round(p.x / p.px) * p.px, Math.round(p.y / p.px) * p.px, p.px, p.px);
      });
      ctx.globalAlpha = 1;
      if (FX.parts.length) FX.raf = requestAnimationFrame(fxTick); else { FX.raf = 0; ctx.clearRect(0, 0, sw, sh); }
    }
    function stopFx() { cancelAnimationFrame(FX.raf); FX.raf = 0; FX.parts = []; if (FX.ctx) FX.ctx.clearRect(0, 0, fx.width, fx.height); }
    const inkColor = () => getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#132a16';

    // ---- Sounds: computer blips, a lock click, and an 8-bit fanfare ----
    const blip = (f, at = 0, d = .03, v = .022) => C.snd.tone({ f, type: 'square', dur: d, vol: v, at, lp: 3400 });
    function crackSnd(n = 1) {
      for (let i = 0; i < 5; i++) blip(900 + ((i * 337) % 800), i * .07);
      C.snd.tone({ f: 1318.5, type: 'triangle', dur: .16, vol: .07, at: .4 });
      C.snd.tone({ f: 1975.5, type: 'sine', dur: .22, vol: .04, at: .44 });
      if (n > 1) C.snd.tone({ f: 1568, type: 'triangle', dur: .14, vol: .05, at: .55 });
    }
    const rmCrackSnd = () => { C.snd.tone({ f: 1318.5, type: 'triangle', dur: .16, vol: .06 }); C.snd.tone({ f: 1975.5, type: 'sine', dur: .2, vol: .035, at: .04 }); };
    const closerSnd = () => { blip(700, 0, .04, .025); blip(1050, .08, .05, .025); };
    const backSnd = () => C.snd.tone({ f: 880, f2: 330, type: 'square', dur: .16, vol: .025, lp: 2400 });
    const clickSnd = () => { C.snd.noise({ freq: 3200, q: 1.2, dur: .04, vol: .06 }); C.snd.tone({ f: 520, f2: 260, type: 'triangle', dur: .08, vol: .06 }); };
    function fanfare() {
      [392, 523.25, 659.25, 783.99].forEach((f, i) => C.snd.tone({ f, type: 'square', dur: .11, vol: .032, at: i * .1, lp: 4200 }));
      C.snd.tone({ f: 659.25, type: 'square', dur: .12, vol: .032, at: .5, lp: 4200 });
      C.snd.tone({ f: 1046.5, type: 'square', dur: .55, vol: .038, at: .62, lp: 4200 });
      C.snd.tone({ f: 523.25, type: 'triangle', dur: .75, vol: .06, at: .62 });
    }
    const popSnd = at => { C.snd.noise({ freq: 2400, q: .8, dur: .26, vol: .05, at }); C.snd.tone({ f: 1500, f2: 380, type: 'square', dur: .12, vol: .016, at, lp: 3000 }); };
    const whirr = () => { for (let i = 0; i < 8; i++) blip(1800 - i * 150, i * .045, .03, .018); };

    // ---- Motion ----
    // One cell scrambles for half a second, then lands. Only that cell moves; the rest of the screen holds still.
    function scramble(i, toLetter, delay, dur) {
      const el = cells[i];
      if (!el || S.rm) return;
      const x = code.chars[i], use = el.querySelector('use'), chEl = el.querySelector('.ch');
      const g = C.gen(), r = C.rng(i * 977 + S.count * 31 + code.seed), pool = code.uniq.map(u => u.c);
      const frames = Math.max(4, Math.round(dur / 75));
      let k = 0;
      const tick = () => {
        if (g !== C.gen()) return;
        if (k >= frames) {
          el.classList.remove('scr');
          el.classList.toggle('on', toLetter);
          use.setAttribute('href', '#g' + x.g); chEl.textContent = x.c;
          if (toLetter) landed(i);
          return;
        }
        const glyphFrame = toLetter ? k < frames / 2 : k >= frames / 2;
        el.classList.add('scr');
        if (glyphFrame) { el.classList.remove('on'); use.setAttribute('href', '#g' + Math.floor(r() * NG)); }
        else { el.classList.add('on'); chEl.textContent = pool[Math.floor(r() * pool.length)] || x.c; }
        k++;
        setTimeout(tick, dur / frames);
      };
      if (delay) setTimeout(tick, delay); else tick();
    }
    function landed(i) {
      const el = cells[i];
      el.querySelector('.ch').animate([{ transform: 'scale(1.45)', opacity: .5 }, { transform: 'scale(1)', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,.9,.3,1.3)' });
      const p = G.pos[i];
      if (p) burst(p[0], p[1], 10, .16, [crackShown ? pal()[0] : inkColor()]);
    }
    function popIn(el, delay) {
      if (S.rm || !el) return;
      el.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.18)', opacity: 1, offset: .6 }, { transform: 'none' }], { duration: 420, delay, easing: 'ease-out', fill: 'backwards' });
    }
    function nudge(el, delay) {
      if (S.rm || !el) return;
      el.animate([{ transform: 'none' }, { transform: 'scale(1.16)' }, { transform: 'none' }], { duration: 380, delay, easing: 'ease-in-out' });
    }
    function flinch() {
      if (S.rm || head.hidden) return;
      lockEl.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-9deg)' }, { transform: 'rotate(7deg)' }, { transform: 'rotate(0)' }], { duration: 360, easing: 'ease-in-out' });
    }
    // The key's new letters pop in under their symbols. A letter the key already had gives its card a nudge, so the class sees the match.
    function keyNews(fresh, from) {
      if (!G.keyOn) return;
      const before = new Set(code.order.slice(0, rc(from)).map(i => code.chars[i].c));
      fresh.forEach((i, k) => {
        const c = code.chars[i].c, idx = code.uniq.findIndex(u => u.c === c);
        if (before.has(c)) nudge(keyCards[idx], 420 + k * 110); else popIn(keyCards[idx].querySelector('.kl'), 420 + k * 110);
        before.add(c);
      });
    }
    function stepAnim(from, to) {
      drawStatic();
      const a = rc(from), b = rc(to);
      if (to > from) {
        const fresh = code.order.slice(a, b);
        fresh.forEach((i, k) => scramble(i, true, k * 110, 440));
        keyNews(fresh, from);
        if (tgtIdx >= 0 && !S.rm) {
          const br = cells[tgtIdx].querySelector('.br');
          br.animate([{ transform: 'scale(1.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, delay: fresh.length ? 380 + fresh.length * 110 : 0, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
        }
        if (!fresh.length) closerSnd(); else if (S.rm) rmCrackSnd(); else crackSnd(fresh.length);
      } else {
        code.order.slice(b, a).forEach((i, k) => {
          if (!S.rm) { cells[i].classList.add('on'); scramble(i, false, k * 60, 300); }
        });
        backSnd();
      }
      flinch();
      C.busy(S.rm ? 60 : 540 + Math.max(0, b - a - 1) * 110);
    }
    const rects = () => { const r = new Map(); cells.forEach((el, i) => el && r.set(i, el.getBoundingClientRect())); return r; };
    function flip(before, dur) {
      cells.forEach((el, i) => {
        if (!el) return;
        const a = before.get(i), b = el.getBoundingClientRect();
        if (!a || !b.width) return;
        el.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width})` }, { transform: 'none' }], { duration: dur, easing: 'cubic-bezier(.3,.7,.2,1)' });
      });
    }
    function fireworks(n, at0) {
      const g = C.gen(), [mx, my, mw, mh] = G.msg, [, , sw, sh] = G.scr, r = C.rng(code.seed + n);
      for (let k = 0; k < n; k++) {
        setTimeout(() => {
          if (g !== C.gen()) return;
          const side = k % 2 ? 1 : -1;
          const x = clamp(mx + mw / 2 + side * (mw * (.25 + r() * .3)), sw * .1, sw * .9), y = clamp(my + mh * (r() * .9) - mh * .15, sh * .12, sh * .8);
          burst(x, y, 40, .5, pal());
          popSnd(0);
        }, at0 + k * 280);
      }
    }
    // The goal: the last letters land, a scan line sweeps the message, the lock pops, and color floods in.
    async function payoff(from) {
      const g = C.gen(), fresh = code.order.slice(rc(from), code.L);
      if (S.rm) { drawStatic(); fanfare(); C.busy(100); C.showAgain(0); return; }
      C.busy(4200);
      stopFx();
      crackShown = false;
      draw();
      fresh.forEach((i, k) => { cells[i].classList.remove('on'); scramble(i, true, k * 110, 440); });
      keyNews(fresh, from);
      crackSnd(fresh.length);
      await sleep(520 + (fresh.length - 1) * 110);
      if (g !== C.gen()) return;
      // The sweep: each letter hops and takes its color as the line passes.
      const sweep = 680, [, , bw] = G.msg;
      cells.forEach(el => el && el.classList.remove('new', 'tgt'));
      scan.style.display = 'block';
      scan.animate([{ transform: `translateX(${-G.cw * .5}px)` }, { transform: `translateX(${bw + G.cw * .3}px)` }], { duration: sweep, easing: 'linear' }).finished.then(() => { scan.style.display = 'none'; }, () => {});
      let k = 0;
      cells.forEach((el, i) => {
        if (!el) return;
        const d = (G.pos[i][0] - G.msg[0]) / Math.max(1, bw) * sweep, kk = k++;
        setTimeout(() => {
          if (g !== C.gen()) return;
          el.classList.add('rb');
          el.querySelector('.ch').animate([{ transform: 'none' }, { transform: 'translateY(-22%) scale(1.12)', offset: .4 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
          if (code.chars[i].letter) blip(660 * Math.pow(2, (kk % 12) / 12), 0, .05, .02);
        }, d);
      });
      await sleep(sweep + 120);
      if (g !== C.gen()) return;
      // Cracked: the lock pops open, the key steps aside, and the message grows.
      const before = rects();
      crackShown = true;
      draw();
      flip(before, 560);
      clickSnd();
      if (!head.hidden) {
        lockEl.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.5) rotate(-8deg)', offset: .45 }, { transform: 'scale(1)' }], { duration: 560, easing: 'cubic-bezier(.3,1.4,.5,1)' });
        title.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1.3)' });
      }
      fanfare();
      fireworks(5, 420);
      await sleep(800);
      if (g !== C.gen()) return;
      C.showAgain(300);
    }
    function newCode() {
      drawStatic();
      if (!S.rm) {
        C.busy(900);
        code.letters.forEach((i, k) => { cells[i].classList.add('on'); scramble(i, false, k * 26, 380); });
        lockEl.animate([{ transform: 'translateY(-14%)' }, { transform: 'none' }], { duration: 260, easing: 'ease-in' });
        whirr();
      }
      clickSnd();
    }

    return {
      // The same message, in new symbols each round.
      round() { code = makeCode(C.seed()); build(); },
      layout() { drawStatic(); },
      render(o) {
        if (o.reason === 'again') { newCode(); return; }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { payoff(o.from); return; }
        stepAnim(o.from, o.to);
      },
      bump(dir) {
        if (dir <= 0 || !crackShown) return;
        if (S.rm) { rmCrackSnd(); return; }
        fireworks(2, 0);
        [1046.5, 1318.5, 1568].forEach((f, i) => C.snd.tone({ f, type: 'square', dur: .09, vol: .026, at: i * .08, lp: 4200 }));
        if (!head.hidden) lockEl.animate([{ transform: 'none' }, { transform: 'translateY(-12%) rotate(-6deg)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
      },
      theme() { drawStatic(); },
      motion() { drawStatic(); },
      state() {
        return {
          text: code.text, L: code.L, U: code.uniq.length, revealed: rc(S.count), target: tgtIdx, frac: +frac(S.count).toFixed(3),
          cracked: crackShown, key: !!G.keyOn, keyGot: G.keyOn ? keyRow.querySelectorAll('.kc.got').length : keyGot().size,
          title: title.textContent, cw: Math.round(G.cw), font: Math.round(G.fs), wide: +G.k.toFixed(2), lines: G.lines, seed: code.seed,
          chars: code.chars.map(x => x.c), glyphs: code.chars.map(x => x.g), shown: [...(G.shown || [])].sort((a, b) => a - b),
          lock: lockEl.getAttribute('class'), stars: starsEl.children.length
        };
      }
    };
  }
});
