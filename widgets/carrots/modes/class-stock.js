/*
 * Class stock.
 * The class is a stock, priced in carrots. A little bull rides the chart. Each tap is one good day: the price
 * climbs, and the bull hops up to the new high. The line only ever goes up. Back erases the last day; it never
 * draws a drop. One step before the goal the bull lowers its head and stamps. On the goal step it charges through
 * the gold goal line, puts on sunglasses, the closing bell rings, and ticker tape rains down.
 * Again starts the next round where this one ended: 100 to 200, then 200 to 300. The sign over the chart has the reward.
 */
Carrots.mode({
  key: 'class-stock',
  canvas: true,
  css: `
    /* ---- Class stock ---- */
    :root {
      --bg-1: #ffffff; --bg-2: #eaf5ee; --grid: rgba(15, 23, 42, .08); --floor: rgba(15, 23, 42, .18); --ink: #0f172a; --soft: #475569;
      --up: #16a34a; --up-text: #15803d; --area: #22c55e; --gold: #f2b705; --gold-line: #d69a00; --on-gold: #3a2a00;
      --badge: #0f172a; --banner-bg: rgba(255, 255, 255, .93); --dot-fill: #ffffff; --bull-glow: none; --zone-op: .16;
    }
    :root[data-dark="1"] {
      --bg-1: #12203a; --bg-2: #070d1a; --grid: rgba(148, 163, 184, .13); --floor: rgba(148, 163, 184, .3); --ink: #f1f5f9; --soft: #b4bfcf;
      --up: #22c55e; --up-text: #4ade80; --area: #22c55e; --gold: #fbbf24; --gold-line: #fbbf24; --on-gold: #2a1f00;
      --badge: #e2e8f0; --banner-bg: rgba(12, 22, 40, .92); --dot-fill: #0b1426; --bull-glow: drop-shadow(0 0 2px rgba(255, 240, 220, .45)); --zone-op: .08;
    }
    #win { background: linear-gradient(180deg, var(--bg-1), var(--bg-2)); }
    #chart { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; z-index: 1; }
    #tape { position: absolute; left: 0; top: 0; z-index: 5; pointer-events: none; }
    #head, #goalTag, #banner, #count { position: absolute; z-index: 10; pointer-events: none; box-sizing: border-box; white-space: nowrap; }
  
    /* The ticker, the price in carrots, and how far it is up this round. */
    #head { display: flex; align-items: center; overflow: hidden; color: var(--ink); }
    #ticker { flex: none; font-weight: 800; letter-spacing: .06em; border: .11em solid var(--badge); border-radius: .28em; padding: .06em .32em; line-height: 1.12; }
    #price { flex: none; display: flex; align-items: center; font-weight: 850; font-variant-numeric: tabular-nums; letter-spacing: -.02em; line-height: 1.18; }
    #price .cur { flex: none; width: .74em; height: .74em; margin-right: .1em; }
    #price .dec { font-size: .56em; align-self: flex-start; margin-top: .1em; }
    #chg { flex: none; font-weight: 800; color: var(--up-text); font-variant-numeric: tabular-nums; line-height: 1.1; }
    #chg.flat { color: var(--soft); }
    /* Tall windows stack the price under the ticker. */
    #head.tall { display: grid; grid-template-columns: auto 1fr; grid-template-rows: auto auto; align-content: center; }
    #head.tall #ticker { grid-area: 1 / 1; justify-self: start; }
    #head.tall #chg { grid-area: 1 / 2; justify-self: end; }
    #head.tall #price { grid-area: 2 / 1 / 3 / 3; justify-self: start; }
    #price.gold .int, #price.gold .dec { color: var(--gold-line); }
  
    #goalTag {
      display: flex; align-items: center; gap: .28em; padding: 0 .5em; border-radius: 999px; overflow: hidden;
      background: var(--gold); color: var(--on-gold); font-weight: 800; font-variant-numeric: tabular-nums; line-height: 1;
      box-shadow: 0 2px 6px rgba(0, 0, 0, .12);
    }
    #goalTag svg { flex: none; width: .95em; height: .95em; }
    #goalTag.won { box-shadow: 0 0 0 .14em color-mix(in srgb, var(--gold) 45%, transparent), 0 2px 8px rgba(0, 0, 0, .18); }
  
    #banner {
      display: flex; align-items: center; justify-content: center; gap: .3em; padding: 0 .55em 0 .4em; border-radius: .5em;
      background: var(--banner-bg); border: .09em solid var(--gold); color: var(--ink); box-shadow: 0 6px 18px rgba(0, 0, 0, .16);
    }
    #banner[hidden] { display: none; }
    #banner .bell { flex: none; height: 82%; width: auto; transform-origin: 50% 8%; }
    #bannerText { flex: 0 1 auto; min-width: 0; height: 100%; display: flex; align-items: center; justify-content: center; overflow: hidden; font-weight: 850; line-height: 1; }
    #banner.show { animation: bannerIn .6s cubic-bezier(.2, .9, .3, 1.25) both; }
    #banner.show .bell { animation: ring .5s ease-in-out 4 alternate; }
    @keyframes bannerIn { from { opacity: 0; transform: scale(.6) translateY(16%); } to { opacity: 1; transform: none; } }
    @keyframes ring { from { transform: rotate(-16deg); } to { transform: rotate(16deg); } }
  
    #count { display: flex; align-items: center; justify-content: center; overflow: hidden; color: var(--soft); font-weight: 800; font-variant-numeric: tabular-nums; }
    #count[hidden] { display: none; }
  
    /* The chart. */
    .gridl { stroke: var(--grid); stroke-width: 1; }
    #floor { stroke: var(--floor); }
    #line { fill: none; stroke: var(--up); stroke-linecap: round; stroke-linejoin: round; transition: stroke .6s; }
    [data-dark="1"] #line { filter: drop-shadow(0 0 5px rgba(34, 197, 94, .45)); }
    #area { transition: opacity .6s; }
    #goalLine { stroke: var(--gold-line); stroke-linecap: round; }
    .won #line { stroke: var(--gold-line); }
    [data-dark="1"] .won #line { filter: drop-shadow(0 0 6px rgba(251, 191, 36, .55)); }
    .near #goalLine { animation: march 1.1s linear infinite; }
    @keyframes march { to { stroke-dashoffset: var(--march, -20px); } }
    .sdot { fill: var(--dot-fill); stroke: var(--up); }
    .won .sdot { stroke: var(--gold-line); }
  
    /* The bull. */
    #bull { filter: var(--bull-glow); }
    .b-headIn { transform-box: fill-box; transform-origin: 50% 60%; transition: transform .35s; }
    .ready .b-headIn { transform: rotate(9deg) translate(1px, 3px); }
    .b-hoof { transform-box: fill-box; transform-origin: 50% 0; }
    .ready .b-hoof { animation: stamp 2.2s ease-in-out infinite; }
    @keyframes stamp { 0%, 62%, 100% { transform: none; } 70% { transform: translate(2px, -7px) rotate(-16deg); } 78% { transform: none; } 84% { transform: translate(2px, -5px) rotate(-10deg); } 90% { transform: none; } }
    .b-dust { opacity: 0; transform-box: fill-box; transform-origin: center; }
    .ready .b-dust { animation: dust 2.2s ease-out infinite; }
    .ready .b-dust.d2 { animation-delay: .05s; }
    @keyframes dust { 0%, 77% { opacity: 0; transform: scale(.3); } 80% { opacity: .75; transform: scale(.7); } 96%, 100% { opacity: 0; transform: scale(1.5) translateY(-30%); } }
    .b-eye { transform-box: fill-box; transform-origin: center; animation: blink 5s infinite; }
    @keyframes blink { 0%, 93%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.1); } }
    .b-tail { transform-box: fill-box; transform-origin: 90% 10%; animation: swish 2.8s ease-in-out infinite; }
    @keyframes swish { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(12deg); } }
    #bullHop { transform-box: view-box; transform-origin: 0 0; }
    .won #bullHop { animation: party 1.1s ease-in-out infinite; }
    @keyframes party { 0%, 100% { transform: translateY(0) rotate(0deg); } 25% { transform: translateY(-9px) rotate(-4deg); } 50% { transform: translateY(0) rotate(0deg); } 75% { transform: translateY(-9px) rotate(4deg); } }
  
    body.rm .b-hoof, body.rm .b-dust, body.rm .b-eye, body.rm .b-tail, body.rm #bullHop, body.rm #goalLine,
    body.rm #banner.show, body.rm #banner.show .bell { animation: none !important; }
    body.rm .b-headIn, body.rm #line, body.rm #area { transition: none; }
  `,
  html: `
    <svg id="chart" aria-hidden="true"></svg>
    <canvas id="tape" aria-hidden="true"></canvas>
    <div id="head"><div id="ticker"></div><div id="price"></div><div id="chg"></div></div>
    <div id="goalTag"></div>
    <div id="banner" hidden><svg class="bell" viewBox="0 0 40 44" aria-hidden="true"><path d="M20 3c2 0 3 1 3 2.6 6 1.4 9.5 6.6 9.5 13.4v7.5l4 5.5v2.5H3.5V32l4-5.5V19c0-6.8 3.5-12 9.5-13.4C17 4 18 3 20 3z" fill="#f2b705" stroke="#b98400" stroke-width="2" stroke-linejoin="round"/><path d="M12 18c.6-4 3-6.6 6-7.4" stroke="#fff6cc" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="20" cy="38.5" r="4" fill="#b98400"/></svg><span id="bannerText"></span></div>
    <div id="count"></div>
  `,
  start(C) {
    'use strict';
    const { S, t, clamp, sleep } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('chart'), head = $('head'), tickerEl = $('ticker'), priceEl = $('price'), chgEl = $('chg');
    const tagEl = $('goalTag'), banner = $('banner'), bannerTx = $('bannerText'), countEl = $('count'), tape = $('tape');
    const tctx = tape.getContext('2d');
    const SUB = 3;              // in-between ticks per day, so the line looks like a real chart
    let G = {}, E = {}, P = [], D = [], run = 0, seed = 1;
    const prices = C.opt('prices'), tickerStr = () => C.word('ticker').toUpperCase() || t('classStock.ticker');
    let u = 0, anim = null, won = false, pieces = [], tapeRaf = 0, tapeMoving = false, tapeTok = 0;
    const n1 = v => Math.round(v * 10) / 10;
    const cssNum = (name, d) => parseFloat(getComputedStyle(win).getPropertyValue(name)) || d;

    // ---- Prices: each round climbs 100 carrots. The line only goes up. ----
    const startP = () => 100 * (run + 1), targetP = () => 100 * (run + 2);
    function makePrices() {
      const r = C.rng(seed), n = S.goal, a = startP(), b = targetP();
      const inc = []; let sum = 0;
      for (let k = 0; k < n; k++) { const v = .5 + r() * (k % 3 === 1 ? 1.5 : .9); inc.push(v); sum += v; }
      P = [a]; let c = 0;
      for (let k = 0; k < n; k++) { c += inc[k]; P.push(k === n - 1 ? b : Math.round((a + (b - a) * c / sum) * 100) / 100); }
      D = [];
      for (let k = 0; k < n; k++) {
        D.push({ u: k, p: P[k] });
        const fr = []; for (let j = 0; j < SUB; j++) fr.push(r());
        fr.sort((x, y) => x - y);
        for (let j = 0; j < SUB; j++) D.push({ u: k + (j + 1) / (SUB + 1) + (r() - .5) * .08, p: P[k] + (P[k + 1] - P[k]) * fr[j] });
      }
      D.push({ u: n, p: P[n] });
    }
    const X = v => G.xs + (G.xe - G.xs) * v / S.goal;
    const Y = p => G.ys - (G.ys - G.yg) * (p - startP()) / (targetP() - startP());
    function priceAt(v) {
      v = clamp(v, 0, S.goal);
      let i = 0; while (i < D.length - 2 && D[i + 1].u <= v) i++;
      const A = D[i], B = D[i + 1], f = B.u === A.u ? 1 : clamp((v - A.u) / (B.u - A.u), 0, 1);
      return A.p + (B.p - A.p) * f;
    }
    function pts(v) {
      const out = [];
      for (const d of D) { if (d.u < v - 1e-6) out.push([X(d.u), Y(d.p)]); else break; }
      out.push([X(v), Y(priceAt(v))]);
      return out;
    }
    const fmt = p => p.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const fmtInt = p => Math.round(p).toLocaleString('en-US');

    // ---- Pictures ----
    const CARROT = '<svg class="cur" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.4 6.6c2.6-1.2 4.8 1 3.7 3.6L6.3 21.3c-1.3 1.1-3.3-.8-2.3-2.2z" fill="#f97316"/><path d="M9 13.6l2 1.3M11.9 10.6l1.8 1.4M7 16.8l1.5 1" stroke="#c2410c" stroke-width="1.3" stroke-linecap="round"/><path d="M16.1 7.1C15 3.6 16.4 1.9 18 2.4c-.6 1.6-.5 3.1-.5 4.7z" fill="#22c55e"/><path d="M17.4 8.1c2.6-1.6 4.4-1.1 4.6.5-1.5.2-3 .2-4.6.2z" fill="#16a34a"/><path d="M16.8 7.3c1.2-3.2 3.2-3.8 4.2-2.8-1.4 1-2.4 2-3.4 3.4z" fill="#4ade80"/></svg>';
    const FLAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 2.5v19" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M6.5 3.5h13l-3.2 4.6 3.2 4.6h-13z" fill="currentColor"/></svg>';
    const eyeSvg = x => `<g class="b-eye"><ellipse cx="${x}" cy="-4" rx="4.6" ry="5.6" fill="#1b1410"/><circle cx="${x + 1.6}" cy="-6.2" r="1.8" fill="#fff"/></g>`;
    // The bull stands with its feet at (0, 0), about 100 tall, facing the future.
    const BULL = `
      <g class="b-tail"><path d="M-38,-48 C-52,-52 -60,-44 -57,-33" fill="none" stroke="#6e3f20" stroke-width="5" stroke-linecap="round"/><path d="M-57,-37 c-6,1 -9,8 -4,13 c5,-1 8,-7 4,-13z" fill="#3a2214"/></g>
      <g fill="#7a4626"><rect x="-32" y="-27" width="12" height="25" rx="6"/><rect x="4" y="-27" width="12" height="25" rx="6"/></g>
      <g fill="#2b1a10"><rect x="-33" y="-7" width="14" height="7" rx="3"/><rect x="3" y="-7" width="14" height="7" rx="3"/></g>
      <ellipse cx="-6" cy="-40" rx="38" ry="23" fill="#9b5c33"/>
      <ellipse cx="-4" cy="-29" rx="26" ry="10" fill="#b8784a" opacity=".7"/>
      <path d="M-30,-52 q8,-6 16,-2" stroke="#b8784a" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>
      <rect x="-22" y="-27" width="12" height="25" rx="6" fill="#9b5c33"/><rect x="-23" y="-7" width="14" height="7" rx="3" fill="#2b1a10"/>
      <g class="b-hoof"><rect x="14" y="-29" width="12" height="27" rx="6" fill="#9b5c33"/><rect x="13" y="-7" width="14" height="7" rx="3" fill="#2b1a10"/></g>
      <circle class="b-dust" cx="30" cy="-3" r="5" fill="#cbb89c"/><circle class="b-dust d2" cx="10" cy="-2" r="4" fill="#cbb89c"/>
      <g class="b-head" transform="translate(30 -60)"><g class="b-headIn">
        <path d="M-14,-17 C-28,-20 -33,-33 -27,-41 C-23,-31 -16,-26 -6,-24 Z" fill="#fff4dc" stroke="#d6bf92" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M14,-17 C28,-20 33,-33 27,-41 C23,-31 16,-26 6,-24 Z" fill="#fff4dc" stroke="#d6bf92" stroke-width="1.6" stroke-linejoin="round"/>
        <ellipse cx="-25" cy="-6" rx="9" ry="5.5" fill="#86502c" transform="rotate(-24 -25 -6)"/><ellipse cx="-25" cy="-6" rx="5" ry="2.8" fill="#f2a7a0" transform="rotate(-24 -25 -6)"/>
        <ellipse cx="25" cy="-6" rx="9" ry="5.5" fill="#86502c" transform="rotate(24 25 -6)"/><ellipse cx="25" cy="-6" rx="5" ry="2.8" fill="#f2a7a0" transform="rotate(24 25 -6)"/>
        <circle cx="0" cy="0" r="22" fill="#a9673b"/>
        <path d="M-9,-20 q3,-9 8,-3 q4,-8 9,0 q-8,6 -17,3z" fill="#5a331c"/>
        <ellipse cx="0" cy="11" rx="17" ry="11" fill="#f5c9a6"/>
        <ellipse cx="-6" cy="11" rx="2.4" ry="3.2" fill="#8a4a33"/><ellipse cx="6" cy="11" rx="2.4" ry="3.2" fill="#8a4a33"/>
        <path d="M-5,17 q5,4 10,0" stroke="#8a4a33" stroke-width="2" fill="none" stroke-linecap="round"/>
        <ellipse cx="-15" cy="4" rx="4.5" ry="3" fill="#ff8f8f" opacity=".55"/><ellipse cx="15" cy="4" rx="4.5" ry="3" fill="#ff8f8f" opacity=".55"/>
        ${eyeSvg(-8)}${eyeSvg(8)}
        <g class="b-shades" opacity="0"><g fill="#0d0d12"><rect x="-19" y="-11" width="16" height="12" rx="4.5"/><rect x="3" y="-11" width="16" height="12" rx="4.5"/></g>
          <path d="M-3.5,-7 h7 M-19,-8 L-24,-10.5 M19,-8 L24,-10.5" stroke="#0d0d12" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M-15,-3 l4,-5 M7,-3 l4,-5" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".75"/></g>
      </g></g>`;

    function build() {
      svg.innerHTML = `<defs>
          <linearGradient id="areaG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--area)" stop-opacity=".32"/><stop offset="1" style="stop-color:var(--area)" stop-opacity="0"/></linearGradient>
          <linearGradient id="areaGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--gold)" stop-opacity=".42"/><stop offset="1" style="stop-color:var(--gold)" stop-opacity="0"/></linearGradient>
          <linearGradient id="zoneG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--gold)" stop-opacity="0"/><stop offset="1" style="stop-color:var(--gold);stop-opacity:var(--zone-op)"/></linearGradient>
        </defs>
        <g id="grid"></g>
        <path id="area" fill="url(#areaG)"/>
        <line id="goalLine"/>
        <path id="line"/>
        <g id="dots"></g>
        <g id="fx"></g>
        <g id="bull"><g id="bullHop"><g id="bullIn">${BULL}</g></g></g>`;
      E = {}; ['grid', 'area', 'goalLine', 'line', 'dots', 'fx', 'bull', 'bullHop', 'bullIn'].forEach(id => E[id] = svg.querySelector('#' + id));
      E.shades = svg.querySelector('.b-shades');
    }

    // ---- Layout ----
    function geometry(w, hh) {
      const btn = cssNum('--btn', 40), gap = cssNum('--btn-gap', 8);
      const m = Math.min(w, hh), pad = clamp(m * .035, 6, 28);
      const tall = prices && hh > w * 1.25 && w >= 260;
      const headH = !prices ? 0 : tall ? clamp(Math.min(hh * .2, w * .38), 60, 170) : clamp(Math.min(hh * .17, w * .2), 26, 132);
      const stripH = btn + gap * 2;
      const x0 = pad, x1 = w - pad;
      const y0 = headH ? pad * .5 + headH + pad * .6 : pad;
      const y1 = hh - stripH, cw = x1 - x0, ch = y1 - y0;
      const bullH = clamp(Math.min(ch * .24, cw * .2), 18, 150), k = bullH / 100;
      const lineW = clamp(ch * .016, 2.5, 9);
      // The goal tag is as big as the gold band over the goal line allows, so the class can read it.
      const tagH = clamp(Math.min(ch * .15, bullH * 1.04 - 4), 17, 64);
      const yg = y0 + Math.max(bullH * 1.04 + lineW, tagH + lineW + 4);
      const ys = y1 - clamp(ch * .07, 6, 40);
      const xs = x0 + 64 * k + 2, xe = x1 - 64 * k - 2;
      return { w, h: hh, btn, gap, pad, headH, tall, stripH, x0, x1, y0, y1, cw, ch, bullH, k, lineW, tagH, yg, ys, xs, xe };
    }
    function layout(w, hh) {
      G = geometry(w, hh);
      svg.setAttribute('viewBox', `0 0 ${w} ${hh}`);
      const dpr = Math.min(2, C.dpr() || 1);
      tape.width = Math.round(w * dpr); tape.height = Math.round(hh * dpr);
      tape.style.width = w + 'px'; tape.style.height = hh + 'px';
      tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawStatic();
    }

    // ---- Drawing ----
    function drawGrid() {
      const g = G;
      // A soft gold band above the goal line: where the bull is headed.
      let o = `<rect x="${n1(g.x0)}" y="${n1(g.y0)}" width="${n1(g.cw)}" height="${n1(Math.max(0, g.yg - g.y0))}" fill="url(#zoneG)"/>`;
      for (let i = 0; i < 4; i++) { const y = n1(g.yg + (g.ys - g.yg) * (i + 1) / 4); o += `<line class="gridl" x1="${n1(g.x0)}" y1="${y}" x2="${n1(g.x1)}" y2="${y}"/>`; }
      const every = S.goal <= 20 ? 1 : 5;
      for (let k = 0; k <= S.goal; k += every) { const x = n1(X(k)); o += `<line class="gridl" x1="${x}" y1="${n1(g.yg)}" x2="${x}" y2="${n1(g.y1)}"/>`; }
      o += `<line id="floor" x1="${n1(g.x0)}" y1="${n1(g.y1)}" x2="${n1(g.x1)}" y2="${n1(g.y1)}" stroke-width="${n1(Math.max(1, g.lineW * .4))}"/>`;
      E.grid.innerHTML = o;
      const gl = E.goalLine, lw = g.lineW * .7;
      gl.setAttribute('x1', n1(g.x0)); gl.setAttribute('x2', n1(g.x1)); gl.setAttribute('y1', n1(g.yg)); gl.setAttribute('y2', n1(g.yg));
      gl.setAttribute('stroke-width', n1(lw));
      gl.setAttribute('stroke-dasharray', `${n1(lw * 3)} ${n1(lw * 2.4)}`);
      svg.style.setProperty('--march', -n1(lw * 5.4) + 'px');
      E.line.setAttribute('stroke-width', n1(g.lineW));
    }
    // The line up to v (whole days plus part of the next), and the bull on its tip.
    function drawChart(v, lift = 0) {
      const p = pts(v), d = 'M' + p.map(q => n1(q[0]) + ',' + n1(q[1])).join(' L');
      E.line.setAttribute('d', p.length > 1 ? d : `M${n1(p[0][0])},${n1(p[0][1])} l0.01,0`);
      const last = p[p.length - 1];
      E.area.setAttribute('d', p.length > 1 ? d + ` L${n1(last[0])},${n1(G.y1)} L${n1(p[0][0])},${n1(G.y1)} Z` : '');
      let o = '';
      // Smaller dots when the days are close together, so a long goal in a small window stays a clean line.
      const gapX = (G.xe - G.xs) / S.goal, r = Math.min(G.lineW * .95, gapX * .3), sw = Math.min(G.lineW * .6, r * .6);
      for (let k = 0; k <= Math.floor(v + 1e-6); k++) o += `<circle class="sdot" cx="${n1(X(k))}" cy="${n1(Y(P[k]))}" r="${n1(r)}" stroke-width="${n1(sw)}"/>`;
      E.dots.innerHTML = o;
      E.bull.setAttribute('transform', `translate(${n1(last[0])} ${n1(last[1] - G.lineW * .4 - lift)}) scale(${G.k.toFixed(4)})`);
      G.tip = last;
    }
    function setPrice(v) {
      if (!prices) return;
      const p = priceAt(v), [i, dd] = fmt(p).split('.');
      priceEl.innerHTML = CARROT + `<span class="int">${i}</span><span class="dec">.${dd}</span>`;
      const pct = Math.round((p - startP()) / startP() * 100);
      chgEl.textContent = pct > 0 ? `▲ ${pct}%` : '0%';
      chgEl.classList.toggle('flat', pct <= 0);
      priceEl.classList.toggle('gold', won);
    }
    // The head row fits the widest price this round will show, so nothing jumps while it counts up.
    function drawHead() {
      head.style.display = prices ? '' : 'none';
      if (!prices) return;
      const g = G, H = g.headH;
      head.classList.toggle('tall', g.tall);
      Object.assign(head.style, { left: g.x0 + 'px', top: (g.pad * .5) + 'px', width: g.cw + 'px', height: H + 'px', fontSize: Math.max(10, H * .3) + 'px', gap: g.tall ? `${H * .03}px ${H * .1}px` : (H * .2) + 'px' });
      tickerEl.textContent = tickerStr();
      priceEl.innerHTML = CARROT + `<span class="int">${fmt(targetP()).split('.')[0]}</span><span class="dec">.00</span>`;
      chgEl.textContent = `▲ ${Math.round((targetP() - startP()) / startP() * 100)}%`;
      const fp0 = H * (g.tall ? .52 : .8), ft0 = H * (g.tall ? .22 : .36);
      let fp = fp0, ft = ft0;
      const tryFit = (sT, sC, k = 1) => {
        fp = fp0 * k; ft = ft0 * k;
        if ((sT || sC) && ft < 12) return false;
        tickerEl.style.display = sT ? '' : 'none'; chgEl.style.display = sC ? '' : 'none';
        priceEl.style.fontSize = fp + 'px'; tickerEl.style.fontSize = ft + 'px'; chgEl.style.fontSize = ft + 'px';
        return head.scrollWidth <= head.clientWidth + 1 && head.scrollHeight <= head.clientHeight + 1;
      };
      // Everything at full size, then a little smaller, then without the change, then without the ticker.
      if (!(tryFit(true, true) || tryFit(true, true, .9) || tryFit(true, true, .8) || tryFit(true, false) || tryFit(true, false, .85) || tryFit(false, true) || tryFit(false, false))) {
        let lo = 9 / fp0, hi = 1;
        for (let i = 0; i < 10; i++) { const mid = (lo + hi) / 2; if (tryFit(false, false, mid)) lo = mid; else hi = mid; }
        tryFit(false, false, lo);
      }
    }
    function drawTag() {
      const g = G;
      tagEl.innerHTML = FLAG + `<span>${prices ? t('classStock.goal') + ' ' + fmtInt(targetP()) : t('classStock.goal')}</span>`;
      Object.assign(tagEl.style, { left: g.x0 + 'px', top: (g.yg - g.lineW * .35 - 4 - g.tagH) + 'px', height: g.tagH + 'px', maxWidth: (g.cw * .5) + 'px', width: '' });
      // When its words shrink to fit the width, the tag shrinks around them and stays on the goal line.
      const th = Math.max(17, Math.min(g.tagH, C.fit(tagEl, g.tagH * .58, 9, false) / .58));
      Object.assign(tagEl.style, { top: (g.yg - g.lineW * .35 - 4 - th) + 'px', height: th + 'px' });
      tagEl.classList.toggle('won', won);
    }
    function syncCount() {
      const g = G, atGoal = S.count === S.goal;
      const L = g.btn + g.gap * 2, R = (atGoal ? Math.max(g.btn, C.againWidth()) : g.btn) + g.gap * 2;
      // Centered when it fits. In a small window, a long Again leaves the count the room between the buttons.
      let left = Math.max(L, R), wd = g.w - left * 2;
      if (wd < 64) { left = L; wd = g.w - L - R; }
      countEl.hidden = wd < 46;
      if (countEl.hidden) return;
      Object.assign(countEl.style, { left: left + 'px', width: wd + 'px', top: (g.h - g.stripH + g.gap) + 'px', height: g.btn + 'px' });
      countEl.textContent = t('of', { n: S.count, goal: S.goal });
      C.fit(countEl, g.btn * .62, 9);
    }
    // The banner is as wide as its words, up to most of the chart.
    function drawBanner() {
      const g = G, bh = clamp(g.ch * .2, 22, 132);
      bannerTx.textContent = C.reward();
      Object.assign(banner.style, { left: '0px', top: '0px', maxWidth: (g.cw * .9) + 'px', height: bh + 'px', fontSize: (bh * .5) + 'px' });
      const small = C.fit(bannerTx, bh * .58, 9) < 11;
      C.banner(small);
      if (small) { bannerTx.textContent = t('classStock.high'); C.fit(bannerTx, bh * .58, 9); }
      const bw = banner.offsetWidth;
      const cx = clamp(g.x0 + g.cw * .56, g.x0 + bw / 2, g.x1 - bw / 2);
      const cy = clamp(g.yg + (g.ys - g.yg) * .64, g.yg + g.lineW + bh / 2 + 2, g.y1 - bh / 2 - 2);
      Object.assign(banner.style, { left: (cx - bw / 2) + 'px', top: (cy - bh / 2) + 'px' });
    }
    function setWon(on) {
      won = on;
      svg.classList.toggle('won', on);
      E.area.setAttribute('fill', on ? 'url(#areaGold)' : 'url(#areaG)');
      E.goalLine.setAttribute('stroke-dasharray', on ? 'none' : `${n1(G.lineW * .7 * 3)} ${n1(G.lineW * .7 * 2.4)}`);
      E.shades.setAttribute('opacity', on ? '1' : '0');
      E.shades.getAnimations().forEach(a => a.cancel());
      banner.hidden = !on;
      if (on) drawBanner(); else banner.classList.remove('show');
      tagEl.classList.toggle('won', on);
      priceEl.classList.toggle('gold', on);
    }
    function setReady() {
      const near = !won && S.count === S.goal - 1 && S.count > 0;
      E.bull.classList.toggle('ready', near);
      svg.classList.toggle('near', near);
    }
    function stopAnim() { if (anim) { anim.cancel(); anim = null; } }
    function drawStatic() {
      stopAnim();
      E.fx.innerHTML = '';
      E.bullIn.getAnimations().forEach(a => a.cancel());
      u = S.count;
      const atGoal = S.count === S.goal;
      drawHead();
      drawGrid();
      setWon(atGoal);
      drawChart(u);
      setPrice(u);
      drawTag();
      setReady();
      syncCount();
      if (atGoal) restTape(); else clearTape();
      if (atGoal) C.showAgain(0);   // (a redraw can cut the charge short)
    }

    // ---- Ticker tape: paper strips with the class's ticker on them, and bits of confetti. ----
    function makePieces(falling) {
      const g = G, r = C.rng(C.seed(1)), n = Math.round(clamp(g.w * g.h / 8000, 20, 130));
      const sc = clamp(Math.min(g.w, g.h) / 480, .45, 1.8), cols = ['#22c55e', '#fbbf24', '#f59e0b', '#4ade80', '#ffffff', '#facc15'];
      pieces = [];
      for (let i = 0; i < n; i++) {
        const strip = i % 4 === 0;
        const p = {
          strip, w: strip ? (34 + r() * 46) * sc : (7 + r() * 6) * sc, hh: strip ? (9 + r() * 3) * sc : (4 + r() * 4) * sc,
          color: strip ? '#fffaf0' : cols[i % cols.length], x: g.x0 + r() * g.cw,
          y: -(10 + r() * g.h * .75), vy: g.h * (.32 + r() * .3), ph: r() * 6.28, fr: 2 + r() * 3, sw: (12 + r() * 26) * sc,
          a: r() * 6.28, va: (r() - .5) * 3, flip: r() * 6.28, landed: false,
          ry: g.y1 - r() * g.ch * .045, ra: (r() - .5) * .5
        };
        if (!falling) { p.y = p.ry - p.hh / 2; p.a = p.ra; p.landed = true; }
        pieces.push(p);
      }
    }
    function drawTape() {
      // With prices off, the tape shows no number.
      const c = tctx, fam = getComputedStyle(document.body).fontFamily, label = (prices ? `▲ ${tickerStr()} ${fmtInt(targetP())}` : `▲ ${tickerStr()}`) + '   ';
      c.clearRect(0, 0, G.w, G.h);
      for (const p of pieces) {
        c.save(); c.translate(p.x, p.y); c.rotate(p.a);
        c.scale(1, p.landed ? 1 : Math.max(.2, Math.abs(Math.cos(p.flip))));
        if (p.strip) {
          c.fillStyle = p.color; c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1;
          c.fillRect(-p.w / 2, -p.hh / 2, p.w, p.hh); c.strokeRect(-p.w / 2, -p.hh / 2, p.w, p.hh);
          c.beginPath(); c.rect(-p.w / 2, -p.hh / 2, p.w, p.hh); c.clip();
          c.fillStyle = '#15803d'; c.font = `800 ${(p.hh * .66).toFixed(1)}px ${fam}`; c.textBaseline = 'middle';
          c.fillText(label + label, -p.w / 2 + 3, p.hh * .04);
        } else {
          c.fillStyle = p.color; c.fillRect(-p.w / 2, -p.hh / 2, p.w, p.hh);
        }
        c.restore();
      }
    }
    function clearTape() { stopTape(); pieces = []; tctx.clearRect(0, 0, G.w || 0, G.h || 0); }
    function stopTape() { cancelAnimationFrame(tapeRaf); tapeMoving = false; tapeTok++; }
    function restTape() { stopTape(); makePieces(false); drawTape(); }
    function rain() {
      stopTape();
      makePieces(true);
      tapeMoving = true;
      const my = tapeTok, t0 = performance.now(); let last = t0;
      const tick = now => {
        if (my !== tapeTok) return;
        const dt = Math.min(.05, (now - last) / 1000); last = now;
        let moving = 0;
        for (const p of pieces) {
          if (p.landed) continue;
          p.y += p.vy * dt; p.ph += p.fr * dt; p.flip += p.fr * 1.3 * dt; p.x += Math.sin(p.ph) * p.sw * dt; p.a += p.va * dt;
          if (p.y >= p.ry - p.hh / 2) { p.landed = true; p.y = p.ry - p.hh / 2; p.a = p.ra; p.x = clamp(p.x, G.x0, G.x1); }
          else moving++;
        }
        drawTape();
        if (moving && now - t0 < 9000) tapeRaf = requestAnimationFrame(tick);
        else { tapeMoving = false; restTape(); }
      };
      tapeRaf = requestAnimationFrame(tick);
    }

    // ---- Sounds: a rising blip for each good day, and the closing bell at the goal ----
    const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1568, 1760, 2093];
    function upSnd(k) {
      const f = NOTES[Math.min(NOTES.length - 1, Math.round(k / S.goal * (NOTES.length - 3)))];
      C.snd.tone({ f, type: 'triangle', dur: .11, vol: .06 });
      C.snd.tone({ f: f * 1.5, type: 'sine', dur: .16, vol: .04, at: .07 });
    }
    const downSnd = () => C.snd.tone({ f: 392, f2: 330, type: 'sine', dur: .14, vol: .045 });
    const chargeSnd = () => { C.snd.tone({ f: 260, f2: 880, type: 'sawtooth', dur: .55, vol: .03, lp: 1500 }); C.snd.noise({ freq: 500, q: .7, dur: .45, vol: .035 }); };
    function bellSnd() {
      [0, .4, .8].forEach(at => C.snd.bell(784, { at, vol: .11, dur: 1.8 }));
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => C.snd.tone({ f, type: 'triangle', dur: .6, vol: .04, at: 1.25 + i * .08 }));
    }
    const rustle = () => C.snd.noise({ freq: 3200, q: .5, dur: 1.6, vol: .025, attack: .25 });

    // ---- Moving ----
    function land(big = 1) {
      if (S.rm) return;
      E.bullIn.animate([{ transform: 'none' }, { transform: `scale(${1 + .14 * big}, ${1 - .14 * big})`, offset: .35 }, { transform: `scale(${1 - .05 * big}, ${1 + .06 * big})`, offset: .7 }, { transform: 'none' }],
        { duration: 340, easing: 'ease-out' });
    }
    // A green "+2.75" rises off the new high, like a real ticker.
    function floatGain(k) {
      if (S.rm || !prices || k < 1) return;
      const fs = clamp(G.ch * .07, 11, 34), x = G.tip[0], y = Math.max(G.y0 + fs, G.tip[1] - G.bullH * 1.05 - 4);
      const tx = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      tx.setAttribute('x', n1(clamp(x, G.x0 + fs * 2, G.x1 - fs * 2))); tx.setAttribute('y', n1(y));
      tx.setAttribute('text-anchor', 'middle'); tx.setAttribute('font-size', n1(fs)); tx.setAttribute('font-weight', '850');
      tx.setAttribute('fill', 'var(--up-text)'); tx.setAttribute('style', 'font-family:var(--font);font-variant-numeric:tabular-nums');
      tx.textContent = '+' + fmt(P[k] - P[k - 1]);
      E.fx.appendChild(tx);
      tx.animate([{ transform: 'translateY(0)', opacity: 0 }, { opacity: 1, offset: .2 }, { transform: `translateY(${-n1(G.bullH * .45)}px)`, opacity: 0 }], { duration: 1000, easing: 'ease-out' }).onfinish = () => tx.remove();
    }
    function move(to, dir) {
      stopAnim();
      if (won) { setWon(false); clearTape(); E.fx.innerHTML = ''; }
      const from = u;
      setReady(); syncCount();
      if (dir > 0) upSnd(to); else downSnd();
      if (S.rm) { u = to; drawChart(u); setPrice(u); C.busy(60); return; }
      const dur = dir > 0 ? 560 : 380, hop = dir > 0 ? G.bullH * .38 : 0;
      C.busy(dur + 120);
      anim = C.tween(dur, (e, k) => { u = from + (to - from) * e; drawChart(u, hop * Math.sin(Math.PI * k)); setPrice(u); }, C.ease.inOut);
      anim.then(done => { if (!done) return; anim = null; u = to; drawChart(u); setPrice(u); if (dir > 0) { land(); floatGain(to); } });
    }
    function burst() {
      const [x, y] = G.tip, R = G.bullH * .9;
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2, r = R * (.7 + (i % 3) * .2), s = G.lineW * (1.2 + (i % 2));
        const st = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        st.setAttribute('d', `M${n1(x)},${n1(y - s * 2)} Q${n1(x + s * .4)},${n1(y - s * .4)} ${n1(x + s * 2)},${n1(y)} Q${n1(x + s * .4)},${n1(y + s * .4)} ${n1(x)},${n1(y + s * 2)} Q${n1(x - s * .4)},${n1(y + s * .4)} ${n1(x - s * 2)},${n1(y)} Q${n1(x - s * .4)},${n1(y - s * .4)} ${n1(x)},${n1(y - s * 2)}Z`);
        st.setAttribute('fill', i % 2 ? 'var(--gold)' : '#ffffff');
        st.setAttribute('stroke', 'var(--gold-line)'); st.setAttribute('stroke-width', '1');
        st.style.transformBox = 'fill-box'; st.style.transformOrigin = 'center';
        E.fx.appendChild(st);
        st.animate([{ transform: 'translate(0,0) scale(.3)', opacity: 1 }, { transform: `translate(${n1(Math.cos(a) * r)}px, ${n1(Math.sin(a) * r)}px) scale(1)`, opacity: 1, offset: .6 }, { transform: `translate(${n1(Math.cos(a) * r * 1.2)}px, ${n1(Math.sin(a) * r * 1.2)}px) scale(.4)`, opacity: 0 }],
          { duration: 900, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => st.remove();
      }
      E.goalLine.animate([{ strokeWidth: n1(G.lineW * .7) }, { strokeWidth: n1(G.lineW * 2.2), stroke: '#ffffff', offset: .25 }, { strokeWidth: n1(G.lineW * .7) }], { duration: 700, easing: 'ease-out' });
    }
    // The goal: the bull charges through the gold line. Sunglasses, the closing bell, ticker tape.
    async function finale() {
      stopAnim();
      const g = C.gen();
      C.busy(3000);
      syncCount();
      if (S.rm) { drawStatic(); bellSnd(); C.showAgain(0); return; }
      E.bull.classList.remove('ready'); svg.classList.remove('near');
      const from = u;
      chargeSnd();
      anim = C.tween(760, (e, k) => { u = from + (S.goal - from) * e; drawChart(u, G.bullH * .75 * Math.sin(Math.PI * k)); setPrice(u); }, C.ease.inOut);
      const ok = await anim;
      if (!ok || g !== C.gen()) return;
      anim = null;
      u = S.goal; drawChart(u);
      setWon(true); banner.hidden = true; E.shades.setAttribute('opacity', '0');
      setPrice(u);
      land(1.6); burst(); bellSnd();
      await sleep(420);
      if (g !== C.gen()) return;
      E.shades.setAttribute('opacity', '1');
      E.shades.animate([{ transform: 'translateY(-40px)', opacity: 0 }, { transform: 'translateY(2px)', opacity: 1, offset: .75 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.4,0,.6,1)' });
      await sleep(520);
      if (g !== C.gen()) return;
      banner.hidden = false; drawBanner();
      banner.classList.remove('show'); void banner.offsetWidth; banner.classList.add('show');
      rain(); rustle();
      syncCount();
      C.showAgain(700);
    }

    return {
      // Each round starts where the last one ended.
      round() {
        run = Math.min(C.round(), 998); seed = C.seed();
        if (!E.line) build();
        makePrices();
      },
      layout,
      render(o) {
        if (o.reason === 'again') {
          drawStatic();
          if (!S.rm) {
            C.busy(700);
            E.bullIn.animate([{ transform: 'translateY(-160px)', opacity: 0 }, { transform: 'translateY(6px) scale(1.1, .9)', opacity: 1, offset: .75 }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.5,0,.5,1)' });
            upSnd(0);
          }
          return;
        }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { finale(); return; }
        move(o.to, o.dir);
      },
      bump(dir) {
        if (dir > 0 && won && !S.rm) { E.bullIn.animate([{ transform: 'none' }, { transform: 'translateY(-22px) scale(.96, 1.05)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); C.snd.bell(1046.5, { vol: .07, dur: 1 }); }
      },
      theme() { drawStatic(); },
      motion() { drawStatic(); },
      state() {
        return {
          u: +u.toFixed(3), price: +priceAt(u).toFixed(2), start: startP(), target: targetP(), run, prices, ticker: tickerStr(), won,
          banner: !banner.hidden, tapeMoving, pieces: pieces.length, ready: E.bull.classList.contains('ready'),
          tip: G.tip ? G.tip.map(Math.round) : null, goalY: Math.round(G.yg), bullH: Math.round(G.bullH),
          mono: P.every((p, i) => !i || p >= P[i - 1]) && D.every((d, i) => !i || d.p >= D[i - 1].p - 1e-9),
          steps: P.slice()
        };
      }
    };
  }
});
