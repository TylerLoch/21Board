/*
 * Egg hatch.
 * Tap the window for one step. Each step cracks the egg a little. One step before the goal, an eye peeks out.
 * At the goal it hatches, wears its shell as a hat, and waits for a name. New egg puts it on the class's shelf.
 */
Carrots.mode({
  key: 'egg-hatch',
  again: 'eggHatch.newEgg',
  banner: true,
  css: `
    /* ---- Egg hatch ---- */
    :root {
      --sky-1: #fffaf0; --sky-2: #f3eadb; --glow: #ffe9a8; --egg-1: #fffdf7; --egg-2: #f7ecd6; --egg-3: #e4d0a8; --egg-edge: #b99a63;
      --crack: #6a4d27; --hole: #2a1d10; --nest-1: #c79656; --nest-2: #a8773d; --nest-3: #e0b979; --nest-4: #8b5f2d; --nest-base: #9a6c36;
      --inside: #d8c49a; --count: #6b5a43; --tag-line: #b9a27c; --tag-text: #3b2f22;
      --wood-top: #e0b37b; --wood: #c8945a; --wood-front: #b07e44; --wood-grain: rgba(110, 70, 30, .22); --wood-shadow: rgba(80, 50, 20, .25); --shelf-name: #fffaf0;
    }
    :root[data-dark="1"] {
      --sky-1: #2a2621; --sky-2: #171513; --glow: #5a4521; --egg-1: #f4ead6; --egg-2: #e6d6b6; --egg-3: #c9b28a; --egg-edge: #8f7546;
      --crack: #4a3519; --hole: #140d06; --nest-1: #8d6a3e; --nest-2: #74552f; --nest-3: #a5814f; --nest-4: #5c4021; --nest-base: #684b29;
      --inside: #a8936b; --count: #cdbb9c; --tag-line: #8a7656; --tag-text: #f5ead6;
      --wood-top: #94704a; --wood: #7a5b39; --wood-front: #5f452a; --wood-grain: rgba(0, 0, 0, .25); --wood-shadow: rgba(0, 0, 0, .45); --shelf-name: #f5ead6;
    }
    #win { background: radial-gradient(120% 90% at 50% 38%, var(--sky-1), var(--sky-2)); }
    #scene { position: absolute; left: 0; right: 0; top: 0; transform-origin: 50% 100%; }
    #egg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
    #row { position: absolute; left: 0; right: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
    #count {
      box-sizing: border-box; height: 100%; display: flex; align-items: center; justify-content: center; white-space: nowrap;
      font-weight: 800; color: var(--count); font-variant-numeric: tabular-nums; letter-spacing: -.01em; overflow: hidden;
    }
    #name {
      pointer-events: auto; box-sizing: border-box; height: 88%; text-align: center; font-weight: 800; color: var(--tag-text);
      background: transparent; border: 2px dashed var(--tag-line); border-radius: 999px; padding: 0 .5em; outline: none;
      user-select: text; -webkit-user-select: text; cursor: text;
    }
    #name:not(:placeholder-shown) { border-color: transparent; }
    #name:focus { border-color: var(--accent); border-style: solid; background: color-mix(in srgb, var(--bg) 70%, transparent); }
    #name::placeholder { color: var(--tag-line); font-weight: 700; }
    #name[hidden], #count[hidden] { display: none; }
    #name.show { animation: tagIn .5s cubic-bezier(.2, .9, .3, 1.2) both; }
    @keyframes tagIn { from { opacity: 0; transform: scale(.7); } to { opacity: 1; transform: none; } }
    #shelf { position: absolute; left: 0; right: 0; bottom: 0; width: 100%; overflow: visible; }
  
    .crk { fill: none; stroke: var(--crack); stroke-width: 2.8; stroke-linecap: round; stroke-linejoin: round; transition: stroke-dashoffset .45s cubic-bezier(.3, .7, .3, 1); }
    .crk.hi { stroke: #fff; stroke-width: 1.2; opacity: .55; }
    body.rm .crk, body.rm .hole { transition: none; }
    .hole { transition: opacity .3s, transform .3s; transform-box: fill-box; transform-origin: center; }
    .peek { transform-box: fill-box; transform-origin: center; animation: peekBlink 4.2s infinite; }
    .peek .pupil { animation: look 3.4s ease-in-out infinite; }
    @keyframes peekBlink { 0%, 90%, 100% { transform: scaleY(1); } 94% { transform: scaleY(.08); } }
    @keyframes look { 0%, 18% { transform: translate(-2.6px, .4px); } 34%, 58% { transform: translate(2.6px, -.6px); } 74%, 100% { transform: translate(-2.6px, .4px); } }
    .cre-art { transform-box: fill-box; transform-origin: 50% 100%; animation: breathe 3.2s ease-in-out infinite alternate; }
    @keyframes breathe { from { transform: scale(1, 1); } to { transform: scale(1.015, .985); } }
    .eye { transform-box: fill-box; transform-origin: center; animation: blink 5.5s infinite; }
    .eye.e2 { animation-delay: .03s; }
    @keyframes blink { 0%, 93%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.1); } }
    .twinkle { transform-box: fill-box; transform-origin: center; animation: twinkle 2.4s ease-in-out infinite; }
    @keyframes twinkle { 0%, 100% { transform: scale(.55); opacity: .5; } 50% { transform: scale(1); opacity: 1; } }
    .bulb { animation: bulb 1.6s steps(2) infinite; }
    @keyframes bulb { 50% { opacity: .45; } }
    body.rm .peek, body.rm .peek .pupil, body.rm .cre-art, body.rm .eye, body.rm .twinkle, body.rm .bulb { animation: none; }
    #topPiece { transform-box: view-box; transform-origin: 150px 100px; }
    #eggAll { transform-box: view-box; transform-origin: 150px 262px; }
    .cre-in { transform-box: fill-box; transform-origin: 50% 100%; }
  `,
  html: `
    <div id="scene">
      <svg id="egg" viewBox="0 -12 300 306" preserveAspectRatio="xMidYMid meet" aria-hidden="true"></svg>
    </div>
    <div id="row"><div id="count"></div><input id="name" class="nostep" type="text" maxlength="14" autocomplete="off" spellcheck="false" hidden></div>
    <svg id="shelf" aria-hidden="true"></svg>
  `,
  start(C) {
    'use strict';
    const { S, t, h, s, clamp, sleep } = C;

    // ---- The pets. Each is drawn around (0, 0), feet near y = 62. "top" is where its head ends, for the shell hat. ----
    const eye = (x, y, k = 1, cls = '') => `<g class="eye ${cls}"><ellipse cx="${x}" cy="${y}" rx="${8.5 * k}" ry="${10.5 * k}" fill="#1d1b2b"/><circle cx="${x + 3 * k}" cy="${y - 4 * k}" r="${3.2 * k}" fill="#fff"/><circle cx="${x - 2.4 * k}" cy="${y + 3.6 * k}" r="${1.5 * k}" fill="#fff"/></g>`;
    const eyes = (dx, y, k) => eye(-dx, y, k) + eye(dx, y, k, 'e2');
    const cheeks = (dx, y, c = '#ff8fa8') => `<ellipse cx="${-dx}" cy="${y}" rx="9" ry="6" fill="${c}" opacity=".55"/><ellipse cx="${dx}" cy="${y}" rx="9" ry="6" fill="${c}" opacity=".55"/>`;
    const mirror = svg => svg + `<g transform="scale(-1 1)">${svg}</g>`;
    const PETS = {
      chick: { top: -50, hint: '#e9b200', art: () =>
        mirror('<ellipse cx="-55" cy="20" rx="14" ry="25" fill="#f2c021" transform="rotate(22 -55 20)"/>') +
        '<ellipse cx="0" cy="8" rx="60" ry="58" fill="#ffd43f"/><ellipse cx="-16" cy="-22" rx="28" ry="17" fill="#fff6c2" opacity=".55"/>' +
        '<path d="M-6,-48 C-12,-68 -2,-74 2,-60 C5,-76 16,-70 8,-49" fill="#ffd43f" stroke="#efb300" stroke-width="2.5" stroke-linejoin="round"/>' +
        mirror('<path d="M-22,62 l-9,9 M-22,62 l0,12 M-22,62 l9,9" stroke="#ff8c1a" stroke-width="4.5" stroke-linecap="round"/>') +
        eyes(20, -8) + cheeks(36, 12) +
        '<path d="M-11,7 Q0,0 11,7 L0,22 Z" fill="#ff8c1a"/><path d="M-11,7 Q0,12 11,7" stroke="#d96d08" stroke-width="2" fill="none"/>' },
      dragon: { top: -58, hint: '#3fa552', art: () =>
        mirror('<path d="M-42,-6 C-92,-44 -104,8 -84,26 C-76,14 -66,26 -58,16 C-52,22 -46,14 -44,8 Z" fill="#8a6cd8"/><path d="M-50,-2 L-86,-26 M-52,6 L-80,6" stroke="#6f52bd" stroke-width="2.5"/>') +
        mirror('<path d="M-30,-46 L-40,-76 L-16,-54 Z" fill="#fff1c9" stroke="#e2cd98" stroke-width="2" stroke-linejoin="round"/>') +
        '<path d="M-9,-58 L0,-72 L9,-58 Z" fill="#3fa552"/>' +
        '<ellipse cx="0" cy="6" rx="56" ry="62" fill="#5cc46b"/><ellipse cx="0" cy="28" rx="34" ry="36" fill="#d2f5ae"/>' +
        '<path d="M-25,16 Q0,22 25,16 M-29,30 Q0,36 29,30 M-27,44 Q0,50 27,44" stroke="#a5d985" stroke-width="3" fill="none" stroke-linecap="round"/>' +
        eyes(21, -18) + cheeks(36, -2, '#ff9b9b') +
        '<circle cx="-7" cy="0" r="2.6" fill="#2f7f3c"/><circle cx="7" cy="0" r="2.6" fill="#2f7f3c"/>' +
        '<path d="M-16,9 Q0,21 16,9" stroke="#2f7f3c" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M7,13.5 L10,20 L12.5,12.5 Z" fill="#fff"/>' +
        mirror('<ellipse cx="-26" cy="66" rx="15" ry="8" fill="#3fa552"/>') },
      owl: { top: -58, hint: '#7d6bc4', art: () =>
        mirror('<path d="M-46,-38 L-58,-74 L-24,-52 Z" fill="#7d6bc4"/>') +
        '<path d="M-54,-28 C-62,30 -50,66 0,66 C50,66 62,30 54,-28 C48,-62 -48,-62 -54,-28Z" fill="#7d6bc4"/>' +
        mirror('<path d="M-53,-2 C-72,22 -64,50 -42,58 C-47,36 -45,16 -53,-2Z" fill="#6655ad"/>') +
        '<ellipse cx="0" cy="34" rx="31" ry="28" fill="#bcb0f0"/><path d="M-15,22 l4.5,5 l4.5,-5 M6,22 l4.5,5 l4.5,-5 M-4.5,36 l4.5,5 l4.5,-5" stroke="#8f80d8" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<circle cx="-22" cy="-20" r="22" fill="#f1edff"/><circle cx="22" cy="-20" r="22" fill="#f1edff"/>' +
        eyes(22, -20, 1.15) +
        '<path d="M-7,-5 L7,-5 L0,9 Z" fill="#f2a93b"/>' +
        mirror('<path d="M-20,64 l-5,7 M-16,64 l0,8 M-12,64 l5,7" stroke="#f2a93b" stroke-width="4" stroke-linecap="round"/>') },
      dino: { top: -58, hint: '#ff8a5c', art: () =>
        '<g fill="#ff8a5c"><path d="M-46,-30 L-60,-48 L-34,-44 Z"/><path d="M-30,-50 L-34,-74 L-12,-58 Z"/><path d="M-8,-60 L0,-84 L10,-60 Z"/><path d="M14,-58 L34,-74 L30,-50 Z"/><path d="M34,-44 L60,-48 L46,-30 Z"/></g>' +
        '<ellipse cx="0" cy="4" rx="58" ry="62" fill="#3cc4b4"/><ellipse cx="0" cy="32" rx="36" ry="30" fill="#c2f3ea"/>' +
        mirror('<ellipse cx="-46" cy="24" rx="8" ry="13" fill="#34b0a2" transform="rotate(32 -46 24)"/>') +
        eyes(21, -18) +
        '<path d="M-23,2 Q0,30 23,2 Z" fill="#1f6f66"/><path d="M-9,13 Q0,23 9,13 Q0,17 -9,13" fill="#ff8fa3"/>' +
        '<g fill="#2aa597"><circle cx="-36" cy="-2" r="2.2"/><circle cx="-41" cy="-8" r="2"/><circle cx="-31" cy="-9" r="1.8"/><circle cx="36" cy="-2" r="2.2"/><circle cx="41" cy="-8" r="2"/><circle cx="31" cy="-9" r="1.8"/></g>' +
        mirror('<ellipse cx="-24" cy="64" rx="15" ry="8" fill="#2aa597"/>') },
      penguin: { top: -60, hint: '#34476a', art: () =>
        mirror('<path d="M-50,-2 C-76,18 -72,42 -56,46 Z" fill="#22304a"/>') +
        '<ellipse cx="0" cy="4" rx="56" ry="64" fill="#2b3a55" stroke="rgba(255,255,255,.18)" stroke-width="2"/>' +
        '<ellipse cx="0" cy="28" rx="38" ry="37" fill="#fff"/>' +
        '<path d="M0,-24 C-10,-46 -46,-44 -42,-16 C-40,4 -18,10 0,8 C18,10 40,4 42,-16 C46,-44 10,-46 0,-24Z" fill="#fff"/>' +
        eyes(18, -18, .9) + cheeks(30, -2) +
        '<path d="M-9,-4 L9,-4 L0,9 Z" fill="#ffa53a"/>' +
        mirror('<ellipse cx="-20" cy="67" rx="14" ry="6.5" fill="#ffa53a"/>') },
      axolotl: { top: -54, hint: '#ff6f9a', art: () =>
        mirror('<g fill="#ff6f9a"><path d="M-46,-34 C-66,-58 -84,-52 -78,-42 C-72,-38 -60,-34 -50,-26Z"/><path d="M-52,-18 C-80,-26 -90,-14 -82,-8 C-74,-6 -64,-10 -54,-8Z"/><path d="M-52,-2 C-76,4 -80,18 -72,20 C-64,18 -58,10 -52,6Z"/></g>') +
        '<ellipse cx="0" cy="4" rx="60" ry="58" fill="#ffb3c7"/><ellipse cx="0" cy="30" rx="34" ry="26" fill="#ffd9e3"/>' +
        '<g fill="#ff97b3"><circle cx="-30" cy="-30" r="3"/><circle cx="24" cy="-36" r="2.6"/><circle cx="36" cy="-22" r="2"/><circle cx="-40" cy="-16" r="2"/></g>' +
        eye(-27, -12, .72) + eye(27, -12, .72, 'e2') + cheeks(40, 4) +
        '<path d="M-26,4 Q0,22 26,4" stroke="#c2456b" stroke-width="3.6" fill="none" stroke-linecap="round"/>' +
        mirror('<ellipse cx="-46" cy="32" rx="9" ry="12" fill="#ff9fb8" transform="rotate(28 -46 32)"/>') +
        mirror('<ellipse cx="-22" cy="62" rx="14" ry="7" fill="#ff9fb8"/>') },
      octopus: { top: -66, hint: '#a66bd6', art: () =>
        '<g fill="none" stroke="#a66bd6" stroke-width="15" stroke-linecap="round"><path d="M-40,26 C-62,46 -42,66 -62,72"/><path d="M-20,32 C-26,56 -12,64 -24,76"/><path d="M0,34 C4,54 -6,64 4,78"/><path d="M20,32 C26,56 12,64 24,76"/><path d="M40,26 C62,46 42,66 62,72"/></g>' +
        '<g fill="#e3c5fa"><circle cx="-54" cy="56" r="2.8"/><circle cx="-22" cy="56" r="2.8"/><circle cx="2" cy="58" r="2.8"/><circle cx="22" cy="56" r="2.8"/><circle cx="54" cy="56" r="2.8"/></g>' +
        '<path d="M-56,22 C-64,-40 -30,-68 0,-68 C30,-68 64,-40 56,22 C40,40 -40,40 -56,22Z" fill="#a66bd6"/>' +
        '<g fill="#c39af0"><circle cx="-28" cy="-44" r="6"/><circle cx="30" cy="-40" r="4.5"/><circle cx="12" cy="-56" r="3.5"/><circle cx="-42" cy="-20" r="3.5"/></g>' +
        eyes(21, -10, 1.1) + cheeks(38, 8) +
        '<path d="M-10,12 Q0,20 10,12" stroke="#5c2f86" stroke-width="3.4" fill="none" stroke-linecap="round"/>' },
      robot: { top: -66, hint: '#7a8a99', art: () =>
        '<line x1="0" y1="-60" x2="0" y2="-78" stroke="#8a99a8" stroke-width="4.5"/><circle class="bulb" cx="0" cy="-81" r="7" fill="#ff5c5c"/>' +
        mirror('<rect x="-63" y="-32" width="11" height="24" rx="4" fill="#8a99a8"/>') +
        mirror('<rect x="-57" y="24" width="15" height="32" rx="7.5" fill="#a7b4c1"/>') +
        '<rect x="-40" y="16" width="80" height="48" rx="12" fill="#9eacba"/><path d="M0,47 C-12,38 -8,28 0,34 C8,28 12,38 0,47Z" fill="#ff7b9c"/>' +
        '<circle cx="-28" cy="26" r="2.4" fill="#7a8a99"/><circle cx="28" cy="26" r="2.4" fill="#7a8a99"/>' +
        '<rect x="-54" y="-60" width="108" height="78" rx="18" fill="#c3cdd7"/><rect x="-42" y="-48" width="84" height="54" rx="12" fill="#1d2b36"/>' +
        '<g class="eye"><rect x="-29" y="-36" width="16" height="20" rx="6" fill="#6ff3ff"/></g><g class="eye e2"><rect x="13" y="-36" width="16" height="20" rx="6" fill="#6ff3ff"/></g>' +
        '<path d="M-12,-8 Q0,0 12,-8" stroke="#6ff3ff" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
        mirror('<rect x="-30" y="62" width="20" height="8" rx="4" fill="#7a8a99"/>') }
    };
    const KINDS = Object.keys(PETS), SHELF = 40;

    // ---- The egg ----
    const EGG = 'M150,62 C196,62 228,138 228,186 C228,232 194,262 150,262 C106,262 72,232 72,186 C72,138 104,62 150,62 Z';
    const ZIG = [];
    for (let i = 0, x = 58; x <= 242; i++, x += 12) ZIG.push([x, 132 + (i % 2 ? -8 : 8) + ((i * 7) % 5) - 2]);
    const pts = a => a.map(p => p.join(',')).join(' ');
    const mid = ZIG.findIndex(p => p[0] >= 150);
    // Cracks: [points, from, to] along the egg's progress (0 = whole, 1 = one step from hatching).
    const CRACKS = [
      [ZIG.slice(mid - 1), 0, .42],
      [[[176, 125], [182, 112], [178, 102], [184, 90]], .14, .42],
      [ZIG.slice(0, mid).reverse(), .3, .72],
      [[[126, 139], [120, 156], [128, 170], [124, 184]], .44, .7],
      [[[205, 139], [213, 156], [207, 170]], .56, .82],
      [[[96, 137], [88, 152], [92, 164]], .66, .9],
      [[[160, 96], [150, 88]], .9, 1], [[[178, 106], [188, 114]], .9, 1], [[[166, 112], [160, 122]], .9, 1]
    ];
    const HOLE = (() => { const r = C.rng(7), a = []; for (let i = 0; i < 9; i++) { const ang = i / 9 * Math.PI * 2, rr = 12 + r() * 4; a.push([170 + Math.cos(ang) * rr * 1.1, 101 + Math.sin(ang) * rr]); } return 'M' + pts(a) + 'Z'; })();

    const svg = document.getElementById('egg'), shelfSvg = document.getElementById('shelf');
    const scene = document.getElementById('scene'), row = document.getElementById('row'), count = document.getElementById('count'), nameIn = document.getElementById('name');
    let egg = null;               // { kind, seed }
    let cur = { name: '' };       // the hatched pet's name
    let shelf = [];               // [{ kind, name }]
    let geo = { w: 0, h: 0, shelfH: 0, rowH: 0 }, hatched = false, shiverT = 0;

    function eggBody() {
      const r = C.rng(egg.seed), hint = PETS[egg.kind].hint;
      let spk = '';
      for (let i = 0; i < 44; i++) {
        const x = 76 + r() * 148, y = 66 + r() * 192, rx = 1.6 + r() * 3.6;
        spk += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${(rx * (.6 + r() * .5)).toFixed(1)}" fill="${i % 3 ? hint : '#9b7a4a'}" opacity="${(.22 + r() * .3).toFixed(2)}" transform="rotate(${(r() * 180) | 0} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
      }
      let crk = '';
      CRACKS.forEach((c, i) => {
        crk += `<polyline class="crk hi" data-i="${i}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" points="${pts(c[0].map(p => [p[0] + .8, p[1] + 1.4]))}"/>`;
        crk += `<polyline class="crk" data-i="${i}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" points="${pts(c[0])}"/>`;
      });
      return `<g clip-path="url(#eggClip)">
        <path d="${EGG}" fill="url(#eggShade)"/>${spk}
        <ellipse cx="118" cy="112" rx="20" ry="36" fill="#fff" opacity=".5" transform="rotate(-22 118 112)"/>
        ${crk}
        <g class="hole" opacity="0"><path d="${HOLE}" fill="var(--hole)"/>
          <g class="peek" opacity="0"><ellipse cx="170" cy="102" rx="7.6" ry="7.2" fill="#fff"/><g class="pupil"><circle cx="170" cy="102.5" r="4" fill="#1d1b2b"/><circle cx="171.6" cy="100.8" r="1.3" fill="#fff"/></g></g></g>
        <path d="${EGG}" fill="none" stroke="var(--egg-edge)" stroke-width="7" opacity=".28"/>
      </g>`;
    }
    function nest(front) {
      const r = C.rng(front ? 31 : 17), cols = ['var(--nest-1)', 'var(--nest-2)', 'var(--nest-3)', 'var(--nest-4)'];
      let out = '';
      if (!front) out += '<ellipse cx="150" cy="262" rx="114" ry="24" fill="var(--nest-base)"/>';
      const n = front ? 46 : 30;
      for (let i = 0; i < n; i++) {
        const a = front ? Math.PI * (r() * 1) : Math.PI * (1 + r());
        const cx = 150 + Math.cos(a) * 100 * (.75 + r() * .3), cy = 262 + Math.sin(a) * 20 * (.7 + r() * .5) + (front ? 4 : 0);
        const len = 22 + r() * 30, ang = (r() - .5) * .9, dx = Math.cos(ang) * len / 2, dy = Math.sin(ang) * len / 2;
        out += `<path d="M${(cx - dx).toFixed(1)},${(cy - dy).toFixed(1)} Q${cx.toFixed(1)},${(cy + (r() - .5) * 10).toFixed(1)} ${(cx + dx).toFixed(1)},${(cy + dy).toFixed(1)}" stroke="${cols[i % 4]}" stroke-width="${(3 + r() * 3).toFixed(1)}" fill="none" stroke-linecap="round"/>`;
      }
      if (front) out = `<path d="M38,262 C60,296 240,296 262,262 C250,282 50,282 38,262Z" fill="var(--nest-base)"/>` + out;
      return out;
    }
    function sparkleStar(x, y, r, cls) {
      return `<path class="${cls || ''}" d="M${x},${y - r} Q${x + r * .18},${y - r * .18} ${x + r},${y} Q${x + r * .18},${y + r * .18} ${x},${y + r} Q${x - r * .18},${y + r * .18} ${x - r},${y} Q${x - r * .18},${y - r * .18} ${x},${y - r}Z" fill="#ffd54a"/>`;
    }
    // The pet sits in the bottom of the shell. The top of the shell lands on its head as a hat.
    const CRE_Y = 104, CAP_K = .8;
    const hatDy = kind => +(CRE_Y + PETS[kind].top + 16 - (100 + 32 * CAP_K)).toFixed(1);
    const hatTf = kind => `translate(0px, ${hatDy(kind)}px) rotate(-12deg) scale(${CAP_K})`;
    const SPARKS = [[52, 70, 11], [252, 64, 9], [36, 168, 8], [268, 176, 10], [80, 18, 7], [226, 12, 8], [150, -2, 6], [22, 108, 6], [282, 112, 6]];

    function build() {
      const hatY = hatDy(egg.kind);
      svg.innerHTML = `<defs>
          <radialGradient id="eggShade" cx="40%" cy="30%" r="78%"><stop offset="0" style="stop-color:var(--egg-1)"/><stop offset=".55" style="stop-color:var(--egg-2)"/><stop offset="1" style="stop-color:var(--egg-3)"/></radialGradient>
          <radialGradient id="glowG"><stop offset="0" style="stop-color:var(--glow)" stop-opacity=".95"/><stop offset="1" style="stop-color:var(--glow)" stop-opacity="0"/></radialGradient>
          <clipPath id="eggClip"><path d="${EGG}"/></clipPath>
          <clipPath id="topClip"><polygon points="-60,-200 360,-200 360,${ZIG[ZIG.length - 1][1] + 2} ${pts(ZIG.slice().reverse().map(p => [p[0], p[1] + 2]))} -60,${ZIG[0][1] + 2}"/></clipPath>
          <clipPath id="botClip"><polygon points="-60,${ZIG[0][1]} ${pts(ZIG)} 360,${ZIG[ZIG.length - 1][1]} 360,400 -60,400"/></clipPath>
          <g id="capArt"><g clip-path="url(#topClip)"><path d="${EGG}" fill="url(#eggShade)"/><g fill="#b59864" opacity=".35"><circle cx="128" cy="96" r="3"/><circle cx="160" cy="80" r="2.4"/><circle cx="182" cy="112" r="3.2"/><circle cx="110" cy="122" r="2.2"/><circle cx="146" cy="116" r="2"/></g><path d="${EGG}" fill="none" stroke="var(--egg-edge)" stroke-width="7" opacity=".28"/></g></g>
        </defs>
        <ellipse id="glow" cx="150" cy="170" rx="150" ry="140" fill="url(#glowG)" opacity=".7"/>
        <ellipse cx="150" cy="276" rx="128" ry="16" fill="#000" opacity=".1"/>
        <g id="nestBack">${nest(false)}</g>
        <g id="eggAll">
          <g id="inside" opacity="0"><ellipse cx="150" cy="134" rx="64" ry="11" fill="var(--inside)"/><ellipse cx="150" cy="137" rx="56" ry="7" fill="#000" opacity=".12"/></g>
          <g id="cre" transform="translate(150 ${CRE_Y})" style="display:none"><g class="cre-in"><g class="cre-art">${PETS[egg.kind].art()}</g></g></g>
          <g id="bot"><g clip-path="url(#botClip)">${eggBody()}</g></g>
          <g id="topPiece"><g clip-path="url(#topClip)">${eggBody()}</g></g>
        </g>
        <g id="nestFront">${nest(true)}</g>
        <g id="sparks" style="display:none">${SPARKS.map((p, i) => sparkleStar(p[0], p[1], p[2], 'twinkle')).join('')}</g>`;
      svg.querySelectorAll('#sparks .twinkle').forEach((el, i) => { el.style.animationDelay = (i * 0.27).toFixed(2) + 's'; });
      svg.dataset.hat = hatY;
    }
    const $$ = sel => svg.querySelectorAll(sel);
    // What the class keeps: its shelf, and the name typed for the pet that's out now.
    function readKept() {
      const k = C.kept(), name = v => (typeof v === 'string' ? v.slice(0, 14) : '');
      shelf = (Array.isArray(k.shelf) ? k.shelf : []).filter(p => p && KINDS.includes(p.kind)).slice(-SHELF).map(p => ({ kind: p.kind, name: name(p.name) }));
      cur = { name: k.run === C.seed(9) ? name(k.name) : '' };
    }
    // This round's egg. A surprise is a pet that isn't on the shelf yet.
    function newEgg() {
      readKept();
      egg = { kind: C.pick('pet', KINDS, shelf.map(p => p.kind)), seed: C.seed(1) };
      build();
    }

    // ---- Drawing the egg at a count ----
    const prog = () => S.goal <= 1 ? 1 : Math.min(1, S.count / (S.goal - 1));
    function setCracks(p) {
      CRACKS.forEach((c, i) => {
        const f = S.count === 0 ? 0 : clamp((p - c[1]) / (c[2] - c[1]), 0, 1);
        $$(`.crk[data-i="${i}"]`).forEach(el => el.setAttribute('stroke-dashoffset', String(1 - f)));
      });
      const oneLeft = S.count === S.goal - 1 && S.count > 0, holeOn = S.count > 0 && (oneLeft || p >= .8);
      $$('.hole').forEach(el => { el.setAttribute('opacity', holeOn ? '1' : '0'); el.style.transform = holeOn && !oneLeft ? 'scale(.62)' : ''; });
      $$('.peek').forEach(el => el.setAttribute('opacity', oneLeft ? '1' : '0'));
    }
    function setHatched(on) {
      hatched = on;
      const top = svg.querySelector('#topPiece'), cre = svg.querySelector('#cre'), inside = svg.querySelector('#inside'), sparks = svg.querySelector('#sparks');
      top.getAnimations().forEach(a => a.cancel());
      svg.querySelector('.cre-in').getAnimations().forEach(a => a.cancel());
      top.style.transform = on ? hatTf(egg.kind) : '';
      cre.style.display = on ? '' : 'none';
      inside.setAttribute('opacity', on ? '1' : '0');
      sparks.style.display = on ? '' : 'none';
      svg.querySelector('#glow').setAttribute('opacity', on ? '1' : '.7');
      makeRoom(on, false);
    }
    // The pet steps back a little, so the reward's banner goes over its head.
    function makeRoom(on, slowly) {
      scene.style.transition = slowly && !S.rm ? 'transform .45s ease-in-out' : 'none';
      scene.style.transform = on ? `scale(${1 - geo.bannerH / Math.max(1, geo.sceneH)})` : '';
    }
    function drawStatic() {
      setCracks(prog());
      setHatched(S.count === S.goal);
      syncRow();
      shiver();
    }
    function syncRow() {
      const atGoal = S.count === S.goal;
      const btn = parseFloat(getComputedStyle(document.getElementById('win')).getPropertyValue('--btn')) || 40;
      const side = atGoal ? Math.max(btn, C.againWidth()) + 18 : btn + 14;
      const room = geo.w - side * 2;
      count.hidden = atGoal;
      count.style.maxWidth = Math.max(40, geo.w - (btn + 14) * 2) + 'px';
      count.textContent = t('of', { n: S.count, goal: S.goal });
      if (!atGoal) C.fit(count, geo.rowH * .78, 9);
      const showTag = atGoal && room >= 110 && geo.rowH >= 22 && !(C.locked() && !cur.name);   // (on a locked board, a name only shows)
      nameIn.hidden = !showTag;
      nameIn.placeholder = t('eggHatch.nameMe');
      nameIn.setAttribute('aria-label', t('eggHatch.nameLabel'));
      if (showTag) {
        nameIn.style.width = Math.min(room, geo.rowH * 7) + 'px';
        nameIn.readOnly = C.locked();
        if (document.activeElement !== nameIn) nameIn.value = cur.name;   // (never over someone who's typing)
        fitName();
      }
    }
    // The name tag's letters shrink to fit what is typed, or the hint when it is empty.
    const mctx = document.createElement('canvas').getContext('2d');
    function fitName() {
      const w = parseFloat(nameIn.style.width) || nameIn.clientWidth, str = nameIn.value || nameIn.placeholder;
      mctx.font = `800 100px ${getComputedStyle(document.body).fontFamily}`;
      const per = mctx.measureText(str).width / 100;
      const fs = Math.min(geo.rowH * .52, 46, (w - 12) / (per + 1.05));
      nameIn.style.fontSize = Math.max(9, fs).toFixed(1) + 'px';
    }
    nameIn.addEventListener('input', () => { cur.name = nameIn.value; fitName(); C.keep({ shelf, name: cur.name, run: C.seed(9) }, true); });
    nameIn.addEventListener('keydown', e => { if (e.key === 'Enter') nameIn.blur(); });
    // One step before the goal, the egg shivers now and then.
    function shiver() {
      clearInterval(shiverT);
      if (S.count !== S.goal - 1 || S.count === 0 || S.rm) return;
      shiverT = setInterval(() => {
        if (S.rm || S.count !== S.goal - 1) return clearInterval(shiverT);
        wobble(2.4, 520);
      }, 3800);
    }
    function wobble(deg, dur) {
      const el = svg.querySelector('#eggAll');
      if (!el || S.rm) return;
      el.animate([{ transform: 'rotate(0)' }, { transform: `rotate(${-deg}deg)` }, { transform: `rotate(${deg * .8}deg)` }, { transform: `rotate(${-deg * .45}deg)` }, { transform: 'rotate(0)' }],
        { duration: dur, easing: 'ease-in-out' });
    }
    function flakes(n) {
      if (S.rm) return;
      const r = C.rng((S.count + 3) * 97), p = prog(), g = svg.querySelector('#eggAll');
      const c = CRACKS.filter(c => p >= c[1]).pop() || CRACKS[0];
      const tip = c[0][Math.min(c[0].length - 1, Math.max(0, Math.round((c[0].length - 1) * clamp((p - c[1]) / (c[2] - c[1]), 0, 1))))];
      for (let i = 0; i < n; i++) {
        const f = s('path', { d: `M${tip[0]},${tip[1]} l${3 + r() * 3},${-2 - r() * 2} l${-1 - r() * 3},${4 + r() * 2}Z`, fill: 'var(--egg-1)', stroke: 'var(--egg-3)', 'stroke-width': '.8' });
        g.appendChild(f);
        const dx = (r() - .5) * 60, dy = 70 + r() * 60;
        f.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) rotate(${(r() - .5) * 540}deg)`, opacity: 0 }],
          { duration: 700 + r() * 300, easing: 'cubic-bezier(.4,0,1,1)' }).onfinish = () => f.remove();
        f.style.transformBox = 'fill-box'; f.style.transformOrigin = 'center';
      }
    }

    // ---- Sounds: soft taps, a gentle chime ----
    function tok(k = 1) {
      C.snd.tone({ f: 980 * k, type: 'triangle', dur: .07, vol: .07 });
      C.snd.noise({ freq: 2600, q: 2, dur: .035, vol: .04 });
      C.snd.tone({ f: 860 * k, type: 'triangle', dur: .07, vol: .05, at: .1 });
    }
    function chime() {
      [1046.5, 1318.5, 1568, 2093].forEach((f, i) => C.snd.bell(f, { at: i * .13, vol: .055, dur: 1.6 }));
      C.snd.tone({ f: 1250, f2: 1900, dur: .12, vol: .05, at: .65 });
      C.snd.tone({ f: 1350, f2: 2100, dur: .12, vol: .05, at: .82 });
    }

    // ---- The hatch ----
    async function hatch() {
      const g = C.gen();
      C.busy(2600);
      clearInterval(shiverT);
      setCracks(1);
      const all = svg.querySelector('#eggAll');
      if (S.rm) { setHatched(true); syncRow(); chime(); C.showAgain(0); return; }
      tok(1.1);
      await all.animate([0, -7, 7, -8, 8, -6, 5, 0].map(d => ({ transform: `rotate(${d}deg)` })), { duration: 760, easing: 'ease-in-out' }).finished.catch(() => {});
      if (g !== C.gen()) return;
      const top = svg.querySelector('#topPiece'), cre = svg.querySelector('#cre'), inn = svg.querySelector('.cre-in');
      C.snd.noise({ freq: 1800, q: .8, dur: .12, vol: .07 });
      C.snd.tone({ f: 420, f2: 880, dur: .16, vol: .07 });
      svg.querySelector('#inside').setAttribute('opacity', '1');
      cre.style.display = '';
      const hy = +svg.dataset.hat;
      const flight = top.animate([
        { transform: 'translate(0px, 0px) rotate(0deg) scale(1)' },
        { transform: 'translate(34px, -150px) rotate(170deg) scale(.9)', offset: .48, easing: 'cubic-bezier(.4,0,.6,1)' },
        { transform: `translate(0px, ${hy - 14}px) rotate(338deg) scale(${CAP_K})`, offset: .86 },
        { transform: `translate(0px, ${hy}px) rotate(348deg) scale(${CAP_K})` }
      ], { duration: 1150, easing: 'cubic-bezier(.3,.6,.5,1)', fill: 'forwards' });
      inn.animate([
        { transform: 'translate(0px, 92px) scale(.92, .8)' },
        { transform: 'translate(0px, -12px) scale(.94, 1.1)', offset: .55 },
        { transform: 'translate(0px, 4px) scale(1.06, .94)', offset: .78 },
        { transform: 'translate(0px, 0px) scale(1, 1)' }
      ], { duration: 820, delay: 180, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'backwards' });
      svg.querySelector('#glow').animate([{ opacity: .7 }, { opacity: 1 }], { duration: 600, fill: 'forwards' });
      await sleep(1000);
      if (g !== C.gen()) return;
      flight.commitStyles && flight.commitStyles();
      top.style.transform = hatTf(egg.kind);
      flight.cancel();
      C.snd.tone({ f: 300, f2: 220, dur: .1, vol: .05, at: .12 });
      hatched = true;
      const sp = svg.querySelector('#sparks');
      sp.style.display = '';
      sp.querySelectorAll('path').forEach((el, i) => el.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1.5)', opacity: 1, offset: .5 }, { transform: 'scale(.8)', opacity: .8 }],
        { duration: 700, delay: i * 40, easing: 'ease-out', fill: 'backwards' }));
      chime();
      await sleep(500);
      if (g !== C.gen()) return;
      syncRow();
      makeRoom(true, true);
      if (!nameIn.hidden) { nameIn.classList.remove('show'); void nameIn.offsetWidth; nameIn.classList.add('show'); }
      C.showAgain(400);
    }

    // ---- The shelf ----
    function drawShelf(popLast) {
      const W = geo.w, Hs = geo.shelfH;
      shelfSvg.style.display = Hs ? '' : 'none';
      if (!Hs) return;
      shelfSvg.setAttribute('viewBox', `0 0 ${W} ${Hs}`);
      shelfSvg.style.height = Hs + 'px';
      const plankH = Math.round(Hs * .26), plankY = Hs - plankH - Math.round(Hs * .06), pad = Math.round(Math.min(W * .04, 24));
      const sc = (plankY + 4) / 166, slotW = 150 * sc;
      const fits = Math.max(1, Math.floor((W - pad * 2) / slotW));
      const list = shelf.slice(-fits), x0 = W / 2 - list.length * slotW / 2;
      const fs = Math.min(plankH * .54, slotW * .2, 26);
      let out = `<defs><linearGradient id="woodG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--wood-top)"/><stop offset=".22" style="stop-color:var(--wood)"/><stop offset="1" style="stop-color:var(--wood-front)"/></linearGradient></defs>`;
      out += `<rect x="${pad + 6}" y="${plankY + plankH}" width="${W - pad * 2 - 12}" height="${Math.round(Hs * .05)}" rx="3" fill="var(--wood-shadow)"/>`;
      out += `<rect x="${pad}" y="${plankY}" width="${W - pad * 2}" height="${plankH}" rx="4" fill="url(#woodG)"/>`;
      for (let i = 0; i < 3; i++) out += `<path d="M${pad + 10},${plankY + plankH * (.42 + i * .2)} C${W * .3},${plankY + plankH * (.36 + i * .2)} ${W * .6},${plankY + plankH * (.5 + i * .2)} ${W - pad - 10},${plankY + plankH * (.4 + i * .2)}" stroke="var(--wood-grain)" stroke-width="1.4" fill="none"/>`;
      list.forEach((p, i) => {
        const cx = x0 + slotW * (i + .5), last = popLast && i === list.length - 1;
        out += `<g class="mini${last ? ' pop' : ''}" transform="translate(${(cx - 150 * sc).toFixed(1)} ${(plankY + 4 - 190 * sc).toFixed(1)}) scale(${sc.toFixed(4)})">
          <g transform="translate(150 ${CRE_Y + 26})">${PETS[p.kind].art()}</g><use href="#capArt" transform="translate(0 ${hatDy(p.kind) + 26}) rotate(-12 150 100) translate(150 100) scale(${CAP_K}) translate(-150 -100)"/></g>`;
        const label = p.name || t('eggHatch.pet.' + p.kind);
        out += `<text x="${cx.toFixed(1)}" y="${(plankY + plankH * .5).toFixed(1)}" dominant-baseline="central" text-anchor="middle" font-size="${fs.toFixed(1)}" font-weight="${p.name ? 800 : 600}" font-style="${p.name ? 'normal' : 'italic'}" fill="var(--shelf-name)" style="font-family:var(--font)" data-max="${(slotW * .94).toFixed(1)}">${esc(label)}</text>`;
      });
      if (shelf.length > list.length) out += `<text x="${pad + 4}" y="${plankY - 6}" font-size="${fs.toFixed(1)}" font-weight="700" fill="var(--count)" style="font-family:var(--font)">+${shelf.length - list.length}</text>`;
      shelfSvg.innerHTML = out;
      shelfSvg.querySelectorAll('text[data-max]').forEach(tx => { const m = +tx.dataset.max; if (tx.getComputedTextLength() > m) { tx.setAttribute('textLength', m); tx.setAttribute('lengthAdjust', 'spacingAndGlyphs'); } });
      const pop = shelfSvg.querySelector('.mini.pop');
      if (pop && !S.rm) {
        pop.style.transformBox = 'fill-box'; pop.style.transformOrigin = '50% 100%';
        const tr = pop.getAttribute('transform');
        pop.removeAttribute('transform');
        const wrap = s('g', { transform: tr }); pop.parentNode.insertBefore(wrap, pop); wrap.appendChild(pop);
        pop.animate([{ transform: 'translateY(-120px) scale(.6)', opacity: 0 }, { transform: 'translateY(0) scale(1.12, .9)', opacity: 1, offset: .7 }, { transform: 'none' }],
          { duration: 650, easing: 'cubic-bezier(.3,.7,.4,1)' });
      }
    }
    const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

    // ---- Layout ----
    function layout(w, hh) {
      geo.w = w; geo.h = hh;
      geo.shelfH = hh >= 300 && (shelf.length || hh >= 500) ? Math.round(clamp(hh * .2, 72, 168)) : 0;
      geo.rowH = Math.round(clamp(hh * .12, 18, 86));
      const pad = Math.round(clamp(hh * .02, 2, 12));
      const sceneH = geo.sceneH = hh - geo.shelfH - geo.rowH - pad;
      geo.bannerH = clamp(hh * .13, 26, 120);
      scene.style.top = pad + 'px'; scene.style.height = sceneH + 'px';
      row.style.top = (pad + sceneH) + 'px'; row.style.height = geo.rowH + 'px';
      const win = document.getElementById('win');
      const btn = parseFloat(getComputedStyle(win).getPropertyValue('--btn')) || 40;
      win.style.setProperty('--btn-bottom', (geo.shelfH + Math.max(0, (geo.rowH - btn) / 2)) + 'px');
      drawShelf(false);
      drawStatic();
    }

    return {
      round: newEgg,
      layout,
      render(o) {
        if (o.reason === 'again') {
          const roll = !S.rm;
          if (!geo.shelfH) layout(geo.w, geo.h);
          drawShelf(true);
          drawStatic();
          if (roll) {
            C.busy(900);
            svg.querySelector('#eggAll').animate([{ transform: 'translate(-300px, 0) rotate(-200deg)', opacity: 0 }, { transform: 'translate(12px,0) rotate(6deg)', opacity: 1, offset: .8 }, { transform: 'none' }],
              { duration: 900, easing: 'cubic-bezier(.2,.7,.3,1)' });
            C.snd.noise({ freq: 400, q: .7, dur: .7, vol: .03 });
          }
          return;
        }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { syncRow(); hatch(); return; }
        if (o.dir < 0 && o.from === S.goal) { setHatched(false); drawStatic(); C.snd.tone({ f: 520, dur: .09, vol: .05 }); return; }
        setCracks(prog());
        syncRow();
        shiver();
        if (o.dir > 0) { wobble(5, 560); flakes(3); tok(1 + S.count * .01); C.busy(600); }
        else { C.snd.tone({ f: 520, dur: .09, vol: .05 }); C.busy(450); }
      },
      bump() { if (hatched && !S.rm) { const inn = svg.querySelector('.cre-in'); inn.animate([{ transform: 'none' }, { transform: 'translateY(-14px) scale(.97,1.05)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); C.snd.tone({ f: 1300, f2: 1900, dur: .12, vol: .05 }); } },
      again() { C.keep({ shelf: shelf.concat({ kind: egg.kind, name: cur.name.trim() }).slice(-SHELF), name: '' }); },
      kept() { readKept(); drawShelf(false); syncRow(); },
      lock: syncRow,
      rewardBox: (w, h) => ({ x: w * .05, y: Math.round(clamp(h * .02, 4, 12)), w: w * .9, h: geo.bannerH }),
      theme() { drawShelf(false); },
      motion() { drawStatic(); },
      state() { return { kind: egg && egg.kind, name: cur.name, shelf: shelf.slice(), hatched }; }
    };
  }
});
