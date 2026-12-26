/*
 * Fog of war.
 * An island sits in the sea under a quilt of fog, one fog square for each step. Every square wears a big picture,
 * like a moon, a boot, or a fish, so even K can call one out. Letters and numbers on the edges let older kids call B2.
 * Tap a fog square and a pirate parrot flies there and flaps the fog away. Tap anywhere else, or use a clicker,
 * and the parrot clears the square it is sitting on, so a teacher across the room still takes one step.
 * Under the fog: palm trees, a crab, a hut, and raccoon tracks that always run off into the fog.
 * One square before the goal, two eyes blink in the last fog. At the goal the fog bursts, a raccoon is caught on a chest,
 * the window dives in, and the chest opens on gold and a golden carrot. New map brings a new island.
 * Any goal from 3 to 30 makes an island with exactly that many squares, shaped to fit the window.
 */
Carrots.mode({
  key: 'fog-of-war',
  again: 'fogOfWar.newMap',
  css: `
    /* ---- Fog of war ---- */
    :root {
      --sea-1: #9ddcf3; --sea-2: #56b6de; --wave: rgba(255, 255, 255, .6); --shallow: #c6f0fb; --sand: #f5e0a6; --grass: #93d36b; --grass-2: #7cc055;
      --fog-1: #ffffff; --fog-2: #e6ecf5; --fog-shadow: rgba(40, 70, 110, .2); --grid: rgba(16, 58, 88, .3);
      --label: #0f3a57; --label-halo: rgba(255, 255, 255, .85); --count: #0f3a57; --found: #7a3a00; --found-halo: rgba(255, 255, 255, .85);
      --print: rgba(70, 45, 20, .45);
    }
    :root[data-dark="1"] {
      --sea-1: #1a4a70; --sea-2: #0b2740; --wave: rgba(160, 210, 255, .3); --shallow: #2b6a90; --sand: #bda066; --grass: #4a8a43; --grass-2: #3d7638;
      --fog-1: #c9d3e2; --fog-2: #a9b5c8; --fog-shadow: rgba(0, 0, 0, .35); --grid: rgba(200, 230, 255, .26);
      --label: #dcefff; --label-halo: rgba(6, 22, 38, .85); --count: #e6f3fc; --found: #ffd54f; --found-halo: rgba(0, 0, 0, .55);
      --print: rgba(25, 15, 5, .5);
    }
    #win { background: radial-gradient(120% 100% at 50% 40%, var(--sea-1), var(--sea-2)); }
    #map { position: absolute; inset: 0; width: 100%; height: 100%; display: block; overflow: hidden; }
    #row { position: absolute; left: 0; right: 0; bottom: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
    #count {
      box-sizing: border-box; height: 100%; display: flex; align-items: center; justify-content: center; white-space: nowrap; overflow: hidden;
      font-weight: 800; color: var(--count); font-variant-numeric: tabular-nums; letter-spacing: -.01em;
    }
    #found {
      position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center; text-align: center; overflow: hidden;
      font-weight: 850; line-height: 1.04; color: var(--found); pointer-events: none; overflow-wrap: break-word; text-wrap: balance;
      text-shadow: 0 2px 0 var(--found-halo), 0 0 10px var(--found-halo), 0 0 2px var(--found-halo);
    }
    #found[hidden], #count[hidden] { display: none; }
    #found.pop { animation: pop .6s cubic-bezier(.2, .9, .3, 1.3) both; }
    @keyframes pop { from { transform: scale(.5); opacity: 0; } to { transform: none; opacity: 1; } }
    .fp, .pb, .wing, .tre-in, .bang, .lid, .carrot, .coins { transform-box: fill-box; transform-origin: center; }
    .wing { transform-origin: 10% 5%; }
    .pb { transform-origin: 50% 100%; }
    .lid { transform-origin: 50% 100%; }
    .peek { transform-box: fill-box; transform-origin: center; animation: blink 4.2s infinite; }
    @keyframes blink { 0%, 90%, 100% { transform: scaleY(1); } 94% { transform: scaleY(.1); } }
    .rays { transform-box: fill-box; transform-origin: center; animation: spin 24s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .twinkle { transform-box: fill-box; transform-origin: center; animation: twinkle 2.2s ease-in-out infinite; }
    @keyframes twinkle { 0%, 100% { transform: scale(.55); opacity: .55; } 50% { transform: scale(1); opacity: 1; } }
    .bob { transform-box: fill-box; transform-origin: 50% 80%; animation: bob 3.4s ease-in-out infinite; }
    @keyframes bob { 0%, 100% { transform: translateY(0) rotate(-3deg); } 50% { transform: translateY(-4%) rotate(3deg); } }
    body.rm .peek, body.rm .rays, body.rm .twinkle, body.rm .bob, body.rm #found.pop { animation: none; }
  `,
  html: `
    <svg id="map" aria-hidden="true"></svg>
    <div id="row"><div id="count"></div></div>
    <div id="found" hidden></div>
  `,
  start(C) {
    'use strict';
    const { S, t, s: svgEl, clamp, sleep } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('map'), row = $('row'), countEl = $('count'), foundEl = $('found');
    const n1 = v => Math.round(v * 10) / 10;
    const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const labelsOn = C.opt('grid');
    // cleared: the squares with no fog, in order. saved: the same as it's kept, so another device clears the squares the class called.
    let mapSeed = 1, iconOrder = [], itemOrder = [], cleared = [], saved = [], G = null, E = {};
    let aim = null, flight = null, zoomTw = null, flapAnim = null, shiverT = 0;
    // naming: Found it! comes first, and then the reward. now() changes with each step and each redraw.
    let naming = false, turn = 0;
    const now = () => C.gen() + '.' + turn;
    const puffing = new Set();

    // ---- Pictures on the fog squares. Each fits a 100 box around (50, 50). Shapes differ, so color is never the only clue. ----
    const LINE = '#22303f';
    const ol = (inner, w = 4) => `<g stroke="${LINE}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round">${inner}</g>`;
    const starPts = (cx, cy, R, r, n = 5) => { const a = []; for (let i = 0; i < n * 2; i++) { const g = -Math.PI / 2 + i * Math.PI / n, rr = i % 2 ? r : R; a.push(n1(cx + Math.cos(g) * rr) + ',' + n1(cy + Math.sin(g) * rr)); } return a.join(' '); };
    const fat = (d, color, w = 7) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="${LINE}" stroke-width="${w + 8}"/><path d="${d}" stroke="${color}" stroke-width="${w}"/></g>`;
    const ICONS = [
      () => ol(`<polygon points="${starPts(50, 54, 34, 15)}" fill="#ffc83d"/>`),
      () => ol('<path d="M50,82 C24,64 14,46 22,32 C30,18 46,22 50,36 C54,22 70,18 78,32 C86,46 76,64 50,82Z" fill="#f0445a"/>'),
      () => ol('<path d="M46.7,22 A30,30 0 1 0 75.3,66 A25,25 0 0 1 46.7,22Z" fill="#8b7cf6"/>'),
      () => { let r = ''; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; r += `<polygon points="${n1(50 + Math.cos(a - .24) * 22)},${n1(50 + Math.sin(a - .24) * 22)} ${n1(50 + Math.cos(a) * 36)},${n1(50 + Math.sin(a) * 36)} ${n1(50 + Math.cos(a + .24) * 22)},${n1(50 + Math.sin(a + .24) * 22)}"/>`; } return ol(`<g fill="#ff9a1f">${r}</g><circle cx="50" cy="50" r="18" fill="#ffc83d"/>`); },
      () => ol('<path d="M68,50 L88,34 L86,66 Z" fill="#1fb5a8"/><ellipse cx="44" cy="50" rx="28" ry="18" fill="#1fb5a8"/>') + `<circle cx="31" cy="46" r="4.4" fill="${LINE}"/><circle cx="32.4" cy="44.6" r="1.5" fill="#fff"/><path d="M53,37 Q60,50 53,63" fill="none" stroke="${LINE}" stroke-width="3.2" stroke-linecap="round"/>`,
      () => ol('<path d="M50,36 C40,25 18,29 20,52 C22,74 40,85 50,77 C60,85 78,74 80,52 C82,29 60,25 50,36Z" fill="#4cb944"/><path d="M50,36 C50,28 52,22 57,17" fill="none"/><path d="M55,26 C61,15 75,16 75,21 C68,28 60,29 55,26Z" fill="#a6e36b"/>'),
      () => ol('<path d="M30,16 H58 V50 L78,58 C86,62 88,68 88,76 V84 H30 Z" fill="#b0703f"/><path d="M30,74 H88 M30,26 H58" fill="none"/>'),
      () => ol('<path fill-rule="evenodd" d="M30,34 a16,16 0 1 1 0,32 a16,16 0 1 1 0,-32Z M30,43 a7,7 0 1 0 0,14 a7,7 0 1 0 0,-14Z" fill="#f5b40b"/><path d="M45,45 H88 V55 H83 V66 H74 V55 H67 V63 H58 V55 H45 Z" fill="#f5b40b"/>'),
      () => ol('<circle cx="50" cy="18" r="6" fill="#2fb3e8"/><path d="M50,22 C33,22 27,37 27,52 V62 L18,73 H82 L73,62 V52 C73,37 67,22 50,22Z" fill="#2fb3e8"/><circle cx="50" cy="80" r="7" fill="#2fb3e8"/>'),
      () => { let p = ''; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; p += `<circle cx="${n1(50 + Math.cos(a) * 19)}" cy="${n1(52 + Math.sin(a) * 19)}" r="14"/>`; } return ol(`<g fill="#ff6fae">${p}</g><circle cx="50" cy="52" r="11" fill="#ffd23f"/>`); },
      () => ol('<path d="M18,74 L22,30 L37,48 L50,22 L63,48 L78,30 L82,74 Z" fill="#ffc83d"/>') + '<circle cx="50" cy="62" r="5.5" fill="#f0445a"/><circle cx="33" cy="63" r="4.2" fill="#3e7bfa"/><circle cx="67" cy="63" r="4.2" fill="#3e7bfa"/>',
      () => fat('M50,34 V80 M36,44 H64 M22,60 C24,74 36,81 50,81 C64,81 76,74 78,60', '#3e7bfa') + `<circle cx="50" cy="24" r="9" fill="none" stroke="${LINE}" stroke-width="15"/><circle cx="50" cy="24" r="9" fill="none" stroke="#3e7bfa" stroke-width="7"/>` + ol('<path d="M15,64 L22,52 L31,62Z M85,64 L78,52 L69,62Z" fill="#3e7bfa"/>', 3.4),
      () => fat('M50,50 V74 Q50,83 42,83 Q35,83 35,76', '#9aa5b1', 6) + ol('<path d="M14,54 C16,30 32,16 50,16 C68,16 84,30 86,54 C80,47 73,47 68,54 C63,47 55,47 50,54 C45,47 37,47 32,54 C27,47 20,47 14,54Z" fill="#9b5de5"/>'),
      () => `<path d="M50,74 C45,82 56,86 50,95" fill="none" stroke="${LINE}" stroke-width="3"/>` + ol('<path d="M50,14 C68,14 77,29 75,45 C73,60 60,69 50,71 C40,69 27,60 25,45 C23,29 32,14 50,14Z" fill="#ff7a1a"/><path d="M45,77 L50,70 L55,77Z" fill="#ff7a1a"/>') + '<ellipse cx="40" cy="32" rx="5" ry="9" fill="#fff" opacity=".55" transform="rotate(22 40 32)"/>',
      () => ol('<path d="M39,54 H61 L63,80 Q50,85 37,80 Z" fill="#fff1d6"/><path d="M14,57 C14,31 31,18 50,18 C69,18 86,31 86,57 Z" fill="#e8394d"/>') + '<g fill="#fff"><circle cx="35" cy="37" r="6"/><circle cx="58" cy="30" r="5"/><circle cx="70" cy="45" r="4.4"/><circle cx="46" cy="49" r="3.6"/></g>'
    ];
    // Past 15 squares the pictures come back as pairs: "the two moons".
    function iconSvg(i) {
      const art = ICONS[iconOrder[i % ICONS.length]]();
      if (i < ICONS.length) return art;
      return `<g transform="translate(29 50) scale(.6) translate(-50 -50)">${art}</g><g transform="translate(71 50) scale(.6) translate(-50 -50)">${art}</g>`;
    }

    // ---- Things on the island, each in a 100 box ----
    const shade = (cx = 50, cy = 82, rx = 22) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="4.5" fill="#000" opacity=".13"/>`;
    const frond = (x, y, a, l) => { const r = a * Math.PI / 180, cx = x + Math.cos(r) * l / 2, cy = y + Math.sin(r) * l / 2; return `<ellipse cx="${n1(cx)}" cy="${n1(cy)}" rx="${n1(l / 2)}" ry="6" transform="rotate(${a} ${n1(cx)} ${n1(cy)})"/>`; };
    const ITEMS = [
      // palm tree
      () => shade(48, 84, 18) + '<path d="M46,84 C44,68 48,50 56,36" fill="none" stroke="#8a5a2b" stroke-width="7" stroke-linecap="round"/>' +
        `<g fill="#2f9e44" stroke="#1d6b2c" stroke-width="1.5">${[[-160, 28], [-118, 26], [-62, 26], [-18, 28], [24, 22]].map(([a, l]) => frond(56, 36, a, l)).join('')}</g>` +
        '<circle cx="53" cy="41" r="4.2" fill="#7a4a1f"/><circle cx="60" cy="41" r="4.2" fill="#7a4a1f"/>',
      // hut
      () => shade(50, 82, 24) + '<rect x="32" y="52" width="36" height="30" fill="#d9a066" stroke="#8a5a2b" stroke-width="2.5"/><rect x="45" y="62" width="10" height="20" fill="#5a3a1a"/>' +
        '<path d="M22,57 L50,28 L78,57Z" fill="#e8c35a" stroke="#a37b25" stroke-width="2.5" stroke-linejoin="round"/><path d="M36,50 L50,35 M50,50 L50,32 M64,50 L50,35" stroke="#b8902e" stroke-width="1.6"/>',
      // rocks
      () => shade(50, 80, 28) + '<g stroke="#5f6874" stroke-width="2.5" stroke-linejoin="round"><path d="M24,78 Q22,60 38,57 Q52,55 54,70 Q56,80 40,80 Q27,81 24,78Z" fill="#a3acb6"/><path d="M50,80 Q49,64 62,63 Q76,62 77,74 Q78,82 64,82 Q52,83 50,80Z" fill="#8c96a2"/><path d="M38,58 Q38,46 48,46 Q58,46 57,56 Q56,62 48,62 Q39,63 38,58Z" fill="#b7bfc8"/></g>',
      // flowers
      () => [[32, 62, '#ff6fae'], [52, 50, '#ffd23f'], [69, 64, '#9b5de5']].map(([x, y, c]) => `<path d="M${x},${y} V82" stroke="#2f7d32" stroke-width="3"/><g fill="${c}" stroke="#7a2e52" stroke-width="1">${[0, 72, 144, 216, 288].map(a => `<circle cx="${n1(x + Math.cos(a * Math.PI / 180) * 6)}" cy="${n1(y + Math.sin(a * Math.PI / 180) * 6)}" r="5"/>`).join('')}</g><circle cx="${x}" cy="${y}" r="3.6" fill="#fff6c2"/>`).join(''),
      // crab
      () => shade(50, 80, 22) + '<g stroke="#9e2a2a" stroke-width="3" stroke-linecap="round"><path d="M36,70 L26,78 M38,74 L30,83 M64,70 L74,78 M62,74 L70,83 M40,60 L30,50 M60,60 L70,50 M44,58 L42,48 M56,58 L58,48"/></g>' +
        '<g fill="#ef5a4c" stroke="#9e2a2a" stroke-width="2"><ellipse cx="50" cy="66" rx="17" ry="11"/><circle cx="28" cy="46" r="7"/><circle cx="72" cy="46" r="7"/></g><path d="M24,42 L30,48 M76,42 L70,48" stroke="#fff" stroke-width="2"/>' +
        '<circle cx="42" cy="46" r="4" fill="#fff" stroke="#9e2a2a" stroke-width="1.5"/><circle cx="58" cy="46" r="4" fill="#fff" stroke="#9e2a2a" stroke-width="1.5"/><circle cx="42.6" cy="46" r="2" fill="#222"/><circle cx="58.6" cy="46" r="2" fill="#222"/><path d="M45,70 Q50,74 55,70" stroke="#9e2a2a" stroke-width="2" fill="none" stroke-linecap="round"/>',
      // turtle
      () => shade(50, 80, 24) + '<g fill="#7cc95a" stroke="#3d7a2c" stroke-width="2"><ellipse cx="32" cy="74" rx="6" ry="4.5"/><ellipse cx="66" cy="76" rx="6" ry="4.5"/><ellipse cx="36" cy="56" rx="6" ry="4.5"/><ellipse cx="64" cy="54" rx="6" ry="4.5"/><circle cx="76" cy="60" r="7.5"/></g>' +
        '<path d="M30,70 C30,48 70,46 70,68 C70,76 30,78 30,70Z" fill="#3f9e4d" stroke="#2a6a33" stroke-width="2.5"/><path d="M40,58 L50,52 L60,58 L58,68 L42,68Z" fill="none" stroke="#2a6a33" stroke-width="2"/><circle cx="78" cy="58" r="1.8" fill="#222"/>',
      // pond with a duck
      () => '<ellipse cx="50" cy="66" rx="32" ry="17" fill="#3fa9dc" stroke="#2a7fb0" stroke-width="2.5"/><ellipse cx="44" cy="62" rx="16" ry="5" fill="#fff" opacity=".35"/>' +
        '<ellipse cx="50" cy="64" rx="10" ry="6.5" fill="#ffd23f" stroke="#c99400" stroke-width="1.5"/><circle cx="57" cy="55" r="5.5" fill="#ffd23f" stroke="#c99400" stroke-width="1.5"/><path d="M62,55 L68,56 L62,58Z" fill="#ff8a1f"/><circle cx="58" cy="53.6" r="1.3" fill="#222"/>',
      // tent
      () => shade(50, 82, 26) + '<path d="M24,82 L50,32 L76,82Z" fill="#f2f2f2" stroke="#8a3a2a" stroke-width="2.5" stroke-linejoin="round"/><path d="M37,57 L50,32 L50,82 L30,82Z" fill="#e5484d" opacity=".9"/><path d="M50,82 L50,60 L58,82Z" fill="#4a2a1a"/><path d="M50,32 V22 L60,26 L50,30" fill="#ffd23f" stroke="#8a3a2a" stroke-width="1.5"/>',
      // little volcano
      () => shade(50, 84, 30) + '<path d="M18,84 L40,42 L60,42 L82,84Z" fill="#9a6b4a" stroke="#5e3f29" stroke-width="2.5" stroke-linejoin="round"/><path d="M40,42 L60,42 L56,50 L50,46 L45,52Z" fill="#ff6a2a"/>' +
        '<g fill="#d7dde4" stroke="#9aa3ad" stroke-width="1.5"><circle cx="50" cy="32" r="7"/><circle cx="58" cy="22" r="6"/><circle cx="66" cy="14" r="5"/></g>',
      // lighthouse
      () => shade(50, 84, 18) + '<path d="M40,84 L44,34 H56 L60,84Z" fill="#fff" stroke="#6b2a2a" stroke-width="2.5" stroke-linejoin="round"/><path d="M42.5,64 H57.5 L58.4,74 H41.6Z M43.7,44 H56.3 L57,54 H43Z" fill="#e5484d"/>' +
        '<rect x="42" y="24" width="16" height="10" fill="#ffe066" stroke="#6b2a2a" stroke-width="2.5"/><path d="M40,24 L50,15 L60,24Z" fill="#e5484d" stroke="#6b2a2a" stroke-width="2.5" stroke-linejoin="round"/>',
      // sandcastle
      () => shade(50, 82, 26) + '<g fill="#e8c27a" stroke="#a5813c" stroke-width="2.5" stroke-linejoin="round"><path d="M26,82 V56 H32 V52 H36 V56 H40 V52 H44 V56 H50 V82Z"/><path d="M50,82 V62 H56 V58 H60 V62 H64 V58 H68 V62 H74 V82Z"/><path d="M38,82 V44 H42 V40 H46 V44 H50 V40 H54 V44 H58 V40 H62 V44 H62 V82Z"/></g>' +
        '<path d="M50,40 V24" stroke="#5a3a1a" stroke-width="2"/><path d="M50,24 L62,28 L50,32Z" fill="#ff7a1a"/><path d="M46,82 V70 Q50,64 54,70 V82Z" fill="#8a6430"/>',
      // berry bush
      () => shade(50, 82, 26) + '<g fill="#2f8f3c" stroke="#1d5f27" stroke-width="2"><circle cx="34" cy="68" r="14"/><circle cx="66" cy="68" r="14"/><circle cx="50" cy="56" r="16"/><circle cx="50" cy="72" r="13"/></g>' +
        '<g fill="#e5384d"><circle cx="40" cy="58" r="3.4"/><circle cx="56" cy="50" r="3.4"/><circle cx="62" cy="66" r="3.4"/><circle cx="34" cy="72" r="3.4"/><circle cx="50" cy="70" r="3.4"/></g>'
    ];

    // ---- The fog: a quilt of puffy squares ----
    const PILLOW = '<rect x="7" y="11" width="86" height="86" rx="18" fill="var(--fog-shadow)"/>' +
      '<path d="M6,30 C6,15 14,9 24,10 C28,3 42,1 48,7 C54,1 70,2 74,10 C86,9 94,15 94,30 V76 C94,88 88,94 76,94 H24 C12,94 6,88 6,76 Z" fill="var(--fog-1)"/>';
    // One square before the goal: someone peeks out of the last fog.
    const EYES = '<g class="eyes" style="display:none"><g class="peek"><path d="M14,82 C16,74 26,74 31,79 C36,74 46,74 48,82 C45,88 37,88 31,85 C25,88 17,88 14,82Z" fill="#3a3f47"/>' +
      '<circle cx="23" cy="81" r="4.4" fill="#fff"/><circle cx="39" cy="81" r="4.4" fill="#fff"/><circle cx="24.4" cy="81.4" r="2.2" fill="#14161a"/><circle cx="40.4" cy="81.4" r="2.2" fill="#14161a"/></g></g>';

    // ---- The pirate parrot. Feet at (0, 0), facing left. About 66 tall. ----
    const PARROT = '<g class="pz"><g class="pb">' +
      '<path d="M3,-6 L15,16 L9,17 L-1,-2Z" fill="#3e7bfa" stroke="#1f2a37" stroke-width="1.3" stroke-linejoin="round"/>' +
      '<path d="M0,-6 L6,17 L1,17 L-3,-3Z" fill="#ffd23f" stroke="#1f2a37" stroke-width="1.3" stroke-linejoin="round"/>' +
      '<ellipse cx="0" cy="-17" rx="11" ry="15" fill="#e8394d" stroke="#1f2a37" stroke-width="1.5" transform="rotate(14 0 -17)"/>' +
      '<ellipse cx="-3.5" cy="-13" rx="5.5" ry="8.5" fill="#ff7c84" opacity=".7" transform="rotate(14 -3.5 -13)"/>' +
      '<circle cx="-3" cy="-34" r="10.5" fill="#e8394d" stroke="#1f2a37" stroke-width="1.5"/>' +
      '<ellipse cx="-7.5" cy="-33.5" rx="5.6" ry="6.4" fill="#fff"/><circle cx="-8" cy="-34.5" r="2.6" fill="#1d1b2b"/><circle cx="-7.1" cy="-35.6" r=".95" fill="#fff"/>' +
      '<path d="M-12,-37 C-20,-37 -22,-29 -17,-24 C-17,-28 -15,-30.5 -11,-30.5Z" fill="#ffd23f" stroke="#1f2a37" stroke-width="1.3" stroke-linejoin="round"/>' +
      '<path d="M-16,-41 Q-3,-56 10,-41 Q-3,-45.5 -16,-41Z" fill="#1f2a37"/><circle cx="-3" cy="-46" r="1.8" fill="#fff"/>' +
      '<g class="wing"><path d="M2,-27 C15,-23 17,-6 8,5 C3,-4 -3,-15 2,-27Z" fill="#2f9e44" stroke="#1f2a37" stroke-width="1.3" stroke-linejoin="round"/><path d="M8,5 C11,-1 13,-6 14,-11 L16,-4Z" fill="#3e7bfa"/></g>' +
      '<path d="M-4,0 l-2,3 M-1,0 l0,3.4 M3,0 l2,3" stroke="#6b5a4a" stroke-width="2" stroke-linecap="round" fill="none"/>' +
      '</g></g>';
    const PARROT_H = 66;

    // ---- The treasure: a raccoon caught with a chest, in a 100 box ----
    function raccoon(mood) {
      const hp = mood === 'happy', st = mood === 'startled', G1 = '#a9afba', G2 = '#5b6170', DK = '#30343c', WH = '#eef0f3';
      let o = `<path d="M22,84 C4,86 0,68 7,55" fill="none" stroke="${G2}" stroke-width="13" stroke-linecap="round"/>` +
        `<path d="M22,84 C4,86 0,68 7,55" fill="none" stroke="${G1}" stroke-width="10" stroke-linecap="round" stroke-dasharray="5.5 5.5" stroke-dashoffset="2"/>` +
        `<ellipse cx="25" cy="72" rx="13.5" ry="14.5" fill="${G1}" stroke="${G2}" stroke-width="1.8"/><ellipse cx="25" cy="75" rx="7.5" ry="9" fill="${WH}"/>` +
        `<ellipse cx="18.5" cy="86" rx="5" ry="3" fill="${DK}"/><ellipse cx="31.5" cy="86" rx="5" ry="3" fill="${DK}"/>`;
      if (hp) o += `<ellipse cx="13" cy="72" rx="4" ry="3.4" fill="${DK}"/>`;
      else o += `<ellipse cx="39" cy="66" rx="4.6" ry="3.6" fill="${DK}"/><ellipse cx="13" cy="70" rx="4" ry="3.4" fill="${DK}"/>`;
      o += `<path d="M13,42 L11,28 L22,35Z M37,42 L39,28 L28,35Z" fill="${G1}" stroke="${G2}" stroke-width="1.6" stroke-linejoin="round"/><path d="M14,38 L13,31 L19,35Z M36,38 L37,31 L31,35Z" fill="${DK}"/>` +
        `<ellipse cx="25" cy="47" rx="14.5" ry="12.5" fill="${G1}" stroke="${G2}" stroke-width="1.8"/><path d="M25,37 L25,43" stroke="${G2}" stroke-width="2.4" stroke-linecap="round"/>` +
        `<path d="M11,46 C14,40 21,41 25,45 C29,41 36,40 39,46 C36,51 30,51 25,48 C20,51 14,51 11,46Z" fill="${DK}"/>` +
        `<ellipse cx="25" cy="53.5" rx="7" ry="5" fill="${WH}"/><ellipse cx="25" cy="50.8" rx="2.6" ry="1.8" fill="${DK}"/>`;
      if (hp) o += '<path d="M16,46.5 q3,-3.4 6,0 M28,46.5 q3,-3.4 6,0" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>' + `<path d="M20.5,55 Q25,60 29.5,55" stroke="${DK}" stroke-width="1.7" fill="none" stroke-linecap="round"/>`;
      else if (st) o += `<circle cx="19" cy="45.5" r="4" fill="#fff"/><circle cx="31" cy="45.5" r="4" fill="#fff"/><circle cx="19" cy="45.5" r="1.5" fill="${DK}"/><circle cx="31" cy="45.5" r="1.5" fill="${DK}"/><ellipse cx="25" cy="56.5" rx="2" ry="2.4" fill="${DK}"/>`;
      else o += `<circle cx="19" cy="46" r="3.2" fill="#fff"/><circle cx="31" cy="46" r="3.2" fill="#fff"/><circle cx="20.4" cy="46" r="1.8" fill="${DK}"/><circle cx="32.4" cy="46" r="1.8" fill="${DK}"/><path d="M22,56 Q26,57.5 29,55" stroke="${DK}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
      // Happy: one arm up, holding a gold coin high.
      if (hp) o += `<path d="M35,67 C44,62 48,52 47,42" stroke="${G2}" stroke-width="8.5" stroke-linecap="round" fill="none"/><path d="M35,67 C44,62 48,52 47,42" stroke="${G1}" stroke-width="5.5" stroke-linecap="round" fill="none"/>` +
        '<circle cx="47" cy="33" r="6.2" fill="#ffd84d" stroke="#b9861a" stroke-width="1.4"/><path d="M45,31 L49,35" stroke="#b9861a" stroke-width="1.2"/>' + `<ellipse cx="47" cy="40" rx="3.8" ry="3.1" fill="${DK}"/>`;
      return o;
    }
    function chest(open) {
      const W1 = '#a8602c', W2 = '#6e3a16', GD = '#f4c242', GD2 = '#b9861a';
      let o = '<ellipse cx="63" cy="87.5" rx="25" ry="3.6" fill="#000" opacity=".2"/>';
      if (open) {
        o += `<path class="lid" d="M45,61 L81,61 L86,39 Q63,33 40,39 Z" fill="#5a2f12" stroke="${W2}" stroke-width="1.8" stroke-linejoin="round"/>`;
        o += '<g class="carrot"><circle cx="63" cy="32" r="24" fill="url(#glowG)"/>' +
          '<path d="M60,22 C54,9 60,5 63,15 C64,3 72,4 67,16 C74,8 79,13 69,22 Z" fill="#46b450" stroke="#2b7a32" stroke-width="1.2" stroke-linejoin="round"/>' +
          '<path d="M54.5,24 Q63,18.5 71.5,24 L65.2,59 Q63,62 60.8,59 Z" fill="#ffc22e" stroke="#c27400" stroke-width="1.4" stroke-linejoin="round"/>' +
          '<path d="M57,31 l5,1.4 M58.6,40 l4.4,1.2 M65.5,29.5 l4,-1 M64.4,46 l3,-.8" stroke="#d98200" stroke-width="1.3" stroke-linecap="round"/>' +
          '<path d="M59,26.5 Q58,38 61,50" stroke="#fff8d0" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".9"/></g>';
        o += `<g class="coins"><path d="M43,62 C46,52 56,50 63,51 C70,50 80,52 83,62 Z" fill="${GD}" stroke="${GD2}" stroke-width="1.2"/>` +
          [[48, 57.5], [55, 54.5], [62, 57], [69, 53.5], [76, 57.5], [52, 60.5], [66, 60], [73, 60.5], [59, 53]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.7" fill="#ffd84d" stroke="${GD2}" stroke-width="1"/>`).join('') + '</g>';
      }
      o += `<rect x="42" y="60" width="42" height="26" rx="3" fill="${W1}" stroke="${W2}" stroke-width="1.8"/><path d="M43,70 H83 M43,78 H83" stroke="${W2}" stroke-width="1" opacity=".45"/>` +
        `<rect x="48.5" y="60" width="5" height="26" fill="${GD}" stroke="${GD2}" stroke-width=".8"/><rect x="72.5" y="60" width="5" height="26" fill="${GD}" stroke="${GD2}" stroke-width=".8"/>`;
      if (!open) o += `<path d="M41,61 L85,61 L85,52 Q85,42 63,42 Q41,42 41,52 Z" fill="#b86a31" stroke="${W2}" stroke-width="1.8"/><path d="M51,61 V43.4 M75,61 V43.4" stroke="${GD}" stroke-width="5"/>`;
      o += `<rect x="58.5" y="${open ? 60 : 56}" width="9" height="11" rx="2" fill="${GD}" stroke="${GD2}" stroke-width="1"/><circle cx="63" cy="${open ? 64.4 : 60.4}" r="1.7" fill="#3a2410"/>`;
      return o;
    }
    const sparkle = (x, y, r) => `<path class="twinkle" d="M${x},${y - r} Q${x + r * .18},${y - r * .18} ${x + r},${y} Q${x + r * .18},${y + r * .18} ${x},${y + r} Q${x - r * .18},${y + r * .18} ${x - r},${y} Q${x - r * .18},${y - r * .18} ${x},${y - r}Z" fill="#ffe14d" stroke="#c99400" stroke-width=".8"/>`;
    function treasureSvg(mood) {
      const open = mood === 'happy';
      let o = '';
      if (open) {
        let r = '';
        for (let i = 0; i < 14; i++) { const a0 = i / 14 * Math.PI * 2, a1 = a0 + .13; r += `<path d="M63,46 L${n1(63 + Math.cos(a0) * 90)},${n1(46 + Math.sin(a0) * 90)} L${n1(63 + Math.cos(a1) * 90)},${n1(46 + Math.sin(a1) * 90)}Z"/>`; }
        o += `<g class="rays-w"><g class="rays" fill="#fff3a0" opacity=".42">${r}</g></g>`;
      }
      // While it hides, nothing pokes out from under the fog.
      if (mood === 'peek') o += `<clipPath id="treClip"><rect x="0" y="0" width="100" height="100"/></clipPath><g clip-path="url(#treClip)"><g class="tre-in">${chest(open)}${raccoon(mood)}</g></g>`;
      else o += `<g class="tre-in">${chest(open)}${raccoon(mood)}</g>`;
      if (mood === 'startled') o += '<g class="bang"><rect x="41" y="8" width="7.5" height="17" rx="3.7" fill="#f0445a" stroke="#fff" stroke-width="1.6"/><circle cx="44.7" cy="30" r="4" fill="#f0445a" stroke="#fff" stroke-width="1.6"/></g>';
      if (open) o += `<g class="sparks">${sparkle(46, 24, 4.5)}${sparkle(82, 20, 5.5)}${sparkle(88, 46, 3.8)}${sparkle(50, 8, 3.4)}</g>`;
      return o;
    }

    // ---- The island: exactly one land square for each step, shaped to fit the window ----
    function chooseGrid(n, aw, ah) {
      let best = null;
      for (let c = 1; c <= 6; c++) for (let r = 1; r <= 6; r++) {
        const waste = c * r - n;
        if (waste < 0 || waste > Math.max(1, Math.round(n * .4))) continue;
        // A strip has no sea, or a whole letter or number would have nothing to call.
        if ((c === 1 || r === 1) && waste) continue;
        const border = 2 * (c + r) - 4;
        if (waste > border - 1) continue;
        const cs0 = Math.min(aw / c, ah / r);
        const lab = labelsOn && cs0 >= 56 ? clamp(cs0 * .28, 16, 44) : 0;
        const cs = Math.min((aw - lab) / c, (ah - lab) / r);
        let score = cs * (waste === 0 ? .94 : 1 - .03 * (waste - 1));
        if ((c === 1 || r === 1) && n > 3) score *= .8;
        if (!best || score > best.score + .01) best = { c, r, cs, lab, waste, score };
      }
      return best;
    }
    function connected(c, r, sea) {
      const total = c * r - sea.size;
      let start = -1;
      for (let k = 0; k < c * r; k++) if (!sea.has(k)) { start = k; break; }
      if (start < 0) return false;
      const seen = new Set([start]), q = [start];
      while (q.length) {
        const k = q.pop(), x = k % c, y = Math.floor(k / c);
        [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].forEach(([a, b]) => { const kk = b * c + a; if (a >= 0 && b >= 0 && a < c && b < r && !sea.has(kk) && !seen.has(kk)) { seen.add(kk); q.push(kk); } });
      }
      return seen.size === total;
    }
    // Sea squares go in the corners first, then along the edges, so the land reads as an island.
    // Every row and column keeps some land, so each letter and number has a square to call.
    function placeSea(c, r, waste) {
      if (!waste) return new Set();
      const R = C.rng(mapSeed * 17 + c * 7 + r), key = (x, y) => y * c + x;
      const edge = (x, y) => x === 0 || y === 0 || x === c - 1 || y === r - 1;
      const lines = (x, y, sea) => { let col = false, row = false; for (let b = 0; b < r; b++) if (!sea.has(key(x, b))) col = true; for (let a = 0; a < c; a++) if (!sea.has(key(a, y))) row = true; return col && row; };
      for (let tries = 0; tries < 30; tries++) {
        const sea = new Set(), pool = [];
        const seenC = new Set();
        shuffle([[0, 0], [c - 1, 0], [0, r - 1], [c - 1, r - 1]], R).forEach(p => { const k = key(...p); if (!seenC.has(k)) { seenC.add(k); pool.push(p); } });
        while (sea.size < waste && pool.length) {
          const [x, y] = pool.shift(), k = key(x, y);
          if (sea.has(k)) continue;
          sea.add(k);
          if (!connected(c, r, sea) || !lines(x, y, sea)) { sea.delete(k); continue; }
          shuffle([[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < c && b < r && edge(a, b) && !sea.has(key(a, b))), R).forEach(p => pool.push(p));
        }
        if (sea.size === waste) return sea;
      }
      const sea = new Set();
      for (let k = c * r - waste; k < c * r; k++) sea.add(k);
      return sea;
    }
    function assign() {
      const r = C.rng(mapSeed * 7 + 1);
      iconOrder = shuffle([...ICONS.keys()], r);
      itemOrder = shuffle([...ITEMS.keys()], r);
    }

    // A box around a land square. Sides on the coast move out by e, and corners on the coast are round.
    function boxPath(x, y, s, e, sd, rad) {
      const o = .6;
      const x0 = x - (sd.l ? e : o), x1 = x + s + (sd.r ? e : o), y0 = y - (sd.t ? e : o), y1 = y + s + (sd.b ? e : o);
      const tl = sd.t && sd.l ? rad : 0, tr = sd.t && sd.r ? rad : 0, br = sd.b && sd.r ? rad : 0, bl = sd.b && sd.l ? rad : 0;
      const A = (rr, X, Y) => rr ? `A${n1(rr)},${n1(rr)} 0 0 1 ${n1(X)},${n1(Y)}` : '';
      return `M${n1(x0 + tl)},${n1(y0)} H${n1(x1 - tr)} ${A(tr, x1, y0 + tr)} V${n1(y1 - br)} ${A(br, x1 - br, y1)} H${n1(x0 + bl)} ${A(bl, x0, y1 - bl)} V${n1(y0 + tl)} ${A(tl, x0 + tl, y0)} Z`;
    }

    function layout(w, hh) {
      const btn = parseFloat(getComputedStyle(win).getPropertyValue('--btn')) || 40;
      const gap = parseFloat(getComputedStyle(win).getPropertyValue('--btn-gap')) || 8;
      const rowH = Math.round(btn + gap * 2);
      const pad = Math.round(clamp(Math.min(w, hh) * .035, 4, 22));
      const aw = w - pad * 2, ah = hh - rowH - pad;
      const gr = chooseGrid(S.goal, aw, ah);
      G = { w, h: hh, btn, gap, rowH, pad, dc: gr.c, dr: gr.r, cs: gr.cs, lab: gr.lab };
      G.ox = pad + (aw - (gr.lab + gr.c * gr.cs)) / 2 + gr.lab;
      G.oy = pad + (ah - (gr.lab + gr.r * gr.cs)) / 2 + gr.lab;
      G.topH = Math.round(clamp(rowH * 1.05, 26, 112));
      G.b = G.cs * .09; G.rad = G.cs * .2; G.pk = G.cs * .46 / PARROT_H;
      // Land squares, in reading order.
      const sea = placeSea(gr.c, gr.r, gr.waste);
      G.cells = []; G.idxAt = {}; G.sea = [];
      for (let r = 0; r < gr.r; r++) for (let c = 0; c < gr.c; c++) {
        const k = r * gr.c + c;
        if (sea.has(k)) { G.sea.push({ c, r, x: G.ox + c * G.cs, y: G.oy + r * G.cs }); continue; }
        G.idxAt[k] = G.cells.length;
        G.cells.push({ c, r, x: G.ox + c * G.cs, y: G.oy + r * G.cs });
      }
      const land = (c, r) => c >= 0 && r >= 0 && c < gr.c && r < gr.r && !sea.has(r * gr.c + c);
      G.cells.forEach(cell => {
        const { c, r } = cell;
        cell.sd = { t: !land(c, r - 1), r: !land(c + 1, r), b: !land(c, r + 1), l: !land(c - 1, r) };
        cell.coast = cell.sd.t || cell.sd.r || cell.sd.b || cell.sd.l;
        cell.nb = [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]].filter(([a, b]) => land(a, b)).map(([a, b]) => G.idxAt[b * gr.c + a]);
      });
      build();
      drawStatic();
    }

    function build() {
      const g = G, cs = g.cs, k = (cs / 100).toFixed(4);
      const R = C.rng(mapSeed * 3 + 11);
      let waves = '';
      const nw = clamp(Math.round(g.w * g.h / 15000), 6, 70), ws = clamp(cs * .07, 4, 18);
      for (let i = 0; i < nw; i++) { const x = R() * g.w, y = R() * g.h; waves += `M${n1(x)},${n1(y)} q${n1(ws * .5)},${n1(-ws * .5)} ${n1(ws)},0 q${n1(ws * .5)},${n1(ws * .5)} ${n1(ws)},0 `; }
      let sh = '', sand = '', grass = '', items = '', fog = '';
      g.cells.forEach((c, i) => {
        sh += `<path d="${boxPath(c.x, c.y, cs, g.b + cs * .1, c.sd, g.rad * 1.5)}"/>`;
        sand += `<path d="${boxPath(c.x, c.y, cs, g.b, c.sd, g.rad)}"/>`;
        grass += `<path d="${boxPath(c.x, c.y, cs, -cs * .05, c.sd, g.rad * .7)}"/>`;
        items += `<g class="item" data-i="${i}" transform="translate(${n1(c.x)} ${n1(c.y)}) scale(${k})">${ITEMS[itemOrder[i % ITEMS.length]]()}</g>`;
        fog += `<g class="fogc" data-i="${i}"><path class="fb" d="${boxPath(c.x, c.y, cs, g.b + 1, c.sd, g.rad)}" fill="var(--fog-2)"/>` +
          `<g class="fp"><g transform="translate(${n1(c.x)} ${n1(c.y)}) scale(${k})">${PILLOW}<g transform="translate(50 53) scale(.72) translate(-50 -50)">${iconSvg(i)}</g>${EYES}</g></g></g>`;
      });
      // A little boat sails in one of the sea squares, if there is one.
      let boat = '';
      if (g.sea.length) {
        const b = g.sea[Math.floor(C.rng(mapSeed + 5)() * g.sea.length)];
        boat = `<g transform="translate(${n1(b.x)} ${n1(b.y)}) scale(${k})"><g class="bob"><path d="M24,62 H76 L67,75 H33 Z" fill="#9a5f2e" stroke="#5e3716" stroke-width="2.5" stroke-linejoin="round"/>` +
          '<path d="M50,22 V62" stroke="#5e3716" stroke-width="3"/><path d="M53,25 L73,58 H53 Z" fill="#fff" stroke="#9aa3ad" stroke-width="1.5"/><path d="M47,30 L30,58 H47Z" fill="#f2f4f7" stroke="#9aa3ad" stroke-width="1.5"/>' +
          '<path d="M50,22 l11,4 l-11,4z" fill="#ff8a1f"/></g></g>';
      }
      let grid = '';
      for (let c = 0; c <= g.dc; c++) grid += `M${n1(g.ox + c * cs)},${n1(g.oy)} V${n1(g.oy + g.dr * cs)} `;
      for (let r = 0; r <= g.dr; r++) grid += `M${n1(g.ox)},${n1(g.oy + r * cs)} H${n1(g.ox + g.dc * cs)} `;
      svg.innerHTML = '<defs><radialGradient id="glowG"><stop offset="0" stop-color="#fff6b0" stop-opacity=".95"/><stop offset="1" stop-color="#fff6b0" stop-opacity="0"/></radialGradient></defs>' +
        `<path d="${waves}" fill="none" stroke="var(--wave)" stroke-width="${n1(Math.max(1.4, cs * .018))}" stroke-linecap="round"/>` +
        `<g fill="var(--shallow)" opacity=".75">${sh}</g><g fill="var(--sand)">${sand}</g><g fill="var(--grass)">${grass}</g>${boat}` +
        `<g id="prints" fill="var(--print)"></g><g id="items">${items}</g>` +
        `<path d="${grid}" fill="none" stroke="var(--grid)" stroke-width="${n1(Math.max(1, cs * .012))}" stroke-dasharray="${n1(cs * .05)} ${n1(cs * .04)}"/>` +
        `<g id="tre"></g><g id="fog">${fog}</g><g id="labels"></g>` +
        `<g id="parrot">${PARROT}</g><g id="fx"></g>`;
      E = { prints: $('prints'), tre: $('tre'), labels: $('labels'), parrot: $('parrot'), fx: $('fx') };
      E.pz = E.parrot.querySelector('.pz'); E.pb = E.parrot.querySelector('.pb'); E.wing = E.parrot.querySelector('.wing');
      G.fogEls = [...svg.querySelectorAll('.fogc')];
      G.itemEls = [...svg.querySelectorAll('.item')];
      G.vb = null;
      svg.setAttribute('viewBox', `0 0 ${g.w} ${g.h}`);
    }

    // ---- State ----
    const fogList = () => { const cl = new Set(cleared); return G.cells.map((c, i) => i).filter(i => !cl.has(i)); };
    const isFog = i => i != null && i >= 0 && i < G.cells.length && !cleared.includes(i);
    function treasureCell() {
      if (S.count === S.goal) return cleared[S.goal - 1];
      if (S.count === S.goal - 1) { const f = fogList(); return f.length === 1 ? f[0] : null; }
      return null;
    }
    // Where the parrot goes next on its own: a fog square next to land the class has seen, or a beach to start.
    function nextPick() {
      const fog = fogList();
      if (!fog.length) return -1;
      const cl = new Set(cleared);
      let cand = fog.filter(i => G.cells[i].nb.some(j => cl.has(j)));
      if (!cand.length) cand = fog.filter(i => G.cells[i].coast);
      if (!cand.length) cand = fog;
      const r = C.rng(mapSeed * 131 + cleared.length * 977 + cleared.reduce((a, b) => (a * 31 + b + 7) % 100003, 0));
      return cand[Math.floor(r() * cand.length)];
    }
    const calledNext = () => { const i = saved[cleared.length]; return isFog(i) ? i : nextPick(); };
    function fillCleared() {
      while (cleared.length > S.count) cleared.pop();
      while (cleared.length < S.count) cleared.push(calledNext());
    }
    function readKept() {
      const k = C.kept(), seen = new Set();
      saved = (k.run === C.seed(9) && Array.isArray(k.cleared) ? k.cleared : []).filter(i => Number.isInteger(i) && i >= 0 && i < S.goal && !seen.has(i) && seen.add(i));
    }
    const keepCleared = () => { saved = cleared.slice(); C.keep({ run: C.seed(9), cleared: saved }, true); };

    // Tracks: from each square the class cleared, the raccoon's prints run off toward the nearest fog at that time.
    function printsSvg() {
      if (G.cs < 34) return '';
      const tc = treasureCell();
      let o = '';
      cleared.forEach((i, k) => {
        if (i === tc) return;
        const done = new Set(cleared.slice(0, k + 1)), a = G.cells[i];
        let best = null, bd = 1e9;
        G.cells.forEach((b, j) => { if (done.has(j)) return; const d = (b.c - a.c) ** 2 + (b.r - a.r) ** 2; if (d < bd - 1e-6) { bd = d; best = b; } });
        if (!best) return;
        const dx = best.c - a.c, dy = best.r - a.r, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, ang = n1(Math.atan2(uy, ux) * 180 / Math.PI + 90);
        let p = '';
        for (let s = 0; s < 4; s++) {
          const tt = -.32 + s * .21, side = s % 2 ? 1 : -1;
          const px = 50 + ux * tt * 100 - uy * side * 6, py = 56 + uy * tt * 80 + ux * side * 6;
          p += `<g transform="translate(${n1(px)} ${n1(py)}) rotate(${ang})"><ellipse cx="0" cy="1.6" rx="3" ry="3.7"/><circle cx="-3" cy="-3.2" r="1.35"/><circle cx="0" cy="-4.4" r="1.35"/><circle cx="3" cy="-3.2" r="1.35"/></g>`;
        }
        o += `<g transform="translate(${n1(a.x)} ${n1(a.y)}) scale(${(G.cs / 100).toFixed(4)})">${p}</g>`;
      });
      return o;
    }
    function labelsSvg() {
      if (!G.lab) return '';
      const L = Array.from(t('fogOfWar.abc')), fs = n1(Math.min(G.lab * .66, G.cs * .3, 40)), sw = n1(fs * .18);
      let o = `<g font-weight="800" font-size="${fs}" text-anchor="middle" dominant-baseline="central" fill="var(--label)" stroke="var(--label-halo)" stroke-width="${sw}" paint-order="stroke" stroke-linejoin="round" style="font-family:var(--font)">`;
      for (let c = 0; c < G.dc; c++) o += `<text class="lab" x="${n1(G.ox + (c + .5) * G.cs)}" y="${n1(G.oy - G.lab * .52)}">${esc(L[c] || '')}</text>`;
      for (let r = 0; r < G.dr; r++) o += `<text class="lab" x="${n1(G.ox - G.lab * .52)}" y="${n1(G.oy + (r + .5) * G.cs)}">${r + 1}</text>`;
      return o + '</g>';
    }
    function placeTreasure(mood) {
      const tc = treasureCell();
      if (tc == null) { E.tre.style.display = 'none'; E.tre.innerHTML = ''; return; }
      const c = G.cells[tc];
      E.tre.style.display = '';
      E.tre.setAttribute('transform', `translate(${n1(c.x)} ${n1(c.y)}) scale(${(G.cs / 100).toFixed(4)})`);
      E.tre.innerHTML = treasureSvg(mood || (S.count === S.goal ? 'happy' : 'peek'));
    }
    function syncLayers(mood) {
      const cl = new Set(cleared), fogs = fogList(), tc = treasureCell();
      const peekAt = S.count === S.goal - 1 && fogs.length === 1 ? fogs[0] : -1;
      G.fogEls.forEach((el, i) => {
        el.style.display = cl.has(i) && !puffing.has(i) ? 'none' : '';
        el.querySelector('.eyes').style.display = i === peekAt ? '' : 'none';
      });
      G.itemEls.forEach((el, i) => { el.style.display = i === tc ? 'none' : ''; });
      E.prints.innerHTML = printsSvg();
      E.labels.innerHTML = S.count === S.goal ? '' : labelsSvg();
      placeTreasure(mood);
    }
    const fogEl = i => G.fogEls[i];

    // ---- Words ----
    function syncWords(pop) {
      const atGoal = S.count === S.goal, g = G;
      C.banner(false);
      countEl.getAnimations().forEach(a => a.cancel());
      countEl.hidden = atGoal;
      foundEl.hidden = !atGoal;
      row.style.height = g.rowH + 'px';
      if (!atGoal) {
        countEl.style.width = Math.max(30, g.w - 2 * (g.btn + g.gap * 2)) + 'px';
        countEl.textContent = t('of', { n: S.count, goal: S.goal });
        C.fit(countEl, Math.min(g.rowH * .62, 64), 9);
      } else {
        const side = Math.max(8, g.pad);
        const top = Math.max(3, Math.round(g.gap * .4));
        Object.assign(foundEl.style, { left: side + 'px', right: side + 'px', top: top + 'px', height: (g.topH - top) + 'px' });
        const str = naming ? t('fogOfWar.found') : C.reward();
        foundEl.textContent = str;
        foundEl.style.whiteSpace = str.length > 16 ? 'normal' : 'nowrap';
        if (C.fit(foundEl, Math.min(g.topH * .74, 84), 9) < 11) { foundEl.hidden = true; C.banner(!naming); }
        foundEl.classList.remove('pop');
        if (pop && !S.rm) { void foundEl.offsetWidth; foundEl.classList.add('pop'); }
      }
    }

    // ---- The parrot ----
    const perchPos = i => { const c = G.cells[i]; return c ? { x: c.x + G.cs * .83, y: c.y + G.cs * .9 } : { x: G.w - G.cs * .3, y: G.cs * .6 }; };
    const hoverPos = i => { const c = G.cells[i]; return { x: c.x + G.cs * .56, y: c.y + G.cs * .62 }; };
    const goalPos = i => { const c = G.cells[i]; return { x: Math.min(c.x + G.cs * .97, G.w - 19 * G.pk), y: c.y + G.cs * .87 }; };
    function placeParrot(p) {
      G.par = p;
      E.parrot.setAttribute('transform', `translate(${n1(p.x)} ${n1(p.y)}) scale(${G.pk.toFixed(4)})`);
    }
    const face = dir => E.pz.setAttribute('transform', dir > 0 ? 'scale(-1 1)' : '');
    function wingFlap(on, fast) {
      if (flapAnim) { flapAnim.cancel(); flapAnim = null; }
      if (!on || S.rm) return;
      flapAnim = E.wing.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-62deg)' }, { transform: 'rotate(8deg)' }, { transform: 'rotate(0deg)' }], { duration: fast ? 130 : 220, iterations: Infinity });
    }
    function flyTo(p, dur) {
      if (flight) { flight.cancel(); flight = null; }
      const a = G.par || p, dx = p.x - a.x, dy = p.y - a.y, dist = Math.hypot(dx, dy);
      if (S.rm || dist < 1) { placeParrot(p); face(-1); return Promise.resolve(true); }
      face(dx > 2 ? 1 : -1);
      const lift = Math.min(G.cs * .6, dist * .3 + G.cs * .15);
      wingFlap(true);
      const tw = C.tween(dur, e => placeParrot({ x: a.x + dx * e, y: a.y + dy * e - Math.sin(Math.PI * e) * lift }), C.ease.inOut);
      flight = tw;
      return tw.then(ok => { if (flight === tw) { flight = null; wingFlap(false); face(-1); } return ok; });
    }
    // Flap hard over a square.
    function flapHard(ms) {
      if (S.rm) return;
      wingFlap(true, true);
      E.pb.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-8%)' }, { transform: 'translateY(0)' }], { duration: 200, iterations: Math.max(1, Math.round(ms / 200)) });
      setTimeout(() => { if (!flight) wingFlap(false); }, ms);
    }

    // ---- Fog moves ----
    function puffAway(i, delay, big) {
      const el = fogEl(i);
      if (!el) return;
      puffing.add(i);
      el.style.display = '';
      const fb = el.querySelector('.fb'), fp = el.querySelector('.fp');
      fb.getAnimations().forEach(a => a.cancel()); fp.getAnimations().forEach(a => a.cancel());
      const a1 = fp.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: `scale(${big ? 1.5 : 1.22})`, opacity: 0 }], { duration: big ? 620 : 460, delay, easing: 'ease-out', fill: 'both' });
      const a2 = fb.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 360, delay, easing: 'ease-out', fill: 'both' });
      a1.onfinish = () => { puffing.delete(i); a1.cancel(); a2.cancel(); el.style.display = cleared.includes(i) ? 'none' : ''; };
      const c = G.cells[i], cs = G.cs, R = C.rng(i * 31 + cleared.length * 7 + 3), n = big ? 12 : 7;
      for (let q = 0; q < n; q++) {
        const ang = q / n * Math.PI * 2 + R() * .5, rr = cs * (.14 + R() * .14), r = cs * (big ? .2 : .15) * (.7 + R() * .5);
        const pc = svgEl('circle', { cx: n1(c.x + cs / 2 + Math.cos(ang) * rr), cy: n1(c.y + cs / 2 + Math.sin(ang) * rr), r: n1(r), fill: 'var(--fog-1)', opacity: '0' });
        pc.style.transformBox = 'fill-box'; pc.style.transformOrigin = 'center';
        E.fx.appendChild(pc);
        const d = cs * (big ? .85 : .5);
        pc.animate([{ transform: 'translate(0px, 0px) scale(1)', opacity: .95 }, { transform: `translate(${n1(Math.cos(ang) * d)}px, ${n1(Math.sin(ang) * d)}px) scale(${big ? 1.9 : 1.4})`, opacity: 0 }],
          { duration: big ? 820 : 560, delay, easing: 'cubic-bezier(.2,.6,.3,1)' }).onfinish = () => pc.remove();
      }
    }
    function rollBack(i) {
      const el = fogEl(i);
      if (!el) return;
      puffing.delete(i);
      el.style.display = '';
      const fb = el.querySelector('.fb'), fp = el.querySelector('.fp');
      fb.getAnimations().forEach(a => a.cancel()); fp.getAnimations().forEach(a => a.cancel());
      if (S.rm) return;
      fp.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1.06)', opacity: 1, offset: .7 }, { transform: 'scale(1)', opacity: 1 }], { duration: 380, easing: 'ease-out' });
      fb.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
    }
    function rollIn() {
      if (S.rm) return;
      G.fogEls.forEach((el, i) => {
        const c = G.cells[i], d = (c.c + c.r) * 55;
        el.querySelector('.fp').animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.06)', opacity: 1, offset: .7 }, { transform: 'scale(1)', opacity: 1 }], { duration: 420, delay: d, easing: 'ease-out', fill: 'backwards' });
        el.querySelector('.fb').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, delay: d, fill: 'backwards' });
      });
    }
    // The last fog square shivers now and then.
    function shiver() {
      clearInterval(shiverT);
      if (S.rm || S.count !== S.goal - 1) return;
      shiverT = setInterval(() => {
        if (S.rm || S.count !== S.goal - 1) return clearInterval(shiverT);
        const f = fogList();
        if (f.length !== 1 || puffing.has(f[0])) return;
        fogEl(f[0]).querySelector('.fp').animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-2.6deg)' }, { transform: 'rotate(2.2deg)' }, { transform: 'rotate(-1deg)' }, { transform: 'rotate(0)' }], { duration: 560, easing: 'ease-in-out' });
      }, 3600);
    }

    // ---- The dive into the treasure square ----
    const fullBox = () => ({ x: 0, y: 0, w: G.w, h: G.h });
    function zoomBox(i) {
      const c = G.cells[i], cs = G.cs, y0 = G.topH, y1 = G.h - G.rowH, zh = Math.max(20, y1 - y0);
      const z = clamp(Math.min(G.w, zh) * .86 / cs, 1, 12);
      return { x: c.x + cs * .5 - (G.w / 2) / z, y: c.y + cs * .5 - ((y0 + y1) / 2) / z, w: G.w / z, h: G.h / z };
    }
    function setZoom(box) {
      const vb = box || fullBox();
      G.vb = vb;
      svg.setAttribute('viewBox', `${n1(vb.x)} ${n1(vb.y)} ${n1(vb.w)} ${n1(vb.h)}`);
    }
    function zoomTo(box, dur) {
      if (zoomTw) { zoomTw.cancel(); zoomTw = null; }
      const a = G.vb || fullBox(), b = box || fullBox();
      if (S.rm) { setZoom(box); return Promise.resolve(true); }
      const tw = C.tween(dur, e => setZoom({ x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, w: a.w + (b.w - a.w) * e, h: a.h + (b.h - a.h) * e }), C.ease.inOut);
      zoomTw = tw;
      return tw;
    }

    // ---- Sounds: wind, a chirp, and a little gold ----
    const whoosh = big => C.snd.noise({ type: 'bandpass', freq: 500, freq2: big ? 3200 : 2300, q: .7, dur: big ? .65 : .38, vol: big ? .085 : .05, attack: .07 });
    const unwhoosh = () => C.snd.noise({ type: 'bandpass', freq: 2200, freq2: 450, q: .7, dur: .32, vol: .04, attack: .05 });
    const chirp = (up = true, at = 0) => { C.snd.tone({ f: up ? 1700 : 1500, f2: up ? 2500 : 1050, type: 'triangle', dur: .07, vol: .045, at }); C.snd.tone({ f: up ? 2100 : 1300, f2: up ? 2900 : 900, type: 'triangle', dur: .07, vol: .04, at: at + .09 }); };
    const boing = () => { C.snd.tone({ f: 240, f2: 660, dur: .22, vol: .1 }); C.snd.tone({ f: 660, f2: 520, dur: .12, vol: .06, at: .2 }); };
    const creak = () => C.snd.tone({ f: 110, f2: 190, type: 'sawtooth', dur: .35, vol: .035, lp: 700 });
    const jingle = () => { for (let i = 0; i < 9; i++) C.snd.bell(2200 + ((i * 523) % 1400), { at: .05 + i * .07, vol: .022, dur: .5 }); };
    const fanfare = () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => C.snd.bell(f, { at: i * .12, vol: .05, dur: 1.5 }));

    // ---- Drawing at rest ----
    function stopAll() {
      turn++; naming = false;
      if (flight) { flight.cancel(); flight = null; }
      if (zoomTw) { zoomTw.cancel(); zoomTw = null; }
      wingFlap(false);
      E.pb && E.pb.getAnimations().forEach(a => a.cancel());
      puffing.forEach(i => { const el = fogEl(i); if (el) el.querySelectorAll('.fb, .fp').forEach(x => x.getAnimations().forEach(a => a.cancel())); });
      puffing.clear();
      if (E.fx) E.fx.innerHTML = '';
      clearInterval(shiverT);
    }
    function drawStatic() {
      stopAll();
      fillCleared();
      syncLayers();
      face(-1);
      const atGoal = S.count === S.goal;
      placeParrot(atGoal ? goalPos(cleared[S.goal - 1]) : perchPos(nextPick()));
      setZoom(atGoal ? zoomBox(cleared[S.goal - 1]) : null);
      syncWords(false);
      shiver();
      if (atGoal) C.showAgain(0);
    }

    // ---- One step ----
    function stepAnim(i) {
      const g = now();
      if (!S.rm) puffing.add(i);
      syncLayers();
      syncWords(false);
      shiver();
      const next = nextPick();
      if (S.rm) { placeParrot(perchPos(next)); face(-1); whoosh(false); chirp(true); return; }
      C.busy(1200);
      puffAway(i, 340, false);
      setTimeout(() => { if (g === now()) whoosh(false); }, 300);
      flyTo(hoverPos(i), 360).then(ok => {
        if (!ok || g !== now()) return;
        flapHard(420);
        chirp(true, .1);
        return sleep(430).then(() => { if (g === now()) flyTo(perchPos(next), 380); });
      });
    }
    function backAnim(i) {
      syncLayers();
      syncWords(false);
      shiver();
      rollBack(i);
      unwhoosh(); chirp(false);
      const p = perchPos(nextPick());
      if (S.rm) { placeParrot(p); face(-1); return; }
      C.busy(500);
      flyTo(p, 420);
    }

    // ---- The goal ----
    async function finale(i) {
      const g = now();
      C.busy(6000);
      clearInterval(shiverT);
      if (S.rm) {
        syncLayers(); syncWords(false);
        placeParrot(goalPos(i)); face(-1); setZoom(zoomBox(i));
        fanfare(); jingle();
        C.showAgain(0);
        return;
      }
      puffing.add(i);
      syncLayers('peek');
      E.labels.innerHTML = labelsSvg();
      countEl.textContent = t('of', { n: S.count, goal: S.goal });
      C.fit(countEl, Math.min(G.rowH * .62, 64), 9);
      // The parrot flaps the last fog away, and someone is caught.
      await flyTo(hoverPos(i), 340);
      if (g !== now()) return;
      flapHard(500);
      puffAway(i, 0, true);
      whoosh(true);
      E.tre.innerHTML = treasureSvg('startled');
      const bang = E.tre.querySelector('.bang');
      if (bang) bang.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.3)', offset: .6 }, { transform: 'scale(1)' }], { duration: 360, delay: 260, easing: 'ease-out', fill: 'backwards' });
      E.tre.querySelector('.tre-in').animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-5%)', offset: .4 }, { transform: 'translateY(0)' }], { duration: 380, delay: 240, easing: 'ease-out' });
      setTimeout(() => { if (g === now()) boing(); }, 260);
      // The parrot steps aside so the class sees who was hiding.
      await sleep(380);
      if (g !== now()) return;
      flyTo(goalPos(i), 480);
      await sleep(620);
      if (g !== now()) return;
      // Dive in.
      const labs = E.labels.firstElementChild;
      if (labs) labs.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' });
      countEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
      await zoomTo(zoomBox(i), 950);
      if (g !== now()) return;
      // The chest opens.
      E.labels.innerHTML = '';
      E.tre.innerHTML = treasureSvg('happy');
      const q = sel => E.tre.querySelector(sel);
      creak();
      q('.lid').animate([{ transform: 'scaleY(.15)' }, { transform: 'scaleY(1.08)', offset: .7 }, { transform: 'scaleY(1)' }], { duration: 420, easing: 'ease-out' });
      q('.carrot').animate([{ transform: 'translateY(34%) scale(.7)', opacity: 0 }, { transform: 'translateY(-6%) scale(1.06)', opacity: 1, offset: .65 }, { transform: 'none', opacity: 1 }], { duration: 760, delay: 150, easing: 'ease-out', fill: 'backwards' });
      q('.rays-w').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 150, fill: 'backwards' });
      q('.coins').animate([{ transform: 'scale(.6)' }, { transform: 'scale(1.1)', offset: .6 }, { transform: 'scale(1)' }], { duration: 420, delay: 80, easing: 'ease-out' });
      fountain(16, 200);
      fanfare(); setTimeout(() => { if (g === now()) jingle(); }, 250);
      chirp(true, .5); chirp(true, .75);
      countEl.getAnimations().forEach(a => a.cancel());
      naming = true; syncWords(true);
      await sleep(1600);
      if (g !== now()) return;
      naming = false; syncWords(true);
      C.showAgain(300);
    }
    // Coins fly up out of the chest and land around it.
    function fountain(n, delay = 0) {
      if (S.rm) return;
      const R = C.rng(n * 13 + cleared.length), box = E.tre;
      for (let k = 0; k < n; k++) {
        const dx = (R() - .5) * 90, up = -(26 + R() * 34), land = 24 + R() * 14;
        const c = svgEl('g', {});
        c.innerHTML = '<circle cx="63" cy="52" r="4" fill="#ffd84d" stroke="#b9861a" stroke-width="1.1"/><path d="M61,50 L65,54" stroke="#b9861a" stroke-width="1"/>';
        box.appendChild(c);
        const tf = (f, y) => `translate(${n1(dx * f)}px, ${n1(y)}px)`;
        c.animate([{ transform: tf(0, 0), opacity: 1 }, { transform: tf(.5, up), offset: .45 }, { transform: tf(1, land), offset: .85, opacity: 1 }, { transform: tf(1.04, land), opacity: 0 }],
          { duration: 1300 + R() * 300, delay: delay + k * 45, easing: 'linear', fill: 'backwards' }).onfinish = () => c.remove();
      }
    }
    function unfinale(i) {
      stopAll();
      syncLayers();
      syncWords(false);
      unwhoosh(); chirp(false);
      if (S.rm) { setZoom(null); placeParrot(perchPos(nextPick())); face(-1); return; }
      C.busy(600);
      rollBack(i);
      zoomTo(null, 460);
      flyTo(perchPos(nextPick()), 460);
      shiver();
    }

    // ---- A new island ----
    function newMap() {
      layout(G.w, G.h);
      if (S.rm) { chirp(true); return; }
      C.busy(1300);
      rollIn();
      const p = G.par;
      placeParrot({ x: G.w + G.cs * .4, y: -G.cs * .2 });
      flyTo(p, 800);
      C.snd.noise({ type: 'lowpass', freq: 700, dur: .8, vol: .035, attack: .2 });
      chirp(true, .6);
    }

    // A tap on a fog square picks that square. Anywhere else, the parrot picks.
    svg.addEventListener('click', e => {
      if (!G || S.count >= S.goal) return;
      const m = svg.getScreenCTM();
      if (!m) return;
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
      const c = Math.floor((p.x - G.ox) / G.cs), r = Math.floor((p.y - G.oy) / G.cs);
      if (c < 0 || r < 0 || c >= G.dc || r >= G.dr) return;
      const i = G.idxAt[r * G.dc + c];
      if (i == null || !isFog(i)) return;
      aim = i;
      setTimeout(() => { aim = null; }, 0);
    });

    return {
      round() {
        mapSeed = C.seed();
        assign();
        cleared = []; readKept();
      },
      kept() {
        const was = cleared.join();
        readKept();
        cleared = []; fillCleared();
        if (cleared.join() !== was) drawStatic();
      },
      over() { C.keep({}); },
      again() { C.keep({}); },
      layout,
      render(o) {
        if (o.reason === 'again') { newMap(); return; }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (cleared.length !== o.from) { const keep = S.count; S.count = o.from; fillCleared(); S.count = keep; }
        if (o.dir > 0) {
          const target = isFog(aim) ? aim : o.remote ? calledNext() : nextPick();
          aim = null;
          cleared.push(target);
          if (!o.remote) keepCleared();
          if (S.count === S.goal) { finale(target); return; }
          stepAnim(target);
          return;
        }
        const i = cleared.pop();
        if (!o.remote) keepCleared();
        if (o.from === S.goal) { unfinale(i); return; }
        backAnim(i);
      },
      bump(dir) {
        if (dir <= 0 || S.count !== S.goal) return;
        chirp(true);
        if (S.rm) return;
        jingle();
        fountain(7, 0);
        const c = E.tre.querySelector('.carrot');
        if (c) c.animate([{ transform: 'none' }, { transform: 'translateY(-8%) scale(1.05)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
      },
      theme() { syncLayers(); },
      motion() { drawStatic(); },
      state() {
        return G && { cleared: cleared.slice(), size: Math.round(G.cs), squares: G.cells.map(c => [Math.round(c.x), Math.round(c.y)]) };
      }
    };
  }
});
