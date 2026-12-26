/*
 * Frozen surprise.
 * Something is frozen in a block of ice, fast asleep. Each tap clears the frost from the middle out and the shape
 * inside comes into focus, so the class can guess all the way. One step before the goal, one eye opens and the ice
 * cracks. At the goal the block shatters, the thing inside shivers, sneezes, and wakes up. Its name shows, and so does
 * the mystery prize frozen in the corner of the ice.
 */
Carrots.mode({
  key: 'frozen-surprise',
  again: 'frozenSurprise.newBlock',
  css: `
    /* ---- Frozen surprise ---- */
    :root {
      --sky-1: #b9dcf5; --sky-2: #eef8ff; --sun: rgba(255, 255, 255, .85); --snow: #ffffff; --snow-edge: #d6e8f6;
      --hill: #e3f0fa; --hill-2: #cfe3f3; --ink: #1b4b78; --ink-2: #3b6b95; --flake: #ffffff; --flake-line: rgba(90, 150, 200, .35);
      --frost: #e2f1fb; --frost-edge: #ffffff; --fern: #ffffff; --fern-2: rgba(70, 140, 190, .3); --ice-1: #f4fcff; --ice-2: #8fcdee; --ice-top: #e3f5ff;
      --ice-side: #b4e0f6; --ice-edge: #ffffff; --shade: rgba(40, 90, 140, .18); --spark: #ffc93a;
    }
    :root[data-dark="1"] {
      --sky-1: #08101f; --sky-2: #1b2c49; --sun: rgba(120, 160, 255, .12); --snow: #31445f; --snow-edge: #44597a;
      --hill: #2a3c58; --hill-2: #22324c; --ink: #e6f2ff; --ink-2: #b3d2ee; --flake: #e8f4ff; --flake-line: rgba(0, 0, 0, 0);
      --frost: #c7e0f3; --frost-edge: #eaf5fd; --fern: #f4faff; --fern-2: rgba(30, 80, 130, .35); --ice-1: #d6f0ff; --ice-2: #5ba7d3; --ice-top: #a9d9f3;
      --ice-side: #6cb2dc; --ice-edge: #e6f6ff; --shade: rgba(0, 0, 0, .35); --spark: #ffd65a;
    }
    #win { background: radial-gradient(70% 55% at 18% 0%, var(--sun), transparent 70%), linear-gradient(180deg, var(--sky-1), var(--sky-2) 78%); }
    #aurora {
      position: absolute; left: -12%; right: -12%; top: 0; height: 60%; pointer-events: none; display: none; opacity: .55;
      background: radial-gradient(38% 55% at 28% 28%, rgba(70, 230, 170, .38), transparent 70%), radial-gradient(34% 48% at 70% 18%, rgba(120, 160, 255, .32), transparent 72%), radial-gradient(26% 40% at 52% 34%, rgba(190, 120, 255, .18), transparent 70%);
      animation: aur 16s ease-in-out infinite alternate;
    }
    [data-dark="1"] #aurora { display: block; }
    @keyframes aur { from { transform: translateX(-4%) skewX(-4deg); } to { transform: translateX(4%) skewX(4deg); } }
    #flakes { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
    #flakes circle { fill: var(--flake); stroke: var(--flake-line); stroke-width: 1; }
    .flk { animation: fall var(--d) linear var(--dl) infinite; }
    @keyframes fall { from { transform: translate(0px, var(--a)); } to { transform: translate(var(--dx), var(--b)); } }
    #hills { position: absolute; left: 0; width: 100%; pointer-events: none; }
    #snow { position: absolute; left: -8%; right: -8%; bottom: 0; background: var(--snow); box-shadow: inset 0 4px 0 var(--snow-edge); pointer-events: none; }
    #scene { position: absolute; left: 0; right: 0; }
    #ice { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
    #ask {
      position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center; text-align: center;
      color: var(--ink); font-weight: 850; line-height: 1.04; letter-spacing: -.01em; overflow: hidden; pointer-events: none;
    }
    #row { position: absolute; left: 0; right: 0; pointer-events: none; }
    #count {
      position: absolute; top: 0; bottom: 0; display: flex; align-items: center; justify-content: center; white-space: nowrap; overflow: hidden;
      color: var(--ink-2); font-weight: 800; font-variant-numeric: tabular-nums; letter-spacing: -.01em;
    }
    #count.name { color: var(--ink); }
    #count[hidden] { display: none; }
  
    .look { animation: look 2.6s ease-in-out infinite; }
    @keyframes look { 0%, 20% { transform: translate(-2.4px, .3px); } 35%, 60% { transform: translate(2.4px, -.4px); } 75%, 100% { transform: translate(-2.4px, .3px); } }
    .pal-art { transform-box: fill-box; transform-origin: 50% 100%; animation: breathe 3s ease-in-out infinite alternate; }
    @keyframes breathe { from { transform: scale(1, 1); } to { transform: scale(1.02, .98); } }
    .eye { transform-box: fill-box; transform-origin: center; animation: blink 5.2s infinite; }
    .eye.e2 { animation-delay: .03s; }
    @keyframes blink { 0%, 93%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.1); } }
    .twinkle { transform-box: fill-box; transform-origin: center; animation: twinkle 2.4s ease-in-out infinite; }
    @keyframes twinkle { 0%, 100% { transform: scale(.55); opacity: .55; } 50% { transform: scale(1); opacity: 1; } }
    body.rm .flk, body.rm #aurora, body.rm .look, body.rm .pal-art, body.rm .eye, body.rm .twinkle { animation: none; }
  `,
  html: `
    <div id="aurora"></div>
    <svg id="flakes" aria-hidden="true"></svg>
    <svg id="hills" viewBox="0 0 1200 100" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path d="M0,100 L0,60 C120,30 220,42 320,56 C420,70 500,24 640,34 C760,42 840,68 940,50 C1040,32 1120,38 1200,54 L1200,100Z" fill="var(--hill-2)"/>
      <path d="M0,100 L0,78 C140,58 260,68 380,78 C520,90 620,58 760,64 C900,70 1000,86 1200,72 L1200,100Z" fill="var(--hill)"/>
    </svg>
    <div id="snow"></div>
    <div id="ask"></div>
    <div id="scene"><svg id="ice" viewBox="0 0 300 300" preserveAspectRatio="xMidYMax meet" aria-hidden="true"></svg></div>
    <div id="row"><div id="count"></div></div>
  `,
  start(C) {
    'use strict';
    const { S, t, h, s: svgEl, clamp, sleep } = C;
    const f = v => Math.round(v * 10) / 10;
    const pts = a => a.map(p => p.join(',')).join(' ');
    const mirror = svg => svg + `<g transform="scale(-1 1)">${svg}</g>`;
    const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

    // ---- Faces: asleep, one eye open, awake ----
    const INK = '#1d1b2b', LIP = '#5a1f2a';
    const shut = (x, y, k = 1, c = INK) => `<path d="M${f(x - 7 * k)},${f(y - k)} Q${f(x)},${f(y + 6 * k)} ${f(x + 7 * k)},${f(y - k)}" stroke="${c}" stroke-width="${f(3.2 * k)}" fill="none" stroke-linecap="round"/>`;
    const open = (x, y, k = 1, cls = '') => `<g class="eye ${cls}"><ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(7.5 * k)}" ry="${f(9.5 * k)}" fill="${INK}"/><circle cx="${f(x + 2.6 * k)}" cy="${f(y - 3.6 * k)}" r="${f(2.9 * k)}" fill="#fff"/><circle cx="${f(x - 2.2 * k)}" cy="${f(y + 3.2 * k)}" r="${f(1.3 * k)}" fill="#fff"/></g>`;
    const peek = (x, y, k = 1) => `<g><ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(7.8 * k)}" ry="${f(8.8 * k)}" fill="#fff" stroke="${INK}" stroke-width="${f(1.8 * k)}"/><g class="look"><circle cx="${f(x)}" cy="${f(y + .6 * k)}" r="${f(4.8 * k)}" fill="${INK}"/><circle cx="${f(x + 1.7 * k)}" cy="${f(y - 1.3 * k)}" r="${f(1.6 * k)}" fill="#fff"/></g></g>`;
    const eye1 = (st, x, y, k, c) => st === 'awake' ? open(x, y, k) : st === 'peek' ? peek(x, y, k) : shut(x, y, k, c);
    function eyes(st, dx, y, k = 1, cx = 0, c) {
      if (st === 'awake') return open(cx - dx, y, k) + open(cx + dx, y, k, 'e2');
      if (st === 'peek') return shut(cx - dx, y, k, c) + peek(cx + dx, y, k);
      return shut(cx - dx, y, k, c) + shut(cx + dx, y, k, c);
    }
    function mouth(st, x, y, w = 9) {
      if (st === 'awake') return `<path d="M${f(x - w)},${f(y)} Q${f(x)},${f(y + w * 1.4)} ${f(x + w)},${f(y)} Z" fill="${LIP}"/><path d="M${f(x - w * .45)},${f(y + w * .62)} Q${f(x)},${f(y + w * 1.18)} ${f(x + w * .45)},${f(y + w * .62)} Z" fill="#ff8a9e"/>`;
      if (st === 'peek') return `<ellipse cx="${f(x)}" cy="${f(y + 2)}" rx="3.2" ry="3.8" fill="${LIP}"/>`;
      return `<path d="M${f(x - w * .5)},${f(y + 1)} q${f(w * .5)},3 ${f(w)},0" stroke="${LIP}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
    }
    const cheeks = (dx, y, c = '#ff8fa8', cx = 0, k = 1, o = .5) => `<ellipse cx="${f(cx - dx)}" cy="${f(y)}" rx="${f(9 * k)}" ry="${f(6 * k)}" fill="${c}" opacity="${o}"/><ellipse cx="${f(cx + dx)}" cy="${f(y)}" rx="${f(9 * k)}" ry="${f(6 * k)}" fill="${c}" opacity="${o}"/>`;

    // ---- What can be frozen. Each is drawn around (0, 0), feet near y = 62. nose: where a sneeze comes from. zz: where its sleep marks start. ----
    const CR = {
      mammoth: { nose: [12, 44], zz: [36, -56], art: st => {
        const fur = '#98582f', fur2 = '#7a4122', hd = '#ab6a3c', tk = '#fff3da';
        return mirror(`<rect x="-52" y="28" width="22" height="34" rx="9" fill="${fur2}"/>`) +
          `<ellipse cx="0" cy="24" rx="60" ry="36" fill="${fur}"/>` +
          `<path d="M-46,34 q5,8 0,15 M-30,42 q5,8 0,13 M30,42 q-5,8 0,13 M46,34 q-5,8 0,15" stroke="${fur2}" stroke-width="3" fill="none" stroke-linecap="round"/>` +
          mirror(`<rect x="-26" y="36" width="19" height="26" rx="8" fill="${fur2}"/><ellipse cx="-16.5" cy="61" rx="7.5" ry="3" fill="${tk}" opacity=".9"/>`) +
          mirror(`<ellipse cx="-44" cy="-16" rx="25" ry="30" fill="${fur2}"/><ellipse cx="-44" cy="-14" rx="15" ry="20" fill="#c88a64" opacity=".55"/>`) +
          `<ellipse cx="0" cy="-20" rx="37" ry="35" fill="${hd}"/>` +
          `<path d="M-14,-50 C-15,-70 -5,-62 -2,-78 C2,-64 11,-71 13,-52 Z" fill="${fur2}"/>` +
          eyes(st, 16, -27, .9) + cheeks(26, -11) +
          mirror(`<path d="M-11,-4 C-32,6 -42,26 -32,40 C-29,44 -23,43 -24,37" stroke="${tk}" stroke-width="7.5" fill="none" stroke-linecap="round"/>`) +
          `<path d="M-10,-14 C-12,12 -10,30 -2,40 C4,48 16,46 14,36 C9,39 4,38 3,32 C0,22 1,6 10,-14 Z" fill="${hd}" stroke="${fur2}" stroke-width="1.6"/>` +
          `<path d="M-8,0 h14 M-7,11 h12 M-5,21 h10" stroke="${fur2}" stroke-width="2" stroke-linecap="round" opacity=".55"/>`;
      } },
      flamingo: { nose: [22, -60], zz: [30, -66], art: st => {
        const pk = '#ff8db2', pk2 = '#ee6898';
        return `<path d="M6,24 L6,60 M-3,61 L15,61" stroke="${pk2}" stroke-width="5" fill="none" stroke-linecap="round"/>` +
          `<path d="M16,24 L28,40 L12,45" stroke="${pk2}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` +
          `<path d="M-30,2 C-30,-22 20,-28 46,-14 C56,-9 64,-4 70,2 C60,4 52,6 46,10 C30,30 -26,32 -30,2 Z" fill="${pk}"/>` +
          `<path d="M-6,-6 C10,-18 34,-14 46,-4 C32,7 6,8 -6,-6 Z" fill="${pk2}" opacity=".75"/>` +
          `<path d="M-23,-6 C-46,-22 -18,-42 -28,-58 C-34,-68 -24,-80 -10,-74" stroke="${pk}" stroke-width="13" fill="none" stroke-linecap="round"/>` +
          `<circle cx="-8" cy="-71" r="14" fill="${pk}"/>` +
          `<path d="M2,-76 C14,-78 24,-71 22,-61 C21,-56 16,-53 12,-53 C14,-59 10,-65 2,-65 Z" fill="#fff4ec"/>` +
          `<path d="M18,-63 C21,-59 17,-53 12,-53 C13,-56 14,-59 14,-61 Z" fill="${INK}"/>` +
          eye1(st, -9, -73, .72) + `<ellipse cx="-15" cy="-63" rx="4.5" ry="3" fill="#ff5f8f" opacity=".45"/>`;
      } },
      sloth: { nose: [0, -9], zz: [34, -40], art: st => {
        const fu = '#b58d66', fu2 = '#93704e', fc = '#f0dec3', pt = '#5b4030';
        return `<path d="M-76,-58 C-40,-66 30,-52 76,-60" stroke="#7a5534" stroke-width="9" fill="none" stroke-linecap="round"/>` +
          `<path d="M56,-61 c6,-12 18,-14 22,-8 c-8,2 -14,6 -22,8 Z M-58,-62 c-4,-12 -16,-16 -22,-10 c8,2 14,6 22,10 Z" fill="#5fb36b"/>` +
          mirror(`<path d="M-32,-56 C-44,-38 -42,-18 -30,-2" stroke="${fu}" stroke-width="15" fill="none" stroke-linecap="round"/>`) +
          mirror(`<path d="M-37,-65 c-2,6 0,10 4,12 M-31,-66 c-2,6 0,10 4,12 M-25,-66 c-2,6 0,10 4,12" stroke="#4a3526" stroke-width="2.5" fill="none" stroke-linecap="round"/>`) +
          mirror(`<path d="M-18,50 C-22,58 -20,62 -12,62" stroke="${fu}" stroke-width="13" fill="none" stroke-linecap="round"/>`) +
          `<ellipse cx="0" cy="22" rx="34" ry="38" fill="${fu}"/>` +
          `<path d="M-18,6 q6,10 0,20 M0,12 q6,10 0,20 M18,6 q-6,10 0,20" stroke="${fu2}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>` +
          `<ellipse cx="0" cy="-22" rx="31" ry="27" fill="${fu}"/><ellipse cx="0" cy="-19" rx="25" ry="20" fill="${fc}"/>` +
          mirror(`<ellipse cx="-11" cy="-21" rx="9.5" ry="6.8" fill="${pt}" transform="rotate(-18 -11 -21)"/>`) +
          (st === 'awake' ? mirror('<circle cx="-11" cy="-21" r="6.4" fill="#fff"/>') : '') +
          eyes(st, 11, -21, .6, 0, '#f3e6d2') +
          `<ellipse cx="0" cy="-9" rx="4.6" ry="3.3" fill="${pt}"/>` + mouth(st, 0, -4, 7);
      } },
      cactus: { nose: [0, -20], zz: [26, -52], art: st => {
        const g1 = '#4caf69', g2 = '#3a9055', pot = '#d9774a', pot2 = '#bd5d33';
        let sp = '';
        [[-12, -44], [12, -50], [-12, -6], [14, 8], [-46, -26], [44, -14], [0, 14], [-4, -58], [10, -18]].forEach(([x, y]) => { sp += `M${x - 3},${y - 2} l3,2 l3,-2 `; });
        const flower = st === 'awake'
          ? [0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-8" rx="5" ry="8" fill="#ff74a6" transform="translate(0 -64) rotate(${a})"/>`).join('') + '<circle cx="0" cy="-64" r="5" fill="#ffd34d"/>'
          : `<ellipse cx="0" cy="-66" rx="5" ry="7.5" fill="#ff74a6"/><path d="M-5,-62 q5,4 10,0" stroke="${g2}" stroke-width="2.5" fill="none"/>`;
        const shades = st === 'awake' ? `<rect x="-20" y="-37" width="17" height="12" rx="5" fill="${INK}"/><rect x="3" y="-37" width="17" height="12" rx="5" fill="${INK}"/><path d="M-3,-32 h6 M-20,-33 l-3,-2 M20,-33 l3,-2" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/><path d="M-16,-34 h5 M7,-34 h5" stroke="#fff" stroke-width="2" opacity=".6" stroke-linecap="round"/>` : '';
        return `<path d="M-28,30 L28,30 L22,62 L-22,62 Z" fill="${pot}"/>` +
          `<path d="M-20,-4 L-36,-4 C-44,-4 -46,-10 -46,-16 L-46,-36" stroke="${g1}" stroke-width="16" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` +
          `<path d="M20,6 L34,6 C42,6 44,0 44,-6 L44,-24" stroke="${g1}" stroke-width="16" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` +
          `<rect x="-21" y="-62" width="42" height="92" rx="21" fill="${g1}"/>` +
          `<path d="M-9,-52 V22 M9,-52 V22" stroke="${g2}" stroke-width="2.5" opacity=".5" stroke-linecap="round"/>` +
          `<path d="${sp}" stroke="#effbe2" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` +
          `<rect x="-33" y="23" width="66" height="11" rx="3" fill="${pot2}"/>` +
          flower + eyes(st, 9, -30, .68) + cheeks(15, -18, '#ff7a9c', 0, .7, .85) + mouth(st, 0, -20, 7) + shades;
      } },
      yeti: { nose: [0, -6], zz: [36, -50], art: st => {
        const f1 = '#f7fafe', f2 = '#b9cbe2', fc = '#7fa5d6';
        const N = 26, p = [];
        for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, r = i % 2 ? 1 : 1.08; p.push([f(Math.cos(a) * 54 * r), f(10 + Math.sin(a) * 50 * r)]); }
        return mirror(`<path d="M-48,-4 C-68,8 -70,32 -58,44" stroke="${f2}" stroke-width="21" fill="none" stroke-linecap="round"/><path d="M-48,-4 C-68,8 -70,32 -58,44" stroke="${f1}" stroke-width="16" fill="none" stroke-linecap="round"/>`) +
          mirror(`<path d="M-24,-40 C-38,-48 -44,-62 -36,-74 C-33,-62 -26,-56 -14,-52 Z" fill="#fff1d2" stroke="#d6c096" stroke-width="1.6" stroke-linejoin="round"/>`) +
          `<path d="M${pts(p)}Z" fill="${f1}" stroke="${f2}" stroke-width="2.5" stroke-linejoin="round"/>` +
          mirror(`<ellipse cx="-22" cy="60" rx="16" ry="7" fill="${fc}"/>`) +
          `<ellipse cx="0" cy="-14" rx="30" ry="24" fill="${fc}"/>` +
          `<path d="M-30,-22 C-20,-37 20,-37 30,-22" stroke="${f1}" stroke-width="5" fill="none" stroke-linecap="round"/>` +
          eyes(st, 12, -18, .8) +
          (st === 'awake' ? `<path d="M-14,-4 Q0,12 14,-4 Z" fill="#2a2244"/><path d="M-9,-3.5 l3,5 l3,-5 Z M3,-3.5 l3,5 l3,-5 Z" fill="#fff"/>` : mouth(st, 0, -6, 8)) +
          `<path d="M-30,30 q6,6 0,12 M-12,40 q6,6 0,12 M12,40 q-6,6 0,12 M30,30 q-6,6 0,12" stroke="${f2}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
      } },
      narwhal: { nose: [-27, 22], zz: [-4, -34], art: st => {
        const n1 = '#7395c6', n2 = '#5677a8', bl = '#dde7f5', tk = '#f6edd6';
        return '<g transform="translate(0 14)">' +
          `<path d="M-34,-24 L-60,-76 L-27,-29 Z" fill="${tk}" stroke="#d6c69c" stroke-width="1.5" stroke-linejoin="round"/>` +
          `<path d="M-37,-33 l6,-3 M-42,-43 l5,-3 M-47,-53 l4,-2.5 M-52,-63 l3.5,-2" stroke="#cdb98a" stroke-width="2" stroke-linecap="round"/>` +
          `<path d="M52,4 C60,-4 62,-12 60,-22 C66,-14 70,-14 74,-20 C74,-8 68,2 58,10 Z" fill="${n2}"/>` +
          `<path d="M-56,4 C-58,-30 -18,-40 18,-30 C44,-22 58,-6 58,8 C58,30 30,40 -4,40 C-36,40 -56,30 -56,4 Z" fill="${n1}"/>` +
          `<path d="M-52,12 C-44,32 24,38 52,18 C46,30 20,40 -6,40 C-34,40 -50,28 -52,12 Z" fill="${bl}"/>` +
          `<g fill="${n2}" opacity=".7"><ellipse cx="10" cy="-20" rx="5" ry="3"/><ellipse cx="26" cy="-12" rx="4" ry="2.6"/><ellipse cx="-4" cy="-26" rx="3.5" ry="2.3"/><ellipse cx="38" cy="-2" rx="3" ry="2"/></g>` +
          `<ellipse cx="-10" cy="24" rx="14" ry="7" fill="${n2}" transform="rotate(25 -10 24)"/>` +
          eyes(st, 11, -8, .75, -27) + cheeks(20, 3, '#ff9fb8', -27, .7) + mouth(st, -27, 7, 7) +
          '</g>';
      } }
    };
    const KINDS = Object.keys(CR);

    // ---- The block ----
    const FACE = { x: 48, y: 74, w: 190, h: 188 }, CX = 143, CY = 168;
    // Awake, it stands a little bigger than it was in the ice, so the wake-up reads from across the room.
    const FROZEN_T = 'translate(143px, 170px) scale(1)';
    const AW = { x: 150, y: 198, k: 1.28 }, AWAKE_T = `translate(${AW.x}px, ${AW.y}px) scale(${AW.k})`;
    const CRACKS = [
      [[143, 74], [138, 96], [148, 112], [140, 132]],
      [[148, 112], [166, 124], [172, 146], [192, 158], [212, 154]],
      [[140, 132], [118, 142], [110, 166], [88, 178], [64, 174]],
      [[172, 146], [168, 176], [184, 200], [176, 228], [188, 262]],
      [[110, 166], [104, 196], [88, 214], [72, 262]]
    ];
    const CUBES = [[64, 276, 15, -14], [94, 286, 11, 22], [208, 284, 13, 12], [234, 274, 16, -8], [260, 287, 10, 30]];
    const SPARKS = [[50, 126, 10], [252, 118, 9], [32, 206, 7], [270, 212, 8], [84, 84, 7], [220, 78, 8]];
    const GIFT = '<rect x="-13" y="-9" width="26" height="21" rx="3" fill="#ef4f6b"/><rect x="-15" y="-15" width="30" height="7" rx="2" fill="#ff6f86"/><rect x="-3" y="-15" width="6" height="27" fill="#ffd34d"/><path d="M0,-15 C-8,-25 -15,-18 -6,-15 Z M0,-15 C8,-25 15,-18 6,-15 Z" fill="#ffd34d"/>';
    const star = (r) => `M0,${-r} Q${f(r * .18)},${f(-r * .18)} ${r},0 Q${f(r * .18)},${f(r * .18)} 0,${r} Q${f(-r * .18)},${f(r * .18)} ${-r},0 Q${f(-r * .18)},${f(-r * .18)} 0,${-r}Z`;
    const zzz = ([x, y]) => [[0, 0, 6], [9, -10, 8], [20, -23, 10]].map(([dx, dy, s]) => `<path d="M${x + dx},${y + dy} h${s} l${-s},${s} h${s}" stroke="#3b6ea5" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`).join('');

    // An icy blue wash over the frozen thing. A = how frozen, 0 to 1.
    function tintM(A) {
      const ice = [.62, .84, 1], L = [.2126, .7152, .0722], m = [];
      for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) m.push((i === j ? 1 - A : 0) + A * ice[i] * L[j] * 1.1); m.push(0, A * .12); }
      m.push(0, 0, 0, 1, 0);
      return m.map(v => +v.toFixed(4)).join(' ');
    }

    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('ice'), scene = $('scene'), askEl = $('ask'), row = $('row'), count = $('count'), flakes = $('flakes'), hills = $('hills'), snow = $('snow');
    let blk = null;
    let geo = { w: 0, h: 0, S: 0, askH: 0, rowH: 0, sceneTop: 0, sceneH: 0 };
    let E = {}, rCur = 0, blurCur = 7, artNow = '', palNow = '', awake = false, revealed = false, tw = [], epoch = 0;

    // Frost ferns: feathery lines that grow in from the edges, like frost on a cold window.
    function ferns(r) {
      let d = '';
      const sprig = (x, y, a, L, depth) => {
        const bend = (r() - .5) * .5, mx = x + Math.cos(a + bend) * L * .5, my = y + Math.sin(a + bend) * L * .5, ex = x + Math.cos(a) * L, ey = y + Math.sin(a) * L;
        d += `M${f(x)},${f(y)} Q${f(mx)},${f(my)} ${f(ex)},${f(ey)} `;
        const n = depth ? 5 : 3;
        for (let j = 1; j <= n; j++) {
          const k = j / (n + 1), bx = x + (ex - x) * k, by = y + (ey - y) * k, bl = L * (depth ? .42 : .34) * (1 - k * .55);
          for (const sd of [-1, 1]) {
            const ba = a + sd * (.7 + r() * .3);
            if (depth && j % 2 && r() < .6) sprig(bx, by, ba, bl, 0);
            else d += `M${f(bx)},${f(by)} l${f(Math.cos(ba) * bl)},${f(Math.sin(ba) * bl)} `;
          }
        }
      };
      const edge = () => {
        const side = Math.floor(r() * 4), u = r();
        const x = side === 0 ? FACE.x + u * FACE.w : side === 1 ? FACE.x + FACE.w : side === 2 ? FACE.x + u * FACE.w : FACE.x;
        const y = side === 0 ? FACE.y : side === 1 ? FACE.y + u * FACE.h : side === 2 ? FACE.y + FACE.h : FACE.y + u * FACE.h;
        return [x, y];
      };
      for (let i = 0; i < 16; i++) { const [x, y] = edge(); sprig(x, y, Math.atan2(CY - y, CX - x) + (r() - .5) * 1.1, 40 + r() * 46, 1); }
      for (let i = 0; i < 9; i++) { const x = FACE.x + 20 + r() * (FACE.w - 40), y = FACE.y + 20 + r() * (FACE.h - 40); sprig(x, y, r() * Math.PI * 2, 16 + r() * 18, 0); }
      let dots = '';
      for (let i = 0; i < 80; i++) dots += `<circle cx="${f(FACE.x + r() * FACE.w)}" cy="${f(FACE.y + r() * FACE.h)}" r="${f(.8 + r() * 1.8)}" fill="${i % 3 ? 'var(--fern)' : 'var(--fern-2)'}"/>`;
      return `<path d="${d}" stroke="var(--fern-2)" stroke-width="2.6" fill="none" stroke-linecap="round" transform="translate(.8 1)"/><path d="${d}" stroke="var(--fern)" stroke-width="1.8" fill="none" stroke-linecap="round"/>${dots}`;
    }
    function spotPts(r) {
      const N = 34, a = [];
      for (let i = 0; i < N; i++) { const ang = i / N * Math.PI * 2, rr = i % 2 ? .8 + r() * .08 : .94 + r() * .08; a.push([(Math.cos(ang) * rr).toFixed(3), (Math.sin(ang) * rr).toFixed(3)]); }
      return pts(a);
    }
    // Shards: a jagged 3 × 3 grid over the face, each cell cut in two.
    function shards(r) {
      const xs = [48, 111, 175, 238], ys = [74, 137, 200, 262], P = [];
      for (let i = 0; i < 4; i++) { P.push([]); for (let j = 0; j < 4; j++) { const ex = i === 0 || i === 3, ey = j === 0 || j === 3; P[i].push([xs[i] + (ex ? 0 : (r() - .5) * 30), ys[j] + (ey ? 0 : (r() - .5) * 30)]); } }
      const out = [];
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        const a = P[i][j], b = P[i + 1][j], c = P[i + 1][j + 1], d = P[i][j + 1];
        if (r() < .5) out.push([a, b, c], [a, c, d]); else out.push([a, b, d], [b, c, d]);
      }
      out.push([[52, 74], [66, 61], [252, 61], [238, 74]], [[238, 74], [252, 61], [252, 249], [238, 262]]);
      return out;
    }

    function build() {
      const r = C.rng(blk.seed);
      const bub = [[70, 230, 4.5], [86, 104, 3], [214, 214, 5], [200, 130, 2.6], [62, 160, 2.4], [224, 176, 3.4], [120, 244, 2.8]]
        .map(([x, y, rr]) => `<circle cx="${x}" cy="${y}" r="${rr}" fill="none" stroke="#fff" stroke-width="1.3" opacity=".8"/><circle cx="${f(x - rr * .35)}" cy="${f(y - rr * .35)}" r="${f(rr * .3)}" fill="#fff" opacity=".9"/>`).join('');
      const crk = CRACKS.map((c, i) => `<polyline class="crk" data-i="${i}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" points="${pts(c)}" fill="none" stroke="var(--ice-2)" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/><polyline class="crk" data-i="${i}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" points="${pts(c)}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
      blk.shards = shards(r);
      svg.innerHTML = `<defs>
          <linearGradient id="iceG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--ice-1)"/><stop offset="1" style="stop-color:var(--ice-2)"/></linearGradient>
          <radialGradient id="frostG" cx="${CX}" cy="${CY}" r="140" gradientUnits="userSpaceOnUse"><stop offset="0" style="stop-color:var(--frost)"/><stop offset=".7" style="stop-color:var(--frost)"/><stop offset="1" style="stop-color:var(--frost-edge)"/></radialGradient>
          <linearGradient id="sheenG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
          <clipPath id="faceClip"><rect x="${FACE.x}" y="${FACE.y}" width="${FACE.w}" height="${FACE.h}" rx="14"/></clipPath>
          <filter id="frz" filterUnits="userSpaceOnUse" x="-112" y="-128" width="224" height="224" color-interpolation-filters="sRGB">
            <feGaussianBlur id="frzBlur" stdDeviation="7"/><feColorMatrix type="matrix" values="${tintM(.55)}"/></filter>
          <filter id="warm" filterUnits="userSpaceOnUse" x="-40" y="-60" width="380" height="400" color-interpolation-filters="sRGB">
            <feColorMatrix id="warmM" type="matrix" values="${tintM(.55)}"/></filter>
          <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.2"/></filter>
          <mask id="frostMask" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="300">
            <rect x="0" y="0" width="300" height="300" fill="#fff"/>
            <g filter="url(#soft)"><polygon id="spot" points="${spotPts(r)}" fill="#000" transform="translate(${CX} ${CY}) scale(0)"/></g>
          </mask>
        </defs>
        <ellipse id="shade" cx="150" cy="264" rx="114" ry="10" fill="var(--shade)"/>
        <g id="block">
          <polygon points="52,74 66,61 252,61 238,74" fill="var(--ice-top)"/>
          <polygon points="238,74 252,61 252,249 238,262" fill="var(--ice-side)"/>
          <path d="M70,67 L240,67 M244,80 L244,240" stroke="#fff" stroke-width="2" opacity=".55" stroke-linecap="round"/>
          <g clip-path="url(#faceClip)">
            <rect x="${FACE.x}" y="${FACE.y}" width="${FACE.w}" height="${FACE.h}" fill="url(#iceG)" opacity=".6"/>
            <g id="gift" transform="translate(214 98) rotate(10)">${GIFT}</g>
            <g transform="translate(${CX} 170)"><g id="creIn" filter="url(#frz)"></g></g>
            <rect x="${FACE.x}" y="${FACE.y}" width="${FACE.w}" height="${FACE.h}" fill="url(#iceG)" opacity=".22"/>
            <path d="M60,120 L120,80 M170,250 L236,200 M64,210 L90,190" stroke="#fff" stroke-width="2" opacity=".3"/>
            ${bub}
            <g id="frost" mask="url(#frostMask)"><rect x="${FACE.x}" y="${FACE.y}" width="${FACE.w}" height="${FACE.h}" fill="url(#frostG)"/>${ferns(r)}</g>
            <polygon points="60,84 92,84 66,196 54,196" fill="#fff" opacity=".32"/><polygon points="98,84 106,84 82,180 78,180" fill="#fff" opacity=".25"/>
            <polygon id="sheen" points="20,262 56,262 106,74 70,74" fill="url(#sheenG)" opacity="0"/>
          </g>
          <rect x="${FACE.x}" y="${FACE.y}" width="${FACE.w}" height="${FACE.h}" rx="14" fill="none" stroke="var(--ice-edge)" stroke-width="3" opacity=".85"/>
          <rect x="${FACE.x + 3}" y="${FACE.y + 3}" width="${FACE.w - 6}" height="${FACE.h - 6}" rx="11" fill="none" stroke="var(--ice-2)" stroke-width="1.4" opacity=".45"/>
          <g id="cracks">${crk}</g>
        </g>
        <g id="cubes"></g>
        <g id="pal" style="display:none"><g id="palPose"><g id="palIn"><g id="palArt" class="pal-art"></g></g></g></g>
        <g id="sparks" style="display:none">${SPARKS.map(([x, y, rr]) => `<g transform="translate(${x} ${y})"><path class="twinkle" d="${star(rr)}" fill="var(--spark)"/></g>`).join('')}</g>
        <g id="chunks"></g>
        <g id="fx"></g>`;
      E = {};
      ['spot', 'frzBlur', 'warmM', 'block', 'shade', 'gift', 'creIn', 'frost', 'sheen', 'cracks', 'cubes', 'pal', 'palPose', 'palIn', 'palArt', 'sparks', 'chunks', 'fx'].forEach(id => { E[id] = svg.querySelector('#' + id); });
      E.palPose.style.transform = AWAKE_T;
      E.palIn.style.transformBox = 'fill-box'; E.palIn.style.transformOrigin = '50% 92%';
      svg.querySelectorAll('#sparks .twinkle').forEach((el, i) => { el.style.animationDelay = (i * .31).toFixed(2) + 's'; });
      artNow = ''; palNow = '';
    }

    function newBlock() {
      blk = { kind: C.pick('inside', KINDS), seed: C.seed() };
      build();
    }

    // ---- Drawing the block at a count ----
    const kOf = c => S.goal <= 1 ? 1 : clamp(c / (S.goal - 1), 0, 1);
    const targetR = c => c <= 0 ? 0 : c >= S.goal ? 200 : 24 + 88 * Math.pow(kOf(c), .9);
    const targetB = c => c <= 0 ? 7 : c >= S.goal ? 0 : 1 + 5.5 * (1 - kOf(c));
    const artState = c => c >= S.goal ? 'awake' : (c === S.goal - 1 && c > 0) ? 'peek' : 'sleep';
    function setR(r) { rCur = r; E.spot.setAttribute('transform', `translate(${CX} ${CY}) scale(${Math.max(0, r).toFixed(2)})`); }
    function setBlur(b) { blurCur = b; E.frzBlur.setAttribute('stdDeviation', Math.max(0, b).toFixed(2)); }
    function setFrost(c) { E.frost.setAttribute('opacity', (c >= S.goal ? 0 : .95 - .1 * kOf(c)).toFixed(3)); }
    function setArt(st) {
      if (st === artNow) return;
      artNow = st;
      E.creIn.innerHTML = (st === 'sleep' ? zzz(CR[blk.kind].zz) : '') + CR[blk.kind].art(st);
    }
    function setPalArt(st) { if (st === palNow) return; palNow = st; E.palArt.innerHTML = CR[blk.kind].art(st); }
    function setCracks(n) { E.cracks.querySelectorAll('.crk').forEach(el => el.setAttribute('stroke-dashoffset', +el.dataset.i < n ? '0' : '1')); }
    function stopAll() {
      epoch++;
      tw.forEach(x => x.cancel && x.cancel()); tw = [];
      svg.getAnimations({ subtree: true }).forEach(a => { if (!(a instanceof CSSAnimation)) a.cancel(); });
      [askEl, count].forEach(el => el.getAnimations().forEach(a => a.cancel()));
      askEl.style.opacity = '';
      E.fx.innerHTML = ''; E.chunks.innerHTML = '';
    }
    function drawStatic() {
      stopAll();
      const atGoal = S.count === S.goal;
      awake = revealed = atGoal;
      E.block.style.display = atGoal ? 'none' : '';
      E.shade.style.display = atGoal ? 'none' : '';
      E.pal.style.display = atGoal ? '' : 'none';
      E.sparks.style.display = atGoal ? '' : 'none';
      E.gift.style.display = C.prize() ? '' : 'none';   // (a gift in the ice, when there is something to look forward to)
      E.pal.removeAttribute('filter');
      if (atGoal) {
        setPalArt('awake');
        E.palPose.style.transform = AWAKE_T;
        cubesIn(false);
        // A wake-up cut short by a theme, size, or motion change still ends with New block.
        C.showAgain(0);
      } else {
        E.cubes.innerHTML = '';
        const st = artState(S.count);
        setArt(st);
        setCracks(st === 'peek' ? 1 : 0);
        setR(targetR(S.count)); setBlur(targetB(S.count)); setFrost(S.count);
      }
      setTexts(false);
    }

    // ---- Words ----
    function btnSize() { const cs = getComputedStyle(win); return { btn: parseFloat(cs.getPropertyValue('--btn')) || 40, gap: parseFloat(cs.getPropertyValue('--btn-gap')) || 8 }; }
    function setTexts(pop) {
      const nm = t('frozenSurprise.found', { name: t('frozenSurprise.inside.' + blk.kind) });
      askEl.getAnimations().forEach(a => a.cancel());
      askEl.style.opacity = '';
      askEl.textContent = revealed ? C.reward() : t('frozenSurprise.ask');
      // Too long for the top: the shell's banner has the reward.
      const small = C.fit(askEl, Math.min(geo.askH * .74, 64), 9) < 11 && revealed;
      C.banner(small);
      if (small) askEl.textContent = '';
      const { btn, gap } = btnSize();
      count.getAnimations().forEach(a => a.cancel());
      count.classList.toggle('name', revealed);
      if (!revealed) {
        count.hidden = false;
        count.style.left = count.style.right = (btn + gap + 8) + 'px';
        count.textContent = t('of', { n: S.count, goal: S.goal });
        C.fit(count, geo.rowH * .78, 9);
      } else {
        // Centered under the picture when there's room, else between the two buttons.
        let L = btn + gap + 8, R = C.againWidth() + gap + 8;
        if (geo.w - 2 * Math.max(L, R) >= geo.rowH * 5) L = R = Math.max(L, R);
        count.style.left = L + 'px'; count.style.right = R + 'px';
        count.textContent = nm;
        count.hidden = geo.w - L - R < 50;
        if (!count.hidden) { if (C.fit(count, geo.rowH * .62, 9) < 11) count.hidden = true; }
      }
      if (pop && !S.rm) {
        const kf = [{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }];
        askEl.animate(kf, { duration: 600, easing: 'cubic-bezier(.2,.9,.3,1.2)' });
        if (!count.hidden) count.animate(kf, { duration: 600, delay: 250, easing: 'cubic-bezier(.2,.9,.3,1.2)', fill: 'backwards' });
      }
    }

    // ---- Sounds: tinkles, cracks, a shiver, and a sneeze ----
    const Snd = C.snd;
    function tink(k = 1) { Snd.bell(2093 * k, { vol: .035, dur: .6 }); Snd.bell(2794 * k, { at: .07, vol: .025, dur: .5 }); Snd.noise({ freq: 6000, q: 1.5, dur: .12, vol: .02 }); }
    function creep() { Snd.noise({ type: 'lowpass', freq: 900, dur: .25, vol: .03 }); Snd.tone({ f: 700, f2: 480, dur: .14, vol: .04, type: 'triangle' }); }
    function crackSnd(at = 0) { Snd.noise({ freq: 3200, q: 3, dur: .06, vol: .08, at }); Snd.noise({ freq: 1400, q: 2, dur: .09, vol: .05, at: at + .03 }); }
    function crash() { Snd.noise({ freq: 2500, q: .6, dur: .9, vol: .12, freq2: 6000 }); [3136, 2637, 3520, 2349, 3951, 2794].forEach((fq, i) => Snd.bell(fq, { at: .05 + i * .07, vol: .03, dur: .5 })); Snd.tone({ f: 160, f2: 60, dur: .3, vol: .1 }); }
    function brrr() {
      const c = Snd.ac(); if (!c) return;
      const t0 = c.currentTime + .02, o = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(), lp = c.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.value = 180; lp.type = 'lowpass'; lp.frequency.value = 900; lfo.frequency.value = 22; lg.gain.value = .04;
      g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.05, t0 + .05); g.gain.exponentialRampToValueAtTime(.0001, t0 + .5);
      lfo.connect(lg); lg.connect(g.gain); o.connect(lp); lp.connect(g); g.connect(Snd.out);
      o.start(t0); lfo.start(t0); o.stop(t0 + .55); lfo.stop(t0 + .55);
    }
    function achooSnd() { Snd.tone({ f: 330, f2: 560, dur: .38, vol: .06, type: 'triangle', lp: 1800 }); Snd.noise({ freq: 2600, q: .8, dur: .28, vol: .12, at: .4, attack: .01 }); Snd.tone({ f: 620, f2: 300, dur: .22, vol: .05, at: .4, type: 'triangle' }); }
    function chime() { [1046.5, 1318.5, 1568, 2093].forEach((fq, i) => Snd.bell(fq, { at: i * .12, vol: .05, dur: 1.5 })); }
    function thunk() { Snd.tone({ f: 130, f2: 55, dur: .25, vol: .12 }); Snd.noise({ type: 'lowpass', freq: 600, dur: .2, vol: .05 }); }

    // ---- Motion ----
    function tweenTo(from, to, dur, set, e = C.ease.out) {
      if (S.rm || dur <= 0) { set(to); return Promise.resolve(true); }
      const p = C.tween(dur, k => set(from + (to - from) * k), e);
      tw.push(p);
      return p;
    }
    function sparkle(x, y, sz, delay = 0, fill = '#fff') {
      const g = svgEl('g', { transform: `translate(${f(x)} ${f(y)})` });
      g.innerHTML = `<path d="${star(sz)}" fill="${fill}" stroke="var(--ice-2)" stroke-width="1"/>`;
      E.fx.appendChild(g);
      const p = g.firstChild;
      p.style.transformBox = 'fill-box'; p.style.transformOrigin = 'center';
      p.animate([{ transform: 'scale(0) rotate(0deg)', opacity: 0 }, { transform: 'scale(1.3) rotate(45deg)', opacity: 1, offset: .4 }, { transform: 'scale(0) rotate(90deg)', opacity: 0 }],
        { duration: 620, delay, easing: 'ease-out', fill: 'both' }).onfinish = () => g.remove();
    }
    function rimSparkles(r, n) {
      const rr = C.rng(S.count * 31 + 7);
      for (let i = 0; i < n; i++) {
        const a = rr() * Math.PI * 2, x = CX + Math.cos(a) * r * .9, y = CY + Math.sin(a) * r * .9;
        if (x < FACE.x + 6 || x > FACE.x + FACE.w - 6 || y < FACE.y + 6 || y > FACE.y + FACE.h - 6) continue;
        sparkle(x, y, 5 + rr() * 6, i * 50);
      }
    }
    function sheen() {
      E.sheen.animate([{ transform: 'translateX(-60px)', opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'translateX(230px)', opacity: 0 }], { duration: 760, easing: 'ease-in-out' });
    }
    function drawCrack(i, delay, dur = 220) {
      E.cracks.querySelectorAll(`.crk[data-i="${i}"]`).forEach(el => {
        el.setAttribute('stroke-dashoffset', '0');
        if (!S.rm) el.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: dur, delay, easing: 'ease-out', fill: 'backwards' });
      });
    }
    function cubesIn(anim) {
      E.cubes.innerHTML = CUBES.map(([x, y, sz, rot]) => `<g transform="translate(${x} ${y})"><g class="cb"><g transform="rotate(${rot})"><rect x="${-sz / 2}" y="${-sz / 2}" width="${sz}" height="${sz}" rx="${f(sz * .2)}" fill="url(#iceG)" stroke="#fff" stroke-width="1.6"/><path d="M${f(-sz * .28)},${f(-sz * .16)} l${f(sz * .24)},${f(-sz * .12)}" stroke="#fff" stroke-width="${f(sz * .13)}" stroke-linecap="round" opacity=".85"/></g></g></g>`).join('');
      if (!anim) return;
      E.cubes.querySelectorAll('.cb').forEach((el, i) => {
        const [x, y] = CUBES[i], dx = CX - x, dy = CY - y;
        el.style.transformBox = 'fill-box'; el.style.transformOrigin = 'center';
        el.animate([{ transform: `translate(${dx}px, ${dy}px) rotate(0deg) scale(.6)`, opacity: 0 }, { transform: `translate(${f(dx * .45)}px, ${f(dy * .45 - 70)}px) rotate(${i % 2 ? 170 : -170}deg)`, opacity: 1, offset: .5 },
          { transform: `translate(0px, -7px) rotate(${i % 2 ? 340 : -340}deg)`, offset: .82 }, { transform: `translate(0px, 0px) rotate(${i % 2 ? 360 : -360}deg)` }],
          { duration: 820 + i * 70, easing: 'ease-out', fill: 'backwards' });
      });
    }
    function shatter() {
      E.chunks.innerHTML = blk.shards.map(p => `<g class="ch"><polygon points="${pts(p.map(q => q.map(f)))}" fill="url(#iceG)" stroke="#fff" stroke-width="2" stroke-linejoin="round" opacity=".92"/></g>`).join('');
      const r = C.rng(blk.seed + 5);
      E.chunks.querySelectorAll('.ch').forEach((el, i) => {
        const p = blk.shards[i], cx = p.reduce((a, q) => a + q[0], 0) / p.length, cy = p.reduce((a, q) => a + q[1], 0) / p.length;
        let dx = cx - CX, dy = cy - CY; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
        const sp = 90 + r() * 100, rot = (r() - .5) * 420;
        el.style.transformBox = 'fill-box'; el.style.transformOrigin = 'center';
        el.animate([{ transform: 'translate(0px, 0px) rotate(0deg)', opacity: 1 }, { transform: `translate(${f(dx * sp * .55)}px, ${f(dy * sp * .55 - 55)}px) rotate(${f(rot * .5)}deg)`, opacity: 1, offset: .45 },
          { transform: `translate(${f(dx * sp)}px, ${f(dy * sp + 120)}px) rotate(${f(rot)}deg) scale(.5)`, opacity: 0 }],
          { duration: 950, easing: 'cubic-bezier(.25,.6,.6,1)', fill: 'forwards' }).onfinish = () => el.remove();
      });
    }
    // Where the words above the picture sit, in the picture's own units.
    function askPoint() {
      const sr = svg.getBoundingClientRect(), sd = Math.min(sr.width, sr.height), x0 = sr.left + (sr.width - sd) / 2, y0 = sr.top + sr.height - sd, ar = askEl.getBoundingClientRect();
      return { x: f((ar.left + ar.width / 2 - x0) * 300 / sd), y: f((ar.top + ar.height / 2 - y0) * 300 / sd) };
    }
    // The gift flies up to the words and opens there. It grows to about the words' height.
    function giftAt() {
      const to = askPoint(), sd = Math.min(svg.getBoundingClientRect().width, svg.getBoundingClientRect().height);
      const k = clamp(geo.askH * 300 / sd * .8 / 38, .9, 2.6);
      return { x: to.x, y: f(to.y + 6 * k), k: f(k * 100) / 100 };
    }
    function flyGift() {
      const to = giftAt(), g = svgEl('g', { id: 'flyGift' });
      g.innerHTML = GIFT;
      E.fx.appendChild(g);
      g.style.transform = `translate(${to.x}px, ${to.y}px) scale(${to.k})`;
      g.animate([{ transform: 'translate(214px, 98px) rotate(10deg) scale(1)' }, { transform: `translate(${f((214 + to.x) / 2 + 20)}px, ${f(Math.min(98, to.y) - 30)}px) rotate(-25deg) scale(${f(to.k * .8)})`, offset: .55 },
        { transform: `translate(${to.x}px, ${to.y}px) rotate(6deg) scale(${f(to.k * 1.05)})`, offset: .85 }, { transform: `translate(${to.x}px, ${to.y}px) rotate(0deg) scale(${to.k})` }],
        { duration: 900, easing: 'cubic-bezier(.3,.6,.4,1)' });
    }
    function popGift() {
      const g = E.fx.querySelector('#flyGift');
      if (!g) return;
      const to = giftAt();
      g.animate([{ transform: `translate(${to.x}px, ${to.y}px) scale(${to.k})`, opacity: 1 }, { transform: `translate(${to.x}px, ${to.y}px) scale(${f(to.k * 1.7)})`, opacity: 0 }], { duration: 320, easing: 'ease-out', fill: 'forwards' }).onfinish = () => g.remove();
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; sparkle(to.x + Math.cos(a) * 22 * to.k, to.y + Math.sin(a) * 14 * to.k, 4 + 2 * to.k, i * 30, 'var(--spark)'); }
    }
    function achoo() {
      const nose = CR[blk.kind].nose, nx = AW.x + nose[0] * AW.k, ny = AW.y + nose[1] * AW.k;
      const g = svgEl('g', { transform: 'translate(150 52)' });
      g.innerHTML = `<g class="ach"><ellipse cx="0" cy="0" rx="70" ry="24" fill="#fff" stroke="var(--ice-2)" stroke-width="2.5"/><text x="0" y="1" text-anchor="middle" dominant-baseline="central" font-size="29" font-weight="900" fill="#1b4b78" style="font-family:var(--font)">${esc(t('frozenSurprise.achoo'))}</text></g>`;
      E.fx.appendChild(g);
      const len = g.querySelector('text').getComputedTextLength();
      g.querySelector('ellipse').setAttribute('rx', f(Math.max(50, len / 2 + 22)));
      const a = g.firstChild;
      a.style.transformBox = 'fill-box'; a.style.transformOrigin = 'center';
      a.animate([{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.15)', opacity: 1, offset: .2 }, { transform: 'scale(1)', opacity: 1, offset: .32 }, { transform: 'scale(1)', opacity: 1, offset: .8 }, { transform: 'translateY(-10px) scale(1.04)', opacity: 0 }],
        { duration: 1600, easing: 'ease-out', fill: 'forwards' }).onfinish = () => g.remove();
      const r = C.rng(blk.seed + 9);
      for (let i = 0; i < 11; i++) {
        const c = svgEl('circle', { cx: f(nx), cy: f(ny), r: f(2.5 + r() * 3.5), fill: '#fff', stroke: 'var(--ice-2)', 'stroke-width': '1' });
        E.fx.appendChild(c);
        const ang = -Math.PI / 2 + (r() - .5) * 2.6, d = 40 + r() * 55;
        c.animate([{ transform: 'translate(0px, 0px)', opacity: 1 }, { transform: `translate(${f(Math.cos(ang) * d)}px, ${f(Math.sin(ang) * d)}px)`, opacity: 0 }], { duration: 700 + r() * 350, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' }).onfinish = () => c.remove();
      }
    }

    function stepTo(o) {
      stopAll();
      const c = S.count, st = artState(c);
      setArt(st);
      setCracks(st === 'peek' ? 1 : 0);
      setFrost(c);
      setTexts(false);
      if (S.rm) { setR(targetR(c)); setBlur(targetB(c)); (o.dir > 0 ? tink : creep)(1); C.busy(80); return; }
      tweenTo(rCur, targetR(c), o.dir > 0 ? 650 : 450, setR);
      tweenTo(blurCur, targetB(c), 650, setBlur);
      if (o.dir > 0) {
        rimSparkles(targetR(c), 8); sheen(); tink(1 + c * .015);
        if (st === 'peek') { drawCrack(0, 280, 260); crackSnd(.28); }
      } else creep();
      C.busy(650);
    }

    // ---- The goal: the frost clears, the ice cracks and shatters, and the thing inside wakes up ----
    async function finale() {
      const g = C.gen();
      if (S.rm) { drawStatic(); chime(); C.showAgain(0); return; }
      stopAll();
      // Any later redraw, from a step, theme, size, or Reduce motion, ends this wake-up.
      const my = epoch, gone = () => g !== C.gen() || my !== epoch;
      revealed = false; awake = false;
      C.busy(4800);
      setTexts(false);
      setArt('peek'); setCracks(1); setFrost(S.goal - 1);
      rimSparkles(rCur + 24, 12);
      [2349, 2637, 3136].forEach((fq, i) => Snd.bell(fq, { at: i * .06, vol: .03, dur: .6 }));
      tweenTo(E.frost.getAttribute('opacity') * 1, 0, 420, v => E.frost.setAttribute('opacity', v.toFixed(3)));
      await Promise.all([tweenTo(rCur, 200, 420, setR), tweenTo(blurCur, 0, 420, setBlur)]);
      if (gone()) return;
      // The cracks run.
      for (let i = 1; i < CRACKS.length; i++) { drawCrack(i, (i - 1) * 110, 200); crackSnd((i - 1) * .11); }
      E.block.animate([0, -2, 2, -3, 3, -2, 1, 0].map(d => ({ transform: `translateX(${d}px)` })), { duration: 540, easing: 'linear' });
      await sleep(580);
      if (gone()) return;
      // Smash.
      awake = true;
      crash();
      E.block.style.display = 'none'; E.shade.style.display = 'none';
      shatter();
      cubesIn(true);
      askEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' });
      const gift = !!C.prize();
      if (gift) flyGift();
      setPalArt('peek');
      E.pal.setAttribute('filter', 'url(#warm)');
      E.warmM.setAttribute('values', tintM(.55));
      E.pal.style.display = '';
      E.palPose.style.transform = AWAKE_T;
      E.palPose.animate([{ transform: FROZEN_T }, { transform: 'translate(147px, 160px) scale(1.18)', offset: .35 }, { transform: 'translate(150px, 204px) scale(1.36, 1.2)', offset: .78 }, { transform: AWAKE_T }],
        { duration: 700, easing: 'cubic-bezier(.4,0,.6,1)' });
      tweenTo(.55, 0, 900, v => E.warmM.setAttribute('values', tintM(v)), C.ease.inOut).then(ok => { if (ok && !gone()) E.pal.removeAttribute('filter'); });
      await sleep(720);
      if (gone()) return;
      // Brrr.
      brrr();
      E.palIn.animate([0, -4, 4, -4, 4, -3, 3, -2, 2, 0].map(d => ({ transform: `translateX(${d}px)` })), { duration: 520, easing: 'linear' });
      await sleep(560);
      if (gone()) return;
      // Eyes open. Achoo!
      setPalArt('awake');
      achooSnd();
      E.palIn.animate([{ transform: 'none' }, { transform: 'rotate(-8deg) scale(1.03, .95)', offset: .45 }, { transform: 'rotate(6deg) scale(.96, 1.06)', offset: .6 }, { transform: 'none' }], { duration: 820, easing: 'ease-in-out' });
      await sleep(360);
      if (gone()) return;
      achoo();
      await sleep(860);
      if (gone()) return;
      // Its name, and the prize.
      revealed = true;
      if (gift) popGift();
      setTexts(true);
      E.sparks.style.display = '';
      E.sparks.querySelectorAll('g').forEach((el, i) => el.firstChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: i * 60, fill: 'backwards' }));
      E.palIn.animate([{ transform: 'none' }, { transform: 'translateY(-16px) scale(.97, 1.05)', offset: .4 }, { transform: 'translateY(2px) scale(1.04, .96)', offset: .75 }, { transform: 'none' }], { duration: 560, easing: 'ease-out' });
      chime();
      C.showAgain(450);
    }

    // ---- Layout ----
    function buildFlakes(w, hh) {
      flakes.setAttribute('viewBox', `0 0 ${w} ${hh}`);
      const r = C.rng(91), n = Math.round(clamp(w * hh / 9000, 8, 46)), k = clamp(Math.min(w, hh) / 420, .6, 2.2);
      let o = '';
      for (let i = 0; i < n; i++) {
        const x = r() * w, y = r() * hh, rad = (1.4 + r() * 2.6) * k, d = 7 + r() * 9;
        o += `<g class="flk" style="--a:${Math.round(-y - 10)}px;--b:${Math.round(hh - y + 10)}px;--dx:${Math.round((r() - .5) * 40)}px;--d:${d.toFixed(1)}s;--dl:${(-r() * d).toFixed(1)}s"><circle cx="${f(x)}" cy="${f(y)}" r="${f(rad)}"/></g>`;
      }
      flakes.innerHTML = o;
    }
    function layout(w, hh) {
      geo.w = w; geo.h = hh;
      geo.rowH = Math.round(clamp(hh * .12, 18, 86));
      geo.askH = Math.round(clamp(hh * .11, 17, 76));
      const pad = Math.round(clamp(hh * .02, 2, 12));
      geo.sceneTop = pad + geo.askH;
      geo.sceneH = hh - geo.sceneTop - geo.rowH;
      geo.S = Math.min(w, geo.sceneH);
      const extra = geo.sceneH - geo.S;
      scene.style.top = geo.sceneTop + 'px'; scene.style.height = geo.sceneH + 'px';
      Object.assign(askEl.style, { top: (pad + extra * .5) + 'px', height: geo.askH + 'px', left: '10px', right: '10px' });
      row.style.top = (geo.sceneTop + geo.sceneH) + 'px'; row.style.height = geo.rowH + 'px';
      const snowH = geo.rowH + geo.S * 38 / 300, rv = Math.min(snowH * .5, 46);
      snow.style.height = snowH + 'px';
      snow.style.borderRadius = `50% 50% 0 0 / ${f(rv)}px ${f(rv)}px 0 0`;
      hills.style.bottom = (snowH - 4) + 'px';
      hills.style.height = clamp(geo.S * .22, 16, 160) + 'px';
      const { btn } = btnSize();
      win.style.setProperty('--btn-bottom', Math.max(0, (geo.rowH - btn) / 2) + 'px');
      buildFlakes(w, hh);
      drawStatic();
    }

    return {
      round: newBlock,
      layout,
      render(o) {
        if (o.reason === 'again') {
          drawStatic();
          if (!S.rm) {
            C.busy(950);
            E.block.animate([{ transform: 'translateY(-340px)' }, { transform: 'translateY(0px)', offset: .6, easing: 'ease-out' }, { transform: 'translateY(-12px)', offset: .78, easing: 'ease-in' }, { transform: 'translateY(0px)' }], { duration: 900, easing: 'ease-in' });
            E.shade.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'none', offset: .6 }, { opacity: 1, transform: 'none' }], { duration: 900 });
            E.shade.style.transformBox = 'fill-box'; E.shade.style.transformOrigin = 'center';
            const g = C.gen();
            setTimeout(() => { if (!S.rm && g === C.gen()) { thunk(); for (let i = 0; i < 6; i++) sparkle(60 + i * 36, 262, 5, i * 30); } }, 540);
          }
          return;
        }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { finale(); return; }
        if (o.dir < 0 && o.from === S.goal) { drawStatic(); creep(); C.busy(200); return; }
        stepTo(o);
      },
      bump(dir) {
        if (!awake || S.rm || dir < 0) return;
        E.palIn.animate([{ transform: 'none' }, { transform: 'translateY(-16px) scale(.97, 1.05)', offset: .4 }, { transform: 'none' }], { duration: 440, easing: 'ease-out' });
        Snd.tone({ f: 1300, f2: 1900, dur: .12, vol: .05 });
      },
      theme() { drawStatic(); },
      motion() { drawStatic(); },
      state() { return { kind: blk && blk.kind, awake, revealed, art: awake ? palNow : artNow, R: Math.round(rCur), blur: +blurCur.toFixed(2), ask: askEl.textContent, row: count.hidden ? '' : count.textContent }; }
    };
  }
});
