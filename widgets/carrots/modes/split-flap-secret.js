/*
 * Split-flap secret.
 * A train-station departure board hangs on a tiled wall. Its flaps hide the class's next stop, a secret reward.
 * Each tap clatters one or two letters into place, in a mixed order so readers race to guess. Blank flaps show
 * the shape of each word. A station pigeon hops along the top of the board to each new letter and pecks it.
 * One step before the goal the pigeon fidgets and the last flaps twitch. At the goal the station chime plays,
 * the sign flips to "We're here!", a wave of flaps turns the whole board into one big picture of the reward,
 * and a second wave flips back to the message in yellow. The picture stays on the small flap by the sign.
 * Ready-made secrets come in all four languages, so it works with no typing. Any font with Cyrillic works,
 * since the split is drawn, not in the font. Words wrap by whole words and the flaps size to fill the window.
 * Reduce motion shows each letter with no clatter, and the goal with no waves.
 */
Carrots.mode({
  key: 'split-flap-secret',
  css: `
    /* ---- Split-flap secret ---- */
    :root {
      --flapfont: "Arial Narrow", "Roboto Condensed", "Liberation Sans Narrow", "DejaVu Sans Condensed", "Helvetica Neue", Arial, "Noto Sans", system-ui, sans-serif;
      --wall-1: #f6f2ea; --wall-2: #e8e1d3; --grout: rgba(122, 104, 78, .13);
      --case: #1f3d35; --case-2: #15302a; --rim: #b99b57; --rivet: #e2c886; --rod: #9a9488; --rod-2: #6f6a60;
      --flap: #f7f2e6; --flap-2: #e8e0cd; --ink: #191b1d; --off: #2c4b43; --off-2: #25433b; --split: rgba(10, 20, 16, .55); --pin: #0d1714;
      --gold: #ffd23f; --gold-2: #f2bd16; --gold-ink: #1e1606;
      --sign: #f4ecd6; --sign-here: #ffd23f; --rule: rgba(244, 236, 214, .16);
      --shadow-b: rgba(40, 30, 10, .28);
    }
    :root[data-dark="1"] {
      --wall-1: #1f222a; --wall-2: #121419; --grout: rgba(255, 255, 255, .045);
      --case: #0e0f12; --case-2: #08090b; --rim: #454a54; --rivet: #6b717d; --rod: #4c515b; --rod-2: #31353c;
      --flap: #393c44; --flap-2: #2e3138; --ink: #faf5e8; --off: #17181c; --off-2: #131417; --split: rgba(0, 0, 0, .8); --pin: #000;
      --sign: #f4ecd6; --sign-here: #ffd23f; --rule: rgba(244, 236, 214, .12);
      --shadow-b: rgba(0, 0, 0, .55);
    }
    #win {
      background:
        linear-gradient(var(--grout) 1px, transparent 1px) 0 0 / 100% var(--wt, 28px),
        linear-gradient(90deg, var(--grout) 1px, transparent 1px) 0 0 / calc(var(--wt, 28px) * 2) 100%,
        linear-gradient(180deg, var(--wall-1), var(--wall-2));
    }
    .rod { position: absolute; top: 0; z-index: 1; background: linear-gradient(90deg, var(--rod-2), var(--rod) 45%, var(--rod-2)); border-radius: 0 0 2px 2px; }
    .rod[hidden] { display: none; }
    #board {
      position: absolute; z-index: 2; box-sizing: border-box; border-radius: var(--br, 10px);
      border: var(--rimw, 3px) solid var(--rim);
      background:
        radial-gradient(circle, var(--rivet) 0 var(--rv, 2.5px), transparent calc(var(--rv, 2.5px) + .6px)) left var(--rvp, 5px) top var(--rvp, 5px) / calc(var(--rv, 2.5px) * 2 + 2px) calc(var(--rv, 2.5px) * 2 + 2px) no-repeat,
        radial-gradient(circle, var(--rivet) 0 var(--rv, 2.5px), transparent calc(var(--rv, 2.5px) + .6px)) right var(--rvp, 5px) top var(--rvp, 5px) / calc(var(--rv, 2.5px) * 2 + 2px) calc(var(--rv, 2.5px) * 2 + 2px) no-repeat,
        radial-gradient(circle, var(--rivet) 0 var(--rv, 2.5px), transparent calc(var(--rv, 2.5px) + .6px)) left var(--rvp, 5px) bottom var(--rvp, 5px) / calc(var(--rv, 2.5px) * 2 + 2px) calc(var(--rv, 2.5px) * 2 + 2px) no-repeat,
        radial-gradient(circle, var(--rivet) 0 var(--rv, 2.5px), transparent calc(var(--rv, 2.5px) + .6px)) right var(--rvp, 5px) bottom var(--rvp, 5px) / calc(var(--rv, 2.5px) * 2 + 2px) calc(var(--rv, 2.5px) * 2 + 2px) no-repeat,
        linear-gradient(180deg, var(--case), var(--case-2));
      box-shadow: 0 var(--bsh, 10px) calc(var(--bsh, 10px) * 2.4) var(--shadow-b);
    }
    #head { position: absolute; display: flex; align-items: center; gap: var(--hg, 8px); border-bottom: 1px solid var(--rule); box-sizing: border-box; }
    #head[hidden] { display: none; }
    #headText {
      flex: 1 1 auto; min-width: 0; height: 100%; display: flex; align-items: center; white-space: nowrap; overflow: hidden;
      color: var(--sign); font-weight: 750; letter-spacing: .02em; transform-origin: 50% 50%;
    }
    #headText.here { color: var(--sign-here); }
    #grid { position: absolute; }
    #count {
      position: absolute; z-index: 5; box-sizing: border-box; border-radius: 8px; overflow: hidden; pointer-events: none;
      display: flex; align-items: center; white-space: nowrap;
      background: linear-gradient(180deg, var(--case), var(--case-2)); border: 2px solid var(--rim);
    }
    #count .word { color: var(--sign); font-weight: 750; line-height: 1.3; }
    #count[hidden] { display: none; }
  
    /* A flap. Four halves: the still top and bottom, and the two that fall. */
    .tile { position: absolute; perspective: calc(var(--th) * 5); }
    .tile .h { position: absolute; left: 0; right: 0; height: 50%; overflow: hidden; }
    .tile .h.t { top: 0; border-radius: var(--tr) var(--tr) 0 0; }
    .tile .h.b { top: 50%; border-radius: 0 0 var(--tr) var(--tr); }
    .tile .f {
      position: absolute; left: 0; right: 0; height: 200%; display: flex; align-items: center; justify-content: center;
      font-family: var(--flapfont); font-weight: 700; color: var(--ink); background: var(--flap); overflow: hidden;
    }
    .tile .h.t .f { top: 0; }
    .tile .h.b .f { top: -100%; background: var(--flap-2); }
    .tile .f span { display: block; line-height: 1; white-space: pre; }
    .tile .fl { display: none; z-index: 2; backface-visibility: hidden; }
    .tile .h.t.fl { transform-origin: 50% 100%; }
    .tile .h.b.fl { transform-origin: 50% 0; }
    .tile .h.t.fl .f.ch, .tile .h.t.fl .f.blank { background: linear-gradient(180deg, var(--flap), var(--flap-2)); }
    .tile::after { content: ""; position: absolute; left: 0; right: 0; top: 50%; height: var(--sl, 1px); margin-top: calc(var(--sl, 1px) / -2); background: var(--split); z-index: 3; }
    .tile::before {
      content: ""; position: absolute; z-index: 3; top: 50%; left: -1px; right: -1px; height: calc(var(--th) * .1); margin-top: calc(var(--th) * -.05);
      background: linear-gradient(90deg, var(--pin) 0 var(--pw, 2px), transparent var(--pw, 2px) calc(100% - var(--pw, 2px)), var(--pin) calc(100% - var(--pw, 2px)));
    }
    .tile .f.off { background: var(--off); }
    .tile .h.b .f.off { background: var(--off-2); }
    .tile .f.gold { background: var(--gold); color: var(--gold-ink); }
    .tile .h.b .f.gold { background: var(--gold-2); }
    .tile .h .f.pic, .tile .h.b .f.pic, .tile .h.t.fl .f.pic { background: var(--flap) var(--pic) no-repeat; background-size: var(--gw) var(--gh); }
    .tile .f.q { color: var(--ink); opacity: .85; }
    .tile .f.icon svg { width: 84%; height: 84%; display: block; }
    .tile .f.icon { background: var(--flap); }
  
    /* The pigeon */
    #pigeon { position: absolute; z-index: 6; overflow: visible; pointer-events: none; }
    #pigeon[hidden] { display: none; }
    #pigeon .head { transform-box: view-box; transform-origin: 66px 48px; }
    #pigeon .wing { transform-box: view-box; transform-origin: 32px 54px; }
    #pigeon .all { transform-box: view-box; transform-origin: 54px 97px; }
    #pigeon .heart { opacity: 0; transform-box: fill-box; transform-origin: center; }
    #pigeon.idle .head { animation: pgLook 6s ease-in-out infinite; }
    @keyframes pgLook { 0%, 66%, 100% { transform: none; } 72% { transform: rotate(-9deg); } 82% { transform: rotate(8deg); } 90% { transform: none; } }
    #pigeon.eager .head { animation: pgBob .5s ease-in-out infinite; }
    #pigeon.eager .all { animation: pgPuff 1s ease-in-out infinite; }
    @keyframes pgBob { 0%, 100% { transform: none; } 50% { transform: translate(5px, 3px) rotate(7deg); } }
    @keyframes pgPuff { 0%, 100% { transform: none; } 50% { transform: scale(1.06, 1.09); } }
    #pigeon.party .wing { animation: pgFlap .3s ease-in-out 10 alternate; }
    #pigeon.party .all { animation: pgDance .6s ease-in-out 5; }
    @keyframes pgFlap { from { transform: none; } to { transform: rotate(-42deg); } }
    @keyframes pgDance { 0%, 100% { transform: none; } 50% { transform: translateY(-12px); } }
    #pigeon.happy .heart { opacity: 1; animation: pgHeart 2.4s ease-in-out infinite; }
    @keyframes pgHeart { 0%, 100% { transform: translateY(0) scale(1); } 50% { transform: translateY(-6px) scale(1.12); } }
    body.rm #pigeon *, body.rm #pigeon.happy .heart { animation: none !important; }
    body.rm #pigeon.happy .wing { transform: rotate(-24deg); }
  `,
  html: `
    <div class="rod" id="rodL" hidden></div><div class="rod" id="rodR" hidden></div>
    <div id="board" role="img">
      <div id="head"><div id="logoBox"></div><div id="headText"></div></div>
      <div id="grid"></div>
    </div>
    <svg id="pigeon" viewBox="0 0 108 100" aria-hidden="true" hidden></svg>
    <div id="count" aria-hidden="true"></div>
  `,
  start(C) {
    'use strict';
    const { S, t, h, clamp, sleep } = C;
    const MAXLEN = 28;
    const $ = id => document.getElementById(id);
    const win = $('win'), board = $('board'), head = $('head'), headText = $('headText'), logoBox = $('logoBox'), grid = $('grid');
    const pg = $('pigeon'), countEl = $('count'), rodL = $('rodL'), rodR = $('rodR');
    const isLetter = ch => /[\p{L}\p{N}]/u.test(ch);
    const n1 = v => Math.round(v * 10) / 10;

    // ---- The pictures: one for a ready-made reward, and a star for the rest. Drawn in a 100 x 100 box. ----
    function star(x, y, r, fill) { return `<path d="M${x},${y - r} Q${x + r * .2},${y - r * .2} ${x + r},${y} Q${x + r * .2},${y + r * .2} ${x},${y + r} Q${x - r * .2},${y + r * .2} ${x - r},${y} Q${x - r * .2},${y - r * .2} ${x},${y - r}Z" fill="${fill}"/>`; }
    const ICONS = {
      pajamas: { rays: ['#2b3d8f', '#3a4fae'], art: () =>
        star(80, 30, 6, '#fff3b0') + star(14, 16, 4, '#fff3b0') + star(88, 60, 3.5, '#fff3b0') +
        '<path d="M60,12 C32,14 14,36 16,60 C18,84 42,98 68,92 C78,90 86,84 90,78 C64,82 44,66 42,46 C40,30 48,18 60,12Z" fill="#ffe27a" stroke="#d9ae2e" stroke-width="2"/>' +
        '<path d="M40,24 C46,10 62,4 78,6 L86,4 L82,14 C70,14 54,18 46,30Z" fill="#5b8cff"/><path d="M50,20 C58,13 68,10 78,10" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/><circle cx="86" cy="5" r="6" fill="#fff"/>' +
        '<path d="M24,52 Q31,58 38,52" stroke="#8a6512" stroke-width="3.2" fill="none" stroke-linecap="round"/><circle cx="29" cy="64" r="4.5" fill="#ff9f80" opacity=".7"/>' +
        '<path d="M30,72 Q36,77 42,72" stroke="#8a6512" stroke-width="3" fill="none" stroke-linecap="round"/>' +
        '<path d="M60,40 h10 l-10,10 h10 M74,24 h7 l-7,7 h7" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' },
      recess: { rays: ['#4fb860', '#6cc97b'], art: () =>
        '<path d="M4,40 h16 M0,54 h18 M4,68 h16" stroke="#fff" stroke-width="5" stroke-linecap="round"/>' +
        '<circle cx="58" cy="54" r="36" fill="#ff5a52" stroke="#c83a33" stroke-width="2.5"/>' +
        '<path d="M30,32 C48,46 66,66 84,78 M58,18 C48,40 48,70 62,90" stroke="#c83a33" stroke-width="3.5" fill="none" stroke-linecap="round"/>' +
        '<ellipse cx="44" cy="38" rx="12" ry="7" fill="#fff" opacity=".45" transform="rotate(-30 44 38)"/>' },
      dance: { rays: ['#a645d4', '#c466ec'], art: () => {
        let o = '<line x1="50" y1="0" x2="50" y2="16" stroke="#4b4f5a" stroke-width="3"/><circle cx="50" cy="54" r="36" fill="#b9c3d6"/>';
        const cols = ['#eef2fa', '#a9b5cb', '#8b9bb6', '#ffffff', '#d7deeb', '#ffd6f4', '#cfe9ff'];
        let k = 0;
        for (let y = 20; y < 90; y += 8.5) for (let x = 16; x < 86; x += 8.5) {
          const cx = x + 4.25, cy = y + 4.25;
          if (Math.hypot(cx - 50, cy - 54) < 33) o += `<rect x="${n1(x + .7)}" y="${n1(y + .7)}" width="7.1" height="7.1" rx="1" fill="${cols[(k++ * 5 + (x | 0)) % cols.length]}"/>`;
        }
        return o + '<circle cx="50" cy="54" r="36" fill="none" stroke="#7d8aa3" stroke-width="2.5"/>' + star(86, 22, 8, '#fff4a8') + star(12, 30, 6, '#fff4a8') + star(88, 86, 5, '#ffd6f4') + star(10, 82, 7, '#fff4a8');
      } },
      movie: { rays: ['#ffad1f', '#ffc44d'], art: () => {
        let o = '';
        [[30, 40, 9], [42, 31, 10], [56, 29, 10], [69, 35, 9], [35, 24, 8], [51, 19, 9], [64, 22, 8], [76, 43, 7], [24, 46, 7]].forEach(([x, y, r]) => { o += `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff7dc" stroke="#e7c46c" stroke-width="2"/>`; });
        o += '<path d="M22,44 L78,44 L70,95 L30,95Z" fill="#fff"/>';
        [[22, 30, 29, 34], [41, 48, 41, 47], [59, 66, 53, 58], [74, 78, 66, 70]].forEach(([a, b, c, d]) => { o += `<path d="M${a},44 L${b},44 L${d},95 L${c},95Z" fill="#e53935"/>`; });
        return o + '<rect x="19" y="41" width="62" height="7" rx="2" fill="#c62828"/>';
      } },
      star: { rays: ['#ff6ea2', '#ff92ba'], art: () =>
        '<path d="M50,8 L61,38 L93,39 L68,58 L77,90 L50,72 L23,90 L32,58 L7,39 L39,38Z" fill="#ffd23f" stroke="#eaa400" stroke-width="3" stroke-linejoin="round"/>' +
        '<circle cx="42" cy="50" r="4" fill="#3a2a10"/><circle cx="58" cy="50" r="4" fill="#3a2a10"/><circle cx="43.4" cy="48.6" r="1.3" fill="#fff"/><circle cx="59.4" cy="48.6" r="1.3" fill="#fff"/>' +
        '<path d="M42,60 Q50,67 58,60" stroke="#3a2a10" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="35" cy="58" r="3.6" fill="#ff8f8f" opacity=".7"/><circle cx="65" cy="58" r="3.6" fill="#ff8f8f" opacity=".7"/>' }
    };

    // ---- The pigeon, facing right, feet on y = 97 ----
    const FEET = 54 / 108;
    pg.innerHTML = `<defs><linearGradient id="pgNeck" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5fc196"/><stop offset=".55" stop-color="#4aa8a0"/><stop offset="1" stop-color="#8e63c6"/></linearGradient></defs>
      <g id="pgFace"><g class="all">
        <path d="M26,60 L4,70 L8,79 L36,70Z" fill="#5d6673"/>
        <g stroke="#e98b9b" stroke-width="3.6" stroke-linecap="round" fill="none"><path d="M47,80 L45,96 M45,96 l-6,1 M45,96 l5,1"/><path d="M61,80 L63,96 M63,96 l-5,1 M63,96 l6,1"/></g>
        <path d="M20,62 C20,44 38,34 58,35 C78,36 88,48 86,63 C84,78 68,85 50,84 C32,83 20,76 20,62Z" fill="#a6afbc" stroke="#6b7482" stroke-width="2"/>
        <ellipse cx="62" cy="68" rx="19" ry="11" fill="#c0c8d3"/>
        <g class="wing"><path d="M26,55 C34,43 58,43 72,53 C66,67 46,73 26,67Z" fill="#8a93a2" stroke="#6b7482" stroke-width="1.6"/><path d="M38,59 L62,56 M34,65 L58,62" stroke="#3f4650" stroke-width="4" stroke-linecap="round"/></g>
        <g class="head">
          <path d="M60,46 C60,33 68,25 79,26 C89,28 92,38 88,48 C82,56 64,57 60,46Z" fill="url(#pgNeck)"/>
          <circle cx="81" cy="22" r="12.5" fill="#97a1af" stroke="#6b7482" stroke-width="1.6"/>
          <path d="M92,19 L105,23.5 L92,27Z" fill="#3b4049"/><ellipse cx="94" cy="19.8" rx="3.2" ry="2.1" fill="#f1efe9"/>
          <circle cx="84.5" cy="18.5" r="4.4" fill="#f39a2b"/><circle cx="85.2" cy="18.5" r="2.2" fill="#15171a"/><circle cx="86.1" cy="17.4" r=".9" fill="#fff"/>
          <ellipse cx="78" cy="29" rx="4.2" ry="2.6" fill="#ff9fb0" opacity=".65"/>
        </g>
        <path class="heart" d="M84,-2 C76,-10 66,-2 74,8 L84,16 L94,8 C102,-2 92,-10 84,-2Z" fill="#ff6f91"/>
      </g></g>`;
    const pgFace = pg.querySelector('#pgFace'), pgHead = pg.querySelector('.head');

    // ---- State ----
    let seed = 7;            // the letters' order, and how each flap spins
    let M = null;            // the message model
    let tiles = [], logo = null, cnt = [];
    let geo = { w: 0, h: 0 };
    let pgX = 0, pgDir = 1, picOn = false, arrived = false, twitchT = 0, here = false;
    const mctx = document.createElement('canvas').getContext('2d');
    let flapFam = '', capOff = 0;
    const wCache = new Map();

    const iconKey = () => (ICONS[C.rewardKey()] ? C.rewardKey() : 'star');
    function msgText() {
      const caps = v => v.replace(/\s+/g, ' ').trim().slice(0, MAXLEN).trim().toLocaleUpperCase(S.lang), s = caps(C.reward());
      return [...s].some(isLetter) ? s : caps(t('reward.youDidIt'));   // (a reward with no letter to turn over)
    }

    // The order letters flip in. Mixed: every word gets a letter early, then round and round, so readers can guess.
    function makeOrder(cells, letterIdx) {
      if (C.opt('order') === 'inorder') return letterIdx.slice();
      const r = C.rng(seed * 7919 + letterIdx.length * 31 + 3);
      const words = [];
      let cur = null, prevEnd = -2;
      letterIdx.forEach(i => { const c = cells[i]; if (!cur || c.r !== cells[prevEnd].r || c.c !== cells[prevEnd].c + 1) { cur = []; words.push(cur); } cur.push(i); prevEnd = i; });
      words.forEach(w => { for (let i = w.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [w[i], w[j]] = [w[j], w[i]]; } });
      const out = [];
      while (words.some(w => w.length)) {
        const live = words.filter(w => w.length);
        for (let i = live.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [live[i], live[j]] = [live[j], live[i]]; }
        live.forEach(w => out.push(w.shift()));
      }
      return out;
    }
    // How many letters show after k steps. The last one or two always wait for the goal.
    function shownAt(k) {
      const L = M.order.length;
      if (k >= S.goal) return L;
      return Math.max(0, Math.min(L - 1, Math.round(k * L / S.goal)));
    }
    const shownSet = k => new Set(M.order.slice(0, shownAt(k)));

    // ---- Wrapping the words into rows of flaps ----
    function wrap(words, cols) {
      const lines = []; let cur = '', broke = false;
      for (let w of words) {
        while ([...w].length > cols) { broke = true; if (cur) { lines.push(cur); cur = ''; } const a = [...w]; lines.push(a.slice(0, cols).join('')); w = a.slice(cols).join(''); }
        if (!w) continue;
        if (!cur) cur = w; else if ([...cur].length + 1 + [...w].length <= cols) cur += ' ' + w; else { lines.push(cur); cur = w; }
      }
      if (cur) lines.push(cur);
      return { lines, broke };
    }
    const GX = .1, GY = .16, AMIN = .6, AMAX = .78;
    function tileSize(cols, rows, W, H) {
      const wMax = W / (cols + (cols - 1) * GX), hMax = H / (rows + (rows - 1) * GY);
      const th = Math.min(hMax, wMax / AMIN), tw = Math.min(wMax, th * AMAX);
      return { th, tw };
    }
    function fitGrid(text, W, H) {
      const words = text.split(' '), len = [...text].length;
      let best = null, bestBroke = null;
      for (let cols = 1; cols <= len; cols++) {
        const { lines, broke } = wrap(words, cols);
        if (lines.length > 9) continue;
        const used = Math.max(...lines.map(l => [...l].length));
        const { th, tw } = tileSize(used, lines.length, W, H);
        const fit = { lines, cols: used, rows: lines.length, th, tw };
        if (broke) { if (!bestBroke || th > bestBroke.th + .01) bestBroke = fit; }
        else if (!best || th > best.th + .01) best = fit;
      }
      // Words stay whole. A word breaks only when whole words would make the letters too small to read.
      if (!best || (best.th * .6 < 14 && bestBroke && bestBroke.th > best.th * 1.25)) return bestBroke;
      return best;
    }

    // ---- A flap ----
    function makeTile(parent) {
      const el = h('div', { class: 'tile' });
      const mk = c => { const d = h('div', { class: 'h ' + c }), f = h('div', { class: 'f' }); d.appendChild(f); el.appendChild(d); return [d, f]; };
      const [, T] = mk('t'), [, B] = mk('b'), [ft, FT] = mk('t fl'), [fb, FB] = mk('b fl');
      parent.appendChild(el);
      return { el, T, B, FT, FB, ft, fb, cur: null, tok: 0, x: 0, y: 0, w: 10, h: 10, fs: 10 };
    }
    function placeTile(tl, x, y, w, hh, fs) {
      Object.assign(tl, { x, y, w, h: hh, fs });
      const st = tl.el.style;
      st.left = n1(x) + 'px'; st.top = n1(y) + 'px'; st.width = n1(w) + 'px'; st.height = n1(hh) + 'px'; st.fontSize = n1(fs) + 'px';
      st.setProperty('--th', n1(hh) + 'px');
      st.setProperty('--tr', n1(Math.max(1.5, w * .08)) + 'px');
      st.setProperty('--sl', n1(Math.max(1, hh * .022)) + 'px');
      st.setProperty('--pw', n1(Math.max(1.5, w * .05)) + 'px');
      [tl.T, tl.B, tl.FT, tl.FB].forEach(f => { f._key = null; });
    }
    function glyphW(ch, fs) {
      const k = ch + '|' + fs.toFixed(1);
      if (wCache.has(k)) return wCache.get(k);
      mctx.font = `700 ${fs}px ${flapFam}`;
      const w = mctx.measureText(ch).width;
      wCache.set(k, w);
      return w;
    }
    function paint(f, face, tl) {
      const k = face.k + '|' + (face.ch || '') + '|' + tl.fs;
      if (f._key === k) return;
      f._key = k;
      f.className = 'f ' + face.k;
      f.style.backgroundPosition = face.k === 'pic' ? `${n1(-tl.x)}px ${n1(-tl.y)}px` : '';
      if (face.k === 'ch' || face.k === 'gold' || face.k === 'q') {
        const sp = document.createElement('span');
        sp.textContent = face.ch;
        const room = tl.w * .86, gw = glyphW(face.ch, tl.fs), sq = gw > room ? room / gw : 1;
        sp.style.transform = `translateY(${capOff.toFixed(3)}em)` + (sq < 1 ? ` scaleX(${sq.toFixed(3)})` : '');
        f.replaceChildren(sp);
      } else if (face.k === 'icon') {
        f.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">${ICONS[face.icon].art()}</svg>`;
      } else f.replaceChildren();
    }
    const sameFace = (a, b) => a && b && a.k === b.k && (a.ch || '') === (b.ch || '') && (a.icon || '') === (b.icon || '');
    function setFace(tl, face) {
      tl.tok++;
      tl.ft.getAnimations().forEach(a => a.cancel()); tl.fb.getAnimations().forEach(a => a.cancel()); tl.ft.style.transform = '';
      tl.ft.style.display = 'none'; tl.fb.style.display = 'none';
      tl.cur = face;
      paint(tl.T, face, tl); paint(tl.B, face, tl);
    }
    // One flip: the top half falls to show the new face, then the new bottom half drops into place.
    function flip(tl, face, dur, tok) {
      const from = tl.cur || face;
      paint(tl.T, face, tl); paint(tl.B, from, tl); paint(tl.FT, from, tl); paint(tl.FB, face, tl);
      tl.ft.style.display = 'block'; tl.fb.style.display = 'block';
      tl.cur = face;
      const half = dur / 2;
      const a1 = tl.ft.animate([{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(-90deg)' }], { duration: half, easing: 'cubic-bezier(.55,0,1,.7)', fill: 'forwards' });
      const a2 = tl.fb.animate([{ transform: 'rotateX(90deg)' }, { transform: 'rotateX(0deg)' }], { duration: half, delay: half, easing: 'cubic-bezier(.1,.6,.3,1)', fill: 'both' });
      return a2.finished.then(() => {
        if (tl.tok !== tok) return false;
        paint(tl.B, face, tl);
        tl.ft.style.display = 'none'; tl.fb.style.display = 'none';
        a1.cancel(); a2.cancel();
        return true;
      }, () => false);
    }
    const ALPHA = { lat: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', ru: 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЭЮЯ', uk: 'АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЮЯ' };
    const alphaFor = ch => /[Ѐ-ӿ]/.test(ch) ? (S.lang === 'uk' ? ALPHA.uk : ALPHA.ru) : ALPHA.lat;
    // Spin a flap through a few letters, clack, clack, and land on its face.
    async function spin(tl, face, n, dur = 64, r = Math.random) {
      const tok = ++tl.tok;
      const al = alphaFor(face.ch || M.text);
      let prev = tl.cur && tl.cur.ch;
      for (let i = 0; i < n; i++) {
        let ch; do { ch = al[Math.floor(r() * al.length)]; } while (ch === prev || ch === face.ch);
        prev = ch;
        if (!await flip(tl, { k: 'ch', ch }, dur, tok)) return false;
        clack();
      }
      const ok = await flip(tl, face, dur * 1.5, tok);
      if (ok) clack(1.4);
      return ok;
    }
    function stopAll() {
      tiles.forEach(tl => setFace(tl, tl.cur || { k: 'off' }));
      if (logo) setFace(logo, logo.cur || { k: 'q', ch: '?' });
      cnt.forEach(tl => setFace(tl, tl.cur || { k: 'ch', ch: ' ' }));
      headText.getAnimations().forEach(a => a.cancel());
      pg.getAnimations().forEach(a => a.cancel()); pgHead.getAnimations().forEach(a => a.cancel());
      clearInterval(twitchT);
    }

    // ---- What each flap shows ----
    function faceFor(i, set, gold) {
      const c = M.cells[i];
      if (c.kind === 'letter') return set.has(i) ? { k: gold ? 'gold' : 'ch', ch: c.ch } : { k: 'blank' };
      if (c.kind === 'punct') return { k: gold ? 'gold' : 'ch', ch: c.ch };
      return { k: 'off' };
    }
    const targets = k => { const set = shownSet(k), gold = k >= S.goal; return M.cells.map((c, i) => faceFor(i, set, gold)); };
    const shownText = k => { const tg = targets(k); return M.lines.map((ln, r) => tg.filter((f, i) => M.cells[i].r === r).map(f => f.k === 'blank' ? '_' : f.k === 'off' ? ' ' : f.ch).join('').trim()).join(' / '); };

    // ---- Building the model and the layout ----
    function buildModel(fit) {
      const cells = [], letterIdx = [];
      fit.lines.forEach((ln, r) => {
        const a = [...ln], off = Math.floor((fit.cols - a.length) / 2);
        for (let c = 0; c < fit.cols; c++) {
          const ch = a[c - off] ?? ' ';
          const kind = ch === ' ' ? 'space' : isLetter(ch) ? 'letter' : 'punct';
          if (kind === 'letter') letterIdx.push(cells.length);
          cells.push({ r, c, ch, kind });
        }
      });
      const m = { text: fit.text, lines: fit.lines, cols: fit.cols, rows: fit.rows, cells, letterIdx };
      M = m;
      m.order = makeOrder(cells, letterIdx);
      return m;
    }
    function measureFont() {
      const probe = h('div', { class: 'tile', style: 'visibility:hidden;left:-999px;top:0;width:10px;height:10px' }, h('div', { class: 'f' }));
      win.appendChild(probe);
      flapFam = getComputedStyle(probe.firstChild).fontFamily;
      probe.remove();
      mctx.font = `700 100px ${flapFam}`;
      const m = mctx.measureText('H');
      const A = m.fontBoundingBoxAscent || 90, D = m.fontBoundingBoxDescent || 21, cap = m.actualBoundingBoxAscent || 72;
      capOff = -(((A - D) / 2 - cap / 2) / 100);
    }
    function layout(w, hh) {
      geo.w = w; geo.h = hh;
      if (!flapFam) measureFont();
      const cs = getComputedStyle(win), btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      const m = Math.min(w, hh), pad = clamp(m * .03, 4, 22);
      const rowH = Math.max(btn, clamp(hh * .1, 0, 72));
      const rowTop = hh - gap - rowH;
      win.style.setProperty('--btn-bottom', n1(gap + (rowH - btn) / 2) + 'px');
      win.style.setProperty('--wt', n1(clamp(m * .07, 16, 46)) + 'px');
      const zTop = pad, zBot = rowTop - pad * .7, zH = zBot - zTop, zW = w - pad * 2;
      let P = C.opt('pigeon') && zH >= 230 && w >= 300 ? clamp(zH * .15, 40, 120) : 0;
      const headH = zH - P >= 170 && zW >= 280 ? clamp((zH - P) * .085, 20, 54) : 0;
      const bp = clamp(m * .022, 4, 22), rim = clamp(m * .006, 2, 5);
      const gridW = zW - 2 * (bp + rim), gridH = zH - P * .98 - 2 * (bp + rim) - (headH ? headH + bp * .6 : 0);
      const text = msgText();
      const fit = fitGrid(text, gridW, gridH);
      fit.text = text;
      buildModel(fit);
      const { th, tw } = fit, gx = tw * GX, gy = th * GY, fs = th * .6;
      const gw = fit.cols * tw + (fit.cols - 1) * gx, gh = fit.rows * th + (fit.rows - 1) * gy;
      const minHeadW = headH ? Math.min(zW, headH * 7.5) : 0;
      const bw = Math.max(gw + 2 * (bp + rim), minHeadW), bh = gh + 2 * (bp + rim) + (headH ? headH + bp * .6 : 0);
      // Spare height, as in a tall window, goes to a bigger pigeon.
      if (P) { const slack = zH - (P * .98 + bh); if (slack > 0) P = Math.max(P, Math.min(P + slack * .5, bw * .3, 150)); }
      const blockH = P * .98 + bh;
      const by = zTop + Math.max(0, (zH - blockH) / 2) + P * .98, bx = (w - bw) / 2;
      Object.assign(geo, { bx, by, bw, bh, P, headH, bp, rim, gw, gh, th, tw, rowTop, rowH, btn, gap });
      Object.assign(board.style, { left: n1(bx) + 'px', top: n1(by) + 'px', width: n1(bw) + 'px', height: n1(bh) + 'px' });
      board.style.setProperty('--rimw', n1(rim) + 'px');
      board.style.setProperty('--br', n1(clamp(m * .02, 5, 18)) + 'px');
      board.style.setProperty('--rv', n1(clamp(m * .005, 1.6, 4.5)) + 'px');
      board.style.setProperty('--rvp', n1(clamp(bp * .3, 2, 7)) + 'px');
      board.style.setProperty('--bsh', n1(clamp(m * .012, 3, 14)) + 'px');
      board.setAttribute('aria-label', t('splitFlapSecret.board'));
      // The sign along the top: the picture flap, then Next stop.
      head.hidden = !headH;
      logoBox.replaceChildren(); logo = null;
      if (headH) {
        Object.assign(head.style, { left: n1(bp) + 'px', top: n1(bp * .6) + 'px', width: n1(bw - 2 * (bp + rim)) + 'px', height: n1(headH) + 'px' });
        head.style.setProperty('--hg', n1(headH * .3) + 'px');
        const lh = headH * .82, lw = lh * .92;
        logoBox.style.cssText = `position:relative;flex:none;width:${n1(lw)}px;height:${n1(lh)}px`;
        logo = makeTile(logoBox);
        placeTile(logo, 0, 0, lw, lh, lh * .62);
      }
      // The flaps.
      grid.replaceChildren(); tiles = [];
      const gTop = rim + bp + (headH ? headH + bp * .6 : 0), gLeft = (bw - gw) / 2 - rim;
      Object.assign(grid.style, { left: n1(gLeft) + 'px', top: n1(gTop - rim) + 'px', width: n1(gw) + 'px', height: n1(gh) + 'px' });
      grid.style.setProperty('--gw', n1(gw) + 'px'); grid.style.setProperty('--gh', n1(gh) + 'px');
      M.cells.forEach(c => { const tl = makeTile(grid); placeTile(tl, c.c * (tw + gx), c.r * (th + gy), tw, th, fs); tiles.push(tl); });
      makePic();
      // Hanging rods.
      const rodW = clamp(m * .008, 3, 9), showRods = by > 14;
      [[rodL, bx + bw * .16], [rodR, bx + bw * .84 - rodW]].forEach(([el, x]) => { el.hidden = !showRods; Object.assign(el.style, { left: n1(x) + 'px', width: n1(rodW) + 'px', height: n1(by + rim) + 'px' }); });
      // The pigeon stands on the board's top rim.
      pg.toggleAttribute('hidden', !P);
      if (P) {
        const pw = P * 1.08;
        geo.pw = pw;
        Object.assign(pg.style, { width: n1(pw) + 'px', height: n1(P) + 'px', top: n1(by - P * .975 + rim * .3) + 'px' });
      }
      layoutCount();
      drawStatic();
    }
    // The count, on its own little sign between the window's buttons. The numbers are flaps.
    const shapeOf = str => str.replace(/\d/g, '#');
    function layoutCount() {
      const g = geo, str = t('of', { n: S.count, goal: S.goal });
      const boxH = Math.round(g.rowH * .92), avail = g.w - 2 * (g.gap + g.btn + 10);
      countEl.hidden = S.count >= S.goal;
      countEl.style.height = boxH + 'px';
      let k = 1;
      for (let attempt = 0; attempt < 4; attempt++) {
        countEl.replaceChildren(); cnt = [];
        const th = (boxH - 4) * .8 * k, tw = th * .68, gapC = tw * .12;
        countEl.style.padding = `0 ${n1(th * .24)}px`; countEl.style.gap = n1(th * .22) + 'px';
        str.split(' ').forEach(tok => {
          if (/^\d+$/.test(tok)) {
            const ds = [...tok], grp = h('div', { style: `position:relative;flex:none;width:${n1(ds.length * tw + (ds.length - 1) * gapC)}px;height:${n1(th)}px` });
            countEl.appendChild(grp);
            ds.forEach((d, i) => { const tl = makeTile(grp); placeTile(tl, i * (tw + gapC), 0, tw, th, th * .66); tl.ch = d; cnt.push(tl); });
          } else countEl.appendChild(h('span', { class: 'word', text: tok, style: `font-size:${n1(Math.max(9, th * .52))}px` }));
        });
        const wNow = countEl.offsetWidth;
        if (!wNow || wNow <= avail || attempt === 3) break;
        k *= avail / wNow * .98;
      }
      countEl.style.left = n1((g.w - countEl.offsetWidth) / 2) + 'px';
      countEl.style.top = n1(g.rowTop + (g.rowH - boxH) / 2) + 'px';
      countEl.dataset.str = str;
    }
    function drawCount(anim) {
      const str = t('of', { n: S.count, goal: S.goal });
      const was = countEl.hidden;
      countEl.hidden = S.count >= S.goal;
      if (countEl.dataset.str !== str || (was && !countEl.hidden)) {
        const old = countEl.dataset.str || '';
        if (shapeOf(old) !== shapeOf(str) || !anim || S.rm || was) { layoutCount(); cnt.forEach(tl => setFace(tl, { k: 'ch', ch: tl.ch })); return; }
        const ds = str.replace(/\D/g, '');
        countEl.dataset.str = str;
        cnt.forEach((tl, i) => { if (tl.ch !== ds[i]) { tl.ch = ds[i]; flip(tl, { k: 'ch', ch: ds[i] }, 160, ++tl.tok); } });
        return;
      }
      cnt.forEach(tl => { if (!sameFace(tl.cur, { k: 'ch', ch: tl.ch })) setFace(tl, { k: 'ch', ch: tl.ch }); });
    }

    // The big picture, cut across every flap at the goal.
    function makePic() {
      const g = geo, ic = ICONS[iconKey()], cx = g.gw / 2, cy = g.gh / 2, R = Math.hypot(g.gw, g.gh);
      let rays = '';
      for (let i = 0; i < 18; i++) {
        const a0 = i / 18 * Math.PI * 2, a1 = (i + 1) / 18 * Math.PI * 2;
        rays += `<path d="M${n1(cx)},${n1(cy)} L${n1(cx + Math.cos(a0) * R)},${n1(cy + Math.sin(a0) * R)} L${n1(cx + Math.cos(a1) * R)},${n1(cy + Math.sin(a1) * R)}Z" fill="${ic.rays[i % 2]}"/>`;
      }
      // A long, low board gets the picture more than once, so each one stays big.
      const s = Math.min(g.gw, g.gh) * .9, n = clamp(Math.round(g.gw / (g.gh * 1.9)), 1, 5);
      let art = '';
      for (let i = 0; i < n; i++) {
        const x = g.gw * (i + .5) / n;
        art += `<circle cx="${n1(x)}" cy="${n1(cy)}" r="${n1(s * .58)}" fill="#fff" opacity=".22"/>` +
          `<g transform="translate(${n1(x - s / 2)} ${n1(cy - s / 2)}) scale(${(s / 100).toFixed(4)})">${ic.art()}</g>`;
      }
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n1(g.gw)} ${n1(g.gh)}" width="${n1(g.gw)}" height="${n1(g.gh)}">${rays}` +
        (C.dark() ? `<rect width="100%" height="100%" fill="#000" opacity=".16"/>` : '') + art + '</svg>';
      grid.style.setProperty('--pic', `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
    }

    // ---- Drawing a count at rest ----
    function drawStatic() {
      stopAll();
      const tg = targets(S.count);
      arrived = S.count >= S.goal; picOn = false;
      tiles.forEach((tl, i) => setFace(tl, tg[i]));
      if (logo) setFace(logo, arrived ? { k: 'icon', icon: iconKey() } : { k: 'q', ch: '?' });
      setSign(arrived, false);
      drawCount(false);
      pgX = 0; setFacing(1);   // (he faces right at rest, wherever he came from)
      placePigeon(false);
      pigeonMood();
      twitch();
    }
    function setSign(on, anim) {
      here = on;
      if (!geo.headH) return;
      const apply = () => {
        headText.textContent = t(on ? 'splitFlapSecret.here' : 'splitFlapSecret.nextStop');
        headText.classList.toggle('here', on);
        C.fit(headText, geo.headH * .6, 9, true);
      };
      if (!anim || S.rm) { apply(); return; }
      const a = headText.animate([{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(90deg)' }], { duration: 140, easing: 'ease-in' });
      a.finished.then(() => { apply(); headText.animate([{ transform: 'rotateX(-90deg)' }, { transform: 'rotateX(0deg)' }], { duration: 220, easing: 'ease-out' }); }, () => {});
    }

    // ---- The pigeon ----
    function colX(i) { const tl = tiles[i]; return geo.bx + geo.rim + parseFloat(grid.style.left) + tl.x + tl.w / 2; }
    function pigeonSpot(k) {
      const g = geo;
      if (k >= S.goal) return g.bx + g.bw / 2;
      const n = shownAt(k);
      if (!n) return g.bx + Math.min(g.bw * .12, g.pw * .7) + g.pw * .1;
      return colX(M.order[n - 1]);
    }
    function setFacing(d) { pgDir = d; if (d < 0) pgFace.setAttribute('transform', 'translate(108 0) scale(-1 1)'); else pgFace.removeAttribute('transform'); }
    function placePigeon(anim, at) {
      if (pg.hasAttribute('hidden')) return;
      const g = geo, lo = g.bx + g.pw * .5, hi = g.bx + g.bw - g.pw * .5;
      const x = clamp(at ?? pigeonSpot(S.count), lo, hi), from = pgX || x;
      pgX = x;
      if (Math.abs(x - from) > 2) setFacing(x < from ? -1 : 1);
      pg.style.left = n1(x - g.pw * FEET) + 'px';
      if (!anim || S.rm) return;
      pg.getAnimations().forEach(a => a.cancel());
      const dx = from - x, n = clamp(Math.round(Math.abs(dx) / (g.pw * .9)), 1, 4), hop = g.P * (n > 1 ? .3 : .4), fr = [];
      for (let i = 0; i < n; i++) {
        fr.push({ transform: `translate(${n1(dx * (1 - i / n))}px, 0px)`, offset: i / n, easing: 'cubic-bezier(.2,.7,.4,1)' });
        fr.push({ transform: `translate(${n1(dx * (1 - (i + .5) / n))}px, ${n1(-hop)}px)`, offset: (i + .5) / n, easing: 'cubic-bezier(.6,0,.8,.3)' });
      }
      fr.push({ transform: 'translate(0px, 0px)', offset: 1 });
      const d = 150 * n + 80;
      pg.animate(fr, { duration: d });
      pgHead.animate([{ transform: 'none' }, { transform: 'rotate(34deg) translate(2px, 4px)', offset: .45 }, { transform: 'none' }], { duration: 300, delay: d - 40, easing: 'ease-in-out' });
    }
    function pigeonMood() {
      pg.classList.remove('idle', 'eager', 'party', 'happy');
      if (S.count >= S.goal) pg.classList.add('happy');
      else if (S.count === S.goal - 1 && S.count > 0) pg.classList.add('eager');
      else pg.classList.add('idle');
    }
    // One step from the goal, a hidden flap twitches now and then. The board can't wait.
    function twitch() {
      clearInterval(twitchT);
      if (S.rm || S.count !== S.goal - 1 || S.count === 0) return;
      twitchT = setInterval(() => {
        if (S.rm || S.count !== S.goal - 1) return clearInterval(twitchT);
        const left = M.order.slice(shownAt(S.count)), i = left[Math.floor(Math.random() * left.length)], tl = tiles[i];
        if (!tl || !tl.cur || tl.cur.k !== 'blank' || tl.ft.style.display === 'block') return;
        paint(tl.FT, tl.cur, tl); tl.ft.style.display = 'block';
        const a = tl.ft.animate([{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(-38deg)', offset: .4 }, { transform: 'rotateX(0deg)' }], { duration: 420, easing: 'ease-in-out' });
        a.finished.then(() => { tl.ft.style.display = 'none'; }, () => {});
        C.snd.tone({ f: 1800, dur: .02, vol: .02, at: .16 });
      }, 2300);
    }

    // ---- Sounds: flap clacks, the station chime, and a coo ----
    let lastClack = 0;
    function clack(k = 1) {
      const now = performance.now();
      if (now - lastClack < 26) return;
      lastClack = now;
      C.snd.noise({ freq: 2300 + Math.random() * 900, q: 1.6, dur: .022 * k, vol: .045 * k });
      C.snd.tone({ f: 150, type: 'square', dur: .02, vol: .018 * k, lp: 900 });
    }
    function chime() { [[659.25, 0], [523.25, .38], [392, .76]].forEach(([f, at]) => C.snd.bell(f, { at, vol: .07, dur: 1.5 })); }
    function sparkle() { [1046.5, 1318.5, 1568, 2093].forEach((f, i) => C.snd.bell(f, { at: i * .09, vol: .04, dur: 1 })); }
    function coo(at = 0) { C.snd.tone({ f: 330, f2: 285, dur: .2, vol: .07, lp: 900, at }); C.snd.tone({ f: 310, f2: 240, dur: .32, vol: .06, lp: 800, at: at + .24 }); }

    // ---- A step ----
    function stepTo(from, to) {
      const before = shownSet(from), after = shownSet(to), tg = targets(to);
      drawCount(true);
      pigeonMood(); twitch();
      if (S.rm) { tiles.forEach((tl, i) => { if (!sameFace(tl.cur, tg[i])) setFace(tl, tg[i]); }); placePigeon(false); C.busy(60); return; }
      if (to > from) {
        const fresh = M.order.filter(i => after.has(i) && !before.has(i));
        const r = C.rng(seed * 131 + to * 17);
        if (!fresh.length) {
          // Nothing new this step: the next flap teases, then goes back to blank.
          const i = M.order[shownAt(to)];
          if (i != null) { placePigeon(true, colX(i)); spin(tiles[i], { k: 'blank' }, 3, 70, r); C.snd.tone({ f: 420, f2: 330, type: 'triangle', dur: .18, vol: .04, at: .3 }); }
          C.busy(650);
          return;
        }
        fresh.forEach((i, j) => setTimeout(() => { if (!S.rm && sameFace(targets(S.count)[i], tg[i])) spin(tiles[i], tg[i], 5 + Math.floor(r() * 4), 64, r); }, j * 120));
        placePigeon(true);
        C.busy(700 + fresh.length * 120);
      } else {
        M.order.forEach(i => { if (before.has(i) && !after.has(i)) flip(tiles[i], tg[i], 170, ++tiles[i].tok); });
        placePigeon(true);
        C.snd.tone({ f: 520, dur: .08, vol: .04 });
        C.busy(420);
      }
    }

    // ---- The goal: the last letters land, the chime, a wave to the picture, and a wave back ----
    async function arrive(from) {
      const g = C.gen();
      arrived = true;
      countEl.hidden = true;
      pigeonMood();
      clearInterval(twitchT);
      if (S.rm) {
        const tg = targets(S.goal);
        tiles.forEach((tl, i) => setFace(tl, tg[i]));
        if (logo) setFace(logo, { k: 'icon', icon: iconKey() });
        setSign(true, false); placePigeon(false);
        chime(); C.busy(100); C.showAgain(0);
        return;
      }
      C.busy(6000);
      // Back, a new count, or Reduce motion stops the show, even for flaps still waiting their turn.
      const live = () => g === C.gen() && !S.rm;
      const before = shownSet(from), plain = targets(S.goal).map(f => f.k === 'gold' ? { k: 'ch', ch: f.ch } : f), r = C.rng(seed * 53 + 9);
      const fresh = M.order.filter(i => !before.has(i));
      placePigeon(true, fresh.length ? colX(fresh[fresh.length - 1]) : undefined);
      await Promise.all(fresh.map((i, j) => sleep(j * 110).then(() => live() && spin(tiles[i], plain[i], 6 + Math.floor(r() * 3), 60, r))));
      if (!live()) return;
      await sleep(220);
      if (!live()) return;
      // We're here.
      chime();
      coo(.9);
      setSign(true, true);
      if (logo) flip(logo, { k: 'icon', icon: iconKey() }, 300, ++logo.tok);
      placePigeon(true);
      pg.classList.remove('happy'); pg.classList.add('party');
      await sleep(600);
      if (!live()) return;
      // A wave turns the board into the picture.
      picOn = true;
      const stepMs = clamp(900 / (M.cols + M.rows), 22, 70);
      const wave = faces => Promise.all(tiles.map((tl, i) => {
        const c = M.cells[i], d = (c.c + c.r * 1.3) * stepMs;
        return sleep(d).then(() => { if (!live()) return; clack(.9); return flip(tl, faces[i], 260, ++tl.tok); });
      }));
      await wave(tiles.map(() => ({ k: 'pic' })));
      if (!live()) return;
      sparkle();
      await sleep(1300);
      if (!live()) return;
      // And back to the message, in yellow.
      picOn = false;
      await wave(targets(S.goal));
      if (!live()) return;
      pg.classList.remove('party'); pg.classList.add('happy');
      C.showAgain(150);
    }

    // ---- New secret ----
    function clearWave() {
      if (S.rm) return;
      C.busy(1000);
      const r = C.rng(seed * 3 + 1);
      tiles.forEach((tl, i) => {
        const c = M.cells[i], face = tl.cur;
        tl.cur = { k: 'ch', ch: alphaFor(M.text)[Math.floor(r() * 20)] };
        paint(tl.T, tl.cur, tl); paint(tl.B, tl.cur, tl);
        // A quick tap may already be flipping this flap. Then it keeps that flip.
        const tok = tl.tok;
        setTimeout(() => { if (tl.tok === tok && !S.rm) spin(tl, face, 1 + Math.floor(r() * 2), 70, r); }, (c.c + c.r) * 34);
      });
      placePigeon(false); setFacing(1);
      coo(.1);
    }

    return {
      round() { seed = C.seed(); },
      layout,
      render(o) {
        if (o.reason === 'again') { layout(geo.w, geo.h); clearWave(); return; }
        if (o.instant || o.dir === 0) { drawStatic(); if (S.count >= S.goal) C.showAgain(0); return; }
        if (o.dir > 0 && o.to === S.goal) { arrive(o.from); return; }
        if (o.dir < 0 && o.from === S.goal) {
          drawStatic();
          if (!S.rm) { const n = shownAt(S.count), gone = M.order.slice(n); gone.forEach(i => { const tl = tiles[i]; setFace(tl, { k: 'ch', ch: M.cells[i].ch }); flip(tl, { k: 'blank' }, 170, ++tl.tok); }); }
          C.snd.tone({ f: 520, dur: .08, vol: .04 });
          C.busy(300);
          return;
        }
        stepTo(o.from, o.to);
      },
      bump(dir) {
        if (dir <= 0 || !arrived || S.rm) return;
        coo();
        placePigeon(true, pgX + (pgDir > 0 ? 1 : -1) * geo.pw * .6);
        tiles.forEach((tl, i) => { if (tl.cur && tl.cur.k === 'gold') setTimeout(() => flip(tl, tl.cur, 200, ++tl.tok), (M.cells[i].c + M.cells[i].r) * 40); });
      },
      theme() { makePic(); drawStatic(); },
      // Reduce motion mid-show jumps to the goal, so the button comes too.
      motion() { drawStatic(); },
      state() {
        const vis = [...tiles.map(tl => tl.fs), ...(logo ? [logo.fs] : []), ...(countEl.hidden ? [] : cnt.map(tl => tl.fs))];
        const squeeze = Math.min(1, ...tiles.filter(tl => tl.cur && (tl.cur.k === 'ch' || tl.cur.k === 'gold')).map(tl => tl.w * .86 / glyphW(tl.cur.ch, tl.fs)));
        const painted = M.lines.map((ln, r) => tiles.filter((tl, i) => M.cells[i].r === r).map(tl => !tl.cur ? '?' : tl.cur.k === 'blank' ? '_' : tl.cur.k === 'off' ? ' ' : tl.cur.k === 'pic' ? '#' : tl.cur.ch).join('').trim()).join(' / ');
        return {
          text: M.text, letters: M.order.length, shown: shownAt(S.count), target: shownText(S.count), painted,
          gold: tiles.some(tl => tl.cur && tl.cur.k === 'gold'), arrived, pic: picOn, sign: geo.headH ? headText.textContent : null,
          logo: logo && logo.cur ? logo.cur.k : null, cols: M.cols, rows: M.rows, th: Math.round(geo.th), tw: Math.round(geo.tw),
          spot: pg.hasAttribute('hidden') ? null : Math.round(clamp(pigeonSpot(S.count), geo.bx + geo.pw * .5, geo.bx + geo.bw - geo.pw * .5)),
          minFs: Math.min(...vis), squeeze: Math.round(squeeze * 100) / 100, pigeon: pg.hasAttribute('hidden') ? null : { x: Math.round(pgX), mood: [...pg.classList].join(' ') }, seed
        };
      }
    };
  }
});
