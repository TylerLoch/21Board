/*
 * Hippo bath.
 * A hippo sits in a red clawfoot tub. A gold band of tiles runs across the wall: that's the goal.
 * Each tap, the foam swells one even step toward the band, a rubber duck rides up on top, and the hippo sinks in
 * a little and sighs. The count is painted big on the tub. One step left, only its eyes, ears, and nostrils peek out,
 * like a real hippo in a river, and its ears wiggle.
 * The goal: the foam reaches the band and the hippo goes under. Blub, blub, blub. Then it pops up wearing all the
 * bubbles, the duck hops onto its head, and the tub has the reward. Each bath takes a new look:
 * a bubble beard, a bubble mustache, a judge's bubble wig, and a bubble unicorn horn.
 * A tap at the goal blows a bubble out of its nose.
 */
Carrots.mode({
  key: 'hippo-bath',
  css: `
    /* ---- Hippo bath ---- */
    :root {
      --wall: #c6ebf1; --grout: #a6d7e0; --wall-2: #a3dce6; --grout-2: #88c8d3; --base: #ffffff;
      --band: #f6c23e; --band-2: #c98f12; --band-star: #fff4cc;
      --floor: #f1dcc3; --floor-2: #dcc09f;
      --tub: #d33b47; --tub-2: #b02c37; --tub-line: #7a1b24; --enamel: #ffffff; --enamel-line: #c3cad8; --brass: #e8b64d; --brass-2: #a97a1f;
      --foam: #ffffff; --foam-line: #8aa2d6; --foam-shade: #d9e4fb; --bub-1: #ffffff; --bub-2: #f1f5ff; --bub-3: #cfdcf8;
      --hip: #a898de; --hip-2: #8f7ecf; --hip-line: #47377f; --hip-belly: #cdc3f2; --hip-pink: #f39fbd; --hip-mouth: #6a2448;
      --duck: #ffd23f; --duck-2: #f0b400; --duck-line: #b07c00; --beak: #ff8a1f;
      --label: #ffffff;
    }
    :root[data-dark="1"] {
      --wall: #1d4955; --grout: #163b46; --wall-2: #173c47; --grout-2: #112f39; --base: #35505a;
      --band: #e2ad27; --band-2: #8f6a0e; --band-star: #fff0b8;
      --floor: #2f2723; --floor-2: #3d332d;
      --tub: #c93a46; --tub-2: #a02d37; --tub-line: #4f1118; --enamel: #e8ecf5; --enamel-line: #8a93a8; --brass: #d9a640; --brass-2: #8e6618;
      --foam: #eef2ff; --foam-line: #7d93cf; --foam-shade: #cdd8f4; --bub-1: #f5f8ff; --bub-2: #e5ecff; --bub-3: #bccbf0;
      --hip: #a090da; --hip-2: #8676c8; --hip-line: #2b1f5c; --hip-belly: #c3b8ee; --hip-pink: #ea92b3; --hip-mouth: #5a1d3d;
      --duck: #ffd23f; --duck-2: #eab000; --duck-line: #9a6c00; --beak: #ff8a1f;
      --label: #ffffff;
    }
    #win { background: var(--wall); }
    #scene { position: absolute; inset: 0; width: 100%; height: 100%; overflow: hidden; }
    #count {
      position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center; text-align: center;
      color: var(--label); font-weight: 850; line-height: 1.02; letter-spacing: -.01em; white-space: nowrap; overflow: hidden;
      font-variant-numeric: tabular-nums; pointer-events: none; text-shadow: 0 .05em 0 rgba(60, 0, 10, .35);
    }
    #count.cap { white-space: normal; overflow: visible; line-height: 1.12; overflow-wrap: normal; word-break: normal; text-wrap: balance; }
    #count.pop { animation: capIn .6s cubic-bezier(.2, .9, .3, 1.3) both; }
    @keyframes capIn { from { opacity: 0; transform: scale(.5); } to { opacity: 1; transform: none; } }
    body.rm #count.pop { animation: none; }
  
    .eye { transform-box: fill-box; transform-origin: center; animation: blink 5.2s infinite; }
    @keyframes blink { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(.1); } }
    .wide .pupil { animation: look 3.6s ease-in-out infinite; }
    @keyframes look { 0%, 20% { transform: translate(-2.6px, .6px); } 36%, 60% { transform: translate(2.6px, -.4px); } 76%, 100% { transform: translate(-2.6px, .6px); } }
    .earIn { transform-box: fill-box; transform-origin: 50% 100%; }
    .peek .earIn { animation: ear 2.8s ease-in-out infinite; }
    .peek .ear2 .earIn { animation-delay: .18s; }
    @keyframes ear { 0%, 70%, 100% { transform: rotate(0); } 76% { transform: rotate(-22deg); } 82% { transform: rotate(16deg); } 88% { transform: rotate(-10deg); } 94% { transform: rotate(4deg); } }
    .duckBob { transform-box: fill-box; transform-origin: 50% 100%; animation: bob 2.6s ease-in-out infinite; }
    @keyframes bob { 0%, 100% { transform: rotate(-4deg); } 50% { transform: rotate(4deg) translateY(-1.5px); } }
    .floaty { transform-box: fill-box; transform-origin: center; animation: floatUp 3.6s ease-in infinite; opacity: 0; }
    @keyframes floatUp { 0% { transform: translateY(0) scale(.5); opacity: 0; } 14% { opacity: .95; } 82% { opacity: .9; transform: translateY(-46px) scale(1); } 100% { transform: translateY(-54px) scale(1.6); opacity: 0; } }
    .lbIn, #goalStarIn, #hipBob, #duckHop { transform-box: fill-box; transform-origin: center; }
    #hipBob { transform-origin: 50% 100%; }
    #duckHop { transform-origin: 50% 100%; }
    body.rm .eye, body.rm .pupil, body.rm .earIn, body.rm .duckBob { animation: none; }
    body.rm .floaty { display: none; }
  `,
  html: `
    <svg id="scene" aria-hidden="true"></svg>
    <div id="count"></div>
  `,
  start(C) {
    'use strict';
    const { S, t, h, s: svgEl, clamp, sleep } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('scene'), countEl = $('count');
    const n1 = v => Math.round(v * 10) / 10;
    const lerp = (a, b, k) => a + (b - a) * k;

    // ---- Design units ----
    // The art is drawn in a 340 × 342 box. The wall, the gold band, and the floor run the width of the window.
    const BOX = { x0: 30, y0: -30 }, BW = 340, BH = 342;
    const FLOOR = 302, RIM = 186, GOLD = 112, TOPL = GOLD + 6, LAFTER = 172, DIVE = 196;
    const HX = 200, HY0 = 96, REL1 = 14, DX = 294, FL = 66, FR = 334;
    const LABEL = { x0: 104, x1: 296, y0: 206, y1: 266 };
    // The words at the goal may use more of the tub, still inside its red.
    const CAP = { x0: 100, x1: 300, y0: 203, y1: 278, xTight: 86 };

    // The foam rises in even steps from the rim to the gold band. The hippo sinks so that,
    // one step before the goal, only its eyes, ears, and nostrils are above the foam.
    const levelAt = n => n >= S.goal ? TOPL : RIM - (RIM - TOPL) * n / S.goal;
    const hipAt = n => { const rel0 = RIM - HY0, f = S.goal > 1 ? Math.min(1, n / (S.goal - 1)) : 1; return levelAt(n) - (rel0 + (REL1 - rel0) * f); };
    const isPeek = () => S.count === S.goal - 1 && S.count > 0;

    // ---- The looks: bubbles in the hippo's own units, its head's middle at (0, 0) ----
    function rows(list, seed) {
      const r = C.rng(seed), out = [];
      list.forEach(([y, hw, rad]) => {
        const n = Math.max(1, Math.round(2 * hw / (rad * 1.5)));
        for (let i = 0; i < n; i++) {
          const x = n === 1 ? 0 : -hw + rad * .8 + (2 * hw - rad * 1.6) * i / (n - 1);
          out.push([n1(x + (r() - .5) * 4), n1(y + (r() - .5) * 4), n1(rad * (.84 + r() * .28))]);
        }
      });
      return out;
    }
    const mirror = half => half.concat(half.filter(b => b[0] !== 0).map(([x, y, r, c]) => [-x, y, r, c]));
    const LOOKS = {
      beard: { pop: 74, duck: -58, bubbles: rows([[30, 50, 12], [45, 58, 13], [60, 60, 13.5], [75, 55, 13], [90, 46, 12.5], [104, 32, 11], [115, 15, 9.5]], 11) },
      stache: { pop: 88, duck: -58, bubbles: mirror([[9, 26, 13], [25, 32, 14], [42, 34, 13.5], [58, 30, 12], [71, 20, 10.5], [78, 7, 9], [76, -6, 7.5], [68, -13, 6], [60, -11, 5]]) },
      wig: { pop: 104, duck: -90, arm: 120, bubbles: mirror([[46, -56, 12.5], [32, -65, 13.5], [16, -70, 14], [0, -72, 14.5], [24, -82, 11], [8, -86, 11.5],
        [62, -44, 13], [76, -30, 13.5], [88, -16, 14], [70, -8, 13], [92, 6, 14.5], [74, 14, 13.5], [92, 30, 14.5], [74, 38, 13.5], [90, 54, 13.5], [72, 60, 12.5]]) },
      horn: { pop: 106, duck: null, bubbles: [[0, -62, 13, 1], [3, -84, 10.5, 1], [6, -103, 8.5, 1], [8, -118, 6.5, 1], [9, -129, 4.5, 1],
        [34, -58, 9, 1], [48, -49, 9.5, 1], [60, -36, 9, 1], [68, -21, 8.5, 1], [72, -5, 8, 1], [73, 11, 7, 1]] }
    };
    Object.values(LOOKS).forEach(L => L.bubbles.sort((a, b) => a[1] - b[1]));
    const ORDER = ['beard', 'stache', 'wig', 'horn'];
    const lookMode = C.opt('look'), curLook = () => lookMode === 'turns' ? ORDER[C.round() % 4] : lookMode;
    const duckGoal = lk => LOOKS[lk].duck == null ? [322, 184] : [HX, LOOKS[lk].pop + LOOKS[lk].duck];

    // ---- Pieces of art ----
    const star = (cx, cy, r, ri = r * .45) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? ri : r; d += (i ? 'L' : 'M') + n1(cx + Math.cos(a) * rr) + ',' + n1(cy + Math.sin(a) * rr); } return d + 'Z'; };
    // The foam's top: a row of soft bumps, each a share of its width and a height for its size.
    const BUMPS = (() => { const r = C.rng(5), out = []; let u = 0; while (u < .999) { const u1 = Math.min(1, u + .075 + r() * .05); out.push([u, u1, .26 + r() * .16]); u = u1; } return out; })();
    function foamD(L) {
      const bottom = RIM + 9, hgt = bottom - L;
      const bulge = clamp((RIM - L - 10) * .05, 0, 4), xl = FL - bulge, xr = FR + bulge, sr = clamp(hgt - 4, 3, 16);
      const a = xl + sr, b = xr - sr;
      let d = `M${n1(xl)},${bottom} L${n1(xl)},${n1(L + sr)} A${n1(sr)},${n1(sr)} 0 0 1 ${n1(a)},${n1(L)}`;
      BUMPS.forEach(([u0, u1, q]) => {
        const x0 = a + (b - a) * u0, x1 = a + (b - a) * u1, c = x1 - x0, hb = c * q, rr = (c * c / 4 + hb * hb) / (2 * hb);
        d += ` L${n1(x0)},${n1(L)} A${n1(rr)},${n1(rr)} 0 0 1 ${n1(x1)},${n1(L)}`;
      });
      return d + ` L${n1(b)},${n1(L)} A${n1(sr)},${n1(sr)} 0 0 1 ${n1(xr)},${n1(L + sr)} L${n1(xr)},${bottom} Z`;
    }
    const FOAM_TEX = (() => {
      const r = C.rng(21); let o = '';
      for (let j = 0, y = 12; y < 104; j++, y += 13) for (let x = FL + 6 + (j % 2) * 9; x < FR; x += 18) o += `<circle cx="${n1(x + (r() - .5) * 6)}" cy="${n1(y + (r() - .5) * 5)}" r="${n1(3.5 + r() * 5)}"/>`;
      return o;
    })();
    const DRIPS = [[80, 15, 7], [318, 11, 6], [103, 8, 5]];

    // The arms go up at the pop. A look with long sides, like the wig, holds them wider so the paws still show.
    function hippoSvg(pop, arm = 100) {
      const Ln = 'var(--hip-line)', F = 'var(--hip)';
      let o = `<ellipse cx="0" cy="112" rx="80" ry="68" fill="${F}" stroke="${Ln}" stroke-width="4"/><ellipse cx="0" cy="124" rx="50" ry="46" fill="var(--hip-belly)"/>`;
      if (pop) [-1, 1].forEach(sd => {
        const d = `M${sd * 50},86 Q${sd * (arm - 2)},74 ${sd * arm},14`;
        o += `<path d="${d}" fill="none" stroke="${Ln}" stroke-width="33" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${F}" stroke-width="25" stroke-linecap="round"/>` +
          `<g transform="translate(${sd * arm} 6)"><ellipse rx="17" ry="15" fill="${F}" stroke="${Ln}" stroke-width="4"/><path d="M-7,-13 v6 M0,-14 v7 M7,-13 v6" stroke="${Ln}" stroke-width="2.6" stroke-linecap="round"/></g>`;
      });
      o += '<g class="ears">' + [-1, 1].map((sd, i) => `<g class="ear${i ? ' ear2' : ''}" transform="translate(${sd * 40} -54) rotate(${sd * 18})"><g class="earIn"><ellipse rx="13" ry="11" fill="${F}" stroke="${Ln}" stroke-width="4"/><ellipse rx="6.5" ry="5.5" fill="var(--hip-pink)"/></g></g>`).join('') + '</g>';
      // The head is a few shapes outlined as one.
      const parts = '<ellipse cx="0" cy="-18" rx="50" ry="42"/><ellipse cx="0" cy="30" rx="66" ry="40"/><circle cx="-24" cy="-40" r="14"/><circle cx="24" cy="-40" r="14"/><circle cx="-22" cy="-3" r="12"/><circle cx="22" cy="-3" r="12"/>';
      o += `<g fill="${Ln}" stroke="${Ln}" stroke-width="8">${parts}</g><g fill="${F}">${parts}</g>`;
      o += [-1, 1].map(sd => `<ellipse cx="${sd * 22}" cy="-3" rx="6" ry="4.4" transform="rotate(${sd * 22} ${sd * 22} -3)" fill="${Ln}"/>`).join('');
      o += [-1, 1].map(sd => `<ellipse cx="${sd * 46}" cy="22" rx="10" ry="6" fill="var(--hip-pink)" opacity=".6"/>`).join('');
      return o + '<g id="face"></g>';
    }
    function faceSvg(mood) {
      const Ln = 'var(--hip-line)', shut = mood === 'happy' || mood === 'joy', wide = mood === 'wide';
      const eye = x => {
        if (shut) return `<path d="M${x - 10},-37 Q${x},-50 ${x + 10},-37" fill="none" stroke="${Ln}" stroke-width="4.5" stroke-linecap="round"/>`;
        const rx = wide ? 10 : 9, ry = wide ? 12 : 10;
        let e = `<g class="eye"><ellipse cx="${x}" cy="-40" rx="${rx}" ry="${ry}" fill="#fff" stroke="${Ln}" stroke-width="2.5"/><g class="pupil"><circle cx="${x + (wide ? 0 : 1)}" cy="${wide ? -40 : -37}" r="${wide ? 4.8 : 5.4}" fill="#1d1b2b"/><circle cx="${x + 2}" cy="${wide ? -42 : -39}" r="1.8" fill="#fff"/></g>`;
        if (!wide) e += `<path d="M${x - 11},-42 Q${x},-45 ${x + 11},-42 L${x + 11},-53 L${x - 11},-53Z" fill="var(--hip)"/><path d="M${x - 10},-42 Q${x},-45.5 ${x + 10},-42" fill="none" stroke="${Ln}" stroke-width="3" stroke-linecap="round"/>`;
        return e + '</g>';
      };
      const tooth = x => `<path d="M${x - 4},47 L${x - 3},40 Q${x},37 ${x + 3},40 L${x + 4},47" fill="#fff" stroke="${Ln}" stroke-width="2" stroke-linejoin="round"/>`;
      let mouth;
      if (mood === 'joy') mouth = `<path d="M-32,38 Q0,76 32,38 Q0,48 -32,38Z" fill="var(--hip-mouth)" stroke="${Ln}" stroke-width="3.5" stroke-linejoin="round"/><path d="M-13,56 Q0,67 13,56 Q0,51 -13,56Z" fill="var(--hip-pink)"/>`;
      else if (wide) mouth = `<ellipse cx="0" cy="46" rx="7" ry="8" fill="var(--hip-mouth)" stroke="${Ln}" stroke-width="2.5"/>`;
      else mouth = `<path d="M${mood === 'happy' ? '-34,40 Q0,60 34,40' : '-30,42 Q0,56 30,42'}" fill="none" stroke="${Ln}" stroke-width="4" stroke-linecap="round"/>` + tooth(-16) + tooth(16);
      return eye(-24) + eye(24) + mouth;
    }
    const DUCK = `<g class="duckBob">
        <path d="M15,-15 L27,-28 L23,-9Z" fill="var(--duck)" stroke="var(--duck-line)" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M-20,-4 C-24,-16 -12,-24 4,-22 C16,-21 25,-13 22,-3 C20,4 -18,4 -20,-4Z" fill="var(--duck)" stroke="var(--duck-line)" stroke-width="2.6"/>
        <path d="M0,-13 Q12,-16 14,-7 Q5,-4 0,-13Z" fill="var(--duck-2)"/>
        <circle cx="-9" cy="-27" r="11" fill="var(--duck)" stroke="var(--duck-line)" stroke-width="2.6"/>
        <path d="M-19,-28 Q-30,-27 -29,-22 Q-23,-19 -17,-23Z" fill="var(--beak)" stroke="#c4600a" stroke-width="1.6" stroke-linejoin="round"/>
        <circle cx="-12" cy="-30" r="2.5" fill="#1d1b2b"/><circle cx="-11.3" cy="-30.9" r=".8" fill="#fff"/></g>`;
    const bubSvg = (r, iri) => `<circle r="${r}" fill="url(#${iri ? 'iri' : 'bub'})" stroke="var(--foam-line)" stroke-width="2"/><path d="M${n1(-r * .62)},${n1(-r * .12)} A${n1(r * .64)},${n1(r * .64)} 0 0 1 ${n1(-r * .1)},${n1(-r * .64)}" fill="none" stroke="#fff" stroke-width="${n1(Math.max(1.2, r * .17))}" stroke-linecap="round"/>`;

    // ---- The scene ----
    let G = { w: 0, h: 0, k: 1, ox: 0, oy: 0, btn: 40, gap: 8 }, E = {};
    const V = { L: RIM, Hy: HY0, pose: 'bath', mood: 'calm', duck: null, look: 'beard' };
    function build() {
      const { w, h: hh, k, ox, oy } = G;
      const T = 24 * k, gw = Math.max(1, 1.3 * k);
      const b0 = oy + (GOLD - 7) * k, b1 = oy + (GOLD + 7) * k, fy = oy + FLOOR * k, px = ox + (HX - 12) * k;
      let stars = '';
      const sp = 60 * k, sx0 = ox + HX * k - Math.ceil((ox + HX * k) / sp) * sp;
      for (let x = sx0; x < w + sp; x += sp) stars += `<path d="${star(x, (b0 + b1) / 2, 4.6 * k)}"/>`;
      const tile = (id, y, f, g) => `<pattern id="${id}" patternUnits="userSpaceOnUse" x="${n1(px)}" y="${n1(y)}" width="${n1(T)}" height="${n1(T)}"><rect width="${n1(T)}" height="${n1(T)}" fill="var(${f})"/><path d="M0,${n1(gw / 2)} H${n1(T)} M${n1(gw / 2)},0 V${n1(T)}" stroke="var(${g})" stroke-width="${n1(gw)}"/></pattern>`;
      const foot = (x, sd) => `<path d="M${x - 9 * sd},272 C${x - 10 * sd},288 ${x - 14 * sd},296 ${x - 20 * sd},300 Q${x - 4 * sd},305 ${x + 9 * sd},300 C${x + 7 * sd},292 ${x + 9 * sd},284 ${x + 13 * sd},274 Z" fill="var(--brass)" stroke="var(--brass-2)" stroke-width="2.4" stroke-linejoin="round"/>`;
      svg.setAttribute('viewBox', `0 0 ${w} ${hh}`);
      svg.innerHTML = `<defs>${tile('tileU', b0, '--wall', '--grout')}${tile('tileL', b1, '--wall-2', '--grout-2')}
          <radialGradient id="bub" cx="50%" cy="56%" r="60%"><stop offset="0" style="stop-color:var(--bub-1)"/><stop offset=".55" style="stop-color:var(--bub-2)"/><stop offset="1" style="stop-color:var(--bub-3)"/></radialGradient>
          <radialGradient id="iri" cx="50%" cy="56%" r="60%"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#ffe6f4"/><stop offset=".75" stop-color="#e6dbff"/><stop offset="1" stop-color="#b9e2ff"/></radialGradient>
          <linearGradient id="foamDeep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--foam-shade)" stop-opacity="0"/><stop offset="1" style="stop-color:var(--foam-shade)" stop-opacity="1"/></linearGradient>
          <clipPath id="foamClip"><path id="foamClipP"/></clipPath>
          <clipPath id="hipClip"><rect x="40" y="-400" width="320" height="680"/></clipPath>
          <clipPath id="duckClip"><rect x="-1000" y="-1000" width="3000" height="1184"/></clipPath>
        </defs>
        <rect width="${w}" height="${n1(b0 + 1)}" fill="url(#tileU)"/>
        <rect y="${n1(b1 - 1)}" width="${w}" height="${n1(Math.max(0, fy - b1 + 1))}" fill="url(#tileL)"/>
        <g id="band"><rect y="${n1(b0)}" width="${w}" height="${n1(b1 - b0)}" fill="var(--band)"/><path d="M0,${n1(b0)} H${w} M0,${n1(b1)} H${w}" stroke="var(--band-2)" stroke-width="${n1(Math.max(1, 1.6 * k))}"/><g fill="var(--band-star)">${stars}</g><rect id="bandFlash" y="${n1(b0)}" width="${w}" height="${n1(b1 - b0)}" fill="#fff" opacity="0"/></g>
        <rect y="${n1(fy - 5 * k)}" width="${w}" height="${n1(5 * k + 1)}" fill="var(--base)"/>
        <rect y="${n1(fy)}" width="${w}" height="${n1(Math.max(0, hh - fy + 1))}" fill="var(--floor)"/>
        <path d="M0,${n1(fy + Math.max(1, k))} H${w}" stroke="var(--floor-2)" stroke-width="${n1(Math.max(1, 2 * k))}"/>
        <g id="art" transform="translate(${n1(ox)} ${n1(oy)}) scale(${k.toFixed(4)})">
          <g transform="translate(354 ${GOLD})"><g id="goalStarIn"><path d="${star(0, 0, 15, 6.7)}" fill="var(--band-star)" stroke="var(--band-2)" stroke-width="3" stroke-linejoin="round"/></g></g>
          <ellipse cx="200" cy="303" rx="146" ry="7" fill="#000" opacity=".16"/>
          <g clip-path="url(#hipClip)"><g id="hippo"><g id="hipBob"></g></g></g>
          <path id="foam" fill="var(--foam)"/>
          <g clip-path="url(#foamClip)"><g id="foamTex" fill="none" stroke="var(--foam-shade)" stroke-width="1.6">${FOAM_TEX}</g><rect x="40" y="${RIM - 44}" width="320" height="80" fill="url(#foamDeep)"/></g>
          <path id="foamLine" fill="none" stroke="var(--foam-line)" stroke-width="3" stroke-linejoin="round"/>
          ${foot(104, 1)}${foot(296, -1)}
          <path id="bowl" d="M66,194 L334,194 C334,246 318,282 282,286 L118,286 C82,282 66,246 66,194Z" fill="var(--tub)" stroke="var(--tub-line)" stroke-width="3.5" stroke-linejoin="round"/>
          <path d="M86,206 C86,238 98,262 122,274" fill="none" stroke="#fff" stroke-opacity=".26" stroke-width="7" stroke-linecap="round"/>
          <path d="M318,212 C316,244 306,264 284,275" fill="none" stroke="var(--tub-2)" stroke-width="7" stroke-linecap="round"/>
          <rect x="56" y="182" width="288" height="14" rx="7" fill="var(--enamel)" stroke="var(--enamel-line)" stroke-width="2.5"/>
          <path d="M66,186 H334" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>
          <g id="drips" fill="var(--foam)" stroke="var(--foam-line)" stroke-width="2.4"></g>
          <g id="look"></g>
          <g clip-path="url(#duckClip)"><g id="duck"><g id="duckHop">${DUCK}</g></g></g>
          <g id="fx"></g>
        </g>`;
      E = {};
      ['art', 'hippo', 'hipBob', 'foam', 'foamClipP', 'foamTex', 'foamLine', 'drips', 'look', 'duck', 'duckHop', 'fx', 'bowl', 'band', 'bandFlash', 'goalStarIn'].forEach(id => E[id] = $(id));
    }
    function buildHippo() {
      E.hipBob.innerHTML = hippoSvg(V.pose === 'pop', LOOKS[V.look].arm);
      E.face = $('face');
      setMood(V.mood, true);
      E.hippo.classList.toggle('peek', V.pose === 'bath' && isPeek());
    }
    function setMood(m, force) {
      if (m === V.mood && !force) return;
      V.mood = m;
      if (!E.face) return;
      E.face.innerHTML = faceSvg(m);
      E.face.setAttribute('class', m);
    }
    function buildLook(lk, grow) {
      if (!lk) { E.look.innerHTML = ''; return; }
      const list = LOOKS[lk].bubbles;
      let o = '';
      list.forEach(([x, y, r, iri]) => { o += `<g transform="translate(${x} ${y})"><g class="lbIn">${bubSvg(r, iri)}</g></g>`; });
      // A few small bubbles float up from the look, over and over.
      const rr = C.rng(lk.length * 7 + 3);
      for (let i = 0; i < 5; i++) {
        const b = list[Math.floor(rr() * list.length)];
        o += `<g transform="translate(${n1(b[0] + (rr() - .5) * 10)} ${n1(b[1] - b[2])})"><g class="floaty" style="animation-delay:${(i * .7 + rr() * .4).toFixed(2)}s">${bubSvg(n1(2.6 + rr() * 2.6), lk === 'horn')}</g></g>`;
      }
      E.look.innerHTML = o;
      if (grow && !S.rm) E.look.querySelectorAll('.lbIn').forEach((el, i) => el.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.25)', offset: .6 }, { transform: 'scale(1)' }], { duration: 420, delay: i * 14, easing: 'ease-out', fill: 'backwards' }));
    }

    // ---- Drawing a moment ----
    const duckPos = () => V.duck || [DX, V.L + 3];
    function paint() {
      const d = foamD(V.L);
      E.foam.setAttribute('d', d); E.foamClipP.setAttribute('d', d); E.foamLine.setAttribute('d', d);
      E.foamTex.setAttribute('transform', `translate(0 ${n1(V.L)})`);
      const tf = `translate(${HX} ${n1(V.Hy)})`;
      E.hippo.setAttribute('transform', tf); E.look.setAttribute('transform', tf);
      const dk = duckPos();
      E.duck.setAttribute('transform', `translate(${n1(dk[0])} ${n1(dk[1])}) scale(1.15)`);
      // Foam spills over the rim once the bubbles are well above it.
      const f = clamp(((RIM - V.L) / (RIM - TOPL) - .3) / .7, 0, 1);
      E.drips.innerHTML = f <= 0 ? '' : DRIPS.map(([x, len, w]) => { const l = n1(192 + len * f), a = w * .7; return `<path d="M${x - w - 4},179 C${x - w},184 ${x - a},188 ${x - a},${l} A${a},${a} 0 0 0 ${x + a},${l} C${x + a},188 ${x + w},184 ${x + w + 4},179"/>`; }).join('');
    }
    function stopAll() {
      tws.forEach(x => x.cancel()); tws = [];
      clearTimeout(moodT); clearInterval(peekT);
      if (!E.art) return;
      E.art.getAnimations({ subtree: true }).forEach(a => { if (!(a instanceof CSSAnimation)) a.cancel(); });
      E.band.getAnimations({ subtree: true }).forEach(a => a.cancel());
      E.fx.innerHTML = '';
    }
    let epoch = 0;   // Every redraw ends what was moving, even a resize in the middle of the payoff.
    function drawStatic() {
      epoch++;
      stopAll();
      const atGoal = S.count === S.goal;
      if (atGoal) {
        const lk = curLook();
        V.pose = 'pop'; V.look = lk; V.L = LAFTER; V.Hy = LOOKS[lk].pop; V.duck = duckGoal(lk); V.mood = 'joy';
        buildHippo(); buildLook(lk, false);
      } else {
        V.pose = 'bath'; V.L = levelAt(S.count); V.Hy = hipAt(S.count); V.duck = null; V.mood = isPeek() ? 'wide' : 'calm';
        buildHippo(); buildLook(null);
      }
      paint();
      syncLabel(atGoal);
      peekLoop();
      if (atGoal) C.showAgain(0);   // (a redraw can cut the ending short)
    }

    // ---- The words on the tub ----
    function placeLabel(cap) {
      const { k, ox, oy, w, h: hh, btn, gap } = G, B = cap ? CAP : LABEL;
      let x0 = ox + B.x0 * k, x1 = ox + B.x1 * k;
      const y0 = oy + B.y0 * k, y1 = oy + B.y1 * k;
      // Keep clear of the window's own buttons, which sit in the bottom corners.
      if (y1 > hh - gap - btn - 2) {
        const side = gap + btn + 4;
        const right = cap ? w - gap - C.againWidth() - 4 : w - side;
        // When Again cuts into the tub, the goal words take a little more of its left side.
        if (cap && x1 > right) x0 = ox + CAP.xTight * k;
        if (x0 < side) x0 = side;
        if (x1 > right) x1 = right;
      }
      Object.assign(countEl.style, { left: n1(x0) + 'px', top: n1(y0) + 'px', width: n1(Math.max(10, x1 - x0)) + 'px', height: n1(Math.max(10, y1 - y0)) + 'px' });
      return y1 - y0;
    }
    const fitsNow = () => countEl.scrollWidth <= countEl.clientWidth + 1 && countEl.scrollHeight <= countEl.clientHeight + 1;
    function syncLabel(cap) {
      const hgt = placeLabel(cap);
      countEl.classList.remove('cap');
      if (!cap) {
        countEl.textContent = t('of', { n: S.count, goal: S.goal });
        C.fit(countEl, hgt * .8, 9);
        return;
      }
      countEl.textContent = C.reward();
      // One line if it can be big, else two or three lines. Keep only a size that truly fits,
      // and break the line only when that makes the words clearly bigger.
      let best = 0, lines = 3;
      [[1, .62], [2, .42], [3, .29]].forEach(([n, m]) => {
        countEl.classList.toggle('cap', n > 1);
        const f = C.fit(countEl, hgt * m, 9);
        if (fitsNow() && f > best * 1.15) { best = f; lines = n; }
      });
      countEl.classList.toggle('cap', lines > 1);
      countEl.style.fontSize = (best || 9) + 'px';
      // Too long for the tub: the shell's banner goes over it.
      C.banner(best < 11);
      if (best < 11) countEl.textContent = '';
    }

    // ---- Little moving things ----
    let tws = [], moodT = 0, peekT = 0;
    function run(dur, fn) { const tw = C.tween(dur, fn, C.ease.lin); tws.push(tw); return tw.then(() => { tws = tws.filter(x => x !== tw); }); }
    function bubble(x, y, r, o) {
      const g = svgEl('g', { transform: `translate(${n1(x)} ${n1(y)})` }), inn = svgEl('g', {});
      inn.innerHTML = bubSvg(n1(r), o.iri);
      g.appendChild(inn); E.fx.appendChild(g);
      inn.style.transformBox = 'fill-box'; inn.style.transformOrigin = 'center';
      const a = inn.animate(o.frames, { duration: o.dur, delay: o.delay || 0, easing: o.easing || 'ease-out', fill: 'backwards' });
      a.onfinish = () => g.remove();
      a.oncancel = () => g.remove();
      return a;
    }
    const rise = (dy, s1 = 1) => [{ transform: 'translateY(0) scale(.3)', opacity: 0 }, { transform: `translateY(${n1(-dy * .3)}px) scale(${s1})`, opacity: 1, offset: .25 }, { transform: `translateY(${n1(-dy)}px) scale(${s1})`, opacity: 1, offset: .86 }, { transform: `translateY(${n1(-dy)}px) scale(${n1(s1 * 1.7)})`, opacity: 0 }];
    function popBubbles(n, y) {
      if (S.rm) return;
      const r = C.rng(S.count * 131 + n + 7);
      for (let i = 0; i < n; i++) bubble(lerp(FL + 24, FR - 24, r()), y + 4, 3 + r() * 4.5, { frames: rise(18 + r() * 26), dur: 700 + r() * 350, delay: r() * 180 });
    }
    function blub(x, y, big) { if (!S.rm) bubble(x, y, big ? 7 : 4.5, { frames: rise(big ? 34 : 22), dur: big ? 900 : 760 }); }
    function burst(cx, cy) {
      const r = C.rng(91);
      for (let i = 0; i < 26; i++) {
        const a = i / 26 * Math.PI * 2 + r() * .2, dist = 70 + r() * 90, dx = Math.cos(a) * dist, dy = Math.sin(a) * dist * .75 - 20;
        bubble(cx, cy, 4 + r() * 7, { frames: [{ transform: 'translate(0,0) scale(.3)', opacity: 1 }, { transform: `translate(${n1(dx * .8)}px, ${n1(dy * .8)}px) scale(1)`, opacity: 1, offset: .7 }, { transform: `translate(${n1(dx)}px, ${n1(dy)}px) scale(1.8)`, opacity: 0 }], dur: 700 + r() * 400, easing: 'cubic-bezier(.2,.7,.3,1)' });
      }
    }
    function sparkle(cx, cy, spread) {
      if (S.rm) return;
      const r = C.rng(57);
      for (let i = 0; i < 7; i++) {
        const g = svgEl('path', { d: star(cx + (r() - .5) * spread, cy + (r() - .5) * spread * .6, 5 + r() * 4, 2), fill: 'var(--band)', stroke: 'var(--band-2)', 'stroke-width': '1.2' });
        E.fx.appendChild(g);
        g.style.transformBox = 'fill-box'; g.style.transformOrigin = 'center';
        g.animate([{ transform: 'scale(0) rotate(0deg)', opacity: 0 }, { transform: 'scale(1.4) rotate(60deg)', opacity: 1, offset: .4 }, { transform: 'scale(0) rotate(140deg)', opacity: 0 }], { duration: 900, delay: i * 70, easing: 'ease-out', fill: 'backwards' }).onfinish = () => g.remove();
      }
    }
    function duckHop(hgt = 9) {
      if (S.rm) return;
      E.duckHop.animate([{ transform: 'none' }, { transform: `translateY(${-hgt}px) rotate(-12deg)`, offset: .4 }, { transform: 'translateY(1px) scale(1.08, .92)', offset: .8 }, { transform: 'none' }], { duration: 480, easing: 'ease-out' });
    }
    function peekLoop() {
      clearInterval(peekT);
      if (!isPeek() || S.rm) return;
      let side = 1;
      peekT = setInterval(() => {
        if (!isPeek() || S.rm || V.pose !== 'bath' || tws.length) return;
        side = -side;
        blub(HX + 22 * side, V.L - 2, false);
      }, 2600);
    }

    // ---- Sounds: drawn by the browser, quiet ----
    function blipUp() { [380, 520, 450].forEach((f, i) => C.snd.tone({ f, f2: f * 2.1, dur: .09, vol: .055, at: i * .06 })); }
    function squeak(at = 0) { C.snd.tone({ f: 1050, f2: 1500, glide: .07, dur: .13, vol: .03, type: 'square', lp: 2400, at }); C.snd.tone({ f: 1480, f2: 1120, dur: .1, vol: .026, type: 'square', lp: 2400, at: at + .12 }); }
    function bloop() { C.snd.tone({ f: 640, f2: 250, dur: .2, vol: .06 }); }
    function glub(i) { C.snd.tone({ f: 190 + i * 35, f2: 95 + i * 25, dur: .17, vol: .09 }); }
    function whoosh() { C.snd.noise({ freq: 450, freq2: 3200, q: .8, dur: .5, vol: .08, attack: .06 }); C.snd.tone({ f: 200, f2: 820, dur: .38, vol: .07 }); }
    function pops(n) { for (let i = 0; i < n; i++) C.snd.noise({ freq: 2400 + (i * 613) % 2200, q: 3, dur: .03, vol: .05, at: .08 + i * .055 }); }
    function chime() { [784, 988, 1175, 1568].forEach((f, i) => C.snd.bell(f, { at: i * .11, vol: .05, dur: 1.4 })); }

    // ---- A step ----
    function stepTo(dir) {
      stopAll();
      const g = C.gen(), L0 = V.L, H0 = V.Hy, L1 = levelAt(S.count), H1 = hipAt(S.count);
      E.hippo.classList.toggle('peek', isPeek());
      syncLabel(false);
      peekLoop();
      if (S.rm) { V.L = L1; V.Hy = H1; setMood(isPeek() ? 'wide' : 'calm'); paint(); if (dir > 0) { blipUp(); squeak(.1); } else bloop(); C.busy(80); return; }
      C.busy(700);
      run(640, e => { if (g !== C.gen()) return; V.L = lerp(L0, L1, dir > 0 ? C.ease.back(e) : C.ease.out(e)); V.Hy = lerp(H0, H1, C.ease.out(e)); paint(); });
      if (dir > 0) {
        setMood('happy');
        moodT = setTimeout(() => { if (g === C.gen() && S.count < S.goal) setMood(isPeek() ? 'wide' : 'calm'); }, 760);
        popBubbles(4, L1);
        duckHop();
        E.hipBob.animate([{ transform: 'none' }, { transform: 'scale(1.05, .95)', offset: .35 }, { transform: 'none' }], { duration: 460, easing: 'ease-out' });
        blipUp(); squeak(.12);
      } else { setMood(isPeek() ? 'wide' : 'calm'); bloop(); }
    }

    // ---- The goal ----
    async function finale() {
      const g = C.gen(), ep = epoch, lk = curLook(), live = () => g === C.gen() && ep === epoch;
      stopAll();
      C.busy(3600);
      if (S.rm) { drawStatic(); chime(); squeak(.35); C.showAgain(0); return; }
      syncLabel(false);
      E.hippo.classList.remove('peek');
      setMood('wide');
      // 1. The foam surges up to the gold band, and the hippo goes under.
      const L0 = V.L, H0 = V.Hy;
      glub(0);
      await run(700, e => { if (!live()) return; V.L = lerp(L0, TOPL, C.ease.out(e)); V.Hy = lerp(H0, DIVE, C.ease.inOut(clamp((e - .12) / .88, 0, 1))); paint(); });
      if (!live()) return;
      E.bandFlash.animate([{ opacity: 0 }, { opacity: .7 }, { opacity: 0 }, { opacity: .5 }, { opacity: 0 }], { duration: 900, easing: 'ease-in-out' });
      E.goalStarIn.animate([{ transform: 'none' }, { transform: 'scale(1.5) rotate(72deg)', offset: .5 }, { transform: 'rotate(144deg)' }], { duration: 800, easing: 'ease-in-out' });
      // 2. Blub, blub, blub.
      for (let i = 0; i < 3; i++) {
        blub(HX - 14 + i * 14, TOPL - 2, i === 2); glub(i + 1);
        await sleep(250);
        if (!live()) return;
      }
      await sleep(120);
      if (!live()) return;
      // 3. Up it pops, wearing all the bubbles.
      V.pose = 'pop'; V.look = lk; V.mood = 'joy';
      buildHippo(); buildLook(lk, true);
      whoosh(); pops(9);
      burst(HX, TOPL - 6);
      const Hp = LOOKS[lk].pop;
      await run(760, e => { if (!live()) return; V.L = lerp(TOPL, LAFTER, C.ease.out(e)); V.Hy = lerp(DIVE, Hp, C.ease.back(Math.min(1, e * 1.08))); paint(); });
      if (!live()) return;
      V.L = LAFTER; V.Hy = Hp; paint();
      // 4. The duck hops on.
      const from = duckPos(), to = duckGoal(lk);
      squeak();
      await run(620, e => { if (!live()) return; const q = C.ease.inOut(e); V.duck = [lerp(from[0], to[0], q), lerp(from[1], to[1], q) - Math.sin(e * Math.PI) * 56]; paint(); });
      if (!live()) return;
      V.duck = to; paint();
      duckHop(4);
      sparkle(to[0], to[1] - 30, 120);
      chime(); squeak(.5);
      syncLabel(true);
      countEl.classList.remove('pop'); void countEl.offsetWidth; countEl.classList.add('pop');
      C.showAgain(500);
    }
    // A tap at the goal: a bubble out of its nose.
    let noseBusy = false;
    function noseBubble() {
      if (noseBusy || S.rm || V.pose !== 'pop') return;
      noseBusy = true;
      const x = HX + 22, y = V.Hy - 4;
      C.snd.tone({ f: 260, f2: 700, dur: .7, vol: .05 });
      const a = bubble(x, y, 20, { frames: [{ transform: 'translate(0,0) scale(.08)', opacity: 1 }, { transform: 'translate(6px,-6px) scale(1)', opacity: 1, offset: .55 }, { transform: 'translate(10px,-46px) scale(1.05)', opacity: 1, offset: .9 }, { transform: 'translate(10px,-50px) scale(1.7)', opacity: 0 }], dur: 1500, easing: 'ease-in-out' });
      setTimeout(() => C.snd.noise({ freq: 2800, q: 2.5, dur: .05, vol: .07 }), 1350);
      const done = () => { noseBusy = false; };
      a.addEventListener('finish', done); a.addEventListener('cancel', done);
    }

    // ---- Layout ----
    function layout(w, hh) {
      const cs = getComputedStyle(win);
      const btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      const pad = Math.max(2, Math.min(w, hh) * .02);
      const k = Math.min((w - pad * 2) / BW, (hh - pad * 2) / BH);
      const ox = (w - BW * k) / 2 - BOX.x0 * k;
      // In a tall window the tub sits low, with room on the floor for the window's buttons.
      const topC = (hh - BH * k) / 2, topLow = hh - (btn + gap * 2) - (FLOOR - BOX.y0) * k;
      const top = Math.max(topC, Math.min(topLow, hh - pad - BH * k));
      G = { w, h: hh, k, ox, oy: top - BOX.y0 * k, btn, gap };
      build();
      drawStatic();
    }

    return {
      layout,
      render(o) {
        countEl.classList.remove('pop');
        if (o.reason === 'again') {
          const prev = { L: V.L, Hy: V.Hy, duck: duckPos() };
          drawStatic();
          if (!S.rm) {
            const g = C.gen(), L1 = V.L, H1 = V.Hy;
            C.busy(800);
            V.L = prev.L; V.Hy = prev.Hy; V.duck = prev.duck; paint();
            run(720, e => { if (g !== C.gen()) return; const q = C.ease.out(e); V.L = lerp(prev.L, L1, q); V.Hy = lerp(prev.Hy, H1, q); V.duck = [lerp(prev.duck[0], DX, q), lerp(prev.duck[1], L1 + 3, q) - Math.sin(e * Math.PI) * 30]; paint(); })
              .then(() => { if (g === C.gen()) { V.duck = null; paint(); } });
            pops(6); C.snd.noise({ type: 'lowpass', freq: 700, freq2: 200, dur: .6, vol: .05 });
          }
          return;
        }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { finale(); return; }
        if (o.dir < 0 && o.from === S.goal) { drawStatic(); bloop(); return; }
        stepTo(o.dir);
      },
      bump(dir) { if (dir > 0) noseBubble(); },
      rewardBox: (w, h) => ({ x: w * .05, y: G.oy + CAP.y0 * G.k, w: w * .9, h: Math.min(h * .4, (CAP.y1 - CAP.y0) * G.k) }),
      theme() { drawStatic(); },
      motion() { drawStatic(); },
      state() {
        const lk = curLook();
        return { L: n1(V.L), Hy: n1(V.Hy), want: n1(levelAt(S.count)), rim: RIM, top: TOPL, gold: GOLD, popped: V.pose === 'pop', peek: isPeek(),
          look: lk, mode: lookMode, mood: V.mood, duck: duckPos().map(n1), duckGoal: duckGoal(lk), label: countEl.textContent,
          bubbles: E.look ? E.look.querySelectorAll('.lbIn').length : 0, k: G.k };
      }
    };
  }
});
