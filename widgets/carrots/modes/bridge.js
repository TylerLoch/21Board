/*
 * Bridge.
 * A parade of animals waits on one cliff, and a picnic waits on the other. The class builds a real cable-stayed bridge
 * the way real ones are built: from both cliffs at once, one deck piece and one cable per tap, over a blueprint of the
 * whole plan. The gap in the middle shrinks, so the class can see from the back how close it is.
 * One step before the goal, a crane (the bird) flies in with the last piece and dangles it over the gap.
 * At the goal it drops the piece in with a clunk, the cables ring one by one, flags pop up, and the parade marches across:
 * a duck with a flag, a moose with a cake on its antlers, a frog with a sandwich, a bear with a watermelon, and a very
 * slow snail. They set out the picnic, and when the snail finally arrives it puts its cherry on top of the cake.
 * The bridge always spans the window: tall windows get tall towers and a deep canyon, short ones a long low bridge. New
 * bridge moves the parade on to another land: meadow, canyon, snow, or candy.
 * A prize flies over the bridge from the start, and the class cheers at the end. When the finish line is a cheer itself,
 * it's the one they cheer.
 */
Carrots.mode({
  key: 'bridge',
  again: 'bridge.again',
  css: `
    /* ---- Bridge ---- */
    :root { --pill-bg: #fffaf0; --pill-fg: #3b2414; --pill-edge: rgba(228, 87, 46, .55); }
    :root[data-dark="1"] { --pill-bg: #20233a; --pill-fg: #ffe6c8; --pill-edge: rgba(255, 160, 110, .5); }
    #win { background: #8ccff2; }
    :root[data-dark="1"] #win { background: #18204a; }
    #scene { position: absolute; inset: 0; width: 100%; height: 100%; display: block; overflow: hidden; }
    #win [hidden] { display: none !important; }
    #words, #count, #cheer {
      position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center;
      white-space: nowrap; overflow: hidden; pointer-events: none;
    }
    #words {
      border-radius: 999px; padding: 0 .8em; font-weight: 850; letter-spacing: -.01em; color: var(--pill-fg);
      background: var(--pill-bg); box-shadow: inset 0 0 0 2px var(--pill-edge), 0 4px 16px rgba(0, 0, 0, .18);
    }
    #words.pop { animation: pop .6s cubic-bezier(.2, .9, .3, 1.35) both; }
    #count {
      font-weight: 800; color: #fff; font-variant-numeric: tabular-nums;
      text-shadow: 0 2px 6px rgba(0, 0, 0, .6), 0 0 2px rgba(0, 0, 0, .7);
    }
    #cheer {
      padding: 0 .5em; border-radius: .6em; font-weight: 900; color: #5a1f12; background: #fff4d6;
      box-shadow: inset 0 0 0 .1em #ff8a3d, 0 6px 20px rgba(0, 0, 0, .3);
    }
    #cheer.show { animation: pop .6s cubic-bezier(.2, .9, .3, 1.4) both; }
    @keyframes pop { from { transform: scale(.3); opacity: 0; } to { transform: none; opacity: 1; } }
  
    /* The parade */
    .ani .bob, .ani .lg, .flagT { transform-box: fill-box; }
    .ani .bob { transform-origin: 50% 100%; }
    .ani .lg { transform-origin: 50% 0%; }
    .ani.eager .bob { animation: eager .46s ease-in-out infinite alternate; }
    .ani.eager.e2 .bob { animation-delay: -.2s; }
    .ani.eager.e3 .bob { animation-delay: -.33s; }
    @keyframes eager { from { transform: translateY(0); } to { transform: translateY(-9%); } }
    .ani.walk .lg.a { animation: leg .3s ease-in-out infinite alternate; }
    .ani.walk .lg.b { animation: leg .3s ease-in-out infinite alternate-reverse; }
    @keyframes leg { from { transform: rotate(20deg); } to { transform: rotate(-20deg); } }
    .eye { transform-box: fill-box; transform-origin: center; animation: blink 4.6s infinite; }
    @keyframes blink { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(.1); } }
    .flame { transform-box: fill-box; transform-origin: 50% 100%; animation: flame .4s ease-in-out infinite alternate; }
    @keyframes flame { from { transform: scale(.85, .8); } to { transform: scale(1.1, 1.15); } }
  
    /* The crane */
    .wing { transform-box: fill-box; transform-origin: 40% 100%; animation: flap .34s ease-in-out infinite alternate; }
    @keyframes flap { from { transform: scaleY(1); } to { transform: scaleY(-.5); } }
    #hover .hb { animation: hov 1.7s ease-in-out infinite alternate; }
    @keyframes hov { from { transform: translateY(calc(var(--hb) * -1)); } to { transform: translateY(var(--hb)); } }
  
    /* Sky, river, and party */
    .tw { animation: tw 2.8s ease-in-out infinite alternate; }
    @keyframes tw { from { opacity: .35; } to { opacity: 1; } }
    .aur { animation: aur 6s ease-in-out infinite alternate; }
    @keyframes aur { from { opacity: .22; } to { opacity: .5; } }
    .wave { animation: wave 2.6s ease-in-out infinite alternate; }
    @keyframes wave { from { transform: translateX(calc(var(--wv) * -1)); } to { transform: translateX(var(--wv)); } }
    .fall { animation: fall .7s linear infinite; }
    @keyframes fall { from { stroke-dashoffset: var(--fl); } to { stroke-dashoffset: 0; } }
    .heart { transform-box: fill-box; transform-origin: center; animation: float 2.8s ease-out infinite; }
    @keyframes float { 0% { transform: translateY(0) scale(.6); opacity: 0; } 25% { opacity: 1; } 100% { transform: translateY(-160%) scale(1); opacity: 0; } }
    .lamp { animation: tw 1.8s ease-in-out infinite alternate; }
  
    body.rm .ani .bob, body.rm .ani .lg, body.rm .eye, body.rm .flame, body.rm .wing, body.rm #hover .hb, body.rm .tw, body.rm .aur,
    body.rm .wave, body.rm .fall, body.rm .heart, body.rm .lamp, body.rm #words.pop, body.rm #cheer.show { animation: none !important; }
    body.rm .heart { opacity: .9; }
  `,
  html: `
    <svg id="scene" aria-hidden="true"></svg>
    <div id="words" hidden></div>
    <div id="cheer" hidden></div>
    <div id="count"></div>
  `,
  start(C) {
    'use strict';
    const { S, t, h, clamp, sleep } = C;
    const LANDS = ['meadow', 'canyon', 'snow', 'candy'];
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('scene'), wordsEl = $('words'), countEl = $('count'), cheerEl = $('cheer');
    const n1 = v => Math.round(v * 10) / 10;
    const css = (name, d) => parseFloat(getComputedStyle(win).getPropertyValue(name)) || d;
    let land = 0, G = {}, E = {}, walk = null, picnic = false, craneSt = 'none', cheerOn = false, paradeSt = 'wait', run = 0;

    // ---- Colors: each land by day and by night. The bridge takes the land's own color. ----
    const PAL = {
      meadow: {
        l: { sky1: '#6ec3f0', sky2: '#d8f1ff', far1: '#b4e0a6', far2: '#8fcf86', top: '#6cc04a', top2: '#4fa233', cliff: '#c08a58', cliff2: '#a87346', river: '#3a9ad6', river2: '#c9ecff' },
        d: { sky1: '#0f1736', sky2: '#2e3a74', far1: '#2a4a5e', far2: '#203c4f', top: '#3d7d47', top2: '#2e6538', cliff: '#6e5141', cliff2: '#5a4234', river: '#244f80', river2: '#6fa6dc' },
        bl: { girder: '#e4572e', girder2: '#b8401e', pylon: '#e4572e', pylon2: '#b03a1a', cable: '#b9441f', flag: '#e4572e' },
        bd: { girder: '#f06a3d', girder2: '#c24f27', pylon: '#f06a3d', pylon2: '#c24f27', cable: '#ffb08a', flag: '#ff8a5c' }
      },
      canyon: {
        l: { sky1: '#f5ad62', sky2: '#ffe9c8', far1: '#eaa676', far2: '#d78955', top: '#e3ab68', top2: '#c98a48', cliff: '#c75f37', cliff2: '#a84a28', river: '#2aa9bd', river2: '#c4f2f7' },
        d: { sky1: '#1c1233', sky2: '#5a3152', far1: '#5c3346', far2: '#4a2838', top: '#8a5a3c', top2: '#6e462e', cliff: '#6e3526', cliff2: '#5a2a1e', river: '#22677d', river2: '#6cc2d4' },
        bl: { girder: '#1f9e9a', girder2: '#157471', pylon: '#1f9e9a', pylon2: '#136b67', cable: '#11605d', flag: '#1f9e9a' },
        bd: { girder: '#35c2bc', girder2: '#22908b', pylon: '#35c2bc', pylon2: '#22908b', cable: '#a6f2ec', flag: '#35c2bc' }
      },
      snow: {
        l: { sky1: '#9fd2f7', sky2: '#eef8ff', far1: '#d3e3f3', far2: '#b5cbe3', top: '#ffffff', top2: '#d4e4f4', cliff: '#7f92ab', cliff2: '#6a7d96', river: '#3f9bd0', river2: '#e6f7ff' },
        d: { sky1: '#08142b', sky2: '#1d3358', far1: '#2a3f5f', far2: '#22354f', top: '#d3e0ef', top2: '#a6b8cf', cliff: '#3f4d66', cliff2: '#333f55', river: '#275f8c', river2: '#9ad0f2' },
        bl: { girder: '#d93a3a', girder2: '#a82828', pylon: '#d93a3a', pylon2: '#a32626', cable: '#9e2a2a', flag: '#d93a3a' },
        bd: { girder: '#ef5a5a', girder2: '#c13d3d', pylon: '#ef5a5a', pylon2: '#c13d3d', cable: '#ffb6b6', flag: '#ef5a5a' }
      },
      candy: {
        l: { sky1: '#ffb3da', sky2: '#fff0f8', far1: '#ffcde3', far2: '#b3ead3', top: '#ff8cc0', top2: '#ef659f', cliff: '#8a5434', cliff2: '#f6dcae', river: '#6b3a20', river2: '#b07a52' },
        d: { sky1: '#24123a', sky2: '#552e6a', far1: '#6b3a6e', far2: '#2f5a50', top: '#cf6aa0', top2: '#a84d80', cliff: '#4f2e1d', cliff2: '#b0916a', river: '#3d2112', river2: '#8a5838' },
        bl: { girder: '#ff4f7b', girder2: '#d33462', pylon: 'url(#cane)', pylon2: '#c2185b', cable: '#c2185b', flag: '#ff4f7b' },
        bd: { girder: '#ff6f95', girder2: '#d94a74', pylon: 'url(#cane)', pylon2: '#d94a74', cable: '#ffd1e0', flag: '#ff6f95' }
      }
    };
    const GOLD = '#ffc93c';
    const FLAGS = ['#ff5a5a', '#ffd43f', '#3fc4a0', '#ff8fc0', '#5aa8ff', '#b98cff'];

    // ---- The pieces: step k places piece pieceOf(k). Sides take turns from the cliffs in; the last piece closes the gap. ----
    const closeIdx = n => Math.ceil((n - 1) / 2);
    const pieceOf = (k, n) => k >= n ? closeIdx(n) : k % 2 ? (k - 1) / 2 : n - k / 2;
    const builtSet = (cnt, n) => { const b = new Set(); for (let k = 1; k <= cnt; k++) b.add(pieceOf(k, n)); return b; };

    // ---- The parade, drawn facing right with feet at y = 0 in a 100-unit box. [left, right, top] extents in that box. ----
    const eyeAt = (x, y, r) => `<g class="eye"><circle cx="${x}" cy="${y}" r="${r}" fill="#1d1b2b"/><circle cx="${x + r * .35}" cy="${y - r * .4}" r="${r * .36}" fill="#fff"/></g>`;
    const ITEM = {
      flag: c => `<line x1="0" y1="0" x2="0" y2="-80" stroke="#7a5236" stroke-width="3.6" stroke-linecap="round"/><path d="M1,-80 L36,-69 L1,-57Z" fill="${c}"/><circle cx="0" cy="-82" r="3.4" fill="${GOLD}"/>`,
      melon: () => `<ellipse cx="0" cy="-17" rx="23" ry="17" fill="#3f9a3a"/><path d="M-19,-26 q19,-8 38,0 M-23,-16 q23,-6 46,0 M-19,-7 q19,5 38,0" stroke="#2a7428" stroke-width="3.2" fill="none"/><ellipse cx="-8" cy="-26" rx="7" ry="3.4" fill="#fff" opacity=".35"/>`,
      sandwich: () => `<rect x="-21" y="-9" width="42" height="9" rx="3.5" fill="#e9b468"/><path d="M-23,-10 q4,-5 8,0 t8,0 t8,0 t8,0 t8,0 t6,0" stroke="#5cbf3f" stroke-width="4.5" fill="none" stroke-linecap="round"/><rect x="-19" y="-17" width="38" height="5" rx="2" fill="#ff5a4a"/><path d="M-20,-18 L20,-18 L14,-12 L-14,-12Z" fill="#ffd43f"/><path d="M-21,-18 Q-21,-34 0,-35 Q21,-34 21,-18Z" fill="#f2c27a"/><g fill="#fff4dc"><ellipse cx="-8" cy="-27" rx="1.8" ry="1.1"/><ellipse cx="3" cy="-30" rx="1.8" ry="1.1"/><ellipse cx="11" cy="-25" rx="1.8" ry="1.1"/></g>`,
      cake: () => `<ellipse cx="0" cy="-2" rx="26" ry="4" fill="#ffffff" stroke="#dcd6cc" stroke-width="1.2"/><rect x="-20" y="-20" width="40" height="18" rx="3" fill="#f7d9a8"/><path d="M-20,-14 L-20,-20 L20,-20 L20,-13 q-3,4 -6,0 q-3,5 -7,0 q-3,4 -7,0 q-3,5 -7,0 q-3,4 -6,0 q-3,4 -7,1Z" fill="#ff8fc0"/><rect x="-14" y="-33" width="28" height="13" rx="3" fill="#f7d9a8"/><path d="M-14,-28 L-14,-33 L14,-33 L14,-27 q-3,4 -6,0 q-3,4 -5,0 q-3,4 -5,0 q-3,4 -6,0 q-2,3 -6,1Z" fill="#ff8fc0"/><rect x="-1.6" y="-44" width="3.2" height="11" rx="1" fill="#7fc8ff"/><ellipse class="flame" cx="0" cy="-48" rx="2.8" ry="4.4" fill="#ffb02e"/>`,
      cherry: () => `<path d="M0,-12 q3,-10 10,-12" stroke="#4a7a2a" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M8,-23 q6,-4 9,1 q-5,3 -9,-1Z" fill="#5cbf3f"/><circle cx="0" cy="-7" r="7.5" fill="#e3263a"/><circle cx="-2.6" cy="-9.6" r="2.2" fill="#fff" opacity=".6"/>`
    };
    const ANIMALS = {
      duck: { ext: [-.4, .5, 1.18], item: 'flag', carry: [-8, -34, 1], art: () =>
        `<g class="lg a"><path d="M-7,-16 L-9,0 l9,0" stroke="#f08a1c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>` +
        `<g class="lg b"><path d="M7,-16 L7,0 l9,0" stroke="#f08a1c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>` +
        `<path d="M-30,-40 q-12,-12 -8,-22 q8,8 16,10z" fill="#f6c626"/>` +
        `<ellipse cx="-2" cy="-34" rx="31" ry="22" fill="#ffd43f"/>` +
        `<circle cx="18" cy="-62" r="17" fill="#ffd43f"/>` +
        `<path d="M31,-63 q15,-3 17,3 q-8,6 -17,3z" fill="#ff8c1a"/>` + eyeAt(22, -67, 3.8) +
        `<ellipse cx="14" cy="-56" rx="4.4" ry="2.8" fill="#ff8fa8" opacity=".6"/>` },
      moose: { ext: [-.46, .64, 1.5], item: 'cake', carry: [41, -126, .9], art: () =>
        `<g class="lg a"><path d="M-30,-50 L-32,0 M10,-50 L12,0" stroke="#5e3920" stroke-width="8" stroke-linecap="round"/></g>` +
        `<g class="lg b"><path d="M-18,-50 L-16,0 M22,-50 L20,0" stroke="#4c2e19" stroke-width="8" stroke-linecap="round"/></g>` +
        `<path d="M-40,-66 q-8,-2 -6,8" stroke="#5e3920" stroke-width="5" fill="none" stroke-linecap="round"/>` +
        `<ellipse cx="-8" cy="-62" rx="38" ry="23" fill="#7a4b2a"/>` +
        `<path d="M16,-74 Q26,-90 30,-100 L46,-94 Q40,-76 26,-56Z" fill="#7a4b2a"/>` +
        `<path d="M28,-104 Q42,-115 56,-104 L68,-92 Q73,-83 63,-81 L46,-84 Q32,-88 28,-98Z" fill="#865532"/>` +
        `<ellipse cx="63" cy="-86" rx="8" ry="6" fill="#a9764a"/><ellipse cx="66" cy="-87" rx="2" ry="1.4" fill="#3a2414"/>` +
        `<path d="M48,-83 q3,11 -3,16 q-4,-8 -1,-15z" fill="#5e3920"/>` +
        `<g fill="#ecd6a6" stroke="#cdb27c" stroke-width="1.5" stroke-linejoin="round"><path d="M32,-106 C20,-110 12,-118 14,-128 l6,5 l1,-10 l6,8 l3,-10 l5,9 C38,-118 38,-111 36,-106Z"/><path d="M42,-106 C46,-114 54,-120 64,-122 l-4,7 l9,-1 l-6,7 l9,1 l-7,6 C54,-106 48,-104 44,-103Z"/></g>` +
        `<ellipse cx="34" cy="-108" rx="5" ry="9" fill="#6a3f22" transform="rotate(-35 34 -108)"/>` + eyeAt(45, -99, 3.4) },
      frog: { ext: [-.33, .36, 1.0], item: 'sandwich', carry: [8, -54, .8], art: () =>
        `<g class="lg a"><ellipse cx="-16" cy="-8" rx="15" ry="9" fill="#46a856"/></g><g class="lg b"><ellipse cx="16" cy="-4" rx="11" ry="5" fill="#46a856"/></g>` +
        `<path d="M-8,-36 L-2,-50 M22,-36 L20,-50" stroke="#46a856" stroke-width="6" stroke-linecap="round"/>` +
        `<ellipse cx="0" cy="-24" rx="27" ry="22" fill="#5cc46b"/><ellipse cx="8" cy="-17" rx="15" ry="13" fill="#d2f5ae"/>` +
        `<circle cx="-4" cy="-42" r="10.5" fill="#5cc46b"/><circle cx="18" cy="-41" r="10.5" fill="#5cc46b"/>` +
        `<circle cx="-4" cy="-43" r="7" fill="#fff"/><circle cx="18" cy="-42" r="7" fill="#fff"/>` + eyeAt(-2, -43, 3.8) + eyeAt(20, -42, 3.8) +
        `<path d="M4,-29 q10,8 20,0" stroke="#2f7f3c" stroke-width="2.8" fill="none" stroke-linecap="round"/>` +
        `<ellipse cx="-12" cy="-28" rx="4.4" ry="2.8" fill="#ff8fa8" opacity=".55"/>` },
      bear: { ext: [-.37, .52, 1.12], item: 'melon', carry: [27, -26, .95], art: () =>
        `<g class="lg a"><rect x="-24" y="-24" width="15" height="24" rx="7" fill="#8f5a30"/></g><g class="lg b"><rect x="7" y="-24" width="15" height="24" rx="7" fill="#7d4e28"/></g>` +
        `<ellipse cx="0" cy="-46" rx="34" ry="32" fill="#a8693a"/><ellipse cx="7" cy="-42" rx="18" ry="21" fill="#d9a46f"/>` +
        `<circle cx="16" cy="-86" r="22" fill="#a8693a"/>` +
        `<circle cx="0" cy="-103" r="8.5" fill="#a8693a"/><circle cx="0" cy="-103" r="4.2" fill="#d9a46f"/><circle cx="29" cy="-105" r="8.5" fill="#a8693a"/><circle cx="29" cy="-105" r="4.2" fill="#d9a46f"/>` +
        `<ellipse cx="32" cy="-80" rx="11.5" ry="8.5" fill="#e6be8f"/><ellipse cx="39" cy="-83" rx="4.6" ry="3.4" fill="#2a1a10"/>` +
        `<path d="M30,-74 q4,3.5 8,0" stroke="#2a1a10" stroke-width="2.2" fill="none" stroke-linecap="round"/>` + eyeAt(22, -92, 3.5) },
      snail: { ext: [-.37, .42, .7], item: 'cherry', carry: [-5, -49, 1], art: () =>
        `<path d="M-34,0 Q-38,-10 -22,-12 L18,-12 Q29,-14 31,-26 L37,-27 Q42,-6 28,0Z" fill="#ffc48a"/>` +
        `<path d="M29,-24 L26,-42 M34,-25 L37,-42" stroke="#ffc48a" stroke-width="3.6" stroke-linecap="round"/>` +
        `<circle cx="26" cy="-43" r="3.8" fill="#fff"/><circle cx="37" cy="-43" r="3.8" fill="#fff"/><circle cx="27" cy="-43" r="2.1" fill="#1d1b2b"/><circle cx="38" cy="-43" r="2.1" fill="#1d1b2b"/>` +
        `<circle cx="-4" cy="-28" r="22" fill="#ee96bc"/>` +
        `<path d="M-4,-28 m0,-4 a4,4 0 1,1 -4,4 a8,8 0 1,1 8,8 a13,13 0 1,1 -13,-13 a18,18 0 1,1 18,18" stroke="#c4608e" stroke-width="3" fill="none" stroke-linecap="round"/>` +
        `<path d="M29,-17 q4,3 7,0" stroke="#a0603a" stroke-width="2" fill="none" stroke-linecap="round"/>` }
    };
    const ORDER = ['duck', 'moose', 'frog', 'bear', 'snail'];
    const PLACE_K = 1.3;  // Food set out on the blanket shows a little bigger than it was carried.

    // The crane (the bird) that brings the last piece. Flying, its beak tip is at (64, -4). Perched, its feet are at (0, 0).
    const CRANE_FLY = `<path d="M-30,4 L-62,9 M-30,8 L-60,15" stroke="#3a3a3a" stroke-width="2.6" stroke-linecap="round"/>` +
      `<path d="M-34,-3 L-50,3 L-34,8Z" fill="#2a2a2a"/>` +
      `<path d="M10,-4 Q28,-10 40,-7" stroke="#2a2a2a" stroke-width="7" stroke-linecap="round" fill="none"/>` +
      `<ellipse cx="-8" cy="0" rx="29" ry="12" fill="#f7f7f2"/>` +
      `<g class="wing"><path d="M-16,-5 Q-8,-46 22,-58 Q14,-30 10,-5Z" fill="#fbfbf6" stroke="#d5d5cc" stroke-width="1.2"/><path d="M12,-47 Q20,-55 22,-58 Q18,-44 15,-37Z" fill="#2a2a2a"/></g>` +
      `<circle cx="43" cy="-7" r="7.5" fill="#f7f7f2"/><path d="M38,-12 a6,5 0 0,1 10,0Z" fill="#e3263a"/>` +
      `<path d="M49,-8.5 L65,-4.5 L49,-3Z" fill="#c9a24a"/><circle cx="45" cy="-8" r="1.7" fill="#111"/>`;
    const CRANE_PERCH = `<path d="M-4,0 L-2,-30 M6,0 L4,-30" stroke="#3a3a3a" stroke-width="2.6" stroke-linecap="round"/>` +
      `<path d="M-20,-38 Q-36,-30 -28,-20 Q-18,-27 -13,-34Z" fill="#2a2a2a"/>` +
      `<ellipse cx="0" cy="-40" rx="22" ry="13" fill="#f7f7f2" transform="rotate(-10 0 -40)"/>` +
      `<path d="M-12,-46 Q8,-53 18,-42 Q4,-33 -12,-38Z" fill="#e6e6dc"/>` +
      `<path d="M13,-46 Q21,-62 16,-78" stroke="#2a2a2a" stroke-width="6" fill="none" stroke-linecap="round"/>` +
      `<circle cx="17" cy="-82" r="6.8" fill="#f7f7f2"/><path d="M12,-86 a5.5,4.5 0 0,1 10,0Z" fill="#e3263a"/>` +
      `<path d="M22,-83.5 L37,-80.5 L22,-79Z" fill="#c9a24a"/><circle cx="19" cy="-83" r="1.6" fill="#111"/>`;

    // ---- Where everything goes ----
    function geometry(W, H) {
      const btn = css('--btn', 40), gap = css('--btn-gap', 8);
      const pad = clamp(Math.min(W, H) * .025, 3, 18);
      const showWords = !!C.prize() && H >= 180 && W >= 240;
      const topH = showWords ? clamp(Math.min(H * .105, W * .13), 30, 92) : pad;
      const botH = Math.max(btn + gap * 2, clamp(H * .12, 30, 112));
      const bankW = Math.round(clamp(W * .22, 40, W * .28));
      const xL = bankW, xR = W - bankW, span = xR - xL, n = S.goal;
      const A = clamp(Math.min(bankW * .5, H * .125), 12, 120);
      const deckT = clamp(span * .045, 5, 38), pw = clamp(span * .034, 5, 30), capH = clamp(pw * .6, 3, 16);
      const avail = H - topH - botH;
      const craneRoom = A * 1.18 + capH;
      const gMin = Math.max(avail * .14, 8);
      const room = avail - gMin - deckT - craneRoom - pad;
      const P = Math.max(A * 1.6, Math.min(span * (W / H < .8 ? 1.05 : .85), room));
      const extra = Math.max(0, room - P);
      const yTop = topH + pad + craneRoom + extra * .5, yD = yTop + P;
      const c = closeIdx(n);
      const g = { W, H, btn, gap, pad, showWords, topH, botH, bankW, xL, xR, span, n, A, k: A / 100, deckT, pw, capH, P, yTop, yD, c,
        nL: c, nR: n - 1 - c, seg: span / n, gb: clamp(A * .3, 3, 26), railH: clamp(A * .26, 3, 22) };
      g.riverY = H - clamp((H - yD) * .42, 8, botH * 1.15);
      g.kc = A * 1.25 / 100;
      // The crane hangs the last piece over the gap.
      const cx = xL + (c + .5) * g.seg;
      const clear = Math.max(deckT * 1.5, A * .35);
      const rope = clamp(P * .34, 8, A * 2.2);
      let beakY = yD - deckT - clear - rope;
      beakY = Math.max(beakY, topH + pad + 56 * g.kc);
      g.hover = { x: cx, y: beakY, rope: Math.max(6, yD - deckT - clear - beakY) };
      g.perch = { x: xR, y: yTop - capH };
      return g;
    }
    // Waiting spots on the near cliff, picnic spots on the far one, in parade order.
    function spots() {
      const g = G, A = g.A, ext = id => ANIMALS[id].ext;
      const front = g.xL - g.pw * .7 - 2 - ext('duck')[1] * A;
      const backMin = 3 - ext('snail')[0] * A;
      const sp = Math.max(A * .5, Math.min(A * .82, (front - backMin) / 4));
      g.wait = ORDER.map((id, i) => { const x = front - i * sp; return { x, y: g.yD, vis: x + ext(id)[0] * A >= 2 }; });
      // Animals that don't fit wait out of sight and join the parade from the edge.
      g.wait.forEach((w, i) => { if (!w.vis) w.x = -ext(ORDER[i])[1] * A - 6 - i * sp * .6; });
      const bx = (g.xR + g.W) / 2 + g.pw * .4, bw = Math.min(g.bankW * .74, A * 3.2);
      g.blanket = { x: bx, w: bw };
      const lo = g.xR - g.span * .3, hi = g.W - Math.max(3, A * .06);
      const fitX = (id, x) => clamp(x, lo - ext(id)[0] * A, hi - ext(id)[1] * A);
      const P = {};
      P.duck = { x: fitX('duck', hi), y: g.yD };
      P.moose = { x: fitX('moose', bx + bw * .08), y: g.yD - A * .17 };
      P.bear = { x: fitX('bear', Math.min(bx - bw * .36, P.moose.x - A * .55)), y: g.yD - A * .17 };
      P.frog = { x: fitX('frog', Math.min(bx - bw * .5 - A * .22, P.bear.x - A * .42)), y: g.yD };
      P.snail = { x: fitX('snail', P.frog.x - A * .7), y: g.yD };
      g.pic = ORDER.map(id => P[id]);
      g.place = { melon: [bx - bw * .26, g.yD - A * .02], cake: [bx + bw * .06, g.yD - A * .08], sandwich: [bx + bw * .36, g.yD - A * .01] };
    }

    // ---- Drawing ----
    function hillPath(pts, W, H) {
      let d = `M-4,${n1(H + 4)} L-4,${n1(pts[0][1])}`;
      for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; d += ` Q${n1(x0 + (x1 - x0) * .5)},${n1(y0)} ${n1(x0 + (x1 - x0) * .5 + (x1 - x0) * .25)},${n1((y0 + y1) / 2)} T${n1(x1)},${n1(y1)}`; }
      return d + ` L${n1(W + 4)},${n1(H + 4)}Z`;
    }
    function farLayer(L, pal, r) {
      const g = G, W = g.W, H = g.H, top = g.yD - g.P * .26, low = g.yD - g.P * .06;
      let o = '';
      if (L === 'canyon') {
        [[pal.far1, top, .9], [pal.far2, low, 1.1]].forEach(([col, y, s]) => {
          let x = -10, d = `M-10,${H + 4}`;
          while (x < W + 10) { const w = (40 + r() * 70) * s * (W / 800 + .4), hh = (r() * .5 + .3) * g.P * .22 * s; d += ` L${n1(x)},${n1(y + g.P * .06)} L${n1(x + w * .12)},${n1(y - hh)} L${n1(x + w * .88)},${n1(y - hh)} L${n1(x + w)},${n1(y + g.P * .06)}`; x += w * (1 + r() * .5); }
          o += `<path d="${d} L${W + 10},${H + 4}Z" fill="${col}"/>`;
        });
      } else if (L === 'snow') {
        [[pal.far1, top, 1.2], [pal.far2, low, .9]].forEach(([col, y, s], li) => {
          let x = -20, pts = [[-20, y + 30]], caps = '';
          while (x < W + 20) { const w = (60 + r() * 90) * s * (W / 900 + .4), hh = (r() * .6 + .5) * g.P * .24 * s; pts.push([x + w * .5, y - hh]); caps += `<path d="M${n1(x + w * .5 - w * .16)},${n1(y - hh + w * .16 * hh / (w * .5) * 1.6)} L${n1(x + w * .5)},${n1(y - hh)} L${n1(x + w * .5 + w * .16)},${n1(y - hh + w * .16 * hh / (w * .5) * 1.6)} l${n1(-w * .06)},${n1(w * .03)} l${n1(-w * .05)},${n1(-w * .03)} l${n1(-w * .05)},${n1(w * .03)}Z" fill="#fff" opacity="${li ? .85 : .7}"/>`; pts.push([x + w, y]); x += w; }
          o += `<path d="M-20,${H + 4} ${pts.map(p => 'L' + n1(p[0]) + ',' + n1(p[1])).join(' ')} L${W + 20},${H + 4}Z" fill="${col}"/>` + caps;
        });
      } else {
        [[pal.far1, top], [pal.far2, low]].forEach(([col, y], li) => {
          const pts = [], step = Math.max(60, W / 5);
          for (let x = -step * r(); x < W + step; x += step * (.7 + r() * .6)) pts.push([x, y - r() * g.P * .12]);
          o += `<path d="${hillPath(pts, W, H)}" fill="${col}"/>`;
          if (L === 'candy') {
            const cols = ['#fff', '#ffd43f', '#5aa8ff', '#ff5a8a', '#3fc4a0'];
            for (let i = 0; i < 26; i++) { const x = r() * W, yy = y + 8 + r() * g.P * .25; o += `<rect x="${n1(x)}" y="${n1(yy)}" width="${n1(Math.max(2, g.A * .1))}" height="${n1(Math.max(1, g.A * .035))}" rx="1" fill="${cols[i % 5]}" opacity="${li ? .75 : .55}" transform="rotate(${(r() * 180) | 0} ${n1(x)} ${n1(yy)})"/>`; }
          }
          if (L === 'meadow' && li === 0) for (let i = 0; i < 6; i++) { const x = r() * W, s = g.P * .05 * (.7 + r() * .6); o += `<circle cx="${n1(x)}" cy="${n1(y - s * .4)}" r="${n1(s)}" fill="${pal.far2}"/><circle cx="${n1(x + s * .8)}" cy="${n1(y - s * .1)}" r="${n1(s * .75)}" fill="${pal.far2}"/>`; }
        });
      }
      return o;
    }
    function skyBits(L, dark, pal, r) {
      const g = G, W = g.W, sr = clamp(g.A * .5, 6, 44);
      const sx = clamp(g.bankW * .45, sr + 4, W * .3), sy = clamp(g.yTop + g.P * .12, g.topH + sr + 4, g.yD - g.P * .4);
      let o = '';
      if (dark) {
        const n = Math.min(70, Math.round(W * g.yD / 7000));
        for (let i = 0; i < n; i++) { const x = r() * W, y = r() * (g.yD - g.P * .3), rr = .6 + r() * 1.5; o += `<circle class="${i % 3 ? '' : 'tw'}" style="animation-delay:-${(r() * 3).toFixed(1)}s" cx="${n1(x)}" cy="${n1(y)}" r="${n1(rr * Math.max(1, g.A / 50))}" fill="#fff" opacity="${(.5 + r() * .5).toFixed(2)}"/>`; }
        if (L === 'snow') {
          const y0 = g.yTop + g.P * .1;
          o += `<path class="aur" d="M-10,${n1(y0)} C${n1(W * .25)},${n1(y0 - g.P * .25)} ${n1(W * .5)},${n1(y0 + g.P * .15)} ${n1(W + 10)},${n1(y0 - g.P * .1)}" stroke="#5dffb0" stroke-width="${n1(g.P * .12)}" fill="none" stroke-linecap="round" opacity=".35"/>`;
          o += `<path class="aur" style="animation-delay:-3s" d="M-10,${n1(y0 + g.P * .12)} C${n1(W * .3)},${n1(y0 - g.P * .08)} ${n1(W * .6)},${n1(y0 + g.P * .3)} ${n1(W + 10)},${n1(y0 + g.P * .05)}" stroke="#b388ff" stroke-width="${n1(g.P * .07)}" fill="none" stroke-linecap="round" opacity=".3"/>`;
        }
        o += `<mask id="moonM" maskUnits="userSpaceOnUse" x="${n1(sx - sr * 2)}" y="${n1(sy - sr * 2)}" width="${n1(sr * 4)}" height="${n1(sr * 4)}"><circle cx="${n1(sx)}" cy="${n1(sy)}" r="${n1(sr)}" fill="#fff"/><circle cx="${n1(sx + sr * .42)}" cy="${n1(sy - sr * .25)}" r="${n1(sr * .86)}" fill="#000"/></mask>`;
        o += `<circle cx="${n1(sx)}" cy="${n1(sy)}" r="${n1(sr * 2)}" fill="url(#moonGlow)"/><circle cx="${n1(sx)}" cy="${n1(sy)}" r="${n1(sr)}" fill="#fff6d8" mask="url(#moonM)"/>`;
      } else {
        o += `<circle cx="${n1(sx)}" cy="${n1(sy)}" r="${n1(sr * 1.7)}" fill="#fff6c8" opacity=".45"/><circle cx="${n1(sx)}" cy="${n1(sy)}" r="${n1(sr)}" fill="${L === 'canyon' ? '#fff1b0' : '#ffe066'}"/>`;
        const cc = L === 'candy' ? ['#fff', '#ffe1f0'] : ['#fff', '#f2f8ff'];
        [[.32, .1, 1], [.7, .02, .8], [.88, .3, .65]].forEach(([fx, fy, s]) => {
          const x = W * fx, y = g.yTop + g.P * fy, u = clamp(g.A * .42 * s, 5, 50);
          o += `<g opacity=".92"><ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(u * 2.3)}" ry="${n1(u * .8)}" fill="${cc[1]}"/><circle cx="${n1(x - u * .8)}" cy="${n1(y - u * .3)}" r="${n1(u * .9)}" fill="${cc[0]}"/><circle cx="${n1(x + u * .4)}" cy="${n1(y - u * .6)}" r="${n1(u * 1.15)}" fill="${cc[0]}"/></g>`;
        });
      }
      return o;
    }
    // The far wall of the canyon, with a waterfall (or a chocolate fall) when there is room for one.
    function backWall(L, pal, r) {
      const g = G, gd = g.H - g.yD, y0 = g.yD + Math.max(g.deckT * 1.6, gd * .14);
      if (g.riverY - y0 < 10) return '';
      let d = `M${n1(g.xL - 4)},${n1(g.H + 4)} L${n1(g.xL - 4)},${n1(y0)}`;
      const nb = 9;
      for (let i = 0; i <= nb; i++) d += ` L${n1(g.xL + g.span * i / nb)},${n1(y0 + (i % 2 ? gd * .05 : 0) + r() * gd * .03)}`;
      let o = `<path d="${d} L${n1(g.xR + 4)},${n1(g.H + 4)}Z" fill="${pal.cliff}"/><path d="${d} L${n1(g.xR + 4)},${n1(g.H + 4)}Z" fill="#000" opacity="${g.dark ? .32 : .2}"/>`;
      if (L !== 'canyon' && g.riverY - y0 > g.A * .8) {
        const fx = g.xL + g.span * .7, fw = clamp(g.span * .075, 7, 64), top = y0 + gd * .03, col = L === 'candy' ? '#f0c9a0' : '#eaf8ff', fh = g.riverY - top;
        o += `<path d="M${n1(fx - fw * .42)},${n1(top)} L${n1(fx + fw * .42)},${n1(top)} L${n1(fx + fw * .5)},${n1(g.riverY + 1)} L${n1(fx - fw * .5)},${n1(g.riverY + 1)}Z" fill="${L === 'candy' ? pal.river2 : pal.river}"/>`;
        o += `<path d="M${n1(fx - fw * .42)},${n1(top)} L${n1(fx - fw * .1)},${n1(top)} L${n1(fx - fw * .14)},${n1(g.riverY)} L${n1(fx - fw * .5)},${n1(g.riverY)}Z" fill="${col}" opacity=".3"/>`;
        o += `<g stroke="${col}" stroke-width="${n1(Math.max(1.2, fw * .09))}" stroke-linecap="round" opacity=".85">`;
        for (let i = 0; i < 4; i++) { const x = fx - fw * .3 + fw * .2 * i; o += `<path class="fall" style="--fl:${n1(fw * 2.6)}px;animation-delay:-${(i * .19).toFixed(2)}s" d="M${n1(x)},${n1(top + 2)} L${n1(x + (i - 1.5) * fw * .04)},${n1(g.riverY - 2)}" stroke-dasharray="${n1(Math.min(fh * .3, fw * 1.1))} ${n1(fw * 1.5)}"/>`; }
        o += `</g><ellipse cx="${n1(fx)}" cy="${n1(g.riverY + 1)}" rx="${n1(fw * .95)}" ry="${n1(Math.max(2, fw * .28))}" fill="${col}" opacity=".85"/><ellipse cx="${n1(fx - fw * .55)}" cy="${n1(g.riverY - fw * .1)}" rx="${n1(fw * .28)}" ry="${n1(fw * .2)}" fill="${col}" opacity=".7"/><ellipse cx="${n1(fx + fw * .55)}" cy="${n1(g.riverY - fw * .05)}" rx="${n1(fw * .24)}" ry="${n1(fw * .18)}" fill="${col}" opacity=".7"/>`;
      }
      return o;
    }
    function cliffs(L, pal, r) {
      const g = G, W = g.W, H = g.H, yD = g.yD, gd = H - yD, e = g.pw * .5;
      const d = [g.span * .012, g.span * .03, g.span * .05, g.span * .075];
      const left = `M-4,${n1(yD)} L${n1(g.xL + e)},${n1(yD)} L${n1(g.xL + e + d[0])},${n1(yD + gd * .28)} L${n1(g.xL + d[1])},${n1(yD + gd * .5)} L${n1(g.xL + d[2] + d[0])},${n1(yD + gd * .76)} L${n1(g.xL + d[3])},${n1(H + 4)} L-4,${n1(H + 4)}Z`;
      const right = `M${n1(W + 4)},${n1(yD)} L${n1(g.xR - e)},${n1(yD)} L${n1(g.xR - e - d[1] * .6)},${n1(yD + gd * .3)} L${n1(g.xR - d[2])},${n1(yD + gd * .55)} L${n1(g.xR - d[1])},${n1(yD + gd * .78)} L${n1(g.xR - d[3])},${n1(H + 4)} L${n1(W + 4)},${n1(H + 4)}Z`;
      let o = `<clipPath id="clL"><path d="${left}"/></clipPath><clipPath id="clR"><path d="${right}"/></clipPath>`;
      [['clL', left], ['clR', right]].forEach(([id, p]) => {
        o += `<path d="${p}" fill="${pal.cliff}"/><g clip-path="url(#${id})">`;
        if (L === 'candy') {
          [.3, .62].forEach(f => { o += `<rect x="-4" y="${n1(yD + gd * f)}" width="${W + 8}" height="${n1(Math.max(3, gd * .1))}" fill="${pal.cliff2}"/>`; });
        } else {
          [.3, .55, .8].forEach((f, i) => { const y = yD + gd * f; o += `<path d="M-4,${n1(y)} Q${n1(W * .25)},${n1(y + gd * .04 * (i % 2 ? 1 : -1))} ${n1(W * .5)},${n1(y)} T${n1(W + 4)},${n1(y)}" stroke="${pal.cliff2}" stroke-width="${n1(Math.max(1.5, gd * .035))}" fill="none"/>`; });
          if (L === 'snow') o += `<path d="M-4,${n1(yD + gd * .9)} L${W + 4},${n1(yD + gd * .9)}" stroke="#fff" stroke-width="${n1(Math.max(1, gd * .02))}" opacity=".25"/>`;
        }
        o += `<rect x="-4" y="${n1(yD)}" width="${W + 8}" height="${n1(gd)}" fill="url(#cliffShade${id === 'clL' ? 'L' : 'R'})"/></g>`;
      });
      // The top of each cliff.
      const gb = g.gb;
      [[-4, g.xL + e], [g.xR - e, W + 4]].forEach(([x0, x1]) => {
        let p = `M${n1(x0)},${n1(yD)} L${n1(x1)},${n1(yD)} L${n1(x1)},${n1(yD + gb * .8)}`;
        const nb = Math.max(2, Math.round((x1 - x0) / Math.max(10, gb * 2.2)));
        for (let i = nb; i >= 0; i--) { const x = x0 + (x1 - x0) * i / nb; p += ` L${n1(x)},${n1(yD + gb * (i % 2 ? .65 : 1.05))}`; }
        o += `<path d="${p}Z" fill="${pal.top}"/><path d="M${n1(x0)},${n1(yD)} L${n1(x1)},${n1(yD)} L${n1(x1)},${n1(yD + gb * .28)} L${n1(x0)},${n1(yD + gb * .28)}Z" fill="${pal.top2}" opacity=".45"/>`;
        if (L === 'candy') for (let i = 0; i < nb; i += 2) { const x = x0 + (x1 - x0) * (i + .5) / nb; o += `<ellipse cx="${n1(x)}" cy="${n1(yD + gb * 1.05)}" rx="${n1(gb * .3)}" ry="${n1(gb * .45)}" fill="${pal.top}"/>`; }
        if (L === 'meadow') for (let i = 0; i < nb; i++) { const x = x0 + (x1 - x0) * (i + r()) / nb; o += `<circle cx="${n1(x)}" cy="${n1(yD + gb * .35)}" r="${n1(Math.max(1, gb * .14))}" fill="${['#fff', '#ffd43f', '#ff8fc0'][i % 3]}"/>`; }
      });
      return o;
    }
    function deco(L, x, s, flip) {
      const y = G.yD, t = `translate(${n1(x)} ${n1(y)}) scale(${(flip ? -s : s).toFixed(3)} ${s.toFixed(3)})`;
      const art = {
        meadow: `<rect x="-5" y="-40" width="10" height="40" rx="3" fill="#8a5a32"/><circle cx="0" cy="-58" r="24" fill="#4fae3e"/><circle cx="-17" cy="-44" r="16" fill="#5cbf48"/><circle cx="16" cy="-46" r="17" fill="#45a036"/><circle cx="-6" cy="-66" r="9" fill="#7fd36a" opacity=".6"/>`,
        canyon: `<rect x="-7" y="-70" width="14" height="70" rx="7" fill="#3f9a54"/><path d="M-6,-34 h-12 a6,6 0 0,1 -6,-6 v-14 a5,5 0 0,1 10,0 v10 h8Z" fill="#3f9a54"/><path d="M6,-44 h12 a6,6 0 0,0 6,-6 v-12 a5,5 0 0,0 -10,0 v8 h-8Z" fill="#358a49"/><path d="M-2,-62 v50 M3,-62 v50" stroke="#2f7d42" stroke-width="1.6"/>`,
        snow: `<rect x="-4" y="-14" width="8" height="14" fill="#6a4a2e"/><path d="M0,-82 L18,-50 L10,-50 L24,-26 L14,-26 L28,-6 L-28,-6 L-14,-26 L-24,-26 L-10,-50 L-18,-50Z" fill="#2f7d5a"/><path d="M0,-82 L8,-68 L2,-70 L-3,-66 L-8,-68Z M-14,-48 L-8,-50 L-2,-46 L6,-50 L12,-48 L8,-54 L-10,-54Z" fill="#fff" opacity=".9"/>`,
        candy: `<rect x="-2.5" y="-56" width="5" height="56" rx="2" fill="#fff" stroke="#e8d8e0" stroke-width="1"/><circle cx="0" cy="-66" r="20" fill="#ff7aa8"/><path d="M0,-66 m0,-3 a3,3 0 1,1 -3,3 a7,7 0 1,1 7,7 a11,11 0 1,1 -11,-11 a15,15 0 1,1 15,15" stroke="#fff" stroke-width="3.4" fill="none"/>`
      };
      return `<g transform="${t}">${art[L]}</g>`;
    }
    function segArt(x, w, i, y = G.yD) {
      const g = G, B = g.B, T = g.deckT, gold = i === g.c;
      return `<rect x="${n1(x + .5)}" y="${n1(y)}" width="${n1(w - 1)}" height="${n1(T)}" fill="${B.girder}"/>` +
        `<rect x="${n1(x + .5)}" y="${n1(y + T * .62)}" width="${n1(w - 1)}" height="${n1(T * .38)}" fill="${B.girder2}"/>` +
        `<rect x="${n1(x + .5)}" y="${n1(y)}" width="${n1(w - 1)}" height="${n1(Math.max(1.5, T * .2))}" fill="${g.dark ? '#2a2e38' : '#3d4350'}"/>` +
        (gold ? `<rect x="${n1(x + 1.2)}" y="${n1(y + .7)}" width="${n1(w - 2.4)}" height="${n1(T - 1.4)}" fill="none" stroke="${GOLD}" stroke-width="${n1(Math.max(1.2, T * .14))}"/>` : '');
    }
    function cableOf(i) {
      const g = G, n = g.n, c = g.c;
      if (i === c) return null;
      const left = i < c, r = left ? i : n - 1 - i, nS = left ? g.nL : g.nR, px = left ? g.xL : g.xR, sgn = left ? 1 : -1;
      const ay = g.yTop + g.capH * .3 + g.P * .3 * (1 - (r + 1) / nS);
      const dx = left ? g.xL + (i + 1) * g.seg : g.xL + i * g.seg;
      const bx = px - sgn * (g.pw * .6 + (g.bankW - g.pw - 8) * (r + 1) / nS);
      return { a: [px + sgn * g.pw * .25, ay], d: [dx, g.yD + 1], b: [bx, g.yD + 1], ab: [px - sgn * g.pw * .25, ay], r, nS, left };
    }
    const line = (p, q) => `M${n1(p[0])},${n1(p[1])} L${n1(q[0])},${n1(q[1])}`;

    function build() {
      const g = G, L = LANDS[land], dark = C.dark(), pal = PAL[L][dark ? 'd' : 'l'], B = PAL[L][dark ? 'bd' : 'bl'], r = C.rng(17 + land * 31);
      g.dark = dark; g.B = B; g.pal = pal; g.land = L;
      svg.setAttribute('viewBox', `0 0 ${g.W} ${g.H}`);
      const ghost = dark ? '#9cc4ff' : '#2563eb', dash = n1(clamp(g.seg * .14, 2, 10)), cw = n1(clamp(g.span * .0028, .9, 3.2));
      let o = `<defs>
        <linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${pal.sky1}"/><stop offset="1" stop-color="${pal.sky2}"/></linearGradient>
        <linearGradient id="gorgeG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${dark ? .35 : .22}"/></linearGradient>
        <linearGradient id="cliffShadeL" x1="0" y1="0" x2="1" y2="0"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient>
        <linearGradient id="cliffShadeR" x1="1" y1="0" x2="0" y2="0"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient>
        <pattern id="cane" patternUnits="userSpaceOnUse" width="${n1(g.pw * 2)}" height="${n1(g.pw * 2)}" patternTransform="rotate(35)"><rect width="${n1(g.pw * 2)}" height="${n1(g.pw * 2)}" fill="#fff"/><rect width="${n1(g.pw * 2)}" height="${n1(g.pw)}" fill="#e3263a"/></pattern>
        <radialGradient id="moonGlow"><stop offset=".4" stop-color="#fff6d8" stop-opacity=".18"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient>
      </defs>`;
      o += `<rect x="0" y="0" width="${g.W}" height="${g.H}" fill="url(#skyG)"/>`;
      o += skyBits(L, dark, pal, r);
      o += farLayer(L, pal, r);
      o += backWall(L, pal, r);
      o += `<rect x="${n1(g.xL)}" y="${n1(g.yD)}" width="${n1(g.span)}" height="${n1(g.H - g.yD)}" fill="url(#gorgeG)"/>`;
      // The river at the bottom of the canyon.
      o += `<rect x="-4" y="${n1(g.riverY)}" width="${g.W + 8}" height="${n1(g.H - g.riverY + 4)}" fill="${pal.river}"/>`;
      o += `<rect x="-4" y="${n1(g.riverY)}" width="${g.W + 8}" height="${n1(Math.max(1.5, (g.H - g.riverY) * .08))}" fill="${pal.river2}" opacity=".5"/>`;
      for (let i = 0; i < 9; i++) {
        const x = i % 2 ? g.xL + g.span * (.06 + r() * .2) : g.xR - g.span * (.06 + r() * .2), y = g.riverY + (g.H - g.riverY) * (.25 + r() * .6), w = clamp(g.A * .45, 5, 40);
        o += `<path class="wave" style="--wv:${n1(w * .4)}px;animation-delay:-${(r() * 2.6).toFixed(1)}s" d="M${n1(x - w / 2)},${n1(y)} q${n1(w / 4)},${n1(-w * .18)} ${n1(w / 2)},0 t${n1(w / 2)},0" stroke="${pal.river2}" stroke-width="${n1(Math.max(1, w * .08))}" fill="none" stroke-linecap="round" opacity=".7"/>`;
      }
      o += cliffs(L, pal, r);
      const ds = clamp(g.A * 1.25 / 82, .12, 1.5);
      o += deco(L, Math.max(g.A * .35, g.bankW * .1), ds * .9, false) + deco(L, g.W - Math.max(g.A * .32, g.bankW * .08), ds, true);
      // The blueprint: the whole plan, dashed.
      let gh = `<g id="ghost" fill="none" stroke="${ghost}" stroke-opacity="${dark ? .55 : .5}" stroke-width="${cw}" stroke-dasharray="${dash} ${dash}">`;
      for (let i = 0; i < g.n; i++) {
        const cb = cableOf(i);
        if (cb) gh += `<path class="gc" data-i="${i}" d="${line(cb.a, cb.d)}"/><path class="gc" data-i="${i}" d="${line(cb.ab, cb.b)}"/>`;
        gh += `<rect class="gs" data-i="${i}" x="${n1(g.xL + i * g.seg + 1.5)}" y="${n1(g.yD + 1)}" width="${n1(g.seg - 3)}" height="${n1(g.deckT - 2)}" rx="${n1(Math.min(4, g.deckT * .15))}" fill="${ghost}" fill-opacity="${dark ? .16 : .12}" stroke-width="${n1(Math.max(1.4, cw * 1.6))}"/>`;
      }
      o += gh + '</g>';
      // Pylons.
      [g.xL, g.xR].forEach((x, i) => {
        const w = g.pw, top = g.yTop, bot = g.yD + g.deckT * 1.25;
        o += `<g class="pylon" data-i="${i}"><rect x="${n1(x - w / 2)}" y="${n1(top)}" width="${n1(w)}" height="${n1(bot - top)}" fill="${B.pylon}"/>` +
          `<rect x="${n1(x - w / 2)}" y="${n1(top)}" width="${n1(w * .32)}" height="${n1(bot - top)}" fill="#fff" opacity=".2"/>` +
          `<rect x="${n1(x - w * .85)}" y="${n1(top - g.capH)}" width="${n1(w * 1.7)}" height="${n1(g.capH)}" rx="${n1(g.capH * .4)}" fill="${B.pylon2}"/>` +
          `<rect x="${n1(x - w * .8)}" y="${n1(top + g.P * .44)}" width="${n1(w * 1.6)}" height="${n1(Math.max(2, w * .45))}" rx="1" fill="${B.pylon2}"/>` +
          `<rect x="${n1(x - w)}" y="${n1(g.yD - 1)}" width="${n1(w * 2)}" height="${n1(g.deckT * 1.5)}" rx="2" fill="${B.pylon2}"/></g>`;
      });
      // Cables and back stays, one pair per side piece.
      let cb = `<g id="cables" stroke="${B.cable}" stroke-width="${n1(cw * 1.15)}" stroke-linecap="round" fill="none">`;
      for (let i = 0; i < g.n; i++) { const q = cableOf(i); if (q) cb += `<path class="cab" data-i="${i}" pathLength="1" stroke-dasharray="1 1" d="${line(q.a, q.d)}"/><path class="bst" data-i="${i}" pathLength="1" stroke-dasharray="1 1" d="${line(q.ab, q.b)}"/>`; }
      o += cb + '</g>';
      // Deck pieces.
      let dk = '<g id="deck">';
      for (let i = 0; i < g.n; i++) dk += `<g class="pc" data-i="${i}">${segArt(g.xL + i * g.seg, g.seg, i)}</g>`;
      o += dk + '</g>';
      o += `<g id="items0"></g><g id="anis"></g>`;
      // Railings, in front of the parade.
      let rl = `<g id="rails" stroke="${dark ? '#ffe6cc' : '#fff7ee'}" stroke-width="${n1(clamp(g.deckT * .2, 1, 3.4))}" stroke-linecap="round" fill="none">`;
      for (let i = 0; i < g.n; i++) {
        const x0 = g.xL + i * g.seg, x1 = x0 + g.seg, y = g.yD - g.railH;
        rl += `<g class="rail" data-i="${i}"><path d="M${n1(x0)},${n1(y)} L${n1(x1)},${n1(y)} M${n1(x0 + 1)},${n1(y)} L${n1(x0 + 1)},${n1(g.yD)} M${n1(x1 - 1)},${n1(y)} L${n1(x1 - 1)},${n1(g.yD)}"/>` +
          (dark ? `<circle class="lamp" style="animation-delay:-${(i * .37 % 1.8).toFixed(2)}s" cx="${n1((x0 + x1) / 2)}" cy="${n1(y)}" r="${n1(Math.max(1.6, g.railH * .22))}" fill="#ffd27a" stroke="none"/>` : '') + '</g>';
      }
      o += rl + '</g>';
      // The picnic waits on the far cliff.
      const bl = g.blanket, A = g.A, yb = g.yD;
      const q = [[bl.x - bl.w / 2, yb + A * .02], [bl.x + bl.w / 2, yb + A * .02], [bl.x + bl.w / 2 - A * .14, yb - A * .19], [bl.x - bl.w / 2 + A * .14, yb - A * .19]];
      o += `<g id="blanket"><path d="M${q.map(p => n1(p[0]) + ',' + n1(p[1])).join(' L')}Z" fill="#e8484a"/>`;
      for (let i = 1; i < 4; i++) { const f = i / 4; o += `<path d="M${n1(q[0][0] + (q[1][0] - q[0][0]) * f)},${n1(q[0][1])} L${n1(q[3][0] + (q[2][0] - q[3][0]) * f)},${n1(q[3][1])}" stroke="#fff" stroke-width="${n1(Math.max(1, A * .05))}" opacity=".8"/>`; }
      o += `<path d="M${n1((q[0][0] + q[3][0]) / 2)},${n1((q[0][1] + q[3][1]) / 2)} L${n1((q[1][0] + q[2][0]) / 2)},${n1((q[1][1] + q[2][1]) / 2)}" stroke="#fff" stroke-width="${n1(Math.max(1, A * .05))}" opacity=".8"/>`;
      const bkx = bl.x - bl.w * .28, bky = yb - A * .14, bs = A / 100;
      o += `<g transform="translate(${n1(bkx)} ${n1(bky)}) scale(${bs.toFixed(3)})"><path d="M-20,-24 Q0,-52 20,-24" stroke="#9a6a3a" stroke-width="4" fill="none"/><path d="M-24,-24 L24,-24 L19,0 L-19,0Z" fill="#c8945a"/><path d="M-22,-16 L22,-16 M-20,-8 L20,-8" stroke="#9a6a3a" stroke-width="2.4"/><path d="M-24,-24 L24,-24 L22,-19 L-22,-19Z" fill="#e8484a"/></g></g>`;
      o += `<g id="items"></g><g id="flags"></g><g id="hearts"></g>`;
      o += `<g id="perch" transform="translate(${n1(g.perch.x)} ${n1(g.perch.y)}) scale(${g.kc.toFixed(3)})">${CRANE_PERCH}</g>`;
      const hv = g.hover, kc = g.kc;
      o += `<g id="hover" transform="translate(${n1(hv.x)} ${n1(hv.y)})" style="--hb:${n1(Math.max(1.5, A * .05))}px"><g class="hfly"><g class="hb">` +
        `<path id="rope" d="M0,0 L0,${n1(hv.rope)}" stroke="#6b4a2a" stroke-width="${n1(Math.max(1, A * .03))}"/>` +
        `<g id="piece">${segArt(-g.seg / 2, g.seg, g.c, hv.rope)}</g>` +
        `<g transform="translate(${n1(-65 * kc)} ${n1(4.5 * kc)}) scale(${kc.toFixed(3)})">${CRANE_FLY}</g></g></g></g>`;
      o += `<g id="fx"></g>`;
      svg.innerHTML = o;
      E = {}; ['ghost', 'cables', 'deck', 'anis', 'rails', 'blanket', 'items', 'flags', 'hearts', 'perch', 'hover', 'fx', 'piece', 'rope'].forEach(id => E[id] = svg.querySelector('#' + id));
      E.hfly = E.hover.querySelector('.hfly');
      // The parade.
      E.ani = {};
      ORDER.forEach(id => {
        const a = ANIMALS[id], [cx, cy, cs] = a.carry;
        const el = C.s('g', { class: 'ani', id: 'a-' + id });
        el.innerHTML = `<g class="bob"><g transform="scale(${g.k.toFixed(4)})">${a.art()}<g class="carry" transform="translate(${cx} ${cy}) scale(${cs})">${ITEM[a.item](B.flag)}</g></g></g>`;
        E.anis.appendChild(el); E.ani[id] = el;
      });
      // The picnic food, set down on the blanket.
      E.placed = {};
      [['melon', 'bear'], ['sandwich', 'frog'], ['cake', 'moose']].forEach(([it, who]) => {
        const p = g.place[it], s = g.k * ANIMALS[who].carry[2] * PLACE_K;
        const el = C.s('g', { class: 'item', 'data-item': it, transform: `translate(${n1(p[0])} ${n1(p[1])}) scale(${s.toFixed(4)})` });
        el.innerHTML = ITEM[it]() + (it === 'cake' ? `<g class="cherry" transform="translate(0 -51) scale(.85)">${ITEM.cherry()}</g>` : '');
        E.items.appendChild(el); E.placed[it] = el;
      });
      // Flags along the two longest cables, for the party.
      let fl = '';
      [g.c - 1, g.c + 1].forEach(i => {
        const q = cableOf(i); if (!q) return;
        const len = Math.hypot(q.d[0] - q.a[0], q.d[1] - q.a[1]), m = clamp(Math.round(len / Math.max(14, A * .45)), 3, 14), fs = clamp(A * .2, 4, 22);
        for (let j = 1; j <= m; j++) {
          const f = j / (m + 1), x = q.a[0] + (q.d[0] - q.a[0]) * f, y = q.a[1] + (q.d[1] - q.a[1]) * f;
          fl += `<path class="flagT" style="transform-origin:50% 0%" d="M${n1(x - fs * .5)},${n1(y)} L${n1(x + fs * .5)},${n1(y)} L${n1(x)},${n1(y + fs * 1.1)}Z" fill="${FLAGS[(j + i) % FLAGS.length]}"/>`;
        }
      });
      E.flags.innerHTML = fl;
      // Hearts over the picnic.
      let hs = '';
      const hr = Math.max(3, A * .14);
      [[-.4, -.2], [.1, -.45], [.45, -.1]].forEach(([dx, dy], i) => {
        const x = bl.x + dx * bl.w, y = g.yD - A * 1.45 + dy * A * .6;
        hs += `<path class="heart" style="animation-delay:${(i * .8).toFixed(1)}s" d="M${n1(x)},${n1(y + hr)} C${n1(x - hr * 1.6)},${n1(y - hr * .2)} ${n1(x - hr * .6)},${n1(y - hr * 1.4)} ${n1(x)},${n1(y - hr * .4)} C${n1(x + hr * .6)},${n1(y - hr * 1.4)} ${n1(x + hr * 1.6)},${n1(y - hr * .2)} ${n1(x)},${n1(y + hr)}Z" fill="#ff4f7b" stroke="#fff" stroke-width="${n1(Math.max(.8, hr * .14))}"/>`;
      });
      E.hearts.innerHTML = hs;
    }

    // ---- The state at a count, with no motion ----
    const all = sel => svg.querySelectorAll(sel);
    function stopAll() {
      if (walk) { walk.cancel(); walk = null; }
      svg.getAnimations({ subtree: true }).forEach(a => { if (!(a instanceof CSSAnimation) && !(a instanceof CSSTransition)) a.cancel(); });
      [wordsEl, cheerEl].forEach(el => el.getAnimations().forEach(a => { if (!(a instanceof CSSAnimation)) a.cancel(); }));
      if (E.fx) E.fx.innerHTML = '';
    }
    function setPieces(cnt) {
      const n = G.n, b = builtSet(cnt, n);
      all('.pc').forEach(el => { el.style.display = b.has(+el.dataset.i) ? '' : 'none'; });
      all('.rail').forEach(el => { el.style.display = b.has(+el.dataset.i) ? '' : 'none'; });
      all('.gs, .gc').forEach(el => { el.style.display = b.has(+el.dataset.i) ? 'none' : ''; });
      all('.cab, .bst').forEach(el => { const on = b.has(+el.dataset.i); el.style.display = on ? '' : 'none'; el.setAttribute('stroke-dashoffset', '0'); });
    }
    function setCrane(st) {
      craneSt = st;
      E.hover.style.display = st === 'hover' ? '' : 'none';
      E.perch.style.display = st === 'perch' ? '' : 'none';
      E.rope.style.display = ''; E.piece.style.display = '';
    }
    function placeAni(id, x, y, show = true) {
      const el = E.ani[id];
      el.setAttribute('transform', `translate(${n1(x)} ${n1(y)})`);
      el.style.display = show ? '' : 'none';
    }
    function setParade(st) {
      paradeSt = st;
      picnic = st === 'picnic';
      const g = G, oneLeft = S.count === S.goal - 1;
      // Draw order: those at the back first.
      const order = picnic ? ['bear', 'moose', 'duck', 'frog', 'snail'] : ORDER.slice().reverse();
      order.forEach(id => E.anis.appendChild(E.ani[id]));
      ORDER.forEach((id, i) => {
        const el = E.ani[id];
        el.classList.remove('walk', 'e2', 'e3');
        el.classList.toggle('eager', !picnic && oneLeft);
        if (i % 3 === 1) el.classList.add('e2'); else if (i % 3 === 2) el.classList.add('e3');
        el.querySelector('.bob').removeAttribute('transform');
        const p = picnic ? g.pic[i] : g.wait[i];
        placeAni(id, p.x, p.y, picnic || g.wait[i].vis);
        const carry = el.querySelector('.carry');
        carry.style.display = picnic && id !== 'duck' ? 'none' : '';
      });
      Object.values(E.placed).forEach(el => { el.style.display = picnic ? '' : 'none'; });
      E.placed.cake.querySelector('.cherry').style.display = picnic ? '' : 'none';
      E.flags.style.display = picnic ? '' : 'none';
      E.hearts.style.display = picnic ? '' : 'none';
    }
    function drawStatic() {
      run++;
      stopAll();
      const atGoal = S.count === S.goal, oneLeft = S.count === S.goal - 1;
      setPieces(S.count);
      setCrane(atGoal ? 'perch' : oneLeft ? 'hover' : 'none');
      setParade(atGoal ? 'picnic' : 'wait');
      cheerOn = atGoal;
      texts();
      // A resize, a new language, or Reduce motion in the middle of the payoff stops it and shows the picnic, so New bridge shows too.
      if (atGoal) C.showAgain(0);
    }

    // ---- Words on the window ----
    const mctx = document.createElement('canvas').getContext('2d');
    const perPx = (str, weight) => { mctx.font = `${weight} 100px ${getComputedStyle(document.body).fontFamily}`; return mctx.measureText(str).width / 100; };
    function box(el, x, y, w, hh) { Object.assign(el.style, { left: n1(x) + 'px', top: n1(y) + 'px', width: n1(Math.max(8, w)) + 'px', height: n1(Math.max(8, hh)) + 'px' }); }
    function texts() {
      const g = G, atGoal = S.count === S.goal;
      C.banner(false);
      // The prize, in a banner across the sky.
      const str = C.prize();
      wordsEl.hidden = !g.showWords;
      if (!wordsEl.hidden) {
        const side = Math.max(4, g.pad * .6), top = Math.max(3, g.pad * .5), bh = g.topH - top - Math.max(2, g.pad * .35);
        const maxW = g.W - side * 2, per = perPx(str, 850);
        let fs = Math.min(bh * .6, maxW / (per + 1.7));
        wordsEl.textContent = str;
        const w = Math.min(maxW, fs * (per + 1.7));
        box(wordsEl, (g.W - w) / 2, top, w, bh);
        wordsEl.style.fontSize = n1(fs) + 'px';
        if (wordsEl.scrollWidth > wordsEl.clientWidth + 1) fs = C.fit(wordsEl, fs, 8);
        wordsEl.hidden = fs < clamp(Math.min(g.W, g.H) * .03, 11, 16);   // (too long to read there: the cheer says it)
      }
      // The count, between the window's buttons.
      const rowTop = g.H - g.botH + g.gap * .5, rowH = g.botH - g.gap;
      const sideW = g.btn + g.gap * 2;
      countEl.hidden = atGoal;
      if (!atGoal) {
        box(countEl, sideW, rowTop, g.W - sideW * 2, rowH);
        countEl.textContent = t('of', { n: S.count, goal: S.goal });
        C.fit(countEl, Math.min(rowH * .66, 76), 9);
      }
      // The cheer: between the buttons if it fits, or else in the sky between the towers.
      cheerEl.hidden = !(atGoal && cheerOn);
      if (!cheerEl.hidden) {
        const said = wordsEl.hidden, s2 = said ? C.reward() : t('reward.weDidIt'), per = perPx(s2, 900) + 1.1, aw = Math.max(g.btn, C.againWidth()) + g.gap * 2;
        const room = g.W - aw * 2, fsRow = Math.min(rowH * .56, 64, (room - 4) / per);
        cheerEl.textContent = s2;
        if (fsRow >= Math.min(16, rowH * .42)) {
          const w = Math.min(room, fsRow * per + 4), hh = Math.min(rowH * .92, fsRow * 1.5);
          box(cheerEl, (g.W - w) / 2, rowTop + (rowH - hh) / 2, w, hh);
          cheerEl.style.fontSize = n1(fsRow) + 'px';
        } else {
          // In the sky between the towers, or across the top when there is no banner there.
          const x0 = g.xL + g.pw + g.A * .55, x1 = g.xR - g.pw - g.A * .75;
          const y0 = g.topH + g.pad * .6, y1 = Math.min(g.yTop + g.P * .5, g.yD - g.A * 1.6 - g.pad);
          const hh = clamp(Math.min(y1 - y0, rowH * 1.1), 12, 140), fs = Math.min(hh * .6, (x1 - x0 - 4) / per);
          const side = g.pad, tb = g.topH - 5, fsTop = wordsEl.hidden && tb >= 18 ? Math.min(tb * .66, (g.W - side * 2 - 4) / per) : 0;
          if (fsTop > fs) {
            const w = Math.min(g.W - side * 2, fsTop * per + 4);
            box(cheerEl, (g.W - w) / 2, 2 + (tb - fsTop * 1.45) / 2, w, fsTop * 1.45);
            cheerEl.style.fontSize = n1(fsTop) + 'px';
          } else {
            const w = Math.min(x1 - x0, fs * per + 4);
            box(cheerEl, (g.W - w) / 2, y0 + Math.max(0, (y1 - y0 - hh) * .35), w, fs * 1.5);
            cheerEl.style.fontSize = n1(fs) + 'px';
          }
        }
        if (cheerEl.scrollWidth > cheerEl.clientWidth + 1) C.fit(cheerEl, parseFloat(cheerEl.style.fontSize), 8);
        // (Too small to read anywhere here: the shell's own banner has the finish line.)
        if (parseFloat(cheerEl.style.fontSize) < clamp(Math.min(g.W, g.H) * .03, 11, 16)) { cheerEl.hidden = true; C.banner(said); }
      }
    }

    // ---- Sounds ----
    const snd = C.snd;
    const clank = k => { snd.noise({ freq: 2600, q: 3, dur: .05, vol: .05 }); snd.tone({ f: 620 * k, type: 'triangle', dur: .1, vol: .06 }); snd.tone({ f: 1240 * k, dur: .14, vol: .025, at: .01 }); };
    const twang = f => { snd.tone({ f, f2: f * .985, type: 'sawtooth', dur: .5, vol: .03, lp: 1600 }); snd.tone({ f: f * 2, dur: .3, vol: .018 }); };
    const honk = () => { snd.tone({ f: 640, f2: 560, type: 'triangle', dur: .16, vol: .06, lp: 2200 }); snd.tone({ f: 700, f2: 590, type: 'triangle', dur: .2, vol: .06, lp: 2200, at: .22 }); };
    const thunk = () => { snd.tone({ f: 150, f2: 55, dur: .32, vol: .15 }); snd.noise({ type: 'lowpass', freq: 650, dur: .2, vol: .07 }); snd.tone({ f: 880, type: 'triangle', dur: .12, vol: .04, at: .03 }); };
    const ring = n => [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568].slice(0, Math.max(3, n)).forEach((f, i) => snd.bell(f, { at: i * .1, vol: .04, dur: 1 }));
    function march(beats) {
      const mel = [523.25, 659.25, 783.99, 659.25, 698.46, 880, 783.99, 0, 783.99, 698.46, 659.25, 587.33, 523.25, 659.25, 523.25, 0];
      for (let i = 0; i < beats; i++) {
        const at = i * .26;
        snd.tone({ f: i % 2 ? 196 : 130.81, type: 'triangle', dur: .16, vol: .05, at, lp: 900 });
        if (mel[i % mel.length]) snd.tone({ f: mel[i % mel.length], type: 'square', dur: .14, vol: .018, at, lp: 2400 });
      }
    }
    const chime = () => { [1046.5, 1318.5, 1568, 2093].forEach((f, i) => snd.bell(f, { at: i * .12, vol: .05, dur: 1.5 })); };
    const plink = () => { snd.tone({ f: 1568, f2: 2350, dur: .12, vol: .05 }); snd.bell(2093, { at: .1, vol: .04, dur: .8 }); };

    // ---- Motion ----
    const fx = (tag, attrs) => { const el = C.s(tag, attrs); E.fx.appendChild(el); return el; };
    function dust(x, y) {
      if (S.rm) return;
      const r = C.rng((x * 7) | 0), A = G.A;
      for (let i = 0; i < 7; i++) {
        const c = fx('circle', { cx: n1(x), cy: n1(y), r: n1(A * (.08 + r() * .08)), fill: G.dark ? '#d8d0c8' : '#fff', opacity: '.85' });
        c.style.transformBox = 'fill-box'; c.style.transformOrigin = 'center';
        const dx = (r() - .5) * A * 1.4, dy = -r() * A * .7;
        c.animate([{ transform: 'translate(0,0) scale(.4)', opacity: .9 }, { transform: `translate(${n1(dx)}px, ${n1(dy)}px) scale(1.6)`, opacity: 0 }], { duration: 600 + r() * 300, easing: 'ease-out' }).onfinish = () => c.remove();
      }
    }
    function sparkle(x, y) {
      if (S.rm) return;
      const s = Math.max(4, G.A * .16);
      const p = fx('path', { d: `M${n1(x)},${n1(y - s)} Q${n1(x + s * .18)},${n1(y - s * .18)} ${n1(x + s)},${n1(y)} Q${n1(x + s * .18)},${n1(y + s * .18)} ${n1(x)},${n1(y + s)} Q${n1(x - s * .18)},${n1(y + s * .18)} ${n1(x - s)},${n1(y)} Q${n1(x - s * .18)},${n1(y - s * .18)} ${n1(x)},${n1(y - s)}Z`, fill: GOLD });
      p.style.transformBox = 'fill-box'; p.style.transformOrigin = 'center';
      p.animate([{ transform: 'scale(0) rotate(0)', opacity: 1 }, { transform: 'scale(1.3) rotate(45deg)', opacity: 1, offset: .5 }, { transform: 'scale(.2) rotate(90deg)', opacity: 0 }], { duration: 520, easing: 'ease-out' }).onfinish = () => p.remove();
    }
    function confetti(x, y, n) {
      if (S.rm) return;
      const r = C.rng(n * 13 + 5), A = G.A;
      for (let i = 0; i < n; i++) {
        const c = fx('rect', { x: n1(x), y: n1(y), width: n1(Math.max(2, A * .09)), height: n1(Math.max(1.5, A * .05)), fill: FLAGS[i % FLAGS.length] });
        c.style.transformBox = 'fill-box'; c.style.transformOrigin = 'center';
        const dx = (r() - .5) * A * 4, up = A * (.8 + r() * 1.2), fall = A * (.6 + r());
        c.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${n1(dx * .6)}px, ${n1(-up)}px) rotate(${(r() * 360) | 0}deg)`, opacity: 1, offset: .4 }, { transform: `translate(${n1(dx)}px, ${n1(fall - up * .3)}px) rotate(${(r() * 720) | 0}deg)`, opacity: 0 }],
          { duration: 1300 + r() * 600, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => c.remove();
      }
    }
    function hopAll(scale = 1) {
      if (S.rm) return;
      ORDER.forEach((id, i) => {
        const b = E.ani[id].querySelector('.bob');
        b.animate([{ transform: 'none' }, { transform: `translateY(${n1(-G.A * .16 * scale)}px) scale(.96, 1.05)`, offset: .45 }, { transform: 'none' }], { duration: 380, delay: i * 50, easing: 'ease-out' });
      });
    }
    // One piece slides out from its cliff, then its cable pulls tight.
    function grow(i) {
      if (S.rm) return;
      const g = G, seg = svg.querySelector(`.pc[data-i="${i}"]`), rail = svg.querySelector(`.rail[data-i="${i}"]`), left = i < g.c;
      const ox = left ? g.xL + i * g.seg : g.xL + (i + 1) * g.seg;
      [seg, rail].forEach(el => { el.style.transformBox = 'view-box'; el.style.transformOrigin = `${n1(ox)}px 0px`; el.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 360, easing: 'cubic-bezier(.3,.7,.3,1)' }); });
      svg.querySelectorAll(`.cab[data-i="${i}"], .bst[data-i="${i}"]`).forEach(el => el.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 300, delay: 280, easing: 'ease-out', fill: 'backwards' }));
      const tip = left ? g.xL + (i + 1) * g.seg : g.xL + i * g.seg;
      setTimeout(() => sparkle(tip, g.yD + g.deckT / 2), 330);
    }
    function shrink(i) {
      if (S.rm) return;
      const g = G, seg = svg.querySelector(`.pc[data-i="${i}"]`), rail = svg.querySelector(`.rail[data-i="${i}"]`);
      if (!seg) return;
      const left = i < g.c, ox = left ? g.xL + i * g.seg : g.xL + (i + 1) * g.seg;
      [seg, rail].forEach(el => { el.style.display = ''; el.style.transformBox = 'view-box'; el.style.transformOrigin = `${n1(ox)}px 0px`; el.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: 240, easing: 'ease-in', fill: 'forwards' }).onfinish = () => { if (!builtSet(S.count, G.n).has(i)) el.style.display = 'none'; }; });
    }
    function craneIn() {
      setCrane('hover');
      if (S.rm) return;
      const g = G;
      E.hfly.animate([{ transform: `translate(${n1(g.W - g.hover.x + g.A * 2)}px, ${n1(-g.hover.y - g.A)}px)` }, { transform: 'translate(0px, 0px)' }], { duration: 900, easing: 'cubic-bezier(.25,.7,.35,1)' });
    }
    function craneOut() {
      if (S.rm) { setCrane('none'); return; }
      const g = G;
      E.hover.style.display = '';
      E.hfly.animate([{ transform: 'translate(0px, 0px)' }, { transform: `translate(${n1(g.W - g.hover.x + g.A * 2)}px, ${n1(-g.hover.y - g.A)}px)` }], { duration: 480, easing: 'ease-in', fill: 'forwards' }).onfinish = () => { if (craneSt !== 'hover') E.hover.style.display = 'none'; };
      craneSt = 'none';
    }

    // ---- The goal: the last piece, the cables ring, and the parade marches to the picnic ----
    async function finale() {
      const gn = C.gen(), g = G, my = ++run, off = () => gn !== C.gen() || my !== run;
      cheerOn = false;
      if (S.rm) { drawStatic(); thunk(); chime(); C.showAgain(0); return; }
      C.busy(2600);
      // The crane lowers the last piece into the gap. After two quick taps it has not flown in yet, so it starts in place.
      if (craneSt !== 'hover') setCrane('hover');
      setPieces(S.count - 1);
      countEl.hidden = true;
      const drop = g.yD - (g.hover.y + g.hover.rope);
      await E.hfly.animate([{ transform: 'translate(0px, 0px)' }, { transform: `translate(0px, ${n1(drop)}px)` }], { duration: 420, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' }).finished.catch(() => {});
      if (off()) return;
      setPieces(S.count);
      E.piece.style.display = 'none'; E.rope.style.display = 'none';
      thunk();
      const cx0 = g.xL + g.c * g.seg, cx1 = cx0 + g.seg;
      dust(cx0, g.yD); dust(cx1, g.yD);
      E.deck.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${n1(Math.max(1.5, g.deckT * .25))}px)`, offset: .3 }, { transform: 'translateY(0)' }], { duration: 360, easing: 'ease-out' });
      hopAll(1.3);
      // It flies up to the top of the far tower.
      const fx0 = g.perch.x - g.hover.x - 10 * g.kc, fy0 = g.perch.y - g.hover.y - 30 * g.kc;
      E.hfly.animate([{ transform: `translate(0px, ${n1(drop)}px)` }, { transform: `translate(${n1(fx0 * .5)}px, ${n1(Math.min(drop, fy0) - g.A * .6)}px)`, offset: .5 }, { transform: `translate(${n1(fx0)}px, ${n1(fy0)}px)` }], { duration: 760, easing: 'ease-in-out', fill: 'forwards' });
      await sleep(380);
      if (off()) return;
      // The cables ring, from the middle out.
      const cabs = [...all('.cab')].sort((a, b) => Math.abs(+a.dataset.i - g.c) - Math.abs(+b.dataset.i - g.c));
      const stepMs = Math.min(70, 700 / Math.max(1, cabs.length));
      cabs.forEach((el, j) => {
        el.animate([{ stroke: g.B.cable }, { stroke: GOLD, offset: .4 }, { stroke: g.B.cable }], { duration: 560, delay: j * stepMs, easing: 'ease-in-out' });
      });
      ring(Math.min(6, Math.ceil(cabs.length / 2)));
      await sleep(400);
      if (off()) return;
      setCrane('perch');
      E.perch.animate([{ transform: `translate(${n1(g.perch.x)}px, ${n1(g.perch.y)}px) scale(${g.kc}) translateY(-3px)` }, { transform: `translate(${n1(g.perch.x)}px, ${n1(g.perch.y)}px) scale(${g.kc})` }], { duration: 200 });
      honk();
      await sleep(Math.max(0, cabs.length * stepMs + 200 - 400));
      if (off()) return;
      // Flags pop up along the cables.
      E.flags.style.display = '';
      [...E.flags.children].forEach((f, j) => f.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.25)', offset: .6 }, { transform: 'none' }], { duration: 380, delay: j * 35, easing: 'ease-out', fill: 'backwards' }));
      await sleep(350);
      if (off()) return;
      await parade(gn);
    }
    function parade(gn) {
      const g = G, A = g.A, v = (g.span + g.bankW) / 1.85, list = ORDER.map((id, i) => {
        const from = g.wait[i], to = g.pic[i], slow = id === 'snail';
        const dist = Math.abs(to.x - from.x), dur = dist / (slow ? v * .62 : v) * 1000, delay = [0, 260, 520, 780, 900][i];
        return { id, i, from, to, dur, delay, slow, hop: id === 'frog', arrived: false, el: E.ani[id] };
      });
      const total = Math.max(...list.map(a => a.delay + a.dur)) + 50;
      C.busy(total + 1200);
      paradeSt = 'walk';
      ORDER.forEach(id => { const el = E.ani[id]; el.classList.remove('eager'); el.style.display = ''; });
      ['bear', 'moose', 'duck', 'frog', 'snail'].reverse().forEach(id => E.anis.appendChild(E.ani[id]));
      march(Math.min(16, Math.round(total / 260)));
      let landed = 0;
      return new Promise(res => {
        walk = C.tween(total, (e, k) => {
          const now = k * total;
          list.forEach(a => {
            const tt = clamp((now - a.delay) / a.dur, 0, 1);
            if (tt > 0 && !a.arrived) a.el.classList.add('walk');
            const x = a.from.x + (a.to.x - a.from.x) * tt;
            const y = a.from.y + (a.to.y - a.from.y) * clamp((tt - .85) / .15, 0, 1);
            let bob = 0, rot = 0;
            if (tt > 0 && tt < 1) {
              const ph = (now - a.delay) / (a.hop ? 380 : a.slow ? 520 : 300) * Math.PI;
              bob = -Math.abs(Math.sin(ph)) * A * (a.hop ? .22 : a.slow ? .02 : .06);
              rot = a.slow ? 0 : Math.sin(ph) * 3;
            }
            a.el.setAttribute('transform', `translate(${n1(x)} ${n1(y + bob)}) rotate(${n1(rot)})`);
            if (tt >= 1 && !a.arrived) { a.arrived = true; arrive(a); landed++; if (landed === 4) party(); }
          });
        }, C.ease.lin);
        walk.then(ok => {
          walk = null;
          if (!ok || gn !== C.gen()) return res();
          list.forEach(a => { if (!a.arrived) { a.arrived = true; arrive(a); } });
          res();
        });
      });
    }
    function arrive(a) {
      const g = G, el = a.el;
      el.classList.remove('walk');
      el.setAttribute('transform', `translate(${n1(a.to.x)} ${n1(a.to.y)})`);
      const it = ANIMALS[a.id].item;
      if (a.id === 'duck') { hopOne(el); return; }
      const carry = el.querySelector('.carry');
      carry.style.display = 'none';
      if (it === 'cherry') {
        const cake = E.placed.cake, ch = cake.querySelector('.cherry');
        ch.style.display = '';
        ch.style.transformBox = 'fill-box'; ch.style.transformOrigin = '50% 100%';
        ch.animate([{ transform: `translate(${n1((a.to.x - g.place.cake[0]) / (g.k * .9))}px, -30px) scale(1)` }, { transform: 'translate(0px, -40px)', offset: .6 }, { transform: 'none' }], { duration: 620, easing: 'ease-out', composite: 'add' });
        plink();
        const gn = C.gen();
        setTimeout(() => { if (gn !== C.gen()) return; chime(); hopAll(1.1); E.hearts.style.display = ''; C.showAgain(300); }, 520);
        return;
      }
      const pl = E.placed[it], p = g.place[it];
      pl.style.display = '';
      const ks0 = Math.round(g.k * ANIMALS[a.id].carry[2] * 1000) / 1000, ks = Math.round(g.k * ANIMALS[a.id].carry[2] * PLACE_K * 1000) / 1000;
      pl.animate([{ transform: `translate(${n1(a.to.x + ANIMALS[a.id].carry[0] * g.k)}px, ${n1(a.to.y + ANIMALS[a.id].carry[1] * g.k)}px) scale(${ks0})` },
        { transform: `translate(${n1((a.to.x + p[0]) / 2)}px, ${n1(Math.min(a.to.y + ANIMALS[a.id].carry[1] * g.k, p[1]) - G.A * .4)}px) scale(${ks})`, offset: .5 },
        { transform: `translate(${n1(p[0])}px, ${n1(p[1])}px) scale(${ks})` }], { duration: 480, easing: 'ease-in-out' });
      snd.tone({ f: 700 + a.i * 90, f2: 900 + a.i * 90, dur: .1, vol: .04 });
      hopOne(el);
    }
    function hopOne(el) {
      if (S.rm) return;
      el.querySelector('.bob').animate([{ transform: 'none' }, { transform: `translateY(${n1(-G.A * .2)}px)`, offset: .45 }, { transform: 'none' }], { duration: 360, easing: 'ease-out' });
    }
    function party() {
      const g = G;
      paradeSt = 'picnic'; picnic = true;
      confetti(g.blanket.x, g.yD - g.A * .6, 26);
      cheerOn = true;
      texts();
      cheerEl.classList.remove('show'); void cheerEl.offsetWidth; cheerEl.classList.add('show');
      wordsEl.classList.remove('pop'); void wordsEl.offsetWidth; wordsEl.classList.add('pop');
    }

    // ---- Layout ----
    function layout(w, hh) {
      G = geometry(w, hh);
      spots();
      win.style.setProperty('--btn-bottom', n1(Math.max(G.gap, (G.botH - G.btn) / 2)) + 'px');
      build();
      drawStatic();
    }
    function slide() {
      if (S.rm) return;
      C.busy(900);
      svg.animate([{ transform: `translateX(${G.W}px)` }, { transform: 'translateX(-12px)', offset: .8 }, { transform: 'none' }], { duration: 850, easing: 'cubic-bezier(.2,.7,.3,1)' });
      snd.noise({ freq: 500, q: .6, dur: .6, vol: .03 });
      setTimeout(honk, 500);
    }

    return {
      round() { land = LANDS.indexOf(C.pick('land', LANDS)); },
      layout,
      render(o) {
        wordsEl.classList.remove('pop'); cheerEl.classList.remove('show');
        if (o.reason === 'again') { layout(G.W, G.H); slide(); return; }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        const n = S.goal;
        if (o.dir > 0 && o.to === n) { finale(); return; }
        if (o.dir < 0 && o.from === n) { drawStatic(); snd.tone({ f: 520, dur: .1, vol: .05 }); return; }
        // An ordinary step, forward or back.
        const prevCrane = craneSt;
        drawStatic();
        if (o.dir > 0) {
          const i = pieceOf(o.to, n), q = cableOf(i);
          if (o.to === n - 1) { setCrane('none'); }
          grow(i);
          clank(1 + (o.to % 5) * .03);
          if (q) setTimeout(() => twang(180 * Math.pow(2, (q.nS - q.r) / Math.max(2, q.nS))), S.rm ? 0 : 290);
          hopAll(.8);
          if (o.to === n - 1) { if (S.rm) setCrane('hover'); else { setTimeout(() => { if (S.count === n - 1 && craneSt === 'none') { craneIn(); honk(); } }, 380); } C.busy(1350); }
          else C.busy(700);
        } else {
          shrink(pieceOf(o.from, n));
          if (prevCrane === 'hover' && o.to !== n - 1) { setCrane('hover'); craneOut(); }
          snd.tone({ f: 440, f2: 360, type: 'triangle', dur: .12, vol: .05 });
          C.busy(450);
        }
      },
      bump(dir) { if (dir > 0 && picnic) { hopAll(1.2); chime(); } },
      theme() { layout(G.W, G.H); },
      motion() { drawStatic(); },
      state() {
        const vis = el => el && el.style.display !== 'none';
        return {
          land: LANDS[land], crane: craneSt, parade: paradeSt, picnic, cheer: !cheerEl.hidden,
          built: [...all('.pc')].filter(vis).length, ghosts: [...all('.gs')].filter(vis).length, cables: [...all('.cab')].filter(vis).length,
          gap: S.count < S.goal ? [n1(G.xL + G.c * G.seg), n1(G.seg)] : null, closing: G.c,
          A: n1(G.A), P: n1(G.P), span: n1(G.span), yD: n1(G.yD), waiting: ORDER.filter((id, i) => G.wait[i].vis)
        };
      }
    };
  }
});
