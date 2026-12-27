/*
 * Installing.
 * A deadpan computer dialog installs the class's reward. A hamster on a wheel powers it, plugged in by a cord.
 * Each tap: the hamster runs, a spark runs down the cord, one rainbow block drops into the bar, the percent
 * climbs, and the reward's pixel picture loads a little more, sharp on top and blurry below, so kids guess.
 * On the "Feeding the hamster" step it holds a sunflower seed. Between taps a slow shine crosses the bar.
 * One step before the goal the hamster turns to look at the class. On the goal tap the bar races to 99%
 * and sticks there while the disk crunches, then clunks to 100%. The dialog closes, the new icon lands on the
 * desktop, the pointer double-clicks it, and the reward opens in its own window with pixel confetti and an
 * 8-bit fanfare. The hamster stands up in its wheel in a party hat.
 * Pictures carry it for readers and non-readers alike. The status lines are a few short jokes, and the
 * teacher can turn them off. Reduce motion shows each step and the payoff with no running, flying, or confetti.
 */
Carrots.mode({
  key: 'installing',
  again: 'installing.again',
  css: `
    /* ---- Installing ---- */
    :root {
      --mono: "DejaVu Sans Mono", "Liberation Mono", "Cascadia Mono", Consolas, "Courier New", "Noto Sans Mono", monospace;
      --desk-1: #5cc0b5; --desk-2: #2c8c84; --desk-dot: rgba(255, 255, 255, .16);
      --dlg: #f3f1ea; --dlg-hi: #ffffff; --dlg-lo: #868e98; --dlg-ring: rgba(20, 30, 40, .35);
      --ink: #18202b; --ink-2: #4a5462; --muted-btn: #a3a9b1;
      --tb-1: #1f4fd0; --tb-2: #5d8dff; --tb-ink: #ffffff;
      --well: #ffffff; --icbg: #eaf0f7; --scan: #36d1ff; --ok: #12924c;
      --wheel: #7f8da0; --wheel-2: #5b6779; --wheel-fill: rgba(255, 255, 255, .14); --stand: #5e6a7b;
      --cable: #2d3540; --plug: #4b5563; --spark: #ffe14d;
      --fur: #f3a95c; --fur-2: #d8853a; --belly: #fff1dc; --pink: #ff9db5; --eye: #1b1a26;
      --shine: rgba(255, 255, 255, .55); --dicon-sel: rgba(40, 110, 255, .35); --label-bg: rgba(10, 30, 40, .55); --spot: rgba(255, 205, 80, .26);
    }
    :root[data-dark="1"] {
      --desk-1: #23325a; --desk-2: #121a30; --desk-dot: rgba(255, 255, 255, .07);
      --dlg: #2a2f3b; --dlg-hi: #444b5b; --dlg-lo: #0e1117; --dlg-ring: rgba(0, 0, 0, .6);
      --ink: #f4f5f7; --ink-2: #b9c0cc; --muted-btn: #6c7482;
      --tb-1: #2546a8; --tb-2: #4c74de; --tb-ink: #ffffff;
      --well: #141821; --icbg: #3a4256; --scan: #57dcff; --ok: #4ade80;
      --wheel: #b3bfcd; --wheel-2: #8794a6; --wheel-fill: rgba(255, 255, 255, .05); --stand: #8f9aab;
      --cable: #05070b; --plug: #9aa3b1; --spark: #ffe14d;
      --label-bg: rgba(0, 0, 0, .55); --spot: transparent; --shine: rgba(255, 255, 255, .18);
    }
    #win { background: radial-gradient(130% 110% at 28% 18%, var(--desk-1), var(--desk-2)); }
    #desk { position: absolute; inset: 0; background-image: radial-gradient(var(--desk-dot) 1.2px, transparent 1.6px); background-size: 22px 22px; pointer-events: none; }
    #wire { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 5; overflow: visible; }
    #ham { position: absolute; z-index: 8; overflow: visible; pointer-events: none; }
    #fx { position: absolute; inset: 0; z-index: 20; pointer-events: none; overflow: hidden; }
  
    .dlg {
      position: absolute; z-index: 10; box-sizing: border-box; overflow: hidden; color: var(--ink); background: var(--dlg);
      border: 2px solid; border-color: var(--dlg-hi) var(--dlg-lo) var(--dlg-lo) var(--dlg-hi); border-radius: 7px;
      box-shadow: 0 0 0 1px var(--dlg-ring), 0 14px 34px rgba(0, 0, 0, .28);
    }
    .dlg[hidden] { display: none; }
    .dlg > * { position: absolute; box-sizing: border-box; }
    .tb {
      left: 0; right: 0; top: 0; display: flex; align-items: center; gap: .35em; padding: 0 .3em 0 .45em;
      background: linear-gradient(90deg, var(--tb-1), var(--tb-2)); color: var(--tb-ink); font-weight: 750; white-space: nowrap; overflow: hidden;
    }
    .tb[hidden] { display: none; }
    .tb .tbic { flex: none; width: 1.15em; height: 1.15em; }
    .tb .tt { flex: 1 1 auto; min-width: 0; overflow: hidden; white-space: nowrap; letter-spacing: .01em; }
    .tb .tbb { flex: none; display: flex; gap: .18em; }
    .tb .tbb i {
      display: block; width: 1.05em; height: .95em; box-sizing: border-box; background: var(--dlg); border: 1px solid;
      border-color: var(--dlg-hi) var(--dlg-lo) var(--dlg-lo) var(--dlg-hi); position: relative;
    }
    .tb .tbb i svg { position: absolute; inset: 12%; width: 76%; height: 76%; }
    .sunk { border: 2px solid; border-color: var(--dlg-lo) var(--dlg-hi) var(--dlg-hi) var(--dlg-lo); border-radius: 3px; }
    .icbox { background: var(--icbg); overflow: hidden; }
    .icbox svg, #ric { display: block; width: 100%; height: 100%; }
    [data-dark="1"] #ric, [data-dark="1"] .dic svg { filter: drop-shadow(0 0 1.5px rgba(255, 255, 255, .7)); }
    .lab { color: var(--ink-2); font-weight: 650; white-space: nowrap; overflow: hidden; line-height: 1.15; }
    .nm { color: var(--ink); font-weight: 850; line-height: 1.04; overflow: hidden; overflow-wrap: normal; word-break: normal; }
    .nm.secret { letter-spacing: .12em; }
    .st { color: var(--ink-2); font-family: var(--mono); font-weight: 600; white-space: nowrap; overflow: hidden; line-height: 1.2; }
    .st::after { content: ""; display: inline-block; width: .55em; height: .95em; margin-left: .25em; vertical-align: -.12em; background: currentColor; animation: blinkc 1.06s steps(2, jump-none) infinite; }
    .st:empty::after { margin-left: 0; }
    @keyframes blinkc { 50% { opacity: 0; } }
    .st.swap { animation: stIn .35s ease-out both; }
    @keyframes stIn { from { opacity: 0; transform: translateY(35%); } to { opacity: 1; transform: none; } }
    .barbox { background: var(--well); overflow: hidden; }
    .barbox.on::after { content: ""; position: absolute; inset: 0; pointer-events: none; background: linear-gradient(100deg, transparent 38%, var(--shine) 50%, transparent 62%); animation: shine 3.4s ease-in-out infinite; }
    @keyframes shine { 0%, 50% { transform: translateX(-100%); } 100% { transform: translateX(100%); } }
    #pbar { display: block; width: 100%; height: 100%; overflow: visible; }
    .pct { color: var(--ink); font-weight: 850; font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-align: right; line-height: 1.1; display: flex; align-items: center; justify-content: safe flex-end; }
    .cnt { color: var(--ink-2); font-weight: 700; white-space: nowrap; overflow: hidden; font-variant-numeric: tabular-nums; display: flex; align-items: center; }
    .cancel {
      color: var(--muted-btn); font-weight: 650; white-space: nowrap; overflow: hidden; text-align: center; display: flex; align-items: center; justify-content: safe center;
      border: 2px solid; border-color: var(--dlg-hi) var(--dlg-lo) var(--dlg-lo) var(--dlg-hi); border-radius: 4px; background: var(--dlg);
    }
    .cancel[hidden], .cnt[hidden], .st[hidden], .lab[hidden] { display: none; }
    .blk-new { transform-box: fill-box; transform-origin: 50% 100%; }
    .half { animation: halfBlink .32s steps(2, jump-none) infinite; }
    @keyframes halfBlink { 50% { opacity: .25; } }
    .flash { animation: flash .5s ease-out; }
    @keyframes flash { 0% { filter: brightness(1.9) saturate(.4); } 100% { filter: none; } }
  
    /* The reward window, open at the goal. */
    .rbd { display: flex; align-items: center; justify-content: center; }
    .ricbox { position: absolute; background: radial-gradient(closest-side, var(--spot), transparent); }
    .ricbox.live { animation: hop 1.6s ease-in-out infinite; }
    @keyframes hop { 0%, 100% { transform: translateY(0) rotate(0); } 25% { transform: translateY(-5%) rotate(-3deg); } 50% { transform: translateY(0) rotate(0); } 75% { transform: translateY(-3%) rotate(3deg); } }
    .rnm { position: absolute; color: var(--ink); font-weight: 900; line-height: 1.04; overflow: hidden; overflow-wrap: normal; word-break: normal; display: flex; flex-direction: column; justify-content: safe center; }
    .rnm.center { text-align: center; align-items: safe center; }
    .ok { position: absolute; color: var(--ok); font-weight: 850; white-space: nowrap; overflow: hidden; display: flex; align-items: center; gap: .3em; line-height: 1.1; }
    .ok.center { justify-content: safe center; }
    .ok svg { flex: none; width: 1em; height: 1em; }
    .ok[hidden] { display: none; }
  
    /* The hamster. */
    #ham [data-show] { display: none; }
    #ham[data-pose="side"] [data-show~="side"], #ham[data-pose="look"] [data-show~="look"], #ham[data-pose="party"] [data-show~="party"] { display: inline; }
    #wh { transform-box: view-box; transform-origin: 100px 100px; }
    .hbody { transform-box: view-box; transform-origin: 100px 178px; animation: breathe 2.8s ease-in-out infinite alternate; }
    @keyframes breathe { from { transform: scale(1, 1); } to { transform: scale(1.02, .975); } }
    #ham.run .hbody { animation: bob .16s ease-in-out infinite alternate; }
    @keyframes bob { from { transform: translateY(0); } to { transform: translateY(-3px); } }
    #ham.run .ft { animation: legs .16s linear infinite alternate; }
    #ham.run .ft.b { animation-delay: -.16s; }
    @keyframes legs { from { transform: translateX(-4px); } to { transform: translateX(4px) translateY(-1.5px); } }
    .blink { transform-box: fill-box; transform-origin: center; animation: blink 4.6s infinite; }
    @keyframes blink { 0%, 93%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.12); } }
    .sweat { animation: sweat 1.4s ease-in infinite; transform-box: fill-box; }
    @keyframes sweat { 0% { transform: translateY(-4px); opacity: 0; } 30% { opacity: 1; } 100% { transform: translateY(10px); opacity: 0; } }
    .cheer { transform-box: view-box; transform-origin: 100px 180px; animation: cheer .9s ease-in-out infinite; }
    @keyframes cheer { 0%, 100% { transform: translateY(0) scale(1, 1); } 40% { transform: translateY(-9px) scale(.98, 1.03); } 70% { transform: translateY(0) scale(1.03, .97); } }
    .arm { transform-box: fill-box; transform-origin: 50% 90%; animation: wave .45s ease-in-out infinite alternate; }
    .arm.r { animation-delay: -.22s; }
    @keyframes wave { from { transform: rotate(-12deg); } to { transform: rotate(12deg); } }
    #hq { transform-box: fill-box; transform-origin: 50% 100%; }
    #seed { display: none; }
    #ham[data-seed="1"] #seed { display: inline; }
  
    /* The payoff's pieces: the desktop icon, the pointer, the zoom rectangles, and the confetti. */
    .dicon { position: absolute; display: flex; flex-direction: column; align-items: center; gap: 4%; }
    .dicon .dic { border-radius: 6px; padding: 6%; box-sizing: border-box; }
    .dicon.sel .dic { background: var(--dicon-sel); }
    .dicon .dl { color: #fff; font-weight: 750; text-align: center; text-wrap: balance; line-height: 1.1; padding: .1em .45em; border-radius: 4px; background: var(--label-bg); max-width: 100%; box-sizing: border-box; }
    .cur { position: absolute; left: 0; top: 0; filter: drop-shadow(0 2px 2px rgba(0, 0, 0, .35)); }
    .ring { position: absolute; border: 3px solid #fff; border-radius: 50%; box-sizing: border-box; }
    .zr { position: absolute; box-sizing: border-box; border: 2px dashed var(--tb-ink); outline: 1px solid rgba(0, 0, 0, .35); }
    .cf { position: absolute; left: 0; top: 0; }
  
    body.rm .st::after, body.rm .hbody, body.rm .blink, body.rm .sweat, body.rm .cheer, body.rm .arm, body.rm .ricbox.live, body.rm .half, body.rm .st.swap, body.rm .flash { animation: none; }
    body.rm .barbox.on::after { display: none; }
    body.rm .sweat { opacity: 1; }
  `,
  html: `
    <div id="desk"></div>
    <svg id="wire" aria-hidden="true"></svg>
    <svg id="ham" viewBox="0 0 200 220" aria-hidden="true"></svg>
    <section id="dlg" class="dlg">
      <div class="tb"><svg class="tbic" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 5.5 8 3l6 2.5v7L8 15l-6-2.5Z" fill="#d9a35b" stroke="#7a4d1c" stroke-width="1"/><path d="M2 5.5 8 8l6-2.5M8 8v7" fill="none" stroke="#7a4d1c" stroke-width="1"/><path d="M8 .6v4.8M6 3.6l2 2 2-2" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="tt"></span><span class="tbb"><i><svg viewBox="0 0 10 10"><path d="M2 8h6" stroke="currentColor" stroke-width="1.6" style="color:var(--ink)"/></svg></i><i><svg viewBox="0 0 10 10"><rect x="2" y="2" width="6" height="6" fill="none" stroke="var(--ink)" stroke-width="1.4"/></svg></i><i><svg viewBox="0 0 10 10"><path d="M2.5 2.5l5 5M7.5 2.5l-5 5" stroke="var(--ink)" stroke-width="1.6"/></svg></i></span></div>
      <div class="icbox sunk"><svg id="ic" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"></svg></div>
      <div class="lab"></div>
      <div class="nm"></div>
      <div class="st"></div>
      <div class="barbox sunk"><svg id="pbar" aria-hidden="true"></svg></div>
      <div class="pct"></div>
      <div class="cnt"></div>
      <div class="cancel"></div>
    </section>
    <section id="rw" class="dlg" hidden>
      <div class="tb"><svg class="tbic" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="#22c55e" stroke="#0d6b35" stroke-width="1"/><path d="M4.5 8.3 7 10.7l4.6-5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="tt"></span><span class="tbb"><i><svg viewBox="0 0 10 10"><path d="M2 8h6" stroke="var(--ink)" stroke-width="1.6"/></svg></i><i><svg viewBox="0 0 10 10"><rect x="2" y="2" width="6" height="6" fill="none" stroke="var(--ink)" stroke-width="1.4"/></svg></i><i><svg viewBox="0 0 10 10"><path d="M2.5 2.5l5 5M7.5 2.5l-5 5" stroke="var(--ink)" stroke-width="1.6"/></svg></i></span></div>
      <div class="ricbox"><svg id="ric" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"></svg></div>
      <div class="rnm"></div>
      <div class="ok"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7.2" fill="currentColor"/><path d="M4.5 8.3 7 10.7l4.6-5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span></span></div>
    </section>
    <div id="fx"></div>
  `,
  start(C) {
    'use strict';
    const { S, t, s: sv, clamp, sleep, tween } = C;
    const JOKES = ['giggles', 'hamster', 'glitter', 'pixels', 'fun'];

    // ---- Pixel pictures, 16 × 16 ----
    const blank = () => Array.from({ length: 16 }, () => Array(16).fill(null));
    const hex2 = c => { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
    const mix = (a, b, k) => { const A = hex2(a), B = hex2(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
    function fromRows(rows, pal) { return rows.map(r => [...r].map(ch => pal[ch] || null)); }
    const mirror = half => half.map(r => r + [...r].reverse().join(''));
    function disco() {
      const g = blank(), ramp = ['#4d5670', '#727e9b', '#a3aec6', '#cfd6e5', '#f6f8fc'];
      g[0][7] = g[0][8] = g[1][7] = g[1][8] = '#8a93a6';
      for (let y = 2; y < 16; y++) for (let x = 0; x < 16; x++) {
        const px = x + .5, py = y + .5, d = Math.hypot(px - 8, py - 9);
        if (d > 6.9) continue;
        if (d > 5.95) { g[y][x] = '#363c52'; continue; }
        const light = clamp(1 - Math.hypot(px - 5.6, py - 6.4) / 8.2, 0, 1);
        g[y][x] = ramp[clamp(Math.round(light * 3) + ((x + y) & 1), 0, 4)];
      }
      [[5, 4, '#ffffff'], [6, 5, '#ffffff'], [10, 10, '#ff7ac8'], [11, 6, '#7fe3ff'], [6, 12, '#ffd84a'], [9, 8, '#c8a6ff']].forEach(([x, y, c]) => g[y][x] = c);
      return g;
    }
    // A beach ball seen from the side: curved stripes that meet at the top and bottom.
    function beach() {
      const g = blank(), segs = ['#3f8cff', '#ffcf2e', '#ff4f4f', '#ffffff', '#45c96a'];
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const px = x + .5, py = y + .5, d = Math.hypot(px - 8, py - 8);
        if (d > 7.5) continue;
        if (d > 6.5) { g[y][x] = '#27324a'; continue; }
        const half = Math.sqrt(Math.max(.01, 6.5 * 6.5 - (py - 8) * (py - 8)));
        const i = clamp(Math.floor(((px - 8.6) / half + 1) / 2 * 5), 0, 4);
        let c = segs[i];
        if (Math.abs(py - 8) > 5.6) c = '#ffffff';
        const dark = clamp((Math.hypot(px - 5.5, py - 5) - 4.2) / 7, 0, .3);
        g[y][x] = mix(c, '#1d2a44', dark);
      }
      g[3][4] = g[4][4] = g[4][3] = '#ffffff';
      return g;
    }
    const ICONS = {
      dance: disco(),
      recess: beach(),
      pajamas: fromRows([
        '................', '.KKK........KKK.', 'KbppKKKKKKKKppbK', 'KbpbbbbbbbbbbpbK', '.KbbbbbbbbbbbbK.', '.KbbebbbbbbebbK.',
        '.KbbbbllllbbbbK.', '.KbbbllnnllbbbK.', '..KbbllllllbbK..', '...KKbbbbbbKK...', '..KbbKKrrKKbbK..', '.KbbKllllllKbbK.',
        '.KbbKllllllKbbK.', '..KKbllllllbKK..', '..KbbbKKKKbbbK..', '..KKKK....KKKK..'],
        { K: '#4a2a12', b: '#c47f3c', l: '#ecc08a', p: '#ff9db5', e: '#1d1410', n: '#3a2212', r: '#e94b6a' }),
      movie: fromRows([
        '.....ooo.ooo....', '..ooowwwowywo...', '.owywwywwwwwwoo.', '.owwwwwwwywwwwwo', 'owwywwwwwwwwywwo', 'KKKKKKKKKKKKKKKK',
        'KrrsssrrrsssrrrK', '.KrsssrrrsssrrK.', '.KrsssrrrsssrrK.', '.KrsssrrrsssrrK.', '..KsssrrrsssrK..', '..KsssrrrsssrK..',
        '..KsssrrrsssrK..', '...KssrrrsssK...', '...KssrrrsssK...', '...KKKKKKKKKK...'],
        { K: '#5b2a1a', o: '#c9974a', w: '#fff6dc', y: '#ffcf3f', r: '#e53935', s: '#fffaf2' }),
      games: fromRows([
        '................', '................', '.......KK.......', '........K.......', '.......KK.......', '..KKKKKKKKKKKK..',
        '.KggggggggggggK.', 'KgggwgggggrrgggK', 'KggwwwggggrrbbgK', 'KgggwgggggggbbgK', 'KggggggggggggggK', 'KgggggKKKKgggggK',
        'KggggK....KggggK', '.KKKK......KKKK.', '................', '................'],
        { K: '#2b2f45', g: '#8f7cf5', w: '#ffffff', r: '#ff5c6c', b: '#ffd23f' }),
      freeTime: fromRows([
        '.....KKKKKK.....', '....KrrrrrrK....', '...KrwwrrrrrK...', '...KrwrrrrrrK...', '...KrrrrrrrrK...', '...KrrrrrrrrK...',
        '...KrrrrrrrrK...', '....KrrrrrrK....', '.....KrrrrK.....', '......KrrK......', '.......KK.......', '........s.......',
        '.......s........', '........s.......', '.......s........', '................'],
        { K: '#8a1f2d', r: '#ff4d5e', w: '#ffd9dd', s: '#8a93a6' }),
      gift: fromRows(mirror(['........', '..KKK...', '.KpppK..', '.KppppKK', '..KKKKpp', 'KKKKKKKp', 'Kggggggp', 'Khhhhhhp',
        '.KKKKKKp', '.Kgggggp', '.Kgggggp', '.Kpppppp', '.Kgggggp', '.Khhhhhp', '.KKKKKKK', '........']),
        { K: '#3a2340', p: '#ff5c8a', g: '#59c36a', h: '#3fa552' })
    };
    // The blurry preview: each 4 × 4 block averaged, for the part that has not loaded yet.
    const AVG = {};
    for (const k in ICONS) {
      const g = ICONS[k];
      AVG[k] = [0, 1, 2, 3].map(by => [0, 1, 2, 3].map(bx => {
        let r = 0, gg = 0, b = 0, n = 0;
        for (let y = by * 4; y < by * 4 + 4; y++) for (let x = bx * 4; x < bx * 4 + 4; x++) if (g[y][x]) { const c = hex2(g[y][x]); r += c[0]; gg += c[1]; b += c[2]; n++; }
        return n ? { c: '#' + [r, gg, b].map(v => Math.round(v / n).toString(16).padStart(2, '0')).join(''), a: n / 16 } : { c: null, a: 0 };
      }));
    }
    function iconSvg(key, n, cursor) {
      const g = ICONS[key], A = AVG[key];
      const cell = (x, y) => { const i = y * 16 + x; if (i < n) return [g[y][x], 1]; const b = A[y >> 2][x >> 2]; return b.a ? [b.c, +(.3 + b.a * .55).toFixed(2)] : [null, 0]; };
      let out = '';
      for (let y = 0; y < 16; y++) {
        let x = 0;
        while (x < 16) {
          const [c, o] = cell(x, y);
          let x2 = x + 1;
          while (x2 < 16) { const [c2, o2] = cell(x2, y); if (c2 !== c || o2 !== o) break; x2++; }
          if (c) out += `<rect x="${x}" y="${y}" width="${x2 - x}" height="1" fill="${c}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
          x = x2;
        }
      }
      if (cursor && n < 256) out += `<rect x="${n % 16}" y="${n >> 4}" width="${16 - n % 16}" height="1" fill="var(--scan)" opacity=".55"/><rect x="${n % 16}" y="${n >> 4}" width="1" height="1" fill="var(--scan)"/>`;
      return out;
    }

    // ---- Elements ----
    const $ = id => document.getElementById(id);
    const win = $('win'), wire = $('wire'), ham = $('ham'), fx = $('fx'), dlg = $('dlg'), rw = $('rw');
    const q1 = (root, sel) => root.querySelector(sel);
    const D = { tb: q1(dlg, '.tb'), tt: q1(dlg, '.tt'), icbox: q1(dlg, '.icbox'), ic: $('ic'), lab: q1(dlg, '.lab'), nm: q1(dlg, '.nm'), st: q1(dlg, '.st'),
      barbox: q1(dlg, '.barbox'), bar: $('pbar'), pct: q1(dlg, '.pct'), cnt: q1(dlg, '.cnt'), cancel: q1(dlg, '.cancel') };
    const R = { tb: q1(rw, '.tb'), tt: q1(rw, '.tt'), box: q1(rw, '.ricbox'), ic: $('ric'), nm: q1(rw, '.rnm'), ok: q1(rw, '.ok'), okt: q1(rw, '.ok span') };

    const secret = C.opt('secret'), lines = C.opt('lines');
    let G = { w: 0, h: 0 }, tok = 0, wheelA = 0, shown = { pct: 0, cells: 0 }, qTimer = 0, runTimer = 0, payoffOn = false;
    // The finish line's own picture, or a gift.
    const iconKey = () => ICONS[C.rewardKey()] ? C.rewardKey() : 'gift';
    const pctAt = k => Math.round(k / S.goal * 100);
    const cellsAt = k => k >= S.goal ? 256 : Math.min(255, Math.round(k / S.goal * 256));
    const statusKey = k => k >= S.goal ? 'done' : k === 0 ? 'ready' : k === S.goal - 1 ? 'almost' : JOKES[(k - 1) % JOKES.length];
    const statusStr = key => key === 'done' ? t('installing.done') : t('installing.status.' + key);
    const px = v => Math.round(v) + 'px';
    const place = (el, x, y, w, hh) => { el.style.left = px(x); el.style.top = px(y); el.style.width = px(w); el.style.height = px(hh); };
    const n1 = v => Math.round(v * 10) / 10;

    // ---- The hamster and its wheel ----
    function hamSvg() {
      let rungs = '', spokes = '';
      for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); rungs += `M${n1(100 + c * 77)},${n1(100 + s * 77)} L${n1(100 + c * 87)},${n1(100 + s * 87)} `; }
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + .26; spokes += `M100,100 L${n1(100 + Math.cos(a) * 77)},${n1(100 + Math.sin(a) * 77)} `; }
      const eye = (x, y, k = 1) => `<g class="blink"><ellipse cx="${x}" cy="${y}" rx="${4 * k}" ry="${4.8 * k}" fill="var(--eye)"/><circle cx="${x + 1.3 * k}" cy="${y - 1.8 * k}" r="${1.5 * k}" fill="#fff"/></g>`;
      const happy = (x, y) => `<path d="M${x - 5},${y + 1.5} q5,-7 10,0" stroke="var(--eye)" stroke-width="2.8" fill="none" stroke-linecap="round"/>`;
      return `<ellipse cx="100" cy="214" rx="74" ry="5.5" fill="#000" opacity=".16"/>
        <path d="M100,100 L48,211 M100,100 L152,211" stroke="var(--stand)" stroke-width="9" stroke-linecap="round"/>
        <path d="M32,211 H168" stroke="var(--stand)" stroke-width="8" stroke-linecap="round"/>
        <g id="wh"><circle cx="100" cy="100" r="82" fill="var(--wheel-fill)"/>
          <path d="${spokes}" stroke="var(--wheel-2)" stroke-width="3" stroke-linecap="round"/>
          <circle cx="100" cy="100" r="77" fill="none" stroke="var(--wheel)" stroke-width="3.5"/>
          <path d="${rungs}" stroke="var(--wheel-2)" stroke-width="3" stroke-linecap="round"/>
          <circle cx="100" cy="100" r="87" fill="none" stroke="var(--wheel)" stroke-width="6"/>
          <circle cx="100" cy="100" r="9" fill="var(--wheel)" stroke="var(--wheel-2)" stroke-width="3"/>
          <circle cx="168" cy="52" r="5" fill="#ff6b6b"/><circle cx="32" cy="148" r="5" fill="#ffd23f"/></g>
        <g data-show="side"><g class="hbody">
          <ellipse class="ft b" cx="80" cy="177" rx="6" ry="3.6" fill="var(--pink)"/><ellipse class="ft" cx="118" cy="177" rx="6" ry="3.6" fill="var(--pink)"/>
          <ellipse cx="62" cy="158" rx="6" ry="4.5" fill="var(--fur-2)"/>
          <ellipse cx="98" cy="157" rx="38" ry="23" fill="var(--fur)"/>
          <ellipse cx="88" cy="142" rx="22" ry="8.5" fill="var(--fur-2)" opacity=".55"/>
          <ellipse cx="102" cy="168" rx="26" ry="10" fill="var(--belly)"/>
          <circle cx="125" cy="150" r="19" fill="var(--fur)"/>
          <circle cx="116" cy="133" r="7.5" fill="var(--fur)"/><circle cx="116" cy="133" r="4.2" fill="var(--pink)"/>
          <ellipse cx="138" cy="157" rx="10.5" ry="8.5" fill="var(--belly)"/>
          <ellipse cx="127" cy="161" rx="6" ry="4" fill="var(--pink)" opacity=".55"/>
          ${eye(130, 146, .95)}
          <circle cx="147.5" cy="153.5" r="3.2" fill="var(--pink)"/>
          <path d="M146,157 l14,-3 M146,159.5 l15,2" stroke="var(--eye)" stroke-width="1.2" opacity=".55" stroke-linecap="round"/>
          <ellipse class="ft" cx="90" cy="178" rx="6.5" ry="3.8" fill="var(--pink)"/><ellipse class="ft b" cx="126" cy="178" rx="6.5" ry="3.8" fill="var(--pink)"/>
          <g id="seed"><ellipse cx="129" cy="160" rx="9" ry="7" fill="var(--fur)"/><ellipse cx="129" cy="161" rx="6.5" ry="4.2" fill="var(--pink)" opacity=".55"/>
            <g transform="translate(155 165) rotate(-62) scale(1.5)"><path d="M0,-9 C5.5,-4 5.5,4 0,9 C-5.5,4 -5.5,-4 0,-9Z" fill="#3b3a44"/><path d="M0,-6.5 V6.5 M-2.6,-4.5 V4.5 M2.6,-4.5 V4.5" stroke="#efece2" stroke-width="1.1"/></g>
            <ellipse cx="150" cy="174" rx="5.5" ry="4" fill="var(--pink)"/><ellipse cx="160" cy="171" rx="5" ry="3.8" fill="var(--pink)"/></g>
        </g></g>
        <g data-show="look party"><g class="cheer-wrap">
          <g data-show="look"><ellipse cx="72" cy="160" rx="6.5" ry="10" fill="var(--fur-2)"/><ellipse cx="128" cy="160" rx="6.5" ry="10" fill="var(--fur-2)"/></g>
          <circle cx="76" cy="124" r="10" fill="var(--fur)"/><circle cx="76" cy="124" r="5.6" fill="var(--pink)"/>
          <circle cx="124" cy="124" r="10" fill="var(--fur)"/><circle cx="124" cy="124" r="5.6" fill="var(--pink)"/>
          <ellipse cx="100" cy="150" rx="34" ry="30" fill="var(--fur)"/>
          <ellipse cx="100" cy="162" rx="22" ry="17" fill="var(--belly)"/>
          <g data-show="party"><g class="arm"><ellipse cx="62" cy="134" rx="7" ry="14" fill="var(--fur-2)" transform="rotate(-32 62 134)"/><circle cx="55" cy="122.5" r="5" fill="var(--pink)"/></g><g class="arm r"><ellipse cx="138" cy="134" rx="7" ry="14" fill="var(--fur-2)" transform="rotate(32 138 134)"/><circle cx="145" cy="122.5" r="5" fill="var(--pink)"/></g></g>
          <ellipse cx="100" cy="153" rx="12" ry="8.5" fill="var(--belly)"/>
          <ellipse cx="81" cy="153" rx="7" ry="4.6" fill="var(--pink)" opacity=".55"/><ellipse cx="119" cy="153" rx="7" ry="4.6" fill="var(--pink)" opacity=".55"/>
          <g data-show="look">${eye(88, 141)}${eye(112, 141)}<path d="M95.5,154.5 q4.5,4 4.5,0 q0,4 4.5,0" stroke="var(--eye)" stroke-width="1.8" fill="none" stroke-linecap="round"/></g>
          <g data-show="party">${happy(88, 141)}${happy(112, 141)}<path d="M93,153 q7,10 14,0 Z" fill="#7a2a3a"/></g>
          <ellipse cx="100" cy="148.5" rx="3.8" ry="2.8" fill="var(--pink)"/>
          <rect x="97.6" y="155.4" width="4.8" height="4" rx="1" fill="#fff" data-show="look"/>
          <ellipse cx="88" cy="179" rx="8.5" ry="4" fill="var(--pink)"/><ellipse cx="112" cy="179" rx="8.5" ry="4" fill="var(--pink)"/>
          <g data-show="party"><path d="M100,84 L86,120 Q100,125 114,120 Z" fill="#7c5cff"/><path d="M93,102 L107,102 M90,111 L110,111" stroke="#ffd23f" stroke-width="3.4" stroke-linecap="round"/><circle cx="100" cy="84" r="5.5" fill="#ff5c8a"/></g>
          <g data-show="look"><path class="sweat" d="M134,116 q5,7 0,10 q-5,-3 0,-10Z" fill="#7cc8ff"/></g>
        </g></g>
        <g id="hq" style="display:none"><circle cx="150" cy="104" r="15" fill="#fff" stroke="var(--eye)" stroke-width="2.5"/><path d="M145.5,99.5 q0,-6 5,-6 q5.5,0 5.5,5 q0,3.5 -4,5 q-1.5,.8 -1.5,3.5" stroke="var(--eye)" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="150.4" cy="112" r="1.9" fill="var(--eye)"/></g>`;
    }
    ham.innerHTML = hamSvg();
    const wh = $('wh'), hq = $('hq'), cheerWrap = ham.querySelector('.cheer-wrap');
    function pose(p) {
      ham.dataset.pose = p;
      cheerWrap.classList.toggle('cheer', p === 'party');
    }
    // On the "Feeding the hamster" step it holds a sunflower seed.
    function syncSeed(k) { ham.dataset.seed = statusKey(k) === 'hamster' && k < S.goal - 1 ? '1' : '0'; }
    function syncShine(k) { D.barbox.classList.toggle('on', k > 0 && k < S.goal); }
    function spin(deg, dur) {
      const a0 = wheelA; wheelA += deg;
      wh.style.transform = `rotate(${wheelA}deg)`;
      if (S.rm) return;
      wh.animate([{ transform: `rotate(${a0}deg)` }, { transform: `rotate(${wheelA}deg)` }], { duration: dur, easing: 'cubic-bezier(.25,.6,.35,1)' });
    }
    function run(ms) {
      if (S.rm) return;
      ham.classList.add('run');
      clearTimeout(runTimer);
      runTimer = setTimeout(() => ham.classList.remove('run'), ms);
    }
    function puzzled() {
      clearTimeout(qTimer);
      hq.style.display = '';
      if (!S.rm) hq.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1.15)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'ease-out' });
      qTimer = setTimeout(() => { hq.style.display = 'none'; }, 1100);
    }

    // ---- Layout ----
    function layout(w, hh) {
      G.w = w; G.h = hh;
      const cs = getComputedStyle(win);
      const btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      const pad = Math.round(clamp(Math.min(w, hh) * .025, 4, 26));
      // (On a full board ‹ and the last button stand above the board's own, and the dialog above them.)
      const corner = Math.max(...['--cr-l', '--cr-r'].map(k => parseFloat(cs.getPropertyValue(k)) || 0)), band = btn + gap * 2 + corner;
      const CA = { x: pad, y: pad, w: w - pad * 2, h: hh - pad - band };
      const land = CA.w / CA.h >= 1.15;
      let hw = 0, hH = 0;
      if (land) { hw = Math.min(CA.w * .3, CA.h / 1.1); if (hw < 76 || CA.w - hw < 200) hw = 0; }
      else { hH = Math.min(CA.h * .38, CA.w * .62 * 1.1); hw = hH / 1.1; if (hw < 76 || CA.h - hH < 150) hw = 0; }
      hH = hw * 1.1;
      G.hamOn = hw > 0;
      const gx = clamp(Math.min(CA.w, CA.h) * .05, 6, 40);
      let d, hr = null;
      if (!G.hamOn) {
        const dw = CA.w, dh = Math.min(CA.h, Math.max(CA.w * .78, Math.min(CA.h, 150)));
        d = { x: CA.x, y: CA.y + (CA.h - dh) / 2, w: dw, h: dh };
      } else if (land) {
        const aw = CA.w - hw - gx, dh = Math.min(CA.h, aw * .74);
        const gh = Math.max(dh, hH), top = CA.y + (CA.h - gh) / 2;
        d = { x: CA.x, y: top + gh - dh, w: aw, h: dh };
        hr = { x: CA.x + aw + gx, y: top + gh - hH, w: hw, h: hH };
      } else {
        const ah = CA.h - hH - gx, dh = Math.min(ah, CA.w * .95);
        const gh = dh + gx + hH, top = CA.y + (CA.h - gh) / 2;
        d = { x: CA.x, y: top, w: CA.w, h: dh };
        hr = { x: CA.x + (CA.w - hw) / 2, y: top + dh + gx, w: hw, h: hH };
      }
      G.d = d; G.hr = hr; G.land = land;
      place(dlg, d.x, d.y, d.w, d.h);
      place(rw, d.x, d.y, d.w, d.h);
      ham.style.display = G.hamOn ? '' : 'none';
      if (hr) place(ham, hr.x, hr.y, hr.w, hr.h);
      layDialog();
      layReward();
      drawWire();
      drawStatic();
    }
    // Inside the dialog. Everything is placed by hand so it fits at every size.
    function layDialog() {
      const W = G.d.w - 4, H = G.d.h - 4, m = Math.min(W, H);
      const tbH = H >= 128 && W >= 200 ? Math.round(clamp(H * .1, 18, 48)) : 0;
      D.tb.hidden = !tbH;
      if (tbH) { D.tb.style.height = px(tbH); D.tb.style.fontSize = px(tbH * .56); }
      const ip = clamp(m * .055, 5, 30);
      const bx = ip, by = tbH + ip, bw = W - ip * 2, bh = H - tbH - ip * 2;
      // Rows: the picture and the name, the status line, the bar, and a footer when there is room.
      const showSt = lines && bh >= 110;
      const stH = showSt ? clamp(bh * .11, 13, 58) : 0;
      const footH = bh >= 230 ? clamp(bh * .11, 22, 60) : 0;
      const gy = clamp(bh * .04, 3, 22);
      const progH = clamp(bh * (footH ? .23 : .28), 24, 150);
      const topH = bh - progH - gy - (stH ? stH + gy : 0) - (footH ? footH + gy * .6 : 0);
      const ic = Math.min(topH, bw * .34);
      place(D.icbox, bx, by + (topH - ic) / 2, ic, ic);
      const tx = bx + ic + ip * .9, tw = bw - ic - ip * .9;
      const showLab = topH >= 46;
      const labH = showLab ? topH * .26 : 0, nmH = topH - labH;
      D.lab.hidden = !showLab; D.st.hidden = !showSt;
      if (showLab) place(D.lab, tx, by, tw, labH);
      place(D.nm, tx, by + labH, tw, nmH);
      let y = by + topH + gy;
      if (showSt) { place(D.st, bx, y, bw, stH); y += stH + gy; }
      const pctW = Math.min(progH * 2.15, bw * .36), barH = Math.max(18, progH * .66);
      place(D.barbox, bx, y + (progH - barH) / 2, bw - pctW - ip * .6, barH);
      place(D.pct, bx + bw - pctW, y, pctW, progH);
      D.cnt.hidden = !footH; D.cancel.hidden = !footH;
      if (footH) {
        const fy = y + progH + gy * .6, cw = Math.min(bw * .34, footH * 3.6);
        place(D.cnt, bx, fy, bw - cw - ip, footH);
        place(D.cancel, bx + bw - cw, fy, cw, footH);
      }
      G.dl = { tbH, progH, labH, nmH, stH, footH, topH };
    }
    function layReward() {
      const W = G.d.w - 4, H = G.d.h - 4, m = Math.min(W, H);
      const tbH = H >= 128 && W >= 200 ? Math.round(clamp(H * .1, 18, 48)) : 0;
      R.tb.hidden = !tbH;
      if (tbH) { R.tb.style.height = px(tbH); R.tb.style.fontSize = px(tbH * .56); }
      const ip = clamp(m * .06, 5, 34);
      const bx = ip, by = tbH + ip, bw = W - ip * 2, bh = H - tbH - ip * 2;
      const okH = tbH ? 0 : clamp(bh * .2, 12, 40);
      R.ok.hidden = !okH;
      const wide = bw >= bh * 1.2;
      let ic;
      if (wide) {
        ic = Math.min(bh * .92, bw * .42);
        place(R.box, bx, by + (bh - ic) / 2, ic, ic);
        const tx = bx + ic + ip, tw = bw - ic - ip;
        const nh = bh - okH;
        place(R.nm, tx, by, tw, nh);
        if (okH) place(R.ok, tx, by + nh, tw, okH);
        R.nm.classList.remove('center'); R.ok.classList.remove('center');
      } else {
        ic = Math.min(bw * .7, (bh - okH) * .56);
        place(R.box, bx + (bw - ic) / 2, by, ic, ic);
        const ny = by + ic + ip * .6, nh = bh - ic - ip * .6 - okH;
        place(R.nm, bx, ny, bw, nh);
        if (okH) place(R.ok, bx, ny + nh, bw, okH);
        R.nm.classList.add('center'); R.ok.classList.add('center');
      }
      G.rl = { tbH, okH, ic };
    }
    // The cord from the hamster's wheel to the dialog.
    function drawWire() {
      if (!G.hamOn) { wire.innerHTML = ''; G.wirePath = null; return; }
      const d = G.d, hr = G.hr, k = hr.w / 200;
      const sx = hr.x + 40 * k, sy = hr.y + 211 * k;
      const cw = clamp(hr.w * .035, 2.5, 12);
      let path, ex, ey, plug;
      if (G.land) {
        ex = d.x + d.w; ey = d.y + d.h * .8;
        const sag = Math.min(G.h - cw, Math.max(sy, ey) + clamp(hr.w * .16, 8, 70));
        path = `M${n1(sx)},${n1(sy)} C${n1(sx - (sx - ex) * .35)},${n1(sag)} ${n1(ex + (sx - ex) * .2)},${n1(sag)} ${n1(ex + cw * 2.2)},${n1(ey)}`;
        plug = `<rect x="${n1(ex - cw * .6)}" y="${n1(ey - cw * 1.25)}" width="${n1(cw * 3)}" height="${n1(cw * 2.5)}" rx="${n1(cw * .5)}" fill="var(--plug)"/>`;
      } else {
        ex = d.x + d.w * .2; ey = d.y + d.h;
        path = `M${n1(sx)},${n1(sy)} C${n1(sx - hr.w * .5)},${n1(sy + cw)} ${n1(ex)},${n1(ey + (sy - ey) * .6)} ${n1(ex)},${n1(ey + cw * 2.2)}`;
        plug = `<rect x="${n1(ex - cw * 1.25)}" y="${n1(ey - cw * .6)}" width="${n1(cw * 2.5)}" height="${n1(cw * 3)}" rx="${n1(cw * .5)}" fill="var(--plug)"/>`;
      }
      wire.innerHTML = `<path id="cord" d="${path}" fill="none" stroke="var(--cable)" stroke-width="${n1(cw)}" stroke-linecap="round"/>${plug}<circle id="spark" r="${n1(cw * 1.5)}" fill="var(--spark)" style="display:none;filter:drop-shadow(0 0 ${n1(cw * 1.6)}px var(--spark))"/>`;
      G.wirePath = wire.querySelector('#cord');
    }
    function zap() {
      if (S.rm || !G.wirePath) return;
      const p = G.wirePath, sp = wire.querySelector('#spark'), L = p.getTotalLength(), my = tok;
      sp.style.display = '';
      tween(420, k => { if (my !== tok) return; const pt = p.getPointAtLength(L * k); sp.setAttribute('cx', pt.x); sp.setAttribute('cy', pt.y); }, k => k * k * (3 - 2 * k)).then(() => { sp.style.display = 'none'; });
    }

    // ---- Drawing ----
    function drawBar(full, part = 0, newIdx = -1) {
      const bb = D.barbox, W = bb.clientWidth, H = bb.clientHeight;
      if (!W || !H) return;
      const N = S.goal, gap = clamp(Math.min(W / N * .16, H * .14), 1, 6);
      const bw = (W - gap * (N + 1)) / N, bh = H - gap * 2;
      D.bar.setAttribute('viewBox', `0 0 ${W} ${H}`);
      let out = '';
      const rx = n1(Math.min(3, bw * .2));
      for (let i = 0; i < N; i++) {
        const x = n1(gap + i * (bw + gap)), col = `hsl(${Math.round(N > 1 ? i / (N - 1) * 280 : 120)} 82% 56%)`;
        out += `<rect x="${x}" y="${n1(gap)}" width="${n1(bw)}" height="${n1(bh)}" rx="${rx}" fill="currentColor" opacity=".07"/>`;
        if (i < full) out += `<g class="blk${i === newIdx ? ' blk-new' : ''}" data-i="${i}"><rect x="${x}" y="${n1(gap)}" width="${n1(bw)}" height="${n1(bh)}" rx="${rx}" fill="${col}"/><rect x="${x}" y="${n1(gap)}" width="${n1(bw)}" height="${n1(bh * .3)}" rx="${rx}" fill="#fff" opacity=".3"/></g>`;
        else if (i === full && part > 0) out += `<rect class="half" x="${x}" y="${n1(gap)}" width="${n1(bw * part)}" height="${n1(bh)}" fill="${col}"/>`;
      }
      D.bar.innerHTML = out;
      D.bar.style.color = 'var(--ink)';
    }
    // The percent fits again when it gains or loses a digit, so 100% is never cut off.
    function setPct(v) {
      shown.pct = v;
      const s = Math.round(v) + '%', grew = s.length !== D.pct.textContent.length;
      D.pct.textContent = s;
      if (grew && G.dl) fitOne(D.pct, G.dl.progH * .8);
    }
    function setCells(n, cursor) { shown.cells = n; D.ic.innerHTML = iconSvg(iconKey(), n, cursor); }
    // What's being installed. A cheer such as You did it! is a secret until it's done, and so are words too long to read here.
    function setName(k = S.count) {
      const name = k >= S.goal ? C.reward() : secret ? '' : C.prize(), put = hide => { D.nm.textContent = hide ? '? ? ?' : name; D.nm.classList.toggle('secret', hide); };
      put(!name);
      if (name && G.dl && D.nm.clientWidth && C.fit(D.nm, Math.min(G.dl.nmH * .62, 120), 9) < 10) put(true);
    }
    function setStatus(key, animate) {
      const txt = statusStr(key);
      if (D.st.textContent === txt) return;
      D.st.textContent = txt;
      if (animate && !S.rm && !D.st.hidden) { D.st.classList.remove('swap'); void D.st.offsetWidth; D.st.classList.add('swap'); }
      fitOne(D.st, G.dl.stH * .8);
    }
    function fitOne(el, max) { if (!el.hidden && el.clientWidth) C.fit(el, Math.max(9, max), 9); }
    function fitDialog() {
      const L = G.dl;
      if (L.tbH) C.fit(D.tt, L.tbH * .56, 9);
      fitOne(D.lab, L.labH * .82);
      fitOne(D.nm, Math.min(L.nmH * .62, 120));
      fitOne(D.st, L.stH * .8);
      fitOne(D.pct, L.progH * .8);
      fitOne(D.cnt, L.footH * .62);
      fitOne(D.cancel, L.footH * .5);
    }
    function fitReward() {
      const L = G.rl;
      if (L.tbH) C.fit(R.tt, L.tbH * .56, 9);
      if (!R.nm.clientWidth) return;
      R.nm.textContent = C.reward();
      const small = C.fit(R.nm, Math.min(R.nm.clientHeight * .5, 150), 9) < 11;
      if (small) R.nm.textContent = '';
      C.banner(small);
      if (L.okH) C.fit(R.ok, L.okH * .78, 9);
    }
    function drawTexts(k) {
      D.tt.textContent = t('installing.title');
      D.lab.textContent = t('installing.installing');
      setName(k);
      D.st.textContent = statusStr(statusKey(k));
      D.cnt.textContent = t('of', { n: k, goal: S.goal });
      D.cancel.textContent = t('installing.cancel');
      setPct(pctAt(k));
      R.tt.textContent = t('installing.done');
      R.okt.textContent = t('installing.done');
    }
    function drawStatic() {
      if (!G.d) return;
      tok++;
      payoffOn = false;
      wheelA = 0; wh.style.transform = '';
      clearFx();
      [dlg, rw, R.box, D.bar].forEach(el => el.getAnimations({ subtree: true }).filter(a => !(a instanceof CSSAnimation)).forEach(a => a.cancel()));
      const k = S.count, done = k === S.goal;
      dlg.hidden = done; rw.hidden = !done;
      drawTexts(k);
      drawBar(k);
      setCells(cellsAt(k), !done && k > 0);
      R.ic.innerHTML = iconSvg(iconKey(), 256, false);
      R.box.classList.toggle('live', done);
      pose(done ? 'party' : k === S.goal - 1 && k > 0 ? 'look' : 'side');
      syncSeed(k); syncShine(k);
      ham.classList.remove('run');
      hq.style.display = 'none';
      if (!dlg.hidden) fitDialog();
      if (!rw.hidden) fitReward();
      if (done) C.showAgain(0);
    }
    function clearFx() { fx.innerHTML = ''; const sp = wire.querySelector('#spark'); if (sp) sp.style.display = 'none'; }

    // ---- Sounds: 8-bit blips, a squeaky wheel, a crunchy disk, a fanfare ----
    const sq = (f, at = 0, dur = .08, vol = .03, f2) => C.snd.tone({ f, f2, type: 'square', at, dur, vol, lp: 2600 });
    function squeak() { [0, .17, .34].forEach((a, i) => C.snd.tone({ f: 1800 + i * 120, f2: 2300 + i * 120, type: 'triangle', at: a, dur: .06, vol: .02 })); }
    function blip(k) { sq(330 * Math.pow(2, k / S.goal * 1.5), 0, .07, .035); }
    function disk() { for (let i = 0; i < 9; i++) C.snd.noise({ freq: 700 + ((i * 337) % 1600), q: 3, dur: .035, vol: .05, at: i * .07 }); }
    function click(at = 0) { C.snd.noise({ freq: 4200, q: 1.2, dur: .018, vol: .09, at }); }
    function fanfare() {
      [[523.3, 0], [659.3, .1], [784, .2], [1046.5, .3], [784, .45], [1046.5, .55]].forEach(([f, a]) => sq(f, a, .12, .04));
      [1046.5, 1318.5, 1568].forEach(f => sq(f, .7, .55, .028));
      C.snd.bell(2093, { at: .7, vol: .04, dur: 1.4 });
    }

    // ---- One step ----
    function stepFwd(from, to) {
      const my = ++tok;
      clearFx();
      dlg.hidden = false; rw.hidden = true;
      drawTexts(from);
      drawBar(from);
      setCells(cellsAt(from), from > 0);
      pose('side'); syncSeed(from);
      D.cnt.textContent = t('of', { n: to, goal: S.goal });
      if (S.rm) {
        drawBar(to); setPct(pctAt(to)); setCells(cellsAt(to), true); setStatus(statusKey(to), false);
        pose(to === S.goal - 1 ? 'look' : 'side'); syncSeed(to); syncShine(to);
        fitDialog(); blip(to); C.busy(60);
        return;
      }
      C.busy(900);
      spin(360, 760); run(720); squeak();
      setTimeout(() => { if (my === tok) zap(); }, 120);
      setTimeout(() => {
        if (my !== tok) return;
        drawBar(to, 0, to - 1);
        D.bar.querySelectorAll('.blk-new').forEach(b => b.animate([{ transform: 'translateY(-160%) scale(.8, 1.2)', opacity: 0 }, { transform: 'translateY(0) scale(1.15, .8)', opacity: 1, offset: .7 }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.4,0,.6,1)' }));
        blip(to);
        const p0 = shown.pct, p1 = pctAt(to), c0 = shown.cells, c1 = cellsAt(to);
        tween(380, k => { if (my !== tok) return; setPct(p0 + (p1 - p0) * k); setCells(Math.round(c0 + (c1 - c0) * k), true); });
        setStatus(statusKey(to), true);
        syncSeed(to); syncShine(to);
      }, 470);
      setTimeout(() => { if (my === tok && to === S.goal - 1) pose('look'); }, 820);
    }
    function stepBack(from, to) {
      const my = ++tok;
      if (from === S.goal) { drawStatic(); sq(440, 0, .12, .03, 260); if (!S.rm) { spin(-120, 500); } puzzled(); return; }
      clearFx();
      drawTexts(to);
      pose('side'); syncSeed(to); syncShine(to);
      sq(440, 0, .12, .03, 260);
      if (S.rm) { drawBar(to); setCells(cellsAt(to), to > 0); fitDialog(); puzzled(); C.busy(60); return; }
      // The last block pops out and falls away.
      drawBar(from);
      const last = D.bar.querySelector(`g[data-i="${from - 1}"]`);
      if (last) {
        last.style.transformBox = 'fill-box'; last.style.transformOrigin = 'center';
        last.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-120%) rotate(-25deg) scale(.8)', opacity: 0 }], { duration: 300, easing: 'ease-in', fill: 'forwards' });
      }
      const p0 = shown.pct, p1 = pctAt(to), c0 = shown.cells, c1 = cellsAt(to);
      tween(300, k => { if (my !== tok) return; setPct(p0 + (p1 - p0) * k); setCells(Math.round(c0 + (c1 - c0) * k), to > 0); }).then(() => { if (my === tok) { drawBar(to); fitDialog(); } });
      spin(-140, 520); puzzled();
      C.busy(560);
    }

    // ---- The payoff ----
    async function payoff(from) {
      const my = ++tok, alive = () => my === tok;
      payoffOn = true;
      clearFx();
      if (S.rm) { drawStatic(); fanfare(); return; }
      C.busy(4600);
      dlg.hidden = false; rw.hidden = true;
      drawTexts(from);
      D.cnt.textContent = t('of', { n: S.count, goal: S.goal });
      drawBar(from); setCells(cellsAt(from), true);
      pose('side'); ham.dataset.seed = '0'; syncShine(from);
      // Race to 99%.
      spin(900, 1500); run(1400); squeak(); setTimeout(() => { if (alive()) zap(); }, 100);
      setStatus('almost', true);
      const p0 = shown.pct, c0 = shown.cells;
      for (let i = 0; i < 3; i++) sq(500 + i * 120, i * .1, .06, .03);
      await tween(600, k => { if (!alive()) return; setPct(p0 + (99 - p0) * k); setCells(Math.round(c0 + (250 - c0) * k), true); });
      if (!alive()) return;
      drawBar(S.goal - 1, .5);
      // Stuck at 99% while the disk crunches.
      disk();
      await sleep(800);
      if (!alive()) return;
      // Clunk.
      drawBar(S.goal); setPct(100); setCells(256, false); setStatus('done', true); syncShine(S.goal);
      setName(S.goal); fitOne(D.nm, Math.min(G.dl.nmH * .62, 120));
      D.barbox.classList.remove('flash'); void D.barbox.offsetWidth; D.barbox.classList.add('flash');
      sq(180, 0, .09, .05); C.snd.bell(1318.5, { at: .05, vol: .06 });
      await sleep(520);
      if (!alive()) return;
      // The dialog closes. The new icon lands on the desktop.
      const d = G.d, isz = clamp(Math.min(d.w, d.h) * .36, 40, 260);
      await dlg.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.9)', opacity: 0 }], { duration: 200, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
      if (!alive()) return;
      dlg.hidden = true;
      dlg.getAnimations().forEach(a => a.cancel());
      const ic = document.createElement('div');
      ic.className = 'dicon';
      const lblF = clamp(isz * .19, 10, 44);
      ic.style.width = px(Math.min(d.w, isz * 2.2));
      ic.innerHTML = `<div class="dic" style="width:${px(isz)};height:${px(isz)}"><svg viewBox="0 0 16 16" shape-rendering="crispEdges" style="width:100%;height:100%;display:block">${iconSvg(iconKey(), 256, false)}</svg></div><div class="dl" style="font-size:${px(lblF)}">${esc(C.reward())}</div>`;
      const icx = d.x + d.w / 2, icy = d.y + d.h / 2 - lblF * .6;
      ic.style.left = px(icx - Math.min(d.w, isz * 2.2) / 2); ic.style.top = px(icy - isz / 2);
      fx.appendChild(ic);
      ic.animate([{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: .7 }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
      sq(660, 0, .06, .03); sq(990, .07, .08, .03);
      await sleep(380);
      if (!alive()) return;
      // The pointer comes in and double-clicks it.
      const cz = clamp(isz * .42, 18, 64);
      const cur = sv('svg', { class: 'cur', viewBox: '0 0 12 19', width: cz * .64, height: cz });
      cur.innerHTML = '<path d="M1 1v15l3.6-3.4 2.6 5.6 2.4-1.1-2.6-5.5H12Z" fill="#fff" stroke="#111" stroke-width="1.1" stroke-linejoin="round"/>';
      fx.appendChild(cur);
      const tx = icx + isz * .1, ty = icy + isz * .05;
      await cur.animate([{ transform: `translate(${G.w + 10}px, ${G.h * .85}px)` }, { transform: `translate(${tx}px, ${ty}px)` }], { duration: 420, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' }).finished.catch(() => {});
      if (!alive()) return;
      for (let i = 0; i < 2; i++) {
        click();
        const rg = document.createElement('div'); rg.className = 'ring';
        const rs = cz * .9; rg.style.width = rg.style.height = px(rs); rg.style.left = px(tx - rs / 2); rg.style.top = px(ty - rs / 2);
        fx.appendChild(rg);
        rg.animate([{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1.4)', opacity: 0 }], { duration: 300, easing: 'ease-out', fill: 'forwards' });
        if (i === 0) ic.classList.add('sel');
        await sleep(150);
        if (!alive()) return;
      }
      await sleep(120);
      if (!alive()) return;
      // The reward opens: zoom rectangles from the icon out to its window.
      const from0 = { x: icx - isz / 2, y: icy - isz / 2, w: isz, h: isz };
      for (let i = 1; i <= 5; i++) {
        const k = i / 5, z = document.createElement('div'); z.className = 'zr';
        place(z, from0.x + (d.x - from0.x) * k, from0.y + (d.y - from0.y) * k, from0.w + (d.w - from0.w) * k, from0.h + (d.h - from0.h) * k);
        z.style.opacity = '0'; fx.appendChild(z);
        z.animate([{ opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 0 }], { duration: 260, delay: i * 45, fill: 'forwards' });
      }
      sq(392, 0, .05, .025, 784);
      await sleep(330);
      if (!alive()) return;
      fx.innerHTML = '';
      rw.hidden = false;
      fitReward();
      R.box.classList.remove('live');
      rw.animate([{ transform: 'scale(.94)', opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' });
      R.box.animate([{ transform: 'scale(.4) rotate(-12deg)' }, { transform: 'scale(1.15) rotate(4deg)', offset: .65 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
      pose('party');
      if (G.hamOn) cheerWrap.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-26px)', offset: .45 }, { transform: 'translateY(0)' }], { duration: 520, easing: 'ease-out', composite: 'add' });
      fanfare();
      confetti();
      await sleep(560);
      if (!alive()) return;
      R.box.classList.add('live');
      payoffOn = false;
      C.showAgain(250);
    }
    const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    function confetti(n = 46, small) {
      if (S.rm) return;
      const r = R.box.getBoundingClientRect(), wr = win.getBoundingClientRect();
      const cx = r.left - wr.left + r.width / 2, cy = r.top - wr.top + r.height / 2;
      const sz = clamp(Math.min(G.w, G.h) * .022, 4, 18), rnd = C.rng(S.goal * 31 + n);
      for (let i = 0; i < n; i++) {
        const p = document.createElement('div'); p.className = 'cf';
        const s2 = sz * (.6 + rnd() * .8);
        p.style.width = p.style.height = px(s2);
        p.style.background = `hsl(${Math.round(rnd() * 360)} 85% 58%)`;
        fx.appendChild(p);
        const a = rnd() * Math.PI * 2, v = (small ? .25 : .5) * Math.min(G.w, G.h) * (.4 + rnd() * .8);
        const dx = Math.cos(a) * v, dy = Math.sin(a) * v - v * .4, fall = Math.min(G.w, G.h) * (small ? .3 : .6);
        const kf = [];
        for (let j = 0; j <= 6; j++) { const k = j / 6; kf.push({ transform: `translate(${n1(cx + dx * (1 - Math.pow(1 - k, 2)))}px, ${n1(cy + dy * (1 - Math.pow(1 - k, 2)) + fall * k * k)}px) rotate(${Math.round(k * 400 * (rnd() - .5) * 2)}deg)`, opacity: k < .7 ? 1 : 1 - (k - .7) / .3 }); }
        p.animate(kf, { duration: 1100 + rnd() * 700, easing: 'linear', fill: 'forwards' }).onfinish = () => p.remove();
      }
    }

    return {
      layout,
      // (Too small for the reward's own window: the banner goes under its picture.)
      rewardBox: (w, h) => ({ x: w * .05, y: h, w: w * .9, h: 0 }),
      render(o) {
        if (o.reason === 'again') {
          drawStatic();
          if (!S.rm) {
            C.busy(700);
            dlg.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.03)', opacity: 1, offset: .7 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
            sq(523.3, 0, .06, .03); sq(784, .08, .08, .03);
          }
          return;
        }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { payoff(o.from); return; }
        if (o.dir > 0) stepFwd(o.from, o.to); else stepBack(o.from, o.to);
      },
      bump(dir) {
        if (dir > 0 && S.count === S.goal && !payoffOn && !S.rm) {
          confetti(18, true); sq(784, 0, .06, .03); sq(1046.5, .07, .08, .03);
          if (G.hamOn) cheerWrap.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-18px)', offset: .45 }, { transform: 'translateY(0)' }], { duration: 420, easing: 'ease-out', composite: 'add' });
        }
      },
      theme() { drawStatic(); },
      motion() { drawStatic(); },
      state() {
        return { icon: iconKey(), done: !rw.hidden, pose: ham.dataset.pose, pct: Math.round(shown.pct), cells: shown.cells, name: D.nm.textContent };
      }
    };
  }
});
