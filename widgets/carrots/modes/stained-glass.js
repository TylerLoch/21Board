/*
 * Stained glass.
 * A round leaded window sits in a stone wall. Its lead lines hint at a picture, but the glass is still clear.
 * Each tap lights the next share of panes. Each pane rings the next note of a tune and drips its color onto the floor.
 * Every color has its own glass texture, so kids who can't tell red from green still see the panes apart.
 * At the goal the sun comes up behind it: a shimmer runs across the glass, light pours down onto the floor,
 * and the window says what it is, and then the reward. Again puts in a new window, lead first.
 */
Carrots.mode({
  key: 'stained-glass',
  css: `
    /* ---- Stained glass ---- */
    :root {
      --wall-1: #e7ddca; --wall-2: #d2c4a9; --mortar: rgba(110, 86, 52, .2); --stone: #cdbd9b; --stone-2: #bba985; --stone-line: rgba(90, 68, 38, .38);
      --floor-1: #c3b08f; --floor-2: #e4d8c1; --floor-line: rgba(105, 80, 45, .17); --base: #ae9b79;
      --lead: #2e2b32; --glass-back: #4a4d57; --count: #56432d; --say: #3a2914; --halo: #ffdc7a; --beam: #fffaee; --mote: #fffbe8;
    }
    :root[data-dark="1"] {
      --wall-1: #2b2f3c; --wall-2: #1a1d26; --mortar: rgba(0, 0, 0, .32); --stone: #3d4252; --stone-2: #323747; --stone-line: rgba(0, 0, 0, .5);
      --floor-1: #191c25; --floor-2: #272b37; --floor-line: rgba(255, 255, 255, .05); --base: #30354a;
      --lead: #0c0d11; --glass-back: #121419; --count: #d8cdb8; --say: #fff3da; --halo: #ffc457; --beam: #ffe6a8; --mote: #fff2c8;
    }
    #win { background: var(--wall-2); }
    #scene { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
    #row { position: absolute; left: 0; right: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
    #count {
      box-sizing: border-box; height: 100%; display: flex; align-items: center; justify-content: center; white-space: nowrap; overflow: hidden;
      font-weight: 800; color: var(--count); font-variant-numeric: tabular-nums; letter-spacing: -.01em;
      text-shadow: 0 0 .22em var(--floor-2), 0 0 .08em var(--floor-2);
    }
    #count[hidden] { display: none; }
    #count.say { color: var(--say); }
    #count.pop { animation: sayIn .6s cubic-bezier(.2, .9, .3, 1.25) both; }
    @keyframes sayIn { from { opacity: 0; transform: scale(.6); } to { opacity: 1; transform: none; } }
    body.rm #count.pop { animation: none; }
  
    .sh { fill: url(#sheen); }
    .ld { fill: none; stroke: var(--lead); stroke-width: var(--lw); stroke-linejoin: round; stroke-linecap: round; }
    .frame { fill: none; stroke: var(--lead); }
    #spotsWrap { mix-blend-mode: multiply; }
    [data-dark="1"] #spotsWrap, [data-dark="1"] #beams, #streaks { mix-blend-mode: screen; }
    #wash { mix-blend-mode: screen; }
    .fade { transition: opacity .8s ease; }
    body.rm .fade { transition: none; }
    .mote, .spark { display: none; }
    .pour .mote, .pour .spark { display: inline; }
    body:not(.rm) .pour .mote { animation: drift var(--d, 6s) ease-in-out var(--dl, 0s) infinite alternate; }
    @keyframes drift { from { transform: translate(0, 0); opacity: .15; } 50% { opacity: .95; } to { transform: translate(var(--dx), var(--dy)); opacity: .25; } }
    body:not(.rm) .pour .spark { animation: twinkle 2.4s ease-in-out var(--dl, 0s) infinite; }
    @keyframes twinkle { 0%, 100% { transform: scale(.25) rotate(0deg); opacity: .15; } 50% { transform: scale(1) rotate(45deg); opacity: 1; } }
    .mote, .spark, .flash, .drop { transform-box: fill-box; transform-origin: center; }
  `,
  html: `
    <svg id="scene" aria-hidden="true"></svg>
    <div id="row"><div id="count"></div></div>
  `,
  start(C) {
    'use strict';
    const { S, t, h, clamp, sleep } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('scene'), countEl = $('count'), row = $('row');
    const n1 = v => Math.round(v * 100) / 100;

    // ---- Glass. Every color has its own texture, so neighbors read apart without color. ----
    const GLASS = {
      ruby: { c: '#e0453d', tex: 'dots', on: 'w' },
      amber: { c: '#f08a22', tex: 'lines90', on: 'w' },
      gold: { c: '#ffcf38', tex: 'rings', on: 'd' },
      emerald: { c: '#35aa57', tex: 'lines45', on: 'w' },
      teal: { c: '#14a198', tex: 'zigzag', on: 'w' },
      sky: { c: '#6cc3ef', tex: 'waves', on: 'd' },
      sapphire: { c: '#335fd6', tex: 'grid', on: 'w' },
      violet: { c: '#8b52d3', tex: 'diamond', on: 'w' },
      rose: { c: '#f489b8', tex: 'dash', on: 'd' },
      umber: { c: '#995a2b', tex: 'lines135', on: 'w' },
      opal: { c: '#f7f1df', tex: 'none', on: 'd' },
      ink: { c: '#23212a', tex: 'none', on: 'w' }
    };
    const TXL = .9, TXU = .22;
    function texDefs(sz) {
      let out = '';
      const sw = n1(sz * .12), q = n1(sz / 2);
      for (const k in GLASS) {
        const g = GLASS[k];
        if (g.tex === 'none') continue;
        const col = g.on === 'w' ? 'rgba(255,255,255,.45)' : 'rgba(45,30,10,.24)';
        const ln = (d) => `<path d="${d}" stroke="${col}" stroke-width="${sw}" fill="none" stroke-linecap="round"/>`;
        let body = '', rot = 0, W = sz, H = sz;
        switch (g.tex) {
          case 'dots': body = `<circle cx="${n1(sz * .25)}" cy="${n1(sz * .25)}" r="${n1(sz * .14)}" fill="${col}"/><circle cx="${n1(sz * .75)}" cy="${n1(sz * .75)}" r="${n1(sz * .14)}" fill="${col}"/>`; break;
          case 'lines90': rot = 90; body = ln(`M0,${q} H${sz}`); break;
          case 'lines45': rot = 45; body = ln(`M0,${q} H${sz}`); break;
          case 'lines135': rot = 135; body = ln(`M0,${q} H${sz}`); break;
          case 'rings': body = `<circle cx="${q}" cy="${q}" r="${n1(sz * .24)}" stroke="${col}" stroke-width="${sw}" fill="none"/>`; break;
          case 'waves': H = n1(sz * .7); body = ln(`M0,${n1(H / 2)} Q${n1(sz / 4)},${n1(H / 2 - sz * .24)} ${q},${n1(H / 2)} T${sz},${n1(H / 2)}`); break;
          case 'zigzag': H = n1(sz * .8); body = ln(`M0,${n1(H * .7)} L${q},${n1(H * .25)} L${sz},${n1(H * .7)}`); break;
          case 'grid': body = ln(`M0,${q} H${sz} M${q},0 V${sz}`); break;
          case 'diamond': rot = 45; body = ln(`M0,${q} H${sz} M${q},0 V${sz}`); break;
          case 'dash': body = ln(`M${n1(sz * .1)},${n1(sz * .25)} H${n1(sz * .45)} M${n1(sz * .6)},${n1(sz * .75)} H${n1(sz * .95)}`); break;
        }
        out += `<pattern id="tx-${k}" patternUnits="userSpaceOnUse" width="${W}" height="${H}"${rot ? ` patternTransform="rotate(${rot})"` : ''}>${body}</pattern>`;
      }
      return out;
    }

    // ---- Shapes, in glass units: the round window is 97 across its radius, the middle picture 61. ----
    const P2 = (r, a) => [r * Math.cos(a * Math.PI / 180), r * Math.sin(a * Math.PI / 180)];
    const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
    const poly = pts => 'M' + pts.map(p => n1(p[0]) + ',' + n1(p[1])).join(' L') + ' Z';
    const mx = pts => pts.map(([x, y]) => [-x, y]);
    const circ = (cx, cy, r) => { const k = r * .5523; return `M${n1(cx - r)},${n1(cy)} C${n1(cx - r)},${n1(cy - k)} ${n1(cx - k)},${n1(cy - r)} ${n1(cx)},${n1(cy - r)} C${n1(cx + k)},${n1(cy - r)} ${n1(cx + r)},${n1(cy - k)} ${n1(cx + r)},${n1(cy)} C${n1(cx + r)},${n1(cy + k)} ${n1(cx + k)},${n1(cy + r)} ${n1(cx)},${n1(cy + r)} C${n1(cx - k)},${n1(cy + r)} ${n1(cx - r)},${n1(cy + k)} ${n1(cx - r)},${n1(cy)} Z`; };
    const star4 = (cx, cy, r) => poly([[cx, cy - r], [cx + r * .3, cy - r * .3], [cx + r, cy], [cx + r * .3, cy + r * .3], [cx, cy + r], [cx - r * .3, cy + r * .3], [cx - r, cy], [cx - r * .3, cy - r * .3]]);
    const wedge = (o, a0, a1, r = 170) => poly([o, add(o, P2(r, a0)), add(o, P2(r, (a0 + a1) / 2)), add(o, P2(r, a1))]);
    const PAIR = /(-?\d*\.?\d+),(-?\d*\.?\d+)/g;
    const mirrorD = d => d.replace(PAIR, (m, x, y) => `${n1(-x)},${y}`);
    const xfD = (d, s, dx, dy) => d.replace(PAIR, (m, x, y) => `${n1(x * s + dx)},${n1(y * s + dy)}`);
    const wave = y => `M-70,${y} Q-52,${y - 8} -35,${y} Q-17,${y + 8} 0,${y} Q17,${y - 8} 35,${y} Q52,${y + 8} 70,${y} L70,72 L-70,72 Z`;

    // The outer ring: twelve sectors behind twelve petals, like a rose window.
    function ring([pa, pb, sc]) {
      const out = [], pt = (r, a) => P2(r, a).map(n1).join(',');
      for (let i = 0; i < 12; i++) {
        const a0 = -105 + i * 30, a1 = a0 + 30;
        out.push([sc, `M${pt(63, a0)} A63,63 0 0 1 ${pt(63, a1)} L${pt(96.5, a1)} A96.5,96.5 0 0 0 ${pt(96.5, a0)} Z`]);
      }
      for (let i = 0; i < 12; i++) {
        const a = (-90 + i * 30) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
        const rot = ([u, v]) => n1(u * c - v * s) + ',' + n1(u * s + v * c);
        out.push([i % 2 ? pb : pa, `M${rot([68, -12])} L${rot([80, -11])} A11,11 0 0 1 ${rot([80, 11])} L${rot([68, 12])} Z`]);
      }
      return out;
    }

    // Pictures. Each pane: [glass, path, flags]. "s" is part of the picture (scaled by xf), "k" is a key pane, lit last.
    const PICS = {
      fox: { ring: ['ruby', 'gold', 'sapphire'], xf: [.92, 0, 3], make() {
        const o = [0, 36], rays = ['sky', 'sapphire', 'sky', 'gold', 'sky', 'sapphire', 'sky'];
        const out = rays.map((c, i) => [c, wedge(o, 180 + i * 180 / 7, 180 + (i + 1) * 180 / 7)]);
        out.push(['emerald', poly([[-70, 34], [0, 34], [0, 72], [-70, 72]])], ['emerald', poly([[70, 34], [0, 34], [0, 72], [70, 72]])]);
        const ear = [[-38, -22], [-29, -54], [-8, -33]], earIn = [[-31, -28], [-27, -46], [-16, -32]];
        const face = [[0, -35], [-40, -27], [-47, -3], [0, 1]], cheek = [[-47, -3], [0, 1], [0, 31]];
        const eye = 'M-28,-13 Q-19,-23 -10,-13 Q-19,-5 -28,-13 Z';
        out.push(['opal', poly([[-24, 18], [0, 34], [24, 18], [36, 72], [-36, 72]]), 's'],
          ['amber', poly(ear), 's'], ['amber', poly(mx(ear)), 's'], ['opal', poly(earIn), 's'], ['opal', poly(mx(earIn)), 's'],
          ['amber', poly(face), 's'], ['amber', poly(mx(face)), 's'], ['opal', poly(cheek), 's'], ['opal', poly(mx(cheek)), 's'],
          ['ink', eye, 'sk'], ['ink', mirrorD(eye), 'sk'], ['ink', poly([[-7, 22], [7, 22], [0, 31]]), 'sk']);
        return out;
      } },
      owl: { ring: ['sky', 'gold', 'violet'], xf: [.86, 0, 2], make() {
        const out = [
          ['sapphire', poly([[-70, -72], [0, -72], [0, -18], [-70, -18]])], ['violet', poly([[70, -72], [0, -72], [0, -18], [70, -18]])],
          ['violet', poly([[-70, -18], [0, -18], [0, 22], [-70, 22]])], ['sapphire', poly([[70, -18], [0, -18], [0, 22], [70, 22]])],
          ['sapphire', poly([[-70, 22], [0, 22], [0, 72], [-70, 72]])], ['violet', poly([[70, 22], [0, 22], [0, 72], [70, 72]])],
          ['gold', circ(-40, -28, 9)], ['gold', star4(42, -26, 6.5)], ['gold', star4(20, -48, 6)],
          ['emerald', poly([[-70, 38], [70, 33], [70, 43], [-70, 48]])]
        ];
        const tuft = [[-30, -26], [-36, -50], [-14, -34]], foot = [[-14, 40], [-4, 40], [-9, 48]];
        const wing = 'M-34,-6 C-46,10 -44,32 -24,42 C-30,24 -30,8 -34,-6 Z';
        out.push(['umber', poly(tuft), 's'], ['umber', poly(mx(tuft)), 's'],
          ['umber', 'M0,-40 C28,-40 36,-16 36,8 C36,32 22,44 0,44 C-22,44 -36,32 -36,8 C-36,-16 -28,-40 0,-40 Z', 's'],
          ['amber', wing, 's'], ['amber', mirrorD(wing), 's'], ['opal', circ(0, 21, 17), 's'],
          ['gold', circ(-14, -16, 13), 's'], ['gold', circ(14, -16, 13), 's'],
          ['ink', circ(-13, -15, 5.5), 'sk'], ['ink', circ(13, -15, 5.5), 'sk'],
          ['amber', poly([[-5, -5], [5, -5], [0, 7]]), 's'], ['gold', poly(foot), 's'], ['gold', poly(mx(foot)), 's']);
        return out;
      } },
      whale: { ring: ['gold', 'ruby', 'teal'], xf: [.86, -4, 4], make() {
        const sun = [-46, -46], out = [];
        for (let i = 0; i < 7; i++) out.push([i % 2 ? 'opal' : 'rose', wedge(sun, -25 + i * 20, -5 + i * 20, 200)]);
        out.push(['gold', circ(-46, -46, 17)], ['teal', wave(6)],
          ['sky', 'M-14,-18 L-14,-30 C-18,-38 -26,-40 -32,-37 C-26,-45 -17,-46 -12,-40 C-7,-46 2,-45 8,-37 C2,-40 -6,-38 -10,-30 L-10,-18 Z', 's'],
          ['sky', circ(-28, -48, 3.4), 's'], ['sky', circ(4, -48, 3.4), 's'],
          ['sapphire', 'M30,-8 C38,-14 42,-22 42,-30 L48,-30 C48,-20 44,-8 38,2 Z', 's'],
          ['sapphire', 'M45,-28 C36,-30 28,-38 27,-49 C38,-49 46,-40 47,-30 Z', 's'],
          ['sapphire', 'M45,-28 C52,-38 57,-42 63,-42 C62,-32 54,-28 47,-27 Z', 's'],
          ['sapphire', 'M-46,18 C-48,-12 -22,-30 2,-28 C22,-26 34,-14 38,2 C40,10 40,16 40,34 L-46,34 Z', 's'],
          ['opal', 'M-44,8 C-30,15 0,18 32,11 L34,34 L-44,34 Z', 's'],
          ['violet', 'M-8,4 C-2,-4 10,-4 14,4 C8,11 0,12 -8,4 Z', 's'],
          ['ink', circ(-30, -6, 4.6), 'sk'],
          ['sky', wave(24)], ['teal', wave(42)]);
        return out;
      } },
      butterfly: { ring: ['rose', 'emerald', 'gold'], xf: [.95, 0, -2], lines: ['M-2,-25 Q-8,-38 -16,-44', 'M2,-25 Q8,-38 16,-44'], make() {
        const o = [0, 4], out = [];
        for (let i = 0; i < 8; i++) out.push([i % 2 ? 'opal' : 'sky', wedge(o, -112.5 + i * 45, -67.5 + i * 45)]);
        out.push(['emerald', poly([[-70, 38], [0, 38], [0, 72], [-70, 72]])], ['emerald', poly([[70, 38], [0, 38], [0, 72], [70, 72]])],
          ['rose', circ(-27, 47, 6.5)], ['rose', circ(27, 47, 6.5)]);
        const uw = 'M-3,-6 C-18,-40 -52,-48 -50,-22 C-48,-6 -28,2 -3,0 Z', lw = 'M-3,2 C-26,4 -44,14 -38,30 C-32,42 -14,36 -3,12 Z';
        out.push(['violet', uw, 's'], ['violet', mirrorD(uw), 's'], ['amber', lw, 's'], ['amber', mirrorD(lw), 's'],
          ['gold', circ(-30, -22, 8), 's'], ['gold', circ(30, -22, 8), 's'], ['ruby', circ(-23, 20, 6), 's'], ['ruby', circ(23, 20, 6), 's'],
          ['umber', 'M-4,-14 C-4,-20 4,-20 4,-14 L4,30 C4,36 -4,36 -4,30 Z', 's'], ['ink', circ(0, -21, 5), 'sk']);
        return out;
      } }
    };
    const KEYS = Object.keys(PICS);
    // Each pane rings the next note of a tune everyone knows.
    const NOTE = { C: 523.25, D: 587.33, E: 659.25, F: 698.46, G: 783.99, A: 880 };
    const TUNE = 'CCGGAAGFFEEDDCGGFFEEDGGFFEEDCCGGAAGFFEEDDC'.split('');

    let G = {}, E = {}, panes = [], order = [], lines = [], pic = 'fox', picSeed = 1, payoff = false, light = 0, naming = false;
    const litFor = n => n >= S.goal ? panes.length : Math.round(panes.length * n / S.goal);
    const gpx = (x, y) => [G.cx + x * G.k, G.cy + y * G.k];
    const fpx = (x, y) => [G.fm.a * x + G.fm.c * y + G.fm.e, G.fm.d * y + G.fm.f];
    const unlit = p => C.dark() ? `hsl(222,13%,${n1(27 + p.v * 3.5)}%)` : `hsl(216,14%,${n1(80 + p.v * 4)}%)`;
    const spotOff = () => C.dark() ? '#000' : '#fff';

    function setPic(key) {
      pic = key;
      picSeed = C.seed() % 1e6;
      const P = PICS[key], [s, dx, dy] = P.xf, r = C.rng(picSeed);
      panes = ring(P.ring).map(([c, d]) => ({ c, d, zone: 'ring' }))
        .concat(P.make().map(([c, d, f = '']) => ({ c, d: f.includes('s') ? xfD(d, s, dx, dy) : d, zone: 'med', sub: f.includes('s'), key: f.includes('k') })));
      lines = (P.lines || []).map(d => xfD(d, s, dx, dy));
      panes.forEach(p => { p.v = r() * 2 - 1; p.on = false; });
      // The order panes light in: frame and sky first, the picture later, its eyes last.
      order = panes.map((p, i) => ({ i, v: r() + (p.sub ? .55 : 0) + (p.key ? 5 : 0) })).sort((a, b) => a.v - b.v).map(x => x.i);
    }

    // Where each pane shows: sample the glass once per picture, so drops start from the part you can see.
    // A picture's panes never change shape, so each picture is sampled only the first time it shows.
    const GEO = {};
    function measure() {
      if (!GEO[pic]) {
        const zones = { ring: [], med: [] };
        const acc = panes.map((p, i) => {
          zones[p.zone].push(i);
          const b = p.gl.getBBox();
          return { x0: b.x - .5, y0: b.y - .5, x1: b.x + b.width + .5, y1: b.y + b.height + .5, sx: 0, sy: 0, n: 0 };
        });
        const pt = new DOMPoint(0, 0), step = 2;
        for (let y = -95; y <= 95; y += step) for (let x = -95; x <= 95; x += step) {
          const r = Math.hypot(x, y), z = r < 58.5 ? 'med' : r > 66 && r < 94.5 ? 'ring' : null;
          if (!z) continue;
          pt.x = x; pt.y = y;
          const list = zones[z];
          for (let j = list.length - 1; j >= 0; j--) {
            const a = acc[list[j]];
            if (x < a.x0 || x > a.x1 || y < a.y0 || y > a.y1) continue;
            if (panes[list[j]].gl.isPointInFill(pt)) { a.sx += x; a.sy += y; a.n++; break; }
          }
        }
        GEO[pic] = acc.map(a => ({ area: a.n * step * step, cx: a.n ? a.sx / a.n : 0, cy: a.n ? a.sy / a.n : 0 }));
      }
      panes.forEach((p, i) => Object.assign(p, GEO[pic][i]));
    }

    function hull(pts) {
      pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
      for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
      for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
      up.pop(); lo.pop();
      return lo.concat(up);
    }
    const inHull = (hl, x, y) => hl.every((a, i) => { const b = hl[(i + 1) % hl.length]; return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) >= 0; });

    // ---- Drawing ----
    function build() {
      const g = G, k = g.k, R = g.R, W = g.w, H = g.h, fm = g.fm;
      const lw = Math.max(2.3, 2.1 / k), sz = clamp(13 / k, 4.5, 14);
      const bw = clamp(R * .42, 22, 120), bh = bw * .5;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      // Light from the window down to the floor.
      const pts = [];
      for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, x = Math.cos(a) * 97, y = Math.sin(a) * 97; pts.push(gpx(x, y), fpx(x, y)); }
      const hl = hull(pts), yEnd = fm.f + Math.abs(fm.d) * 97, len = Math.max(1, yEnd - g.cy);
      const o1 = clamp(R * .5 / len, 0, .9), o2 = clamp(R * 1.02 / len, o1 + .01, .97);
      const beamD = 'M' + hl.map(p => n1(p[0]) + ',' + n1(p[1])).join(' L') + ' Z';
      // Floor lines run toward a point far behind the wall.
      let fl = '';
      const vy = g.floorY - g.floorH * 1.6, t0 = (g.floorY - vy) / (H - vy);
      for (let i = -12; i <= 12; i++) { const xb = g.cx + i * W / 8; fl += `M${n1(g.cx + (xb - g.cx) * t0)},${n1(g.floorY)} L${n1(xb)},${H} `; }
      for (let j = 1; j < 6; j++) { const y = g.floorY + g.floorH * Math.pow(j / 6, 1.7); fl += `M0,${n1(y)} H${W} `; }
      // The stone ring around the glass, with a keystone on top.
      let joints = '';
      for (let i = 0; i < 24; i++) { if (i === 18) continue; const a = i * 15 + 7.5, p0 = P2(97, a), p1 = P2(110, a); joints += `M${n1(p0[0])},${n1(p0[1])} L${n1(p1[0])},${n1(p1[1])} `; }
      const key = poly([P2(96, -98), P2(115, -100), P2(115, -80), P2(96, -82)]);
      let pane = '', spots = '', medSpots = '', streaks = '';
      panes.forEach((p, i) => {
        const tx = GLASS[p.c].tex === 'none' ? 'none' : `url(#tx-${p.c})`;
        const el = `<g class="pane" data-i="${i}"><path class="gl" d="${p.d}"/><path class="tx" d="${p.d}" fill="${tx}"/><path class="sh" d="${p.d}"/>${p.key ? '<circle class="gli" fill="#fff"/>' : ''}<path class="ld" d="${p.d}" pathLength="1"/></g>`;
        if (p.zone === 'ring') pane += el;
        if (p.zone === 'ring') spots += `<path class="sp" d="${p.d}"/>`; else medSpots += `<path class="sp" d="${p.d}"/>`;
      });
      let med = '';
      panes.forEach((p, i) => { if (p.zone === 'med') med += `<g class="pane" data-i="${i}"><path class="gl" d="${p.d}"/><path class="tx" d="${p.d}" fill="${GLASS[p.c].tex === 'none' ? 'none' : `url(#tx-${p.c})`}"/><path class="sh" d="${p.d}"/>${p.key ? '<circle class="gli" fill="#fff"/>' : ''}<path class="ld" d="${p.d}" pathLength="1"/></g>`; });
      med += lines.map(d => `<path class="ld" d="${d}" pathLength="1"/>`).join('');
      svg.innerHTML = `<defs>
          <linearGradient id="wallG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--wall-2)"/><stop offset=".6" style="stop-color:var(--wall-1)"/><stop offset="1" style="stop-color:var(--wall-2)"/></linearGradient>
          <pattern id="blocks" patternUnits="userSpaceOnUse" width="${n1(bw)}" height="${n1(bh * 2)}" x="${n1(g.cx - bw / 4)}" y="${n1(g.cy)}"><path d="M0,0 H${n1(bw)} M0,${n1(bh)} H${n1(bw)} M0,0 V${n1(bh)} M${n1(bw / 2)},${n1(bh)} V${n1(bh * 2)}" stroke="var(--mortar)" stroke-width="${n1(Math.max(1, bw * .045))}" fill="none"/></pattern>
          <linearGradient id="floorG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--floor-1)"/><stop offset="1" style="stop-color:var(--floor-2)"/></linearGradient>
          <radialGradient id="haloG"><stop offset="0" style="stop-color:var(--halo)" stop-opacity=".95"/><stop offset=".42" style="stop-color:var(--halo)" stop-opacity=".38"/><stop offset="1" style="stop-color:var(--halo)" stop-opacity="0"/></radialGradient>
          <radialGradient id="sheen" cx=".32" cy=".28" r=".85"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".55" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
          <radialGradient id="washG" cx=".36" cy=".32" r=".72"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".6" stop-color="#fff6d6" stop-opacity=".22"/><stop offset="1" stop-color="#fff6d6" stop-opacity="0"/></radialGradient>
          <linearGradient id="beamG" gradientUnits="userSpaceOnUse" x1="0" y1="${n1(g.cy)}" x2="0" y2="${n1(yEnd)}"><stop offset="0" style="stop-color:var(--beam)" stop-opacity="0"/><stop offset="${n1(o1)}" style="stop-color:var(--beam)" stop-opacity="0"/><stop offset="${n1(o2)}" style="stop-color:var(--beam)" stop-opacity=".6"/><stop offset="1" style="stop-color:var(--beam)" stop-opacity=".14"/></linearGradient>
          <linearGradient id="streakG" gradientUnits="userSpaceOnUse" x1="0" y1="${n1(g.cy + R * .55)}" x2="0" y2="${n1(yEnd)}"><stop offset="0" stop-color="#000"/><stop offset="${n1(clamp(R * .5 / len, .05, .9))}" stop-color="#fff"/><stop offset="1" stop-color="#222"/></linearGradient>
          <mask id="streakMask" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#streakG)"/></mask>
          <clipPath id="medClip"><circle r="61"/></clipPath>
          <filter id="soft" x="-10%" y="-25%" width="120%" height="150%"><feGaussianBlur stdDeviation="${n1(clamp(R * .012, .6, 4))}"/></filter>
          ${texDefs(sz)}
        </defs>
        <rect width="${W}" height="${n1(g.floorY)}" fill="url(#wallG)"/><rect width="${W}" height="${n1(g.floorY)}" fill="url(#blocks)"/>
        <circle id="halo" class="fade" cx="${n1(g.cx)}" cy="${n1(g.cy)}" r="${n1(R * 2.2)}" fill="url(#haloG)" style="opacity:0"/>
        <rect y="${n1(g.floorY)}" width="${W}" height="${n1(g.floorH)}" fill="url(#floorG)"/>
        <path d="${fl}" stroke="var(--floor-line)" stroke-width="${n1(Math.max(1, R * .01))}" fill="none"/>
        <rect y="${n1(g.floorY - Math.max(2, g.floorH * .05))}" width="${W}" height="${n1(Math.max(2, g.floorH * .05))}" fill="var(--base)"/>
        <g id="spotsWrap" class="fade" filter="url(#soft)" style="opacity:.8"><g transform="matrix(${n1(fm.a * 1e3) / 1e3} 0 ${n1(fm.c * 1e3) / 1e3} ${n1(fm.d * 1e3) / 1e3} ${n1(fm.e)} ${n1(fm.f)})">${spots}<g clip-path="url(#medClip)">${medSpots}</g></g></g>
        <g id="winG" transform="translate(${n1(g.cx)} ${n1(g.cy)}) scale(${n1(k * 1e4) / 1e4})" style="--lw:${n1(lw)}">
          <path d="M110,0 A110,110 0 1 1 -110,0 A110,110 0 1 1 110,0 Z M97,0 A97,97 0 1 0 -97,0 A97,97 0 1 0 97,0 Z" fill="var(--stone)" fill-rule="evenodd"/>
          <path d="${joints}" stroke="var(--stone-line)" stroke-width="${n1(Math.max(1.2, 1 / k))}" fill="none"/>
          <path d="${key}" fill="var(--stone-2)" stroke="var(--stone-line)" stroke-width="${n1(Math.max(1.2, 1 / k))}" stroke-linejoin="round"/>
          <circle r="110" fill="none" stroke="var(--stone-line)" stroke-width="${n1(Math.max(1.2, 1 / k))}"/>
          <circle r="97.5" fill="var(--glass-back)"/>
          <g id="glass">${pane}<g clip-path="url(#medClip)">${med}</g>
            <circle class="frame" r="62" stroke-width="${n1(lw * 2)}" pathLength="1"/><circle class="frame" r="97" stroke-width="${n1(lw * 2.4)}" pathLength="1"/></g>
          <circle id="wash" class="fade" r="97" fill="url(#washG)" style="opacity:0"/>
          <g id="sparks"></g>
        </g>
        <g id="beams" class="fade" style="opacity:0"><path d="${beamD}" fill="url(#beamG)"/></g>
        <g id="streaks" class="fade" mask="url(#streakMask)" style="opacity:0"></g>
        <g id="motes"></g>
        <g id="fx"></g>`;
      E = {};
      ['halo', 'spotsWrap', 'winG', 'glass', 'wash', 'sparks', 'beams', 'streaks', 'motes', 'fx'].forEach(id => E[id] = svg.querySelector('#' + id));
      const sps = svg.querySelectorAll('.sp');
      svg.querySelectorAll('#glass .pane').forEach(gr => {
        const p = panes[+gr.dataset.i];
        p.g = gr; p.gl = gr.querySelector('.gl'); p.tx = gr.querySelector('.tx'); p.sh = gr.querySelector('.sh'); p.gli = gr.querySelector('.gli');
      });
      panes.forEach((p, i) => { p.sp = sps[i]; });
      measure();
      // Eyes get a shine. Colored light runs from each pane to its spot on the floor.
      panes.forEach(p => {
        if (p.gli) { const r = Math.sqrt(p.area) * .16; p.gli.setAttribute('cx', n1(p.cx + r * 1.1)); p.gli.setAttribute('cy', n1(p.cy - r * 1.1)); p.gli.setAttribute('r', n1(Math.max(1, r))); }
        const [x0, y0] = gpx(p.cx, p.cy), [x1, y1] = fpx(p.cx, p.cy);
        streaks += `<line x1="${n1(x0)}" y1="${n1(y0)}" x2="${n1(x1)}" y2="${n1(y1)}" stroke="${GLASS[p.c].c}" stroke-width="${n1(clamp(Math.sqrt(p.area) * k * .36, 1.5, 22))}" stroke-linecap="round" opacity="${C.dark() ? .22 : .5}"/>`;
      });
      E.streaks.innerHTML = streaks;
      // Dust in the light.
      let motes = '';
      const mr = C.rng(picSeed + 3), bx = hl.map(p => p[0]), y0 = g.cy + R * .75, y1 = Math.min(H - 2, yEnd);
      for (let i = 0, tries = 0; i < 18 && tries < 400; tries++) {
        const x = Math.min(...bx) + mr() * (Math.max(...bx) - Math.min(...bx)), y = y0 + mr() * Math.max(1, y1 - y0);
        if (!inHull(hl, x, y) && !inHull(hl.slice().reverse(), x, y)) continue;
        const r = clamp(R * (.008 + mr() * .01), 1, 4);
        motes += `<circle class="mote" cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="var(--mote)" style="--dx:${n1((mr() - .5) * R * .16)}px;--dy:${n1(-mr() * R * .12)}px;--d:${n1(3.5 + mr() * 4)}s;--dl:${n1(-mr() * 6)}s"/>`;
        i++;
      }
      E.motes.innerHTML = motes;
    }
    function placeSparks() {
      const r = C.rng(picSeed + 9), lit = panes.filter(p => p.area > 60);
      let out = '';
      for (let i = 0; i < 7 && lit.length; i++) {
        const p = lit[Math.floor(r() * lit.length)], s = 6 + r() * 4;
        out += `<path class="spark" d="${star4(p.cx, p.cy, s)}" fill="#fff" style="--dl:${n1(-r() * 2.4)}s"/>`;
      }
      E.sparks.innerHTML = out;
    }

    // ---- State on screen ----
    function setLit(p, on) {
      p.on = on;
      const col = GLASS[p.c].c;
      p.gl.style.fill = on ? col : unlit(p);
      p.tx.style.opacity = on ? TXL : TXU;
      p.sh.style.opacity = on ? .55 : .32;
      p.sp.style.fill = on ? col : spotOff();
      if (p.gli) p.gli.style.opacity = on ? '1' : '0';
    }
    function cancel(p) { [p.gl, p.tx, p.sp, p.gli].forEach(e => e && e.getAnimations().forEach(a => a.cancel())); }
    function setLight(pr) {
      light = pr;
      if (!payoff) { E.halo.style.opacity = n1(pr * .3); E.beams.style.opacity = n1(pr * .42); }
    }
    function setPayoff(on) {
      payoff = on;
      svg.classList.toggle('pour', on);
      if (on) placeSparks();
      E.halo.style.opacity = on ? '.9' : n1(light * .3);
      E.wash.style.opacity = on ? (C.dark() ? '.55' : '.42') : '0';
      E.beams.style.opacity = on ? '1' : n1(light * .42);
      E.streaks.style.opacity = on ? '1' : '0';
      E.spotsWrap.style.opacity = on ? '1' : '.8';
    }
    function drawStatic() {
      const lit = new Set(order.slice(0, litFor(S.count)));
      panes.forEach((p, i) => { cancel(p); setLit(p, lit.has(i)); });
      E.fx.innerHTML = '';
      setLight(lit.size / panes.length);
      setPayoff(S.count === S.goal && S.goal > 0);
      syncRow();
    }
    function syncRow() {
      const say = payoff && S.count === S.goal, left = G.btn + 6 + G.gap, right = say ? Math.max(G.btn, C.againWidth()) + 8 + G.gap : left;
      countEl.classList.toggle('say', say);
      countEl.textContent = !say ? t('of', { n: S.count, goal: S.goal }) : naming ? t('stainedGlass.say.' + pic) : C.reward();
      countEl.hidden = false;
      // In the middle, or in a small window, in all the room between the two buttons.
      let fs = 0;
      for (const [a, b] of [[Math.max(left, right), Math.max(left, right)], [left, right]]) {
        const room = G.w - a - b;
        if (room < 40) continue;
        row.style.left = a + 'px'; row.style.right = b + 'px'; countEl.style.width = n1(room) + 'px';
        fs = C.fit(countEl, Math.min(G.rowH * .78, 80), 9);
        if (fs >= 16) break;
      }
      // Too long for the row: the shell's banner has the reward, and the row keeps what the window is.
      const small = say && !naming && fs < 11;
      if (small) { naming = true; syncRow(); naming = false; }
      else countEl.hidden = fs < (say ? 11 : 9);
      C.banner(small);
    }
    function popSay() { if (!countEl.hidden && countEl.classList.contains('say') && !S.rm) { countEl.classList.remove('pop'); void countEl.offsetWidth; countEl.classList.add('pop'); } }

    // ---- Motion ----
    function flash(p, delay) {
      const [x, y] = gpx(p.cx, p.cy), r = clamp(G.k * 9, 5, 28);
      const st = C.s('path', { class: 'flash', d: star4(x, y, r), fill: '#fff' });
      E.fx.appendChild(st);
      st.animate([{ transform: 'scale(0) rotate(0deg)', opacity: 0 }, { transform: 'scale(1.15) rotate(45deg)', opacity: 1, offset: .4 }, { transform: 'scale(0) rotate(90deg)', opacity: 0 }],
        { duration: 620, delay, easing: 'ease-out', fill: 'backwards' }).onfinish = () => st.remove();
    }
    function drop(p, delay) {
      const [x0, y0] = gpx(p.cx, p.cy), [x1, y1] = fpx(p.cx, p.cy), r = clamp(G.k * 4.2, 2.5, 13);
      const d = C.s('circle', { class: 'drop', cx: n1(x0), cy: n1(y0), r: n1(r), fill: GLASS[p.c].c, stroke: 'rgba(255,255,255,.8)', 'stroke-width': n1(r * .35) });
      E.fx.appendChild(d);
      const dx = n1(x1 - x0), dy = n1(y1 - y0);
      d.animate([{ transform: 'translate(0px, 0px) scale(.4)', opacity: 0 }, { transform: 'translate(0px, 0px) scale(1)', opacity: 1, offset: .12 },
        { transform: `translate(${dx}px, ${dy}px) scale(.9, .7)`, opacity: .95, offset: .9 }, { transform: `translate(${dx}px, ${dy}px) scale(1.8, .4)`, opacity: 0 }],
        { duration: 760, delay, easing: 'cubic-bezier(.45,0,.85,.55)', fill: 'backwards' }).onfinish = () => d.remove();
    }
    function lightUp(list, from) {
      const n = list.length, st = n > 1 ? Math.min(110, 700 / n) : 0;
      list.forEach((pi, j) => {
        const p = panes[pi], col = GLASS[p.c].c, delay = j * st;
        cancel(p);
        setLit(p, true);
        ting(from + j, delay / 1000);
        if (S.rm) return;
        p.gl.animate([{ fill: unlit(p) }, { fill: '#fffbea', offset: .3 }, { fill: col }], { duration: 560, delay, easing: 'ease-out', fill: 'backwards' });
        p.tx.animate([{ opacity: TXU }, { opacity: TXL }], { duration: 560, delay, fill: 'backwards' });
        p.sp.animate([{ fill: spotOff() }, { fill: spotOff(), offset: .85 }, { fill: col }], { duration: 900, delay, fill: 'backwards' });
        if (p.gli) p.gli.animate([{ opacity: 0 }, { opacity: 0, offset: .6 }, { opacity: 1 }], { duration: 700, delay, fill: 'backwards' });
        flash(p, delay);
        drop(p, delay + 110);
      });
      return n * st;
    }
    function unLight(list) {
      list.forEach(pi => {
        const p = panes[pi], col = GLASS[p.c].c;
        cancel(p);
        setLit(p, false);
        if (!S.rm) p.gl.animate([{ fill: col }, { fill: unlit(p) }], { duration: 320, easing: 'ease-in' });
      });
    }
    // A sweep of light across the glass, top left to bottom right.
    function shimmer() {
      if (S.rm) return;
      panes.forEach(p => {
        if (!p.on) return;
        const col = GLASS[p.c].c, delay = (p.cx + p.cy + 200) / 400 * 900;
        p.gl.animate([{ fill: col }, { fill: '#fffdf2', offset: .35 }, { fill: col }], { duration: 560, delay, easing: 'ease-in-out' });
      });
    }
    async function finale(n) {
      const g = C.gen();
      C.busy(5200);
      if (S.rm) { setPayoff(true); syncRow(); chord(); C.showAgain(0); return; }
      await sleep(n + 650);
      if (g !== C.gen()) return;
      shimmer(); sweep();
      await sleep(520);
      if (g !== C.gen()) return;
      setPayoff(true); chord();
      await sleep(800);
      if (g !== C.gen()) return;
      // First what it is. Then the reward.
      naming = true; syncRow(); popSay();
      await sleep(1600);
      if (g !== C.gen()) return;
      naming = false; syncRow(); popSay();
      C.showAgain(350);
    }
    function leadIn() {
      C.busy(1500);
      svg.querySelectorAll('#glass .ld, #glass .frame').forEach((el, i) => {
        el.style.strokeDasharray = '1 1';
        const a = el.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 700, delay: (i % 9) * 45 + (el.classList.contains('frame') ? 0 : 250), easing: 'ease-out', fill: 'backwards' });
        a.onfinish = a.oncancel = () => { el.style.strokeDasharray = ''; };
      });
      // Then the clear glass goes in behind the lead.
      const fadeIn = (sel, prop, to) => svg.querySelectorAll(sel).forEach(el => el.animate([{ [prop]: 0 }, { [prop]: 0, offset: .5 }, { [prop]: to }], { duration: 1200, easing: 'ease-out' }));
      fadeIn('#glass .gl', 'fillOpacity', 1);
      fadeIn('#glass .tx', 'opacity', TXU);
      fadeIn('#glass .sh', 'opacity', .32);
    }

    // ---- Sounds: glass bells and a soft chord ----
    function ting(i, at) {
      const f = NOTE[TUNE[i % TUNE.length]];
      C.snd.bell(f, { at, vol: .045, dur: 1.2 });
      C.snd.tone({ f: f * 4.02, at, dur: .08, vol: .012, type: 'triangle' });
    }
    function sweep() { [1046.5, 1318.5, 1568, 2093, 2637].forEach((f, i) => C.snd.bell(f, { at: i * .11, vol: .04, dur: 1.4 })); }
    function chord() { [523.25, 659.25, 783.99, 1046.5].forEach(f => C.snd.tone({ f, dur: 2.4, vol: .03, attack: .35 })); }
    const sndBack = () => C.snd.tone({ f: 392, f2: 300, type: 'triangle', dur: .14, vol: .04 });
    function sndNew() { C.snd.noise({ freq: 3000, freq2: 900, q: 1.4, dur: .5, vol: .025 }); C.snd.bell(784, { at: .4, vol: .03, dur: 1 }); }

    // ---- Layout ----
    function layout(w, hh) {
      const cs = getComputedStyle(win);
      G.btn = parseFloat(cs.getPropertyValue('--btn')) || 40;
      G.gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      G.w = w; G.h = hh;
      G.rowH = Math.round(clamp(hh * .12, 18, 86));
      const pad = clamp(hh * .02, 3, 14);
      let floorY = hh - Math.round(clamp(hh * .2, G.rowH + 6, 300));
      const R = Math.max(20, Math.min(w * .46 / 1.1, (floorY - pad * 2) / 2.3)), need = 2.3 * R + pad * 2;
      floorY = Math.round(Math.min(floorY, need + Math.max(0, floorY - need) * .45));
      G.R = R; G.k = R / 100; G.cx = w / 2; G.cy = pad + (floorY - pad * 2) / 2; G.floorY = floorY; G.floorH = hh - floorY;
      const rx = Math.min(R * 1.3, w * .46), ry = Math.max(5, G.floorH * .34);
      G.fm = { a: rx / 100, c: rx / 100 * .2, d: -ry / 100, e: G.cx + R * .08, f: floorY + G.floorH * .42 };
      row.style.top = (hh - G.rowH) + 'px'; row.style.height = G.rowH + 'px';
      win.style.setProperty('--btn-bottom', Math.max(4, (G.rowH - G.btn) / 2) + 'px');
      build();
      drawStatic();
    }

    return {
      round() { setPic(C.pick('pic', KEYS)); },
      layout,
      render(o) {
        countEl.classList.remove('pop'); naming = false;
        if (o.reason === 'again') {
          build(); drawStatic();
          if (!S.rm) leadIn();
          sndNew();
          return;
        }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        const a = litFor(o.from), b = litFor(o.to);
        if (o.dir > 0) {
          const span = lightUp(order.slice(a, b), a);
          setLight(b / panes.length);
          syncRow();
          if (o.to === S.goal) finale(span);
          else C.busy(S.rm ? 50 : span + 700);
        } else {
          if (o.from === S.goal) setPayoff(false);
          unLight(order.slice(b, a));
          setLight(b / panes.length);
          syncRow();
          sndBack();
          C.busy(S.rm ? 50 : 360);
        }
      },
      bump(dir) { if (dir > 0 && payoff) { shimmer(); sweep(); C.busy(S.rm ? 50 : 1500); } },
      theme() { build(); drawStatic(); },
      motion() { drawStatic(); },
      state() {
        return { pic, P: panes.length, lit: panes.filter(p => p.on).length, payoff,
          minArea: Math.min(...panes.map(p => p.area || 0)), say: countEl.hidden ? '' : countEl.textContent,
          cx: G.cx, cy: G.cy, R: G.R };
      }
    };
  }
});
