/*
 * Ice cream tower.
 * Each tap tosses one scoop onto a waffle cone, and it lands with a plop. The flavors always come in the same order,
 * five of them, so the tower reads in fives, and every fifth rung of the ladder beside it is gold.
 * Every scoop has a face, and every face watches the cherry at the top of the ladder, waiting on a diving board.
 * One step before the goal, the cherry puts on swim goggles and bounces. At the goal, fudge pours on, whipped cream
 * swirls up, and the cherry bounces twice and does a double flip into the cream. Sprinkles splash across the whole
 * window, and the tower does the wave from the cone up to the cherry. New cone serves the sundae, and a new cherry
 * climbs the ladder.
 */
Carrots.mode({
  key: 'ice-cream-tower',
  again: 'iceCreamTower.again',
  canvas: true,
  css: `
    /* ---- Ice cream tower ---- */
    :root {
      --wall-1: #fff7fa; --wall-2: #ffeaf1; --glow: rgba(255, 255, 255, .75);
      --counter-top: #c3efe0; --counter-front: #e6fbf3; --counter-edge: #94d4bf;
      --count: #5b2140; --words: #c92a64;
      --rail: #a9bacb; --rung5: #efad2a; --board: #37b0e6; --board-edge: #1d7fb2;
      --stand: #ff9fbf; --stand-2: #e0739a;
    }
    :root[data-dark="1"] {
      --wall-1: #281f3a; --wall-2: #221932; --glow: rgba(255, 160, 205, .07);
      --counter-top: #4b406f; --counter-front: #2f2748; --counter-edge: #61558c;
      --count: #ffe4f0; --words: #ff98c4;
      --rail: #8697ad; --rung5: #f0b232; --board: #2f9fd6; --board-edge: #1a6c98;
      --stand: #c96b95; --stand-2: #a1507b;
    }
    #win { background: radial-gradient(85% 70% at 38% 34%, var(--glow), transparent 72%), repeating-linear-gradient(90deg, var(--wall-1) 0 34px, var(--wall-2) 34px 68px); }
    #scene { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
    #fx { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 5; }
    #count, #words { position: absolute; box-sizing: border-box; overflow: hidden; pointer-events: none; text-align: center; z-index: 6; }
    #count { white-space: nowrap; font-weight: 850; color: var(--count); font-variant-numeric: tabular-nums; letter-spacing: -.01em; }
    #words { display: flex; align-items: center; justify-content: center; font-weight: 900; color: var(--words); line-height: 1.06; overflow-wrap: normal; word-break: normal; }
    #count[hidden], #words[hidden] { display: none; }
    #words.pop { animation: pop .6s cubic-bezier(.2, .9, .3, 1.3) both; }
    @keyframes pop { from { transform: scale(.4); opacity: 0; } to { transform: none; opacity: 1; } }
    .blink { transform-box: fill-box; transform-origin: center; animation: blink 5.2s infinite; }
    @keyframes blink { 0%, 93%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.1); } }
    .chBob { transform-box: fill-box; transform-origin: 50% 100%; }
    .chBob.ready { animation: ready 1.4s ease-in-out infinite; }
    @keyframes ready { 0%, 55%, 100% { transform: none; } 66% { transform: scale(1.1, .86); } 80% { transform: translateY(-16%) scale(.96, 1.06); } 92% { transform: scale(1.04, .96); } }
    body.rm .blink, body.rm .chBob.ready, body.rm #words.pop { animation: none; }
  `,
  html: `
    <svg id="scene" aria-hidden="true"></svg>
    <canvas id="fx" aria-hidden="true"></canvas>
    <div id="count"></div>
    <div id="words" hidden></div>
  `,
  start(C) {
    'use strict';
    const { S, t, clamp, sleep } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('scene'), fx = $('fx'), countEl = $('count'), wordsEl = $('words');
    const n1 = v => Math.round(v * 10) / 10;
    const P = .68;   // each scoop sits this many scoop widths above the one below it
    const CR = .325; // the cherry's radius, in scoop widths
    let G = {}, E = {}, sundae = false, goggles = 'off', mode = 'idle', fxRun = 0, tw = null, wordsShown = false;
    // ep goes up when the scene is rebuilt or Reduce motion changes. That ends a goal or a New cone that is still playing.
    let ep = 0;
    const later = (fn, ms) => { const g = C.gen(), e = ep; setTimeout(() => { if (g === C.gen() && e === ep) fn(); }, ms); };
    const ender = () => { const g = C.gen(), e = ep; return () => g !== C.gen() || e !== ep; };
    // A resize or Reduce motion can cut the ending short. New cone still comes.
    const offerAgain = () => { if (S.count === S.goal) C.showAgain(0); };

    // ---- Flavors, always in this order, so the tower reads in fives. Each has its own bits, not just a color. ----
    const FL = [
      { id: 'strawberry', c0: '#ffd6e2', c1: '#ff93b4', c2: '#df5f8a', ink: '#6e1a3c', pat: 'seeds', seed: 3, n: 14, gap: 7 },
      { id: 'mint', c0: '#dcfcec', c1: '#93e4c2', c2: '#4cbc92', ink: '#1d5640', pat: 'chips', seed: 5, n: 10, gap: 9 },
      { id: 'vanilla', c0: '#fffcee', c1: '#fff0c6', c2: '#e3c67e', ink: '#664716', pat: 'specks', seed: 8, n: 24, gap: 5 },
      { id: 'chocolate', c0: '#bd8a66', c1: '#8d5b3c', c2: '#5c3822', ink: '#22120a', pat: 'swirl', seed: 13, n: 5, gap: 12 },
      { id: 'blueberry', c0: '#e3deff', c1: '#ada1ff', c2: '#7866e4', ink: '#2c2270', pat: 'berries', seed: 21, n: 7, gap: 11 }
    ];
    const SPR = ['#ff4f8b', '#ffd23f', '#3fa9f5', '#35c978', '#9b6bff', '#ff8a3d', '#ffffff'];

    // ---- Art, drawn in units where a scoop is 100 wide ----
    const SCOOP = (() => {
      let d = 'M-49,14 C-53,-30 -28,-50 0,-50 C28,-50 53,-30 49,14';
      const xs = [49, 29.4, 9.8, -9.8, -29.4, -49], dep = [17, 12, 23, 13, 18];
      for (let i = 0; i < 5; i++) { const a = xs[i], b = xs[i + 1], y = 14 + dep[i] * 1.33; d += ` C${a},${n1(y)} ${b},${n1(y)} ${b},14`; }
      return d + 'Z';
    })();
    function pattern(f) {
      const r = C.rng(f.seed), spots = [];
      for (let k = 0; spots.length < f.n && k < 600; k++) {
        const x = (r() * 2 - 1) * 44, y = -46 + r() * 76;
        if (x * x + y * y > 46 * 46) continue;
        if (Math.abs(x) < 33 && y > -18 && y < 22) continue;   // keep the face clear
        if (spots.some(([a, b]) => Math.hypot(a - x, b - y) < f.gap)) continue;
        spots.push([x, y, r(), r()]);
      }
      let o = spots.map(([x, y, a, b]) => {
        const rot = (a * 180) | 0, X = n1(x), Y = n1(y);
        if (f.pat === 'seeds') return `<ellipse cx="${X}" cy="${Y}" rx="1.8" ry="3" fill="${f.ink}" opacity=".5" transform="rotate(${rot} ${X} ${Y})"/>`;
        if (f.pat === 'chips') return `<path d="M${n1(x - 3.8)},${n1(y - 2)} L${n1(x + 2)},${n1(y - 4.2)} L${n1(x + 4.2)},${n1(y + 2)} L${n1(x - 1.5)},${n1(y + 3.8)}Z" fill="#3a2215" transform="rotate(${rot} ${X} ${Y})"/>`;
        if (f.pat === 'specks') return `<circle cx="${X}" cy="${Y}" r="${n1(1.1 + b * .9)}" fill="#7a5226" opacity=".55"/>`;
        if (f.pat === 'swirl') return `<ellipse cx="${X}" cy="${Y}" rx="${n1(4 + b * 3)}" ry="${n1(2.6 + b * 1.4)}" fill="#4a2a17" opacity=".55" transform="rotate(${rot} ${X} ${Y})"/>`;
        return `<circle cx="${X}" cy="${Y}" r="4.6" fill="#5241c2"/><circle cx="${n1(x - 1.5)}" cy="${n1(y - 1.6)}" r="1.4" fill="#fff" opacity=".7"/>`;
      }).join('');
      if (f.pat === 'swirl') o += '<path d="M-40,-14 C-30,-34 4,-42 30,-32 M36,-8 C44,4 41,16 32,24" stroke="#b9845e" stroke-width="4" fill="none" stroke-linecap="round" opacity=".75"/>';
      if (f.pat === 'seeds') o += '<ellipse cx="-38" cy="-6" rx="6" ry="4" fill="#e84a76" opacity=".55"/><ellipse cx="37" cy="10" rx="5.5" ry="4" fill="#e84a76" opacity=".55"/>';
      return o;
    }
    const PAT = {};
    FL.forEach(f => { PAT[f.id] = pattern(f); });
    function face(f) {
      return `<g class="look"><g class="blink"><ellipse cx="-15" cy="-3" rx="9" ry="10.5" fill="#fff" stroke="${f.ink}" stroke-width="2.2"/><ellipse cx="15" cy="-3" rx="9" ry="10.5" fill="#fff" stroke="${f.ink}" stroke-width="2.2"/>
          <g class="pupils"><circle cx="-15" cy="-3" r="5.4" fill="#241626"/><circle cx="15" cy="-3" r="5.4" fill="#241626"/><circle cx="-13.3" cy="-5" r="1.7" fill="#fff"/><circle cx="16.7" cy="-5" r="1.7" fill="#fff"/></g></g>
          <path d="M-7,11 Q0,17 7,11" stroke="${f.ink}" stroke-width="2.8" fill="none" stroke-linecap="round"/></g>
        <g class="happy" style="display:none"><path d="M-23,-2 Q-15,-12 -7,-2 M7,-2 Q15,-12 23,-2" stroke="${f.ink}" stroke-width="3.6" fill="none" stroke-linecap="round"/>
          <path d="M-10,7 Q0,23 10,7Z" fill="${f.ink}"/><path d="M-5,14 Q0,18.5 5,14 Q0,12 -5,14Z" fill="#ff7f9c"/></g>
        <ellipse cx="-27" cy="9" rx="6" ry="3.8" fill="#ff5f8c" opacity=".42"/><ellipse cx="27" cy="9" rx="6" ry="3.8" fill="#ff5f8c" opacity=".42"/>`;
    }
    // A few sprinkles that stick after the splash, around the face.
    const SPOTS = [[-38, -18], [38, -16], [-41, 9], [41, 11], [-25, 27], [25, 28], [0, 31], [-29, -31], [29, -29]];
    function sprinkles(spots, seed, k, avoidWhite) {
      const r = C.rng(seed), pick = spots.slice().sort(() => r() - .5).slice(0, k);
      return pick.map(([x, y], i) => {
        const cols = avoidWhite ? SPR.slice(0, 6) : SPR, c = cols[(seed + i * 3) % cols.length];
        return `<path d="M-4.6,0 H4.6" transform="translate(${n1(x + (r() - .5) * 6)} ${n1(y + (r() - .5) * 5)}) rotate(${(r() * 180) | 0})" stroke="${c}" stroke-width="3.8" stroke-linecap="round"/>`;
      }).join('');
    }
    function scoopArt(i) {
      const f = FL[(i - 1) % 5];
      return `<g class="sArt" transform="rotate(${n1(G.rot[i])}) scale(${G.k.toFixed(4)})">
        <path d="${SCOOP}" fill="url(#fl-${f.id})" stroke="${f.c2}" stroke-width="2.4" stroke-linejoin="round"/>
        <g clip-path="url(#scoopClip)">${PAT[f.id]}</g>
        <ellipse cx="-20" cy="-30" rx="13" ry="7.5" fill="#fff" opacity=".5" transform="rotate(-32 -20 -30)"/>
        ${face(f)}
        <g class="spr" style="display:none">${sprinkles(SPOTS, i * 7 + 1, 5, f.id === 'vanilla')}</g></g>`;
    }
    const CONE = 'M-45,8 L-3,127 Q0,133 3,127 L45,8Z';
    function coneArt() {
      return `<path d="${CONE}" fill="url(#coneG)" stroke="#b46c1d" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="${CONE}" fill="url(#waffle)"/>
        <path d="M-30,16 L-7,96" stroke="#fff" stroke-width="5" opacity=".22" stroke-linecap="round"/>
        <rect x="-51" y="-5" width="102" height="16" rx="8" fill="#f8c977" stroke="#b46c1d" stroke-width="2.4"/>
        <path d="M-41,0 H39" stroke="#fff" stroke-width="2.4" opacity=".45" stroke-linecap="round"/>`;
    }
    function fudgeArt() {
      return `<path d="M-45,-22 C-50,-44 -27,-55 0,-55 C27,-55 50,-44 45,-22 C44,-16 41,-14 40,-8 C39,3 31,3 31,-8 C31,-14 26,-17 18,-18 C10,-19 6,-17 4,-14 C3,-10 -3,-10 -4,-15 C-7,-19 -18,-19 -26,-18 C-31,-17 -32,-12 -33,-4 C-34,7 -42,7 -42,-4 C-42,-12 -45,-16 -45,-22Z" fill="#5a2f1c" stroke="#3a1b0e" stroke-width="2"/>
        <path d="M-30,-42 C-18,-50 6,-52 22,-46" stroke="#a5653f" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>
        <g class="spr" style="display:none">${sprinkles([[-28, -36], [-10, -46], [12, -44], [30, -34], [-37, -26], [2, -29], [22, -24]], 77, 6, false)}</g>`;
    }
    const CREAM = `<g fill="#fffaf2" stroke="#e1cfbb" stroke-width="2.4" stroke-linejoin="round">
        <path d="M-46,4 C-56,4 -55,-19 -38,-18 C-30,-27 30,-27 38,-18 C55,-19 56,4 46,4Z"/>
        <path d="M-33,-14 C-42,-14 -42,-35 -27,-34 C-20,-41 20,-41 27,-34 C42,-35 42,-14 33,-14Z"/>
        <path d="M-20,-30 C-28,-30 -27,-49 -13,-48 C-8,-56 8,-57 12,-50 C25,-50 26,-30 18,-30Z"/></g>
      <path d="M1,-51 C2,-60 10,-64 13,-58" stroke="#e1cfbb" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M1,-51 C2,-60 10,-64 13,-58" stroke="#fffaf2" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M-30,-7 C-14,-13 14,-13 30,-7 M-19,-23 C-8,-28 8,-28 19,-23" stroke="#ecdcc9" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    function cherryArt() {
      return `<path d="M2,-24 C3,-42 12,-54 24,-60" stroke="#3b6b22" stroke-width="4.5" fill="none" stroke-linecap="round"/>
        <path d="M23,-58 C26,-73 45,-75 50,-65 C41,-58 31,-55 23,-58Z" fill="#5cbf4a" stroke="#3b8a2c" stroke-width="2" stroke-linejoin="round"/>
        <circle id="cherryBody" r="26" fill="url(#cherryG)" stroke="#9c0f24" stroke-width="2"/>
        <ellipse cx="-9" cy="-12" rx="7.5" ry="4.5" fill="#fff" opacity=".6" transform="rotate(-35 -9 -12)"/>
        <g class="chLook"><g class="blink"><ellipse cx="-8" cy="-1" rx="3.6" ry="4.6" fill="#2a0810"/><ellipse cx="8" cy="-1" rx="3.6" ry="4.6" fill="#2a0810"/><circle cx="-6.8" cy="-2.8" r="1.4" fill="#fff"/><circle cx="9.2" cy="-2.8" r="1.4" fill="#fff"/></g>
          <path d="M-6,9 Q0,14 6,9" stroke="#2a0810" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>
        <g class="chHappy" style="display:none"><path d="M-12.5,-1 Q-8,-7 -3.5,-1 M3.5,-1 Q8,-7 12.5,-1" stroke="#2a0810" stroke-width="2.8" fill="none" stroke-linecap="round"/><path d="M-7,6 Q0,17 7,6Z" fill="#2a0810"/></g>
        <ellipse cx="-16" cy="8" rx="4" ry="2.6" fill="#ffb3c0" opacity=".55"/><ellipse cx="16" cy="8" rx="4" ry="2.6" fill="#ffb3c0" opacity=".55"/>
        <g id="goggles" style="display:none">
          <path d="M-25.5,-4 Q0,-9 25.5,-4" stroke="#1673b8" stroke-width="4.2" fill="none"/>
          <circle cx="-8.6" cy="-1" r="7.8" fill="#a8e6ff" fill-opacity=".45" stroke="#1673b8" stroke-width="3.2"/>
          <circle cx="8.6" cy="-1" r="7.8" fill="#a8e6ff" fill-opacity=".45" stroke="#1673b8" stroke-width="3.2"/>
          <path d="M-12.5,-5.5 q2,-2.2 4.4,-2.4 M4.7,-5.5 q2,-2.2 4.4,-2.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none"/></g>`;
    }

    // ---- The scene, in window pixels ----
    function boardD(b) {
      const g = G, D = g.D, x0 = g.X + .25 * D, x1 = g.X + 1.42 * D, y = g.yb, th = Math.max(2, .1 * D), xm = (x0 + x1) / 2;
      return `M${n1(x1)},${n1(y)} Q${n1(xm)},${n1(y)} ${n1(x0)},${n1(y + b)} q${n1(-th * .55)},${n1(th * .5)} 0,${n1(th)} Q${n1(xm)},${n1(y + th)} ${n1(x1)},${n1(y + th)}Z`;
    }
    function ladderArt() {
      const g = G, D = g.D, xl = g.X + .9 * D, xr = g.X + 1.24 * D, th = Math.max(2, .1 * D), top = g.yb + th, bot = g.ground + .03 * D;
      const sw = Math.max(1.5, .055 * D), step = P * D;
      let rungs = '';
      // One rung for each scoop, at that scoop's height. Every fifth is gold.
      for (let i = 1; ; i++) {
        const y = g.cy[1] - (i - 1) * step;
        if (y < top + .2 * D) break;
        const five = i % 5 === 0 && i <= g.N;
        rungs += `<path d="M${n1(xl)},${n1(y)} H${n1(xr)}" stroke="${five ? 'var(--rung5)' : 'var(--rail)'}" stroke-width="${n1(five ? sw * 1.5 : sw * .85)}"/>`;
      }
      for (let y = g.cy[1] + step; y < bot - .25 * D; y += step) rungs += `<path d="M${n1(xl)},${n1(y)} H${n1(xr)}" stroke="var(--rail)" stroke-width="${n1(sw * .85)}"/>`;
      const hx = g.X + 1.36 * D;
      return `<g stroke-linecap="round" fill="none">${rungs}
        <path d="M${n1(xl)},${n1(bot)} V${n1(top)} M${n1(xr)},${n1(bot)} V${n1(top)}" stroke="var(--rail)" stroke-width="${n1(sw)}"/>
        <path d="M${n1(hx)},${n1(g.yb)} V${n1(g.yb - .3 * D)} Q${n1(hx)},${n1(g.yb - .4 * D)} ${n1(hx - .1 * D)},${n1(g.yb - .4 * D)} H${n1(hx - .22 * D)}" stroke="var(--rail)" stroke-width="${n1(sw * .9)}"/></g>
        <rect x="${n1(xl - .06 * D)}" y="${n1(top)}" width="${n1(xr - xl + .12 * D)}" height="${n1(Math.max(2, .09 * D))}" rx="${n1(.03 * D)}" fill="var(--board-edge)"/>`;
    }
    function counterArt() {
      const g = G, slab = Math.max(3, .08 * g.D);
      return `<rect x="0" y="${n1(g.ground)}" width="${n1(g.w)}" height="${n1(g.h - g.ground + 1)}" fill="var(--counter-front)"/>
        <rect x="0" y="${n1(g.ground)}" width="${n1(g.w)}" height="${n1(slab)}" fill="var(--counter-top)"/>
        <rect x="0" y="${n1(g.ground + slab)}" width="${n1(g.w)}" height="${n1(Math.max(1, slab * .3))}" fill="var(--counter-edge)"/>`;
    }
    function standArt() {
      const g = G, D = g.D, X = g.X, tw2 = .21 * D, bw = .27 * D, top = g.ground - .3 * D, bot = g.ground + .02 * D;
      return `<path d="M${n1(X - tw2)},${n1(top)} L${n1(X + tw2)},${n1(top)} L${n1(X + bw)},${n1(bot)} L${n1(X - bw)},${n1(bot)}Z" fill="var(--stand)" stroke="var(--stand-2)" stroke-width="${n1(Math.max(1, .025 * D))}" stroke-linejoin="round"/>
        <rect x="${n1(X - tw2 - .04 * D)}" y="${n1(top - .04 * D)}" width="${n1(2 * tw2 + .08 * D)}" height="${n1(.09 * D)}" rx="${n1(.045 * D)}" fill="var(--stand-2)"/>
        <path d="M${n1(X - tw2 * .55)},${n1(top + .1 * D)} L${n1(X - bw * .6)},${n1(bot - .04 * D)}" stroke="#fff" stroke-width="${n1(Math.max(1, .03 * D))}" opacity=".35" stroke-linecap="round"/>`;
    }
    // Sprinkles that land on the counter.
    function messArt() {
      const g = G, D = g.D, r = C.rng(41), slab = Math.max(3, .08 * D), len = Math.max(4, .13 * D), wd = Math.max(1.6, .045 * D);
      const cols = C.dark() ? SPR : SPR.slice(0, 6);
      let o = '';
      for (let i = 0; i < 18; i++) {
        let x = g.X + (r() - .5) * 5.4 * D;
        if (Math.abs(x - g.X) < .32 * D) x += .7 * D * Math.sign(x - g.X || 1);
        x = clamp(x, 4, g.w - 4);
        const y = g.ground + slab * (.25 + r() * .5), a = (r() - .5) * 50;
        o += `<path d="M${n1(-len / 2)},0 H${n1(len / 2)}" transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(a)})" stroke="${cols[i % cols.length]}" stroke-width="${n1(wd)}" stroke-linecap="round"/>`;
      }
      return o;
    }

    function build() {
      const g = G, D = g.D, N = S.goal, k = D / 100;
      g.k = k; g.N = N;
      g.coneTop = g.ground - 1.42 * D;
      const r = C.rng(11 + N);
      g.cx = [g.X]; g.cy = [g.coneTop]; g.rot = [0];
      for (let i = 1; i <= N; i++) {
        g.cx[i] = g.X + (i === 1 ? 0 : (r() - .5) * .12 * D);
        g.cy[i] = g.coneTop - .2 * D - (i - 1) * P * D;
        g.rot[i] = (r() - .5) * 9;
      }
      g.yb = g.cy[N] - 1.22 * D;
      g.rest = [g.X + .5 * D, g.yb - CR * D];
      g.top = [g.cx[N], g.cy[N] - 1.34 * D];
      const defs = `<defs>
        ${FL.map(f => `<radialGradient id="fl-${f.id}" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="${f.c0}"/><stop offset=".5" stop-color="${f.c1}"/><stop offset="1" stop-color="${f.c2}"/></radialGradient>`).join('')}
        <clipPath id="scoopClip"><path d="${SCOOP}"/></clipPath>
        <pattern id="waffle" patternUnits="userSpaceOnUse" width="17" height="17" patternTransform="rotate(42)"><path d="M0,0 H17 M0,0 V17" stroke="#bf7726" stroke-width="3.2" opacity=".75"/></pattern>
        <linearGradient id="coneG" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#f8c46e"/><stop offset=".6" stop-color="#e79c3c"/><stop offset="1" stop-color="#cc7c24"/></linearGradient>
        <radialGradient id="cherryG" cx="36%" cy="30%" r="75%"><stop offset="0" stop-color="#ff7d8d"/><stop offset=".55" stop-color="#e3203a"/><stop offset="1" stop-color="#a50f25"/></radialGradient></defs>`;
      let scoops = '';
      for (let i = 1; i <= N; i++) scoops += `<g class="scoop" data-i="${i}" transform="translate(${n1(g.cx[i])} ${n1(g.cy[i])})" style="display:none"><g class="sIn">${scoopArt(i)}</g></g>`;
      svg.setAttribute('viewBox', `0 0 ${n1(g.w)} ${n1(g.h)}`);
      svg.innerHTML = defs + `<g id="counter">${counterArt()}</g><g id="ladder">${ladderArt()}</g>
        <path id="board" d="${boardD(0)}" fill="var(--board)" stroke="var(--board-edge)" stroke-width="${n1(Math.max(1, .025 * D))}" stroke-linejoin="round"/>
        <g id="served">
          <g id="stack">
            <g id="scoops">${scoops}</g>
            <g id="fudge" transform="translate(${n1(g.cx[N])} ${n1(g.cy[N])})" style="display:none"><g id="fudgeIn"><g transform="rotate(${n1(g.rot[N])}) scale(${k.toFixed(4)})">${fudgeArt()}</g></g></g>
            <g id="cone" transform="translate(${n1(g.X)} ${n1(g.coneTop)}) scale(${k.toFixed(4)})">${coneArt()}</g>
            <g id="stand">${standArt()}</g>
            <g id="cream" transform="translate(${n1(g.cx[N])} ${n1(g.cy[N] - .42 * D)})" style="display:none"><g id="creamIn"><g transform="scale(${k.toFixed(4)} ${(k * 1.25).toFixed(4)})">${CREAM}</g></g></g>
          </g>
          <g id="mess" style="display:none">${messArt()}</g>
          <g id="cherryPos" transform="translate(${n1(g.rest[0])} ${n1(g.rest[1])})"><g id="cherryIn"><g class="chBob"><g transform="scale(${(k * CR / .26).toFixed(4)})">${cherryArt()}</g></g></g></g>
        </g>`;
      E = {};
      ['counter', 'ladder', 'board', 'served', 'stack', 'scoops', 'fudge', 'fudgeIn', 'cone', 'stand', 'cream', 'creamIn', 'mess', 'cherryPos', 'cherryIn', 'goggles'].forEach(id => { E[id] = svg.querySelector('#' + id); });
      E.scoop = [null, ...svg.querySelectorAll('.scoop')];
      E.bob = svg.querySelector('.chBob');
      // Animated pieces move around their bottoms, or their middles.
      const vb = (el, o) => { el.style.transformBox = 'view-box'; el.style.transformOrigin = o; };
      E.scoop.forEach(sc => { if (sc) vb(sc.firstElementChild, `0px ${n1(.4 * D)}px`); });
      vb(E.fudgeIn, `0px ${n1(-.56 * D)}px`);
      vb(E.creamIn, '0px 0px');
      vb(E.stack, `${n1(g.X)}px ${n1(g.ground)}px`);
      vb(E.served, `${n1(g.X)}px ${n1(g.ground)}px`);
      const rb = C.rng(3);
      svg.querySelectorAll('.blink').forEach(el => { el.style.animationDelay = (-rb() * 5).toFixed(2) + 's'; });
    }

    // ---- Static pictures ----
    function stopAll() {
      if (tw) { tw.cancel(); tw = null; }
      fxRun++;
      fx.getContext('2d').clearRect(0, 0, fx.width, fx.height);
      svg.getAnimations({ subtree: true }).forEach(a => { if (!(window.CSSAnimation && a instanceof CSSAnimation)) a.cancel(); });
    }
    function look() {
      const [tx, ty] = G.rest;
      for (let i = 1; i <= G.N; i++) {
        const dx = tx - G.cx[i], dy = ty - G.cy[i], l = Math.hypot(dx, dy) || 1;
        E.scoop[i].querySelector('.pupils').setAttribute('transform', `translate(${n1(dx / l * 3.6)} ${n1(dy / l * 3.6)})`);
      }
    }
    function showScoops(n) { for (let i = 1; i <= G.N; i++) E.scoop[i].style.display = i <= n ? '' : 'none'; }
    function setHappy(i, on) {
      const sc = E.scoop[i];
      sc.querySelector('.look').style.display = on ? 'none' : '';
      sc.querySelector('.happy').style.display = on ? '' : 'none';
    }
    function cherryHappy(on) {
      svg.querySelector('.chLook').style.display = on ? 'none' : '';
      svg.querySelector('.chHappy').style.display = on ? '' : 'none';
    }
    function setGoggles(st) {
      goggles = st;
      E.goggles.style.display = st === 'off' ? 'none' : '';
      if (st === 'up') E.goggles.setAttribute('transform', 'translate(0 -15) scale(.85)'); else E.goggles.removeAttribute('transform');
      E.bob.classList.toggle('ready', st === 'on');
    }
    function setSprinkles(on) { svg.querySelectorAll('.spr').forEach(el => { el.style.display = on ? '' : 'none'; }); }
    function setSundae(on) {
      sundae = on;
      E.fudge.style.display = on ? '' : 'none';
      E.cream.style.display = on ? '' : 'none';
      E.mess.style.display = on ? '' : 'none';
      setSprinkles(on);
      for (let i = 1; i <= G.N; i++) setHappy(i, on);
      const [x, y] = on ? G.top : G.rest;
      E.cherryPos.setAttribute('transform', `translate(${n1(x)} ${n1(y)})`);
      cherryHappy(on);
    }
    function drawStatic() {
      stopAll();
      mode = 'idle';
      const n = S.count, N = S.goal, atGoal = n === N;
      showScoops(n);
      look();
      setSundae(atGoal);
      setGoggles(atGoal ? 'up' : n === N - 1 && n > 0 ? 'on' : 'off');
      E.board.setAttribute('d', boardD(0));
      E.cherryIn.removeAttribute('transform');
      placeText(atGoal);
    }
    function placeText(showWords) {
      const g = G, c = g.cBox;
      wordsShown = showWords;
      countEl.hidden = showWords; wordsEl.hidden = !showWords;
      if (!showWords) {
        Object.assign(countEl.style, { left: n1(c.x) + 'px', top: n1(c.y) + 'px', width: n1(c.w) + 'px', height: n1(c.h) + 'px', lineHeight: n1(c.h) + 'px' });
        countEl.textContent = t('of', { n: S.count, goal: S.goal });
        C.fit(countEl, Math.min(c.h * .8, 150), 9);
        return;
      }
      let b;
      if (g.side) b = { x: c.x, y: g.regTop + g.h * .02, w: c.w, h: g.regBot - g.regTop - g.h * .04, max: Math.min(c.h * 1.15, g.h * .22, 170) };
      else { const l = g.gap + g.btn + 8, r = g.w - C.againWidth() - g.gap - 8; b = { x: l, y: c.y, w: Math.max(30, r - l), h: c.h, max: c.h * .8 }; }
      Object.assign(wordsEl.style, { left: n1(b.x) + 'px', top: n1(b.y) + 'px', width: n1(b.w) + 'px', height: n1(b.h) + 'px' });
      wordsEl.textContent = C.reward();
      const small = C.fit(wordsEl, b.max, 9) < 11;
      C.banner(small);
      if (small) wordsEl.textContent = '';
    }

    // ---- Layout: wide windows put the count beside the tower, tall ones under it ----
    function layout(w, hh) {
      const cs = getComputedStyle(win);
      const btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      const N = S.goal, units = 4.2 + (N - 1) * P;
      const pad = clamp(hh * .02, 3, 12);
      const g = { w, h: hh, btn, gap, pad, side: w >= hh * .95 };
      if (g.side) {
        g.D = Math.min((hh - pad * 2) / (units + .3), w * .18, 150);
        g.ground = hh - pad - .3 * g.D;
        g.X = Math.max(gap + btn + .62 * g.D + 6, w * .27);
        g.regTop = pad;
        g.regBot = hh - gap - btn - 6;
        const x0 = g.X + 1.52 * g.D + pad, x1 = w - pad - 2;
        const ch = Math.min(clamp(hh * .22, 18, 160), g.regBot - g.regTop);
        g.cBox = { x: x0, w: x1 - x0, h: ch, y: g.regTop + (g.regBot - g.regTop - ch) / 2 };
        win.style.removeProperty('--btn-bottom');
      } else {
        const rowH = clamp(hh * .11, 18, 86);
        g.D = Math.min((hh - rowH - pad) / (units + .08), w / 2.7, 150);
        g.ground = hh - rowH - .08 * g.D;
        g.X = w / 2 - .41 * g.D;
        const l = gap + btn + 8;
        g.cBox = { x: l, y: hh - rowH, w: w - 2 * l, h: rowH };
        win.style.setProperty('--btn-bottom', n1(Math.max(gap, (rowH - btn) / 2)) + 'px');
      }
      G = g;
      ep++;
      build();
      drawStatic();
      offerAgain();
    }

    // ---- Sounds: soft, made here, quiet ----
    const whoosh = (at = 0) => C.snd.noise({ freq: 900, freq2: 2400, q: .9, dur: .22, vol: .025, at });
    const plop = (i, at = 0) => { const k = 1 + i * .025; C.snd.tone({ f: 330 * k, f2: 140 * k, dur: .15, vol: .11, at }); C.snd.noise({ type: 'lowpass', freq: 700, dur: .07, vol: .04, at }); };
    const unplop = () => C.snd.tone({ f: 180, f2: 470, dur: .12, vol: .07 });
    const glug = () => { C.snd.tone({ f: 170, f2: 110, dur: .18, vol: .06, lp: 700 }); C.snd.tone({ f: 150, f2: 100, dur: .18, vol: .05, at: .15, lp: 700 }); };
    const pssh = () => C.snd.noise({ type: 'highpass', freq: 3200, dur: .32, vol: .03 });
    const boing = b => C.snd.tone({ f: 190 + b * 70, f2: 520 + b * 140, type: 'triangle', dur: .28, vol: .08, glide: .2 });
    const splashSnd = () => { C.snd.noise({ type: 'lowpass', freq: 1500, freq2: 300, dur: .5, vol: .1 }); [1568, 2093, 2637, 3136, 3520].forEach((f, i) => C.snd.bell(f, { at: .05 + i * .05, vol: .028, dur: .7 })); };
    const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093];
    const waveNote = (i, N) => C.snd.tone({ f: PENTA[Math.round((i - 1) / Math.max(1, N - 1) * 10)], type: 'triangle', dur: .16, vol: .045 });
    const chime = () => [784, 988, 1175, 1568].forEach((f, i) => C.snd.bell(f, { at: i * .1, vol: .05, dur: 1.2 }));
    const thunk = at => C.snd.tone({ f: 200, f2: 90, dur: .12, vol: .08, at });
    const tick = (i, at) => C.snd.tone({ f: 900 + i * 60, type: 'triangle', dur: .05, vol: .03, at });

    // ---- Steps ----
    function tossIn(i) {
      const sc = E.scoop[i]; if (!sc) return;
      const sIn = sc.firstElementChild, D = G.D;
      sIn.getAnimations().forEach(a => a.cancel());
      sc.style.display = '';
      if (S.rm) { setHappy(i, false); return; }
      // It flies in from the left with its eyes squeezed shut, and opens them when it lands.
      setHappy(i, true);
      const scene0 = G;
      setTimeout(() => { if (G === scene0 && !sundae) setHappy(i, false); }, 470);
      const cx = G.cx[i], cy = G.cy[i], x0 = -(cx + .9 * D), y0 = .3 * D;
      const pk = clamp(cy - .55 * D - 2, .2 * D, 1.1 * D), fr = [];
      for (let j = 0; j <= 12; j++) {
        const u = j / 12, x = x0 * (1 - u), y = y0 * (1 - u) - pk * 4 * u * (1 - u);
        fr.push({ offset: u * .7, transform: `translate(${n1(x)}px, ${n1(y)}px) rotate(${n1(-70 * (1 - u))}deg) scale(1, 1)` });
      }
      fr.push({ offset: .8, transform: 'translate(0px, 0px) rotate(0deg) scale(1.22, .76)' }, { offset: .9, transform: 'translate(0px, 0px) rotate(0deg) scale(.94, 1.07)' }, { offset: 1, transform: 'translate(0px, 0px) rotate(0deg) scale(1, 1)' });
      sIn.animate(fr, { duration: 660, easing: 'linear' });
      // The tower gives a little under it, like a spring, and stands straight again.
      E.stack.animate([{ transform: 'scale(1, 1)' }, { transform: 'scale(1.025, .965)', offset: .4 }, { transform: 'scale(1, 1)' }], { duration: 380, delay: 460, easing: 'ease-out' });
      later(() => { if (!sundae && mode === 'idle') hop(E.cherryIn, D * .6); }, 480);
      whoosh(); plop(i, .45);
    }
    function popOut(i) {
      const sc = E.scoop[i]; if (!sc) return;
      const sIn = sc.firstElementChild, D = G.D;
      sIn.getAnimations().forEach(a => a.cancel());
      if (S.rm) { sc.style.display = 'none'; return; }
      sc.style.display = '';
      const a = sIn.animate([{ transform: 'translate(0px, 0px) scale(1, 1)', opacity: 1 }, { transform: `translate(0px, ${n1(-.35 * D)}px) scale(1.08, .94)`, opacity: 1, offset: .35 }, { transform: `translate(${n1(-.9 * D)}px, ${n1(-.2 * D)}px) scale(.2, .2)`, opacity: 0 }], { duration: 340, easing: 'ease-in' });
      a.onfinish = () => { if (i > S.count) sc.style.display = 'none'; };
    }
    function hop(el, D, big) {
      el.animate([{ transform: 'translate(0px, 0px) scale(1, 1)' }, { transform: `translate(0px, ${n1(-(big ? .4 : .17) * D)}px) scale(.95, 1.07)`, offset: .45 }, { transform: 'translate(0px, 0px) scale(1.07, .94)', offset: .8 }, { transform: 'translate(0px, 0px) scale(1, 1)' }], { duration: big ? 460 : 380, easing: 'ease-out' });
    }

    // ---- The goal: fudge, cream, the high dive, the splash, and the wave ----
    async function dive(gone) {
      const D = G.D, [rx, ry] = G.rest, [tx, ty] = G.top, ci = E.cherryIn, R = CR * D, fc = .62;
      E.bob.classList.remove('ready');
      const set = (dx, dy, a, sx, sy) => ci.setAttribute('transform', `translate(${n1(dx)} ${n1(dy)}) rotate(${n1(a)}) translate(0 ${n1(R)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(0 ${n1(-R)})`);
      const bend = b => E.board.setAttribute('d', boardD(b));
      // One bounce to test the board.
      const d1 = .13 * D, hopH = .34 * D;
      boing(0);
      tw = C.tween(440, (e, k) => {
        if (k < .35) { const m = C.ease.out(k / .35); bend(d1 * m); set(0, d1 * fc * m, 0, 1 + .14 * m, 1 - .16 * m); return; }
        const m = (k - .35) / .65, s = Math.sin(m * Math.PI);
        bend(d1 * (1 - m) * Math.cos(m * Math.PI * 2.5));
        set(0, d1 * fc * (1 - m) - hopH * 4 * m * (1 - m), 0, 1 - .07 * s, 1 + .1 * s);
      }, C.ease.lin);
      if (!(await tw) || gone()) return false;
      // A deeper one, and off it goes.
      const d2 = .22 * D;
      boing(1);
      tw = C.tween(200, e => { bend(d2 * e); set(0, d2 * fc * e, 0, 1 + .18 * e, 1 - .2 * e); }, C.ease.out);
      if (!(await tw) || gone()) return false;
      whoosh();
      const y0 = d2 * fc, dx1 = tx - rx, dy1 = ty - ry;
      const pk = clamp((ry + ty) / 2 - R - 4, .2 * D, .72 * D);
      tw = C.tween(640, (e, u) => {
        const st = Math.pow(1 - Math.min(1, u * 3), 2);
        bend(d2 * Math.pow(1 - Math.min(1, u * 1.6), 2) * Math.cos(u * Math.PI * 7));
        set(dx1 * u, y0 + (dy1 - y0) * u - pk * 4 * u * (1 - u), -720 * C.ease.inOut(u), 1 - .1 * st, 1 + .14 * st);
      }, C.ease.lin);
      if (!(await tw) || gone()) return false;
      bend(0);
      return true;
    }
    async function finale() {
      const gone = ender(), D = G.D, N = S.goal;
      if (S.rm) { drawStatic(); chime(); C.showAgain(0); return; }
      mode = 'finale';
      const stepMs = clamp(900 / N, 40, 90);
      C.busy(4400 + N * stepMs);
      setGoggles('on');
      await sleep(520); if (gone()) return;
      // Fudge pours over the top scoop.
      E.fudge.style.display = '';
      E.fudgeIn.animate([{ transform: 'scale(1, 0)' }, { transform: 'scale(1, 1.1)', offset: .7 }, { transform: 'scale(1, 1)' }], { duration: 380, easing: 'ease-out' });
      glug();
      await sleep(300); if (gone()) return;
      // Whipped cream swirls up: the pool is ready.
      E.cream.style.display = '';
      E.creamIn.animate([{ transform: 'scale(.3, 0)' }, { transform: 'scale(1.12, 1.18)', offset: .65 }, { transform: 'scale(1, 1)' }], { duration: 380, easing: 'ease-out' });
      pssh();
      await sleep(440); if (gone()) return;
      if (!(await dive(gone))) return;
      // Splash!
      E.cherryPos.setAttribute('transform', `translate(${n1(G.top[0])} ${n1(G.top[1])})`);
      E.cherryIn.removeAttribute('transform');
      E.creamIn.animate([{ transform: 'scale(1.3, .62)' }, { transform: 'scale(.94, 1.08)', offset: .55 }, { transform: 'scale(1, 1)' }], { duration: 460, easing: 'ease-out' });
      E.bob.animate([{ transform: 'scale(1.3, .66)' }, { transform: 'scale(.92, 1.1)', offset: .5 }, { transform: 'scale(1, 1)' }], { duration: 420, easing: 'ease-out' });
      burst(G.top[0], G.top[1] + .1 * D, false);
      splashSnd();
      later(() => { setGoggles('up'); cherryHappy(true); }, 240);
      later(() => { setSprinkles(true); svg.querySelectorAll('.spr').forEach(el => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 })); }, 380);
      later(() => { E.mess.style.display = ''; E.mess.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400 }); }, 1000);
      await sleep(420); if (gone()) return;
      // The wave: every scoop hops in turn, from the cone up to the cherry.
      for (let i = 1; i <= N; i++) later(() => { hop(E.scoop[i].firstElementChild, D); setHappy(i, true); waveNote(i, N); }, (i - 1) * stepMs);
      later(() => { [E.fudgeIn, E.creamIn].forEach(el => hop(el, D)); }, (N - 1) * stepMs);
      later(() => { hop(E.cherryIn, D, true); C.snd.tone({ f: 1400, f2: 2100, dur: .12, vol: .05 }); }, N * stepMs + 60);
      await sleep(N * stepMs + 420); if (gone()) return;
      setSundae(true);
      setGoggles('up');
      placeText(true);
      wordsEl.classList.remove('pop'); void wordsEl.offsetWidth; wordsEl.classList.add('pop');
      chime();
      C.showAgain(300);
      mode = 'idle';
    }

    // Sprinkles fly on a canvas: a fountain from the cream and a shower over the whole window.
    function burst(x, y, small) {
      const run = ++fxRun;
      const dpr = Math.min(2, C.dpr() || 1), W = G.w, H = G.h, D = G.D;
      fx.width = Math.round(W * dpr); fx.height = Math.round(H * dpr);
      const ctx = fx.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const r = C.rng(97 + S.count), cols = C.dark() ? SPR : SPR.slice(0, 6);
      const len = clamp(D * .2, 5, 20), wd = clamp(D * .07, 2, 7), grav = H * 2.4;
      const n = small ? 22 : Math.round(clamp(W * H / 4000, 45, 260));
      const ps = [];
      for (let i = 0; i < n; i++) {
        const p = { c: cols[i % cols.length], a: r() * 6.3, va: (r() - .5) * 16, t0: 0 };
        if (!small && i % 3 === 2) { p.x = r() * W; p.y = -len - r() * H * .2; p.vx = (r() - .5) * W * .1; p.vy = H * (.1 + r() * .3); p.t0 = .12 + r() * .55; }
        else {
          const up = Math.sqrt(2 * grav * Math.max(H * .06, y - len)) * (.35 + r() * .65);
          p.x = x; p.y = y; p.vx = (r() - .5) * 2 * (small ? D * 2.5 : W * .6); p.vy = -up * (small ? .4 : 1);
        }
        ps.push(p);
      }
      const t0 = performance.now();
      const frame = now => {
        if (run !== fxRun) return;
        const T = (now - t0) / 1000;
        ctx.clearRect(0, 0, W, H);
        ctx.lineCap = 'round'; ctx.lineWidth = wd;
        let alive = 0;
        for (const p of ps) {
          const tt = T - p.t0;
          if (tt < 0) { alive++; continue; }
          const px = p.x + p.vx * tt, py = p.y + p.vy * tt + .5 * grav * tt * tt, a = p.a + p.va * tt;
          if (py > H + len) continue;
          const fade = small ? 1 - tt / .8 : 1;
          if (fade <= 0) continue;
          alive++;
          ctx.globalAlpha = fade;
          ctx.strokeStyle = p.c;
          const dx = Math.cos(a) * len / 2, dy = Math.sin(a) * len / 2;
          ctx.beginPath(); ctx.moveTo(px - dx, py - dy); ctx.lineTo(px + dx, py + dy); ctx.stroke();
        }
        ctx.globalAlpha = 1;
        if (alive && T < 3.2) requestAnimationFrame(frame); else ctx.clearRect(0, 0, W, H);
      };
      requestAnimationFrame(frame);
    }

    // ---- New cone: the sundae is served, a new cone drops in, and a new cherry climbs the ladder ----
    async function newCone() {
      const gone = ender();
      if (S.rm) { drawStatic(); return; }
      stopAll();
      mode = 'again';
      C.busy(1900);
      placeText(false);
      E.served.animate([{ transform: 'translate(0px, 0px) rotate(0deg)' }, { transform: `translate(${n1(-(G.X + 1.7 * G.D + 24))}px, 0px) rotate(-8deg)` }], { duration: 520, easing: 'cubic-bezier(.55,0,.8,.3)', fill: 'forwards' });
      C.snd.noise({ freq: 500, freq2: 1600, q: .7, dur: .45, vol: .03 });
      await sleep(540); if (gone()) return;
      drawStatic();
      mode = 'again';
      E.stack.animate([{ transform: `translate(0px, ${n1(-G.ground)}px)` }, { transform: 'translate(0px, 5px) scale(1.04, .94)', offset: .75 }, { transform: 'translate(0px, 0px) scale(1, 1)' }], { duration: 460, easing: 'cubic-bezier(.4,0,.6,1)' });
      thunk(.34);
      // The cherry climbs from the foot of the ladder, then hops onto its spot on the board.
      const D = G.D, R = CR * D, [rx, ry] = G.rest, lx = G.X + 1.07 * D - rx, ly = G.ground - R - ry;
      const rungs = Math.max(3, Math.round((G.ground - G.yb) / (P * D)));
      for (let i = 0; i < Math.min(rungs, 14); i++) tick(i, .1 + i * (.55 / Math.min(rungs, 14)));
      tw = C.tween(820, (e, u) => {
        let dx, dy;
        if (u < .72) { const m = u / .72; dx = lx; dy = ly * (1 - m) - Math.abs(Math.sin(m * Math.PI * rungs * .5)) * .1 * D; }
        else { const m = (u - .72) / .28; dx = lx * (1 - m); dy = -.3 * D * 4 * m * (1 - m); }
        E.cherryIn.setAttribute('transform', `translate(${n1(dx)} ${n1(dy)})`);
      }, C.ease.lin);
      await tw;
      if (gone()) return;
      E.cherryIn.removeAttribute('transform');
      mode = 'idle';
    }

    return {
      layout,
      render(o) {
        wordsEl.classList.remove('pop');
        if (o.reason === 'again') { newCone(); return; }
        if (o.instant || o.dir === 0) { drawStatic(); offerAgain(); return; }
        if (mode !== 'idle') drawStatic();
        if (o.dir > 0 && o.to === S.goal) { placeText(false); tossIn(S.goal); finale(); return; }
        if (o.dir < 0 && o.from === S.goal) { drawStatic(); popOut(o.from); unplop(); C.busy(400); return; }
        if (o.dir > 0) { tossIn(o.to); C.busy(720); }
        else { popOut(o.from); unplop(); C.busy(400); }
        setGoggles(S.count === S.goal - 1 && S.count > 0 ? 'on' : 'off');
        placeText(false);
      },
      bump(dir) {
        if (dir > 0 && sundae && mode === 'idle' && !S.rm) {
          hop(E.cherryIn, G.D, true);
          burst(G.top[0], G.top[1], true);
          C.snd.tone({ f: 1200, f2: 1800, dur: .1, vol: .05 });
        }
      },
      theme() { if (sundae) E.mess.innerHTML = messArt(); },
      motion() { ep++; drawStatic(); offerAgain(); },
      state() {
        const vis = E.scoop ? E.scoop.filter(s => s && s.style.display !== 'none').length : 0;
        return { scoops: vis, D: n1(G.D), side: G.side, sundae, goggles, mode, wordsShown, countText: countEl.hidden ? '' : countEl.textContent, wordsText: wordsEl.hidden ? '' : wordsEl.textContent };
      }
    };
  }
});
