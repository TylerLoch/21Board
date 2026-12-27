/*
 * Snowball.
 * A little snowball with a face sits on a snowy mountaintop. Each tap rolls it downhill into the next thing on the
 * slope, and it sticks: a mitten, a duck, a cat, a sled, a goat, a piano, a cow, a bus, and a castle. The window
 * follows the ball and pulls back as it grows, so the ball and the next thing always fill the window, while the
 * trees that towered over it end up tiny. Below the snowline the slope turns into a green valley, so one look fits
 * every month. One step before the goal, a carrot waits at the bottom. At the goal the ball rolls over it and pops
 * into a snowman: the carrot is its nose, the cat its hat, the mitten waves, it holds the biggest thing up high, and
 * the rest are its buttons or a pile at its feet. It says the finish line.
 */
Carrots.mode({
  key: 'snowball',
  again: 'snowball.again',
  css: `
    /* ---- Snowball ---- */
    :root {
      --sky-1: #7cc6f2; --sky-2: #e2f4fe; --far-1: #a8cdec; --far-2: #86b6df; --far-snow: #f7fbff; --cloud: #ffffff;
      --snow-1: #ffffff; --snow-2: #e3edf8; --rim: #86abd3; --trail: rgba(60, 110, 180, .14);
      --grass-1: #9fd672; --grass-2: #6db552; --grass-rim: #4f9a3e;
      --ball-1: #ffffff; --ball-2: #eef5fc; --ball-3: #c6d9ee; --ball-edge: #8eaed0; --lump: #bcd1e9;
      --ink: #26314a; --coal: #222a3c;
      --pine: #2e8b62; --pine-2: #22704e; --pine-g: #3c9c5d; --trunk: #8a5a33; --stick: #7a4c28; --pine-snow: #ffffff;
      --rock: #9aa6b4; --rock-2: #7c8896; --bush: #4ea455; --house: #f3d9b0; --roof: #cc5242; --win-l: #8fc8f0;
      --fl-1: #ff6f91; --fl-2: #ffd23f; --fl-3: #ffffff;
      --sun: #ffd45e; --sun-glow: #fffbe6;
      --cap-bg: rgba(255, 255, 255, .86); --cap-fg: #1f2a44; --cap-edge: rgba(38, 49, 74, .14);
      --say-bg: #ffffff; --say-fg: #1f2a44; --say-edge: #26314a;
      --count-bg: rgba(255, 255, 255, .84); --count-fg: #26314a;
      --veil: #ffffff; --flake: #ffffff; --flake-shadow: rgba(60, 100, 160, .45);
    }
    :root[data-dark="1"] {
      --sky-1: #0b1530; --sky-2: #26396a; --far-1: #22345c; --far-2: #2d4272; --far-snow: #b7c7e4; --cloud: #33456f;
      --snow-1: #dfe9f7; --snow-2: #a9bbd7; --rim: #7a92b8; --trail: rgba(10, 30, 70, .22);
      --grass-1: #34714a; --grass-2: #234f36; --grass-rim: #173d28;
      --ball-1: #f6f9ff; --ball-2: #dde7f5; --ball-3: #a2b6d4; --ball-edge: #6f87ad; --lump: #a9bbd7;
      --ink: #111727; --coal: #151b2b;
      --pine: #1f5d45; --pine-2: #174a36; --pine-g: #276542; --trunk: #5c3d24; --stick: #b98552; --pine-snow: #d7e3f4;
      --rock: #5f6b80; --rock-2: #4b566a; --bush: #2b5e38; --house: #b99e7a; --roof: #8e3b31; --win-l: #ffd76a;
      --fl-1: #e06a8a; --fl-2: #e8c24a; --fl-3: #d9e2f0;
      --cap-bg: rgba(16, 24, 46, .82); --cap-fg: #f3f6ff; --cap-edge: rgba(255, 255, 255, .16);
      --say-bg: #f4f8ff; --say-fg: #141c30; --say-edge: #0b1020;
      --count-bg: rgba(16, 24, 46, .78); --count-fg: #f3f6ff;
      --veil: #dfe9f7; --flake: #e8f0ff; --flake-shadow: rgba(0, 0, 0, .3);
    }
    #win { background: var(--sky-2); }
    #scene { position: absolute; inset: 0; width: 100%; height: 100%; overflow: hidden; }
    .sunG { display: inline; } .moonG { display: none; }
    :root[data-dark="1"] .sunG { display: none; } :root[data-dark="1"] .moonG { display: inline; }
    #flakes { position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 5; }
    .fl { position: absolute; top: -12px; border-radius: 50%; background: var(--flake); box-shadow: 0 0 2px var(--flake-shadow); animation: fall linear infinite; }
    @keyframes fall { from { transform: translate(0, -2vh); } to { transform: translate(var(--dx, 20px), 104vh); } }
    body.rm #flakes { display: none; }
    #cap { position: absolute; left: 0; right: 0; top: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; z-index: 20; }
    #capT {
      box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; height: 84%; max-width: 100%;
      padding: 0 .55em; border-radius: 999px; background: var(--cap-bg); color: var(--cap-fg); border: 1px solid var(--cap-edge);
      font-weight: 850; white-space: nowrap; overflow: hidden; letter-spacing: -.01em; box-shadow: 0 2px 10px rgba(20, 40, 80, .12);
    }
    #capT.say {
      background: var(--say-bg); color: var(--say-fg); border: 3px solid var(--say-edge); border-radius: .55em;
      white-space: normal; text-align: center; line-height: 1.06; padding: .1em .6em; overflow-wrap: normal;
    }
    #capT:empty { display: none; }
    #capT.pop { animation: capPop .5s cubic-bezier(.2, .9, .3, 1.3) both; }
    @keyframes capPop { from { transform: scale(.6); opacity: 0; } to { transform: none; opacity: 1; } }
    body.rm #capT.pop { animation: none; }
    #tail { position: absolute; width: 0; height: 0; pointer-events: none; }
    #tail::before, #tail::after { content: ""; position: absolute; left: 0; top: 0; border-style: solid; border-color: transparent; }
    #tail::before { border-width: var(--tl) calc(var(--tw) * .5) 0; border-top-color: var(--say-edge); transform: translate(-50%, 0); }
    #tail::after { border-width: calc(var(--tl) - 5px) calc(var(--tw) * .5 - 4px) 0; border-top-color: var(--say-bg); transform: translate(-50%, -1px); }
    #tail[hidden] { display: none; }
    #row { position: absolute; left: 0; right: 0; bottom: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; z-index: 20; }
    #count {
      box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; height: 76%; padding: 0 .5em;
      border-radius: 999px; background: var(--count-bg); color: var(--count-fg); font-weight: 850; font-variant-numeric: tabular-nums;
      white-space: nowrap; overflow: hidden; box-shadow: 0 2px 8px rgba(20, 40, 80, .12);
    }
    #count[hidden] { display: none; }
    #veil { position: absolute; inset: 0; background: var(--veil); opacity: 0; pointer-events: none; z-index: 25; }
  
    .it .hop { transform-box: fill-box; transform-origin: 50% 100%; }
    .it.next .hop { animation: hop 1.9s ease-in-out infinite; }
    @keyframes hop { 0%, 52%, 100% { transform: none; } 62% { transform: translateY(-14%) scale(.95, 1.06); } 72% { transform: translateY(0) scale(1.07, .93); } 80% { transform: none; } }
    .blink { transform-box: fill-box; transform-origin: center; animation: blink 5.2s infinite; }
    @keyframes blink { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(.1); } }
    .tw { transform-box: fill-box; transform-origin: center; animation: tw 1.8s ease-in-out infinite; }
    @keyframes tw { 0%, 100% { transform: scale(.55); opacity: .55; } 50% { transform: scale(1); opacity: 1; } }
    #scene.done .wave { animation: wave 1.5s ease-in-out infinite; }
    @keyframes wave { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(-18deg); } }
    body.rm .it.next .hop, body.rm .blink, body.rm .tw, body.rm #scene.done .wave { animation: none; }
  `,
  html: `
    <svg id="scene" aria-hidden="true"></svg>
    <div id="flakes" aria-hidden="true"></div>
    <div id="cap"><div id="capT"></div><div id="tail" hidden></div></div>
    <div id="row"><div id="count"></div></div>
    <div id="veil"></div>
  `,
  start(C) {
    'use strict';
    const { S, t, h, clamp, ease } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('scene'), capEl = $('cap'), capT = $('capT'), tail = $('tail'), rowEl = $('row'), countEl = $('count'), flakesEl = $('flakes'), veil = $('veil');
    const lerp = (a, b, k) => a + (b - a) * k;
    const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
    const sub = (k, a, b) => clamp((k - a) / (b - a), 0, 1);
    const DEG = 180 / Math.PI;
    const f1 = v => (Math.round(v * 10) / 10).toString(), f3 = v => (Math.round(v * 1000) / 1000).toString();

    // ---- The things on the slope. Each is drawn in a box about 100 across, standing on y = 0. ----
    const O = 'stroke="var(--ink)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
    const O3 = 'stroke="var(--ink)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
    const eyeDot = (x, y, r = 4.5) => `<g class="blink"><circle cx="${x}" cy="${y}" r="${r}" fill="var(--ink)"/><circle cx="${x + r * .35}" cy="${y - r * .35}" r="${r * .34}" fill="#fff"/></g>`;
    const ART = {
      mitten: v => { const c = ['#e5413a', '#2f7fe0', '#2fa65a'][v % 3];
        return `<path d="M-19,-54 C-33,-52 -42,-60 -40,-71 C-38,-80 -27,-81 -19,-72" fill="${c}" ${O}/>` +
          `<path d="M-24,-22 C-29,-46 -29,-74 -15,-88 C-3,-100 21,-98 27,-80 C31,-66 30,-40 26,-22 Z" fill="${c}" ${O}/>` +
          `<path d="M-5,-76 l7,-7 l7,7 l-7,7Z M-1,-52 l6,-6 l6,6 l-6,6Z" fill="#fff" opacity=".85"/>` +
          `<rect x="-30" y="-27" width="60" height="27" rx="9" fill="#fff" ${O}/>` +
          `<path d="M-18,-20 v13 M-6,-20 v13 M6,-20 v13 M18,-20 v13" stroke="#c4d2e2" stroke-width="3.5" stroke-linecap="round"/>`; },
      duck: v => { const c = ['#ffd23f', '#ff9ccb', '#7fe0c4'][v % 3], d = ['#f0b400', '#f27cb3', '#4cc7a6'][v % 3];
        return `<path d="M-42,-34 C-52,-46 -50,-58 -40,-54 C-36,-46 -34,-42 -30,-40" fill="${c}" ${O}/>` +
          `<path d="M-46,-30 C-48,-8 -28,0 2,0 C32,0 48,-10 46,-28 C44,-40 30,-42 16,-38 C2,-34 -34,-46 -46,-30Z" fill="${c}" ${O}/>` +
          `<circle cx="20" cy="-60" r="22" fill="${c}" ${O}/>` +
          `<path d="M38,-62 C54,-64 60,-55 53,-49 C46,-46 40,-49 35,-52" fill="#ff8c1a" ${O}/>` +
          eyeDot(25, -66) +
          `<path d="M-18,-22 C-6,-34 12,-30 16,-20 C6,-12 -10,-12 -18,-22Z" fill="${d}" ${O3}/>`; },
      cat: v => { const c = ['#f59a3c', '#9aa4b0', '#4a4a57'][v % 3], b = ['#ffe6c4', '#eef1f4', '#8a8a99'][v % 3], k = ['#c96a17', '#6e7884', '#2e2e38'][v % 3];
        return `<path d="M22,-10 C48,-10 52,-36 38,-48" fill="none" stroke="var(--ink)" stroke-width="14" stroke-linecap="round"/><path d="M22,-10 C48,-10 52,-36 38,-48" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"/>` +
          `<path d="M-28,0 C-35,-26 -27,-50 -14,-56 L14,-56 C27,-50 35,-26 28,0 Z" fill="${c}" ${O}/>` +
          `<ellipse cx="0" cy="-21" rx="13" ry="17" fill="${b}"/>` +
          `<ellipse cx="-12" cy="-3" rx="9" ry="6" fill="${b}" ${O3}/><ellipse cx="12" cy="-3" rx="9" ry="6" fill="${b}" ${O3}/>` +
          `<path d="M-29,-64 L-31,-99 L-7,-85 Z" fill="${c}" ${O}/><path d="M29,-64 L31,-99 L7,-85 Z" fill="${c}" ${O}/>` +
          `<path d="M-26,-72 L-27,-91 L-13,-83Z M26,-72 L27,-91 L13,-83Z" fill="#ffb3c1"/>` +
          `<ellipse cx="0" cy="-70" rx="31" ry="25" fill="${c}" ${O}/>` +
          `<path d="M0,-94 v8 M-9,-93 l2,7 M9,-93 l-2,7" stroke="${k}" stroke-width="3.5" stroke-linecap="round"/>` +
          `<g class="blink"><circle cx="-12" cy="-73" r="8.5" fill="#fff" ${O3}/><circle cx="12" cy="-73" r="8.5" fill="#fff" ${O3}/><circle cx="-11" cy="-72" r="4.4" fill="var(--ink)"/><circle cx="11" cy="-72" r="4.4" fill="var(--ink)"/></g>` +
          `<path d="M-4,-62 h8 l-4,4.5Z" fill="#ff7f99"/><ellipse cx="0" cy="-53" rx="3.6" ry="4.2" fill="#5a1a1e"/>` +
          `<path d="M-17,-60 l-16,-3 M-17,-56 l-16,3 M17,-60 l16,-3 M17,-56 l16,3" stroke="var(--ink)" stroke-width="2" opacity=".55" stroke-linecap="round"/>`; },
      sled: v => { const c = ['#e5533d', '#3d7be5'][v % 2], d = ['#b8392a', '#2a5bb8'][v % 2];
        return `<path d="M-48,-6 L34,-6 C50,-6 54,-18 46,-26" fill="none" stroke="var(--ink)" stroke-width="9" stroke-linecap="round"/><path d="M-48,-6 L34,-6 C50,-6 54,-18 46,-26" fill="none" stroke="#9aa9b8" stroke-width="4" stroke-linecap="round"/>` +
          `<path d="M-36,-6 V-18 M-8,-6 V-18 M20,-6 V-18" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/>` +
          `<rect x="-52" y="-32" width="86" height="15" rx="5" fill="${c}" ${O}/>` +
          `<path d="M-24,-31 v13 M4,-31 v13" stroke="${d}" stroke-width="3"/>` +
          `<path d="M34,-25 C50,-38 58,-24 50,-12" fill="none" stroke="#c9a46a" stroke-width="3.5" stroke-linecap="round"/>`; },
      mailbox: () => `<rect x="-6" y="-58" width="12" height="58" fill="#8a5a33" ${O}/>` +
          `<path d="M-31,-56 V-84 C-31,-101 31,-101 31,-84 V-56 Z" fill="#2f6fd6" ${O}/>` +
          `<path d="M-31,-62 H31" stroke="#1f4fa6" stroke-width="3"/><rect x="-9" y="-80" width="18" height="6" rx="3" fill="var(--ink)"/>` +
          `<rect x="31" y="-97" width="6" height="32" fill="#e53935" ${O3}/><rect x="31" y="-97" width="16" height="11" fill="#e53935" ${O3}/>`,
      goat: () => `<path d="M-28,-26 V0 M-16,-26 V0 M14,-26 V0 M26,-26 V0" stroke="var(--ink)" stroke-width="10" stroke-linecap="round"/>` +
          `<path d="M-28,-26 V-2 M-16,-26 V-2 M14,-26 V-2 M26,-26 V-2" stroke="#e7e1d4" stroke-width="5" stroke-linecap="round"/>` +
          `<path d="M-38,-46 l-9,-9" stroke="var(--ink)" stroke-width="8" stroke-linecap="round"/><path d="M-38,-46 l-8,-8" stroke="#f3efe6" stroke-width="3.5" stroke-linecap="round"/>` +
          `<ellipse cx="-3" cy="-40" rx="38" ry="18" fill="#f3efe6" ${O}/>` +
          `<path d="M36,-72 C30,-90 42,-100 52,-92" fill="none" stroke="var(--ink)" stroke-width="10" stroke-linecap="round"/><path d="M36,-72 C30,-90 42,-100 52,-92" fill="none" stroke="#b39c72" stroke-width="5" stroke-linecap="round"/>` +
          `<path d="M22,-48 C26,-62 32,-72 42,-72 C53,-72 56,-62 51,-55 C47,-49 37,-47 30,-44Z" fill="#f3efe6" ${O}/>` +
          `<path d="M34,-66 l-14,4 l12,5Z" fill="#e7e1d4" ${O3}/>` +
          eyeDot(44, -63, 3.8) +
          `<path d="M47,-52 L49,-36 L42,-48Z" fill="#d9cfbb" ${O3}/>` +
          `<path d="M-30,-40 q6,-8 14,-2 M-4,-48 q6,-6 12,0" stroke="#d9cfbb" stroke-width="3" fill="none" stroke-linecap="round"/>`,
      piano: () => `<rect x="-44" y="-20" width="9" height="20" fill="#2a2a35" ${O3}/><rect x="35" y="-20" width="9" height="20" fill="#2a2a35" ${O3}/>` +
          `<rect x="-48" y="-84" width="96" height="58" rx="6" fill="#363645" ${O}/>` +
          `<rect x="-50" y="-88" width="100" height="9" rx="3" fill="#24242f" ${O3}/>` +
          `<rect x="-20" y="-76" width="40" height="23" rx="2" fill="#f6f1e1" ${O3}/>` +
          `<path d="M-9,-58 v-12 h10 v10 M-9,-70 h10" stroke="var(--ink)" stroke-width="2.4" fill="none"/><circle cx="-11" cy="-58" r="3" fill="var(--ink)"/><circle cx="-1" cy="-60" r="3" fill="var(--ink)"/><path d="M9,-58 v-12" stroke="var(--ink)" stroke-width="2.4"/><circle cx="7" cy="-58" r="3" fill="var(--ink)"/>` +
          `<rect x="-50" y="-32" width="100" height="15" fill="#fff" ${O3}/>` +
          `<path d="M-38,-31 v13 M-26,-31 v13 M-14,-31 v13 M-2,-31 v13 M10,-31 v13 M22,-31 v13 M34,-31 v13" stroke="#9aa3ad" stroke-width="1.6"/>` +
          `<path d="M-32,-31 v8 M-20,-31 v8 M4,-31 v8 M16,-31 v8 M28,-31 v8" stroke="var(--ink)" stroke-width="5"/>`,
      cow: () => `<path d="M-30,-30 V0 M-18,-30 V0 M10,-30 V0 M22,-30 V0" stroke="var(--ink)" stroke-width="10" stroke-linecap="round"/>` +
          `<path d="M-30,-30 V-3 M-18,-30 V-3 M10,-30 V-3 M22,-30 V-3" stroke="#fff" stroke-width="5" stroke-linecap="round"/>` +
          `<path d="M-42,-54 C-52,-46 -52,-32 -47,-26" fill="none" stroke="var(--ink)" stroke-width="3.5" stroke-linecap="round"/><circle cx="-47" cy="-25" r="4" fill="var(--ink)"/>` +
          `<rect x="-44" y="-64" width="72" height="38" rx="17" fill="#fff" ${O}/>` +
          `<path d="M-30,-62 C-21,-58 -22,-46 -31,-43 C-39,-47 -39,-58 -30,-62Z M4,-63 C14,-59 15,-46 5,-40 C-6,-44 -7,-57 4,-63Z M-14,-38 c4,-3 9,-1 9,3 c-3,3 -7,3 -9,-3Z" fill="var(--ink)"/>` +
          `<ellipse cx="4" cy="-26" rx="8" ry="5" fill="#ffb3c1" ${O3}/>` +
          `<path d="M28,-76 l-5,-8 M46,-76 l5,-8" stroke="#e3d2a6" stroke-width="5" stroke-linecap="round"/>` +
          `<ellipse cx="22" cy="-70" rx="8" ry="4.5" fill="#fff" ${O3} transform="rotate(-25 22 -70)"/>` +
          `<rect x="24" y="-78" width="26" height="30" rx="11" fill="#fff" ${O}/>` +
          `<rect x="30" y="-58" width="24" height="17" rx="8" fill="#ffc4cf" ${O3}/><circle cx="38" cy="-50" r="2" fill="var(--ink)"/><circle cx="46" cy="-50" r="2" fill="var(--ink)"/>` +
          eyeDot(34, -67, 3.6) + eyeDot(44, -67, 3.6),
      car: v => { const c = ['#e53935', '#13a89e'][v % 2];
        return `<path d="M-48,-12 V-26 C-48,-31 -42,-33 -34,-33 L-22,-47 C-18,-51 12,-51 18,-47 L32,-33 C42,-33 48,-29 48,-21 V-12 Z" fill="${c}" ${O}/>` +
          `<path d="M-18,-35 L-12,-44 H-2 V-35Z M4,-35 V-44 H12 L20,-35Z" fill="#bfe6ff" ${O3}/>` +
          `<circle cx="-26" cy="-11" r="11" fill="var(--ink)"/><circle cx="-26" cy="-11" r="4.5" fill="#cfd8dc"/><circle cx="26" cy="-11" r="11" fill="var(--ink)"/><circle cx="26" cy="-11" r="4.5" fill="#cfd8dc"/>` +
          `<rect x="41" y="-28" width="7" height="5" rx="2" fill="#ffe082"/>`; },
      bus: () => { let w = ''; for (let i = 0; i < 5; i++) w += `<rect x="${-44 + i * 16}" y="-40" width="12" height="12" rx="2" fill="#bfe6ff" stroke="var(--ink)" stroke-width="2.5"/>`;
        return `<rect x="-50" y="-46" width="100" height="35" rx="7" fill="#ffc21a" ${O}/>` + w +
          `<rect x="37" y="-40" width="9" height="23" rx="2" fill="#bfe6ff" stroke="var(--ink)" stroke-width="2.5"/>` +
          `<path d="M-50,-23 H34" stroke="var(--ink)" stroke-width="2.6"/>` +
          `<circle cx="-30" cy="-10" r="10" fill="var(--ink)"/><circle cx="-30" cy="-10" r="4" fill="#cfd8dc"/><circle cx="28" cy="-10" r="10" fill="var(--ink)"/><circle cx="28" cy="-10" r="4" fill="#cfd8dc"/>` +
          `<rect x="44" y="-20" width="6" height="5" rx="2" fill="#ff8a65"/>`; },
      barn: () => `<path d="M-44,0 V-52 L-28,-72 L0,-86 L28,-72 L44,-52 V0Z" fill="#d94436" ${O}/>` +
          `<path d="M-45,-51 L-28,-72 L0,-86 L28,-72 L45,-51" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>` +
          `<rect x="-17" y="-38" width="34" height="38" fill="#b8322a" stroke="#fff" stroke-width="3.5"/><path d="M-17,-38 L17,0 M17,-38 L-17,0" stroke="#fff" stroke-width="3"/>` +
          `<rect x="-8" y="-66" width="16" height="14" fill="#7a2018" stroke="#fff" stroke-width="3"/>`,
      castle: () => `<path d="M-35,-78 V-99" stroke="var(--ink)" stroke-width="3"/><path d="M-35,-99 L-17,-94 L-35,-88Z" fill="#e53935" ${O3}/>` +
          `<path d="M-48,0 V-70 H-44 V-78 H-37 V-70 H-33 V-78 H-26 V-70 H-22 V0Z" fill="#c4cdd9" ${O}/>` +
          `<path d="M48,0 V-70 H44 V-78 H37 V-70 H33 V-78 H26 V-70 H22 V0Z" fill="#c4cdd9" ${O}/>` +
          `<path d="M-22,0 V-52 H-16 V-59 H-10 V-52 H-3 V-59 H3 V-52 H10 V-59 H16 V-52 H22 V0Z" fill="#b2bccb" ${O}/>` +
          `<path d="M-11,0 V-22 C-11,-34 11,-34 11,-22 V0Z" fill="#5a4636" ${O3}/>` +
          `<rect x="-38" y="-58" width="6" height="13" rx="3" fill="var(--ink)"/><rect x="32" y="-58" width="6" height="13" rx="3" fill="var(--ink)"/>` +
          `<path d="M-44,-30 h8 M-30,-20 h6 M32,-34 h8 M28,-14 h8" stroke="#98a3b3" stroke-width="2.5"/>`
    };
    // The carrot: the top of one in the ground, and a whole one for the nose.
    const STAR = (x, y, r) => `<path class="tw" d="M${x},${y - r} Q${x + r * .2},${y - r * .2} ${x + r},${y} Q${x + r * .2},${y + r * .2} ${x},${y + r} Q${x - r * .2},${y + r * .2} ${x - r},${y} Q${x - r * .2},${y - r * .2} ${x},${y - r}Z" fill="#ffd54a"/>`;
    const CARROT_G = `<ellipse cx="0" cy="1" rx="26" ry="6" fill="#7a5a3a" opacity=".75"/>` +
      `<path d="M-2,-40 C-14,-58 -20,-76 -10,-86 C-3,-74 -1,-60 -1,-44Z M2,-40 C6,-64 14,-82 25,-84 C25,-70 14,-54 3,-42Z M0,-42 C-4,-62 -1,-92 6,-98 C11,-82 7,-60 2,-42Z" fill="#4caf50" ${O3}/>` +
      `<path d="M-17,0 C-17,-20 -12,-41 0,-43 C12,-41 17,-20 17,0Z" fill="#ff8a1f" ${O}/>` +
      `<path d="M-9,-12 h7 M3,-26 h7 M-7,-34 h5" stroke="#d96a0c" stroke-width="3" stroke-linecap="round"/>`;
    const CARROT_F = `<g class="tuft"><path d="M-6,-96 l-7,-11 M0,-97 l0,-13 M6,-96 l7,-11" stroke="#4caf50" stroke-width="6" stroke-linecap="round"/></g>` +
      `<path d="M0,0 C-6,-30 -14,-70 -17,-92 C-10,-101 10,-101 17,-92 C14,-70 6,-30 0,0Z" fill="#ff8a1f" ${O}/>` +
      `<path d="M-8,-72 h8 M3,-54 h7 M-5,-36 h5 M1,-20 h4" stroke="#d96a0c" stroke-width="3" stroke-linecap="round"/>`;
    const CARROT_SPK = STAR(-40, -60, 9) + STAR(38, -76, 11) + STAR(30, -18, 7) + STAR(-30, -104, 7);

    // Sizes: w and h of the drawing, and how big it is next to the ball when the ball reaches it.
    const KIND = {
      mitten: { w: 72, h: 100, ratio: .85 }, duck: { w: 106, h: 86, ratio: .9 }, cat: { w: 82, h: 100, ratio: 1.0 },
      sled: { w: 106, h: 40, ratio: 1.1 }, mailbox: { w: 80, h: 100, ratio: 1.0 }, goat: { w: 104, h: 100, ratio: 1.05 },
      piano: { w: 100, h: 88, ratio: 1.1 }, cow: { w: 104, h: 84, ratio: 1.2 }, car: { w: 100, h: 52, ratio: 1.25 },
      bus: { w: 100, h: 46, ratio: 1.45 }, barn: { w: 94, h: 88, ratio: 1.3 }, castle: { w: 100, h: 100, ratio: 1.4 },
      carrot: { w: 52, h: 100, ratio: .8 }
    };
    for (const k in KIND) KIND[k].m = Math.max(KIND[k].w, KIND[k].h);
    // Which things show up for a short goal (the first few), and the order the ball meets them in (small to big).
    const PRIORITY = ['mitten', 'cat', 'bus', 'duck', 'castle', 'goat', 'piano', 'sled', 'cow', 'mailbox', 'car', 'barn'];
    const ORDER = ['mitten', 'duck', 'cat', 'sled', 'mailbox', 'goat', 'piano', 'cow', 'car', 'bus', 'barn', 'castle'];
    function pickKinds(n) {
      if (n <= ORDER.length) { const on = new Set(PRIORITY.slice(0, n)); return ORDER.filter(k => on.has(k)); }
      const out = [];
      for (let j = 0; j < n; j++) out.push(ORDER[Math.floor(j * ORDER.length / n)]);
      return out;
    }
    // Where each thing goes on the snowman.
    function roles(kinds) {
      const n = kinds.length, out = new Array(n).fill(null), used = new Set();
      const iM = kinds.indexOf('mitten'); if (iM >= 0) { out[iM] = { role: 'mitten' }; used.add(iM); }
      const iC = kinds.indexOf('cat'); if (iC >= 0) { out[iC] = { role: 'hat' }; used.add(iC); }
      for (let j = n - 1; j >= 0; j--) if (!used.has(j)) { out[j] = { role: 'trophy' }; used.add(j); break; }
      let b = 0, p = 0;
      for (let j = n - 1; j >= 0; j--) {
        if (used.has(j)) continue;
        out[j] = b < 3 ? { role: 'button', i: b++ } : p < 6 ? { role: 'pile', i: p++ } : { role: 'gone', i: j };
      }
      return out;
    }
    const ROLE_ORDER = { hat: 0, mitten: 1, trophy: 2, button: 3, pile: 4, gone: 5 };

    let G = null, P = null, seed = 7, anim = null, lastF = null, manDone = false, shownCap = '';
    const E = {};

    // ---- The window: a band for the words at the top and a row for the count at the bottom. ----
    function geometry(w, hh) {
      const capH = Math.round(clamp(hh * .15, 24, 120)), rowH = Math.round(clamp(hh * .12, 30, 84));
      const top = capH, bottom = hh - rowH, sceneH = bottom - top;
      return { W: w, H: hh, capH, rowH, top, bottom, sceneH, B: Math.min(sceneH, w * .62) };
    }

    // ---- The plan: where the ball stops, where each thing waits, and the shape of the mountain. ----
    function plan() {
      const N = S.goal, n = N - 1, kinds = pickKinds(n);
      const Z = Math.min(40, Math.pow(2.3, n));
      const R = [], CAM = [], X = [0], IX = [], Q = [], VAR = [], seen = {};
      kinds.forEach((k, j) => { VAR[j] = seen[k] = (seen[k] ?? -1) + 1; });
      for (let k = 0; k <= n; k++) R[k] = Math.pow(Z, k / n);
      const small = G.B < 190 ? .03 : 0;
      for (let k = 0; k <= n; k++) {
        const u = k / n, rho = G.B * (.17 + small + .09 * u);
        CAM[k] = { rho, bx: Math.max(G.W * .3, rho * 1.75), by: G.top + Math.max(rho * 1.75, G.sceneH * (.36 + .1 * u)), sc: rho / R[k] };
      }
      const tanU = u => .52 - .40 * clamp(u, 0, 1);
      for (let k = 0; k < n; k++) {
        const c = CAM[k], kd = KIND[kinds[k]];
        const half = .5 * kd.ratio * c.rho * kd.w / kd.m;
        const room = G.W - 8 - c.bx - half - c.rho * .35;
        const vroom = (G.bottom - 8 - c.by - c.rho * .95) / Math.max(.05, tanU((k + .5) / n));
        const ahead = Math.max(1.9 * c.rho, Math.min(room, vroom, 5.2 * c.rho));
        IX[k] = X[k] + ahead / c.sc;
        Q[k] = kd.ratio * R[k] / kd.m;
        X[k + 1] = IX[k] + .12 * R[k + 1];
      }
      const cn = CAM[n];
      const aheadF = Math.max(1.9 * cn.rho, Math.min(G.W - 8 - cn.bx - .35 * cn.rho, 3.6 * cn.rho));
      const XF = X[n] + aheadF / cn.sc;
      const uAt = x => {
        if (x <= X[0]) return 0;
        if (x >= X[n]) return 1 + (x - X[n]) / Math.max(1e-6, XF - X[n]) * .25;
        let k = 0; while (k < n - 1 && X[k + 1] <= x) k++;
        return (k + (x - X[k]) / (X[k + 1] - X[k])) / n;
      };
      const xFlat = XF - .7 * R[n];
      const tanAt = x => {
        if (x < .4) return lerp(-.8, tanU(0), smooth((x + 4.4) / 4.8));
        if (x <= X[n]) return tanU(uAt(x));
        if (x < xFlat) return tanU(1) * (1 - smooth((x - X[n]) / Math.max(1e-6, xFlat - X[n])));
        return 0;
      };
      const rAt = x => {
        if (x <= X[0]) return R[0];
        if (x >= X[n]) return R[n];
        let k = 0; while (k < n - 1 && X[k + 1] <= x) k++;
        return Math.exp(lerp(Math.log(R[k]), Math.log(R[k + 1]), (x - X[k]) / (X[k + 1] - X[k])));
      };
      // The ground's height, added up from its slope.
      const TX = [], TY = [], x0 = -14, x1 = XF + 16 * R[n] + 30;
      let x = x0, y = 0;
      TX.push(x); TY.push(y);
      while (x < x1) { const dx = Math.max(.03, rAt(x) / 10), m = tanAt(x + dx / 2); x += dx; y += m * dx; TX.push(x); TY.push(y); }
      let y0 = 0; { let lo = 0, hi = TX.length - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (TX[mid] <= 0) lo = mid; else hi = mid; } y0 = TY[lo] + (TY[hi] - TY[lo]) * (0 - TX[lo]) / (TX[hi] - TX[lo]); }
      for (let i = 0; i < TY.length; i++) TY[i] -= y0;
      let iTop = 0; for (let i = 1; i < TY.length && TX[i] < 1; i++) if (TY[i] < TY[iTop]) iTop = i;
      P = { N, n, kinds, Z, R, CAM, X, IX, Q, VAR, XF, TX, TY, uAt, tanAt, rAt, summit: TX[iTop], ROLE: roles(kinds) };
      P.gyF = gy(XF);
      // Where each thing sticks on the ball: on its upper side, facing out, when it lands.
      P.PHI = [0];
      for (let k = 0; k < n; k++) P.PHI[k + 1] = P.PHI[k] + (X[k + 1] - X[k]) / ((R[k] + R[k + 1]) / 2);
      P.PHIF = P.PHI[n] + (XF - X[n]) / R[n];
      const SPOTS = [-58, -118, -34, -146, -88, -70, -128, -46, -102];
      P.ALPHA = kinds.map((k, j) => SPOTS[j % SPOTS.length] / DEG - P.PHI[j + 1]);
      { const xs = xAtU(.6), rs = rAt(xs); P.ySL = gy(xs); P.slAmp = .36 * rs; P.slPer = 1.3 * rs; }
      // The tap that sticks: when the front of the ball reaches the thing.
      P.TC = [];
      for (let k = 0; k < n; k++) {
        const kd = KIND[kinds[k]], back = IX[k] - .42 * kd.w * Q[k];
        let tc = .68;
        for (let s = 0; s <= 100; s++) {
          const tt = s / 100, bxw = lerp(X[k], X[k + 1], ease.inOut(tt));
          const [cx] = center(bxw, R[k]);
          if (cx + R[k] * .92 >= back) { tc = tt; break; }
        }
        P.TC[k] = clamp(tc, .3, .68);
      }
      { let tc = .22; for (let s = 0; s <= 100; s++) { const tt = s / 100, bxw = lerp(X[n], XF, ease.inOut(sub(tt, 0, .28))); if (center(bxw, R[n])[0] + R[n] * .9 >= XF - .2 * R[n]) { tc = tt; break; } } P.TCF = clamp(tc, .1, .28); }
      finCam();
      function xAtU(u) { const kk = clamp(u * n, 0, n); const k = Math.min(n - 1, Math.floor(kk)); return lerp(X[k], X[k + 1] ?? X[k], kk - k); }
    }
    // The snowman, sized to fit between its words and the window's buttons. Long words get a taller bubble.
    const mctx = document.createElement('canvas').getContext('2d');
    const SIDE = 12;
    function bubbleNeed() {
      const maxW = Math.min(G.W - 2 * SIDE, Math.max(G.capH * 5, G.W * .62));
      const fam = getComputedStyle(document.body).fontFamily, ws = C.reward().split(/\s+/);
      const hAt = f => {
        mctx.font = `850 ${f}px ${fam}`;
        const inner = maxW - 1.2 * f - 8, sp = mctx.measureText(' ').width;
        let lines = 1, cur = 0;
        for (const w of ws) { const ww = mctx.measureText(w).width; if (cur && cur + sp + ww > inner) { lines++; cur = ww; } else cur += (cur ? sp : 0) + ww; }
        return lines * f * 1.08 + .2 * f + 8;
      };
      const need = hAt(clamp(Math.min(G.W, G.H) * .036, 11.5, 24));
      return need <= G.capH * .84 ? G.capH : Math.min(G.H * .45, Math.ceil(need / .84) + 2);
    }
    function finCam() {
      const btn = parseFloat(getComputedStyle(win).getPropertyValue('--btn')) || 40;
      const btnTop = G.H - Math.max(4, (G.rowH - btn) / 2) - btn;
      const ground = Math.min(G.bottom - 1, btnTop - 5);
      P.capFH = bubbleNeed();
      const top = G.top + (P.capFH - G.capH);
      P.unit = Math.min((ground - top - 4) / 4.0, (G.W - 10) / 4.8);
      P.groundF = ground;
      P.camF = { sc: P.unit / P.R[P.n], wx: P.XF, wy: P.gyF, sx: G.W / 2, sy: ground };
    }
    function gy(x) {
      const TX = P.TX, TY = P.TY, L = TX.length - 1;
      if (x <= TX[0]) return TY[0] - (x - TX[0]) * .8;
      if (x >= TX[L]) return TY[L];
      let lo = 0, hi = L;
      while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (TX[mid] <= x) lo = mid; else hi = mid; }
      return TY[lo] + (TY[hi] - TY[lo]) * (x - TX[lo]) / (TX[hi] - TX[lo]);
    }
    function center(xc, r) { const tn = P.tanAt(xc), L = Math.hypot(1, tn); return [xc + tn * r / L, gy(xc) - r / L]; }
    // The snowline is a height on the mountain: snow above it, a green valley below.
    function snowLine(x) {
      const u = x / P.slPer, tri = 2 * Math.abs(u - Math.floor(u + .5));
      return P.ySL + P.slAmp * (tri - .5);
    }
    const zoneAt = x => { const d = gy(x) - P.ySL, m = .6 * P.rAt(x); return d < -m ? 0 : d < m ? 1 : 2; };

    // ---- Drawing the world ----
    function farLayer(w, hh, sd, base, amp, n) {
      const r = C.rng(sd), pts = [];
      for (let i = 0; i <= n; i++) pts.push([-.25 * w + i * 2.0 * w / n, base - (i % 2 ? amp * (.62 + r() * .38) : amp * (.08 + r() * .22))]);
      let d = `M${f1(-.3 * w)},${f1(hh * 1.6)} L${f1(pts[0][0])},${f1(pts[0][1])}`;
      pts.forEach(p => d += ` L${f1(p[0])},${f1(p[1])}`);
      d += ` L${f1(1.8 * w)},${f1(hh * 1.6)}Z`;
      let caps = '';
      for (let i = 1; i < n; i += 2) {
        const p = pts[i], a = pts[i - 1], b = pts[i + 1], k = .3;
        const L = [lerp(p[0], a[0], k), lerp(p[1], a[1], k)], Rr = [lerp(p[0], b[0], k), lerp(p[1], b[1], k)];
        const m1 = [lerp(L[0], Rr[0], .33), lerp(L[1], Rr[1], .33) - (Rr[1] - p[1]) * .3], m2 = [lerp(L[0], Rr[0], .66), lerp(L[1], Rr[1], .66) + (L[1] - p[1]) * .25];
        caps += `M${f1(p[0])},${f1(p[1])} L${f1(L[0])},${f1(L[1])} L${f1(m1[0])},${f1(m1[1])} L${f1(m2[0])},${f1(m2[1])} L${f1(Rr[0])},${f1(Rr[1])}Z `;
      }
      return { d, caps };
    }
    function cloud(x, y, s) { return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${f3(s)})" fill="var(--cloud)"><ellipse cx="0" cy="0" rx="60" ry="22"/><circle cx="-22" cy="-12" r="22"/><circle cx="12" cy="-20" r="28"/><circle cx="38" cy="-6" r="18"/></g>`; }
    const DEFS_SYM = `
      <symbol id="sPineS" overflow="visible"><rect x="-6" y="-16" width="12" height="16" fill="var(--trunk)"/>
        <path d="M0,-100 L-25,-60 L-14,-62 L-37,-30 L-22,-32 L-46,-12 L46,-12 L22,-32 L37,-30 L14,-62 L25,-60Z" fill="var(--pine)"/>
        <path d="M0,-100 L-14,-77 L-6,-79 L0,-73 L7,-80 L14,-77Z M-37,-30 L-28,-34 L-22,-31 L-14,-35 L-22,-32Z M37,-30 L28,-34 L22,-31 L14,-35 L22,-32Z M-46,-12 L-36,-17 L-28,-13 L-18,-17 L-8,-13 L2,-17 L12,-13 L22,-17 L32,-13 L40,-16 L46,-12Z" fill="var(--pine-snow)"/></symbol>
      <symbol id="sPineG" overflow="visible"><rect x="-6" y="-16" width="12" height="16" fill="var(--trunk)"/>
        <path d="M0,-100 L-25,-60 L-14,-62 L-37,-30 L-22,-32 L-46,-12 L46,-12 L22,-32 L37,-30 L14,-62 L25,-60Z" fill="var(--pine-g)"/>
        <path d="M0,-100 L-25,-60 L-14,-62 L-37,-30 L-22,-32 L-46,-12 L0,-12Z" fill="var(--pine-2)" opacity=".45"/></symbol>
      <symbol id="sRockS" overflow="visible"><path d="M-48,0 C-50,-22 -32,-48 -4,-50 C26,-52 50,-28 48,0Z" fill="var(--rock)"/><path d="M-36,-34 C-20,-54 18,-56 38,-32 C22,-38 -10,-40 -36,-34Z" fill="var(--pine-snow)"/><path d="M8,-6 C20,-20 34,-18 44,-8" stroke="var(--rock-2)" stroke-width="5" fill="none"/></symbol>
      <symbol id="sRockG" overflow="visible"><path d="M-48,0 C-50,-22 -32,-48 -4,-50 C26,-52 50,-28 48,0Z" fill="var(--rock)"/><path d="M-40,-8 C-30,-30 -6,-40 16,-38" stroke="var(--rock-2)" stroke-width="5" fill="none"/></symbol>
      <symbol id="sBush" overflow="visible"><circle cx="-26" cy="-22" r="24" fill="var(--bush)"/><circle cx="24" cy="-24" r="26" fill="var(--bush)"/><circle cx="0" cy="-40" r="30" fill="var(--bush)"/><rect x="-48" y="-20" width="96" height="20" rx="10" fill="var(--bush)"/></symbol>
      <symbol id="sFlowerA" overflow="visible"><path d="M0,0 V-60" stroke="var(--pine-g)" stroke-width="8"/><g fill="var(--fl-1)"><circle cx="0" cy="-86" r="16"/><circle cx="-22" cy="-70" r="16"/><circle cx="22" cy="-70" r="16"/><circle cx="-14" cy="-48" r="16"/><circle cx="14" cy="-48" r="16"/></g><circle cx="0" cy="-66" r="13" fill="var(--fl-2)"/></symbol>
      <symbol id="sFlowerB" overflow="visible"><path d="M0,0 V-60" stroke="var(--pine-g)" stroke-width="8"/><g fill="var(--fl-3)"><circle cx="0" cy="-86" r="16"/><circle cx="-22" cy="-70" r="16"/><circle cx="22" cy="-70" r="16"/><circle cx="-14" cy="-48" r="16"/><circle cx="14" cy="-48" r="16"/></g><circle cx="0" cy="-66" r="13" fill="var(--fl-2)"/></symbol>
      <symbol id="sHouse" overflow="visible"><rect x="-40" y="-52" width="80" height="52" fill="var(--house)"/><path d="M-50,-50 L0,-96 L50,-50Z" fill="var(--roof)"/><rect x="-28" y="-40" width="18" height="16" fill="var(--win-l)"/><rect x="10" y="-40" width="18" height="16" fill="var(--win-l)"/><rect x="-8" y="-26" width="16" height="26" fill="var(--roof)" opacity=".8"/><rect x="20" y="-92" width="10" height="22" fill="var(--house)"/></symbol>`;
    function buildScenery() {
      const R = C.rng(seed), n = P.n, rN = P.R[n];
      let out = '';
      const put = (id, x, s, extra = '') => { out += `<use href="#${id}" transform="translate(${f3(x)} ${f3(gy(x) + s * .02)}) scale(${(s / 100).toPrecision(4)})"${extra}/>`; };
      const xEnd = P.XF + 15 * rN + 20;
      let x = -12;
      while (x < xEnd) {
        const r = P.rAt(x), b = 3.6 * Math.pow(r, .38), v = R();
        const nearStart = x > -1.2 && x < 3.2;
        const nearMan = Math.abs(x - P.XF) < 2.7 * rN, village = x > P.XF + 2.7 * rN;
        const zone = zoneAt(x);
        let step = b * (.6 + R() * 1.2);
        if (nearMan) { if (v < .6) put(v < .3 ? 'sFlowerA' : 'sFlowerB', x, b * (.14 + R() * .06)); step = b * .45; }
        else if (village) {
          if (v < .42) put('sHouse', x, b * (1.4 + R() * .6));
          else if (v < .72) put('sPineG', x, b * (1.2 + R() * .8));
          else if (v < .86) put('sBush', x, b * .4);
          else put('sFlowerA', x, b * .16);
        } else if (zone === 0) {
          if (nearStart) { if (v < .5) put('sRockS', x, .5 + R() * .4); step = 1.1 + R(); }
          else if (v < .55) put('sPineS', x, b * (.9 + R() * .7));
          else if (v < .8) put('sRockS', x, b * (.22 + R() * .18));
        } else if (zone === 1) {
          if (v < .45) put(R() < .5 ? 'sPineS' : 'sPineG', x, b * (.9 + R() * .7));
          else if (v < .65) put('sRockS', x, b * (.22 + R() * .15));
          else if (v < .85) put('sBush', x, b * .35);
        } else {
          if (v < .34) put('sPineG', x, b * (.9 + R() * .7));
          else if (v < .52) put('sBush', x, b * (.3 + R() * .15));
          else if (v < .82) { put(v < .67 ? 'sFlowerA' : 'sFlowerB', x, b * (.14 + R() * .06)); step = b * .4; }
          else put('sRockG', x, b * (.2 + R() * .15));
        }
        x += step;
      }
      // The flag at the top.
      const fx = P.summit, fy = gy(fx);
      out += `<g transform="translate(${f3(fx)} ${f3(fy)})"><path d="M0,0 V-2.5" stroke="#6b7280" stroke-width=".08" stroke-linecap="round"/><path d="M0,-2.5 L-1.15,-2.18 L0,-1.86Z" fill="#e5413a"/><circle cx="0" cy="-2.52" r=".08" fill="#6b7280"/></g>`;
      return out;
    }
    function buildSky() {
      const W = G.W, H = G.H, r = C.rng(seed + 11);
      const f1L = farLayer(W, H, seed + 3, H * .5, H * .32, 9), f2L = farLayer(W, H, seed + 5, H * .62, H * .3, 7);
      let stars = '';
      for (let i = 0; i < 40; i++) stars += `<circle cx="${f1(r() * W)}" cy="${f1(r() * H * .55)}" r="${f1(.6 + r() * 1.3)}" fill="#fff" opacity="${(.4 + r() * .6).toFixed(2)}"/>`;
      const sr = Math.max(10, Math.min(W, H) * .07), sx = W * .84, sy = Math.max(G.top + sr * 1.2, H * .2);
      return `<rect width="${W}" height="${H}" fill="url(#skyG)"/>
        <g class="moonG">${stars}<circle cx="${f1(sx)}" cy="${f1(sy)}" r="${f1(sr * 1.9)}" fill="#fff" opacity=".06"/><circle cx="${f1(sx)}" cy="${f1(sy)}" r="${f1(sr)}" fill="#f4f1d0"/><circle cx="${f1(sx + sr * .42)}" cy="${f1(sy - sr * .2)}" r="${f1(sr * .86)}" fill="var(--sky-1)" opacity=".92"/></g>
        <g class="sunG"><circle cx="${f1(sx)}" cy="${f1(sy)}" r="${f1(sr * 1.9)}" fill="url(#sunGlowG)"/><circle cx="${f1(sx)}" cy="${f1(sy)}" r="${f1(sr)}" fill="var(--sun)"/></g>
        <g id="clouds">${cloud(W * .18, H * .18, Math.min(W, H) / 520)}${cloud(W * .62, H * .1, Math.min(W, H) / 700)}${cloud(W * 1.05, H * .26, Math.min(W, H) / 600)}</g>
        <g id="far1"><path d="${f1L.d}" fill="var(--far-1)"/><path d="${f1L.caps}" fill="var(--far-snow)" opacity=".9"/></g>
        <g id="far2"><path d="${f2L.d}" fill="var(--far-2)"/><path d="${f2L.caps}" fill="var(--far-snow)"/></g>`;
    }
    function itemSvg(j) {
      const kind = P.kinds[j];
      return `<g class="it" data-k="${kind}"><g class="hop">${ART[kind](P.VAR[j] + C.round())}</g></g>`;
    }
    function stick(sx) { return `<path d="M0,0 L${.88 * sx},-.7 M${.5 * sx},-.4 L${.6 * sx},-.64 M${.68 * sx},-.54 L${.92 * sx},-.5" stroke="var(--stick)" stroke-width=".075" stroke-linecap="round" fill="none"/>`; }
    function lumps(n, sd) {
      const r = C.rng(sd); let out = '';
      for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, d = .25 + r() * .62, s = .05 + r() * .07; out += `<ellipse cx="${f3(Math.cos(a) * d)}" cy="${f3(Math.sin(a) * d)}" rx="${f3(s * 1.4)}" ry="${f3(s)}" transform="rotate(${(a * DEG).toFixed(0)} ${f3(Math.cos(a) * d)} ${f3(Math.sin(a) * d)})" fill="var(--lump)" opacity=".7"/>`; }
      out += `<path d="M-.7,-.4 Q-.2,-.75 .45,-.62 M.2,.72 Q.6,.4 .78,-.1" stroke="var(--lump)" stroke-width=".05" fill="none" stroke-linecap="round" opacity=".8"/>`;
      return out;
    }
    function build() {
      const W = G.W, H = G.H, n = P.n;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      let items = '';
      for (let j = 0; j < n; j++) items += itemSvg(j);
      const mitRole = { x: .88, y: -.7, rot: 28, q: .5 / KIND.mitten.m };
      const smile = [-.2, -.1, 0, .1, .2].map(x => `<circle cx="${f3(x - .04)}" cy="${f3(-2.28 + .08 * (1 - (x / .24) ** 2))}" r=".034" fill="var(--coal)"/>`).join('');
      const coal = [0, 1, 2].map(i => `<circle class="coal" data-i="${i}" cx="0" cy="${f3(-1.6 + i * .46)}" r=".075" fill="var(--coal)"/>`).join('');
      svg.innerHTML = `<defs>
          <linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--sky-1)"/><stop offset="1" style="stop-color:var(--sky-2)"/></linearGradient>
          <linearGradient id="snowGr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--snow-1)"/><stop offset="1" style="stop-color:var(--snow-2)"/></linearGradient>
          <linearGradient id="grassGr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--grass-1)"/><stop offset="1" style="stop-color:var(--grass-2)"/></linearGradient>
          <radialGradient id="sunGlowG"><stop offset=".45" style="stop-color:var(--sun-glow)" stop-opacity=".85"/><stop offset="1" style="stop-color:var(--sun-glow)" stop-opacity="0"/></radialGradient>
          <radialGradient id="ballGr"cx=".36" cy=".3" r=".78"><stop offset="0" style="stop-color:var(--ball-1)"/><stop offset=".6" style="stop-color:var(--ball-2)"/><stop offset="1" style="stop-color:var(--ball-3)"/></radialGradient>
          ${DEFS_SYM}
        </defs>
        <g id="sky">${buildSky()}</g>
        <path id="gGrass" fill="url(#grassGr)" stroke="var(--grass-rim)" stroke-width="2" stroke-linejoin="round"/>
        <path id="gSnow" fill="url(#snowGr)" stroke="var(--rim)" stroke-width="2" stroke-linejoin="round"/>
        <path id="trail" fill="var(--trail)"/>
        <g id="camB">${buildScenery()}</g>
        <g id="hopAll"><g id="camF">
          <ellipse id="shadow" cx="0" cy="0" rx=".78" ry=".1" fill="#163050" opacity=".13"/>
          <g id="man"><ellipse id="manSh" cx="0" cy="0" rx="1.2" ry=".13" fill="#163050" opacity="0"/>
            <g id="armL" transform="translate(-.72 -1.42)"><g class="armIn">${stick(-1)}</g></g>
            <g id="armR" transform="translate(.72 -1.42)"><g class="wave"><g class="armIn">${stick(1)}</g>
              <g id="mitC" style="display:none" transform="translate(${mitRole.x} ${mitRole.y}) rotate(${mitRole.rot}) scale(${f3(mitRole.q)})">${ART.mitten(C.round())}</g></g></g></g>
          <g id="ballT"><circle r="1" fill="url(#ballGr)" stroke="var(--ball-edge)" stroke-width=".035"/><g id="tex">${lumps(11, 5)}</g></g>
          <g id="man2"><g id="head" style="display:none"><circle r=".6" fill="url(#ballGr)" stroke="var(--ball-edge)" stroke-width=".022"/><g transform="scale(.6)">${lumps(6, 9)}</g></g>${coal}<g id="smile" opacity="0">${smile}</g></g>
          <g id="items">${items}<g id="carrot" class="it"><g class="hop"><g class="cg">${CARROT_G}<g class="spk">${CARROT_SPK}</g></g><g class="cf" style="display:none">${CARROT_F}</g></g></g></g>
          <g id="face">
            <g class="eO"><g class="blink"><ellipse cx="-.2" cy="-.1" rx=".085" ry=".115" fill="var(--coal)"/><ellipse cx=".2" cy="-.1" rx=".085" ry=".115" fill="var(--coal)"/><circle cx="-.17" cy="-.14" r=".032" fill="#fff"/><circle cx=".23" cy="-.14" r=".032" fill="#fff"/></g></g>
            <g class="eH"><path d="M-.29,-.07 Q-.2,-.2 -.11,-.07 M.11,-.07 Q.2,-.2 .29,-.07" stroke="var(--coal)" stroke-width=".05" fill="none" stroke-linecap="round"/></g>
            <ellipse cx="-.37" cy=".08" rx=".1" ry=".06" fill="#ff8fa6" opacity=".55"/><ellipse cx=".37" cy=".08" rx=".1" ry=".06" fill="#ff8fa6" opacity=".55"/>
            <path class="mS" d="M-.15,.14 Q0,.28 .15,.14" stroke="var(--coal)" stroke-width=".05" fill="none" stroke-linecap="round"/>
            <ellipse class="mO" cx="0" cy=".19" rx=".07" ry=".09" fill="var(--coal)"/>
          </g>
          <g id="man3"><g id="sparks" style="display:none">${STAR(-1.5, -3.1, .14)}${STAR(1.45, -3.3, .17)}${STAR(-2.05, -1.2, .11)}${STAR(2.1, -1.0, .13)}${STAR(.95, -3.85, .1)}</g></g>
        </g></g>
        <g id="fx"></g>`;
      ['smile', 'gGrass', 'gSnow', 'trail', 'camB', 'camF', 'hopAll', 'shadow', 'man', 'manSh', 'man2', 'man3', 'ballT', 'tex', 'head', 'mitC', 'carrot', 'face', 'sparks', 'fx', 'far1', 'far2', 'clouds'].forEach(id => E[id] = svg.querySelector('#' + id));
      E.items = [...svg.querySelectorAll('#items > .it:not(#carrot)')];
      E.arms = [...svg.querySelectorAll('.armIn')];
      E.coal = [...svg.querySelectorAll('.coal')];
      E.cg = E.carrot.querySelector('.cg'); E.cf = E.carrot.querySelector('.cf'); E.tuft = E.carrot.querySelector('.tuft'); E.spk = E.carrot.querySelector('.spk');
      E.fEO = E.face.querySelector('.eO'); E.fEH = E.face.querySelector('.eH'); E.fMS = E.face.querySelector('.mS'); E.fMO = E.face.querySelector('.mO');
      svg.querySelectorAll('.tw').forEach((el, i) => el.style.animationDelay = (i * .23 % 1.8).toFixed(2) + 's');
      const manTf = `translate(${f3(P.XF)} ${f3(P.gyF)}) scale(${P.R[n].toPrecision(5)})`;
      E.man.setAttribute('transform', manTf); E.man2.setAttribute('transform', manTf); E.man3.setAttribute('transform', manTf);
    }

    // ---- Frames: everything about one moment, then paint() draws it. ----
    const lerpCam = (a, b, k) => ({ sc: Math.exp(lerp(Math.log(a.sc), Math.log(b.sc), k)), wx: lerp(a.wx, b.wx, k), wy: lerp(a.wy, b.wy, k), sx: lerp(a.sx, b.sx, k), sy: lerp(a.sy, b.sy, k) });
    function camPose(k) { const c = P.CAM[k], [wx, wy] = center(P.X[k], P.R[k]); return { sc: c.sc, wx, wy, sx: c.bx, sy: c.by }; }
    function rest(k) { return { cam: camPose(k), bx: P.X[k], r: P.R[k], phi: P.PHI[k], picked: k, fly: null, next: k, face: k === P.n ? 'wow' : 'happy', fin: null }; }
    function stepFrame(k, tt) {
      const x0 = P.X[k], x1 = P.X[k + 1], tc = P.TC[k];
      const bxw = lerp(x0, x1, ease.inOut(tt));
      const r = lerp(P.R[k], P.R[k + 1], ease.out(sub(tt, tc, tc + .3)));
      const phi = P.PHI[k] + (bxw - x0) / ((P.R[k] + P.R[k + 1]) / 2);
      const cam = lerpCam(camPose(k), camPose(k + 1), smooth(sub(tt, .1, 1)));
      return { cam, bx: bxw, r, phi, picked: k, fly: tt >= tc ? { j: k, t: sub(tt, tc, tc + .26) } : null, next: tt < tc ? k : -1,
        face: tt < tc - .22 ? 'happy' : tt < tc ? 'oh' : tt < tc + .42 ? 'yay' : 'happy', fin: null };
    }
    function finFrame(tt) {
      const n = P.n, x0 = P.X[n];
      const bxw = lerp(x0, P.XF, ease.inOut(sub(tt, 0, .28)));
      const cam = lerpCam(camPose(n), P.camF, smooth(sub(tt, .04, .45)));
      return { cam, bx: bxw, r: P.R[n], phi: P.PHI[n] + (bxw - x0) / P.R[n], picked: n, fly: null, next: -1,
        face: tt < .2 ? 'wow' : tt < .34 ? 'oh' : tt < .62 ? 'yay' : 'happy', fin: tt };
    }
    function slotTf(j, cx, cy, r, phi) {
      const kd = KIND[P.kinds[j]], q = P.Q[j], a = P.ALPHA[j] + phi, d = r - .24 * kd.h * q;
      return { x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, rot: a * DEG + 90, q };
    }
    function groundTf(j) { const x = P.IX[j]; return { x, y: gy(x), rot: Math.atan(P.tanAt(x)) * DEG * .8, q: P.Q[j] }; }
    function roleTf(j) {
      const ro = P.ROLE[j], kd = KIND[P.kinds[j]], rb = P.R[P.n];
      let x = 0, y = 0, rot = 0, size = .4;
      if (ro.role === 'mitten') { x = 1.6; y = -2.12; rot = 28; size = .5; }
      else if (ro.role === 'hat') { y = -3.05; size = .64; }
      else if (ro.role === 'trophy') { x = -1.66; y = -2.15; rot = -10; size = .8; }
      else if (ro.role === 'button') { size = .36; y = -1.62 + ro.i * .47 + .5 * kd.h / kd.m * size; }
      else if (ro.role === 'pile') { const sd = ro.i % 2 ? -1 : 1, m = Math.floor(ro.i / 2); x = sd * (1.25 + .4 * m); size = .42; rot = sd * 5; }
      else { const sd = j % 2 ? -1 : 1; x = sd * (3 + (j % 3) * .5); y = -4.6 - (j % 4) * .3; rot = sd * 160; }
      return { x: P.XF + x * rb, y: P.gyF + y * rb, rot, q: size * rb / kd.m };
    }
    const tfStr = o => `translate(${f3(o.x)} ${f3(o.y)}) rotate(${o.rot.toFixed(2)}) scale(${o.q.toPrecision(4)})`;
    function mixTf(a, b, e, lift = 0) {
      const dr = ((b.rot - a.rot) % 360 + 540) % 360 - 180;
      return { x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e) - lift, rot: a.rot + dr * e, q: Math.exp(lerp(Math.log(a.q), Math.log(b.q), e)) };
    }
    function roleStart(j) {
      const order = P.ROLE.map((ro, i) => [ROLE_ORDER[ro.role] * 100 + (P.n - i), i]).sort((a, b) => a[0] - b[0]).findIndex(p => p[1] === j);
      return .42 + order * Math.min(.03, .3 / Math.max(1, P.n));
    }

    function paint(F) {
      lastF = F;
      const c = F.cam, sc = c.sc, tx = c.sx - c.wx * sc, ty = c.sy - c.wy * sc, n = P.n, tt = F.fin;
      const mat = `matrix(${sc.toPrecision(6)} 0 0 ${sc.toPrecision(6)} ${tx.toFixed(2)} ${ty.toFixed(2)})`;
      E.camB.setAttribute('transform', mat); E.camF.setAttribute('transform', mat);
      drawGround(F, sc, tx, ty);
      const r = F.r, [cx, cy] = center(F.bx, r);
      E.ballT.setAttribute('transform', `translate(${f3(cx)} ${f3(cy)}) scale(${r.toPrecision(5)})`);
      E.tex.setAttribute('transform', `rotate(${(F.phi * DEG % 360).toFixed(2)})`);
      E.shadow.setAttribute('transform', `translate(${f3(F.bx + .12 * r)} ${f3(gy(F.bx + .12 * r))}) rotate(${(Math.atan(P.tanAt(F.bx)) * DEG).toFixed(2)}) scale(${r.toPrecision(5)})`);
      const done = tt === 1 && manDone;
      svg.classList.toggle('done', done);
      for (let j = 0; j < n; j++) {
        const el = E.items[j];
        let tf, next = false, op = 1, hide = false;
        if (tt != null) {
          const sl = slotTf(j, cx, cy, r, F.phi), st = roleStart(j), e = sub(tt, st, st + .2), ro = P.ROLE[j];
          tf = e > 0 ? mixTf(sl, roleTf(j), ease.inOut(e), Math.sin(Math.PI * e) * .7 * P.R[n]) : sl;
          if (ro.role === 'gone') op = 1 - e;
          if (ro.role === 'mitten' && done) hide = true;
        } else if (j < F.picked) tf = slotTf(j, cx, cy, r, F.phi);
        else if (F.fly && F.fly.j === j) {
          const e = ease.out(F.fly.t);
          tf = mixTf(groundTf(j), slotTf(j, cx, cy, r, F.phi), e, Math.sin(Math.PI * F.fly.t) * .45 * P.R[j]);
        } else { tf = groundTf(j); next = j === F.next; }
        el.setAttribute('transform', tfStr(tf));
        el.classList.toggle('next', next);
        el.style.opacity = op < 1 ? op.toFixed(3) : '';
        el.style.display = hide || op <= 0 ? 'none' : '';
      }
      // The carrot: in the ground, then out and onto the snowman's face.
      {
        const rN = P.R[n], planted = { x: P.XF, y: P.gyF, rot: 0, q: KIND.carrot.ratio * rN / KIND.carrot.m };
        let tf = planted, full = false;
        if (tt != null && tt >= P.TCF) {
          full = true;
          const up = { x: P.XF + 1.3 * rN, y: P.gyF - 3.0 * rN, rot: -90 - 360, q: .55 * rN / 100 };
          const nose = { x: P.XF + .64 * rN, y: P.gyF - 2.42 * rN, rot: -90, q: .56 * rN / 100 };
          const a = { ...planted, y: P.gyF - .3 * rN, q: .5 * rN / 100 };
          if (tt < .46) { const e = ease.out(sub(tt, P.TCF, .44)); tf = { x: lerp(a.x, up.x, e), y: lerp(a.y, up.y, e), rot: lerp(0, up.rot, e), q: lerp(a.q, up.q, e) }; }
          else tf = mixTf({ ...up, rot: -90 }, nose, ease.inOut(sub(tt, .46, .6)));
        }
        E.carrot.setAttribute('transform', tfStr(tf));
        E.cg.style.display = full ? 'none' : ''; E.cf.style.display = full ? '' : 'none';
        E.tuft.style.display = tt != null && tt >= .6 ? 'none' : '';
        E.spk.style.display = tt == null && F.next === n ? '' : 'none';
        E.carrot.classList.toggle('next', tt == null && F.next === n);
      }
      // The snowman's head, arms, and coal.
      const hk = tt == null ? 0 : sub(tt, .32, .46);
      const hs = tt == null ? 0 : Math.max(0, ease.back(hk));
      E.head.style.display = hs > .001 ? '' : 'none';
      E.head.setAttribute('transform', `translate(0 ${f3(lerp(-1.5, -2.48, ease.out(hk)))}) scale(${f3(hs)})`);
      const ga = tt == null ? 0 : ease.out(sub(tt, .4, .52));
      E.arms.forEach(a => a.setAttribute('transform', `scale(${f3(ga)})`));
      E.man.style.display = ga > 0 || hs > 0 ? '' : 'none';
      E.manSh.setAttribute('opacity', tt == null ? '0' : (.16 * sub(tt, .25, .4)).toFixed(3));
      const used = P.ROLE.filter(ro => ro.role === 'button').length, cOp = tt == null ? 0 : sub(tt, .55, .7);
      E.coal.forEach((el, i) => { el.style.display = i >= used && cOp > 0 ? '' : 'none'; el.setAttribute('opacity', f3(cOp)); });
      E.mitC.style.display = done ? '' : 'none';
      E.smile.setAttribute('opacity', tt == null ? '0' : f3(sub(tt, .5, .6)));
      E.sparks.style.display = tt != null && tt >= .8 ? '' : 'none';
      if (tt != null && tt < 1) E.sparks.setAttribute('opacity', f3(sub(tt, .8, .9))); else E.sparks.removeAttribute('opacity');
      // The face rides on the ball, then moves up to the head.
      {
        let fx = cx + .1 * r, fy = cy, fs = r;
        if (tt != null) { const e = smooth(sub(tt, .36, .5)); fx = lerp(fx, P.XF - .06 * P.R[n], e); fy = lerp(fy, P.gyF - 2.54 * P.R[n], e); fs = lerp(r, .6 * P.R[n], e); }
        E.face.setAttribute('transform', `translate(${f3(fx)} ${f3(fy)}) scale(${fs.toPrecision(5)})`);
        const x = F.face;
        E.fEO.style.display = x === 'yay' ? 'none' : ''; E.fEH.style.display = x === 'yay' ? '' : 'none';
        E.fMS.style.display = x === 'oh' || x === 'wow' || (tt != null && tt >= .5) ? 'none' : ''; E.fMO.style.display = x === 'oh' || x === 'wow' ? '' : 'none';
      }
      // Far mountains rise as the ball goes down. Snow stops falling in the valley.
      const p = clamp(P.uAt(c.wx), 0, 1.25) / 1.25;
      E.far1.setAttribute('transform', `translate(${f1(-p * G.W * .16)} ${f1((1 - p) * G.H * .16)})`);
      E.far2.setAttribute('transform', `translate(${f1(-p * G.W * .3)} ${f1((1 - p) * G.H * .26)})`);
      E.clouds.setAttribute('transform', `translate(${f1(-p * G.W * .12)} 0)`);
      flakesEl.style.opacity = (1 - smooth((p - .42) / .3)).toFixed(2);
    }
    function drawGround(F, sc, tx, ty) {
      const W = G.W, H = G.H, st = Math.max(4, Math.round(W / 240));
      let top = '', bot = [], trailTop = '', trailBot = [];
      const sx0 = 0 * sc + tx, sx1 = F.bx * sc + tx;
      for (let sx = -12; sx <= W + 12 + st; sx += st) {
        const wx = (sx - tx) / sc, sy = gy(wx) * sc + ty;
        top += (top ? ' L' : 'M') + f1(sx) + ',' + f1(sy);
        bot.push(f1(sx) + ',' + f1(clamp(snowLine(wx) * sc + ty, sy, H + 40)));
      }
      E.gGrass.setAttribute('d', `${top} L${W + 14},${H + 40} L-14,${H + 40}Z`);
      E.gSnow.setAttribute('d', `${top} L${bot.reverse().join(' L')}Z`);
      const a = Math.max(-12, sx0), b = Math.min(W + 12, sx1);
      if (b > a + 1) {
        const xs = []; for (let sx = a; sx < b; sx += st) xs.push(sx); xs.push(b);
        xs.forEach(sx => { const wx = (sx - tx) / sc, sy = gy(wx) * sc + ty; trailTop += (trailTop ? ' L' : 'M') + f1(sx) + ',' + f1(sy + 1); trailBot.push(f1(sx) + ',' + f1(sy + 1 + Math.max(2, .22 * P.rAt(wx) * sc) * smooth((F.bx - wx) / (1.3 * F.r)))); });
        E.trail.setAttribute('d', `${trailTop} L${trailBot.reverse().join(' L')}Z`);
      } else E.trail.setAttribute('d', '');
    }

    // ---- Words ----
    function syncText(k, popIt) {
      const atGoal = k === P.N;
      countEl.hidden = atGoal;
      countEl.textContent = t('of', { n: k, goal: S.goal });
      const btn = parseFloat(getComputedStyle(win).getPropertyValue('--btn')) || 40, gap = parseFloat(getComputedStyle(win).getPropertyValue('--btn-gap')) || 8;
      countEl.style.maxWidth = Math.max(40, G.W - 2 * (btn + gap * 2)) + 'px';
      if (!atGoal) C.fit(countEl, G.rowH * .76 * .66, 9);
      let str, say = false;
      if (atGoal && manDone) { str = C.reward(); say = true; }
      else if (atGoal) str = t('snowball.carrot');
      else if (k === 0) str = t('snowball.start');
      else str = t('snowball.thing.' + P.kinds[k - 1]);
      setCap(str, say, popIt);
    }
    function setCap(str, say, popIt) {
      capEl.style.left = SIDE + 'px'; capEl.style.right = SIDE + 'px'; capEl.style.visibility = '';
      capEl.style.height = (say ? P.capFH : G.capH) + 'px';
      capT.classList.toggle('say', say);
      capT.textContent = str;
      let top = 0;
      if (say) {
        // The bubble sits just above the snowman's head, and points at it.
        const headTop = P.groundF - 3.72 * P.unit;
        top = Math.max(0, Math.min(headTop - P.capFH * .98, G.H * .3));
        capT.style.maxWidth = Math.min(G.W - 2 * SIDE, Math.max(G.capH * 5, G.W * .62)) + 'px';
      } else capT.style.maxWidth = '';
      capEl.style.top = top + 'px';
      const size = C.fit(capT, G.capH * .84 * (say ? .58 : .62), 9);
      // (Too long to read in the bubble: the shell's own banner says it.)
      C.banner(say && size < 11);
      if (say && size < 11) capEl.style.visibility = 'hidden';
      if (say) {
        const cr = capT.getBoundingClientRect(), wr = win.getBoundingClientRect(), er = capEl.getBoundingClientRect();
        const tw = clamp(G.capH * .34, 12, 34), tl = clamp(G.capH * .3, 9, 30);
        const headX = G.W / 2 + .28 * P.unit;
        tail.hidden = false;
        tail.style.setProperty('--tw', tw + 'px'); tail.style.setProperty('--tl', tl + 'px');
        tail.style.left = (clamp(headX, cr.left - wr.left + tw * .6, cr.right - wr.left - tw * .6) - (er.left - wr.left)) + 'px';
        tail.style.top = (cr.bottom - er.top - 3) + 'px';
      } else tail.hidden = true;
      if (popIt && str !== shownCap) pop(capT);
      shownCap = str;
    }
    function pop(el) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }

    // ---- Sounds: a soft roll, a pop, and a little voice for each thing. ----
    const snd = C.snd;
    const VOICE = {
      mitten: () => snd.noise({ freq: 500, q: .8, dur: .12, vol: .06 }),
      duck: () => { snd.tone({ f: 1250, f2: 1700, type: 'square', dur: .09, vol: .03, lp: 2400 }); snd.tone({ f: 1300, f2: 1800, type: 'square', dur: .1, vol: .03, lp: 2400, at: .13 }); },
      cat: () => { snd.tone({ f: 600, f2: 950, glide: .15, dur: .16, vol: .05, type: 'triangle' }); snd.tone({ f: 950, f2: 520, glide: .28, dur: .3, vol: .05, type: 'triangle', at: .15 }); },
      sled: () => [2093, 2637, 2349].forEach((f, i) => snd.bell(f, { at: i * .06, vol: .03, dur: .5 })),
      mailbox: () => snd.bell(1568, { vol: .05, dur: .9 }),
      goat: () => [0, .09, .18].forEach((a, i) => snd.tone({ f: 430 + (i % 2) * 40, type: 'sawtooth', dur: .1, vol: .03, lp: 1400, at: a })),
      piano: () => [523.25, 659.25, 783.99].forEach(f => snd.tone({ f, type: 'triangle', dur: .9, vol: .045 })),
      cow: () => snd.tone({ f: 190, f2: 140, glide: .6, type: 'sawtooth', dur: .7, vol: .05, lp: 700, attack: .08 }),
      car: () => { snd.tone({ f: 640, type: 'square', dur: .08, vol: .03, lp: 2000 }); snd.tone({ f: 640, type: 'square', dur: .1, vol: .03, lp: 2000, at: .13 }); },
      bus: () => { snd.tone({ f: 330, type: 'square', dur: .32, vol: .035, lp: 1600 }); snd.tone({ f: 415, type: 'square', dur: .32, vol: .03, lp: 1600 }); },
      barn: () => { snd.noise({ freq: 300, q: .9, dur: .15, vol: .06 }); snd.tone({ f: 220, f2: 180, dur: .2, vol: .05, type: 'triangle' }); },
      castle: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => snd.tone({ f, type: 'triangle', dur: .3, vol: .045, at: i * .09 }))
    };
    function rollSound(k) { const u = P.n ? k / P.n : 0; snd.noise({ type: 'lowpass', freq: 700 - 380 * u, q: .7, dur: .75, vol: .05, attack: .14 }); }
    function stickSound(k) { snd.tone({ f: 320 + k * 25, f2: 560 + k * 35, dur: .12, vol: .05 }); const v = VOICE[P.kinds[k]]; if (v) v(); }
    function chime() {
      [784, 988, 1175, 1568].forEach((f, i) => snd.bell(f, { at: i * .12, vol: .05, dur: 1.5 }));
      snd.tone({ f: 523.25, type: 'triangle', dur: .7, vol: .04, at: .5 }); snd.tone({ f: 659.25, type: 'triangle', dur: .7, vol: .035, at: .5 });
    }

    // Puffs of snow, drawn on top in window pixels.
    function puffs(wx, wy, size, count) {
      if (S.rm || !lastF) return;
      const c = lastF.cam, x = (wx - c.wx) * c.sc + c.sx, y = (wy - c.wy) * c.sc + c.sy, rr = C.rng(Math.round(wx * 97) + count);
      for (let i = 0; i < count; i++) {
        const a = -Math.PI * (.1 + .8 * rr()), d = size * (.8 + rr() * 1.2), cr = C.s('circle', { fill: 'var(--snow-1)', stroke: 'var(--rim)', 'stroke-width': '1.5' });
        E.fx.appendChild(cr);
        const r0 = size * (.18 + rr() * .14);
        C.tween(520 + rr() * 200, k => {
          cr.setAttribute('cx', f1(x + Math.cos(a) * d * k)); cr.setAttribute('cy', f1(y + Math.sin(a) * d * k + size * .4 * k * k));
          cr.setAttribute('r', f1(r0 * (1 + k * .6))); cr.setAttribute('opacity', f3(1 - k));
        }).then(() => cr.remove());
      }
    }

    // ---- Moves ----
    function stop() { if (anim) { anim.cancel(); anim = null; } }
    function show(k) {
      stop();
      E.fx.innerHTML = '';
      if (k >= P.N) { manDone = true; finCam(); paint(finFrame(1)); }
      else { manDone = false; paint(rest(k)); }
      syncText(k, false);
      if (k >= P.N) C.showAgain(0);
    }
    function stepFwd(k) {
      manDone = false;
      if (S.rm) { show(k + 1); stickSound(k); return; }
      const dur = 980;
      C.busy(dur + 120);
      syncText(k, false);
      rollSound(k);
      let stuck = false;
      anim = C.tween(dur, (e, raw) => {
        paint(stepFrame(k, raw));
        if (!stuck && raw >= P.TC[k]) {
          stuck = true; stickSound(k); syncText(k + 1, true);
          const g = groundTf(k); puffs(g.x, g.y, P.CAM[k].rho / P.CAM[k].sc * .9, 7);
        }
      }, ease.lin);
      anim.then(ok => { if (ok) show(k + 1); });
    }
    function stepBack(k) {
      manDone = false;
      if (S.rm) { show(k - 1); snd.tone({ f: 420, f2: 300, dur: .14, vol: .05 }); return; }
      const dur = 620;
      C.busy(dur + 100);
      syncText(k - 1, true);
      snd.tone({ f: 420, f2: 300, dur: .14, vol: .05 });
      anim = C.tween(dur, e => paint(stepFrame(k - 1, 1 - e)), ease.out);
      anim.then(ok => { if (ok) show(k - 1); });
    }
    function finale() {
      manDone = false;
      finCam();
      if (S.rm) { show(P.N); chime(); C.showAgain(0); return; }
      const dur = 3700;
      C.busy(dur + 200);
      syncText(P.n, false);
      countEl.hidden = true;
      rollSound(P.n);
      let popped = false, headed = false, armed = false;
      anim = C.tween(dur, (e, raw) => {
        paint(finFrame(raw));
        if (!popped && raw >= P.TCF) { popped = true; snd.noise({ freq: 900, q: 1.2, dur: .1, vol: .07 }); snd.tone({ f: 500, f2: 1000, dur: .14, vol: .05 }); setCap(t('snowball.carrot'), false, true); }
        if (!headed && raw >= .32) {
          headed = true; const rN = P.R[P.n];
          puffs(P.XF, P.gyF - 2 * rN, rN * .9, 10);
          snd.noise({ freq: 1400, freq2: 400, q: .6, dur: .4, vol: .06 }); snd.tone({ f: 300, f2: 760, dur: .22, vol: .06, at: .05 });
        }
        if (!armed && raw >= .42) { armed = true; [0, .08, .16, .24].forEach((a, i) => snd.tone({ f: 700 + i * 120, f2: 900 + i * 140, dur: .08, vol: .03, at: a })); }
      }, ease.lin);
      anim.then(ok => { if (ok) { show(P.N); pop(capT); chime(); C.showAgain(450); } });
    }
    function flash() {
      if (S.rm) return;
      veil.animate([{ opacity: 0 }, { opacity: .95, offset: .35 }, { opacity: 0 }], { duration: 700, easing: 'ease-out' });
      snd.noise({ freq: 1200, freq2: 300, q: .5, dur: .6, vol: .05 });
    }

    // ---- Snowflakes ----
    function makeFlakes() {
      const r = C.rng(17);
      let out = '';
      for (let i = 0; i < 26; i++) {
        const s = (3 + r() * 5).toFixed(1), d = (7 + r() * 8).toFixed(1);
        out += `<i class="fl" style="left:${(r() * 100).toFixed(1)}%;width:${s}px;height:${s}px;opacity:${(.55 + r() * .45).toFixed(2)};animation-duration:${d}s;animation-delay:${(-r() * 15).toFixed(1)}s;--dx:${((r() - .5) * 80).toFixed(0)}px"></i>`;
      }
      flakesEl.innerHTML = out;
    }

    // ---- Layout ----
    function layout(w, hh) {
      G = geometry(w, hh);
      rowEl.style.height = G.rowH + 'px';
      const btn = parseFloat(getComputedStyle(win).getPropertyValue('--btn')) || 40;
      win.style.setProperty('--btn-bottom', Math.max(4, (G.rowH - btn) / 2) + 'px');
      plan(); build(); show(S.count);
    }

    makeFlakes();
    return {
      round() { seed = C.seed() % 1e6 + 1; manDone = false; },
      layout,
      rewardBox: w => ({ x: SIDE, y: 4, w: w - 2 * SIDE, h: P.capFH * .9 }),
      render(o) {
        stop();
        if (o.reason === 'again') { plan(); build(); show(0); pop(capT); flash(); return; }
        if (o.instant || o.dir === 0) { show(S.count); return; }
        if (o.dir > 0) { if (o.to === P.N) finale(); else stepFwd(o.from); return; }
        if (o.from === P.N) { show(o.to); snd.tone({ f: 420, f2: 300, dur: .14, vol: .05 }); return; }
        stepBack(o.from);
      },
      bump(dir) {
        if (dir > 0 && manDone && !S.rm) {
          E.hopAll.animate([{ transform: 'none' }, { transform: `translateY(${-P.unit * .35}px)` }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.3,.7,.4,1)' });
          snd.tone({ f: 900, f2: 1500, dur: .14, vol: .05 });
        }
      },
      theme() { if (lastF) paint(lastF); },
      motion() { show(S.count); },
      state() {
        const box = el => { if (!el || el.style.display === 'none') return null; const b = el.getBoundingClientRect(), wr = win.getBoundingClientRect(); return [b.left - wr.left, b.top - wr.top, b.right - wr.left, b.bottom - wr.top].map(v => Math.round(v * 10) / 10); };
        const ball = box(svg.querySelector('#ballT circle'));
        const nextEl = lastF && lastF.next >= 0 ? (lastF.next < P.n ? E.items[lastF.next] : E.carrot) : null;
        let man = null;
        if (manDone) {
          const parts = [svg.querySelector('#ballT circle'), E.head, ...E.arms, E.carrot, ...E.items.filter((el, j) => el.style.display !== 'none' && P.ROLE[j].role !== 'gone')];
          if (E.mitC.style.display !== 'none') parts.push(E.mitC);
          man = parts.map(box).filter(Boolean).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
        }
        return { kinds: P.kinds.slice(), roles: P.ROLE.map(r => r.role), Z: P.Z, picked: lastF ? lastF.picked : 0, man: manDone, manBox: man,
          ball, next: nextEl ? box(nextEl) : null, nextKind: lastF && lastF.next >= 0 ? (lastF.next < P.n ? P.kinds[lastF.next] : 'carrot') : null,
          rho: P.CAM[Math.min(S.count, P.n)].rho, unit: P.unit, cap: capT.textContent, say: capT.classList.contains('say') };
      }
    };
  }
});
