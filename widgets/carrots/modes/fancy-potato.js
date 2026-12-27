/*
 * Fancy potato.
 * A plain potato stands on a stage. Each tap gives him one fancy thing, from googly eyes to a top hat.
 * At the goal the curtain closes and opens, the spotlight finds him, he bows, and he becomes Sir Potato.
 * His portrait joins the hall of potatoes on the wall. The goal is how many fancy things, 3 to 20.
 */
Carrots.mode({
  key: 'fancy-potato',
  again: 'fancyPotato.newPotato',
  banner: true,
  css: `
    /* ---- Fancy potato ---- */
    :root {
      --serif: Tinos, "Times New Roman", Times, "Liberation Serif", "Noto Serif", Georgia, serif;   /* the clock's */
      --wall-1: #f3e2c4; --wall-2: #e8cfa3; --wall-line: rgba(140, 90, 40, .12); --floor-1: #c98f55; --floor-2: #a86f3b; --plank: rgba(80, 45, 15, .25);
      --edge: #6b3f1d; --curtain-1: #b3172b; --curtain-2: #7d0f1e; --curtain-3: #d8344a; --gold: #e9b949; --gold-2: #b8861c;
      --sign: #3b2414; --sign-sh: rgba(255, 255, 255, .5); --cap: #7a1424; --spot-dark: rgba(20, 8, 4, .55);
    }
    :root[data-dark="1"] {
      --wall-1: #3a2c22; --wall-2: #2a1f18; --wall-line: rgba(0, 0, 0, .2); --floor-1: #6e4a2c; --floor-2: #4f331d; --plank: rgba(0, 0, 0, .35);
      --edge: #2a180b; --curtain-1: #8a1020; --curtain-2: #520a14; --curtain-3: #a8263a; --gold: #d9a93c; --gold-2: #9a6e14;
      --sign: #f6e6c8; --sign-sh: rgba(0, 0, 0, .5); --cap: #ffd98a; --spot-dark: rgba(0, 0, 0, .62);
    }
    #win { background: repeating-linear-gradient(90deg, transparent 0 46px, var(--wall-line) 46px 48px), radial-gradient(120% 90% at 50% 40%, var(--wall-1), var(--wall-2)); }
    #win > div, #win > svg { position: absolute; }
    #floor { left: 0; right: 0; bottom: 0; background:
        repeating-linear-gradient(90deg, transparent 0 calc(var(--pl, 60px) - 2px), var(--plank) calc(var(--pl, 60px) - 2px) var(--pl, 60px)),
        linear-gradient(var(--floor-1), var(--floor-2)); }
    #floor::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 4px; background: var(--edge); opacity: .55; }
    #hall { left: 0; top: 0; width: 100%; height: 100%; pointer-events: none; }
    #potato { overflow: visible; }
    .it { transform-box: fill-box; transform-origin: center; }
    #sign { display: flex; align-items: center; justify-content: center; white-space: nowrap; overflow: hidden; pointer-events: none; }
    #sign .cnt { color: var(--sign); font-weight: 850; font-variant-numeric: tabular-nums; text-shadow: 0 .04em 0 var(--sign-sh); }
    #sign .cap { color: var(--cap); font-weight: 850; }
    #sign.pop .cap { animation: capIn .45s cubic-bezier(.2, .9, .3, 1.4) both; }
    @keyframes capIn { from { transform: scale(.4); opacity: 0; } to { transform: none; opacity: 1; } }
    #sign .plaque { display: inline-flex; align-items: center; padding: .1em .8em .14em; border-radius: .35em; font-family: var(--serif); font-weight: 700; font-style: italic;
      color: #3a2504; background: linear-gradient(#ffe39a, var(--gold) 45%, var(--gold-2)); box-shadow: inset 0 0 0 .07em #fff3c4, inset 0 0 0 .12em var(--gold-2), 0 .08em .2em rgba(0, 0, 0, .35); }
    #sign.pop .plaque { animation: capIn .6s cubic-bezier(.2, .9, .3, 1.3) both; }
    body.rm #sign.pop .cap, body.rm #sign.pop .plaque { animation: none; }
    .curtain { top: 0; bottom: 0; z-index: 12; transition: width .6s cubic-bezier(.6, 0, .3, 1);
      background: repeating-linear-gradient(90deg, var(--curtain-2) 0, var(--curtain-1) 9%, var(--curtain-3) 14%, var(--curtain-1) 19%, var(--curtain-2) 25%);
      box-shadow: 0 0 18px rgba(0, 0, 0, .35); }
    #curL { left: 0; border-radius: 0 0 40% 0 / 0 0 8% 0; }
    #curR { right: 0; border-radius: 0 0 0 40% / 0 0 0 8%; }
    .curtain::after { content: ""; position: absolute; left: 0; right: 0; bottom: 18%; height: 3.5%; background: linear-gradient(var(--gold), var(--gold-2)); border-radius: 4px; }
    body.rm .curtain { transition: none; }
    #val { left: 0; right: 0; top: 0; z-index: 13; background:
        radial-gradient(circle at 50% 0, var(--curtain-1) 62%, transparent 64%) 0 0 / var(--sc, 60px) 100% repeat-x;
      filter: drop-shadow(0 3px 2px rgba(0, 0, 0, .3)); }
    #val::after { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 38%; background: linear-gradient(var(--curtain-2), var(--curtain-1)); }
    #fringe { left: 0; right: 0; z-index: 13; height: 6px; background: repeating-linear-gradient(90deg, var(--gold) 0 3px, var(--gold-2) 3px 6px); }
    #spot { inset: 0; z-index: 8; pointer-events: none; opacity: 0; transition: opacity .5s; }
    #spot.on { opacity: 1; }
    body.rm #spot { transition: none; }
    .twinkle { transform-box: fill-box; transform-origin: center; animation: tw 1.8s ease-in-out infinite; }
    @keyframes tw { 0%, 100% { transform: scale(.6); opacity: .6; } 50% { transform: scale(1.1); opacity: 1; } }
    .steam { animation: steam 2.4s ease-in-out infinite; }
    @keyframes steam { 0% { transform: translateY(4px); opacity: 0; } 40% { opacity: .8; } 100% { transform: translateY(-14px); opacity: 0; } }
    .fish { animation: swim 3s ease-in-out infinite alternate; }
    @keyframes swim { from { transform: translateX(-6px); } to { transform: translateX(6px) ; } }
    body.rm .twinkle, body.rm .steam, body.rm .fish { animation: none; }
  `,
  html: `
    <div id="floor"></div>
    <svg id="hall" aria-hidden="true"></svg>
    <svg id="potato" viewBox="0 0 520 460" preserveAspectRatio="xMidYMax meet" aria-hidden="true"></svg>
    <div id="spot"></div>
    <div id="sign"></div>
    <div id="curL" class="curtain"></div><div id="curR" class="curtain"></div>
    <div id="val"></div><div id="fringe"></div>
  `,
  start(C) {
    'use strict';
    const { S, t, h, s: svgEl, clamp, sleep } = C;
    // Dressing order, and which things to keep first when the goal is small. A goal of 5: eyes, mustache, bow tie, monocle, top hat.
    const DRESS = ['eyes', 'smile', 'brows', 'stache', 'gloves', 'shoes', 'bowtie', 'collar', 'monocle', 'flower', 'medal', 'cape', 'cane', 'teacup', 'carpet', 'fish', 'trumpets', 'sparkles', 'poodle', 'hat'];
    const PRIORITY = ['eyes', 'hat', 'stache', 'bowtie', 'monocle', 'smile', 'gloves', 'cane', 'shoes', 'cape', 'brows', 'collar', 'medal', 'teacup', 'carpet', 'flower', 'poodle', 'trumpets', 'fish', 'sparkles'];
    const pickItems = n => { const keep = new Set(PRIORITY.slice(0, n)); return DRESS.filter(k => keep.has(k)); };
    const ENTER = { hat: 'drop', trumpets: 'drop', carpet: 'unroll', cane: 'swing', cape: 'unfurl', sparkles: 'twinkle', fish: 'drop', poodle: 'slide' };
    const VARIANTS = [
      { skin: ['#dcb47c', '#c8995e', '#a7773f'], spot: '#8a5e2e', tie: '#d62839', band: '#d62839', cape: '#6b2fa3', capeIn: '#e9b949' },
      { skin: ['#d98a7a', '#b8584a', '#8f3b31'], spot: '#6e2a22', tie: '#1f8a8a', band: '#1f8a8a', cape: '#1d3c78', capeIn: '#c9d2e0' },
      { skin: ['#f0d08a', '#e0b862', '#b98c35'], spot: '#a07224', tie: '#e8508c', band: '#e8508c', cape: '#2f7a3d', capeIn: '#ffd56b' },
      { skin: ['#b98ac9', '#8f5ca3', '#663c7a'], spot: '#4f2a60', tie: '#f2a32c', band: '#f2a32c', cape: '#8f1d2c', capeIn: '#f2c94c' }
    ];
    const roman = n => ['', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'][n] || String(n + 1);

    // ---- The potato, in a 520 × 460 box. Floor at y = 430. ----
    const BODY = (() => {
      const r = C.rng(4), pts = [], N = 14;
      for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, k = 1 + (r() - .5) * .1; pts.push([260 + Math.cos(a) * 94 * k, 282 + Math.sin(a) * 120 * k]); }
      let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
      for (let i = 0; i < N; i++) {
        const p0 = pts[(i - 1 + N) % N], p1 = pts[i], p2 = pts[(i + 1) % N], p3 = pts[(i + 2) % N];
        d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)},${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)},${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
      }
      return d + 'Z';
    })();
    const star = (x, y, r, fill = '#ffe27a') => `<path d="M${x},${y - r} Q${x + r * .2},${y - r * .2} ${x + r},${y} Q${x + r * .2},${y + r * .2} ${x},${y + r} Q${x - r * .2},${y + r * .2} ${x - r},${y} Q${x - r * .2},${y - r * .2} ${x},${y - r}Z" fill="${fill}"/>`;
    const glove = (x, y, flip) => `<g transform="translate(${x} ${y}) scale(${flip} 1)"><circle r="17" fill="#fff" stroke="#cfcfcf" stroke-width="2"/><ellipse cx="-14" cy="-8" rx="7" ry="10" fill="#fff" stroke="#cfcfcf" stroke-width="2" transform="rotate(-30 -14 -8)"/><path d="M-4,-6 l9,0 M-4,1 l9,0 M-4,8 l9,0" stroke="#d9d9d9" stroke-width="2" stroke-linecap="round"/><rect x="8" y="-11" width="10" height="22" rx="4" fill="#fff" stroke="#cfcfcf" stroke-width="2"/></g>`;
    function art(items, v, opts = {}) {
      const has = k => items.includes(k), V = VARIANTS[v % VARIANTS.length];
      const it = (k, svg) => has(k) ? `<g class="it" data-k="${k}">${svg}</g>` : '';
      let o = `<defs><radialGradient id="sk${opts.id || ''}" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="${V.skin[0]}"/><stop offset=".6" stop-color="${V.skin[1]}"/><stop offset="1" stop-color="${V.skin[2]}"/></radialGradient>
        <linearGradient id="gd${opts.id || ''}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0b0"/><stop offset=".5" stop-color="#e9b949"/><stop offset="1" stop-color="#a87a14"/></linearGradient></defs>`;
      const GD = `url(#gd${opts.id || ''})`;
      o += it('carpet', `<path d="M150,418 L370,418 L420,460 L100,460Z" fill="#c8102e"/><path d="M150,418 L370,418 L374,421 L146,421Z" fill="${GD}"/><path d="M104,456 L416,456 L420,460 L100,460Z" fill="${GD}"/>`);
      o += it('cape', `<path d="M196,226 C150,280 132,360 128,424 C200,436 320,436 392,424 C388,360 370,280 324,226 Z" fill="${V.cape}"/><path d="M128,424 C200,436 320,436 392,424 L392,416 C320,428 200,428 128,416Z" fill="${V.capeIn}"/>`);
      // Legs and shoes.
      o += it('shoes', `<path d="M236,392 L232,418 M284,392 L288,418" stroke="#222" stroke-width="7" stroke-linecap="round"/><path d="M206,430 Q206,412 230,412 Q246,412 246,424 L246,430Z" fill="#141414"/><path d="M314,430 Q314,412 290,412 Q274,412 274,424 L274,430Z" fill="#141414"/><ellipse cx="222" cy="417" rx="7" ry="3" fill="#fff" opacity=".6"/><ellipse cx="298" cy="417" rx="7" ry="3" fill="#fff" opacity=".6"/>`);
      if (!has('shoes')) o += `<ellipse cx="260" cy="428" rx="78" ry="7" fill="#000" opacity=".16"/>`;
      // Body.
      o += `<g class="body"><path d="${BODY}" fill="url(#sk${opts.id || ''})"/>
        <g fill="${V.spot}" opacity=".55"><ellipse cx="214" cy="200" rx="5" ry="3"/><ellipse cx="318" cy="330" rx="6" ry="3.4"/><ellipse cx="200" cy="350" rx="4" ry="2.6"/><ellipse cx="300" cy="182" rx="3.6" ry="2.4"/><ellipse cx="238" cy="380" rx="4" ry="2.4"/></g>
        <ellipse cx="226" cy="214" rx="26" ry="44" fill="#fff" opacity=".13" transform="rotate(18 226 214)"/></g>`;
      o += it('collar', (() => { let p = ''; for (let i = 0; i < 14; i++) { const a = Math.PI * (i / 13), x = 260 - Math.cos(a) * 82, y = 334 + Math.sin(a) * 16; p += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="13" fill="#fffdf6" stroke="#e1dccf" stroke-width="2"/>`; } return p; })());
      o += it('medal', `<path d="M196,330 L190,358 L204,358 Z M212,330 L218,358 L204,358Z" fill="#2b5fb8"/><path d="M200,330 L204,358 L208,330Z" fill="#d62839"/><circle cx="204" cy="372" r="17" fill="${GD}" stroke="#a87a14" stroke-width="2.5"/>${star(204, 372, 9, '#fff3c4')}`);
      o += it('flower', `<path d="M318,352 q8,14 -2,26" stroke="#2f8f3a" stroke-width="3.5" fill="none"/><ellipse cx="330" cy="370" rx="7" ry="3.5" fill="#3fae4a" transform="rotate(-30 330 370)"/>${[0, 72, 144, 216, 288].map(a => `<ellipse cx="${(318 + Math.cos(a * Math.PI / 180) * 8).toFixed(1)}" cy="${(350 + Math.sin(a * Math.PI / 180) * 8).toFixed(1)}" rx="8" ry="6.5" fill="#ff5c8a" transform="rotate(${a} ${(318 + Math.cos(a * Math.PI / 180) * 8).toFixed(1)} ${(350 + Math.sin(a * Math.PI / 180) * 8).toFixed(1)})"/>`).join('')}<circle cx="318" cy="350" r="5" fill="#ffd23f"/>`);
      o += it('eyes', `<g class="eye"><circle cx="226" cy="238" r="26" fill="#fff" stroke="#1d1d1d" stroke-width="3.5"/><g class="pupil" data-cx="226" data-cy="238"><circle cx="226" cy="246" r="12.5" fill="#1d1d1d"/></g></g>
        <g class="eye"><circle cx="294" cy="238" r="26" fill="#fff" stroke="#1d1d1d" stroke-width="3.5"/><g class="pupil" data-cx="294" data-cy="238"><circle cx="294" cy="246" r="12.5" fill="#1d1d1d"/></g></g>`);
      if (!has('eyes')) o += `<path d="M216,244 q10,6 20,0 M284,244 q10,6 20,0" stroke="${V.spot}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/>`;
      o += it('brows', `<path d="M198,202 Q224,182 250,200 Q224,192 198,206Z" fill="#3b2412" stroke="#3b2412" stroke-width="5" stroke-linejoin="round"/><path d="M322,202 Q296,182 270,200 Q296,192 322,206Z" fill="#3b2412" stroke="#3b2412" stroke-width="5" stroke-linejoin="round"/>`);
      o += it('monocle', `<circle cx="294" cy="238" r="33" fill="#bfe3ff" fill-opacity=".18" stroke="${GD}" stroke-width="6"/><path d="M322,256 Q348,300 328,340" stroke="#e9b949" stroke-width="2.5" fill="none" stroke-dasharray="4 3"/>`);
      o += it('smile', `<path d="M222,306 Q260,340 298,306" stroke="#5a1a14" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M236,318 Q260,332 284,318 Q260,326 236,318Z" fill="#fff"/>`);
      if (!has('smile') && !has('stache')) o += `<path d="M244,312 q16,6 32,0" stroke="${V.spot}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/>`;
      o += it('stache', `<path d="M260,284 C246,272 222,276 214,292 C206,306 190,300 192,288 C186,304 206,318 224,304 C236,296 250,298 260,294 C270,298 284,296 296,304 C314,318 334,304 328,288 C330,300 314,306 306,292 C298,276 274,272 260,284Z" fill="#2a1a0e"/>`);
      o += it('bowtie', `<path d="M260,348 L222,328 L222,368 Z M260,348 L298,328 L298,368Z" fill="${V.tie}" stroke="rgba(0,0,0,.25)" stroke-width="2" stroke-linejoin="round"/><rect x="250" y="338" width="20" height="20" rx="5" fill="${V.tie}" stroke="rgba(0,0,0,.3)" stroke-width="2"/><circle cx="236" cy="340" r="3" fill="#fff" opacity=".6"/><circle cx="284" cy="356" r="3" fill="#fff" opacity=".6"/>`);
      // Arms and gloves, with what they hold.
      o += it('gloves', `<path d="M172,300 Q140,296 120,274" stroke="#1d1d1d" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M348,300 Q378,306 398,318" stroke="#1d1d1d" stroke-width="6" fill="none" stroke-linecap="round"/>${glove(112, 266, 1)}${glove(404, 322, -1)}`);
      o += it('cane', `<path d="M408,330 L430,428" stroke="#1d1d1d" stroke-width="7" stroke-linecap="round"/><path d="M402,304 Q398,284 416,284 Q432,286 428,302" stroke="${GD}" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="430" cy="428" r="5" fill="${GD}"/>`);
      o += it('teacup', `<ellipse cx="104" cy="250" rx="26" ry="6" fill="#fff" stroke="#c9c9c9" stroke-width="2"/><path d="M86,224 L122,224 Q122,248 104,248 Q86,248 86,224Z" fill="#fff" stroke="#c9c9c9" stroke-width="2"/><path d="M122,230 q12,2 6,12 q-4,4 -8,2" stroke="#c9c9c9" stroke-width="3" fill="none"/><path d="M90,232 L118,232" stroke="#6fb4d8" stroke-width="3"/><g class="steam" fill="none" stroke="#ffffff" stroke-opacity=".9" stroke-width="3" stroke-linecap="round"><path d="M96,216 q-6,-8 0,-16 q6,-8 0,-14"/><path d="M110,214 q-6,-8 0,-16"/></g>`);
      o += it('fish', `<ellipse cx="62" cy="428" rx="34" ry="5" fill="#000" opacity=".15"/><circle cx="62" cy="396" r="36" fill="#bfe8ff" fill-opacity=".45" stroke="#e6f6ff" stroke-width="3"/><path d="M28,402 Q62,412 96,402 L96,404 A36,36 0 0 1 28,404Z" fill="#7cc8f0" opacity=".6"/><rect x="36" y="358" width="52" height="6" rx="3" fill="#e6f6ff" opacity=".8"/><g class="fish"><path d="M48,396 Q60,382 74,396 Q60,408 48,396Z" fill="#ff8c1a"/><path d="M74,396 L86,388 L84,404Z" fill="#ffb347"/><circle cx="54" cy="394" r="2" fill="#1d1d1d"/></g><ellipse cx="44" cy="380" rx="5" ry="9" fill="#fff" opacity=".55" transform="rotate(20 44 380)"/>`);
      o += it('poodle', `<g transform="translate(468 0)" stroke="#c2185b" stroke-width="1.6" stroke-opacity=".55"><path d="M-14,392 L-16,426 M10,392 L12,426" stroke="#f06292" stroke-width="7" stroke-linecap="round" stroke-opacity="1"/><circle cx="-16" cy="426" r="6.5" fill="#f48fb1"/><circle cx="12" cy="426" r="6.5" fill="#f48fb1"/><ellipse cx="-2" cy="386" rx="24" ry="14" fill="#f48fb1"/><circle cx="28" cy="372" r="8.5" fill="#f48fb1"/><path d="M22,380 Q30,376 28,370" stroke="#f06292" stroke-width="4" fill="none" stroke-opacity="1"/><circle cx="-24" cy="362" r="15" fill="#f48fb1"/><circle cx="-25" cy="346" r="11" fill="#f8bbd0"/><ellipse cx="-36" cy="366" rx="8" ry="6" fill="#f48fb1"/><circle cx="-43" cy="366" r="3" fill="#1d1d1d" stroke="none"/><circle cx="-28" cy="360" r="2.4" fill="#1d1d1d" stroke="none"/><ellipse cx="-14" cy="366" rx="6" ry="11" fill="#ec407a"/><path d="M-34,376 L-14,376" stroke="#d62839" stroke-width="3" stroke-opacity="1"/></g>`);
      o += it('trumpets', `<g><path d="M18,118 L18,92 L64,100 L64,114 Z" fill="#d62839"/><path d="M18,118 l7,6 l7,-6 l7,6 l7,-6 l7,6 l7,-6 l4,0 L64,114" fill="#d62839"/><path d="M18,96 L118,80 L118,90 L18,104Z" fill="${GD}"/><path d="M110,70 Q138,85 110,100Z" fill="${GD}" stroke="#a87a14" stroke-width="2"/></g>
        <g transform="translate(520 0) scale(-1 1)"><path d="M18,118 L18,92 L64,100 L64,114 Z" fill="#d62839"/><path d="M18,118 l7,6 l7,-6 l7,6 l7,-6 l7,6 l7,-6 l4,0 L64,114" fill="#d62839"/><path d="M18,96 L118,80 L118,90 L18,104Z" fill="${GD}"/><path d="M110,70 Q138,85 110,100Z" fill="${GD}" stroke="#a87a14" stroke-width="2"/></g>`);
      o += it('sparkles', [[150, 170, 12], [376, 150, 14], [128, 330, 9], [394, 260, 10], [180, 116, 8], [344, 100, 9], [440, 200, 7], [84, 190, 8]].map(([x, y, r], i) => `<g class="twinkle" style="animation-delay:${(i * .23).toFixed(2)}s">${star(x, y, r)}</g>`).join(''));
      o += it('hat', `<g class="hat" transform="rotate(-7 260 170)"><rect x="214" y="58" width="92" height="104" rx="6" fill="#1b1b1f"/><rect x="214" y="132" width="92" height="18" fill="${V.band}"/><ellipse cx="260" cy="164" rx="76" ry="13" fill="#232328"/><ellipse cx="260" cy="60" rx="46" ry="9" fill="#2a2a30"/><rect x="226" y="68" width="10" height="60" rx="5" fill="#fff" opacity=".12"/></g>`);
      return o;
    }

    // ---- Stage ----
    const $ = id => document.getElementById(id);
    const win = $('win'), pot = $('potato'), sign = $('sign'), floorEl = $('floor'), hallSvg = $('hall'), spot = $('spot'), curL = $('curL'), curR = $('curR'), val = $('val'), fringe = $('fringe');
    let G = {}, items = [], round = 0, showing = 'count', capTimer = 0;
    // The portraits: those kept, each { n: how many things he had, r: which potato he was }, and at the goal, this one's.
    const HALL = 40;
    let kept = [], done = false;
    const hall = () => (done ? kept.concat({ n: S.goal, r: round }) : kept);
    function layout(w, hh) {
      const btn = parseFloat(getComputedStyle(win).getPropertyValue('--btn')) || 40, gap = parseFloat(getComputedStyle(win).getPropertyValue('--btn-gap')) || 8;
      G = { w, h: hh, btn, gap };
      G.cur = Math.round(clamp(w * .075, 10, 120));
      G.valH = Math.round(clamp(hh * .07, 10, 56));
      G.row = btn + gap * 2;
      // The potato stands on the floor just above the sign row.
      const top = G.valH + 6, bot = hh - G.row + 4;
      const boxW = w - G.cur * 2 - 8, boxH = bot - top;
      const sc = Math.min(boxW / 520, boxH / 460);
      G.bannerH = clamp(hh * .13, 26, 120);
      G.sc = sc; G.pw = 520 * sc; G.ph = 460 * sc; G.px = (w - G.pw) / 2; G.py = bot - G.ph;
      Object.assign(pot.style, { left: G.px + 'px', top: G.py + 'px', width: G.pw + 'px', height: G.ph + 'px' });
      const floorTop = G.py + 404 * sc;
      Object.assign(floorEl.style, { top: floorTop + 'px' });
      floorEl.style.setProperty('--pl', Math.max(24, w / 14) + 'px');
      Object.assign(sign.style, { left: (btn + gap * 3) + 'px', width: (w - (btn + gap * 3) * 2) + 'px', top: (hh - G.row) + 'px', height: G.row + 'px' });
      [curL, curR].forEach(c => { c.style.width = G.cur + 'px'; });
      Object.assign(val.style, { height: G.valH + 'px' });
      val.style.setProperty('--sc', Math.max(30, G.valH * 1.6) + 'px');
      fringe.style.top = (G.valH - 2) + 'px';
      spot.style.background = `radial-gradient(ellipse ${G.pw * .42}px ${G.ph * .62}px at ${w / 2}px ${G.py + G.ph * .55}px, transparent 55%, var(--spot-dark) 100%),
        linear-gradient(${w / 2 > 0 ? 'rgba(255,248,220,.0)' : ''}, rgba(255,248,220,0))`;
      draw();
    }
    function draw() {
      items = pickItems(S.goal); done = S.count === S.goal;
      pot.innerHTML = art(items, round, { id: 'm' });
      syncItems(false);
      drawHall();
      drawSign();
      spot.classList.toggle('on', S.count === S.goal);
    }
    function syncItems() {
      pot.querySelectorAll('.it').forEach(el => { const i = items.indexOf(el.dataset.k); el.style.display = i < S.count ? '' : 'none'; });
      look(null);
      const goal = S.count === S.goal;
      const hat = pot.querySelector('.hat');
      pot.style.transformOrigin = '50% 93%';
      makeRoom(goal);
      pot.style.transform = goal && S.rm ? 'rotate(-10deg)' : '';
      if (hat) hat.setAttribute('transform', goal && S.rm ? 'translate(-26 -46) rotate(-24 260 170)' : 'rotate(-7 260 170)');
      roses(goal);
    }
    // He steps back as far as he must, so the reward's banner goes over his hat.
    function makeRoom(on, slowly) {
      pot.style.transition = slowly && !S.rm ? 'scale .45s ease-in-out' : 'none';
      const over = G.valH + 6 + G.bannerH - G.py - G.ph * .03;
      pot.style.scale = on && over > 0 ? String(Math.max(.4, 1 - over / (G.ph * .9))) : '';
    }
    // Googly eyes look at the newest thing.
    function look(k) {
      const pupils = pot.querySelectorAll('.pupil');
      if (!pupils.length) return;
      let tx = 260, ty = 520;
      const el = k && pot.querySelector(`.it[data-k="${k}"]`);
      if (el && k !== 'eyes') { const b = el.getBBox(); tx = b.x + b.width / 2; ty = b.y + b.height / 2; }
      pupils.forEach(p => {
        const cx = +p.dataset.cx, cy = +p.dataset.cy, a = Math.atan2(ty - cy, tx - cx), d = 9;
        const dx = Math.cos(a) * d, dy = Math.sin(a) * d - 8;
        p.setAttribute('transform', `translate(${dx.toFixed(1)} ${dy.toFixed(1)})`);
        if (!S.rm && k) p.animate([{ transform: `translate(${(-dx).toFixed(1)}px, ${(-dy - 16).toFixed(1)}px)` }, { transform: `translate(${(dx * .3).toFixed(1)}px, ${(dy * .3 - 4).toFixed(1)}px)`, offset: .5 }, { transform: 'translate(0px, 0px)' }], { duration: 520, easing: 'ease-out', composite: 'add' });
      });
    }
    function roses(on) {
      pot.querySelectorAll('.rose').forEach(r => r.remove());
      if (!on) return;
      [[170, 432, -20], [352, 436, 14], [300, 448, 70]].forEach(([x, y, a], i) => {
        const g = svgEl('g', { class: 'rose', transform: `translate(${x} ${y}) rotate(${a})` }, `<path d="M0,0 L34,0" stroke="#2f8f3a" stroke-width="3.5"/><ellipse cx="22" cy="-4" rx="6" ry="3" fill="#3fae4a" transform="rotate(-24 22 -4)"/><circle cx="-4" cy="0" r="9" fill="#d61f45"/><path d="M-9,-2 q5,-6 10,0 M-8,3 q5,-5 9,1" stroke="#9e1230" stroke-width="2" fill="none"/>`);
        pot.appendChild(g);
      });
    }
    function title(r) { return t('fancyPotato.sir') + (r ? ' ' + roman(r) : ''); }
    function drawSign(mode) {
      showing = mode || (S.count === S.goal ? 'plaque' : 'count');
      sign.classList.remove('pop');
      if (showing === 'plaque') sign.innerHTML = `<span class="plaque">${esc(title(round))}</span>`;
      else if (showing === 'cap') sign.innerHTML = `<span class="cap">${esc(t('fancyPotato.item.' + items[S.count - 1]))}</span>`;
      else sign.innerHTML = `<span class="cnt">${esc(t('of', { n: S.count, goal: S.goal }))}</span>`;
      // At the goal the last-step button sits at the right, so the sign keeps clear of it.
      const side = Math.max(G.btn + G.gap * 3, showing === 'plaque' ? C.againWidth() + G.gap * 3 : 0);
      Object.assign(sign.style, { left: side + 'px', width: Math.max(20, G.w - side * 2) + 'px', top: (G.h - G.row) + 'px' });
      const fs = C.fit(sign, Math.min(G.row * (showing === 'plaque' ? .56 : .62), 64), 9);
      // In a narrow window the plaque stands on the stage, just above the buttons. In a small one it would hide him.
      if (showing === 'plaque' && fs < 15 && G.h < 240) sign.innerHTML = '';
      else if (showing === 'plaque' && fs < 15) {
        const m = G.cur + 4;
        Object.assign(sign.style, { left: m + 'px', width: Math.max(20, G.w - m * 2) + 'px', top: (G.h - G.row * 2 + G.gap) + 'px' });
        C.fit(sign, Math.min(G.row * .56, 64), 9);
      }
    }
    const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    function caption() {
      clearTimeout(capTimer);
      drawSign('cap');
      if (!S.rm) { void sign.offsetWidth; sign.classList.add('pop'); }
      const g = C.gen();
      capTimer = setTimeout(() => { if (g === C.gen() && S.count < S.goal) drawSign('count'); }, 1700);
    }

    // ---- The hall of potatoes: portraits on the wall beside the stage ----
    function hallSlots() {
      const w = G.w, top = G.valH + 14, bot = G.py + 330 * G.sc, zoneW = G.px + 70 * G.sc - G.cur - 10;
      if (zoneW < 48 || bot - top < 80) return [];
      const pw = Math.min(zoneW * .8, (bot - top) / 2.6 * .8), ph = pw * 1.28;
      const rows = Math.max(1, Math.floor((bot - top) / (ph * 1.32)));
      const slots = [];
      for (let r = 0; r < rows; r++) for (const side of [0, 1]) {
        const cx = side ? w - G.cur - 10 - zoneW / 2 : G.cur + 10 + zoneW / 2;
        slots.push({ x: cx - pw / 2, y: top + r * ph * 1.32 + 6, w: pw, h: ph });
      }
      return slots;
    }
    function portrait(p, slot, i) {
      const id = 'h' + i;
      return `<g class="portrait" data-i="${i}" transform="translate(${slot.x.toFixed(1)} ${slot.y.toFixed(1)})">
        <ellipse cx="${slot.w / 2}" cy="${slot.h * .44}" rx="${slot.w / 2}" ry="${slot.h * .44}" fill="url(#frameG)"/>
        <ellipse cx="${slot.w / 2}" cy="${slot.h * .44}" rx="${slot.w / 2 * .82}" ry="${slot.h * .44 * .84}" fill="${C.dark() ? '#2b1e2e' : '#3d5a73'}"/>
        <clipPath id="pc${i}"><ellipse cx="${slot.w / 2}" cy="${slot.h * .44}" rx="${slot.w / 2 * .82}" ry="${slot.h * .44 * .84}"/></clipPath>
        <g clip-path="url(#pc${i})"><svg x="${slot.w * .02}" y="${slot.h * .02}" width="${slot.w * .96}" height="${slot.h * .84}" viewBox="40 40 440 420" preserveAspectRatio="xMidYMid meet">${art(pickItems(p.n), p.r, { id })}</svg></g>
        <rect x="${slot.w * .14}" y="${slot.h * .9}" width="${slot.w * .72}" height="${slot.h * .12}" rx="3" fill="url(#frameG)"/>
        ${slot.h * .075 < 9 ? '' : `<text x="${slot.w / 2}" y="${slot.h * .96}" text-anchor="middle" dominant-baseline="central" font-size="${(slot.h * .075).toFixed(1)}" font-weight="700" fill="#3a2504" style="font-family:var(--serif);font-style:italic" data-max="${(slot.w * .68).toFixed(1)}">${esc(title(p.r))}</text>`}</g>`;
    }
    function drawHall(popLast) {
      hallSvg.setAttribute('viewBox', `0 0 ${G.w} ${G.h}`);
      const slots = hallSlots();
      const all = hall(), list = slots.length ? all.slice(-slots.length) : [];
      let o = `<defs><linearGradient id="frameG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b0"/><stop offset=".45" stop-color="#e9b949"/><stop offset="1" stop-color="#9a6e14"/></linearGradient></defs>`;
      list.forEach((p, i) => { o += portrait(p, slots[i], all.length - list.length + i); });
      hallSvg.innerHTML = o;
      hallSvg.querySelectorAll('text[data-max]').forEach(tx => { const m = +tx.dataset.max; if (tx.getComputedTextLength() > m) { tx.setAttribute('textLength', m); tx.setAttribute('lengthAdjust', 'spacingAndGlyphs'); } });
      if (popLast && !S.rm && list.length) {
        const el = hallSvg.querySelector(`.portrait[data-i="${all.length - 1}"]`), sl = slots[list.length - 1];
        if (el) {
          // His portrait flies from the stage to the wall.
          const fx = G.px + G.pw * .25 - sl.x, fy = G.py + G.ph * .1 - sl.y, k = (G.pw * .5) / sl.w;
          el.style.transformBox = 'view-box';
          el.animate([{ transform: `translate(${(sl.x + fx).toFixed(1)}px, ${(sl.y + fy).toFixed(1)}px) scale(${k.toFixed(3)})`, opacity: 0 }, { opacity: 1, offset: .25 }, { transform: `translate(${sl.x.toFixed(1)}px, ${sl.y.toFixed(1)}px) scale(1)`, opacity: 1 }],
            { duration: 900, easing: 'cubic-bezier(.3,.6,.3,1)' });
        }
      }
    }

    // ---- Sounds ----
    const boing = k => { C.snd.tone({ f: 260 * k, f2: 640 * k, dur: .18, vol: .08, type: 'triangle' }); C.snd.tone({ f: 900 * k, dur: .08, vol: .03, at: .14 }); };
    const tada = () => { C.snd.tone({ f: 523.25, type: 'triangle', dur: .18, vol: .08 }); C.snd.tone({ f: 783.99, type: 'triangle', dur: .6, vol: .08, at: .16 }); C.snd.tone({ f: 1046.5, type: 'triangle', dur: .6, vol: .05, at: .16 }); };
    const drum = dur => { for (let t0 = 0; t0 < dur; t0 += .05) C.snd.noise({ type: 'bandpass', freq: 180 + Math.random() * 40, q: 1.2, dur: .06, vol: .05 + t0 / dur * .05, at: t0 }); };
    const fanfare = () => { [[523.25, 0, .2], [659.25, .18, .2], [783.99, .36, .2], [1046.5, .54, .9]].forEach(([f, at, d]) => { C.snd.tone({ f, type: 'sawtooth', dur: d, vol: .035, at, lp: 2200 }); C.snd.tone({ f: f / 2, type: 'triangle', dur: d, vol: .04, at }); }); };
    const applause = () => { for (let i = 0; i < 70; i++) C.snd.noise({ type: 'bandpass', freq: 1500 + Math.random() * 2500, q: 1.5, dur: .03, vol: .03 + Math.random() * .03, at: Math.random() * 2.2 }); };

    // ---- Moving ----
    function enter(k) {
      const el = pot.querySelector(`.it[data-k="${k}"]`);
      if (!el) return;
      el.style.display = '';
      look(k);
      if (S.rm) return;
      const kind = ENTER[k] || 'pop';
      let frames, dur = 520, ease = 'cubic-bezier(.3,.7,.4,1.4)';
      if (kind === 'drop') { frames = [{ transform: 'translateY(-420px)' }, { transform: 'translateY(12px)', offset: .75 }, { transform: 'none' }]; dur = 650; ease = 'cubic-bezier(.5,0,.5,1)'; }
      else if (kind === 'unroll') { el.style.transformOrigin = '0% 50%'; frames = [{ transform: 'scaleX(0)' }, { transform: 'none' }]; dur = 600; ease = 'ease-out'; }
      else if (kind === 'unfurl') { el.style.transformOrigin = '50% 0%'; frames = [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1.05)', offset: .8 }, { transform: 'none' }]; dur = 650; }
      else if (kind === 'swing') { el.style.transformOrigin = '0% 0%'; frames = [{ transform: 'rotate(-60deg)', opacity: 0 }, { transform: 'rotate(8deg)', opacity: 1, offset: .7 }, { transform: 'none' }]; dur = 600; }
      else if (kind === 'slide') { frames = [{ transform: 'translateX(220px)', opacity: 0 }, { transform: 'translateX(-8px)', opacity: 1, offset: .8 }, { transform: 'none' }]; dur = 600; }
      else if (kind === 'twinkle') { frames = [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1.2)', offset: .6 }, { transform: 'none' }]; dur = 650; }
      else { el.style.transformOrigin = 'center'; frames = [{ transform: 'scale(0)' }, { transform: 'scale(1.25)', offset: .6 }, { transform: 'none' }]; }
      el.animate(frames, { duration: dur, easing: ease });
      // He wiggles with joy.
      pot.animate([{ transform: 'none' }, { transform: 'rotate(-2.5deg) scale(1.02, .98)' }, { transform: 'rotate(2deg)' }, { transform: 'none' }], { duration: 520, easing: 'ease-in-out', delay: dur * .5 });
    }
    async function finale() {
      const g = C.gen();
      const k = items[S.count - 1];
      C.busy(5200);
      if (S.rm) { syncItems(); spot.classList.add('on'); drawSign('plaque'); tada(); fanfare(); done = true; drawHall(); C.showAgain(0); return; }
      enter(k); tada(); caption();
      await sleep(1100); if (g !== C.gen()) return;
      // Curtain closes, drumroll, curtain opens on the spotlight.
      curL.style.width = curR.style.width = (G.w / 2 + 2) + 'px';
      drum(1.3);
      await sleep(1300); if (g !== C.gen()) return;
      spot.classList.add('on');
      curL.style.width = curR.style.width = G.cur + 'px';
      drawSign('plaque'); void sign.offsetWidth; sign.classList.add('pop');
      fanfare();
      await sleep(700); if (g !== C.gen()) return;
      // He tips his hat and bows. Roses land on the stage.
      const hat = pot.querySelector('.hat');
      applause();
      const bow = pot.animate([{ transform: 'none' }, { transform: 'rotate(-12deg) translateY(2%)', offset: .35 }, { transform: 'rotate(-12deg) translateY(2%)', offset: .6 }, { transform: 'none' }], { duration: 1500, easing: 'ease-in-out' });
      if (hat) hat.animate([{ transform: 'none' }, { transform: 'translate(-26px, -60px) rotate(-22deg)', offset: .35 }, { transform: 'translate(-26px, -60px) rotate(-22deg)', offset: .6 }, { transform: 'none' }], { duration: 1500, easing: 'ease-in-out' });
      roses(true);
      pot.querySelectorAll('.rose').forEach((r, i) => r.animate([{ transform: `translate(${i % 2 ? 300 : -300}px, -260px) rotate(${i % 2 ? 200 : -200}deg)`, opacity: 0 }, { opacity: 1, offset: .2 }, { transform: 'none', opacity: 1 }], { duration: 800 + i * 150, easing: 'cubic-bezier(.3,.5,.4,1)', composite: 'add' }));
      await bow.finished.catch(() => {}); if (g !== C.gen()) return;
      done = true;
      drawHall(true); makeRoom(true, true);
      C.snd.tone({ f: 880, f2: 1320, dur: .3, vol: .05 });
      C.showAgain(500);
    }

    return {
      round() {
        const l = C.kept().hall, whole = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
        kept = (Array.isArray(l) ? l : []).filter(p => p && whole(p.n, 3, 20) && whole(p.r, 0, 1e6)).slice(-HALL).map(({ n, r }) => ({ n, r }));
        round = kept.length ? kept[kept.length - 1].r + 1 : 0;
      },
      layout,
      render(o) {
        clearTimeout(capTimer);
        if (o.reason === 'again') {
          draw();
          if (!S.rm) { C.busy(700); pot.animate([{ transform: 'translateY(40%) scale(.6)', opacity: 0 }, { transform: 'translateY(-4%) scale(1.04)', opacity: 1, offset: .7 }, { transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.3,.7,.4,1)' }); boing(.8); }
          return;
        }
        if (o.instant || o.dir === 0) { draw(); return; }
        if (o.dir > 0 && o.to === S.goal) { finale(); return; }
        if (o.dir < 0 && o.from === S.goal) {
          done = false;
          curL.style.width = curR.style.width = G.cur + 'px';
          spot.classList.remove('on'); syncItems(); drawHall(); drawSign('count'); C.snd.tone({ f: 400, f2: 300, dur: .12, vol: .04 }); return;
        }
        if (o.dir > 0) { enter(items[o.to - 1]); boing(1 + o.to * .02); caption(); C.busy(700); }
        else {
          const el = pot.querySelector(`.it[data-k="${items[o.to]}"]`);
          if (el && !S.rm) { el.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.2)', opacity: 0 }], { duration: 260, easing: 'ease-in' }).onfinish = () => { if (S.count <= items.indexOf(el.dataset.k)) el.style.display = 'none'; }; }
          else if (el) el.style.display = 'none';
          look(null); drawSign('count'); C.snd.tone({ f: 420, f2: 260, dur: .12, vol: .04 }); C.busy(300);
        }
      },
      bump(dir) { if (dir > 0 && S.count === S.goal && !S.rm) { pot.animate([{ transform: 'none' }, { transform: 'rotate(-10deg)' }, { transform: 'none' }], { duration: 700, easing: 'ease-in-out' }); applause(); } },
      // The potato's portrait stays. The next one is another potato, with the next number.
      again() { C.keep({ hall: kept.concat({ n: S.goal, r: round }).slice(-HALL) }); },
      rewardBox: () => ({ x: G.cur + 4, y: G.valH + 6, w: G.w - G.cur * 2 - 8, h: G.bannerH }),
      theme() { drawHall(); },
      motion() { draw(); },
      state() { return { items: items.slice(), shown: items.slice(0, S.count), hall: hall().map(p => p.n), round }; }
    };
  }
});
