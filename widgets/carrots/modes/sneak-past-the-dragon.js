/*
 * Sneak past the dragon.
 * A baby dragon in a nightcap naps in a cozy cave with its chin on a pile of gold. A mouse explorer peeks out from
 * behind a rock. Each tap, the mouse tiptoes one step up the dragon's tail and over its back, and freezes in a new
 * sneaky pose. Each step is a soft spike on the dragon's back that turns gold, so the class can count what is left.
 * Near the end the dragon stirs: its tail twitches, it mumbles in its sleep, and one step before the goal it peeks
 * at the class and winks. It is in on the game, so nobody needs to be scared of it.
 * At the goal the mouse leaps off its head onto the gold and holds the treasure up high. The dragon yawns, opens its
 * eyes, grins, and puffs the reward in a cloud while coins fly. Sneak again: it sniffs the cloud back in,
 * goes back to sleep, the mouse leaps home, and a new treasure appears on the pile.
 */
Carrots.mode({
  key: 'sneak-past-the-dragon',
  again: 'sneakPastTheDragon.again',
  css: `
    /* ---- Sneak past the dragon ---- */
    :root {
      --cave-1: #f8ecdf; --cave-2: #edd6bf; --rock: #d6b694; --rock-2: #bf9b76; --rock-hi: #ead3b8; --stal: #e0c3a3; --stal-2: #cfae8b;
      --crys: #b9a4f4; --crys-2: #8f78e0; --floor: #dcc09f; --floor-line: #c5a37f; --pebble: #c9a782; --count: #4a2f1d;
      --glow: #ffe07a;
      --dr: #86d6c0; --dr-2: #66bfa6; --dr-ink: #2b6457; --belly: #fff0c4; --belly-line: #e6cf92; --wing: #b9ecdd; --toe: #fff6dc;
      --plate: #c7b3f7; --plate-ink: #6c56bc; --gold: #ffcb3a; --gold-2: #f2a91a; --gold-ink: #9c6500; --gold-hi: #fff3b5;
      --cap: #5b80e2; --cap-2: #3f63c4; --cap-dot: #fff2a0; --pom: #ffffff; --blush: #ff9cb5; --mouth: #7d2e45; --tongue: #ff8fa7;
      --bubble: rgba(255, 255, 255, .6); --bubble-line: rgba(70, 130, 200, .55); --zzz: #8b74d8;
      --fur: #cfcade; --fur-2: #aaa3c2; --m-ink: #3f3654; --ear-in: #ffb6c8; --nose: #ff7c9a; --scarf: #e5483c;
      --pack: #f39a35; --pack-2: #c9741a; --roll: #5e93d6; --hat: #f2e1b0; --hat-2: #cbb278;
      --gem: #ff5d8f; --gem-2: #b8235a; --gem-hi: #ffc1d6; --gem-b: #49b3ff; --gem-b2: #1f6fb5; --gem-g: #47c96b;
      --cloud: #ffffff; --cloud-line: #cbbdf0; --cloud-ink: #43316e;
      --sign: #eab978; --sign-2: #c88a46; --sign-ink: #55300f; --rope: #8d6b49;
      --sweat: #5cbcff; --heart: #ff6b8f; --spark: #ffd23f;
    }
    :root[data-dark="1"] {
      --cave-1: #2c2649; --cave-2: #17132a; --rock: #3e3563; --rock-2: #2d2650; --rock-hi: #50467a; --stal: #383060; --stal-2: #2a2450;
      --crys: #9ad8ff; --crys-2: #5aa8e6; --floor: #352c58; --floor-line: #4a3f78; --pebble: #45396e; --count: #f4ecff;
      --glow: #ffc93c;
      --dr: #7fcfb8; --dr-2: #5fb59c; --dr-ink: #143b33; --belly: #fbeab8; --belly-line: #d9bf7c; --wing: #a9e2d1; --toe: #fdf0cf;
      --plate: #b9a3f2; --plate-ink: #4a3796; --gold: #ffcd3f; --gold-2: #eea214; --gold-ink: #8a5800; --gold-hi: #fff3b5;
      --cap: #6a8cf0; --cap-2: #4a6ad0; --bubble: rgba(220, 235, 255, .45); --bubble-line: rgba(150, 200, 255, .7); --zzz: #c2b2ff;
      --fur: #d4cfe3; --fur-2: #aea7c6; --m-ink: #251e38;
      --cloud: #f2eeff; --cloud-line: #9a8be0; --cloud-ink: #33255f;
      --sign: #dba862; --sign-2: #a8743a; --sign-ink: #3e2109; --rope: #b49372;
    }
    #win { background: linear-gradient(180deg, var(--cave-1), var(--cave-2)); }
    #scene { position: absolute; left: 0; top: 0; width: 100%; overflow: hidden; }
    #row {
      position: absolute; left: 0; right: 0; bottom: 0; display: flex; align-items: center; justify-content: center;
      box-sizing: border-box; background: var(--floor); pointer-events: none;
    }
    #count {
      box-sizing: border-box; height: 100%; display: flex; align-items: center; justify-content: center; white-space: nowrap;
      font-weight: 850; color: var(--count); font-variant-numeric: tabular-nums; letter-spacing: -.01em; overflow: hidden;
    }
    #count[hidden], #cloud[hidden], #sign[hidden] { display: none; }
    #sign {
      position: absolute; z-index: 5; box-sizing: border-box; display: flex; align-items: center; justify-content: center;
      background: linear-gradient(180deg, var(--sign), var(--sign-2)); color: var(--sign-ink); border: 2px solid var(--sign-ink);
      border-radius: .3em; padding: 0 .5em; font-weight: 900; white-space: nowrap; pointer-events: none;
      transform-origin: 50% -1.4em; animation: swing 4.4s ease-in-out infinite alternate; box-shadow: 0 .12em 0 rgba(0, 0, 0, .15);
    }
    #sign::before, #sign::after {
      content: ""; position: absolute; bottom: 100%; width: 2px; height: var(--rope-h, 20px); background: var(--rope);
    }
    #sign::before { left: 18%; } #sign::after { right: 18%; }
    #signText { overflow: hidden; white-space: nowrap; }
    @keyframes swing { from { transform: rotate(-2.5deg); } to { transform: rotate(2.5deg); } }
    #cloud { position: absolute; z-index: 6; pointer-events: none; }
    #cloudArt { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
    #cloudText {
      position: absolute; display: flex; align-items: center; justify-content: center; text-align: center;
      color: var(--cloud-ink); font-weight: 900; line-height: 1.04; overflow: hidden; overflow-wrap: normal; word-break: normal;
    }
  
    .pl .pIn { fill: var(--plate); stroke: var(--plate-ink); }
    .pl .pGlow { fill: var(--glow); opacity: 0; }
    .pl.on .pIn { fill: var(--gold); stroke: var(--gold-ink); }
    .pl.on .pGlow { opacity: .5; }
    [data-dark="1"] .pl.on .pGlow { opacity: .4; }
    .pl .pIn { transform-box: fill-box; transform-origin: 50% 100%; }
    .zz { opacity: 0; transform-box: fill-box; transform-origin: center; animation: zz 4.2s ease-in-out infinite; }
    .zz.z1 { animation-delay: -1s; } .zz.z2 { animation-delay: -2.4s; } .zz.z3 { animation-delay: -3.8s; }
    @keyframes zz { 0% { opacity: 0; transform: translate(4px, 8px) scale(.55); } 25% { opacity: 1; } 75% { opacity: 1; } 100% { opacity: 0; transform: translate(-8px, -12px) scale(1.1); } }
    #bubble { transform-box: fill-box; transform-origin: 0% 100%; animation: snore 4.2s ease-in-out infinite; }
    @keyframes snore { 0%, 100% { transform: scale(.4); } 50% { transform: scale(1.12); } }
    .tglow { animation: tglow 2.6s ease-in-out infinite alternate; }
    @keyframes tglow { from { opacity: .55; } to { opacity: 1; } }
    .twinkle { transform-box: fill-box; transform-origin: center; animation: twinkle 2.2s ease-in-out infinite; }
    @keyframes twinkle { 0%, 100% { transform: scale(.55); opacity: .55; } 50% { transform: scale(1); opacity: 1; } }
    .shine { animation: shine 3s ease-in-out infinite alternate; }
    @keyframes shine { from { opacity: .45; } to { opacity: 1; } }
    .heartF { transform-box: fill-box; transform-origin: center; animation: heartF 2.4s ease-in-out infinite alternate; }
    @keyframes heartF { from { transform: translateY(0) scale(.95); } to { transform: translateY(-4px) scale(1.05); } }
    body.rm #sign, body.rm .zz, body.rm #bubble, body.rm .tglow, body.rm .twinkle, body.rm .shine, body.rm .heartF { animation: none; }
    body.rm .zz { opacity: .85; }
  `,
  html: `
    <svg id="scene" aria-hidden="true" preserveAspectRatio="none"></svg>
    <div id="sign"><span id="signText"></span></div>
    <div id="cloud" hidden><svg id="cloudArt" aria-hidden="true"></svg><div id="cloudText"></div></div>
    <div id="row"><div id="count"></div></div>
  `,
  start(C) {
    'use strict';
    const { S, t, clamp, sleep } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('scene'), row = $('row'), countEl = $('count');
    const cloud = $('cloud'), cloudArt = $('cloudArt'), cloudText = $('cloudText'), sign = $('sign'), signText = $('signText');
    const n1 = v => Math.round(v * 10) / 10;
    const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

    // ---- The scene, in its own units: x from X0 to X0 + VW, y from 0 to VH, the floor at FL ----
    const X0 = -16, VW = 588, VH = 300, FL = 272;
    const START = { x: 26, y: FL }, PILE = { x: 516, y: 240 }, NOSE = [486, 239], PIVOT = [404, 258];
    const WALK = 'M56,265 C98,258 130,240 168,218 C196,190 222,163 254,161 C300,158 334,176 352,186 C372,196 392,200 414,199';
    const SIL = 'M44,272 L56,265 C98,258 130,240 168,218 C196,190 222,163 254,161 C300,158 334,176 352,186 C372,196 392,200 414,199 L420,272 Z';
    const HEAD = 'M426,197 C446,197 458,208 465,224 C480,224 494,233 494,246 C494,259 482,267 466,267 L424,268 C404,268 390,253 390,233 C390,213 405,197 426,197 Z';
    const TREASURES = ['crown', 'gem', 'star'];
    // Where the coins land when they fly, and the sparkles around the gold.
    const COINS = [[470, 271, 7], [497, 270, 6], [552, 271, 7], [574, 268, 6], [442, 271, 6], [596, 271, 6], [522, 272, 5]];
    const SPARKS = [[498, 196, 7], [566, 204, 8], [474, 180, 6], [548, 166, 6], [590, 236, 6], [460, 214, 5]];

    // An ending stops at a new count, and at a redraw, such as a new size.
    let turn = 0; const now = () => C.gen() + '.' + turn;
    let G = { k: 1, ek: 1 }, E = {}, walk = null, L = 0, spots = [];
    let expU = 0, face = 1, pose = null, eyeM = '', armNow = 1, awake = 0, eyeNow = '', mouthNow = '';
    let treasure = 'crown', mv = null, lt = null, peekT = 0, peekTo = 0, stirTo = 0;

    // ---- The mouse explorer. Feet at (0, 0), facing right, about 64 units tall. ----
    const POSES = {
      peek:    { dy: 0, lean: -3, lf: 0, lb: 0, af: -70, ab: -55, hd: 8, sq: 1, eye: 'open' },
      shh:     { dy: -2, lean: 4, lf: -12, lb: 20, af: -112, ab: 30, hd: 5, sq: 1, eye: 'open' },
      balance: { dy: -3, lean: -3, lf: -42, lb: 6, af: -88, ab: 88, hd: -4, sq: 1, eye: 'open' },
      crouch:  { dy: 3, lean: 14, lf: -26, lb: 34, af: -45, ab: -30, hd: 9, sq: .9, eye: 'open' },
      eek:     { dy: -5, lean: -10, lf: 14, lb: -14, af: -160, ab: 150, hd: -10, sq: 1.04, eye: 'big', sweat: 1, ar: 1.3 },
      cheer:   { dy: -2, lean: -3, lf: -10, lb: 10, af: -186, ab: -196, hd: -8, sq: 1, eye: 'happy', ar: 1.6 },
      strideA: { dy: -4, lean: 9, lf: -50, lb: 30, af: -125, ab: -150, hd: -4, sq: 1, eye: 'open', ar: 1.2 },
      strideB: { dy: -4, lean: 9, lf: 30, lb: -50, af: -150, ab: -125, hd: -4, sq: 1, eye: 'open', ar: 1.2 },
      leap:    { dy: -2, lean: -6, lf: -60, lb: 40, af: -170, ab: -160, hd: -8, sq: 1, eye: 'big', ar: 1.4 }
    };
    const NUMS = ['dy', 'lean', 'lf', 'lb', 'af', 'ab', 'hd', 'sq', 'sweat', 'ar'];
    const dflt = k => k === 'sq' || k === 'ar' ? 1 : 0;
    function mix(a, b, w) {
      const o = {};
      NUMS.forEach(k => { const x = a[k] ?? dflt(k), y = b[k] ?? dflt(k); o[k] = x + (y - x) * w; });
      o.eye = w < .5 ? a.eye : b.eye;
      return o;
    }
    const landPose = c => c === 0 ? POSES.peek : c >= S.goal ? POSES.cheer : POSES[['shh', 'balance', 'crouch'][c % 3]];
    const limb = (x, y0, y1, w) => `<path d="M${x},${y0} L${x},${y1}" stroke="var(--fur-2)" stroke-width="${w}" stroke-linecap="round"/>`;
    function mouseSvg() {
      return `<g id="eBody">
        <g id="eLegB">${limb(-3, -16, -3, 4.6)}<ellipse cx="-1" cy="-1.8" rx="5.4" ry="2.6" fill="var(--fur-2)" stroke="var(--m-ink)" stroke-width="1.2"/></g>
        <path d="M-9,-17 C-22,-15 -27,-28 -19,-35 C-15,-38 -11,-36 -12,-33" fill="none" stroke="var(--fur-2)" stroke-width="2.4" stroke-linecap="round"/>
        <g id="eArmB">${limb(1, -31, -19, 3.8)}<circle cx="1" cy="-18.5" r="2.5" fill="var(--fur)" stroke="var(--m-ink)" stroke-width="1"/></g>
        <rect x="-18.5" y="-39" width="12" height="19" rx="3.5" fill="var(--pack)" stroke="var(--m-ink)" stroke-width="1.4"/>
        <path d="M-18.5,-33 h12" stroke="var(--pack-2)" stroke-width="2"/>
        <rect x="-20" y="-44.5" width="15" height="6.5" rx="3.2" fill="var(--roll)" stroke="var(--m-ink)" stroke-width="1.2"/>
        <ellipse cx="0" cy="-24" rx="10" ry="12" fill="var(--fur)" stroke="var(--m-ink)" stroke-width="1.6"/>
        <ellipse cx="3" cy="-21" rx="5.5" ry="7" fill="#fff" opacity=".4"/>
        <g id="eLegF">${limb(3, -16, -3, 4.6)}<ellipse cx="5" cy="-1.8" rx="5.4" ry="2.6" fill="var(--fur)" stroke="var(--m-ink)" stroke-width="1.2"/></g>
        <path d="M-5,-33 C-10,-31 -15,-28 -20,-28" stroke="var(--scarf)" stroke-width="3.6" fill="none" stroke-linecap="round"/>
        <path d="M-7,-33.5 Q1,-29 9,-33.5" stroke="var(--scarf)" stroke-width="4.6" fill="none" stroke-linecap="round"/>
        <g id="eHead">
          <circle cx="-10" cy="-52" r="7" fill="var(--fur)" stroke="var(--m-ink)" stroke-width="1.5"/><circle cx="-10" cy="-52" r="4.2" fill="var(--ear-in)"/>
          <path d="M-8,-43 C-8,-51 0,-54 6,-52 C12,-50 18,-45 21,-41 C22.5,-39 21,-36.5 18,-36.5 C11,-35 3,-34 -1,-35 C-6,-36 -8,-39 -8,-43 Z" fill="var(--fur)" stroke="var(--m-ink)" stroke-width="1.6" stroke-linejoin="round"/>
          <circle cx="-4.5" cy="-56.5" r="8" fill="var(--fur)" stroke="var(--m-ink)" stroke-width="1.5"/><circle cx="-4.5" cy="-56.5" r="4.9" fill="var(--ear-in)"/>
          <path d="M-1,-50.5 C-1,-60.5 16,-61 16,-50.5 Z" fill="var(--hat)" stroke="var(--m-ink)" stroke-width="1.4" stroke-linejoin="round"/>
          <path d="M0,-53 H15" stroke="var(--hat-2)" stroke-width="2.2"/>
          <ellipse cx="7.5" cy="-50.5" rx="12.5" ry="2.7" fill="var(--hat-2)" stroke="var(--m-ink)" stroke-width="1.2"/>
          <g id="eEye"></g>
          <circle cx="9.5" cy="-39" r="2.6" fill="var(--blush)" opacity=".6"/>
          <circle cx="21" cy="-40.5" r="2.6" fill="var(--nose)" stroke="var(--m-ink)" stroke-width=".8"/>
          <path d="M17,-39 l9,-3 M17,-38 l9,1.5" stroke="var(--m-ink)" stroke-width=".8" opacity=".55" stroke-linecap="round"/>
          <path d="M14,-36.6 q2,1.6 4,0" stroke="var(--m-ink)" stroke-width="1.1" fill="none" stroke-linecap="round"/>
          <path id="eSweat" d="M-11,-45 q-3.5,4.5 0,7 q3.5,-2.5 0,-7Z" fill="var(--sweat)" stroke="var(--m-ink)" stroke-width=".6" opacity="0"/>
        </g>
        <g id="eArmF">${limb(2, -31, -19, 3.8)}<circle cx="2" cy="-18.5" r="2.5" fill="var(--fur)" stroke="var(--m-ink)" stroke-width="1"/></g>
        <g transform="translate(4 -63) scale(.82)"><g id="eHeld" style="display:none"></g></g>
      </g>`;
    }
    const mouseEye = e => e === 'big' ? '<circle cx="10" cy="-44.5" r="3.4" fill="#fff" stroke="var(--m-ink)" stroke-width="1.1"/><circle cx="10.8" cy="-44.5" r="1.7" fill="var(--m-ink)"/>'
      : e === 'happy' ? '<path d="M7.4,-44 q2.6,-3.2 5.2,0" stroke="var(--m-ink)" stroke-width="1.5" fill="none" stroke-linecap="round"/>'
      : '<ellipse cx="10" cy="-44.5" rx="2.1" ry="2.8" fill="var(--m-ink)"/><circle cx="10.7" cy="-45.6" r=".8" fill="#fff"/>';

    // ---- The treasure. Bottom center at (0, 0), about 28 units tall. ----
    function treasureSvg(kind) {
      if (kind === 'gem') return `<path d="M-14,-17 L-7,-26 L7,-26 L14,-17 L0,0 Z" fill="var(--gem)" stroke="var(--gem-2)" stroke-width="2" stroke-linejoin="round"/>
        <path d="M-14,-17 H14 M-7,-26 L-4,-17 L0,0 L4,-17 L7,-26" stroke="var(--gem-2)" stroke-width="1.2" fill="none" opacity=".7"/>
        <path d="M-9,-19 L-5,-24 L-3,-19 Z" fill="var(--gem-hi)"/>`;
      if (kind === 'star') return `<path d="M0,-30 L4.3,-19.5 L15.5,-19 L6.8,-12 L9.6,-1.2 L0,-7.4 L-9.6,-1.2 L-6.8,-12 L-15.5,-19 L-4.3,-19.5 Z" fill="var(--gold)" stroke="var(--gold-ink)" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="-3.2" cy="-15.5" r="1.5" fill="var(--m-ink)"/><circle cx="3.2" cy="-15.5" r="1.5" fill="var(--m-ink)"/><path d="M-2.4,-11.8 q2.4,2.2 4.8,0" stroke="var(--m-ink)" stroke-width="1.2" fill="none" stroke-linecap="round"/>`;
      return `<path d="M-15,0 L-17,-19 L-8,-11 L0,-24 L8,-11 L17,-19 L15,0 Z" fill="var(--gold)" stroke="var(--gold-ink)" stroke-width="2" stroke-linejoin="round"/>
        <rect x="-15.5" y="-6" width="31" height="6" rx="1.5" fill="var(--gold-2)" stroke="var(--gold-ink)" stroke-width="1.6"/>
        <circle cx="-17" cy="-20" r="2.6" fill="var(--gem)"/><circle cx="0" cy="-25.5" r="3" fill="var(--gem-b)"/><circle cx="17" cy="-20" r="2.6" fill="var(--gem)"/>
        <circle cx="-7" cy="-3" r="1.8" fill="var(--gem-g)"/><circle cx="0" cy="-3" r="1.8" fill="var(--gem)"/><circle cx="7" cy="-3" r="1.8" fill="var(--gem-b)"/>`;
    }
    const coin = (x, y, r, extra = '') => `<g transform="translate(${x} ${y})"${extra}><g class="cIn"><ellipse rx="${r}" ry="${n1(r * .72)}" fill="var(--gold)" stroke="var(--gold-ink)" stroke-width="1.3"/><ellipse rx="${n1(r * .55)}" ry="${n1(r * .38)}" fill="none" stroke="var(--gold-2)" stroke-width="1.1"/></g></g>`;
    const star4 = (x, y, r, cls) => `<path class="${cls}" d="M${x},${y - r} Q${n1(x + r * .2)},${n1(y - r * .2)} ${x + r},${y} Q${n1(x + r * .2)},${n1(y + r * .2)} ${x},${y + r} Q${n1(x - r * .2)},${n1(y + r * .2)} ${x - r},${y} Q${n1(x - r * .2)},${n1(y - r * .2)} ${x},${y - r}Z" fill="var(--spark)"/>`;
    const heart = (x, y, r) => `<path d="M${x},${y + r} C${x - r * 1.6},${y - r * .2} ${x - r * .6},${y - r * 1.4} ${x},${y - r * .4} C${x + r * .6},${y - r * 1.4} ${x + r * 1.6},${y - r * .2} ${x},${y + r}Z" fill="var(--heart)"/>`;
    const zee = (x, y, w, cls) => `<path class="zz ${cls}" d="M${x},${y} h${w} l${-w},${w} h${w}" stroke="var(--zzz)" stroke-width="${n1(w * .26)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;

    // ---- The dragon ----
    function dragonEye(e) {
      if (e === 'peek') return `<path d="M430,230 Q440,221 450,230 Q440,237 430,230 Z" fill="#fff" stroke="var(--dr-ink)" stroke-width="2"/>
        <circle cx="437" cy="231.5" r="3.4" fill="var(--dr-ink)"/><circle cx="438.2" cy="230" r="1.1" fill="#fff"/>
        <path d="M429,229 Q440,219 451,229" stroke="var(--dr-ink)" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
      if (e === 'wink') return '<path d="M431,233 Q440,224 449,233" stroke="var(--dr-ink)" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M450,226 l4,-3 M451,231 l5,0" stroke="var(--dr-ink)" stroke-width="1.6" stroke-linecap="round"/>';
      if (e === 'awake') return '<ellipse cx="440" cy="228" rx="8.5" ry="10" fill="#fff" stroke="var(--dr-ink)" stroke-width="2.2"/><circle cx="442.5" cy="229" r="5" fill="var(--dr-ink)"/><circle cx="444.4" cy="226.2" r="1.8" fill="#fff"/>';
      if (e === 'happy') return '<path d="M430,233 Q440,220 450,233" stroke="var(--dr-ink)" stroke-width="3.4" fill="none" stroke-linecap="round"/>';
      return '<path d="M431,228 Q440,236 449,228" stroke="var(--dr-ink)" stroke-width="2.8" fill="none" stroke-linecap="round"/><path d="M433.5,232 l-2.4,3 M440,233.8 l0,3.6 M446.5,232 l2.4,3" stroke="var(--dr-ink)" stroke-width="1.6" stroke-linecap="round"/>';
    }
    function dragonMouth(m) {
      if (m === 'yawn') return '<ellipse cx="471" cy="255" rx="12" ry="9.5" fill="var(--mouth)" stroke="var(--dr-ink)" stroke-width="2.2"/><ellipse cx="471" cy="260" rx="7.5" ry="3.8" fill="var(--tongue)"/>';
      if (m === 'smile') return '<path d="M458,251 Q471,268 486,249 Q472,256 458,251 Z" fill="var(--mouth)" stroke="var(--dr-ink)" stroke-width="2.2" stroke-linejoin="round"/><path d="M466,257 Q472,262 479,256 Q472,258 466,257Z" fill="var(--tongue)"/>';
      return '<path d="M465,255 q7,5 15,-1" stroke="var(--dr-ink)" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
    }
    function dragonSvg() {
      return `<ellipse cx="268" cy="${FL + 1}" rx="230" ry="7" fill="#000" opacity=".08"/>
        <g id="dragon">
          <path d="${SIL}" fill="var(--dr)"/>
          <path d="M148,272 C178,248 250,238 318,242 C352,244 382,252 404,266 L404,272 Z" fill="var(--belly)"/>
          <path d="M206,247 q4,12 2,25 M248,242 q4,14 2,30 M290,242 q4,14 2,30 M332,245 q4,13 2,27 M372,252 q3,10 2,20" stroke="var(--belly-line)" stroke-width="2.4" fill="none" stroke-linecap="round"/>
          <path d="M80,262 q-2,5 0,10 M108,254 q-3,9 0,18 M136,240 q-4,16 0,32" stroke="var(--dr-2)" stroke-width="3" fill="none" stroke-linecap="round"/>
          <path d="M168,272 C160,238 180,214 210,212 C242,210 262,236 258,272 Z" fill="var(--dr-2)"/>
          <path d="M212,272 C212,262 226,257 240,257 C254,257 264,263 264,272 Z" fill="var(--dr)" stroke="var(--dr-ink)" stroke-width="2.2"/>
          <circle cx="226" cy="269" r="3.2" fill="var(--toe)"/><circle cx="238" cy="268" r="3.2" fill="var(--toe)"/><circle cx="250" cy="269" r="3.2" fill="var(--toe)"/>
          <path d="M246,196 C258,176 290,172 314,184 C306,186 299,192 297,201 C289,195 278,197 271,205 C266,197 256,194 246,196 Z" fill="var(--wing)" stroke="var(--dr-ink)" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="${WALK}" fill="none" stroke="var(--dr-ink)" stroke-width="3" stroke-linecap="round"/>
          <g id="tailTip"><path d="M60,264 C52,250 36,248 32,257 C24,256 20,268 30,272 L58,272 Z" fill="var(--dr)" stroke="var(--dr-ink)" stroke-width="2.6" stroke-linejoin="round"/></g>
          <g id="platesB"></g>
          <g id="head"><g id="headNod">
            <path d="${HEAD}" fill="var(--dr)" stroke="var(--dr-ink)" stroke-width="3" stroke-linejoin="round"/>
            <ellipse cx="451" cy="248" rx="8" ry="4.6" fill="var(--blush)" opacity=".6"/>
            <ellipse cx="486" cy="239" rx="2.5" ry="1.9" fill="var(--dr-ink)"/>
            <g id="dEye"></g><g id="dMouth"></g>
            <g id="cap">
              <path d="M424,201 C424,180 452,172 470,188 C478,195 482,206 482,216 C476,209 466,205 458,208 Z" fill="var(--cap)" stroke="var(--dr-ink)" stroke-width="2.2" stroke-linejoin="round"/>
              <circle cx="440" cy="190" r="2" fill="var(--cap-dot)"/><circle cx="456" cy="186" r="1.7" fill="var(--cap-dot)"/><circle cx="466" cy="197" r="1.6" fill="var(--cap-dot)"/><circle cx="450" cy="198" r="1.4" fill="var(--cap-dot)"/>
              <path d="M421,203 C434,196 449,199 461,210" stroke="var(--pom)" stroke-width="6" fill="none" stroke-linecap="round"/>
              <path d="M421,203 C434,196 449,199 461,210" stroke="var(--dr-ink)" stroke-width="1" fill="none" stroke-linecap="round" opacity=".35"/>
              <circle cx="482" cy="218" r="6.5" fill="var(--pom)" stroke="var(--dr-ink)" stroke-width="1.6"/>
            </g>
            <g id="platesH"></g>
            <g class="party">${coin(474, 222, 6.5)}</g>
          </g></g>
          <g id="bubble"><circle cx="496" cy="231" r="8.5" fill="var(--bubble)" stroke="var(--bubble-line)" stroke-width="1.5"/><circle cx="493" cy="228" r="2.2" fill="#fff"/></g>
          <path d="M432,272 C432,262 442,258 454,258 C468,258 476,264 476,272 Z" fill="var(--dr)" stroke="var(--dr-ink)" stroke-width="2.2"/>
          <circle cx="446" cy="269" r="3" fill="var(--toe)"/><circle cx="457" cy="268" r="3" fill="var(--toe)"/><circle cx="468" cy="269" r="3" fill="var(--toe)"/>
          <g id="zzz">${zee(472, 166, 11, 'z1')}${zee(486, 136, 15, 'z2')}${zee(500, 98, 19, 'z3')}</g>
        </g>`;
    }
    function pileSvg() {
      const r = C.rng(21);
      let c = '';
      for (let i = 0; i < 26; i++) {
        const a = Math.PI * (1.05 + r() * .9), rr = .25 + r() * .75;
        const x = 529 + Math.cos(a) * 38 * rr, y = 268 + Math.sin(a) * 28 * rr;
        c += coin(n1(x), n1(y), n1(4.5 + r() * 2));
      }
      return `<ellipse class="tglow" cx="530" cy="236" rx="80" ry="64" fill="url(#gl)"/>
        <path d="M486,272 C490,250 510,238 529,238 C549,238 566,250 572,272 Z" fill="var(--gold-2)" stroke="var(--gold-ink)" stroke-width="2"/>
        ${c}
        <path d="M498,258 l5,-6 l5,6 l-5,6 Z" fill="var(--gem-b)" stroke="var(--gem-b2)" stroke-width="1.2"/>
        <path d="M552,252 l4,-5 l4,5 l-4,5 Z" fill="var(--gem)" stroke="var(--gem-2)" stroke-width="1.2"/>
        <path d="M538,264 l4,-5 l4,5 l-4,5 Z" fill="var(--gem-g)" stroke="#23863f" stroke-width="1.2"/>
        <g transform="translate(531 240) scale(1.2)"><g id="treasure"></g></g>`;
    }
    function ceilingSvg(x0, x1, y0) {
      const r = C.rng(5);
      let o = `<rect x="${n1(x0 - 2)}" y="${n1(y0 - 2)}" width="${n1(x1 - x0 + 4)}" height="12" fill="var(--stal)"/>`;
      for (let x = x0 - 10; x < x1 + 10;) {
        const w = 16 + r() * 22, len = 12 + r() * 30;
        o += `<path d="M${n1(x)},${n1(y0 + 8)} Q${n1(x + w * .42)},${n1(y0 + len * .7)} ${n1(x + w * .5)},${n1(y0 + 8 + len)} Q${n1(x + w * .58)},${n1(y0 + len * .7)} ${n1(x + w)},${n1(y0 + 8)} Z" fill="${r() < .5 ? 'var(--stal)' : 'var(--stal-2)'}"/>`;
        if (r() < .22) {
          const cx = x + w * .5, cy = y0 + 10, s = 6 + r() * 4;
          o += `<g class="shine"><path d="M${n1(cx - s)},${n1(cy)} L${n1(cx)},${n1(cy + s * 2.4)} L${n1(cx + s)},${n1(cy)} Z" fill="var(--crys)" stroke="var(--crys-2)" stroke-width="1.2"/><path d="M${n1(cx)},${n1(cy)} L${n1(cx)},${n1(cy + s * 2.2)}" stroke="#fff" stroke-width="1" opacity=".6"/></g>`;
        }
        x += w + r() * 14;
      }
      return o;
    }
    function floorSvg(x0, x1) {
      const r = C.rng(9);
      let o = `<rect x="${n1(x0 - 4)}" y="${FL}" width="${n1(x1 - x0 + 8)}" height="${VH - FL + 40}" fill="var(--floor)"/><path d="M${n1(x0 - 4)},${FL} H${n1(x1 + 4)}" stroke="var(--floor-line)" stroke-width="2.4"/>`;
      for (let x = x0; x < x1; x += 16 + r() * 30) {
        if (x > 40 && x < 590) { if (r() < .7) continue; }
        o += `<ellipse cx="${n1(x)}" cy="${n1(FL + 7 + r() * 16)}" rx="${n1(3 + r() * 5)}" ry="${n1(1.6 + r() * 2)}" fill="var(--pebble)"/>`;
      }
      return o;
    }
    const rockSvg = () => `<path d="M0,272 C-2,254 10,242 26,242 C44,242 54,254 54,272 Z" fill="var(--rock)" stroke="var(--rock-2)" stroke-width="2.4"/>
      <path d="M10,254 C14,248 22,246 30,247" stroke="var(--rock-hi)" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;

    function build() {
      const x0 = X0 - G.offX / G.k, x1 = x0 + G.w / G.k, y0 = -G.offY / G.k;
      let party = '';
      COINS.forEach(([x, y, r], i) => party += coin(x, y, r, ` data-c="${i}"`));
      SPARKS.forEach(([x, y, r]) => party += star4(x, y, r, 'twinkle'));
      party += `<g class="heartF">${heart(420, 176, 7)}</g>`;
      svg.innerHTML = `<defs><radialGradient id="gl"><stop offset="0" style="stop-color:var(--glow)" stop-opacity=".9"/><stop offset="1" style="stop-color:var(--glow)" stop-opacity="0"/></radialGradient></defs>
        <path id="walk" d="${WALK}" fill="none" stroke="none"/>
        <g id="ceiling">${ceilingSvg(x0, x1, y0)}</g>
        <g id="floor">${floorSvg(x0, x1)}</g>
        <g id="pile">${pileSvg()}</g>
        ${dragonSvg()}
        <g id="partyF" class="party">${party}</g>
        <g id="puffs"></g>
        <g id="exp">${mouseSvg()}</g>
        <g id="rock">${rockSvg()}</g>`;
      svg.querySelectorAll('.twinkle').forEach((el, i) => { el.style.animationDelay = (i * .31).toFixed(2) + 's'; });
      E = {};
      ['walk', 'platesB', 'platesH', 'head', 'headNod', 'cap', 'dEye', 'dMouth', 'bubble', 'zzz', 'tailTip', 'treasure', 'puffs', 'exp',
        'eBody', 'eLegF', 'eLegB', 'eArmF', 'eArmB', 'eHead', 'eEye', 'eSweat', 'eHeld', 'partyF'].forEach(id => E[id] = svg.querySelector('#' + id));
      walk = E.walk; L = walk.getTotalLength();
      eyeM = eyeNow = mouthNow = ''; armNow = 1;
      buildPlates();
      E.treasure.innerHTML = treasureSvg(treasure);
      E.eHeld.innerHTML = treasureSvg(treasure);
    }
    function at(s) {
      s = clamp(s, 0, L);
      const p = walk.getPointAtLength(s), q = walk.getPointAtLength(Math.min(L, s + .8)), b = walk.getPointAtLength(Math.max(0, s - .8));
      let dx = q.x - b.x, dy = q.y - b.y; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      return { x: p.x, y: p.y, tx: dx, ty: dy, nx: dy, ny: -dx };
    }
    // One soft spike for each step on the dragon, from its tail to the top of its head. The last step is the gold.
    function buildPlates() {
      const n = S.goal - 1, sa = 20, sb = L - 3, gap = (sb - sa) / Math.max(1, n - 1);
      const base = clamp(gap * .64, 7, 26);
      spots = [{ x: START.x, y: START.y, ang: 0 }];
      let back = '', head = '';
      for (let i = 1; i <= n; i++) {
        const s = n === 1 ? (sa + sb) / 2 : sa + gap * (i - 1), p = at(s);
        const w = base * (.62 + .38 * clamp(s / 110, 0, 1)), hh = w * .82, ang = Math.atan2(p.ty, p.tx) * 180 / Math.PI;
        spots.push({ x: p.x + p.nx * hh * .9, y: p.y + p.ny * hh * .9, s, ph: hh * .9, ang });
        const sw = n1(Math.max(1.2, w * .085));
        const g = `<g transform="translate(${n1(p.x)} ${n1(p.y)}) rotate(${n1(ang)})"><g class="pl" data-i="${i}">
          <path class="pGlow" d="M${n1(-w * .8)},3 C${n1(-w * .55)},${n1(-hh * 1.1)} ${n1(-w * .2)},${n1(-hh * 1.45)} 0,${n1(-hh * 1.45)} C${n1(w * .2)},${n1(-hh * 1.45)} ${n1(w * .55)},${n1(-hh * 1.1)} ${n1(w * .8)},3 Z"/>
          <path class="pIn" stroke-width="${sw}" stroke-linejoin="round" d="M${n1(-w / 2)},2 C${n1(-w * .36)},${n1(-hh * .7)} ${n1(-w * .14)},${n1(-hh)} 0,${n1(-hh)} C${n1(w * .14)},${n1(-hh)} ${n1(w * .36)},${n1(-hh * .7)} ${n1(w / 2)},2 Z"/></g></g>`;
        if (p.x > 392) head += g; else back += g;
      }
      spots.push({ x: PILE.x, y: PILE.y, ang: 0 });
      E.platesB.innerHTML = back; E.platesH.innerHTML = head;
    }
    function setPlates(lit, pop) {
      svg.querySelectorAll('.pl').forEach(el => el.classList.toggle('on', +el.dataset.i <= lit));
      if (pop && !S.rm) {
        const el = svg.querySelector(`.pl[data-i="${pop}"] .pIn`);
        if (el) el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35, 1.5)', offset: .4 }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
      }
    }

    // Where the mouse's feet are at a place u: 0 is behind the rock, 1 to goal - 1 are the spikes, goal is the gold.
    function feetAt(u) {
      u = clamp(u, 0, S.goal);
      const i = Math.min(Math.floor(u), S.goal - 1), f = u - i, A = spots[i], B = spots[i + 1];
      if (i === 0 || i === S.goal - 1) {
        const arc = (i === 0 ? 18 : 58) * Math.sin(Math.PI * f);
        return { x: A.x + (B.x - A.x) * f, y: A.y + (B.y - A.y) * f - arc, ang: 0 };
      }
      const s = A.s + (B.s - A.s) * f, p = at(s), ph = A.ph + (B.ph - A.ph) * f;
      const arc = (6 + Math.abs(B.s - A.s) * .16) * Math.sin(Math.PI * f);
      return { x: p.x + p.nx * ph, y: p.y + p.ny * ph - arc, ang: A.ang + (B.ang - A.ang) * f };
    }
    function placeAt(x, y, P, ang = 0) {
      E.exp.setAttribute('transform', `translate(${n1(x)} ${n1(y)}) scale(${(G.ek * face).toFixed(3)} ${G.ek.toFixed(3)})`);
      E.eBody.setAttribute('transform', `translate(0 ${n1(P.dy)}) rotate(${n1(P.lean + ang * .35)} 0 -10) scale(1 ${P.sq.toFixed(3)})`);
      E.eLegF.setAttribute('transform', `rotate(${n1(P.lf)} 3 -16)`);
      E.eLegB.setAttribute('transform', `rotate(${n1(P.lb)} -3 -16)`);
      E.eArmF.setAttribute('transform', `rotate(${n1(P.af)} 2 -31)`);
      E.eArmB.setAttribute('transform', `rotate(${n1(P.ab)} 1 -31)`);
      // Arms reach longer when they go up, so the hands clear the big head.
      const ar = P.ar ?? 1;
      if (Math.abs(ar - armNow) > .01) {
        armNow = ar;
        [[E.eArmF, 2], [E.eArmB, 1]].forEach(([g, x]) => { g.firstElementChild.setAttribute('d', `M${x},-31 L${x},${n1(-31 + 12 * ar)}`); g.lastElementChild.setAttribute('cy', n1(-30.5 + 12 * ar)); });
      }
      E.eHead.setAttribute('transform', `rotate(${n1(P.hd)} 3 -36)`);
      E.eSweat.setAttribute('opacity', (P.sweat || 0) > .5 ? '1' : '0');
      if (P.eye !== eyeM) { E.eEye.innerHTML = mouseEye(P.eye); eyeM = P.eye; }
      pose = P;
    }
    function placeExp(u, P) { const f = feetAt(u); expU = u; placeAt(f.x, f.y, P, f.ang); }

    function setDragon(eye, mouth, lift) {
      if (eye && eye !== eyeNow) { E.dEye.innerHTML = dragonEye(eye); eyeNow = eye; }
      if (mouth && mouth !== mouthNow) { E.dMouth.innerHTML = dragonMouth(mouth); mouthNow = mouth; }
      if (lift != null) {
        awake = lift;
        E.head.setAttribute('transform', `rotate(${n1(-11 * lift)} ${PIVOT[0]} ${PIVOT[1]})`);
        E.cap.setAttribute('transform', `rotate(${n1(-14 * lift)} 432 204)`);
      }
    }
    const sleepEye = () => S.goal - S.count === 1 && S.rm ? 'peek' : 'sleep';
    function setAsleep(on) {
      E.zzz.style.display = on ? '' : 'none';
      E.bubble.style.display = on ? '' : 'none';
    }
    function setParty(on) {
      svg.querySelectorAll('.party').forEach(el => { el.getAnimations().forEach(a => a.cancel()); el.style.display = on ? '' : 'none'; });
      svg.querySelectorAll('#partyF > *').forEach(el => { el.style.display = ''; });
    }
    function setHeld(on) {
      E.eHeld.style.display = on ? '' : 'none';
      E.treasure.style.display = on ? 'none' : '';
    }
    function stopMotion() {
      if (mv) { mv.cancel(); mv = null; }
      if (lt) { lt.cancel(); lt = null; }
      clearTimeout(stirTo);
      [svg, cloud].forEach(r => r.getAnimations({ subtree: true }).forEach(a => { if (!(a instanceof CSSAnimation) && !(a instanceof CSSTransition)) a.cancel(); }));
      E.puffs.innerHTML = '';
    }
    function stopPeek() { clearInterval(peekT); clearTimeout(peekTo); peekT = peekTo = 0; }

    // ---- The words: the count on the floor, the sign, and the cloud ----
    function syncRow() {
      const atGoal = S.count === S.goal;
      countEl.hidden = atGoal;
      countEl.style.maxWidth = Math.max(40, G.tall ? G.w - G.gap * 4 : G.w - (G.btn + G.gap * 2) * 2) + 'px';
      countEl.textContent = t('of', { n: S.count, goal: S.goal });
      if (!atGoal) C.fit(countEl, Math.min(150, (G.tall ? G.rowH - G.btn - G.gap * 2 : G.rowH) * .76), 9);
    }
    function syncSign() {
      const show = S.count < S.goal && G.k >= .5;
      sign.hidden = !show;
      if (!show) return;
      const fs = clamp(G.k * 17, 12, 46);
      signText.textContent = t('sneakPastTheDragon.shh');
      sign.style.fontSize = fs + 'px';
      sign.style.height = (fs * 1.6) + 'px';
      signText.style.maxWidth = (fs * 6) + 'px';
      const top = Math.round(Math.max(10, Math.min(G.offY * .4, 140) + fs * .5));
      sign.style.top = top + 'px';
      sign.style.setProperty('--rope-h', (top + 2) + 'px');
      const sw = sign.offsetWidth;
      sign.style.left = clamp(G.offX + (START.x - X0) * G.k - sw / 2, 8, G.w - sw - 8) + 'px';
    }
    function cloudBox() {
      const side = 10, top = 6;
      const bottom = G.offY + 146 * G.k;
      return { left: side, top, width: G.w - side * 2, height: Math.max(26, bottom - top) };
    }
    function showCloud(on) {
      cloud.hidden = !on;
      C.banner(false);
      if (!on) { cloud.getAnimations().forEach(a => a.cancel()); return; }
      const b = cloudBox();
      Object.assign(cloud.style, { left: b.left + 'px', top: b.top + 'px', width: b.width + 'px', height: b.height + 'px' });
      cloudText.textContent = C.reward();
      const px = clamp(b.width * .08, 8, 70), py = clamp(b.height * .15, 7, 50);
      Object.assign(cloudText.style, { left: px + 'px', top: py + 'px', width: (b.width - px * 2) + 'px', height: (b.height - py * 2) + 'px' });
      const fs0 = Math.min(b.height * .36, b.width * .2, 150);
      // Too long for the cloud: the shell's banner has the reward.
      if (C.fit(cloudText, fs0, 9) < 12) { C.banner(true); cloud.hidden = true; return; }
      // The cloud hugs the words.
      const rg = document.createRange(); rg.selectNodeContents(cloudText);
      const tb = rg.getBoundingClientRect(), cb = cloud.getBoundingClientRect();
      const x0 = tb.left - cb.left, y0 = tb.top - cb.top, x1 = tb.right - cb.left, y1 = tb.bottom - cb.top, bw = b.width, bh = b.height;
      const mx = Math.min(x0, bw - x1), my = Math.min(y0, bh - y1), sw = clamp(Math.min(bw, bh) * .012, 1.5, 4);
      const ex = Math.min(mx, my * 1.6) * .32, ey = my * .3;
      const X0c = x0 - ex, X1c = x1 + ex, Y0c = y0 - ey, Y1c = y1 + ey, cw = X1c - X0c, ch = Y1c - Y0c;
      // The puffs stay inside the cloud's box, so wide words never push the cloud off the window or under the menu.
      const room = Math.max(1, Math.min(X0c, bw - X1c) - sw - 1);
      let rv = my * .62, ins = 0;
      if (rv > room) { ins = Math.min(rv - room, rv * .6); rv = Math.min(rv, room + ins); }
      const rs = Math.min(mx * .62, (y1 - y0) * .5 + ey, room / .8);
      const circ = [];
      const nT = Math.max(2, Math.round((cw - ins * 2) / Math.max(8, rv * 1.6)));
      for (let i = 0; i <= nT; i++) {
        const x = X0c + ins + (cw - ins * 2) * i / nT;
        circ.push([x, Y0c + rv * .15, rv * (i % 2 ? .82 : 1)]);
        circ.push([x, Y1c - rv * .15, rv * (i % 2 ? 1 : .8)]);
      }
      circ.push([X0c + rs * .2, (Y0c + Y1c) / 2, rs], [X1c - rs * .2, (Y0c + Y1c) / 2, rs]);
      const disc = (c, extra) => `<circle cx="${n1(c[0])}" cy="${n1(c[1])}" r="${n1(Math.max(1, c[2] + extra))}"/>`;
      cloudArt.setAttribute('viewBox', `0 0 ${n1(bw)} ${n1(bh)}`);
      cloudArt.innerHTML = `<g fill="var(--cloud-line)">${circ.map(c => disc(c, sw)).join('')}<rect x="${n1(X0c - sw)}" y="${n1(Y0c - sw)}" width="${n1(cw + sw * 2)}" height="${n1(ch + sw * 2)}" rx="${n1(rv)}"/></g>
        <g fill="var(--cloud)">${circ.map(c => disc(c, 0)).join('')}<rect x="${n1(X0c)}" y="${n1(Y0c)}" width="${n1(cw)}" height="${n1(ch)}" rx="${n1(rv)}"/></g>`;
    }
    // The dragon's nose, in window pixels, with its head lifted.
    function noseXY() {
      const a = -11 * awake * Math.PI / 180, dx = NOSE[0] - PIVOT[0], dy = NOSE[1] - PIVOT[1];
      const x = PIVOT[0] + dx * Math.cos(a) - dy * Math.sin(a), y = PIVOT[1] + dx * Math.sin(a) + dy * Math.cos(a);
      return { sx: x, sy: y, x: G.offX + (x - X0) * G.k, y: G.offY + y * G.k };
    }
    function cloudFromNose() {
      const n = noseXY(), cb = cloud.getBoundingClientRect(), wb = win.getBoundingClientRect();
      return { dx: n.x - (cb.left - wb.left + cb.width / 2), dy: n.y - (cb.top - wb.top + cb.height / 2) };
    }

    // ---- Drawing at rest ----
    function drawStatic() {
      stopMotion(); stopPeek();
      turn++;
      const atGoal = S.count === S.goal;
      face = 1;
      setPlates(S.count);
      setHeld(atGoal);
      placeExp(S.count, landPose(S.count));
      if (atGoal) setDragon('happy', 'smile', 1); else setDragon(sleepEye(), 'sleep', 0);
      setAsleep(!atGoal);
      setParty(atGoal);
      showCloud(atGoal);
      syncRow(); syncSign();
      if (S.goal - S.count === 1 && !S.rm) startPeek();
      if (atGoal) C.showAgain(0);
    }
    function layout(w, hh) {
      const cs = getComputedStyle(win), btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      let rowH = Math.round(Math.max(clamp(hh * .14, 18, 132), btn + 8));
      const pad = Math.round(clamp(hh * .015, 2, 10));
      let H = hh - rowH, tall = false;
      const k = Math.min(w / VW, (H - pad) / VH);
      // A tall window shares its spare room: cave above for the cloud, floor below for a big count.
      if (H - VH * k > rowH * 1.6 && hh > w * 1.2) { tall = true; rowH = Math.round((hh - VH * k - pad) * .45); H = hh - rowH; }
      G = { w, h: hh, rowH, H, k, tall, offX: (w - VW * k) / 2, offY: H - VH * k, btn, gap, ek: clamp(.56 / k, 1.12, 1.55) };
      svg.style.height = H + 'px';
      svg.setAttribute('viewBox', `${n1(X0 - G.offX / k)} ${n1(-G.offY / k)} ${n1(w / k)} ${n1(H / k)}`);
      row.style.height = rowH + 'px';
      row.style.paddingBottom = tall ? (btn + gap * 2) + 'px' : '0';
      win.style.setProperty('--btn-bottom', (tall ? gap : Math.max(2, (rowH - btn) / 2)) + 'px');
      build();
      drawStatic();
    }

    // ---- Sounds: soft, for a quiet room ----
    const tink = k => { C.snd.tone({ f: 620 * k, type: 'triangle', dur: .18, vol: .055 }); C.snd.tone({ f: 1240 * k, dur: .1, vol: .018, at: .01 }); C.snd.noise({ freq: 3000, q: 2.5, dur: .03, vol: .02 }); };
    const tonk = () => C.snd.tone({ f: 420, f2: 320, type: 'triangle', dur: .14, vol: .05 });
    const mumble = () => { C.snd.tone({ f: 150, f2: 115, type: 'sawtooth', lp: 380, dur: .55, vol: .06 }); C.snd.tone({ f: 128, f2: 160, type: 'sawtooth', lp: 380, dur: .4, vol: .05, at: .5 }); };
    const winkSnd = () => C.snd.bell(1568, { vol: .035, dur: .8 });
    const jingle = () => { for (let i = 0; i < 7; i++) C.snd.bell(1900 + (i * 397) % 1400, { at: i * .05, vol: .028, dur: .5 }); };
    const yawnSnd = () => { C.snd.tone({ f: 320, f2: 150, type: 'sawtooth', lp: 700, dur: 1, glide: .9, vol: .05, attack: .15 }); C.snd.noise({ type: 'lowpass', freq: 900, freq2: 300, dur: .9, vol: .03, attack: .2 }); };
    const chime = () => [784, 988, 1175, 1568].forEach((f, i) => C.snd.bell(f, { at: i * .11, vol: .05, dur: 1.4 }));
    const puffSnd = () => C.snd.noise({ type: 'lowpass', freq: 1400, freq2: 300, dur: .5, vol: .05, attack: .03 });
    const sniffSnd = () => C.snd.noise({ freq: 600, freq2: 2400, q: 1.5, dur: .4, vol: .05, attack: .1 });
    const whoosh = () => C.snd.noise({ freq: 400, freq2: 1600, q: .8, dur: .6, vol: .05, attack: .1 });
    const boing = () => C.snd.tone({ f: 260, f2: 520, dur: .2, vol: .06 });
    const plateTone = c => { const sp = spots[c]; tink(sp ? 1 + clamp((FL - sp.y) / 220, 0, .7) : 1.2); };

    // ---- Moving ----
    function moveTo(target, dur) {
      if (mv) mv.cancel();
      const from = expU, start = pose || landPose(S.count), land = landPose(target);
      if (S.rm || from === target) { placeExp(target, land); return Promise.resolve(true); }
      const dist = Math.abs(target - from);
      mv = C.tween(dur || Math.min(1500, 560 + (dist - 1) * 170), (e, k) => {
        const u = from + (target - from) * e;
        const ph = Math.abs(u - from) * Math.PI;
        const stride = mix(POSES.strideA, POSES.strideB, (1 - Math.cos(ph * 2)) / 2);
        const P = mix(mix(start, stride, smooth(0, .18, k)), land, smooth(.74, 1, k));
        placeExp(u, P);
      }, C.ease.inOut);
      return mv;
    }
    function poseTo(name, dur = 260) {
      if (mv) mv.cancel();
      const from = pose, to = POSES[name];
      if (S.rm) { placeExp(expU, to); return Promise.resolve(true); }
      mv = C.tween(dur, e => placeExp(expU, mix(from, to, e)), C.ease.out);
      return mv;
    }
    function liftTo(target, dur) {
      if (lt) lt.cancel();
      const from = awake;
      if (S.rm) { setDragon(null, null, target); return Promise.resolve(true); }
      lt = C.tween(dur, e => setDragon(null, null, from + (target - from) * e), C.ease.inOut);
      return lt;
    }
    // The dragon stirs as the mouse comes near.
    function stir(r) {
      if (S.rm) return;
      if (r === 3) {
        E.tailTip.style.transformBox = 'view-box'; E.tailTip.style.transformOrigin = '60px 268px';
        E.tailTip.animate([0, 14, -6, 12, -4, 0].map(d => ({ transform: `rotate(${d}deg)` })), { duration: 900, easing: 'ease-in-out' });
        C.snd.tone({ f: 300, f2: 360, type: 'triangle', dur: .12, vol: .03 });
      } else if (r === 2) {
        E.bubble.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.5)', offset: .5 }, { transform: 'scale(0)', opacity: 0 }], { duration: 320, easing: 'ease-in' });
        E.headNod.style.transformBox = 'view-box'; E.headNod.style.transformOrigin = `${PIVOT[0]}px ${PIVOT[1]}px`;
        E.headNod.animate([0, -4, 2, -1, 0].map(d => ({ transform: `rotate(${d}deg)` })), { duration: 900, delay: 200, easing: 'ease-in-out' });
        mumble();
        poseTo('eek', 200).then(ok => { if (!ok) return; const g = now(); stirTo = setTimeout(() => { if (g === now()) poseTo('shh', 400); }, 800); });
      }
    }
    // One step before the goal the dragon peeks at the class and winks, now and then.
    function startPeek() {
      stopPeek();
      const run = () => {
        if (S.rm || S.goal - S.count !== 1) return stopPeek();
        setDragon('peek');
        peekTo = setTimeout(() => {
          setDragon('wink', 'smile'); winkSnd();
          const st = document.createElementNS('http://www.w3.org/2000/svg', 'g');
          st.innerHTML = star4(458, 218, 6, '');
          E.headNod.appendChild(st);
          st.style.transformBox = 'fill-box'; st.style.transformOrigin = 'center';
          st.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1.4)', opacity: 1, offset: .4 }, { transform: 'scale(.6)', opacity: 0 }], { duration: 800, easing: 'ease-out' }).onfinish = () => st.remove();
          peekTo = setTimeout(() => setDragon('sleep', 'sleep'), 650);
        }, 1100);
      };
      peekT = setInterval(run, 6500);
      peekTo = setTimeout(run, 1500);
    }

    function step(o) {
      stopPeek();
      clearTimeout(stirTo);
      if (lt) { lt.cancel(); lt = null; }
      const r = S.goal - S.count;
      syncRow(); syncSign();
      setDragon(sleepEye(), 'sleep', 0);
      setAsleep(true);
      if (o.dir < 0) setPlates(S.count);
      if (S.rm) {
        setPlates(S.count);
        placeExp(S.count, landPose(S.count));
        if (o.dir > 0) plateTone(S.count); else tonk();
        return;
      }
      const g = now();
      if (o.dir > 0) C.snd.noise({ freq: 1800, q: 2, dur: .04, vol: .015 }); else tonk();
      C.busy(Math.min(1500, 560 + (Math.abs(S.count - expU) - 1) * 170) + 80);
      moveTo(S.count).then(ok => {
        if (!ok || g !== now()) return;
        if (o.dir > 0) { setPlates(S.count, S.count); plateTone(S.count); stir(r); }
        if (r === 1) startPeek();
      });
    }
    async function finale() {
      const g = now();
      stopPeek(); clearTimeout(stirTo);
      setPlates(S.count);
      syncRow(); syncSign();
      if (S.rm) { drawStatic(); chime(); C.showAgain(0); return; }
      C.busy(4600);
      setDragon('sleep', 'sleep', 0);
      face = 1;
      // The mouse leaps off the dragon's head onto the gold.
      const ok = await moveTo(S.goal, 820);
      if (!ok || g !== now()) return;
      jingle();
      setHeld(true);
      E.eHeld.style.transformBox = 'fill-box'; E.eHeld.style.transformOrigin = '50% 100%';
      E.eHeld.animate([{ transform: 'translate(8px, 52px) scale(.5)' }, { transform: 'translate(0, -8px) scale(1.2)', offset: .65 }, { transform: 'none' }], { duration: 480, easing: 'ease-out' });
      poseTo('cheer', 300);
      await sleep(650); if (g !== now()) return;
      // The jingle wakes the dragon. A big yawn, eyes shut.
      setAsleep(false);
      setDragon('sleep', 'yawn');
      liftTo(.55, 520);
      yawnSnd();
      poseTo('eek', 220);
      await sleep(950); if (g !== now()) return;
      setDragon('awake', 'sleep'); liftTo(1, 300);
      await sleep(520); if (g !== now()) return;
      // A grin, and it puffs the reward in a cloud.
      setDragon('happy', 'smile');
      poseTo('cheer', 260);
      setParty(true);
      const heartEl = svg.querySelector('#partyF .heartF');
      svg.querySelectorAll('#partyF .twinkle, #partyF .heartF').forEach(el => el.style.display = 'none');
      puffSnd();
      const n = noseXY();
      for (let i = 0; i < 4; i++) {
        const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        c.setAttribute('cx', n1(n.sx)); c.setAttribute('cy', n1(n.sy)); c.setAttribute('r', String(5 + i * 2));
        c.setAttribute('fill', 'var(--cloud)'); c.setAttribute('stroke', 'var(--cloud-line)'); c.setAttribute('stroke-width', '1.5');
        E.puffs.appendChild(c);
        c.animate([{ transform: 'translate(0,0) scale(.3)', opacity: 0 }, { transform: `translate(${-14 - i * 22}px, ${-20 - i * 18}px) scale(1)`, opacity: 1, offset: .5 }, { transform: `translate(${-30 - i * 40}px, ${-50 - i * 30}px) scale(1.4)`, opacity: 0 }],
          { duration: 800, delay: i * 90, easing: 'ease-out', fill: 'both' }).onfinish = () => c.remove();
      }
      coinsFly();
      await sleep(260); if (g !== now()) return;
      showCloud(true);
      const d = cloudFromNose();
      if (!cloud.hidden) cloud.animate([{ transform: `translate(${d.dx}px, ${d.dy}px) scale(.08)`, opacity: 0 }, { transform: `translate(${d.dx * .25}px, ${d.dy * .25}px) scale(.7)`, opacity: 1, offset: .5 }, { transform: 'none', opacity: 1 }],
        { duration: 820, easing: 'cubic-bezier(.3,.7,.4,1)' });
      chime();
      await sleep(500); if (g !== now()) return;
      svg.querySelectorAll('#partyF .twinkle').forEach((el, i) => { el.style.display = ''; el.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1.5)', opacity: 1, offset: .5 }, { transform: 'scale(.8)', opacity: .8 }], { duration: 600, delay: i * 50, easing: 'ease-out', fill: 'backwards' }); });
      if (heartEl) { heartEl.style.display = ''; heartEl.animate([{ transform: 'translateY(16px) scale(0)', opacity: 0 }, { transform: 'translateY(-6px) scale(1.3)', opacity: 1, offset: .6 }, { transform: 'none' }], { duration: 600, easing: 'ease-out' }); }
      C.showAgain(350);
    }
    function coinsFly() {
      svg.querySelectorAll('[data-c]').forEach((g, i) => {
        const [x, y] = COINS[+g.dataset.c], el = g.firstElementChild, dx = 531 - x, dy = 236 - y, up = 60 + (i * 37) % 50;
        el.animate([{ transform: `translate(${dx}px, ${dy}px) scale(.6)`, opacity: 0 }, { transform: `translate(${dx * .5}px, ${dy * .5 - up}px) rotate(200deg) scale(1)`, opacity: 1, offset: .5 }, { transform: 'none' }],
          { duration: 700 + (i * 53) % 200, delay: i * 40, easing: 'cubic-bezier(.3,.5,.6,1)', fill: 'backwards' });
      });
      const snout = svg.querySelector('#headNod .party .cIn');
      if (snout) snout.animate([{ transform: 'translate(50px, 20px) scale(.5)', opacity: 0 }, { transform: 'translate(20px, -60px) rotate(260deg)', opacity: 1, offset: .55 }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.3,.5,.6,1)', fill: 'backwards' });
    }
    // Back from the goal: the dragon dozes off again and the treasure goes back on the pile.
    function unFinale() {
      stopMotion(); stopPeek();
      showCloud(false); setParty(false); setHeld(false); setAsleep(true);
      setPlates(S.count);
      syncRow(); syncSign();
      face = 1;
      if (S.rm) { setDragon(sleepEye(), 'sleep', 0); placeExp(S.count, landPose(S.count)); tonk(); return; }
      const g = now();
      setDragon('sleep', 'sleep');
      liftTo(0, 420);
      tonk();
      C.busy(760);
      moveTo(S.count, 680).then(ok => { if (ok && g === now()) startPeek(); });
    }
    // Sneak again: the dragon sniffs its cloud back in and dozes off. The mouse leaps home. A new treasure appears.
    async function againAnim() {
      const g = now();
      stopPeek(); clearTimeout(stirTo);
      if (mv) { mv.cancel(); mv = null; }
      syncRow(); syncSign();
      E.treasure.innerHTML = treasureSvg(treasure);
      if (S.rm) { drawStatic(); boing(); return; }
      C.busy(2000);
      if (!cloud.hidden) {
        const d = cloudFromNose();
        cloud.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${d.dx}px, ${d.dy}px) scale(.05)`, opacity: .3 }], { duration: 480, easing: 'cubic-bezier(.6,0,.9,.5)', fill: 'forwards' });
        sniffSnd();
      }
      svg.querySelectorAll('.party').forEach(el => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }));
      await sleep(480); if (g !== now()) return;
      cloud.getAnimations().forEach(a => a.cancel());
      showCloud(false); setParty(false);
      setDragon('sleep', 'yawn');
      liftTo(0, 650);
      setHeld(false);
      E.treasure.style.display = 'none';
      E.eHeld.innerHTML = treasureSvg(treasure);
      // A big leap home, right over the dragon.
      face = -1; whoosh(); setPlates(0);
      const A = feetAt(S.goal), B = spots[0], P0 = pose;
      expU = 0;
      mv = C.tween(950, (e, k) => {
        const x = A.x + (B.x - A.x) * e, y = A.y + (B.y - A.y) * e - 190 * Math.sin(Math.PI * e);
        placeAt(x, y, mix(mix(P0, POSES.leap, smooth(0, .2, k)), POSES.peek, smooth(.8, 1, k)));
      }, C.ease.inOut);
      const ok = await mv;
      if (!ok || g !== now()) return;
      face = 1;
      setDragon('sleep', 'sleep');
      drawStatic();
      E.treasure.style.transformBox = 'fill-box'; E.treasure.style.transformOrigin = '50% 100%';
      E.treasure.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.25)', offset: .6 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
      boing();
    }

    return {
      round() { treasure = C.pick('treasure', TREASURES); },
      layout,
      render(o) {
        if (o.reason === 'again') { againAnim(); return; }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { finale(); return; }
        if (o.dir < 0 && o.from === S.goal) { unFinale(); return; }
        // A tap in the middle of the payoff or the leap home starts from a calm scene.
        if (face < 0 || awake > 0 || !cloud.hidden || E.eHeld.style.display !== 'none') { stopMotion(); face = 1; setDragon(null, null, 0); showCloud(false); setParty(false); setHeld(false); }
        step(o);
      },
      bump(dir) {
        if (S.rm) return;
        if (dir > 0 && S.count === S.goal) {
          E.headNod.style.transformBox = 'view-box'; E.headNod.style.transformOrigin = `${PIVOT[0]}px ${PIVOT[1]}px`;
          E.headNod.animate([0, -5, 3, -2, 0].map(d => ({ transform: `rotate(${d}deg)` })), { duration: 700, easing: 'ease-in-out' });
          E.eBody.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-10px)' }, { transform: 'translateY(0)' }], { duration: 420, easing: 'ease-out', composite: 'add' });
          jingle();
        } else if (dir < 0 && S.count === 0) {
          E.eBody.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(12px)' }, { transform: 'translateY(0)' }], { duration: 520, easing: 'ease-in-out', composite: 'add' });
        }
      },
      theme() { if (!cloud.hidden) showCloud(true); },
      motion() { drawStatic(); },
      state() {
        const ex = E.exp ? E.exp.getBoundingClientRect() : null, wb = win.getBoundingClientRect();
        const f = feetAt(expU), sp = spots[Math.min(S.count, spots.length - 1)];
        const px = (x, y) => [Math.round((G.offX + (x - X0) * G.k) * 10) / 10, Math.round((G.offY + y * G.k) * 10) / 10];
        return {
          u: Math.round(expU * 1000) / 1000, awake: Math.round(awake * 100) / 100, eye: eyeNow, mouth: mouthNow, cloud: !cloud.hidden,
          lit: svg.querySelectorAll('.pl.on').length, plates: svg.querySelectorAll('.pl').length,
          held: E.eHeld ? E.eHeld.style.display !== 'none' : false, treasure, face, k: Math.round(G.k * 1000) / 1000, ek: G.ek,
          exp: ex ? [ex.left - wb.left, ex.top - wb.top, ex.right - wb.left, ex.bottom - wb.top].map(Math.round) : null,
          sign: !sign.hidden, zzz: E.zzz ? E.zzz.style.display !== 'none' : false, mouseEye: eyeM, tall: G.tall,
          feet: px(f.x, f.y), spot: px(sp.x, sp.y), countFs: parseFloat(countEl.style.fontSize) || 0
        };
      }
    };
  }
});
