/*
 * Carrot on a stick.
 * A lop-eared bunny wears a racing saddle. A crow jockey rides on its back and holds a striped stick in its beak,
 * with a carrot dangling from the far end. Each tap, the bunny scrambles and the crow pulls the stick in one stripe.
 * The stick spans the window, so the gap starts wide and shrinks one bold stripe at a time. Nothing scrolls or
 * moves between taps except a blink. At the goal: chomp, chomp, huge cheeks, gulp. The carrot's leafy top lands
 * on the bunny's head, its floppy ears flap like wings, and it flies a little hop with the crow's cap in the air.
 * A big burst says Yum! and the reward. A reward to look forward to also shows in the sky from the start.
 */
Carrots.mode({
  key: 'carrot-on-a-stick',
  css: `
    /* ---- Carrot on a stick ---- */
    :root {
      --sky-1: #9fd8ff; --sky-2: #e9f7ff; --cloud: #ffffff; --star: #fff; --moon: #fbefc4; --moon-2: #eadba5;
      --hill: #bfe39d; --meadow: #9fd27a; --tuft: #6fb24f; --petal: #ffffff; --petal-mid: #ffc928;
      --track: #eed7a3; --track-lip: #fff1cf; --pebble: #d8bd85; --count: #5b3712; --cheer: #b4470a;
      --fur: #b9c1d3; --fur-2: #98a1b6; --fur-line: #6f7890; --outline: #4b536a; --muzzle: #f7f8fc; --tail: #ffffff;
      --ear-in: #f5b8c6; --blush: #ff9fb2; --nose: #ff7f9c; --eye: #1d2030;
      --saddle: #2f6fd6; --saddle-trim: #ffffff;
      --crow: #2a2e3a; --crow-2: #1d2029; --crow-3: #3d4457; --crow-line: #12141a; --beak: #f2b134; --beak-2: #b9781a; --cap: #e53935; --cap-2: #b71c1c;
      --rod-a: #e5483e; --rod-b: #fff4e0; --rod-line: #6e2a20; --string: #6b5440;
      --carrot: #ff8a1f; --carrot-2: #d9650c; --leaf: #46b450; --leaf-2: #2f9140; --leaf-line: #23702f;
      --shadow: rgba(70, 45, 10, .22); --dust: #dcbd82; --speed: rgba(70, 100, 140, .5); --heart: #ff5d86; --coin: #ff9a2e; --coin-2: #ffd27a;
      --words: #1e3a5f; --pill: rgba(255, 255, 255, .82); --pill-line: rgba(30, 58, 95, .16);
      --burst: #ffd23f; --burst-2: #f08c00; --burst-ink: #4a1c00; --burst-sh: rgba(120, 60, 0, .2);
    }
    :root[data-dark="1"] {
      --sky-1: #0e1530; --sky-2: #283862; --cloud: #3a4a76; --star: #fdf6d8; --moon: #fbefc4; --moon-2: #e2d29a;
      --hill: #24433a; --meadow: #2c5a36; --tuft: #437f47; --petal: #dcd8c4; --petal-mid: #d6a72c;
      --track: #4c3b25; --track-lip: #6b5636; --pebble: #5e4a2f; --count: #ffe8c2; --cheer: #ffd27a;
      --fur: #c4cbdc; --fur-2: #a0a9bf; --fur-line: #6f7890; --outline: #1c2133; --muzzle: #f4f6fb; --tail: #ffffff;
      --ear-in: #eaa9b9; --blush: #ff9fb2; --nose: #ff7f9c; --eye: #161926;
      --saddle: #3b7bea; --saddle-trim: #ffffff;
      --crow: #2c3140; --crow-2: #20242f; --crow-3: #444d64; --crow-line: #b3bdd6; --beak: #f5b83e; --beak-2: #b9781a; --cap: #ef4444; --cap-2: #b91c1c;
      --rod-a: #ef5146; --rod-b: #fff4e0; --rod-line: #2a1410; --string: #e6dccb;
      --carrot: #ff8d22; --carrot-2: #d6620a; --leaf: #49b853; --leaf-2: #2f9140; --leaf-line: #1d5c27;
      --shadow: rgba(0, 0, 0, .38); --dust: #8a7350; --speed: rgba(200, 220, 255, .45); --heart: #ff7096; --coin: #ff9a2e; --coin-2: #ffd27a;
      --words: #f3f6ff; --pill: rgba(14, 21, 48, .62); --pill-line: rgba(255, 255, 255, .2);
      --burst: #ffcf3a; --burst-2: #ff9f1c; --burst-ink: #3d1600; --burst-sh: rgba(0, 0, 0, .35);
    }
    #win { background: linear-gradient(var(--sky-1), var(--sky-2)); }
    #bg, #scene { position: absolute; left: 0; top: 0; width: 100%; height: 100%; display: block; }
    #words {
      position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center;
      border-radius: 999px; background: var(--pill); border: 1.5px solid var(--pill-line); pointer-events: none;
    }
    #words .ic { flex: none; display: block; }
    #words .tx {
      flex: 1 1 auto; min-width: 0; height: 100%; display: flex; align-items: center; justify-content: center; text-align: center;
      overflow: hidden; color: var(--words); font-weight: 800; line-height: 1.05; overflow-wrap: normal; word-break: normal;
    }
    #count {
      position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center; white-space: nowrap;
      overflow: hidden; pointer-events: none; font-weight: 850; color: var(--count); font-variant-numeric: tabular-nums; letter-spacing: -.01em;
    }
    #count.cheer { color: var(--cheer); }
    #burst { position: absolute; pointer-events: none; }
    #burst svg { position: absolute; left: 0; top: 0; width: 100%; height: 100%; overflow: visible; }
    #burst .by, #burst .bt {
      position: absolute; display: flex; align-items: center; justify-content: center; text-align: center; overflow: hidden;
      color: var(--burst-ink); line-height: 1.02; overflow-wrap: normal; word-break: normal;
    }
    #burst .by { font-weight: 850; white-space: nowrap; }
    #burst .bt { font-weight: 900; }
    #words[hidden], #burst[hidden], #count[hidden], #burst .by[hidden], #burst .bt[hidden] { display: none; }
    #burst.pop { animation: burstIn .6s cubic-bezier(.2, .9, .3, 1.3) both; }
    @keyframes burstIn { from { transform: scale(.2) rotate(-10deg); opacity: 0; } to { transform: none; opacity: 1; } }
    .blink { transform-box: fill-box; transform-origin: center; animation: blink 5.4s infinite; }
    .blink.b2 { animation-duration: 6.6s; animation-delay: -2.2s; }
    @keyframes blink { 0%, 93%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.1); } }
    .sniff { transform-box: fill-box; transform-origin: center; animation: sniff 3.6s infinite; }
    @keyframes sniff { 0%, 72%, 80%, 88%, 100% { transform: none; } 76%, 84% { transform: scale(1.3, .8); } }
    body.rm .blink, body.rm .sniff, body.rm #burst.pop { animation: none; }
  `,
  html: `
    <svg id="bg" aria-hidden="true"></svg>
    <svg id="scene" aria-hidden="true"></svg>
    <div id="words" hidden><svg class="ic" viewBox="-11 -19 22 57" aria-hidden="true">
      <g fill="#46b450" stroke="#23702f" stroke-width=".8"><path d="M0,0 C-3.6,-4 -4.2,-11 0,-16.5 C4.2,-11 3.6,-4 0,0 Z" transform="rotate(-34)"/><path d="M0,0 C-3.6,-4 -4.2,-11 0,-16.5 C4.2,-11 3.6,-4 0,0 Z" transform="rotate(34)"/><path d="M0,0 C-3.6,-4 -4.2,-11 0,-16.5 C4.2,-11 3.6,-4 0,0 Z"/></g>
      <path d="M-8.5,2 Q0,-2.5 8.5,2 L1.8,33.5 Q0,36.5 -1.8,33.5 Z" fill="#ff8a1f" stroke="#d9650c" stroke-width="1"/>
      <path d="M-5.6,9 l3.4,.7 M2.4,15.5 l2.6,-.5 M-3,23 l2.4,.5" stroke="#d9650c" stroke-width="1" stroke-linecap="round"/></svg><div class="tx"></div></div>
    <div id="burst" hidden><svg aria-hidden="true"><path class="sh"/><path class="st"/></svg><div class="by"></div><div class="bt"></div></div>
    <div id="count"></div>
  `,
  start(C) {
    'use strict';
    const { S, t, s: svgEl, clamp, sleep } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), bg = $('bg'), svg = $('scene'), countEl = $('count');
    const wordsEl = $('words'), wordsIc = wordsEl.querySelector('.ic'), wordsTx = wordsEl.querySelector('.tx');
    const burst = $('burst'), burstSvg = burst.querySelector('svg'), burstY = burst.querySelector('.by'), burstT = burst.querySelector('.bt');
    const mctx = document.createElement('canvas').getContext('2d');
    const f = v => String(Math.round(v * 100) / 100);
    // run counts still redraws. A goal or Again in flight stops when a resize, theme, or Reduce motion redraws the picture.
    let G = {}, E = {}, burstShown = false, run = 0;

    // ---- The rig, drawn in its own units: the ground is y = 0, the bunny faces right, 100 units is about one bunny. ----
    const ROD_Y = -94, TIP_GOAL = 59, TAIL = 49, CARROT_R = 9, TOP = 102;
    const tipAt = k => TIP_GOAL + (S.goal - k) * G.bw;
    const LEAF = 'M0,0 C-3.6,-4 -4.2,-11 0,-16.5 C4.2,-11 3.6,-4 0,0 Z';
    const leaves = () => [[-34, '--leaf-2'], [34, '--leaf-2'], [0, '--leaf']].map(([a, c]) =>
      `<path d="${LEAF}" transform="rotate(${a})" fill="var(${c})" stroke="var(--leaf-line)" stroke-width=".8" stroke-linejoin="round"/>`).join('');
    // The carrot whole, bitten once, and gone.
    const BODY = ['M-8.5,33 Q0,28.5 8.5,33 L1.8,64.5 Q0,67.5 -1.8,64.5 Z',
      'M-8.5,33 Q0,28.5 8.5,33 L5.31,48 q-1.77,-3.4 -3.54,0 q-1.77,-3.4 -3.54,0 q-1.77,-3.4 -3.54,0 Z', ''];
    const EAR = 'M0,0 C7,1 10,13 7,25 C5.5,32 -3,34 -6.5,28 C-9.5,21 -8,5 0,0 Z';
    const EAR_IN = 'M.6,4.5 C4.6,6.5 6.2,15 4.4,23.5 C3.4,28.5 -1.8,29.6 -3.8,25.6 C-5.8,19.8 -4.8,8.5 .6,4.5 Z';
    const LEG = 'M-5.5,0 C-6,9 -5,15 -3.5,19.4 Q-2.6,22.4 1.5,22.4 L7,22.4 Q10.6,22.4 10.2,19.8 Q9.8,17.6 5.6,17.4 C6,11 6,5 5.5,0 Z';
    const FOOT = 'M-4,-4 C-10,-2 -12,4 -8,6.5 L14,6.5 Q18.5,6.5 18,3.6 Q17.4,1 12,.8 L4,-2 Z';
    const BODYP = 'M26,-40 C20,-50 4,-52 -12,-50 C-30,-48 -42,-38 -40,-22 C-39,-10 -30,-4 -18,-4 L14,-4 C24,-4 30,-14 30,-26 C30,-32 29,-36 26,-40 Z';
    const heart = (x, y, r) => `M${x},${y + r} C${x - r * 1.7},${y - r * .1} ${x - r * .7},${y - r * 1.5} ${x},${y - r * .45} C${x + r * .7},${y - r * 1.5} ${x + r * 1.7},${y - r * .1} ${x},${y + r}Z`;
    const OL = 'stroke="var(--outline)" stroke-width="1.3" stroke-linejoin="round"';

    // ---- Where everything goes ----
    function geometry(w, hh) {
      const cs = getComputedStyle(win);
      const btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      const pad = Math.round(clamp(hh * .025, 4, 16));
      const rowH = Math.round(Math.max(btn + Math.max(6, gap), clamp(hh * .13, 34, 110)));
      const groundY = hh - rowH;
      const wordsH = hh >= 200 && w >= 300 && C.prize() ? Math.round(clamp(hh * .1, 22, 84)) : 0;
      const m = Math.round(clamp(w * .025, 6, 40));
      const topY = pad + wordsH + (wordsH ? Math.round(pad * .6) : 0);
      const u = Math.max(.3, Math.min((groundY - topY) / TOP, (w - 2 * m) / 250));
      const ox = m + TAIL * u;
      const tip0 = (w - m - ox) / u - CARROT_R;
      const g = { w, h: hh, btn, gap, pad, rowH, groundY, wordsH, m, u, ox, tip0, bw: (tip0 - TIP_GOAL) / S.goal, words: null };
      // The reward sits in the sky above the rig, in a pill as wide as they need.
      if (wordsH) {
        const rigTop = groundY - 99 * u, bot = rigTop - Math.max(3, pad * .6);
        const hgt = Math.max(16, Math.min(wordsH, bot - pad)), y = pad + Math.max(0, (bot - pad - hgt) * .42);
        const maxW = w - 2 * m, icH = hgt * .84, icW = icH * 22 / 57, padX = hgt * .4, gapX = hgt * .14, fs = hgt * .56;
        mctx.font = `800 ${fs}px ${getComputedStyle(document.body).fontFamily}`;
        const ww = Math.min(maxW, icW + gapX + mctx.measureText(C.prize()).width + 4 + padX * 2);
        g.words = { x: (w - ww) / 2, y, w: ww, h: hgt, icW, icH, padX, gapX, fs };
      }
      return g;
    }

    // ---- The meadow and the track. They never move. ----
    function drawBg() {
      const g = G, w = g.w, H = g.h, u = g.u, gy = g.groundY, dark = C.dark();
      const hz = gy - 22 * u, rigTop = gy - 99 * u;
      bg.setAttribute('viewBox', `0 0 ${w} ${H}`);
      let o = '';
      const W = g.words, clear = (x0, y0, x1, y1) => !W || x1 < W.x - 6 || x0 > W.x + W.w + 6 || y1 < W.y - 6 || y0 > W.y + W.h + 6;
      // Find a spot for a sky picture: where it was asked, or just under the words, or nowhere.
      const spot = (x, y, rx, top, bot) => {
        if (clear(x - rx, y - top, x + rx, y + bot)) return y;
        const y2 = W ? W.y + W.h + top + 8 : -1;
        return W && y2 + bot < rigTop - 4 && clear(x - rx, y2 - top, x + rx, y2 + bot) ? y2 : null;
      };
      if (dark) {
        const r = C.rng(11);
        for (let i = 0; i < 28; i++) o += `<circle cx="${f(r() * w)}" cy="${f(r() * Math.max(10, hz - 16 * u))}" r="${f(.6 + r() * 1.1)}" fill="var(--star)" opacity="${(.35 + r() * .5).toFixed(2)}"/>`;
        if (rigTop > 30) {
          const mr = clamp(u * 8, 7, 40), mx = w - g.m - mr - w * .03, my = spot(mx, g.pad + mr + 4, mr, mr, mr);
          if (my != null)
          o += `<circle cx="${f(mx)}" cy="${f(my)}" r="${f(mr)}" fill="var(--moon)"/><circle cx="${f(mx - mr * .3)}" cy="${f(my - mr * .2)}" r="${f(mr * .22)}" fill="var(--moon-2)"/><circle cx="${f(mx + mr * .35)}" cy="${f(my + mr * .3)}" r="${f(mr * .14)}" fill="var(--moon-2)"/>`;
        }
      } else if (rigTop > 40) {
        const cloud = (x, y, s) => `<g fill="var(--cloud)" opacity=".92"><circle cx="${f(x - s * .5)}" cy="${f(y)}" r="${f(s * .42)}"/><circle cx="${f(x)}" cy="${f(y - s * .2)}" r="${f(s * .55)}"/><circle cx="${f(x + s * .55)}" cy="${f(y)}" r="${f(s * .38)}"/><rect x="${f(x - s * .92)}" y="${f(y)}" width="${f(s * 1.84)}" height="${f(s * .42)}" rx="${f(s * .21)}"/></g>`;
        const cs = clamp(u * 13, 14, 72);
        [[.14, .5, 1], [.82, .28, .8]].forEach(([fx, fy, k]) => {
          const s = cs * k, x = w * fx, y = spot(x, Math.max(s * .8, rigTop * fy), s * .95, s * .75, s * .45);
          if (y != null && y + s * .45 < rigTop - 4) o += cloud(x, y, s);
        });
      }
      o += `<path d="M0,${f(hz + 2 * u)} C${f(w * .18)},${f(hz - 16 * u)} ${f(w * .32)},${f(hz - 18 * u)} ${f(w * .5)},${f(hz - 6 * u)} C${f(w * .66)},${f(hz - 20 * u)} ${f(w * .86)},${f(hz - 22 * u)} ${w},${f(hz - 8 * u)} L${w},${gy} L0,${gy} Z" fill="var(--hill)"/>`;
      o += `<path d="M0,${f(hz + 7 * u)} C${f(w * .3)},${f(hz - 1 * u)} ${f(w * .6)},${f(hz + 9 * u)} ${w},${f(hz + 3 * u)} L${w},${gy} L0,${gy} Z" fill="var(--meadow)"/>`;
      const r2 = C.rng(5);
      [.07, .3, .52, .71, .9].forEach((x, i) => {
        const tx = w * x + (r2() - .5) * 20, ty = gy - (2 + r2() * 8) * u, s = u * 3;
        if (i % 2) o += `<g><circle cx="${f(tx)}" cy="${f(ty - s * .6)}" r="${f(s * .55)}" fill="var(--petal)"/><circle cx="${f(tx)}" cy="${f(ty - s * .6)}" r="${f(s * .22)}" fill="var(--petal-mid)"/></g>`;
        else o += `<path d="M${f(tx - s)},${f(ty)} l${f(s * .5)},${f(-s * 1.4)} M${f(tx)},${f(ty)} l0,${f(-s * 1.8)} M${f(tx + s)},${f(ty)} l${f(-s * .5)},${f(-s * 1.4)}" stroke="var(--tuft)" stroke-width="${f(Math.max(1, u * .9))}" stroke-linecap="round"/>`;
      });
      o += `<rect x="0" y="${gy}" width="${w}" height="${H - gy}" fill="var(--track)"/>`;
      o += `<rect x="0" y="${gy}" width="${w}" height="${f(Math.max(2, 1.6 * u))}" fill="var(--track-lip)"/>`;
      [[.04, .8], [.97, .62], [.5, .93]].forEach(([x, y]) => { o += `<ellipse cx="${f(w * x)}" cy="${f(gy + (H - gy) * y)}" rx="${f(Math.max(2, u * 2))}" ry="${f(Math.max(1.2, u * 1.1))}" fill="var(--pebble)"/>`; });
      bg.innerHTML = o;
    }

    // ---- The bunny, the crow, the stick, and the carrot ----
    function build() {
      const g = G;
      svg.setAttribute('viewBox', `0 0 ${g.w} ${g.h}`);
      const bw = Math.max(.5, g.bw);
      svg.innerHTML = `<g id="rig" transform="translate(${f(g.ox)} ${f(g.groundY)}) scale(${g.u.toFixed(4)})">
        <ellipse id="shadow" rx="44" ry="4" fill="var(--shadow)"/>
        <g id="fxB"></g>
        <g id="lift"><g id="bob">
          <path id="rodO" fill="none" stroke="var(--rod-line)" stroke-width="7.6" stroke-linecap="round"/>
          <path id="rodA" fill="none" stroke="var(--rod-b)" stroke-width="6"/>
          <path id="rodB" fill="none" stroke="var(--rod-a)" stroke-width="6" stroke-dasharray="${f(bw)} ${f(bw)}"/>
          <circle id="rodTip" r="2.4" fill="var(--rod-line)"/>
          <g id="carrot"><g id="swing">
            <line id="string" x1="0" y1="2" x2="0" y2="20" stroke="var(--string)" stroke-width="1.1" stroke-linecap="round"/>
            <g id="grow">
              <g id="cleaves" transform="translate(0 33)">${leaves()}</g>
              <path id="cbody" fill="var(--carrot)" stroke="var(--carrot-2)" stroke-width="1" stroke-linejoin="round"/>
              <path id="ridges" d="M-5.6,40 l3.4,.7 M2.4,46.5 l2.6,-.5 M-3,54 l2.4,.5" stroke="var(--carrot-2)" stroke-width="1.1" stroke-linecap="round"/>
            </g>
          </g></g>
          <g id="legBF"><path d="${FOOT}" fill="var(--fur-2)" ${OL}/></g>
          <g id="legFF"><path d="${LEG}" fill="var(--fur-2)" ${OL}/></g>
          <g id="legBN"><path d="${FOOT}" fill="var(--fur)" ${OL}/></g>
          <g id="legFN"><path d="${LEG}" fill="var(--fur)" ${OL}/></g>
          <circle cx="-39" cy="-36" r="8.5" fill="var(--tail)" ${OL}/>
          <path d="${BODYP}" fill="var(--fur)" ${OL}/>
          <path d="M-6,-41 C3,-31 2,-15 -7,-7" fill="none" stroke="var(--fur-line)" stroke-width="1.2" stroke-linecap="round" opacity=".7"/>
          <ellipse cx="22" cy="-23" rx="7.5" ry="9.5" fill="var(--muzzle)"/>
          <path d="M-25,-42 C-23,-50 -15,-52 -9,-52 C-1,-52 4,-50 5,-44 L3,-35 C-6,-32 -16,-32 -23,-35 Z" fill="var(--saddle)" stroke="var(--saddle-trim)" stroke-width="1.4" stroke-linejoin="round"/>
          <path d="M-21,-39 C-13,-36.5 -4,-36.5 3,-39" fill="none" stroke="var(--saddle-trim)" stroke-width="1.6" stroke-linecap="round"/>
          <g id="head">
            <g id="earF"><path d="${EAR}" fill="var(--fur-2)" ${OL}/></g>
            <ellipse rx="20" ry="18.5" fill="var(--fur)" ${OL}/>
            <ellipse cx="11" cy="6" rx="9.5" ry="7.5" fill="var(--muzzle)"/>
            <g id="cheek" style="display:none"><circle r="14" fill="var(--fur)" ${OL}/><ellipse cx="4" cy="3" rx="9" ry="8" fill="var(--muzzle)"/><ellipse cx="-4" cy="5" rx="4.4" ry="2.6" fill="var(--blush)" opacity=".7"/></g>
            <ellipse cx="3" cy="8" rx="4.4" ry="2.6" fill="var(--blush)" opacity=".6"/>
            <g id="eyeO"><g class="blink"><ellipse cx="8.5" cy="-5" rx="3.6" ry="4.6" fill="var(--eye)"/><circle cx="9.9" cy="-6.8" r="1.35" fill="#fff"/></g></g>
            <path id="eyeH" d="M5,-4.2 q3.5,-4.8 7,0" fill="none" stroke="var(--eye)" stroke-width="1.9" stroke-linecap="round" style="display:none"/>
            <g class="sniff"><ellipse cx="19.2" cy="1.5" rx="2.6" ry="2" fill="var(--nose)"/></g>
            <path id="mouthC" d="M19,3.6 q-.3,3 -3.6,3 M19,3.6 q.9,2.6 2.4,2.4" fill="none" stroke="var(--fur-line)" stroke-width="1" stroke-linecap="round"/>
            <g id="mouthO" style="display:none"><ellipse rx="3.4" ry="3.1" fill="#5a1a1e"/><ellipse cy="1.4" rx="2" ry="1.1" fill="#ff8fa3"/></g>
            <g id="earN"><path d="${EAR}" fill="var(--fur)" ${OL}/><path d="${EAR_IN}" fill="var(--ear-in)" opacity=".75"/></g>
            <g id="hat" style="display:none">${leaves()}</g>
          </g>
          <g id="flyLeaves" style="display:none">${leaves()}</g>
          <g id="hearts" style="display:none"><path d="${heart(50, -80, 3.2)}" fill="var(--heart)"/><path d="${heart(59, -71.5, 2.5)}" fill="var(--heart)"/></g>
          <g id="crow" transform="translate(-10 -61)">
            <path d="M-8,1 L-25,5 L-23,-.5 L-26,-4.5 L-9,-4 Z" fill="var(--crow-2)" stroke="var(--crow-line)" stroke-width="1" stroke-linejoin="round"/>
            <path d="M-4,8.8 l-1.6,3 M-4,8.8 l1.4,3.1 M2.5,8.8 l-1.6,3 M2.5,8.8 l1.4,3.1" stroke="var(--beak)" stroke-width="1.5" stroke-linecap="round"/>
            <ellipse rx="12.5" ry="10" fill="var(--crow)" stroke="var(--crow-line)" stroke-width="1.1"/>
            <ellipse cx="5" cy="2.5" rx="6" ry="5.5" fill="var(--crow-3)"/>
            <g id="crowHead">
              <circle cx="9" cy="-14" r="8.3" fill="var(--crow)" stroke="var(--crow-line)" stroke-width="1.1"/>
              <g id="crowEyeO"><g class="blink b2"><circle cx="12.2" cy="-15.6" r="3" fill="#fff"/><circle cx="13.2" cy="-15.4" r="1.6" fill="#15161a"/></g></g>
              <path id="crowEyeH" d="M9.8,-14.6 q2.4,-3.4 4.8,0" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" style="display:none"/>
              <path d="M15,-17.6 L25,-14 L15,-10.4 Z" fill="var(--beak)" stroke="var(--beak-2)" stroke-width=".8" stroke-linejoin="round"/>
              <path d="M15.6,-14 L23,-14" stroke="var(--beak-2)" stroke-width=".7"/>
              <g id="cap">
                <path d="M1.2,-19 C1,-28 17,-28 16.8,-19 Z" fill="var(--cap)" stroke="var(--crow-line)" stroke-width=".8" stroke-linejoin="round"/>
                <path d="M9,-25.4 L9,-19.2" stroke="#fff" stroke-width="1.8"/>
                <path d="M15,-20 L22.6,-19 C23.1,-17.8 22.4,-17.4 21,-17.4 L15,-18 Z" fill="var(--cap-2)"/>
                <circle cx="9" cy="-26" r="1.4" fill="#fff"/>
              </g>
            </g>
            <g id="wing"><path d="M0,0 C7,-1 10,5 5,10 C0,13 -9,10 -13,4 C-9,3 -5,1 0,0 Z" fill="var(--crow-2)" stroke="var(--crow-line)" stroke-width="1" stroke-linejoin="round"/></g>
          </g>
        </g></g>
        <g id="fxF"></g>
      </g>`;
      E = {};
      ['rig', 'shadow', 'fxB', 'fxF', 'lift', 'bob', 'rodO', 'rodA', 'rodB', 'rodTip', 'carrot', 'swing', 'string', 'grow', 'cleaves', 'cbody', 'ridges',
        'legBF', 'legFF', 'legBN', 'legFN', 'head', 'earF', 'earN', 'cheek', 'eyeO', 'eyeH', 'mouthC', 'mouthO', 'hat', 'flyLeaves', 'hearts',
        'crowHead', 'crowEyeO', 'crowEyeH', 'wing', 'cap'].forEach(id => E[id] = svg.querySelector('#' + id));
    }

    // ---- The pose: every moving part, set from one place ----
    const P = {};
    function restPose(k) {
      const done = k === S.goal;
      Object.assign(P, { tip: tipAt(k), swing: 0, tug: 0, lift: 0, bob: 0, legF: 0, legB: 0, ear: 0, lunge: 0, headR: 0, cheek: 0, mouth: 0,
        capY: 0, capR: 0, grow: 1, fly: null, bite: done ? 2 : 0, str: done ? 0 : 18, hat: done ? 1 : 0, happy: done, hearts: done, wing: 0 });
    }
    function applyPose() {
      if (!E.rig) return;
      const tf = (el, v) => el.setAttribute('transform', v), show = (el, on) => { el.style.display = on ? '' : 'none'; };
      const sh = clamp(1 - P.lift / 60, .5, 1);
      tf(E.shadow, `translate(-3 1.5) scale(${f(sh)} 1)`);
      E.shadow.style.opacity = f(sh);
      tf(E.lift, `translate(0 ${f(-P.lift)})`);
      tf(E.bob, `translate(0 ${f(P.bob)})`);
      tf(E.legFN, `translate(20 -22.6) rotate(${f(P.legF)})`);
      tf(E.legFF, `translate(15 -22.6) rotate(${f(-P.legF * .8)})`);
      tf(E.legBN, `translate(-20 -7) rotate(${f(P.legB)})`);
      tf(E.legBF, `translate(-13 -7.5) rotate(${f(-P.legB * .8)})`);
      tf(E.head, `translate(${f(30 + P.lunge)} -50) rotate(${f(P.headR)})`);
      tf(E.earN, `translate(-6 -12.5) rotate(${f(P.ear)})`);
      tf(E.earF, `translate(-9 -12) rotate(${f(P.ear * .85 + 5)})`);
      show(E.cheek, P.cheek > .01);
      tf(E.cheek, `translate(9 7) scale(${f(Math.max(.01, P.cheek))})`);
      show(E.mouthO, P.mouth > .02); show(E.mouthC, P.mouth <= .02);
      tf(E.mouthO, `translate(17.5 7.5) scale(${f(Math.max(.01, P.mouth))})`);
      show(E.eyeO, !P.happy); show(E.eyeH, P.happy); show(E.crowEyeO, !P.happy); show(E.crowEyeH, P.happy);
      show(E.hat, P.hat > .01);
      tf(E.hat, `translate(-3 -17) rotate(-10) scale(${f(Math.max(.01, P.hat))})`);
      const d = `M${f(P.tip)},${ROD_Y} L40,${ROD_Y} C24,${ROD_Y} 22,-75 9,-75`;
      E.rodO.setAttribute('d', d); E.rodA.setAttribute('d', d); E.rodB.setAttribute('d', d);
      tf(E.rodTip, `translate(${f(P.tip)} ${ROD_Y})`);
      tf(E.carrot, `translate(${f(P.tip)} ${ROD_Y})`);
      tf(E.swing, `rotate(${f(P.swing)})`);
      E.string.setAttribute('y2', f(2 + P.str));
      show(E.string, P.str > .3);
      tf(E.grow, `translate(0 20) scale(${f(Math.max(.01, P.grow))}) translate(0 -20)`);
      const b = Math.min(2, Math.floor(P.bite));
      E.cbody.setAttribute('d', BODY[b] || BODY[0]);
      show(E.cbody, b < 2); show(E.ridges, b < 1);
      show(E.cleaves, P.hat <= 0 && !P.fly && P.bite < 3);
      show(E.flyLeaves, !!P.fly);
      if (P.fly) tf(E.flyLeaves, `translate(${f(P.fly.x)} ${f(P.fly.y)}) rotate(${f(P.fly.r)})`);
      show(E.hearts, P.hearts);
      tf(E.crowHead, `rotate(${f(P.tug)} 5 -7)`);
      tf(E.wing, `translate(-3 -2) rotate(${f(P.wing)})`);
      tf(E.cap, `translate(0 ${f(-P.capY)}) rotate(${f(P.capR)} 9 -22)`);
    }

    // ---- A small animator: keyed tweens that all feed the pose, one frame at a time ----
    const AN = new Map();
    let raf = 0;
    function anim(key, dur, fn, e = C.ease.out) {
      const old = AN.get(key);
      if (old) old.res(false);
      return new Promise(res => {
        AN.set(key, { t0: performance.now(), dur, fn, e, res });
        if (!raf) raf = requestAnimationFrame(loop);
      });
    }
    function loop(now) {
      raf = 0;
      for (const [key, a] of [...AN]) {
        const ms = Math.max(0, now - a.t0), raw = Math.min(1, ms / a.dur);
        a.fn(a.e(raw), raw, ms);
        if (raw >= 1 && AN.get(key) === a) { AN.delete(key); a.res(true); }
      }
      applyPose();
      if (AN.size && !raf) raf = requestAnimationFrame(loop);
    }
    function stopAll() {
      for (const a of AN.values()) a.res(false);
      AN.clear();
      cancelAnimationFrame(raf); raf = 0;
      [E.fxB, E.fxF].forEach(g => { if (g) g.innerHTML = ''; });
    }
    const lin = C.ease.lin;
    const tipTo = (to, dur = 460, e = C.ease.out) => { const from = P.tip; return anim('tip', dur, k => { P.tip = from + (to - from) * k; }, e); };
    const swingAnim = (sign, amp = 11, dur = 1100) => anim('swing', dur, (k, raw, ms) => { P.swing = sign * amp * Math.exp(-ms / 380) * Math.sin(ms / 540 * 2 * Math.PI) * (1 - raw); }, lin);
    const tugAnim = a => anim('tug', 420, (k, raw) => { P.tug = a * Math.sin(raw * Math.PI); }, lin);
    const runAnim = (dur = 620) => anim('run', dur, (k, raw) => {
      const ph = raw * 3 * 2 * Math.PI, env = Math.sqrt(Math.sin(raw * Math.PI));
      P.legF = -32 * Math.sin(ph) * env; P.legB = 26 * Math.sin(ph) * env;
      P.bob = -2.6 * Math.abs(Math.sin(ph)) * env; P.ear = (16 + 12 * Math.sin(ph)) * env;
    }, lin);

    // ---- Little bits that fly: dust, speed lines, crumbs, and carrot coins ----
    function puff(parent, el, frames, opt) {
      parent.appendChild(el);
      el.style.transformBox = 'fill-box'; el.style.transformOrigin = 'center';
      el.animate(frames, { fill: 'backwards', ...opt }).onfinish = () => el.remove();
    }
    function dust() {
      const r = C.rng(S.count * 31 + 7);
      for (let i = 0; i < 3; i++) {
        puff(E.fxB, svgEl('circle', { cx: f(-28 - r() * 6), cy: f(-3 - r() * 3), r: f(3 + r() * 2.2), fill: 'var(--dust)' }),
          [{ transform: 'translate(0px, 0px) scale(.4)', opacity: .9 }, { transform: `translate(${f(-8 - r() * 10)}px, ${f(-3 - r() * 6)}px) scale(1.6)`, opacity: 0 }],
          { duration: 560 + i * 80, delay: i * 90, easing: 'ease-out' });
      }
      for (let i = 0; i < 3; i++) {
        puff(E.fxB, svgEl('path', { d: `M${-50 - i * 3},${-18 - i * 11} h-11`, stroke: 'var(--speed)', 'stroke-width': '2', 'stroke-linecap': 'round', fill: 'none' }),
          [{ opacity: 0, transform: 'translateX(6px)' }, { opacity: .9, offset: .3 }, { opacity: 0, transform: 'translateX(-10px)' }],
          { duration: 480, delay: i * 70, easing: 'ease-out' });
      }
    }
    function crumbs(n) {
      const r = C.rng(n * 17 + 3), x = 30 + 6 + 20, y = -44;
      for (let i = 0; i < 6; i++) {
        const s = 1.2 + r() * 1.4;
        puff(E.fxF, svgEl('path', { d: `M${f(x)},${f(y)} l${f(s)},${f(-s * .7)} l${f(s * .4)},${f(s * 1.3)} Z`, fill: 'var(--carrot)', stroke: 'var(--carrot-2)', 'stroke-width': '.5' }),
          [{ transform: 'translate(0px, 0px) rotate(0deg)', opacity: 1 },
            { transform: `translate(${f(4 + r() * 12)}px, ${f(-6 - r() * 8)}px) rotate(${f(r() * 200)}deg)`, opacity: 1, offset: .35 },
            { transform: `translate(${f(8 + r() * 18)}px, ${f(36 + r() * 6)}px) rotate(${f(200 + r() * 300)}deg)`, opacity: 0 }],
          { duration: 700 + r() * 250, easing: 'cubic-bezier(.3,0,.8,.6)' });
      }
    }
    function coins() {
      const r = C.rng(29), x0 = 40, y0 = -66;
      for (let i = 0; i < 16; i++) {
        const a = -Math.PI * (.08 + .84 * (i / 15)) + (r() - .5) * .3, dist = 26 + r() * 30, dx = Math.cos(a) * dist, dy = Math.sin(a) * dist;
        const el = i % 3 === 2
          ? svgEl('path', { d: heart(x0, y0, 2.6), fill: 'var(--heart)' })
          : svgEl('g', {}, `<circle cx="${x0}" cy="${y0}" r="2.8" fill="var(--coin)" stroke="var(--carrot-2)" stroke-width=".6"/><circle cx="${x0}" cy="${y0}" r="1.3" fill="var(--coin-2)"/>`);
        puff(E.fxF, el, [{ transform: 'translate(0px, 0px) scale(.3)', opacity: 0 }, { transform: `translate(${f(dx)}px, ${f(dy)}px) scale(1.1)`, opacity: 1, offset: .45 },
          { transform: `translate(${f(dx * 1.2)}px, ${f(dy * 1.2 + 26)}px) scale(.9)`, opacity: 0 }], { duration: 1300 + r() * 400, delay: i * 18, easing: 'cubic-bezier(.2,.7,.5,1)' });
      }
    }

    // ---- Sounds: made by the browser, quiet by default ----
    const snd = C.snd;
    const ratchet = dir => { for (let i = 0; i < 3; i++) snd.noise({ freq: dir > 0 ? 2600 + i * 450 : 3500 - i * 450, q: 6, dur: .03, vol: .07, at: i * .06 }); };
    const patter = () => { for (let i = 0; i < 4; i++) snd.tone({ f: 170 + (i % 2) * 40, type: 'triangle', dur: .05, vol: .05, at: .02 + i * .075 }); };
    const crunch = (k = 1, at = 0) => { snd.noise({ freq: 2300, q: 1.1, dur: .09, vol: .1 * k, at }); snd.noise({ freq: 900, q: .8, dur: .06, vol: .07 * k, at: at + .03 }); snd.tone({ f: 140, type: 'triangle', dur: .07, vol: .06 * k, at }); };
    const gulpSnd = (at = 0) => snd.tone({ f: 330, f2: 120, dur: .26, vol: .12, at });
    const pop = () => snd.tone({ f: 600, f2: 1100, dur: .1, vol: .06 });
    const caw = () => { snd.tone({ f: 820, f2: 560, type: 'sawtooth', dur: .2, vol: .04, lp: 1700 }); snd.tone({ f: 880, f2: 600, type: 'sawtooth', dur: .18, vol: .035, lp: 1700, at: .25 }); };
    const flap = at => snd.noise({ type: 'lowpass', freq: 650, dur: .1, vol: .05, at });
    const thump = () => { snd.tone({ f: 120, f2: 70, dur: .14, vol: .1 }); snd.noise({ type: 'lowpass', freq: 400, dur: .1, vol: .05 }); };
    const chime = () => [659.25, 783.99, 1046.5, 1318.5, 1568].forEach((fr, i) => snd.bell(fr, { at: i * .11, vol: .05, dur: 1.4 }));
    const aww = () => snd.tone({ f: 620, f2: 430, type: 'triangle', dur: .22, vol: .05 });
    const zip = () => { snd.noise({ freq: 900, freq2: 3200, q: 3, dur: .5, vol: .04 }); snd.tone({ f: 400, f2: 700, type: 'triangle', dur: .16, vol: .04, at: .45 }); };

    // ---- Words: the reward on top, the count on the track, and the burst at the goal ----
    function drawWords() {
      const g = G, str = C.prize();
      const showIt = !!g.words && !!str && S.count < S.goal;
      wordsEl.hidden = !showIt;
      if (!showIt) return;
      const W = g.words;
      Object.assign(wordsEl.style, { left: f(W.x) + 'px', top: f(W.y) + 'px', width: f(W.w) + 'px', height: f(W.h) + 'px', padding: `0 ${f(W.padX)}px`, gap: f(W.gapX) + 'px' });
      wordsIc.style.width = f(W.icW) + 'px'; wordsIc.style.height = f(W.icH) + 'px';
      wordsTx.textContent = str;
      C.fit(wordsTx, W.fs, 9);
    }
    function syncRow() {
      const g = G, atGoal = S.count === S.goal && burstShown;
      const side = g.gap + g.btn + g.gap, x0 = side, x1 = atGoal ? g.w - g.gap - C.againWidth() - g.gap : g.w - side;
      countEl.classList.toggle('cheer', atGoal);
      countEl.textContent = atGoal && C.prize() ? t('reward.weDidIt') : t('of', { n: S.count, goal: S.goal });
      countEl.hidden = x1 - x0 < 34;
      if (countEl.hidden) return;
      Object.assign(countEl.style, { left: f(x0) + 'px', width: f(x1 - x0) + 'px', top: f(g.groundY + g.rowH * .06) + 'px', height: f(g.rowH * .88) + 'px' });
      C.fit(countEl, g.rowH * .66, 9);
      if (countEl.scrollWidth > countEl.clientWidth + 1) countEl.hidden = true;
    }
    function burstRegion() {
      const g = G, u = g.u, top = g.pad;
      const r1 = { x: g.ox + 68 * u, y: top }; r1.w = g.w - g.m - r1.x; r1.h = g.groundY - 4 * u - top;
      const r2 = { x: g.m, y: top, w: g.w - 2 * g.m, h: g.groundY - 99 * u - 4 - top };
      const sc = r => r.w > 24 && r.h > 24 ? Math.min(r.w, r.h * 1.6) : 0;
      return sc(r1) >= .8 * sc(r2) ? r1 : r2;
    }
    function drawBurst(popIn) {
      const showIt = S.count === S.goal && burstShown;
      burst.hidden = !showIt;
      burst.classList.remove('pop');
      if (!showIt) return;
      const R = burstRegion();
      let bw = R.w, bh = R.h * .94;
      if (bw / bh > 2.1) bw = bh * 2.1;
      if (bw / bh < 1.15) bh = bw / 1.15;
      Object.assign(burst.style, { left: f(R.x + (R.w - bw) / 2) + 'px', top: f(R.y + (R.h - bh) / 2) + 'px', width: f(bw) + 'px', height: f(bh) + 'px' });
      burstSvg.setAttribute('viewBox', `0 0 ${f(bw)} ${f(bh)}`);
      const N = 18, cx = bw / 2, cy = bh / 2, r = C.rng(5), lw = Math.max(1.5, Math.min(bw, bh) * .02);
      let d = '';
      for (let i = 0; i < N * 2; i++) {
        const a = i / (N * 2) * Math.PI * 2 - Math.PI / 2, k = i % 2 ? .8 + r() * .04 : 1 - r() * .06;
        d += (i ? 'L' : 'M') + f(cx + Math.cos(a) * (cx - lw * 2) * k) + ',' + f(cy + Math.sin(a) * (cy - lw * 2) * k);
      }
      const sh = burstSvg.querySelector('.sh'), st = burstSvg.querySelector('.st');
      sh.setAttribute('d', d + 'Z'); sh.setAttribute('fill', 'var(--burst-sh)'); sh.setAttribute('transform', `translate(${f(lw * 1.4)} ${f(lw * 1.8)})`);
      st.setAttribute('d', d + 'Z'); st.setAttribute('fill', 'var(--burst)'); st.setAttribute('stroke', 'var(--burst-2)'); st.setAttribute('stroke-width', f(lw)); st.setAttribute('stroke-linejoin', 'round');
      const tw = bw * .62, th = bh * .5, tx = (bw - tw) / 2, ty = (bh - th) / 2;
      const place = (el, y, hh) => Object.assign(el.style, { left: f(tx) + 'px', top: f(y) + 'px', width: f(tw) + 'px', height: f(hh) + 'px' });
      burstY.textContent = t('carrotOnAStick.yum');
      burstT.textContent = C.reward();
      place(burstY, ty, th * .32); place(burstT, ty + th * .32, th * .68);
      const big = C.fit(burstT, Math.min(th * .5, 170), 9);
      C.banner(big < 11);
      if (big < 11) { burst.hidden = true; return; }   // (too long for the burst: the shell's banner has it)
      C.fit(burstY, Math.min(th * .28, big * .8), 9);
      if (popIn && !S.rm) { void burst.offsetWidth; burst.classList.add('pop'); }
    }
    function drawStatic() {
      run++;
      stopAll();
      burstShown = S.count === S.goal;
      restPose(S.count);
      applyPose();
      drawWords(); drawBurst(false); syncRow();
      if (burstShown) C.showAgain(0);   // (a redraw can cut the ending short)
    }
    function layout(w, hh) {
      G = geometry(w, hh);
      win.style.setProperty('--btn-bottom', f(Math.max(2, (G.rowH - G.btn) / 2)) + 'px');
      drawBg();
      build();
      drawStatic();
    }

    // ---- One step ----
    function stepTo(dir) {
      if (S.rm) { drawStatic(); ratchet(dir); return; }
      tipTo(tipAt(S.count));
      swingAnim(dir > 0 ? -1 : 1);
      if (dir > 0) { tugAnim(-6); runAnim(); dust(); patter(); }
      else { tugAnim(5); anim('droop', 520, (k, raw) => { const e = Math.sin(raw * Math.PI); P.headR = 6 * e; P.ear = -7 * e; }, lin); aww(); }
      ratchet(dir);
      C.busy(dir > 0 ? 650 : 520);
    }

    // ---- The goal: chomp, chomp, cheeks, gulp, a leafy hat, a flying hop, and the burst ----
    async function finale() {
      const g = C.gen(), r = ++run, alive = () => g === C.gen() && r === run;
      C.busy(5000);
      wordsEl.hidden = true;
      if (S.rm) { drawStatic(); crunch(1); crunch(.8, .2); gulpSnd(.45); chime(); C.showAgain(0); return; }
      burstShown = false;
      tipTo(tipAt(S.goal), 480); swingAnim(-1, 8, 600); tugAnim(-6); runAnim(600); dust(); patter(); ratchet(1);
      await sleep(520); if (!alive()) return;
      const s0 = P.swing; anim('swing', 140, k => { P.swing = s0 * (1 - k); });
      const chomp = async (stage, cheekTo) => {
        await anim('lunge', 130, k => { P.lunge = 6 * k; P.mouth = k; });
        if (!alive()) return false;
        P.bite = stage; crumbs(stage); crunch(1);
        const c0 = P.cheek;
        anim('cheek', 220, k => { P.cheek = c0 + (cheekTo - c0) * k; }, C.ease.back);
        await anim('lunge', 170, k => { P.lunge = 6 * (1 - k); P.mouth = 1 - k; }, C.ease.inOut);
        return alive();
      };
      if (!await chomp(1, .65)) return;
      await sleep(110); if (!alive()) return;
      if (!await chomp(2, 1.18)) return;
      // Munch, munch, munch.
      [.05, .37, .69].forEach(at => crunch(.55, at));
      P.happy = true;
      await anim('munch', 960, (k, raw) => { const w = Math.sin(raw * 3 * 2 * Math.PI); P.cheek = 1.18 + .12 * w; P.headR = 2.4 * w; }, lin);
      if (!alive()) return;
      // Gulp. The leafy top drops onto the bunny's head.
      gulpSnd();
      P.happy = true;
      const c1 = P.cheek; anim('cheek', 260, k => { P.cheek = c1 * (1 - k); P.headR = 0; }, C.ease.inOut);
      anim('str', 300, k => { P.str = 18 * (1 - k); }, C.ease.inOut);
      const sx = P.tip, sy = ROD_Y + 33, ex = 27, ey = -67;
      await anim('fly', 560, (k, raw) => { P.fly = { x: sx + (ex - sx) * raw, y: sy + (ey - sy) * raw - 88 * raw * (1 - raw), r: -10 * raw }; }, lin);
      if (!alive()) return;
      P.fly = null; P.hat = 1; pop();
      anim('hat', 280, (k, raw) => { P.hat = 1 + .3 * Math.sin(raw * Math.PI); }, lin);
      // Carrot power: the floppy ears flap, and up they go. The crow tosses its cap.
      const room = (G.groundY - 2) / G.u - 98, L = clamp(room * .6, 4, 16), capUp = clamp(room - L + 10, 6, 26);
      caw();
      anim('capToss', 950, (k, raw) => { P.capY = capUp * 4 * raw * (1 - raw); P.capR = 360 * raw; }, lin);
      for (let i = 0; i < 8; i++) flap(i * .15);
      anim('ears', 1400, (k, raw, ms) => {
        const env = Math.min(1, Math.sin(raw * Math.PI) * 2.5);
        P.ear = (52 + 44 * Math.sin(ms / 1000 * 2 * Math.PI * 6.5)) * env; P.legF = 20 * env; P.legB = -16 * env;
        P.wing = (40 + 32 * Math.sin(ms / 1000 * 2 * Math.PI * 5 + 1)) * env;
      }, lin);
      await anim('lift', 1400, (k, raw) => {
        const up = raw < .3 ? C.ease.out(raw / .3) : raw < .7 ? 1 + .1 * Math.sin((raw - .3) / .4 * 2 * Math.PI) : 1 - Math.pow((raw - .7) / .3, 2);
        P.lift = L * up;
      }, lin);
      if (!alive()) return;
      thump();
      anim('land', 300, (k, raw) => { P.bob = 3 * Math.sin(raw * Math.PI); }, lin);
      P.hearts = true;
      burstShown = true;
      drawBurst(true); syncRow(); coins(); chime();
      C.busy(1900);
      C.showAgain(450);
    }

    // ---- Again: a fresh carrot grows on the string, and the stick slides back out ----
    async function againAnim() {
      burstShown = false;
      if (S.rm) { drawStatic(); zip(); return; }
      const g = C.gen(), r = ++run, alive = () => g === C.gen() && r === run;
      stopAll();
      restPose(S.goal);
      Object.assign(P, { happy: false, hearts: false, bite: 0, grow: 0, str: 0 });
      drawWords(); drawBurst(false); syncRow();
      C.busy(1500);
      anim('hat', 300, k => { P.hat = 1 - k; }, C.ease.inOut);
      anim('str', 260, k => { P.str = 18 * k; });
      await anim('grow', 440, k => { P.grow = k; }, C.ease.back);
      if (!alive()) return;
      zip();
      tipTo(tipAt(0), 900, C.ease.inOut); swingAnim(1, 12, 1500); tugAnim(5);
    }

    return {
      layout,
      render(o) {
        if (o.reason === 'again') { againAnim(); return; }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { syncRow(); finale(); return; }
        if (o.dir < 0 && o.from === S.goal) { drawStatic(); aww(); ratchet(-1); return; }
        if (P.bite || P.hat) drawStatic();
        syncRow(); drawWords();
        stepTo(o.dir);
      },
      bump(dir) {
        if (dir > 0 && S.count === S.goal && burstShown && !S.rm && !AN.size) {
          anim('hop', 440, (k, raw) => { const e = Math.sin(raw * Math.PI); P.lift = 7 * e; P.ear = 46 * e; }, lin);
          crunch(.5); crunch(.5, .18);
        }
      },
      theme() { drawBg(); drawStatic(); },
      motion() { drawStatic(); },
      state() {
        const g = G, u = g.u, px = x => g.ox + x * u, py = y => g.groundY + y * u;
        return {
          tip: Math.round(px(P.tip)), tipGoal: Math.round(px(TIP_GOAL)), band: +(g.bw * u).toFixed(2), gap: +((P.tip - TIP_GOAL) * u).toFixed(1),
          left: S.goal - S.count, carrot: P.bite >= 2 ? 'eaten' : P.bite >= 1 ? 'bitten' : 'whole', hat: P.hat >= 1, happy: !!P.happy,
          burst: !burst.hidden, u: +u.toFixed(3),
          mouth: [Math.round(px(47.5)), Math.round(py(-42.5))], carrotAt: [Math.round(px(P.tip)), Math.round(py(ROD_Y + 47))]
        };
      }
    };
  }
});
