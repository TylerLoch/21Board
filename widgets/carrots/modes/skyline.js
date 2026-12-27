/*
 * Skyline.
 * One numbered tower for each class, side by side under one cloud line. A crane stands on the class's tower.
 * Any tap on the window adds a floor to the crane's tower, so the teacher never has to aim. Tap a tower's number
 * (or press 1 to 8) to move the crane. The towers are numbered, so there is nothing to name.
 * Sleepy clouds wake up as their tower gets close. At the goal the spire tickles its cloud, the windows light a
 * winking smiley, fireworks pop, and the street says the reward. New tower launches the finished one like a rocket and leaves a gold star on
 * its lobby, so the rivalry keeps score.
 * Each tower's floors and stars are what the mode keeps: { active, floors, stars }. The active tower's own floors are the count.
 */
Carrots.mode({
  key: 'skyline',
  again: 'skyline.newTower',
  css: `
    /* ---- Skyline ---- */
    :root {
      --sky-0: #4aa6ea; --sky-1: #8ccdf6; --sky-2: #e2f4fe; --far: #bcd8ee; --far-win: #d6e9f7;
      --cloud: #ffffff; --cloud-sh: #d8e7f4; --cloud-ink: #34405f; --blush: #ff9db3;
      --sun: #ffd23f; --sun-ray: #ffe58c; --rays: #ffffff; --rays-a: .7;
      --glass: #d8efff; --lit: #ffe58a; --glow: #ffe45c; --off: #2f3b5a;
      --plaza: #ebe5d9; --curb: #cdc3b0; --plaza-line: #ddd5c6; --ink: #283044;
      --crane: #f6b81d; --crane-ink: #7d5500; --weight: #8d93a0; --tank: #9f6d45; --tank-ink: #6d4527;
      --gold: #ffcc2e; --gold-ink: #b07a00; --ring: #ffd12e; --dust: rgba(255, 255, 255, .9); --neutral: #dfe9f2;
    }
    :root[data-dark="1"] {
      --sky-0: #0b1130; --sky-1: #18204d; --sky-2: #2b2d5c; --far: #151a3b; --far-win: #7d6f52;
      --cloud: #767ca6; --cloud-sh: #5d6390; --cloud-ink: #191c33; --blush: #ff8fb0;
      --sun: #f3edd2; --sun-ray: #f3edd2; --rays: #fff6d0; --rays-a: .28;
      --glass: #283052; --lit: #ffd36b; --glow: #fff0a3; --off: #141831;
      --plaza: #23252d; --curb: #363946; --plaza-line: #2c2f39; --ink: #eef0f6;
      --crane: #e2a516; --crane-ink: #4f3600; --weight: #5f6472; --tank: #6f4c31; --tank-ink: #3e2918;
      --gold: #ffcf3a; --gold-ink: #a26f00; --ring: #ffd23f; --dust: rgba(200, 205, 235, .5); --neutral: #1c2244;
    }
    #win { background: linear-gradient(180deg, var(--sky-0) 0%, var(--sky-1) 30%, var(--sky-2) 100%); }
    #city { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
    #lobs { position: absolute; inset: 0; pointer-events: none; z-index: 5; }
    .lob {
      position: absolute; display: block; box-sizing: border-box; margin: 0; padding: 0 2px; border: 0; border-radius: 0;
      background: transparent; color: #fff; font-weight: 850; text-align: center; white-space: nowrap; overflow: hidden;
      cursor: pointer; pointer-events: auto; text-shadow: 0 1px 2px rgba(0, 0, 0, .35); font-variant-numeric: tabular-nums;
    }
    .lob.on { color: #fff6c4; }
    .lob:focus-visible { outline: 3px solid var(--ring); outline-offset: -3px; }
    #row { position: absolute; left: 0; right: 0; bottom: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; z-index: 6; }
    #count, #cheer {
      box-sizing: border-box; white-space: nowrap; overflow: hidden; text-align: center; font-weight: 850; color: var(--ink);
      font-variant-numeric: tabular-nums; letter-spacing: -.01em;
    }
    #count .badge {
      display: inline-block; min-width: 1.3em; padding: 0 .3em; margin-right: .32em; border-radius: 999px; box-sizing: border-box;
      color: #fff; text-align: center; line-height: 1.28em; vertical-align: .02em;
    }
    #cheer { white-space: normal; line-height: 1.14; overflow-wrap: normal; word-break: normal; text-wrap: balance; }
    #count[hidden], #cheer[hidden] { display: none; }
    #cheer.pop { animation: cheerIn .55s cubic-bezier(.2, .9, .3, 1.3) both; }
    @keyframes cheerIn { from { transform: scale(.4); opacity: 0; } to { transform: none; opacity: 1; } }

    .w { transition: fill .22s; }
    .w { fill: var(--glass); }
    .w.lit { fill: var(--lit); }
    .w.glow { fill: var(--glow); }
    .w.off { fill: var(--off); }
    .tface .eye { transform-box: fill-box; transform-origin: center; }
    .tface .halo { opacity: .22; }
    [data-dark="1"] .tface .halo { opacity: .4; }
    .tower.done .tface .eyeL { animation: wink 5.2s 1.4s infinite; }
    @keyframes wink { 0%, 88%, 100% { transform: scaleY(1); } 92% { transform: scaleY(.08); } }
    .w.tw { animation: twk .32s ease-in-out 4 alternate; }
    @keyframes twk { to { fill: var(--glow); } }
    .hid { visibility: hidden; }
    .zz { animation: zz 3.4s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
    @keyframes zz { 0%, 100% { transform: translate(0, 0); opacity: .45; } 50% { transform: translate(8%, -30%); opacity: .9; } }
    .cloud.eager .cin { animation: bob 1.5s ease-in-out infinite; }
    @keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-5%); } }
    .cin { transform-box: fill-box; transform-origin: 50% 100%; }
    .flag { animation: flag 1.1s ease-in-out infinite alternate; transform-box: fill-box; transform-origin: 0 50%; }
    @keyframes flag { from { transform: scaleX(1) skewY(0deg); } to { transform: scaleX(.82) skewY(6deg); } }
    .rays { animation: spin 48s linear infinite; transform-box: fill-box; transform-origin: center; }
    .sunrays { animation: spin 70s linear infinite; transform-box: fill-box; transform-origin: center; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .spark { animation: twinkle 1.9s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
    .nst { animation: twinkle 3.6s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
    @keyframes twinkle { 0%, 100% { transform: scale(.6); opacity: .5; } 50% { transform: scale(1); opacity: 1; } }
    .flame { animation: flick .14s steps(2) infinite; transform-box: fill-box; transform-origin: 50% 0; }
    @keyframes flick { 50% { transform: scale(.86, 1.18); } }
    body.rm .w, body.rm .tower.done .tface .eyeL, body.rm .w.tw, body.rm .zz, body.rm .cloud.eager .cin, body.rm .flag,
    body.rm .rays, body.rm .sunrays, body.rm .spark, body.rm .nst, body.rm .flame, body.rm #cheer.pop { animation: none; transition: none; }
  `,
  html: `
    <svg id="city" aria-hidden="true">
      <g id="skyL"></g><g id="burstL"></g><g id="farL"></g><g id="streetL"></g><g id="towersL"></g><g id="craneL"></g>
      <g id="launchL"></g><g id="cloudsL"></g><g id="fxL"></g>
    </svg>
    <div id="lobs"></div>
    <div id="row"><div id="count"></div><div id="cheer" hidden></div></div>
  `,
  start(C) {
    'use strict';
    const { S, t, h, clamp, sleep } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('city'), lobsEl = $('lobs'), countEl = $('count'), cheerEl = $('cheer');
    const E = {}; ['skyL', 'burstL', 'farL', 'streetL', 'towersL', 'craneL', 'launchL', 'cloudsL', 'fxL'].forEach(id => E[id] = $(id));
    const N = clamp(parseInt(C.opt('towers'), 10) || 6, 1, 8);
    let towers = [], A = 0, G = {}, switching = null, craneTw = null, craneOn = false, timers = [];
    let turn = 0;   // goes up at each redraw: an ending that still plays stops
    const n1 = v => Math.round(v * 10) / 10;
    const R = (x, y, w, hh, fill, extra = '') => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(Math.max(0, w))}" height="${n1(Math.max(0, hh))}" fill="${fill}" ${extra}/>`;
    const later = (ms, fn) => timers.push(setTimeout(fn, ms));   // (a redraw clears them)
    const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

    // ---- Colors: one for each tower. The towers without the crane are a little softer. ----
    const PAL = {
      light: ['#ff6f61', '#22b3a1', '#e3a516', '#8b78ee', '#3d9df5', '#4dbd60', '#f0659f', '#6f7f9c'],
      dark: ['#d95b50', '#1a9a8a', '#c48d12', '#7462d6', '#2f83d6', '#3ea551', '#cf528b', '#5f6e8b']
    };
    const mix = (a, b, k) => { const p = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)); const P = p(a), Q = p(b); return '#' + P.map((v, i) => Math.round(v + (Q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
    function col(i, full) {
      const dark = C.dark();
      let base = PAL[dark ? 'dark' : 'light'][i % 8];
      if (!full && i !== A) base = mix(base, dark ? '#1c2244' : '#dfe9f2', .26);
      return { body: base, side: mix(base, '#000000', .2), ledge: mix(base, '#000000', .1), lobby: mix(base, '#000000', .34), awn: mix(base, '#ffffff', .32), roof: mix(base, '#ffffff', .16) };
    }
    const label = i => String(i + 1);
    // Every tower, as it's kept. floors and stars can come from a file.
    const int = (v, hi) => (Number.isInteger(v) && v > 0 ? Math.min(v, hi) : 0), list = v => (Array.isArray(v) ? v : []);
    function load() {
      const k = C.kept(), floors = list(k.floors), stars = list(k.stars);
      towers = Array.from({ length: N }, (_, i) => ({ n: int(floors[i], S.goal), stars: int(stars[i], 999) }));
      A = int(k.active, N - 1);
      towers[A].n = S.count;
    }
    // Towers past the last one shown keep what they had, in case there are more again.
    function toKeep() {
      const k = C.kept(), all = (key, of) => towers.map(of).concat(list(k[key]).slice(N, 8).map(v => int(v, 1000)));
      return { active: A, floors: all('floors', T => T.n), stars: all('stars', T => T.stars) };
    }

    // ---- Where everything sits ----
    function geometry(w, hh) {
      const cs = getComputedStyle(win);
      const btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      const n = towers.length;
      const rowH = Math.round(clamp(Math.max(btn + gap * 1.4, hh * .13), 30, 132));
      const baseY = hh - rowH, sceneH = baseY;
      const side = clamp(w * .035, 6, 44);
      const slot = (w - side * 2) / n;
      const tw = Math.min(slot * .76, sceneH * .36, 300);
      const tx = towers.map((_, i) => side + slot * (i + .5) - tw / 2);
      const Lh = clamp(sceneH * .115, 15, 88);
      const ab = Lh * .26 * .4 >= 2.6 ? Lh * .26 : Math.max(2, Lh * .12);
      const groundTop = baseY - Lh;
      // The cloud line sits low enough for the spire and fireworks above it, and no lower.
      const hc = clamp(Math.min(slot * .42, sceneH * .11), 9, 110);
      const lineY = hc + Math.min(sceneH * .2, Math.max(w * .16, hc * 1.4));
      const cw = Math.min(slot * 1.02, Math.max(tw * 1.5, hc * 3));
      const fh = (groundTop - lineY) / S.goal;
      const sideW = Math.max(1, tw * .09), face = tw - sideW;
      const strip = fh < 5.5 || face < 14;
      const cols = strip ? 1 : (face < 26 ? 2 : clamp(Math.round(face * .86 / Math.max(10, fh * .85)), 3, 5));
      const cellW = face * .86 / cols;
      const par = clamp(fh * .16, 1.5, 7);
      const ch = Math.max(8, Math.min(tw * .9, sceneH * .2, (lineY + fh - par - 2) / 1.16));
      const starR = clamp(tw * .15, 3.5, 26);
      const nTop = clamp((lineY - hc) * .42, starR + 3, Math.max(starR + 3, lineY - hc - starR * 1.2));
      return { w, h: hh, btn, gap, rowH, baseY, sceneH, side, slot, tw, tx, Lh, ab, groundTop, lineY, hc, cw, fh, sideW, face, strip, cols, cellW, par, ch, starR, nTop, tankW: tw * .2 };
    }
    const roofTop = (i, n = towers[i].n) => G.groundTop - n * G.fh - (n > 0 ? G.par : 0);
    const cxOf = i => G.tx[i] + G.tw / 2;

    const litAt = (i, f, c) => ((((i + 3) * 73856093) ^ ((f + 7) * 19349663) ^ ((c + 11) * 83492791)) >>> 0) % 100 < 62;

    // ---- Drawing ----
    function floorSvg(i, f, c, mode) {
      const g = G, x = g.tx[i], w = g.tw, fh = g.fh, y = g.groundTop - (f + 1) * fh;
      let o = `<g class="floor" data-f="${f}">` + R(x, y, w, fh + .6, c.body) + R(x + w - g.sideW, y, g.sideW, fh + .6, c.side);
      if (fh >= 7) o += R(x, y + fh - Math.max(1, fh * .07), w, Math.max(1, fh * .07), c.ledge);
      const dark = C.dark();
      // At the goal the windows behind the tower's face go dark for good, so the face reads clearly.
      const fb = mode === 'norm' ? null : faceBox(i), under = fb && y + fh * .72 > fb[0] && y + fh * .2 < fb[1] ? (mode === 'goal' ? ' under hid' : ' under') : '';
      if (g.strip) {
        const cls = (mode === 'goal' ? 'w off' : (dark && litAt(i, f, 0) ? 'w lit' : 'w')) + under;
        o += R(x + g.face * .08, y + fh * .28, g.face * .84, Math.max(1, fh * .42), '', `class="${cls}"`);
      } else {
        const ww = g.cellW * .64, wh = fh * .52, rx = n1(Math.min(ww, wh) * .14);
        for (let k = 0; k < g.cols; k++) {
          let cls = 'w';
          if (mode === 'goal') cls += ' off';
          else if (dark && litAt(i, f, k)) cls += ' lit';
          cls += under;
          o += R(x + g.face * .07 + g.cellW * k + (g.cellW - ww) / 2, y + fh * .2, ww, wh, '', `class="${cls}" rx="${rx}"`);
        }
      }
      return o + '</g>';
    }
    function starPath(r, fill = 'var(--gold)', stroke = 'var(--gold-ink)') {
      let d = '';
      for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * .46 : r; d += (k ? 'L' : 'M') + n1(Math.cos(a) * rr) + ',' + n1(Math.sin(a) * rr); }
      return `<path d="${d}Z" fill="${fill}" stroke="${stroke}" stroke-width="${n1(Math.max(.6, r * .12))}" stroke-linejoin="round"/>`;
    }
    const spark4 = r => `<path d="M0,${n1(-r)} Q${n1(r * .16)},${n1(-r * .16)} ${n1(r)},0 Q${n1(r * .16)},${n1(r * .16)} 0,${n1(r)} Q${n1(-r * .16)},${n1(r * .16)} ${n1(-r)},0 Q${n1(-r * .16)},${n1(-r * .16)} 0,${n1(-r)}Z" fill="var(--glow)"/>`;
    function spireSvg(i, c, hidden) {
      const g = G, x = cxOf(i), w = g.tw, base = g.lineY - g.par, span = base - g.nTop;
      const t1w = w * .58, t1h = span * .16, t2w = w * .32, t2h = span * .13, nb = Math.max(2, w * .1), top = base - t1h - t2h;
      let o = `<g class="spire${hidden ? ' hid' : ''}">`;
      o += R(x - t1w / 2, base - t1h, t1w, t1h + .5, c.roof) + R(x + t1w / 2 - t1w * .14, base - t1h, t1w * .14, t1h + .5, c.side);
      o += R(x - t2w / 2, top, t2w, t2h + .5, c.body) + R(x + t2w / 2 - t2w * .16, top, t2w * .16, t2h + .5, c.side);
      o += `<path d="M${n1(x - nb / 2)},${n1(top + .5)} L${n1(x)},${n1(g.nTop)} L${n1(x + nb / 2)},${n1(top + .5)}Z" fill="${c.awn}" stroke="${c.side}" stroke-width="${n1(Math.max(.6, nb * .08))}"/>`;
      const fl = Math.min(w * .3, (g.lineY - g.hc - g.nTop) * .55), fy = g.nTop + g.starR * 1.25;
      if (fl >= 5) o += `<path class="flag" d="M${n1(x)},${n1(fy)} L${n1(x + fl)},${n1(fy + fl * .28)} L${n1(x)},${n1(fy + fl * .56)}Z" fill="${c.body}" stroke="${c.side}" stroke-width="${n1(Math.max(.6, fl * .05))}" stroke-linejoin="round"/>`;
      o += `<g transform="translate(${n1(x)} ${n1(g.nTop)})">${starPath(g.starR)}</g>`;
      return o + '</g>';
    }
    // At the goal the tower's lights go out, and a big glowing face lights up under the cloud.
    function faceGeo(i) {
      const g = G, fw = g.face * .86, fhh = Math.min(fw * .8, (g.groundTop - g.lineY) * .5), sw = Math.max(1.6, fhh * .11);
      return { cx: g.tx[i] + g.face / 2, cy: g.lineY + g.par + fhh * .55, fw, fhh, sw, out: Math.max(1.2, sw * .45) };
    }
    // The face's height on the tower, glow included.
    const faceBox = i => { const F = faceGeo(i); return [F.cy - F.fhh * .33 - F.out * 3.4, F.cy + F.fhh * .29 + F.sw / 2 + F.out * 2.4]; };
    function towerFace(i, hidden) {
      const { cx, cy, fw, fhh, sw, out } = faceGeo(i);
      const ex = fw * .23, ey = -fhh * .16, erx = fw * .095, ery = fhh * .17;
      const smile = `M${n1(-fw * .3)},${n1(fhh * .08)} Q0,${n1(fhh * .5)} ${n1(fw * .3)},${n1(fhh * .08)}`;
      const eyes = (pad, fill, cls) => [-1, 1].map(sd => `<g class="eye${cls && sd < 0 ? ' eyeL' : ''}"><ellipse cx="${n1(sd * ex)}" cy="${n1(ey)}" rx="${n1(erx + pad)}" ry="${n1(ery + pad)}" fill="${fill}"/></g>`).join('');
      return `<g class="tface${hidden ? ' hid' : ''}" transform="translate(${n1(cx)} ${n1(cy)})"><g class="tfin">` +
        `<g class="halo">${eyes(out * 2.4, 'var(--glow)')}<path d="${smile}" fill="none" stroke="var(--glow)" stroke-width="${n1(sw + out * 4.8)}" stroke-linecap="round"/></g>` +
        `${eyes(out, 'var(--off)')}<path d="${smile}" fill="none" stroke="var(--off)" stroke-width="${n1(sw + out * 2)}" stroke-linecap="round"/>` +
        `${eyes(0, 'var(--glow)', true)}<path d="${smile}" fill="none" stroke="var(--glow)" stroke-width="${n1(sw)}" stroke-linecap="round"/></g></g>`;
    }
    function tankSvg(x, y, tw) {
      const bw = tw, bh = tw * .8, leg = tw * .4, lw = n1(Math.max(.7, tw * .07));
      return `<g class="tank"><path d="M${n1(x + bw * .15)},${n1(y)} L${n1(x + bw * .25)},${n1(y - leg)} M${n1(x + bw * .85)},${n1(y)} L${n1(x + bw * .75)},${n1(y - leg)}" stroke="var(--tank-ink)" stroke-width="${lw}"/>` +
        R(x, y - leg - bh, bw, bh, 'var(--tank)', `rx="${n1(bw * .12)}" stroke="var(--tank-ink)" stroke-width="${lw}"`) +
        `<path d="M${n1(x - bw * .06)},${n1(y - leg - bh)} L${n1(x + bw / 2)},${n1(y - leg - bh - bw * .42)} L${n1(x + bw * 1.06)},${n1(y - leg - bh)}Z" fill="var(--tank-ink)"/></g>`;
    }
    // Wins: gold stars on the lobby's awning.
    function awningStars(i, total, hideLast) {
      const g = G, r = g.ab * .4;
      if (!total || r < 2.6) return '';
      const sp = r * 2.35, fit = Math.max(1, Math.floor(g.tw * .92 / sp)), y = g.groundTop + g.ab / 2, cx = cxOf(i);
      const shown = total <= fit ? total : Math.max(1, fit - 1), more = total - shown, slots = shown + (more ? 1 : 0);
      let o = '';
      for (let k = 0; k < shown; k++) {
        const x = cx - (slots - 1) * sp / 2 + k * sp, last = k === shown - 1 && !more;
        o += `<g class="awstar${last && hideLast ? ' hid newstar' : ''}" data-k="${k}" transform="translate(${n1(x)} ${n1(y)})">${starPath(r)}</g>`;
      }
      if (more) o += `<text x="${n1(cx - (slots - 1) * sp / 2 + shown * sp)}" y="${n1(y)}" text-anchor="middle" dominant-baseline="central" font-size="${n1(r * 1.9)}" font-weight="800" fill="#fff" style="font-family:var(--font)">+${more}</text>`;
      return o;
    }
    function towerSvg(i, pre) {
      const g = G, T = towers[i], n = T.n, active = i === A, done = n >= S.goal, c = col(i);
      const x = g.tx[i], w = g.tw, mode = done ? (pre && active ? 'pre' : 'goal') : 'norm';
      let o = `<g class="tower${active ? ' on' : ''}${mode === 'goal' ? ' done' : ''}" data-i="${i}"><g class="body">`;
      for (let f = 0; f < n; f++) o += floorSvg(i, f, c, mode);
      const top = g.groundTop - n * g.fh;
      if (n > 0) o += R(x - w * .02, top - g.par, w * 1.04, g.par + .5, c.roof);
      if (done) o += spireSvg(i, c, pre && active) + towerFace(i, pre && active);
      else if (!active && g.tankW >= 6) o += tankSvg(x + w * .58, roofTop(i), g.tankW);
      o += '</g><g class="lobby">';
      o += R(x, g.groundTop, w, g.Lh, c.lobby) + R(x + w - g.sideW, g.groundTop, g.sideW, g.Lh, mix(c.lobby, '#000000', .2));
      o += R(x - w * .03, g.groundTop, w * 1.06, g.ab, c.awn);
      o += awningStars(i, T.stars + (done ? 1 : 0), pre && active && done);
      if (active) { const sw = Math.max(2, g.Lh * .07); o += R(x + sw / 2, g.groundTop + g.ab + sw / 2, w - sw, g.Lh - g.ab - sw, 'none', `stroke="var(--ring)" stroke-width="${n1(sw)}" rx="${n1(sw)}"`); }
      return o + '</g></g>';
    }
    // The crane, drawn around the spot where it stands on the roof. dir 1 points its arm right.
    function craneSvg(s, dir, tw, c) {
      const mx = -dir * tw * .26, mw = Math.max(2, s * .1), top = -s, jy = -s * .84, jt = Math.max(1.5, s * .075);
      const jEnd = mx + dir * s * 1.0, cEnd = mx - dir * s * .34, lw = n1(Math.max(.6, s * .02)), ink = 'var(--crane-ink)', fill = 'var(--crane)';
      let o = R(mx - mw / 2, top, mw, s, fill, `stroke="${ink}" stroke-width="${lw}"`);
      let z = `M${n1(mx - mw / 2)},0`;
      for (let y = 0, k = 0; y - mw * 1.1 > top - .1; y -= mw * 1.1, k++) z += ` L${n1(mx + (k % 2 ? -mw / 2 : mw / 2))},${n1(y - mw * 1.1)}`;
      o += `<path d="${z}" fill="none" stroke="${ink}" stroke-width="${lw}"/>`;
      const x0 = Math.min(jEnd, cEnd), x1 = Math.max(jEnd, cEnd);
      o += R(x0, jy - jt / 2, x1 - x0, jt, fill, `stroke="${ink}" stroke-width="${lw}"`);
      let jz = '';
      const seg = jt * 1.4;
      for (let k = 0; k * seg < Math.abs(jEnd - mx) - seg * .5; k++) { const xa = mx + dir * k * seg; jz += `M${n1(xa)},${n1(jy + (k % 2 ? -jt / 2 : jt / 2))} L${n1(xa + dir * seg)},${n1(jy + (k % 2 ? jt / 2 : -jt / 2))} `; }
      if (jz) o += `<path d="${jz}" stroke="${ink}" stroke-width="${lw}" fill="none"/>`;
      const py = top - s * .16;
      o += `<path d="M${n1(mx - mw * .45)},${n1(jy - jt / 2)} L${n1(mx)},${n1(py)} L${n1(mx + mw * .45)},${n1(jy - jt / 2)} M${n1(mx)},${n1(py)} L${n1(jEnd - dir * s * .06)},${n1(jy - jt / 2)} M${n1(mx)},${n1(py)} L${n1(cEnd + dir * s * .05)},${n1(jy - jt / 2)}" fill="none" stroke="${ink}" stroke-width="${n1(lw * 1.4)}" stroke-linejoin="round"/>`;
      const cwW = s * .15, cwH = s * .17;
      o += R(cEnd + (dir > 0 ? s * .01 : -s * .01 - cwW), jy + jt / 2, cwW, cwH, 'var(--weight)', `stroke="${ink}" stroke-width="${lw}"`);
      const cabW = s * .15, cabH = s * .13, cabX = dir > 0 ? mx + mw / 2 : mx - mw / 2 - cabW;
      o += R(cabX, jy + jt / 2, cabW, cabH, fill, `stroke="${ink}" stroke-width="${lw}"`) + R(cabX + cabW * .2, jy + jt / 2 + cabH * .2, cabW * .6, cabH * .45, 'var(--glass)');
      // The hook hangs over the middle of the tower, carrying the next floor.
      const hy = jy + s * .42, bw = Math.min(tw * .5, s * .45), bh = Math.max(2, s * .1);
      o += `<path d="M0,${n1(jy + jt / 2)} V${n1(hy - bh * .9)} M0,${n1(hy - bh * .9)} L${n1(-bw * .38)},${n1(hy)} M0,${n1(hy - bh * .9)} L${n1(bw * .38)},${n1(hy)}" stroke="${ink}" stroke-width="${lw}" fill="none"/>`;
      o += R(-bw / 2, hy, bw, bh, c.body, `stroke="${c.side}" stroke-width="${lw}"`);
      return o;
    }
    function cloudShape(cw, hc) {
      const c = 'var(--cloud)';
      return R(-cw / 2, -hc * .5, cw, hc * .5, c, `rx="${n1(hc * .22)}"`) +
        `<circle cx="${n1(-cw * .25)}" cy="${n1(-hc * .5)}" r="${n1(hc * .34)}" fill="${c}"/><circle cx="0" cy="${n1(-hc * .62)}" r="${n1(hc * .38)}" fill="${c}"/><circle cx="${n1(cw * .25)}" cy="${n1(-hc * .5)}" r="${n1(hc * .32)}" fill="${c}"/>` +
        R(-cw / 2 + hc * .12, -hc * .13, cw - hc * .24, hc * .13, 'var(--cloud-sh)', `rx="${n1(hc * .06)}"`);
    }
    // Each tower's cloud sleeps until its tower is halfway, watches it after that, and laughs at the goal.
    const faceOf = i => { const n = towers[i].n, g = S.goal; if (n >= g) return 'happy'; if (n === g - 1 && n > 0) return 'eager'; if (n / g >= .5) return 'awake'; return 'sleep'; };
    function faceSvg(kind, cw, hc) {
      const ex = cw * .13, ey = -hc * .47, e = Math.max(1.1, hc * .085), ink = 'var(--cloud-ink)', lw = n1(Math.max(.8, hc * .05));
      const pair = fn => fn(-ex) + fn(ex);
      if (kind === 'sleep') {
        let o = `<path d="${pair(x => `M${n1(x - e)},${n1(ey)} q${n1(e)},${n1(e * .9)} ${n1(e * 2)},0 `)}" fill="none" stroke="${ink}" stroke-width="${lw}" stroke-linecap="round"/>`;
        o += `<ellipse cx="0" cy="${n1(-hc * .24)}" rx="${n1(e * .42)}" ry="${n1(e * .32)}" fill="${ink}" opacity=".7"/>`;
        if (hc * .32 >= 9) o += `<text class="zz" x="${n1(cw * .3)}" y="${n1(-hc * .66)}" font-size="${n1(hc * .32)}" font-weight="800" fill="${ink}" opacity=".6" style="font-family:var(--font)">z</text>`;
        return o;
      }
      if (kind === 'awake') return pair(x => `<ellipse cx="${n1(x)}" cy="${n1(ey + e * .25)}" rx="${n1(e * .7)}" ry="${n1(e * .95)}" fill="${ink}"/>`) +
        `<path d="M${n1(-e)},${n1(-hc * .25)} q${n1(e)},${n1(e * .8)} ${n1(e * 2)},0" fill="none" stroke="${ink}" stroke-width="${lw}" stroke-linecap="round"/>`;
      if (kind === 'eager') return pair(x => `<ellipse cx="${n1(x)}" cy="${n1(ey)}" rx="${n1(e * .95)}" ry="${n1(e * 1.25)}" fill="${ink}"/><circle cx="${n1(x + e * .3)}" cy="${n1(ey + e * .2)}" r="${n1(e * .36)}" fill="#fff"/>`) +
        `<ellipse cx="0" cy="${n1(-hc * .2)}" rx="${n1(e * .55)}" ry="${n1(e * .72)}" fill="${ink}"/>`;
      return `<path d="${pair(x => `M${n1(x - e)},${n1(ey + e * .45)} q${n1(e)},${n1(-e * 1.4)} ${n1(e * 2)},0 `)}" fill="none" stroke="${ink}" stroke-width="${n1(lw * 1.15)}" stroke-linecap="round"/>` +
        pair(x => `<ellipse cx="${n1(x * 1.55)}" cy="${n1(-hc * .28)}" rx="${n1(e * .9)}" ry="${n1(e * .55)}" fill="var(--blush)" opacity=".75"/>`) +
        `<path d="M${n1(-e * 1.25)},${n1(-hc * .28)} q${n1(e * 1.25)},${n1(e * 1.9)} ${n1(e * 2.5)},0 Z" fill="${ink}"/>`;
    }
    function cloudsSvg(pre) {
      const g = G, y = g.lineY, hc = g.hc;
      let o = R(-10, y - hc * .42, g.w + 20, hc * .42, 'var(--cloud)');
      for (let x = -hc * .2, k = 0; x < g.w + hc * .4; x += hc * .62, k++) o += `<circle cx="${n1(x)}" cy="${n1(y - hc * .42)}" r="${n1(hc * (.3 + ((k * 37) % 7) / 7 * .14))}" fill="var(--cloud)"/>`;
      o += R(-10, y - hc * .13, g.w + 20, hc * .13, 'var(--cloud-sh)');
      towers.forEach((_, i) => {
        const kind = pre && i === A ? 'eager' : faceOf(i);
        o += `<g class="cloud ${kind}" data-i="${i}" transform="translate(${n1(cxOf(i))} ${n1(y)})"><g class="cin">${cloudShape(g.cw, hc)}<g class="face">${faceSvg(kind, g.cw, hc)}</g></g></g>`;
      });
      return o;
    }
    function setFace(i, kind) {
      const cl = E.cloudsL.querySelector(`.cloud[data-i="${i}"]`);
      if (!cl) return;
      cl.setAttribute('class', 'cloud ' + kind);
      cl.querySelector('.face').innerHTML = faceSvg(kind, G.cw, G.hc);
    }
    function skySvg() {
      const g = G, dark = C.dark(), r = clamp(g.hc * .62, 7, 90), x = g.w - g.side - r * 1.4, y = g.lineY - g.hc * .78;
      let o = '';
      if (dark) {
        const rr = C.rng(11);
        for (let k = 0; k < 26; k++) {
          const sx = rr() * g.w, sy = rr() * (g.lineY + g.sceneH * .3), sr = .7 + rr() * 1.3;
          o += `<circle class="nst" style="animation-delay:${n1(rr() * 3)}s" cx="${n1(sx)}" cy="${n1(sy)}" r="${n1(sr)}" fill="#fff" opacity=".8"/>`;
        }
        o += `<path transform="translate(${n1(x)} ${n1(y)}) rotate(-20)" d="M0,${n1(-r)} A${n1(r)},${n1(r)} 0 1 0 0,${n1(r)} A${n1(r * .78)},${n1(r)} 0 1 1 0,${n1(-r)}Z" fill="var(--sun)"/>`;
      } else {
        let rays = '';
        for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; rays += `<path d="M${n1(Math.cos(a - .1) * r * 1.2)},${n1(Math.sin(a - .1) * r * 1.2)} L${n1(Math.cos(a) * r * 1.65)},${n1(Math.sin(a) * r * 1.65)} L${n1(Math.cos(a + .1) * r * 1.2)},${n1(Math.sin(a + .1) * r * 1.2)}Z" fill="var(--sun-ray)"/>`; }
        // The sun sits behind the clouds, so its rays never poke out under them.
        o += `<clipPath id="sunClip"><rect x="0" y="0" width="${n1(g.w)}" height="${n1(g.lineY - g.hc * .2)}"/></clipPath>`;
        o += `<g clip-path="url(#sunClip)"><g transform="translate(${n1(x)} ${n1(y)})"><g class="sunrays">${rays}</g><circle r="${n1(r)}" fill="var(--sun)"/></g></g>`;
      }
      return o;
    }
    function farSvg() {
      const g = G, rr = C.rng(5), dark = C.dark();
      let o = '', x = -4;
      while (x < g.w) {
        const bw = Math.max(8, g.tw * (.35 + rr() * .45)), bh = g.sceneH * (.1 + rr() * .2);
        o += R(x, g.baseY - bh, bw, bh + 1, 'var(--far)');
        if (dark && bw > 14) for (let k = 0; k < 4; k++) if (rr() < .55) o += R(x + bw * (.2 + rr() * .55), g.baseY - bh * (.25 + rr() * .6), Math.max(1.5, bw * .1), Math.max(1.5, bw * .1), 'var(--far-win)');
        x += bw + Math.max(2, g.tw * .06);
      }
      return o;
    }
    function streetSvg() {
      const g = G, curb = Math.max(2, g.rowH * .07);
      let o = R(0, g.baseY, g.w, g.rowH, 'var(--plaza)') + R(0, g.baseY, g.w, curb, 'var(--curb)');
      const step = Math.max(24, g.rowH * 1.3);
      for (let x = step / 2; x < g.w; x += step) o += `<path d="M${n1(x)},${n1(g.baseY + curb)} V${n1(g.h)}" stroke="var(--plaza-line)" stroke-width="${n1(Math.max(1, g.rowH * .03))}"/>`;
      return o;
    }
    function burstSvg(pre) {
      const g = G;
      if (towers[A].n < S.goal) return '';
      const x = cxOf(A), y = g.nTop, L = Math.min(g.w, g.h) * .34;
      let rays = `<defs><radialGradient id="rayG" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${n1(L)}"><stop offset="0" style="stop-color:var(--rays);stop-opacity:var(--rays-a)"/><stop offset="1" style="stop-color:var(--rays);stop-opacity:0"/></radialGradient></defs>`;
      for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, b = .09; rays += `<path d="M0,0 L${n1(Math.cos(a - b) * L)},${n1(Math.sin(a - b) * L)} L${n1(Math.cos(a + b) * L)},${n1(Math.sin(a + b) * L)}Z" fill="url(#rayG)"/>`; }
      let sp = '';
      [[-1.9, -.5, .55], [1.8, -.9, .45], [-1.3, 1.3, .38], [2.1, .9, .4]].forEach(([dx, dy, k], i) => { sp += `<g transform="translate(${n1(x + dx * g.starR)} ${n1(y + dy * g.starR)})"><g class="spark" style="animation-delay:${n1(i * .45)}s">${spark4(g.starR * k)}</g></g>`; });
      return `<g class="burst" style="opacity:${pre ? 0 : 1}"><g transform="translate(${n1(x)} ${n1(y)})"><g class="rays">${rays}</g></g>${sp}</g>`;
    }
    function drawCrane(pre) {
      const done = towers[A].n >= S.goal;
      if (craneTw) { craneTw.cancel(); craneTw = null; }
      E.craneL.getAnimations().forEach(a => a.cancel());
      if (done && !pre) { E.craneL.style.display = 'none'; E.craneL.style.opacity = ''; craneOn = false; return; }
      E.craneL.style.display = ''; E.craneL.style.opacity = ''; craneOn = true;
      const cx = cxOf(A), dir = cx < G.w / 2 ? 1 : -1;
      E.craneL.innerHTML = `<g class="cr">${craneSvg(G.ch, dir, G.tw, col(A))}</g>`;
      placeCrane(cx, pre ? roofTop(A, S.goal - 1) : roofTop(A));
    }
    function placeCrane(x, y) { G.cx = x; G.cy = y; E.craneL.setAttribute('transform', `translate(${n1(x)} ${n1(y)})`); }
    function craneTo(x, y, dur, hop = 0) {
      if (craneTw) craneTw.cancel();
      const x0 = G.cx, y0 = G.cy;
      if (S.rm || dur <= 0) { placeCrane(x, y); return Promise.resolve(); }
      craneTw = C.tween(dur, (e, k) => placeCrane(x0 + (x - x0) * e, y0 + (y - y0) * e - Math.sin(Math.PI * k) * hop), C.ease.inOut);
      return craneTw;
    }
    function drawLobs() {
      const g = G;
      if (lobsEl.children.length !== towers.length) {
        lobsEl.innerHTML = '';
        towers.forEach((_, i) => {
          const b = h('button', { type: 'button', class: 'lob nostep', on: { click: e => { e.stopPropagation(); if (i === A) C.step(1); else pick(i); if (e.detail > 0) win.focus({ preventScroll: true }); } } });
          lobsEl.appendChild(b);
        });
      }
      [...lobsEl.children].forEach((b, i) => {
        const top = g.groundTop + g.ab, hh = g.Lh - g.ab;
        Object.assign(b.style, { left: n1(g.tx[i]) + 'px', top: n1(top) + 'px', width: n1(g.tw - g.sideW * .5) + 'px', height: n1(hh) + 'px', lineHeight: n1(hh) + 'px' });
        b.classList.toggle('on', i === A);
        b.setAttribute('aria-pressed', String(i === A));
        b.setAttribute('aria-label', t('skyline.tower', { n: i + 1 }));
        b.textContent = label(i);
        C.fit(b, Math.max(9, Math.min(hh * .74, g.tw * .62, 60)), 9);
      });
    }
    function drawRow(pre) {
      const g = G, done = S.count >= S.goal;
      const side = g.btn + g.gap * 2;
      // Clear the goal's row first, so the count gets the whole row back.
      cheerEl.hidden = true; $('row').style.padding = '';
      countEl.hidden = done && !pre;
      if (!countEl.hidden) {
        countEl.textContent = '';
        const b = h('span', { class: 'badge', text: label(A) });
        b.style.background = col(A, true).lobby;
        countEl.append(b, h('span', { text: t('of', { n: S.count, goal: S.goal }) }));
        Object.assign(countEl.style, { maxWidth: Math.max(30, g.w - side * 2) + 'px', height: n1(g.rowH * .8) + 'px', lineHeight: n1(g.rowH * .8) + 'px' });
        C.fit(countEl, Math.min(g.rowH * .5, 64), 9);
      }
      const padL = g.btn + g.gap * 2, padR = Math.max(g.btn, C.againWidth()) + g.gap * 2;
      const room = Math.floor(g.w - padL - padR), mid = Math.floor(g.w - padR * 2);
      const show = done && !pre && room >= 64;
      cheerEl.hidden = !show;
      cheerEl.classList.remove('pop');
      let size = 0;
      if (show) {
        cheerEl.textContent = C.reward();
        const ok = () => cheerEl.scrollWidth <= cheerEl.clientWidth + 1 && cheerEl.scrollHeight <= g.rowH * .86;
        const one = fs => { cheerEl.style.whiteSpace = 'nowrap'; cheerEl.style.lineHeight = '1.3'; cheerEl.style.fontSize = fs + 'px'; return ok(); };
        let lo = 9, hi = Math.min(g.rowH * .46, 58);
        // Centered under the city when it fits there at full size. If not, it takes the space between Back and New tower.
        cheerEl.style.maxWidth = mid + 'px';
        if (mid < 64 || !one(hi)) { $('row').style.padding = `0 ${n1(padR)}px 0 ${n1(padL)}px`; cheerEl.style.maxWidth = room + 'px'; }
        // One line when it fits, two in a narrow window.
        if (!one(hi)) { for (let k = 0; k < 10; k++) { const m = (lo + hi) / 2; if (one(m)) lo = m; else hi = m; } }
        else lo = hi;
        if (lo < Math.min(g.rowH * .3, 22)) {
          cheerEl.style.whiteSpace = 'normal'; cheerEl.style.lineHeight = '1.14';
          let a = 9, b = Math.min(g.rowH * .36, 40);
          const two = fs => { cheerEl.style.fontSize = fs + 'px'; return ok() && cheerEl.scrollHeight <= fs * 1.14 * 2 + 2; };
          if (!two(b)) { for (let k = 0; k < 10; k++) { const m = (a + b) / 2; if (two(m)) a = m; else b = m; } two(a); }
          else a = b;
          if (a <= lo) one(lo);
          size = Math.max(a, lo);
          if (!ok()) size = 0;
        } else { one(lo); size = lo; }
      }
      // Too long for the street: the shell's banner has it.
      const small = done && !pre && size < 11;
      C.banner(small);
      if (small) cheerEl.hidden = true;
    }
    function drawStatic(opts = {}) {
      clearTimers(); turn++;
      towers[A].n = S.count;
      const pre = !!opts.pre;
      E.towersL.innerHTML = towers.map((_, i) => towerSvg(i, pre)).join('');
      E.cloudsL.innerHTML = cloudsSvg(pre);
      E.burstL.innerHTML = burstSvg(pre);
      E.fxL.innerHTML = ''; E.launchL.innerHTML = '';
      drawCrane(pre);
      drawLobs();
      drawRow(pre);
      if (S.count === S.goal && !pre) C.showAgain(0);   // (a redraw can cut the ending short)
    }
    function layout(w, hh) {
      G = geometry(w, hh);
      win.style.setProperty('--btn-bottom', n1(Math.max(2, (G.rowH - G.btn) / 2)) + 'px');
      $('row').style.height = G.rowH + 'px';
      svg.setAttribute('viewBox', `0 0 ${w} ${hh}`);
      E.skyL.innerHTML = skySvg();
      E.farL.innerHTML = farSvg();
      E.streetL.innerHTML = streetSvg();
      drawStatic();
    }

    // ---- Sounds: a thunk for each floor, a whirr for the crane, a giggle and fireworks at the goal ----
    const thunk = k => { C.snd.tone({ f: 150 * k, f2: 95 * k, type: 'triangle', dur: .2, vol: .14 }); C.snd.noise({ type: 'lowpass', freq: 700, dur: .09, vol: .05 }); C.snd.tone({ f: 1100 * k, dur: .05, vol: .025, at: .15 }); };
    const unthunk = () => C.snd.tone({ f: 420, f2: 260, type: 'triangle', dur: .14, vol: .05 });
    const whirr = () => { C.snd.noise({ freq: 700, freq2: 1500, q: 1.5, dur: .45, vol: .03 }); C.snd.tone({ f: 180, f2: 260, type: 'sawtooth', lp: 700, dur: .4, vol: .025 }); };
    const whoosh = () => C.snd.noise({ freq: 500, freq2: 3200, q: .8, dur: .5, vol: .06 });
    const giggle = () => [1250, 1480, 1320, 1560, 1380, 1620].forEach((f, i) => C.snd.tone({ f, f2: f * .92, dur: .07, vol: .04, at: i * .085 }));
    const chime = () => [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => C.snd.bell(f, { at: i * .11, vol: .05, dur: 1.5 }));
    const popSnd = at => { C.snd.noise({ type: 'lowpass', freq: 1400, dur: .22, vol: .1, at }); for (let i = 0; i < 5; i++) C.snd.noise({ type: 'highpass', freq: 4200, dur: .03, vol: .025, at: at + .12 + i * .05 }); };
    const ding = () => C.snd.bell(1567.98, { vol: .06, dur: 1.2 });
    const rumble = () => { C.snd.noise({ type: 'lowpass', freq: 260, freq2: 90, dur: 1.4, vol: .12 }); C.snd.tone({ f: 70, f2: 320, type: 'sawtooth', lp: 500, dur: 1.2, vol: .04 }); };

    // ---- Moving ----
    const towerEl = i => E.towersL.querySelector(`.tower[data-i="${i}"]`);
    function dropFloor(f) {
      const fl = towerEl(A) && towerEl(A).querySelector(`.floor[data-f="${f}"]`);
      if (!fl || S.rm) return;
      fl.animate([{ transform: `translateY(${n1(-G.fh * 2.2 - 6)}px)`, opacity: 0 }, { transform: `translateY(${n1(-G.fh * 1.4)}px)`, opacity: 1, offset: .25 }, { transform: 'translateY(0)', offset: .72 }, { transform: `translateY(${n1(-G.fh * .12)}px)`, offset: .86 }, { transform: 'translateY(0)' }],
        { duration: 460, easing: 'cubic-bezier(.5,0,.6,1)' });
      fl.querySelectorAll('.w').forEach((w, k) => w.animate([{ opacity: .15 }, { opacity: 1 }], { duration: 160, delay: 300 + k * 55, fill: 'backwards' }));
      later(330, () => dust(cxOf(A), G.groundTop - (f + 1) * G.fh));
    }
    function dust(x, y) {
      if (S.rm) return;
      const r = Math.max(2, G.tw * .07);
      [-1, 1].forEach(sd => {
        for (let k = 0; k < 3; k++) {
          const c = C.s('circle', { cx: n1(x + sd * G.tw * .5), cy: n1(y), r: n1(r * (.7 + k * .2)), fill: 'var(--dust)', style: 'transform-box:fill-box;transform-origin:center' });
          E.fxL.appendChild(c);
          c.animate([{ transform: 'translate(0,0) scale(.4)', opacity: .95 }, { transform: `translate(${n1(sd * r * (2 + k * 1.4))}px, ${n1(-r * (.6 + k * .7))}px) scale(1.3)`, opacity: 0 }], { duration: 520 + k * 90, easing: 'ease-out' }).onfinish = () => c.remove();
        }
      });
    }
    function stepUp() {
      const from = G.cy;
      drawStatic();
      const n = towers[A].n;
      thunk(Math.pow(2, n / S.goal * .9));
      C.busy(S.rm ? 50 : 560);
      if (S.rm) return;
      placeCrane(G.cx, from);
      craneTo(G.cx, roofTop(A), 420);
      dropFloor(n - 1);
    }
    function stepDown() {
      const from = G.cy, n = towers[A].n;
      drawStatic();
      unthunk();
      C.busy(S.rm ? 50 : 420);
      if (S.rm) return;
      placeCrane(G.cx, from);
      craneTo(G.cx, roofTop(A), 360);
      // The top floor lifts off and fades away.
      const tmp = C.s('g', {});
      tmp.innerHTML = floorSvg(A, n, col(A), 'norm');
      E.launchL.appendChild(tmp);
      tmp.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: `translateY(${n1(-G.fh * 1.6 - 8)}px)`, opacity: 0 }], { duration: 380, easing: 'ease-in', fill: 'forwards' }).onfinish = () => tmp.remove();
    }
    function firework(x, y, r, color, delay) {
      const outer = C.s('g', { transform: `translate(${n1(x)} ${n1(y)})` }), g = C.s('g', {});
      let o = '';
      for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; o += `<path d="M${n1(Math.cos(a) * r * .3)},${n1(Math.sin(a) * r * .3)} L${n1(Math.cos(a) * r)},${n1(Math.sin(a) * r)}" stroke="${color}" stroke-width="${n1(Math.max(1.4, r * .07))}" stroke-linecap="round"/>`; }
      for (let k = 0; k < 7; k++) { const a = (k + .5) / 7 * Math.PI * 2; o += `<circle cx="${n1(Math.cos(a) * r * .62)}" cy="${n1(Math.sin(a) * r * .62)}" r="${n1(Math.max(1, r * .05))}" fill="var(--glow)"/>`; }
      g.innerHTML = o;
      outer.appendChild(g); E.fxL.appendChild(outer);
      g.animate([{ transform: 'scale(.15)', opacity: 0 }, { transform: 'scale(.7)', opacity: 1, offset: .25 }, { transform: 'scale(1.08)', opacity: .9, offset: .65 }, { transform: 'scale(1.18) translateY(6%)', opacity: 0 }],
        { duration: 1050, delay, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'both' }).onfinish = () => outer.remove();
    }
    function fireworks() {
      const g = G, x = cxOf(A), r = clamp(Math.min(g.w, g.h) * .1, 9, 120), low = Math.max(r * 1.2, g.lineY + g.sceneH * .12);
      const cols = ['#ff4d6d', '#ffb703', '#8b5cf6', col(A, true).body, '#2ec4b6'];
      const spots = [[-1.2, .25], [1.25, .1], [-.55, .9], [.75, .7], [0, .05]];
      spots.forEach(([dx, dy], k) => {
        const fx = clamp(x + dx * Math.max(g.tw * 1.3, r * 1.7), r, g.w - r), fy = clamp(r * 1.05 + (low - r * 1.05) * dy, r * .8, low);
        firework(fx, fy, r * (k === 4 ? .8 : 1), cols[k], k * 230);
        popSnd(k * .23);
      });
    }
    function twinkleRivals() {
      if (S.rm) return;
      towers.forEach((_, i) => {
        if (i === A) return;
        const ws = [...towerEl(i).querySelectorAll('.w')];
        for (let k = 0; k < Math.min(8, ws.length); k++) { const w = ws[Math.floor(Math.random() * ws.length)]; w.classList.add('tw'); }
      });
      later(1400, () => E.towersL.querySelectorAll('.w.tw').forEach(w => w.classList.remove('tw')));
    }
    function flyStar() {
      const slot = towerEl(A).querySelector('.newstar');
      if (!slot) return Promise.resolve();
      const m = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(slot.getAttribute('transform')), tx = +m[1], ty = +m[2];
      const R0 = G.starR * 1.3, k = (G.ab * .4) / R0;
      const g = C.s('g', {}); g.innerHTML = starPath(R0);
      const outer = C.s('g', {}); outer.appendChild(g); E.fxL.appendChild(outer);
      const x0 = cxOf(A), y0 = G.nTop;
      return outer.animate([
        { transform: `translate(${n1(x0)}px, ${n1(y0)}px) scale(.3) rotate(0deg)` },
        { transform: `translate(${n1(x0)}px, ${n1(y0)}px) scale(1.2) rotate(40deg)`, offset: .25 },
        { transform: `translate(${n1(tx)}px, ${n1(ty)}px) scale(${n1(k * 100) / 100}) rotate(360deg)` }
      ], { duration: 950, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'forwards' }).finished.then(() => { outer.remove(); slot.classList.remove('hid', 'newstar'); ding(); }).catch(() => {});
    }
    async function payoff() {
      const from = G.cy;
      C.busy(4200);
      if (S.rm) { drawStatic(); chime(); C.showAgain(0); return; }
      drawStatic({ pre: true });
      const my = turn;
      const tw = towerEl(A);
      // The last floor drops in, and the crane rides up with it.
      thunk(1.9);
      dropFloor(S.goal - 1);
      placeCrane(G.cx, from);
      await craneTo(G.cx, roofTop(A), 420);
      if (my !== turn) return;
      // The crane slips away, and the spire rises through the cloud.
      E.craneL.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
      const sp = tw.querySelector('.spire');
      sp.classList.remove('hid');
      sp.style.transformBox = 'fill-box'; sp.style.transformOrigin = '50% 100%';
      sp.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1.08)', offset: .72 }, { transform: 'scaleY(1)' }], { duration: 560, easing: 'cubic-bezier(.3,.7,.4,1)' });
      whoosh();
      await sleep(470);
      if (my !== turn) return;
      // It tickles the cloud, and the cloud laughs.
      setFace(A, 'happy');
      const cin = E.cloudsL.querySelector(`.cloud[data-i="${A}"] .cin`);
      cin.animate([0, -7, 6, -6, 5, -3, 0].map((d, k) => ({ transform: `rotate(${d}deg) scale(${k % 2 ? 1.06 : .97}, ${k % 2 ? .95 : 1.04})` })), { duration: 900, easing: 'ease-in-out' });
      giggle();
      E.burstL.querySelector('.burst').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, fill: 'forwards' });
      // The windows light up from the ground to the top.
      const floors = [...tw.querySelectorAll('.floor')], per = Math.min(70, 700 / floors.length);
      floors.forEach((fl, f) => later(f * per, () => fl.querySelectorAll('.w').forEach(w => { w.classList.remove('lit'); w.classList.add('glow'); })));
      chime();
      await sleep(floors.length * per + 380);
      if (my !== turn) return;
      // Then the lights go out, the tower smiles, the city's windows twinkle back, and fireworks pop.
      tw.querySelectorAll('.w').forEach(w => { w.classList.remove('glow'); w.classList.add('off'); });
      tw.querySelectorAll('.w.under').forEach(w => w.classList.add('hid'));
      const tf = tw.querySelector('.tface');
      tf.classList.remove('hid');
      const tfin = tf.querySelector('.tfin');
      tfin.style.transformBox = 'fill-box'; tfin.style.transformOrigin = 'center';
      tfin.animate([{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: .6 }, { transform: 'scale(1)' }], { duration: 520, easing: 'cubic-bezier(.3,.7,.4,1)' });
      fireworks();
      twinkleRivals();
      await sleep(520);
      if (my !== turn) return;
      tw.classList.add('done');
      await flyStar();
      if (my !== turn) return;
      E.craneL.style.display = 'none'; craneOn = false;
      drawRow(false);
      if (!cheerEl.hidden) { void cheerEl.offsetWidth; cheerEl.classList.add('pop'); }
      C.showAgain(250);
    }
    // New tower: the finished tower blasts off like a rocket. Its star stays on the lobby.
    function launch(from) {
      const old = towerEl(A) && towerEl(A).querySelector('.body');
      const clone = old && from > 0 ? old.cloneNode(true) : null;
      drawStatic();
      if (S.rm || !clone) { ding(); return; }
      C.busy(1650);
      const x = cxOf(A), y = G.groundTop, fw = G.tw * .5, fhh = Math.max(8, G.Lh * 1.1);
      const fl = C.s('g', {});
      fl.innerHTML = `<g class="flame"><path d="M${n1(x - fw / 2)},${n1(y)} Q${n1(x - fw * .3)},${n1(y + fhh * .6)} ${n1(x)},${n1(y + fhh)} Q${n1(x + fw * .3)},${n1(y + fhh * .6)} ${n1(x + fw / 2)},${n1(y)}Z" fill="#ff8a1f"/><path d="M${n1(x - fw * .28)},${n1(y)} Q${n1(x - fw * .15)},${n1(y + fhh * .4)} ${n1(x)},${n1(y + fhh * .66)} Q${n1(x + fw * .15)},${n1(y + fhh * .4)} ${n1(x + fw * .28)},${n1(y)}Z" fill="#ffe066"/></g>`;
      const x0 = G.tx[A], x1 = G.tx[A] + G.tw, fin = Math.min(G.tw * .32, G.Lh * 1.1), c = col(A);
      fl.insertAdjacentHTML('beforeend', `<path d="M${n1(x0 + 1)},${n1(y - fin * 1.4)} L${n1(x0 - fin * .55)},${n1(y + fin * .2)} L${n1(x0 + 1)},${n1(y)}Z M${n1(x1 - 1)},${n1(y - fin * 1.4)} L${n1(x1 + fin * .55)},${n1(y + fin * .2)} L${n1(x1 - 1)},${n1(y)}Z" fill="${c.side}" stroke="${c.lobby}" stroke-width="${n1(Math.max(.8, fin * .06))}" stroke-linejoin="round"/>`);
      clone.appendChild(fl);
      E.launchL.appendChild(clone);
      clone.animate([{ transform: 'translateY(0)' }, { transform: 'translate(-1px, 2px)', offset: .08 }, { transform: 'translate(1px, -2px)', offset: .16 }, { transform: 'translate(0, 0)', offset: .24 }, { transform: `translateY(${n1(-G.h * 1.05)}px)` }],
        { duration: 1400, easing: 'cubic-bezier(.55,0,.85,.55)', fill: 'forwards' }).onfinish = () => clone.remove();
      for (let k = 0; k < 6; k++) {
        const r = Math.max(3, G.tw * .1), c = C.s('circle', { cx: n1(x + (k - 2.5) * r * .9), cy: n1(y), r: n1(r), fill: 'var(--dust)', style: 'transform-box:fill-box;transform-origin:center' });
        E.fxL.appendChild(c);
        c.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1)', opacity: .95, offset: .3 }, { transform: `translate(${n1((k - 2.5) * r * 1.2)}px, ${n1(-r)}px) scale(1.8)`, opacity: 0 }], { duration: 1100, delay: 120 + k * 40, easing: 'ease-out', fill: 'both' }).onfinish = () => c.remove();
      }
      rumble();
      // The crane drops back onto the empty lobby.
      const cr = E.craneL.querySelector('.cr');
      if (cr) cr.animate([{ transform: `translateY(${n1(-G.cy - G.ch * 1.3)}px)`, opacity: 0 }, { transform: `translateY(${n1(-G.cy * .3)}px)`, opacity: 1, offset: .3 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 600, delay: 950, easing: 'cubic-bezier(.4,.1,.5,1)', fill: 'backwards' });
      later(1550, () => thunk(1));
    }
    // The crane moves to another tower. Its floors are the count from here on.
    function pick(i) {
      if (i === A || i < 0 || i >= N) return;
      towers[A].n = S.count;
      const n = towers[i].n, at = { x: G.cx, y: G.cy, on: craneOn };
      A = i;
      // (one save for both: setCount sends what's kept, too)
      C.keep(toKeep(), n !== S.count);
      if (n === S.count) { glide(at); return; }
      switching = at;
      C.setCount(n);
    }
    function glide(at) {
      drawStatic();
      whirr();
      if (!craneOn || !at.on || S.rm) return;
      const tx = G.cx, ty = G.cy;
      placeCrane(at.x, at.y);
      craneTo(tx, ty, 560, Math.min(G.sceneH * .14, Math.abs(tx - at.x) * .3));
      C.busy(600);
    }
    // Number keys move the crane, for a keyboard by the board.
    win.addEventListener('keydown', e => {
      if (e.target !== win || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = parseInt(e.key, 10);
      if (k >= 1 && k <= N) { e.preventDefault(); pick(k - 1); }
    });

    return {
      round: load,
      layout,
      // Under the tower's smile and its cloud.
      rewardBox: w => ({ x: w * .05, y: G.lineY + G.par + faceGeo(A).fhh * 1.25, w: w * .9, h: 0 }),
      render(o) {
        if (o.reason === 'again') { launch(o.from); return; }
        if (o.reason === 'set' && switching) {
          const at = switching; switching = null;
          glide(at);
          return;
        }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        towers[A].n = S.count;
        if (o.dir > 0 && o.to === S.goal) { payoff(); return; }
        if (o.dir < 0 && o.from === S.goal) { drawStatic(); unthunk(); C.busy(200); return; }
        if (o.dir > 0) stepUp(); else stepDown();
      },
      bump(dir) {
        if (dir > 0 && S.count === S.goal && !S.rm) {
          const cin = E.cloudsL.querySelector(`.cloud[data-i="${A}"] .cin`);
          if (cin) cin.animate([0, -6, 5, -3, 0].map(d => ({ transform: `rotate(${d}deg)` })), { duration: 600, easing: 'ease-in-out' });
          const eye = towerEl(A) && towerEl(A).querySelector('.tface .eyeL');
          if (eye) eye.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(.08)', offset: .4 }, { transform: 'scaleY(.08)', offset: .6 }, { transform: 'scaleY(1)' }], { duration: 420 });
          giggle();
        }
      },
      // The finished tower leaves a star, and an empty lot.
      again() { towers[A].stars++; towers[A].n = 0; C.keep(toKeep()); },
      // Another device moved the crane, or a tower there has a new star. The count comes right after this.
      kept() {
        const was = A, at = { x: G.cx, y: G.cy, on: craneOn };
        load();
        if (A === was) { drawStatic(); return; }
        glide(at);
        switching = at; setTimeout(() => { switching = null; }, 0);
      },
      theme() { layout(G.w, G.h); },
      motion() { drawStatic(); },
      state() {
        return {
          active: A + 1, towers: towers.map(T => [T.n, T.stars]), done: towers[A].n >= S.goal,
          lineY: n1(G.lineY), top: n1(G.groundTop - towers[A].n * G.fh), fh: n1(G.fh), crane: craneOn ? [Math.round(G.cx), Math.round(G.cy)] : null,
          face: faceOf(A), cols: G.cols
        };
      }
    };
  }
});
