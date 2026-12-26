/*
 * Aquarium.
 * Each tap drops one sea creature into the tank. It splashes in and swims to its own bubble spot.
 * The empty bubbles show how many are left, and the tank fills from the sand up.
 * Far off in the deep, a whale's shadow comes a little closer with each step. One step before the goal, its eye glints.
 * At the goal the lights dim and a huge whale swims right past the glass and winks. Then it turns back and stays,
 * blowing a heart of bubbles, while every creature does the wave.
 */
Carrots.mode({
  key: 'aquarium',
  css: `
    /* ---- Aquarium ---- */
    :root {
      --wall-1: #f7f2e8; --wall-2: #ebe3d4;
      --rim: #2b3847; --rim-hi: #5a6f86; --rim-edge: rgba(0, 0, 0, .18);
      --air: #e4f6fb; --water-1: #86d8ee; --water-2: #2b8bbd; --wave: rgba(255, 255, 255, .85);
      --ray: rgba(255, 255, 255, .2); --far: #164e73; --dim: #001726;
      --sand-1: #f3dba6; --sand-2: #d9b676; --pebble: #b48b52; --rock: #8d98a5; --rock-2: #6f7a87;
      --weed-1: #3daa58; --weed-2: #2a8a45;
      --ring: rgba(255, 255, 255, .92); --ring-fill: rgba(255, 255, 255, .16);
      --plaque: #2b3847; --plaque-text: #fdf7e8; --plaque-edge: rgba(255, 255, 255, .14); --won: #f4b93a; --won-text: #2a1c00;
      --wh-1: #5594d6; --wh-2: #2f63a3; --wh-belly: #e3f1fc; --wh-groove: #a8cbea; --wh-bump: #86b6e6;
    }
    :root[data-dark="1"] {
      --wall-1: #23272f; --wall-2: #16191e;
      --rim: #0c1117; --rim-hi: #44536a; --rim-edge: rgba(255, 255, 255, .2);
      --air: #22394a; --water-1: #1f7aa0; --water-2: #0a3653; --wave: rgba(200, 240, 255, .6);
      --ray: rgba(170, 225, 255, .09); --far: #031523; --dim: #000b14;
      --sand-1: #a38b5c; --sand-2: #7d6842; --pebble: #5e4c2c; --rock: #5b6673; --rock-2: #414b57;
      --weed-1: #2f8f49; --weed-2: #216f37;
      --ring: rgba(220, 245, 255, .82); --ring-fill: rgba(220, 245, 255, .1);
      --plaque: #3a4859; --plaque-text: #f6f8fb; --plaque-edge: rgba(255, 255, 255, .16); --won: #f4b93a; --won-text: #2a1c00;
      --wh-1: #4f8ccc; --wh-2: #2b5a95; --wh-belly: #d6e9f8; --wh-groove: #9dbfdd; --wh-bump: #7aaadb;
    }
    #win { background: linear-gradient(180deg, var(--wall-1), var(--wall-2)); }
    #tank { position: absolute; left: 0; top: 0; width: 100%; display: block; overflow: hidden; }
    #row { position: absolute; display: flex; align-items: center; justify-content: center; pointer-events: none; }
    #count {
      box-sizing: border-box; height: 80%; display: flex; align-items: center; justify-content: center; white-space: nowrap;
      overflow: hidden; line-height: 1.1; padding: 0 .55em; border-radius: .38em; font-weight: 800; letter-spacing: -.01em;
      font-variant-numeric: tabular-nums; background: var(--plaque); color: var(--plaque-text); box-shadow: inset 0 0 0 2px var(--plaque-edge);
    }
    .deco, .deco * { pointer-events: none; }
    #count.won { background: var(--won); color: var(--won-text); box-shadow: inset 0 0 0 2px rgba(0, 0, 0, .12); }
    #count.pop { animation: pop .55s cubic-bezier(.2, .9, .3, 1.3) both; }
    @keyframes pop { from { transform: scale(.6); opacity: 0; } to { transform: none; opacity: 1; } }
  
    .mv, .rg, .heroIn, .eye, .weye, .hb, .glint { transform-box: fill-box; transform-origin: center; }
    .bob { animation: bob 3.2s ease-in-out infinite alternate; }
    @keyframes bob { from { transform: translateY(-4px); } to { transform: translateY(4px); } }
    .scuttle { animation: scuttle 3.4s ease-in-out infinite; }
    @keyframes scuttle { 0%, 62%, 100% { transform: translateX(0); } 70% { transform: translateX(-5px); } 80% { transform: translateX(5px); } 90% { transform: translateX(-2px); } }
    .pulse { animation: pulse 2.6s ease-in-out infinite; transform-box: fill-box; transform-origin: 50% 30%; }
    @keyframes pulse { 0%, 100% { transform: translateY(2px) scale(1, 1); } 50% { transform: translateY(-5px) scale(1.04, .95); } }
    .eye { animation: blink 5.4s infinite; }
    @keyframes blink { 0%, 93%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.1); } }
    .rg { animation: rg 3.8s ease-in-out infinite alternate; }
    @keyframes rg { from { transform: translateY(-3px); } to { transform: translateY(3px); } }
    .drift { animation: drift 11s ease-in-out infinite alternate; }
    @keyframes drift { from { transform: translateX(40px); } to { transform: translateX(-40px); } }
    .glint { animation: twinkle 1.8s ease-in-out infinite; }
    @keyframes twinkle { 0%, 100% { transform: scale(.7); opacity: .65; } 50% { transform: scale(1.15); opacity: 1; } }
    .ray { animation: ray 7s ease-in-out infinite alternate; transform-box: fill-box; transform-origin: 50% 0; }
    @keyframes ray { from { transform: skewX(-7deg); opacity: .65; } to { transform: skewX(7deg); opacity: 1; } }
    .weed { animation: weed 4.4s ease-in-out infinite alternate; transform-box: fill-box; transform-origin: 50% 100%; }
    @keyframes weed { from { transform: rotate(-6deg); } to { transform: rotate(6deg); } }
    .bub { animation: bub 3.6s linear infinite; }
    @keyframes bub { 0% { transform: translate(0, 0); opacity: 0; } 8% { opacity: .9; } 50% { transform: translate(3px, calc(var(--rise) * .5)); } 92% { opacity: .9; } 100% { transform: translate(-2px, var(--rise)); opacity: 0; } }
    .hb { animation: hb 2.4s ease-in-out infinite alternate; }
    @keyframes hb { from { transform: translateY(-5px); } to { transform: translateY(5px); } }
    body.rm .bob, body.rm .scuttle, body.rm .pulse, body.rm .eye, body.rm .rg, body.rm .drift, body.rm .glint,
    body.rm .ray, body.rm .weed, body.rm .bub, body.rm .hb, body.rm #count.pop { animation: none; }
    body.rm .bub { display: none; }
  `,
  html: `
    <svg id="tank" aria-hidden="true"></svg>
    <div id="row"><div id="count"></div></div>
  `,
  start(C) {
    'use strict';
    const { S, t, clamp, sleep } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('tank'), row = $('row'), count = $('count');
    const n1 = v => Math.round(v * 10) / 10;
    const OL = '#1d2733', INK = '#1d1b2b';

    // ---- The creatures. Each is drawn around (0, 0) inside a 100 × 100 box, facing right. ----
    const eye = (x, y, r, hp) => hp
      ? `<path d="M${n1(x - r)},${n1(y + r * .3)} Q${x},${n1(y - r * 1.15)} ${n1(x + r)},${n1(y + r * .3)}" stroke="${INK}" stroke-width="${n1(r * .6)}" fill="none" stroke-linecap="round"/>`
      : `<g class="eye"><circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${n1(x + r * .34)}" cy="${n1(y - r * .36)}" r="${n1(r * .4)}" fill="#fff"/></g>`;
    const cheek = (x, y, r = 5) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${n1(r * .65)}" fill="#ff7f9a" opacity=".55"/>`;
    const smile = (x, y, w) => `<path d="M${x - w},${y} Q${x},${n1(y + w * .95)} ${x + w},${y}" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
    const STAR = (() => { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 18 : 41; p.push(n1(Math.cos(a) * r) + ',' + n1(Math.sin(a) * r + 4)); } return 'M' + p.join(' L') + 'Z'; })();
    const SPIKES = (() => { let d = ''; const P = (a, r) => n1(Math.cos(a) * r) + ',' + n1(Math.sin(a) * r); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + .1; d += `M${P(a - .15, 28)} L${P(a, 41)} L${P(a + .15, 28)}Z `; } return d; })();
    const SP = {
      fish: { cls: 'bob', flip: true, art: hp =>
        `<path d="M-30,0 L-49,-20 Q-42,0 -49,20 Z" fill="#ff7a1a" stroke="${OL}" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M-16,-21 Q0,-41 20,-20 Z" fill="#ff7a1a" stroke="${OL}" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M-6,20 Q4,33 14,20 Z" fill="#ff7a1a" stroke="${OL}" stroke-width="2.5" stroke-linejoin="round"/>
        <ellipse cx="2" cy="0" rx="36" ry="24" fill="#ff8a2a"/>
        <g clip-path="url(#cFish)"><path d="M-20,-30 Q-14,0 -20,30 L-10,30 Q-4,0 -10,-30Z" fill="#fff" stroke="${OL}" stroke-width="2"/><path d="M6,-30 Q11,0 6,30 L15,30 Q20,0 15,-30Z" fill="#fff" stroke="${OL}" stroke-width="2"/></g>
        <ellipse cx="2" cy="0" rx="36" ry="24" fill="none" stroke="${OL}" stroke-width="2.5"/>
        <ellipse cx="-2" cy="9" rx="8" ry="4.5" fill="#ff7a1a" stroke="${OL}" stroke-width="2" transform="rotate(-24 -2 9)"/>
        ${eye(25, -5, 5.5, hp)}<path d="M32,8 Q35,10.5 38,7" stroke="${OL}" stroke-width="2.2" fill="none" stroke-linecap="round"/>` },
      tang: { cls: 'bob', flip: true, art: hp =>
        `<path d="M-26,0 L-48,-19 Q-41,0 -48,19 Z" fill="#ffd23f" stroke="${OL}" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M38,2 C36,-24 6,-34 -18,-24 C-31,-18 -32,14 -18,22 C6,34 36,26 38,2Z" fill="#2f7fe8" stroke="${OL}" stroke-width="2.5"/>
        <path d="M-20,-14 C-6,-28 18,-24 26,-12 C14,-15 6,-8 3,3 C-1,-7 -10,-7 -20,-14Z" fill="#163a72"/>
        <path d="M-13,21 C2,27 20,25 30,15" stroke="#ffd23f" stroke-width="3.2" fill="none" stroke-linecap="round"/>
        ${eye(26, -4, 5.5, hp)}<path d="M33,9 Q35.5,11.5 38,8" stroke="${OL}" stroke-width="2.2" fill="none" stroke-linecap="round"/>` },
      puffer: { cls: 'bob', flip: true, art: hp =>
        `<path d="M-30,0 L-45,-12 Q-41,0 -45,12Z" fill="#f2b520" stroke="${OL}" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="${SPIKES}" fill="#f2b520" stroke="${OL}" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="0" cy="0" r="31" fill="#ffd23f" stroke="${OL}" stroke-width="2.5"/>
        <path d="M-25,11 Q0,31 25,11 Q0,23 -25,11Z" fill="#fff4c2"/>
        <g fill="#c98a1a" opacity=".5"><circle cx="-12" cy="-18" r="3"/><circle cx="2" cy="-23" r="2.5"/><circle cx="-21" cy="-5" r="2.5"/></g>
        <ellipse cx="-9" cy="6" rx="8" ry="5" fill="#f2b520" stroke="${OL}" stroke-width="2" transform="rotate(30 -9 6)"/>
        ${eye(7, -8, 6, hp)}${eye(22, -6, 5, hp)}${cheek(-1, 10, 4.5)}<ellipse cx="25" cy="10" rx="4" ry="3.5" fill="#c2456b"/>` },
      jelly: { cls: 'pulse', flip: false, art: hp =>
        `<g fill="none" stroke-linecap="round"><path d="M-16,4 C-20,14 -12,22 -18,32 C-22,38 -16,42 -18,46" stroke="#e77fb8" stroke-width="4"/><path d="M-5,5 C-8,16 -2,24 -6,36" stroke="#ffb6dc" stroke-width="3"/>
        <path d="M6,5 C10,16 2,26 7,40" stroke="#e77fb8" stroke-width="4"/><path d="M17,4 C20,14 13,22 18,32" stroke="#ffb6dc" stroke-width="3"/></g>
        <path d="M-31,4 C-33,-38 33,-38 31,4 C25,9 19,2 13,7 C7,2 1,8 -5,4 C-11,8 -17,2 -23,7 C-27,4 -29,6 -31,4Z" fill="#ff9ecf" fill-opacity=".94" stroke="#c2508c" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M-20,-18 C-14,-28 -2,-30 6,-28" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".6"/>
        ${eye(-10, -8, 4.8, hp)}${eye(10, -8, 4.8, hp)}${cheek(-19, 0, 4.5)}${cheek(19, 0, 4.5)}${smile(0, 0, 5)}` },
      seahorse: { cls: 'bob', flip: true, art: hp =>
        `<path d="M-4,2 C-18,-2 -24,10 -14,18 Z" fill="#ffd97a" stroke="${OL}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M2,24 C12,34 4,46 -8,42 C-16,39 -14,30 -7,32" fill="none" stroke="${OL}" stroke-width="12" stroke-linecap="round"/>
        <path d="M2,24 C12,34 4,46 -8,42 C-16,39 -14,30 -7,32" fill="none" stroke="#ffb547" stroke-width="7" stroke-linecap="round"/>
        <path d="M8,-24 C-6,-10 -10,10 2,24" fill="none" stroke="${OL}" stroke-width="23" stroke-linecap="round"/>
        <path d="M8,-24 C-6,-10 -10,10 2,24" fill="none" stroke="#ffb547" stroke-width="18" stroke-linecap="round"/>
        <path d="M-5,-4 l9,2 M-7,6 l9,1 M-5,15 l8,-1" stroke="#e0902a" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M2,-37 L4,-47 L10,-39 L14,-48 L17,-37Z" fill="#ffd97a" stroke="${OL}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M20,-33 L39,-31 Q42,-27 39,-23 L20,-21Z" fill="#ffb547" stroke="${OL}" stroke-width="2.5" stroke-linejoin="round"/>
        <ellipse cx="11" cy="-28" rx="14" ry="12.5" fill="#ffb547" stroke="${OL}" stroke-width="2.5" transform="rotate(-15 11 -28)"/>
        ${eye(13, -30, 5, hp)}${cheek(6, -21, 3.6)}` },
      turtle: { cls: 'bob', flip: true, art: hp =>
        `<ellipse cx="-23" cy="15" rx="11" ry="6" fill="#8fd17a" stroke="${OL}" stroke-width="2.5" transform="rotate(25 -23 15)"/>
        <path d="M-34,8 L-45,12 L-34,15Z" fill="#8fd17a" stroke="${OL}" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M22,2 C28,-5 32,-8 38,-8" stroke="${OL}" stroke-width="15" stroke-linecap="round" fill="none"/>
        <path d="M22,2 C28,-5 32,-8 38,-8" stroke="#8fd17a" stroke-width="10" stroke-linecap="round" fill="none"/>
        <circle cx="38" cy="-8" r="11" fill="#8fd17a" stroke="${OL}" stroke-width="2.5"/>
        <path d="M-36,10 C-36,-30 32,-30 32,10 Z" fill="#4caf6a" stroke="${OL}" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M-12,-14 L0,-20 L12,-14 L12,-2 L0,4 L-12,-2Z M-12,-14 L-24,-7 M12,-14 L22,-7 M-12,-2 L-27,6 M12,-2 L26,6 M0,4 L0,10" fill="#5fc27c" stroke="#2f7a45" stroke-width="2" stroke-linejoin="round"/>
        <rect x="-38" y="6" width="72" height="8" rx="4" fill="#3b8f55" stroke="${OL}" stroke-width="2.5"/>
        <ellipse cx="13" cy="20" rx="15" ry="6" fill="#8fd17a" stroke="${OL}" stroke-width="2.5" transform="rotate(28 13 20)"/>
        ${eye(41, -11, 4, hp)}<path d="M42,-3 Q45.5,-1 48,-4" stroke="${OL}" stroke-width="2" fill="none" stroke-linecap="round"/>` },
      octopus: { cls: 'bob', flip: false, art: hp =>
        `<g fill="none" stroke-linecap="round" stroke="#8a4fc0" stroke-width="9"><path d="M-22,8 C-32,20 -38,28 -30,38 C-26,42 -20,38 -24,34"/><path d="M-9,12 C-12,26 -16,34 -8,42"/>
        <path d="M8,12 C10,26 16,34 8,42"/><path d="M22,8 C32,20 38,28 30,38 C26,42 20,38 24,34"/></g>
        <path d="M-28,8 C-34,-40 34,-40 28,8 C14,16 -14,16 -28,8Z" fill="#a66bd6" stroke="${OL}" stroke-width="2.5"/>
        <g fill="#c39af0"><circle cx="-14" cy="-24" r="4"/><circle cx="12" cy="-28" r="3"/><circle cx="20" cy="-14" r="2.5"/></g>
        ${eye(-10, -6, 5.5, hp)}${eye(10, -6, 5.5, hp)}${cheek(-19, 4, 4.5)}${cheek(19, 4, 4.5)}${smile(0, 4, 5)}` },
      crab: { cls: 'scuttle', flip: false, art: hp =>
        `<g stroke="${OL}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M-22,14 L-36,20 L-40,30 M-20,20 L-32,28 L-34,38 M-14,24 L-22,34 L-22,42"/><path d="M22,14 L36,20 L40,30 M20,20 L32,28 L34,38 M14,24 L22,34 L22,42"/></g>
        <path d="M-18,4 L-28,-12 M18,4 L28,-12" stroke="#e8483a" stroke-width="7" stroke-linecap="round"/>
        <g fill="#ff5a4a" stroke="${OL}" stroke-width="2.5" stroke-linejoin="round"><path d="M-26,-12 C-38,-8 -46,-18 -42,-28 C-40,-35 -34,-37 -30,-33 L-33,-26 L-26,-29 C-21,-25 -21,-16 -26,-12Z"/><path d="M26,-12 C38,-8 46,-18 42,-28 C40,-35 34,-37 30,-33 L33,-26 L26,-29 C21,-25 21,-16 26,-12Z"/></g>
        <path d="M-8,2 L-10,-12 M8,2 L10,-12" stroke="#e8483a" stroke-width="5" stroke-linecap="round"/>
        <ellipse cx="0" cy="12" rx="30" ry="17" fill="#ff5a4a" stroke="${OL}" stroke-width="2.5"/>
        <ellipse cx="-9" cy="4" rx="12" ry="4.5" fill="#fff" opacity=".28"/>
        <circle cx="-10" cy="-15" r="6.8" fill="#fff" stroke="${OL}" stroke-width="2"/><circle cx="10" cy="-15" r="6.8" fill="#fff" stroke="${OL}" stroke-width="2"/>
        ${eye(-10, -15, 4, hp)}${eye(10, -15, 4, hp)}${cheek(-17, 16, 4.5)}${cheek(17, 16, 4.5)}${smile(0, 14, 6)}` },
      star: { cls: 'still', flip: false, art: hp =>
        `<path d="${STAR}" fill="${OL}" stroke="${OL}" stroke-width="13" stroke-linejoin="round"/><path d="${STAR}" fill="#ff9b54" stroke="#ff9b54" stroke-width="8" stroke-linejoin="round"/>
        <g fill="#ffd1a8"><circle cx="0" cy="-24" r="2.6"/><circle cx="0" cy="-15" r="2"/><circle cx="-26" cy="-4" r="2.4"/><circle cx="26" cy="-4" r="2.4"/><circle cx="-17" cy="27" r="2.4"/><circle cx="17" cy="27" r="2.4"/></g>
        ${eye(-8, 1, 4.5, hp)}${eye(8, 1, 4.5, hp)}${cheek(-14, 10, 4)}${cheek(14, 10, 4)}${smile(0, 9, 5)}` }
    };
    SP.snail = { cls: 'scuttle', flip: true, art: hp =>
      `<path d="M33,4 L28,-14 M41,6 L44,-12" stroke="${OL}" stroke-width="7" stroke-linecap="round"/><path d="M33,4 L28,-14 M41,6 L44,-12" stroke="#ffcf8a" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M-42,36 C-42,26 -22,24 8,25 C24,25 30,14 34,4 C38,-4 50,-1 47,12 C44,27 30,38 8,38 L-36,38 C-40,38 -42,37 -42,36Z" fill="#ffcf8a" stroke="${OL}" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="-6" cy="4" r="27" fill="#4fc3c8" stroke="${OL}" stroke-width="2.5"/>
      <path d="M-6,4 m3,0 a3,3 0 1,0 -6,0 a7,7 0 1,0 14,0 a12,12 0 1,0 -24,0 a18,18 0 1,0 36,0" fill="none" stroke="#24868c" stroke-width="3.4" stroke-linecap="round"/>
      <ellipse cx="-14" cy="-12" rx="7" ry="3.5" fill="#fff" opacity=".35" transform="rotate(-30 -14 -12)"/>
      <circle cx="28" cy="-16" r="6" fill="#fff" stroke="${OL}" stroke-width="2"/><circle cx="44" cy="-14" r="6" fill="#fff" stroke="${OL}" stroke-width="2"/>
      ${eye(28, -16, 3.6, hp)}${eye(44, -14, 3.6, hp)}${cheek(36, 22, 4)}<path d="M38,14 Q42,18 46,14" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>` };
    const SWIM = ['fish', 'tang', 'puffer', 'jelly', 'seahorse', 'turtle'];
    const FLOOR = ['crab', 'star', 'octopus', 'snail'];

    // ---- The whale. Drawn facing left; the body runs x 30 to 1000, so it is centered with translate(-515 0). ----
    const WB = 'M30,10 C30,-70 110,-140 260,-146 C420,-152 600,-120 740,-60 C800,-36 850,-22 880,-18 C905,-48 935,-104 985,-122 C998,-92 976,-40 942,-4 C976,32 998,82 988,114 C938,102 908,54 880,22 C840,32 780,46 720,64 C560,122 380,160 220,156 C110,152 30,100 30,10Z';
    const WF = 'M316,90 C346,96 372,118 398,146 C436,188 470,214 508,234 C526,244 538,228 522,214 C482,178 448,138 424,104 C408,82 344,76 316,90Z';
    function whaleSvg(eyeCls) {
      let grooves = '';
      for (let i = 0; i < 6; i++) grooves += `<path d="M${40 + i * 5},${54 + i * 16} C150,${94 + i * 16} 330,${110 + i * 12} 580,${100 + i * 7}"/>`;
      return `<g transform="translate(-515 0)">
        <path d="${WB}" fill="url(#gWhale)"/>
        <g clip-path="url(#wClip)"><path d="M20,36 C120,118 260,156 400,156 C540,152 650,108 780,52 L800,240 L0,240Z" fill="var(--wh-belly)"/>
          <g stroke="var(--wh-groove)" stroke-width="6" fill="none" stroke-linecap="round">${grooves}</g></g>
        <path d="${WB}" fill="none" stroke="${OL}" stroke-width="6" stroke-linejoin="round"/>
        <g fill="var(--wh-bump)"><circle cx="100" cy="-80" r="9"/><circle cx="146" cy="-106" r="8"/><circle cx="196" cy="-124" r="8"/><circle cx="78" cy="-46" r="8"/><circle cx="128" cy="-70" r="6"/><circle cx="174" cy="-92" r="6"/></g>
        <ellipse cx="338" cy="-147" rx="15" ry="5" fill="${OL}" opacity=".55"/>
        <path d="M38,42 C112,76 192,82 262,62 q17,-5 21,-20" stroke="${OL}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <ellipse cx="222" cy="86" rx="28" ry="14" fill="#ff8fa3" opacity=".5"/>
        <g class="${eyeCls}"><ellipse cx="236" cy="4" rx="18" ry="21" fill="${INK}"/><circle cx="243" cy="-5" r="7.5" fill="#fff"/><circle cx="229" cy="13" r="3.2" fill="#fff"/></g>
        <path d="M212,-26 Q236,-40 260,-28" stroke="${OL}" stroke-width="5" fill="none" stroke-linecap="round"/>
        <path d="${WF}" fill="var(--wh-1)" stroke="${OL}" stroke-width="6" stroke-linejoin="round"/>
        <path d="M350,104 C390,138 432,184 490,218" stroke="var(--wh-2)" stroke-width="6" fill="none" stroke-linecap="round" opacity=".5"/>
      </g>`;
    }
    // A heart of bubbles over the blowhole, for when the whale stays.
    function heartSvg() {
      let o = '';
      const bub = (x, y, r) => `<g class="hb" style="animation-delay:-${n1((x * 7 + y * 3) % 24 / 10)}s"><circle cx="${n1(x)}" cy="${n1(y)}" r="${r}" fill="rgba(255,255,255,.32)" stroke="rgba(255,255,255,.95)" stroke-width="3.5"/><circle cx="${n1(x - r * .35)}" cy="${n1(y - r * .35)}" r="${n1(r * .28)}" fill="#fff"/></g>`;
      // Evenly spaced along the heart's edge, starting at its tip.
      const P = a => [16 * Math.pow(Math.sin(a), 3), -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))];
      const pts = [], len = [0];
      for (let i = 0; i <= 400; i++) { pts.push(P(Math.PI + i / 400 * Math.PI * 2)); if (i) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); }
      for (let j = 0, i = 0; j < 13; j++) {
        const want = len[400] * j / 13;
        while (len[i] < want) i++;
        o += bub(-177 + pts[i][0] * 3.7, -268 + pts[i][1] * 3.7, 10);
      }
      o += bub(-173, -168, 7);
      return o;
    }

    let G = {}, E = {}, homes = [], crs = [], rings = [], seed = 1, ringsOn = true, epoch = 0, naming = false;
    let won = false, happyNow = null, farNow = {}, farTw = null, passTw = null;

    // ---- Where everything goes ----
    function geometry(W, H, btn, gap) {
      const rowH = Math.round(clamp(Math.max(H * .11, btn * .86), 22, 84));
      const pad = Math.round(clamp(Math.min(W, H) * .028, 3, 18));
      const x0 = pad, y0 = pad, x1 = W - pad, y1 = H - rowH - Math.round(pad * .4);
      const tw = x1 - x0, th = y1 - y0;
      const f = clamp(Math.min(tw, th) * .028, 3, 13);
      const lid = Math.round(f * 1.5), base = Math.round(f * 1.8);
      const gx0 = x0 + f, gx1 = x1 - f, gy0 = y0 + lid, gy1 = y1 - base;
      const gw = gx1 - gx0, gh = gy1 - gy0;
      const surf = gy0 + Math.max(4, gh * .065), sandTop = gy1 - Math.max(6, gh * .1);
      return { W, H, btn, gap, rowH, pad, x0, y0, x1, y1, tw, th, f, lid, base, gx0, gx1, gy0, gy1, gw, gh, gcx: (gx0 + gx1) / 2, surf, sandTop, svgH: y1 + 1 };
    }
    // Each creature gets its own spot. The spots fill from the sand up, so the tank fills like a glass.
    function makeHomes() {
      const N = S.goal, g = G;
      const ax0 = g.gx0 + g.gw * .03, ax1 = g.gx1 - g.gw * .03, top = g.surf + g.gh * .02, bot = g.gy1 - g.gh * .015;
      const AW = ax1 - ax0, AH = bot - top;
      let best = null;
      for (let cols = 1; cols <= N; cols++) {
        const rows = Math.ceil(N / cols);
        if (cols * (rows - 1) >= N) continue;
        const cw = AW / cols, ch = AH / rows, sz = Math.min(cw, ch);
        if (!best || sz > best.sz + .5) best = { cols, rows, cw, ch, sz };
      }
      const { cols, rows, cw, ch } = best;
      const s = Math.min(best.sz * .8, g.gh * .3, g.gw * .22);
      g.s = s;
      const r = C.rng(seed * 31 + N * 7);
      const yBot = g.sandTop - s * .2, yTop = top + s * .58;
      const step = rows > 1 ? Math.min((yBot - yTop) / (rows - 1), ch * 1.04) : 0;
      const grid = [];
      for (let ri = 0; ri < rows; ri++) {
        const k = ri < rows - 1 ? cols : N - cols * (rows - 1);
        const y = rows === 1 ? (g.surf + g.sandTop) / 2 : yBot - step * ri;
        const stag = rows > 1 && k === cols && cols > 1 ? (ri % 2 ? .1 : -.1) * clamp((cw - s) / (s * .25), 0, 1) * cw : 0;
        const spots = [];
        for (let j = 0; j < k; j++) {
          let x = (ax0 + ax1) / 2 + (j - (k - 1) / 2) * cw + stag + (r() - .5) * clamp(cw - s, 0, cw * .12);
          x = clamp(x, g.gx0 + s * .52, g.gx1 - s * .52);
          const yy = ri === 0 && rows > 1 ? y : y + (r() - .5) * clamp(step - s, 0, ch * .14);
          spots.push({ x, y: yy, row: ri, floor: rows > 1 && ri === 0 });
        }
        grid.push(spots);
      }
      // Who comes: from a shuffled bag, so the tank has a good mix. No creature sits next to one just like it.
      const bags = { swim: [], floor: [] };
      grid.forEach((spots, ri) => spots.forEach((hm, j) => {
        const kind = hm.floor ? 'floor' : 'swim', src = hm.floor ? FLOOR : SWIM;
        if (!bags[kind].length) { bags[kind] = src.slice(); for (let q = bags[kind].length - 1; q > 0; q--) { const z = Math.floor(r() * (q + 1)); [bags[kind][q], bags[kind][z]] = [bags[kind][z], bags[kind][q]]; } }
        const near = [j ? spots[j - 1].sp : ''];
        if (ri) grid[ri - 1].slice().sort((a, b) => Math.abs(a.x - hm.x) - Math.abs(b.x - hm.x)).slice(0, 3).forEach(o => near.push(o.sp));
        let idx = bags[kind].findIndex(x => !near.includes(x));
        if (idx < 0) idx = bags[kind].findIndex(x => x !== near[0]);
        if (idx < 0) idx = 0;
        hm.sp = bags[kind].splice(idx, 1)[0];
        hm.flip = SP[hm.sp].flip && r() < .5;
        hm.delay = n1(r() * 4);
      }));
      // The tank fills from the sand up. Inside a row, the creatures come in any order.
      homes = [];
      grid.forEach(spots => {
        const o = spots.slice();
        for (let j = o.length - 1; j > 0; j--) { const q = Math.floor(r() * (j + 1)); [o[j], o[q]] = [o[q], o[j]]; }
        homes.push(...o);
      });
    }

    // ---- Drawing the tank ----
    function build() {
      epoch++;
      const g = G;
      makeHomes();
      farNow = {}; happyNow = null; won = false;
      const k = g.s / 100, sh = g.gy1 - g.sandTop, R = Math.max(2, g.f * .6), rr = C.rng(seed * 7 + 3);
      svg.setAttribute('viewBox', `0 0 ${g.W} ${n1(g.svgH)}`);
      svg.style.height = n1(g.svgH) + 'px';
      // Light falls from the top in soft beams.
      let rays = '';
      [.16, .4, .63, .86].forEach((fx, i) => {
        const x = g.gx0 + g.gw * fx, wt = g.gw * .03, wb = g.gw * .09, dx = g.gw * .04, yb = g.surf + g.gh * .82;
        rays += `<path class="ray" style="animation-delay:-${i * 1.7}s" d="M${n1(x - wt)},${n1(g.surf)} L${n1(x + wt)},${n1(g.surf)} L${n1(x + wb + dx)},${n1(yb)} L${n1(x - wb + dx)},${n1(yb)}Z" fill="var(--ray)"/>`;
      });
      // Seaweed by the glass on each side.
      let weeds = '';
      const weed = (bx, hgt, wid, col, d) => {
        const y0 = g.sandTop + sh * .5, a = wid * 1.4;
        weeds += `<path class="weed" style="animation-delay:-${d}s" d="M${n1(bx)},${n1(y0)} C${n1(bx - a)},${n1(y0 - hgt * .25)} ${n1(bx + a)},${n1(y0 - hgt * .5)} ${n1(bx)},${n1(y0 - hgt * .62)} S${n1(bx - a * .8)},${n1(y0 - hgt * .9)} ${n1(bx + a * .2)},${n1(y0 - hgt)}" stroke="${col}" stroke-width="${n1(wid)}" fill="none" stroke-linecap="round"/>`;
      };
      const ww = Math.max(2.5, Math.min(g.gw, g.gh) * .028);
      weed(g.gx0 + g.gw * .025, g.gh * .42, ww, 'var(--weed-2)', 0);
      weed(g.gx0 + g.gw * .05, g.gh * .3, ww * .9, 'var(--weed-1)', 1.3);
      weed(g.gx1 - g.gw * .05, g.gh * .36, ww, 'var(--weed-1)', 2.1);
      weed(g.gx1 - g.gw * .022, g.gh * .48, ww * 1.05, 'var(--weed-2)', .7);
      // Sand with gentle hills, a few pebbles and rocks.
      let sand = `M${n1(g.gx0 - 2)},${n1(g.gy1 + 2)} L${n1(g.gx0 - 2)},${n1(g.sandTop + sh * .15)}`;
      for (let i = 1; i <= 6; i++) sand += ` Q${n1(g.gx0 + g.gw * (i - .5) / 6)},${n1(g.sandTop + sh * (i % 2 ? -.18 : .28))} ${n1(g.gx0 + g.gw * i / 6)},${n1(g.sandTop + sh * .1)}`;
      sand += ` L${n1(g.gx1 + 2)},${n1(g.gy1 + 2)}Z`;
      let peb = '';
      for (let i = 0; i < 26; i++) peb += `<ellipse cx="${n1(g.gx0 + rr() * g.gw)}" cy="${n1(g.sandTop + sh * (.4 + rr() * .5))}" rx="${n1(Math.max(1, sh * (.05 + rr() * .07)))}" ry="${n1(Math.max(.8, sh * .045))}" fill="var(--pebble)" opacity=".7"/>`;
      const rock = (x, w) => `<ellipse cx="${n1(x)}" cy="${n1(g.sandTop + sh * .25)}" rx="${n1(w)}" ry="${n1(w * .55)}" fill="var(--rock)"/><ellipse cx="${n1(x + w * .55)}" cy="${n1(g.sandTop + sh * .38)}" rx="${n1(w * .6)}" ry="${n1(w * .38)}" fill="var(--rock-2)"/>`;
      // A bubbler in the corner.
      const bx = g.gx0 + g.gw * .1, rise = -(g.sandTop - g.surf - 2), br = Math.max(1.6, g.gh * .012);
      let bubs = '';
      for (let i = 0; i < 6; i++) bubs += `<circle class="bub" style="--rise:${n1(rise)}px;animation-delay:-${n1(i * .6)}s" cx="${n1(bx + (i % 3 - 1) * br * .8)}" cy="${n1(g.sandTop)}" r="${n1(br * (1 + (i % 3) * .3))}" fill="rgba(255,255,255,.35)" stroke="rgba(255,255,255,.85)" stroke-width="${n1(Math.max(.8, br * .35))}"/>`;
      // The water's top edge.
      const amp = Math.max(1, g.gh * .008), wl = Math.max(14, g.gw / 14);
      let surfD = `M${n1(g.gx0)},${n1(g.surf)}`;
      for (let x = g.gx0, i = 0; x < g.gx1; x += wl, i++) surfD += ` q${n1(wl / 2)},${n1(i % 2 ? amp : -amp)} ${n1(wl)},0`;
      // The whale far off in the deep, and the whale that stays at the goal. Each sits where its eye shows between the creatures.
      const wa = g.sandTop - g.surf;
      g.farDx = 0; g.farDy = 0;
      const fk = farTarget(S.goal - 1).k, fs = eyeSpot(g.gcx, g.surf + wa * .45, fk, g.gw * .12, wa * .1, homes.length - 1);
      g.farDx = fs.dx; g.farDy = fs.dy;
      const gr = Math.max(18, 6 / fk);
      const hk = Math.min(g.gw * .86 / 970, (wa - 4) * .96 / 537), hy0 = (g.surf + g.sandTop) / 2 + 36 * hk;
      const hs = eyeSpot(g.gcx, hy0, hk, g.gw * .1, wa * .12, homes.length,
        (dx, dy) => g.gcx + dx - 486 * hk >= g.gx0 && g.gcx + dx + 486 * hk <= g.gx1 && hy0 + dy - 306 * hk >= g.surf - 2 && hy0 + dy + 165 * hk <= g.sandTop + 2);
      const hx = g.gcx + hs.dx, hy = hy0 + hs.dy;
      // Empty spots: a bubble for each creature still to come.
      const ringSw = Math.max(3.4, 1.6 / k), dash = g.s >= 34 ? ' stroke-dasharray="11 7"' : '';
      let ringsH = '', crsH = '';
      homes.forEach((hm, i) => {
        const tf = `translate(${n1(hm.x)} ${n1(hm.y)}) scale(${k.toFixed(4)})`;
        ringsH += `<g class="ring" data-i="${i}" transform="${tf}"><g class="rg" style="animation-delay:-${hm.delay}s"><circle r="36" fill="var(--ring-fill)" stroke="var(--ring)" stroke-width="${n1(ringSw)}"${dash}/><path d="M-21,-15 A26,26 0 0 1 -7,-25" stroke="var(--ring)" stroke-width="${n1(ringSw * 1.3)}" fill="none" stroke-linecap="round"/></g></g>`;
        crsH += `<g class="cr" data-i="${i}" transform="${tf}" style="display:none"><g class="mv"><g class="${SP[hm.sp].cls}" style="animation-delay:-${hm.delay}s"><g class="art"></g></g></g></g>`;
      });
      const hiW = g.gw * .045;
      svg.innerHTML = `<defs>
          <linearGradient id="gWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--water-1)"/><stop offset="1" style="stop-color:var(--water-2)"/></linearGradient>
          <linearGradient id="gSand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--sand-1)"/><stop offset="1" style="stop-color:var(--sand-2)"/></linearGradient>
          <linearGradient id="gWhale" gradientUnits="userSpaceOnUse" x1="0" y1="-150" x2="0" y2="110"><stop offset="0" style="stop-color:var(--wh-2)"/><stop offset="1" style="stop-color:var(--wh-1)"/></linearGradient>
          <clipPath id="glassClip"><rect x="${n1(g.gx0)}" y="${n1(g.gy0)}" width="${n1(g.gw)}" height="${n1(g.gh)}" rx="${n1(R)}"/></clipPath>
          <clipPath id="wClip"><path d="${WB}"/></clipPath>
          <clipPath id="cFish"><ellipse cx="2" cy="0" rx="36" ry="24"/></clipPath>
        </defs>
        <rect x="${n1(g.x0)}" y="${n1(g.y0)}" width="${n1(g.tw)}" height="${n1(g.th)}" rx="${n1(g.f * 1.1)}" fill="var(--rim)" stroke="var(--rim-edge)" stroke-width="1"/>
        <g clip-path="url(#glassClip)">
          <rect x="${n1(g.gx0)}" y="${n1(g.gy0)}" width="${n1(g.gw)}" height="${n1(g.surf - g.gy0 + 2)}" fill="var(--air)"/>
          <rect x="${n1(g.gx0)}" y="${n1(g.surf)}" width="${n1(g.gw)}" height="${n1(g.gy1 - g.surf)}" fill="url(#gWater)"/>
          <g id="far"><g class="drift"><g transform="translate(-515 0)"><path d="${WB}" fill="var(--far)"/><path d="${WF}" fill="var(--far)"/></g>
            <g id="glint" style="display:none"><g class="glint"><circle cx="-279" cy="4" r="${n1(gr * 2.2)}" fill="#fff" opacity=".22"/><path d="M-279,${n1(4 - gr * 2.6)} Q${n1(-279 + gr * .3)},${n1(4 - gr * .3)} ${n1(-279 + gr * 2.6)},4 Q${n1(-279 + gr * .3)},${n1(4 + gr * .3)} -279,${n1(4 + gr * 2.6)} Q${n1(-279 - gr * .3)},${n1(4 + gr * .3)} ${n1(-279 - gr * 2.6)},4 Q${n1(-279 - gr * .3)},${n1(4 - gr * .3)} -279,${n1(4 - gr * 2.6)}Z" fill="#fff" opacity=".85"/><circle cx="-279" cy="4" r="${n1(gr)}" fill="#fff"/></g></g></g></g>
          <g class="deco">${rays}</g>
          <g class="deco">${weeds}</g>
          <g class="deco"><path d="${sand}" fill="url(#gSand)"/>${peb}${rock(g.gx0 + g.gw * .2, Math.max(4, sh * .55))}${rock(g.gx1 - g.gw * .24, Math.max(3, sh * .42))}
          <ellipse cx="${n1(bx)}" cy="${n1(g.sandTop + sh * .2)}" rx="${n1(Math.max(3, sh * .4))}" ry="${n1(Math.max(1.5, sh * .2))}" fill="var(--rock-2)"/>${bubs}</g>
          <g id="hero" style="display:none" transform="translate(${n1(hx)} ${n1(hy)}) scale(${hk.toFixed(4)})"><g class="heroIn">${whaleSvg('eye')}</g></g>
          <path class="deco" d="${surfD}" fill="none" stroke="var(--wave)" stroke-width="${n1(Math.max(1.5, g.gh * .008))}" stroke-linecap="round"/>
          <g id="rings">${ringsH}</g>
          <g id="crs">${crsH}</g>
          <g id="heart" class="deco" style="display:none" transform="translate(${n1(hx)} ${n1(hy)}) scale(${hk.toFixed(4)})">${heartSvg()}</g>
          <rect id="dim" class="deco" x="${n1(g.gx0)}" y="${n1(g.gy0)}" width="${n1(g.gw)}" height="${n1(g.gh)}" fill="var(--dim)" style="opacity:0"/>
          <g id="pass" style="display:none"><g id="passW">${whaleSvg('weye')}</g></g>
          <g id="fx" class="deco"></g>
          <path d="M${n1(g.gx0 + g.gw * .04)},${n1(g.gy0)} L${n1(g.gx0 + g.gw * .04 + hiW)},${n1(g.gy0)} L${n1(g.gx0 + g.gw * .01 + hiW * .4)},${n1(g.gy0 + g.gh * .5)} L${n1(g.gx0)},${n1(g.gy0 + g.gh * .5)} L${n1(g.gx0)},${n1(g.gy0 + g.gh * .25)}Z" fill="#fff" opacity=".12" class="deco"/>
        </g>
        <rect x="${n1(g.x0)}" y="${n1(g.y0)}" width="${n1(g.tw)}" height="${n1(g.lid)}" rx="${n1(g.f * .9)}" fill="var(--rim)"/>
        <rect x="${n1(g.x0 + g.f)}" y="${n1(g.y0 + g.lid * .3)}" width="${n1(g.tw - g.f * 2)}" height="${n1(Math.max(1, g.lid * .14))}" rx="1" fill="var(--rim-hi)" opacity=".8"/>
        <rect x="${n1(g.x0)}" y="${n1(g.gy1)}" width="${n1(g.tw)}" height="${n1(g.base)}" rx="${n1(g.f * .9)}" fill="var(--rim)"/>
        <rect x="${n1(g.x0 + g.f)}" y="${n1(g.gy1 + g.base * .55)}" width="${n1(g.tw - g.f * 2)}" height="${n1(Math.max(1, g.base * .12))}" rx="1" fill="var(--rim-hi)" opacity=".6"/>`;
      E = {};
      ['far', 'glint', 'hero', 'heart', 'rings', 'crs', 'dim', 'pass', 'passW', 'fx'].forEach(id => E[id] = svg.querySelector('#' + id));
      E.heroIn = E.hero.firstElementChild;
      rings = [...E.rings.children];
      crs = [...E.crs.children].map((el, i) => ({ el, mv: el.firstElementChild, art: el.querySelector('.art'), hm: homes[i] }));
    }
    // Try a few spots near (x0, y0) for a whale of scale k. Keep the one whose eye is farthest from the first n creatures.
    function eyeSpot(x0, y0, k, rx, ry, n, keep) {
      let best = { dx: 0, dy: 0, d: -Infinity };
      for (let i = -4; i <= 4; i++) for (let j = -3; j <= 3; j++) {
        const dx = rx * i / 4, dy = ry * j / 3;
        if (keep && !keep(dx, dy)) continue;
        const ex = x0 + dx - 279 * k, ey = y0 + dy + 4 * k;
        let d = Infinity;
        for (let q = 0; q < n; q++) d = Math.min(d, Math.hypot(homes[q].x - ex, homes[q].y - ey));
        d = Math.min(d, G.s * 1.2) - (Math.abs(i) / 4 + Math.abs(j) / 3) * G.s * .06;
        if (d > best.d) best = { dx, dy, d };
      }
      return best;
    }
    const artFor = (hm, hp) => { const a = SP[hm.sp].art(hp); return hm.flip ? `<g transform="scale(-1 1)">${a}</g>` : a; };
    function setHappy(on) {
      if (happyNow === on) return;
      happyNow = on;
      crs.forEach(c => { c.art.innerHTML = artFor(c.hm, on); });
    }
    function setWon(on) {
      won = on;
      E.hero.style.display = on ? '' : 'none';
      // The heart floats in front of the creatures, so a fish on the whale's back never hides it.
      E.heart.style.display = on ? '' : 'none';
      E.far.style.display = on ? 'none' : '';
      setHappy(on);
    }
    // The far whale grows from a speck to a big shadow as the tank fills.
    function farTarget(n) {
      const p = S.goal <= 1 ? 1 : clamp(n / (S.goal - 1), 0, 1), wa = G.sandTop - G.surf;
      return { k: Math.min(G.gw * (.14 + .5 * p) / 970, wa * .8 / 390), op: .2 + .36 * p, x: G.gcx + (G.farDx || 0), y: G.surf + wa * .45 + (G.farDy || 0) };
    }
    function applyFar(f) {
      E.far.setAttribute('transform', `translate(${n1(f.x)} ${n1(f.y)}) scale(${f.k.toFixed(4)})`);
      E.far.setAttribute('opacity', f.op.toFixed(3));
      farNow = f;
    }
    function setFar(n, anim) {
      if (farTw) { farTw.cancel(); farTw = null; }
      const to = farTarget(n), from = { ...farNow };
      E.glint.style.display = n === S.goal - 1 && n > 0 ? '' : 'none';
      if (!anim || S.rm || !from.k) { applyFar(to); return; }
      farTw = C.tween(650, e => applyFar({ k: from.k + (to.k - from.k) * e, op: from.op + (to.op - from.op) * e, x: to.x, y: to.y }), C.ease.inOut);
    }
    // Snap everything to a count: that many creatures home, a bubble for each one still to come.
    function drawStatic(n = S.count, isWon = S.count === S.goal, farAnim = false) {
      svg.getAnimations({ subtree: true }).forEach(a => { if (!(a instanceof CSSAnimation) && !(a instanceof CSSTransition)) a.cancel(); });
      if (passTw) { passTw.cancel(); passTw = null; }
      naming = false;
      E.fx.innerHTML = '';
      E.pass.style.display = 'none';
      crs.forEach((c, i) => { c.el.style.display = i < n ? '' : 'none'; });
      syncRings(n);
      setWon(isWon);
      setFar(n, farAnim);
      syncRow();
      // A resize during the whale's visit skips to the end, so the last-step button still shows.
      if (isWon && S.count === S.goal) C.showAgain(0);
    }
    function syncRings(n = S.count) { rings.forEach((r, i) => { r.style.display = ringsOn && i >= n ? '' : 'none'; }); }
    // At the goal the plaque has the reward. naming: the ending says who came first.
    function syncRow() {
      const g = G, btn = g.btn, gap = g.gap;
      const left = gap + btn + 8, right = won ? g.W - gap - Math.max(btn, C.againWidth()) - 8 : g.W - left;
      const wd = Math.max(30, right - left);
      Object.assign(row.style, { left: n1(left) + 'px', width: n1(wd) + 'px', top: n1(g.y1) + 'px', height: n1(g.H - g.y1) + 'px' });
      count.style.maxWidth = n1(wd) + 'px';
      count.classList.toggle('won', won);
      const max = Math.min(g.rowH * .6, 56);
      const say = v => { count.textContent = v; return C.fit(count, max, 9); }, of = t('of', { n: S.count, goal: S.goal });
      const small = won && !naming && say(C.reward()) < clamp(Math.min(g.W, g.H) * .045, 11, 16);
      C.banner(small);
      // Too long for the plaque: the shell's banner has the reward, and the plaque says who came, or the count.
      if ((!won || naming || small) && say(won ? t('aquarium.came') : of) < 11 && won) say(of);
    }

    // ---- Sounds ----
    const snd = C.snd;
    const bloop = (kk, at = 0) => { snd.tone({ f: 760 * kk, f2: 250 * kk, dur: .22, vol: .09, at }); snd.noise({ freq: 1500, q: .8, dur: .14, vol: .045, at }); };
    const popSnd = (kk, at = 0) => snd.tone({ f: 1250 * kk, f2: 1900 * kk, dur: .07, vol: .05, type: 'triangle', at });
    const upSnd = () => snd.tone({ f: 420, f2: 900, dur: .16, vol: .05 });
    function whaleSong() {
      snd.tone({ f: 196, f2: 294, dur: 1.1, vol: .1, attack: .3, glide: .9 });
      snd.tone({ f: 294, f2: 220, dur: 1.2, vol: .09, attack: .25, at: 1.0, glide: 1.0 });
      snd.tone({ f: 392, f2: 587, dur: .8, vol: .06, attack: .2, at: 2.1, glide: .6 });
      snd.tone({ f: 82, f2: 73, dur: 2.6, vol: .07, type: 'triangle', lp: 260, attack: .5 });
    }
    const hum = () => { snd.tone({ f: 262, f2: 392, dur: .5, vol: .08, attack: .1 }); snd.tone({ f: 392, f2: 330, dur: .4, vol: .06, at: .35 }); };
    const burstSnd = () => { for (let i = 0; i < 12; i++) snd.tone({ f: 900 + (i * 337) % 900, f2: 1800 + (i * 211) % 900, dur: .05, vol: .035, at: i * .045 }); };
    const chime = () => [784, 988, 1175, 1568].forEach((f, i) => snd.bell(f, { at: i * .12, vol: .05, dur: 1.4 }));

    // ---- Moving ----
    function splash(x) {
      const r = Math.max(1.4, G.s * .045), ns = 'http://www.w3.org/2000/svg';
      for (let i = 0; i < 6; i++) {
        const d = document.createElementNS(ns, 'circle');
        d.setAttribute('cx', n1(x)); d.setAttribute('cy', n1(G.surf)); d.setAttribute('r', n1(r * (.7 + (i % 3) * .25))); d.setAttribute('fill', 'var(--wave)');
        E.fx.appendChild(d);
        const dx = (i - 2.5) * G.s * .14, dy = -G.s * (.25 + (i % 2) * .15);
        d.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${n1(dx * .6)}px, ${n1(dy)}px)`, opacity: 1, offset: .45 }, { transform: `translate(${n1(dx)}px, ${n1(G.s * .1)}px)`, opacity: 0 }],
          { duration: 520, easing: 'ease-out' }).onfinish = () => d.remove();
      }
      const ring = document.createElementNS(ns, 'ellipse');
      ring.setAttribute('cx', n1(x)); ring.setAttribute('cy', n1(G.surf)); ring.setAttribute('rx', n1(G.s * .3)); ring.setAttribute('ry', n1(G.s * .07));
      ring.setAttribute('fill', 'none'); ring.setAttribute('stroke', 'var(--wave)'); ring.setAttribute('stroke-width', n1(Math.max(1.2, G.s * .025)));
      ring.style.transformBox = 'fill-box'; ring.style.transformOrigin = 'center';
      E.fx.appendChild(ring);
      ring.animate([{ transform: 'scale(.4)', opacity: 1 }, { transform: 'scale(1.8)', opacity: 0 }], { duration: 600, easing: 'ease-out' }).onfinish = () => ring.remove();
    }
    // One creature drops in from above, splashes, and swims to its spot. Its bubble pops when it gets there.
    function dropIn(i) {
      const c = crs[i], hm = homes[i];
      if (!c) return;
      const kk = 1 + i * .015;
      if (S.rm) { popSnd(kk); return; }
      const k = G.s / 100, r = C.rng(seed + i * 13), sx = hm.x + (r() - .5) * G.s * .7;
      const dx0 = (sx - hm.x) / k, dy0 = (G.gy0 - G.s * .62 - hm.y) / k, dy1 = (G.surf + G.s * .3 - hm.y) / k, rot = hm.flip ? 1 : -1;
      c.mv.animate([
        { transform: `translate(${n1(dx0)}px, ${n1(dy0)}px) rotate(${-24 * rot}deg)`, easing: 'cubic-bezier(.5,0,1,1)' },
        { transform: `translate(${n1(dx0 * .85)}px, ${n1(dy1)}px) rotate(${12 * rot}deg)`, offset: .3, easing: 'cubic-bezier(.2,.6,.3,1)' },
        { transform: `translate(${n1(dx0 * .15)}px, -8px) rotate(${-6 * rot}deg)`, offset: .82, easing: 'ease-in-out' },
        { transform: 'translate(0px, 0px) rotate(0deg)' }
      ], { duration: 980 });
      const ring = rings[i];
      if (ringsOn) {
        ring.style.display = '';
        const a = ring.firstElementChild.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.6)', opacity: 0 }], { duration: 220, delay: 720, easing: 'ease-out', fill: 'forwards' });
        a.onfinish = () => { if (S.count > i) ring.style.display = 'none'; };
      }
      const g0 = C.gen();
      setTimeout(() => { if (g0 === C.gen()) splash(sx - (sx - hm.x) * .15); }, 290);
      bloop(kk, .27);
      popSnd(kk, .74);
    }
    // Back one step: the last one swims up and out, and its bubble comes back.
    function leave(i) {
      const c = crs[i], hm = homes[i];
      if (!c || S.rm) return;
      const k = G.s / 100;
      c.el.style.display = '';
      c.mv.animate([{ transform: 'translate(0px, 0px)', opacity: 1 }, { transform: `translate(0px, ${n1(-(hm.y - G.gy0 + G.s) / k)}px)`, opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' })
        .onfinish = () => { if (S.count <= i) c.el.style.display = 'none'; };
      if (ringsOn) rings[i].firstElementChild.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1.15)', opacity: 1, offset: .7 }, { transform: 'scale(1)', opacity: 1 }], { duration: 380, delay: 200, easing: 'ease-out', fill: 'backwards' });
    }
    function wink(root, sel) {
      const e = root.querySelector(sel);
      if (e) e.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(.08)', offset: .35 }, { transform: 'scaleY(.08)', offset: .6 }, { transform: 'scaleY(1)' }], { duration: 480, easing: 'ease-in-out' });
    }
    // Bubbles rise all over the tank.
    function burst(nB = 22) {
      const ns = 'http://www.w3.org/2000/svg', r = C.rng(seed * 3 + 1);
      for (let i = 0; i < nB; i++) {
        const b = document.createElementNS(ns, 'circle'), x = G.gx0 + r() * G.gw, y = G.surf + G.gh * (.45 + r() * .5), rad = Math.max(1.5, G.s * (.04 + r() * .06));
        b.setAttribute('cx', n1(x)); b.setAttribute('cy', n1(y)); b.setAttribute('r', n1(rad));
        b.setAttribute('fill', 'rgba(255,255,255,.3)'); b.setAttribute('stroke', 'rgba(255,255,255,.9)'); b.setAttribute('stroke-width', n1(Math.max(1, rad * .25)));
        E.fx.appendChild(b);
        b.animate([{ transform: 'translate(0,0)', opacity: 0 }, { opacity: 1, offset: .15 }, { transform: `translate(${n1((r() - .5) * G.s * .4)}px, ${n1(G.surf - y + rad)}px)`, opacity: .2 }],
          { duration: 1100 + r() * 900, delay: r() * 400, easing: 'cubic-bezier(.3,0,.7,1)', fill: 'backwards' }).onfinish = () => b.remove();
      }
    }
    function hopWave() {
      const k = G.s / 100;
      crs.forEach((c, i) => {
        if (i >= S.count) return;
        const d = (c.hm.x - G.gx0) / G.gw * 520;
        c.mv.animate([{ transform: 'translateY(0px)' }, { transform: `translateY(${n1(-G.s * .22 / k)}px)`, offset: .4 }, { transform: 'translateY(0px)' }], { duration: 560, delay: d, easing: 'ease-out' });
      });
    }
    // The whale swims right past the glass: so big it fills the tank. It slows down to wink.
    async function passWhale(alive) {
      const k = G.gh * 1.04 / 300, cy = G.gy0 + G.gh * .5;
      const xs = G.gx1 + 487 * k + 4, xe = G.gx0 - 490 * k - 4, xm = G.gcx + 279 * k, drift = 34 * k;
      const set = x => E.passW.setAttribute('transform', `translate(${n1(x)} ${n1(cy)}) scale(${k.toFixed(4)})`);
      set(xs);
      E.pass.style.display = '';
      let ok = await (passTw = C.tween(1350, e => set(xs + (xm - xs) * e), C.ease.out));
      if (!ok || !alive()) return false;
      wink(E.passW, '.weye');
      hum();
      ok = await (passTw = C.tween(700, e => set(xm - drift * e), C.ease.lin));
      if (!ok || !alive()) return false;
      ok = await (passTw = C.tween(1250, e => set(xm - drift + (xe - xm + drift) * e), x => x * x * x));
      passTw = null;
      E.pass.style.display = 'none';
      return ok && alive();
    }
    const pop = () => { count.classList.remove('pop'); void count.offsetWidth; count.classList.add('pop'); };
    async function finale() {
      const g0 = C.gen(), ep = epoch, alive = () => g0 === C.gen() && ep === epoch;
      if (S.rm) { C.busy(100); drawStatic(S.goal, true); whaleSong(); chime(); C.showAgain(0); return; }
      C.busy(7400);
      drawStatic(S.goal, false);
      dropIn(S.goal - 1);
      await sleep(950);
      if (!alive()) return;
      // The lights dim. Something big is coming.
      whaleSong();
      E.dim.animate([{ opacity: 0 }, { opacity: .32 }], { duration: 700, fill: 'forwards' });
      E.far.animate([{ opacity: farNow.op }, { opacity: 0 }], { duration: 600, fill: 'forwards' });
      await sleep(380);
      if (!alive()) return;
      if (!await passWhale(alive)) return;
      // It turns back and stays to say hi. Everyone does the wave.
      E.dim.animate([{ opacity: .32 }, { opacity: 0 }], { duration: 650, fill: 'forwards' });
      burst();
      burstSnd();
      naming = true; setWon(true);
      E.heroIn.animate([{ transform: 'translateX(-35%) scale(.92)', opacity: 0 }, { transform: 'translateX(3%) scale(1)', opacity: 1, offset: .75 }, { transform: 'none', opacity: 1 }], { duration: 1000, easing: 'cubic-bezier(.2,.7,.3,1)' });
      E.heart.querySelectorAll('.hb').forEach((b, i) => b.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1.3)', opacity: 1, offset: .6 }, { transform: 'scale(1)', opacity: 1 }], { duration: 480, delay: 700 + i * 45, easing: 'ease-out', fill: 'backwards' }));
      hopWave();
      chime();
      syncRow();
      pop();
      await sleep(1900);
      if (!alive()) return;
      naming = false; syncRow(); pop();
      C.showAgain(400);
    }

    // ---- Layout ----
    function layout(w, hh) {
      const cs = getComputedStyle(win);
      const btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      G = geometry(w, hh, btn, gap);
      win.style.setProperty('--btn-bottom', n1(Math.max(2, (G.H - G.y1 - btn) / 2)) + 'px');
      build();
      drawStatic();
    }

    return {
      round() { seed = C.seed(); ringsOn = C.opt('spots'); },
      layout,
      render(o) {
        count.classList.remove('pop');
        if (o.reason === 'again') {
          build();
          drawStatic(0, false);
          popSnd(.8);
          if (!S.rm) {
            C.busy(900);
            rings.forEach((r, i) => r.firstElementChild.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1.2)', opacity: 1, offset: .7 }, { transform: 'scale(1)', opacity: 1 }], { duration: 420, delay: i * 22, easing: 'ease-out', fill: 'backwards' }));
            E.far.animate([{ opacity: 0 }, { opacity: farNow.op }], { duration: 900 });
          }
          return;
        }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { finale(); return; }
        if (o.dir > 0) { drawStatic(o.to, false, true); dropIn(o.to - 1); C.busy(S.rm ? 50 : 1080); return; }
        drawStatic(o.to, false, true);
        leave(o.from - 1);
        upSnd();
        C.busy(S.rm ? 50 : 560);
      },
      bump(dir) {
        if (dir > 0 && won && !S.rm) {
          wink(E.hero, '.eye');
          E.heart.querySelectorAll('.hb').forEach((b, i) => b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.45)', offset: .4 }, { transform: 'scale(1)' }], { duration: 520, delay: i * 30, easing: 'ease-out' }));
          hopWave();
          hum();
          C.busy(700);
        }
      },
      theme() { syncRow(); },
      // Reduce motion turned on during the whale's visit ends the show at once, with the whale staying.
      motion() { epoch++; drawStatic(); },
      state() {
        const shown = el => el.style.display !== 'none';
        return {
          filled: crs.filter(c => shown(c.el)).length, rings: rings.filter(shown).length, homes: homes.length, ringsOn,
          won, happy: happyNow, hero: shown(E.hero), heart: shown(E.heart), heartOnTop: !!(E.crs.compareDocumentPosition(E.heart) & Node.DOCUMENT_POSITION_FOLLOWING), far: shown(E.far), glint: shown(E.glint), farK: farNow.k, farOp: farNow.op,
          passing: shown(E.pass), words: count.textContent, species: homes.map(h => h.sp),
          spots: homes.map(h => [n1(h.x), n1(h.y)]), s: G.s, glass: [G.gx0, G.gy0, G.gx1, G.gy1].map(n1), surf: n1(G.surf), sand: n1(G.sandTop)
        };
      }
    };
  }
});
