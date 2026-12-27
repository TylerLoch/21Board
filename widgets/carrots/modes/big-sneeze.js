/*
 * Big sneeze.
 * A proud little elephant sits on its rug, trying hard not to sneeze. Each tap, the next tickler swoops in and
 * tickles its trunk: a feather, pepper, a daisy, the bright sun, and a feather duster, around and around.
 * The trunk lifts a little higher each step, the ears flare, and the face goes from calm to itchy to squeezed tight.
 * One step before the goal the trunk points at the sky, the gold feather waits, and the elephant says "Ah… ah…".
 * The goal: the gold feather tickles, three big breaths, then AH-CHOO! Confetti blasts out at the class, the
 * elephant rocks back, a tiny second sneeze follows, and the gold feather floats down onto its head. Bless you! Then the reward.
 * The bigger the goal, the bigger the blast.
 */
Carrots.mode({
  key: 'big-sneeze',
  canvas: true,
  css: `
    /* ---- Big sneeze ---- */
    :root {
      --wall-1: #fff7ec; --wall-2: #ffe8d2; --floor: #f3d6b8; --floor-2: #e9c29c; --floor-line: #dcae84;
      --rug-1: #84d3c7; --rug-2: #ffd27a; --rug-3: #5fb8aa;
      --skin: #aeb9cb; --skin-2: #98a5ba; --skin-3: #c7d0dd; --line: #56617a; --tuft: #56617a; --ear: #f6b4c7; --ear-2: #e894ac;
      --sole: #dcbcc7; --nail: #f8f4ec; --eye: #262338; --cheek: #ff8fab; --nose: #3b3346; --mouth: #5b2333;
      --count: #7a5236; --cheer: #d6336c; --say-bg: #ffffff; --say-line: #e3c2a3; --say-text: #4a3424; --halo: #fff7ec;
    }
    :root[data-dark="1"] {
      --wall-1: #2b2d47; --wall-2: #18192a; --floor: #34334f; --floor-2: #252439; --floor-line: #4a4870;
      --rug-1: #2f7c86; --rug-2: #d9a640; --rug-3: #23626b;
      --skin: #a7b2c5; --skin-2: #8f9cb2; --skin-3: #bfc8d6; --line: #262b3c; --tuft: #a3afc4; --ear: #f0a8bd; --ear-2: #d9869f;
      --sole: #ccaab7; --nail: #f2eee6; --eye: #1d1a2c; --cheek: #ff86a5; --nose: #2b2536; --mouth: #4a1b29;
      --count: #f3dcc4; --cheer: #ff8fb4; --say-bg: #3b3b5e; --say-line: #5c5c8a; --say-text: #fff2e2; --halo: #18192a;
    }
    #win { background: linear-gradient(180deg, var(--wall-1), var(--wall-2)); }
    #art, #fx { position: absolute; left: 0; top: 0; width: 100%; height: 100%; pointer-events: none; }
    #art { overflow: visible; }
    #fx { z-index: 20; }
    #row { position: absolute; z-index: 21; pointer-events: none; }
    #count, #words {
      box-sizing: border-box; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;
      text-align: center; overflow: hidden;
    }
    #count { white-space: nowrap; font-weight: 800; color: var(--count); font-variant-numeric: tabular-nums; letter-spacing: -.01em; }
    #words { font-weight: 850; color: var(--cheer); line-height: 1.06; overflow-wrap: normal; word-break: normal; }
    #say {
      position: absolute; z-index: 22; box-sizing: border-box; display: flex; align-items: center; justify-content: center;
      white-space: nowrap; overflow: hidden; color: var(--say-text); font-weight: 800; font-style: italic; pointer-events: none;
    }
    #big {
      position: absolute; z-index: 23; display: flex; align-items: center; justify-content: center; white-space: nowrap;
      font-weight: 900; color: var(--cheer); pointer-events: none; letter-spacing: -.01em;
      text-shadow: 0 0 .06em var(--halo), 0 0 .06em var(--halo), 0 0 .12em var(--halo), 0 .06em 0 rgba(0, 0, 0, .14);
    }
    #say[hidden], #big[hidden], #count[hidden], #words[hidden] { display: none; }

    #eleAnim, #eleShiver, #itemAnim, #itemBob, .earFlap, #plumeDrop, .sway { transform-box: view-box; transform-origin: 0 0; }
    .blink { transform-box: fill-box; transform-origin: center; animation: blink 4.8s infinite; }
    .blink.b2 { animation-delay: .04s; }
    @keyframes blink { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(.1); } }
    #eleShiver.shiver { animation: shiver 2.4s infinite; }
    @keyframes shiver {
      0%, 68%, 100% { transform: none; } 71% { transform: rotate(-1.3deg); } 74% { transform: rotate(1.3deg); }
      77% { transform: rotate(-1.1deg); } 80% { transform: rotate(.9deg); } 83% { transform: rotate(-.5deg); } 86% { transform: none; }
    }
    #itemBob.bob { animation: bob 2.6s ease-in-out infinite; }
    @keyframes bob { 0%, 100% { transform: translateY(0) rotate(-4deg); } 50% { transform: translateY(-5px) rotate(4deg); } }
    .sway { animation: sway 3.4s ease-in-out infinite; }
    @keyframes sway { 0%, 100% { transform: rotate(-5deg); } 50% { transform: rotate(5deg); } }
    .twinkle { transform-box: fill-box; transform-origin: center; animation: twinkle 1.8s ease-in-out infinite; }
    .twinkle.d2 { animation-delay: .9s; }
    @keyframes twinkle { 0%, 100% { transform: scale(.5); opacity: .5; } 50% { transform: scale(1.1); opacity: 1; } }
    body.rm .blink, body.rm #eleShiver.shiver, body.rm #itemBob.bob, body.rm .sway, body.rm .twinkle { animation: none; }
  `,
  html: `
    <svg id="art" aria-hidden="true"></svg>
    <canvas id="fx" aria-hidden="true"></canvas>
    <div id="say" hidden></div>
    <div id="big" hidden></div>
    <div id="row"><div id="count"></div><div id="words" hidden></div></div>
  `,
  start(C) {
    'use strict';
    const { S, t, s: svgEl, clamp, sleep } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), art = $('art'), cv = $('fx'), row = $('row'), countEl = $('count'), wordsEl = $('words'), say = $('say'), big = $('big');
    const n1 = v => Math.round(v * 10) / 10;
    const lerp = (a, b, k) => a + (b - a) * k;
    const sm = (u, a, b) => { const x = clamp((u - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
    const easeIn = k => k * k * k;

    // ---- The scene, in its own units: the elephant sits on a rug with its feet at y = 272, in a box 288 × 298 ----
    const X0 = 14, BW = 288, BH = 298, FLOOR = 272;
    const TB = [150, 116], TL = 150, IK = 1.35;   // where the trunk starts, how long it is, and the ticklers' size
    const ITEMS = ['feather', 'pepper', 'flower', 'sun', 'duster'];
    const CONF = ['#ff4d6d', '#ffbe0b', '#3a86ff', '#8338ec', '#06d6a0', '#fb5607', '#ff8fab', '#4cc9f0'];
    const HAPPY = { lift: .16, curl: 235 };
    const WAIT_X = 265;

    let G = { w: 0, h: 0, k: 1, ox: 0, oy: 0, floor: 0 }, E = {}, naming = false;
    const seed = 7;   // the same confetti on the floor every time
    let turn = 0;     // goes up at each step and redraw: what still plays stops
    let cur = { L: 0, expr: null, item: null, ip: null, tip: null }, mode = 'idle', sayOn = false;
    const tweens = new Set();
    const px = (x, y) => [G.ox + (x - X0) * G.k, G.oy + y * G.k];

    // ---- The trunk: a walk down from the face. Lift 0 hangs it to the rug with the tip curled up.
    //      Lift 1 swings it out and up beside the head, ready to sneeze. ----
    function trunkGeo(o) {
      const N = 44, ds = TL / N, A = 170 * Math.PI / 180, lift = o.lift;
      const curl = (o.curl != null ? o.curl : (1 - clamp(lift, 0, 1)) * 110) * Math.PI / 180, wig = o.wig || 0;
      let x = TB[0], y = TB[1];
      const P = [];
      for (let i = 0; i <= N; i++) {
        const u = i / N;
        const th = Math.PI / 2 - lift * A * sm(u, .1, .72) - curl * sm(u, .72, 1) + wig * Math.sin(u * 9) * u;
        P.push({ x, y, th, w: 32 - 11 * u });
        x += Math.cos(th) * ds; y += Math.sin(th) * ds;
      }
      return P;
    }
    const tipAt = lift => { const P = trunkGeo({ lift }); return P[P.length - 1]; };
    function drawTrunk(o) {
      const P = trunkGeo(o), Lp = [], Rp = [];
      P.forEach(p => { const nx = -Math.sin(p.th), ny = Math.cos(p.th), hw = p.w / 2; Lp.push([p.x + nx * hw, p.y + ny * hw]); Rp.push([p.x - nx * hw, p.y - ny * hw]); });
      const f = a => a.map(q => n1(q[0]) + ',' + n1(q[1])).join(' ');
      E.tFill.setAttribute('d', `M${f(Lp)} L${f(Rp.slice().reverse())}Z`);
      E.tEdgeL.setAttribute('d', 'M' + f(Lp.slice(5)));
      E.tEdgeR.setAttribute('d', 'M' + f(Rp.slice(5)));
      let rings = '';
      for (let i = 9; i <= 37; i += 4) {
        const p = P[i], nx = -Math.sin(p.th), ny = Math.cos(p.th), dx = Math.cos(p.th), dy = Math.sin(p.th), r = p.w * .3;
        rings += `M${n1(p.x + nx * r)},${n1(p.y + ny * r)} Q${n1(p.x - dx * 2.5)},${n1(p.y - dy * 2.5)} ${n1(p.x - nx * r)},${n1(p.y - ny * r)} `;
      }
      E.tRings.setAttribute('d', rings);
      const tp = P[P.length - 1], dx = Math.cos(tp.th), dy = Math.sin(tp.th);
      E.tTip.setAttribute('transform', `translate(${n1(tp.x + dx * 1.5)} ${n1(tp.y + dy * 1.5)}) rotate(${n1(tp.th * 180 / Math.PI + 90)})`);
      cur.L = o.lift; cur.tip = tp;
    }

    // ---- Faces ----
    const brow = d => `<path d="${d}" stroke="var(--line)" stroke-width="4.2" fill="none" stroke-linecap="round"/>`;
    const eyeOpen = (x, c) => `<g class="blink${c || ''}"><ellipse cx="${x}" cy="110" rx="7.5" ry="9.5" fill="var(--eye)"/><circle cx="${x + 2.6}" cy="106" r="2.7" fill="#fff"/><circle cx="${x - 2.2}" cy="114" r="1.3" fill="#fff"/></g>`;
    const eyeHalf = (x, c) => `<g class="blink${c || ''}"><path d="M${x - 8},108 Q${x},104 ${x + 8},108 Q${x + 7.5},120 ${x},120.5 Q${x - 7.5},120 ${x - 8},108Z" fill="var(--eye)"/><circle cx="${x + 2.4}" cy="112" r="2.2" fill="#fff"/></g>` +
      `<path d="M${x - 10},107 Q${x},101 ${x + 10},107" stroke="var(--line)" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    const eyeSlit = x => `<path d="M${x - 9},111 Q${x},104 ${x + 9},111 Q${x},115.5 ${x - 9},111Z" fill="var(--eye)"/>`;
    const drop = (x, y, k = 1) => `<path d="M${x},${y} q${-6 * k},${9 * k} 0,${12 * k} q${6 * k},${-3 * k} 0,${-12 * k}Z" fill="#9ad8ff" stroke="#4aa8d8" stroke-width="1.4"/>`;
    const EX = {
      calm: { cheek: .35, mouth: '<path d="M128,150 Q150,164 172,150" stroke="var(--line)" stroke-width="3.4" fill="none" stroke-linecap="round"/>',
        face: eyeOpen(126) + eyeOpen(174, ' b2') + brow('M113,92 Q125,86 137,90') + brow('M163,90 Q175,86 187,92') },
      itchy: { cheek: .48, mouth: '<path d="M128,153 q5.5,-4 11,0 t11,0 t11,0 t11,0" stroke="var(--line)" stroke-width="3.2" fill="none" stroke-linecap="round"/>',
        face: eyeHalf(126) + eyeHalf(174, ' b2') + brow('M113,91 Q124,90 136,84') + brow('M164,84 Q176,90 187,91') },
      strain: { cheek: .72, mouth: '<path d="M134,154 Q150,150 166,154" stroke="var(--line)" stroke-width="3.4" fill="none" stroke-linecap="round"/>',
        face: eyeSlit(126) + eyeSlit(174) + brow('M112,95 Q124,92 137,82') + brow('M163,82 Q176,92 188,95') + drop(90, 80) },
      about: { cheek: .9, mouth: '<ellipse cx="141" cy="157" rx="7" ry="9" fill="var(--mouth)"/>',
        face: '<path d="M118,103 L132,110 L118,117 M182,103 L168,110 L182,117" stroke="var(--eye)" stroke-width="4.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
          brow('M112,89 Q125,80 138,86') + brow('M162,86 Q175,80 188,89') + drop(88, 80) + drop(214, 84, .8) +
          '<path d="M76,100 l-10,-4 M74,113 l-11,0 M224,100 l10,-4 M226,113 l11,0" stroke="var(--line)" stroke-width="2.6" stroke-linecap="round" opacity=".55"/>' },
      shock: { cheek: .55, mouth: '<ellipse cx="150" cy="158" rx="5.5" ry="6.5" fill="var(--mouth)"/>',
        face: '<circle cx="126" cy="109" r="11" fill="#fff" stroke="var(--line)" stroke-width="2.6"/><circle cx="174" cy="109" r="11" fill="#fff" stroke="var(--line)" stroke-width="2.6"/>' +
          '<circle cx="127" cy="110" r="4.6" fill="var(--eye)"/><circle cx="173" cy="110" r="4.6" fill="var(--eye)"/>' + brow('M111,86 Q125,76 139,84') + brow('M161,84 Q175,76 189,86') },
      happy: { cheek: .8, mouth: '<path d="M125,146 Q150,172 175,146 Q150,157 125,146Z" fill="var(--mouth)"/><path d="M140,158 Q150,152 160,158 Q150,166 140,158Z" fill="#ff8aa0"/>',
        face: '<path d="M117,113 Q126,101 135,113 M165,113 Q174,101 183,113" stroke="var(--eye)" stroke-width="4.6" fill="none" stroke-linecap="round"/>' +
          brow('M114,90 Q125,85 136,88') + brow('M164,88 Q175,85 186,90') }
    };
    function setExpr(name) {
      if (cur.expr === name) return;
      cur.expr = name;
      E.face.innerHTML = EX[name].face; E.mouth.innerHTML = EX[name].mouth;
      E.cheeks.setAttribute('opacity', EX[name].cheek);
    }
    function setEars(p) {
      const tf = `rotate(${n1(8 * p)}) scale(${(1 + .14 * p).toFixed(3)} ${(1 + .04 * p).toFixed(3)})`;
      E.earL.setAttribute('transform', tf); E.earR.setAttribute('transform', tf);
    }
    function setBody(p) { E.torso.setAttribute('transform', `translate(150 ${FLOOR}) scale(${(1 + .035 * p).toFixed(3)} ${(1 + .025 * p).toFixed(3)}) translate(-150 ${-FLOOR})`); }

    // ---- The ticklers. Each is drawn around (0, 0), pointing left at the trunk ----
    const FEATHER = { f: '#ffffff', e: '#e58aa9', q: '#c96f8e', tip: '#ffc2d4' };
    const GOLD = { f: '#ffd54a', e: '#c98c00', q: '#a87400', tip: '#fff1a8' };
    function feather(c) {
      return `<path d="M-27,-2 C-19,-15 4,-18 21,-3 C6,10 -15,10 -27,-2Z" fill="${c.f}" stroke="${c.e}" stroke-width="1.8" stroke-linejoin="round"/>` +
        `<path d="M-27,-2 C-23,-8 -17,-10 -12,-9 C-14,-3 -14,2 -12,5 C-18,6 -24,3 -27,-2Z" fill="${c.tip}"/>` +
        `<path d="M-8,-11 L-4,-2 M2,-12 L5,-2 M11,-9 L12,-2 M-6,6 L-3,-1 M4,6 L6,-1" stroke="${c.e}" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>` +
        `<path d="M25,4 Q2,0.6 -24,-2" stroke="${c.q}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    }
    const star = (x, y, r, cls) => `<path class="${cls || ''}" d="M${x},${y - r} Q${x + r * .18},${y - r * .18} ${x + r},${y} Q${x + r * .18},${y + r * .18} ${x},${y + r} Q${x - r * .18},${y + r * .18} ${x - r},${y} Q${x - r * .18},${y - r * .18} ${x},${y - r}Z" fill="#ffe27a" stroke="#d9a400" stroke-width=".8"/>`;
    const ring = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, i / n * Math.PI * 2)).join('');
    const ITEM_ART = {
      feather: () => feather(FEATHER),
      gold: () => feather(GOLD) + star(-18, -16, 5.5, 'twinkle') + star(12, -15, 4, 'twinkle d2'),
      pepper: () => `<g transform="rotate(-28)"><rect x="-5" y="-13" width="32" height="26" rx="9" fill="#f7f4ee" stroke="#7d8591" stroke-width="2"/>
        <g fill="#3a3530"><circle cx="7" cy="5" r="1.6"/><circle cx="13" cy="8" r="1.4"/><circle cx="19" cy="3" r="1.7"/><circle cx="11" cy="-1" r="1.3"/><circle cx="21" cy="8" r="1.3"/><circle cx="16" cy="-5" r="1.2"/><circle cx="5" cy="9" r="1.2"/></g>
        <rect x="1" y="-9" width="5" height="18" rx="2.5" fill="#fff" opacity=".75"/>
        <rect x="-18" y="-12" width="15" height="24" rx="5" fill="#c9d1db" stroke="#6f7987" stroke-width="2"/>
        <g fill="#4a4f58"><circle cx="-14" cy="-6" r="1.5"/><circle cx="-14" cy="0" r="1.5"/><circle cx="-14" cy="6" r="1.5"/><circle cx="-9" cy="-3" r="1.4"/><circle cx="-9" cy="3" r="1.4"/></g></g>`,
      flower: () => `<path d="M-2,4 Q10,12 24,24" stroke="#3f9d46" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M11,13 q9,-8 15,-4 q-6,8 -15,4Z" fill="#5cbf60"/>` +
        ring(10, (i, a) => `<ellipse cx="${n1(-6 + Math.cos(a) * 9)}" cy="${n1(-2 + Math.sin(a) * 9)}" rx="7.6" ry="3.7" fill="#fff" stroke="#d9d2c3" stroke-width="1.2" transform="rotate(${n1(a * 180 / Math.PI)} ${n1(-6 + Math.cos(a) * 9)} ${n1(-2 + Math.sin(a) * 9)})"/>`) +
        `<circle cx="-6" cy="-2" r="6.5" fill="#ffc531" stroke="#e09c00" stroke-width="1.5"/><g fill="#e09c00"><circle cx="-8" cy="-4" r="1"/><circle cx="-4" cy="-1" r="1"/><circle cx="-7" cy="1" r="1"/></g>`,
      sun: () => ring(10, (i, a) => { const p = (r, d) => `${n1(Math.cos(a + d) * r)},${n1(Math.sin(a + d) * r)}`; return `<polygon points="${p(15, -.2)} ${p(25, 0)} ${p(15, .2)}" fill="#ffb703"/>`; }) +
        `<circle r="14.5" fill="#ffd43b" stroke="#f08c00" stroke-width="1.8"/>
        <path d="M-12,-5 h9 v3.5 a4.5,4.5 0 0 1 -9,0Z M3,-5 h9 v3.5 a4.5,4.5 0 0 1 -9,0Z" fill="#222"/><path d="M-3,-4 h6 M-12,-4.5 l-3,-1.5 M12,-4.5 l3,-1.5" stroke="#222" stroke-width="1.5"/>
        <path d="M-6,6 Q0,11 6,6" stroke="#b35c00" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
      duster: () => `<path d="M2,3 L25,23" stroke="#a86b3c" stroke-width="5" stroke-linecap="round"/><circle cx="26" cy="24" r="3.2" fill="#7a4823"/>` +
        ['#ff7aa2', '#ffd166', '#6ec5ff', '#a78bfa', '#7ee081', '#ff9f68', '#6ec5ff'].map((c, i) => { const a = (130 + i * 17) * Math.PI / 180, x = -4 + Math.cos(a) * 10, y = -3 + Math.sin(a) * 10; return `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="13" ry="4.8" fill="${c}" stroke="rgba(0,0,0,.18)" stroke-width="1" transform="rotate(${n1(a * 180 / Math.PI)} ${n1(x)} ${n1(y)})"/>`; }).join('') +
        `<circle cx="1" cy="0" r="4.6" fill="#d38b4e" stroke="#8a5428" stroke-width="1.2"/>`
    };
    // Where each tickler sits to tickle the tip, and where its pepper, pollen, or dust comes out.
    const OFF = { feather: [42, -1], gold: [42, -1], pepper: [30, -21], flower: [36, -3], sun: [52, -8], duster: [44, -4] };
    const EMIT = { feather: [-34, -3], gold: [-34, -3], pepper: [-22, 12], flower: [-8, -3], sun: [-24, 0], duster: [-26, -6] };
    const PUFF = { feather: ['#ffd1df', 5, 2], gold: ['#ffe27a', 9, 2.4], pepper: ['#2f2a25', 11, 1.7], flower: ['#ffcf3a', 11, 2.4], sun: ['#ffd43b', 9, 2.6], duster: ['#bdb6aa', 8, 5] };
    const WIG = {
      feather: [0, 16, -14, 16, -12, 10, 0].map(d => ({ transform: `rotate(${d}deg) translate(${d * .15}px, 0px)` })),
      pepper: [0, -6, 6, -6, 6, -4, 0].map((d, i) => ({ transform: `translate(${i % 2 ? -2 : 0}px, ${d}px) rotate(${-d}deg)` })),
      flower: [1, 1.18, .95, 1.15, .97, 1.1, 1].map((k, i) => ({ transform: `scale(${k}) rotate(${(i % 2 ? 12 : -8) * (i < 6 ? 1 : 0)}deg)` })),
      sun: [1, 1.28, 1.05, 1.28, 1.05, 1.18, 1].map((k, i) => ({ transform: `scale(${k}) rotate(${i * 12}deg)` })),
      duster: [0, 24, -20, 24, -18, 12, 0].map(d => ({ transform: `rotate(${d}deg)` }))
    };
    WIG.gold = WIG.feather;
    const itemFor = k => k >= S.goal ? 'gold' : ITEMS[(k - 1 + ITEMS.length * 100) % ITEMS.length];
    function placeItem(kind, pos) {
      if (!kind) { E.itemPos.style.display = 'none'; cur.item = null; cur.ip = null; return; }
      if (cur.item !== kind || !E.itemArt.firstChild) E.itemArt.innerHTML = ITEM_ART[kind]();
      cur.item = kind;
      E.itemPos.style.display = '';
      moveItem(pos.x, pos.y);
    }
    function moveItem(x, y) { cur.ip = { x, y }; E.itemPos.setAttribute('transform', `translate(${n1(x)} ${n1(y)})`); }
    // Pepper falls, pollen and dust puff, the sun's rays sparkle. Drawn in the scene, gone in a moment.
    function puffAt(kind, pos) {
      if (S.rm) return;
      const [c, n, sz] = PUFF[kind], ex = pos.x + EMIT[kind][0], ey = pos.y + EMIT[kind][1], r = C.rng(Math.floor(Math.random() * 1e6) + 1);
      for (let i = 0; i < n; i++) {
        const el = svgEl('circle', { cx: n1(ex), cy: n1(ey), r: n1(sz * (.6 + r() * .7)), fill: c, opacity: kind === 'duster' ? .7 : 1 });
        E.fxs.appendChild(el);
        let dx, dy;
        if (kind === 'pepper') { dx = -6 - r() * 12; dy = 10 + r() * 22; }
        else if (kind === 'sun') { const a = Math.PI + (r() - .5) * 1.4; dx = Math.cos(a) * (16 + r() * 18); dy = Math.sin(a) * (16 + r() * 18); }
        else { const a = Math.PI + (r() - .5) * 2.2; dx = Math.cos(a) * (8 + r() * 18); dy = Math.sin(a) * (8 + r() * 16) - 4; }
        el.animate([{ transform: 'translate(0px, 0px) scale(.6)', opacity: 1 }, { transform: `translate(${n1(dx)}px, ${n1(dy)}px) scale(${kind === 'duster' ? 2.2 : 1})`, opacity: 0 }],
          { duration: 600 + r() * 450, delay: r() * 160, easing: 'ease-out', fill: 'backwards' }).onfinish = () => el.remove();
      }
    }

    // ---- Confetti: a canvas over the whole window, for the big sneeze ----
    const FX = {
      parts: [], raf: 0, last: 0, ctx: null, d: 1,
      size() { this.stop(); const d = Math.min(2, C.dpr() || 1); cv.width = Math.max(1, Math.round(G.w * d)); cv.height = Math.max(1, Math.round(G.h * d)); this.d = d; this.ctx = cv.getContext('2d'); },
      stop() { cancelAnimationFrame(this.raf); this.raf = 0; this.parts = []; if (this.ctx) { this.ctx.setTransform(1, 0, 0, 1, 0, 0); this.ctx.clearRect(0, 0, cv.width, cv.height); } },
      burst(x, y, n, power, rnd) {
        const base = Math.max(G.w, G.h) * 1.05, sz = clamp(Math.min(G.w, G.h) * .026, 4, 26);
        for (let i = 0; i < n; i++) {
          const a = rnd() * Math.PI * 2, sp = base * power * (.22 + Math.pow(rnd(), .7) * .85);
          this.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .75 - sp * .38, s: sz * (.55 + rnd() * .8), c: CONF[i % CONF.length],
            sh: rnd() < .55 ? 0 : rnd() < .5 ? 1 : 2, a: rnd() * 6.28, va: (rnd() - .5) * 14, f: rnd() * 6.28, vf: 6 + rnd() * 10, age: 0, al: 1,
            land: G.floor + rnd() * Math.max(6, G.h - G.floor) * .6, landed: false });
        }
        if (!this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(now => this.tick(now)); }
      },
      tick(now) {
        const dt = Math.min(.05, (now - this.last) / 1000), ctx = this.ctx, grav = G.h * 1.6, term = G.h * .3;
        this.last = now;
        ctx.setTransform(this.d, 0, 0, this.d, 0, 0); ctx.clearRect(0, 0, G.w, G.h);
        this.parts = this.parts.filter(p => p.al > .02 && p.y < G.h + 60 && p.x > -80 && p.x < G.w + 80);
        for (const p of this.parts) {
          p.age += dt;
          if (!p.landed) {
            p.vx *= Math.exp(-2.4 * dt); p.vy = p.vy * Math.exp(-1.1 * dt) + grav * dt;
            if (p.vy > term) p.vy = term + (p.vy - term) * Math.exp(-6 * dt);
            p.x += (p.vx + Math.sin(p.age * 3 + p.f) * G.h * .05) * dt; p.y += p.vy * dt;
            p.a += p.va * dt; p.f += p.vf * dt;
            if (p.vy > 0 && p.y >= p.land) { p.landed = true; p.y = p.land; }
          }
          if (p.landed) p.al -= dt * 1.5;
          if (p.age > 3.1) p.al -= dt * 2.5;
          const s = p.s * Math.min(1, .35 + p.age * 3);
          ctx.save(); ctx.globalAlpha = clamp(p.al, 0, 1); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c;
          if (p.sh === 1) { ctx.beginPath(); ctx.arc(0, 0, s * .36, 0, 6.2832); ctx.fill(); }
          else { ctx.scale(1, p.landed ? .45 : Math.cos(p.f)); if (p.sh === 0) ctx.fillRect(-s / 2, -s * .3, s, s * .6); else ctx.fillRect(-s * .8, -s * .13, s * 1.6, s * .26); }
          ctx.restore();
        }
        if (this.parts.length) this.raf = requestAnimationFrame(t2 => this.tick(t2));
        else { this.raf = 0; ctx.clearRect(0, 0, G.w, G.h); }
      }
    };

    // Confetti left behind after the sneeze: on the floor, the rug, and the elephant.
    const piece = (x, y, s, c, rot, round) => round ? `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(s * .34)}" fill="${c}"/>`
      : `<rect x="${n1(x - s / 2)}" y="${n1(y - s * .22)}" width="${n1(s)}" height="${n1(s * .44)}" rx="${n1(s * .08)}" fill="${c}" transform="rotate(${rot | 0} ${n1(x)} ${n1(y)})"/>`;
    function settledFloorSvg() {
      const r = C.rng(seed * 31 + 5), k = G.k, s0 = clamp(k * 7, 3.5, 22), out = [];
      const n = Math.round(clamp(G.w / 14, 14, 110));
      for (let i = 0; i < n; i++) {
        const x = r() * G.w, y = G.floor + (r() - .25) * Math.max(4, k * 12);
        if (G.side ? (x > G.col.x - 4 && y < G.col.y + G.col.h) : y > G.rowY - 2) continue;
        if (y > G.h - G.btn - G.gap * 2 && (x < G.btn + G.gap * 2.5 || x > G.w - G.btn * 2.6 - G.gap * 2)) continue;
        out.push(piece(x, y, s0 * (.6 + r() * .7), CONF[i % CONF.length], (r() - .5) * 70, r() < .25));
      }
      for (let i = 0; i < 18; i++) {
        const a = r() * 6.2832, rr = Math.sqrt(r()), [x, y] = px(150 + Math.cos(a) * 116 * rr, 284 + Math.sin(a) * 12 * rr);
        out.push(piece(x, y, s0 * (.6 + r() * .6), CONF[(i * 3) % CONF.length], (r() - .5) * 80, r() < .25));
      }
      return out.join('');
    }
    function settledEleSvg() {
      const r = C.rng(seed * 17 + 3), out = [];
      for (let i = 0; i < 10; i++) {
        const x = 102 + i * 10.8 + (r() - .5) * 4;
        if (Math.abs(x - 166) < 7) continue;
        const y = 116 - 56 * Math.sqrt(Math.max(0, 1 - ((x - 150) / 64) ** 2)) + 2.5;
        out.push(piece(x, y, 7 + r() * 3, CONF[(i * 3) % CONF.length], (x - 150) * .6 + (r() - .5) * 40, false));
      }
      [[56, 66], [72, 58], [228, 58], [244, 66], [98, 236], [204, 238], [150, 182], [118, 196]].forEach(([x, y], i) => out.push(piece(x, y, 7 + r() * 3, CONF[(i * 5 + 1) % CONF.length], (r() - .5) * 120, i % 3 === 2)));
      return out.join('');
    }

    // ---- Building the picture ----
    const EAR = 'M3,-46 C-22,-60 -60,-54 -62,-16 C-64,20 -46,50 -16,56 C-4,58 2,46 3,30 Z';
    const EAR_IN = 'M-6,-34 C-22,-44 -48,-40 -50,-14 C-52,14 -40,36 -18,42 C-11,43 -7,34 -7,22 Z';
    const ear = side => `<g transform="translate(${side < 0 ? 100 : 200} 110)${side < 0 ? '' : ' scale(-1 1)'}"><g class="earFlap" id="earFlap${side < 0 ? 'L' : 'R'}"><g id="ear${side < 0 ? 'L' : 'R'}">` +
      `<path d="${EAR}" fill="var(--skin)" stroke="var(--line)" stroke-width="3" stroke-linejoin="round"/><path d="${EAR_IN}" fill="var(--ear)"/>` +
      `<path d="M-38,-28 C-46,-12 -44,10 -34,26" stroke="var(--ear-2)" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".7"/></g></g></g>`;
    const toes = (cx, cy) => [-9, 0, 9].map(dx => `<ellipse cx="${cx + dx}" cy="${cy - 10 + Math.abs(dx) * .4}" rx="4.4" ry="3.3" fill="var(--nail)"/>`).join('');
    const leg = x => `<ellipse cx="${x}" cy="250" rx="27" ry="24" fill="var(--skin)" stroke="var(--line)" stroke-width="3"/><ellipse cx="${x + (x < 150 ? -2 : 2)}" cy="259" rx="18.5" ry="14.5" fill="var(--sole)" stroke="var(--line)" stroke-width="2.4"/>` + toes(x + (x < 150 ? -2 : 2), 259);
    const ELE = () => ear(-1) + ear(1) +
      `<g id="torso"><ellipse cx="150" cy="212" rx="64" ry="60" fill="var(--skin)" stroke="var(--line)" stroke-width="3"/><ellipse cx="150" cy="224" rx="40" ry="40" fill="var(--skin-3)"/></g>` +
      leg(108) + leg(192) +
      `<ellipse cx="150" cy="116" rx="64" ry="56" fill="var(--skin)" stroke="var(--line)" stroke-width="3"/>` +
      `<ellipse cx="126" cy="80" rx="20" ry="9" fill="#fff" opacity=".22" transform="rotate(-18 126 80)"/>` +
      `<path d="M143,62 q-5,-9 0,-15 M150,60 q-1,-11 5,-15 M157,62 q3,-9 10,-11" stroke="var(--tuft)" stroke-width="2.6" fill="none" stroke-linecap="round"/>` +
      `<g id="cheeks"><ellipse cx="106" cy="134" rx="12" ry="7.5" fill="var(--cheek)"/><ellipse cx="194" cy="134" rx="12" ry="7.5" fill="var(--cheek)"/></g>` +
      `<g id="mouth"></g>` +
      `<g id="trunk"><path id="tFill" fill="var(--skin)"/><path id="tRings" fill="none" stroke="var(--skin-2)" stroke-width="2.6" stroke-linecap="round"/>` +
      `<path id="tEdgeL" fill="none" stroke="var(--line)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path id="tEdgeR" fill="none" stroke="var(--line)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<g id="tTip"><ellipse cy="-1" rx="11.5" ry="6.2" fill="var(--skin-2)" stroke="var(--line)" stroke-width="2.6"/><ellipse cx="-4.6" cy="-1" rx="2.6" ry="2.1" fill="var(--nose)"/><ellipse cx="4.6" cy="-1" rx="2.6" ry="2.1" fill="var(--nose)"/></g></g>` +
      `<g id="face"></g>` +
      `<g id="settledEle" style="display:none">${settledEleSvg()}</g>` +
      `<g id="plume" style="display:none"><g transform="translate(166 62)"><g id="plumeDrop"><g class="sway"><g transform="rotate(98) scale(1.3) translate(-25 -4)">${feather(GOLD)}</g></g></g></g></g>`;
    const RUG = `<ellipse cx="150" cy="284" rx="126" ry="15" fill="var(--rug-3)"/><ellipse cx="150" cy="282" rx="126" ry="15" fill="var(--rug-1)"/>` +
      `<ellipse cx="150" cy="282" rx="104" ry="11" fill="none" stroke="var(--rug-2)" stroke-width="3.2" stroke-dasharray="9 7"/>` +
      `<ellipse cx="150" cy="279" rx="84" ry="8" fill="#000" opacity=".13"/>`;

    function build() {
      const { w, h: hh, k, ox, oy } = G;
      const ST = `translate(${n1(ox)} ${n1(oy)}) scale(${k.toFixed(4)}) translate(${-X0} 0)`;
      art.setAttribute('viewBox', `0 0 ${w} ${hh}`);
      art.innerHTML = `<defs><linearGradient id="floorG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--floor)"/><stop offset="1" style="stop-color:var(--floor-2)"/></linearGradient></defs>
        <rect x="0" y="${n1(G.floor)}" width="${w}" height="${n1(Math.max(0, hh - G.floor) + 2)}" fill="url(#floorG)"/>
        <rect x="0" y="${n1(G.floor - Math.max(1, k))}" width="${w}" height="${n1(Math.max(2, k * 2))}" fill="var(--floor-line)"/>
        <g transform="${ST}">${RUG}</g>
        <g id="settledFloor" style="display:none">${settledFloorSvg()}</g>
        <g transform="${ST}">
          <g transform="translate(150 ${FLOOR})"><g id="eleAnim"><g id="eleShiver"><g transform="translate(-150 ${-FLOOR})"><g id="eleBody">${ELE()}</g></g></g></g></g>
          <g id="itemPos"><g id="itemAnim"><g id="itemBob"><g id="itemArt" transform="scale(${IK})"></g></g></g></g>
          <g id="fxs"></g>
        </g>
        <g id="bubble" style="display:none"><rect id="bubRect" fill="var(--say-bg)" stroke="var(--say-line)"/><path id="bubTailFill" fill="var(--say-bg)"/><path id="bubTail" fill="none" stroke="var(--say-line)" stroke-linejoin="round" stroke-linecap="round"/></g>`;
      E = {};
      ['eleAnim', 'eleShiver', 'eleBody', 'earL', 'earR', 'earFlapL', 'earFlapR', 'torso', 'cheeks', 'mouth', 'face', 'tFill', 'tRings', 'tEdgeL', 'tEdgeR', 'tTip',
        'settledEle', 'settledFloor', 'plume', 'plumeDrop', 'itemPos', 'itemAnim', 'itemBob', 'itemArt', 'fxs', 'bubble', 'bubRect', 'bubTailFill', 'bubTail'].forEach(id => E[id] = art.querySelector('#' + id));
      cur.item = null; cur.expr = null;
    }

    // ---- Drawing a count ----
    const prog = c => S.goal <= 1 ? 1 : clamp(c / (S.goal - 1), 0, 1);
    const liftAt = c => prog(c);
    const curlAt = lift => (1 - clamp(lift, 0, 1)) * 110;
    const oneLeft = c => c === S.goal - 1 && c > 0;
    function exprFor(c) {
      if (c >= S.goal) return 'happy';
      if (oneLeft(c)) return 'about';
      const p = prog(c);
      return p >= .6 ? 'strain' : p >= .25 ? 'itchy' : 'calm';
    }
    // The next tickler waits to the right of the trunk tip, a little above it when the trunk swings out.
    function waitPos(c) { const tp = tipAt(liftAt(c)); return { x: WAIT_X, y: clamp(tp.y - 4 - Math.max(0, tp.x - 212) * 1.3, 84, 242) }; }

    function tw(dur, fn, e) { const p = C.tween(dur, fn, e); tweens.add(p); p.then(() => tweens.delete(p)); return p; }
    function reset() {
      turn++; naming = false;
      tweens.forEach(p => p.cancel()); tweens.clear();
      const mine = a => !(window.CSSAnimation && a instanceof CSSAnimation) && !(window.CSSTransition && a instanceof CSSTransition);
      art.getAnimations({ subtree: true }).filter(mine).forEach(a => a.cancel());
      [big, say, wordsEl, countEl].forEach(el => el.getAnimations().filter(mine).forEach(a => a.cancel()));
      if (E.fxs) E.fxs.innerHTML = '';
      FX.stop();
      big.hidden = true;
    }
    function drawAt(c) {
      const atGoal = c >= S.goal;
      drawTrunk(atGoal ? HAPPY : { lift: liftAt(c) });
      setExpr(exprFor(c));
      setEars(atGoal ? .2 : prog(c));
      setBody(atGoal ? 0 : prog(c));
      ['plume', 'settledEle', 'settledFloor'].forEach(id => { E[id].style.display = atGoal ? '' : 'none'; E[id].style.opacity = ''; });
      if (atGoal) placeItem(null); else placeItem(itemFor(c + 1), waitPos(c));
      E.eleShiver.classList.toggle('shiver', oneLeft(c));
      E.itemBob.classList.toggle('bob', !atGoal);
    }
    function drawStatic() {
      reset();
      mode = S.count >= S.goal ? 'done' : 'idle';
      drawAt(S.count);
      drawRow();
      drawSay(oneLeft(S.count));
      if (mode === 'done') C.showAgain(0);   // (a redraw can cut the ending short)
    }

    // The count, or the words at the goal.
    function drawRow(pop) {
      const atGoal = S.count >= S.goal && mode === 'done';
      let R, fc, fw;
      if (G.side) {
        R = atGoal ? G.col : { x: G.col.x, y: G.col.y + G.col.h * .36, w: G.col.w, h: G.col.h * .64 };
        fc = Math.min(R.h * .62, R.w * .3, 190); fw = Math.min(R.h * .34, 180);
      } else {
        const left = G.btn + G.gap + 6, right = atGoal ? Math.max(G.btn, C.againWidth()) + G.gap + 6 : left;
        R = { x: left, y: G.rowY, w: G.w - left - right, h: G.rowH };
        fc = Math.min(R.h * .8, 150); fw = Math.min(R.h * .8, 150);
      }
      Object.assign(row.style, { left: n1(R.x) + 'px', top: n1(R.y) + 'px', width: n1(Math.max(10, R.w)) + 'px', height: n1(R.h) + 'px' });
      countEl.hidden = atGoal; wordsEl.hidden = !atGoal;
      if (!atGoal) { countEl.textContent = t('of', { n: S.count, goal: S.goal }); C.fit(countEl, fc, 9); }
      else {
        wordsEl.textContent = naming ? t('bigSneeze.bless') : C.reward();
        const small = C.fit(wordsEl, fw, 9) < 11 && !naming;
        C.banner(small);
        if (small) wordsEl.textContent = '';   // (too long for its place: the shell's banner has it)
        if (pop && !S.rm) wordsEl.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: 'ease-out' });
      }
    }

    // "Ah… ah…" one step before the goal, in a bubble that points at the elephant.
    const mctx = document.createElement('canvas').getContext('2d');
    function textW(str, weight, italic) { mctx.font = `${italic ? 'italic ' : ''}${weight} 100px ${getComputedStyle(document.body).fontFamily}`; return mctx.measureText(str).width / 100; }
    function drawSay(on) {
      sayOn = on;
      if (!on) { say.hidden = true; E.bubble.style.display = 'none'; return; }
      const str = t('bigSneeze.ah'), per = textW(str, 800, true);
      let R;
      if (G.side) R = { x: G.col.x, y: G.col.y, w: G.col.w, h: G.col.h * .34 };
      else {
        // Beside the head, or above it when a tall window leaves room up there.
        const [hx, hy] = px(114, 42), x0 = Math.max(G.gap, G.ox - (G.ox - G.gap) * .8), [, ay] = px(150, 40);
        const side = { x: x0, y: G.pad, w: hx - x0, h: hy - G.pad, at: 'left' }, top = { x: G.gap, y: G.pad, w: G.w - G.gap * 2, h: ay - G.pad, at: 'above' };
        const fOf = r => Math.min(r.h / 1.8, (r.w - 8) / (per + 1.4), 110);
        R = fOf(top) > fOf(side) * 1.15 ? top : side;
      }
      const f = Math.min(R.h / 1.8, (R.w - 8) / (per + 1.4), 110);
      if (!(f >= 10)) { say.hidden = true; E.bubble.style.display = 'none'; return; }
      const bw = f * (per + 1.4), bh = f * 1.8;
      let bx = G.side ? R.x + (R.w - bw) / 2 : R.x + R.w - bw, by = G.side ? R.y + (R.h - bh) / 2 : R.y + R.h - bh;
      if (R.at === 'above') bx = clamp(px(150, 0)[0] - bw * .62, R.x, R.x + R.w - bw);
      Object.assign(say.style, { left: n1(bx) + 'px', top: n1(by) + 'px', width: n1(bw) + 'px', height: n1(bh) + 'px' });
      say.textContent = str; say.hidden = false;
      C.fit(say, f, 9);
      const sw = Math.max(2, f * .09);
      E.bubRect.setAttribute('x', n1(bx)); E.bubRect.setAttribute('y', n1(by)); E.bubRect.setAttribute('width', n1(bw)); E.bubRect.setAttribute('height', n1(bh));
      E.bubRect.setAttribute('rx', n1(bh / 2)); E.bubRect.setAttribute('stroke-width', n1(sw)); E.bubTail.setAttribute('stroke-width', n1(sw));
      let b1, b2, tipP;
      if (G.side) {
        const [tx, ty] = px(214, 72);
        b1 = [bx + sw, by + bh * .42]; b2 = [bx + sw, by + bh * .74];
        tipP = [Math.max(tx, bx - bh * 1.1), lerp(by + bh * .7, ty, .5)];
      } else if (R.at === 'above') {
        const [tx, ty] = px(140, 56), cx = clamp(tx, bx + bh * .6, bx + bw - bh * .6);
        b1 = [cx - bh * .3, by + bh - sw]; b2 = [cx + bh * .05, by + bh - sw];
        const dx = tx - b2[0], dy = ty - b2[1], d = Math.hypot(dx, dy) || 1, L = Math.min(d, bh * .7);
        tipP = [b2[0] + dx / d * L, b2[1] + dy / d * L];
      } else {
        const [tx, ty] = px(120, 64);
        b1 = [bx + bw * .7, by + bh - sw]; b2 = [bx + bw * .86, by + bh - sw];
        const dx = tx - b2[0], dy = ty - b2[1], d = Math.hypot(dx, dy) || 1, L = Math.min(d, bh * .85);
        tipP = [b2[0] + dx / d * L, b2[1] + dy / d * L];
      }
      const pt = q => n1(q[0]) + ',' + n1(q[1]);
      E.bubTailFill.setAttribute('d', `M${pt(b1)} L${pt(tipP)} L${pt(b2)}Z`);
      E.bubTail.setAttribute('d', `M${pt(b1)} L${pt(tipP)} L${pt(b2)}`);
      E.bubble.style.display = '';
    }

    // "Ah-choo!" in giant letters, at the moment of the sneeze.
    function showBig() {
      const str = t('bigSneeze.choo'), per = textW(str, 900, false);
      let cx, cy, f;
      const place = (x0, x1, kw) => {
        if (G.side) { f = Math.min(G.col.h * .27, ((x1 - x0) * kw) / per, 230); cy = G.col.y + G.col.h * .18; }
        else { f = Math.min(G.h * .2, ((x1 - x0) * kw) / per, 230); cy = Math.max(G.pad + f * .7, G.oy + 34 * G.k); }
        cx = (x0 + x1) / 2;
      };
      if (G.side) place(G.col.x, G.col.x + G.col.w, .94); else place(0, G.w, .9);
      f = Math.max(10, f);
      Object.assign(big.style, { left: n1(cx - f * per * .56) + 'px', top: n1(cy - f * .66) + 'px', width: n1(f * per * 1.12) + 'px', height: n1(f * 1.32) + 'px', fontSize: n1(f) + 'px' });
      big.textContent = str; big.hidden = false;
      big.animate([{ transform: 'scale(.3) rotate(-16deg)', opacity: 0 }, { transform: 'scale(1.14) rotate(-5deg)', opacity: 1, offset: .4 }, { transform: 'scale(1) rotate(-6deg)', opacity: 1 }],
        { duration: 520, easing: 'cubic-bezier(.2,.9,.3,1.2)', fill: 'forwards' });
    }

    // ---- Sounds: soft swishes, a hum that climbs, three breaths, and a trumpet of a sneeze ----
    const swish = () => { C.snd.noise({ freq: 3200, q: 1.2, dur: .12, vol: .035 }); C.snd.noise({ freq: 2400, q: 1.2, dur: .12, vol: .03, at: .14 }); };
    const hnSnd = p => C.snd.tone({ f: 260 + 220 * p, f2: 320 + 300 * p, type: 'triangle', dur: .16, vol: .06 });
    const ahSnd = i => C.snd.tone({ f: 330 + i * 70, f2: 420 + i * 95, type: 'sine', dur: .28, vol: .07, lp: 2400 });
    function chooSnd(pw) {
      C.snd.noise({ type: 'bandpass', freq: 2600, freq2: 700, q: .6, dur: .5, vol: .17 * Math.min(1.2, pw) });
      C.snd.tone({ f: 180, f2: 55, dur: .35, vol: .14 });
      C.snd.tone({ f: 620, f2: 420, type: 'sawtooth', dur: .45, vol: .05, lp: 1800, at: .03 });
      [1568, 2093, 2637, 3136].forEach((f, i) => C.snd.bell(f, { at: .25 + i * .08, vol: .03, dur: 1 }));
    }
    const squeak = () => { C.snd.tone({ f: 1500, f2: 900, type: 'triangle', dur: .09, vol: .05 }); C.snd.noise({ freq: 3000, q: 2, dur: .05, vol: .03 }); };
    const backSnd = () => C.snd.tone({ f: 520, dur: .09, vol: .05 });
    const plumeSnd = () => C.snd.bell(1318.5, { vol: .05, dur: 1.2 });

    // ---- One step: the tickler swoops in, tickles, and the trunk jerks up a notch ----
    async function stepUp(from, to) {
      reset(); mode = 'step';
      drawAt(from); drawRow(); drawSay(false);
      const g = turn;
      if (S.rm) { mode = 'idle'; drawAt(to); drawSay(oneLeft(to)); swish(); hnSnd(prog(to)); return; }
      C.busy(1250);
      const kind = itemFor(to), L0 = liftAt(from), L1 = liftAt(to), p0 = prog(from), p1 = prog(to);
      const tip0 = tipAt(L0), wp = cur.ip || waitPos(from), tp = { x: tip0.x + OFF[kind][0], y: tip0.y + OFF[kind][1] };
      E.itemBob.classList.remove('bob');
      await tw(220, e => moveItem(lerp(wp.x, tp.x, e), lerp(wp.y, tp.y, e)), C.ease.inOut);
      if (g !== turn) return;
      swish();
      E.itemAnim.animate(WIG[kind], { duration: 420, easing: 'ease-in-out' });
      puffAt(kind, tp);
      tw(420, (e, k) => drawTrunk({ lift: L0, wig: Math.sin(k * Math.PI * 5) * (1 - k) * .1 }), C.ease.lin);
      await sleep(330);
      if (g !== turn) return;
      setExpr('about'); hnSnd(p1);
      [E.earFlapL, E.earFlapR].forEach(el => el.animate([{ transform: 'none' }, { transform: 'rotate(12deg) scale(1.08, 1)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' }));
      E.itemAnim.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(36px, -10px) rotate(20deg)', opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' });
      await tw(380, e => { drawTrunk({ lift: lerp(L0, L1, e) }); setEars(lerp(p0, p1, clamp(e, 0, 1.1))); setBody(lerp(p0, p1, clamp(e, 0, 1))); }, C.ease.back);
      if (g !== turn) return;
      mode = 'idle';
      C.busy(360);
      E.itemAnim.getAnimations().forEach(a => a.cancel());
      drawAt(to);
      E.itemAnim.animate([{ transform: 'translate(40px, 0px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'ease-out' });
      drawSay(oneLeft(to));
      if (sayOn && !say.hidden) say.animate([{ transform: 'scale(.5)', opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'ease-out' });
    }
    function stepDown(from, to) {
      reset(); mode = 'idle';
      drawAt(to); drawRow(); drawSay(oneLeft(to));
      backSnd();
      if (S.rm) return;
      C.busy(320);
      const L0 = liftAt(from), L1 = liftAt(to);
      tw(300, e => drawTrunk({ lift: lerp(L0, L1, e) }), C.ease.out);
    }

    // ---- The goal: the gold feather, three big breaths, and AH-CHOO! ----
    async function sneeze(from) {
      reset(); mode = 'sneeze';
      drawAt(from); drawRow(); drawSay(oneLeft(from));
      const g = turn;
      const pw = clamp(.72 + S.goal / 22, .8, 2.1), rc = clamp(S.goal / 18, .45, 1.35);
      if (S.rm) { mode = 'done'; drawAt(S.goal); drawRow(); drawSay(false); chooSnd(pw); C.showAgain(0); return; }
      C.busy(5200);
      const L0 = liftAt(from), tip0 = tipAt(L0), wp = cur.ip || waitPos(from), tp = { x: tip0.x + OFF.gold[0], y: tip0.y + OFF.gold[1] };
      E.itemBob.classList.remove('bob'); E.eleShiver.classList.remove('shiver');
      await tw(220, e => moveItem(lerp(wp.x, tp.x, e), lerp(wp.y, tp.y, e)), C.ease.inOut);
      if (g !== turn) return;
      swish(); E.itemAnim.animate(WIG.gold, { duration: 420, easing: 'ease-in-out' }); puffAt('gold', tp);
      tw(420, (e, k) => drawTrunk({ lift: L0, wig: Math.sin(k * Math.PI * 5) * (1 - k) * .1 }), C.ease.lin);
      await sleep(430);
      if (g !== turn) return;
      // Three big breaths, each one bigger.
      for (let i = 0; i < 3; i++) {
        const l0 = cur.L, l1 = L0 + (i + 1) * .025, e0 = 1 + i * .12, e1 = 1 + (i + 1) * .12;
        ahSnd(i);
        E.eleAnim.animate([{ transform: `translate(0px, ${-3 * i}px) scale(${1 + .015 * i}, ${1 + .03 * i})` }, { transform: `translate(0px, ${-3 - 3 * i}px) scale(${1 + .015 * (i + 1)}, ${1 + .03 * (i + 1)})` }],
          { duration: 260, easing: 'ease-out', fill: 'forwards' });
        if (!say.hidden) say.animate([{ transform: 'scale(1)' }, { transform: `scale(${1.1 + i * .07})` }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' });
        tw(260, e => { drawTrunk({ lift: lerp(l0, l1, e) }); setEars(lerp(e0, e1, e)); }, C.ease.out);
        await sleep(i < 2 ? 330 : 470);
        if (g !== turn) return;
      }
      // AH-CHOO!
      const tipM = tipAt(.55), [bx, by] = px(tipM.x, tipM.y), lA = cur.L;
      drawSay(false);
      tw(120, e => drawTrunk({ lift: lerp(lA, .55, e) }), easeIn);
      const area = clamp(G.w * G.h / (800 * 600), .35, 1.6);
      FX.burst(bx, by, Math.round(clamp(70 + S.goal * 11, 90, 420) * area), pw, C.rng(seed * 7 + S.goal));
      chooSnd(pw);
      setExpr('shock'); setEars(1);
      E.eleAnim.animate([{ transform: 'translate(0px, -9px) scale(1.045, 1.09)' }, { transform: `translate(0px, ${n1(-16 * rc)}px) scale(${(1 - .1 * rc).toFixed(3)})`, offset: .22 },
        { transform: 'translate(0px, 3px) scale(1.05, .95)', offset: .6 }, { transform: 'none' }], { duration: 760, easing: 'ease-out', fill: 'forwards' });
      [E.earFlapL, E.earFlapR].forEach(el => el.animate([{ transform: 'none' }, { transform: 'rotate(-24deg) scale(.7, 1.1)', offset: .2 }, { transform: 'rotate(10deg) scale(1.1, .95)', offset: .55 }, { transform: 'none' }], { duration: 680, easing: 'ease-out' }));
      const a = 5 * rc;
      art.animate([0, 1, -1, .8, -.8, .5, -.4, 0].map((m, i) => ({ transform: `translate(${n1(m * a)}px, ${n1((i % 2 ? -1 : 1) * m * a * .6)}px)` })), { duration: 380, easing: 'linear' });
      E.itemAnim.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(150px, -240px) rotate(600deg)', opacity: 0 }], { duration: 800, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' });
      showBig();
      await sleep(140);
      if (g !== turn) return;
      tw(520, e => drawTrunk({ lift: lerp(.55, HAPPY.lift, e), curl: lerp(curlAt(.55), HAPPY.curl, e) }), C.ease.inOut);
      await sleep(900);
      if (g !== turn) return;
      // A tiny second sneeze. Then the confetti settles.
      C.busy(2400);
      setExpr('about');
      ['settledFloor', 'settledEle'].forEach(id => { const el = E[id]; el.style.display = ''; el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1800, easing: 'ease-in', fill: 'backwards' }); });
      await sleep(170);
      if (g !== turn) return;
      squeak();
      const tt = cur.tip, [qx, qy] = px(tt.x, tt.y);
      FX.burst(qx, qy, 2, .16, C.rng(5));
      E.eleAnim.animate([{ transform: 'none' }, { transform: 'translate(0px, -3px) scale(1.02)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
      setExpr('shock');
      await sleep(430);
      if (g !== turn) return;
      // Bless you! The gold feather floats down onto its head.
      setExpr('happy'); setEars(.2);
      // Beside the elephant, Bless you! takes the spot where Ah-choo! was, so it waits for Ah-choo! to fade.
      const fade = G.side ? 220 : 380;
      big.animate([{ opacity: 1 }, { opacity: 0 }], { duration: fade, fill: 'forwards' }).onfinish = () => { if (g === turn) big.hidden = true; };
      if (G.side) { await sleep(fade); if (g !== turn) return; }
      mode = 'done'; naming = true;
      drawRow(true);
      placeItem(null);
      E.plume.style.display = '';
      E.plumeDrop.animate([{ transform: 'translate(46px, -250px) rotate(-60deg)', opacity: 0 }, { opacity: 1, offset: .1 }, { transform: 'translate(-26px, -150px) rotate(32deg)', offset: .4 },
        { transform: 'translate(18px, -64px) rotate(-26deg)', offset: .7 }, { transform: 'translate(0px, -6px) rotate(6deg)', offset: .9 }, { transform: 'none', opacity: 1 }], { duration: 1500, easing: 'ease-in-out', fill: 'backwards' });
      C.busy(1700);
      await sleep(1450);
      if (g !== turn) return;
      C.busy(150);
      plumeSnd();
      naming = false;
      drawRow(true);
      C.showAgain(0);
    }

    // ---- Layout: a row under the elephant, or a column beside it in a wide window ----
    function layout(w, hh) {
      const cs = getComputedStyle(win), btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      const pad = Math.round(clamp(hh * .025, 3, 16));
      G = { w, h: hh, btn, gap, pad, side: w / hh >= 1.75 && w >= 480 };
      if (G.side) {
        const left = btn + gap * 2;
        const k = Math.min((hh - pad * 2) / BH, (w * .55 - left) / BW);
        G.k = k; G.ox = left + Math.max(0, (w * .55 - left - BW * k) / 2); G.oy = hh - pad - BH * k;
        const cx = G.ox + BW * k + gap, top = pad, bot = hh - btn - gap - Math.max(gap, parseFloat(cs.getPropertyValue('--cr-r')) || 0);   // (above Again, which a full board lifts)
        G.col = { x: cx, y: top, w: w - gap - cx, h: bot - top };
        win.style.setProperty('--btn-bottom', gap + 'px');
      } else {
        const rowH = Math.round(Math.max(clamp(hh * .14, 22, 130), btn + 2));
        const availH = hh - rowH - pad * 2;
        const k = Math.min((w - pad * 2) / BW, availH / BH);
        G.k = k; G.ox = (w - BW * k) / 2; G.oy = pad + availH - BH * k;
        G.rowY = hh - pad - rowH; G.rowH = rowH;
        win.style.setProperty('--btn-bottom', n1(pad + (rowH - btn) / 2) + 'px');
      }
      G.floor = G.oy + FLOOR * G.k;
      reset();
      build(); FX.size();
      drawStatic();
    }

    return {
      layout,
      render(o) {
        if (o.reason === 'again') {
          drawStatic();
          if (!S.rm) {
            C.busy(600);
            E.itemAnim.animate([{ transform: 'translate(60px, 0px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 450, easing: 'ease-out' });
            E.eleAnim.animate([{ transform: 'none' }, { transform: 'translate(0px, -10px) scale(.97, 1.04)', offset: .35 }, { transform: 'translate(0px, 2px) scale(1.03, .97)', offset: .7 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
          }
          swish();
          return;
        }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { sneeze(o.from); return; }
        if (o.dir < 0 && o.from === S.goal) { drawStatic(); backSnd(); return; }
        if (o.dir > 0) stepUp(o.from, o.to); else stepDown(o.from, o.to);
      },
      // A tap at the goal: a tiny sneeze, one or two bits of confetti.
      bump(dir) {
        if (dir < 0 || mode !== 'done' || C.isBusy()) return;
        squeak();
        if (S.rm) return;
        const tt = cur.tip, [qx, qy] = px(tt.x, tt.y);
        FX.burst(qx, qy, 3, .2, C.rng(Math.floor(Math.random() * 1e6) + 1));
        E.eleAnim.animate([{ transform: 'none' }, { transform: 'translate(0px, -4px) scale(1.02, .98)' }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
      },
      theme() {},
      motion() { drawStatic(); },
      state() {
        return {
          L: +cur.L.toFixed(3), expr: cur.expr, item: cur.item, mode, side: G.side, k: +G.k.toFixed(3),
          plume: !!E.plume && E.plume.style.display !== 'none',
          settled: E.settledFloor && E.settledFloor.style.display !== 'none' ? E.settledFloor.childElementCount + E.settledEle.childElementCount : 0,
          say: say.hidden ? null : say.textContent, big: big.hidden ? null : big.textContent,
          countText: countEl.hidden ? null : countEl.textContent, wordsText: wordsEl.hidden ? null : wordsEl.textContent,
          parts: FX.parts.length, tip: cur.tip ? [Math.round(cur.tip.x), Math.round(cur.tip.y)] : null,
          itemAt: cur.ip ? [Math.round(cur.ip.x), Math.round(cur.ip.y)] : null
        };
      }
    };
  }
});
