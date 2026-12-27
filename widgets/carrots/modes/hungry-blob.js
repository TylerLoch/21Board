/*
 * Hungry blob.
 * A see-through jelly blob sits on a plate inside a dotted outline: the size it wants to be.
 * Each tap, an odd snack flies in from the side (a sock, a rubber duck, a tiny Saturn, a pickle, a light bulb...).
 * The blob leans, catches it with a gloop, and grows one notch. Everything it eats stays visible inside the jelly.
 * At the goal it fills the outline, and the outline turns gold. Then the class's pick:
 * Burp: a rumble, a big jelly bubble burps out with the sock inside, it pops, and the sock lands on the plate.
 * The sock is always the first snack, so next round it hops right back in.
 * Split: the blob stretches, pinches, and splits in two like a cell. The new one opens its eyes. They hop.
 */
Carrots.mode({
  key: 'hungry-blob',
  again: 'hungryBlob.again',
  css: `
    /* ---- Hungry blob ---- */
    :root {
      --wall-1: #fff6ea; --wall-2: #ffe8d4; --wall-dot: rgba(255, 150, 100, .16);
      --cloth: #f4f9ff; --ging: rgba(70, 140, 225, .26); --lip: rgba(40, 70, 120, .16);
      --plate-1: #ffffff; --plate-2: #eef1f6; --plate-rim: #d7dce6; --shadow: rgba(30, 40, 70, .12);
      --hem: #2f6fb8; --hem-ink: #ffffff; --goal-line: #7d6c90; --gold: #f2b100;
      --say: #45255f; --say-sh: rgba(255, 196, 70, .95); --face-ink: #2a1d33; --stink: #7fae3a;
    }
    :root[data-dark="1"] {
      --wall-1: #2a2740; --wall-2: #1c1a2b; --wall-dot: rgba(255, 255, 255, .045);
      --cloth: #263049; --ging: rgba(110, 160, 255, .2); --lip: rgba(0, 0, 0, .35);
      --plate-1: #d9dde8; --plate-2: #bcc2d2; --plate-rim: #9aa1b4; --shadow: rgba(0, 0, 0, .35);
      --hem: #1a2b48; --hem-ink: #e9f1ff; --goal-line: #b6abd2; --gold: #ffc93c;
      --say: #fff1d8; --say-sh: rgba(150, 95, 255, .7); --stink: #a5d86a;
    }
    #win { background: var(--hem); }
    #scene { position: absolute; left: 0; right: 0; top: 0; }
    #art { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
    #row { position: absolute; left: 0; right: 0; bottom: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
    #count {
      box-sizing: border-box; height: 100%; display: flex; align-items: center; justify-content: center; white-space: nowrap;
      overflow: hidden; font-weight: 800; color: var(--hem-ink); font-variant-numeric: tabular-nums; letter-spacing: -.01em;
    }
    #say {
      position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center; text-align: center; text-wrap: balance;
      overflow: hidden; font-weight: 900; color: var(--say); text-shadow: 0 .06em 0 var(--say-sh); pointer-events: none; line-height: 1.1;
    }
    #say[hidden], #count[hidden] { display: none; }
    #say.pop { animation: sayIn .6s cubic-bezier(.2, .9, .3, 1.35) both; }
    @keyframes sayIn { from { opacity: 0; transform: scale(.5) translateY(30%); } to { opacity: 1; transform: none; } }
  
    /* The jelly: a see-through back, the snacks, a thin tint in front, a rim, a shine, and a face. */
    #backL { opacity: .72; }
    #backL path { fill: var(--j-body); }
    #backL ellipse { fill: var(--j-light); opacity: .6; }
    #frontL { opacity: .3; }
    #frontL path { fill: var(--j-body); }
    #rims path { fill: none; stroke: var(--j-rim); stroke-linejoin: round; opacity: .9; }
    #shadows ellipse { fill: var(--j-deep); opacity: .3; }
    .g-arc { fill: none; stroke: #fff; stroke-linecap: round; opacity: .78; }
    .g-dot { fill: #fff; opacity: .85; }
    .g-bub { fill: rgba(255, 255, 255, .2); stroke: rgba(255, 255, 255, .75); }
    .ew { fill: #fff; stroke: var(--face-ink); }
    .pu { fill: var(--face-ink); }
    .sh { fill: #fff; }
    .hap { fill: none; stroke: var(--face-ink); stroke-linecap: round; }
    .ck { fill: var(--j-cheek); }
    .mo { fill: #4a1838; }
    .tongue { fill: #ff7d9c; }
    .gl { fill: none; stroke: var(--goal-line); stroke-linecap: round; }
    .gl.dots { animation: ants 2.6s linear infinite; }
    .gl.near { stroke: var(--gold); animation: ants 1.3s linear infinite, near 1.1s ease-in-out infinite alternate; }
    .gl.done { stroke: var(--gold); }
    .twk { fill: var(--gold); transform-box: fill-box; transform-origin: center; animation: twinkle 2.2s ease-in-out infinite; }
    @keyframes twinkle { 0%, 100% { transform: scale(.55); opacity: .6; } 50% { transform: scale(1); opacity: 1; } }
    @keyframes ants { to { stroke-dashoffset: calc(var(--dp, 16) * -1px); } }
    @keyframes near { from { opacity: .5; } to { opacity: 1; } }
    .bubF { fill: var(--j-light); opacity: .42; }
    .bubE { fill: none; stroke: var(--j-rim); opacity: .8; }
    .bubH { fill: none; stroke: #fff; stroke-linecap: round; opacity: .9; }
    .stink { fill: none; stroke: var(--stink); stroke-linecap: round; transform-box: fill-box; transform-origin: 50% 100%; animation: stink 2.4s ease-in-out infinite; }
    @keyframes stink { 0% { transform: translateY(0) scaleY(.85); opacity: 0; } 30% { opacity: .9; } 100% { transform: translateY(-35%) scaleY(1.05); opacity: 0; } }
  
    /* Idle life: the jelly breathes, the snacks drift, the eyes blink. */
    #blob.breathe { transform-box: fill-box; transform-origin: 50% 100%; animation: breathe 2.8s ease-in-out infinite alternate; }
    @keyframes breathe { from { transform: scale(1, 1); } to { transform: scale(1.012, .986); } }
    .bob { transform-box: fill-box; transform-origin: center; animation: bob 3s ease-in-out infinite alternate; }
    @keyframes bob { from { transform: translateY(-4%) rotate(-6deg); } to { transform: translateY(4%) rotate(6deg); } }
    .eyeO { transform-box: fill-box; transform-origin: center; animation: blink 5.4s infinite; }
    .eyeO + .eyeO { animation-delay: .04s; }
    @keyframes blink { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(.1); } }
    body.rm #blob.breathe, body.rm .bob, body.rm .eyeO, body.rm .gl, body.rm .stink, body.rm .twk, body.rm #say.pop { animation: none; }
    body.rm .stink { opacity: .8; }
  `,
  html: `
    <div id="scene"><svg id="art" aria-hidden="true"></svg></div>
    <div id="say" hidden></div>
    <div id="row"><div id="count"></div></div>
  `,
  start(C) {
    'use strict';
    const { S, t, clamp } = C;
    const NS = 'http://www.w3.org/2000/svg';
    const mk = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs || {}) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
    const f2 = v => Math.round(v * 100) / 100;
    const setA = (el, o) => { for (const k in o) el.setAttribute(k, typeof o[k] === 'number' ? f2(o[k]) : o[k]); };
    const lerp = (a, b, k) => a + (b - a) * k;
    const sstep = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
    const bez = (a, b, c, k) => [(1 - k) * (1 - k) * a[0] + 2 * (1 - k) * k * b[0] + k * k * c[0], (1 - k) * (1 - k) * a[1] + 2 * (1 - k) * k * b[1] + k * k * c[1]];

    // The scene, in its own units: the plate's center is x 200, the blob stands on y 262, full size is 116 wide each way.
    const CX = 200, BASE = 262, RF = 116, R0 = RF * .42, ROT_PLATE = -76, VB_T = 32, VB_B = 300;

    // ---- The snacks. Each is drawn in a 100-unit box around (0, 0) with a dark outline, so it reads through the jelly. ----
    const INK = '#2b2233';
    const st = (w = 5) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
    const ring = (r1, r2) => `M${-r1},0 a${r1},${r1} 0 1,0 ${2 * r1},0 a${r1},${r1} 0 1,0 ${-2 * r1},0 Z M${-r2},0 a${r2},${r2} 0 1,1 ${2 * r2},0 a${r2},${r2} 0 1,1 ${-2 * r2},0 Z`;
    const SOCK = 'M-16,-40 H16 V4 C16,10 22,13 33,17 C50,23 50,42 33,44 H-6 C-21,44 -27,33 -22,21 L-16,4 Z';
    const SN = {
      sock: () => `<path d="${SOCK}" fill="#ffffff"/><path d="M-16,-28 H16 M-16,-14 H16 M-16,0 H16" stroke="#e8434f" stroke-width="7"/>
        <path d="M27,15.5 C47,21 49,41 33,44 C29,35 29,24 27,15.5 Z M-6,44 C-21,44 -27,33 -22,21 C-15,27 -11,36 -6,44 Z" fill="#e8434f"/>
        <path d="${SOCK}" fill="none" ${st()}/><rect x="-19" y="-48" width="38" height="11" rx="3" fill="#ffffff" ${st()}/>`,
      duck: () => `<path d="M38,8 L50,-8 L46,24 Z" fill="#ffd23f" ${st()}/><ellipse cx="6" cy="18" rx="40" ry="24" fill="#ffd23f" ${st()}/>
        <path d="M-2,14 C10,28 28,26 34,12 C22,17 10,15 -2,14 Z" fill="#f2b000"/>
        <circle cx="-16" cy="-14" r="20" fill="#ffd23f" ${st()}/><path d="M-33,-12 L-50,-5 L-33,1 Z" fill="#ff8c1a" ${st(4)}/>
        <circle cx="-20" cy="-18" r="4.6" fill="${INK}"/><circle cx="-18.6" cy="-19.6" r="1.6" fill="#fff"/>`,
      donut: () => `<path d="${ring(42, 13)}" fill="#e3a65c" fill-rule="evenodd" ${st()}/><path d="${ring(35, 16)}" fill="#ff8ac0" fill-rule="evenodd"/>
        <g stroke-width="4.5" stroke-linecap="round"><path d="M-20,-18 l6,-4" stroke="#ffffff"/><path d="M8,-26 l7,2" stroke="#ffe14d"/><path d="M24,-8 l2,7" stroke="#6ad1ff"/>
        <path d="M18,18 l-6,5" stroke="#ffffff"/><path d="M-6,26 l-7,-2" stroke="#7be07b"/><path d="M-26,8 l-2,-7" stroke="#ffe14d"/><path d="M-4,-28 l3,5" stroke="#6ad1ff"/></g>`,
      pickle: () => `<g transform="rotate(30)"><path d="M0,-46 C16,-46 21,-24 21,0 C21,26 15,46 0,46 C-15,46 -21,26 -21,0 C-21,-24 -16,-46 0,-46 Z" fill="#6aa83a" ${st()}/>
        <g fill="#4a8424"><circle cx="-8" cy="-26" r="3.4"/><circle cx="8" cy="-12" r="3.4"/><circle cx="-6" cy="4" r="3.4"/><circle cx="9" cy="20" r="3.4"/><circle cx="-5" cy="32" r="3"/></g>
        <path d="M-11,-30 C-14,-10 -14,10 -10,26" stroke="#b5e07a" stroke-width="5" fill="none" stroke-linecap="round"/></g>`,
      pencil: () => `<g transform="rotate(38)"><rect x="-11" y="-30" width="22" height="56" fill="#ffc83d" ${st()}/><path d="M-3.6,-28 V24 M3.6,-28 V24" stroke="#eba21f" stroke-width="2.6"/>
        <path d="M-11,26 L0,48 L11,26 Z" fill="#f6d2a2" ${st()}/><path d="M-4.6,38.5 L0,48 L4.6,38.5 Z" fill="${INK}"/>
        <rect x="-11" y="-39" width="22" height="9" fill="#c3ccd6" ${st()}/><path d="M-11,-39 V-44 C-11,-51 11,-51 11,-44 V-39 Z" fill="#ff8fb1" ${st()}/></g>`,
      bulb: () => `<path d="M-13,14 C-13,3 -30,-6 -30,-22 C-30,-39 -16,-48 0,-48 C16,-48 30,-39 30,-22 C30,-6 13,3 13,14 Z" fill="#fff3a0" ${st()}/>
        <path d="M-8,12 L-6,-12 L-2,-4 L2,-12 L6,-4 L8,12" fill="none" stroke="#f0a020" stroke-width="3" stroke-linejoin="round"/>
        <path d="M-19,-29 C-19,-37 -11,-41 -5,-41" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>
        <rect x="-14" y="14" width="28" height="22" rx="3" fill="#b8c2cc" ${st()}/><path d="M-14,21 H14 M-14,28 H14" stroke="${INK}" stroke-width="3"/><path d="M-7,36 H7 L4,44 H-4 Z" fill="${INK}"/>`,
      saturn: () => `<g transform="rotate(-18)"><path d="M-48,0 A48,13 0 0 1 48,0" fill="none" stroke="${INK}" stroke-width="12"/><path d="M-48,0 A48,13 0 0 1 48,0" fill="none" stroke="#f1d58a" stroke-width="6"/>
        <circle r="27" fill="#f4a259" ${st()}/><path d="M-25,-8 C-10,-4 10,-4 25,-8 M-24,9 C-10,13 10,13 24,9" stroke="#d9783a" stroke-width="5" fill="none"/>
        <path d="M48,0 A48,13 0 0 1 -48,0" fill="none" stroke="${INK}" stroke-width="12"/><path d="M48,0 A48,13 0 0 1 -48,0" fill="none" stroke="#f1d58a" stroke-width="6"/></g>`,
      cupcake: () => `<path d="M-27,2 H27 L20,42 H-20 Z" fill="#5ab8e8" ${st()}/><path d="M-13,6 L-10,38 M0,6 V38 M13,6 L10,38" stroke="#3a8fc0" stroke-width="3"/>
        <path d="M-32,4 C-42,-8 -30,-22 -20,-17 C-18,-34 4,-38 9,-24 C18,-34 40,-24 32,-10 C42,-4 38,8 28,5 Z" fill="#ff9cc8" ${st()}/>
        <path d="M-18,-6 C-8,-2 4,-4 14,-10" stroke="#ffd3e6" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path d="M6,-34 C8,-42 12,-46 18,-48" stroke="${INK}" stroke-width="3" fill="none"/><circle cx="5" cy="-31" r="9" fill="#e8434f" ${st(4)}/>`,
      key: () => `<rect x="-8" y="-6" width="54" height="12" rx="3" fill="#f2c230" ${st()}/><path d="M30,6 h7 v12 h-7 Z M40,6 h6 v9 h-6 Z" fill="#f2c230" ${st(4)}/>
        <g transform="translate(-24 0)"><path d="${ring(19, 7)}" fill="#f2c230" fill-rule="evenodd" ${st()}/></g><path d="M-36,-8 C-33,-14 -27,-16 -22,-15" stroke="#fff3b8" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
      cactus: () => `<path d="M-10,-4 H-20 C-27,-4 -29,-10 -29,-15 V-25 C-29,-32 -19,-32 -19,-25 V-14 H-10 Z" fill="#4caf50" ${st()}/>
        <path d="M10,2 H20 C27,2 29,-4 29,-9 V-19 C29,-26 19,-26 19,-19 V-8 H10 Z" fill="#4caf50" ${st()}/>
        <path d="M-11,-30 C-11,-44 11,-44 11,-30 V14 H-11 Z" fill="#4caf50" ${st()}/><path d="M-4,-30 V8 M4,-24 V10" stroke="#2f8a36" stroke-width="2.6"/>
        <circle cx="0" cy="-41" r="6.5" fill="#ff6fa8" ${st(3.5)}/>
        <path d="M-24,14 H24 L19,46 H-19 Z" fill="#d9784a" ${st()}/><rect x="-28" y="8" width="56" height="11" rx="3" fill="#e8925f" ${st()}/>`,
      clock: () => `<path d="M-24,32 L-31,44 M24,32 L31,44" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
        <circle cx="-22" cy="-29" r="11" fill="#ffd23f" ${st()}/><circle cx="22" cy="-29" r="11" fill="#ffd23f" ${st()}/>
        <circle cy="5" r="34" fill="#ef5350" ${st()}/><circle cy="5" r="25" fill="#fff" ${st(3)}/>
        <path d="M0,5 V-11 M0,5 L11,11" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/><circle cy="5" r="3.5" fill="${INK}"/>`,
      pizza: () => `<path d="M0,46 L-34,-28 C-14,-40 14,-40 34,-28 Z" fill="#ffd45c" ${st()}/>
        <path d="M-34,-28 C-14,-40 14,-40 34,-28 L29,-17 C12,-27 -12,-27 -29,-17 Z" fill="#e3a052" ${st()}/>
        <g fill="#d9483b"><circle cx="-8" cy="-6" r="7"/><circle cx="10" cy="4" r="6.5"/><circle cx="-1" cy="22" r="5.5"/></g>`,
      taco: () => `<path d="M-40,-4 C-34,-18 -24,-10 -18,-20 C-10,-10 -2,-22 6,-12 C14,-22 22,-10 30,-18 C36,-10 42,-12 42,-4 Z" fill="#62c34a" ${st()}/>
        <circle cx="-20" cy="-10" r="6" fill="#e8434f" ${st(3)}/><circle cx="12" cy="-12" r="6" fill="#e8434f" ${st(3)}/>
        <path d="M-44,-4 A44,44 0 0 0 44,-4 Z" fill="#f6c64f" ${st()}/><g fill="#e2a531"><circle cx="-18" cy="10" r="3"/><circle cx="6" cy="22" r="3"/><circle cx="22" cy="6" r="3"/></g>`,
      cheese: () => `<path d="M-46,30 L44,30 L38,-30 Z" fill="#ffd54a" ${st()}/><g fill="#e8b630"><circle cx="12" cy="14" r="6.5"/><circle cx="30" cy="-6" r="4.5"/><circle cx="-14" cy="22" r="4"/><circle cx="32" cy="20" r="3.5"/></g>`,
      banana: () => `<path d="M-44,-18 C-36,22 22,40 46,8 C47,4 43,0 39,4 C18,24 -22,14 -32,-20 Z" fill="#ffe066" ${st()}/>
        <path d="M-30,-6 C-18,14 14,22 34,8" stroke="#f2c230" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M-44,-18 L-41,-27 L-32,-20" fill="#7a5a2a" ${st(4)}/>`,
      teapot: () => `<path d="M-30,4 C-50,0 -50,26 -30,26" fill="none" stroke="${INK}" stroke-width="12"/><path d="M-30,4 C-50,0 -50,26 -30,26" fill="none" stroke="#5aa9e6" stroke-width="5"/>
        <path d="M26,12 C40,10 42,-6 50,-12" fill="none" stroke="${INK}" stroke-width="14" stroke-linecap="round"/><path d="M26,12 C40,10 42,-6 50,-12" fill="none" stroke="#5aa9e6" stroke-width="7" stroke-linecap="round"/>
        <ellipse cy="12" rx="32" ry="26" fill="#5aa9e6" ${st()}/><path d="M-18,-12 C-12,-24 12,-24 18,-12 Z" fill="#3f8fd0" ${st()}/><circle cy="-24" r="5" fill="#3f8fd0" ${st(4)}/>
        <path d="M-24,10 C-20,0 -10,-6 0,-6" stroke="#cfe9ff" stroke-width="4" fill="none" stroke-linecap="round"/>`,
      book: () => `<rect x="-30" y="-40" width="60" height="80" rx="5" fill="#e74c3c" ${st()}/><rect x="20" y="-36" width="7" height="72" fill="#fff6e0"/>
        <rect x="-18" y="-24" width="30" height="9" rx="2" fill="#ffd23f"/><path d="M-18,-4 H10 M-18,7 H4" stroke="#ffc9bf" stroke-width="4" stroke-linecap="round"/>`,
      die: () => `<g transform="rotate(14)"><rect x="-32" y="-32" width="64" height="64" rx="12" fill="#ffffff" ${st()}/>
        <g fill="${INK}"><circle cx="-15" cy="-15" r="6"/><circle cx="15" cy="-15" r="6"/><circle r="6"/><circle cx="-15" cy="15" r="6"/><circle cx="15" cy="15" r="6"/></g></g>`,
      broccoli: () => `<path d="M-9,4 L-13,44 H13 L9,4 Z" fill="#a5d66b" ${st()}/>
        <g fill="#3f9a3a"><circle cx="-22" cy="-4" r="16" ${st()}/><circle cx="22" cy="-4" r="16" ${st()}/><circle cx="-11" cy="-26" r="15" ${st()}/><circle cx="12" cy="-26" r="15" ${st()}/><circle cx="0" cy="-10" r="17" ${st()}/></g>`
    };
    const KINDS = Object.keys(SN).filter(k => k !== 'sock');

    const FLAVORS = {
      lime: { body: '#86dc5c', rim: '#3a8a26', light: '#dafbc0', deep: '#3f9c2a', cheek: '#ff8fa0' },
      cherry: { body: '#ff6b81', rim: '#b51d3c', light: '#ffd3da', deep: '#c22a46', cheek: '#ffd18f' },
      berry: { body: '#5cb6ff', rim: '#1d5fb3', light: '#d3ecff', deep: '#2a6fc0', cheek: '#ff9fc0' },
      grape: { body: '#b48cff', rim: '#5f30bd', light: '#ebdfff', deep: '#6a3fc4', cheek: '#ff9fc0' }
    };

    const $ = id => document.getElementById(id);
    const win = $('win'), scene = $('scene'), art = $('art'), countEl = $('count'), sayEl = $('say'), row = $('row');
    let G = { w: 0, h: 0, scale: 1, vx0: 0, vy0: 0, vw: 300, vh: 300, rowH: 40, btn: 40, gap: 8, plateRx: 168 };
    const split = C.opt('ending') === 'split';
    let order = [], rots = [], SL = { pts: [], s: .3 }, SL2 = { pts: [], s: .3 }, snk = [];
    let P = { lobes: [], neck: 0, splitK: 0, mono: null };
    let sayOn = false, naming = false, fresh = false;   // naming: what the blob says first, and then the reward
    let runs = [], finish = null, token = 0;
    // The sock it burped up last round waits on the plate, and hops right back in.
    const leftover = () => !split && C.round() > 0;
    const E = {};

    const lobe = (cx, R) => ({ cx, R, sx: 1, sy: 1, lean: 0, lift: 0, wob: 0, wt: 0, face: 1, eyePop: 1, mood: 'open', mouth: 0, mouthK: 1, cheek: .35, lookX: 0, lookY: 0, gk: 0, gt: 0 });
    const Rof = n => R0 + (RF - R0) * clamp(n, 0, S.goal) / S.goal;

    // ---- Building the picture ----
    function build() {
      art.innerHTML = `<defs>
          <linearGradient id="wallG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--wall-1)"/><stop offset="1" style="stop-color:var(--wall-2)"/></linearGradient>
          <pattern id="dotsP" width="34" height="34" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r="3.4" style="fill:var(--wall-dot)"/><circle cx="25" cy="25" r="3.4" style="fill:var(--wall-dot)"/></pattern>
          <pattern id="gingP" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="scale(1 .55)"><rect width="26" height="26" style="fill:var(--cloth)"/><rect width="13" height="26" style="fill:var(--ging)"/><rect width="26" height="13" style="fill:var(--ging)"/></pattern>
          <radialGradient id="plateG" cx="50%" cy="40%" r="60%"><stop offset="0" style="stop-color:var(--plate-1)"/><stop offset="1" style="stop-color:var(--plate-2)"/></radialGradient>
          <clipPath id="bodyClip"><path id="clip0"/><path id="clip1"/><path id="clipN"/></clipPath>
        </defs>
        <rect id="wall" fill="url(#wallG)"/><rect id="wallDots" fill="url(#dotsP)"/>
        <rect id="table" fill="url(#gingP)"/><rect id="tableLip" style="fill:var(--lip)"/>
        <g id="plate"><ellipse id="plSh" style="fill:var(--shadow)"/><ellipse id="plRim" style="fill:var(--plate-rim)"/><ellipse id="plTop" fill="url(#plateG)"/></g>
        <path id="goalLine" class="gl dots"/><g id="stars"></g>
        <g id="blob" class="breathe">
          <g id="shadows"><ellipse id="sh0"/><ellipse id="sh1"/></g>
          <g id="backL"><path id="fillB0"/><path id="fillB1"/><path id="fillBN"/><ellipse id="glow0"/><ellipse id="glow1"/></g>
          <g id="snacks" clip-path="url(#bodyClip)"></g>
          <g id="frontL"><path id="fillF0"/><path id="fillF1"/><path id="fillFN"/></g>
          <g id="rims"><path id="rim0"/><path id="rim1"/></g>
          <g id="gloss"></g>
          <g id="faces"></g>
        </g>
        <g id="sockPlate"></g>
        <g id="fly"></g><g id="bubble"></g><g id="fx"></g>`;
      ['wall', 'wallDots', 'table', 'tableLip', 'plSh', 'plRim', 'plTop', 'goalLine', 'stars', 'blob', 'snacks', 'gloss', 'faces', 'sockPlate', 'fly', 'bubble', 'fx', 'fillBN', 'fillFN', 'clipN'].forEach(id => E[id] = art.querySelector('#' + id));
      E.fillB = [art.querySelector('#fillB0'), art.querySelector('#fillB1')];
      E.fillF = [art.querySelector('#fillF0'), art.querySelector('#fillF1')];
      E.rim = [art.querySelector('#rim0'), art.querySelector('#rim1')];
      E.clip = [art.querySelector('#clip0'), art.querySelector('#clip1')];
      E.glow = [art.querySelector('#glow0'), art.querySelector('#glow1')];
      E.sh = [art.querySelector('#sh0'), art.querySelector('#sh1')];
      E.gl = [0, 1].map(() => {
        const g = mk('g', {}, E.gloss);
        return { g, arc: mk('path', { class: 'g-arc' }, g), dot: mk('circle', { class: 'g-dot' }, g), bub: [0, 1, 2].map(() => mk('circle', { class: 'g-bub' }, g)) };
      });
      E.face = [0, 1].map(() => {
        const g = mk('g', { class: 'face' }, E.faces);
        const ck = [mk('ellipse', { class: 'ck' }, g), mk('ellipse', { class: 'ck' }, g)];
        const smile = mk('path', {}, g), mo = mk('ellipse', { class: 'mo' }, g), tongue = mk('ellipse', { class: 'tongue' }, g);
        const eyes = [0, 1].map(() => { const eg = mk('g', { class: 'eyeO' }, g); return { g: eg, w: mk('ellipse', { class: 'ew' }, eg), p: mk('circle', { class: 'pu' }, eg), s: mk('circle', { class: 'sh' }, eg) }; });
        const hap = [mk('path', { class: 'hap' }, g), mk('path', { class: 'hap' }, g)];
        return { g, ck, smile, mo, tongue, eyes, hap };
      });
      applyFlavor();
    }
    function applyFlavor() {
      const F = FLAVORS[C.opt('flavor')];
      for (const k in F) art.style.setProperty('--j-' + k, F[k]);
    }

    // Slots for the snacks: rows across the tummy, filled from the bottom up, middle first, like things settling in jelly.
    // Points are in units of the blob's size, around the tummy's middle; y grows toward the plate.
    const TX = .82, TY = .46, TC = -.46;
    function makeSlots(n) {
      let s = Math.sqrt(1 / (n * 1.12)), pts = [];
      for (let tries = 0; tries < 16; tries++) {
        pts = [];
        for (let row = 0; ; row++) {
          const y = TY - s * .5 - row * s * .87;
          if (y < -TY) break;
          const off = row % 2 ? .5 : 0, K = Math.ceil(TX / s) + 1;
          for (let k = -K; k <= K; k++) { const x = (k + off) * s; if ((x / TX) ** 2 + (y / TY) ** 2 <= .9) pts.push([x, y]); }
        }
        if (pts.length >= n) break;
        s *= .94;
      }
      pts.sort((a, b) => b[1] - a[1] || Math.abs(a[0]) - Math.abs(b[0]) || a[0] - b[0]);
      return { pts: pts.slice(0, n), s };
    }
    const snackSize = (s, R) => Math.min(.46, s * 1.14) * (.45 * RF + .55 * R);
    // A round's snacks: worked out once its picture is drawn, so the last round's fade as they were.
    function newSnacks() { if (!fresh) { fresh = true; newOrder(); buildSnacks(); } }
    function newOrder() {
      const rnd = C.rng(C.seed(1));
      order = ['sock'];
      while (order.length < 32) {
        const p = KINDS.slice();
        for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
        order.push(...p);
      }
      rots = order.map(() => (rnd() - .5) * 56);
      rots[0] = -12 + (rnd() - .5) * 10;
    }
    function buildSnacks() {
      E.snacks.innerHTML = ''; E.fly.innerHTML = '';
      snk = [];
      SL = makeSlots(S.goal); SL2 = makeSlots(Math.ceil(S.goal / 2));
      for (let i = 0; i < S.goal; i++) {
        const el = mk('g', { class: 'snk', 'data-kind': order[i] }, E.snacks);
        const b = mk('g', { class: 'bob' }, el);
        b.innerHTML = SN[order[i]]();
        b.style.animationDelay = (-((i * 0.77) % 3)).toFixed(2) + 's';
        b.style.animationDuration = (2.4 + (i % 5) * .35).toFixed(2) + 's';
        snk.push({ el, mode: 'hidden', mix: 1, k: 1, op: 1, spin: 0, from: [0, 0], x: 0, y: 0, size: 30 });
      }
    }

    // ---- The jelly's shape: a dome, round on top and soft-cornered where it sits. ----
    function xf(L, x, y) { const dy = y * L.sy; return [L.cx + x * L.sx - L.lean * dy, BASE + dy - L.lift]; }
    function smooth(pts) {
      const n = pts.length, q = v => f2(v);
      let d = `M${q(pts[0][0])},${q(pts[0][1])}`;
      for (let i = 0; i < n; i++) {
        const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
        d += `C${q(p1[0] + (p2[0] - p0[0]) / 6)},${q(p1[1] + (p2[1] - p0[1]) / 6)} ${q(p2[0] - (p3[0] - p1[0]) / 6)},${q(p2[1] - (p3[1] - p1[1]) / 6)} ${q(p2[0])},${q(p2[1])}`;
      }
      return d + 'Z';
    }
    function domePath(L) {
      const n = 48, R = L.R, yc = -.62 * R, pts = [];
      for (let k = 0; k < n; k++) {
        const th = (k / n) * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th);
        let x, y;
        if (sn < 0) {
          const w = L.wob ? 1 + L.wob * (Math.sin(3 * th + L.wt * 9) * .6 + Math.sin(5 * th - L.wt * 13) * .4) * -sn : 1;
          x = R * c * w; y = yc + .92 * R * sn * w;
        } else {
          x = R * Math.sign(c) * Math.pow(Math.abs(c), .62); y = yc + .62 * R * Math.pow(sn, .62);
        }
        pts.push(xf(L, x, y));
      }
      return smooth(pts);
    }
    // While it splits, a stretchy bridge of jelly joins the two halves until it snaps.
    function neckPath(A, B) {
      const xa = A.cx, xb = B.cx, ya = BASE - A.R * 1.05 * A.sy, yb = BASE - B.R * 1.05 * B.sy;
      const yw = BASE - P.neck * 1.3 * Math.min(A.R, B.R), mx = (xa + xb) / 2, cy = 2 * yw - (ya + yb) / 2;
      return `M${f2(xa)},${BASE} L${f2(xa)},${f2(ya)} Q${f2(mx)},${f2(cy)} ${f2(xb)},${f2(yb)} L${f2(xb)},${BASE} Z`;
    }

    // ---- Painting one frame ----
    function paint() {
      const Ls = P.lobes;
      for (let k = 0; k < 2; k++) {
        const L = Ls[k], on = !!L;
        [E.fillB[k], E.fillF[k], E.rim[k], E.glow[k], E.sh[k], E.gl[k].g].forEach(el => { el.style.display = on ? '' : 'none'; });
        if (!on) { E.clip[k].setAttribute('d', 'M0,0Z'); E.face[k].g.style.display = 'none'; continue; }
        const d = domePath(L);
        E.fillB[k].setAttribute('d', d); E.fillF[k].setAttribute('d', d); E.rim[k].setAttribute('d', d); E.clip[k].setAttribute('d', d);
        E.rim[k].setAttribute('stroke-width', f2(Math.max(.045 * L.R, 2.6 / G.scale)));
        const [gx, gy] = xf(L, -.14 * L.R, -1.08 * L.R);
        setA(E.glow[k], { cx: gx, cy: gy, rx: .5 * L.R * L.sx, ry: .3 * L.R * L.sy });
        const shK = 1 / (1 + L.lift / (L.R * .5));
        setA(E.sh[k], { cx: L.cx, cy: BASE + 2, rx: L.R * 1.04 * L.sx * shK, ry: Math.max(2, L.R * .09) * shK });
        paintGloss(k, L); paintFace(k, L);
      }
      const two = Ls.length > 1 && P.neck > 0;
      const nd = two ? neckPath(Ls[0], Ls[1]) : 'M0,0Z';
      E.fillBN.setAttribute('d', nd); E.fillFN.setAttribute('d', nd); E.clipN.setAttribute('d', nd);
      E.fillBN.style.display = E.fillFN.style.display = two ? '' : 'none';
      paintSnacks();
    }
    function paintGloss(k, L) {
      const R = L.R, yc = -.62 * R, gl = E.gl[k];
      const at = (deg, s) => { const th = deg * Math.PI / 180; return xf(L, R * Math.cos(th) * s, yc + .92 * R * Math.sin(th) * s); };
      let d = '';
      for (let j = 0; j <= 8; j++) { const p = at(200 + j * 6.5, .8); d += (j ? 'L' : 'M') + f2(p[0]) + ',' + f2(p[1]); }
      gl.arc.setAttribute('d', d); gl.arc.setAttribute('stroke-width', f2(Math.max(.075 * R, 1.6 / G.scale)));
      const dp = at(265, .78);
      setA(gl.dot, { cx: dp[0], cy: dp[1], r: Math.max(.042 * R, 1.2 / G.scale) });
      [[.46, -1.0, .045], [.6, -.76, .03], [-.54, -.34, .036]].forEach(([u, v, r], j) => {
        const p = xf(L, u * R, v * R);
        setA(gl.bub[j], { cx: p[0], cy: p[1], r: r * R, 'stroke-width': Math.max(.01 * R, .8 / G.scale) });
      });
    }
    function paintFace(k, L) {
      const F = E.face[k];
      if (!(L.face > 0)) { F.g.style.display = 'none'; return; }
      F.g.style.display = '';
      F.g.setAttribute('opacity', f2(Math.min(1, L.face)));
      const R = L.R, pop = L.eyePop, base = R * .22 * Math.pow(RF / R, .3), er = base * pop;
      const ex = Math.max(.3 * R, base * 1.18), ey = -.98 * R, wide = L.mood === 'wide', happy = L.mood === 'happy';
      const gxo = L.gk * base * .34 * Math.sin(L.gt * 31), gyo = L.gk * base * .26 * Math.cos(L.gt * 23);
      [-1, 1].forEach((sd, j) => {
        const [x, y] = xf(L, sd * ex, ey), o = F.eyes[j];
        o.g.style.display = happy || er <= .2 ? 'none' : '';
        const rw = er * (wide ? 1.16 : 1), rh = er * (wide ? 1.22 : 1.08);
        setA(o.w, { cx: x, cy: y, rx: Math.max(.1, rw), ry: Math.max(.1, rh), 'stroke-width': Math.max(.6 / G.scale, er * .13) });
        const pr = er * (wide ? .3 : .5), lim = Math.max(0, Math.min(rw, rh) - pr - er * .1);
        let px = L.lookX * lim + gxo, py = L.lookY * lim + gyo;
        const pl = Math.hypot(px, py); if (pl > lim && pl > 0) { px *= lim / pl; py *= lim / pl; }
        setA(o.p, { cx: x + px, cy: y + py, r: Math.max(.1, pr) });
        setA(o.s, { cx: x + px + pr * .36, cy: y + py - pr * .4, r: Math.max(.1, pr * .32) });
        const hp = F.hap[j];
        hp.style.display = happy ? '' : 'none';
        if (happy) { hp.setAttribute('d', `M${f2(x - base * .72)},${f2(y + base * .25)} Q${f2(x)},${f2(y - base * .85)} ${f2(x + base * .72)},${f2(y + base * .25)}`); hp.setAttribute('stroke-width', f2(base * .3)); }
      });
      [-1, 1].forEach((sd, j) => { const [x, y] = xf(L, sd * (ex + base * .55), ey + base * 1.3); setA(F.ck[j], { cx: x, cy: y, rx: base * .62, ry: base * .38, opacity: L.cheek }); });
      const [mx, my] = xf(L, 0, -.6 * R), m = base * L.mouthK, a = L.mouth;
      if (a > .02) {
        F.smile.style.display = 'none'; F.mo.style.display = ''; F.tongue.style.display = a > .3 ? '' : 'none';
        const rx = m * (.3 + .36 * a), ry = m * (.12 + .62 * a);
        setA(F.mo, { cx: mx, cy: my, rx, ry });
        setA(F.tongue, { cx: mx, cy: my + ry * .55, rx: rx * .58, ry: ry * .32 });
      } else {
        F.mo.style.display = 'none'; F.tongue.style.display = 'none'; F.smile.style.display = '';
        if (happy) setA(F.smile, { d: `M${f2(mx - m * .62)},${f2(my - m * .12)} Q${f2(mx)},${f2(my + m * 1.05)} ${f2(mx + m * .62)},${f2(my - m * .12)} Z`, fill: '#4a1838', stroke: 'var(--face-ink)', 'stroke-width': f2(base * .1), 'stroke-linejoin': 'round' });
        else setA(F.smile, { d: `M${f2(mx - m * .42)},${f2(my)} Q${f2(mx)},${f2(my + m * .44)} ${f2(mx + m * .42)},${f2(my)}`, fill: 'none', stroke: 'var(--face-ink)', 'stroke-width': f2(base * .2), 'stroke-linecap': 'round' });
      }
    }
    function sizeFor(i) {
      const L1 = P.splitK > 0 ? P.mono : P.lobes[0];
      let sz = snackSize(SL.s, L1.R);
      if (P.splitK > 0) sz = lerp(sz, snackSize(SL2.s, (P.lobes[i % 2] || P.lobes[0]).R), P.splitK);
      return sz;
    }
    function slotXY(i) {
      const one = L => { const q = SL.pts[i] || [0, 0]; return xf(L, q[0] * L.R, (TC + q[1]) * L.R); };
      if (!(P.splitK > 0)) return one(P.lobes[0]);
      const L2 = P.lobes[i % 2] || P.lobes[0], uv = SL2.pts[i >> 1] || [0, 0];
      const b = xf(L2, uv[0] * L2.R, (TC + uv[1]) * L2.R);
      if (P.splitK >= 1) return b;
      const a = one(P.mono);
      return [lerp(a[0], b[0], P.splitK), lerp(a[1], b[1], P.splitK)];
    }
    function paintSnacks() {
      snk.forEach((sn, i) => {
        if (sn.mode === 'hidden') { sn.el.style.display = 'none'; return; }
        sn.el.style.display = '';
        let x, y, sz;
        if (sn.mode === 'fly') { x = sn.x; y = sn.y; sz = sn.size; }
        else {
          const p = slotXY(i); sz = sizeFor(i);
          x = sn.mix < 1 ? lerp(sn.from[0], p[0], sn.mix) : p[0]; y = sn.mix < 1 ? lerp(sn.from[1], p[1], sn.mix) : p[1];
        }
        sn.el.setAttribute('transform', `translate(${f2(x)} ${f2(y)}) rotate(${f2(rots[i] + sn.spin)}) scale(${(sn.k * sz / 100).toFixed(4)})`);
        sn.el.setAttribute('opacity', f2(sn.op));
      });
    }

    // ---- The plate's sock, the outline, and the words ----
    const sockPlateXY = () => [CX + Math.min(RF * 1.1, G.plateRx - 20), 272];
    const sockPlateSize = () => RF * .32;
    function drawSockPlate(on) {
      E.sockPlate.style.display = on ? '' : 'none';
      if (!on) { E.sockPlate.innerHTML = ''; return; }
      const [x, y] = sockPlateXY(), sz = sockPlateSize(), w = Math.max(3, 1.6 / G.scale);
      let lines = '';
      [-.12, .2, .52].forEach((dx, j) => {
        const lx = x + dx * sz * 1.1, ly = y - sz * .42;
        lines += `<path class="stink" style="animation-delay:${(j * .7).toFixed(1)}s" stroke-width="${f2(w)}" d="M${f2(lx)},${f2(ly)} c${f2(-sz * .12)},${f2(-sz * .14)} ${f2(sz * .12)},${f2(-sz * .26)} 0,${f2(-sz * .4)} c${f2(-sz * .12)},${f2(-sz * .14)} ${f2(sz * .12)},${f2(-sz * .26)} 0,${f2(-sz * .4)}"/>`;
      });
      E.sockPlate.innerHTML = `<g transform="translate(${f2(x)} ${f2(y)}) rotate(${ROT_PLATE}) scale(${(sz / 100).toFixed(4)})">${SN.sock()}</g>${lines}`;
    }
    function setOutline(mode) {
      const gl = E.goalLine, sw = Math.max(5, 3.6 / G.scale);
      gl.style.opacity = '';
      gl.setAttribute('class', 'gl ' + mode);
      gl.style.display = mode === 'none' ? 'none' : '';
      gl.setAttribute('stroke-width', f2(mode === 'done' ? sw * .8 : sw));
      E.stars.innerHTML = '';
      if (mode === 'done') {
        // Gold stars twinkle around the outline it filled.
        gl.removeAttribute('stroke-dasharray');
        // They stay off the very top, where the words go.
        const len = gl.getTotalLength(), cy = BASE - .62 * RF, top = BASE - 1.54 * RF, r = Math.max(RF * .055, 4.5 / G.scale);
        [.53, .59, .65, .71, .83, .89, .95].forEach((fr, j) => {
          const p = gl.getPointAtLength(len * fr), dx = p.x - CX, dy = p.y - cy, dl = Math.hypot(dx, dy) || 1, off = RF * .1 + r;
          if (p.y < top + RF * .3) return;
          mk('path', { class: 'twk', d: star(p.x + dx / dl * off, p.y + dy / dl * off, r * (j % 2 ? .8 : 1.15)), style: `animation-delay:${(j * .31).toFixed(2)}s` }, E.stars);
        });
      }
      else if (mode !== 'none') {
        const len = gl.getTotalLength ? gl.getTotalLength() : 1000, per = len / Math.max(8, Math.round(len / Math.max(15, sw * 2.7)));
        gl.setAttribute('stroke-dasharray', `0 ${f2(per)}`);
        gl.style.setProperty('--dp', f2(per));
      }
    }
    function sayRect() {
      const two = P.lobes.length > 1, topVB = BASE - 1.54 * (two ? P.lobes[0].R : RF);
      const bottom = (topVB - G.vy0) * G.scale - Math.max(3, G.scale * 5);
      const side = 12, hgt = Math.min(bottom - 4, clamp(G.h * .2, 20, 150));
      if (hgt < 15) return null;
      return { x: side, y: bottom - hgt, w: G.w - 2 * side, h: hgt };
    }
    function syncText() {
      // The count stays in its row through the show at the goal, then gives way to the payoff words and More snacks.
      const atGoal = S.count === S.goal;
      countEl.hidden = atGoal && sayOn;
      if (!countEl.hidden) {
        countEl.style.width = Math.max(30, G.w - 2 * (G.btn + G.gap + 6)) + 'px';
        countEl.textContent = t('of', { n: S.count, goal: S.goal });
        C.fit(countEl, Math.min(G.rowH * .64, 72), 9);
      }
      sayEl.textContent = !naming ? C.reward() : split ? t('hungryBlob.two') : t('hungryBlob.full');
      let show = atGoal && sayOn;
      if (show) {
        const r = sayRect();
        if (!r) show = false;
        else {
          Object.assign(sayEl.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
          sayEl.hidden = false;
          show = C.fit(sayEl, r.h * .8, 9) >= 11;
        }
      }
      sayEl.hidden = !show;
      C.banner(atGoal && sayOn && !naming && !show);
      if (!show) sayEl.classList.remove('pop');
    }
    async function sayEnd() {
      const my = token;
      naming = true; sayPop();
      C.showAgain(1900);
      await C.sleep(1500);
      if (my !== token) return;
      naming = false; sayPop();
    }
    function sayPop() { sayOn = true; syncText(); if (!sayEl.hidden && !S.rm) { sayEl.classList.remove('pop'); void sayEl.offsetWidth; sayEl.classList.add('pop'); } }

    // ---- Running animations: every one can be stopped by the next tap. ----
    function run(dur, fn) {
      if (S.rm) { fn(1); return Promise.resolve(true); }
      const tw = C.tween(dur, fn, C.ease.lin);
      runs.push(tw);
      return tw.then(ok => { runs = runs.filter(x => x !== tw); return ok; });
    }
    function stopAll() {
      token++; naming = false;
      const r = runs; runs = []; r.forEach(x => x.cancel());
      if (finish) { const f = finish; finish = null; f(); }
      snk.forEach(sn => { if (sn.el.parentNode !== E.snacks) E.snacks.appendChild(sn.el); });
      E.fly.innerHTML = ''; E.bubble.innerHTML = ''; E.fx.innerHTML = '';
      sayEl.classList.remove('pop');
    }
    function splitGeo() { const Rs = Math.min(.72 * RF, (G.vw / 2 - 8) / 2.08); return { Rs, d: 1.06 * Rs }; }

    // The picture for any count, with nothing moving.
    function setStatic(n) {
      stopAll();
      const atGoal = n >= S.goal && S.goal > 0;
      P.neck = 0; P.splitK = 0;
      if (atGoal && split) {
        const { Rs, d } = splitGeo(), A = lobe(CX - d, Rs), B = lobe(CX + d, Rs);
        A.mood = B.mood = 'happy'; A.cheek = B.cheek = .75;
        P.lobes = [A, B]; P.splitK = 1; P.mono = lobe(CX, RF);
      } else {
        const L = lobe(CX, Rof(n));
        if (atGoal) { L.mood = 'happy'; L.cheek = .8; }
        else if (n === S.goal - 1 && n > 0) { L.cheek = .6; L.lookY = -.35; }
        else if (n === 0) { L.lookY = -.75; L.lookX = leftover() ? .85 : 0; }
        P.lobes = [L];
      }
      snk.forEach((sn, i) => Object.assign(sn, { mode: i < n ? 'in' : 'hidden', mix: 1, k: 1, op: 1, spin: 0 }));
      const burped = atGoal && !split;
      if (burped && snk[0]) snk[0].mode = 'hidden';
      drawSockPlate(burped || (n === 0 && leftover()));
      setOutline(atGoal ? (split ? 'none' : 'done') : (n === S.goal - 1 && n > 0 ? 'near' : 'dots'));
      sayOn = atGoal;
      paint(); syncText();
      if (atGoal && S.count === S.goal) C.showAgain(0);
    }

    // ---- Effects ----
    function star(x, y, r) { return `M${f2(x)},${f2(y - r)} Q${f2(x + r * .18)},${f2(y - r * .18)} ${f2(x + r)},${f2(y)} Q${f2(x + r * .18)},${f2(y + r * .18)} ${f2(x)},${f2(y + r)} Q${f2(x - r * .18)},${f2(y + r * .18)} ${f2(x - r)},${f2(y)} Q${f2(x - r * .18)},${f2(y - r * .18)} ${f2(x)},${f2(y - r)}Z`; }
    function fxAnim(el, frames, opt) { const a = el.animate(frames, opt); a.onfinish = () => el.remove(); return a; }
    function goalHit() {
      setOutline('done');
      ding();
      if (S.rm) return;
      const gl = E.goalLine, len = gl.getTotalLength(), r = Math.max(7, 5 / G.scale);
      for (let i = 0; i < 14; i++) {
        const p = gl.getPointAtLength(len * (i + .5) / 14);
        const el = mk('path', { d: star(p.x, p.y, r * (i % 3 ? 1 : 1.4)), fill: 'var(--gold)' }, E.fx);
        el.style.transformBox = 'fill-box'; el.style.transformOrigin = 'center';
        fxAnim(el, [{ transform: 'scale(0) rotate(0deg)', opacity: 0 }, { transform: 'scale(1.5) rotate(60deg)', opacity: 1, offset: .45 }, { transform: 'scale(0) rotate(120deg)', opacity: 0 }], { duration: 760, delay: i * 26, easing: 'ease-out', fill: 'both' });
      }
    }
    function popFx(x, y, rb) {
      if (S.rm) return;
      const ringEl = mk('circle', { cx: f2(x), cy: f2(y), r: f2(rb), fill: 'none', stroke: 'var(--j-rim)', 'stroke-width': f2(Math.max(2, rb * .06)) }, E.fx);
      ringEl.style.transformBox = 'fill-box'; ringEl.style.transformOrigin = 'center';
      fxAnim(ringEl, [{ opacity: .9, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.5)' }], { duration: 320, easing: 'ease-out', fill: 'both' });
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * Math.PI * 2, el = mk('circle', { cx: f2(x + Math.cos(a) * rb), cy: f2(y + Math.sin(a) * rb), r: f2(rb * .09), fill: 'var(--j-light)', stroke: 'var(--j-rim)', 'stroke-width': f2(rb * .03) }, E.fx);
        fxAnim(el, [{ transform: 'translate(0px, 0px)', opacity: 1 }, { transform: `translate(${f2(Math.cos(a) * rb * .8)}px, ${f2(Math.sin(a) * rb * .8 + rb * .3)}px)`, opacity: 0 }], { duration: 480, easing: 'ease-out', fill: 'both' });
      }
    }
    function digestFx(L) {
      if (S.rm) return;
      for (let i = 0; i < 9; i++) {
        const p = xf(L, (((i * 37) % 100) / 100 - .5) * 1.2 * L.R, -(.15 + ((i * 53) % 60) / 100) * L.R), r = L.R * (.04 + (i % 3) * .015);
        const el = mk('circle', { cx: f2(p[0]), cy: f2(p[1]), r: f2(r), class: 'g-bub', 'stroke-width': f2(Math.max(.8, r * .25)) }, E.fx);
        fxAnim(el, [{ transform: 'translateY(0px)', opacity: 0 }, { opacity: 1, offset: .25 }, { transform: `translateY(${f2(-L.R * .7)}px)`, opacity: 0 }], { duration: 800, delay: i * 70, easing: 'ease-out', fill: 'both' });
      }
    }
    function makeBubble() {
      const g = mk('g', {}, E.bubble);
      return { g, fill: mk('ellipse', { class: 'bubF' }, g), edge: mk('ellipse', { class: 'bubE' }, g), hi: mk('path', { class: 'bubH' }, g), x: 0, y: 0, r: 0 };
    }
    function paintBubble(b, x, y, rx, ry) {
      b.x = x; b.y = y; b.r = rx;
      setA(b.fill, { cx: x, cy: y, rx: Math.max(.1, rx), ry: Math.max(.1, ry) });
      setA(b.edge, { cx: x, cy: y, rx: Math.max(.1, rx), ry: Math.max(.1, ry), 'stroke-width': Math.max(1.4 / G.scale, rx * .06) });
      b.hi.setAttribute('d', `M${f2(x - rx * .64)},${f2(y - ry * .08)} A${f2(rx * .66)},${f2(ry * .66)} 0 0 1 ${f2(x - rx * .08)},${f2(y - ry * .66)}`);
      b.hi.setAttribute('stroke-width', f2(Math.max(1.4 / G.scale, rx * .09)));
    }

    // ---- Sounds: all made here, quiet ----
    const snd = C.snd;
    const whoosh = () => snd.noise({ freq: 700, freq2: 2600, q: 1.2, dur: .36, vol: .035 });
    const gulpSnd = () => { snd.tone({ f: 520, f2: 150, dur: .22, vol: .12 }); snd.tone({ f: 240, f2: 430, dur: .12, vol: .06, at: .16 }); };
    const spitSnd = () => { snd.noise({ freq: 1800, q: 1.5, dur: .08, vol: .05 }); snd.tone({ f: 700, f2: 300, dur: .12, vol: .07 }); };
    const boing = () => snd.tone({ f: 330, f2: 520, type: 'triangle', dur: .18, vol: .06 });
    const ding = () => [1318.5, 1568, 2093].forEach((f, i) => snd.bell(f, { at: i * .08, vol: .045, dur: 1.2 }));
    const rumbleSnd = () => { snd.tone({ f: 62, f2: 46, type: 'triangle', dur: .75, vol: .1, lp: 300 }); snd.noise({ type: 'lowpass', freq: 220, dur: .7, vol: .04 }); };
    function burpSnd() {
      const c = snd.ac(); if (!c) return;
      const t0 = c.currentTime + .01, o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), lp = c.createBiquadFilter(), g = c.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(112, t0); o.frequency.exponentialRampToValueAtTime(70, t0 + .7);
      lfo.frequency.value = 23; lg.gain.value = 16; lfo.connect(lg); lg.connect(o.frequency);
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(950, t0); lp.frequency.exponentialRampToValueAtTime(380, t0 + .75); lp.Q.value = 4;
      g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.2, t0 + .04); g.gain.setValueAtTime(.17, t0 + .45); g.gain.exponentialRampToValueAtTime(.0001, t0 + .8);
      o.connect(lp); lp.connect(g); g.connect(snd.out);
      o.start(t0); lfo.start(t0); o.stop(t0 + .85); lfo.stop(t0 + .85);
      snd.noise({ type: 'lowpass', freq: 500, dur: .5, vol: .05 });
    }
    const popSnd = () => { snd.tone({ f: 900, f2: 1700, dur: .06, vol: .08 }); snd.noise({ freq: 3000, q: .8, dur: .05, vol: .05 }); };
    const plopSnd = () => snd.tone({ f: 320, f2: 160, dur: .12, vol: .07 });
    const slideSnd = () => snd.tone({ f: 260, f2: 980, dur: 1.25, glide: 1.2, vol: .05 });
    const thwipSnd = () => { snd.tone({ f: 1400, f2: 380, dur: .1, vol: .08 }); snd.noise({ freq: 2400, q: 1, dur: .06, vol: .05 }); };
    const hopSnd = () => { snd.tone({ f: 420, f2: 760, dur: .14, vol: .06 }); snd.tone({ f: 520, f2: 900, dur: .14, vol: .05, at: .02 }); };
    const yaySnd = () => [1046.5, 1318.5, 1568, 2093].forEach((f, i) => snd.bell(f, { at: i * .12, vol: .05, dur: 1.5 }));
    const munchSnd = () => [0, .14, .28].forEach(a => snd.tone({ f: 300, f2: 200, dur: .07, vol: .05, at: a }));
    const hicSnd = () => snd.tone({ f: 600, f2: 950, dur: .08, vol: .06 });

    // ---- One step: a snack flies in, the blob leans, catches it, and grows a notch ----
    const mouthAt = L => xf(L, 0, -.6 * L.R);
    async function catchSnack(i, fromPlate) {
      const my = token, L = P.lobes[0], sn = snk[i];
      if (!sn) return true;
      const R1 = L.R, R2 = Rof(S.count), side = i % 2 ? 1 : -1;
      const p0 = fromPlate ? sockPlateXY() : [side < 0 ? G.vx0 - 40 : G.vx0 + G.vw + 40, G.vy0 + Math.min(G.vh * .16, 70)];
      if (fromPlate) { drawSockPlate(false); Object.assign(sn, { spin: ROT_PLATE - rots[0] }); }
      E.fly.appendChild(sn.el);
      Object.assign(sn, { mode: 'fly', size: fromPlate ? sockPlateSize() : sizeFor(i) * 1.12, x: p0[0], y: p0[1] });
      const spin0 = sn.spin;
      whoosh();
      let ok = await run(fromPlate ? 620 : 540, k => {
        const m = mouthAt(L), p1 = [(p0[0] + m[0]) / 2, Math.min(p0[1], m[1]) - (fromPlate ? 110 : 70)];
        const q = bez(p0, p1, m, k);
        sn.x = q[0]; sn.y = q[1]; sn.spin = spin0 + 340 * k * -side;
        if (fromPlate) sn.size = lerp(sockPlateSize(), sizeFor(i) * 1.12, k);
        const s = Math.sin(Math.PI * Math.min(1, k * 1.15));
        L.lean = (fromPlate ? .06 : side * .1) * s; L.sy = 1 + .07 * s; L.sx = 1 - .035 * s;
        L.mouth = sstep(.3, .9, k);
        L.lookX = clamp((sn.x - m[0]) / (L.R * 1.4), -1, 1); L.lookY = clamp((sn.y - m[1]) / (L.R * 1.4), -1, 1);
        paint();
      });
      if (!ok || my !== token) return false;
      // Gloop: in it goes. It sinks into place where everyone can see it.
      E.snacks.appendChild(sn.el);
      Object.assign(sn, { mode: 'in', from: mouthAt(L), mix: 0, k: 1.1, spin: 0 });
      gulpSnd();
      const lean0 = L.lean, lx0 = L.lookX, ly0 = L.lookY;
      ok = await run(680, k => {
        const tt = k * .68, sq = Math.exp(-tt * 6) * Math.cos(tt * 20);
        L.R = lerp(R1, R2, C.ease.out(Math.min(1, k * 1.6)));
        L.sy = 1 - .13 * sq; L.sx = 1 + .09 * sq; L.lean = lean0 * (1 - C.ease.out(k));
        L.mouth = Math.max(0, 1 - k * 6);
        L.wob = .05 * Math.exp(-tt * 4); L.wt = tt;
        L.gk = Math.exp(-tt * 5); L.gt = tt;
        L.lookX = lerp(lx0, 0, k); L.lookY = lerp(ly0, .45, sstep(0, .5, k));
        sn.mix = C.ease.out(Math.min(1, k * 1.5)); sn.k = 1.1 - .1 * sn.mix;
        paint();
      });
      return ok && my === token;
    }
    // Back one step: the last snack floats up and gets spat out the way it came.
    async function spitSnack(i) {
      const my = token, L = P.lobes[0], sn = snk[i];
      if (!sn) return true;
      const R1 = L.R, R2 = Rof(S.count), side = i % 2 ? 1 : -1;
      Object.assign(sn, { from: mouthAt(L), mix: 1 });
      let ok = await run(320, k => { sn.mix = 1 - C.ease.inOut(k); L.mouth = sstep(.3, 1, k) * .8; L.lookY = .5 * (1 - k); L.sy = 1 + .05 * Math.sin(Math.PI * k); paint(); });
      if (!ok || my !== token) return false;
      E.fly.appendChild(sn.el);
      const toPlate = !i && leftover(), z0 = sizeFor(i);
      const p0 = mouthAt(L), p2 = toPlate ? sockPlateXY() : [side < 0 ? G.vx0 - 50 : G.vx0 + G.vw + 50, G.vy0 + G.vh * .1], p1 = [(p0[0] + p2[0]) / 2, Math.min(p0[1], p2[1]) - 60];
      Object.assign(sn, { mode: 'fly', size: sizeFor(i), x: p0[0], y: p0[1] });
      spitSnd();
      ok = await run(560, k => {
        const q = bez(p0, p1, p2, k), tt = k * .56, sq = Math.exp(-tt * 6) * Math.cos(tt * 20);
        sn.x = q[0]; sn.y = q[1]; sn.spin = toPlate ? (ROT_PLATE - rots[0]) * k : -side * 300 * k;
        if (toPlate) sn.size = lerp(z0, sockPlateSize(), k);
        L.R = lerp(R1, R2, C.ease.out(Math.min(1, k * 1.8)));
        L.sy = 1 + .1 * sq; L.sx = 1 - .07 * sq; L.mouth = Math.max(0, .8 - k * 4);
        L.wob = .04 * Math.exp(-tt * 4); L.wt = tt; L.gk = Math.exp(-tt * 5); L.gt = tt;
        L.lookX = clamp((sn.x - p0[0]) / (L.R * 2), -1, 1); L.lookY = -.3;
        paint();
      });
      return ok && my === token;
    }
    async function wobbleOnce() {
      const my = token, L = P.lobes[0];
      if (S.rm || !L) return;
      const ok = await run(520, k => { const tt = k * .52, sq = Math.exp(-tt * 6) * Math.sin(tt * 22); L.sy = 1 + .08 * sq; L.sx = 1 - .05 * sq; L.gk = Math.exp(-tt * 5); L.gt = tt; paint(); });
      if (ok && my === token) setStatic(S.count);
    }

    // ---- The goal: Burp ----
    async function burpEnd() {
      const my = token, L = P.lobes[0], sock = snk[0];
      C.busy(7100);
      Object.assign(L, { R: RF, sx: 1, sy: 1, lean: 0, wob: 0, mouth: 0, gk: 0, lookX: 0, lookY: 0 });
      goalHit();
      const go = async (dur, fn) => (await run(dur, fn)) && my === token;
      if (!await go(380, k => { L.cheek = .35 + .2 * k; L.lookY = -.4 * k; paint(); })) return;
      // A rumble. Something is coming.
      L.mood = 'wide'; rumbleSnd();
      if (!await go(760, k => { L.lean = Math.sin(k * 46) * .022; L.sy = 1 + .025 * Math.sin(k * 38); L.sx = 1 - .02 * Math.sin(k * 38); L.cheek = .55 + .35 * k; L.lookX = Math.sin(k * 20) * .5; L.lookY = 0; paint(); })) return;
      // A big breath in.
      if (!await go(240, k => { const e = C.ease.out(k); L.lean = 0; L.sy = 1 - .12 * e; L.sx = 1 + .07 * e; L.lookX = 0; L.lookY = -.6 * e; paint(); })) return;
      // BURP. A jelly bubble swells out of its mouth with the sock inside, and floats up.
      burpSnd();
      const rb = RF * .34, topVB = BASE - 1.54 * RF;
      const tgt = [CX + RF * .28, Math.max(G.vy0 + rb + 6, Math.min(topVB - rb * .55, G.vy0 + (topVB - G.vy0) * .5))];
      const bub = makeBubble(), s0 = slotXY(0);
      Object.assign(sock, { mode: 'fly', size: sizeFor(0), x: s0[0], y: s0[1], spin: 0 });
      let out = false;
      if (!await go(1350, k => {
        const tt = k * 1.35, sq = Math.exp(-tt * 3.2) * Math.cos(tt * 12);
        L.sy = 1 + .14 * sq; L.sx = 1 - .09 * sq; L.mouthK = 1.45;
        L.mouth = k < .5 ? sstep(0, .08, k) : 1 - sstep(.5, .62, k);
        L.wob = .05 * Math.exp(-tt * 2); L.wt = tt; L.gk = Math.exp(-tt * 2.5); L.gt = tt;
        const m = mouthAt(L), rise = sstep(.1, 1, k);
        const bx = lerp(m[0], tgt[0], rise) + Math.sin(k * 9) * 6 * rise, by = lerp(m[1] - rb * .3, tgt[1], C.ease.out(rise));
        const r = rb * sstep(0, .22, k), wv = Math.sin(tt * 14) * .07 * (1 - k * .6);
        paintBubble(bub, bx, by, r * (1 + wv), r * (1 - wv));
        const sm = sstep(0, .2, k);
        if (!out && sm > .7) { E.fly.appendChild(sock.el); out = true; }
        sock.x = lerp(s0[0], bx, sm); sock.y = lerp(s0[1], by, sm); sock.spin = Math.sin(tt * 5) * 20; sock.size = sizeFor(0) * lerp(1, 1.15, sm);
        L.mood = k > .55 ? 'open' : 'wide'; L.lookX = clamp((bx - m[0]) / RF, -1, 1) * .8; L.lookY = -1;
        paint();
      })) return;
      // Pop. The sock drops onto the plate.
      if (!out) E.fly.appendChild(sock.el);
      const bp = [bub.x, bub.y];
      bub.g.remove();
      popFx(bp[0], bp[1], rb); popSnd();
      const land = sockPlateXY(), f0 = [sock.x, sock.y], spin0 = sock.spin, z0 = sock.size;
      if (!await go(640, k => {
        const fk = Math.min(1, k / .7);
        sock.x = lerp(f0[0], land[0], fk);
        sock.y = k < .7 ? lerp(f0[1], land[1], fk * fk) : land[1] - Math.sin(Math.PI * (k - .7) / .3) * RF * .07;
        sock.spin = lerp(spin0, ROT_PLATE - rots[0], C.ease.out(fk)); sock.size = lerp(z0, sockPlateSize(), fk);
        L.mood = 'happy'; L.cheek = .8; L.lookX = .5 * fk; L.lookY = .3 * fk; L.mouthK = 1;
        paint();
      })) return;
      plopSnd();
      setStatic(S.count);
      sayEnd(); yaySnd();
    }

    // ---- The goal: Split, like a cell ----
    async function splitEnd() {
      const my = token, L0 = P.lobes[0];
      C.busy(7100);
      Object.assign(L0, { R: RF, sx: 1, sy: 1, lean: 0, wob: 0, mouth: 0, gk: 0, lookX: 0, lookY: 0 });
      goalHit();
      const go = async (dur, fn) => (await run(dur, fn)) && my === token;
      if (!await go(380, k => { L0.cheek = .35 + .2 * k; paint(); })) return;
      // A shiver. Then it starts to stretch.
      L0.mood = 'wide';
      if (!await go(520, k => { L0.sx = 1 + .05 * Math.sin(k * 30); L0.sy = 1 - .04 * Math.sin(k * 30); L0.lookX = Math.sin(k * 14) * .8; paint(); })) return;
      setOutline('none');
      const { Rs, d } = splitGeo(), A = lobe(CX, RF), B = lobe(CX, RF);
      Object.assign(A, { mood: 'wide', cheek: .55 }); Object.assign(B, { face: 0, cheek: .55 });
      P.lobes = [A, B]; P.mono = lobe(CX, RF); P.splitK = 0; P.neck = 1;
      slideSnd();
      if (!await go(1250, k => {
        const m = C.ease.inOut(k), s = Math.sin(Math.PI * m);
        A.cx = CX - d * m; B.cx = CX + d * m; A.R = B.R = lerp(RF, Rs, m);
        A.sx = B.sx = 1 + .1 * s; A.sy = B.sy = 1 - .08 * s; A.lean = -.07 * s; B.lean = .07 * s;
        P.neck = 1 - sstep(.45, .97, k); P.splitK = m; A.lookX = .9 * s;
        paint();
      })) return;
      // Thwip. Two blobs. The new one opens its eyes.
      P.neck = 0; thwipSnd();
      if (!await go(620, k => {
        const tt = k * .62, sq = Math.exp(-tt * 6) * Math.cos(tt * 18);
        [A, B].forEach(L => { L.sy = 1 - .12 * sq; L.sx = 1 + .08 * sq; L.lean = 0; L.wob = .05 * Math.exp(-tt * 4); L.wt = tt; });
        B.face = 1; B.eyePop = Math.max(0, C.ease.back(Math.min(1, k * 1.6))); B.mood = 'wide';
        paint();
      })) return;
      Object.assign(B, { eyePop: 1, mood: 'open' }); A.mood = 'open';
      // They look at each other.
      if (!await go(700, k => { const e = sstep(0, .3, k); A.lookX = e; B.lookX = -e; A.lookY = B.lookY = 0; paint(); })) return;
      // A happy hop together.
      hopSnd();
      if (!await go(620, k => { [A, B].forEach(L => { L.lift = Math.sin(Math.PI * k) * L.R * .32; L.sy = 1 + .06 * Math.sin(Math.PI * k); L.mood = k > .3 ? 'happy' : 'open'; L.lookX = 0; L.cheek = .75; }); paint(); })) return;
      setStatic(S.count);
      sayEnd(); yaySnd();
    }

    // ---- More snacks: back to small and hungry ----
    async function againAnim(from) {
      setStatic(from);
      finish = newSnacks;
      const my = token;
      if (S.rm) { const f = finish; finish = null; f(); setStatic(0); return; }
      C.busy(1250);
      let ok;
      munchSnd();
      if (!split) {
        const L = P.lobes[0], Rf = L.R;
        setOutline('dots'); E.goalLine.style.opacity = 0;
        digestFx(L);
        ok = await run(1000, k => {
          const e = C.ease.inOut(k);
          L.R = lerp(Rf, R0, e); L.mood = 'open'; L.cheek = lerp(.8, .35, e);
          L.wob = .03 * Math.sin(Math.PI * k); L.wt = k;
          snk.forEach(sn => { if (sn.mode !== 'hidden') { sn.op = 1 - sstep(.1, .8, k); sn.k = 1 - .5 * e; } });
          E.goalLine.style.opacity = f2(sstep(.4, 1, k));
          L.lookX = leftover() ? .85 * e : 0; L.lookY = -.6 * e;
          paint();
        });
      } else {
        const [A, B] = P.lobes, ax = A.cx, bx = B.cx, Rs = A.R;
        setOutline('dots'); E.goalLine.style.opacity = 0;
        ok = await run(1100, k => {
          const e = C.ease.inOut(k);
          B.cx = lerp(bx, G.vx0 + G.vw + B.R * 1.6, sstep(0, 1, k)); B.lift = Math.abs(Math.sin(k * Math.PI * 3)) * B.R * .25; B.lookX = 1; B.mood = 'open';
          A.cx = lerp(ax, CX, e); A.R = lerp(Rs, R0, e); A.lookX = lerp(1, 0, e); A.mood = 'open'; A.lookY = -.6 * e;
          snk.forEach(sn => { if (sn.mode !== 'hidden') { sn.op = 1 - sstep(.1, .8, k); sn.k = 1 - .4 * e; } });
          E.goalLine.style.opacity = f2(sstep(.5, 1, k));
          paint();
        });
      }
      if (!ok || my !== token) return;
      const f = finish; finish = null; if (f) f();
      setStatic(0);
    }

    // ---- Steps ----
    async function stepUp(o) {
      const fromPlate = o.from === 0 && leftover();
      setStatic(o.from);
      if (S.rm) { setStatic(S.count); gulpSnd(); if (S.count === S.goal) { ding(); yaySnd(); } return; }
      C.busy(o.to === S.goal ? 1300 + 7100 : 1300);
      const ok = await catchSnack(o.to - 1, fromPlate);
      if (!ok) return;
      if (S.count === S.goal && o.to === S.goal) { if (split) splitEnd(); else burpEnd(); }
      else setStatic(S.count);
    }
    async function stepDown(o) {
      if (o.from === S.goal) { setStatic(S.count); boing(); wobbleOnce(); return; }
      setStatic(o.from);
      if (S.rm) { setStatic(S.count); spitSnd(); return; }
      C.busy(950);
      const ok = await spitSnack(o.from - 1);
      if (ok) setStatic(S.count);
    }

    // ---- Layout ----
    function layout(w, hh) {
      const cs = getComputedStyle(win);
      const btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      const rowH = Math.round(Math.max(clamp(Math.min(w * .16, hh * .12), 18, 96), btn + gap * 2));
      const sceneH = Math.max(40, hh - rowH);
      Object.assign(G, { w, h: hh, btn, gap, rowH, sceneH });
      // The part that must show: 300 wide, from just above the full blob to just below the plate.
      // Extra height goes mostly to the wall above, some to the tablecloth below.
      G.scale = Math.min(w / 300, sceneH / (VB_B - VB_T));
      G.vw = w / G.scale; G.vh = sceneH / G.scale; G.vx0 = CX - G.vw / 2;
      G.vy0 = VB_T - (G.vh - (VB_B - VB_T)) * .55;
      G.plateRx = Math.min(168, G.vw / 2 - 10);
      scene.style.height = sceneH + 'px';
      row.style.height = rowH + 'px';
      win.style.setProperty('--btn-bottom', Math.max(0, Math.round((rowH - btn) / 2)) + 'px');
      art.setAttribute('viewBox', `${f2(G.vx0)} ${f2(G.vy0)} ${f2(G.vw)} ${f2(G.vh)}`);
      const wx = G.vx0 - 2, ww = G.vw + 4;
      setA(E.wall, { x: wx, y: G.vy0 - 2, width: ww, height: 234 - G.vy0 });
      setA(E.wallDots, { x: wx, y: G.vy0 - 2, width: ww, height: 234 - G.vy0 });
      setA(E.table, { x: wx, y: 230, width: ww, height: G.vy0 + G.vh - 228 });
      setA(E.tableLip, { x: wx, y: 228, width: ww, height: 4 });
      setA(E.plSh, { cx: CX, cy: 273, rx: G.plateRx + 4, ry: 21 });
      setA(E.plRim, { cx: CX, cy: 266, rx: G.plateRx, ry: 19 });
      setA(E.plTop, { cx: CX, cy: 264, rx: G.plateRx * .82, ry: 12 });
      const full = domePath(lobe(CX, RF));
      E.goalLine.setAttribute('d', full);
      newSnacks();
      setStatic(S.count);
    }

    build();

    return {
      round() { fresh = false; },
      layout,
      // (The face is up top, so a long reward goes over the tummy.)
      rewardBox: (w, h) => ({ x: w * .05, y: h, w: w * .9, h: 0 }),
      render(o) {
        if (o.reason === 'again') { againAnim(o.from); return; }
        if (o.instant || o.dir === 0) { setStatic(S.count); return; }
        if (o.dir > 0) stepUp(o); else stepDown(o);
      },
      // Taps at the goal: a little hiccup, or the two of them bump heads. Both stay under the words.
      bump(dir) {
        if (S.rm || runs.length || dir < 0 || S.count !== S.goal) return;
        const my = token, Ls = P.lobes;
        if (Ls.length > 1) {
          hopSnd();
          run(640, k => {
            const tt = k * .64, lean = Math.sin(Math.PI * Math.min(1, k / .5)), wob = k > .5 ? Math.exp(-(tt - .32) * 7) * Math.sin((tt - .32) * 26) : 0;
            Ls.forEach((L, j) => { L.lean = (j ? -.11 : .11) * lean; L.sy = 1 - .07 * lean - .05 * Math.abs(wob); L.sx = 1 + .05 * lean + .04 * wob; });
            paint();
          }).then(ok => { if (ok && my === token) setStatic(S.count); });
          return;
        }
        const L = Ls[0], m = mouthAt(L), r = RF * .09, b = makeBubble();
        hicSnd();
        run(900, k => {
          const tt = k * .9, sq = Math.exp(-tt * 6) * Math.sin(tt * 24);
          L.sy = 1 - .07 * Math.abs(sq); L.sx = 1 + .045 * Math.abs(sq); L.mouth = k < .25 ? .5 : 0; L.gk = Math.exp(-tt * 4); L.gt = tt;
          const rr = r * sstep(0, .2, k) * (k > .9 ? 0 : 1);
          paintBubble(b, m[0] + Math.sin(k * 8) * 4, m[1] - RF * .78 * C.ease.out(k), rr, rr);
          paint();
        }).then(ok => { b.g.remove(); if (ok && my === token) setStatic(S.count); });
      },
      theme() { setStatic(S.count); },
      motion() { setStatic(S.count); },
      state() { return { lobes: P.lobes.length, inside: snk.filter(sn => sn.mode === 'in').length, kinds: order.slice(0, S.goal) }; }
    };
  }
});
