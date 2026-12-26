/*
 * Wobbly tower.
 * Each tap drops one thing that should never be stacked onto the pile: a duck on a traffic cone on a teapot.
 * It lands with a squash and a sound of its own, and the whole pile bends and sways a little more each step.
 * A small bird with a twig in its beak watches from the ground, looking higher as the pile grows.
 * One step before the goal it crouches, ready. At the goal it flies up and lands on top. The tower gives one
 * big wobble, and then it holds, perfectly still. It never falls. The bird builds its nest and sings. Up to four
 * friends fly in and perch on a spout, a boot toe, or a cactus arm, or stand on the hill. New tower: the birds fly off and the
 * pile goes poof, one thing at a time, and the bird comes back with a new twig.
 * Reduce motion: no sway at all. Wobble marks beside the top show it is wobbly, and the goal shows the nest,
 * the friends, and the notes in one calm picture.
 */
Carrots.mode({
  key: 'wobbly-tower',
  again: 'wobblyTower.again',
  css: `
    /* ---- Wobbly tower ---- */
    :root {
      --sky-1: #bfe6ff; --sky-2: #fff4dc; --grass: #93d36c; --grass-2: #6bb84a; --grass-3: #4f9e35; --ink: #2a2238;
      --count: #1f3550; --words: #d9412b; --sun: #ffd25a; --cloud: #ffffff; --puff: #ffffff; --note: #6a46d6;
      --wob: rgba(42, 34, 56, .62); --glass: rgba(220, 244, 255, .6); --shadow: rgba(30, 40, 20, .16);
    }
    :root[data-dark="1"] {
      --sky-1: #121838; --sky-2: #2c2a58; --grass: #2f6b40; --grass-2: #275a37; --grass-3: #3f8350; --ink: #150e22;
      --count: #f1f4ff; --words: #ffc35c; --moon: #fff0bf; --star: #fff7d6; --puff: #dfe3f7; --note: #c9b8ff;
      --wob: rgba(236, 232, 255, .78); --glass: rgba(170, 214, 240, .34); --shadow: rgba(0, 0, 0, .3);
    }
    #win { background: linear-gradient(180deg, var(--sky-1) 0%, var(--sky-2) 88%); }
    #scene { position: absolute; inset: 0; width: 100%; height: 100%; overflow: hidden; }
    #count, #words { position: absolute; box-sizing: border-box; overflow: hidden; pointer-events: none; text-align: center; }
    #count { display: flex; align-items: center; justify-content: center; white-space: nowrap; line-height: 1.15;
      font-weight: 850; color: var(--count); font-variant-numeric: tabular-nums; letter-spacing: -.01em; }
    #words { display: flex; align-items: center; justify-content: center; font-weight: 900; color: var(--words); line-height: 1.06;
      overflow-wrap: normal; word-break: normal; }
    #count[hidden], #words[hidden] { display: none; }
    #words.pop { animation: pop .6s cubic-bezier(.2, .9, .3, 1.3) both; }
    @keyframes pop { from { transform: scale(.4); opacity: 0; } to { transform: none; opacity: 1; } }
    :root:not([data-dark="1"]) .night, [data-dark="1"] .day { display: none; }
    .flap { animation: flap .14s ease-in-out infinite alternate; transform-box: fill-box; transform-origin: 15% 50%; }
    @keyframes flap { from { transform: rotate(-32deg); } to { transform: rotate(38deg) scaleY(.55); } }
    .swim { animation: swim 3.6s ease-in-out infinite alternate; }
    @keyframes swim { from { transform: translateX(-9px); } to { transform: translateX(8px); } }
    .blink { transform-box: fill-box; transform-origin: center; animation: blink 4.6s infinite; }
    @keyframes blink { 0%, 92%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.1); } }
    .ready { transform-box: fill-box; transform-origin: 50% 100%; animation: ready 1.3s ease-in-out infinite; }
    @keyframes ready { 0%, 50%, 100% { transform: none; } 62% { transform: scale(1.1, .86); } 76% { transform: translateY(-14%) scale(.95, 1.06); } 88% { transform: scale(1.04, .96); } }
    .note { transform-box: fill-box; transform-origin: center; animation: note 2.6s ease-out infinite; }
    @keyframes note { 0% { transform: translate(0, 6px) scale(.6); opacity: 0; } 20% { opacity: 1; } 100% { transform: translate(5px, -24px) scale(1); opacity: 0; } }
    .tw { animation: tw 3.4s ease-in-out infinite; }
    @keyframes tw { 0%, 100% { opacity: .35; } 50% { opacity: 1; } }
    body.rm .flap, body.rm .swim, body.rm .blink, body.rm .ready, body.rm .note, body.rm .tw, body.rm #words.pop { animation: none; }
    body.rm .ready { transform: scale(1.06, .9); }
    body.rm .tw { opacity: .8; }
  `,
  html: `
    <svg id="scene" aria-hidden="true"></svg>
    <div id="count"></div>
    <div id="words" hidden></div>
  `,
  start(C) {
    'use strict';
    const { S, t, clamp, sleep } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('scene'), countEl = $('count'), wordsEl = $('words');
    const n1 = v => Math.round(v * 10) / 10;
    const MAXN = 24, FR = .66;

    // ---- The things. Drawn around their bottom middle (0, 0), about 100 wide. h is where the next thing rests, cx how far
    //      off the middle. perch: where a small bird can stand. snd: the sound it makes when it lands. ----
    const O = {
      suitcase: { x0: -56, x1: 56, h: 85, cx: 0, snd: 'thud', perch: [[-46, -66], [46, -66]], art: () =>
        '<rect x="-55" y="-66" width="110" height="60" rx="10" fill="#dc8b48"/>' +
        '<path d="M-33,-66 V-6 M33,-66 V-6" stroke="#a85a26" stroke-width="10" stroke-linecap="butt"/>' +
        '<rect x="-55" y="-66" width="110" height="60" rx="10" fill="none"/>' +
        '<circle cx="-8" cy="-38" r="10" fill="#ffd23f" stroke-width="2.5"/><rect x="8" y="-48" width="16" height="11" rx="2.5" fill="#62c3ff" stroke-width="2.5" transform="rotate(14 16 -42.5)"/>' +
        '<rect x="-44" y="-7" width="12" height="7" rx="2" fill="#5a3a22"/><rect x="32" y="-7" width="12" height="7" rx="2" fill="#5a3a22"/>' +
        '<path d="M-15,-66 V-72 Q-15,-80 -7,-80 H7 Q15,-80 15,-72 V-66" fill="none" stroke-width="10"/>' +
        '<path d="M-15,-67 V-72 Q-15,-80 -7,-80 H7 Q15,-80 15,-72 V-67" fill="none" stroke="#8a5530" stroke-width="3.6"/>' },
      watermelon: { x0: -58, x1: 62, h: 67, cx: 0, snd: 'thud', perch: [[-40, -57], [40, -57]], art: () =>
        '<ellipse cx="0" cy="-33" rx="56" ry="33" fill="#4cb653"/>' +
        '<path clip-path="url(#cpMelon)" d="M-38,-60 q-6,8 -1,14 q-6,8 -1,14 q-6,8 -1,14 q-5,8 0,14 M-14,-66 q-6,9 -1,16 q-6,9 -1,16 q-6,9 -1,16 q-5,8 0,14 M12,-66 q-6,9 -1,16 q-6,9 -1,16 q-6,9 -1,16 q-5,8 0,14 M36,-61 q-6,8 -1,14 q-6,8 -1,14 q-6,8 -1,14 q-5,8 0,14" fill="none" stroke="#227a2e" stroke-width="5"/>' +
        '<ellipse cx="0" cy="-33" rx="56" ry="33" fill="none"/>' +
        '<ellipse cx="-24" cy="-50" rx="15" ry="6" fill="#fff" opacity=".35" stroke="none" transform="rotate(-14 -24 -50)"/>' +
        '<path d="M52,-44 q8,-3 9,-11" fill="none" stroke="#7a5230" stroke-width="3"/>' },
      duck: { x0: -52, x1: 54, h: 86, cx: -12, snd: 'squeak', perch: [[44, -44]], art: () =>
        '<path d="M28,-30 L50,-50 Q54,-36 46,-22Z" fill="#ffd23f"/>' +
        '<path d="M-38,-26 C-38,-6 -18,0 6,0 C30,0 48,-10 48,-26 C48,-40 34,-46 20,-42 C4,-38 -10,-46 -24,-44 C-34,-42 -38,-36 -38,-26Z" fill="#ffd23f"/>' +
        '<path d="M0,-28 C8,-38 30,-36 32,-22 C22,-14 6,-16 0,-28Z" fill="#f4b716" stroke-width="2.6"/>' +
        '<circle cx="-12" cy="-61" r="23" fill="#ffd23f"/>' +
        '<path d="M-33,-60 C-46,-63 -52,-55 -47,-50 C-41,-47 -33,-50 -31,-52Z" fill="#ff8c1a"/>' +
        '<circle cx="-19" cy="-67" r="4" fill="var(--ink)" stroke="none"/><circle cx="-17.6" cy="-68.6" r="1.4" fill="#fff" stroke="none"/>' +
        '<ellipse cx="-4" cy="-54" rx="5.5" ry="3.6" fill="#ff9f6b" opacity=".6" stroke="none"/>' },
      teapot: { x0: -63, x1: 69, h: 86, cx: 0, snd: 'clink', perch: [[63, -60]], art: () =>
        '<path d="M-38,-54 C-64,-56 -64,-18 -38,-20" fill="none" stroke-width="11"/><path d="M-38,-54 C-64,-56 -64,-18 -38,-20" fill="none" stroke="#3a93d6" stroke-width="4"/>' +
        '<path d="M34,-34 C48,-36 52,-54 62,-62 L68,-56 C60,-48 58,-22 36,-14Z" fill="#4aa8e8"/>' +
        '<path d="M-42,-32 C-42,-58 -22,-64 0,-64 C22,-64 42,-58 42,-32 C42,-10 26,0 0,0 C-26,0 -42,-10 -42,-32Z" fill="#4aa8e8"/>' +
        '<g fill="#fff" stroke="none" opacity=".85"><circle cx="-20" cy="-40" r="4.5"/><circle cx="4" cy="-24" r="4.5"/><circle cx="22" cy="-46" r="4.5"/><circle cx="-6" cy="-52" r="3.5"/><circle cx="-24" cy="-16" r="3.5"/><circle cx="26" cy="-16" r="3.5"/></g>' +
        '<path d="M-24,-62 Q0,-82 24,-62Z" fill="#7cc6f4"/><circle cx="0" cy="-78" r="6" fill="#ffd23f"/>' },
      boot: { x0: -36, x1: 50, h: 102, cx: -8, snd: 'squish', perch: [[32, -33]], art: () =>
        '<path d="M-30,-92 L14,-92 L14,-38 C32,-36 48,-28 48,-12 L48,-6 L-32,-6 Z" fill="#ea4a42"/>' +
        '<path d="M-33,-8 H49 V-3 Q49,0 46,0 H-30 Q-33,0 -33,-3Z" fill="#7d2424"/>' +
        '<rect x="-34" y="-100" width="52" height="13" rx="5" fill="#c43030"/>' +
        '<path d="M-20,-80 V-24" stroke="#fff" stroke-width="5" opacity=".35"/>' },
      cactus: { x0: -36, x1: 36, h: 121, cx: 0, snd: 'thud', perch: [[-28, -98], [28, -108]], art: () =>
        '<path d="M-28,-42 L28,-42 L22,0 L-22,0Z" fill="#dc7a4e"/><rect x="-34" y="-50" width="68" height="12" rx="3" fill="#ef9466"/>' +
        '<path d="M-14,-66 H-24 Q-34,-66 -34,-76 V-90 Q-34,-97 -28,-97 Q-22,-97 -22,-90 V-78 H-14" fill="#49b56c"/>' +
        '<path d="M14,-76 H24 Q34,-76 34,-86 V-100 Q34,-107 28,-107 Q22,-107 22,-100 V-88 H14" fill="#49b56c"/>' +
        '<path d="M-14,-50 V-102 Q-14,-116 0,-116 Q14,-116 14,-102 V-50Z" fill="#49b56c"/>' +
        '<path d="M-5,-106 V-56 M5,-106 V-56" stroke="#2f8a4e" stroke-width="2.6"/>' +
        '<path d="M-14,-90 l-5,-2 M14,-64 l5,-2 M-14,-60 l-5,2 M14,-96 l5,-3 M0,-116 l0,-4 M-34,-84 l-5,0 M34,-92 l5,0" stroke-width="2"/>' },
      fishbowl: { x0: -48, x1: 48, h: 91, cx: 0, snd: 'bloop', perch: [], art: () =>
        '<path d="M-27,-84 C-30,-76 -46,-68 -46,-44 C-46,-18 -26,0 0,0 C26,0 46,-18 46,-44 C46,-68 30,-76 27,-84" fill="var(--glass)"/>' +
        '<path d="M-42,-56 Q-21,-62 0,-56 Q21,-50 42,-56 C46,-48 46,-40 44,-34 C40,-14 22,-3 0,-3 C-22,-3 -40,-14 -44,-34 C-46,-40 -46,-48 -42,-56Z" fill="#5cc4f2" opacity=".8" stroke="none"/>' +
        '<g stroke="none"><circle cx="-16" cy="-7" r="5" fill="#ff8fa3"/><circle cx="-4" cy="-6" r="4" fill="#ffd23f"/><circle cx="10" cy="-7" r="5" fill="#9b7bff"/><circle cx="22" cy="-9" r="4" fill="#5cd08a"/></g>' +
        '<g class="swim"><path d="M-12,-32 C-4,-42 10,-40 14,-32 C10,-24 -4,-22 -12,-32Z" fill="#ff8c1a" stroke-width="2.5"/><path d="M13,-32 L25,-40 L24,-24Z" fill="#ff8c1a" stroke-width="2.5"/><circle cx="-5" cy="-34" r="2.2" fill="var(--ink)" stroke="none"/></g>' +
        '<path d="M-27,-84 C-30,-76 -46,-68 -46,-44 C-46,-18 -26,0 0,0 C26,0 46,-18 46,-44 C46,-68 30,-76 27,-84" fill="none"/>' +
        '<ellipse cx="0" cy="-85" rx="28" ry="5" fill="#dff5ff"/>' +
        '<path d="M-34,-60 Q-38,-36 -24,-18" stroke="#fff" stroke-width="4.5" fill="none" opacity=".8"/>' },
      toaster: { x0: -52, x1: 60, h: 91, cx: 0, snd: 'ding', perch: [[54, -44], [-44, -63]], art: () =>
        '<path d="M-32,-56 V-80 Q-32,-89 -20,-89 Q-8,-89 -8,-80 V-56Z" fill="#f3c47c"/><path d="M8,-56 V-80 Q8,-89 20,-89 Q32,-89 32,-80 V-56Z" fill="#f3c47c"/>' +
        '<rect x="-50" y="-64" width="100" height="62" rx="18" fill="#c8d2dc"/>' +
        '<path d="M-36,-50 H28" stroke="#fff" stroke-width="5" opacity=".6"/>' +
        '<rect x="48" y="-44" width="11" height="9" rx="3" fill="var(--ink)" stroke="none"/><circle cx="28" cy="-24" r="6" fill="#ff6b6b"/>' +
        '<rect x="-40" y="-4" width="12" height="5" rx="2" fill="#5b6672"/><rect x="28" y="-4" width="12" height="5" rx="2" fill="#5b6672"/>' },
      pineapple: { x0: -39, x1: 39, h: 123, cx: 0, snd: 'thud', perch: [[-36, -84], [36, -84]], art: () =>
        '<g fill="#45b04f"><path d="M-4,-66 C-10,-84 -8,-100 0,-122 C8,-100 10,-84 4,-66Z"/><path d="M-6,-66 C-18,-76 -26,-92 -26,-104 C-16,-94 -8,-84 -2,-70Z"/><path d="M6,-66 C18,-76 26,-92 26,-104 C16,-94 8,-84 2,-70Z"/><path d="M-8,-64 C-24,-68 -34,-78 -38,-86 C-26,-82 -16,-76 -6,-70Z"/><path d="M8,-64 C24,-68 34,-78 38,-86 C26,-82 16,-76 6,-70Z"/></g>' +
        '<ellipse cx="0" cy="-35" rx="32" ry="36" fill="#f7bb3d"/>' +
        '<path clip-path="url(#cpPine)" d="M-30,-76 L30,0 M-40,-50 L10,8 M-14,-80 L40,-14 M10,-80 L40,-44 M30,-76 L-30,0 M40,-50 L-10,8 M14,-80 L-40,-14 M-10,-80 L-40,-44" stroke="#c98a1f" stroke-width="2.6" fill="none"/>' +
        '<ellipse cx="0" cy="-35" rx="32" ry="36" fill="none"/>' },
      cone: { x0: -45, x1: 45, h: 105, cx: 0, snd: 'boing', perch: [[-39, -13], [39, -13]], art: () =>
        '<path d="M-34,-12 L-7,-100 Q0,-106 7,-100 L34,-12Z" fill="#ff7a1a"/>' +
        '<g clip-path="url(#cpCone)" stroke="none" fill="#fff"><rect x="-40" y="-72" width="80" height="13"/><rect x="-40" y="-44" width="80" height="13"/></g>' +
        '<path d="M-34,-12 L-7,-100 Q0,-106 7,-100 L34,-12Z" fill="none"/>' +
        '<rect x="-44" y="-13" width="88" height="13" rx="3" fill="#e2600f"/>' },
      clock: { x0: -39, x1: 39, h: 99, cx: 0, snd: 'ring', perch: [], art: () =>
        '<path d="M-22,-14 L-32,0 M22,-14 L32,0" stroke-width="6"/>' +
        '<circle cx="-24" cy="-80" r="12" fill="#ffd23f"/><circle cx="24" cy="-80" r="12" fill="#ffd23f"/>' +
        '<path d="M0,-84 V-92" stroke-width="4"/><circle cx="0" cy="-93" r="4.5" fill="#ffd23f"/>' +
        '<circle cx="0" cy="-46" r="38" fill="#ff6b8b"/><circle cx="0" cy="-46" r="28" fill="#fffaf2" stroke-width="2.6"/>' +
        '<path d="M0,-70 v5 M0,-22 v-5 M-24,-46 h5 M24,-46 h-5" stroke-width="3"/>' +
        '<path d="M0,-46 V-64 M0,-46 L13,-39" stroke-width="4.5"/><circle cx="0" cy="-46" r="3" fill="var(--ink)" stroke="none"/>' },
      bowling: { x0: -42, x1: 42, h: 82, cx: 0, snd: 'thunk', perch: [], art: () =>
        '<circle cx="0" cy="-40" r="40" fill="#4c56d8"/>' +
        '<g fill="#20245e" stroke="none"><circle cx="-10" cy="-60" r="5.5"/><circle cx="6" cy="-64" r="5.5"/><circle cx="2" cy="-48" r="6"/></g>' +
        '<path d="M-26,-56 Q-20,-68 -8,-72" stroke="#fff" stroke-width="5" opacity=".4" fill="none"/>' },
      pumpkin: { x0: -57, x1: 57, h: 93, cx: 2, snd: 'thud', perch: [[-42, -64], [42, -64]], art: () =>
        '<ellipse cx="-27" cy="-36" rx="28" ry="35" fill="#f57f17"/><ellipse cx="27" cy="-36" rx="28" ry="35" fill="#f57f17"/>' +
        '<ellipse cx="0" cy="-37" rx="27" ry="37" fill="#ff9532"/>' +
        '<path d="M-4,-72 L-3,-90 Q2,-92 7,-89 L5,-72Z" fill="#6f8f2c"/>' +
        '<path d="M6,-82 q14,-10 18,2 q1,8 -7,7" fill="none" stroke="#5f8a2a" stroke-width="2.6"/>' },
      lamp: { x0: -48, x1: 48, h: 112, cx: 0, snd: 'clink', perch: [[-43, -59], [43, -59]], art: () =>
        '<ellipse cx="0" cy="-6" rx="28" ry="7" fill="#7b5fd0"/><rect x="-5" y="-62" width="10" height="52" fill="#a58cf0"/>' +
        '<path d="M-46,-58 L46,-58 L28,-110 L-28,-110Z" fill="#ffe2a0"/>' +
        '<path d="M-44,-62 H44" stroke="#e8a23a" stroke-width="5"/><path d="M-24,-102 L-34,-68" stroke="#fff" stroke-width="4" opacity=".55"/>' },
      sneaker: { x0: -63, x1: 65, h: 58, cx: -36, snd: 'squeak', perch: [[44, -25]], art: () =>
        '<path d="M-58,-46 Q-52,-56 -40,-54 L-14,-50 Q-2,-40 18,-34 Q50,-30 58,-14 L58,-10 L-60,-10 Z" fill="#4fc0f0"/>' +
        '<path d="M-61,-11 H59 Q64,-11 63,-5 Q62,0 56,0 H-56 Q-62,0 -61,-6Z" fill="#fff"/>' +
        '<path d="M-8,-46 L6,-38 M-1,-49 L12,-39 M6,-45 L18,-36" stroke="#fff" stroke-width="3.2"/>' +
        '<path d="M-44,-28 Q-12,-18 32,-22" stroke="#ff6b8b" stroke-width="6" fill="none"/>' +
        '<path d="M-56,-50 Q-36,-58 -16,-50" fill="none" stroke-width="5"/>' },
      bucket: { x0: -47, x1: 47, h: 105, cx: 0, snd: 'clank', perch: [[-40, -82], [40, -82]], art: () =>
        '<path d="M-40,-74 C-40,-112 40,-112 40,-74" fill="none" stroke-width="4"/>' +
        '<path d="M-40,-76 L40,-76 L32,0 L-32,0Z" fill="#ffd23f"/><path d="M-37,-56 L37,-56" stroke="#e5a80f" stroke-width="5"/>' +
        '<rect x="-45" y="-82" width="90" height="9" rx="4.5" fill="#ffe46e"/><path d="M-24,-66 V-12" stroke="#fff" stroke-width="5" opacity=".45"/>' }
    };
    const KINDS = Object.keys(O), BASES = ['suitcase', 'watermelon', 'pumpkin', 'bucket', 'toaster'];
    const art = k => `<g stroke="var(--ink)" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">${O[k].art()}</g>`;

    // ---- The birds. Feet at (0, 0), facing left, about 46 tall. ----
    const MAIN = { body: '#3d8bfd', belly: '#ffb36b', wing: '#2a66c9' };
    const FRIENDS = [
      { body: '#ffd23f', belly: '#fff3c4', wing: '#e0a800' }, { body: '#ff7fb0', belly: '#ffe0ec', wing: '#e0558e' },
      { body: '#5cd08a', belly: '#e2ffe9', wing: '#2fa864' }, { body: '#a98bff', belly: '#efe8ff', wing: '#7d5ce0' }
    ];
    function birdArt(c, o = {}) {
      const eye = o.happy ? '<path d="M-8.4,-8.6 q3.2,-4.4 6.4,0" fill="none" stroke="var(--ink)" stroke-width="2.4"/>'
        : '<g class="blink"><circle cx="-5" cy="-9" r="3.2" fill="var(--ink)" stroke="none"/><circle cx="-4" cy="-10.3" r="1.1" fill="#fff" stroke="none"/></g>';
      const beak = o.happy ? '<path d="M-13,-7 L-23,-6 L-13,-2Z" fill="#f6a21a"/><path d="M-13,-1 L-20,1 L-13,3Z" fill="#f6a21a"/>' : '<path d="M-13,-6 L-23,-3 L-13,0Z" fill="#f6a21a"/>';
      const twig = o.twig ? '<path d="M-17,-2 L-40,-10" stroke="#8a5a2b" stroke-width="3"/><path d="M-31,-7 q-4,-8 4,-10 q2,6 -4,10Z" fill="#6cc04a" stroke-width="1.6"/>' : '';
      return `<g stroke="var(--ink)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">
        <path d="M-4,-5 L-5,0 M4,-5 L5,0 M-8,0 H-2 M2,0 H8" stroke="#f08a24" stroke-width="2.6"/>
        <path d="M14,-20 L32,-30 L30,-12 Z" fill="${c.wing}"/>
        <ellipse cx="2" cy="-18" rx="18" ry="14" fill="${c.body}"/>
        <ellipse cx="-5" cy="-14" rx="10" ry="8" fill="${c.belly}" stroke="none"/>
        <g class="wing${o.flap ? ' flap' : ''}"><path d="M0,-22 C8,-30 20,-26 20,-16 C12,-10 2,-12 0,-22Z" fill="${c.wing}"/></g>
        <g class="head" transform="translate(-8 -28)"><g class="hIn">
          <circle cx="-2" cy="-6" r="12" fill="${c.body}"/>${beak}${twig}${eye}
          <circle cx="1" cy="-3" r="2.6" fill="#ff8fa3" opacity=".7" stroke="none"/>
        </g></g></g>`;
    }
    const nestBack = () => '<ellipse cx="0" cy="-7" rx="30" ry="9" fill="#7a5230" stroke="var(--ink)" stroke-width="2.4"/>';
    const nestFront = () => '<g stroke="var(--ink)" stroke-width="2.4" stroke-linejoin="round"><path d="M-33,-9 Q-31,6 0,6 Q31,6 33,-9 Q0,-1 -33,-9Z" fill="#b07a42"/></g>' +
      '<path d="M-26,-4 L-8,2 M-14,-3 L6,3 M2,-2 L22,1 M14,-4 L28,-3 M-28,1 L-16,-2 M18,3 L30,-2" stroke="#6b4423" stroke-width="2.4" stroke-linecap="round" fill="none"/>';

    // ---- The plan: which things, in which order, and how crooked. The same seed always builds the same tower. ----
    function makePlan(sd) {
      const r = C.rng(sd * 7919 + 13), out = [];
      const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
      const seq = [BASES[Math.floor(r() * BASES.length)]];
      while (seq.length < MAXN) {
        const bag = shuffle(KINDS.filter(k => k !== seq[seq.length - 1] && (seq.length > 1 || k !== seq[0])));
        for (const k of bag) { if (seq.length >= MAXN) break; if (k !== seq[seq.length - 1]) seq.push(k); }
      }
      let jx = 0, rs = r() < .5 ? -1 : 1;
      seq.forEach((kind, i) => {
        const k = O[kind];
        let ox = 0, rot = (r() - .5) * 1.2;
        if (i) {
          const sgn = jx > 6 ? -1 : jx < -6 ? 1 : (r() < .5 ? -1 : 1);
          ox = sgn * (11 + r() * 13);
          rot = rs * (3 + r() * 4); rs = -rs;
        }
        const center = jx + ox;
        const mirror = !k.cx ? (r() < .5 ? -1 : 1) : ((center > 0) === (k.cx > 0) ? -1 : 1);
        out.push({ kind, ox: n1(ox), rot: Math.round(rot * 100) / 100, mirror });
        jx = center + mirror * k.cx;
      });
      return out;
    }

    // ---- Geometry: each thing rests on the point at the top of the one below. ----
    const mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
    const tr = (x, y) => [1, 0, 0, 1, x, y];
    const rot = d => { const a = d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [c, s, -s, c, 0, 0]; };
    const ap = (M, x, y) => [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]];
    function joint(i) { if (!i) return [0, 0]; const p = plan[i - 1], k = O[p.kind]; return [p.ox + p.mirror * k.cx, -k.h]; }
    function objX(p) { const k = O[p.kind], a = p.mirror * k.x0, b = p.mirror * k.x1; return [p.ox + Math.min(a, b), p.ox + Math.max(a, b)]; }
    function geom(n) {
      let M = [1, 0, 0, 1, 0, 0], minX = 0, maxX = 0, minY = 0;
      const frames = [];
      for (let i = 0; i < n; i++) {
        const [jx, jy] = joint(i);
        M = mul(M, mul(tr(jx, jy), rot(plan[i].rot)));
        frames.push(M);
        const [a, b] = objX(plan[i]), hh = O[plan[i].kind].h;
        [[a, 0], [b, 0], [a, -hh], [b, -hh]].forEach(([x, y]) => { const [X, Y] = ap(M, x, y); minX = Math.min(minX, X); maxX = Math.max(maxX, X); minY = Math.min(minY, Y); });
      }
      const top = n ? ap(M, ...joint(n)) : [0, 0];
      return { frames, minX, maxX, minY, top, H: -minY, base: n ? objX(plan[0]) : [-50, 50] };
    }

    let seed = 1, plan = [], G = {}, ep = 0, landed = false, topStage = 'bird', wordsShown = false, naming = false, needLayout = false;
    let towerEl = null, friendsEl = null, fx = null, joints = [], headA = 0, headTw = null, flight = null;

    // ---- The sway: one angle bends every joint a little, so the top moves most. ----
    let raf = 0, kickS = null, idleMul = 1, tiltNow = 0, lastTilt = null;
    const idleAmp = () => (landed || S.count === 0) ? 0 : .8 + 4 * S.count / S.goal;
    function setTilt(tilt) {
      tiltNow = tilt;
      if (lastTilt !== null && Math.abs(tilt - lastTilt) < .004) return;
      lastTilt = tilt;
      const per = joints.length ? tilt / joints.length : 0;
      joints.forEach(j => j.el.setAttribute('transform', `translate(${j.x} ${j.y}) rotate(${(j.r + per).toFixed(3)})`));
    }
    function loop(now) {
      raf = 0;
      if (S.rm) { setTilt(0); return; }
      let tilt = idleAmp() * idleMul * Math.sin(now / 1000 * 2 * Math.PI / 3.4);
      if (kickS) {
        const dt = (now - kickS.t0) / 1000;
        if (dt >= kickS.dur) kickS = null;
        else tilt += kickS.amp * Math.exp(-dt / kickS.tau) * Math.sin(dt * kickS.w);
      }
      setTilt(tilt);
      if (kickS || idleAmp() * idleMul > 0) raf = requestAnimationFrame(loop);
      else setTilt(0);
    }
    function ensureLoop() {
      if (S.rm) { cancelAnimationFrame(raf); raf = 0; kickS = null; setTilt(0); return; }
      if (!raf && (kickS || idleAmp() * idleMul > 0)) raf = requestAnimationFrame(loop);
    }
    function kick(amp, w = 2 * Math.PI / .8, tau = .45, dur = 1.8) {
      if (S.rm) return;
      kickS = { t0: performance.now(), amp, w, tau, dur };
      ensureLoop();
    }

    // ---- Layout ----
    function layout(w, hh) {
      needLayout = false;
      const cs = getComputedStyle(win);
      const btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      const m = Math.min(w, hh), pad = Math.round(clamp(m * .035, 5, 28));
      const gH = Math.round(clamp(hh * .085, 9, 64)), baseY = hh - gH;
      const aw = C.againWidth();
      const gp = geom(S.goal), H = gp.H + 4, sm = H * .05;
      const wide = w >= hh * .95;
      const L = gap + btn + 6, R = w - gap - aw - 6;
      let tb = null, topLimit = pad;
      if (!wide) {
        const th = Math.round(clamp(hh * .15, 30, 140));
        tb = { x0: pad, x1: w - pad, y0: pad, y1: pad + th };
        topLimit = tb.y1 + pad;
      }
      // The tower and the bird on top fill the height. The bird is never smaller than about 15 px.
      const availH = baseY - topLimit, minBK = 17 / 46, BR = 1.45, TOPU = 60;
      let sc = availH / (H + TOPU * BR);
      if (sc * BR < minBK) sc = (availH - TOPU * minBK) / H;
      const wU = gp.maxX - gp.minX + 2 * sm, maxW = wide ? w * .5 - L : R - L;
      if (wU * sc > maxW) sc = maxW / wU;
      sc = Math.max(sc, .02);
      const bk = Math.max(sc * BR, minBK);
      // The bird and its nest on top reach past the tower a little.
      const topL = gp.top[0] * sc - 50 * bk, topR = gp.top[0] * sc + 40 * bk;
      const minTX = Math.max(L + (-gp.minX + sm) * sc, pad - topL);
      // Reduce motion draws wobble marks beside the top thing, so the bird stands back far enough to clear them.
      const wS = clamp(110 * sc * .26, 4, 26), wobGap = S.rm ? Math.max(0, clamp(wS * .5, 2, 14) + wS * 1.05 + clamp(wS * .3, 1.6, 7) / 2 + 3 - 10 * sc) : 0;
      const birdR = x => x + gp.base[1] * sc + 10 * sc + wobGap + 80 * bk;
      let tx;
      if (wide) {
        tx = Math.max(minTX, w * .25);
        const colR = x => Math.max(x + (gp.maxX + sm) * sc, birdR(x), x + topR);
        if (colR(tx) > w * .5) tx = Math.max(minTX, tx - (colR(tx) - w * .5));
        tb = { x0: colR(tx) + pad, x1: w - pad, y0: pad, y1: hh - Math.max(gap, parseFloat(cs.getPropertyValue('--cr-r')) || 0) - btn - 4 };   // (above the last button, which a full board lifts)
      } else {
        tx = (L + w - pad) / 2 - (gp.base[0] * sc + birdR(0)) / 2;
        tx = Math.max(tx, minTX);
        const maxTX = Math.min(R - (gp.maxX + sm) * sc, w - pad - topR);
        if (tx > maxTX) tx = Math.max(minTX, maxTX);
      }
      const bx = tx + gp.base[1] * sc + 10 * sc + wobGap + 48 * bk;
      G = { w, h: hh, m, pad, gH, baseY, sc, bk, tx, bx, tb, wide, btn, gap, aw, small: m < 260, baseL: gp.base[0] };
      build();
      drawStatic();
    }

    function build() {
      const { w, h, m, baseY, tx, sc, bx, bk } = G;
      const r = C.rng(6);
      // Sky: a sun and clouds by day, a moon and stars by night.
      const sunX = w - m * .14, sunY = G.wide ? m * .15 : G.tb.y1 + m * .14, sunR = m * .07;
      const cloud = (x, y, s, o) => `<g opacity="${o}" fill="var(--cloud)"><circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(s * .5)}"/><circle cx="${n1(x + s * .55)}" cy="${n1(y - s * .22)}" r="${n1(s * .62)}"/><circle cx="${n1(x + s * 1.15)}" cy="${n1(y)}" r="${n1(s * .45)}"/><rect x="${n1(x)}" y="${n1(y - s * .1)}" width="${n1(s * 1.15)}" height="${n1(s * .55)}" rx="${n1(s * .27)}"/></g>`;
      let stars = '';
      for (let i = 0; i < 22; i++) {
        const sx = r() * w, sy = r() * baseY * .7, sr = (.8 + r() * 1.4) * Math.max(1, m / 420);
        stars += `<circle class="${i % 3 ? '' : 'tw'}" style="animation-delay:${(r() * 3).toFixed(2)}s" cx="${n1(sx)}" cy="${n1(sy)}" r="${n1(sr)}" fill="var(--star)"/>`;
      }
      // The hill: flat where the tower and the bird stand.
      const l = tx + (G.baseL - 40) * sc - 12, rr = bx + 40 * bk + 14;
      const dl = Math.min(G.gH * .35, 18), dr = Math.min(G.gH * .45, 22);
      const hill = `M0,${n1(baseY + dl)} C${n1(l * .5)},${n1(baseY + dl)} ${n1(l * .7)},${n1(baseY)} ${n1(l)},${n1(baseY)} L${n1(rr)},${n1(baseY)} C${n1(rr + (w - rr) * .35)},${n1(baseY)} ${n1(rr + (w - rr) * .55)},${n1(baseY + dr)} ${n1(w)},${n1(baseY + dr * .8)} V${h} H0Z`;
      let tufts = '';
      const ts = clamp(m * .018, 3, 12);
      for (let i = 0; i < 9; i++) {
        const x = (i + .3 + r() * .4) / 9 * w, y = baseY + G.gH * (.45 + r() * .35);
        tufts += `<path d="M${n1(x - ts)},${n1(y)} l${n1(ts * .5)},${n1(-ts * 1.3)} l${n1(ts * .5)},${n1(ts * 1.3)} l${n1(ts * .5)},${n1(-ts * 1.1)} l${n1(ts * .5)},${n1(ts * 1.1)}" fill="none" stroke="var(--grass-3)" stroke-width="${n1(Math.max(1.2, ts * .28))}" stroke-linecap="round" stroke-linejoin="round"/>`;
        if (i % 3 === 1) tufts += `<circle cx="${n1(x + ts * 2.2)}" cy="${n1(y - ts * .4)}" r="${n1(ts * .45)}" fill="${['#ff8fb3', '#fff27a', '#ffffff'][i % 3]}"/>`;
      }
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      svg.innerHTML = `<defs>
          <clipPath id="cpMelon"><ellipse cx="0" cy="-33" rx="55" ry="32"/></clipPath>
          <clipPath id="cpPine"><ellipse cx="0" cy="-35" rx="31" ry="35"/></clipPath>
          <clipPath id="cpCone"><path d="M-34,-12 L-7,-100 Q0,-106 7,-100 L34,-12Z"/></clipPath>
          <mask id="moonM"><rect x="0" y="0" width="${w}" height="${h}" fill="#fff"/><circle cx="${n1(sunX + sunR * .45)}" cy="${n1(sunY - sunR * .25)}" r="${n1(sunR * .86)}" fill="#000"/></mask>
        </defs>
        <g class="day"><circle cx="${n1(sunX)}" cy="${n1(sunY)}" r="${n1(sunR * 1.5)}" fill="var(--sun)" opacity=".25"/><circle cx="${n1(sunX)}" cy="${n1(sunY)}" r="${n1(sunR)}" fill="var(--sun)"/>
          ${cloud(w * .5, m * .13, m * .11, .85)}${cloud(w * .06, baseY * .42, m * .08, .7)}</g>
        <g class="night">${stars}<circle cx="${n1(sunX)}" cy="${n1(sunY)}" r="${n1(sunR)}" fill="var(--moon)" mask="url(#moonM)"/></g>
        <path d="${hill}" fill="var(--grass)"/><path d="${hill.split(' V')[0]}" fill="none" stroke="var(--grass-2)" stroke-width="${n1(clamp(m * .008, 1.5, 5))}"/>
        ${tufts}
        <g id="tower"></g>
        <g id="gbird"><g id="gbIn">${birdArt(MAIN, { twig: true })}</g></g>
        <g id="friends"></g>
        <g id="fx"></g>`;
      towerEl = $('tower'); friendsEl = $('friends'); fx = $('fx');
    }

    // ---- Drawing the tower at a count ----
    function topHTML(stage) {
      const bs = G.bk / G.sc, nest = stage !== 'bird';
      return `<g id="topFly"><g id="topIn" transform="scale(${bs.toFixed(4)})">
        <g id="nestB"${nest ? '' : ' style="display:none"'}>${nestBack()}</g>
        <g id="tbird" transform="translate(0 ${nest ? -4 : 0})"><g id="tbIn">${birdArt(MAIN, { twig: stage === 'bird', happy: stage === 'sing' })}</g></g>
        <g id="nestF"${nest ? '' : ' style="display:none"'}>${nestFront()}</g></g></g>`;
    }
    function drawTower(n) {
      const sc = G.sc;
      towerEl.setAttribute('transform', `translate(${n1(G.tx)} ${n1(G.baseY)}) scale(${sc.toFixed(5)})`);
      let s = '', close = '';
      if (n) { const [a, b] = objX(plan[0]); s += `<ellipse cx="${n1((a + b) / 2)}" cy="3" rx="${n1((b - a) / 2 + 12)}" ry="${n1(Math.max(5, 3 / sc))}" fill="var(--shadow)"/>`; }
      for (let i = 0; i < n; i++) {
        const p = plan[i], [jx, jy] = joint(i);
        s += `<g class="j" transform="translate(${n1(jx)} ${n1(jy)}) rotate(${p.rot})"><g class="o" data-k="${p.kind}"><g transform="translate(${p.ox} 0) scale(${p.mirror} 1)">${art(p.kind)}</g></g>`;
        close += '</g>';
      }
      if (n) { const [x, y] = joint(n); s += `<g id="top" transform="translate(${n1(x)} ${n1(y)})">${landed ? topHTML(topStage) : ''}</g>`; }
      towerEl.innerHTML = s + close;
      joints = [...towerEl.querySelectorAll('.j')].map((el, i) => { const [x, y] = joint(i); return { el, x: n1(x), y: n1(y), r: plan[i].rot }; });
      lastTilt = null;
      setTilt(S.rm || (!kickS && !(idleAmp() * idleMul)) ? 0 : tiltNow);
    }
    const lastObj = () => { const a = towerEl.querySelectorAll('.o'); return a[a.length - 1] || null; };
    function relBox(el) { const W = win.getBoundingClientRect(), r = el.getBoundingClientRect(); return { x0: r.left - W.left, y0: r.top - W.top, x1: r.right - W.left, y1: r.bottom - W.top }; }
    function topScreen() { const el = $('top'); if (!el) return [G.tx, G.baseY]; const M = el.getCTM(); return [M.e, M.f]; }

    // The bird on the ground looks up at the top of the tower.
    function gaze() {
      const gp = geom(S.count), tX = G.tx + gp.top[0] * G.sc, tY = G.baseY + gp.top[1] * G.sc;
      const hx = G.bx - 10 * G.bk, hy = G.baseY - 34 * G.bk;
      return clamp(Math.atan2(hy - tY, hx - tX) * 180 / Math.PI, -12, 62);
    }
    function setHead(a) { headA = a; const el = $('gbIn').querySelector('.hIn'); if (el) el.setAttribute('transform', `rotate(${a.toFixed(1)})`); }
    function tweenHead(from, to) { if (S.rm) return setHead(to); headTw = C.tween(380, e => setHead(from + (to - from) * e), C.ease.back); }
    function drawGroundBird() {
      const gb = $('gbird');
      gb.style.display = landed ? 'none' : '';
      gb.setAttribute('transform', `translate(${n1(G.bx)} ${n1(G.baseY)}) scale(${G.bk.toFixed(4)})`);
      $('gbIn').classList.toggle('ready', S.count === S.goal - 1 && S.count > 0);
      setHead(gaze());
    }

    // The friends: up to four, on the spouts, toes, and arms the tower happens to have, spread from bottom to top.
    function friendSpots(n) {
      const bs = G.bk / G.sc, fs = bs * FR, fK = G.bk * FR, gp = geom(n), cand = [];
      const W = G.w, Hh = G.h, rects = [
        [G.gap - 2, Hh - G.gap - G.btn - 1, G.gap + G.btn + 2, Hh],
        [W - G.gap - G.aw - 2, Hh - G.gap - G.btn - 1, W, Hh],
        wordsRect()
      ];
      for (let i = 0; i < n; i++) {
        const p = plan[i], k = O[p.kind];
        k.perch.forEach(([x, y]) => {
          const px = p.ox + p.mirror * x, py = y, side = px >= p.ox ? 1 : -1;
          const [jx, jy] = joint(i + 1);
          let nx0, nx1, ny0;
          if (i + 1 < n) { const q = plan[i + 1], [a, b] = objX(q); nx0 = jx + a; nx1 = jx + b; ny0 = jy - O[q.kind].h; }
          else { nx0 = jx - 33 * bs; nx1 = jx + 33 * bs; ny0 = jy - 50 * bs; }
          // Only a friend's head may peek in front of the thing above.
          if (px - 28 * fs < nx1 && nx0 < px + 28 * fs && py - 30 * fs < jy && ny0 < py) return;
          // In the window, and clear of the buttons and the words.
          const [X, Y] = ap(gp.frames[i], px, py), sx = G.tx + X * G.sc, sy = G.baseY + Y * G.sc;
          const b = [sx - 34 * fK, sy - 48 * fK, sx + 34 * fK, sy + 2];
          if (b[0] < 2 || b[1] < 2 || b[2] > W - 2 || b[3] > Hh - 2) return;
          if (rects.some(q => b[0] < q[2] && q[0] < b[2] && b[1] < q[3] && q[1] < b[3])) return;
          const a = Math.atan2(gp.frames[i][1], gp.frames[i][0]) * 180 / Math.PI;
          cand.push({ i, sx, sy, side, a });
        });
      }
      const want = Math.min(G.small ? 2 : 4, cand.length), out = [], max = G.small ? 2 : 4;
      for (let k = 0; k < want; k++) {
        const target = (k + .5) / want * n;
        let best = null, bd = 1e9;
        cand.forEach(c => {
          if (out.some(o => o.i === c.i)) return;
          const d = Math.abs(c.i + .5 - target) + (out.length && out[out.length - 1].side === c.side ? .6 : 0);
          if (d < bd) { bd = d; best = c; }
        });
        if (best) out.push(best);
      }
      out.sort((a, b) => a.i - b.i);
      // Not enough perches? The rest stand on the hill beside the tower, facing it.
      const left = G.tx + G.baseL * G.sc - 10 * G.sc - 34 * fK;
      [[G.bx, -1], [G.bx + 62 * fK, -1], [left, 1], [left - 60 * fK, 1]].forEach(([sx, side]) => {
        if (out.length >= max) return;
        const sy = G.baseY, b = [sx - 34 * fK, sy - 48 * fK, sx + 34 * fK, sy + 2];
        if (b[0] < 2 || b[2] > W - 2 || rects.some(q => b[0] < q[2] && q[0] < b[2] && b[1] < q[3] && q[1] < b[3])) return;
        out.push({ i: -1, sx, sy, side, a: 0 });
      });
      return out;
    }
    function friendHTML(c, k) {
      const fK = G.bk * FR;
      return `<g class="fr" transform="translate(${n1(c.sx)} ${n1(c.sy)}) rotate(${c.a.toFixed(2)}) scale(${(fK * (c.side > 0 ? -1 : 1)).toFixed(4)} ${fK.toFixed(4)})"><g class="frFly">${birdArt(FRIENDS[k % 4], { happy: true })}</g></g>`;
    }
    function drawFriends(list) { friendsEl.innerHTML = list.map(friendHTML).join(''); }

    const noteShape = '<ellipse cx="0" cy="0" rx="6.5" ry="4.8" transform="rotate(-22)"/><path d="M5.6,-1.5 V-24 Q12,-20 15,-13" fill="none" stroke="var(--note)" stroke-width="2.6" stroke-linecap="round"/>';
    function drawNotes() {
      const [x, y] = topScreen(), k = G.bk, minY = (G.wide ? 4 : G.tb.y1 + 4) + 26 * k;
      let s = '<g id="notes" fill="var(--note)">';
      [[30, -58, 1.1, 0], [-36, -64, .9, .9], [48, -30, .85, 1.7]].forEach(([dx, dy, z, d]) => {
        const X = clamp(x + dx * k, 10 * k, G.w - 16 * k), Y = clamp(y + dy * k, minY, G.h);
        s += `<g transform="translate(${n1(X)} ${n1(Y)}) scale(${(k * z).toFixed(3)})"><g class="note" style="animation-delay:${d}s">${noteShape}</g></g>`;
      });
      fx.insertAdjacentHTML('beforeend', s + '</g>');
    }
    // Reduce motion: the tower stands still, so marks beside the top show that it wobbles.
    function drawWob() {
      fx.querySelectorAll('.wob').forEach(e => e.remove());
      if (!S.rm || landed || !S.count) return;
      const r = relBox(lastObj()), s = clamp((r.y1 - r.y0) * .26, 4, 26), sw = clamp(s * .3, 1.6, 7), g = clamp(s * .5, 2, 14), y = (r.y0 + r.y1) / 2 - (r.y1 - r.y0) * .08;
      const arc = (x, d) => `<path d="M${n1(x)},${n1(y - s)} Q${n1(x + d * s * .6)},${n1(y)} ${n1(x)},${n1(y + s)}"/>`;
      fx.insertAdjacentHTML('beforeend', `<g class="wob" fill="none" stroke="var(--wob)" stroke-width="${n1(sw)}" stroke-linecap="round">${arc(r.x0 - g, -1)}${arc(r.x0 - g - s * .75, -1)}${arc(r.x1 + g, 1)}${arc(r.x1 + g + s * .75, 1)}</g>`);
    }

    function syncText() {
      const tb = G.tb, bw = tb.x1 - tb.x0, bh = tb.y1 - tb.y0;
      countEl.hidden = wordsShown;
      wordsEl.hidden = !wordsShown;
      if (!wordsShown) {
        countEl.textContent = t('of', { n: S.count, goal: S.goal });
        const maxFs = Math.min(bh * (G.wide ? .42 : .78), 240), boxH = Math.min(bh, maxFs * 1.25);
        Object.assign(countEl.style, { left: tb.x0 + 'px', width: Math.max(10, bw) + 'px', top: (tb.y0 + (bh - boxH) / 2) + 'px', height: Math.max(10, boxH) + 'px' });
        C.fit(countEl, maxFs, 9);
        C.banner(false);
        return;
      }
      // Too long for its place: the shell's banner has the reward.
      const small = layoutWords() < 11 && !naming;
      wordsEl.hidden = small;
      C.banner(small);
    }
    // The reward. naming: It held! first.
    function layoutWords() {
      const tb = G.tb, bw = tb.x1 - tb.x0, bh = tb.y1 - tb.y0;
      wordsEl.textContent = naming ? t('wobblyTower.held') : C.reward();
      Object.assign(wordsEl.style, { left: tb.x0 + 'px', width: Math.max(10, bw) + 'px', top: tb.y0 + 'px', height: Math.max(10, bh) + 'px' });
      const f = C.fit(wordsEl, Math.min(bh * (G.wide ? .5 : .8), 260), 9);
      // The box hugs the words, so the birds can stand under short ones.
      const rg = document.createRange();
      rg.selectNodeContents(wordsEl);
      const r = rg.getBoundingClientRect();
      if (r.height > 0) { const hh = Math.min(bh, r.height + 6); wordsEl.style.top = (tb.y0 + (bh - hh) / 2) + 'px'; wordsEl.style.height = hh + 'px'; }
      return f;
    }
    // Where the words will be at the goal, even before they show: the reward's, and those of It held! before it.
    function wordsRect() {
      const was = wordsEl.hidden, now = naming;
      wordsEl.hidden = false; wordsEl.style.visibility = 'hidden';
      const [a, b] = [true, false].map(v => { naming = v; layoutWords(); return relBox(wordsEl); });
      naming = now; layoutWords();
      wordsEl.hidden = was; wordsEl.style.visibility = '';
      return [Math.min(a.x0, b.x0), Math.min(a.y0, b.y0), Math.max(a.x1, b.x1), Math.max(a.y1, b.y1)];
    }

    function stopFx() {
      if (flight) { flight.cancel(); flight = null; }
      if (headTw) { headTw.cancel(); headTw = null; }
      if (fx) fx.innerHTML = '';
      kickS = null; idleMul = 1;
    }
    function drawStatic() {
      ep++;
      stopFx();
      const atGoal = S.count === S.goal && S.count > 0;
      landed = atGoal; wordsShown = atGoal; naming = false; topStage = atGoal ? 'sing' : 'bird';
      drawTower(S.count);
      drawGroundBird();
      drawFriends(atGoal ? friendSpots(S.count) : []);
      if (atGoal) drawNotes();
      syncText();
      drawWob();
      if (atGoal) C.showAgain(0);
      ensureLoop();
    }

    // ---- Sounds: each thing lands with its own sound. Birds chirp. ----
    const SND = {
      thud() { C.snd.tone({ f: 150, f2: 70, dur: .16, vol: .16 }); C.snd.noise({ type: 'lowpass', freq: 420, dur: .09, vol: .07 }); },
      thunk() { C.snd.tone({ f: 110, f2: 55, dur: .22, vol: .18 }); C.snd.noise({ type: 'lowpass', freq: 300, dur: .12, vol: .08 }); },
      squeak() { C.snd.tone({ f: 900, f2: 1500, type: 'square', dur: .14, vol: .035, lp: 2200 }); C.snd.tone({ f: 1400, f2: 1000, type: 'square', dur: .12, vol: .03, at: .13, lp: 2200 }); },
      clink() { C.snd.bell(1760, { vol: .05, dur: .5 }); C.snd.bell(2349, { vol: .03, dur: .4, at: .05 }); },
      boing() { C.snd.tone({ f: 220, f2: 540, dur: .26, vol: .08, type: 'triangle' }); },
      squish() { C.snd.noise({ type: 'lowpass', freq: 700, freq2: 200, dur: .2, vol: .08 }); C.snd.tone({ f: 200, f2: 120, dur: .15, vol: .06 }); },
      bloop() { C.snd.tone({ f: 300, f2: 900, dur: .12, vol: .07 }); C.snd.bell(1568, { vol: .03, dur: .4, at: .06 }); },
      ding() { C.snd.bell(1318.5, { vol: .06, dur: .8 }); },
      ring() { for (let i = 0; i < 5; i++) C.snd.tone({ f: 2100, type: 'triangle', dur: .05, vol: .03, at: i * .055 }); },
      clank() { C.snd.tone({ f: 520, type: 'square', dur: .08, vol: .03, lp: 1800 }); C.snd.bell(880, { vol: .04, dur: .4 }); },
      creak(at = 0, vol = .035) { C.snd.noise({ type: 'bandpass', freq: 650, freq2: 420, q: 9, dur: .45, vol, at }); C.snd.tone({ f: 130, f2: 105, type: 'sawtooth', dur: .4, vol: vol * .5, at, lp: 500 }); },
      chirp(f = 2600, at = 0) { C.snd.tone({ f, f2: f * 1.35, dur: .07, vol: .045, at }); C.snd.tone({ f: f * 1.1, f2: f * 1.45, dur: .07, vol: .04, at: at + .09 }); },
      pop(k = 1) { C.snd.tone({ f: 620 * k, f2: 260 * k, dur: .09, vol: .07 }); C.snd.noise({ freq: 1800, dur: .05, vol: .03 }); },
      flaps(n = 4) { for (let i = 0; i < n; i++) C.snd.noise({ type: 'lowpass', freq: 900, dur: .06, vol: .035, at: i * .14 }); },
      rustle() { C.snd.noise({ type: 'highpass', freq: 2500, dur: .3, vol: .03 }); C.snd.noise({ type: 'highpass', freq: 3200, dur: .2, vol: .025, at: .15 }); },
      song() { [2093, 2349, 2637, 3136, 2637].forEach((f, i) => C.snd.tone({ f, f2: f * 1.06, dur: .11, vol: .04, at: i * .13 })); },
      chord() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => C.snd.bell(f, { at: i * .05, vol: .045, dur: 1.4 })); }
    };
    const landSnd = () => { const k = plan[S.count - 1]; if (k) SND[O[k.kind].snd](); };

    // ---- Moving ----
    function dropIn(el) {
      if (!el || S.rm) return;
      const D = (relBox(el).y1 + 40) / G.sc;
      el.style.transformBox = 'fill-box'; el.style.transformOrigin = '50% 100%';
      el.animate([
        { transform: `translateY(${-D}px)`, easing: 'cubic-bezier(.45,0,1,.6)' },
        { transform: 'translateY(0px)', offset: .62, easing: 'ease-out' },
        { transform: 'translateY(0px) scale(1.12, .84)', offset: .76, easing: 'ease-in-out' },
        { transform: 'translateY(0px) scale(.97, 1.04)', offset: .9 },
        { transform: 'none' }
      ], { duration: 560 });
    }
    function poof(r) {
      if (S.rm || !r || !fx) return;
      const cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2, R = Math.max(7, Math.min(r.x1 - r.x0, r.y1 - r.y0) * .5);
      const g = C.s('g', {});
      fx.appendChild(g);
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * Math.PI * 2 + .3, c = C.s('circle', { cx: n1(cx + Math.cos(a) * R * .35), cy: n1(cy + Math.sin(a) * R * .35), r: n1(R * .42), fill: 'var(--puff)' });
        g.appendChild(c);
        c.style.transformBox = 'fill-box'; c.style.transformOrigin = 'center';
        c.animate([{ transform: 'scale(.4)', opacity: .95 }, { transform: `translate(${n1(Math.cos(a) * R * .7)}px, ${n1(Math.sin(a) * R * .7)}px) scale(1.2)`, opacity: 0 }], { duration: 520, easing: 'ease-out', fill: 'forwards' });
      }
      setTimeout(() => g.remove(), 620);
    }
    function hop() {
      if (S.rm) return;
      $('gbIn').animate([{ transform: 'translateY(0px)' }, { transform: 'translateY(-9px)' }, { transform: 'translateY(0px)' }], { duration: 320, easing: 'ease-out', composite: 'add' });
    }
    function stepUp() {
      if (needLayout) layout(G.w, G.h);
      const prev = headA;
      drawStatic();
      const to = headA;
      if (S.rm) { landSnd(); C.busy(60); return; }
      setHead(prev);
      dropIn(lastObj());
      C.busy(760);
      const g = C.gen(), e0 = ep;
      setTimeout(() => {
        if (g !== C.gen() || e0 !== ep) return;
        landSnd();
        kick((Math.random() < .5 ? -1 : 1) * (2.5 + 4.5 * S.count / S.goal));
        hop(); tweenHead(prev, to);
        if (S.count === S.goal - 1) SND.chirp(2900, .2);
      }, 345);
    }
    function backStep() {
      if (needLayout) layout(G.w, G.h);
      const el = lastObj(), r = el ? relBox(el) : null;
      drawStatic();
      poof(r);
      SND.pop();
      kick(-1.2);
      C.busy(S.rm ? 50 : 520);
    }

    // The bird flies from the ground to the top, following the top as it sways.
    function flyUp(dur) {
      const fl = C.s('g', {});
      fl.innerHTML = birdArt(MAIN, { twig: true, flap: true });
      fx.appendChild(fl);
      const sx = G.bx, sy = G.baseY;
      flight = C.tween(dur, (e, k) => {
        const [ex, ey] = topScreen();
        const cx = Math.max(sx, ex) + 60 * G.bk, cy = Math.max(30 * G.bk, ey - 70 * G.bk);
        const x = (1 - e) * (1 - e) * sx + 2 * (1 - e) * e * cx + e * e * ex, y = (1 - e) * (1 - e) * sy + 2 * (1 - e) * e * cy + e * e * ey;
        fl.setAttribute('transform', `translate(${n1(x)} ${n1(y)}) scale(${G.bk.toFixed(4)})`);
        idleMul = 1 - k;
      }, C.ease.inOut);
      return flight.then(ok => { fl.remove(); return ok; });
    }
    function landAmp() {
      const [x] = topScreen(), H = G.sc * geom(S.count).H;
      const room = Math.min(x - 4 - 40 * G.bk, G.w - 4 - 40 * G.bk - x);
      return clamp(room / Math.max(1, H / 2) * 180 / Math.PI * .8, 3, 15);
    }
    function setTop(stage) { topStage = stage; const el = $('top'); if (el) el.innerHTML = topHTML(stage); }

    const popWords = () => { wordsEl.classList.remove('pop'); void wordsEl.offsetWidth; wordsEl.classList.add('pop'); };
    async function finale() {
      if (needLayout) layout(G.w, G.h);
      if (S.rm) { drawStatic(); landSnd(); SND.chirp(2600, .15); SND.chord(); return; }
      // The last thing still has to land, and the bird is still on the ground.
      const g = C.gen(), e0 = ++ep, live = () => g === C.gen() && e0 === ep;
      stopFx();
      landed = false; wordsShown = false; naming = false; topStage = 'bird';
      const prev = headA;
      drawTower(S.count); drawGroundBird(); drawFriends([]); syncText(); ensureLoop();
      const to = headA;
      setHead(prev);
      C.busy(7600);
      dropIn(lastObj());
      await sleep(345); if (!live()) return;
      landSnd(); kick(5); hop(); tweenHead(prev, to);
      await sleep(420); if (!live()) return;
      // Up it goes.
      $('gbird').style.display = 'none';
      SND.chirp(2800); SND.flaps(6);
      const ok = await flyUp(1000); flight = null;
      if (!ok || !live()) return;
      // It lands. One big wobble...
      landed = true; idleMul = 0;
      setTop('bird');
      const wing = $('top').querySelector('.wing'); if (wing) wing.classList.add('flap');
      SND.boing(); SND.creak(.15, .05); SND.creak(.6, .045); SND.creak(1.05, .035);
      kick(landAmp(), 2 * Math.PI / .95, .62, 2.4);
      await sleep(2400); if (!live()) return;
      // ...and it holds, perfectly still.
      kickS = null; setTilt(0);
      if (wing) wing.classList.remove('flap');
      SND.ding();
      wordsShown = naming = true; syncText(); popWords();
      await sleep(320); if (!live()) return;
      // The nest.
      setTop('nest');
      ['nestB', 'nestF'].forEach(id => { const n = $(id); n.style.transformBox = 'fill-box'; n.style.transformOrigin = '50% 100%'; n.animate([{ transform: 'scale(.1, .1)', opacity: 0 }, { transform: 'scale(1.15, .9)', opacity: 1, offset: .65 }, { transform: 'none' }], { duration: 480, easing: 'ease-out' }); });
      SND.rustle();
      await sleep(500); if (!live()) return;
      // A song, and friends.
      setTop('sing');
      drawNotes(); SND.song();
      await sleep(520); if (!live()) return;
      const spots = friendSpots(S.count), fK = G.bk * FR;
      for (let k = 0; k < spots.length; k++) {
        friendsEl.insertAdjacentHTML('beforeend', friendHTML(spots[k], k));
        const fr = friendsEl.lastElementChild.querySelector('.frFly'), w = fr.querySelector('.wing');
        w.classList.add('flap');
        fr.animate([{ transform: `translate(${n1(-240 / fK)}px, ${n1(-200 / fK)}px)`, opacity: 0 }, { opacity: 1, offset: .25 }, { transform: 'translate(0px, 0px)', opacity: 1 }], { duration: 560, easing: 'cubic-bezier(.2,.7,.3,1)' })
          .finished.then(() => w.classList.remove('flap')).catch(() => {});
        SND.chirp(2200 + k * 330, .3);
        await sleep(350); if (!live()) return;
      }
      await sleep(260); if (!live()) return;
      SND.chord();
      naming = false; syncText(); popWords();
      C.showAgain(450);
    }

    // New tower: the birds fly off, the pile goes poof from the top down, and the bird comes back with a new twig.
    async function newTower() {
      const objs = [...towerEl.querySelectorAll('.o')].reverse();
      const fliers = [...svg.querySelectorAll('#topFly, .frFly')];
      if (S.rm || !objs.length) { layout(G.w, G.h); return; }
      needLayout = true;
      const g = C.gen(), e0 = ++ep, live = () => g === C.gen() && e0 === ep;
      C.busy(objs.length * 90 + 2400);
      stopFx(); idleMul = 0; setTilt(0);
      countEl.hidden = true; wordsEl.hidden = true;
      fliers.forEach((el, i) => {
        const sc = el.id === 'topFly' ? G.sc : G.bk * FR;
        el.animate([{ transform: 'translate(0px, 0px)' }, { transform: `translate(${n1((G.w * .3 + 120) / sc)}px, ${n1(-(G.h + 160) / sc)}px)` }], { duration: 1000, delay: i * 70, easing: 'cubic-bezier(.4,0,.9,.5)', fill: 'forwards' });
        el.querySelectorAll('.wing').forEach(w => w.classList.add('flap'));
      });
      SND.chirp(2600); SND.chirp(3000, .12); SND.flaps(5);
      await sleep(650); if (!live()) return;
      const stepMs = Math.min(110, 1300 / objs.length);
      for (let i = 0; i < objs.length; i++) {
        poof(relBox(objs[i]));
        objs[i].style.visibility = 'hidden';
        SND.pop(1 + i * .03);
        await sleep(stepMs); if (!live()) return;
      }
      await sleep(240); if (!live()) return;
      layout(G.w, G.h);
      const gin = $('gbIn'), w = gin.querySelector('.wing');
      w.classList.add('flap');
      gin.animate([{ transform: `translate(${n1((G.w + 60 - G.bx) / G.bk)}px, ${n1(-80 / G.bk)}px)` }, { transform: 'translate(0px, 0px)' }], { duration: 760, easing: 'cubic-bezier(.2,.7,.3,1)' })
        .finished.then(() => w.classList.remove('flap')).catch(() => {});
      SND.chirp(2600, .55);
    }

    return {
      round() { seed = C.seed(); plan = makePlan(seed); },
      layout,
      render(o) {
        wordsEl.classList.remove('pop');
        if (o.reason === 'again') { newTower(); return; }
        if (o.instant || o.dir === 0) { if (needLayout) layout(G.w, G.h); else drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { finale(); return; }
        if (o.dir < 0) { backStep(); return; }
        stepUp();
      },
      bump(dir) {
        if (dir > 0 && landed && !S.rm) {
          const b = $('tbIn'); if (b) b.animate([{ transform: 'translateY(0px)' }, { transform: 'translateY(-8px)' }, { transform: 'translateY(0px)' }], { duration: 320, easing: 'ease-out' });
          SND.chirp(2800);
        }
      },
      motion() { layout(G.w, G.h); },
      state() {
        return {
          seed, objects: towerEl ? towerEl.querySelectorAll('.o').length : 0, kinds: plan.slice(0, S.count).map(p => p.kind),
          landed, nest: !!($('nestF') && $('nestF').style.display !== 'none'), friends: friendsEl ? friendsEl.querySelectorAll('.fr').length : 0,
          notes: fx ? fx.querySelectorAll('.note').length : 0, wob: fx ? fx.querySelectorAll('.wob path').length : 0,
          wordsShown, wordsText: wordsEl.textContent, countText: countEl.textContent, tilt: Math.round(tiltNow * 1000) / 1000,
          swaying: !!raf, objPx: Math.round(100 * G.sc), birdPx: Math.round(46 * G.bk), layout: G.wide ? 'wide' : 'tall',
          groundBird: $('gbird') ? $('gbird').style.display !== 'none' : false
        };
      }
    };
  }
});
