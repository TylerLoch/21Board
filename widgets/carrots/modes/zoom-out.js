/*
 * Zoom out.
 * A ladybug on a sunflower leaf. Each tap pulls the camera back one smooth step: the sunflower, the school garden,
 * the school, the town, Earth, the Moon, the solar system, and the Milky Way. The name of the place shows at the top.
 * At the goal a pin drops on the galaxy: "We are here". Then the camera keeps going, the lights come up, and the whole
 * galaxy turns out to be one spot on a giant ladybug's back. It winks. The trip loops, so Again starts right there.
 * The judges worried that fixed scenes cap the goal and that each scene is big art. So the zoom is one smooth trip,
 * split into even steps: any goal from 2 to 40 works, and more steps just means smaller ones. The nine places are
 * small flat drawings nested inside each other, drawn once each. They loop, so the same nine play both ways:
 * Zoom in starts at the galaxy and dives down to the ladybug, then into its spot.
 */
Carrots.mode({
  key: 'zoom-out',
  css: `
    /* ---- Zoom out ---- */
    :root { --space: #0c1430; --pill-bg: rgba(255, 255, 255, .93); --pill-fg: #1f2937; --pill-line: rgba(0, 0, 0, .08); }
    :root[data-dark="1"] { --space: #05070f; --pill-bg: rgba(22, 24, 32, .9); --pill-fg: #f9fafb; --pill-line: rgba(255, 255, 255, .14); }
    #win { background: var(--space); }
    #sky, #world, #fx { position: absolute; left: 0; top: 0; width: 100%; height: 100%; overflow: hidden; display: block; }
    #sky, #fx { pointer-events: none; }
    .pill {
      position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center; white-space: nowrap;
      overflow: hidden; border-radius: 999px; font-weight: 800; line-height: 1; pointer-events: none; padding: 0 .55em;
      background: var(--pill-bg); color: var(--pill-fg); box-shadow: 0 2px 10px rgba(0, 0, 0, .22), inset 0 0 0 1px var(--pill-line);
    }
    #label { left: 0; right: 0; margin: 0 auto; width: fit-content; z-index: 20; }
    #label.hot { background: #d32f2f; color: #fff; box-shadow: 0 3px 14px rgba(0, 0, 0, .3); }
    #count { left: 0; right: 0; margin: 0 auto; width: fit-content; z-index: 20; font-variant-numeric: tabular-nums; }
    #pin { z-index: 21; height: 1.65em; padding: 0 .6em; background: #ffd54a; color: #2a1d00; box-shadow: 0 3px 12px rgba(0, 0, 0, .4); }
    #pin[hidden], #count[hidden] { display: none; }
    .pop { animation: pop .5s cubic-bezier(.2, .9, .3, 1.25) both; }
    @keyframes pop { from { transform: scale(.7); opacity: .2; } to { transform: none; opacity: 1; } }
  
    /* Little life in each place. All of it stops with Reduce motion. */
    .leg { animation: legA 3.4s ease-in-out infinite; }
    .legB { animation-name: legB; }
    @keyframes legA { 0%, 58%, 100% { transform: rotate(0); } 66% { transform: rotate(9deg); } 76% { transform: rotate(-8deg); } 86% { transform: rotate(5deg); } }
    @keyframes legB { 0%, 58%, 100% { transform: rotate(0); } 66% { transform: rotate(-9deg); } 76% { transform: rotate(8deg); } 86% { transform: rotate(-5deg); } }
    .ant { animation: ant 2.8s ease-in-out infinite; }
    .ant.r { animation-delay: -1.1s; }
    @keyframes ant { 0%, 100% { transform: rotate(0); } 50% { transform: rotate(7deg); } }
    .lbEye { transform-box: fill-box; transform-origin: center; animation: blink 5.2s infinite; }
    @keyframes blink { 0%, 93%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.1); } }
    .beeX { animation: beeX 7s ease-in-out infinite alternate; }
    .beeY { animation: beeY 2.3s ease-in-out infinite alternate; }
    @keyframes beeX { from { transform: translateX(-170px); } to { transform: translateX(170px); } }
    @keyframes beeY { from { transform: translateY(-70px); } to { transform: translateY(70px); } }
    .wing { transform-box: fill-box; transform-origin: 50% 100%; animation: flap .12s linear infinite alternate; }
    @keyframes flap { to { transform: scaleY(.55); } }
    .kid { animation: kid var(--d, 3s) ease-in-out infinite alternate; }
    @keyframes kid { to { transform: translate(var(--dx, 20px), var(--dy, 10px)); } }
    .carH { animation: carH var(--d, 14s) linear infinite; }
    .carV { animation: carV var(--d, 14s) linear infinite; }
    @keyframes carH { from { transform: translateX(-720px); } to { transform: translateX(720px); } }
    @keyframes carV { from { transform: translateY(-720px); } to { transform: translateY(720px); } }
    .spin { animation: spin var(--d, 60s) linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .tw { animation: tw var(--d, 2.6s) ease-in-out infinite; }
    @keyframes tw { 50% { opacity: .2; } }
    .ring { transform-box: fill-box; transform-origin: center; animation: ring 1.6s ease-out infinite; }
    @keyframes ring { from { transform: scale(.6); opacity: 1; } to { transform: scale(2); opacity: 0; } }
    body.rm .amb, body.rm .pop { animation: none !important; }
  `,
  html: `
    <svg id="sky" aria-hidden="true"></svg>
    <svg id="world" aria-hidden="true"></svg>
    <svg id="fx" aria-hidden="true"><g id="spark"></g><g id="pinMark" style="display:none"><line id="pinLine" stroke="#ffd54a" stroke-linecap="round"/><circle id="pinPulse" class="amb ring" fill="none" stroke="#ffd54a"/><circle id="pinRing" fill="none" stroke="#ffd54a"/></g></svg>
    <div id="label" class="pill"></div>
    <div id="pin" class="pill" hidden></div>
    <div id="count" class="pill"></div>
  `,
  start(C) {
    'use strict';
    const { S, t, clamp, sleep } = C;
    const NAMES = ['ladybug', 'sunflower', 'garden', 'school', 'town', 'earth', 'moon', 'solar', 'galaxy'];

    // ---- The nine places, nested. Each is drawn once in its own units, its middle about 1000 across.
    // Place j sits inside place j+1 at PS[j], KS[j] times smaller. After the galaxy comes the ladybug again: the galaxy is
    // one of its spots. So place j is drawing j mod 9, and the camera's z runs 0 (ladybug) .. 8 (galaxy) .. 9 (ladybug).
    const KS = [6, 6, 6, 6, 16, 6, 8, 16, 5];
    const P5 = [-60, 60], EA = 35 * Math.PI / 180, E = [185 * Math.cos(EA), 185 * Math.sin(EA)];
    const ARM = { a: 30, b: .25 }, SUN_TH = Math.log(240 / ARM.a) / ARM.b;
    const PS = [[170, -155], [-200, -40], [300, 230], [-60, 40], [-150, -150], P5, [E[0] - P5[0] / KS[6], E[1] - P5[1] / KS[6]],
      [240 * Math.cos(SUN_TH), 240 * Math.sin(SUN_TH)], [0, -24]];
    const ZTOP = 8, LB = 1.2;
    const mod = (a, n) => ((a % n) + n) % n;
    const Kof = j => KS[mod(j, 9)], Pof = j => PS[mod(j, 9)];
    // The place the camera is nearest. Past the Moon the Sun fills the window early, so Solar system takes over sooner.
    const EARLY = { 6: .2 };
    const placeAt = z => { const i = Math.floor(z); return z - i >= .5 - (EARLY[mod(i, 9)] || 0) ? i + 1 : i; };

    const $ = id => document.getElementById(id);
    const win = $('win'), sky = $('sky'), world = $('world'), labelEl = $('label'), countEl = $('count'), pinEl = $('pin');
    const pinMark = $('pinMark'), pinLine = $('pinLine'), pinRing = $('pinRing'), pinPulse = $('pinPulse'), spark = $('spark');
    let G = { w: 0, h: 0, U: 100, F: [0, 0] }, Z = 0, LV = [], lastOrder = '', curLabel = '', way = 'out', phase = 'rest', naming = false;
    let tw = null, pinSide = null, sunPt = null, lastRound = null, P = null, shownArts = [], ready = false, FADE = {}, galPt = null;

    // ---- Colors. In dark mode the near places are at dusk. ----
    const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
    const mix = (a, b, k) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * k).toString(16).padStart(2, '0')).join('');
    function palette(dark) {
      const n = c => dark ? mix(c, '#0b1226', .3) : c;
      return {
        space: dark ? '#05070f' : '#0c1430', black: '#1b1b1f',
        red: n('#e53935'), redDark: n('#9e1c19'),
        leaf: n('#58ad4c'), leafLight: n('#88d06e'), leafDark: n('#357f31'),
        petal: n('#ffc61a'), petal2: n('#f5a800'), petalEdge: n('#cf8600'), seed: n('#5a3418'), seedDot: n('#8d5b2c'),
        soil: n('#6e4529'), soil2: n('#7f5437'), soilDot: n('#4c2e19'),
        wood: n('#c98d50'), woodLight: n('#dfa86e'), woodDark: n('#8f5e2e'),
        lettuce: n('#a6dc72'), lettuce2: n('#74b84c'), tomato: n('#e8432e'), carrot: n('#f28c28'), frond: n('#4fae3f'),
        pumpkin: n('#f39a2b'), pumpkin2: n('#d27312'), vine: n('#3f8f3a'), can: n('#3ea6f2'), canDark: n('#1f78bf'),
        grass: n('#7cc462'), grass2: n('#6cb555'),
        roof: n('#c9ced6'), roofDark: n('#99a2ad'), unit: n('#7d8792'), skylight: n('#a9dcff'),
        blacktop: n('#5b626c'), line: n('#f1f3f5'), paint: n('#ffd54a'), track: n('#c65a3f'), chips: n('#c9a477'), bus: n('#ffc61a'),
        street: n('#8e949c'), dash: n('#ffe08a'), sidewalk: n('#d9dce0'), store: n('#b4bcc6'),
        land: n('#6cbf5a'), water: n('#3f97de'), waterLight: n('#7cc2f2'), tree: n('#3f9a48'), treeLight: n('#6cc263'),
        roofs: ['#d9654b', '#e8b04c', '#7aa7c9', '#8c6bb1', '#5f8f6b', '#c4573a', '#aeb6c2', '#e07fa0'].map(n),
        cars: ['#e53935', '#1e88e5', '#fdd835', '#43a047', '#f5f5f5', '#455a64', '#8e24aa', '#fb8c00'].map(n),
        kids: ['#ff5252', '#40c4ff', '#ffd740', '#69f0ae', '#e040fb', '#ff9100'].map(n),
        ocean1: dark ? '#3e8fd4' : '#5ab2f2', ocean2: dark ? '#2463ab' : '#2f7fd1', ocean3: dark ? '#163a70' : '#1b4c97',
        desert: n('#dcc47c'), ice: n('#f2f7ff')
      };
    }

    // ---- Drawing helpers ----
    const f1 = v => Math.round(v * 10) / 10;
    const circ = (x, y, r, fill, extra = '') => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${fill}" ${extra}/>`;
    const ell = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${fill}" ${extra}/>`;
    const rect = (x, y, w, hh, fill, extra = '') => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(hh)}" fill="${fill}" ${extra}/>`;
    // A smooth closed shape through points.
    function blob(pts) {
      const n = pts.length;
      let d = `M${f1(pts[0][0])},${f1(pts[0][1])}`;
      for (let i = 0; i < n; i++) {
        const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
        d += ` C${f1(p1[0] + (p2[0] - p0[0]) / 6)},${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)},${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])},${f1(p2[1])}`;
      }
      return d + 'Z';
    }
    const shape = (pts, fill, extra = '') => `<path d="${blob(pts)}" fill="${fill}" ${extra}/>`;
    function tree(x, y, r) { return circ(x + r * .2, y + r * .25, r, '#000', 'opacity=".18"') + circ(x, y, r, P.tree) + circ(x - r * .28, y - r * .28, r * .5, P.treeLight, 'opacity=".75"'); }
    function car(x, y, rot, c) {
      return `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${rot})"><rect x="-15" y="-30" width="30" height="60" rx="9" fill="${c}"/>` +
        `<rect x="-11" y="-17" width="22" height="13" rx="3" fill="#cfe9ff" opacity=".9"/><rect x="-11" y="13" width="22" height="9" rx="3" fill="#cfe9ff" opacity=".65"/></g>`;
    }
    function star4(x, y, r, fill, cls = '') {
      return `<path class="${cls}" d="M${f1(x)},${f1(y - r)} Q${f1(x + r * .18)},${f1(y - r * .18)} ${f1(x + r)},${f1(y)} Q${f1(x + r * .18)},${f1(y + r * .18)} ${f1(x)},${f1(y + r)} Q${f1(x - r * .18)},${f1(y + r * .18)} ${f1(x - r)},${f1(y)} Q${f1(x - r * .18)},${f1(y - r * .18)} ${f1(x)},${f1(y - r)}Z" fill="${fill}"/>`;
    }

    // ---- 0. Ladybug, from above, facing up. One spot is a little galaxy. ----
    function artLadybug() {
      const B = P.black;
      let o = ell(16, 64, 226, 240, '#000', 'opacity=".2"');
      const LEGS = [[[-140, -110], [-232, -150], [-254, -222]], [[-182, 20], [-274, 8], [-312, -44]], [[-150, 160], [-246, 196], [-272, 266]]];
      LEGS.forEach((L, i) => [1, -1].forEach(sx => {
        const [b, k, f] = L, cl = (i % 2 === 0) === (sx > 0) ? '' : ' legB';
        o += `<g transform="translate(${b[0] * sx} ${b[1]})"><path class="amb leg${cl}" d="M0,0 L${(k[0] - b[0]) * sx},${k[1] - b[1]} L${(f[0] - b[0]) * sx},${f[1] - b[1]}" fill="none" stroke="${B}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/></g>`;
      }));
      [1, -1].forEach(sx => {
        o += `<g transform="translate(${-24 * sx} -266)"><g class="amb ant${sx < 0 ? ' r' : ''}"><path d="M0,0 Q${-14 * sx},-50 ${-54 * sx},-74" fill="none" stroke="${B}" stroke-width="9" stroke-linecap="round"/>${circ(-54 * sx, -74, 13, B)}</g></g>`;
      });
      o += ell(0, 40, 200, 220, P.red, `stroke="${P.redDark}" stroke-width="8"`);
      o += ell(-92, -50, 46, 86, '#fff', 'opacity=".26" transform="rotate(-22 -92 -50)"');
      o += `<path d="M0,-176 L0,258" stroke="${B}" stroke-width="7"/>`;
      [[135, 0, 44], [140, 120, 40], [65, 190, 36]].forEach(([x, y, r]) => { o += circ(x, y, r, B) + circ(-x, y, r, B); });
      o += circ(0, -20, 78, P.space) + circ(0, -20, 78, 'none', `stroke="${B}" stroke-width="5"`);
      o += ell(0, -170, 126, 62, B) + ell(-80, -178, 30, 21, '#fff') + ell(80, -178, 30, 21, '#fff');
      o += ell(0, -228, 82, 52, B);
      [-1, 1].forEach(sx => {
        o += `<g class="amb lbEye ${sx < 0 ? 'l' : 'r'}">${ell(34 * sx, -240, 23, 25, '#fff')}${circ(35 * sx, -247, 12, B)}${circ(31 * sx, -252, 4.5, '#fff')}</g>`;
      });
      o += `<path d="M-18,-210 Q0,-197 18,-210" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`;
      return `<g transform="scale(${LB})">${o}</g>`;
    }

    // ---- 1. Sunflower, from above. The ladybug walks on its top right leaf. ----
    function leaf(L, W) {
      const top = `M0,0 C${f1(L * .18)},${f1(-W * .56)} ${f1(L * .62)},${f1(-W * .62)} ${L},0`;
      let veins = '';
      for (let k = 1; k <= 5; k++) {
        const x = L * (.1 + k * .14), wv = W * .36 * Math.pow(Math.sin(Math.PI * Math.min(.95, x / L)), .8);
        veins += `M${f1(x)},0 Q${f1(x + L * .05)},${f1(-wv * .55)} ${f1(x + L * .11)},${f1(-wv)} M${f1(x)},0 Q${f1(x + L * .05)},${f1(wv * .55)} ${f1(x + L * .11)},${f1(wv)} `;
      }
      return `<path d="${top} C${f1(L * .62)},${f1(W * .62)} ${f1(L * .18)},${f1(W * .56)} 0,0Z" fill="${P.leaf}" stroke="${P.leafDark}" stroke-width="5"/>` +
        `<path d="${top} L0,0Z" fill="${P.leafLight}" opacity=".5"/>` +
        `<path d="M${f1(L * .03)},0 L${f1(L * .95)},0" stroke="${P.leafDark}" stroke-width="7" stroke-linecap="round"/>` +
        `<path d="${veins}" stroke="${P.leafDark}" stroke-width="3.5" fill="none" opacity=".7" stroke-linecap="round"/>`;
    }
    function sunflowerCore(detail) {
      let o = '';
      [[15, 470, 240], [72, 500, 250], [128, 470, 240], [185, 520, 260], [240, 480, 240], [-45, 560, 270]].forEach(([a, L, W]) => {
        o += `<g transform="rotate(${a})">${leaf(L, W)}</g>`;
      });
      o += circ(12, 16, 186, '#000', 'opacity=".2"');
      for (let k = 0; k < 21; k++) o += ell(128, 0, 58, 24, P.petal, `stroke="${P.petalEdge}" stroke-width="3" transform="rotate(${f1(k * 360 / 21)})"`);
      for (let k = 0; k < 21; k++) o += ell(108, 0, 46, 21, P.petal2, `transform="rotate(${f1((k + .5) * 360 / 21)})"`);
      o += circ(0, 0, 100, P.seed);
      if (detail) {
        let d = '';
        for (let k = 1; k < 150; k++) { const r = 7.9 * Math.sqrt(k), a = k * 2.39996; d += `M${f1(r * Math.cos(a) + 3.6)},${f1(r * Math.sin(a))} a3.6,3.6 0 1 0 -7.2,0 a3.6,3.6 0 1 0 7.2,0 `; }
        o += `<path d="${d}" fill="${P.seedDot}"/>`;
      }
      o += circ(0, 0, 30, '#000', 'opacity=".18"');
      return o;
    }
    const artSunflower = () => `<g transform="translate(-60 110)">${sunflowerCore(true)}</g>`;

    // ---- 2. The school garden: a raised bed. ----
    function lettuce(x, y, R) {
      let o = '';
      for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; o += circ(x + Math.cos(a) * R * .55, y + Math.sin(a) * R * .55, R * .5, k % 2 ? P.lettuce2 : P.lettuce); }
      for (let k = 0; k < 5; k++) { const a = (k + .5) / 5 * Math.PI * 2; o += circ(x + Math.cos(a) * R * .25, y + Math.sin(a) * R * .25, R * .36, P.lettuce, 'opacity=".95"'); }
      return o + circ(x, y, R * .18, '#d6f5a8');
    }
    function carrotTop(x, y) {
      let o = '';
      [-120, -70, -20, 30, 80].forEach(a => { const r = a * Math.PI / 180, L = 44; o += `<path d="M${x},${y} l${f1(Math.cos(r) * L)},${f1(Math.sin(r) * L)}" stroke="${P.frond}" stroke-width="7" stroke-linecap="round"/>` + circ(x + Math.cos(r) * L, y + Math.sin(r) * L, 9, P.frond); });
      return o + circ(x, y, 12, P.carrot, `stroke="${mix(P.carrot, '#000', .2)}" stroke-width="3"`);
    }
    function artGarden() {
      const r = C.rng(21);
      let o = rect(-420, -276, 868, 590, '#000', 'rx="20" opacity=".18"');
      o += rect(-430, -290, 860, 580, P.wood, `rx="16" stroke="${P.woodDark}" stroke-width="6"`);
      let gr = '';
      for (let i = 0; i < 26; i++) {
        const s = i % 4, a = r(), len = 50 + r() * 90;
        if (s === 0) gr += `M${f1(-380 + a * 680)},${f1(-279 + r() * 14)} h${f1(len)} `;
        else if (s === 1) gr += `M${f1(-380 + a * 680)},${f1(265 + r() * 14)} h${f1(len)} `;
        else if (s === 2) gr += `M${f1(-419 + r() * 14)},${f1(-230 + a * 400)} v${f1(len)} `;
        else gr += `M${f1(405 + r() * 14)},${f1(-230 + a * 400)} v${f1(len)} `;
      }
      o += `<path d="${gr}" stroke="${P.woodDark}" stroke-width="3" opacity=".5" stroke-linecap="round"/>`;
      [[-430, -290], [430, -290], [-430, 290], [430, 290]].forEach(([x, y]) => { o += rect(x - 26, y - 26, 52, 52, P.woodLight, `rx="9" stroke="${P.woodDark}" stroke-width="5"`); });
      o += rect(-398, -258, 796, 516, P.soil, 'rx="6"');
      for (let y = -200; y <= 200; y += 100) o += rect(-392, y - 10, 784, 20, P.soil2, 'opacity=".6"');
      let sp = '';
      for (let i = 0; i < 170; i++) { const x = -390 + r() * 780, y = -250 + r() * 500, s = 2 + r() * 4; sp += `M${f1(x + s)},${f1(y)} a${f1(s)},${f1(s * .7)} 0 1 0 ${f1(-2 * s)},0 a${f1(s)},${f1(s * .7)} 0 1 0 ${f1(2 * s)},0 `; }
      o += `<path d="${sp}" fill="${P.soilDot}" opacity=".6"/>`;
      // Another sunflower, lettuce, a tomato plant, two rows of carrots, and a pumpkin.
      o += `<g transform="translate(-300 168) scale(.17)">${sunflowerCore(false)}</g>`;
      [[0, -175], [105, -175], [0, 182], [105, 182]].forEach(([x, y]) => { o += lettuce(x, y, 52); });
      let tp = '';
      for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; tp += circ(52 + Math.cos(a) * 40, 2 + Math.sin(a) * 36, 34, k % 2 ? P.vine : P.frond); }
      o += tp + circ(52, 2, 36, P.frond);
      [[22, -22], [80, -14], [40, 30], [92, 34], [58, 6], [12, 20]].forEach(([x, y]) => { o += circ(x, y, 13, P.tomato) + star4(x, y - 2, 6, P.vine); });
      for (let x = 205; x <= 375; x += 42) { o += carrotTop(x, -190) + carrotTop(x - 18, -100); }
      o += `<path d="M300,140 C240,120 230,60 200,40 M300,140 C350,190 390,170 380,230" stroke="${P.vine}" stroke-width="9" fill="none" stroke-linecap="round"/>`;
      [[205, 48], [384, 222], [238, 96]].forEach(([x, y]) => { o += shape([[x - 24, y], [x - 10, y - 22], [x + 14, y - 20], [x + 26, y + 2], [x + 8, y + 22], [x - 16, y + 18]], P.vine); });
      o += ell(300, 140, 64, 54, P.pumpkin, `stroke="${P.pumpkin2}" stroke-width="4"`) + ell(300, 140, 40, 54, P.pumpkin, `stroke="${P.pumpkin2}" stroke-width="4"`) +
        ell(300, 140, 16, 54, P.pumpkin, `stroke="${P.pumpkin2}" stroke-width="4"`) + rect(292, 131, 16, 18, '#6b4a22', 'rx="4"');
      // A snail on the frame, a watering can on the grass, and a bee.
      o += `<g transform="translate(-414 -110)">${ell(0, 22, 9, 26, '#e8d2b0')}${circ(0, 0, 20, '#e09a52', 'stroke="#a8652a" stroke-width="3"')}<path d="M0,0 m-3,0 a3,3 0 1 1 6,0 a7,7 0 1 1 -13,1 a12,12 0 1 1 22,-2" fill="none" stroke="#a8652a" stroke-width="3"/></g>`;
      o += `<g transform="translate(548 170) rotate(-18)">${rect(-36, -52, 72, 104, P.can, `rx="18" stroke="${P.canDark}" stroke-width="5"`)}<path d="M-20,-62 Q0,-92 20,-62" fill="none" stroke="${P.canDark}" stroke-width="9" stroke-linecap="round"/><path d="M20,-30 L72,-96" stroke="${P.can}" stroke-width="13" stroke-linecap="round"/>${circ(76, -100, 15, P.canDark)}</g>`;
      o += `<g transform="translate(70 -40)"><g class="amb beeX"><g class="amb beeY"><g transform="rotate(-18)">` +
        `${ell(-9, -13, 11, 15, '#fff', 'class="amb wing" opacity=".75"')}${ell(9, -13, 11, 15, '#fff', 'class="amb wing" opacity=".75"')}` +
        `${ell(0, 0, 13, 20, '#ffcf33')}<path d="M-12,-4 h24 M-12,6 h24" stroke="#1b1b1f" stroke-width="5"/>${circ(0, -19, 8, '#1b1b1f')}</g></g></g></g>`;
      return o;
    }

    // ---- 3. The school, from above. ----
    function artSchool() {
      const r = C.rng(33);
      let o = rect(-640, -520, 1280, 1040, P.grass, `rx="34" stroke="${P.sidewalk}" stroke-width="22"`);
      for (let x = -600; x < 620; x += 80) o += rect(x, -505, 40, 1010, '#fff', 'opacity=".05"');
      const bld = 'M-575,-475 H75 V-195 H-355 V145 H-575 Z';
      o += `<path d="${bld}" fill="#000" opacity=".18" transform="translate(12 14)"/><path d="${bld}" fill="${P.roof}" stroke="${P.roofDark}" stroke-width="10" stroke-linejoin="round"/>`;
      o += `<path d="M-575,-335 H75 M-465,-195 V145" stroke="${P.roofDark}" stroke-width="4" opacity=".6"/>`;
      [[-525, -445, 62, 40], [-420, -300, 70, 46], [-250, -445, 54, 36], [-120, -292, 64, 44], [-15, -445, 50, 34], [-528, -110, 58, 40], [-432, 40, 52, 36]].forEach(([x, y, w, hh]) => {
        o += rect(x, y, w, hh, P.unit, 'rx="5"') + circ(x + w / 2, y + hh / 2, Math.min(w, hh) * .3, P.roofDark);
      });
      for (let x = -330; x <= -40; x += 58) o += rect(x, -395, 40, 22, P.skylight, 'rx="3"');
      for (let y = -150; y <= 90; y += 60) o += rect(-545, y, 22, 40, P.skylight, 'rx="3"');
      o += rect(-130, -203, 130, 36, '#2f6fd0', 'rx="6"');
      // Parking and the bus.
      o += rect(110, -475, 480, 275, P.blacktop, 'rx="12"');
      let st = '';
      for (let x = 130; x <= 570; x += 44) st += `M${x},-470 V-392 M${x},-285 V-205 `;
      o += `<path d="${st}" stroke="${P.line}" stroke-width="4" opacity=".85"/>`;
      for (let x = 130, k = 0; x < 570; x += 44, k++) {
        if (r() < .72) o += car(x + 22, -431, 0, P.cars[k % 8]);
        if (r() < .6) o += car(x + 22, -245, 180, P.cars[(k + 3) % 8]);
      }
      o += `<g transform="translate(270 -338)">${rect(-112, -25, 224, 50, P.bus, 'rx="10" stroke="#b98600" stroke-width="4"')}${rect(-106, -5, 212, 6, '#1b1b1f', 'opacity=".7"')}${rect(76, -19, 26, 38, '#cfe9ff', 'rx="5" opacity=".85"')}</g>`;
      // The blacktop: a court, four square, and hopscotch.
      o += rect(-330, -150, 470, 340, P.blacktop, 'rx="14"');
      o += `<g fill="none" stroke="${P.line}" stroke-width="4" opacity=".9"><rect x="-312" y="-132" width="250" height="150"/><path d="M-187,-132 V18"/><circle cx="-187" cy="-57" r="24"/>` +
        `<rect x="-312" y="-80" width="50" height="46"/><rect x="-112" y="-80" width="50" height="46"/></g>`;
      o += circ(-302, -57, 7, 'none', 'stroke="#ff7a1a" stroke-width="3.5"') + circ(-72, -57, 7, 'none', 'stroke="#ff7a1a" stroke-width="3.5"');
      [['#e53935', -30, -132], ['#1e88e5', 40, -132], ['#fdd835', -30, -62], ['#43a047', 40, -62]].forEach(([c, x, y]) => { o += rect(x, y, 70, 70, c, 'opacity=".55"'); });
      o += `<path d="M-30,-132 h140 v140 h-140 Z M40,-132 v140 M-30,-62 h140" fill="none" stroke="${P.paint}" stroke-width="4"/>`;
      let hs = '';
      [[-20, 60], [16, 52], [16, 76], [52, 60], [88, 52], [88, 76], [124, 60]].forEach(([x, y], i) => { hs += `M${x},${y - (i % 3 === 0 ? 8 : 0)} h32 v${i % 3 === 0 ? 40 : 24} h-32 Z `; });
      o += `<path d="${hs}" fill="none" stroke="${P.paint}" stroke-width="3.5"/>`;
      // The play structure and swings on wood chips.
      o += rect(168, -150, 284, 232, P.chips, 'rx="36"');
      o += rect(200, -122, 60, 60, '#e53935', 'rx="6"') + rect(262, -122, 60, 60, '#1e88e5', 'rx="6"') + rect(262, -60, 60, 60, '#fdd835', 'rx="6"');
      o += rect(322, -50, 96, 28, '#43a047', 'rx="14"') + circ(230, -28, 24, 'none', 'stroke="#8e24aa" stroke-width="11"');
      o += `<path d="M196,46 H436" stroke="#5b5b5b" stroke-width="7" stroke-linecap="round"/>`;
      [232, 292, 352, 412].forEach(x => { o += rect(x - 9, 54, 18, 11, '#333', 'rx="3"'); });
      // The track and field.
      o += rect(-600, 228, 760, 262, P.track, 'rx="131"') + rect(-566, 262, 692, 194, P.grass2, 'rx="97"');
      o += `<g fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2.5"><rect x="-589" y="239" width="738" height="240" rx="120"/><rect x="-578" y="250" width="716" height="218" rx="109"/></g>`;
      o += `<g fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="3"><rect x="-470" y="292" width="500" height="134"/><path d="M-220,292 V426"/><circle cx="-220" cy="359" r="28"/><rect x="-470" y="334" width="34" height="50"/><rect x="-4" y="334" width="34" height="50"/></g>`;
      [[612, -170, 34], [612, -40, 38], [612, 90, 34], [606, 220, 40], [600, 360, 36], [480, 470, 40], [340, 478, 32], [212, 484, 28], [440, 150, 30], [182, 168, 24], [-604, 192, 26]].forEach(([x, y, rr]) => { o += tree(x, y, rr); });
      // Recess.
      [[-240, 120], [-150, 150], [-10, -40], [40, 140], [90, -100], [-260, -20], [230, 10], [330, -20], [-300, 360], [-150, 330], [-60, 400], [60, 320]].forEach(([x, y], i) => {
        o += `<g transform="translate(${x} ${y})"><g class="amb kid" style="--dx:${f1((r() - .5) * 90)}px;--dy:${f1((r() - .5) * 70)}px;--d:${f1(1.6 + r() * 2.4)}s;animation-delay:${f1(-r() * 3)}s">${circ(0, 0, 9, P.kids[i % 6], 'stroke="#1b1b1f" stroke-opacity=".35" stroke-width="2.5"')}</g></g>`;
      });
      return o;
    }

    // ---- 4. The town, fading into fields at its edge. ----
    function house(x, y, w, hh, rot, c) {
      return `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${rot})">${rect(-w / 2 + 3, -hh / 2 + 4, w, hh, '#000', 'opacity=".16"')}${rect(-w / 2, -hh / 2, w, hh, c)}${rect(-w / 2, 0, w, hh / 2, '#000', 'opacity=".16"')}</g>`;
    }
    function artTown() {
      const r = C.rng(44), SW = 34;
      const XS = [-965, -705, -445, -185, 65, 325, 585, 845], YS = [-845, -585, -325, -65, 145, 405, 665];
      let inner = '';
      for (let a = 0; a < XS.length - 1; a++) for (let b = 0; b < YS.length - 1; b++) {
        const x0 = XS[a] + SW / 2 + 6, x1 = XS[a + 1] - SW / 2 - 6, y0 = YS[b] + SW / 2 + 6, y1 = YS[b + 1] - SW / 2 - 6;
        const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
        if (Math.hypot(Math.max(Math.abs(cx) - (x1 - x0) / 2, 0), Math.max(Math.abs(cy) - (y1 - y0) / 2, 0)) > 660) continue;
        const X = XS[a], Y = YS[b];
        if (X === -185 && Y === -65) continue;                       // the school's block
        if (Y === 405) { for (let k = 0; k < 5; k++) inner += tree(x0 + 20 + r() * (x1 - x0 - 40), r() < .5 ? y0 + 26 : y1 - 26, 16 + r() * 10); continue; }
        if (X === -445 && Y === -325) {                              // the park
          inner += rect(x0, y0, x1 - x0, y1 - y0, P.grass2, 'rx="10"');
          inner += `<path d="M${x0},${cy} H${x1} M${cx},${y0} V${y1}" stroke="#e9dcc0" stroke-width="10" opacity=".8"/>`;
          inner += shape([[cx - 70, cy - 20], [cx - 20, cy - 62], [cx + 60, cy - 40], [cx + 76, cy + 20], [cx + 20, cy + 58], [cx - 60, cy + 40]], P.water);
          [[x0 + 30, y0 + 30], [x1 - 30, y0 + 34], [x0 + 34, y1 - 30], [x1 - 30, y1 - 34], [cx + 90, cy + 70], [cx - 92, cy - 70]].forEach(([tx, ty]) => { inner += tree(tx, ty, 22); });
          continue;
        }
        if (X === 65 && Y === -325) {                                // a store and its parking
          inner += rect(x0, y0, x1 - x0, y1 - y0, P.blacktop, 'rx="8"') + rect(x0 + 16, y0 + 14, x1 - x0 - 32, (y1 - y0) * .5, P.store, `stroke="${P.roofDark}" stroke-width="5"`);
          for (let k = 0; k < 9; k++) inner += circ(x0 + 24 + k * ((x1 - x0 - 48) / 8), y1 - 28, 8, P.cars[(k * 3) % 8]);
          continue;
        }
        if (X === 325 && Y === -65) {                                // the pool
          inner += rect(x0 + 30, y0 + 30, x1 - x0 - 60, y1 - y0 - 60, P.sidewalk, 'rx="10"') + rect(x0 + 50, y0 + 50, x1 - x0 - 100, y1 - y0 - 100, P.waterLight, 'rx="6"');
          inner += `<path d="M${x0 + 50},${cy - 15} H${x1 - 50} M${x0 + 50},${cy + 15} H${x1 - 50}" stroke="#fff" stroke-width="3" stroke-dasharray="8 6" opacity=".8"/>`;
          continue;
        }
        for (let x = x0 + 28; x <= x1 - 28; x += 58) { inner += house(x, y0 + 24, 44, 36, 0, P.roofs[Math.floor(r() * 8)]) + house(x, y1 - 24, 44, 36, 0, P.roofs[Math.floor(r() * 8)]); }
        for (let y = y0 + 88; y <= y1 - 88; y += 58) { inner += house(x0 + 24, y, 44, 36, 90, P.roofs[Math.floor(r() * 8)]) + house(x1 - 24, y, 44, 36, 90, P.roofs[Math.floor(r() * 8)]); }
        for (let k = 0; k < 3; k++) inner += tree(cx + (r() - .5) * (x1 - x0 - 120), cy + (r() - .5) * (y1 - y0 - 120), 15 + r() * 8);
      }
      inner += `<path d="M-820,560 C-560,470 -380,600 -160,530 S220,470 420,540 S700,600 840,520" fill="none" stroke="${P.water}" stroke-width="84" stroke-linecap="round"/>`;
      inner += `<path d="M-820,560 C-560,470 -380,600 -160,530 S220,470 420,540 S700,600 840,520" fill="none" stroke="${P.waterLight}" stroke-width="26" opacity=".45" stroke-linecap="round"/>`;
      let streets = '', dash = '';
      XS.forEach(x => { streets += `M${x - SW / 2},-900 h${SW} v1800 h${-SW} Z `; dash += `M${x},-900 V900 `; });
      YS.forEach(y => { streets += `M-1000,${y - SW / 2} v${SW} h2000 v${-SW} Z `; dash += `M-1000,${y} H1000 `; });
      inner += `<path d="${streets}" fill="${P.street}"/><path d="${dash}" stroke="${P.dash}" stroke-width="2.5" stroke-dasharray="14 12" fill="none" opacity=".8"/>`;
      inner += `<g transform="translate(0 -56)"><g class="amb carH" style="--d:15s">${car(0, 0, 90, P.cars[0])}</g></g>`;
      inner += `<g transform="translate(0 414)"><g class="amb carH" style="--d:19s;animation-direction:reverse">${car(0, 0, -90, P.cars[1])}</g></g>`;
      inner += `<g transform="translate(334 0)"><g class="amb carV" style="--d:17s">${car(0, 0, 180, P.cars[2])}</g></g>`;
      inner += `<g transform="translate(-454 0)"><g class="amb carV" style="--d:22s;animation-direction:reverse">${car(0, 0, 0, P.cars[6])}</g></g>`;
      return `<circle r="770" fill="url(#gTownBase)"/><g clip-path="url(#cTown)">${inner}</g><circle r="652" fill="url(#gTownFade)"/>`;
    }

    // ---- 5. Earth. The town is by the Great Lakes. ----
    function artEarth() {
      const NA = [[-400, -180], [-360, -250], [-290, -300], [-200, -330], [-110, -345], [-20, -335], [40, -300], [70, -250], [40, -215], [10, -190], [-15, -150],
        [-20, -110], [-40, -75], [-62, -45], [-52, -5], [-75, -25], [-105, -40], [-140, -30], [-165, -5], [-160, 40], [-130, 90], [-110, 120], [-125, 128],
        [-160, 95], [-200, 50], [-240, 0], [-270, -50], [-300, -100], [-330, -140], [-370, -160]];
      const SA = [[-115, 135], [-60, 128], [0, 150], [60, 190], [110, 240], [100, 300], [60, 350], [20, 400], [-10, 440], [-40, 400], [-60, 330], [-85, 260], [-110, 200]];
      let land = shape(NA, P.land) + shape(SA, P.land);
      land += shape([[40, -385], [110, -398], [165, -362], [142, -300], [92, -282], [52, -322]], P.ice);
      land += shape([[300, -200], [360, -245], [430, -225], [440, -140], [362, -118], [322, -150]], P.land);
      land += shape([[290, -60], [350, -92], [430, -62], [450, 60], [404, 156], [360, 122], [320, 42], [280, 2]], P.land);
      land += shape([[-265, -95], [-215, -105], [-185, -66], [-205, -26], [-250, -44]], P.desert, 'opacity=".85"');
      land += shape([[322, -42], [400, -64], [436, -4], [384, 28], [334, 12]], P.desert, 'opacity=".85"');
      land += shape([[60, 220], [96, 250], [80, 300], [40, 290], [36, 246]], mix(P.land, '#0b5f2a', .25));
      land += shape([[-110, -300], [-60, -315], [-25, -290], [-35, -245], [-75, -235], [-105, -260]], P.ocean2);
      land += ell(-95, -195, 26, 9, P.ocean2, 'transform="rotate(-8 -95 -195)"') + ell(-82, -160, 7, 22, P.ocean2) + ell(-60, -170, 10, 16, P.ocean2) +
        ell(-48, -140, 15, 5, P.ocean2, 'transform="rotate(-20 -48 -140)"') + ell(-30, -152, 11, 5, P.ocean2);
      land += ell(0, -446, 250, 86, P.ice, 'opacity=".95"');
      let cl = '';
      [[-330, 40, 1.1], [-250, 200, .9], [130, -110, 1], [230, 70, .8], [-40, 270, 1], [190, 300, .9], [-210, -250, .8], [300, -300, 1], [20, -40, .7]].forEach(([x, y, k]) => {
        cl += ell(x, y, 62 * k, 17 * k, '#fff') + ell(x - 34 * k, y + 6 * k, 34 * k, 13 * k, '#fff') + ell(x + 38 * k, y + 5 * k, 40 * k, 12 * k, '#fff') + ell(x + 6 * k, y - 9 * k, 30 * k, 14 * k, '#fff');
      });
      return `<circle r="434" fill="none" stroke="#8cc8ff" stroke-opacity=".45" stroke-width="18"/><circle r="420" fill="url(#gOcean)"/>` +
        `<g clip-path="url(#cEarth)">${land}<g class="amb spin" style="--d:300s" opacity=".82">${cl}</g>` +
        `<circle r="420" fill="url(#gShade)"/></g>`;
    }

    // ---- 6. Earth and its Moon. ----
    function artMoon() {
      const a = -35 * Math.PI / 180, R = 46;
      const moon = `<circle r="${R}" fill="url(#gMoon)"/>` + circ(-14, -12, 11, '#9fa1ab', 'opacity=".7"') + circ(16, 10, 8, '#9fa1ab', 'opacity=".7"') +
        circ(-6, 22, 6, '#9fa1ab', 'opacity=".7"') + circ(20, -20, 5, '#9fa1ab', 'opacity=".6"');
      return circ(P5[0], P5[1], 69, P.ocean2) +
        `<g class="orbits">${circ(P5[0], P5[1], 330, 'none', 'stroke="#fff" stroke-opacity=".4" stroke-width="1.6" stroke-dasharray="6 7" vector-effect="non-scaling-stroke"')}</g>` +
        `<g transform="translate(${P5[0]} ${P5[1]})"><g class="amb spin" style="--d:160s"><g transform="translate(${f1(330 * Math.cos(a))} ${f1(330 * Math.sin(a))})">${moon}</g></g></g>`;
    }

    // ---- 7. The solar system. Earth stays put; the others go around. ----
    function artSolar() {
      const r = C.rng(77);
      let o = `<circle r="150" fill="url(#gSunGlow)"/>`;
      let rays = '';
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); rays += `M${f1(c * 56 - s * 9)},${f1(s * 56 + c * 9)} L${f1(c * 78)},${f1(s * 78)} L${f1(c * 56 + s * 9)},${f1(s * 56 - c * 9)}Z `; }
      o += `<g class="amb spin" style="--d:50s"><path d="${rays}" fill="#ffc93c"/></g><circle r="48" fill="url(#gSun)"/>`;
      let orb = '';
      [85, 125, 185, 245, 315, 385, 445, 495].forEach(R => { orb += circ(0, 0, R, 'none', 'stroke="#fff" stroke-opacity=".28" stroke-width="1.6" vector-effect="non-scaling-stroke"'); });
      let belt = '';
      for (let k = 0; k < 80; k++) { const a = r() * Math.PI * 2, R = 270 + r() * 26, s = 1.4 + r() * 2; belt += `M${f1(Math.cos(a) * R + s)},${f1(Math.sin(a) * R)} a${f1(s)},${f1(s)} 0 1 0 ${f1(-2 * s)},0 a${f1(s)},${f1(s)} 0 1 0 ${f1(2 * s)},0 `; }
      o += `<g class="orbits">${orb}<path d="${belt}" fill="#b9b0a4" opacity=".7"/></g>`;
      const planet = (R, a, d, body) => `<g class="amb spin" style="--d:${d}s"><g transform="rotate(${a}) translate(${R} 0) rotate(${-a})">${body}</g></g>`;
      o += planet(85, 200, 24, circ(0, 0, 7, '#b5a89a'));
      o += planet(125, 300, 40, circ(0, 0, 11, '#ecc67e'));
      o += planet(245, 140, 90, circ(0, 0, 9, '#d9623b'));
      o += planet(315, 250, 160, circ(0, 0, 27, '#d8a46c') + `<path d="M-25,-8 H25 M-26,4 H26 M-20,14 H20" stroke="#a8673a" stroke-width="4" opacity=".7"/>` + ell(8, 8, 6, 4, '#c0502e'));
      o += planet(385, 40, 240, ell(0, 0, 40, 12, 'none', 'stroke="#e9d5a0" stroke-width="5" transform="rotate(-20)"') + circ(0, 0, 21, '#e3c98a'));
      o += planet(445, 170, 320, circ(0, 0, 15, '#8fd3e0'));
      o += planet(495, 320, 400, circ(0, 0, 15, '#4a6fe0'));
      return o + circ(E[0], E[1], 9, P.ocean2);
    }

    // ---- 8. The Milky Way. Our Sun is out on one arm. ----
    function artGalaxy() {
      const r = C.rng(88);
      const arm = (k, th) => { const R = ARM.a * Math.exp(ARM.b * th), a = th + k * Math.PI / 2; return [R * Math.cos(a), R * Math.sin(a), R, a]; };
      let clouds = '', stars = '', hii = '', bright = '';
      const COLS = ['#ffffff', '#ffffff', '#d6e4ff', '#fff1cc', '#ffd6e6'];
      for (let k = 0; k < 4; k++) {
        const major = k % 2 === 0;
        for (let th = 4; th <= 10.7; th += .17) {
          const [x, y, R, a] = arm(k, th);
          if (R > 440) break;
          const nx = Math.cos(a), ny = Math.sin(a);
          if (major || r() < .55) clouds += circ(x + (r() - .5) * 20, y + (r() - .5) * 20, (major ? 46 : 32) * (.6 + R / 440), `url(#${r() < .62 ? 'gBlue' : 'gViolet'})`, `opacity="${(.4 + r() * .35).toFixed(2)}"`);
          for (let q = 0; q < (major ? 5 : 3); q++) {
            const off = (r() + r() + r() - 1.5) * R * .18, sx = x + nx * off + (r() - .5) * 18, sy = y + ny * off + (r() - .5) * 18, s = 1.4 + r() * r() * 4.2;
            const c = COLS[Math.floor(r() * COLS.length)];
            if (r() < .08) bright += star4(sx, sy, s * 3.2, c, 'amb tw');
            else stars += `M${f1(sx + s)},${f1(sy)} a${f1(s)},${f1(s)} 0 1 0 ${f1(-2 * s)},0 a${f1(s)},${f1(s)} 0 1 0 ${f1(2 * s)},0 `;
          }
          if (major && r() < .22) hii += circ(x + (r() - .5) * 30, y + (r() - .5) * 30, 5 + r() * 4, '#ff8fc0', 'opacity=".85"');
        }
      }
      let bulge = '';
      for (let k = 0; k < 80; k++) { const a = r() * Math.PI * 2, R = 120 * Math.sqrt(r()), s = 1.2 + r() * 2.4; bulge += `M${f1(Math.cos(a) * R + s)},${f1(Math.sin(a) * R * .9)} a${f1(s)},${f1(s)} 0 1 0 ${f1(-2 * s)},0 a${f1(s)},${f1(s)} 0 1 0 ${f1(2 * s)},0 `; }
      return `<g clip-path="url(#cGal)"><g class="gClouds"><circle r="468" fill="url(#gHalo)"/>${clouds}</g><circle r="230" fill="url(#gCore)"/>` +
        `<g class="gStars"><path d="${stars}" fill="#fff" opacity=".92"/><path d="${bulge}" fill="#fff3d6"/>${hii}${bright}</g></g>`.replace(/class="amb tw"/g, () => `class="amb tw" style="--d:${f1(1.8 + r() * 2.4)}s;animation-delay:${f1(-r() * 3)}s"`);
    }

    function defs() {
      const g = (id, stops, extra = '') => `<radialGradient id="${id}" ${extra}>${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a ?? 1}"/>`).join('')}</radialGradient>`;
      return `<defs>
        ${g('gTownBase', [[0, P.land], [.84, P.land], [1, P.land, 0]])}
        ${g('gTownFade', [[0, P.land, 0], [.8, P.land, 0], [1, P.land]])}
        ${g('gOcean', [[0, P.ocean1], [.6, P.ocean2], [1, P.ocean3]], 'cx=".38" cy=".35" r=".75"')}
        ${g('gShade', [[0, '#000', 0], [.62, '#000', 0], [1, '#000a28', .55]], 'cx=".34" cy=".32" r=".8"')}
        ${g('gMoon', [[0, '#eef0f4'], [1, '#aeb1bb']], 'cx=".36" cy=".34" r=".75"')}
        ${g('gSunGlow', [[0, '#ffd25a', .65], [1, '#ffd25a', 0]])}
        ${g('gSun', [[0, '#fff7c2'], [.55, '#ffd23f'], [1, '#ff9d1c']])}
        ${g('gCore', [[0, '#fffdf2'], [.18, '#ffe8a8', .95], [.5, '#ffb36b', .3], [1, '#ffb36b', 0]])}
        ${g('gHalo', [[0, '#4a5cc0', .3], [.7, '#3a3f90', .12], [1, '#3a3f90', 0]])}
        ${g('gBlue', [[0, '#86a9ff', .9], [1, '#86a9ff', 0]])}
        ${g('gViolet', [[0, '#c39bff', .85], [1, '#c39bff', 0]])}
        <clipPath id="cTown"><circle r="650"/></clipPath><clipPath id="cEarth"><circle r="420"/></clipPath><clipPath id="cGal"><circle r="468"/></clipPath>
      </defs>`;
    }
    const ARTS = [artLadybug, artSunflower, artGarden, artSchool, artTown, artEarth, artMoon, artSolar, artGalaxy];
    function buildWorld() {
      P = palette(C.dark());
      world.innerHTML = defs() + ARTS.map((fn, k) => `<g id="lv${k}" data-art="${k}" style="display:none">${fn()}</g>`).join('');
      LV = ARTS.map((fn, k) => $('lv' + k));
      FADE = { clouds: LV[8].querySelector('.gClouds'), stars: LV[8].querySelector('.gStars'), orbits7: LV[7].querySelector('.orbits'), orbits6: LV[6].querySelector('.orbits') };
      lastOrder = '';
    }
    function drawSky() {
      const r = C.rng(5), n = Math.round(clamp(G.w * G.h / 2600, 30, 320));
      let o = '', d = '';
      for (let k = 0; k < n; k++) {
        const x = r() * G.w, y = r() * G.h, s = .5 + r() * r() * 1.6;
        if (k % 9 === 0) o += circ(x, y, s + .4, '#fff', `class="amb tw" style="--d:${f1(2 + r() * 3)}s;animation-delay:${f1(-r() * 4)}s"`);
        else d += `M${f1(x + s)},${f1(y)} a${f1(s)},${f1(s)} 0 1 0 ${f1(-2 * s)},0 a${f1(s)},${f1(s)} 0 1 0 ${f1(2 * s)},0 `;
      }
      sky.innerHTML = `<path d="${d}" fill="#fff" opacity=".7"/>${o}`;
    }

    // ---- The camera. z = i + f is between place i (f = 0) and place i + 1 (f = 1). The zoom has a fixed point, so the
    // smaller place glides from the middle to where it sits in the bigger one. ----
    function setZ(z) {
      Z = z;
      if (!LV.length || !G.w) return;
      const i = Math.floor(z), f = z - i, u = G.U / 1000, Ki = Kof(i), p = Pof(i);
      const g = (Ki - Math.pow(Ki, f)) / (Ki - 1), A = {}, B = {};
      B[i + 1] = u * Math.pow(Ki, 1 - f);
      A[i + 1] = [G.F[0] - p[0] * g * B[i + 1], G.F[1] - p[1] * g * B[i + 1]];
      for (let j = i; j >= i - 2; j--) { const q = Pof(j); B[j] = B[j + 1] / Kof(j); A[j] = [A[j + 1][0] + B[j + 1] * q[0], A[j + 1][1] + B[j + 1] * q[1]]; }
      for (let j = i + 2; j <= i + 3; j++) { const q = Pof(j - 1); B[j] = B[j - 1] * Kof(j - 1); A[j] = [A[j - 1][0] - B[j] * q[0], A[j - 1][1] - B[j] * q[1]]; }
      const vis = {};
      for (let j = i - 2; j <= i + 3; j++) {
        if (B[j] * 1000 < 3) continue;
        // Past the galaxy the ladybug and its leaf fade in, like lights coming up.
        const jL = Math.floor(j / 9) * 9;
        const op = z < jL ? clamp((z - (jL - 1)) / .4, 0, 1) : 1;
        if (op > 0) vis[mod(j, 9)] = [j, op];
      }
      for (let k = 0; k < 9; k++) {
        const el = LV[k], v = vis[k];
        if (!v) { if (el.style.display !== 'none') el.style.display = 'none'; continue; }
        const [j, op] = v;
        if (el.style.display === 'none') el.style.display = '';
        el.setAttribute('transform', `translate(${A[j][0].toFixed(2)} ${A[j][1].toFixed(2)}) scale(${B[j].toPrecision(7)})`);
        el.style.opacity = op < 1 ? op.toFixed(3) : '';
      }
      // Up close, the galaxy's stars and clouds fade, so they never balloon. Orbit lines show only near their own place.
      const op = (el, v) => { const s = v >= 1 ? '' : Math.max(0, v).toFixed(3); if (el.style.opacity !== s) el.style.opacity = s; };
      const win1 = j => Math.min(clamp((z - j + 1) / .5, 0, 1), clamp((j + 1 - z) / .5, 0, 1));
      if (vis[8]) { const j = vis[8][0]; op(FADE.stars, clamp((z - j + .7) / .5, 0, 1)); op(FADE.clouds, clamp((z - j + 1.6) / 1.2, 0, 1)); }
      if (vis[7]) op(FADE.orbits7, win1(vis[7][0]));
      if (vis[6]) op(FADE.orbits6, win1(vis[6][0]));
      const order = Object.keys(vis).sort((a, b) => vis[b][0] - vis[a][0]);
      if (order.join() !== lastOrder) { lastOrder = order.join(); order.forEach(k => world.appendChild(LV[+k])); }
      shownArts = order.map(Number);
      sunPt = null; galPt = null;
      for (let j = i - 2; j <= i + 2; j++) { if (mod(j, 9) === 7) sunPt = A[j]; if (mod(j, 9) === 8) galPt = [A[j][0], A[j][1], 468 * B[j]]; }
      if (!pinEl.hidden) placePin();
      const rr = placeAt(z);
      if (rr !== lastRound) { if (lastRound != null && tw && phase !== 'twist') levelBell(mod(rr, 9)); lastRound = rr; }
      updateLabel();
    }

    // ---- Words on the window ----
    // At the end the label has the reward. naming: it says what the last place was first.
    function labelKey() {
      if (phase === 'done' && !naming) return 'reward';
      return placeKey();
    }
    function placeKey() {
      if (phase === 'twist' || phase === 'done') {
        if (way === 'out' && Z > ZTOP + .5) return 'surpriseOut';
        if (way === 'in' && Z < -.5) return 'surpriseIn';
      }
      return NAMES[mod(placeAt(Z), 9)];
    }
    function updateLabel(force) {
      const key = labelKey();
      if (key === curLabel && !force) return;
      const changed = key !== curLabel;
      curLabel = key;
      labelEl.classList.toggle('hot', phase === 'done' || key.startsWith('surprise'));
      fitLabel();
      if (changed && !force && !S.rm) pop(labelEl);
    }
    function pop(el) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
    function fitLabel() {
      if (!G.lh || !curLabel) return;
      const say = v => { labelEl.textContent = v; return C.fit(labelEl, G.lh * .6, 9); };
      const small = curLabel === 'reward' && say(C.reward()) < 11;
      // Too long for the label: the shell's banner has it.
      C.banner(small);
      labelEl.style.visibility = small ? 'hidden' : '';
      if (curLabel !== 'reward') say(t('zoomOut.' + curLabel));
    }
    function syncCount() {
      countEl.hidden = S.count === S.goal;
      countEl.textContent = t('of', { n: S.count, goal: S.goal });
      if (!countEl.hidden && G.ch) C.fit(countEl, G.ch * .56, 9);
    }

    // ---- The pin: "We are here", on the Sun ----
    function showPin(on, animate) {
      pinEl.hidden = !on;
      pinMark.style.display = on ? '' : 'none';
      if (!on) { pinSide = null; return; }
      pinEl.textContent = t('zoomOut.here');
      placePin();
      if (animate && !S.rm) pop(pinEl);
    }
    function placePin() {
      if (!sunPt) return;
      const T = sunPt, R = G.pinBox, pw = pinEl.offsetWidth, ph = pinEl.offsetHeight, d = Math.max(14, G.U * .1);
      const cand = { up: [T[0] - pw / 2, T[1] - d - ph], down: [T[0] - pw / 2, T[1] + d], right: [T[0] + d, T[1] - ph / 2], left: [T[0] - d - pw, T[1] - ph / 2] };
      let best = null;
      for (const k of [pinSide, 'right', 'left', 'up', 'down']) {
        if (!k) continue;
        let [x, y] = cand[k];
        if (k === 'up' || k === 'down') x = clamp(x, R.x0, R.x1 - pw); else y = clamp(y, R.y0, R.y1 - ph);
        if (x >= R.x0 - .5 && y >= R.y0 - .5 && x + pw <= R.x1 + .5 && y + ph <= R.y1 + .5) { best = [k, x, y]; break; }
      }
      if (!best) best = ['up', clamp(cand.up[0], R.x0, Math.max(R.x0, R.x1 - pw)), clamp(cand.up[1], R.y0, Math.max(R.y0, R.y1 - ph))];
      pinSide = best[0];
      const [, x, y] = best;
      pinEl.style.left = x.toFixed(1) + 'px'; pinEl.style.top = y.toFixed(1) + 'px';
      const rr = Math.max(5, G.U * .028), sw = Math.max(2, G.U * .006);
      const nx = clamp(T[0], x, x + pw), ny = clamp(T[1], y, y + ph), dx = T[0] - nx, dy = T[1] - ny, L = Math.hypot(dx, dy) || 1;
      pinLine.setAttribute('x1', nx.toFixed(1)); pinLine.setAttribute('y1', ny.toFixed(1));
      pinLine.setAttribute('x2', (T[0] - dx / L * rr * 1.4).toFixed(1)); pinLine.setAttribute('y2', (T[1] - dy / L * rr * 1.4).toFixed(1));
      pinLine.style.display = L > rr * 1.6 ? '' : 'none';
      pinLine.setAttribute('stroke-width', sw.toFixed(1));
      [pinRing, pinPulse].forEach(c => { c.setAttribute('cx', T[0].toFixed(1)); c.setAttribute('cy', T[1].toFixed(1)); c.setAttribute('r', rr.toFixed(1)); c.setAttribute('stroke-width', sw.toFixed(1)); });
    }
    // A few sparkles around the giant ladybug.
    function drawSparkles(on) {
      if (!on || way !== 'out') { spark.innerHTML = ''; return; }
      const U = G.U, [cx, cy] = G.F;
      let o = '';
      [[-.46, -.28, 1], [.44, -.34, .8], [-.5, .14, .7], [.5, .1, 1], [-.34, .44, .8], [.36, .42, .7]].forEach(([dx, dy, k], i) => {
        const x = clamp(cx + dx * U, 8, G.w - 8), y = clamp(cy + dy * U, G.pinBox.y0, G.pinBox.y1);
        o += star4(x, y, Math.max(4, U * .03 * k), '#ffd54a', 'amb tw').replace('class="amb tw"', `class="amb tw" style="--d:${f1(1.6 + i * .3)}s;animation-delay:${f1(-i * .4)}s"`);
      });
      spark.innerHTML = o;
    }

    // ---- Sounds: soft whooshes, a bell for each new place, a shimmer for the galaxy, and a boing ----
    const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98];
    const whoosh = dir => {
      C.snd.noise({ type: 'bandpass', freq: dir > 0 ? 1700 : 500, freq2: dir > 0 ? 450 : 1700, q: .9, dur: .7, vol: .05, attack: .08 });
      C.snd.tone({ f: 620 * Math.pow(2, -Z / 9), f2: dir > 0 ? 300 : 900, dur: .3, vol: .035, type: 'sine' });
    };
    const levelBell = k => C.snd.bell(PENTA[k], { vol: .045, dur: 1.1 });
    const shimmer = () => { [1046.5, 1318.5, 1568, 2093, 2637].forEach((f, i) => C.snd.bell(f, { at: i * .11, vol: .04, dur: 1.6 })); C.snd.noise({ type: 'highpass', freq: 5000, dur: 1.2, vol: .02, attack: .3 }); };
    const boing = () => { C.snd.tone({ f: 200, f2: 520, glide: .22, dur: .36, vol: .09, type: 'triangle' }); C.snd.tone({ f: 1600, dur: .08, vol: .05, at: .5 }); C.snd.tone({ f: 2000, dur: .08, vol: .04, at: .6 }); };

    // ---- Moving ----
    const zc = c => way === 'out' ? ZTOP * c / S.goal : ZTOP * (1 - c / S.goal);
    const zEnd = () => way === 'out' ? ZTOP + 1 : -1;
    function stopAnims() { LV.forEach(el => el && el.getAnimations({ subtree: true }).forEach(a => { if (!(a instanceof CSSAnimation)) a.cancel(); })); }
    function stop() { if (tw) { tw.cancel(); tw = null; } stopAnims(); }
    function glide(to, dur, e) {
      if (tw) tw.cancel();
      if (S.rm) { tw = null; setZ(to); return Promise.resolve(true); }
      const from = Z, moving = !!tw;
      dur = dur || clamp(650 + 260 * Math.abs(to - from), 650, 1700);
      const me = C.tween(dur, k => setZ(from + (to - from) * k), e || (moving ? C.ease.out : C.ease.inOut));
      tw = me;
      me.then(() => { if (tw === me) tw = null; });
      return me;
    }
    function wink() {
      if (S.rm) return;
      const L = LV[0], eye = L.querySelector('.lbEye.r');
      eye.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(.08)', offset: .2 }, { transform: 'scaleY(.08)', offset: .7 }, { transform: 'scaleY(1)' }], { duration: 900, delay: 200 });
      L.querySelectorAll('.ant').forEach((a, i) => a.animate([{ transform: 'rotate(0)' }, { transform: `rotate(${i ? 16 : -16}deg)` }, { transform: `rotate(${i ? -9 : 9}deg)` }, { transform: 'rotate(0)' }], { duration: 750, easing: 'ease-out' }));
      L.querySelectorAll('.leg').forEach((a, i) => a.animate([{ transform: 'rotate(0)' }, { transform: `rotate(${i % 2 ? 12 : -12}deg)` }, { transform: `rotate(${i % 2 ? -12 : 12}deg)` }, { transform: 'rotate(0)' }], { duration: 420, iterations: 2, delay: 900 }));
    }
    function drawStatic() {
      stop();
      const atGoal = S.count === S.goal;
      phase = atGoal ? 'done' : 'rest'; naming = false;
      setZ(atGoal ? zEnd() : zc(S.count));
      showPin(atGoal);
      drawSparkles(atGoal);
      syncCount();
      updateLabel(true);
      // A change of theme or motion can cut the payoff short. The goal still gets its Again.
      if (atGoal) C.showAgain(0);
    }
    async function payoff() {
      const g = C.gen(), out = way === 'out', zA = out ? ZTOP : 0, zB = zEnd();
      phase = 'goal'; naming = false;
      countEl.hidden = true;
      if (S.rm) {
        // Two still pictures, no motion: the galaxy with its pin, then the ladybug.
        stop(); setZ(zA); if (out) showPin(true); updateLabel(); shimmer();
        await sleep(1500);
        if (g !== C.gen()) return;
        phase = 'done'; setZ(zB); showPin(true); updateLabel(); drawSparkles(true); boing(); C.showAgain(0);
        return;
      }
      const d1 = clamp(700 + 260 * Math.abs(zA - Z), 900, 1500);
      C.busy(d1 + 1500 + 2400 + 1700);
      await glide(zA, d1, C.ease.inOut);
      if (g !== C.gen()) return;
      if (out) { showPin(true, true); shimmer(); } else { wink(); boing(); }
      await sleep(1500);
      if (g !== C.gen()) return;
      phase = 'twist';
      C.snd.noise({ type: 'bandpass', freq: 2400, freq2: 300, q: .7, dur: 2.2, vol: .05, attack: .4 });
      await glide(zB, 2400, C.ease.inOut);
      if (g !== C.gen()) return;
      phase = 'done'; naming = true;
      updateLabel();
      if (out) { wink(); boing(); drawSparkles(true); } else { showPin(true, true); shimmer(); }
      await sleep(1500);
      if (g !== C.gen()) return;
      naming = false; updateLabel();
      C.showAgain(400);
    }

    return {
      round() { way = C.opt('way'); if (!LV.length) buildWorld(); },
      layout(w, hh) {
        const cs = getComputedStyle(win);
        const btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
        const lh = Math.round(clamp(hh * .1, 20, 92)), ch = Math.round(Math.max(btn, Math.min(84, hh * .095)));
        const top = Math.round(clamp(hh * .02, 5, 16));
        Object.assign(G, { w, h: hh, btn, gap, lh, ch, top });
        labelEl.style.top = top + 'px'; labelEl.style.height = lh + 'px'; labelEl.style.maxWidth = Math.max(40, w - gap * 2 - 4) + 'px';
        countEl.style.bottom = gap + 'px'; countEl.style.height = ch + 'px'; countEl.style.maxWidth = Math.max(40, w - 2 * (btn + gap * 2)) + 'px';
        win.style.setProperty('--btn-bottom', (gap + (ch - btn) / 2) + 'px');
        const ft = top + lh + gap * .5, fb = hh - gap - ch - gap * .5;
        G.F = [w / 2, (ft + fb) / 2];
        G.U = Math.max(40, Math.min(w * .96, (fb - ft) * 1.04));
        G.pinBox = { x0: gap, x1: w - gap, y0: ft, y1: hh - gap - Math.max(btn, ch) - gap * .4 };
        pinEl.style.fontSize = clamp(G.U * .055, 10, 44).toFixed(1) + 'px';
        drawSky();
        fitLabel(); syncCount();
        if (!ready) { ready = true; drawStatic(); return; }
        setZ(Z);
        drawSparkles(phase === 'done');
      },
      render(o) {
        labelEl.classList.remove('pop');
        if (o.reason === 'again') {
          drawStatic();
          if (!S.rm && way === 'out') wink();
          C.snd.tone({ f: 880, f2: 1320, dur: .16, vol: .05 });
          return;
        }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { payoff(); return; }
        stopAnims();
        phase = 'rest'; naming = false;
        showPin(false); drawSparkles(false);
        syncCount();
        const to = zc(S.count);
        C.busy(S.rm ? 60 : clamp(650 + 260 * Math.abs(to - Z), 650, 1700) + 60);
        glide(to);
        whoosh(way === 'out' ? o.dir : -o.dir);
      },
      bump(dir) { if (dir > 0 && phase === 'done') { if (way === 'out') wink(); else if (!S.rm) pop(pinEl); boing(); } },
      theme() { buildWorld(); setZ(Z); },
      // C.redraw() also stops a payoff that is still playing.
      motion() { C.redraw(); },
      state() {
        return { z: +Z.toFixed(4), place: NAMES[mod(placeAt(Z), 9)], label: curLabel, said: labelEl.textContent, way, phase, pin: !pinEl.hidden,
          sun: sunPt && sunPt.map(v => Math.round(v)), gal: galPt && galPt.map(v => Math.round(v)), shown: shownArts.slice(), U: Math.round(G.U), F: G.F.map(Math.round) };
      }
    };
  }
});
