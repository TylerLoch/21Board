/*
 * Out for delivery.
 * A package tracker the whole room can read. A big status card floats over a bold, label-free town map, and a
 * teal Carrots truck with a dog at the wheel drives one stop toward the school each tap. The orange route fills in
 * behind it like a progress bar, and the stops ahead are big dots. No small map text and no status list: one huge
 * status line says what just happened ("Waved at a cow", "On the bridge", "Delayed by a goose!"), and the count
 * sits in its own pill at the bottom. Back one step backs the truck up, with the beeps.
 * At the goal: the truck pulls up, faces pop into the school windows, ding-dong, the box flies out to the class,
 * a DELIVERED stamp slams onto it, and it bursts open. Packing peanuts and a few carrots fly, and the finish line
 * rises out of the box. Next delivery backs the truck all the way home.
 */
Carrots.mode({
  key: 'out-for-delivery',
  again: 'outForDelivery.again',
  css: `
    /* ---- Out for delivery ---- */
    :root {
      --land: #e9f0df; --street: #f8faf3; --park: #cfe6b6; --water: #9fd3ef; --ripple: #d6effb; --deck: #dcb98f; --rail: #9c6b40;
      --road: #ffffff; --casing: #cdd5c2; --route: #ff7a1a; --route-dim: #f2a874; --dot: #ffffff;
      --card: #ffffff; --card-text: #1f2937; --amber-bg: #fff1bf; --amber-text: #6b4100; --green-bg: #d9f9e3; --green-text: #12512a;
      --truck: #20a697; --truck-edge: #136f65; --stripe: #fff2d2; --glass: #cdebf8; --chassis: #3a4049; --tire: #2b2f36; --hub: #d7dee6;
      --wh: #a6b8cb; --wh-edge: #6c8197; --wh-roof: #5b6d83; --wh-door: #d4dde7; --wh-line: #a2b2c4;
      --brick: #e3674f; --brick-edge: #a8432f; --trim: #fbf3e3; --roof: #55668a; --door: #87502c; --win-glass: #cdebf8; --inside: #ffe6a3;
      --house: #f3e7d3; --house-edge: #c2ad8c; --house-roof: #cf6c52; --house-win: #cdebf8; --tree: #67bb57; --tree-hi: #9ad686; --trunk: #8b5b33;
      --box: #d9a566; --box-top: #eabf86; --box-edge: #9c6a30; --box-in: #6f4720; --tape: #f4dfb8; --label: #ffffff; --label-ink: #2d3748; --bar: #c7ced8;
      --stamp: #d8352b; --paper: #fffdf6; --paper-text: #2a2017; --paper-edge: #ff7a1a; --peanut: #fff4dc; --peanut-2: #ffe1ea; --peanut-3: #dff5ea;
      --scrim: rgba(250, 252, 247, .66); --beam: #fff3a6; --pin-edge: #c4520a;
    }
    :root[data-dark="1"] {
      --land: #1b2430; --street: #253142; --park: #1f3a2d; --water: #1d4467; --ripple: #2e628f; --deck: #6f5539; --rail: #a07a52;
      --road: #3e4b60; --casing: #10161f; --route: #ff9a3c; --route-dim: #9a6038; --dot: #2a3343;
      --card: #2a313d; --card-text: #f9fafb; --amber-bg: #4b3a0f; --amber-text: #ffdb7d; --green-bg: #133820; --green-text: #8ff0b0;
      --truck: #22a597; --truck-edge: #0d4f48; --stripe: #f2e4c4; --glass: #a8d4ea; --chassis: #1c2026; --tire: #15181d; --hub: #aab4bf;
      --wh: #64778d; --wh-edge: #2f3d4e; --wh-roof: #2f3c4d; --wh-door: #8d9db0; --wh-line: #6e7f93;
      --brick: #b9513c; --brick-edge: #5e2519; --trim: #e9dcc5; --roof: #2c3750; --door: #5f3519; --win-glass: #ffd36b; --inside: #ffd36b;
      --house: #3c4456; --house-edge: #252b38; --house-roof: #874536; --house-win: #ffd36b; --tree: #2f6b3a; --tree-hi: #3f8a4c; --trunk: #5a3c22;
      --box: #c48f52; --box-top: #d8a96b; --box-edge: #6b4518; --box-in: #3f2710; --tape: #e9cf9f; --label: #f4f1ea; --label-ink: #2d3748; --bar: #b8bfca;
      --stamp: #ff3a2c; --paper: #2f3644; --paper-text: #fff3e0; --paper-edge: #ff9a3c; --peanut: #f6ead0; --peanut-2: #f6cfdb; --peanut-3: #cdebdc;
      --scrim: rgba(12, 16, 24, .62); --beam: #fff0a0; --pin-edge: #a8460a;
    }
    #win { background: var(--land); }
    #map, #fx { position: absolute; inset: 0; width: 100%; height: 100%; overflow: hidden; pointer-events: none; }
    #fx { z-index: 7; }
    [data-dark="0"] .beam { display: none; }
  
    #card {
      position: absolute; z-index: 8; box-sizing: border-box; display: flex; align-items: center; pointer-events: none;
      background: var(--card); color: var(--card-text); box-shadow: 0 6px 20px rgba(15, 23, 42, .16), 0 1px 2px rgba(15, 23, 42, .1);
      transition: background-color .35s, color .35s;
    }
    [data-dark="1"] #card, [data-dark="1"] #count { box-shadow: 0 6px 20px rgba(0, 0, 0, .45); }
    #card.delayed { background: var(--amber-bg); color: var(--amber-text); }
    #card.delivered { background: var(--green-bg); color: var(--green-text); }
    #icon { flex: none; overflow: visible; }
    #icon .beam { display: none; }
    #status {
      flex: 1 1 auto; min-width: 0; height: 100%; display: flex; align-items: center; overflow: hidden;
      font-weight: 850; line-height: 1.06; letter-spacing: -.012em; overflow-wrap: normal; word-break: normal;
    }
    #count {
      position: absolute; z-index: 9; box-sizing: border-box; display: flex; align-items: center; justify-content: center;
      white-space: nowrap; overflow: hidden; pointer-events: none; font-weight: 800; font-variant-numeric: tabular-nums;
      background: var(--card); color: var(--card-text); box-shadow: 0 4px 14px rgba(15, 23, 42, .16);
    }
    #count[hidden] { display: none; }
  
    #reveal { position: absolute; inset: 0; z-index: 3; pointer-events: none; }
    #reveal[hidden] { display: none; }
    #scrim { position: absolute; inset: 0; background: var(--scrim); }
    #boxB, #boxF { position: absolute; overflow: visible; }
    #words {
      position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center; text-align: center;
      background: var(--paper); color: var(--paper-text); font-weight: 850; line-height: 1.06; overflow: hidden;
      overflow-wrap: normal; word-break: normal; box-shadow: 0 8px 24px rgba(15, 23, 42, .2);
    }
    #words[hidden] { display: none; }
  
    .dot { fill: var(--dot); stroke: var(--route-dim); }
    .dot.on { fill: var(--route); stroke: var(--dot); }
    .pinBob { transform-box: fill-box; transform-origin: 50% 100%; animation: pinBob 1.8s ease-in-out infinite; }
    #pin.eager .pinBob { animation-duration: .75s; }
    @keyframes pinBob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-16%); } }
    #pin .pinCheck { display: none; }
    #pin.done .pinCheck { display: inline; }
    #pin.done .pinMark { display: none; }
    #pin.done .pinBob { animation: none; }
    .ear { transform-box: fill-box; transform-origin: 50% 12%; }
    #truck.moving .ear { animation: flap .15s ease-in-out infinite alternate; }
    @keyframes flap { from { transform: rotate(-8deg); } to { transform: rotate(-62deg); } }
    .face { opacity: 0; transform: translateY(45%); transform-box: fill-box; transform-origin: 50% 100%; transition: opacity .25s, transform .4s cubic-bezier(.2, .9, .3, 1.5); }
    #school.party .face, #school.eager .face.f1 { opacity: 1; transform: none; }
    .door { transform-box: fill-box; transition: transform .45s cubic-bezier(.3, .7, .3, 1); }
    .doorL { transform-origin: 0 50%; }
    .doorR { transform-origin: 100% 50%; }
    #school.party .door { transform: scaleX(.22); }
    .cowTail { transform-box: fill-box; transform-origin: 50% 0; animation: swish 2.6s ease-in-out infinite; }
    @keyframes swish { 0%, 100% { transform: rotate(10deg); } 50% { transform: rotate(-16deg); } }
    .blink { transform-box: fill-box; transform-origin: center; animation: blink 5s infinite; }
    @keyframes blink { 0%, 93%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.1); } }
    .bob, .wing, .gHead, .cHead, .note, .fish, .puff, .part { transform-box: fill-box; transform-origin: center; }
    .bob { transform-origin: 50% 100%; }
    .wing { transform-origin: 80% 40%; }
    body.rm #win *, body.rm #win *::before, body.rm #win *::after { animation: none !important; transition: none !important; }
  `,
  html: `
    <svg id="map" aria-hidden="true"></svg>
    <div id="reveal" hidden>
      <div id="scrim"></div>
      <svg id="boxB" viewBox="-72 -102 144 114" aria-hidden="true"></svg>
      <div id="words"></div>
      <svg id="boxF" viewBox="-72 -102 144 114" aria-hidden="true"></svg>
    </div>
    <svg id="fx" aria-hidden="true"></svg>
    <div id="card"><svg id="icon" viewBox="0 0 100 100" aria-hidden="true"></svg><div id="status"></div></div>
    <div id="count"></div>
  `,
  start(C) {
    'use strict';
    const { S, t, h, clamp, sleep } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), map = $('map'), fx = $('fx'), card = $('card'), icon = $('icon'), statusEl = $('status'), countEl = $('count');
    const reveal = $('reveal'), scrim = $('scrim'), boxB = $('boxB'), boxF = $('boxF'), wordsEl = $('words');
    const NS = 'http://www.w3.org/2000/svg';
    const n1 = v => Math.round(v * 10) / 10;
    const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const cssNum = (name, def) => parseFloat(getComputedStyle(win).getPropertyValue(name)) || def;
    const mctx = document.createElement('canvas').getContext('2d');
    let G = {}, E = {}, LM = {}, route = null, truckS = 0, face = 1, glide = null, delivered = false, finaleOn = false;
    let curStatus = '', gooseState = 'A', gooseP = null, gooseTw = null;
    let turn = 0;   // goes up at each redraw: an ending that still plays stops
    const now = () => C.gen() + '.' + turn;

    // ---- Pictures. Each is drawn around its own origin with its feet on y = 0. ----
    const carrot = () => `<path d="M-6,-10 Q0,-14 6,-10 L1,15 Q0,17 -1,15 Z" fill="#ff7a1a" stroke="#c4520a" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M-3.5,-3 H-.5 M1,3 H3.5 M-2.6,8 H-.4" stroke="#c4520a" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M0,-11 Q-9,-20 -7,-24 Q-1,-19 0,-11 Q1,-21 5,-26 Q8,-20 0,-11 Q9,-17 12,-13 Q6,-10 0,-11Z" fill="#3fae4f" stroke="#26803a" stroke-width="1" stroke-linejoin="round"/>`;
    const wheel = x => `<g transform="translate(${x} -10)"><g class="spin"><circle r="10" fill="var(--tire)"/><circle r="4.8" fill="var(--hub)"/><path d="M0,-4.8 V4.8 M-4.8,0 H4.8" stroke="var(--tire)" stroke-width="1.4"/></g></g>`;
    // The truck faces right. Its front bumper is at x = 53.
    const truckArt = () => `
      <ellipse cx="0" cy="0" rx="54" ry="4.5" fill="#000" opacity=".16"/>
      <rect x="-50" y="-72" width="70" height="56" rx="7" fill="var(--truck)" stroke="var(--truck-edge)" stroke-width="2.6"/>
      <rect x="-48.7" y="-37" width="67.4" height="7" fill="var(--stripe)"/>
      <g transform="translate(-15 -54) rotate(-35) scale(.95)">${carrot()}</g>
      <path d="M20,-16 V-58 Q20,-62 24,-62 H38 Q42,-62 44,-58 L51,-40 Q53,-36 53,-32 V-16 Z" fill="var(--truck)" stroke="var(--truck-edge)" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M24,-58 H37.6 L44.6,-41 H24 Z" fill="var(--glass)"/>
      <g><ellipse class="ear" cx="27.6" cy="-46" rx="3" ry="6.6" fill="#8a5a2b"/>
        <circle cx="32" cy="-48" r="6.4" fill="#d89b5c"/><ellipse cx="38.2" cy="-45.6" rx="4.2" ry="3" fill="#f2d3a9"/>
        <circle cx="41.6" cy="-46.6" r="1.5" fill="#2a1a0e"/><g class="blink"><circle cx="33.8" cy="-49.8" r="1.4" fill="#2a1a0e"/></g>
        <path d="M25.4,-51.6 Q32,-60 38.6,-52.4 L39.6,-51 L26,-51 Z" fill="var(--truck-edge)"/><path d="M37,-51.6 L44,-50.6" stroke="var(--truck-edge)" stroke-width="2" stroke-linecap="round"/></g>
      <path d="M20,-38 V-18" stroke="var(--truck-edge)" stroke-width="1.6"/><rect x="24" y="-34" width="6" height="2.4" rx="1.2" fill="var(--truck-edge)"/>
      <rect x="-53" y="-21" width="108" height="8" rx="4" fill="var(--chassis)"/>
      <circle cx="50.6" cy="-30" r="3.2" fill="#ffe27a" stroke="var(--truck-edge)" stroke-width="1"/>
      <rect x="-53.5" y="-46" width="3.6" height="9" rx="1.6" fill="#ff5a5a"/>
      ${wheel(-30)}${wheel(31)}`;
    const beamArt = () => `<path class="beam" d="M52,-30 L150,-52 L150,-4 Z" fill="url(#beamG)"/>`;
    const warehouseArt = () => `
      <ellipse cx="0" cy="1" rx="56" ry="4" fill="#000" opacity=".14"/>
      <rect x="-50" y="-64" width="100" height="64" fill="var(--wh)" stroke="var(--wh-edge)" stroke-width="2.5"/>
      <rect x="-54" y="-71" width="108" height="9" rx="3" fill="var(--wh-roof)"/>
      <g transform="translate(0 -85)"><circle r="13" fill="var(--trim)" stroke="var(--wh-roof)" stroke-width="2.6"/><g transform="rotate(-35) scale(.55)">${carrot()}</g></g>
      <rect x="-42" y="-58" width="84" height="7" rx="2" fill="var(--glass)"/>
      <rect x="-22" y="-44" width="44" height="44" fill="var(--wh-door)" stroke="var(--wh-edge)" stroke-width="2"/>
      <path d="M-22,-37 H22 M-22,-30 H22 M-22,-23 H22 M-22,-16 H22 M-22,-9 H22" stroke="var(--wh-line)" stroke-width="1.6"/>
      <rect x="-47" y="-16" width="16" height="16" fill="var(--box)" stroke="var(--box-edge)" stroke-width="1.5"/>
      <rect x="-44" y="-29" width="13" height="13" fill="var(--box)" stroke="var(--box-edge)" stroke-width="1.5"/>
      <rect x="29" y="-14" width="15" height="14" fill="var(--box)" stroke="var(--box-edge)" stroke-width="1.5"/>
      <path d="M-39,-16 V-11 M-37.5,-29 V-25 M36.5,-14 V-10" stroke="var(--tape)" stroke-width="2.4"/>`;
    const SKIN = ['#f3cba4', '#c98e5b', '#8d5a3b', '#f6d9bd'];
    const schoolArt = () => {
      let wins = '';
      [-38, -24, 14, 28].forEach((x, i) => {
        wins += `<rect x="${x}" y="-50" width="10" height="13" rx="1.5" fill="var(--win-glass)" stroke="var(--trim)" stroke-width="1.6"/>`;
        wins += `<g class="face f${i}" style="transition-delay:${(i * .08).toFixed(2)}s"><circle cx="${x + 5}" cy="-41" r="4" fill="${SKIN[i]}"/><circle cx="${x + 3.6}" cy="-41.8" r=".8" fill="#222"/><circle cx="${x + 6.4}" cy="-41.8" r=".8" fill="#222"/><path d="M${x + 3.4},-39.6 Q${x + 5},-37.8 ${x + 6.6},-39.6" stroke="#222" stroke-width=".8" fill="none" stroke-linecap="round"/></g>`;
      });
      return `
      <ellipse cx="0" cy="1" rx="54" ry="4" fill="#000" opacity=".14"/>
      <rect x="-13" y="-96" width="26" height="26" fill="var(--trim)" stroke="var(--brick-edge)" stroke-width="2"/>
      <path d="M-17,-95 L0,-110 L17,-95 Z" fill="var(--roof)" stroke="var(--brick-edge)" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M-6,-74 V-84 Q0,-92 6,-84 V-74 Z" fill="var(--roof)" opacity=".85"/><path d="M-4,-77 Q0,-90 4,-77 Z" fill="#f2b935"/>
      <rect x="-48" y="-62" width="96" height="62" fill="var(--brick)" stroke="var(--brick-edge)" stroke-width="2.5"/>
      <path d="M-48,-20 H48 M-48,-34 H-12 M12,-34 H48" stroke="var(--brick-edge)" stroke-width="1" opacity=".35"/>
      <path d="M-54,-60 L0,-81 L54,-60 Z" fill="var(--trim)" stroke="var(--brick-edge)" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="0" cy="-67.5" r="6" fill="#fff" stroke="var(--brick-edge)" stroke-width="1.6"/><path d="M0,-67.5 V-71.5 M0,-67.5 H3" stroke="#333" stroke-width="1.3" stroke-linecap="round"/>
      ${wins}
      <rect x="-11" y="-29" width="22" height="29" fill="var(--inside)"/>
      <rect class="door doorL" x="-11" y="-29" width="11" height="29" fill="var(--door)" stroke="var(--brick-edge)" stroke-width="1"/>
      <rect class="door doorR" x="0" y="-29" width="11" height="29" fill="var(--door)" stroke="var(--brick-edge)" stroke-width="1"/>
      <rect x="-17" y="-3" width="34" height="3.4" fill="var(--trim)"/>`;
    };
    const pinArt = () => `<g class="pinBob"><g class="pinMark"><path d="M0,0 C-3,-7 -13,-14 -13,-25 A13,13 0 1 1 13,-25 C13,-14 3,-7 0,0Z" fill="var(--route)" stroke="var(--pin-edge)" stroke-width="2.2"/><circle cy="-25" r="5.6" fill="#fff"/></g>
      <g class="pinCheck"><circle cy="-22" r="14" fill="#22c55e" stroke="#15803d" stroke-width="2"/><path d="M-6.5,-22 L-2,-17 L7,-28" stroke="#fff" stroke-width="3.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></g>`;
    // The cow faces right.
    const cowArt = () => `
      <g class="cowTail"><path d="M-34,-42 Q-42,-30 -39,-16" stroke="#333" stroke-width="5.4" fill="none" stroke-linecap="round"/><path d="M-34,-42 Q-42,-30 -39,-16" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/><ellipse cx="-39" cy="-14" rx="3" ry="4" fill="#333"/></g>
      ${[-26, -15, 13, 23].map(x => `<rect x="${x}" y="-24" width="7" height="24" rx="2.5" fill="#fff" stroke="#333" stroke-width="2"/><rect x="${x}" y="-4" width="7" height="4" rx="1.5" fill="#333"/>`).join('')}
      <ellipse cx="0" cy="-38" rx="36" ry="19" fill="#fff" stroke="#333" stroke-width="2.5"/>
      <path d="M-20,-50 Q-10,-56 -5,-46 Q-6,-37 -15,-38 Q-24,-42 -20,-50Z" fill="#333"/><ellipse cx="13" cy="-30" rx="8.5" ry="6.5" fill="#333"/><ellipse cx="-24" cy="-29" rx="5" ry="4" fill="#333"/>
      <ellipse cx="2" cy="-21" rx="6" ry="3.5" fill="#f7b3c2"/>
      <g class="cHead"><g transform="translate(38 -47)">
        <path d="M-6,-11 L-9,-18 M4,-11 L7,-18" stroke="#e7d4a6" stroke-width="3.4" stroke-linecap="round"/>
        <ellipse cx="-12" cy="-5" rx="6" ry="3.4" fill="#fff" stroke="#333" stroke-width="2" transform="rotate(-20 -12 -5)"/>
        <ellipse cx="0" cy="0" rx="13" ry="12" fill="#fff" stroke="#333" stroke-width="2.5"/>
        <ellipse cx="6" cy="5.5" rx="9.5" ry="7" fill="#f7b3c2" stroke="#333" stroke-width="2"/>
        <circle cx="3.4" cy="5.5" r="1.4" fill="#333"/><circle cx="9" cy="5.5" r="1.4" fill="#333"/>
        <g class="blink"><circle cx="-2" cy="-3.5" r="2.2" fill="#222"/></g></g></g>`;
    // The goose faces right.
    const gooseArt = () => `
      <path d="M-4,-21 V-2 M6,-21 V-2" stroke="#ff9a2a" stroke-width="4" stroke-linecap="round"/>
      <path d="M-10,-.5 H1 M0,-.5 H12" stroke="#ff9a2a" stroke-width="4.4" stroke-linecap="round"/>
      <path d="M-31,-41 L-42,-48 L-33,-33 Z" fill="#fff" stroke="#8994a3" stroke-width="2" stroke-linejoin="round"/>
      <path d="M-31,-41 Q-36,-27 -22,-20 Q0,-12 18,-22 Q28,-31 20,-45 Q0,-53 -31,-41Z" fill="#fff" stroke="#8994a3" stroke-width="2.5"/>
      <path class="wing" d="M-19,-41 Q0,-48 11,-36 Q-4,-26 -19,-32Z" fill="#e8edf3" stroke="#8994a3" stroke-width="2"/>
      <g class="gHead"><path d="M13,-40 Q23,-62 16,-80" stroke="#8994a3" stroke-width="14" fill="none" stroke-linecap="round"/><path d="M13,-40 Q23,-62 16,-80" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round"/>
        <circle cx="18" cy="-84" r="9.5" fill="#fff" stroke="#8994a3" stroke-width="2.5"/>
        <path d="M25,-88 L41,-84 L25,-79 Z" fill="#ff9a2a" stroke="#d9771a" stroke-width="1.5" stroke-linejoin="round"/>
        <g class="blink"><circle cx="20.5" cy="-87.5" r="1.9" fill="#1d1b2b"/></g>
        <path class="honkL" d="M46,-94 L53,-99 M47,-84 H56 M46,-74 L53,-69" stroke="var(--card-text)" stroke-width="2.6" stroke-linecap="round" opacity="0"/></g>`;
    const houseArt = () => `<rect x="-11" y="-15" width="22" height="15" fill="var(--house)" stroke="var(--house-edge)" stroke-width="1.4"/><path d="M-14,-14 L0,-26 L14,-14Z" fill="var(--house-roof)" stroke="var(--house-edge)" stroke-width="1.4" stroke-linejoin="round"/><rect x="-3" y="-8" width="6" height="8" fill="var(--door)"/><rect x="4" y="-12" width="4.6" height="4.6" fill="var(--house-win)"/><rect x="-8.6" y="-12" width="4.6" height="4.6" fill="var(--house-win)"/>`;
    const treeArt = () => `<rect x="-1.6" y="-11" width="3.2" height="11" fill="var(--trunk)"/><circle cy="-18" r="9.5" fill="var(--tree)"/><circle cx="-3" cy="-21" r="4.5" fill="var(--tree-hi)" opacity=".7"/>`;
    const fishArt = () => `<path d="M7,0 L14,-6 L13,0 L14,6 Z" fill="#ff8a3d"/><ellipse rx="9" ry="5" fill="#ffa24d" stroke="#d96a1f" stroke-width="1.2"/><circle cx="-4.5" cy="-1.2" r="1.3" fill="#1d1b2b"/>`;
    const peanut = (fill) => `<g fill="${fill}" stroke="var(--box-edge)" stroke-width=".7" stroke-opacity=".35"><circle cx="-2.7" r="3.1"/><circle cx="2.7" r="3.1"/></g>`;
    const boxIcon = () => `<path d="M-46,-62 L-40,-74 L40,-74 L46,-62Z" fill="var(--box-top)" stroke="var(--box-edge)" stroke-width="3" stroke-linejoin="round"/><rect x="-46" y="-62" width="92" height="62" fill="var(--box)" stroke="var(--box-edge)" stroke-width="3" stroke-linejoin="round"/><path d="M-7,-74 H7 L8,-62 V-44 H-8 V-62Z" fill="var(--tape)"/><rect x="-36" y="-30" width="34" height="20" rx="2" fill="var(--label)"/>`;
    function iconSvg(key) {
      if (key === 'ready') return `<g transform="translate(50 84) scale(.74)">${boxIcon()}</g>`;
      if (key === 'goose') return `<g transform="translate(43 95) scale(.9)">${gooseArt()}</g>`;
      if (key === 'cow') return `<g transform="translate(43 82) scale(.95)">${cowArt()}</g>`;
      if (key === 'almost') return `<g transform="translate(50 90) scale(2.3)"><path d="M0,0 C-3,-7 -13,-14 -13,-25 A13,13 0 1 1 13,-25 C13,-14 3,-7 0,0Z" fill="var(--route)" stroke="var(--pin-edge)" stroke-width="2.2"/><circle cy="-25" r="5.6" fill="#fff"/></g>`;
      if (key === 'delivered') return `<circle cx="50" cy="50" r="42" fill="#22c55e"/><path d="M29,51 L44,66 L72,35" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
      return `<g transform="translate(48 79) scale(.88)">${truckArt()}</g>`;
    }

    // ---- The route ----
    function smooth(P) {
      let d = '';
      for (let i = 0; i < P.length - 1; i++) {
        const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || P[i + 1];
        let c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 }, c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
        if (i === 0) c1 = { x: p1.x + (p2.x - p1.x) / 3, y: p1.y };
        if (i === P.length - 2) c2 = { x: p2.x - (p2.x - p1.x) / 3, y: p2.y };
        d += ` C${n1(c1.x)},${n1(c1.y)} ${n1(c2.x)},${n1(c2.y)} ${n1(p2.x)},${n1(p2.y)}`;
      }
      return d;
    }
    function geometry(w, hh) {
      const btn = cssNum('--btn', 40), gap = cssNum('--btn-gap', 8);
      const m = Math.round(clamp(Math.min(w, hh) * .028, 4, 18));
      const cardH = Math.round(clamp(Math.min(hh * .18, w * .34), 32, 150));
      const countH = Math.round(Math.max(btn, Math.min(hh * .085, 84)));
      const band = countH + gap * 2;
      const g = { w, h: hh, btn, gap, m, cardH, countH, band, x0: m, x1: w - m, y0: m + cardH + Math.max(m, 6), y1: hh - band };
      const rw = g.x1 - g.x0, rh = g.y1 - g.y0, ratio = rh / rw;
      const lanes = ratio < .6 ? 1 : ratio < 1.1 ? 2 : ratio < 1.8 ? 3 : 4;
      const T = lanes === 1 ? clamp(Math.min(rh * .4, rw * .165), 28, 210) : clamp(Math.min(rh / lanes * .74, rw * .3), 28, 190);
      const roadW = clamp(T * .3, 8, 58), schoolH = T * 1.45;
      let d, A, B, endDir = 1;
      if (lanes === 1) {
        const yLow = g.y1 - T * .1 - roadW * .25, yHigh = g.y0 + T * .8;
        A = { x: g.x0 + T * .95, y: yLow };
        B = { x: g.x1 - T * 1.05, y: clamp(g.y0 + schoolH, yHigh, yLow) };
        const lead = T * .42, a2 = { x: A.x + lead, y: A.y }, b2 = { x: B.x - lead, y: B.y };
        const span = b2.x - a2.x, segs = clamp(Math.round(span / Math.max(40, rh * .5)), 2, 5);
        const amp = Math.max(0, (yLow - yHigh) * .3), P = [];
        for (let i = 0; i <= segs; i++) {
          const k = i / segs;
          let y = a2.y + (b2.y - a2.y) * k;
          if (i > 0 && i < segs) y += (i % 2 ? -1 : 1) * amp;
          P.push({ x: a2.x + span * k, y: clamp(y, yHigh, yLow) });
        }
        d = `M${n1(A.x)},${n1(A.y)} L${n1(a2.x)},${n1(a2.y)}${smooth(P)} L${n1(B.x)},${n1(B.y)}`;
      } else {
        const yTop = g.y0 + schoolH, yBot = g.y1 - T * .1 - roadW * .25;
        const dd = (yBot - yTop) / (lanes - 1), r = dd / 2, xl = g.x0 + r, xr = g.x1 - r;
        A = { x: g.x0 + T * .95, y: yBot };
        d = `M${n1(A.x)},${n1(yBot)}`;
        for (let i = 0; i < lanes; i++) {
          const y = yBot - dd * i, right = i % 2 === 0;
          if (i === lanes - 1) { const bx = right ? g.x1 - T * 1.05 : g.x0 + T * 1.05; d += ` H${n1(bx)}`; B = { x: bx, y }; endDir = right ? 1 : -1; }
          else d += ` H${n1(right ? xr : xl)} A${n1(r)},${n1(r)} 0 0 ${right ? 0 : 1} ${n1(right ? xr : xl)},${n1(y - dd)}`;
        }
      }
      return Object.assign(g, { lanes, T, roadW, d, A, B, endDir });
    }
    function at(s) {
      const L = G.L;
      if (s < 0) { const p = at(0); return { x: p.x + p.tx * s, y: p.y + p.ty * s, tx: p.tx, ty: p.ty }; }
      if (s > L) { const p = at(L); return { x: p.x + p.tx * (s - L), y: p.y + p.ty * (s - L), tx: p.tx, ty: p.ty }; }
      const a = route.getPointAtLength(Math.max(0, s - 1)), b = route.getPointAtLength(Math.min(L, s + 1)), p = route.getPointAtLength(s);
      const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
      return { x: p.x, y: p.y, tx: dx / l, ty: dy / l };
    }
    const sK = k => G.s0 + (G.sEnd - G.s0) * clamp(k, 0, S.goal) / S.goal;

    // How much of box a lies inside box b, from 0 to 1. Boxes are [x0, y0, x1, y1].
    const hit = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])) / ((a[2] - a[0]) * (a[3] - a[1]) || 1);
    const gooseBox = q => { const kg = G.T * .34 / 100; return [q.x - 42 * kg, q.y - 94 * kg, q.x + 42 * kg, q.y]; };
    // The goose for stop k: where it waits (A), where it stands on the road, and where it ends up across the road (B).
    // On a hairpin the truck is nudged inside the window, so the goose stands ahead of where the truck really sits.
    function goosePlan(k) {
      const g = G, T = g.T, tp = pose(sK(k), 1), dx = tp.x - tp.F.x, dy = tp.y - tp.F.y;
      const on = d => { const q = at(sK(k) + T * d); return { x: q.x + dx, y: q.y + dy, tx: q.tx }; };
      const p = on(.42), b = on(.12), dir = p.tx >= 0 ? 1 : -1;
      // Across the road it stands in the grass, a little lower where the road is steep, so the truck clears its head.
      const drop = g.roadW * .5 / Math.max(Math.abs(b.tx), .55) + T * .22, below = b.y + drop <= g.y1 + 2;
      const road = { x: p.x, y: p.y + g.roadW * .12 };
      // It waits on the far side and crosses to the near side, where the truck drives on behind it. With no room
      // below the road, it steps back to the far side.
      const A = below ? { x: p.x - dir * T * .06, y: p.y - g.roadW * .62 } : { x: p.x - dir * T * .28, y: p.y - g.roadW * .62 };
      const B = below ? { x: b.x, y: b.y + drop } : { x: p.x - dir * T * .3, y: p.y - g.roadW * .8 };
      const clear = hit(gooseBox(road), tp.box) < .15 && (k < 1 || hit(gooseBox(A), pose(sK(k - 1), 1).box) < .15);
      return { dir, below, road, A, B, clear };
    }
    // The cow stands in a field just past its stop. Below a one-lane road when there is room. On a winding road that
    // space belongs to the lane below, so it stands past its stop instead.
    function cowPlan(k) {
      const g = G, T = g.T, q = at(sK(k) + T * .3), feet = q.y + g.roadW * .62 + T * .29;
      const p = g.lanes === 1 && feet <= g.y1 + 2 ? { x: q.x, y: feet } : (() => { const r = at(sK(k) + T * .62); return { x: r.x, y: r.y - g.roadW * .55 }; })();
      return { x: clamp(p.x, g.x0 + T * .25, g.x1 - T * .25), y: p.y, f: q.tx >= 0 ? -1 : 1 };
    }

    // Silly stops: the goose, the bridge, and the cow each claim a stop in the middle of the trip.
    function pickStops() {
      const used = new Set([0, 1, S.goal - 1, S.goal]), lo = 2, hi = S.goal - 2;
      const dry = (x, y, pad) => !G.river || Math.abs(x - G.river.fxr(y)) > G.river.w * .5 + pad;
      const pick = (frac, ok = () => true) => {
        if (hi < lo) return -1;
        const k0 = Math.round(frac * S.goal);
        for (let dk = 0; dk <= S.goal; dk++) for (const k of dk ? [k0 + dk, k0 - dk] : [k0]) if (k >= lo && k <= hi && !used.has(k) && ok(k)) { used.add(k); return k; }
        return -1;
      };
      LM = {};
      G.river = null;
      // The goose first: it is the best joke. It stands where the road runs mostly sideways, in plain sight of the
      // truck. Where it can, it crosses to the near side of the road, so it stays in front of the truck after.
      const flat = (k, ahead, lim = .8) => [0, ahead].every(d => Math.abs(at(sK(k) + G.T * d).tx) > lim);
      const gooseOk = (k, near) => {
        const p = at(sK(k) + G.T * .42);
        if (!(flat(k, .45, .55) && p.x < G.x1 - G.T * .2 && p.x > G.x0 + G.T * .2)) return false;
        const gp = goosePlan(k);
        return gp.clear && (!near || gp.below);
      };
      LM.goose = pick(.74, k => gooseOk(k, true));
      if (LM.goose < 0) LM.goose = pick(.74, k => gooseOk(k, false));
      LM.gp = LM.goose >= 0 ? goosePlan(LM.goose) : null;
      const gooseDry = () => { if (LM.goose < 0) return true; const p = at(sK(LM.goose) + G.T * .42); return dry(p.x, p.y, G.T * .5); };
      // Then the bridge, where the river misses the goose.
      LM.bridge = pick(.5, k => { if (Math.abs(at(sK(k) - G.T * .5).tx) <= .8) return false; LM.bridge = k; riverGeo(gooseDry); return gooseDry(); });
      riverGeo(gooseDry);
      const gooseHit = c => LM.gp && [LM.gp.A, LM.gp.B].some(q => hit([c.x - G.T * .25, c.y - G.T * .3, c.x + G.T * .25, c.y], gooseBox(q)) > 0);
      LM.cow = S.goal >= 6 ? pick(.26, k => {
        const one = G.lanes === 1, p = at(sK(k) + G.T * (one ? .3 : .62)), cy = one ? p.y + G.T * .3 : p.y - G.T * .2;
        return flat(k, one ? .45 : .85) && p.x < G.x1 - G.T * .3 && p.x > G.x0 + G.T * .3 && dry(p.x, cy, G.T * .3) && !gooseHit(cowPlan(k));
      }) : -1;
      // The plain stops take turns with three lines.
      LM.plain = [];
      for (let k = lo; k <= hi; k++) if (k !== LM.goose && k !== LM.bridge && k !== LM.cow) LM.plain.push(k);
    }
    function riverGeo(ok = () => true) {
      const g = G;
      let sb = LM.bridge >= 0 ? sK(LM.bridge) - g.T * .5 : null;
      if (sb == null) {
        // No bridge stop: the river still crosses the road, somewhere flat that misses the goose.
        for (let i = 0; i < 80 && sb == null; i++) {
          const s = g.L * (.5 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .01);
          if (Math.abs(at(s).tx) > .85) { riverAt(s); if (ok()) sb = s; }
        }
        if (sb == null) sb = g.L * .5;
      }
      riverAt(sb);
    }
    function riverAt(sb) {
      const g = G;
      const p = at(sb), slope = clamp(-p.ty / (Math.abs(p.tx) < .05 ? .05 : p.tx), -.6, .6), amp = g.roadW * .7, per = g.T * .55;
      const fxr = y => p.x + (y - p.y) * slope + amp * Math.sin((y - p.y) / per);
      const pts = [];
      for (let y = -12; y <= g.h + 12; y += 6) pts.push(`${n1(fxr(y))},${n1(y)}`);
      const cross = [];
      for (let i = 1; i < g.samples.length; i++) {
        const [ax, ay, as] = g.samples[i - 1], [bx, by, bs] = g.samples[i];
        const d1 = ax - fxr(ay), d2 = bx - fxr(by);
        if (d1 * d2 < 0) cross.push(as + (bs - as) * (d1 / (d1 - d2)));
      }
      g.river = { d: 'M' + pts.join(' L'), fxr, sb, p, w: g.roadW * 1.9, cross };
    }
    function nearRoute(x, y, d) { const d2 = d * d; return G.samples.some(([sx, sy]) => (sx - x) * (sx - x) + (sy - y) * (sy - y) < d2); }
    function decor(rnd) {
      const g = G, gs = clamp(g.T * 1.25, 34, 230), sw = g.roadW * .42;
      const ox = -rnd() * gs, oy = g.y0 - rnd() * gs * .6;
      let streets = '', parks = '', stickers = '';
      for (let x = ox; x < g.w + gs; x += gs) streets += `M${n1(x)},0 V${g.h} `;
      for (let y = oy; y < g.h + gs; y += gs) streets += `M0,${n1(y)} H${g.w} `;
      const boxes = g.keep;
      const inBox = (x, y, pad) => boxes.some(b => x > b[0] - pad && x < b[2] + pad && y > b[1] - pad && y < b[3] + pad);
      for (let x = ox; x < g.w; x += gs) for (let y = oy; y < g.h; y += gs) {
        const cx = x + gs / 2, cy = y + gs / 2;
        if (cy < g.y0 - gs * .15 || cy > g.h + gs * .2) continue;
        if (nearRoute(cx, cy, g.roadW * .5 + gs * .45)) continue;
        if (Math.abs(cx - g.river.fxr(cy)) < g.river.w * .5 + gs * .3) continue;
        if (inBox(cx, cy, gs * .35)) continue;
        const r = rnd(), k = gs / 100;
        if (r < .32) {
          parks += `<rect x="${n1(cx - gs * .36)}" y="${n1(cy - gs * .3)}" width="${n1(gs * .72)}" height="${n1(gs * .6)}" rx="${n1(gs * .14)}" fill="var(--park)"/>`;
          stickers += `<g transform="translate(${n1(cx - gs * .14)} ${n1(cy + gs * .12)}) scale(${(k * 1.3).toFixed(3)})">${treeArt()}</g><g transform="translate(${n1(cx + gs * .16)} ${n1(cy + gs * .04)}) scale(${(k * 1.05).toFixed(3)})">${treeArt()}</g>`;
        } else if (r < .74) {
          stickers += `<g transform="translate(${n1(cx - gs * .12)} ${n1(cy + gs * .16)}) scale(${(k * 1.15).toFixed(3)})">${houseArt()}</g>`;
          if (rnd() < .6) stickers += `<g transform="translate(${n1(cx + gs * .2)} ${n1(cy + gs * .2)}) scale(${(k * .95).toFixed(3)})">${treeArt()}</g>`;
        } else {
          stickers += `<g transform="translate(${n1(cx)} ${n1(cy + gs * .18)}) scale(${(k * 1.2).toFixed(3)})">${treeArt()}</g>`;
        }
      }
      return { streets: `<path d="${streets}" stroke="var(--street)" stroke-width="${n1(sw)}" fill="none"/>`, parks, stickers };
    }

    function build() {
      const g = G, T = g.T;
      map.setAttribute('viewBox', `0 0 ${g.w} ${g.h}`);
      fx.setAttribute('viewBox', `0 0 ${g.w} ${g.h}`);
      map.innerHTML = `<path id="rt" d="${g.d}" fill="none"/>`;
      route = map.querySelector('#rt');
      g.L = route.getTotalLength();
      g.s0 = Math.min(T * .8, g.L * .2); g.sEnd = g.L - T * .05;
      g.samples = [];
      const step = Math.max(2, g.roadW * .4);
      for (let s = 0; s <= g.L; s += step) { const p = route.getPointAtLength(s); g.samples.push([p.x, p.y, s]); }
      g.stops = [];
      for (let k = 0; k <= S.goal; k++) g.stops.push(sK(k));
      pickStops();
      const ks = T * .9 / 100, kw = T * .9 / 100, kc = T * .42 / 100;
      const whX = g.A.x - T * .5, scX = g.B.x + g.endDir * T * .55;
      g.keep = [[whX - T * .5, g.A.y - T * .9, whX + T * .5, g.A.y + 4], [scX - T * .5, g.B.y - T * 1.3, scX + T * .5, g.B.y + 4]];
      // The cow stands in its field. The goose waits by the road, steps onto it, then crosses.
      if (LM.cow >= 0) {
        LM.cowP = cowPlan(LM.cow);
        g.keep.push([LM.cowP.x - T * .25, LM.cowP.y - T * .3, LM.cowP.x + T * .25, LM.cowP.y]);
      }
      if (LM.goose >= 0) {
        const gp = LM.gp;
        LM.gooseDir = gp.dir; LM.gooseRoad = gp.road; LM.gooseA = gp.A; LM.gooseB = gp.B;
        [gp.A, gp.B].forEach(q => g.keep.push([q.x - T * .2, q.y - T * .36, q.x + T * .2, q.y]));
      }
      const dec = decor(C.rng(21));   // (the same town each time: the truck drives home through it)
      const rw = g.river.w;
      let decks = '', rails = '';
      g.river.cross.forEach(sc => {
        const line = off => { const pts = []; for (let s = sc - rw * .7; s <= sc + rw * .7 + .1; s += rw * .2) { const q = at(s); pts.push(`${n1(q.x - q.ty * off)},${n1(q.y + q.tx * off)}`); } return pts.join(' '); };
        decks += `<polyline points="${line(0)}" fill="none" stroke="var(--deck)" stroke-width="${n1(g.roadW * 1.7)}" stroke-linejoin="round"/>`;
        [-1, 1].forEach(side => { rails += `<polyline points="${line(side * g.roadW * .7)}" fill="none" stroke="var(--rail)" stroke-width="${n1(Math.max(1.5, g.roadW * .13))}" stroke-linecap="round" stroke-linejoin="round"/>`; });
      });
      const spacing = g.stops.length > 1 ? g.stops[1] - g.stops[0] : 100;
      const rd = clamp(Math.min(spacing * .3, g.roadW * .62), 1.6, 24);
      g.rd = rd;
      let dots = '';
      g.stops.forEach((s, i) => { const q = at(s); dots += `<circle class="dot" data-i="${i}" cx="${n1(q.x)}" cy="${n1(q.y)}" r="${n1(rd)}" stroke-width="${n1(rd * .4)}"/>`; });
      const pinY = g.B.y - 114 * ks;
      const kg = T * .34 / 100;
      map.innerHTML = `
        <defs><linearGradient id="beamG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color:var(--beam)" stop-opacity=".6"/><stop offset="1" style="stop-color:var(--beam)" stop-opacity="0"/></linearGradient></defs>
        <rect width="${g.w}" height="${g.h}" fill="var(--land)"/>
        ${dec.streets}${dec.parks}
        <path d="${g.river.d}" fill="none" stroke="var(--water)" stroke-width="${n1(rw)}" stroke-linejoin="round"/>
        <path d="${g.river.d}" fill="none" stroke="var(--ripple)" stroke-width="${n1(Math.max(1, rw * .07))}" stroke-dasharray="${n1(rw * .5)} ${n1(rw * .9)}" stroke-linecap="round" transform="translate(${n1(-rw * .18)} 0)"/>
        ${decks}
        <path id="rt" d="${g.d}" fill="none" stroke="var(--casing)" stroke-width="${n1(g.roadW + Math.max(2, g.roadW * .16) * 2)}" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="${g.d}" fill="none" stroke="var(--road)" stroke-width="${n1(g.roadW)}" stroke-linecap="round" stroke-linejoin="round"/>
        ${rails}
        <path d="${g.d}" fill="none" stroke="var(--route-dim)" stroke-width="${n1(g.roadW * .2)}" stroke-dasharray="0.1 ${n1(g.roadW * .5)}" stroke-linecap="round"/>
        <path id="done" d="${g.d}" fill="none" stroke="var(--route)" stroke-width="${n1(g.roadW * .44)}" stroke-linecap="round" stroke-linejoin="round"/>
        <g id="dots" style="${rd < 2.2 ? 'display:none' : ''}">${dots}</g>
        <g>${dec.stickers}</g>
        <g id="wh" transform="translate(${n1(whX)} ${n1(g.A.y)}) scale(${kw.toFixed(4)})">${warehouseArt()}</g>
        <g id="school" transform="translate(${n1(scX)} ${n1(g.B.y)}) scale(${ks.toFixed(4)})">${schoolArt()}</g>
        ${LM.cow >= 0 ? `<g id="cow" transform="translate(${n1(LM.cowP.x)} ${n1(LM.cowP.y)}) scale(${(LM.cowP.f * kc).toFixed(4)} ${kc.toFixed(4)})">${cowArt()}</g>` : ''}
        ${LM.goose >= 0 && !LM.gp.below ? `<g id="goose">${gooseArt()}</g>` : ''}
        <g id="fish" style="display:none"><g class="fish">${fishArt()}</g></g>
        <g id="truck"><g transform="translate(-50 0)">${beamArt()}<g id="tBody" class="bob">${truckArt()}</g></g></g>
        ${LM.goose >= 0 && LM.gp.below ? `<g id="goose">${gooseArt()}</g>` : ''}
        <g id="pin" transform="translate(${n1(scX)} ${n1(pinY)}) scale(${ks.toFixed(4)})">${pinArt()}</g>
        <g id="fxm"></g>`;
      route = map.querySelector('#rt');
      E = {};
      ['done', 'truck', 'tBody', 'school', 'pin', 'cow', 'goose', 'fish', 'fxm'].forEach(id => E[id] = map.querySelector('#' + id));
      E.dots = [...map.querySelectorAll('.dot')];
      E.spins = [...E.truck.querySelectorAll('.spin')];
      G.kg = kg;
      gooseP = null;
    }

    // ---- Placing things ----
    // The truck rides on the road: its front at the stop, its body along the road behind it, upright, inside the window.
    // Which way it faces where the road runs straight up: the way it faced as it drove there.
    function faceAt(s) {
      const g = G, by = g.T * .1;
      if (!g.faces) { g.faces = []; let f = 1; for (let q = 0; q <= g.L; q += by) g.faces.push(f = pose(q, f).f); }
      return g.faces[clamp(Math.floor(s / by), 0, g.faces.length - 1)];
    }
    function pose(s, was = faceAt(s)) {
      const g = G, T = g.T, k = T / 100;
      const F = at(s), R = at(s - T * .85), dx = F.x - R.x, dy = F.y - R.y, len = Math.hypot(dx, dy) || 1;
      const f = dx > len * .2 ? 1 : dx < -len * .2 ? -1 : was;
      const r = clamp(f > 0 ? Math.atan2(dy, dx) : Math.atan2(-dy, -dx), -.24, .24);
      // The tilted truck's corners, so even a truck on a hairpin stays inside the window.
      const c = Math.cos(r), sn = Math.sin(r);
      let x0 = 0, x1 = 0, y0 = 0, y1 = 0;
      [[-105, -73], [6, -73], [-105, 5], [6, 5]].forEach(([cx, cy]) => {
        const ax = cx * k * f, ay = cy * k, px = ax * c - ay * sn, py = ax * sn + ay * c;
        x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
      });
      const x = clamp(F.x, 3 - x0, g.w - 3 - x1), y = clamp(F.y, g.y0 - y0, g.h - 2 - y1);
      return { x, y, r, f, k, F, box: [x + x0, y + y0, x + x1, y + y1] };
    }
    function placeTruck(s) {
      truckS = s;
      const g = G, { x, y, r, f, k } = pose(s);
      face = f;
      g.tf = { x, y, r, f, k };
      E.truck.setAttribute('transform', `translate(${n1(x)} ${n1(y)}) rotate(${n1(r * 180 / Math.PI)}) scale(${(f * k).toFixed(4)} ${k.toFixed(4)})`);
      const ang = (s / (10 * k)) * 180 / Math.PI % 360;
      E.spins.forEach(w => w.setAttribute('transform', `rotate(${n1(ang)})`));
      E.done.setAttribute('stroke-dasharray', `${n1(Math.max(0, s))} ${n1(g.L + 20)}`);
      E.dots.forEach((d, i) => d.classList.toggle('on', g.stops[i] <= s + 1));
    }
    // A point drawn in the truck's own units, on the map.
    function toMap(lx, ly) {
      const { x, y, r, f, k } = G.tf, ax = (lx - 50) * k * f, ay = ly * k, c = Math.cos(r), sn = Math.sin(r);
      return { x: x + ax * c - ay * sn, y: y + ax * sn + ay * c };
    }
    const goosePos = st => st === 'road' ? LM.gooseRoad : st === 'B' ? LM.gooseB : LM.gooseA;
    const gooseFor = n => n < LM.goose ? 'A' : n === LM.goose ? 'road' : 'B';
    function placeGoose(p, rot = 0) {
      gooseP = p;
      E.goose.setAttribute('transform', `translate(${n1(p.x)} ${n1(p.y)}) rotate(${n1(rot)}) scale(${(-LM.gooseDir * G.kg).toFixed(4)} ${G.kg.toFixed(4)})`);
    }
    function setGoose(st, animate, delay = 0) {
      if (!E.goose) return;
      const was = gooseState;
      gooseState = st;
      if (gooseTw) { gooseTw.cancel(); gooseTw = null; }
      const to = goosePos(st);
      if (!animate || S.rm || (was === st && gooseP)) { placeGoose(to); return; }
      const from = gooseP || goosePos(was), g0 = now();
      const go = () => {
        if (g0 !== now() && delay) return;
        gooseTw = C.tween(360, (e, kk) => placeGoose({ x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e }, Math.sin(kk * Math.PI * 4) * 9), C.ease.inOut);
        gooseTw.then(ok => { if (ok && st === 'road') honk(); });
      };
      if (delay) setTimeout(go, delay); else go();
    }
    function honk() {
      if (!E.goose || S.rm) return;
      SND.honk();
      const head = E.goose.querySelector('.gHead'), wing = E.goose.querySelector('.wing'), lines = E.goose.querySelector('.honkL');
      head.animate([{ transform: 'none' }, { transform: 'translate(4%, -6%) rotate(-6deg)', offset: .3 }, { transform: 'none', offset: .5 }, { transform: 'translate(4%, -6%) rotate(-6deg)', offset: .75 }, { transform: 'none' }], { duration: 640 });
      wing.animate([{ transform: 'none' }, { transform: 'rotate(-38deg)' }, { transform: 'none' }, { transform: 'rotate(-38deg)' }, { transform: 'none' }], { duration: 640 });
      lines.animate([{ opacity: 0 }, { opacity: 1, offset: .25 }, { opacity: 0, offset: .5 }, { opacity: 1, offset: .75 }, { opacity: 0 }], { duration: 640 });
      card.animate([{ transform: 'none' }, { transform: 'rotate(-1.2deg)' }, { transform: 'rotate(1.2deg)' }, { transform: 'none' }], { duration: 360, delay: 120 });
    }
    function moo() {
      if (!E.cow || S.rm) return;
      SND.moo();
      E.cow.querySelector('.cHead').animate([{ transform: 'none' }, { transform: 'rotate(-12deg) translateY(-4%)', offset: .35 }, { transform: 'rotate(6deg)', offset: .7 }, { transform: 'none' }], { duration: 900, easing: 'ease-in-out' });
      const kc = G.T * .42 / 100, p = LM.cowP;
      const note = document.createElementNS(NS, 'path');
      const nx = p.x + LM.cowP.f * 44 * kc, ny = p.y - 66 * kc, u = G.T * .06;
      note.setAttribute('d', `M${n1(nx)},${n1(ny)} v${n1(-u * 2.4)} l${n1(u * 1.4)},${n1(u * .5)} M${n1(nx)},${n1(ny)} m${n1(-u * .7)},0 a${n1(u * .7)},${n1(u * .55)} 0 1 0 ${n1(u * 1.4)},0 a${n1(u * .7)},${n1(u * .55)} 0 1 0 ${n1(-u * 1.4)},0`);
      note.setAttribute('stroke', 'var(--route)'); note.setAttribute('stroke-width', n1(Math.max(1.6, u * .45))); note.setAttribute('fill', 'var(--route)'); note.setAttribute('stroke-linecap', 'round');
      E.fxm.appendChild(note);
      note.animate([{ transform: 'translate(0,0)', opacity: 0 }, { opacity: 1, offset: .25 }, { transform: `translate(${n1(u * 2)}px, ${n1(-u * 5)}px)`, opacity: 0 }], { duration: 1300, easing: 'ease-out' }).onfinish = () => note.remove();
    }
    function fishJump() {
      if (S.rm || !E.fish) return;
      const g = G, rv = g.river, y0 = rv.p.y + rv.w * 1.4, x0 = rv.fxr(y0), x1 = rv.fxr(y0 + rv.w * 1.2), y1 = y0 + rv.w * 1.2, k = g.roadW / 22;
      E.fish.style.display = '';
      const a = E.fish.animate([
        { transform: `translate(${n1(x0)}px, ${n1(y0)}px) scale(${k}) rotate(60deg)`, opacity: 0 },
        { transform: `translate(${n1((x0 + x1) / 2)}px, ${n1(y0 - g.T * .32)}px) scale(${k}) rotate(0deg)`, opacity: 1, offset: .5 },
        { transform: `translate(${n1(x1)}px, ${n1(y1)}px) scale(${k}) rotate(-70deg)`, opacity: 0 }], { duration: 900, easing: 'ease-in-out', delay: 250 });
      a.onfinish = () => { E.fish.style.display = 'none'; };
      setTimeout(() => SND.splash(), 1050);
    }
    function puffs() {
      if (S.rm) return;
      for (let i = 0; i < 3; i++) {
        const p = toMap(-56, -14), c = document.createElementNS(NS, 'circle'), r0 = G.T * .05;
        c.setAttribute('cx', n1(p.x)); c.setAttribute('cy', n1(p.y)); c.setAttribute('r', n1(r0));
        c.setAttribute('fill', 'var(--wh-line)'); c.setAttribute('class', 'puff');
        E.fxm.appendChild(c);
        const dx = -G.tf.f * G.T * (.12 + i * .08);
        c.animate([{ transform: 'translate(0,0) scale(.6)', opacity: .85 }, { transform: `translate(${n1(dx)}px, ${n1(-G.T * .1)}px) scale(${1.6 + i * .4})`, opacity: 0 }], { duration: 700, delay: i * 110, easing: 'ease-out', fill: 'backwards' }).onfinish = () => c.remove();
      }
    }
    function settle() {
      if (S.rm) return;
      E.tBody.animate([{ transform: 'none' }, { transform: 'scale(1.03, .93)', offset: .4 }, { transform: 'scale(.99, 1.02)', offset: .75 }, { transform: 'none' }], { duration: 320, easing: 'ease-out' });
    }
    function setSchool(mode) {
      E.school.classList.toggle('party', mode === 'party');
      E.school.classList.toggle('eager', mode === 'eager');
      E.pin.classList.toggle('eager', mode === 'eager');
      E.pin.classList.toggle('done', mode === 'party');
    }

    // ---- The card and the count ----
    function statusKey(n) {
      if (n >= S.goal) return 'delivered';
      if (n === 0) return 'ready';
      if (n === S.goal - 1) return 'almost';
      if (n === 1) return 'left';
      if (n === LM.goose) return 'goose';
      if (n === LM.bridge) return 'bridge';
      if (n === LM.cow) return 'cow';
      return ['onWay', 'beep', 'rolling'][Math.max(0, LM.plain.indexOf(n)) % 3];
    }
    function layoutCard() {
      const g = G, pad = Math.round(clamp(g.cardH * .13, 4, 18));
      const cw = g.w - 2 * g.m;
      Object.assign(card.style, { left: g.m + 'px', top: g.m + 'px', width: cw + 'px', height: g.cardH + 'px', padding: `${pad}px ${Math.round(pad * 1.5)}px ${pad}px ${pad}px`, gap: Math.round(pad * .9) + 'px', borderRadius: Math.round(Math.min(g.cardH * .26, 24)) + 'px' });
      const ih = g.cardH - 2 * pad;
      icon.style.display = cw > ih * 4.2 ? '' : 'none';
      icon.style.width = icon.style.height = ih + 'px';
      g.statusMax = ih * .66;
    }
    function setStatus(key, animate) {
      const was = curStatus;
      curStatus = key;
      card.classList.toggle('delayed', key === 'goose');
      card.classList.toggle('delivered', key === 'delivered');
      if (was !== key || !icon.firstChild) icon.innerHTML = iconSvg(key);
      statusEl.textContent = t('outForDelivery.status.' + key);
      C.fit(statusEl, G.statusMax, 9);
      if (animate && was !== key && !S.rm) {
        statusEl.animate([{ transform: 'translateY(30%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,.8,.3,1)' });
        icon.animate([{ transform: 'scale(.6)' }, { transform: 'scale(1.12)', offset: .6 }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
      }
    }
    function drawCount() {
      const g = G, atGoal = S.count >= S.goal;
      countEl.hidden = atGoal;
      if (atGoal) return;
      const str = t('of', { n: S.count, goal: S.goal });
      countEl.textContent = str;
      const H = g.countH, padX = H * .42, maxW = g.w - 2 * (g.btn + g.gap * 2) - 6;
      mctx.font = `800 100px ${getComputedStyle(document.body).fontFamily}`;
      const per = mctx.measureText(str).width / 100;
      const fs = Math.max(9, Math.min(H * .6, (maxW - padX * 2) / (per * 1.08)));
      const wpx = Math.min(maxW, Math.ceil(per * fs * 1.08 + padX * 2 + 4));
      Object.assign(countEl.style, { fontSize: fs.toFixed(1) + 'px', width: wpx + 'px', height: H + 'px', left: Math.round((g.w - wpx) / 2) + 'px', bottom: g.gap + 'px', borderRadius: H / 2 + 'px' });
    }

    // ---- The box ----
    function boxArt(open) {
      const unit = (G.rv ? G.rv.bw : 100) / 144;
      const lblOn = unit * 7.4 >= 9, stampTxt = unit * 12.5 >= 8.8;
      let bars = '';
      [[17, 1.6], [20, 2.6], [24.4, 1.2], [27, 3], [31.4, 1.4], [34, 2.2], [37.6, 1.2], [40, 2.4]].forEach(([x, w]) => { bars += `<rect x="${x}" y="-48" width="${w}" height="11" fill="var(--label-ink)"/>`; });
      const back = open ? `
        <path d="M-43,-76 L43,-76 L40,-99 L-40,-99 Z" fill="var(--box-top)" stroke="var(--box-edge)" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M-50,-64 L-43,-76 L43,-76 L50,-64 Z" fill="var(--box-in)" stroke="var(--box-edge)" stroke-width="2.4" stroke-linejoin="round"/>` : '';
      const lumps = open ? [[-56, 2, 20, 'var(--peanut)'], [-44, 6, -30, 'var(--peanut-2)'], [52, 3, 40, 'var(--peanut)'], [60, 7, -10, 'var(--peanut-3)'], [-62, 8, 70, 'var(--peanut-3)']]
        .map(([x, y, a, c]) => `<g transform="translate(${x} ${y}) rotate(${a})">${peanut(c)}</g>`).join('') +
        `<g transform="translate(40 4) rotate(-70) scale(.7)">${carrot()}</g>` : '';
      const front = `
        ${open ? `<path class="flapL" d="M-50,-64 L-43,-76 L-64,-94 L-70,-79 Z" fill="var(--box-top)" stroke="var(--box-edge)" stroke-width="2.4" stroke-linejoin="round"/>
          <path class="flapR" d="M50,-64 L43,-76 L64,-94 L70,-79 Z" fill="var(--box-top)" stroke="var(--box-edge)" stroke-width="2.4" stroke-linejoin="round"/>`
        : `<path d="M-50,-64 L-43,-76 L43,-76 L50,-64 Z" fill="var(--box-top)" stroke="var(--box-edge)" stroke-width="2.4" stroke-linejoin="round"/><path d="M-6,-76 L6,-76 L7,-64 L-7,-64 Z" fill="var(--tape)"/>`}
        <rect x="-50" y="-64" width="100" height="64" fill="var(--box)" stroke="var(--box-edge)" stroke-width="2.4" stroke-linejoin="round"/>
        ${open ? `<path d="M-50,-64 L50,-64 L47,-53 L-47,-53 Z" fill="var(--box-top)" stroke="var(--box-edge)" stroke-width="2.4" stroke-linejoin="round"/>` : `<rect x="-7" y="-64" width="14" height="14" fill="var(--tape)"/>`}
        <rect x="-43" y="-51" width="88" height="18" rx="2.6" fill="var(--label)" stroke="var(--box-edge)" stroke-width="1"/>
        ${lblOn ? `<text class="lbl" x="-14" y="-45.4" text-anchor="middle" dominant-baseline="central" font-size="7.4" font-weight="800" fill="var(--label-ink)" style="font-family:var(--font)" data-max="52">${esc(t('outForDelivery.forUs'))}</text>` : `<rect x="-38" y="-47" width="44" height="3" rx="1.5" fill="var(--bar)"/>`}
        <rect x="-38" y="-39.6" width="40" height="2.6" rx="1.3" fill="var(--bar)"/>
        ${bars}
        <g transform="translate(-2 -18.5) rotate(-8)"><g id="stampIn" style="transform-box:fill-box;transform-origin:center">
          <rect x="-44" y="-12" width="88" height="24" rx="4" fill="none" stroke="var(--stamp)" stroke-width="3.2"/>
          <rect x="-40.5" y="-8.5" width="81" height="17" rx="2.4" fill="none" stroke="var(--stamp)" stroke-width="1.2"/>
          ${stampTxt ? `<text x="0" y=".6" text-anchor="middle" dominant-baseline="central" font-size="12.5" font-weight="900" letter-spacing=".8" fill="var(--stamp)" style="font-family:var(--font)" data-max="76">${esc(t('outForDelivery.stamp').toLocaleUpperCase(S.lang))}</text>`
            : `<path d="M-9,0 L-3,6 L10,-7" stroke="var(--stamp)" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`}
        </g></g>
        ${lumps}`;
      boxB.innerHTML = back;
      boxF.innerHTML = front;
      E.stamp = boxF.querySelector('#stampIn');
    }
    function fitSvgText() {
      boxF.querySelectorAll('text[data-max]').forEach(tx => {
        tx.removeAttribute('textLength');
        const m = +tx.dataset.max;
        if (tx.getComputedTextLength() > m) { tx.setAttribute('textLength', m); tx.setAttribute('lengthAdjust', 'spacingAndGlyphs'); }
      });
    }
    // words: '' when the finish line is too long to read on its card. Then the box is alone, and the shell's own banner has it.
    function layoutReveal(words = C.reward()) {
      const g = G, rw = g.x1 - g.x0, rh = g.y1 - g.y0, AR = 144 / 114;
      C.banner(!words);
      let bw, bh, bx, by, wx = 0, wy = 0, ww = 0, wh = 0, mode, hidden = 0;
      if (!words) {
        mode = 'none'; bh = Math.min(rh * .9, rw * .5 / AR); bw = bh * AR; bx = g.x0 + (rw - bw) / 2; by = g.y0 + (rh - bh) / 2;
      } else if (rw > rh * 1.7) {
        mode = 'side'; bh = Math.min(rh * .92, rw * .34 / AR); bw = bh * AR;
        const gap = Math.max(8, rw * .03);
        ww = Math.min(rw - bw - gap * 2, rw * .6); wh = Math.min(rh * .78, ww * .56);
        const left = g.x0 + (rw - (bw + gap + ww)) / 2;
        bx = left; by = g.y0 + (rh - bh) / 2; wx = left + bw + gap; wy = g.y0 + (rh - wh) / 2;
      } else {
        // The card stands in the open box: its bottom edge hides behind the box's front.
        mode = 'stack'; wh = rh * .36; ww = Math.min(rw * .94, Math.max(rw * .64, wh * 3.4));
        const above = 40 / 114;
        bh = Math.min((rh * .97 - wh) / (1 - above), rw * .62 / AR); bw = bh * AR;
        const top = g.y0 + (rh - (wh + bh * (1 - above))) / 2;
        wy = top; wx = g.x0 + (rw - ww) / 2; by = top + wh - bh * above; bx = g.x0 + (rw - bw) / 2;
        hidden = bh * (above - 38 / 114);
      }
      G.rv = { mode, bw, bh, bx, by, wx, wy, ww, wh };
      [boxB, boxF].forEach(el => Object.assign(el.style, { left: n1(bx) + 'px', top: n1(by) + 'px', width: n1(bw) + 'px', height: n1(bh) + 'px' }));
      wordsEl.hidden = !words;
      if (words) {
        const pad = Math.max(4, wh * .08);
        Object.assign(wordsEl.style, { left: n1(wx) + 'px', top: n1(wy) + 'px', width: n1(ww) + 'px', height: n1(wh) + 'px', padding: `${n1(pad)}px ${n1(pad * 1.4)}px ${n1(pad + hidden)}px`, borderRadius: n1(Math.min(wh * .14, 22)) + 'px', borderTop: `${n1(Math.max(3, wh * .07))}px solid var(--paper-edge)` });
        wordsEl.textContent = words;
        let fs = C.fit(wordsEl, Math.min(wh * .46, 150), 9);
        // Its last line stays above the box, which stands in front of the card's bottom edge. The open flaps reach higher, so
        // wide words stay above those too.
        const text = document.createRange(), edge = Math.max(3, wh * .07);
        text.selectNodeContents(wordsEl);
        const fit = below => {
          wordsEl.style.paddingBottom = n1(pad + below) + 'px';
          while (fs > 9 && text.getBoundingClientRect().height > wh - edge - pad * 2 - below) wordsEl.style.fontSize = (fs *= .95) + 'px';
        };
        fit(hidden);
        const box = text.getBoundingClientRect(), flaps = bh * .28;
        if (mode === 'stack' && box.width > bw * .56 && box.bottom - win.getBoundingClientRect().top > wy + wh - flaps) fit(flaps);
        if (fs < clamp(Math.min(g.w, g.h) * .036, 11, 16)) layoutReveal('');
      }
    }
    function cancelReveal() {
      reveal.getAnimations({ subtree: true }).forEach(a => a.cancel());
      fx.innerHTML = '';
      finaleOn = false;
    }
    function showDelivered() {
      cancelReveal();
      reveal.hidden = false;
      reveal.style.opacity = '';
      layoutReveal();
      boxArt(true);
      fitSvgText();
      wordsEl.style.opacity = '';
      E.stamp.style.opacity = '';
      delivered = true;
    }
    function hideReveal(animate) {
      delivered = false;
      if (reveal.hidden) return;
      if (!animate || S.rm) { cancelReveal(); reveal.hidden = true; return; }
      const g0 = now();
      reveal.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).finished.then(() => { if (g0 === now()) { cancelReveal(); reveal.hidden = true; } }).catch(() => {});
    }
    function burst(n, ox, oy, spread) {
      const g = G, u = g.rv.bw / 144, kinds = ['var(--peanut)', 'var(--peanut-2)', 'var(--peanut)', 'var(--peanut-3)'];
      const r = C.rng(n * 31 + S.goal);
      for (let i = 0; i < n; i++) {
        const el = document.createElementNS(NS, 'g'), isCarrot = i % 5 === 2;
        el.setAttribute('class', 'part');
        el.innerHTML = `<g transform="translate(${n1(ox)} ${n1(oy)}) scale(${n1(u * (isCarrot ? .9 : 1.25) * 100) / 100})">${isCarrot ? carrot() : peanut(kinds[i % 4])}</g>`;
        fx.appendChild(el);
        const vx = (r() - .5) * spread * 2, up = g.rv.bh * (.45 + r() * .55), down = g.rv.bh * (.35 + r() * .5), rot = (r() - .5) * 900;
        el.animate([
          { transform: 'translate(0px, 0px) rotate(0deg)', opacity: 1 },
          { transform: `translate(${n1(vx * .55)}px, ${n1(-up)}px) rotate(${n1(rot * .5)}deg)`, opacity: 1, offset: .38, easing: 'cubic-bezier(.3,.6,.6,1)' },
          { transform: `translate(${n1(vx)}px, ${n1(down)}px) rotate(${n1(rot)}deg)`, opacity: 0 }
        ], { duration: 1200 + r() * 600, easing: 'cubic-bezier(.2,.7,.4,1)', delay: r() * 120, fill: 'backwards' }).onfinish = () => el.remove();
      }
    }

    // ---- Sounds: an engine, the horn, the backing-up beeper, a goose, a cow, a doorbell, a stamp ----
    const SND = {
      engine(dur = .6) { C.snd.tone({ f: 70, f2: 128, type: 'sawtooth', dur, vol: .045, lp: 420, glide: dur * .5 }); },
      horn() { [0, .2].forEach(at => { C.snd.tone({ f: 415, type: 'square', dur: .13, vol: .03, lp: 1800, at }); C.snd.tone({ f: 523, type: 'square', dur: .13, vol: .026, lp: 1800, at }); }); },
      reverse(n = 2) { for (let i = 0; i < n; i++) C.snd.tone({ f: 1180, dur: .14, vol: .05, at: i * .3, attack: .004 }); },
      honk() { [0, .26].forEach(at => C.snd.tone({ f: 360, f2: 290, type: 'sawtooth', dur: .2, vol: .055, lp: 1400, at })); },
      moo() { C.snd.tone({ f: 150, f2: 104, type: 'sawtooth', dur: .85, vol: .06, lp: 520, attack: .09 }); },
      splash() { C.snd.noise({ freq: 1400, freq2: 500, q: .8, dur: .35, vol: .05 }); },
      dingDong() { C.snd.bell(659.25, { vol: .09, dur: 1.4 }); C.snd.bell(523.25, { at: .4, vol: .09, dur: 1.8 }); },
      thump() { C.snd.tone({ f: 140, f2: 55, dur: .22, vol: .16 }); C.snd.noise({ type: 'lowpass', freq: 420, dur: .1, vol: .08 }); },
      pop() { C.snd.noise({ freq: 2400, q: 1.2, dur: .08, vol: .06 }); C.snd.tone({ f: 520, f2: 1240, dur: .14, vol: .06 }); },
      cheer() { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => C.snd.bell(f, { at: .05 + i * .1, vol: .05, dur: 1.3 })); },
      brake() { C.snd.noise({ freq: 3200, q: 6, dur: .22, vol: .022 }); }
    };

    // ---- Moving ----
    function glideTo(s, dur, easing = C.ease.inOut, delay = 0) {
      if (glide) { glide.cancel(); glide = null; }
      if (S.rm || dur <= 0) { placeTruck(s); return Promise.resolve(true); }
      const g0 = now();
      const go = () => {
        if (g0 !== now()) return false;
        const from = truckS;
        glide = C.tween(dur, e => placeTruck(from + (s - from) * e), easing);
        return glide;
      };
      return delay ? sleep(delay).then(go) : go();
    }
    function drawStatic() {
      turn++;
      if (glide) { glide.cancel(); glide = null; }
      if (gooseTw) { gooseTw.cancel(); gooseTw = null; }
      E.truck.classList.remove('moving');
      const n = Math.min(S.count, S.goal);
      placeTruck(sK(n));
      if (E.goose) { gooseState = gooseFor(n); placeGoose(goosePos(gooseState)); }
      setStatus(statusKey(n), false);
      setSchool(n >= S.goal ? 'party' : n === S.goal - 1 ? 'eager' : '');
      drawCount();
      if (n >= S.goal) { showDelivered(); C.showAgain(0); } else { cancelReveal(); reveal.hidden = true; delivered = false; }
    }
    function stepTo(o) {
      const n = S.count, fwd = o.dir > 0;
      hideReveal(false);
      setStatus(statusKey(n), true);
      setSchool(n === S.goal - 1 ? 'eager' : '');
      drawCount();
      // The goose steps off the road before the truck rolls on.
      const leavingGoose = fwd && o.from === LM.goose;
      if (E.goose) setGoose(gooseFor(n), true, n === LM.goose ? (fwd ? 330 : 380) : 0);
      if (S.rm) { placeTruck(sK(n)); C.busy(60); return; }
      E.truck.classList.add('moving');
      if (fwd) { SND.engine(); puffs(); } else SND.reverse(2);
      const delay = leavingGoose ? 300 : 0;
      C.busy(700 + delay);
      glideTo(sK(n), fwd ? 640 : 560, C.ease.inOut, delay).then(ok => {
        if (!ok) return;
        E.truck.classList.remove('moving');
        settle();
        if (!fwd) return;
        if (n === LM.cow) moo();
        else if (n === LM.bridge) fishJump();
        else if (statusKey(n) === 'beep') SND.horn();
      });
    }
    async function finale() {
      const g0 = now(), live = () => g0 === now();
      finaleOn = true;
      C.busy(4300);
      hideReveal(false);
      if (S.rm) {
        placeTruck(sK(S.goal)); setStatus('delivered', false); setSchool('party'); drawCount(); showDelivered();
        SND.dingDong(); C.showAgain(0); return;
      }
      E.truck.classList.add('moving');
      SND.engine(.9); puffs();
      await glideTo(sK(S.goal), 900, C.ease.inOut);
      if (!live()) return;
      E.truck.classList.remove('moving');
      settle(); SND.brake(); SND.horn();
      setStatus('delivered', true);
      setSchool('party');
      drawCount();
      await sleep(320);
      if (!live()) return;
      SND.dingDong();
      // The box flies out of the truck to the middle of the window.
      reveal.hidden = false;
      reveal.style.opacity = '';
      layoutReveal();
      boxArt(false);
      fitSvgText();
      E.stamp.style.opacity = '0';
      wordsEl.style.opacity = '0';
      const rv = G.rv, tc = toMap(-15, -44), dx = tc.x - (rv.bx + rv.bw / 2), dy = tc.y - (rv.by + rv.bh * .62), k0 = G.T * .4 / rv.bw;
      scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: 'ease-out' });
      const fly = [{ transform: `translate(${n1(dx)}px, ${n1(dy)}px) scale(${k0.toFixed(3)})` }, { transform: `translate(${n1(dx * .45)}px, ${n1(dy * .45 - rv.bh * .45)}px) scale(${(k0 + (1 - k0) * .7).toFixed(3)}) rotate(-8deg)`, offset: .55 }, { transform: 'none' }];
      [boxB, boxF].forEach(el => el.animate(fly, { duration: 700, easing: 'cubic-bezier(.3,.6,.35,1)', fill: 'backwards' }));
      SND.pop();
      await sleep(820);
      if (!live()) return;
      // Stamp!
      E.stamp.style.opacity = '';
      E.stamp.animate([{ transform: 'scale(2.6)', opacity: 0 }, { transform: 'scale(.9)', opacity: 1, offset: .65 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: 'cubic-bezier(.5,0,.9,.5)' });
      setTimeout(() => { if (!live()) return; SND.thump(); [boxB, boxF].forEach(el => el.animate([{ transform: 'none' }, { transform: 'translate(0, 3%) scale(1.04, .95)' }, { transform: 'translate(-1%, 0) rotate(-1.5deg)' }, { transform: 'translate(1%, 0) rotate(1deg)' }, { transform: 'none' }], { duration: 360 })); }, 150);
      await sleep(820);
      if (!live()) return;
      // It bursts open: peanuts, a few carrots, and the goal's words rise out of the box.
      boxArt(true);
      fitSvgText();
      SND.pop(); SND.cheer();
      [boxB.firstElementChild, boxF.querySelector('.flapL'), boxF.querySelector('.flapR')].forEach(el => {
        if (!el) return;
        el.style.transformBox = 'fill-box'; el.style.transformOrigin = '50% 100%';
        el.animate([{ transform: 'scaleY(.15)' }, { transform: 'scaleY(1.12)', offset: .6 }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
      });
      burst(22, rv.bx + rv.bw / 2, rv.by + rv.bh * .3, Math.max(rv.bw * 1.1, (G.x1 - G.x0) * .3));
      wordsEl.style.opacity = '';
      if (!wordsEl.hidden) {
        const from = rv.mode === 'stack' ? `translateY(${n1(rv.wh * .7)}px) scale(.6)` : `translateX(${n1(-rv.ww * .3)}px) scale(.4)`;
        wordsEl.animate([{ transform: from, opacity: 0 }, { transform: 'none', opacity: 1, offset: .7 }, { transform: 'scale(1.04)', offset: .85 }, { transform: 'none' }], { duration: 700, delay: 120, easing: 'cubic-bezier(.2,.8,.3,1.2)', fill: 'backwards' });
      }
      delivered = true;
      finaleOn = false;
      C.showAgain(700);
    }
    async function driveHome() {
      const g0 = now();
      hideReveal(true);
      setStatus('ready', true);
      setSchool('');
      drawCount();
      if (E.goose) setGoose('A', true);
      if (S.rm) { placeTruck(sK(0)); return; }
      C.busy(1500);
      SND.reverse(4);
      E.truck.classList.add('moving');
      const ok = await glideTo(sK(0), 1300, C.ease.inOut, 150);
      if (ok && g0 === now()) { E.truck.classList.remove('moving'); settle(); }
    }

    function layout(w, hh) {
      G = geometry(w, hh);
      win.style.setProperty('--btn-bottom', n1(G.gap + (G.countH - G.btn) / 2) + 'px');
      layoutCard();
      build();
      drawStatic();
    }

    return {
      layout,
      rewardBox: () => ({ x: G.x0, y: G.y0, w: G.x1 - G.x0, h: (G.y1 - G.y0) * .3 }),   // (under the card)
      render(o) {
        if (o.reason === 'again') { driveHome(); return; }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { finale(); return; }
        stepTo(o);
      },
      bump(dir) {
        if (S.rm) return;
        if (dir > 0 && delivered && !finaleOn) {
          SND.pop();
          [boxB, boxF].forEach(el => el.animate([{ transform: 'none' }, { transform: 'rotate(-4deg) translateY(-3%)' }, { transform: 'rotate(3deg)' }, { transform: 'none' }], { duration: 420 }));
          burst(7, G.rv.bx + G.rv.bw / 2, G.rv.by + G.rv.bh * .3, G.rv.bw * .8);
        } else if (dir < 0 && S.count === 0) {
          E.tBody.animate([{ transform: 'none' }, { transform: 'translateX(-2%)' }, { transform: 'translateX(1.5%)' }, { transform: 'none' }], { duration: 260 });
        }
      },
      theme() { drawStatic(); },
      motion() { drawStatic(); },
      state() {
        return { status: curStatus, delivered, lanes: G.lanes, T: Math.round(G.T), truckS: Math.round(truckS), stopS: Math.round(sK(Math.min(S.count, S.goal))),
          goose: LM.goose, cow: LM.cow, bridge: LM.bridge, gooseAt: gooseState, dots: E.dots ? E.dots.length : 0,
          dotsOn: E.dots ? E.dots.filter(d => d.classList.contains('on')).length : 0, face, bridges: G.river ? G.river.cross.length : 0 };
      }
    };
  }
});
