/*
 * Piñata.
 * A paper piñata hangs on a rope under a string of papel picado. Each tap, a striped stick swings in from the side.
 * Whack! The piñata swings and giggles, because it's ticklish and nobody gets hurt, and one stripe of its paper
 * fringe flutters to the floor. Stripes fall from the bottom up, one per step, so the bare cardboard climbs like a
 * thermometer. How much color is left reads from the back of the room, the count sits under it, and the fringe
 * piles up on the floor.
 * One step before the goal only the top stripe is left. Light glows through the cracks, it trembles, and says "One more!".
 * The last whack: it swells, flashes, and bursts. Out rain stickers, paper stars, bouncy balls, and confetti, never
 * candy, and a banner unrolls from the rope with the teacher's words. New piñata drops a fresh one in on its rope.
 * Three shapes: a donkey, a star, and a carrot.
 */
Carrots.mode({
  key: 'pinata',
  again: 'pinata.again',
  css: `
    /* ---- Piñata ---- */
    :root {
      --wall-1: #fff8ee; --wall-2: #fde4cc; --floor-1: #f0cfa6; --floor-2: #e3b886; --floor-line: #d59f62;
      --card: #dcb57c; --news: rgba(80, 50, 20, .2); --crack: #6e4a22; --edge: #8a5a2b;
      --rope: #8a6a44; --count: #7a4322; --string: #b58c5c; --shadow: rgba(90, 50, 10, .18); --bub: #fffdf6;
    }
    :root[data-dark="1"] {
      --wall-1: #2c2744; --wall-2: #16132a; --floor-1: #2b2340; --floor-2: #1d182e; --floor-line: #463a63;
      --card: #c39d63; --news: rgba(50, 30, 10, .24); --crack: #4a2d10; --edge: #1a1020;
      --rope: #cdb08a; --count: #f4d9b4; --string: #8a7aa3; --shadow: rgba(0, 0, 0, .4); --bub: #fff8ea;
    }
    #win { background: radial-gradient(120% 100% at 50% 28%, var(--wall-1), var(--wall-2)); }
    #stage { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
    #row { position: absolute; left: 0; right: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; z-index: 8; }
    #count {
      box-sizing: border-box; height: 100%; display: flex; align-items: center; justify-content: center; white-space: nowrap;
      font-weight: 800; color: var(--count); font-variant-numeric: tabular-nums; letter-spacing: -.01em; overflow: hidden;
    }
    #count[hidden], #say[hidden], #pow[hidden], #banner[hidden] { display: none; }
    #say {
      position: absolute; z-index: 6; box-sizing: border-box; display: flex; align-items: center; justify-content: center;
      text-align: center; white-space: pre; line-height: 1.08; font-weight: 850; color: #2b1634; pointer-events: none;
      overflow: hidden; padding: 0 .45em;
    }
    #pow {
      position: absolute; z-index: 7; left: 0; top: 0; white-space: nowrap; font-weight: 900; line-height: 1.1;
      padding: .06em .12em; color: #ffd23a; -webkit-text-stroke: .08em #3b1752; paint-order: stroke fill;
      text-shadow: 0 .07em 0 #3b1752; pointer-events: none;
    }
    #banner { position: absolute; z-index: 8; pointer-events: none; transform-origin: 50% 0; }
    #banner::before {
      content: ""; position: absolute; left: -2%; right: -2%; top: 0; height: var(--dowel, 8px); border-radius: 999px; z-index: 1;
      background: linear-gradient(#c08a52, #7d4f26); box-shadow: 0 2px 4px rgba(0, 0, 0, .25);
    }
    #banFlag {
      position: absolute; left: 0; right: 0; bottom: 0; top: calc(var(--dowel, 8px) * .5);
      background:
        radial-gradient(circle, rgba(255, 255, 255, .34) 0 28%, transparent 31%) 0 calc(var(--dowel, 8px) * 1.1) / var(--dot, 14px) var(--dot, 14px) repeat-x,
        linear-gradient(#ef4479, #c21d55);
    }
    #bannerText {
      position: absolute; display: flex; align-items: center; justify-content: center; text-align: center; color: #fff;
      font-weight: 900; line-height: 1.04; overflow: hidden; overflow-wrap: normal; word-break: normal;
      text-shadow: 0 .05em 0 rgba(90, 0, 30, .5);
    }
    .face .fg, .face .fx { display: none; }
    .face.f-giggle .fh, .face.f-excited .fh { display: none; }
    .face.f-giggle .fg, .face.f-excited .fx { display: inline; }
    .glowFill, .crkGlow { opacity: 0; }
    .ready .glowFill { opacity: 1; animation: pulse 1.3s ease-in-out infinite alternate; }
    .ready .crkGlow { opacity: .95; }
    .ready .crk { stroke: #a8550a; }
    @keyframes pulse { from { opacity: .55; } to { opacity: 1; } }
    .pinIn { transform-box: fill-box; transform-origin: 50% 0; }
    .pinIn.shake { animation: tremble 2.6s ease-in-out infinite; }
    @keyframes tremble {
      0%, 66%, 100% { transform: rotate(0); } 70% { transform: rotate(-2.6deg); } 74% { transform: rotate(2.6deg); }
      78% { transform: rotate(-2deg); } 82% { transform: rotate(1.6deg); } 86% { transform: rotate(-.8deg); }
    }
    body.rm .ready .glowFill, body.rm .pinIn.shake { animation: none; }
    .fxg, .lt, .shard { transform-box: fill-box; transform-origin: center; }
  `,
  html: `
    <svg id="stage" aria-hidden="true"></svg>
    <div id="banner" hidden><div id="banFlag"></div><div id="bannerText"></div></div>
    <div id="say" hidden></div>
    <div id="pow" hidden></div>
    <div id="row"><div id="count"></div></div>
  `,
  start(C) {
    'use strict';
    const { S, t, h, clamp, sleep } = C;
    const HITS = ['whack', 'heehee', 'bonk', 'haha'];
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('stage'), say = $('say'), pow = $('pow'), banner = $('banner'), banFlag = $('banFlag'), bannerText = $('bannerText'), row = $('row'), countEl = $('count');
    const NS = 'http://www.w3.org/2000/svg';
    const n1 = v => Math.round(v * 10) / 10;
    const el = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs || {}) e.setAttribute(k, attrs[k]); return e; };
    const PAL = ['#ff4f9a', '#ff8a1f', '#ffd23a', '#3cc96b', '#1fc3d6', '#4c7dff', '#a35cff'];
    const INK = '#2b1634';
    function shade(hex, k) {
      const v = parseInt(hex.slice(1), 16), f = c => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k);
      return '#' + [v >> 16, v >> 8 & 255, v & 255].map(c => f(c).toString(16).padStart(2, '0')).join('');
    }
    const rr = (x, y, w, hh, r) => `M${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + hh - r} Q${x + w},${y + hh} ${x + w - r},${y + hh} H${x + r} Q${x},${y + hh} ${x},${y + hh - r} V${y + r} Q${x},${y} ${x + r},${y} Z`;
    const circ = (cx, cy, r) => `M${n1(cx - r)},${n1(cy)} A${n1(r)},${n1(r)} 0 1 0 ${n1(cx + r)},${n1(cy)} A${n1(r)},${n1(r)} 0 1 0 ${n1(cx - r)},${n1(cy)} Z`;
    const starD = (cx, cy, R, r, k = 5, rot = -90) => { let d = ''; for (let i = 0; i < k * 2; i++) { const a = (rot + i * 180 / k) * Math.PI / 180, q = i % 2 ? r : R; d += (i ? 'L' : 'M') + n1(cx + Math.cos(a) * q) + ',' + n1(cy + Math.sin(a) * q); } return d + 'Z'; };

    // ---- The shapes. Each is drawn in its own units; the window scales it. Stripes run across "span", bottom to top. ----
    const STAR = (() => {
      const cy = 100, R = 150, rb = 58, ha = 21 * Math.PI / 180, sil = [circ(0, cy, 66)], tips = [];
      for (let k = 0; k < 7; k++) {
        const a = (-90 + k * 360 / 7) * Math.PI / 180, tip = [Math.cos(a) * R, cy + Math.sin(a) * R];
        const b1 = [Math.cos(a - ha) * rb, cy + Math.sin(a - ha) * rb], b2 = [Math.cos(a + ha) * rb, cy + Math.sin(a + ha) * rb];
        const back = (b, k2) => [tip[0] + (b[0] - tip[0]) * k2, tip[1] + (b[1] - tip[1]) * k2];
        const t1 = back(b1, .08), t2 = back(b2, .08);
        tips.push(tip);
        sil.push(`M${n1(b1[0])},${n1(b1[1])} L${n1(t1[0])},${n1(t1[1])} Q${n1(tip[0])},${n1(tip[1])} ${n1(t2[0])},${n1(t2[1])} L${n1(b2[0])},${n1(b2[1])} Z`);
      }
      return { sil, tips };
    })();
    const SHAPES = {
      burro: {
        box: [-126, -90, 158, 180], span: [-90, 179], attach: [-12, 29], center: [-6, 74],
        sil: [
          'M-92,52 C-96,34 -78,28 -56,28 L44,28 C68,28 80,42 80,66 L80,94 C80,118 66,128 44,128 L-56,128 C-80,128 -96,116 -96,94 Z',
          'M28,52 L50,-6 L90,8 L82,74 Z',
          'M48,-14 C50,-32 70,-40 94,-34 L132,-22 C150,-16 157,6 145,18 C133,30 110,28 94,24 L62,16 C50,12 46,2 48,-14 Z',
          'M60,-26 C52,-54 56,-82 64,-90 C76,-80 80,-52 78,-30 Z',
          'M80,-32 C80,-64 88,-86 100,-90 C106,-76 100,-48 96,-30 Z',
          rr(-84, 108, 22, 71, 7), rr(-56, 108, 22, 71, 7), rr(22, 108, 22, 71, 7), rr(50, 108, 22, 71, 7),
          'M-92,50 C-110,54 -118,74 -118,96 L-108,98 C-106,78 -100,66 -88,62 Z'
        ],
        hit: { L: [-96, 80], R: [80, 80] },
        face: { eyes: [[80, -13], [100, -16]], r: 7.5, mouth: [133, 14, 18], blush: [[115, 6]], c: [108, -4], rad: 34 },
        inner: [[-124, -90, 24, 22]],
        deco: pal => {
          let s = '<path d="M65,-36 C61,-58 63,-74 66,-80 C71,-72 73,-56 72,-38 Z" fill="#ff9cc4"/><path d="M86,-38 C86,-62 91,-76 97,-81 C99,-70 95,-52 91,-38 Z" fill="#ff9cc4"/>';
          for (let i = 0; i < 6; i++) { const k = i / 5, x = 47 - k * 18, y = -6 + k * 54; s += `<path d="M${n1(x + 4)},${n1(y - 5)} L${n1(x - 13)},${n1(y - 2)} L${n1(x + 3)},${n1(y + 6)} Z" fill="${pal[(i + 4) % 7]}"/>`; }
          [-84, -56, 22, 50].forEach(x => { s += `<path d="${rr(x, 167, 22, 12, 5)}" fill="#6b4426"/>`; });
          s += '<ellipse cx="146" cy="1" rx="3.4" ry="2.8" fill="#4a2a18"/>';
          for (let i = 0; i < 6; i++) s += `<path d="M-113,96 Q${-119 + i * 3},110 ${-126 + i * 5},${124 + (i % 2) * 5}" stroke="${pal[i % 7]}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
          return s;
        }
      },
      star: {
        box: [-158, -50, 158, 268], span: [-50, 236], attach: [0, -50], center: [0, 100],
        sil: STAR.sil,
        hit: { L: [-52, 138], R: [52, 138] },
        face: { eyes: [[-22, 88], [22, 88]], r: 9, mouth: [0, 113, 26], blush: [[-40, 106], [40, 106]], c: [0, 98], rad: 46 },
        inner: [[-158, -50, -22, -4], [22, -50, 158, -4]],
        deco: pal => {
          let s = '';
          STAR.tips.forEach(([x, y], k) => {
            if (!k) return;
            const len = y > 160 ? 30 : y > 60 ? 44 : 40;
            [-6, 0, 6].forEach((o, j) => { s += `<path d="M${n1(x + o * .4)},${n1(y)} q${n1(o * .3 + 3)},${n1(len * .5)} ${n1(o * .9)},${n1(len)}" stroke="${pal[(k * 2 + j) % 7]}" stroke-width="5" fill="none" stroke-linecap="round"/>`; });
            s += `<circle cx="${n1(x)}" cy="${n1(y)}" r="6.5" fill="${pal[(k + 3) % 7]}"/>`;
          });
          return s;
        }
      },
      carrot: {
        box: [-74, -58, 74, 262], span: [-58, 262], attach: [0, -58], center: [0, 118],
        sil: [
          'M-70,44 C-74,30 -56,22 0,22 C56,22 74,30 70,44 C66,114 34,196 6,258 C3,264 -3,264 -6,258 C-34,196 -66,114 -70,44 Z',
          'M-12,30 C-26,-6 -16,-40 0,-58 C16,-40 26,-6 12,30 Z',
          'M-22,32 C-54,14 -64,-18 -56,-38 C-36,-30 -16,-2 -4,28 Z',
          'M22,32 C54,14 64,-18 56,-38 C36,-30 16,-2 4,28 Z'
        ],
        hit: { L: [-58, 112], R: [58, 112] },
        face: { eyes: [[-22, 76], [22, 76]], r: 9, mouth: [0, 101, 24], blush: [[-40, 94], [40, 94]], c: [0, 86], rad: 42 },
        color: (i, y) => y < 27 ? ['#3cc96b', '#2aa957', '#62d97f'][i % 3] : ['#ff8a1f', '#ffae45', '#f0700f'][i % 3],
        deco: () => '<path d="M0,-50 V24 M-46,-30 L-10,22 M46,-30 L10,22" stroke="#1f7a3c" stroke-width="2.6" stroke-linecap="round" opacity=".45"/>'
      }
    };
    const SH = () => SHAPES[C.opt('shape')];

    // nth: how many piñatas came before. Each has its own colors and its own prizes.
    let nth = 0, G = {}, E = {}, burstOn = false, bandCol = [];
    // now() changes with each step and each redraw, so an ending knows to stop.
    let turn = 0;
    const now = () => C.gen() + '.' + turn;
    let faceT = 0, powT = 0, stickTw = null, dropTw = null, raf = 0, last = 0;
    const P = [];                       // things in flight
    const pend = { th: 0, om: 0 };      // the swing, in radians
    const cssNum = (k, d) => parseFloat(getComputedStyle(win).getPropertyValue(k)) || d;
    const mctx = document.createElement('canvas').getContext('2d');

    // ---- Faces: happy, giggling, and excited. ----
    function faceSvg(F) {
      const r = F.r, [mx, my, mw] = F.mouth, sw = n1(r * .42);
      const open = (x, y, k) => `<ellipse cx="${x}" cy="${y}" rx="${n1(r * .78 * k)}" ry="${n1(r * k)}" fill="${INK}"/><circle cx="${n1(x + r * .26 * k)}" cy="${n1(y - r * .36 * k)}" r="${n1(r * .3 * k)}" fill="#fff"/>`;
      const spark = (x, y, q) => `<path d="${starD(x, y, q, q * .35, 4, 0)}" fill="#fff"/>`;
      const blush = (F.blush || []).map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="${n1(r * 1.15)}" ry="${n1(r * .7)}" fill="#ff7aa8" opacity=".55"/>`).join('');
      const smile = `<path d="M${n1(mx - mw / 2)},${my} Q${mx},${n1(my + mw * .55)} ${n1(mx + mw / 2)},${my}" stroke="${INK}" stroke-width="${sw}" fill="none" stroke-linecap="round"/>`;
      const laugh = k => `<path d="M${n1(mx - mw * .55 * k)},${n1(my - mw * .06)} Q${mx},${n1(my + mw * .95 * k)} ${n1(mx + mw * .55 * k)},${n1(my - mw * .06)} Z" fill="#8a1f45" stroke="${INK}" stroke-width="${n1(r * .3)}" stroke-linejoin="round"/><ellipse cx="${mx}" cy="${n1(my + mw * .38 * k)}" rx="${n1(mw * .2 * k)}" ry="${n1(mw * .1 * k)}" fill="#ff8fb0"/>`;
      const happy = F.eyes.map(([x, y]) => open(x, y, 1)).join('') + smile;
      const gig = F.eyes.map(([x, y]) => `<path d="M${n1(x - r * .85)},${n1(y + r * .3)} Q${x},${n1(y - r * 1.05)} ${n1(x + r * .85)},${n1(y + r * .3)}" stroke="${INK}" stroke-width="${sw}" fill="none" stroke-linecap="round"/>`).join('') + laugh(1);
      const exc = F.eyes.map(([x, y]) => open(x, y, 1.18) + spark(x - r * .32, y + r * .4, r * .32)).join('') + laugh(1.15);
      return `${blush}<g class="fh">${happy}</g><g class="fg">${gig}</g><g class="fx">${exc}</g>`;
    }

    // ---- Papel picado across the top ----
    function garlandSvg() {
      const g = G;
      if (!g.gH) return '';
      const fh = g.gH, fw = fh * .78, n = Math.max(3, Math.round(g.w / (fw * 1.35))), step = g.w / n, sag = fh * .26;
      const yS = x => 3 + sag * 4 * (x / g.w) * (1 - x / g.w);
      let s = `<path d="M-2,3 Q${n1(g.w / 2)},${n1(3 + sag * 2)} ${g.w + 2},3" stroke="var(--string)" stroke-width="${n1(clamp(fh * .05, 1, 3))}" fill="none"/>`;
      for (let i = 0; i < n; i++) {
        const cx = step * (i + .5), y0 = yS(cx), x0 = cx - fw / 2, x1 = cx + fw / 2, y1 = y0 + fh * .8, z = fh * .1, tw = fw / 4;
        let d = `M${n1(x0)},${n1(y0)} H${n1(x1)} V${n1(y1)}`;
        for (let k = 0; k < 4; k++) d += ` L${n1(x1 - tw * (k + .5))},${n1(y1 + z)} L${n1(x1 - tw * (k + 1))},${n1(y1)}`;
        d += ' Z';
        const c = (y0 + y1) / 2 + fh * .03, dd = fw * .14;
        d += ` M${n1(cx)},${n1(c - dd)} L${n1(cx + dd)},${n1(c)} L${n1(cx)},${n1(c + dd)} L${n1(cx - dd)},${n1(c)} Z`;
        [[-1.9, 0], [1.9, 0], [0, -1.9], [0, 1.9]].forEach(([a, b]) => { d += ' ' + circ(cx + a * dd, c + b * dd, dd * .38); });
        d += ' ' + circ(x0 + fw * .17, y0 + fh * .15, dd * .3) + ' ' + circ(x1 - fw * .17, y0 + fh * .15, dd * .3);
        s += `<path d="${d}" fill="${PAL[(i * 3) % 7]}" fill-rule="evenodd" opacity=".9" transform="rotate(${(i % 2 ? 1 : -1) * 2} ${n1(cx)} ${n1(y0)})"/>`;
      }
      return s;
    }

    // ---- Building the window ----
    function build() {
      const g = G, Sh = SH(), n = S.goal, sc = g.sc;
      svg.setAttribute('viewBox', `0 0 ${g.w} ${g.h}`);
      const pal = PAL.map((_, i) => PAL[(i + nth * 2) % 7]);
      const silPaths = Sh.sil.map(d => `<path d="${d}"/>`).join('');
      const [bx0, , bx1] = Sh.box, [sy0, sy1] = Sh.span;
      const bh = (sy1 - sy0) / n, over = Math.min(bh * .5, 7), tw = clamp(bh * 1.1, 5, 11);
      let bands = '';
      bandCol = [];
      for (let i = 0; i < n; i++) {
        const yb = sy1 - i * bh, yt = yb - bh - (i === n - 1 ? 3 : 0);
        const col = Sh.color ? Sh.color(i, (yt + yb) / 2) : pal[i % 7];
        bandCol.push(col);
        let d = `M${bx0},${n1(yt)} H${bx1} V${n1(yb)}`;
        for (let x = bx1; x > bx0; x -= tw) d += ` L${n1(x - tw / 2)},${n1(yb + over)} L${n1(Math.max(bx0, x - tw))},${n1(yb)}`;
        d += ' Z';
        bands += `<g class="band" data-i="${i}"><path d="${d}" fill="${col}"/><path d="${d}" fill="url(#crepe)"/><path d="M${bx0},${n1(yt + 1)} H${bx1}" stroke="${shade(col, .4)}" stroke-width="1.4" opacity=".7"/></g>`;
      }
      // Cracks in the cardboard. They show where the paper has fallen off.
      const cr = C.rng(77 + Object.keys(SHAPES).indexOf(C.opt('shape')) * 13);
      let cracks = '';
      for (let i = 0; i < 11; i++) {
        let x = bx0 + (bx1 - bx0) * (.1 + cr() * .8), y = sy0 + (sy1 - sy0) * ((i + cr()) / 11), a = cr() * Math.PI * 2;
        let d = `M${n1(x)},${n1(y)}`;
        for (let k = 0; k < 5; k++) { a += (cr() - .5) * 1.6; x += Math.cos(a) * (10 + cr() * 12); y += Math.sin(a) * (8 + cr() * 10); d += ` L${n1(x)},${n1(y)}`; }
        cracks += `<path d="${d}"/>`;
      }
      const ow = clamp(sc * 3.2, 2, 6) / sc;
      const [cx, cy] = Sh.center;
      const art = `<g class="outline" fill="var(--edge)" stroke="var(--edge)" stroke-width="${n1(ow * 2)}" stroke-linejoin="round">${silPaths}</g>
        <g clip-path="url(#silClip)">
          <rect x="${bx0}" y="${sy0 - 4}" width="${bx1 - bx0}" height="${sy1 - sy0 + 8}" fill="var(--card)"/>
          <rect x="${bx0}" y="${sy0 - 4}" width="${bx1 - bx0}" height="${sy1 - sy0 + 8}" fill="url(#news)"/>
          <ellipse class="glowFill" cx="${cx}" cy="${cy}" rx="${n1((bx1 - bx0) * .55)}" ry="${n1((sy1 - sy0) * .55)}" fill="url(#glowG)"/>
          <g class="crkGlow" fill="none" stroke="#ffd65a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" filter="url(#soft)">${cracks}</g>
          <g class="crk" fill="none" stroke="var(--crack)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${cracks}</g>
          <g class="bands">${bands}</g>
        </g>
        <g class="deco">${Sh.deco(pal)}</g>
        <g class="face f-happy">${faceSvg(Sh.face)}</g>`;
      // Shard outlines for the burst: wedges from the middle.
      const sr = C.rng(31 + nth), K = 7;
      let shardDefs = '';
      const angs = []; for (let k = 0; k < K; k++) angs.push((k + .2 + sr() * .6) / K * Math.PI * 2);
      for (let k = 0; k < K; k++) {
        const a0 = angs[k], a1 = angs[(k + 1) % K] + (k === K - 1 ? Math.PI * 2 : 0), am = (a0 + a1) / 2, R = 600;
        shardDefs += `<clipPath id="shard${k}"><polygon points="${cx},${cy} ${n1(cx + Math.cos(a0) * R)},${n1(cy + Math.sin(a0) * R)} ${n1(cx + Math.cos(am) * R)},${n1(cy + Math.sin(am) * R)} ${n1(cx + Math.cos(a1) * R)},${n1(cy + Math.sin(a1) * R)}"/></clipPath>`;
      }
      const rw = clamp(sc * 3.4, 1.6, 9);
      svg.innerHTML = `<defs>
          <clipPath id="silClip">${silPaths}</clipPath>${shardDefs}
          <pattern id="crepe" patternUnits="userSpaceOnUse" width="3.6" height="40"><rect width="1.1" height="40" fill="rgba(0,0,0,.11)"/></pattern>
          <pattern id="news" patternUnits="userSpaceOnUse" width="26" height="9"><path d="M2,3 h9 M13,3 h10 M2,6.6 h6 M10,6.6 h12" stroke="var(--news)" stroke-width="1.4"/></pattern>
          <radialGradient id="glowG"><stop offset="0" stop-color="#fff6c0"/><stop offset=".5" stop-color="#ffcf4a" stop-opacity=".8"/><stop offset="1" stop-color="#ffb02e" stop-opacity="0"/></radialGradient>
          <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.4"/></filter>
          <linearGradient id="floorG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--floor-1)"/><stop offset="1" style="stop-color:var(--floor-2)"/></linearGradient>
        </defs>
        <g id="garland">${garlandSvg()}</g>
        <rect x="0" y="${n1(g.floorY)}" width="${g.w}" height="${n1(g.h - g.floorY + 2)}" fill="url(#floorG)"/>
        <path d="M0,${n1(g.floorY)} H${g.w}" stroke="var(--floor-line)" stroke-width="${n1(clamp(g.h * .004, 1, 3))}"/>
        <ellipse id="shadow" cx="${n1(g.cx)}" cy="${n1(g.floorY + 1)}" rx="${n1((bx1 - bx0) * sc * .34)}" ry="${n1(clamp(g.pileH * .35, 2, 14))}" fill="var(--shadow)"/>
        <g id="pile"></g>
        <g id="loot"></g>
        <g id="drop"><g id="hang">
          <line id="rope" x1="${n1(g.ax)}" y1="${-g.h * 2}" x2="${n1(g.ax)}" y2="${n1(g.ay)}" stroke="var(--rope)" stroke-width="${n1(rw)}" stroke-linecap="round"/>
          <g id="pin" transform="translate(${n1(g.px)} ${n1(g.py)}) scale(${sc.toFixed(4)})"><g class="pinIn">${art}</g></g>
          <circle id="knot" cx="${n1(g.ax)}" cy="${n1(g.ay)}" r="${n1(rw * 1.1)}" fill="var(--rope)"/>
        </g></g>
        <g id="shards"></g>
        <g id="fly"></g>
        <g id="stick" style="display:none"></g>
        <g id="fx"></g>
        <g id="bub"></g>`;
      E = {};
      ['garland', 'shadow', 'pile', 'loot', 'drop', 'hang', 'rope', 'pin', 'knot', 'shards', 'fly', 'stick', 'fx', 'bub'].forEach(id => { E[id] = svg.querySelector('#' + id); });
      E.pinIn = E.pin.firstElementChild;
      E.face = E.pinIn.querySelector('.face');
      E.bands = [...E.pinIn.querySelectorAll('.band')];
      E.outline = [...E.pinIn.querySelectorAll('.outline path')];
    }

    // ---- Layout ----
    function layout(w, hh) {
      const g = G = { w, h: hh, btn: cssNum('--btn', 40), gap: cssNum('--btn-gap', 8) };
      const Sh = SH(), [bx0, by0, bx1, by1] = Sh.box, bw = bx1 - bx0, bhh = by1 - by0;
      g.rowH = Math.round(clamp(hh * .12, 18, 86));
      g.padB = Math.round(clamp(hh * .012, 1, 8));
      g.rowTop = hh - g.rowH - g.padB;
      g.floorY = g.rowTop - Math.round(clamp(hh * .015, 2, 12));
      g.gH = hh >= 290 && w >= 300 ? clamp(Math.min(w, hh) * .075, 20, 66) : 0;
      g.pileH = clamp(hh * .045, 5, 40);
      const top = g.gH * .9 + clamp(hh * .03, 5, 26);
      const bottom = g.floorY - g.pileH * .6 - clamp(hh * .02, 2, 16);
      g.sc = Math.max(.1, Math.min(w * .6 / bw, (bottom - top) / bhh));
      g.px = w / 2 - (bx0 + bw / 2) * g.sc;
      g.py = top + Math.max(0, (bottom - top) - bhh * g.sc) / 2 - by0 * g.sc;
      g.ax = g.px + Sh.attach[0] * g.sc; g.ay = g.py + Sh.attach[1] * g.sc;
      g.cx = g.px + Sh.center[0] * g.sc; g.cy = g.py + Sh.center[1] * g.sc;
      g.spread = Math.min(w * .42, bw * g.sc * .7);
      g.strip = clamp(g.sc * 15, 5, 38);
      g.heapH = clamp(hh * .12, 12, 100);
      // The banner hangs on the rope in the free space, above the prizes and the window's buttons.
      const side = Math.max(g.gap, w * .05), sTop = g.gH ? g.gH * 1.05 + 4 : clamp(hh * .04, 4, 20);
      const sBot = Math.min(g.floorY - g.heapH * .85, g.rowTop - Math.max(0, g.btn - g.rowH) - 6), spaceH = sBot - sTop;
      let bW = w - side * 2, bH = Math.max(20, Math.min(spaceH * .58, bW * .42));
      bW = Math.min(bW, Math.max(bH * 4.4, 140));
      g.banner = { x: clamp(g.ax - bW / 2, side, w - side - bW), y: sTop + Math.max(0, spaceH - bH) * .45, w: bW, h: bH };
      row.style.top = g.rowTop + 'px'; row.style.height = g.rowH + 'px';
      win.style.setProperty('--btn-bottom', (g.padB + Math.max(0, (g.rowH - g.btn) / 2)) + 'px');
      build();
      drawStatic();
    }
    const pinBox = () => { const g = G, b = SH().box; return { x0: g.px + b[0] * g.sc, y0: g.py + b[1] * g.sc, x1: g.px + b[2] * g.sc, y1: g.py + b[3] * g.sc }; };
    const toWorld = (lx, ly) => {
      const g = G, x = g.px + lx * g.sc, y = g.py + ly * g.sc, c = Math.cos(pend.th), s = Math.sin(pend.th), dx = x - g.ax;
      return [g.ax + dx * c - y * s, dx * s + y * c];
    };

    // ---- Drawing a count without motion ----
    function cancelAll() {
      turn++;
      if (stickTw) { stickTw.cancel(); stickTw = null; }
      if (dropTw) { dropTw.cancel(); dropTw = null; }
      P.length = 0; pend.th = 0; pend.om = 0;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      if (E.stick) { E.stick.style.display = 'none'; E.stick.innerHTML = ''; }
      if (E.drop) E.drop.removeAttribute('transform');
      if (E.pinIn) { E.pinIn.getAnimations().forEach(a => a.cancel()); E.pinIn.style.transformOrigin = ''; }
      banner.getAnimations().forEach(a => a.cancel());
      pow.getAnimations().forEach(a => a.cancel());
      clearTimeout(powT); clearTimeout(faceT);
      pow.hidden = true;
      if (E.fx) E.fx.innerHTML = '';
      if (E.shards) E.shards.innerHTML = '';
      if (E.fly) E.fly.innerHTML = '';
      setHang();
    }
    function drawStatic() {
      cancelAll();
      burstOn = S.count === S.goal;
      E.pin.style.display = burstOn ? 'none' : '';
      E.knot.style.display = burstOn ? 'none' : '';
      E.shadow.style.display = burstOn ? 'none' : '';
      E.pile.innerHTML = '';
      syncFallen(false);
      E.loot.innerHTML = '';
      if (burstOn) lootIn(false);
      drawBanner();
      syncRow();
      if (burstOn) C.showAgain(0);
    }
    const oneLeft = () => S.count > 0 && S.count === S.goal - 1;
    const baseFace = () => oneLeft() ? 'excited' : 'happy';
    function setFace(f) { if (E.face) E.face.setAttribute('class', 'face f-' + f); }
    function giggle(ms) { setFace('giggle'); clearTimeout(faceT); faceT = setTimeout(() => setFace(baseFace()), S.rm ? ms + 200 : ms); }
    // Stripes below the count are off; their fringe lies on the floor. Idempotent.
    function syncFallen(fly) {
      const c = Math.min(S.count, S.goal);
      E.bands.forEach((b, i) => { b.style.display = i < c ? 'none' : ''; });
      const have = new Set();
      [...E.pile.children].forEach(gp => { const i = +gp.dataset.i; if (i >= c) gp.remove(); else have.add(i); });
      for (let i = 0; i < c; i++) if (!have.has(i)) addPile(i, fly && i >= c - 2);
      const ready = oneLeft() || (burstOn && !fly);
      E.pinIn.classList.toggle('ready', ready);
      E.pinIn.classList.toggle('shake', oneLeft() && !S.rm);
      setFace(baseFace());
      placeSay();
    }
    function syncRow() {
      const g = G;
      countEl.hidden = burstOn;
      countEl.style.maxWidth = Math.max(40, g.w - (g.btn + 14) * 2) + 'px';
      countEl.textContent = t('of', { n: S.count, goal: S.goal });
      if (!burstOn) C.fit(countEl, g.rowH * .78, 9);
    }

    // ---- The fringe on the floor ----
    function pilePieces(i) {
      const g = G, n = S.goal, r = C.rng(9001 + i * 131 + nth * 17), k = Math.round(clamp(48 / n, 3, 8)), out = [];
      for (let j = 0; j < k; j++) {
        const x = clamp(g.cx + (r() + r() - 1) * g.spread, 6, g.w - 6);
        const y = g.floorY - g.strip * .16 - r() * g.pileH * (.25 + .75 * (i + 1) / n);
        out.push({ x, y, rot: (r() - .5) * 160, col: j % 3 === 2 ? shade(bandCol[i], -.15) : bandCol[i] });
      }
      return out;
    }
    function addPile(i, fly) {
      const g = G, gp = el('g', { class: 'pg', 'data-i': i });
      const after = [...E.pile.children].find(x => +x.dataset.i > i);
      E.pile.insertBefore(gp, after || null);
      const Sh = SH(), [bx0, , bx1] = Sh.box, [sy0, sy1] = Sh.span, ly = sy1 - (i + .5) * (sy1 - sy0) / S.goal;
      const xs = [];
      if (fly) for (let k = 0; k <= 16; k++) { const lx = bx0 + (bx1 - bx0) * k / 16; if (E.outline.some(p => p.isPointInFill(new DOMPoint(lx, ly)))) xs.push(lx); }
      const r = C.rng(4242 + i * 7);
      pilePieces(i).forEach((p, j) => {
        const e = el('g', {});
        e.innerHTML = `<rect x="${n1(-g.strip / 2)}" y="${n1(-g.strip * .17)}" width="${n1(g.strip)}" height="${n1(g.strip * .34)}" rx="${n1(g.strip * .08)}" fill="${p.col}"/>`;
        gp.appendChild(e);
        const rest = `translate(${n1(p.x)} ${n1(p.y)}) rotate(${n1(p.rot)})`;
        if (!fly || !xs.length) { e.setAttribute('transform', rest); return; }
        const o = toWorld(xs[Math.floor(r() * xs.length)], ly), amp = g.strip * (.8 + r());
        e.setAttribute('transform', `translate(${n1(o[0])} ${n1(o[1])})`);
        P.push({ el: e, t: 0, delay: j * 30, dur: 950 + r() * 500,
          step(k) {
            const x = o[0] + (p.x - o[0]) * k + Math.sin(k * Math.PI * 2.6 + j) * amp * (1 - k);
            const y = o[1] + (p.y - o[1]) * (k * k * .55 + k * .45);
            e.setAttribute('transform', `translate(${n1(x)} ${n1(y)}) rotate(${n1(p.rot * k + Math.sin(k * 9 + j) * 60 * (1 - k))})`);
          },
          done() { e.setAttribute('transform', rest); } });
      });
      if (fly) kick();
    }

    // ---- What's inside: stickers, stars, balls, and confetti. Never candy. ----
    function lootList() {
      const g = G, r = C.rng(5000 + nth * 131), N = Math.round(clamp(g.w * g.h / 10000, 22, 70)), s0 = clamp(Math.min(g.w, g.h) * .075, 10, 64);
      const types = ['smile', 'starS', 'heart', 'ball', 'conf', 'conf', 'dot', 'curl', 'pstar', 'smile', 'starS', 'conf'];
      const spread = Math.min(g.w * .46, Math.max(g.spread * 1.3, g.w * .3)), out = [];
      for (let i = 0; i < N; i++) {
        const type = types[Math.floor(r() * types.length)], big = /smile|starS|heart/.test(type) ? 1 : type === 'ball' ? .8 : .6;
        const s = s0 * big * (.8 + r() * .4), u = (r() + r() + r() - 1.5) / 1.5;
        const x = clamp(g.cx + u * spread, s * .6 + 2, g.w - s * .6 - 2);
        const y = g.floorY - s * .32 - r() * Math.max(0, 1 - Math.abs(u) * 1.1) * g.heapH;
        out.push({ type, s, x, y, rot: (r() - .5) * 80, col: PAL[(i * 3 + nth) % 7], r: r() });
      }
      return out.sort((a, b) => a.y - b.y);
    }
    function lootSvg(it) {
      const r = it.s / 2, c = it.col;
      switch (it.type) {
        case 'smile': return `<circle r="${n1(r)}" fill="#fff"/><circle r="${n1(r * .84)}" fill="#ffd23a"/><circle cx="${n1(-r * .3)}" cy="${n1(-r * .18)}" r="${n1(r * .11)}" fill="#3a2410"/><circle cx="${n1(r * .3)}" cy="${n1(-r * .18)}" r="${n1(r * .11)}" fill="#3a2410"/><path d="M${n1(-r * .42)},${n1(r * .12)} Q0,${n1(r * .62)} ${n1(r * .42)},${n1(r * .12)}" stroke="#3a2410" stroke-width="${n1(r * .1)}" fill="none" stroke-linecap="round"/>`;
        case 'starS': return `<path d="${starD(0, 0, r, r * .5)}" fill="#fff" stroke="#fff" stroke-width="${n1(r * .3)}" stroke-linejoin="round"/><path d="${starD(0, 0, r * .92, r * .46)}" fill="#ffc21f"/><circle cx="${n1(-r * .16)}" cy="${n1(-r * .1)}" r="${n1(r * .07)}" fill="#3a2410"/><circle cx="${n1(r * .16)}" cy="${n1(-r * .1)}" r="${n1(r * .07)}" fill="#3a2410"/>`;
        case 'heart': { const d = `M0,${n1(r * .8)} C${n1(-r * 1.25)},${n1(-r * .05)} ${n1(-r * .75)},${n1(-r * 1.05)} 0,${n1(-r * .35)} C${n1(r * .75)},${n1(-r * 1.05)} ${n1(r * 1.25)},${n1(-r * .05)} 0,${n1(r * .8)}Z`; return `<path d="${d}" fill="#fff" stroke="#fff" stroke-width="${n1(r * .3)}" stroke-linejoin="round"/><path d="${d}" fill="#ff4f8b" transform="scale(.86)"/>`; }
        case 'ball': return `<circle r="${n1(r * .8)}" fill="${c}"/><path d="M${n1(-r * .8)},${n1(r * .05)} Q0,${n1(-r * .55)} ${n1(r * .8)},${n1(r * .05)}" stroke="#fff" stroke-width="${n1(r * .18)}" fill="none"/><circle cx="${n1(-r * .3)}" cy="${n1(-r * .38)}" r="${n1(r * .14)}" fill="#fff" opacity=".7"/>`;
        case 'conf': return `<rect x="${n1(-r * .6)}" y="${n1(-r * .26)}" width="${n1(r * 1.2)}" height="${n1(r * .52)}" fill="${c}"/>`;
        case 'dot': return `<circle r="${n1(r * .38)}" fill="${c}"/>`;
        case 'curl': return `<path d="M${n1(-r)},0 q${n1(r * .25)},${n1(-r * .6)} ${n1(r * .5)},0 t${n1(r * .5)},0 t${n1(r * .5)},0 t${n1(r * .5)},0" stroke="${c}" stroke-width="${n1(r * .24)}" fill="none" stroke-linecap="round"/>`;
        default: return `<path d="${starD(0, 0, r * .62, r * .27)}" fill="${c}"/>`;
      }
    }
    function lootIn(fly) {
      const g = G, list = lootList(), o = [g.cx, g.cy];
      E.loot.innerHTML = '';
      list.forEach((it, i) => {
        const e = el('g', { class: 'lt' });
        e.innerHTML = lootSvg(it);
        e.dataset.x = it.x; e.dataset.y = it.y; e.dataset.r = it.rot; e.dataset.s = it.s;
        const rest = `translate(${n1(it.x)} ${n1(it.y)}) rotate(${n1(it.rot)})`;
        E.loot.appendChild(e);
        if (!fly) { e.setAttribute('transform', rest); return; }
        e.setAttribute('transform', `translate(${n1(o[0])} ${n1(o[1])}) scale(.2)`);
        e.style.opacity = '0';
        const apex = (g.cy - g.gH) * (.25 + it.r * .5) + g.sc * 30, spin = (it.r - .5) * 720, bounce = it.s * .5;
        P.push({ el: e, t: 0, delay: it.r * 160, dur: 1000 + it.r * 700, start() { e.style.opacity = ''; },
          step(k) {
            let x, y, sc = 1;
            if (k < .84) { const q = k / .84; x = o[0] + (it.x - o[0]) * q; y = o[1] + (it.y - o[1]) * q - apex * 4 * q * (1 - q); sc = Math.min(1, .3 + q * 3); }
            else { const q = (k - .84) / .16; x = it.x; y = it.y - bounce * 4 * q * (1 - q); }
            e.setAttribute('transform', `translate(${n1(x)} ${n1(y)}) rotate(${n1(it.rot + spin * (1 - Math.min(1, k / .84)))}) scale(${sc.toFixed(2)})`);
          },
          done() { e.setAttribute('transform', rest); } });
      });
      if (fly) kick();
    }
    function hopLoot() {
      const items = [...E.loot.children], r = Math.random;
      for (let i = 0; i < Math.min(8, items.length); i++) {
        const e = items[Math.floor(r() * items.length)], x = +e.dataset.x, y = +e.dataset.y, rot = +e.dataset.r, hgt = +e.dataset.s * (1.5 + r() * 2);
        if (P.some(p => p.el === e)) continue;
        P.push({ el: e, t: 0, delay: i * 40, dur: 520, step(k) { e.setAttribute('transform', `translate(${n1(x)} ${n1(y - hgt * 4 * k * (1 - k))}) rotate(${n1(rot + k * 360)})`); }, done() { e.setAttribute('transform', `translate(${n1(x)} ${n1(y)}) rotate(${n1(rot)})`); } });
      }
      kick();
    }

    // ---- The banner with the teacher's words ----
    function drawBanner() {
      banner.hidden = !burstOn;
      C.banner(false);
      E.rope.setAttribute('y2', n1(burstOn ? G.banner.y + 2 : G.ay));
      if (!burstOn) return;
      const b = G.banner, dw = clamp(b.h * .085, 4, 16), z = clamp(b.h * .1, 4, 24);
      Object.assign(banner.style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' });
      banner.style.setProperty('--dowel', dw + 'px');
      banner.style.setProperty('--dot', clamp(b.h * .1, 7, 22) + 'px');
      const n = Math.max(4, Math.round(b.w / (z * 2.4))), pts = ['0 0', '100% 0'];
      for (let i = 0; i <= n * 2; i++) pts.push(`${(100 - i * 50 / n).toFixed(2)}% ${i % 2 ? '100%' : `calc(100% - ${z.toFixed(1)}px)`}`);
      banFlag.style.clipPath = `polygon(${pts.join(',')})`;
      const padX = Math.max(6, b.w * .05);
      Object.assign(bannerText.style, { left: padX + 'px', right: padX + 'px', top: (dw + b.h * .07) + 'px', bottom: (z + b.h * .07) + 'px' });
      bannerText.textContent = C.reward();
      if (C.fit(bannerText, Math.min(b.h * .5, 150), 9) < 11) { banner.hidden = true; C.banner(true); }
    }

    // ---- "One more!" in a speech bubble, wherever it fits best ----
    function bubblePath(x, y, w, hh, r, T) {
      const e = T && T.edge;
      let d = `M${n1(x + r)},${n1(y)}`;
      if (e === 'T') d += ` L${n1(T.b - T.hw)},${n1(y)} L${n1(T.tip[0])},${n1(T.tip[1])} L${n1(T.b + T.hw)},${n1(y)}`;
      d += ` L${n1(x + w - r)},${n1(y)} Q${n1(x + w)},${n1(y)} ${n1(x + w)},${n1(y + r)}`;
      if (e === 'R') d += ` L${n1(x + w)},${n1(T.b - T.hw)} L${n1(T.tip[0])},${n1(T.tip[1])} L${n1(x + w)},${n1(T.b + T.hw)}`;
      d += ` L${n1(x + w)},${n1(y + hh - r)} Q${n1(x + w)},${n1(y + hh)} ${n1(x + w - r)},${n1(y + hh)}`;
      if (e === 'B') d += ` L${n1(T.b + T.hw)},${n1(y + hh)} L${n1(T.tip[0])},${n1(T.tip[1])} L${n1(T.b - T.hw)},${n1(y + hh)}`;
      d += ` L${n1(x + r)},${n1(y + hh)} Q${n1(x)},${n1(y + hh)} ${n1(x)},${n1(y + hh - r)}`;
      if (e === 'L') d += ` L${n1(x)},${n1(T.b + T.hw)} L${n1(T.tip[0])},${n1(T.tip[1])} L${n1(x)},${n1(T.b - T.hw)}`;
      return d + ` L${n1(x)},${n1(y + r)} Q${n1(x)},${n1(y)} ${n1(x + r)},${n1(y)} Z`;
    }
    function placeSay() {
      E.bub.innerHTML = '';
      say.hidden = true;
      if (burstOn || !oneLeft()) return;
      const g = G, Sh = SH(), str = t('pinata.oneMore'), sp = str.indexOf(' ');
      const two = sp > 0 ? [str.slice(0, sp), str.slice(sp + 1)] : null;
      mctx.font = `800 100px ${getComputedStyle(document.body).fontFamily}`;
      const per1 = mctx.measureText(str).width / 100 * 1.04, per2 = two ? Math.max(...two.map(x => mctx.measureText(x).width)) / 100 * 1.04 : 0;
      const F = [g.px + Sh.face.c[0] * g.sc, g.py + Sh.face.c[1] * g.sc], fr = Sh.face.rad * g.sc, B = pinBox();
      const lim = { x0: 4, y0: 3, x1: g.w - 4, y1: g.rowTop - Math.max(0, g.btn - g.rowH) - 6 };
      const gp = clamp(g.sc * 8, 5, 22);
      const cands = [
        { x0: B.x1 + gp, x1: lim.x1, y0: lim.y0, y1: lim.y1, at: 'side' },
        { x0: lim.x0, x1: B.x0 - gp, y0: lim.y0, y1: lim.y1, at: 'side' },
        { x0: lim.x0, x1: lim.x1, y0: lim.y0, y1: B.y0 - gp * .4, at: 'above' }
      ];
      (Sh.inner || []).forEach(b => cands.push({ x0: Math.max(lim.x0, g.px + b[0] * g.sc), y0: Math.max(lim.y0, g.py + b[1] * g.sc), x1: Math.min(lim.x1, g.px + b[2] * g.sc), y1: Math.min(lim.y1, g.py + b[3] * g.sc), at: 'in' }));
      const cap = clamp(g.sc * 26, 12, 60);
      let best = null;
      for (const c of cands) {
        const aw = c.x1 - c.x0, ah = c.y1 - c.y0;
        if (aw < 24 || ah < 14) continue;
        [[1, per1], [2, per2]].forEach(([lines, per]) => {
          if (!per) return;
          const fs = Math.min(cap, aw / (per + .9), ah / (lines * 1.08 + .62));
          const score = fs * (lines === 2 ? .9 : 1) * (c.at === 'in' ? .96 : 1);
          if (!best || score > best.score) best = { c, lines, per, fs, score };
        });
      }
      if (!best || best.fs < 9.5) return;
      const { c, lines, per } = best, fs = Math.floor(best.fs * 10) / 10;
      const bw = (per + .9) * fs, bh = (lines * 1.08 + .62) * fs;
      let x, y;
      if (c.at === 'side') { x = c.x0 > F[0] ? c.x0 : c.x1 - bw; y = clamp(F[1] - bh * 1.1, c.y0, c.y1 - bh); }
      else if (c.at === 'above') { x = clamp(F[0] - bw / 2, c.x0, c.x1 - bw); y = c.y1 - bh; }
      else { x = c.x0 + (c.x1 - c.x0 - bw) / 2; y = c.y0 + (c.y1 - c.y0 - bh) / 2; }
      const r = Math.min(bh / 2 - 1, fs * .55), hw = Math.min(fs * .3, (bh - 2 * r) / 2 + fs * .05);
      let T = null;
      const inside = F[0] > x && F[0] < x + bw && F[1] > y && F[1] < y + bh;
      if (!inside) {
        let edge, b, base;
        if (F[0] > x + bw) { edge = 'R'; b = clamp(F[1], y + r + hw, y + bh - r - hw); base = [x + bw, b]; }
        else if (F[0] < x) { edge = 'L'; b = clamp(F[1], y + r + hw, y + bh - r - hw); base = [x, b]; }
        else if (F[1] > y + bh) { edge = 'B'; b = clamp(F[0], x + r + hw, x + bw - r - hw); base = [b, y + bh]; }
        else { edge = 'T'; b = clamp(F[0], x + r + hw, x + bw - r - hw); base = [b, y]; }
        const dx = F[0] - base[0], dy = F[1] - base[1], dist = Math.hypot(dx, dy) || 1, len = Math.max(fs * .3, Math.min(fs * 1.1, dist - fr));
        T = { edge, b, hw, tip: [base[0] + dx / dist * len, base[1] + dy / dist * len] };
      }
      E.bub.innerHTML = `<path d="${bubblePath(x, y, bw, bh, r, T)}" fill="var(--bub)" stroke="${INK}" stroke-width="${n1(clamp(fs * .1, 1.5, 5))}" stroke-linejoin="round"/>`;
      Object.assign(say.style, { left: n1(x) + 'px', top: n1(y) + 'px', width: n1(bw) + 'px', height: n1(bh) + 'px' });
      say.textContent = lines === 2 ? two.join('\n') : str;
      say.hidden = false;
      C.fit(say, fs, 9);
    }

    // ---- The comic word at the whack ----
    function showPow(str, where, anim) {
      const g = G, Sh = SH();
      let x, y, fs, tilt = where === 'R' ? 8 : -8;
      if (where === 'C') { x = g.cx; y = g.cy; fs = clamp(g.sc * 64, 22, 170); tilt = -4; }
      else { const hp = Sh.hit[where]; x = g.px + hp[0] * g.sc; y = g.py + hp[1] * g.sc + g.sc * (where === 'R' ? 14 : -10); fs = clamp(g.sc * 32, 14, 92); }
      pow.getAnimations().forEach(a => a.cancel());
      clearTimeout(powT);
      pow.textContent = str; pow.hidden = false; pow.style.fontSize = fs + 'px'; pow.style.transform = '';
      let w = pow.offsetWidth;
      if (w > g.w - 8) { fs *= (g.w - 8) / w; pow.style.fontSize = fs + 'px'; w = pow.offsetWidth; }
      const hh = pow.offsetHeight;
      // Out to the side of the whack, clear of the face.
      if (where !== 'C') x += (where === 'L' ? -1 : 1) * (w / 2 + g.sc * 6);
      pow.style.left = n1(clamp(x - w / 2, 4, g.w - w - 4)) + 'px';
      pow.style.top = n1(clamp(y - hh / 2, 4, Math.max(4, g.rowTop - hh - 2))) + 'px';
      pow.style.transform = `rotate(${tilt}deg)`;
      if (!anim) { powT = setTimeout(() => { pow.hidden = true; }, 850); return; }
      pow.animate([
        { transform: `rotate(${tilt}deg) scale(.3)`, opacity: 0 },
        { transform: `rotate(${tilt}deg) scale(1.18)`, opacity: 1, offset: .25 },
        { transform: `rotate(${tilt}deg) scale(1)`, opacity: 1, offset: .7 },
        { transform: `rotate(${tilt}deg) scale(1.04)`, opacity: 0 }
      ], { duration: where === 'C' ? 1000 : 760, easing: 'ease-out', fill: 'forwards' }).finished.then(() => { pow.hidden = true; }).catch(() => {});
    }

    // ---- Motion: one loop for the swing and everything in flight ----
    function setHang() { if (E.hang) E.hang.setAttribute('transform', pend.th ? `rotate(${(pend.th * 180 / Math.PI).toFixed(2)} ${n1(G.ax)} 0)` : ''); }
    function kick() { if (!raf && !S.rm) { last = performance.now(); raf = requestAnimationFrame(tick); } }
    function tick(now) {
      const dt = Math.min(.04, (now - last) / 1000); last = now;
      pend.om += (-19 * pend.th - 1.15 * pend.om) * dt; pend.th += pend.om * dt;
      setHang();
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i];
        if (!p.el.isConnected) { P.splice(i, 1); continue; }
        p.t += dt * 1000;
        if (p.t < p.delay) continue;
        if (!p.on) { p.on = true; if (p.start) p.start(); }
        const k = (p.t - p.delay) / p.dur;
        if (k >= 1) { p.done(); P.splice(i, 1); continue; }
        p.step(k);
      }
      if (P.length || Math.abs(pend.th) > .0006 || Math.abs(pend.om) > .003) raf = requestAnimationFrame(tick);
      else { raf = 0; pend.th = 0; pend.om = 0; setHang(); }
    }
    function nudge(v) { if (S.rm || burstOn) return; pend.om += v; kick(); }

    // ---- The stick ----
    function stickSvg(L, th) {
      const cols = ['#ff4f9a', '#ffffff', '#4c7dff', '#ffffff', '#ffd23a', '#ffffff'];
      let s = `<clipPath id="stClip"><rect x="0" y="${n1(-th / 2)}" width="${n1(L)}" height="${n1(th)}" rx="${n1(th / 2)}"/></clipPath>`;
      s += `<rect x="0" y="${n1(-th / 2)}" width="${n1(L)}" height="${n1(th)}" rx="${n1(th / 2)}" fill="#fff"/><g clip-path="url(#stClip)">`;
      for (let x = L * .22, i = 0; x < L + th; x += th * .9, i++) s += `<polygon points="${n1(x)},${n1(-th / 2)} ${n1(x + th * .9)},${n1(-th / 2)} ${n1(x + th * .4)},${n1(th / 2)} ${n1(x - th * .5)},${n1(th / 2)}" fill="${cols[i % cols.length]}"/>`;
      s += `<rect x="0" y="${n1(-th / 2)}" width="${n1(L * .22)}" height="${n1(th)}" fill="#7a4b2a"/></g>`;
      s += `<rect x="0" y="${n1(-th / 2)}" width="${n1(L)}" height="${n1(th)}" rx="${n1(th / 2)}" fill="none" stroke="${INK}" stroke-width="${n1(th * .1)}"/>`;
      return s;
    }
    function swing(side, dur) {
      const g = G, hp = SH().hit[side], cx = g.px + hp[0] * g.sc, cy = g.py + hp[1] * g.sc;
      const th = clamp(g.sc * 12, 6, 34), P0 = side === 'L' ? [-th * 2, g.h + th * 2] : [g.w + th * 2, g.h + th * 2];
      const dx = cx - P0[0], dy = cy - P0[1], L = Math.hypot(dx, dy) - th * .3;
      let aHit = Math.atan2(dy, dx) * 180 / Math.PI;
      if (side === 'R' && aHit < 0) aHit += 360;
      const aRest = side === 'L' ? 14 : 166;
      if (stickTw) stickTw.cancel();
      E.stick.innerHTML = stickSvg(L, th);
      E.stick.style.display = '';
      const set = a => E.stick.setAttribute('transform', `translate(${n1(P0[0])} ${n1(P0[1])}) rotate(${n1(a)})`);
      set(aRest);
      return new Promise(res => {
        const tw = stickTw = C.tween(dur, k => set(aRest + (aHit - aRest) * k), k => k * k);
        tw.then(ok => {
          if (!ok) return res(false);
          res(true);
          const back = stickTw = C.tween(340, k => set(aHit + (aRest - aHit) * k), C.ease.out);
          back.then(ok2 => { if (ok2 && stickTw === back) { E.stick.style.display = 'none'; stickTw = null; } });
        });
      });
    }

    // ---- Sounds: a papery thwack, a giggle, a pop, and a fanfare ----
    const snd = {
      whack(k = 1) {
        C.snd.noise({ freq: 900, q: .9, dur: .09, vol: .11 * k });
        C.snd.tone({ f: 200, f2: 80, dur: .15, vol: .12 * k, type: 'triangle' });
        C.snd.noise({ type: 'highpass', freq: 3200, dur: .35, vol: .025, at: .06 });
      },
      giggle() { [0, .085, .17, .255].forEach((at, i) => C.snd.tone({ f: i % 2 ? 960 : 1180, f2: i % 2 ? 880 : 1060, type: 'triangle', dur: .07, vol: .045, at: at + .12 })); },
      ooh() { C.snd.tone({ f: 520, f2: 1040, dur: .55, vol: .035, at: .35 }); },
      back() { C.snd.tone({ f: 540, f2: 680, dur: .12, vol: .05 }); },
      boom() {
        C.snd.noise({ type: 'lowpass', freq: 2200, freq2: 260, q: .7, dur: .55, vol: .16 });
        C.snd.tone({ f: 150, f2: 45, dur: .45, vol: .15 });
        C.snd.noise({ type: 'highpass', freq: 4200, dur: .9, vol: .04, at: .05 });
        for (let i = 0; i < 10; i++) C.snd.bell(1500 + ((i * 397) % 1600), { at: .25 + i * .07, vol: .018, dur: .5 });
      },
      fanfare() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => C.snd.bell(f, { at: .1 + i * .12, vol: .06, dur: 1.2 })); C.snd.bell(1318.5, { at: .62, vol: .05, dur: 1.8 }); },
      drop() { C.snd.noise({ type: 'bandpass', freq: 500, freq2: 1500, q: .6, dur: .4, vol: .03 }); C.snd.tone({ f: 300, f2: 620, dur: .2, vol: .05, at: .55, type: 'triangle' }); }
    };

    // ---- A step ----
    function hit(n) {
      const side = n % 2 ? 'L' : 'R';
      if (S.rm) { contact(side, n, false); C.busy(300); return; }
      C.busy(1400);
      swing(side, 150).then(ok => { if (ok) contact(side, n, true); });
    }
    function contact(side, n, anim) {
      if (S.count < n || burstOn) return;
      syncFallen(anim);
      giggle(680);
      showPow(t('pinata.hit.' + HITS[(n - 1) % 4]), side, anim);
      nudge((side === 'L' ? -1 : 1) * (.9 + Math.min(.5, n * .03)));
      snd.whack(); snd.giggle();
      if (oneLeft()) snd.ooh();
    }
    async function burst() {
      const g0 = now(), side = S.goal % 2 ? 'L' : 'R';
      C.busy(4200);
      if (S.rm) { drawStatic(); snd.boom(); snd.fanfare(); return; }
      burstOn = false;
      const ok = await swing(side, 170);
      if (!ok || g0 !== now()) return;
      syncFallen(true);
      E.pinIn.classList.remove('shake');
      E.pinIn.classList.add('ready');
      setFace('excited');
      say.hidden = true; E.bub.innerHTML = '';
      snd.whack(1.4);
      nudge((side === 'L' ? -1 : 1) * 1.2);
      // It swells and shakes, then pops.
      E.pinIn.style.transformOrigin = '50% 50%';
      await E.pinIn.animate([
        { transform: 'scale(1)' }, { transform: 'scale(1.05) rotate(-3deg)', offset: .3 },
        { transform: 'scale(1.1) rotate(3deg)', offset: .6 }, { transform: 'scale(1.16) rotate(-2deg)' }
      ], { duration: 620, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
      if (g0 !== now()) return;
      burstOn = true;
      const g = G;
      snd.boom();
      // The flash
      const R = Math.max(g.w, g.h) * .5, fl = el('g', { class: 'fxg' });
      fl.innerHTML = `<path d="${starD(g.cx, g.cy, R, R * .42, 12)}" fill="#fff4b8"/><circle cx="${n1(g.cx)}" cy="${n1(g.cy)}" r="${n1(R * .36)}" fill="#fff"/>`;
      E.fx.appendChild(fl);
      fl.animate([{ transform: 'scale(.15)', opacity: 1 }, { transform: 'scale(1)', opacity: .9, offset: .35 }, { transform: 'scale(1.3)', opacity: 0 }], { duration: 520, easing: 'ease-out', fill: 'forwards' }).finished.then(() => fl.remove()).catch(() => {});
      showPow(t('pinata.burst'), 'C', true);
      // Cardboard pieces fly apart and fade.
      const th = pend.th; pend.th = 0; pend.om = 0; setHang();
      E.shards.setAttribute('transform', `rotate(${(th * 180 / Math.PI).toFixed(2)} ${n1(g.ax)} 0) translate(${n1(g.px)} ${n1(g.py)}) scale(${g.sc.toFixed(4)})`);
      const Sh = SH(), [cx, cy] = Sh.center, src = E.pinIn.cloneNode(true);
      src.classList.remove('shake'); src.getAnimations && src.removeAttribute('style');
      src.querySelectorAll('.face').forEach(f => f.remove());
      for (let k = 0; k < 7; k++) {
        const gk = el('g', { class: 'shard', 'clip-path': `url(#shard${k})` }), wrap = el('g', {});
        gk.appendChild(src.cloneNode(true)); wrap.appendChild(gk); E.shards.appendChild(wrap);
        const a = (k + .5) / 7 * Math.PI * 2, dist = 160 + (k * 53) % 90, spin = ((k % 2) ? 1 : -1) * (40 + (k * 37) % 60);
        P.push({ el: wrap, t: 0, delay: 0, dur: 720,
          step(q) { wrap.setAttribute('transform', `translate(${n1(Math.cos(a) * dist * q)} ${n1(Math.sin(a) * dist * q + 260 * q * q)}) rotate(${n1(spin * q)} ${cx} ${cy})`); wrap.setAttribute('opacity', (1 - q * q).toFixed(2)); },
          done() { wrap.remove(); } });
      }
      E.pin.style.display = 'none'; E.knot.style.display = 'none'; E.shadow.style.display = 'none';
      E.pinIn.getAnimations().forEach(a => a.cancel()); E.pinIn.style.transformOrigin = '';
      lootIn(true);
      syncRow();
      await sleep(560);
      if (g0 !== now()) return;
      drawBanner();
      banner.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1.06)', offset: .7 }, { transform: 'scaleY(.98)', offset: .86 }, { transform: 'scaleY(1)' }], { duration: 700, easing: 'ease-out' });
      snd.fanfare();
      C.showAgain(800);
    }

    return {
      round() { nth = C.round() % 1000; },
      layout,
      rewardBox: (w, h) => ({ x: w * .05, y: G.banner ? G.banner.y : h, w: w * .9, h: 0 }),
      render(o) {
        if (o.reason === 'again') {
          // Sweep the floor, then a new piñata drops in on its rope.
          const old = [E.loot, E.pile].map(x => x.cloneNode(true));
          build(); drawStatic();
          if (S.rm) return;
          C.busy(1000);
          old.forEach(x => { E.fx.appendChild(x); x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, fill: 'forwards' }).finished.then(() => x.remove()).catch(() => {}); });
          const dy0 = -(G.py + SH().box[3] * G.sc + 30);
          E.drop.setAttribute('transform', `translate(0 ${n1(dy0)})`);
          dropTw = C.tween(850, e => E.drop.setAttribute('transform', `translate(0 ${n1(dy0 * (1 - e))})`), C.ease.back);
          dropTw.then(ok => { if (ok) { E.drop.removeAttribute('transform'); dropTw = null; nudge(.5); } });
          snd.drop();
          return;
        }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { syncRow(); burst(); return; }
        if (o.dir < 0 && o.from === S.goal) { drawStatic(); snd.back(); C.busy(200); return; }
        if (o.dir > 0) { syncRow(); hit(o.to); return; }
        // Back one step: the stripe comes back.
        syncFallen(false);
        syncRow();
        const b = E.bands[S.count];
        if (b && !S.rm) { b.style.transformBox = 'fill-box'; b.style.transformOrigin = '50% 0'; b.animate([{ transform: 'scaleY(0)', opacity: 0 }, { transform: 'scaleY(1)', opacity: 1 }], { duration: 320, easing: 'ease-out' }); }
        nudge(.25);
        snd.back();
        C.busy(S.rm ? 50 : 400);
      },
      bump(dir) { if (dir > 0 && burstOn) { C.snd.bell(1568, { vol: .05, dur: .8 }); C.snd.bell(2093, { at: .1, vol: .04, dur: .8 }); if (!S.rm) hopLoot(); } },
      theme() { drawStatic(); },
      motion() { drawStatic(); },
      state() {
        return { fallen: E.bands ? E.bands.filter(b => b.style.display === 'none').length : 0, burst: burstOn, loot: E.loot ? E.loot.children.length : 0 };
      }
    };
  }
});
