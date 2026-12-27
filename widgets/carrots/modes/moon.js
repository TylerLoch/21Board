/*
 * Moon.
 * A night sky over the hills. A wolf pup sits on the hill and practices its howl. Each tap, the moon grows one
 * slice and the pup tries again: a squeak at first, then a bigger and bigger "a-woo". The moon's name shows as it
 * grows: new moon, crescent, half, gibbous, and full.
 * The moon grows smoothly: every step lights an equal slice of its face, so even step 1 of 30 shows, and any goal from
 * 2 to 30 works. The shapes stay true. It grows from the right, as seen from Illinois, the dark part keeps a faint glow,
 * and Again wanes it away from the right like the real moon.
 * One step before full, the pup holds its breath and two pairs of ears peek over the ridge. At full moon the moon glows
 * and rings out, the pup lets out a real AWOO, and its family rises over the ridge to howl along. The class can howl too.
 * Then the reward takes the moon's place in the words.
 * Again: the moon wanes to new, the family sinks behind the ridge, and the pup curls up to sleep.
 */
Carrots.mode({
  key: 'moon',
  css: `
    /* ---- Moon ---- */
    :root {
      --sky-1: #2b3a86; --sky-2: #4d62b6; --sky-3: #9592d8; --star: #ffffff;
      --hill-2: #3a4a8d; --hill: #24316a; --sil: #2c3a7a; --rimlight: #d6ddff;
      --shade: #26336f; --rim: rgba(255, 255, 255, .6); --glow: #fff2c4;
      --moon-1: #fffcec; --moon-2: #f8edc2; --moon-3: #e8d494; --crater: #e2cd8a; --crater-hi: #fff9e2; --mare: #dcc786;
      --cap: #ffffff; --cnt: #e3e8ff;
      --ink: #232043; --fur: #9aa4c4; --fur-2: #eef0f8; --fur-3: #6f7898; --ear-in: #f2b8c6; --mouth: #5d1d33; --tongue: #ff8fa6;
      --pack: #59648f; --pack-2: #a3acd0; --pack-3: #46507a; --arc: #fff4c8;
      --bubble: #ffffff; --bubble-ink: #232043; --zz: #eef1ff;
    }
    :root[data-dark="1"] {
      --sky-1: #04071a; --sky-2: #0d1336; --sky-3: #232a5c; --star: #fdfcf3;
      --hill-2: #161d40; --hill: #0b1029; --sil: #10173a; --rimlight: #b9c3f2;
      --shade: #1a2047; --rim: rgba(255, 255, 255, .36); --glow: #ffeeb5;
      --cap: #fff8e4; --cnt: #c9cff2;
      --fur: #8790b2; --fur-2: #dde1ee; --fur-3: #5e6688;
      --pack: #3d4570; --pack-2: #7c86b4; --pack-3: #2f3660; --arc: #ffeeb5;
      --bubble: #fff8e4; --bubble-ink: #1b1838; --zz: #dfe4ff;
    }
    #win { background: var(--sky-3); }
    #scene { position: absolute; inset: 0; width: 100%; height: 100%; display: block; overflow: hidden; }
    #txt { position: absolute; box-sizing: border-box; color: var(--cap); text-align: center; pointer-events: none; white-space: nowrap; }
    #txt.two #caption, #txt.two #count { display: block; overflow: hidden; white-space: nowrap; }
    #txt.one { display: flex; align-items: center; justify-content: center; gap: .6em; overflow: hidden; }
    #txt.one #caption, #txt.one #count { display: inline-block; flex: none; }
    #caption { font-weight: 850; letter-spacing: -.01em; text-shadow: 0 2px 0 rgba(0, 0, 0, .3); }
    #count { color: var(--cnt); font-weight: 750; font-variant-numeric: tabular-nums; }
    #caption[hidden], #count[hidden] { display: none !important; }
    #caption.pop { animation: pop .55s cubic-bezier(.2, .9, .3, 1.3) both; }
    #howl {
      position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center; pointer-events: none;
      background: var(--bubble); color: var(--bubble-ink); border-radius: 999px; font-weight: 900; white-space: nowrap; overflow: visible;
      box-shadow: 0 3px 0 rgba(0, 0, 0, .22); letter-spacing: .01em;
    }
    #howl::after {
      content: ""; position: absolute; left: -.3em; bottom: .05em; width: .9em; height: .7em; background: var(--bubble);
      clip-path: polygon(0 100%, 100% 0, 75% 85%); border-radius: 2px;
    }
    #howl[hidden] { display: none; }
    #howl.pop { animation: pop .5s cubic-bezier(.2, .9, .3, 1.4) both; }
    @keyframes pop { from { transform: scale(.4); opacity: 0; } to { transform: none; opacity: 1; } }
  
    .tw { animation: tw 3.2s ease-in-out infinite; }
    @keyframes tw { 0%, 100% { opacity: .3; } 50% { opacity: 1; } }
    .zz { animation: zz 2.6s ease-in-out infinite; }
    @keyframes zz { 0% { opacity: 0; transform: translate(0, 0); } 30% { opacity: .95; } 100% { opacity: 0; transform: translate(6px, -14px); } }
    .ptail { transform-box: fill-box; transform-origin: 100% 85%; animation: wag 1.4s ease-in-out infinite alternate; }
    .ready .ptail { animation-duration: .3s; }
    @keyframes wag { from { transform: rotate(-7deg); } to { transform: rotate(9deg); } }
    .ready { transform-box: fill-box; transform-origin: 50% 100%; animation: hold .9s ease-in-out infinite alternate; }
    @keyframes hold { from { transform: scale(1, 1); } to { transform: scale(1.025, .985); } }
    .peek { transform-box: fill-box; transform-origin: 50% 100%; animation: peek 2.4s ease-in-out infinite; }
    @keyframes peek { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-7%); } }
    body.rm .tw, body.rm .zz, body.rm .ptail, body.rm .ready, body.rm .peek, body.rm #caption.pop, body.rm #howl.pop { animation: none; }
    body.rm .zz { opacity: .9; }
  `,
  html: `
    <svg id="scene" aria-hidden="true"></svg>
    <div id="txt"><div id="caption"></div><div id="count"></div></div>
    <div id="howl" hidden></div>
  `,
  start(C) {
    'use strict';
    const { S, t, clamp, sleep } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('scene'), txt = $('txt'), capEl = $('caption'), cntEl = $('count'), howlEl = $('howl');
    const n1 = v => Math.round(v * 10) / 10;
    const PI = Math.PI, TAU = PI * 2;
    const mctx = document.createElement('canvas').getContext('2d');
    let G = null, E = {}, theta = 0, tw = null, anims = [], naming = false;
    let pupMode = 'sleep', packMode = 'hidden', trying = false, lastBump = 0;

    const lit = th => (1 - Math.cos(th)) / 2;
    const prog = () => S.goal > 0 ? S.count / S.goal : 0;
    // The phase that lights this much of the moon's face. Equal steps light equal slices, so the first and last show.
    const phaseAt = p => Math.acos(1 - 2 * clamp(p, 0, 1));
    // The moon's name at this step. Any goal works: the names show as the moon passes them.
    function phaseKey(n = S.count, g = S.goal) {
      const p = n / g;
      if (p <= 0) return 'newMoon';
      if (p >= 1) return 'full';
      if (Math.abs(p - .5) <= .06) return 'half';
      return p < .5 ? 'crescent' : 'gibbous';
    }
    const rectDist = (px, py, r) => Math.hypot(Math.max(r[0] - px, 0, px - r[2]), Math.max(r[1] - py, 0, py - r[3]));

    // ---- Where everything goes ----
    // The pup's box, in its own units (it faces right, feet at y = 0): tail to nose, ears to paws.
    const PUP = { x0: -62, x1: 58, h: 110 };
    function geometry(w, H) {
      const cs = getComputedStyle(win);
      const btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      const two = H >= 300;
      const textH = two ? clamp(Math.min(H * .16, w * .2), 40, 150) : clamp(Math.min(H * .17, w * .2), 18, 60);
      const rowH = Math.max(btn + gap * 2, textH + gap * 2);
      const feetY = H - rowH;
      const charH = clamp(Math.min(w, H) * .2, 22, 170);
      const k = charH / 100, hb = charH * .16, pad = Math.max(4, gap), top = pad * 1.5;
      const horizon = feetY - hb - charH * .32;
      const hillY = x => feetY - hb * Math.sin(PI * clamp(x / w, 0, 1));
      const g = { w, h: H, btn, gap, two, textH, rowH, feetY, charH, k, hb, pad, top, horizon, hillY, m: Math.max(4, charH * .06) };
      const px = pad - PUP.x0 * k, py = hillY(px) + charH * .03;
      g.pup = { x: px, y: py };
      const pupRect = [px + PUP.x0 * k, py - PUP.h * k, px + PUP.x1 * k, py];
      // The howl bubble sits up and to the right of the pup's raised nose.
      const bf = clamp(charH * .2, 10, 44);
      mctx.font = `900 ${bf}px ${getComputedStyle(document.body).fontFamily}`;
      const tw0 = mctx.measureText(t('moon.awoo')).width;
      const bw = Math.ceil(tw0 + bf * 1.3), bh = Math.ceil(bf * 1.65);
      const bx0 = px + 66 * k, by0 = py - 112 * k - bh / 2;
      let bub = [bx0, by0, bx0 + bw, by0 + bh];
      if (bub[2] > w - pad || bub[1] < top) bub = null;
      const solve = obs => {
        const ymin = top, ymax = horizon, xmin = pad, xmax = w - pad;
        const fits = (R, cx, cy) => cy - R >= ymin - .01 && cy + R <= ymax + .01 && cx - R >= xmin - .01 && cx + R <= xmax + .01 && obs.every(r => rectDist(cx, cy, r) >= R + g.m);
        const best = cx => { let lo = 0, hi = Math.min(w, H) * .42; for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (fits(mid, cx, ymin + mid)) lo = mid; else hi = mid; } return lo; };
        const right = Math.max(...obs.map(r => r[2]));
        const cands = [w / 2, (right + w - pad) / 2, (right + w - pad) / 2 * .5 + w / 4];
        let cx = w / 2, R = best(cx);
        cands.slice(1).forEach(c => { const r = best(c); if (r > R * 1.06) { R = r; cx = c; } });
        const cyMin = ymin + R;
        let cyMax = cyMin;
        for (let cy = cyMin; cy <= ymax - R + .01; cy += 1) { if (fits(R, cx, cy)) cyMax = cy; else break; }
        return { R, cx, cy: cyMin + (cyMax - cyMin) * .6 };
      };
      const base = [pupRect];
      let M = solve(bub ? base.concat([bub]) : base);
      if (bub) { const M2 = solve(base); if (M.R < M2.R * .85) { bub = null; M = M2; } }
      Object.assign(g, M);
      g.bub = bub; g.bf = bf; g.pupRect = pupRect;
      // The family stands on the ridge under the moon. Each one is checked against the pup and the bubble.
      const farY = x => horizon + charH * .17 + charH * .07 * Math.sin(x / w * TAU * 1.1 + .9);
      g.farY = farY;
      g.pack = [];
      if (charH >= 26) {
        const R = g.R, z0 = Math.max(g.cx - R * .95, Math.max(pupRect[2], bub ? bub[2] : 0) + g.m), z1 = Math.min(g.cx + R * .95, w - pad);
        const ALL = [[.86, -1], [.74, 1], [.5, 1]], ww = sc => (PUP.x1 - PUP.x0) * k * sc * .8;
        let list = ALL;
        const width = l => l.reduce((a, [sc]) => a + ww(sc), 0);
        if (width(list) > z1 - z0) list = [ALL[0], ALL[2]];
        if (width(list) > z1 - z0) list = [ALL[0]];
        if (width(list) > z1 - z0) list = [];
        let x = clamp(g.cx - width(list) / 2, z0, z1 - width(list));
        list.forEach(([sc, dir]) => {
          const s = k * sc, cxw = x + ww(sc) / 2, y = farY(cxw) + charH * .02;
          const r = dir > 0 ? [cxw + PUP.x0 * s, y - PUP.h * s, cxw + PUP.x1 * s, y] : [cxw - PUP.x1 * s, y - PUP.h * s, cxw - PUP.x0 * s, y];
          if (r[1] >= 0) g.pack.push({ x: cxw, y, s, dir, r });
          x += ww(sc);
        });
      }
      return g;
    }

    // ---- Drawing ----
    const sparkle = (x, y, r) => `M${n1(x)},${n1(y - r)} Q${n1(x + r * .16)},${n1(y - r * .16)} ${n1(x + r)},${n1(y)} Q${n1(x + r * .16)},${n1(y + r * .16)} ${n1(x)},${n1(y + r)} Q${n1(x - r * .16)},${n1(y + r * .16)} ${n1(x - r)},${n1(y)} Q${n1(x - r * .16)},${n1(y - r * .16)} ${n1(x)},${n1(y - r)}Z`;
    // The dark part of the moon, in the moon's own units. Waxing (0 to PI) lights it from the right; waning (PI to 2 PI) darkens it from the right.
    function shadowD(th, R) {
      th = ((th % TAU) + TAU) % TAU;
      let sx = 1;
      if (th > PI) { th = TAU - th; sx = -1; }
      const c = Math.cos(th), Ex = R * 1.3;
      if (c >= .99995) return `M${-Ex},${-Ex}H${Ex}V${Ex}H${-Ex}Z`;
      if (c <= -.99995) return 'M0,0Z';
      let sweep = c > 0 ? 1 : 0;
      if (sx < 0) sweep = 1 - sweep;
      const X = v => n1(v * sx);
      return `M${X(-Ex)},${n1(-Ex)} L0,${n1(-Ex)} L0,${n1(-R)} A${n1(Math.abs(R * c))},${n1(R)} 0 0 ${sweep} 0,${n1(R)} L0,${n1(Ex)} L${X(-Ex)},${n1(Ex)} Z`;
    }
    const MARIA = [[-.34, -.3, .3, .2, -24], [.14, -.36, .2, .15, 18], [.12, .06, .24, .18, 8], [-.48, .22, .2, .3, -8], [.56, -.14, .12, .17, 4], [-.06, .42, .16, .1, -6]];
    const CRATERS = [[-.5, -.46, .15], [.46, -.56, .1], [.6, .28, .14], [-.58, .4, .1], [.06, -.78, .07], [-.14, .66, .08], [.3, .68, .07], [.8, -.12, .06], [-.84, -.04, .07], [-.14, -.14, .17], [.28, .14, .1], [-.34, .14, .06]];
    function moonSvg(R) {
      let cr = '';
      CRATERS.forEach(([x, y, r]) => {
        const cx = x * R, cy = y * R, rr = r * R;
        cr += `<circle cx="${n1(cx)}" cy="${n1(cy)}" r="${n1(rr)}" fill="var(--crater-hi)" opacity=".8"/>`;
        cr += `<circle cx="${n1(cx - rr * .1)}" cy="${n1(cy - rr * .12)}" r="${n1(rr * .82)}" fill="var(--crater)"/>`;
      });
      let seas = '';
      MARIA.forEach(([x, y, a, b, rot]) => { seas += `<ellipse cx="${n1(x * R)}" cy="${n1(y * R)}" rx="${n1(a * R)}" ry="${n1(b * R)}" transform="rotate(${rot} ${n1(x * R)} ${n1(y * R)})" fill="var(--mare)"/>`; });
      return `<circle id="moonDisc" r="${n1(R)}" fill="url(#moonG)"/>
        <g opacity=".42" filter="url(#seaBlur)">${seas}</g><g>${cr}</g>
        <g clip-path="url(#mClip)"><path id="shadow" fill="var(--shade)" opacity=".94" filter="url(#soft)"/></g>
        <circle r="${n1(R)}" fill="none" stroke="var(--rim)" stroke-width="${n1(Math.max(1.2, R * .022))}"/>`;
    }

    // The pup faces right, feet at y = 0. mode: sleep | sit | hold | howl | try. p is how far along (0 to 1).
    function pupSvg(mode, p = 0, adult = false) {
      const I = 'var(--ink)', sw = 2.6, L = adult ? 6 : 0;
      if (mode === 'sleep') {
        return `<g class="pfig">
          <path d="M-30,-6 C-46,-4 -48,-22 -34,-26" stroke="${I}" stroke-width="${13 + sw * 2}" fill="none" stroke-linecap="round"/>
          <path d="M-30,-6 C-46,-4 -48,-22 -34,-26" stroke="var(--fur)" stroke-width="13" fill="none" stroke-linecap="round"/>
          <ellipse cx="-4" cy="-17" rx="34" ry="17" fill="var(--fur)" stroke="${I}" stroke-width="${sw}"/>
          <ellipse cx="2" cy="-9" rx="20" ry="7" fill="var(--fur-2)"/>
          <path d="M-8,-3 C6,4 30,4 40,-4" stroke="${I}" stroke-width="${12 + sw * 2}" fill="none" stroke-linecap="round"/>
          <path d="M-8,-3 C6,4 30,4 40,-4" stroke="var(--fur)" stroke-width="12" fill="none" stroke-linecap="round"/>
          <path d="M14,-34 L18,-50 L28,-34 Z" fill="var(--fur-3)" stroke="${I}" stroke-width="${sw}" stroke-linejoin="round"/>
          <circle cx="24" cy="-20" r="16" fill="var(--fur)" stroke="${I}" stroke-width="${sw}"/>
          <path d="M24,-35 L34,-48 L38,-30 Z" fill="var(--fur)" stroke="${I}" stroke-width="${sw}" stroke-linejoin="round"/>
          <ellipse cx="38" cy="-14" rx="11" ry="7.5" fill="var(--fur-2)" stroke="${I}" stroke-width="${sw}"/>
          <ellipse cx="47" cy="-16" rx="3.6" ry="3" fill="${I}"/>
          <path d="M21,-23 q4,3.4 8,0" stroke="${I}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
          <text class="zz" x="36" y="-58" font-size="15" font-weight="800" fill="var(--zz)" style="font-family:var(--font)">z</text>
          <text class="zz" x="48" y="-76" font-size="21" font-weight="800" fill="var(--zz)" style="font-family:var(--font);animation-delay:-1.3s">Z</text></g>`;
      }
      const howl = mode === 'howl' || mode === 'try', hold = mode === 'hold';
      const hr = howl ? -40 : hold ? -14 : -6 - 10 * p;
      const tailUp = hold || howl ? 1 : p;
      const tail = `M-24,-10 C-40,${n1(-10 + tailUp * 2)} -52,${n1(-18 - tailUp * 8)} ${n1(-52 + tailUp * 4)},${n1(-34 - tailUp * 14)}`;
      const eyeOpen = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${I}"/><circle cx="${n1(x + rx * .35)}" cy="${n1(y - ry * .4)}" r="${n1(rx * .36)}" fill="#fff"/>`;
      const eyeShut = (x, y, w) => `<path d="M${n1(x - w)},${y} q${w},${n1(-w * .9)} ${n1(w * 2)},0" stroke="${I}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
      const squeeze = (x, y, w) => `<path d="M${n1(x - w)},${n1(y - w * .6)} L${n1(x + w * .6)},${y} L${n1(x - w)},${n1(y + w * .6)}" stroke="${I}" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
      let face;
      if (howl) face = eyeShut(14, -17, 4.4) + eyeShut(1, -18, 3.6) + `<ellipse cx="${29 + L}" cy="6" rx="6.4" ry="${mode === 'try' ? 5 + 4 * p : 9}" fill="var(--mouth)" stroke="${I}" stroke-width="2"/><ellipse cx="${29 + L}" cy="${mode === 'try' ? n1(8 + 2 * p) : 11}" rx="3.6" ry="2.4" fill="var(--tongue)"/>`;
      else if (hold) face = squeeze(13, -17, 4.6) + squeeze(1, -18, 3.6) + `<circle cx="14" cy="0" r="9.5" fill="var(--fur)" stroke="${I}" stroke-width="2"/><path d="M24,6 q3,1.6 6,0" stroke="${I}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
      else face = eyeOpen(14, -17, adult ? 3.6 : 4.4, adult ? 4.2 : 5.2) + eyeOpen(1, -18, adult ? 3 : 3.5, adult ? 3.8 : 4.6) + `<path d="M${22 + L},7 q4,3.4 9,0" stroke="${I}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
      const head = `<path d="M-15,-24 L-19,-46 L0,-31 Z" fill="var(--fur-3)" stroke="${I}" stroke-width="${sw}" stroke-linejoin="round"/>
          <circle cx="2" cy="-12" r="22" fill="var(--fur)" stroke="${I}" stroke-width="${sw}"/>
          <path d="M-19,-4 l-6,3 l6,2 l-4,5 l7,-1" fill="var(--fur)" stroke="${I}" stroke-width="2" stroke-linejoin="round"/>
          <path d="M4,-30 L12,-48 L21,-26 Z" fill="var(--fur)" stroke="${I}" stroke-width="${sw}" stroke-linejoin="round"/>
          <path d="M8,-30 L12,-41 L17,-28 Z" fill="var(--ear-in)"/>
          <ellipse cx="12" cy="-5" rx="14" ry="11" fill="var(--fur-2)"/>
          <ellipse cx="${24 + L * .7}" cy="-1" rx="${13 + L * .55}" ry="${adult ? 8 : 9}" fill="var(--fur-2)" stroke="${I}" stroke-width="${sw}"/>
          <ellipse cx="${35 + L * 1.25}" cy="-4" rx="4.8" ry="3.8" fill="${I}"/>${face}`;
      const chest = hold ? 1.12 : 1;
      return `<g class="pfig">
        <g class="ptail"><path d="${tail}" stroke="${I}" stroke-width="${14 + sw * 2}" fill="none" stroke-linecap="round"/><path d="${tail}" stroke="var(--fur)" stroke-width="14" fill="none" stroke-linecap="round"/></g>
        <ellipse cx="-20" cy="-4" rx="11" ry="5" fill="var(--fur)" stroke="${I}" stroke-width="${sw}"/>
        <ellipse cx="-11" cy="-18" rx="24" ry="17" fill="var(--fur)" stroke="${I}" stroke-width="${sw}"/>
        <rect x="17" y="-30" width="9" height="30" rx="4.5" fill="var(--fur-3)" stroke="${I}" stroke-width="${sw}"/>
        <ellipse cx="6" cy="-35" rx="${n1(19 * chest)}" ry="28" transform="rotate(14 6 -35)" fill="var(--fur)" stroke="${I}" stroke-width="${sw}"/>
        <ellipse cx="13" cy="-33" rx="${n1(9 * chest)}" ry="19" transform="rotate(14 13 -33)" fill="var(--fur-2)"/>
        <rect x="6" y="-30" width="9" height="30" rx="4.5" fill="var(--fur)" stroke="${I}" stroke-width="${sw}"/>
        <ellipse cx="10.5" cy="-3" rx="7" ry="4" fill="var(--fur-2)" stroke="${I}" stroke-width="2"/>
        <ellipse cx="22" cy="-3" rx="7" ry="4" fill="var(--fur-2)" stroke="${I}" stroke-width="2"/>
        <g transform="translate(14 -58) rotate(${n1(hr)})">${head}</g></g>`;
    }
    // Sound rings from the pup's mouth, drawn apart from the pup so its box stays the pup's.
    function arcsSvg(mode, p) {
      if (mode !== 'howl' && mode !== 'try') return '';
      const n = mode === 'howl' ? 3 : 1 + Math.round(p * 2), sc = mode === 'howl' ? 1 : .55 + p * .45;
      let o = '';
      for (let i = 0; i < n; i++) {
        const r = (12 + i * 10) * sc, a = 38 * PI / 180;
        o += `<path class="arc" d="M${n1(38 + r * Math.cos(-a))},${n1(2 + r * Math.sin(-a))} A${n1(r)},${n1(r)} 0 0 1 ${n1(38 + r * Math.cos(a))},${n1(2 + r * Math.sin(a))}" stroke="var(--arc)" stroke-width="${n1(4.2 - i * .6)}" fill="none" stroke-linecap="round" opacity="${(1 - i * .22).toFixed(2)}"/>`;
      }
      return `<g transform="translate(14 -58) rotate(-40)">${o}</g>`;
    }
    // A grown wolf in the family: the pup's shape with a longer face, in the ridge's colors.
    function wolfSvg(mode) {
      const s = pupSvg(mode === 'peek' ? 'sit' : 'howl', 1, true);
      return `<g style="--fur:var(--pack);--fur-2:var(--pack-2);--fur-3:var(--pack-3)">${s}</g>`;
    }

    function build() {
      const g = G, R = g.R, w = g.w, H = g.h, k = g.k;
      svg.setAttribute('viewBox', `0 0 ${w} ${H}`);
      const r = C.rng(7);   // (the same stars every round: only the moon changes)
      let stars = '';
      const n = clamp(Math.round(w * H / 6000), 12, 180), sc = clamp(Math.min(w, H) / 480, .75, 2.2);
      for (let i = 0; i < n; i++) {
        const x = r() * w, y = r() * Math.max(10, g.horizon - 6), big = i % 6 === 0, rr = (.7 + r() * 1.1) * sc;
        const del = (r() * 4).toFixed(2), dur = (2.4 + r() * 2.6).toFixed(2), op = (.45 + r() * .5).toFixed(2);
        if (Math.hypot(x - g.cx, y - g.cy) < R * 1.22 + rr * 3) continue;
        if (x < g.pupRect[2] + 4 && y > g.pupRect[1] - 4) continue;
        const st = `animation-delay:-${del}s;animation-duration:${dur}s`;
        stars += big ? `<path class="tw" style="${st}" d="${sparkle(x, y, rr * 3.4)}" fill="var(--star)" opacity="${op}"/>` : `<circle class="tw" style="${st}" cx="${n1(x)}" cy="${n1(y)}" r="${n1(rr)}" fill="var(--star)" opacity="${op}"/>`;
      }
      let far = `M0,${H} `;
      for (let i = 0; i <= 36; i++) { const x = w * i / 36; far += `L${n1(x)},${n1(g.farY(x))} `; }
      far += `L${w},${H}Z`;
      let near = `M0,${H} `, rim = '';
      for (let i = 0; i <= 40; i++) { const x = w * i / 40, y = g.hillY(x); near += `L${n1(x)},${n1(y)} `; rim += `${i ? 'L' : 'M'}${n1(x)},${n1(y)} `; }
      near += `L${w},${H}Z`;
      // Pines on the far ridge, beside the moon and away from the pup.
      let pines = '';
      const pine = (x, ph) => { const y = g.farY(x) + ph * .06, pw = ph * .46; return `<path d="M${n1(x)},${n1(y - ph)} L${n1(x + pw * .36)},${n1(y - ph * .55)} L${n1(x + pw * .22)},${n1(y - ph * .55)} L${n1(x + pw * .5)},${n1(y - ph * .12)} L${n1(x - pw * .5)},${n1(y - ph * .12)} L${n1(x - pw * .22)},${n1(y - ph * .55)} L${n1(x - pw * .36)},${n1(y - ph * .55)} Z" fill="var(--sil)"/><rect x="${n1(x - ph * .035)}" y="${n1(y - ph * .14)}" width="${n1(ph * .07)}" height="${n1(ph * .16)}" fill="var(--sil)"/>`; };
      const ph = g.charH * .62, clearR = x => (Math.abs(x - g.cx) > R + ph * .3 || g.farY(x) - ph > g.cy + R + 2) && g.pack.every(m => x < m.r[0] - ph * .3 || x > m.r[2] + ph * .3);
      if (w >= 300) [.62, .74, .86, .95].forEach((f, i) => { const x = g.pupRect[2] + (w - g.pupRect[2]) * f; const hh = ph * (i % 2 ? .78 : 1); if (clearR(x) && x + hh * .25 < w - g.pad) pines += pine(x, hh); });
      const left = [];
      if (w >= 420) { const x = g.pupRect[2] + g.charH * .5; if (x < g.cx - R - ph * .3) left.push(x); }
      left.forEach(x => { pines += pine(x, ph * .7); });
      // The family's spots on the ridge.
      let pack = '';
      g.pack.forEach((m, i) => { pack += `<g class="wolf" data-i="${i}" transform="translate(${n1(m.x)} ${n1(m.y)}) scale(${(m.s * m.dir).toFixed(4)} ${m.s.toFixed(4)})"><g class="wbody"></g></g>`; });
      svg.innerHTML = `<defs>
          <linearGradient id="skyG" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${n1(g.feetY)}"><stop offset="0" style="stop-color:var(--sky-1)"/><stop offset=".58" style="stop-color:var(--sky-2)"/><stop offset="1" style="stop-color:var(--sky-3)"/></linearGradient>
          <radialGradient id="glowG"><stop offset=".44" style="stop-color:var(--glow)" stop-opacity=".7"/><stop offset=".62" style="stop-color:var(--glow)" stop-opacity=".22"/><stop offset="1" style="stop-color:var(--glow)" stop-opacity="0"/></radialGradient>
          <radialGradient id="lightG"><stop offset="0" stop-color="#ffffff" stop-opacity=".26"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>
          <radialGradient id="moonG" cx=".42" cy=".38" r=".72"><stop offset="0" style="stop-color:var(--moon-1)"/><stop offset=".6" style="stop-color:var(--moon-2)"/><stop offset="1" style="stop-color:var(--moon-3)"/></radialGradient>
          <clipPath id="mClip"><circle r="${n1(R)}"/></clipPath>
          <filter id="soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${n1(Math.max(.4, R * .014))}"/></filter>
          <filter id="seaBlur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${n1(Math.max(.6, R * .035))}"/></filter>
        </defs>
        <rect width="${w}" height="${H}" fill="url(#skyG)"/>
        <circle id="skylight" cx="${n1(g.cx)}" cy="${n1(g.cy)}" r="${n1(R * 4.2)}" fill="url(#lightG)"/>
        <g id="stars">${stars}</g>
        <circle id="glow" cx="${n1(g.cx)}" cy="${n1(g.cy)}" r="${n1(R * 2.1)}" fill="url(#glowG)"/>
        <g id="rings" transform="translate(${n1(g.cx)} ${n1(g.cy)})"></g>
        <g id="moon" transform="translate(${n1(g.cx)} ${n1(g.cy)})">${moonSvg(R)}</g>
        <g id="pack">${pack}</g>
        <path id="far" d="${far}" fill="var(--hill-2)"/>
        <g id="pines">${pines}</g>
        <path id="near" d="${near}" fill="var(--hill)"/>
        <path id="rimlight" d="${rim}" stroke="var(--rimlight)" stroke-width="${n1(Math.max(1.5, g.charH * .03))}" fill="none" stroke-linecap="round"/>
        <g id="pupWrap" transform="translate(${n1(g.pup.x)} ${n1(g.pup.y)}) scale(${k.toFixed(4)})"><g id="pupBody"></g><g id="arcs"></g></g>`;
      E = {};
      ['skylight', 'glow', 'rings', 'moon', 'shadow', 'moonDisc', 'pack', 'rimlight', 'pupWrap', 'pupBody', 'arcs'].forEach(id => E[id] = svg.querySelector('#' + id));
    }

    // ---- State on screen ----
    function setTheta(th) {
      theta = th;
      E.shadow.setAttribute('d', shadowD(th, G.R));
      const kk = lit(th);
      E.glow.style.opacity = (.1 + .8 * kk).toFixed(3);
      E.skylight.style.opacity = (kk * .95).toFixed(3);
      E.rimlight.style.opacity = (.12 + .8 * kk).toFixed(3);
    }
    function setPup(mode, p = prog()) {
      pupMode = mode;
      E.pupBody.innerHTML = pupSvg(mode, p);
      E.arcs.innerHTML = arcsSvg(mode, p);
      E.pupBody.classList.toggle('ready', mode === 'hold');
    }
    function setPack(mode) {
      packMode = G.pack.length ? mode : 'none';
      svg.querySelectorAll('.wolf').forEach((el, i) => {
        const b = el.firstElementChild, show = mode === 'howl' || (mode === 'peek' && i < 2);
        el.style.display = show ? '' : 'none';
        b.innerHTML = show ? `<g class="${mode === 'peek' ? 'peek' : ''}">${wolfSvg(mode)}</g>` : '';
        b.style.transform = mode === 'peek' ? 'translateY(64px)' : '';
      });
    }
    function setHowl(on) {
      const b = G.bub;
      howlEl.hidden = !(on && b);
      if (howlEl.hidden) return;
      howlEl.textContent = t('moon.awoo');
      Object.assign(howlEl.style, { left: b[0] + 'px', top: b[1] + 'px', width: (b[2] - b[0]) + 'px', height: (b[3] - b[1]) + 'px' });
      C.fit(howlEl, G.bf, 9);
    }
    // The moon's name and the count. At the goal, the reward and the moon's name. naming: the ending says Full moon! first.
    function drawText(pop) {
      const g = G, atGoal = S.count === S.goal, said = atGoal && !naming;
      let f = 99;
      C.banner(false);
      const aw = atGoal ? C.againWidth() : 0;
      const x0 = g.gap * 2 + g.btn + g.gap * .4;
      const x1 = atGoal ? g.w - (g.gap * 2 + aw + g.gap * .4) : g.w - x0;
      const top = g.h - g.rowH + g.gap, hh = g.rowH - g.gap * 2;
      Object.assign(txt.style, { left: x0 + 'px', width: Math.max(20, x1 - x0) + 'px', top: top + 'px', height: hh + 'px' });
      const name = t('moon.phase.' + phaseKey());
      capEl.textContent = said ? C.reward() : name;
      cntEl.textContent = said ? name : t('of', { n: S.count, goal: S.goal });
      [capEl, cntEl].forEach(el => { for (const k of ['height', 'lineHeight', 'fontSize', 'visibility', 'whiteSpace']) el.style[k] = ''; });
      txt.style.fontSize = '';
      if (g.two) {
        txt.className = 'two';
        capEl.hidden = false; cntEl.hidden = atGoal && naming;
        if (atGoal && naming) {
          capEl.style.height = capEl.style.lineHeight = hh + 'px';
          C.fit(capEl, hh * .72, 9);
        } else {
          const ch = Math.round(hh * (said ? .64 : .58)), nh = hh - ch;
          capEl.style.height = capEl.style.lineHeight = ch + 'px';
          cntEl.style.height = cntEl.style.lineHeight = nh + 'px';
          f = C.fit(capEl, ch * .8, 9);
          C.fit(cntEl, Math.min(nh * .8, f * .85), 9);
          // A long reward takes both lines.
          if (said && f < 16) {
            cntEl.hidden = true;
            Object.assign(capEl.style, { height: hh + 'px', lineHeight: '1.1', whiteSpace: 'normal' });
            f = C.fit(capEl, hh * .42, 9);
          }
        }
      } else {
        txt.className = 'one';
        txt.style.lineHeight = hh + 'px';
        capEl.hidden = false; cntEl.hidden = atGoal;
        f = C.fit(txt, hh * .66, 9);
        // Too small to read: a step shows its count alone, and the ending lets the full moon speak for itself.
        if (!said && f < hh * .5) { capEl.hidden = true; if (!atGoal) C.fit(txt, hh * .66, 9); }
      }
      if (said && f < 11) { naming = true; drawText(pop); naming = false; C.banner(true); return; }
      if (pop && !S.rm) { capEl.classList.remove('pop'); void capEl.offsetWidth; capEl.classList.add('pop'); }
    }
    function cancelAll() {
      if (tw) { tw.cancel(); tw = null; }
      anims.forEach(a => { try { a.cancel(); } catch (e) { /* gone */ } });
      anims = [];
      trying = false;
      if (E.rings) E.rings.innerHTML = '';
    }
    const an = (el, frames, opts) => { const a = el.animate(frames, opts); anims.push(a); a.finished.then(() => { anims = anims.filter(x => x !== a); }).catch(() => {}); return a; };
    function restPose() {
      if (S.count === 0) return 'sleep';
      if (S.count >= S.goal) return 'howl';
      if (S.count === S.goal - 1) return 'hold';
      return 'sit';
    }
    function drawStatic() {
      cancelAll();
      const atGoal = S.count === S.goal;
      setTheta(phaseAt(prog()));
      setPup(restPose());
      setPack(atGoal ? 'howl' : S.count === S.goal - 1 && S.count > 0 ? 'peek' : 'hidden');
      setHowl(atGoal);
      drawText(false);
    }
    function layout(w, hh) {
      G = geometry(w, hh);
      win.style.setProperty('--btn-bottom', Math.max(G.gap, (G.rowH - G.btn) / 2) + 'px');
      build();
      drawStatic();
    }

    // ---- Sounds ----
    const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98];
    const ting = () => C.snd.bell(NOTES[Math.round(clamp(prog(), 0, 1) * 8)], { vol: .05, dur: 1.2 });
    const backSnd = () => C.snd.tone({ f: 494, f2: 370, dur: .16, vol: .05, type: 'triangle' });
    const fullChime = () => [783.99, 987.77, 1174.66, 1567.98, 1975.53].forEach((f, i) => C.snd.bell(f, { at: i * .09, vol: .045, dur: 1.8 }));
    // A howl: a glide up, a held note with a wobble, and a fall. size 0 is a squeak, 1 is a real howl.
    function howlSnd(o = {}) {
      const c = C.snd.ac(); if (!c) return;
      const size = o.size ?? 1, base = o.f || 330, t0 = c.currentTime + (o.at || 0);
      const dur = .22 + size * 1.25, top = base * (1.5 + size * .4), hi = base * (size < .3 ? 2.6 : 1);
      const osc = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(), lp = c.createBiquadFilter();
      osc.type = 'triangle'; lp.type = 'lowpass'; lp.frequency.value = 1600;
      osc.frequency.setValueAtTime(hi, t0);
      osc.frequency.linearRampToValueAtTime(top * (size < .3 ? 1.6 : 1), t0 + dur * .3);
      osc.frequency.setValueAtTime(top * (size < .3 ? 1.6 : 1), t0 + dur * .7);
      osc.frequency.linearRampToValueAtTime(top * .78, t0 + dur);
      lfo.frequency.value = 5.5; lg.gain.value = 4 + size * 9;
      lfo.connect(lg); lg.connect(osc.frequency);
      const v = (o.vol ?? .07) * (.55 + size * .45);
      g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + .08); g.gain.setValueAtTime(v, t0 + dur * .75); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
      osc.connect(lp); lp.connect(g); g.connect(C.snd.out);
      osc.start(t0); lfo.start(t0); osc.stop(t0 + dur + .05); lfo.stop(t0 + dur + .05);
    }
    const familyHowl = at => { howlSnd({ f: 220, at, vol: .05 }); howlSnd({ f: 330, at: at + .25, vol: .045 }); howlSnd({ f: 440, at: at + .45, vol: .04 }); };
    const yawn = () => { [880, 698.46, 587.33, 440].forEach((f, i) => C.snd.bell(f, { at: i * .16, vol: .035, dur: 1 })); };

    // ---- Moving ----
    const moonTo = (th1, dur) => {
      const th0 = theta;
      if (tw) tw.cancel();
      tw = C.tween(dur, e => setTheta(th0 + (th1 - th0) * e), C.ease.inOut);
      return tw;
    };
    function pulse(n, big) {
      for (let i = 0; i < n; i++) {
        const c = C.s('circle', { r: n1(G.R), fill: 'none', stroke: 'var(--glow)', 'stroke-width': n1(Math.max(2, G.R * (big ? .05 : .03))) });
        c.style.transformBox = 'fill-box'; c.style.transformOrigin = 'center';
        E.rings.appendChild(c);
        const a = an(c, [{ transform: 'scale(1)', opacity: big ? .95 : .6 }, { transform: `scale(${big ? 1.9 : 1.28})`, opacity: 0 }], { duration: big ? 1300 : 650, delay: i * 220, easing: 'cubic-bezier(.2,.6,.4,1)', fill: 'both' });
        a.finished.then(() => c.remove(), () => c.remove());
      }
    }
    // Each step the pup tries a howl. Early tries squeak. Later ones sound more like the real thing.
    async function tryHowl(g) {
      const p = prog();
      trying = true;
      setPup('try', p);
      E.arcs.querySelectorAll('.arc').forEach((el, i) => an(el, [{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 0 }], { duration: 700, delay: i * 90, fill: 'both' }));
      howlSnd({ size: p * .55, f: 380 });
      await sleep(380 + p * 420);
      if (g !== C.gen()) return;
      trying = false;
      setPup(restPose());
    }
    function step(o) {
      cancelAll();
      const g = C.gen(), th1 = phaseAt(prog());
      const keyChanged = phaseKey() !== phaseKey(o.from);
      setHowl(false);
      setPack(S.count === S.goal - 1 && S.count > 0 ? 'peek' : 'hidden');
      drawText(keyChanged);
      if (S.rm) { setTheta(th1); setPup(restPose()); if (o.dir > 0) ting(); else backSnd(); C.busy(60); return; }
      moonTo(th1, o.dir > 0 ? 650 : 420);
      if (o.dir > 0) {
        pulse(1, false);
        ting();
        if (o.from === 0) {
          // Wake up.
          setPup('sit', prog());
          an(E.pupBody, [{ transform: 'translateY(16%) scale(1.12, .8)' }, { transform: 'translateY(-4%) scale(.96, 1.05)', offset: .6 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
          E.pupBody.style.transformBox = 'fill-box'; E.pupBody.style.transformOrigin = '50% 100%';
          C.busy(700);
        } else {
          tryHowl(g);
          C.busy(900);
        }
      } else {
        setPup(restPose());
        backSnd();
        C.busy(500);
      }
    }
    async function payoff() {
      const g = C.gen();
      cancelAll();
      C.busy(5400);
      naming = !S.rm; drawText(false);
      if (S.rm) { drawStatic(); fullChime(); howlSnd({ at: .3 }); familyHowl(.8); C.showAgain(0); return; }
      setPack('hidden');
      setHowl(false);
      setPup('hold');
      // The last slice fills, and the moon rings out.
      await moonTo(PI, 560);
      if (g !== C.gen()) return;
      fullChime();
      pulse(3, true);
      an(E.moon, [{ transform: `translate(${G.cx}px, ${G.cy}px) scale(1)` }, { transform: `translate(${G.cx}px, ${G.cy}px) scale(1.06)`, offset: .35 }, { transform: `translate(${G.cx}px, ${G.cy}px) scale(1)` }], { duration: 700, easing: 'ease-out' });
      drawText(true);
      await sleep(520);
      if (g !== C.gen()) return;
      // The pup takes a big breath, then howls for real.
      const breath = an(E.pupBody, [{ transform: 'none' }, { transform: 'scale(1.06, 1.08)' }], { duration: 320, easing: 'ease-in', fill: 'forwards' });
      E.pupBody.style.transformBox = 'fill-box'; E.pupBody.style.transformOrigin = '50% 100%';
      await sleep(320);
      if (g !== C.gen()) return;
      breath.cancel();
      setPup('howl');
      an(E.pupBody, [{ transform: 'scale(1.06, 1.08)' }, { transform: 'scale(.97, 1.03)', offset: .4 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
      E.arcs.querySelectorAll('.arc').forEach((el, i) => an(el, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 400, delay: i * 120, fill: 'backwards', easing: 'ease-out' }));
      howlSnd({ size: 1, f: 330 });
      setHowl(true);
      if (!howlEl.hidden) { howlEl.classList.remove('pop'); void howlEl.offsetWidth; howlEl.classList.add('pop'); }
      await sleep(700);
      if (g !== C.gen()) return;
      // The family rises over the ridge and howls along.
      setPack('howl');
      svg.querySelectorAll('.wolf .wbody').forEach((b, i) => an(b, [{ transform: 'translateY(118px)' }, { transform: 'translateY(-6px)', offset: .75 }, { transform: 'none' }], { duration: 760, delay: i * 170, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'backwards' }));
      familyHowl(.25);
      await sleep(1300);
      if (g !== C.gen()) return;
      naming = false; drawText(true);
      C.showAgain(500);
    }
    async function againAnim() {
      const g = C.gen();
      cancelAll();
      setHowl(false);
      drawText(false);
      if (S.rm) { drawStatic(); yawn(); return; }
      C.busy(1700);
      capEl.style.visibility = 'hidden';
      setPup('sleep');
      an(E.pupBody, [{ transform: 'scale(1.1, .8)', opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: 500, easing: 'ease-out' });
      E.pupBody.style.transformBox = 'fill-box'; E.pupBody.style.transformOrigin = '50% 100%';
      svg.querySelectorAll('.wolf .wbody').forEach((b, i) => an(b, [{ transform: 'none' }, { transform: 'translateY(118px)' }], { duration: 700, delay: i * 120, easing: 'ease-in', fill: 'forwards' }));
      yawn();
      // The real moon wanes from the right after it is full.
      await moonTo(TAU, 1300);
      if (g !== C.gen()) return;
      drawStatic();
      drawText(true);
    }

    return {
      layout,
      render(o) {
        naming = false;
        if (o.reason === 'again') { againAnim(); return; }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { payoff(); return; }
        if (o.dir < 0 && o.from === S.goal) { drawStatic(); backSnd(); return; }
        step(o);
      },
      bump(dir) {
        // Reduce motion keeps the howl, with nothing moving.
        if (dir > 0 && S.count === S.goal && S.rm && performance.now() - lastBump > 900) { lastBump = performance.now(); howlSnd({ size: .8, f: 350 }); }
        if (dir > 0 && S.count === S.goal && !S.rm && !anims.length) {
          pulse(1, true);
          an(E.pupBody, [{ transform: 'none' }, { transform: 'scale(1.05, 1.07)', offset: .4 }, { transform: 'none' }], { duration: 500, easing: 'ease-out' });
          E.pupBody.style.transformBox = 'fill-box'; E.pupBody.style.transformOrigin = '50% 100%';
          howlSnd({ size: .8, f: 350 });
          if (!howlEl.hidden) { howlEl.classList.remove('pop'); void howlEl.offsetWidth; howlEl.classList.add('pop'); }
        }
      },
      motion() { drawStatic(); },
      state() {
        return {
          theta: +theta.toFixed(4), lit: +lit(theta).toFixed(4), phase: phaseKey(), caption: capEl.hidden ? '' : capEl.textContent,
          pup: trying ? 'try' : pupMode, pack: packMode, wolves: G ? G.pack.length : 0, howl: !howlEl.hidden,
          R: G ? +G.R.toFixed(1) : 0, moon: G ? [Math.round(G.cx), Math.round(G.cy)] : null, bub: !!(G && G.bub), charH: G ? G.charH : 0
        };
      }
    };
  }
});
