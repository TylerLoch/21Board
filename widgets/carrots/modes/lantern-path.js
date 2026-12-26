/*
 * Lantern path.
 * A fox with a glowing tail tip walks a winding path at dusk, from its den to a cottage on the hill. Each tap, it trots
 * to the next paper lantern and flicks an ember from its tail to light it. The sun sinks one notch per step and the
 * stars come out, so the whole sky shows how far the class has come, and every lit lantern can be counted from the back.
 * One step before the goal, eyes peek from a dark window and someone whispers "Shh!".
 * At the goal the fox lights the big lantern over the door, and the cottage erupts: a surprise party. The windows blaze,
 * the door flies open, an owl, a hedgehog, a badger, and a mouse in party hats shout "Surprise!", confetti flies, every
 * lantern lifts off its post and floats into the night sky, and fireworks shoot out of the chimney.
 * The judges called the cottage a gentle ending, so the cottage is the surprise: the quiet walk turns into the
 * biggest, brightest moment on the board. Again: the lanterns drift back to their posts and the fox runs home.
 */
Carrots.mode({
  key: 'lantern-path',
  css: `
    /* ---- Lantern path ---- */
    :root {
      --stone: #a89f96; --stone2: #8c827b; --beam: #7a5236; --door: #8d5631; --door2: #6a3f22; --glass: #2b2745; --post: #3d3247;
      --roof2: #9a6334; --banner-bg: #fff6e2; --banner-fg: #4a2a1a; --banner-edge: rgba(255, 170, 60, .75); --count: #fffbea;
    }
    :root[data-dark="1"] {
      --stone: #716a74; --stone2: #5b5561; --beam: #4f3628; --door: #6c4229; --door2: #4c2d1a; --glass: #161427; --post: #1b1626;
      --roof2: #66402a; --banner-bg: #24203d; --banner-fg: #ffe3a3; --banner-edge: rgba(255, 196, 90, .55);
    }
    #win { background: #2b2d5c; }
    #scene { position: absolute; inset: 0; width: 100%; height: 100%; display: block; overflow: hidden; }
    #measure { position: absolute; left: 0; top: 0; width: 0; height: 0; visibility: hidden; }
    #win [hidden] { display: none !important; }
    #words, #count, #shout, #shh {
      position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center;
      white-space: nowrap; overflow: hidden; pointer-events: none;
    }
    #words {
      border-radius: 999px; padding: 0 .8em; font-weight: 850; letter-spacing: -.01em; color: var(--banner-fg);
      background: var(--banner-bg); box-shadow: inset 0 0 0 2px var(--banner-edge), 0 4px 18px rgba(0, 0, 0, .2);
    }
    #words.pop { animation: pop .6s cubic-bezier(.2, .9, .3, 1.35) both; }
    #count { font-weight: 800; color: var(--count); font-variant-numeric: tabular-nums; text-shadow: 0 2px 8px rgba(0, 0, 0, .45); }
    #shout {
      padding: 0 .45em; border-radius: .55em; font-weight: 900; color: #5a1f3f; background: #fff4d6;
      box-shadow: inset 0 0 0 .1em #ff7a90, 0 6px 22px rgba(0, 0, 0, .35);
    }
    #shout.show { animation: pop .6s cubic-bezier(.2, .9, .3, 1.4) both; }
    @keyframes pop { from { transform: scale(.3); opacity: 0; } to { transform: none; opacity: 1; } }
    #shh { padding: 0 .45em; border-radius: 999px; font-weight: 800; font-style: italic; color: #3b2f55; background: rgba(255, 250, 235, .93); box-shadow: 0 3px 10px rgba(0, 0, 0, .25); }
    #shh.show { animation: shh 2.4s ease-in-out infinite; }
    @keyframes shh { 0%, 100% { opacity: .8; } 50% { opacity: 1; } }
    body.rm #words.pop, body.rm #shout.show, body.rm #shh.show { animation: none; }
  
    /* The fox */
    #fox .legF, #fox .legB, #fox .legF2, #fox .legB2 { transform-box: fill-box; transform-origin: 50% 8%; }
    #fox.walk .legF, #fox.walk .legB2 { animation: leg .3s ease-in-out infinite alternate; }
    #fox.walk .legB, #fox.walk .legF2 { animation: leg .3s ease-in-out infinite alternate-reverse; }
    @keyframes leg { from { transform: rotate(26deg); } to { transform: rotate(-26deg); } }
    #fox.walk #foxBob { animation: trot .3s ease-in-out infinite alternate; }
    @keyframes trot { from { transform: translateY(0); } to { transform: translateY(-10px); } }
    #fox .tail { transform-box: fill-box; transform-origin: 92% 90%; animation: sway 2.6s ease-in-out infinite alternate; }
    @keyframes sway { from { transform: rotate(-5deg); } to { transform: rotate(6deg); } }
    #fox .tip { transform-box: fill-box; transform-origin: center; animation: tip 1.3s ease-in-out infinite alternate; }
    @keyframes tip { from { opacity: .6; transform: scale(.82); } to { opacity: 1; transform: scale(1.12); } }
    #fox .eyeH, #fox .hat { display: none; }
    #fox.happy .eyeH, #fox.party .hat { display: inline; }
    #fox.happy .eyeO { display: none; }
  
    /* Lanterns */
    .lan .on { opacity: 0; transition: opacity .35s; }
    .lan.lit .on { opacity: 1; }
    .lan .off { transition: opacity .35s; }
    .lan.lit .off { opacity: 0; }
    .lanIn { transform-box: fill-box; transform-origin: center; }
    .lan.lit .flame { transform-box: fill-box; transform-origin: 50% 90%; animation: flame .45s ease-in-out infinite alternate; }
    @keyframes flame { from { transform: scale(.85, .78); } to { transform: scale(1.1, 1.18); } }
    .lan.lit .halo { transform-box: fill-box; transform-origin: center; animation: halo 2s ease-in-out infinite alternate; }
    @keyframes halo { from { transform: scale(.9); } to { transform: scale(1.06); } }
    .lan.floating .str { display: none; }
    .lan.floating .lanBob { animation: bob 3.2s ease-in-out infinite alternate; }
    @keyframes bob { from { transform: translate(0, 0) rotate(-3deg); } to { transform: translate(0, var(--bob)) rotate(3deg); } }
  
    /* The cottage */
    #cottage .lit, #cottage .fr, #cottage .eyesT, #cottage .faint { display: none; }
    #cottage.party .lit, #cottage.party .fr { display: inline; }
    #cottage.tease .eyesT, #cottage.tease .faint { display: inline; }
    #scene.party .smoke { display: none; }
    .doorPanel { transform-box: fill-box; transform-origin: 0% 50%; }
    #cottage.party .doorPanel { transform: scaleX(.14); }
    .eyesT { transform-box: fill-box; transform-origin: center; animation: blink 3s infinite; }
    @keyframes blink { 0%, 88%, 100% { transform: scaleY(1); } 93% { transform: scaleY(.1); } }
    .faint { animation: flicker 1.6s ease-in-out infinite alternate; }
    @keyframes flicker { from { opacity: .15; } to { opacity: .45; } }
    .frPop, .frBob { transform-box: fill-box; transform-origin: 50% 100%; }
    #cottage.party .frBob { animation: frBob 1s ease-in-out infinite alternate; }
    @keyframes frBob { from { transform: translateY(0); } to { transform: translateY(var(--fb)); } }
    .smoke circle { transform-box: fill-box; transform-origin: center; opacity: 0; animation: smoke 4.5s linear infinite; }
    @keyframes smoke { 0% { transform: translate(0, 0) scale(.5); opacity: 0; } 15% { opacity: .5; } 100% { transform: translate(var(--smx), var(--smy)) scale(1.6); opacity: 0; } }
  
    /* Sky */
    .tw { animation: tw 2.6s ease-in-out infinite alternate; }
    @keyframes tw { from { opacity: .45; } to { opacity: 1; } }
    .fly { transform-box: fill-box; transform-origin: center; animation: fly 5s ease-in-out infinite alternate; }
    @keyframes fly { 0% { transform: translate(0, 0); } 50% { transform: translate(var(--fx), calc(var(--fy) * -1)); } 100% { transform: translate(calc(var(--fx) * -.6), var(--fy)); } }
  
    body.rm #fox, body.rm #fox *, body.rm .lan *, body.rm .lanBob, body.rm .eyesT, body.rm .faint, body.rm .frBob,
    body.rm .smoke circle, body.rm .tw, body.rm .fly { animation: none !important; transition: none !important; }
    body.rm .smoke circle { opacity: .28; }
    body.rm .smoke circle + circle { opacity: 0; }
    body.rm .faint { opacity: .35; }
  `,
  html: `
    <svg id="scene" aria-hidden="true"></svg>
    <svg id="measure" aria-hidden="true"><path id="mpath" d="M0,0"/></svg>
    <div id="words" hidden></div>
    <div id="shout" hidden></div>
    <div id="shh" hidden></div>
    <div id="count"></div>
  `,
  start(C) {
    'use strict';
    const { S, t, h, clamp } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('scene'), meas = $('mpath'), wordsEl = $('words'), countEl = $('count'), shoutEl = $('shout'), shhEl = $('shh');
    const n1 = v => Math.round(v * 10) / 10;
    const LC = ['#ffb43d', '#ff7a90', '#5fd6a4', '#5fb4ff', '#b98cff', '#ff9450'];
    const GOLD = '#ffcf4a';
    // Colors that follow the sky from dusk (0) to night (1).
    const PAL = {
      light: {
        skyTop: ['#8cc2ef', '#8f86d6', '#3d4191'], skyBot: ['#ffe1a3', '#ffab8a', '#8a6ec2'],
        far: ['#9ec48b', '#8a83b8', '#41427c'], tree: ['#7aa56e', '#6a659c', '#30316a'],
        hill: ['#8fd06f', '#72a66b', '#3e6166'], hillHi: ['#acE38c', '#8cbf80', '#557a7b'],
        strip: ['#437e3d', '#3a6b45', '#243c48'], path: ['#f4e0b2', '#e2c79f', '#b2a1a6'], edge: ['#c7a676', '#ab9073', '#73678a'],
        wall: ['#f7e7c9', '#ead3b6', '#bba9aa'], roof: ['#d8964e', '#c4804e', '#8b5b52']
      },
      dark: {
        skyTop: ['#33457d', '#24285f', '#0b0e27'], skyBot: ['#e6995f', '#97507f', '#2a2353'],
        far: ['#4b5876', '#38345e', '#1b1b3a'], tree: ['#3a4864', '#2b284e', '#13132f'],
        hill: ['#3f6b49', '#2f4d4a', '#18293b'], hillHi: ['#558a5e', '#406460', '#2a4058'],
        strip: ['#27432e', '#1e3533', '#0e1928'], path: ['#c2ab86', '#9c8b7b', '#6c6579'], edge: ['#8b7558', '#6d6161', '#433f56'],
        wall: ['#dac7a4', '#c1ab95', '#837789'], roof: ['#a8703f', '#946045', '#5b3f46']
      }
    };
    const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    const mix = (a, b, f) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * f).toString(16).padStart(2, '0')).join(''); };
    const k3 = (arr, k) => k <= .55 ? mix(arr[0], arr[1], k / .55) : mix(arr[1], arr[2], (k - .55) / .45);

    let G = null, E = {}, foxS = 0, foxDir = 1, skyK = 0, partyOn = false, floatOn = false, teaseOn = false;
    let timers = [], tws = new Set(), skyTw = null;
    // What the class walks toward, over the scene. A cheer waits for the party. A small window has no room for it: at the
    // goal, the shell's own banner has it.
    const wordsStr = () => (partyOn ? C.reward() : C.prize());
    const wait = ms => new Promise(res => timers.push(setTimeout(res, ms)));
    function tw(dur, fn, e) { const p = C.tween(dur, fn, e); tws.add(p); p.then(() => tws.delete(p)); return p; }
    const mctx = document.createElement('canvas').getContext('2d');
    const textW = (str, wt, fs) => { mctx.font = `${wt} ${fs}px ${getComputedStyle(document.body).fontFamily}`; return mctx.measureText(str).width; };

    // ---- The plan: where the path, the lanterns, and the cottage go at this window size ----
    function smoothD(P) {
      let d = `M${n1(P[0][0])},${n1(P[0][1])}`;
      for (let i = 0; i < P.length - 1; i++) {
        const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
        d += ` C${n1(p1[0] + (p2[0] - p0[0]) / 6)},${n1(p1[1] + (p2[1] - p0[1]) / 6)} ${n1(p2[0] - (p3[0] - p1[0]) / 6)},${n1(p2[1] - (p3[1] - p1[1]) / 6)} ${n1(p2[0])},${n1(p2[1])}`;
      }
      return d;
    }
    // The cottage takes 3.6u across (door 1.05u from its left) and 3.2u up from the door step.
    function route(L, u, b) {
      const doorX = b.x1 - 2.6 * u, yDoor = b.y0 + 3.2 * u, yb = b.y1 - .5 * u, P = [];
      let legGap = 0;
      if (L === 1) {
        const xs = b.x0 + 1.4 * u, span = doorX - xs, rise = yb - yDoor, wv = Math.min(.3 * u, Math.abs(rise) * .12 + .08 * u);
        P.push([xs, yb], [xs + span * .3, yb - rise * .16 - wv], [xs + span * .64, yb - rise * .7 + wv], [doorX - Math.min(1.2 * u, span * .16), yDoor + .04 * u], [doorX, yDoor]);
      } else {
        legGap = (yb - yDoor) / (L - 1);
        const r = Math.min(legGap / 2, (b.x1 - b.x0) * .2), xl = b.x0 + r + .95 * u, xr = b.x1 - r - .95 * u;
        for (let i = 0; i < L; i++) {
          const y = yb - i * legGap, dir = (L - 1 - i) % 2 === 0 ? 1 : -1;
          let xa = dir > 0 ? xl : xr, xb = dir > 0 ? xr : xl;
          if (i === 0) xa = dir > 0 ? b.x0 + 1.4 * u : b.x1 - 1.4 * u;
          if (i === L - 1) xb = doorX;
          const wv = .2 * u * (i % 2 ? -1 : 1);
          if (i === 0) P.push([xa, y]);
          P.push([xa + (xb - xa) * .36, y - wv], [xa + (xb - xa) * .7, y + wv], [xb, y]);
          if (i < L - 1) P.push([xb + dir * r, y - legGap / 2]);
        }
      }
      const d = smoothD(P);
      meas.setAttribute('d', d);
      return { L, u, d, len: meas.getTotalLength(), door: { x: doorX, y: yDoor }, start: { x: P[0][0], y: P[0][1] }, legGap };
    }
    function solve(L, b) {
      const W = b.x1 - b.x0, H = b.y1 - b.y0, N = S.goal, k = 1.2 * Math.max(1, N - 2);
      let hi = Math.min(b.uMax, H / (3.7 + 3.3 * (L - 1)), L === 1 ? W / 5.6 : W * .155);
      if (L > 1 && hi < b.uMin) return null;
      hi = Math.max(hi, 5);
      const fits = u => { const r = route(L, u, b); return (r.len - 3.2 * u) / k >= u ? r : null; };
      let u = hi, r = fits(hi);
      if (!r) {
        let lo = Math.min(b.uMin, hi);
        if (!fits(lo)) u = lo;
        else { for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; } u = lo; }
        r = route(L, u, b);
      }
      r.ls = clamp((r.len - 3.2 * u) / k / u, .4, 1);
      r.score = u * r.ls * (L > 1 && r.legGap > 7 * u ? .92 : 1);
      return r;
    }
    function plan(w, hh) {
      const cs = getComputedStyle(win), btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      const pad = Math.round(clamp(Math.min(w, hh) * .03, 4, 22));
      const rowH = Math.round(clamp(hh * .105, 18, 80));
      const band = Math.round(Math.max(rowH + pad * .5, btn + gap * 1.5));
      const showWords = hh >= 260 && w >= 300;
      const bannerH = showWords ? Math.round(clamp(hh * .095, 28, 80)) : 0;
      const top = showWords ? pad + bannerH + Math.round(pad * .8) : pad;
      const b = { x0: pad, x1: w - pad, y0: top, y1: hh - band, uMax: Math.min(hh * .2, w * .13, 130), uMin: clamp(Math.min(w, hh) * .06, 8, 22) };
      let best = solve(1, b);
      for (let L = 2; L <= 3; L++) { const r = solve(L, b); if (r && r.score > best.score * 1.1) best = r; }
      return { w, h: hh, btn, gap, pad, rowH, band, showWords, bannerH, top, ...b, ...best };
    }

    // ---- Places along the path ----
    const at = s => { const L = G.len; s = clamp(s, 0, L); const p = E.track.getPointAtLength(s), q = E.track.getPointAtLength(Math.min(L, s + 2)), r = E.track.getPointAtLength(Math.max(0, s - 2)); return { x: p.x, y: p.y, dx: q.x - r.x, dy: q.y - r.y }; };
    const sA = () => 1.2 * G.u, sLast = () => G.len - 2.0 * G.u;
    const sLan = i => S.goal <= 2 ? sA() : sA() + (sLast() - sA()) * (i - 1) / (S.goal - 2);
    const sFox = n => n <= 0 ? 0 : n >= S.goal ? G.len - 1.4 * G.u : sLan(n);

    // ---- Drawing ----
    function foxArt() {
      const O = '#c4521a', F = '#f0782a', W = '#fff4e6', D = '#3b2626', D2 = '#2a1a1a';
      return `<g class="tail"><path d="M-38,-52 C-78,-44 -112,-62 -112,-100 C-112,-128 -92,-146 -74,-140 C-60,-136 -66,-118 -72,-106 C-80,-88 -66,-70 -34,-66 Z" fill="${F}" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M-74,-140 C-92,-146 -112,-128 -110,-106 C-100,-116 -86,-118 -75,-124 C-68,-128 -66,-136 -74,-140 Z" fill="${W}"/>
        <circle class="tip" cx="-92" cy="-130" r="30" fill="url(#emberG)"/></g>
        <g class="legB2"><rect x="-26" y="-42" width="13" height="42" rx="6" fill="${D2}"/></g>
        <g class="legF2"><rect x="16" y="-42" width="13" height="42" rx="6" fill="${D2}"/></g>
        <ellipse cx="-2" cy="-52" rx="52" ry="27" fill="${F}" stroke="${O}" stroke-width="3"/>
        <g class="legB"><rect x="-42" y="-42" width="13" height="42" rx="6" fill="${D}"/></g>
        <g class="legF"><rect x="30" y="-42" width="13" height="42" rx="6" fill="${D}"/></g>
        <path d="M22,-68 C36,-76 54,-70 56,-52 C54,-36 36,-30 22,-40 Z" fill="${W}"/>
        <g class="head">
          <path d="M38,-96 L40,-134 L60,-104 Z" fill="${F}" stroke="${O}" stroke-width="3" stroke-linejoin="round"/><path d="M43,-102 L44,-124 L55,-106 Z" fill="${D}"/>
          <path d="M58,-104 L74,-136 L82,-98 Z" fill="${F}" stroke="${O}" stroke-width="3" stroke-linejoin="round"/><path d="M63,-104 L73,-126 L77,-102 Z" fill="${D}"/>
          <path d="M34,-88 C34,-108 56,-114 70,-106 C80,-100 86,-94 104,-84 C108,-80 106,-74 100,-72 C88,-68 76,-64 64,-62 C46,-60 34,-72 34,-88 Z" fill="${F}" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>
          <path d="M50,-72 C62,-77 82,-79 101,-74 C92,-66 74,-62 62,-62 C54,-62 50,-66 50,-72 Z" fill="${W}"/>
          <circle cx="103" cy="-80" r="5.5" fill="${D2}"/>
          <ellipse cx="50" cy="-76" rx="7" ry="4.5" fill="#ff8fa3" opacity=".55"/>
          <g class="eyeO"><ellipse cx="72" cy="-92" rx="5" ry="6.5" fill="${D2}"/><circle cx="73.5" cy="-94.5" r="1.9" fill="#fff"/></g>
          <path class="eyeH" d="M66,-90 Q72,-99 78,-90" stroke="${D2}" stroke-width="4" fill="none" stroke-linecap="round"/>
          <g class="hat"><path d="M50,-106 L66,-160 L80,-102 Z" fill="#ff5d8f" stroke="#c23a68" stroke-width="2.5" stroke-linejoin="round"/>
            <path d="M56,-126 L74,-124 M60,-142 L71,-141" stroke="#fff36b" stroke-width="5" stroke-linecap="round"/><circle cx="66" cy="-162" r="7" fill="#fff36b"/></g>
        </g>`;
    }
    function lanternSvg(c, z, big) {
      const R = v => n1(v * z), col = big ? GOLD : LC[c], dim = mix(col, '#3b3652', .62), edge = mix(col, '#2a1d2a', .45);
      const star = big ? `<path class="on" d="M0,${R(-.15)} L${R(.045)},${R(-.05)} L${R(.15)},${R(-.045)} L${R(.07)},${R(.03)} L${R(.095)},${R(.14)} L0,${R(.08)} L${R(-.095)},${R(.14)} L${R(-.07)},${R(.03)} L${R(-.15)},${R(-.045)} L${R(-.045)},${R(-.05)} Z" fill="#fffbe6"/>` : '';
      return `<circle class="halo on" r="${R(1.05)}" fill="url(#halo${big ? 'P' : c})"/>
        <path class="str" d="M0,${R(-.36)} V${R(-.52)}" stroke="var(--post)" stroke-width="${R(.04)}"/>
        <rect x="${R(-.14)}" y="${R(-.39)}" width="${R(.28)}" height="${R(.08)}" rx="${R(.03)}" fill="var(--post)"/>
        <ellipse class="off" rx="${R(.27)}" ry="${R(.32)}" fill="${dim}" stroke="${mix(dim, '#000000', .35)}" stroke-width="${R(.03)}"/>
        <ellipse class="on" rx="${R(.27)}" ry="${R(.32)}" fill="${col}" stroke="${edge}" stroke-width="${R(.03)}"/>
        <ellipse class="on" cy="${R(.03)}" rx="${R(.16)}" ry="${R(.22)}" fill="#fff6cf" opacity=".8"/>
        <g class="on"><ellipse class="flame" cy="${R(.06)}" rx="${R(.055)}" ry="${R(.1)}" fill="#ffffff"/></g>
        ${star}
        <path d="M0,${R(-.32)} V${R(.32)} M${R(-.16)},${R(-.28)} Q${R(-.25)},0 ${R(-.16)},${R(.28)} M${R(.16)},${R(-.28)} Q${R(.25)},0 ${R(.16)},${R(.28)}" stroke="rgba(40,20,30,.28)" stroke-width="${R(.025)}" fill="none"/>
        <rect x="${R(-.11)}" y="${R(.3)}" width="${R(.22)}" height="${R(.07)}" rx="${R(.03)}" fill="var(--post)"/>
        <path d="M0,${R(.37)} V${R(.5)}" stroke="${col}" stroke-width="${R(.045)}" stroke-linecap="round"/>`;
    }
    function hat(x, y, s, col) {
      return `<path d="M${n1(x - s * .32)},${n1(y)} L${n1(x + s * .06)},${n1(y - s)} L${n1(x + s * .36)},${n1(y + s * .02)} Z" fill="${col}"/>
        <path d="M${n1(x - s * .17)},${n1(y - s * .4)} L${n1(x + s * .27)},${n1(y - s * .36)}" stroke="#fff" stroke-width="${n1(Math.max(.6, s * .1))}" opacity=".85"/>
        <circle cx="${n1(x + s * .06)}" cy="${n1(y - s)}" r="${n1(Math.max(.6, s * .13))}" fill="#fff36b"/>`;
    }
    // The friends: X/Y are offsets in u from a point.
    function friends(u, dx, dy) {
      const P = (x0, y0) => ({ X: v => n1(x0 + v * u), Y: v => n1(y0 + v * u), R: v => n1(v * u) });
      const fr = (clip, art, i) => `<g clip-path="url(#${clip})"><g class="fr"><g class="frBob" style="animation-delay:${(i * .23).toFixed(2)}s"><g class="frPop">${art}</g></g></g></g>`;
      let a = P(dx + 1.05 * u, dy - .95 * u);
      const owl = `<ellipse cx="${a.X(0)}" cy="${a.Y(.17)}" rx="${a.R(.2)}" ry="${a.R(.19)}" fill="#a0703f"/>
        <path d="M${a.X(-.17)},${a.Y(.05)} L${a.X(-.15)},${a.Y(-.09)} L${a.X(-.06)},${a.Y(.0)} Z M${a.X(.17)},${a.Y(.05)} L${a.X(.15)},${a.Y(-.09)} L${a.X(.06)},${a.Y(0)} Z" fill="#a0703f"/>
        <ellipse cx="${a.X(0)}" cy="${a.Y(.1)}" rx="${a.R(.15)}" ry="${a.R(.1)}" fill="#ecd3a8"/>
        <circle cx="${a.X(-.066)}" cy="${a.Y(.09)}" r="${a.R(.056)}" fill="#fff"/><circle cx="${a.X(.066)}" cy="${a.Y(.09)}" r="${a.R(.056)}" fill="#fff"/>
        <circle cx="${a.X(-.06)}" cy="${a.Y(.095)}" r="${a.R(.03)}" fill="#1d1b2b"/><circle cx="${a.X(.06)}" cy="${a.Y(.095)}" r="${a.R(.03)}" fill="#1d1b2b"/>
        <path d="M${a.X(-.026)},${a.Y(.135)} L${a.X(.026)},${a.Y(.135)} L${a.X(0)},${a.Y(.185)} Z" fill="#f2a93b"/>${hat(a.X(.02), a.Y(.0), .21 * u, '#5fb4ff')}`;
      let b = P(dx + 1.8 * u, dy - .95 * u), sp = [];
      for (let i = 0; i <= 12; i++) { const an = Math.PI + i / 12 * Math.PI, rr = (i % 2 ? .25 : .19) * u; sp.push(`${n1(dx + 1.8 * u - .02 * u + Math.cos(an) * rr)},${n1(dy - .95 * u + .17 * u + Math.sin(an) * rr)}`); }
      const hedge = `<path d="M${sp.join(' L')} L${b.X(.2)},${b.Y(.3)} L${b.X(-.24)},${b.Y(.3)} Z" fill="#7a5634"/>
        <ellipse cx="${b.X(.05)}" cy="${b.Y(.17)}" rx="${b.R(.13)}" ry="${b.R(.1)}" fill="#e8c9a0"/>
        <circle cx="${b.X(.0)}" cy="${b.Y(.14)}" r="${b.R(.025)}" fill="#1d1b2b"/><circle cx="${b.X(.1)}" cy="${b.Y(.14)}" r="${b.R(.025)}" fill="#1d1b2b"/>
        <circle cx="${b.X(.15)}" cy="${b.Y(.19)}" r="${b.R(.03)}" fill="#1d1b2b"/>${hat(b.X(-.02), b.Y(-.02), .2 * u, '#5fd6a4')}`;
      let c = P(dx, dy + .06 * u);
      const badger = `<ellipse cx="${c.X(0)}" cy="${c.Y(-.08)}" rx="${c.R(.27)}" ry="${c.R(.3)}" fill="#6f7580"/>
        <circle cx="${c.X(-.15)}" cy="${c.Y(-.58)}" r="${c.R(.045)}" fill="#3a3d44"/><circle cx="${c.X(.15)}" cy="${c.Y(-.58)}" r="${c.R(.045)}" fill="#3a3d44"/>
        <ellipse cx="${c.X(0)}" cy="${c.Y(-.45)}" rx="${c.R(.19)}" ry="${c.R(.17)}" fill="#e9e9ee"/>
        <ellipse cx="${c.X(-.095)}" cy="${c.Y(-.47)}" rx="${c.R(.05)}" ry="${c.R(.11)}" fill="#26282e"/><ellipse cx="${c.X(.095)}" cy="${c.Y(-.47)}" rx="${c.R(.05)}" ry="${c.R(.11)}" fill="#26282e"/>
        <circle cx="${c.X(-.09)}" cy="${c.Y(-.47)}" r="${c.R(.022)}" fill="#fff"/><circle cx="${c.X(.09)}" cy="${c.Y(-.47)}" r="${c.R(.022)}" fill="#fff"/>
        <circle cx="${c.X(0)}" cy="${c.Y(-.36)}" r="${c.R(.03)}" fill="#26282e"/>
        <path d="M${c.X(-.05)},${c.Y(-.31)} Q${c.X(0)},${c.Y(-.27)} ${c.X(.05)},${c.Y(-.31)}" stroke="#26282e" stroke-width="${c.R(.02)}" fill="none" stroke-linecap="round"/>
        ${hat(c.X(.01), c.Y(-.6), .19 * u, '#ff5d8f')}`;
      let m = P(dx + .75 * u, dy - 2.25 * u);
      const mouse = `<circle cx="${m.X(-.1)}" cy="${m.Y(-.02)}" r="${m.R(.075)}" fill="#c8b6bc"/><circle cx="${m.X(.1)}" cy="${m.Y(-.02)}" r="${m.R(.075)}" fill="#c8b6bc"/>
        <circle cx="${m.X(-.1)}" cy="${m.Y(-.02)}" r="${m.R(.04)}" fill="#f2a8bb"/><circle cx="${m.X(.1)}" cy="${m.Y(-.02)}" r="${m.R(.04)}" fill="#f2a8bb"/>
        <ellipse cx="${m.X(0)}" cy="${m.Y(.08)}" rx="${m.R(.12)}" ry="${m.R(.1)}" fill="#b5a6ad"/>
        <circle cx="${m.X(-.04)}" cy="${m.Y(.06)}" r="${m.R(.02)}" fill="#1d1b2b"/><circle cx="${m.X(.04)}" cy="${m.Y(.06)}" r="${m.R(.02)}" fill="#1d1b2b"/>
        <circle cx="${m.X(0)}" cy="${m.Y(.11)}" r="${m.R(.022)}" fill="#ff7f99"/>`;
      return { rooms: fr('cpW1', owl, 0) + fr('cpW2', hedge, 1) + fr('cpDoor', badger, 2), attic: fr('cpAttic', mouse, 3) };
    }
    function cottageSvg() {
      const u = G.u, dx = G.door.x, dy = G.door.y, X = v => n1(dx + v * u), Y = v => n1(dy + v * u), R = v => n1(v * u);
      const arch = (w2, top) => `M${X(-w2)},${Y(0)} V${Y(top + w2)} A${R(w2)},${R(w2)} 0 0 1 ${X(w2)},${Y(top + w2)} V${Y(0)} Z`;
      const win1 = cx => `<rect x="${X(cx - .25)}" y="${Y(-1.2)}" width="${R(.5)}" height="${R(.5)}"`;
      let o = `<g class="smoke" style="--smx:${R(-.5)}px;--smy:${R(-1.1)}px"><circle cx="${X(1.74)}" cy="${Y(-3.22)}" r="${R(.12)}" fill="#fff"/><circle cx="${X(1.74)}" cy="${Y(-3.22)}" r="${R(.12)}" fill="#fff" style="animation-delay:-1.5s"/><circle cx="${X(1.74)}" cy="${Y(-3.22)}" r="${R(.12)}" fill="#fff" style="animation-delay:-3s"/></g>
        <g id="cottage">
        <ellipse cx="${X(.75)}" cy="${Y(.04)}" rx="${R(1.95)}" ry="${R(.2)}" fill="#000" opacity=".2"/>
        <rect x="${X(1.55)}" y="${Y(-3.0)}" width="${R(.38)}" height="${R(1.0)}" fill="var(--stone)"/>
        <rect x="${X(1.5)}" y="${Y(-3.12)}" width="${R(.48)}" height="${R(.15)}" rx="${R(.03)}" fill="var(--stone2)"/>
        <rect x="${X(-.75)}" y="${Y(-1.75)}" width="${R(3)}" height="${R(1.75)}" fill="var(--wall)"/>
        <rect x="${X(-.75)}" y="${Y(-.16)}" width="${R(3)}" height="${R(.16)}" fill="var(--stone)"/>
        <rect x="${X(-.75)}" y="${Y(-1.75)}" width="${R(.1)}" height="${R(1.6)}" fill="var(--beam)"/><rect x="${X(2.15)}" y="${Y(-1.75)}" width="${R(.1)}" height="${R(1.6)}" fill="var(--beam)"/>`;
      // Window glow (party) behind the frames.
      [1.05, 1.8].forEach(cx => { o += `<circle class="lit" cx="${X(cx)}" cy="${Y(-.95)}" r="${R(.6)}" fill="url(#warmG)" opacity=".7"/>`; });
      o += `<circle class="lit" cx="${X(0)}" cy="${Y(-.45)}" r="${R(.9)}" fill="url(#warmG)" opacity=".6"/>`;
      [1.05, 1.8].forEach((cx, i) => {
        o += `${win1(cx)} fill="var(--glass)"/>${win1(cx)} class="lit" fill="#ffd56a"/>${win1(cx)} class="faint" fill="#ffd56a"/>`;
        if (i === 0) o += `<g class="eyesT"><ellipse cx="${X(cx - .08)}" cy="${Y(-.97)}" rx="${R(.035)}" ry="${R(.05)}" fill="#ffe066"/><ellipse cx="${X(cx + .08)}" cy="${Y(-.97)}" rx="${R(.035)}" ry="${R(.05)}" fill="#ffe066"/></g>`;
      });
      // Doorway: dark inside, lit at the party, the door swings open.
      o += `<path d="${arch(.3, -.85)}" fill="var(--glass)"/><path class="lit" d="${arch(.3, -.85)}" fill="#ffd56a"/>`;
      const FR = friends(u, dx, dy);
      o += FR.rooms;
      o += `<path class="doorPanel" d="${arch(.3, -.85)}" fill="var(--door)" stroke="var(--door2)" stroke-width="${R(.04)}"/>`;
      o += `<g class="doorPanel"><path d="M${X(-.1)},${Y(-.05)} V${Y(-.68)} M${X(.1)},${Y(-.05)} V${Y(-.68)}" stroke="var(--door2)" stroke-width="${R(.03)}"/><circle cx="${X(.19)}" cy="${Y(-.42)}" r="${R(.04)}" fill="${GOLD}"/></g>`;
      [1.05, 1.8].forEach(cx => {
        o += `${win1(cx)} fill="none" stroke="var(--beam)" stroke-width="${R(.07)}"/>`;
        o += `<path d="M${X(cx)},${Y(-1.2)} V${Y(-.7)} M${X(cx - .25)},${Y(-.95)} H${X(cx + .25)}" stroke="var(--beam)" stroke-width="${R(.045)}"/>`;
        o += `<rect x="${X(cx - .31)}" y="${Y(-.71)}" width="${R(.62)}" height="${R(.11)}" rx="${R(.03)}" fill="var(--beam)"/>`;
        o += [-.2, -.07, .07, .2].map((ox, j) => `<circle cx="${X(cx + ox)}" cy="${Y(-.74)}" r="${R(.055)}" fill="${['#ff7a90', '#ffd23f', '#b98cff', '#ff7a90'][j]}"/>`).join('');
      });
      o += `<ellipse cx="${X(0)}" cy="${Y(.03)}" rx="${R(.45)}" ry="${R(.09)}" fill="var(--stone)"/>`;
      // The roof, then the round attic window in it.
      o += `<path d="M${X(-1.05)},${Y(-1.5)} C${X(-.55)},${Y(-2.55)} ${X(.2)},${Y(-3.05)} ${X(.75)},${Y(-3.05)} C${X(1.3)},${Y(-3.05)} ${X(2.05)},${Y(-2.55)} ${X(2.55)},${Y(-1.5)} Q${X(.75)},${Y(-1.28)} ${X(-1.05)},${Y(-1.5)} Z" fill="var(--roof)" stroke="var(--roof2)" stroke-width="${R(.06)}" stroke-linejoin="round"/>`;
      o += [[-.75, 2.25, -1.78], [-.45, 1.95, -2.15], [-.05, 1.55, -2.55]].map(([a, b2, y]) => `<path d="M${X(a)},${Y(y)} Q${X(.75)},${Y(y + .16)} ${X(b2)},${Y(y)}" stroke="var(--roof2)" stroke-width="${R(.04)}" fill="none" opacity=".6"/>`).join('');
      o += `<circle cx="${X(.75)}" cy="${Y(-2.25)}" r="${R(.21)}" fill="var(--glass)"/><circle class="lit" cx="${X(.75)}" cy="${Y(-2.25)}" r="${R(.21)}" fill="#ffd56a"/><circle class="faint" cx="${X(.75)}" cy="${Y(-2.25)}" r="${R(.21)}" fill="#ffd56a"/>`;
      o += FR.attic;
      o += `<circle cx="${X(.75)}" cy="${Y(-2.25)}" r="${R(.21)}" fill="none" stroke="var(--beam)" stroke-width="${R(.06)}"/>`;
      o += `<path d="M${X(-.08)},${Y(-1.72)} V${Y(-1.62)}" stroke="var(--post)" stroke-width="${R(.05)}"/>`;
      return o + '</g>';
    }
    function denSvg() {
      const u = G.u, p = G.start, dir = G.L % 2 === 1 ? 1 : -1, x = p.x - dir * .5 * u, y = p.y + .05 * u, R = v => n1(v * u);
      return `<g id="den"><path d="M${n1(x - R(.85))},${n1(y + R(.1))} Q${n1(x - R(.8))},${n1(y - R(.95))} ${n1(x)},${n1(y - R(.97))} Q${n1(x + R(.8))},${n1(y - R(.95))} ${n1(x + R(.85))},${n1(y + R(.1))} Z" fill="var(--hillHi)" stroke="var(--edge)" stroke-width="${R(.05)}"/>
        <path d="M${n1(x - R(.36))},${n1(y + R(.06))} V${n1(y - R(.36))} A${R(.36)},${R(.36)} 0 0 1 ${n1(x + R(.36))},${n1(y - R(.36))} V${n1(y + R(.06))} Z" fill="#2a1d1a"/>
        <path d="M${n1(x - R(.55))},${n1(y - R(.55))} q${R(.1)},${R(-.14)} ${R(.2)},0 M${n1(x + R(.35))},${n1(y - R(.7))} q${R(.1)},${R(-.14)} ${R(.2)},0" stroke="var(--edge)" stroke-width="${R(.05)}" fill="none" stroke-linecap="round"/></g>`;
    }

    function build() {
      const g = G, u = g.u, w = g.w, hh = g.h, rnd = C.rng(97), R = v => n1(v * u);
      svg.setAttribute('viewBox', `0 0 ${w} ${hh}`);
      svg.style.setProperty('--bob', n1(-.16 * u) + 'px');
      svg.style.setProperty('--fb', n1(-.05 * u) + 'px');
      meas.setAttribute('d', g.d);
      // The hill follows the path's upper edge, so the path runs along the ground and the lanterns stand against the sky.
      const pts = [];
      for (let s = 0; s <= g.len; s += Math.max(3, u * .2)) { const p = meas.getPointAtLength(s); pts.push([p.x, p.y]); }
      const NG = 32, gy = [];
      for (let i = 0; i <= NG; i++) {
        const x = w * i / NG; let m = Infinity;
        for (const [px, py] of pts) if (Math.abs(px - x) < u * 1.7) m = Math.min(m, py - .8 * u);
        gy.push(m);
      }
      const fi = gy.findIndex(Number.isFinite);
      let lastF = gy[fi];
      for (let i = 0; i <= NG; i++) { if (Number.isFinite(gy[i])) lastF = gy[i]; else gy[i] = lastF; }
      // Under and right of the cottage the ground stays up at its door step. Below the top leg it is all hillside.
      for (let i = 0; i <= NG; i++) {
        const x = w * i / NG;
        if (x >= g.door.x - 1.2 * u) gy[i] = Math.min(gy[i], g.door.y - .45 * u);
        if (g.L > 1) gy[i] = Math.min(gy[i], g.door.y - .25 * u);
      }
      const raw = gy.slice(), sm = gy.map((v, i) => (gy[Math.max(0, i - 1)] + v * 2 + gy[Math.min(NG, i + 1)]) / 4).map((v, i) => Math.min(v, raw[i]));
      g.gy = sm;
      const groundY = x => { const f = clamp(x / w * NG, 0, NG), i = Math.min(NG - 1, Math.floor(f)); return sm[i] + (sm[i + 1] - sm[i]) * (f - i); };
      g.groundY = groundY;
      const farY = x => groundY(x) - u * (1.05 + .45 * (.5 + .5 * Math.sin(x / w * 6.3 + 1.1)));
      const skyTop = g.showWords ? g.pad + g.bannerH + 4 : 4;
      g.skyTop = skyTop;

      let defs = `<linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--skyTop)"/><stop offset="1" style="stop-color:var(--skyBot)"/></linearGradient>
        <radialGradient id="sunG"><stop offset="0" stop-color="#fff3c4" stop-opacity=".9"/><stop offset=".45" stop-color="#ffc46b" stop-opacity=".4"/><stop offset="1" stop-color="#ff9a4a" stop-opacity="0"/></radialGradient>
        <radialGradient id="warmG"><stop offset="0" stop-color="#ffe6a0" stop-opacity=".95"/><stop offset="1" stop-color="#ffb43d" stop-opacity="0"/></radialGradient>
        <radialGradient id="emberG"><stop offset="0" stop-color="#fffbe0"/><stop offset=".35" stop-color="#ffd25a" stop-opacity=".95"/><stop offset="1" stop-color="#ff8a2a" stop-opacity="0"/></radialGradient>
        <radialGradient id="ffG"><stop offset="0" stop-color="#fbffb0"/><stop offset=".3" stop-color="#e6ff7a" stop-opacity=".7"/><stop offset="1" stop-color="#d0ff5a" stop-opacity="0"/></radialGradient>
        <radialGradient id="spillG"><stop offset="0" stop-color="#ffd56a" stop-opacity=".6"/><stop offset="1" stop-color="#ffd56a" stop-opacity="0"/></radialGradient>
        <radialGradient id="haloP"><stop offset="0" stop-color="${GOLD}" stop-opacity=".9"/><stop offset=".4" stop-color="${GOLD}" stop-opacity=".4"/><stop offset="1" stop-color="${GOLD}" stop-opacity="0"/></radialGradient>`;
      LC.forEach((c, i) => { defs += `<radialGradient id="halo${i}"><stop offset="0" stop-color="${c}" stop-opacity=".8"/><stop offset=".4" stop-color="${c}" stop-opacity=".34"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`; });
      const dx = g.door.x, dy = g.door.y;
      defs += `<clipPath id="cpW1"><rect x="${n1(dx + .8 * u)}" y="${n1(dy - 1.2 * u)}" width="${R(.5)}" height="${R(.5)}"/></clipPath>
        <clipPath id="cpW2"><rect x="${n1(dx + 1.55 * u)}" y="${n1(dy - 1.2 * u)}" width="${R(.5)}" height="${R(.5)}"/></clipPath>
        <clipPath id="cpDoor"><path d="M${n1(dx - .3 * u)},${n1(dy)} V${n1(dy - .55 * u)} A${R(.3)},${R(.3)} 0 0 1 ${n1(dx + .3 * u)},${n1(dy - .55 * u)} V${n1(dy)} Z"/></clipPath>
        <clipPath id="cpAttic"><circle cx="${n1(dx + .75 * u)}" cy="${n1(dy - 2.25 * u)}" r="${R(.21)}"/></clipPath>`;

      let o = `<defs>${defs}</defs><path id="track" d="${g.d}" fill="none" stroke="none"/>`;
      o += `<rect width="${w}" height="${hh}" fill="url(#skyG)"/>`;
      // Stars come out one by one as night falls.
      let st = '';
      const nStars = Math.round(clamp(w * hh / 9000, 14, 60));
      E.starList = [];
      for (let i = 0; i < nStars; i++) {
        const x = rnd() * w, y = rnd() * Math.max(10, farY(x) - u * .3), r = Math.max(.9, u * (.03 + rnd() * .05)), th = .15 + rnd() * .8;
        st += `<g opacity="0" data-th="${th.toFixed(3)}"><circle class="${i % 3 ? '' : 'tw'}" style="animation-delay:-${(rnd() * 2.6).toFixed(2)}s" cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="#fffbe6"/></g>`;
      }
      o += `<g id="stars">${st}</g>`;
      // The sun sets behind the far hills on the side the fox starts from.
      const sunR = clamp(.85 * u, 10, 80), sunX = .17 * w;
      g.sunX = sunX;
      g.sunY0 = Math.max(farY(sunX) - sunR * 1.25, skyTop + sunR * .9);
      g.sunDrop = Math.max(0, farY(sunX) + sunR * 1.3 - g.sunY0);
      o += `<g id="sun"><circle r="${n1(sunR * 2.6)}" fill="url(#sunG)"/><circle r="${n1(sunR)}" fill="#ffcf6e"/><circle cx="${n1(-sunR * .2)}" cy="${n1(-sunR * .2)}" r="${n1(sunR * .7)}" fill="#ffe6a6" opacity=".7"/></g>`;
      // Far hills with pines.
      let fd = `M0,${hh} L0,${n1(farY(0))}`;
      for (let i = 1; i <= 40; i++) fd += ` L${n1(w * i / 40)},${n1(farY(w * i / 40))}`;
      o += `<path d="${fd} L${w},${hh} Z" fill="var(--far)"/>`;
      let trees = '';
      const nT = Math.round(w / Math.max(18, u * 1.1));
      for (let i = 0; i < nT; i++) {
        const x = rnd() * w, y = farY(x) + u * .12, th = u * (.55 + rnd() * .6), tw2 = th * .42;
        trees += `<path d="M${n1(x)},${n1(y - th)} L${n1(x + tw2)},${n1(y)} L${n1(x - tw2)},${n1(y)} Z"/>`;
      }
      o += `<g fill="var(--tree)">${trees}</g>`;
      // The near hill, with a lighter rim.
      let hd = `M0,${hh} L0,${n1(sm[0])}`;
      const HP = sm.map((v, i) => [w * i / NG, v]);
      hd += ' ' + smoothD(HP).replace(/^M[^C]*/, '');
      o += `<path d="${hd} L${w},${hh} Z" fill="var(--hill)"/>`;
      o += `<path d="${smoothD(HP)}" fill="none" stroke="var(--hillHi)" stroke-width="${R(.14)}" stroke-linecap="round"/>`;
      let tufts = '';
      for (let i = 0; i < Math.round(w / Math.max(30, u * 1.6)); i++) {
        const x = rnd() * w, gyx = groundY(x), y = gyx + u * .3 + rnd() * Math.max(0, hh - g.band - gyx - u * .5);
        if (y > hh - g.band - u * .1) continue;
        tufts += `M${n1(x - u * .12)},${n1(y - u * .14)} L${n1(x)},${n1(y)} L${n1(x + u * .12)},${n1(y - u * .15)} `;
      }
      o += `<path d="${tufts}" stroke="var(--hillHi)" stroke-width="${R(.05)}" fill="none" stroke-linecap="round" opacity=".7"/>`;
      // The front strip, where the count sits.
      const sy = hh - g.band;
      o += `<path d="M0,${hh} L0,${n1(sy + u * .08)} Q${n1(w * .25)},${n1(sy - u * .08)} ${n1(w * .5)},${n1(sy + u * .04)} T${w},${n1(sy)} L${w},${hh} Z" fill="var(--strip)"/>`;
      // Fireflies over the grass after the sun sets.
      let ff = '';
      for (let i = 0; i < 9; i++) {
        const x = g.pad + rnd() * (w - g.pad * 2), top2 = groundY(x) + u * .25, bot = hh - g.band - u * .3;
        if (bot <= top2) continue;
        const y = top2 + rnd() * (bot - top2);
        ff += `<circle class="fly" style="--fx:${R(.3 + rnd() * .4)}px;--fy:${R(.15 + rnd() * .2)}px;animation-delay:-${(rnd() * 5).toFixed(2)}s" cx="${n1(x)}" cy="${n1(y)}" r="${n1(Math.max(2.5, u * .14))}" fill="url(#ffG)"/>`;
      }
      o += `<g id="ff" opacity="0">${ff}</g>`;
      // The path.
      const pw = .9 * u;
      o += `<path d="${g.d}" fill="none" stroke="var(--edge)" stroke-width="${n1(pw + u * .16)}" stroke-linecap="round" stroke-linejoin="round"/>`;
      o += `<path d="${g.d}" fill="none" stroke="var(--path)" stroke-width="${n1(pw)}" stroke-linecap="round" stroke-linejoin="round"/>`;
      o += `<path d="${g.d}" fill="none" stroke="var(--edge)" stroke-width="${R(.11)}" stroke-dasharray="0 ${R(.62)}" stroke-linecap="round" opacity=".45"/>`;
      o += `<g id="fwS"></g>`;
      o += denSvg();
      o += cottageSvg();
      // Light spills from the open door onto the step.
      o += `<ellipse class="spill" cx="${n1(dx - .1 * u)}" cy="${n1(dy + .02 * u)}" rx="${R(1.1)}" ry="${R(.3)}" fill="url(#spillG)" style="display:none"/>`;
      // Lanterns on crook posts, one per step. The last one hangs over the cottage door.
      const N = S.goal, lu = u * g.ls, list = [];
      for (let i = 1; i < N; i++) {
        const p = at2(sLan(i)), c = (i - 1) % LC.length;
        const hx = p.x, hy = p.y - 1.7 * u;
        // Where it floats to at the goal: floatSpots() picks it once the words are placed.
        list.push({ i, c, hx, hy, tx: hx, ty: hy - .9 * u, px: p.x, py: p.y });
      }
      let posts = '';
      list.forEach(d => {
        const bx = d.px - .42 * u, by = d.py - .36 * u, top = d.py - 2.18 * u;
        posts += `M${n1(bx)},${n1(by)} V${n1(top + .16 * u)} Q${n1(bx)},${n1(top)} ${n1(bx + .22 * u)},${n1(top)} Q${n1(d.px)},${n1(top)} ${n1(d.px)},${n1(top + .15 * u)} `;
      });
      o += `<path d="${posts}" fill="none" stroke="var(--post)" stroke-width="${n1(Math.max(1.4, u * .075))}" stroke-linecap="round"/>`;
      o += '<g id="lans">';
      list.slice().sort((a, b) => a.hy - b.hy).forEach(d => {
        o += `<g class="lan${d.i <= S.count ? ' lit' : ''}" data-i="${d.i}" transform="translate(${n1(d.hx)} ${n1(d.hy)})"><g class="lanBob" style="animation-delay:-${(d.i * .53 % 3.2).toFixed(2)}s"><g class="lanIn">${lanternSvg(d.c, lu, false)}</g></g></g>`;
      });
      g.porch = { x: dx, y: dy - 1.38 * u };
      o += `<g class="lan porch${S.count >= N ? ' lit' : ''}" data-i="${N}" transform="translate(${n1(g.porch.x)} ${n1(g.porch.y)})"><g class="lanBob"><g class="lanIn">${lanternSvg(0, u * 1.1, true)}</g></g></g>`;
      o += '</g>';
      g.chim = { x: dx + 1.74 * u, y: dy - 3.2 * u };
      o += `<g id="fox"><g id="foxFlip"><g id="foxJump"><g id="foxBob">${foxArt()}</g></g></g></g>`;
      o += `<g id="fx"></g>`;
      svg.innerHTML = o;
      g.fs = u * .0078;
      E.track = svg.querySelector('#track');
      ['sun', 'stars', 'ff', 'fox', 'foxFlip', 'foxJump', 'cottage', 'fx', 'fwS', 'den'].forEach(id => E[id] = svg.querySelector('#' + id));
      E.spill = svg.querySelector('.spill');
      E.starList = [...E.stars.children].map(el => ({ el, th: +el.dataset.th }));
      E.lanData = list.map(d => ({ ...d, el: svg.querySelector(`.lan[data-i="${d.i}"]`) }));
      E.porch = svg.querySelector('.lan.porch');
    }
    // Points on the measuring path, before #track exists.
    const at2 = s => { const p = meas.getPointAtLength(clamp(s, 0, G.len)); return { x: p.x, y: p.y }; };

    // ---- State ----
    function setSky(k) {
      skyK = k;
      const P = C.dark() ? PAL.dark : PAL.light;
      for (const key in P) win.style.setProperty('--' + key, k3(P[key], k));
      if (!E.sun) return;
      E.sun.setAttribute('transform', `translate(${n1(G.sunX)} ${n1(G.sunY0 + clamp(k / .62, 0, 1) * G.sunDrop)})`);
      E.starList.forEach(s => s.el.setAttribute('opacity', clamp((k - s.th) / .14, 0, 1).toFixed(2)));
      E.ff.setAttribute('opacity', clamp((k - .4) / .3, 0, 1).toFixed(2));
    }
    function skyTo(k1, dur) {
      if (skyTw) skyTw.cancel();
      const k0 = skyK;
      if (S.rm || dur <= 0) { setSky(k1); return; }
      skyTw = tw(dur, e => setSky(k0 + (k1 - k0) * e), C.ease.inOut);
    }
    const setLit = (el, on) => el && el.classList.toggle('lit', !!on);
    function setFloat(on) {
      floatOn = on;
      E.lanData.forEach(d => { d.el.setAttribute('transform', `translate(${n1(on ? d.tx : d.hx)} ${n1(on ? d.ty : d.hy)})`); d.el.classList.toggle('floating', on); });
    }
    function setParty(on) {
      partyOn = on;
      E.cottage.classList.toggle('party', on);
      svg.classList.toggle('party', on);
      E.spill.style.display = on ? '' : 'none';
      E.fox.classList.toggle('party', on);
      E.fox.classList.toggle('happy', on);
      if (!on) E.cottage.querySelectorAll('.frPop, .doorPanel, .lit').forEach(el => el.getAnimations().forEach(a => a.cancel()));
    }
    function setTease(on, bubble = on) {
      teaseOn = on && bubble;
      E.cottage.classList.toggle('tease', on);
    }
    function placeFox(s, dirHint = 1) {
      foxS = s;
      const p = at(s);
      if (Math.abs(p.dx) > .5) foxDir = (p.dx > 0 ? 1 : -1) * dirHint;
      E.fox.setAttribute('transform', `translate(${n1(p.x)} ${n1(p.y)})`);
      E.foxFlip.setAttribute('transform', `scale(${(foxDir * G.fs).toFixed(4)} ${G.fs.toFixed(4)})`);
    }
    const tailTip = () => { const p = at(foxS); return { x: p.x + foxDir * -92 * G.fs, y: p.y - 130 * G.fs }; };
    const lanPos = i => { if (i >= S.goal) return G.porch; const d = E.lanData.find(d => d.i === i); return { x: d.hx, y: d.hy }; };

    function staticFireworks(on) {
      E.fwS.innerHTML = '';
      if (!on) return;
      FW().slice(0, 2).forEach((f, j) => {
        let o = '';
        for (let i = 0; i < 14; i++) {
          const a = i / 14 * Math.PI * 2, c = i % 2 ? f.col : '#fff4c2';
          o += `<path d="M${n1(f.x + Math.cos(a) * f.R * .32)},${n1(f.y + Math.sin(a) * f.R * .32)} L${n1(f.x + Math.cos(a) * f.R * .8)},${n1(f.y + Math.sin(a) * f.R * .8)}" stroke="${c}" stroke-width="${n1(Math.max(1.4, f.R * .05))}" stroke-linecap="round" opacity=".85"/><circle cx="${n1(f.x + Math.cos(a) * f.R * .92)}" cy="${n1(f.y + Math.sin(a) * f.R * .92)}" r="${n1(Math.max(1.4, f.R * .055))}" fill="${c}"/>`;
        }
        E.fwS.innerHTML += o;
      });
    }
    // Where each lantern floats at the goal: up into the sky, clear of Surprise!, the cottage, the fox, and each other,
    // so every lantern the class lit can still be seen.
    function floatSpots() {
      const g = G, u = g.u, lu = u * g.ls, rnd = C.rng(41), m = .08 * lu;
      const hw = .32 * lu, up = .58 * lu, dn = .52 * lu;
      const fx = at(sFox(S.goal)).x, fy = at(sFox(S.goal)).y;
      const pz = 1.1 * u, px = g.porch.x, py = g.porch.y, dx = g.door.x, dy = g.door.y;
      const box = (x0, y0, x1, y1, wt) => ({ x0, y0, x1, y1, wt });
      // Things drawn over a lantern hide it, so they weigh most. A lantern in front of the roof is fine, but not over a friend.
      const keep = [
        g.shoutBox && box(g.shoutBox.x0 - m, g.shoutBox.y0 - m, g.shoutBox.x1 + m, g.shoutBox.y1 + m, 5),
        box(px - .34 * pz - m, py - .6 * pz - m, px + .34 * pz + m, py + .52 * pz + m, 6),
        box(dx + .7 * u, dy - 1.3 * u, dx + 2.15 * u, dy - .6 * u, 4), box(dx + .45 * u, dy - 2.55 * u, dx + 1.05 * u, dy - 1.95 * u, 4),
        box(dx - .4 * u, dy - .9 * u, dx + .4 * u, dy, 4),
        box(dx - 1.1 * u, dy - 3.3 * u, dx + 2.6 * u, dy, 1),
        box(fx - 1.0 * u - m, fy - 1.4 * u - m, fx + .95 * u + m, fy, 3)
      ].filter(Boolean);
      const lo = g.skyTop + up + .2 * u, x0 = g.pad + hw + 2, x1 = g.w - g.pad - hw - 2;
      const cost = (x, y) => {
        const b = { x0: x - hw, y0: y - up, x1: x + hw, y1: y + dn };
        let c = 0;
        keep.forEach(k => { const ox = Math.min(b.x1, k.x1) - Math.max(b.x0, k.x0), oy = Math.min(b.y1, k.y1) - Math.max(b.y0, k.y0); if (ox > 0 && oy > 0) c += ox * oy * (k.wt || 1); });
        return c;
      };
      // The lanterns with the least sky above them pick first.
      E.lanData.slice().sort((a, b) => a.hy - b.hy).forEach(d => {
        const yHi = Math.max(lo, d.hy - .9 * u);
        let best = null, bc = Infinity;
        // First near its post and well up in the sky, then anywhere up high, then anywhere no lower than its post.
        const yMid = Math.max(yHi, d.hy);
        for (let k = 0; k < 200 && bc > 0; k++) {
          let x, y;
          if (k < 40) { x = clamp(d.hx + (rnd() - .5) * u * (1.2 + k * .15), x0, x1); y = lo + (yHi - lo) * (.04 + rnd() * .62); }
          else if (k < 120) { x = x0 + rnd() * (x1 - x0); y = lo + (yHi - lo) * rnd(); }
          else { x = x0 + rnd() * (x1 - x0); y = lo + (yMid - lo) * rnd(); }
          const c = cost(x, y);
          if (c < bc) { bc = c; best = [x, y]; }
        }
        d.tx = best[0]; d.ty = best[1];
        keep.push({ x0: d.tx - hw - m, y0: d.ty - up - m, x1: d.tx + hw + m, y1: d.ty + dn + m, wt: 3 });
      });
    }
    // Where the fireworks burst: in the sky, left of the cottage.
    function FW() {
      const g = G, u = g.u, R = clamp(u * 1.5, 16, 150), cols = ['#ff7a90', '#5fb4ff', '#ffd23f', '#5fd6a4', '#b98cff'];
      // Spots in the sky that stay clear of the words and the shout.
      const keep = [g.shoutBox, g.showWords ? { x0: 0, y0: 0, x1: g.w, y1: g.pad + g.bannerH } : null, { x0: g.door.x - 1.1 * u, y0: g.door.y - 3.3 * u, x1: g.door.x + 2.6 * u, y1: g.door.y }].filter(Boolean);
      const clear = (x, y, r) => keep.every(b => x + r < b.x0 || x - r > b.x1 || y + r < b.y0 || y - r > b.y1);
      const cand = [], scan = yMax => { for (let x = R * .95; x <= g.w - R * .95; x += R * .4) for (let y = g.skyTop + R * .8; y <= Math.max(g.skyTop + R * .8, yMax(x)); y += R * .4) if (clear(x, y, R * .72)) cand.push([x, y]); };
      scan(x => g.skyTop + (g.groundY(x) - g.skyTop) * .5);
      // No room in the sky: over the hillside instead.
      if (cand.length < 2) scan(() => g.h - g.band - R * .95);
      if (cand.length) {
        const want = [g.door.x + .75 * u, g.door.y - 3.4 * u - R * .6], pick = [];
        cand.sort((a, b) => Math.hypot(a[0] - want[0], a[1] - want[1]) - Math.hypot(b[0] - want[0], b[1] - want[1]));
        pick.push(cand[0]);
        while (pick.length < 3) { let best = null, bd = -1; cand.forEach(c => { const d = Math.min(...pick.map(p => Math.hypot(c[0] - p[0], c[1] - p[1]))); if (d > bd) { bd = d; best = c; } }); pick.push(bd > R * .5 ? best : pick[pick.length % Math.max(1, pick.length)]); }
        return pick.map((p, i) => ({ x: p[0], y: p[1], R: R * (i === 1 ? .85 : 1), col: cols[i] }));
      }
      const top = g.skyTop + R * .75;
      const xr = g.door.x - 1.3 * u, xl = Math.max(R * .8, g.w * .14);
      const ys = x => clamp(Math.min(g.groundY(x) - R * .6, g.door.y - 2.6 * u), top, g.h - g.band - R);
      const xs = [xr - R * .5, xl + R * .2, (xl + xr) / 2];
      return xs.map((x, i) => { x = clamp(x, R * .8, g.w - R * .8); return { x, y: ys(x) - (i === 2 ? R * .3 : 0), R: R * (i === 1 ? .85 : 1), col: cols[i] }; });
    }

    // ---- Words on the window ----
    function drawText() {
      const g = G, N = S.goal, atGoal = S.count === N, u = g.u;
      countEl.hidden = atGoal;
      if (!atGoal) {
        const side = g.btn + g.gap * 2;
        countEl.textContent = t('of', { n: S.count, goal: N });
        Object.assign(countEl.style, { left: side + 'px', width: Math.max(30, g.w - side * 2) + 'px', top: (g.h - g.band + (g.band - g.rowH) / 2) + 'px', height: g.rowH + 'px' });
        C.fit(countEl, g.rowH * .8, 9);
      }
      const str = wordsStr().trim();
      wordsEl.hidden = !g.showWords || !str;
      C.banner(!g.showWords);
      if (!wordsEl.hidden) {
        wordsEl.textContent = str;
        const f0 = g.bannerH * .6, maxW = g.w - 2 * g.pad;
        const bw = Math.min(maxW, textW(str, 850, f0) + f0 * 1.6 + 6);
        Object.assign(wordsEl.style, { left: n1((g.w - bw) / 2) + 'px', top: g.pad + 'px', width: n1(bw) + 'px', height: g.bannerH + 'px' });
        if (C.fit(wordsEl, f0, 9) < clamp(Math.min(g.w, g.h) * .03, 11, 16)) { wordsEl.hidden = true; C.banner(partyOn); }   // (too long to read here)
      }
      // Surprise! beside the cottage.
      shoutEl.hidden = true;
      g.shoutBox = null;
      if (partyOn) {
        const txt = t('lanternPath.surprise');
        shoutEl.textContent = txt;
        const right = g.door.x - 1.12 * u - Math.max(3, .12 * u), hgt = Math.round(clamp(u * 1.05, 18, 96)), f0 = hgt * .62;
        const bw = Math.min(right - g.pad, textW(txt, 900, f0) + f0 * 1.0 + 8);
        const top = Math.max(g.skyTop, g.door.y - 2.3 * u - hgt / 2);
        if (bw >= 44) {
          Object.assign(shoutEl.style, { left: n1(right - bw) + 'px', top: n1(top) + 'px', width: n1(bw) + 'px', height: hgt + 'px' });
          shoutEl.hidden = false;
          C.fit(shoutEl, f0, 9);
          g.shoutBox = { x0: right - bw, y0: top, x1: right, y1: top + hgt };
        }
      }
      // Shh! from the roof, one step before the goal.
      shhEl.hidden = true;
      if (teaseOn) {
        const txt = t('lanternPath.shh');
        shhEl.textContent = txt;
        let f0 = clamp(u * .4, 10, 36), hgt = Math.round(f0 * 1.5);
        const bw = textW(txt, 800, f0) + f0 * 1.1 + 6, right = g.door.x - 1.12 * u - Math.max(3, .12 * u), left = Math.max(g.pad, right - bw);
        // It floats just above the lanterns under it.
        let bottom = g.door.y - 2.0 * u;
        E.lanData.forEach(d => { const half = .3 * u * g.ls; if (d.hx + half > left && d.hx - half < right) bottom = Math.min(bottom, d.hy - .36 * u * g.ls - 2); });
        const top = Math.max(g.skyTop, bottom - hgt);
        if (bottom - top < hgt) { hgt = Math.floor(bottom - top); f0 = Math.min(f0, hgt / 1.3); }
        if (right - left >= 30 && f0 >= 9.5) {
          Object.assign(shhEl.style, { left: n1(left) + 'px', top: n1(top) + 'px', width: n1(right - left) + 'px', height: hgt + 'px' });
          shhEl.hidden = false;
          C.fit(shhEl, f0, 9);
          shhEl.classList.add('show');
        }
      }
      floatSpots();
    }

    // ---- Sounds: soft paws, a puff of flame, bells that climb, and a party ----
    const PENT = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760];
    const pawSnd = () => { C.snd.tone({ f: 190, f2: 140, dur: .06, vol: .035, lp: 900 }); C.snd.tone({ f: 170, f2: 130, dur: .06, vol: .03, lp: 900, at: .16 }); };
    const flickSnd = () => C.snd.tone({ f: 900, f2: 1700, dur: .18, vol: .03, type: 'triangle' });
    const igniteSnd = (i, big) => { C.snd.noise({ type: 'lowpass', freq: 1200, freq2: 300, dur: .28, vol: .06 }); C.snd.bell(big ? 1046.5 : PENT[(i - 1) % PENT.length], { vol: big ? .08 : .055, dur: 1.3, at: .04 }); };
    const puffSnd = () => C.snd.noise({ type: 'bandpass', freq: 1500, freq2: 500, q: .7, dur: .28, vol: .05 });
    function partySnd() {
      C.snd.tone({ f: 392, f2: 523, glide: .25, type: 'sawtooth', dur: .55, vol: .05, lp: 1800 });
      C.snd.tone({ f: 494, f2: 659, glide: .25, type: 'sawtooth', dur: .55, vol: .04, lp: 1800, at: .02 });
      C.snd.noise({ type: 'bandpass', freq: 1100, q: .4, dur: .9, vol: .05, attack: .05 });
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => C.snd.bell(f, { at: .25 + i * .1, vol: .05, dur: 1.5 }));
    }
    const fwSnd = () => { C.snd.tone({ f: 500, f2: 1500, dur: .42, vol: .025, type: 'triangle' }); C.snd.noise({ type: 'lowpass', freq: 380, dur: .6, vol: .1, at: .46 }); for (let i = 0; i < 5; i++) C.snd.noise({ freq: 3000 + i * 500, q: 3, dur: .04, vol: .03, at: .6 + i * .07 }); };

    // ---- Motion ----
    function stopAll() {
      timers.forEach(clearTimeout); timers = [];
      tws.forEach(p => p.cancel()); tws.clear(); skyTw = null;
      if (E.fx) E.fx.innerHTML = '';
      if (E.fox) E.fox.classList.remove('walk');
      if (svg.getAnimations) svg.getAnimations({ subtree: true }).forEach(a => { if (!(a instanceof CSSAnimation) && !(a instanceof CSSTransition)) a.cancel(); });
      shoutEl.classList.remove('show'); wordsEl.classList.remove('pop');
    }
    function walkTo(s1, dirHint, dur) {
      const s0 = foxS;
      if (S.rm || Math.abs(s1 - s0) < 1) { placeFox(s1, 1); return Promise.resolve(true); }
      E.fox.classList.add('walk');
      pawSnd();
      return tw(dur, e => placeFox(s0 + (s1 - s0) * e, dirHint), C.ease.inOut).then(ok => { if (ok) { E.fox.classList.remove('walk'); placeFox(s1, 1); } return ok; });
    }
    function ember(a, b, dur, big) {
      if (S.rm) return Promise.resolve(true);
      const el = C.s('circle', { r: n1(Math.max(3, G.u * (big ? .2 : .14))), fill: 'url(#emberG)', cx: n1(a.x), cy: n1(a.y) });
      E.fx.appendChild(el);
      flickSnd();
      const lift = Math.max(G.u * .7, Math.abs(b.x - a.x) * .4);
      return tw(dur, e => { el.setAttribute('cx', n1(a.x + (b.x - a.x) * e)); el.setAttribute('cy', n1(a.y + (b.y - a.y) * e - Math.sin(e * Math.PI) * lift)); }, C.ease.inOut).then(ok => { el.remove(); return ok; });
    }
    function sparks(p, n, col, r0) {
      if (S.rm) return;
      const els = [], rnd = C.rng(Math.round(p.x * 7 + p.y));
      for (let i = 0; i < n; i++) { const el = C.s('circle', { r: n1(Math.max(1.2, G.u * .05)), fill: i % 2 ? col : '#fff4c2', cx: n1(p.x), cy: n1(p.y) }); E.fx.appendChild(el); els.push({ el, a: i / n * Math.PI * 2 + rnd() * .4, d: r0 * (.7 + rnd() * .5) }); }
      tw(520, (e, k) => els.forEach(s => { s.el.setAttribute('cx', n1(p.x + Math.cos(s.a) * s.d * e)); s.el.setAttribute('cy', n1(p.y + Math.sin(s.a) * s.d * e + k * k * G.u * .3)); s.el.setAttribute('opacity', (1 - k).toFixed(2)); })).then(() => els.forEach(s => s.el.remove()));
    }
    function ignite(el, i, big) {
      setLit(el, true);
      igniteSnd(i, big);
      if (S.rm) return;
      el.querySelector('.lanIn').animate([{ transform: 'scale(.7)' }, { transform: `scale(${big ? 1.6 : 1.3})`, offset: .45 }, { transform: 'scale(1)' }], { duration: big ? 620 : 420, easing: 'ease-out' });
      sparks(lanPos(i), big ? 12 : 7, big ? GOLD : LC[(i - 1) % LC.length], G.u * (big ? 1.1 : .7));
    }
    function puff(p) {
      puffSnd();
      if (S.rm) return;
      const els = [0, 1, 2].map(i => { const el = C.s('circle', { cx: n1(p.x), cy: n1(p.y), r: n1(G.u * .1), fill: '#e8e4f0', opacity: .7 }); E.fx.appendChild(el); return el; });
      tw(700, e => els.forEach((el, i) => { el.setAttribute('cy', n1(p.y - e * G.u * (.6 + i * .25))); el.setAttribute('cx', n1(p.x + Math.sin(e * 3 + i * 2) * G.u * .15)); el.setAttribute('r', n1(G.u * (.1 + e * .14))); el.setAttribute('opacity', ((1 - e) * .7).toFixed(2)); })).then(() => els.forEach(el => el.remove()));
    }
    function burst(f) {
      if (S.rm) return Promise.resolve();
      const ch = G.chim, g = C.s('g', {}), rnd = C.rng(Math.round(f.x * 13 + f.y * 7 + Math.random() * 99));
      E.fx.appendChild(g);
      const trail = C.s('circle', { r: n1(Math.max(2, f.R * .05)), fill: '#fff4c2', cx: ch.x, cy: ch.y });
      g.appendChild(trail);
      fwSnd();
      return tw(460, e => { trail.setAttribute('cx', n1(ch.x + (f.x - ch.x) * e)); trail.setAttribute('cy', n1(ch.y + (f.y - ch.y) * e)); }, C.ease.out).then(ok => {
        trail.remove();
        if (!ok) return;
        const flash = C.s('circle', { cx: n1(f.x), cy: n1(f.y), r: 1, fill: f.col, opacity: .5 });
        g.appendChild(flash);
        const n = 18, dots = [];
        for (let i = 0; i < n; i++) { const el = C.s('circle', { r: n1(Math.max(1.6, f.R * .06)), fill: i % 2 ? f.col : '#fff4c2', cx: n1(f.x), cy: n1(f.y) }); g.appendChild(el); dots.push({ el, a: i / n * Math.PI * 2 + rnd() * .2, d: f.R * (.85 + rnd() * .25) }); }
        return tw(1150, (e, k) => {
          flash.setAttribute('r', n1(f.R * .5 * Math.min(1, k * 4))); flash.setAttribute('opacity', Math.max(0, .5 - k * 1.5).toFixed(2));
          dots.forEach(s => { s.el.setAttribute('cx', n1(f.x + Math.cos(s.a) * s.d * e)); s.el.setAttribute('cy', n1(f.y + Math.sin(s.a) * s.d * e + k * k * f.R * .35)); s.el.setAttribute('opacity', (k < .55 ? 1 : 1 - (k - .55) / .45).toFixed(2)); });
        }, C.ease.out).then(() => g.remove());
      });
    }
    function confetti() {
      if (S.rm) return;
      const u = G.u, x0 = G.door.x, y0 = G.door.y - .5 * u, rnd = C.rng(5), cols = ['#ff7a90', '#ffd23f', '#5fb4ff', '#5fd6a4', '#b98cff', '#ffffff'];
      const ps = [];
      for (let i = 0; i < 26; i++) {
        const el = C.s('rect', { x: n1(-u * .06), y: n1(-u * .035), width: n1(Math.max(2, u * .12)), height: n1(Math.max(1.4, u * .07)), fill: cols[i % cols.length] });
        E.fx.appendChild(el);
        ps.push({ el, vx: (rnd() - .62) * u * 4.2, vy: -(1.6 + rnd() * 2.2) * u, rot: rnd() * 720 - 360 });
      }
      tw(1700, (e, k) => ps.forEach(p => { const x = x0 + p.vx * k, y = y0 + p.vy * k * 1.6 + 3.2 * u * k * k; p.el.setAttribute('transform', `translate(${n1(x)} ${n1(y)}) rotate(${n1(p.rot * k)})`); p.el.setAttribute('opacity', (k < .7 ? 1 : 1 - (k - .7) / .3).toFixed(2)); }), C.ease.lin).then(() => ps.forEach(p => p.el.remove()));
    }

    // ---- Steps ----
    function drawStatic() {
      stopAll();
      const n = S.count, N = S.goal;
      setSky(n / N);
      E.lanData.forEach(d => setLit(d.el, d.i <= n));
      setLit(E.porch, n >= N);
      setParty(n >= N);
      setTease(n === N - 1 && n > 0);
      placeFox(sFox(n), 1);
      drawText();
      setFloat(n >= N);
      staticFireworks(n >= N && S.rm);
      if (n >= N) C.showAgain(0);
    }
    function stepFwd(from, to) {
      const g = C.gen();
      stopAll();
      E.lanData.forEach(d => setLit(d.el, d.i <= from));
      setParty(false); setFloat(false); setTease(false); staticFireworks(false);
      drawText();
      if (S.rm) { drawStatic(); igniteSnd(to, false); return; }
      C.busy(1050);
      skyTo(to / S.goal, 950);
      walkTo(sFox(to), 1, 560).then(ok => {
        if (!ok || g !== C.gen()) return;
        return ember(tailTip(), lanPos(to), 260).then(ok2 => {
          if (!ok2 || g !== C.gen()) return;
          ignite(E.lanData.find(d => d.i === to).el, to, false);
          if (to === S.goal - 1) { setTease(true); drawText(); }
        });
      });
    }
    function stepBack(from, to) {
      const g = C.gen();
      stopAll();
      E.lanData.forEach(d => setLit(d.el, d.i <= to));
      setTease(to === S.goal - 1 && to > 0);
      drawText();
      if (from < S.goal) puff(lanPos(from));
      if (S.rm) { drawStatic(); return; }
      C.busy(700);
      skyTo(to / S.goal, 600);
      walkTo(sFox(to), -1, 480).then(ok => { if (ok && g === C.gen()) placeFox(sFox(to), 1); });
    }
    async function finale() {
      const g = C.gen(), N = S.goal, u = G.u;
      stopAll();
      E.lanData.forEach(d => setLit(d.el, true));
      setFloat(false); setTease(false); setParty(false); staticFireworks(false);
      drawText();
      if (S.rm) { drawStatic(); partySnd(); C.showAgain(0); return; }
      C.busy(3600);
      skyTo(1, 1500);
      if (!(await walkTo(sFox(N), 1, 650)) || g !== C.gen()) return;
      if (!(await ember(tailTip(), G.porch, 420, true)) || g !== C.gen()) return;
      ignite(E.porch, N, true);
      // A hush: the windows flicker.
      setTease(true, false);
      await wait(700);
      if (g !== C.gen()) return;
      setTease(false);
      setParty(true);
      E.cottage.querySelectorAll('.lit').forEach(el => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 }));
      E.cottage.querySelectorAll('.doorPanel').forEach(el => el.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(.14)' }], { duration: 260, easing: 'cubic-bezier(.3,1.4,.5,1)' }));
      E.cottage.querySelectorAll('.frPop').forEach((el, i) => el.animate([{ transform: `translateY(${n1(.55 * u)}px)` }, { transform: `translateY(${n1(-.08 * u)}px)`, offset: .7 }, { transform: 'none' }], { duration: 520, delay: 60 + i * 90, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'backwards' }));
      E.foxJump.animate([{ transform: 'none' }, { transform: 'translateY(-46px)', offset: .4 }, { transform: 'none' }], { duration: 520, iterations: 2, easing: 'ease-out' });
      confetti();
      partySnd();
      drawText();
      shoutEl.classList.add('show');
      wordsEl.classList.add('pop');
      await wait(300);
      if (g !== C.gen()) return;
      // Every lantern lifts off its post and floats into the sky.
      floatOn = true;
      E.lanData.forEach(d => d.el.classList.add('floating'));
      const lag = Math.min(70, 900 / Math.max(1, E.lanData.length));
      tw(1700 + lag * E.lanData.length, (e, k) => {
        const T = 1700 + lag * E.lanData.length;
        E.lanData.forEach((d, j) => { const kk = clamp((k * T - j * lag) / 1700, 0, 1), ee = C.ease.inOut(kk); d.el.setAttribute('transform', `translate(${n1(d.hx + (d.tx - d.hx) * ee + Math.sin(kk * Math.PI * 2) * u * .15)} ${n1(d.hy + (d.ty - d.hy) * ee)})`); });
      }, C.ease.lin);
      const fw = FW();
      [0, 1, 2].forEach(i => timers.push(setTimeout(() => { if (g === C.gen()) burst(fw[i]); }, 150 + i * 520)));
      // A few more, then calm.
      [0, 1, 2].forEach(i => timers.push(setTimeout(() => { if (g === C.gen()) burst(fw[(i + 1) % 3]); }, 3400 + i * 2300)));
      C.showAgain(1300);
    }
    async function againAnim() {
      const g = C.gen(), u = G.u;
      stopAll();
      if (S.rm) { drawStatic(); return; }
      C.busy(1700);
      teaseOn = false; staticFireworks(false);
      const wasParty = partyOn;
      partyOn = false;
      drawText();
      if (wasParty) E.cottage.querySelectorAll('.frPop').forEach(el => el.animate([{ transform: 'none' }, { transform: `translateY(${n1(.6 * u)}px)` }], { duration: 360, easing: 'ease-in', fill: 'forwards' }));
      setLit(E.porch, false);
      E.lanData.forEach(d => { setLit(d.el, false); d.el.classList.remove('floating'); });
      E.fox.classList.remove('party', 'happy');
      skyTo(0, 1400);
      const from = E.lanData.map(d => { const m = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(d.el.getAttribute('transform')); return m ? [+m[1], +m[2]] : [d.hx, d.hy]; });
      tw(1200, e => E.lanData.forEach((d, j) => d.el.setAttribute('transform', `translate(${n1(from[j][0] + (d.hx - from[j][0]) * e)} ${n1(from[j][1] + (d.hy - from[j][1]) * e)})`)), C.ease.inOut);
      floatOn = false;
      await wait(380);
      if (g !== C.gen()) return;
      setParty(false);
      await walkTo(0, -1, 1000);
      if (g !== C.gen()) return;
      drawStatic();
    }

    // ---- Layout ----
    function layout(w, hh) {
      stopAll();
      G = plan(w, hh);
      win.style.setProperty('--btn-bottom', Math.max(G.gap * .5, (G.band - G.btn) / 2) + 'px');
      build();
      drawStatic();
    }

    return {
      layout,
      rewardBox: (w, h) => ({ x: w * .04, y: h, w: w * .92, h: 0 }),   // (over the empty path: the party is at the top)
      render(o) {
        if (!G) return;
        if (o.reason === 'again') { againAnim(); return; }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { finale(); return; }
        if (o.dir < 0 && o.from === S.goal) { drawStatic(); puff(G.porch); return; }
        if (o.dir > 0) stepFwd(o.from, o.to); else stepBack(o.from, o.to);
      },
      bump(dir) {
        if (S.rm) return;
        if (dir > 0 && partyOn) {
          const fw = FW();
          burst(fw[Math.floor(Math.random() * fw.length)]);
          E.cottage.querySelectorAll('.frPop').forEach((el, i) => el.animate([{ transform: 'none' }, { transform: `translateY(${n1(-.12 * G.u)}px)` }, { transform: 'none' }], { duration: 380, delay: i * 70, easing: 'ease-out' }));
          E.foxJump.animate([{ transform: 'none' }, { transform: 'translateY(-36px)', offset: .4 }, { transform: 'none' }], { duration: 480, easing: 'ease-out' });
        } else if (dir < 0) {
          E.foxJump.animate([{ transform: 'none' }, { transform: 'translateY(-16px)', offset: .4 }, { transform: 'none' }], { duration: 320, easing: 'ease-out' });
        }
      },
      theme() { setSky(skyK); },
      motion() { drawStatic(); },
      state() {
        if (!G) return null;
        const f = at(foxS);
        return {
          lit: E.lanData.filter(d => d.el.classList.contains('lit')).length + (E.porch.classList.contains('lit') ? 1 : 0),
          party: partyOn, float: floatOn, tease: E.cottage.classList.contains('tease'), legs: G.L, u: +G.u.toFixed(1), ls: +G.ls.toFixed(2),
          foxS: Math.round(foxS), foxTarget: Math.round(sFox(S.count)), fox: [Math.round(f.x), Math.round(f.y)], door: [Math.round(G.door.x), Math.round(G.door.y)],
          sky: +skyK.toFixed(3), words: wordsStr(), lanterns: E.lanData.length + 1
        };
      }
    };
  }
});
