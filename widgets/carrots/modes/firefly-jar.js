/*
 * Firefly jar.
 * A summer meadow late in the day, and a glass jar with air holes in its lid. Each tap, a firefly rises out of the
 * grass, does a loop, and squeezes in through the lid. The jar glows a little brighter, and the sun sinks a little
 * lower, so the class can read how close they are from across the room.
 * One step before the goal, the last firefly sits on the lid, knocks, and asks to come in.
 * The goal: it drops in, night falls, and the fireflies blink together, flash, flash, flash. The lid pops off.
 * They fly out, the whole meadow joins them, and they spell the class's words across the sky in lights.
 * Light mode starts in the afternoon and dims each step. The goal is always at night, so the glow always shows.
 * Every firefly has a dark body and a bright lantern, so it reads on a light sky too.
 */
Carrots.mode({
  key: 'firefly-jar',
  canvas: true,
  css: `
    /* ---- Firefly jar ---- */
    #win { background: var(--sky-0, #78c3ef); }
    #bgSvg, #fgSvg, #fx { position: absolute; left: 0; top: 0; width: 100%; height: 100%; pointer-events: none; }
    #bgSvg, #fgSvg { overflow: hidden; }
    #lidBand, #lidDisc { transform-box: fill-box; transform-origin: 50% 50%; }
    #row { position: absolute; left: 0; right: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
    #count {
      box-sizing: border-box; height: 100%; display: flex; align-items: center; justify-content: center; white-space: nowrap; overflow: hidden;
      font-weight: 800; color: #fff7d6; font-variant-numeric: tabular-nums; letter-spacing: -.01em; text-shadow: 0 1px 3px rgba(0, 0, 0, .35);
    }
    #count[hidden], #bubble[hidden], #done[hidden], #sky[hidden] { display: none; }
    #sky { position: absolute; pointer-events: none; }
    #done {
      position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center; text-align: center; pointer-events: none;
      color: #fff7c8; font-weight: 850; line-height: 1.05; overflow: hidden; overflow-wrap: normal;
      text-shadow: 0 0 .22em rgba(255, 238, 120, .95), 0 0 .6em rgba(200, 255, 90, .6);
    }
    #done.pop { animation: doneIn .8s ease-out both; }
    @keyframes doneIn { from { opacity: 0; } to { opacity: 1; } }
    #bubble { position: absolute; pointer-events: none; white-space: nowrap; font-weight: 800; line-height: 1.1; padding-bottom: .44em; --bub: #fffaf0; --bub-fg: #2a2140; }
    #bubble span { display: block; white-space: pre; text-align: center; padding: .3em .6em .34em; border-radius: .85em; background: var(--bub); color: var(--bub-fg); box-shadow: 0 2px 8px rgba(0, 0, 0, .28); }
    #bubble::after { content: ""; position: absolute; bottom: 0; width: 0; height: 0; border-left: .38em solid transparent; border-right: .38em solid transparent; border-top: .46em solid var(--bub); }
    #bubble.r::after { left: .7em; }
    #bubble.l::after { right: .7em; }
    #bubble.r { transform-origin: 0 100%; }
    #bubble.l { transform-origin: 100% 100%; }
    [data-dark="1"] #bubble { --bub: #f4ecd6; --bub-fg: #2a2140; }
    #bubble.show { animation: bubIn .45s cubic-bezier(.2, .9, .3, 1.3) both; }
    @keyframes bubIn { from { opacity: 0; transform: scale(.5); } to { opacity: 1; transform: none; } }
    .star { animation: tw 3.4s ease-in-out infinite; }
    @keyframes tw { 0%, 100% { opacity: .3; } 50% { opacity: 1; } }
    body.rm .star, body.rm #bubble.show, body.rm #done.pop { animation: none; }
  `,
  html: `
    <svg id="bgSvg" aria-hidden="true"></svg>
    <canvas id="fx" aria-hidden="true"></canvas>
    <svg id="fgSvg" aria-hidden="true"></svg>
    <div id="sky" role="img" hidden></div>
    <div id="done" hidden></div>
    <div id="bubble" hidden></div>
    <div id="row"><div id="count"></div></div>
  `,
  start(C) {
    'use strict';
    const { S, t, clamp, sleep } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), bg = $('bgSvg'), fg = $('fgSvg'), cv = $('fx'), ctx = cv.getContext('2d');
    const row = $('row'), countEl = $('count'), bubble = $('bubble'), doneEl = $('done'), skyEl = $('sky');
    const mctx = document.createElement('canvas').getContext('2d');
    const oc = document.createElement('canvas'), octx = oc.getContext('2d', { willReadFrequently: true });
    const n1 = v => Math.round(v * 10) / 10;
    const E = {};
    let G = {}, seed = 7, flies = [], show = null, dpr = 1;
    // A redraw ends whatever was playing: the shell counts the steps, and turn counts the redraws.
    let turn = 0;
    const mark = () => C.gen() + '.' + turn;
    let Dcur = 0, Pcur = 0, aD = null, aP = null, aSync = null, sync = 0, hush = 0, flashT = -1e9, jarFlashT = -1e9, raf = 0, lidOff = false;
    const fam = () => getComputedStyle(document.body).fontFamily;

    // ---- Colors: the sky follows the steps, from afternoon (light) or dusk (dark) to night at the goal ----
    const KEYS = {
      light: [
        [0, { s0: '#78c3ef', s1: '#b5def5', s2: '#e6f5fb', far: '#9fcf92', near: '#6aae5c', ground: '#3a7434', grassB: '#5a9c4c', grassF: '#3f8a3a', stars: 0, sun: '#ffe27a', glass: '#5f8f9c', ga: .3, hi: .6 }],
        [.35, { s0: '#6d9fdc', s1: '#e9d3ad', s2: '#ffe6b0', far: '#8db677', near: '#5d9a4e', ground: '#336a2f', grassB: '#518e43', grassF: '#397e35', stars: 0, sun: '#ffc35a', glass: '#5f8796', ga: .28, hi: .55 }],
        [.65, { s0: '#4b56a6', s1: '#b97aa6', s2: '#ffad7d', far: '#6b7d6c', near: '#4a6d45', ground: '#294c2b', grassB: '#3f6a3c', grassF: '#2f5d31', stars: .25, sun: '#ff8f55', glass: '#7c90a6', ga: .22, hi: .5 }],
        [.88, { s0: '#262a6c', s1: '#5e4688', s2: '#d97f7c', far: '#3d475d', near: '#304539', ground: '#1d3324', grassB: '#2c4632', grassF: '#223d28', stars: .6, sun: '#ff7a4f', glass: '#8ea3bd', ga: .16, hi: .42 }],
        [1, { s0: '#0d1236', s1: '#1c2056', s2: '#382a62', far: '#1e2342', near: '#17233a', ground: '#0f1d17', grassB: '#18291f', grassF: '#132419', stars: 1, sun: '#ff7a4f', glass: '#9fb6cf', ga: .1, hi: .34 }]
      ],
      dark: [
        [0, { s0: '#202a58', s1: '#3f4580', s2: '#a3698a', far: '#323c5a', near: '#283a3a', ground: '#18291f', grassB: '#22382a', grassF: '#1b3024', stars: .35, sun: '#ff9a62', glass: '#8aa0c0', ga: .14, hi: .42 }],
        [.5, { s0: '#182050', s1: '#2e3268', s2: '#6f4a76', far: '#283150', near: '#203130', ground: '#14231a', grassB: '#1d3125', grassF: '#172a1f', stars: .6, sun: '#ff8a5a', glass: '#94a9c6', ga: .12, hi: .38 }],
        [.88, { s0: '#0f1539', s1: '#1d2150', s2: '#463264', far: '#1d2440', near: '#172527', ground: '#0f1c15', grassB: '#17291f', grassF: '#12221a', stars: .85, sun: '#ff7a4f', glass: '#9fb3cf', ga: .1, hi: .34 }],
        [1, { s0: '#070a22', s1: '#111439', s2: '#271f4d', far: '#141932', near: '#0f181c', ground: '#0a140f', grassB: '#112019', grassF: '#0d1a14', stars: 1, sun: '#ff7a4f', glass: '#a7bad3', ga: .08, hi: .3 }]
      ]
    };
    const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
    const mix = (a, b, k) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
    function pal(D) {
      const ks = C.dark() ? KEYS.dark : KEYS.light;
      let i = 0;
      while (i < ks.length - 2 && D > ks[i + 1][0]) i++;
      const [d0, a] = ks[i], [d1, b] = ks[i + 1], k = clamp((D - d0) / (d1 - d0), 0, 1), o = {};
      for (const key in a) o[key] = typeof a[key] === 'number' ? a[key] + (b[key] - a[key]) * k : mix(a[key], b[key], k);
      return o;
    }
    // How dark the sky is at a count: one step before the goal the sun is a sliver; the goal is night.
    const Dof = c => c >= S.goal ? 1 : .88 * c / Math.max(1, S.goal - 1);

    // ---- Geometry ----
    const flyLu = () => clamp(.72 * Math.sqrt(7600 / S.goal), 10, 24);   // a firefly's length, in jar units (the jar is 100 wide)
    function geometry(w, hh) {
      const cs = getComputedStyle(win);
      const btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      const rowH = Math.round(clamp(hh * .12, 20, 88)), groundY = hh - rowH, padT = Math.round(clamp(hh * .03, 6, 20));
      const portrait = w / hh < 1.2, sceneH = groundY - padT;
      let jH = sceneH * (portrait ? .55 : .62), jW = jH * .68;
      const maxW = portrait ? w * .56 : w * .34;
      if (jW > maxW) { jW = maxW; jH = jW / .68; }
      const s = jW / 100, sw = Math.max(1.5, 2.6 * s);
      const btnBottom = Math.max(0, (rowH - btn) / 2);
      let cx = portrait ? w / 2 : w * .34;
      if (btn + btnBottom > rowH) cx = Math.max(cx, gap + btn + 8 + jW / 2);   // stay clear of Back when it pokes above the grass
      const jy = groundY - 147 * s - sw / 2 - 1, jx = cx - 50 * s;
      const L = Math.max(5, flyLu() * s);
      const sunR = clamp(Math.min(w, hh) * .065, 8, 64);
      return { w, h: hh, btn, gap, rowH, groundY, padT, portrait, sceneH, jW, jH: 147 * s, s, sw, cx, jx, jy, btnBottom, L,
        sunR, sunX: portrait ? w * .84 : w * .8, sunTop: padT + sunR * 1.6 };
    }
    const farY = x => G.groundY - G.sceneH * (.2 + .045 * Math.sin(x / G.w * 4.1 + .6) + .02 * Math.sin(x / G.w * 9.3 + 2));
    const nearY = x => G.groundY - G.sceneH * (.06 + .02 * Math.sin(x / G.w * 6.2 + 2.4));
    const JP = (u, v) => `${n1(G.jx + u * G.s)},${n1(G.jy + v * G.s)}`;
    const U = v => n1(v * G.s);
    const lidTop = () => ({ x: G.cx, y: G.jy - G.s });
    const perchL = () => Math.max(7, G.L * 1.15);
    const perchPt = () => ({ x: G.cx + 17 * G.s, y: G.jy + 1.2 * G.s - .27 * perchL() });

    // ---- The scene ----
    function heartPath(cx, cy, sz) {
      const P = (x, y) => `${n1(cx + (x - .5) * sz)},${n1(cy + (y - .5) * sz)}`;
      return `M${P(.5, .92)} C${P(.2, .72)} ${P(0, .52)} ${P(0, .3)} C${P(0, .12)} ${P(.14, 0)} ${P(.29, 0)} C${P(.4, 0)} ${P(.47, .07)} ${P(.5, .16)} C${P(.53, .07)} ${P(.6, 0)} ${P(.71, 0)} C${P(.86, 0)} ${P(1, .12)} ${P(1, .3)} C${P(1, .52)} ${P(.8, .72)} ${P(.5, .92)}Z`;
    }
    function blades(r, n, hMul, front) {
      const g = G, bh = clamp(g.sceneH * .045, 4, 26) * hMul, bw = Math.max(1.2, bh * .13);
      let out = '', fl = '';
      for (let i = 0; i < n; i++) {
        const x = (i + r()) * g.w / n, hb = bh * (.55 + r() * .8), lean = (r() - .5) * bh * .7, y = g.groundY + 2;
        out += `M${n1(x - bw)},${n1(y)} Q${n1(x + lean * .4)},${n1(y - hb * .6)} ${n1(x + lean)},${n1(y - hb)} Q${n1(x + lean * .3 + bw * .3)},${n1(y - hb * .5)} ${n1(x + bw)},${n1(y)}Z `;
        if (front && r() < .16) fl += `<circle cx="${n1(x + lean)}" cy="${n1(y - hb)}" r="${n1(Math.max(1.4, bh * .16))}" fill="${r() < .5 ? '#f6f2ff' : '#ffc8e2'}"/>`;
      }
      return `<path d="${out}" fill="var(${front ? '--grass-f' : '--grass-b'})"/><g style="opacity:var(--flower)">${fl}</g>`;
    }
    function build() {
      const g = G, w = g.w, hh = g.h, r = C.rng(seed * 17 + 3);
      [bg, fg].forEach(el => el.setAttribute('viewBox', `0 0 ${w} ${hh}`));
      const hill = (fn, y2) => { let d = `M0,${n1(y2)} L0,${n1(fn(0))}`; for (let i = 1; i <= 36; i++) { const x = w * i / 36; d += ` L${n1(x)},${n1(fn(x))}`; } return d + ` L${w},${n1(y2)} Z`; };
      // Stars, for later.
      let stars = '';
      const ns = Math.round(clamp(w * hh / 9000, 10, 80)), sk = clamp(Math.min(w, hh) / 450, .7, 2.2), skyB = g.groundY - g.sceneH * .3;
      for (let i = 0; i < ns; i++) {
        const x = r() * w, y = g.padT + r() * Math.max(10, skyB - g.padT), big = i % 7 === 0, rr = (big ? 1.5 + r() : .55 + r() * .9) * sk, dl = (r() * 3.4).toFixed(2);
        stars += big
          ? `<path class="star" style="animation-delay:-${dl}s" d="M${n1(x)},${n1(y - rr * 2)} L${n1(x + rr * .45)},${n1(y - rr * .45)} L${n1(x + rr * 2)},${n1(y)} L${n1(x + rr * .45)},${n1(y + rr * .45)} L${n1(x)},${n1(y + rr * 2)} L${n1(x - rr * .45)},${n1(y + rr * .45)} L${n1(x - rr * 2)},${n1(y)} L${n1(x - rr * .45)},${n1(y - rr * .45)}Z" fill="#fff6d0"/>`
          : `<circle class="star" style="animation-delay:-${dl}s" cx="${n1(x)}" cy="${n1(y)}" r="${n1(rr)}" fill="#ffffff"/>`;
      }
      // A little house on the far hill. Its window lights up at dusk.
      let house = '';
      if (w >= 360 && hh >= 300) {
        const hx = g.portrait ? w * .14 : w * .1, hs = clamp(g.sceneH * .07, 10, 44), by = farY(hx) + hs * .2;
        house = `<g><rect x="${n1(hx - hs * .62)}" y="${n1(by - hs * .72)}" width="${n1(hs * 1.24)}" height="${n1(hs * .72 + 3)}" fill="var(--house)"/>
          <path d="M${n1(hx - hs * .8)},${n1(by - hs * .68)} L${n1(hx)},${n1(by - hs * 1.25)} L${n1(hx + hs * .8)},${n1(by - hs * .68)}Z" fill="var(--roof)"/>
          <rect x="${n1(hx + hs * .3)}" y="${n1(by - hs * 1.2)}" width="${n1(hs * .16)}" height="${n1(hs * .32)}" fill="var(--roof)"/>
          <rect x="${n1(hx - hs * .4)}" y="${n1(by - hs * .54)}" width="${n1(hs * .32)}" height="${n1(hs * .26)}" fill="var(--window)"/>
          <rect x="${n1(hx + hs * .1)}" y="${n1(by - hs * .54)}" width="${n1(hs * .26)}" height="${n1(hs * .54)}" fill="var(--roof)"/></g>`;
      }
      const body = `M${JP(18, 13)} L${JP(18, 24)} C${JP(18, 31)} ${JP(2, 31)} ${JP(2, 42)} L${JP(2, 133)} Q${JP(2, 147)} ${JP(16, 147)} L${JP(84, 147)} Q${JP(98, 147)} ${JP(98, 133)} L${JP(98, 42)} C${JP(98, 31)} ${JP(82, 31)} ${JP(82, 24)} L${JP(82, 13)}Z`;
      g.jarPath = new Path2D(body);
      bg.innerHTML = `<defs>
          <linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--sky-0)"/><stop offset=".62" style="stop-color:var(--sky-1)"/><stop offset="1" style="stop-color:var(--sky-2)"/></linearGradient>
          <radialGradient id="sunGlow"><stop offset="0" style="stop-color:var(--sun)" stop-opacity=".55"/><stop offset="1" style="stop-color:var(--sun)" stop-opacity="0"/></radialGradient>
        </defs>
        <rect width="${w}" height="${hh}" fill="url(#skyG)"/>
        <g id="stars">${stars}</g>
        <g id="sun"><circle r="${n1(g.sunR * 2.5)}" fill="url(#sunGlow)"/><circle r="${n1(g.sunR)}" fill="var(--sun)"/></g>
        <path d="${hill(farY, g.groundY + 4)}" fill="var(--far)"/>
        ${house}
        <path d="${hill(nearY, g.groundY + 4)}" fill="var(--near)"/>
        <rect x="0" y="${n1(g.groundY)}" width="${w}" height="${n1(g.rowH + 1)}" fill="var(--ground)"/>
        ${blades(r, Math.round(w / 5), .8, false)}
        <path d="${body}" fill="#e3f4fa" style="fill-opacity:var(--glass-a)"/>
        <ellipse cx="${n1(g.cx)}" cy="${n1(g.jy + 13 * g.s)}" rx="${U(32)}" ry="${U(2.6)}" fill="none" stroke="var(--glass)" stroke-width="${n1(g.sw * .6)}" opacity=".6"/>`;
      E.stars = bg.querySelector('#stars'); E.sun = bg.querySelector('#sun');
      // In front of the fireflies: the glass, the lid, and the near grass.
      const holes = [36, 43, 50, 57, 64].map(u => `<ellipse cx="${n1(g.jx + u * g.s)}" cy="${n1(g.jy + 1.6 * g.s)}" rx="${U(1.5)}" ry="${U(.8)}" fill="var(--hole)"/>`).join('');
      const lidArt = `<rect x="${n1(g.jx + 15 * g.s)}" y="${n1(g.jy + 1.5 * g.s)}" width="${U(70)}" height="${U(11.5)}" rx="${U(2)}" fill="var(--lid)"/>
            <path d="M${JP(15.5, 6)} L${JP(84.5, 6)} M${JP(15.5, 9.5)} L${JP(84.5, 9.5)}" stroke="var(--lid-d)" stroke-width="${U(1.1)}"/>
            <rect x="${n1(g.jx + 20 * g.s)}" y="${n1(g.jy + 4 * g.s)}" width="${U(7)}" height="${U(8)}" fill="#fff" opacity=".28"/>
            <ellipse cx="${n1(g.cx)}" cy="${n1(g.jy + 1.6 * g.s)}" rx="${U(35)}" ry="${U(3.2)}" fill="var(--lid-t)" stroke="var(--lid-d)" stroke-width="${U(.8)}"/>
            ${holes}`;
      // At the goal the lid leans on the jar's front, at the bottom right.
      const lean = `translate(${U(LID_AT[0] - 50)} ${U(LID_AT[1] - 7)}) rotate(24 ${n1(g.cx)} ${n1(g.jy + 7 * g.s)})`;
      const bow = `<path d="M${JP(27, 23)} C${JP(19, 17)} ${JP(14, 25)} ${JP(27, 23.5)} C${JP(36, 17)} ${JP(39, 26)} ${JP(27, 23.5)}" fill="none" stroke="var(--twine)" stroke-width="${U(1.8)}" stroke-linejoin="round"/>
        <path d="M${JP(27, 23.5)} L${JP(23, 33)} M${JP(27, 23.5)} L${JP(31, 32)}" stroke="var(--twine)" stroke-width="${U(1.6)}" stroke-linecap="round"/>`;
      fg.innerHTML = `<g id="jarG">
          <path d="${body}" fill="none" stroke="var(--glass)" stroke-width="${n1(g.sw)}" stroke-linejoin="round"/>
          <path d="M${JP(9, 50)} L${JP(9, 128)}" stroke="#fff" stroke-width="${U(4.6)}" stroke-linecap="round" style="opacity:var(--hi)"/>
          <path d="M${JP(16, 44)} L${JP(16, 60)}" stroke="#fff" stroke-width="${U(2.4)}" stroke-linecap="round" style="opacity:var(--hi)"/>
          <path d="M${JP(91, 72)} L${JP(91, 112)}" stroke="#fff" stroke-width="${U(2)}" stroke-linecap="round" style="opacity:calc(var(--hi) * .5)"/>
          <path d="M${JP(19, 16.5)} L${JP(81, 15.5)} M${JP(19, 20)} L${JP(81, 19)}" stroke="var(--glass)" stroke-width="${n1(g.sw * .55)}" opacity=".75"/>
          <ellipse cx="${n1(g.cx)}" cy="${n1(g.jy + 13 * g.s)}" rx="${U(32)}" ry="${U(2.6)}" fill="none" stroke="var(--glass)" stroke-width="${n1(g.sw * .8)}"/>
          <path d="${heartPath(g.cx, g.jy + 100 * g.s, 16 * g.s)}" fill="none" stroke="#fff" stroke-width="${U(1.4)}" style="opacity:calc(var(--hi) * .45)"/>
          <path d="M${JP(17.6, 22)} Q${JP(50, 25.5)} ${JP(82.4, 22)}" fill="none" stroke="var(--twine)" stroke-width="${U(2.6)}"/>
          ${bow}
        </g>
        <g id="lidG">
          <g id="lidBand">${lidArt}</g>
          <g id="lidDisc" style="display:none"><g transform="${lean}">${lidArt}</g></g>
        </g>
        <g id="grassF">${blades(r, Math.round(w / 11), 1, true)}</g>`;
      E.band = fg.querySelector('#lidBand'); E.disc = fg.querySelector('#lidDisc');
    }
    function paintSky(D) {
      const c = pal(D), g = G, st = win.style, nk = D * .7;
      const vars = {
        '--sky-0': c.s0, '--sky-1': c.s1, '--sky-2': c.s2, '--far': c.far, '--near': c.near, '--ground': c.ground,
        '--grass-b': c.grassB, '--grass-f': c.grassF, '--sun': c.sun, '--glass': c.glass, '--glass-a': c.ga.toFixed(3), '--hi': c.hi.toFixed(3),
        '--lid': mix('#dcaa3e', '#6e5f42', nk), '--lid-d': mix('#b5852b', '#4d4130', nk), '--lid-t': mix('#f0c95e', '#85744d', nk), '--hole': mix('#5b4210', '#221a10', nk),
        '--twine': mix('#c2995c', '#5c4c38', nk), '--flower': (1 - .65 * D).toFixed(3),
        '--house': mix(c.far, '#000000', .28), '--roof': mix(c.far, '#000000', .45), '--window': mix(mix(c.far, '#000000', .4), '#ffd56b', clamp((D - .55) / .25, 0, 1))
      };
      for (const k in vars) st.setProperty(k, vars[k]);
      if (E.stars) E.stars.setAttribute('opacity', c.stars.toFixed(3));
      if (E.sun) {
        const e = 1 - D / .88, hz = farY(g.sunX), sy = hz + g.sunR * .6 - e * (hz + g.sunR * .6 - g.sunTop);
        E.sun.setAttribute('transform', `translate(${n1(g.sunX)} ${n1(sy)})`);
        E.sun.style.display = D >= .999 ? 'none' : '';
      }
    }

    // ---- Fireflies ----
    function makeFlies() {
      const r = C.rng(seed * 131 + S.goal * 7), m = flyLu() * .5;
      const x0 = 6 + m, x1 = 94 - m, y0 = 38 + m, y1 = 141 - m;
      const inside = (u, v) => v >= y0 && v <= y1 && u >= x0 && u <= x1 && !(v < 46 && (u < 16 + m || u > 84 - m));
      const pts = [];
      for (let i = 0; i < S.goal; i++) {
        let best = null, bd = -1;
        for (let k = 0; k < 28; k++) {
          const u = x0 + r() * (x1 - x0), v = y0 + r() * (y1 - y0);
          if (!inside(u, v)) continue;
          let d = Infinity;
          for (const p of pts) d = Math.min(d, Math.hypot(p.u - u, (p.v - v) * 1.1));
          d = Math.min(d, (Math.min(u - x0, x1 - u, v - y0, y1 - v) + 3) * 2.2);
          if (d > bd) { bd = d; best = { u, v }; }
        }
        pts.push(best || { u: 50, v: 100 });
      }
      flies = pts.map((p, i) => ({ i, u: p.u, v: p.v, face: r() < .5 ? -1 : 1, ph: r(), fr: .35 + r() * .25,
        ax: 1.6 + r() * 2.2, ay: 1.2 + r() * 2, fx: .5 + r() * .6, fy: .6 + r() * .6, px: r() * 6.28, py: r() * 6.28, st: 'off', a: 1, flashT: 0 }));
    }
    function homeXY(f, now) {
      const tt = now / 1000, k = S.rm ? 0 : 1;
      return { x: G.jx + (f.u + k * f.ax * Math.sin(tt * f.fx + f.px)) * G.s, y: G.jy + (f.v + k * f.ay * Math.sin(tt * f.fy + f.py)) * G.s };
    }
    function grassPt(r) {
      let x = G.w / 2;
      for (let k = 0; k < 10; k++) { x = G.w * (.06 + r() * .88); if (Math.abs(x - G.cx) > G.jW * .8) break; }
      return { x, y: G.groundY + Math.min(G.rowH * .25, 12) };
    }
    const bez = (a, b, c, d, k) => { const m = 1 - k; return m * m * m * a + 3 * m * m * k * b + 3 * m * k * k * c + k * k * k * d; };
    const SPLIT = .74, LID_AT = [90, 124.5];   // where the leaning lid's middle sits at the goal, in jar units
    function knock(now) {
      if (S.rm) return 0;
      const tk = (now / 1000) % 2.6, dip = x => x > 0 && x < .14 ? Math.sin(Math.PI * x / .14) : 0;
      return dip(tk) + dip(tk - .24);
    }
    function flyPos(f, now) {
      if (f.st === 'jar') return homeXY(f, now);
      if (f.st === 'perch') { const P = perchPt(), kn = knock(now), Lp = perchL(); return { x: P.x - kn * .06 * Lp, y: P.y + kn * .12 * Lp }; }
      const k = clamp((now - f.t0) / f.dur, 0, 1), A = f.from;
      if (f.st === 'in') {
        const Lt = lidTop(), H = homeXY(f, now);
        if (k < SPLIT) {
          const q = C.ease.inOut(k / SPLIT), dir = f.dir;
          const up = Math.max(G.padT + G.L, Lt.y - (f.short ? .3 : .85) * G.jW);
          const p1x = A.x + dir * (f.short ? .05 : .25) * G.jW, p1y = A.y - .6 * (A.y - up);
          const p2x = Lt.x - dir * (f.short ? .12 : .7) * G.jW, p2y = up;
          let x = bez(A.x, p1x, p2x, Lt.x, q), y = bez(A.y, p1y, p2y, Lt.y, q);
          if (!f.short) { const l = clamp((q - .3) / .4, 0, 1), R = .2 * G.jW; x += dir * R * Math.sin(l * 6.2832); y -= R * (1 - Math.cos(l * 6.2832)); }
          return { x, y: Math.max(G.L * .6, y) };
        }
        const q = C.ease.out((k - SPLIT) / (1 - SPLIT));
        return { x: Lt.x + (H.x - Lt.x) * q, y: Lt.y + (H.y - Lt.y) * q };
      }
      if (f.st === 'toPerch') {
        const P = perchPt(), q = C.ease.inOut(k), dir = f.dir;
        return { x: bez(A.x, A.x + dir * .2 * G.jW, P.x + dir * .5 * G.jW, P.x, q), y: bez(A.y, A.y - .5 * (A.y - P.y), P.y - .6 * G.jW, P.y, q) };
      }
      if (f.st === 'out') {
        const Ept = f.to, Lt = lidTop();
        let k2 = k, S0 = A;
        if (f.viaLid) {
          if (k < .25) { const q = C.ease.inOut(k / .25); return { x: A.x + (Lt.x - A.x) * q, y: A.y + (Lt.y - A.y) * q }; }
          k2 = (k - .25) / .75; S0 = Lt;
        }
        const q = C.ease.inOut(k2), dir = f.dir;
        return { x: bez(S0.x, S0.x + dir * .5 * G.jW, Ept.x, Ept.x, q), y: bez(S0.y, S0.y - .5 * G.jW, Ept.y - .7 * G.jW, Ept.y, q) };
      }
      return homeXY(f, now);
    }
    const pulse = p => p < .42 ? Math.pow(Math.sin(Math.PI * p / .42), 2) : 0;
    const flashLevel = now => { const d = now - flashT; return d >= 0 && d < 340 ? Math.sin(Math.PI * d / 340) * 1.3 : 0; };
    function lightOf(f, now) {
      if (S.rm) return f.st === 'jar' || f.st === 'perch' ? .92 : .9;
      const tt = now / 1000;
      let L = .55 + .45 * (pulse((tt * f.fr + f.ph) % 1) * (1 - sync) + pulse((tt * .55) % 1) * sync);
      L *= 1 - .75 * hush;
      if (f.flashT) L = Math.max(L, Math.exp(-(now - f.flashT) / 450) * 1.25);
      return Math.max(L, flashLevel(now));
    }

    // ---- Drawing on the canvas ----
    const sprite = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,253,200,1)'); gr.addColorStop(.16, 'rgba(244,255,150,.9)'); gr.addColorStop(.42, 'rgba(206,255,96,.34)'); gr.addColorStop(1, 'rgba(170,255,60,0)');
      x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
      return c;
    })();
    const ell = (x, y, rx, ry) => { ctx.beginPath(); ctx.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, 6.2832); };
    const lantern = l => { const k = clamp(l, 0, 1), a = [141, 138, 76], b = [242, 255, 124]; return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`; };
    function wing(x, y, ang, L, alpha) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
      ctx.fillStyle = `rgba(236,244,255,${alpha})`; ell(-.18 * L, 0, .23 * L, .1 * L); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    // A cartoon firefly, side on: dark body, orange head, big eye, see-through wings, and a lantern tail.
    function bug(x, y, L, face, tilt, light, flap, a, eye) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(tilt * face); ctx.scale(face, 1); ctx.globalAlpha = a;
      if (L < 10) {
        ctx.fillStyle = '#2f2838'; ell(.04 * L, 0, .32 * L, .22 * L); ctx.fill();
        ctx.fillStyle = '#ff8a5b'; ell(.32 * L, -.04 * L, .15 * L, .15 * L); ctx.fill();
        ctx.fillStyle = lantern(light); ell(-.28 * L, .04 * L, .23 * L, .21 * L); ctx.fill();
        ctx.restore(); return;
      }
      const lw = Math.max(.8, L * .03);
      ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(60,60,100,.45)';
      wing(-.02 * L, -.17 * L, .62 + flap, L, .5);
      ctx.fillStyle = '#2f2838'; ell(.03 * L, -.01 * L, .27 * L, .2 * L); ctx.fill();
      ctx.fillStyle = lantern(light); ell(-.27 * L, .05 * L, .23 * L, .2 * L); ctx.fill();
      ctx.fillStyle = `rgba(255,255,235,${(.3 + .5 * clamp(light, 0, 1)).toFixed(2)})`; ell(-.31 * L, -.01 * L, .09 * L, .06 * L); ctx.fill();
      ctx.strokeStyle = '#2f2838'; ctx.lineWidth = Math.max(1, L * .04); ctx.lineCap = 'round';
      ctx.beginPath(); [-.08, .05, .17].forEach(k => { ctx.moveTo(k * L, .15 * L); ctx.lineTo((k - .05) * L, .29 * L); }); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(.35 * L, -.19 * L); ctx.quadraticCurveTo(.42 * L, -.38 * L, .56 * L, -.42 * L); ctx.moveTo(.27 * L, -.2 * L); ctx.quadraticCurveTo(.28 * L, -.41 * L, .39 * L, -.5 * L); ctx.stroke();
      ctx.fillStyle = '#ff8a5b'; ell(.31 * L, -.06 * L, .16 * L, .155 * L); ctx.fill();
      if (eye) {
        ctx.fillStyle = '#fff'; ell(.37 * L, -.09 * L, .08 * L, .085 * L); ctx.fill();
        ctx.fillStyle = '#1d1b2b'; ell(.39 * L, -.085 * L, .046 * L, .05 * L); ctx.fill();
      }
      ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(60,60,100,.45)';
      wing(.03 * L, -.15 * L, .3 + flap * .8, L, .58);
      ctx.restore();
    }
    function halo(x, y, R, a, night) {
      if (a <= .01) return;
      ctx.globalAlpha = a * (1 - .55 * night); ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(sprite, x - R, y - R, R * 2, R * 2);
      if (night > 0) { ctx.globalAlpha = a * night * .8; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(sprite, x - R, y - R, R * 2, R * 2); }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
    function radial(x, y, r, rgb, a, mode) {
      if (a <= .005 || r <= 1) return;
      const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(${rgb},${a.toFixed(3)})`); gr.addColorStop(.5, `rgba(${rgb},${(a * .4).toFixed(3)})`); gr.addColorStop(1, `rgba(${rgb},0)`);
      ctx.globalCompositeOperation = mode || 'source-over'; ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.globalCompositeOperation = 'source-over';
    }
    function draw(now) {
      const g = G;
      if (!g.w) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, g.w, g.h);
      const night = clamp((Dcur - .35) / .65, 0, 1);
      const jf = Math.exp(-Math.max(0, now - jarFlashT) / 500), fl = flashLevel(now);
      const glowA = clamp(.05 + .72 * Pcur + .28 * jf + .5 * fl - .45 * hush, 0, 1);
      // The jar's light, on the air around it and on the grass.
      const hy = g.jy + g.jH * .6, hr = g.jW * (.8 + .9 * Pcur + .35 * fl);
      radial(g.cx, hy, hr, '255,226,120', glowA * (.2 + .28 * night));
      if (night > 0) radial(g.cx, hy, hr * 1.1, '255,236,140', glowA * .32 * night, 'lighter');
      ctx.save(); ctx.translate(g.cx, g.groundY); ctx.scale(1, clamp(g.rowH * .5 / g.jW, .08, .3));
      radial(0, 0, g.jW * (.75 + .5 * Pcur), '255,232,130', glowA * (.25 + .35 * night));
      ctx.restore();
      // Inside the jar.
      ctx.save(); ctx.clip(g.jarPath);
      const icy = g.jy + 96 * g.s, ig = ctx.createRadialGradient(g.cx, icy, 0, g.cx, icy, 82 * g.s);
      ig.addColorStop(0, `rgba(255,240,120,${glowA.toFixed(3)})`); ig.addColorStop(.55, `rgba(225,250,100,${(glowA * .75).toFixed(3)})`); ig.addColorStop(1, `rgba(170,225,90,${(glowA * .4).toFixed(3)})`);
      ctx.fillStyle = ig; ctx.fillRect(g.jx - 2, g.jy - 2, g.jW + 4, g.jH + 4);
      if (night > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .45 * night; ctx.fillRect(g.jx - 2, g.jy - 2, g.jW + 4, g.jH + 4); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
      ctx.restore();
      // The fireflies: every halo first, then every body on top.
      const list = [];
      flies.forEach(f => {
        if (f.st === 'off' || f.st === 'gone') return;
        if ((f.st === 'toPerch' || f.st === 'in' || f.st === 'out') && now < f.t0) return;
        const p = flyPos(f, now), q = flyPos(f, now - 24), moving = f.st !== 'jar' && f.st !== 'perch';
        let face = f.face, tilt = 0;
        if (moving) { const vx = p.x - q.x, vy = p.y - q.y; if (Math.abs(vx) > .25) face = vx < 0 ? -1 : 1; tilt = clamp(Math.atan2(vy, Math.abs(vx) + .5), -.6, .6); f.face = face; }
        else if (f.st === 'perch') { face = -1; tilt = knock(now) * .25; }
        else if (!S.rm) tilt = .12 * Math.sin(now / 1000 * f.fy + f.py);
        let a = f.fade ? f.a : 1;
        if (f.st === 'out') { const k = (now - f.t0) / f.dur; if (k > .7) a *= clamp(1 - (k - .7) / .3, 0, 1); }
        const L = f.st === 'perch' || (f.i === S.goal - 1 && f.st === 'toPerch') ? perchL() : g.L;
        const flap = S.rm ? 0 : moving ? Math.sin(now * .05 + f.i) * .55 : Math.sin(now * .012 + f.i) * .2;
        list.push({ p, face, tilt, a, L, flap, light: lightOf(f, now), eye: L >= 16 });
      });
      list.forEach(o => halo(o.p.x - o.face * .27 * o.L, o.p.y + .05 * o.L, o.L * (.7 + .6 * Math.min(o.light, 1.25)), o.a * clamp(o.light, 0, 1) * .85, night));
      list.forEach(o => bug(o.p.x, o.p.y, o.L, o.face, o.tilt, o.light, o.flap, o.a, o.eye));
      if (show) drawShow(now, night);
    }

    // ---- The show: the fireflies spell the words in the sky ----
    const LINE = 1.12, MINF = 46;
    function stages() {
      const g = G, pad = Math.max(8, g.w * .02), gs = Math.max(6, g.h * .02), top = g.padT + 2;
      const aTop = g.h - g.btnBottom - g.btn, bottomR = Math.min(g.groundY, aTop) - gs;
      const list = [{ id: 'A', x: pad, y: top, w: g.w - pad * 2, h: g.jy + 9 * g.s - gs - top }];
      if (!g.portrait) {
        const bx = g.jx + 127 * g.s + gs;
        list.push({ id: 'B', x: bx, y: top, w: g.w - pad - bx, h: bottomR - top });
        list.push({ id: 'C', x: pad, y: top, w: g.jx - gs - pad, h: bottomR - top });
      }
      return list.filter(r => r.w > 24 && r.h > 18);
    }
    function split(toks, k) {
      if (k === 1) return [toks.join(' ')];
      const n = toks.length, W = s => mctx.measureText(s).width;
      let best = null, bw = Infinity;
      const tryCuts = cuts => { const lines = []; let p = 0; for (const c of [...cuts, n]) { lines.push(toks.slice(p, c).join(' ')); p = c; } const m = Math.max(...lines.map(W)); if (m < bw) { bw = m; best = lines; } };
      if (k === 2) for (let i = 1; i < n; i++) tryCuts([i]);
      else for (let i = 1; i < n - 1; i++) for (let j = i + 1; j < n; j++) tryCuts([i, j]);
      return best;
    }
    function planShow() {
      const words = C.reward(), ff = fam();
      mctx.font = `800 100px ${ff}`;
      const toks = words.split(/\s+/).filter(Boolean), st = stages();
      let best = null;
      for (const r of st) for (let k = 1; k <= Math.min(3, toks.length); k++) {
        const lines = split(toks, k), ms = lines.map(l => mctx.measureText(l));
        const wm = Math.max(...ms.map(m => m.actualBoundingBoxLeft + m.actualBoundingBoxRight)) / 100;
        const asc = Math.max(...ms.map(m => m.actualBoundingBoxAscent)) / 100, dsc = Math.max(0, ...ms.map(m => m.actualBoundingBoxDescent)) / 100;
        const F = Math.min(r.w * .96 / wm, r.h * .94 / (asc + dsc + (k - 1) * LINE), 320);
        const score = F * (1 - .07 * (k - 1));
        if (!best || score > best.score + .5) best = { F, score, lines, r, asc, dsc, k };
      }
      const xr = mctx.measureText('x').actualBoundingBoxAscent / 100;
      if (best && best.F >= MINF) { const pw = planWords(best, words, ff, xr); if (pw) return pw; }
      return planText(best, words);
    }
    function sampleText(b, F, d, ff) {
      const r = b.r, W = Math.max(1, Math.ceil(r.w)), H = Math.max(1, Math.ceil(r.h));
      oc.width = W; oc.height = H;
      octx.clearRect(0, 0, W, H);
      octx.fillStyle = '#fff'; octx.font = `800 ${F}px ${ff}`; octx.textAlign = 'center'; octx.textBaseline = 'alphabetic';
      const blockH = F * (b.asc + b.dsc + (b.k - 1) * LINE), y0 = (H - blockH) / 2 + F * b.asc;
      b.lines.forEach((l, j) => octx.fillText(l, W / 2, y0 + j * LINE * F));
      const data = octx.getImageData(0, 0, W, H).data, pts = [];
      for (let y = d / 2; y < H; y += d) for (let x = d / 2; x < W; x += d) {
        if (data[(Math.round(y) * W + Math.round(x)) * 4 + 3] > 110) pts.push({ x, y });
      }
      return pts;
    }
    const DOTS = 650, XDOTS = 7.2;   // the most fireflies a show uses, and the fewest down a small letter
    function planWords(b, words, ff, xr) {
      const r = b.r;
      let d = Math.max(3.6, b.F / 16), pts = [];
      for (let i = 0; i < 4; i++) {
        pts = sampleText(b, b.F, d, ff);
        if (pts.length <= DOTS) break;
        d *= Math.sqrt(pts.length / (DOTS - 20));
      }
      if (b.F * xr / d < XDOTS) return null;   // too many words to spell clearly in lights
      const rr = C.rng(seed * 3 + pts.length);
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      pts.forEach(p => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); });
      const dx = r.x + r.w / 2 - (x0 + x1) / 2, dy = r.y + r.h / 2 - (y0 + y1) / 2;
      const jit = d >= 6 ? d * .14 : 0;
      pts = pts.map(p => ({ x: p.x + dx + (rr() - .5) * jit, y: p.y + dy + (rr() - .5) * jit }));
      const m = d * .5;
      const box = { x: Math.max(r.x, x0 + dx - m), y: Math.max(r.y, y0 + dy - m), w: 0, h: 0 };
      box.w = Math.min(r.x + r.w, x1 + dx + m) - box.x; box.h = Math.min(r.y + r.h, y1 + dy + m) - box.y;
      return { mode: 'words', words, d, pts, box };
    }
    // Too many words to spell in lights, or too little sky: the words glow as plain text, and the fireflies
    // ring them. When a ring would make the words smaller than 14px, the words take the biggest spot and the
    // fireflies fill the free sky around them.
    function planText(b, words) {
      const g = G, st = stages();
      if (!st.length) st.push({ id: 'A', x: 8, y: g.padT, w: g.w - 16, h: Math.max(24, g.jy - g.padT) });
      mctx.font = `800 100px ${fam()}`;
      const toks = words.split(/\s+/).filter(Boolean);
      const fitF = tb => {
        let best = 0;
        for (let k = 1; k <= Math.min(3, toks.length); k++) {
          const wm = Math.max(...split(toks, k).map(l => mctx.measureText(l).width)) / 100;
          best = Math.max(best, Math.min(tb.w * .94 / wm, tb.h * .92 / (1.05 + (k - 1) * 1.05)));
        }
        return best;
      };
      let ring = null, flat = null;
      for (const r of st) {
        const d = clamp(Math.min(r.w, r.h) / 8, 4, 12), tb = { x: r.x + d * 1.7, y: r.y + d * 1.5, w: r.w - d * 3.4, h: r.h - d * 3 };
        if (tb.w >= 34 && tb.h >= 16) { const F = fitF(tb); if (F >= 14 && (!ring || F > ring.F)) ring = { r, d, tb, F }; }
        const F = fitF(r);
        if (!flat || F > flat.F) flat = { r, F };
      }
      const pts = [];
      if (ring) {
        const { r, d } = ring, cx = r.x + r.w / 2, cy = r.y + r.h / 2, a = r.w / 2 - d * .6, bb = r.h / 2 - d * .6, raw = [];
        for (let i = 0; i <= 360; i++) { const tt = i / 360 * 6.2832, c = Math.cos(tt), s = Math.sin(tt); raw.push([cx + a * Math.sign(c) * Math.pow(Math.abs(c), .6), cy + bb * Math.sign(s) * Math.pow(Math.abs(s), .6)]); }
        let acc = 0; pts.push({ x: raw[0][0], y: raw[0][1] });
        for (let i = 1; i < raw.length - 4; i++) { acc += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]); if (acc >= d * 1.9) { acc = 0; pts.push({ x: raw[i][0], y: raw[i][1] }); } }
        return { mode: 'text', words, d, pts, tbox: ring.tb };
      }
      const tb = flat.r, d = clamp(Math.min(g.w, g.h) / 28, 4, 10), rr = C.rng(seed * 5 + 1);
      const inText = (x, y) => x > tb.x - d && x < tb.x + tb.w + d && y > tb.y - d && y < tb.y + tb.h + d;
      st.forEach(r => {
        const n = Math.round(clamp(r.w * r.h / (d * d * 30), 2, 20));
        for (let i = 0, tries = 0; i < n && tries < n * 6; tries++) {
          const x = r.x + d + rr() * Math.max(1, r.w - 2 * d), y = r.y + d + rr() * Math.max(1, r.h - 2 * d);
          if (!inText(x, y)) { pts.push({ x, y }); i++; }
        }
      });
      return { mode: 'text', words, d, pts, tbox: { x: tb.x, y: tb.y, w: tb.w, h: tb.h } };
    }
    function formStatic(sh) {
      let x0 = Infinity, x1 = -Infinity;
      sh.dots = sh.pts.map(p => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); return { x: p.x, y: p.y, sx: p.x, sy: p.y, cx: p.x, cy: p.y, delay: 0, dur: 1, ph: (p.x * 7.13 + p.y * 3.7) % 6.28, jar: true }; });
      sh.minX = x0; sh.maxX = x1; sh.t0 = -1e9; sh.alpha = 1; sh.fade = null; sh.formed = true; sh.span = 0;
      sh.shimT = performance.now() + 2500;
    }
    function launchShow(sh, now) {
      const r = C.rng(seed * 23 + S.goal), dots = sh.pts.slice().sort((a, b) => a.x - b.x), N = dots.length;
      const src = flies.filter(f => f.st === 'jar' || f.st === 'in').map(f => { const p = flyPos(f, now); f.st = 'gone'; return p; });
      flies.forEach(f => { if (f.st !== 'gone') f.st = 'gone'; });
      if (!N) { sh.dots = []; sh.t0 = now; sh.alpha = 1; sh.formed = true; sh.span = 0; sh.minX = sh.maxX = 0; return; }
      const minX = dots[0].x, span = Math.max(1, dots[N - 1].x - minX), slots = new Map();
      src.forEach((p, j) => slots.set(Math.min(N - 1, Math.floor((j + .5) * N / src.length)), p));
      sh.dots = dots.map((d, i) => {
        const o = { x: d.x, y: d.y, ph: r() * 6.283 }, p = slots.get(i);
        if (p) { o.jar = true; o.sx = p.x; o.sy = p.y; o.cx = G.cx + (r() - .5) * G.jW * .5; o.cy = G.jy - G.jW * (.35 + r() * .45); o.delay = r() * 260; o.dur = 1050 + r() * 380; }
        else {
          o.sx = clamp(d.x + (r() - .5) * G.w * .3, 4, G.w - 4); o.sy = G.groundY + r() * G.rowH * .35;
          o.cx = o.sx + (d.x - o.sx) * .3 + (r() - .5) * G.w * .12; o.cy = d.y + (o.sy - d.y) * .5;
          o.delay = 120 + 900 * (d.x - minX) / span + r() * 180; o.dur = 850 + r() * 380;
        }
        return o;
      });
      sh.minX = minX; sh.maxX = minX + span; sh.t0 = now; sh.alpha = 1; sh.fade = null; sh.formed = false; sh.shimT = 0;
      sh.span = Math.max(...sh.dots.map(o => o.delay + o.dur));
    }
    function drawShow(now, night) {
      const sh = show;
      if (sh.fade) {
        const k = clamp((now - sh.fade.t0) / sh.fade.dur, 0, 1);
        sh.alpha = sh.fade.from + (sh.fade.to - sh.fade.from) * k;
        if (k >= 1) { const to = sh.fade.to; sh.fade = null; if (to === 0) { show = null; return; } }
      }
      const d = sh.d, A = sh.alpha, spanX = Math.max(1, sh.maxX - sh.minX), band = Math.max(d * 4, spanX * .12);
      const shim = sh.shimT && !S.rm && now >= sh.shimT ? (now - sh.shimT) / 1100 : -1;
      let formed = true;
      const pts = [];
      for (const o of sh.dots) {
        let k = sh.t0 < -1e8 ? 1 : (now - sh.t0 - o.delay) / o.dur;
        if (k < 0) { if (!o.jar) { formed = false; continue; } k = 0; }
        if (k < 1) formed = false;
        const kk = clamp(k, 0, 1), q = C.ease.inOut(kk), m = 1 - q;
        let x = m * m * o.sx + 2 * m * q * o.cx + q * q * o.x, y = m * m * o.sy + 2 * m * q * o.cy + q * q * o.y;
        if (kk < 1) { const wv = Math.sin(q * 6.283) * d * .5 * (1 - q); x += wv; y += wv * .4; }
        let light = S.rm ? 1 : kk < 1 ? .7 + .3 * Math.sin(now * .02 + o.ph) : .8 + .2 * Math.sin(now * .0028 + o.ph);
        if (kk >= 1 && sh.t0 > -1e8) light += .6 * Math.exp(-Math.max(0, now - sh.t0 - o.delay - o.dur) / 350);
        if (shim >= 0 && shim < 1) { const wx = sh.minX - band + (spanX + band * 2) * shim, b = Math.exp(-Math.pow((x - wx) / band, 2)); light += .7 * b; y -= b * d * .4; }
        pts.push([x, y, light, A * (o.jar ? 1 : clamp(k * 3.5, 0, 1))]);
      }
      sh.formed = formed;
      if (shim >= 1) sh.shimT = formed && !S.rm ? now + 6000 : 0;
      const n = Math.max(night, .6);
      pts.forEach(([x, y, l, a]) => halo(x, y, d * (.95 + .3 * Math.min(l, 1.4)), a * Math.min(1, l) * .72, n));
      ctx.fillStyle = '#fffbd8';
      pts.forEach(([x, y, l, a]) => { if (a <= .01) return; ctx.globalAlpha = a; ell(x, y, Math.max(1.4, d * .26) * (.9 + .25 * Math.min(l, 1.4)), Math.max(1.4, d * .26) * (.9 + .25 * Math.min(l, 1.4))); ctx.fill(); });
      ctx.globalAlpha = 1;
    }
    function syncShowDom(anim) {
      const sh = show && !(show.fade && show.fade.to === 0) ? show : null;
      skyEl.hidden = !(sh && sh.mode === 'words');
      doneEl.hidden = !(sh && sh.mode === 'text');
      C.banner(false);
      if (sh && sh.mode === 'words') {
        const b = sh.box;
        Object.assign(skyEl.style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' });
        skyEl.setAttribute('aria-label', sh.words);
      }
      if (sh && sh.mode === 'text') {
        const b = sh.tbox;
        Object.assign(doneEl.style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' });
        doneEl.textContent = sh.words;
        if (C.fit(doneEl, Math.min(b.h * .92, 72), 9, true) < 11) { doneEl.hidden = true; C.banner(true); }
        doneEl.classList.remove('pop');
        if (anim && !S.rm) { void doneEl.offsetWidth; doneEl.classList.add('pop'); }
      }
    }

    // ---- The lid ----
    function cancelLid() { [E.band, E.disc].forEach(el => el && el.getAnimations().forEach(a => a.cancel())); }
    function setLid(off) { cancelLid(); lidOff = off; E.band.style.display = off ? 'none' : ''; E.disc.style.display = off ? '' : 'none'; }
    function lidHop() {
      if (S.rm || lidOff) return;
      E.band.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${n1(-.07 * G.jW)}px) rotate(-5deg)`, offset: .35 }, { transform: 'translateY(0)' }], { duration: 330, easing: 'ease-out' });
    }
    function lidPop() {
      lidOff = true;
      if (S.rm) { setLid(true); return; }
      const jw = G.jW;
      const a = E.band.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${n1(.25 * jw)}px, ${n1(-.75 * jw)}px) rotate(160deg)`, opacity: 1, offset: .55 },
        { transform: `translate(${n1(.42 * jw)}px, ${n1(-.45 * jw)}px) rotate(250deg) scale(.6)`, opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.3,.7,.5,1)', fill: 'forwards' });
      a.onfinish = () => { a.cancel(); if (lidOff) E.band.style.display = 'none'; };
      setTimeout(() => {
        if (!lidOff) return;
        E.disc.style.display = '';
        E.disc.animate([{ transform: `translate(${n1(-.2 * jw)}px, ${n1(-.8 * jw)}px) rotate(-140deg) scale(.6)`, opacity: 0 },
          { transform: 'translate(0px, 0px) rotate(8deg)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], { duration: 560, easing: 'ease-in' });
      }, 300);
    }
    function lidDrop() {
      setLid(false);
      if (S.rm) return;
      E.band.animate([{ transform: `translateY(${n1(-.9 * G.jW)}px) rotate(-30deg)`, opacity: 0 }, { transform: 'translateY(0) rotate(4deg)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], { duration: 560, easing: 'ease-in' });
    }

    // ---- Words on the window ----
    function syncRow() {
      const g = G, atGoal = S.count === S.goal;
      row.style.top = g.groundY + 'px'; row.style.height = g.rowH + 'px';
      countEl.hidden = atGoal;
      if (!atGoal) {
        countEl.style.maxWidth = Math.max(40, g.w - (g.btn + g.gap + 8) * 2) + 'px';
        countEl.textContent = t('of', { n: S.count, goal: S.goal });
        C.fit(countEl, g.rowH * .62, 9);
      }
    }
    // One step before the goal, the last firefly asks to come in. The words scale with the window, so the back row can read them.
    function placeBubble(on, anim) {
      bubble.classList.remove('show');
      if (!on) { bubble.hidden = true; return; }
      const g = G, Lp = perchL(), P = perchPt(), text = t('fireflyJar.letMeIn'), pad = 6, fsMax = clamp(g.rowH * .48, 12, 40);
      mctx.font = `800 100px ${fam()}`;
      // One line, or two when one line does not fit a small window.
      const toks = text.split(/\s+/).filter(Boolean), shapes = [[text]];
      if (toks.length > 1) shapes.push(split(toks, 2));
      const lidY = g.jy - 2.6 * g.s - 2;
      bubble.textContent = '';
      const span = bubble.appendChild(document.createElement('span'));
      for (const lines of shapes) {
        const per = Math.max(...lines.map(l => mctx.measureText(l).width)) / 100;   // the widest line, for a 1px font
        // Right of the firefly or left of it, above the lid. If neither fits, no bubble.
        const side = sd => { const x0 = sd > 0 ? P.x + Lp * .35 : pad, x1 = sd > 0 ? g.w - pad : P.x - Lp * .35; return { sd, x0, x1, fs: Math.min(fsMax, (x1 - x0) / (per + 1.35)) }; };
        span.textContent = lines.join('\n');
        for (const o of [side(1), side(-1)].sort((a, b) => b.fs - a.fs)) {
          if (o.fs < 11) continue;
          bubble.style.fontSize = o.fs.toFixed(1) + 'px';
          bubble.className = o.sd > 0 ? 'r' : 'l';
          bubble.hidden = false;
          const bw = bubble.offsetWidth, bh = bubble.offsetHeight, left = o.sd > 0 ? o.x0 : o.x1 - bw;
          const top = Math.min(P.y - Lp * .3, lidY) - bh;
          if (top < 3) continue;
          bubble.style.left = n1(left) + 'px'; bubble.style.top = n1(top) + 'px';
          if (anim && !S.rm) { void bubble.offsetWidth; bubble.classList.add('show'); }
          return;
        }
      }
      bubble.hidden = true;
    }

    // ---- Animation loop ----
    function tween(o, now) { const k = clamp((now - o.t0) / o.dur, 0, 1); return { v: o.from + (o.to - o.from) * C.ease.inOut(k), done: k >= 1 }; }
    function animD(to, dur) { if (S.rm || !dur) { aD = null; Dcur = to; paintSky(to); kick(); return; } aD = { from: Dcur, to, t0: performance.now(), dur }; kick(); }
    function animP(to, dur) { if (S.rm || !dur) { aP = null; Pcur = to; kick(); return; } aP = { from: Pcur, to, t0: performance.now(), dur }; kick(); }
    function updateGlow() { const n = flies.filter(f => f.st === 'jar' || (f.st === 'in' && f.hopped)).length; animP(Math.min(1, n / S.goal), 450); }
    function tickFlies(now) {
      flies.forEach(f => {
        if (f.fade) {
          const k = clamp((now - f.fade.t0) / f.fade.dur, 0, 1);
          f.a = f.fade.from + (f.fade.to - f.fade.from) * k;
          if (k >= 1) { if (f.fade.to === 0) f.st = 'off'; f.a = 1; f.fade = null; }
        }
        if (f.st !== 'in' && f.st !== 'out' && f.st !== 'toPerch') return;
        const k = (now - f.t0) / f.dur;
        if (f.st === 'in') {
          if (!f.hopped && k >= SPLIT) { f.hopped = true; lidHop(); tink(); jarFlashT = now; updateGlow(); }
          if (k >= 1) { f.st = 'jar'; f.flashT = now; }
        } else if (f.st === 'out') {
          if (f.viaLid && !f.hopped && k >= .25) { f.hopped = true; lidHop(); updateGlow(); }
          if (k >= 1) { f.st = 'off'; f.a = 1; }
        } else if (k >= 1) {
          f.st = 'perch';
          if (S.count === S.goal - 1) placeBubble(true, true);
        }
      });
    }
    function needLoop() {
      return !S.rm || aD || aP || aSync || flies.some(f => f.fade || f.st === 'in' || f.st === 'out' || f.st === 'toPerch') || (show && (show.fade || !show.formed));
    }
    function frame(now) {
      raf = 0;
      if (aD) { const r = tween(aD, now); Dcur = r.v; paintSky(Dcur); if (r.done) aD = null; }
      if (aP) { const r = tween(aP, now); Pcur = r.v; if (r.done) aP = null; }
      if (aSync) { const r = tween(aSync, now); sync = r.v; if (r.done) aSync = null; }
      tickFlies(now);
      draw(now);
      if (needLoop()) kick();   // (something above may have asked already)
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }

    // ---- Sounds: soft flutters, a glass tink per firefly, and a twinkly finish ----
    const PENT = [659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093];
    const flutter = () => { C.snd.noise({ freq: 4200, q: 3, dur: .09, vol: .02 }); C.snd.noise({ freq: 5200, q: 3, dur: .08, vol: .016, at: .12 }); };
    const tink = () => C.snd.bell(PENT[Math.round(clamp(S.count / S.goal, 0, 1) * (PENT.length - 1))], { vol: .05, dur: 1 });
    const backSnd = () => C.snd.tone({ f: 880, f2: 520, type: 'triangle', dur: .2, vol: .04 });
    const swell = () => [220, 277.18, 329.63].forEach((f, i) => C.snd.tone({ f, dur: 1.3, vol: .03, attack: .45, at: i * .05 }));
    const flashChord = n => [523.25, 659.25, 783.99].forEach(f => C.snd.bell(f * [1, 1.125, 1.26][n], { vol: .035, dur: .9 }));
    const popSnd = () => { C.snd.noise({ freq: 1400, q: .8, dur: .07, vol: .06 }); C.snd.tone({ f: 420, f2: 1250, dur: .14, vol: .05 }); };
    const sparkles = span => { const r = C.rng(5); for (let i = 0; i < 16; i++) C.snd.bell(PENT[3 + Math.floor(r() * 6)] * 1.5, { at: .15 + i * span / 1000 / 18, vol: .02, dur: .5 }); };
    const finalChord = () => [1046.5, 1318.51, 1567.98, 2093].forEach((f, i) => C.snd.bell(f, { at: i * .07, vol: .04, dur: 1.8 }));
    const softChime = () => [1318.51, 1567.98].forEach((f, i) => C.snd.bell(f, { at: i * .1, vol: .035, dur: 1 }));

    // ---- Moving one step ----
    function drawStatic() {
      turn++;
      const now = performance.now(), c = S.count, goal = S.goal, atGoal = c === goal;
      aD = aP = aSync = null; sync = 0; hush = 0; flashT = -1e9; jarFlashT = -1e9;
      flies.forEach((f, i) => { f.fade = null; f.flashT = 0; f.a = 1; f.st = atGoal ? 'gone' : i < c ? 'jar' : (c === goal - 1 && c > 0 && i === goal - 1) ? 'perch' : 'off'; });
      setLid(atGoal);
      Dcur = Dof(c); Pcur = atGoal ? .22 : c / goal;
      paintSky(Dcur);
      if (atGoal) { show = planShow(); formStatic(show); } else show = null;
      syncShowDom(false);
      syncRow();
      placeBubble(!atGoal && c === goal - 1 && c > 0, false);
      draw(now); kick();
      if (atGoal) C.showAgain(0);
    }
    function startIn(f, from, short, now) {
      Object.assign(f, { st: 'in', from, t0: now, dur: short ? 650 : 1000, short, hopped: false, a: 1, fade: null, dir: from.x < G.cx ? 1 : -1 });
    }
    function stepIn(n) {
      const now = performance.now(), f = flies[n - 1], r = C.rng(seed * 7 + n * 13 + S.goal);
      placeBubble(false);
      syncRow();
      if (S.rm) {
        Object.assign(f, { st: 'jar', a: 0, fade: { from: 0, to: 1, t0: now, dur: 260 }, flashT: 0 });
        Pcur = n / S.goal; animD(Dof(n), 0);
        if (n === S.goal - 1) { const p = flies[S.goal - 1]; Object.assign(p, { st: 'perch', a: 0, fade: { from: 0, to: 1, t0: now, dur: 260 } }); placeBubble(true, false); }
        tink(); C.busy(100); kick(); return;
      }
      const from = (f.st === 'out' || f.st === 'in') ? flyPos(f, now) : grassPt(r);
      startIn(f, from, false, now);
      animD(Dof(n), 900);
      if (n === S.goal - 1) {
        const p = flies[S.goal - 1], pf = grassPt(r);
        Object.assign(p, { st: 'toPerch', from: pf, t0: now + 380, dur: 1000, dir: pf.x < G.cx ? 1 : -1, a: 1, fade: null });
      }
      flutter();
      C.busy(n === S.goal - 1 ? 1900 : 1050);
      kick();
    }
    function stepOut(from) {
      const now = performance.now(), f = flies[from - 1], r = C.rng(seed * 11 + from * 17), perch = flies[S.goal - 1];
      placeBubble(false);
      syncRow();
      backSnd();
      if (S.rm) {
        f.fade = { from: 1, to: 0, t0: now, dur: 220 };
        if (from === S.goal - 1) perch.fade = { from: 1, to: 0, t0: now, dur: 220 };
        Pcur = (from - 1) / S.goal; animD(Dof(from - 1), 0);
        C.busy(100); kick(); return;
      }
      if (from === S.goal - 1 && (perch.st === 'perch' || perch.st === 'toPerch')) {
        Object.assign(perch, { st: 'out', from: flyPos(perch, now), to: grassPt(r), viaLid: false, hopped: true, t0: now, dur: 900, dir: 1 });
      }
      if (f.st !== 'off' && f.st !== 'gone') {
        const inside = f.st === 'jar' || (f.st === 'in' && f.hopped), to = grassPt(r);
        Object.assign(f, { st: 'out', from: flyPos(f, now), to, viaLid: inside, hopped: false, t0: now, dur: 950, dir: to.x < G.cx ? -1 : 1, fade: null, a: 1 });
        if (!inside) updateGlow();
      }
      animD(Dof(from - 1), 800);
      C.busy(950);
      kick();
    }
    async function finale() {
      const g0 = mark(), last = flies[S.goal - 1];
      placeBubble(false);
      syncRow();
      if (S.rm) {
        const now = performance.now();
        flies.forEach(f => { f.st = 'gone'; f.fade = null; });
        setLid(true); animD(1, 0); Pcur = .22;
        show = planShow(); formStatic(show); show.alpha = 0; show.fade = { from: 0, to: 1, t0: now, dur: 450 };
        syncShowDom(false);
        finalChord(); C.showAgain(0); kick();
        return;
      }
      C.busy(6000);
      // The last firefly drops in through the lid.
      let now = performance.now();
      const short = last.st === 'perch' || last.st === 'toPerch';
      startIn(last, short || last.st === 'in' || last.st === 'out' ? flyPos(last, now) : grassPt(C.rng(seed + S.goal)), short, now);
      await sleep(last.dur);
      if (g0 !== mark()) return;
      // Night falls.
      animD(1, 650); animP(1, 500); swell();
      await sleep(650);
      if (g0 !== mark()) return;
      // They start to blink together, go dark, then flash, flash, flash.
      aSync = { from: sync, to: 1, t0: performance.now(), dur: 400 }; kick();
      await sleep(400);
      if (g0 !== mark()) return;
      hush = 1;
      await sleep(160);
      for (let n = 0; n < 3; n++) {
        if (g0 !== mark()) return;
        flashT = performance.now(); flashChord(n);
        await sleep(380);
      }
      if (g0 !== mark()) return;
      hush = 0;
      // The lid pops off, and away they go. The whole meadow joins in.
      lidPop(); popSnd();
      await sleep(200);
      if (g0 !== mark()) return;
      now = performance.now();
      show = planShow(); launchShow(show, now);
      animP(.22, 1600);
      syncShowDom(true);
      sparkles(show.span);
      kick();
      await sleep(show.span + 80);
      if (g0 !== mark()) return;
      show.shimT = performance.now();
      finalChord();
      C.showAgain(350);
    }
    function backFromGoal() {
      const now = performance.now(), goal = S.goal;
      if (S.rm) { drawStatic(); backSnd(); return; }
      aSync = null; sync = 0; hush = 0; flashT = -1e9;
      flies.forEach((f, i) => { f.flashT = 0; f.st = i < goal - 1 ? 'jar' : 'perch'; f.a = 0; f.fade = { from: 0, to: 1, t0: now, dur: 320 }; });
      setLid(false);
      if (show) show.fade = { from: show.alpha, to: 0, t0: now, dur: 350 };
      syncShowDom(false);
      animD(Dof(goal - 1), 600); animP((goal - 1) / goal, 500);
      syncRow();
      placeBubble(true, true);
      backSnd(); C.busy(700); kick();
    }
    function againAnim() {
      const now = performance.now();
      if (S.rm) { drawStatic(); softChime(); return; }
      aSync = null; sync = 0; hush = 0; flashT = -1e9;
      flies.forEach(f => { f.st = 'off'; f.fade = null; f.a = 1; f.flashT = 0; });
      lidDrop();
      if (show) show.fade = { from: show.alpha, to: 0, t0: now, dur: 500 };
      syncShowDom(false);
      animD(Dof(0), 1000); animP(0, 600);
      syncRow(); placeBubble(false);
      softChime(); C.busy(1000); kick();
    }

    // ---- Layout ----
    function layout(w, hh) {
      G = geometry(w, hh);
      dpr = Math.min(2, C.dpr() || 1);
      cv.width = Math.max(1, Math.round(w * dpr)); cv.height = Math.max(1, Math.round(hh * dpr));
      win.style.setProperty('--btn-bottom', n1(G.btnBottom) + 'px');
      build();
      drawStatic();
    }

    return {
      round() { seed = C.seed(); makeFlies(); },
      layout,
      render(o) {
        if (o.reason === 'again') { againAnim(); return; }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0) { if (o.to === S.goal) finale(); else stepIn(o.to); }
        else if (o.from === S.goal) backFromGoal();
        else stepOut(o.from);
      },
      bump(dir) { if (dir > 0 && show && show.formed) { if (!S.rm) { show.shimT = performance.now(); kick(); } softChime(); } },
      theme() { paintSky(Dcur); draw(performance.now()); kick(); },
      motion() { drawStatic(); },
      state() {
        const sh = show && !(show.fade && show.fade.to === 0) ? show : null;
        return { inJar: flies.filter(f => f.st === 'jar').length, perch: flies.some(f => f.st === 'perch'), night: +Dcur.toFixed(3), lid: lidOff ? 'off' : 'on', painted: sh && sh.mode === 'words' ? sh.words : '' };
      }
    };
  }
});
