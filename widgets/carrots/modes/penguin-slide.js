/*
 * Penguin slide.
 * A penguin in a red scarf climbs an iceberg, one numbered stair each tap. Every fifth stair is teal, so the climb
 * reads in fives. One stair from the top it pulls its goggles down, and three seal judges peek out of the sea.
 * At the goal it belly-slides down the ice chute, launches off the lip into a trick, and splashes into the sea.
 * It pops up with a fish, and the judges hold up their cards: 10, 10, and 9.9, until the other two stare.
 * Slide again sends it swimming back to the start, and the next trick is a new one.
 * Many stairs in a small window: the iceberg grows taller and the window follows the penguin, so a stair never
 * gets tiny. A tall window shows a deep sea under a square-ish iceberg, and the penguin dives deep.
 */
Carrots.mode({
  key: 'penguin-slide',
  again: 'penguinSlide.again',
  css: `
    /* ---- Penguin slide ---- */
    :root {
      --sky-1: #9fd8f6; --sky-2: #e6f6fd; --sun: #ffd86b; --sun-glow: rgba(255, 255, 255, .45); --cloud: #ffffff;
      --ice-1: #ffffff; --ice-2: #cbe7f6; --ice-edge: #86bddc; --ice-hi: rgba(255, 255, 255, .8); --ice-lo: rgba(60, 130, 185, .14);
      --step: #e0f2fc; --step-5: #4fc1d8; --step-hi: #ffffff; --step-side: rgba(54, 118, 168, .3); --num: #3a7eab; --num-5: #ffffff; --snow: #ffffff;
      --chute: #2cb0de; --chute-edge: #18729c; --chute-in: #ecf9ff;
      --sea-1: #5fc1ea; --sea-2: #1d7cbc; --sea-front: rgba(30, 128, 192, .42); --wave: rgba(255, 255, 255, .9); --berg-under: rgba(255, 255, 255, .3); --fish: #ffb347;
      --peng: #26324c; --peng-2: #1b2539; --peng-rim: rgba(255, 255, 255, 0); --belly: #ffffff; --beak: #ffa53a; --beak-edge: #e5851a; --scarf: #ff5a5f; --strap: #ff5a5f; --lens: #7fe6ff;
      --seal: #8693a6; --seal-2: #a8b3c2; --whisker: #4b5566; --stick: #b4865a; --card: #ffffff; --card-edge: #2b3a4f; --card-text: #1d2b3a;
      --flag: #ff5a5f; --pole: #6b7a8c; --drop: #ffffff;
      --count: #0c3a5c; --halo: rgba(255, 255, 255, .92); --pop: #ffffff; --pop-edge: #1777b4;
    }
    :root[data-dark="1"] {
      --sky-1: #08122b; --sky-2: #1b2e57; --sun: #f4efd2; --sun-glow: rgba(244, 239, 210, .14); --cloud: #ffffff;
      --ice-1: #e6f2f9; --ice-2: #9ebfd7; --ice-edge: #5c87a7; --ice-hi: rgba(255, 255, 255, .45); --ice-lo: rgba(8, 36, 74, .22);
      --step: #c3dbec; --step-5: #2fa4bd; --step-hi: #f0f8fd; --step-side: rgba(16, 56, 96, .36); --num: #1f5379; --num-5: #ffffff; --snow: #f3f9fd;
      --chute: #2a9fcc; --chute-edge: #0f4c69; --chute-in: #d9eef9;
      --sea-1: #1b5a87; --sea-2: #07213b; --sea-front: rgba(10, 56, 96, .5); --wave: rgba(196, 232, 255, .65); --berg-under: rgba(190, 225, 255, .13); --fish: #ffb347;
      --peng: #1a2236; --peng-2: #121a2b; --peng-rim: rgba(255, 255, 255, .38);
      --seal: #7a879a; --seal-2: #97a4b5; --whisker: #2f3846;
      --pole: #9aa8b8;
      --count: #eef8ff; --halo: rgba(5, 22, 44, .92); --pop: #ffffff; --pop-edge: #0f5f92;
    }
    #win { background: var(--sky-2); }
    #scene { position: absolute; inset: 0; width: 100%; height: 100%; overflow: hidden; }
    #count, #pop { position: absolute; display: flex; align-items: center; justify-content: center; white-space: nowrap; overflow: hidden; pointer-events: none; box-sizing: border-box; }
    #count {
      font-weight: 850; color: var(--count); font-variant-numeric: tabular-nums; letter-spacing: -.01em;
      text-shadow: 0 0 .05em var(--halo), 0 0 .12em var(--halo), 0 0 .2em var(--halo);
    }
    #count[hidden], #pop[hidden] { display: none; }
    #count.up { animation: up .5s cubic-bezier(.2, .9, .3, 1.3); }
    @keyframes up { from { transform: translateY(40%) scale(.6); opacity: 0; } to { transform: none; opacity: 1; } }
    body.rm #count.up { animation: none; }
    #pop {
      font-weight: 900; color: var(--pop); letter-spacing: .01em; opacity: 0; overflow: visible;
      text-shadow: 0 .06em 0 var(--pop-edge), .05em 0 0 var(--pop-edge), -.05em 0 0 var(--pop-edge), 0 -.05em 0 var(--pop-edge), 0 .12em .12em rgba(0, 0, 0, .25);
    }
  
    .blink { transform-box: fill-box; transform-origin: center; animation: blink 5.2s infinite; }
    @keyframes blink { 0%, 93%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.1); } }
    #pStand.ready { animation: ready .8s ease-in-out infinite; }
    @keyframes ready { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
    #pStand.win { animation: rock 2.6s ease-in-out infinite; }
    @keyframes rock { 0%, 100% { transform: rotate(-3deg); } 50% { transform: rotate(3deg); } }
    .waves { animation: waves 3.6s linear infinite; }
    @keyframes waves { to { transform: translateX(var(--wl)); } }
    .pennant { transform-box: fill-box; transform-origin: 0 50%; animation: flap 1.5s ease-in-out infinite alternate; }
    @keyframes flap { from { transform: skewY(-7deg) scaleX(1); } to { transform: skewY(6deg) scaleX(.88); } }
    .aurora { animation: aur 7s ease-in-out infinite alternate; }
    @keyframes aur { from { opacity: .12; } to { opacity: .32; } }
    .tw { transform-box: fill-box; transform-origin: center; animation: tw 2.8s ease-in-out infinite; }
    @keyframes tw { 0%, 100% { opacity: .35; transform: scale(.7); } 50% { opacity: 1; transform: scale(1); } }
    .swim { transform-box: fill-box; transform-origin: center; animation: swim var(--dur, 10s) linear infinite; }
    @keyframes swim { 0% { transform: translateX(0) scaleX(1); } 48% { transform: translateX(var(--d)) scaleX(1); } 50% { transform: translateX(var(--d)) scaleX(-1); } 98% { transform: translateX(0) scaleX(-1); } 100% { transform: translateX(0) scaleX(1); } }
    body.rm .blink, body.rm #pStand.ready, body.rm #pStand.win, body.rm .waves, body.rm .pennant, body.rm .aurora, body.rm .tw, body.rm .swim { animation: none; }
    body.rm .aurora { opacity: .24; }
  `,
  html: `
    <svg id="scene" aria-hidden="true"></svg>
    <div id="count"></div>
    <div id="pop" hidden></div>
  `,
  start(C) {
    'use strict';
    const { S, t, clamp, sleep } = C;
    const TRICKS = ['flop', 'flip', 'spin', 'ball'];
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('scene'), countEl = $('count'), popEl = $('pop');
    const n1 = v => Math.round(v * 10) / 10;
    const cssNum = (name, def) => parseFloat(getComputedStyle(win).getPropertyValue(name)) || def;
    const cub = (a, b, c, d, k) => { const u = 1 - k; return u * u * u * a + 3 * u * u * k * b + 3 * u * k * k * c + k * k * k * d; };

    let G = null, E = {}, camY = 0, move = null, trick = 'flop', judgesOn = true, said = false, where = 'floe', popT = 0;
    const pen = { x: 0, y: 0, pose: '' };
    // An ending stops at a new count, and at a redraw, such as a new size.
    let turn = 0; const now = () => C.gen() + '.' + turn;

    // ---- Where everything goes. World y matches the window's y unless the stairs need more room than it has. ----
    function geometry(w, hh) {
      const btn = cssNum('--btn', 40), gap = cssNum('--btn-gap', 8), md = Math.min(w, hh);
      const P = clamp(md * 0.17, 24, 140);                 // the penguin's height
      const margin = Math.max(6, Math.round(md * 0.03)), topPad = Math.max(6, P * 0.12);
      // The sea at the bottom holds the window's buttons and the count. A tall window gets a deep sea,
      // so the iceberg above it stays square or wider.
      const seaMin = Math.max(btn + gap * 2, Math.round(clamp(hh * 0.15, 30, 128)));
      const seaTopV = Math.round(Math.min(hh - seaMin, Math.max(w * 1.05, hh * 0.5)));
      const seaH = hh - seaTopV, floeH = Math.max(3, P * 0.1);
      const summitY = topPad + P * 1.06;
      const climbV = seaTopV - floeH - summitY;
      // A stair is never tiny: below this rise, the iceberg grows taller and the window follows the penguin.
      const minRise = clamp(md * 0.032, 8, 14);
      let rise = climbV / S.goal, cam = false;
      if (rise < minRise) { rise = minRise; cam = true; }
      const groundY = summitY + rise * S.goal, seaTop = groundY + floeH, worldH = seaTop + seaH, camMax = Math.max(0, worldH - hh);
      // Across: the floe, the stairs, the top, the slide, the jump, and the splash.
      const tall = hh > w * 1.15;
      const xStart = margin + P * 0.42, xs = xStart + P * 0.42, platW = P * 0.82;
      const splashX = w - margin - P * 0.6, flight = P * (tall ? 0.75 : 0.9), lipX = splashX - flight;
      const avail = lipX - xs - platW, SW = Math.max(P * 0.85, avail * 0.38), SR = Math.max(avail - SW, (S.goal - 1) * 3);
      const platL = xs + SR, platR = platL + platW;
      // Narrow or steep stairs turn into switchbacks: an odd number of flights, so the climb starts at the floe
      // and the last flight still ends at the top.
      const n = S.goal - 1, minTread = clamp(md * 0.03, 6, 22), flights = [];
      let F = 1;
      const tread = f => SR / Math.ceil(n / f);
      while (F < 9 && (tread(F) < minTread || rise / tread(F) > 1.8) && Math.ceil(n / (F + 2)) >= 2) F += 2;
      for (let f = 0, i0 = 1; f < F; f++) { const size = Math.floor(n / F) + (f < n % F ? 1 : 0); flights.push({ i0, size, dir: f % 2 ? -1 : 1, tw: SR / size }); i0 += size; }
      const tw = Math.min(...flights.map(f => f.tw));
      const ct = clamp(P * 0.22, 5, 26);                   // the chute's width
      const lipY = seaTop - Math.max(P * 0.36, ct * 1.6), dipY = Math.max(lipY + P * 0.12, Math.min(seaTop - ct * 0.9, lipY + P * 0.2));
      const x0 = platR - ct * 0.3, y0 = summitY + ct * 0.2, dx = lipX - x0, bx = x0 + dx * 0.7;
      const seg1 = [[x0, y0], [x0 + dx * 0.42, y0], [x0 + dx * 0.22, dipY], [bx, dipY]];
      const seg2 = [[bx, dipY], [bx + (lipX - bx) * 0.55, dipY], [lipX - (lipX - bx) * 0.2, lipY + (dipY - lipY) * 0.35], [lipX, lipY]];
      const d = 'M' + seg1[0].map(n1) + ' C' + seg1.slice(1).map(p => p.map(n1)).join(' ') + ' C' + seg2.slice(1).map(p => p.map(n1)).join(' ');
      return { w, hh, btn, gap, md, P, margin, topPad, seaTopV, seaH, floeH, summitY, groundY, seaTop, worldH, camMax, cam, rise, minRise, tall,
        xStart, xs, tw, F, flights, platW, platL, platR, splashX, lipX, lipY, ct, seg1, seg2, slideD: d, dipX: bx, floatY: seaTop - P * 0.05 };
    }
    // Stair i (1 to goal - 1): its tread's left edge, width, top, and which way its flight climbs.
    function stairBox(i) {
      const f = G.flights.find(f => i < f.i0 + f.size) || G.flights[G.flights.length - 1], j = i - f.i0;
      return { x: f.dir > 0 ? G.xs + j * f.tw : G.platL - (j + 1) * f.tw, w: f.tw, y: G.groundY - i * G.rise, dir: f.dir };
    }
    const stairPos = c => { if (c <= 0) return { x: G.xStart, y: G.groundY, dir: 1 }; if (c >= S.goal) return { x: G.platL + G.platW * 0.4, y: G.summitY, dir: 1 }; const b = stairBox(c); return { x: b.x + b.w / 2, y: b.y, dir: b.dir }; };
    const camFor = y => clamp(y - G.hh * 0.6, 0, G.camMax);

    // ---- Pictures ----
    const EYE = (x, y) => `<g class="blink"><ellipse cx="${x}" cy="${y}" rx="4.6" ry="5.8" fill="#141b29"/><circle cx="${x + 1.6}" cy="${y - 2}" r="1.8" fill="#fff"/></g>`;
    // The penguin, standing on its feet at (0, 0), 100 units tall, turned a little to the right.
    const STAND = `
      <g id="floeB" style="display:none"><path d="M-60,-2 Q-62,-9 -50,-10 L52,-10 Q64,-9 62,-2 L55,15 Q0,22 -53,15Z" fill="var(--ice-2)" stroke="var(--ice-edge)" stroke-width="2"/><path d="M-60,-3 Q-62,-10 -50,-11 L52,-11 Q64,-10 62,-3 Q0,4 -60,-3Z" fill="var(--ice-1)"/></g>
      <g id="flipL"><path d="M-26,-62 C-44,-56 -50,-34 -46,-20 C-39,-27 -32,-42 -24,-50Z" fill="var(--peng-2)"/></g>
      <g id="flipR"><path d="M27,-62 C45,-56 51,-34 47,-20 C40,-27 33,-42 25,-50Z" fill="var(--peng-2)"/></g>
      <ellipse cx="-11" cy="-3.5" rx="11" ry="4.5" fill="var(--beak)"/><ellipse cx="13" cy="-3.5" rx="11" ry="4.5" fill="var(--beak)"/>
      <ellipse cx="1" cy="-47" rx="31" ry="44" fill="var(--peng)" stroke="var(--peng-rim)" stroke-width="2"/>
      <ellipse cx="4" cy="-35" rx="21.5" ry="30" fill="var(--belly)"/>
      <g class="face">
        <path d="M4,-73 C-2,-88 -24,-87 -23,-69 C-22,-58 -10,-55 4,-58 C18,-55 31,-58 32,-69 C33,-87 10,-88 4,-73Z" fill="var(--belly)"/>
        ${EYE(-8, -70)}${EYE(14, -70)}
        <ellipse cx="-15" cy="-61" rx="4.6" ry="3" fill="#ff8fa8" opacity=".65"/><ellipse cx="23" cy="-61" rx="4.6" ry="3" fill="#ff8fa8" opacity=".65"/>
        <path d="M1,-64.5 L15,-61 L2,-57.5Z" fill="var(--beak)" stroke="var(--beak-edge)" stroke-width="1" stroke-linejoin="round"/>
      </g>
      <path d="M-27,-57 Q3,-47 32,-57 L31.5,-50 Q3,-40 -26.5,-50Z" fill="var(--scarf)"/>
      <path d="M-19,-51 L-29,-31 L-20,-29.5 L-13,-49Z" fill="var(--scarf)"/>
      <g id="fishB" style="display:none"><path d="M31,-61 L43,-69 L42,-52Z" fill="#f08a24"/><ellipse cx="22" cy="-61" rx="13" ry="6.2" fill="#ffb347" stroke="#d9741a" stroke-width="1.6"/><path d="M20,-66 q4,5 0,10" stroke="#d9741a" stroke-width="1.4" fill="none"/><circle cx="14" cy="-62.5" r="1.7" fill="#141b29"/></g>
      <g id="gog">
        <path d="M-29,-83 Q4,-91 33,-83" stroke="var(--strap)" stroke-width="4.5" fill="none" stroke-linecap="round"/>
        <circle cx="-8" cy="-84" r="7.8" fill="var(--lens)" fill-opacity=".62" stroke="#fff" stroke-width="2.6"/>
        <circle cx="14" cy="-84" r="7.8" fill="var(--lens)" fill-opacity=".62" stroke="#fff" stroke-width="2.6"/>
        <path d="M-.5,-84.5 h6.5" stroke="#fff" stroke-width="2.6"/>
        <path d="M-12,-87 l3,-2.4 M10,-87 l3,-2.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".85"/>
      </g>`;
    // Lying on its belly, nose to the right. (0, 0) is where the belly touches the ice.
    const SLIDE = `
      <ellipse cx="-50" cy="-15" rx="9" ry="4.2" fill="var(--beak)" transform="rotate(-25 -50 -15)"/><ellipse cx="-49" cy="-8" rx="9" ry="4.2" fill="var(--beak)" transform="rotate(10 -49 -8)"/>
      <path d="M24,-38 C8,-52 -12,-56 -30,-52 C-14,-45 6,-40 20,-32Z" fill="var(--scarf)"/>
      <ellipse cx="-4" cy="-19" rx="48" ry="19" fill="var(--peng)" stroke="var(--peng-rim)" stroke-width="2"/>
      <path d="M-44,-11 Q2,4 46,-10 Q4,-2 -44,-11Z" fill="var(--belly)"/>
      <path d="M8,-24 C-8,-32 -28,-34 -42,-30 C-26,-26 -8,-20 6,-18Z" fill="var(--peng-2)"/>
      <circle cx="38" cy="-28" r="18" fill="var(--peng)" stroke="var(--peng-rim)" stroke-width="2"/>
      <ellipse cx="44" cy="-26" rx="11" ry="10" fill="var(--belly)"/>
      <path d="M26,-34 Q37,-41 52,-37" stroke="var(--strap)" stroke-width="4" fill="none" stroke-linecap="round"/>
      <circle cx="47" cy="-31" r="6.5" fill="var(--lens)" fill-opacity=".8" stroke="#fff" stroke-width="2.2"/>
      <path d="M54,-27 L68,-22.5 L54,-19Z" fill="var(--beak)" stroke="var(--beak-edge)" stroke-width="1" stroke-linejoin="round"/>
      <ellipse cx="41" cy="-20" rx="3.6" ry="2.3" fill="#ff8fa8" opacity=".65"/>`;
    // Curled into a cannonball, eyes squeezed shut.
    const BALL = `
      <ellipse cx="-10" cy="-4" rx="9" ry="4" fill="var(--beak)"/><ellipse cx="12" cy="-4" rx="9" ry="4" fill="var(--beak)"/>
      <circle cx="1" cy="-34" r="31" fill="var(--peng)" stroke="var(--peng-rim)" stroke-width="2"/>
      <ellipse cx="3" cy="-27" rx="20" ry="20" fill="var(--belly)"/>
      <path d="M4,-52 C-1,-64 -18,-63 -17,-50 C-16,-43 -8,-41 4,-43 C16,-41 25,-43 26,-50 C27,-63 9,-64 4,-52Z" fill="var(--belly)"/>
      <path d="M-13,-51 q4.5,-4.5 9,0 M8,-51 q4.5,-4.5 9,0" stroke="#141b29" stroke-width="2.8" fill="none" stroke-linecap="round"/>
      <path d="M1,-46.5 L12,-43.5 L2,-40.5Z" fill="var(--beak)"/>
      <path d="M-26,-62 Q2,-70 30,-60" stroke="var(--strap)" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M-28,-38 C-22,-18 2,-12 24,-22" stroke="var(--peng-2)" stroke-width="10" fill="none" stroke-linecap="round"/>
      <path d="M-25,-44 Q3,-34 30,-44" stroke="var(--scarf)" stroke-width="6" fill="none" stroke-linecap="round"/>`;
    // A seal judge. (0, 0) is the waterline. The card is held high on a stick.
    const JUDGE = `
      <g class="jIn">
        <ellipse cx="0" cy="10" rx="30" ry="24" fill="var(--seal)"/>
        <g class="hold"><path d="M21,-4 C35,-18 31,-50 13,-66 C11,-54 16,-34 11,-14Z" fill="var(--seal-2)"/><rect x="5.5" y="-92" width="5" height="44" rx="2.5" fill="var(--stick)"/></g>
        <ellipse cx="0" cy="-27" rx="27" ry="24" fill="var(--seal)"/>
        <g class="card"><rect x="-26" y="-130" width="66" height="46" rx="7" fill="var(--card)" stroke="var(--card-edge)" stroke-width="3"/>
          <text x="7" y="-106" text-anchor="middle" dominant-baseline="central" font-size="31" font-weight="900" fill="var(--card-text)" style="font-family:var(--font)">10</text></g>
        <g class="jEyes" style="transform:translateX(2.5px)"><circle cx="-10" cy="-32" r="5.4" fill="#141b29"/><circle cx="10" cy="-32" r="5.4" fill="#141b29"/><circle cx="-8.4" cy="-34" r="1.8" fill="#fff"/><circle cx="11.6" cy="-34" r="1.8" fill="#fff"/></g>
        <path class="brow" d="M-17,-44 L-5,-39.5 M17,-44 L5,-39.5" stroke="#2b3240" stroke-width="3" stroke-linecap="round" opacity="0"/>
        <ellipse cx="-6.5" cy="-18" rx="8.5" ry="6.5" fill="var(--seal-2)"/><ellipse cx="6.5" cy="-18" rx="8.5" ry="6.5" fill="var(--seal-2)"/>
        <ellipse cx="0" cy="-23" rx="5" ry="3.6" fill="#141b29"/>
        <path d="M-12,-18 l-15,-3 M-12,-15 l-15,2 M12,-18 l15,-3 M12,-15 l15,2" stroke="var(--whisker)" stroke-width="1.3" stroke-linecap="round"/>
        <path class="sweat" d="M24,-52 q4,7 0,9 q-4,-2 0,-9Z" fill="#7fd3ff" opacity="0"/>
      </g>`;

    function skyArt() {
      const g = G, P = g.P, w = g.w, dark = C.dark(), r = C.rng(11);
      const sy = g.topPad + P * 0.55, sr = P * 0.36;
      const sx = w - g.margin - P * 0.7;
      let o = '';
      if (dark) {
        for (let i = 0; i < 2; i++) {
          const y0 = g.topPad + P * (1.1 - i * 0.5), y1 = g.topPad + P * (0.35 + i * 0.45);
          o += `<path class="aurora" style="animation-delay:${-i * 3}s" d="M${n1(-w * 0.1)},${n1(y0)} C${n1(w * 0.25)},${n1(y0 - P * 0.9)} ${n1(w * 0.55)},${n1(y1 + P * 0.8)} ${n1(w * 1.1)},${n1(y1)}" stroke="url(#auroraG)" stroke-width="${n1(P * (0.55 - i * 0.2))}" fill="none" stroke-linecap="round" opacity=".24"/>`;
        }
        for (let i = 0; i < 34; i++) {
          const x = r() * w, y = r() * Math.min(g.seaTop * 0.8, g.seaTop - P), rr = (0.6 + r() * 1.1) * Math.max(1, P / 70);
          o += `<circle${i % 4 ? '' : ' class="tw"'} cx="${n1(x)}" cy="${n1(y)}" r="${n1(rr)}" fill="#fff" opacity="${(0.45 + r() * 0.5).toFixed(2)}"${i % 4 ? '' : ` style="animation-delay:${(-r() * 3).toFixed(1)}s"`}/>`;
        }
        o += `<mask id="moonM"><rect x="${n1(sx - sr * 2)}" y="${n1(sy - sr * 2)}" width="${n1(sr * 4)}" height="${n1(sr * 4)}" fill="#fff"/><circle cx="${n1(sx + sr * 0.42)}" cy="${n1(sy - sr * 0.2)}" r="${n1(sr * 0.86)}" fill="#000"/></mask>`;
        o += `<circle cx="${n1(sx)}" cy="${n1(sy)}" r="${n1(sr * 2.2)}" fill="var(--sun-glow)"/><circle cx="${n1(sx)}" cy="${n1(sy)}" r="${n1(sr)}" fill="var(--sun)" mask="url(#moonM)"/>`;
      } else {
        o += `<circle cx="${n1(sx)}" cy="${n1(sy)}" r="${n1(sr * 2)}" fill="var(--sun-glow)"/><circle cx="${n1(sx)}" cy="${n1(sy)}" r="${n1(sr)}" fill="var(--sun)"/>`;
        const cloud = (x, y, k) => `<g fill="var(--cloud)" opacity=".9"><ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(k * 0.9)}" ry="${n1(k * 0.32)}"/><circle cx="${n1(x - k * 0.28)}" cy="${n1(y - k * 0.16)}" r="${n1(k * 0.3)}"/><circle cx="${n1(x + k * 0.18)}" cy="${n1(y - k * 0.24)}" r="${n1(k * 0.38)}"/></g>`;
        o += cloud(w * 0.2, g.topPad + P * 0.5, P * 0.9) + cloud(w * 0.6, g.topPad + P * 0.28, P * 0.7);
      }
      return o;
    }
    function bergD() {
      const g = G, P = g.P, pts = [], fl = Math.max(0, g.xStart - P * 0.62);
      pts.push([fl - 2, g.seaTop + 3], [fl, g.groundY + 2], [fl + 3, g.groundY], [g.xs, g.groundY]);
      const top = g.flights[g.F - 1];
      if (g.F > 1) { const cx = g.xs - Math.max(2, P * 0.1), yb = g.groundY - (top.i0 - 1) * g.rise; pts.push([cx, g.groundY], [cx, yb], [g.xs, yb]); }
      for (let i = g.F > 1 ? top.i0 : 1; i < S.goal; i++) { const b = stairBox(i); pts.push([b.x, b.y], [b.x + b.w, b.y]); }
      pts.push([g.platL, g.summitY], [g.platR, g.summitY]);
      // Down along the underside of the chute, until just before the lip.
      const [a, b] = [g.seg1, g.seg2], off = g.ct * 0.45;
      for (let k = 0.05; k <= 1.001; k += 0.05) pts.push([cub(a[0][0], a[1][0], a[2][0], a[3][0], k), cub(a[0][1], a[1][1], a[2][1], a[3][1], k) + off]);
      const ex = cub(b[0][0], b[1][0], b[2][0], b[3][0], 0.35);
      pts.push([ex, g.seaTop + 3]);
      g.bergR = ex;
      return 'M' + pts.map(p => n1(p[0]) + ',' + n1(p[1])).join(' L') + 'Z';
    }
    function underD() {
      // Most of an iceberg hides under the sea.
      const g = G, P = g.P, fl = Math.max(0, g.xStart - P * 0.62), xr = g.bergR + P * 0.25, dep = (g.worldH - g.seaTop) * 0.84, y = g.seaTop, W = xr - fl;
      const pts = [[fl - P * 0.05, y], [fl - P * 0.2, y + dep * 0.42], [fl + W * 0.12, y + dep * 0.86], [fl + W * 0.42, y + dep], [fl + W * 0.7, y + dep * 0.82], [xr + P * 0.15, y + dep * 0.4], [xr, y]];
      return 'M' + pts.map(p => n1(p[0]) + ',' + n1(p[1])).join(' L') + 'Z';
    }
    function facets() {
      const g = G, P = g.P, r = C.rng(5);
      let o = `<path d="M${n1(g.platR)},${n1(g.summitY)} L${n1(g.bergR + P)},${n1(g.seaTop)} L${n1(g.platL - P * 0.6)},${n1(g.seaTop)}Z" fill="var(--ice-lo)"/>`;
      for (let i = 0; i < 6; i++) {
        const x = g.xs + r() * (g.bergR - g.xs), y = g.summitY + P * 0.4 + r() * (g.seaTop - g.summitY), k = P * (0.6 + r() * 1.2);
        o += `<path d="M${n1(x)},${n1(y)} l${n1(k * 0.55)},${n1(k * 0.9)} l${n1(-k * 0.95)},${n1(k * 0.25)}Z" fill="var(--ice-hi)" opacity="${(0.35 + r() * 0.3).toFixed(2)}"/>`;
      }
      return o;
    }
    function stairsArt() {
      const g = G, P = g.P, dg = n => String(n).length * 0.62 + 0.1;
      const fs = Math.min(g.rise * 0.6, (g.tw - 2) / dg(S.goal - 1), P * 0.34), sw = g.F > 1, topFs = Math.min(g.rise * 0.6, (g.platW - 4) / dg(S.goal), P * 0.34);
      g.numFs = fs >= 9.5 ? fs : 0;
      let o = '';
      const block = (i, x, y, wd, dir = 1) => {
        const nf = i === S.goal ? (topFs >= 9.5 ? Math.min(topFs, g.numFs || topFs) : 0) : g.numFs;
        const five = i % 5 === 0, sd = Math.max(1, Math.min(wd, g.tw * 1.5) * 0.07);
        if (sw && i < S.goal) o += `<rect x="${n1(x)}" y="${n1(y + g.rise)}" width="${n1(wd)}" height="${n1(Math.max(2, Math.min(g.rise * 0.3, P * 0.08)))}" fill="var(--step-side)" opacity=".55"/>`;
        o += `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(wd)}" height="${n1(g.rise)}" fill="var(${five ? '--step-5' : '--step'})"/>`;
        o += `<rect x="${n1(dir > 0 ? x : x + wd - sd)}" y="${n1(y)}" width="${n1(sd)}" height="${n1(g.rise)}" fill="var(--step-side)"/>`;
        o += `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(wd)}" height="${n1(Math.max(1.5, g.rise * 0.16))}" fill="var(--step-hi)"/>`;
        if (nf) o += `<text class="num" x="${n1(x + wd / 2)}" y="${n1(y + g.rise * 0.56)}" text-anchor="middle" dominant-baseline="central" font-size="${n1(nf)}" font-weight="800" fill="var(${five ? '--num-5' : '--num'})" style="font-family:var(--font)">${i}</text>`;
      };
      for (let i = 1; i < S.goal; i++) { const b = stairBox(i); block(i, b.x, b.y, b.w, b.dir); }
      block(S.goal, g.platL, g.summitY, g.platW);
      // Snow on the top, with a few drips.
      const sh = Math.max(2.5, P * 0.07), L = g.platL - 1, R = g.platR + 1;
      o += `<path d="M${n1(L)},${n1(g.summitY + sh * 0.4)} Q${n1(L)},${n1(g.summitY - sh)} ${n1(L + sh)},${n1(g.summitY - sh)} L${n1(R - sh)},${n1(g.summitY - sh)} Q${n1(R)},${n1(g.summitY - sh)} ${n1(R)},${n1(g.summitY + sh * 0.4)} L${n1(R - g.platW * 0.2)},${n1(g.summitY + sh * 0.4)} q${n1(-sh * 0.4)},${n1(sh * 1.4)} ${n1(-sh * 0.8)},0 L${n1(L + g.platW * 0.35)},${n1(g.summitY + sh * 0.4)} q${n1(-sh * 0.45)},${n1(sh * 1.8)} ${n1(-sh * 0.9)},0Z" fill="var(--snow)"/>`;
      return o;
    }
    function flagArt() {
      const g = G, P = g.P, x = g.platR - Math.max(2, P * 0.07), top = g.summitY - P * 1.0, pw = Math.max(1.5, P * 0.035), f = P * 0.5, fh = P * 0.3;
      const star = (cx, cy, r) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; d += (i ? 'L' : 'M') + n1(cx + Math.cos(a) * rr) + ',' + n1(cy + Math.sin(a) * rr); } return d + 'Z'; };
      return `<rect x="${n1(x - pw / 2)}" y="${n1(top)}" width="${n1(pw)}" height="${n1(g.summitY - top)}" fill="var(--pole)"/><circle cx="${n1(x)}" cy="${n1(top)}" r="${n1(pw * 1.1)}" fill="var(--pole)"/>
        <g class="pennant"><path d="M${n1(x)},${n1(top + pw)} L${n1(x + f)},${n1(top + pw + fh / 2)} L${n1(x)},${n1(top + pw + fh)}Z" fill="var(--flag)"/><path d="${star(x + f * 0.34, top + pw + fh / 2, fh * 0.27)}" fill="#fff"/></g>`;
    }
    function chuteArt() {
      const g = G, d = g.slideD, ct = g.ct;
      return `<path d="${d}" transform="translate(0 ${n1(ct * 0.3)})" stroke="rgba(0,0,0,.12)" stroke-width="${n1(ct + 4)}" fill="none" stroke-linecap="round"/>
        <path d="${d}" stroke="var(--chute-edge)" stroke-width="${n1(ct + Math.max(2, ct * 0.18))}" fill="none" stroke-linecap="round"/>
        <path d="${d}" stroke="var(--chute)" stroke-width="${n1(ct)}" fill="none" stroke-linecap="round"/>
        <path d="${d}" transform="translate(0 ${n1(-ct * 0.12)})" stroke="var(--chute-in)" stroke-width="${n1(ct * 0.48)}" fill="none" stroke-linecap="round"/>`;
    }
    function wavesArt() {
      const g = G, P = g.P, wl = Math.max(14, P * 0.55), amp = Math.max(1.5, P * 0.05), y = g.seaTop;
      let d = `M${n1(-wl * 2)},${n1(y)}`;
      for (let x = -wl * 2; x < g.w + wl * 2; x += wl) d += ` q${n1(wl / 2)},${n1(-amp * 2)} ${n1(wl)},0`;
      return `<g class="waves" style="--wl:${n1(wl)}px"><path d="${d}" stroke="var(--wave)" stroke-width="${n1(Math.max(1.5, P * 0.045))}" fill="none" stroke-linecap="round"/></g>`;
    }
    function fishArt() {
      const g = G, P = g.P, deep = g.worldH - g.seaTop;
      if (deep < P * 0.95) return '';
      const r = C.rng(23), n = deep > P * 2.5 ? 4 : 2;
      let o = '';
      for (let i = 0; i < n; i++) {
        const k = P * (0.13 + r() * 0.06), x = g.w * (0.08 + r() * 0.5), y = g.seaTop + deep * (0.35 + 0.55 * (i + r() * 0.6) / n), dist = g.w * (0.2 + r() * 0.25);
        o += `<g transform="translate(${n1(x)} ${n1(y)})"><g class="swim" style="--d:${n1(dist)}px;--dur:${(8 + r() * 6).toFixed(1)}s;animation-delay:${(-r() * 8).toFixed(1)}s">
          <path d="M${n1(-k * 0.9)},0 L${n1(-k * 1.5)},${n1(-k * 0.5)} L${n1(-k * 1.5)},${n1(k * 0.5)}Z" fill="var(--fish)" opacity=".85"/><ellipse cx="0" cy="0" rx="${n1(k)}" ry="${n1(k * 0.5)}" fill="var(--fish)" opacity=".85"/><circle cx="${n1(k * 0.5)}" cy="${n1(-k * 0.1)}" r="${n1(Math.max(0.8, k * 0.12))}" fill="#141b29"/></g></g>`;
      }
      return o;
    }

    // ---- The judges: up to three seals, left of where the penguin lands ----
    function judgesArt() {
      const g = G, P = g.P;
      g.judges = [];
      if (!judgesOn) return '';
      // A tight row of three, between the stairs and the slide's run-out, facing the penguin.
      const xL = g.margin + P * 0.15, xR = Math.max(Math.min(g.splashX - P * 0.95, g.dipX - P * 0.1), xL + P), room = xR - xL;
      const maxK = Math.min(Math.max(P * 0.8, 24) / 66, (g.seaTop - g.camMax - g.topPad - P * 0.2) / 135);
      for (const n of [3, 1]) {
        const k = Math.min(room / n / 72, maxK), sp = Math.min(room / n, 66 * k * 1.3), cx = (xL + xR) / 2;
        if (k * 31 >= 10.5) { for (let i = 0; i < n; i++) g.judges.push({ x: cx + sp * (i - (n - 1) / 2), k }); break; }
      }
      return g.judges.map((j, i) => `<g class="judge" data-i="${i}" transform="translate(${n1(j.x)} ${n1(g.seaTop)}) scale(${j.k.toFixed(4)})">${JUDGE}</g>`).join('');
    }
    // How far each judge sits under the waterline. Peeking shows the eyes and the tip of the nose.
    const JY = { down: 150, peek: 22, up: 0 };
    function setJudges(state) {
      E.judges.querySelectorAll('.judge').forEach(j => {
        const inn = j.querySelector('.jIn');
        inn.getAnimations().forEach(a => a.cancel());
        inn.style.transform = `translateY(${JY[state]}px)`;
        j.dataset.state = state;
        j.querySelector('.card').style.display = state === 'up' ? '' : 'none';
        j.querySelector('.hold').style.display = state === 'up' ? '' : 'none';
        j.querySelector('.card text').textContent = '10';
        j.querySelector('.card').style.transform = '';
        j.querySelector('.jEyes').style.transform = 'translateX(2.5px)';
        j.querySelector('.brow').setAttribute('opacity', '0');
        j.querySelector('.sweat').setAttribute('opacity', '0');
      });
    }

    function build() {
      const g = G, P = g.P;
      svg.setAttribute('viewBox', `0 0 ${g.w} ${g.hh}`);
      const bd = bergD();
      svg.innerHTML = `<defs>
          <linearGradient id="skyG" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${n1(g.seaTop)}"><stop offset="0" style="stop-color:var(--sky-1)"/><stop offset="1" style="stop-color:var(--sky-2)"/></linearGradient>
          <linearGradient id="seaG" gradientUnits="userSpaceOnUse" x1="0" y1="${n1(g.seaTop)}" x2="0" y2="${n1(g.worldH)}"><stop offset="0" style="stop-color:var(--sea-1)"/><stop offset="1" style="stop-color:var(--sea-2)"/></linearGradient>
          <linearGradient id="iceG" gradientUnits="userSpaceOnUse" x1="${n1(g.xs)}" y1="${n1(g.summitY)}" x2="${n1(g.bergR)}" y2="${n1(g.seaTop)}"><stop offset="0" style="stop-color:var(--ice-1)"/><stop offset="1" style="stop-color:var(--ice-2)"/></linearGradient>
          <linearGradient id="auroraG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3ee6a2"/><stop offset=".5" stop-color="#3cc4dd"/><stop offset="1" stop-color="#9b7bf2"/></linearGradient>
          <clipPath id="bergClip"><path d="${bd}"/></clipPath>
          <clipPath id="aboveSea"><rect x="-10" y="-9999" width="${g.w + 20}" height="${n1(9999 + g.seaTop + 1)}"/></clipPath>
        </defs>
        <g id="world">
          <rect x="0" y="-4" width="${g.w}" height="${n1(g.seaTop + 8)}" fill="url(#skyG)"/>
          ${skyArt()}
          <rect x="0" y="${n1(g.seaTop)}" width="${g.w}" height="${n1(g.worldH - g.seaTop + 4)}" fill="url(#seaG)"/>
          <path d="${underD()}" fill="var(--berg-under)" stroke-linejoin="round"/>
          <path d="${bd}" fill="url(#iceG)" stroke="var(--ice-edge)" stroke-width="${n1(Math.max(1.2, P * 0.025))}" stroke-linejoin="round"/>
          <g clip-path="url(#bergClip)">${facets()}</g>
          <g id="stairs">${stairsArt()}</g>
          <g id="flag">${flagArt()}</g>
          <g id="chute">${chuteArt()}</g>
          <path id="ride" d="${g.slideD}" fill="none" stroke="none"/>
          <g id="judges" clip-path="url(#aboveSea)">${judgesArt()}</g>
          <g id="peng"><g id="pSq"><ellipse id="shadow" cx="1" cy="0" rx="27" ry="5" fill="#000" opacity=".14"/><g id="pStand">${STAND}</g><g id="pSlide" style="display:none">${SLIDE}</g><g id="pBall" style="display:none">${BALL}</g></g></g>
          <rect x="0" y="${n1(g.seaTop)}" width="${g.w}" height="${n1(g.worldH - g.seaTop + 4)}" fill="var(--sea-front)"/>
          <g opacity=".75">${fishArt()}</g>
          ${wavesArt()}
          <g id="fx"></g>
        </g>`;
      E = {};
      ['world', 'ride', 'judges', 'peng', 'pSq', 'pStand', 'pSlide', 'pBall', 'flipL', 'flipR', 'gog', 'fishB', 'floeB', 'shadow', 'fx', 'stairs'].forEach(id => E[id] = svg.querySelector('#' + id));
      pen.pose = '';
    }

    // ---- Drawing the penguin ----
    function setPose(name) {
      pen.pose = name;
      const st = name === 'stand' || name === 'win';
      E.pStand.style.display = st ? '' : 'none';
      E.pSlide.style.display = name === 'slide' ? '' : 'none';
      E.pBall.style.display = name === 'ball' ? '' : 'none';
      E.fishB.style.display = name === 'win' ? '' : 'none';
      E.floeB.style.display = name === 'win' ? '' : 'none';
      E.shadow.style.display = name === 'stand' ? '' : 'none';
      E.pStand.classList.toggle('win', name === 'win');
      if (name === 'win') setFlap(105);
    }
    // o: pose, rot (degrees), sx and sy (squash), pivot (the body's middle, in the picture's units), flap (flippers up, degrees).
    function drawPen(x, y, o = {}) {
      if (o.pose && o.pose !== pen.pose) setPose(o.pose);
      pen.x = x; pen.y = y;
      const k = G.P / 100, sx = (o.sx ?? 1) * (o.face || 1) * k, sy = (o.sy ?? 1) * k, pv = o.pivot || 0;
      E.peng.setAttribute('transform', `translate(${n1(x)} ${n1(y)}) rotate(${n1(o.rot || 0)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)})${pv ? ` translate(0 ${-pv})` : ''}`);
      if (o.flap != null) setFlap(o.flap);
    }
    function setFlap(a) { E.flipL.setAttribute('transform', `rotate(${n1(a)} -24 -58)`); E.flipR.setAttribute('transform', `rotate(${n1(-a)} 25 -58)`); }
    function setGog(on) { E.gog.setAttribute('transform', on ? 'translate(0 14)' : ''); }
    function setCam(y) { camY = clamp(y, 0, G.camMax); E.world.setAttribute('transform', camY ? `translate(0 ${n1(-camY)})` : ''); }

    // ---- The count, in the sea, and the reward once the judges are done ----
    function placeCount() {
      const g = G, done = S.count === S.goal, side = g.btn + g.gap * 2, top = g.seaTopV + g.seaH * 0.1, bottom = g.hh - Math.max(2, g.gap * 0.5);
      const right = done ? Math.max(g.btn, C.againWidth()) + g.gap * 3 : side;
      countEl.hidden = done && !said;
      C.banner(false);
      if (countEl.hidden) return;
      countEl.textContent = done ? C.reward() : t('of', { n: S.count, goal: S.goal });
      // In the middle, or in a small window, in all the room between the two buttons.
      let f = 0;
      for (const [a, b] of [[Math.max(side, right), Math.max(side, right)], [side, right]]) {
        Object.assign(countEl.style, { left: a + 'px', width: Math.max(20, g.w - a - b) + 'px', top: top + 'px', height: Math.max(12, bottom - top) + 'px' });
        f = C.fit(countEl, Math.min((bottom - top) * 0.78, 96), 9);
        if (f >= 18 || !done) break;
      }
      if (done && f < clamp(g.md * 0.045, 11, 16)) { countEl.hidden = true; C.banner(true); }   // (too long for the sea: the shell's banner has it)
    }

    // ---- Still pictures ----
    function stopAll() {
      if (move) { move.cancel(); move = null; }
      clearTimeout(popT);
      popEl.hidden = true; popEl.getAnimations().forEach(a => a.cancel());
      if (!E.peng) return;
      E.pSq.getAnimations().forEach(a => a.cancel());
      E.judges.querySelectorAll('*').forEach(x => x.getAnimations().forEach(a => a.cancel()));
      E.fx.innerHTML = '';
    }
    function drawStatic() {
      stopAll();
      const c = S.count;
      setJudges(c === S.goal ? 'up' : c === S.goal - 1 && c > 0 ? 'peek' : 'down');
      if (c === S.goal) {
        where = 'sea';
        setGog(false);
        drawPen(G.splashX, G.floatY, { pose: 'win' });
        setCam(G.camMax);
      } else {
        where = c === 0 ? 'floe' : 'stair';
        const p = stairPos(c);
        setGog(c === S.goal - 1 && c > 0);
        drawPen(p.x, p.y, { pose: 'stand', flap: 0, face: p.dir });
        setCam(camFor(p.y));
      }
      E.pStand.classList.toggle('ready', c === S.goal - 1 && c > 0);
      said = c === S.goal;
      placeCount();
      if (said) C.showAgain(0);
    }

    // ---- Moving ----
    const run = (dur, fn, e = C.ease.lin) => { if (move) move.cancel(); move = C.tween(dur, fn, e); return move; };
    function hopTo(x, y, dur = 380, face = 1) {
      const x0 = pen.x, y0 = pen.y, c0 = camY, c1 = camFor(y), P = G.P;
      let arc = Math.max(G.rise * 0.8, P * 0.22) + Math.max(0, y0 - y) * 0.4;
      // Near the top of the window, a lower hop keeps the head in view. The head stands 0.93 P tall, 1.03 P mid-stretch.
      const D = y0 - y, lim = Math.max(c0, c1) + P * 1.03 + 1;
      const peak = a => 4 * a > D ? y0 - (D + 4 * a) ** 2 / (16 * a) : y;
      while (arc > Math.max(1, D / 4) + 0.5 && peak(arc) < lim) arc *= 0.9;
      if (S.rm) { drawPen(x, y, { pose: 'stand', flap: 0, face }); setCam(c1); return Promise.resolve(true); }
      return run(dur, (e, k) => {
        const st = 1 + 0.1 * Math.sin(k * Math.PI);
        drawPen(x0 + (x - x0) * k, y0 + (y - y0) * k - arc * 4 * k * (1 - k), { pose: 'stand', sx: 1 / Math.sqrt(st), sy: st, flap: 55 * Math.sin(k * Math.PI), face });
        setCam(c0 + (c1 - c0) * C.ease.inOut(k));
      }).then(done => {
        if (!done) return false;
        drawPen(x, y, { pose: 'stand', flap: 0, face });
        E.pSq.animate([{ transform: 'scale(1.12, .86)' }, { transform: 'scale(.97, 1.04)', offset: .6 }, { transform: 'none' }], { duration: 240, easing: 'ease-out' });
        puff(x, y, 3);
        return true;
      });
    }
    function puff(x, y, n) {
      if (S.rm) return;
      const P = G.P, r = C.rng(Math.round(x * 7 + y));
      for (let i = 0; i < n; i++) {
        const c = C.s('circle', { cx: n1(x + (r() - 0.5) * P * 0.3), cy: n1(y - P * 0.03), r: n1(P * (0.05 + r() * 0.04)), fill: 'var(--snow)', opacity: '.95' });
        E.fx.appendChild(c);
        const dx = (i % 2 ? 1 : -1) * P * (0.15 + r() * 0.2);
        c.animate([{ transform: 'translate(0,0) scale(1)', opacity: .95 }, { transform: `translate(${n1(dx)}px, ${n1(-P * 0.12)}px) scale(.3)`, opacity: 0 }], { duration: 420, easing: 'ease-out' }).onfinish = () => c.remove();
      }
    }
    // Droplets, rings, and a word where the penguin lands.
    function splash(x, y, size) {
      const P = G.P, r = C.rng(Math.round(x + C.round() * 13));
      snd.splash(size);
      if (S.rm) return;
      for (let i = 0; i < 2; i++) {
        const e = C.s('ellipse', { cx: n1(x), cy: n1(y), rx: n1(P * 0.25), ry: n1(P * 0.06), fill: 'none', stroke: 'var(--wave)', 'stroke-width': n1(Math.max(1.5, P * 0.04)) });
        e.style.transformBox = 'fill-box'; e.style.transformOrigin = 'center';
        E.fx.appendChild(e);
        e.animate([{ transform: 'scale(.5)', opacity: 1 }, { transform: `scale(${(4 + i * 2) * size})`, opacity: 0 }], { duration: 900 + i * 300, delay: i * 140, easing: 'ease-out', fill: 'backwards' }).onfinish = () => e.remove();
      }
      const n = Math.round(14 * size);
      for (let i = 0; i < n; i++) {
        const c = C.s('circle', { cx: n1(x), cy: n1(y), r: n1(P * (0.04 + r() * 0.05)), fill: 'var(--drop)' });
        E.fx.appendChild(c);
        const a = -Math.PI / 2 + (r() - 0.5) * (size > 1.2 ? 1.2 : 2.2), v = P * (0.9 + r() * 1.1) * size, gg = P * 2.2;
        const kf = [0, .25, .5, .75, 1].map(k => ({ transform: `translate(${n1(Math.cos(a) * v * k)}px, ${n1(Math.sin(a) * v * k * 1.6 + gg * k * k)}px)`, opacity: k < .7 ? 1 : 1 - (k - .7) / .3 }));
        c.animate(kf, { duration: 700 + r() * 300, easing: 'linear' }).onfinish = () => c.remove();
      }
      // The word.
      popEl.textContent = t('penguinSlide.splash');
      const fw = Math.min(G.w * 0.6, P * 3.4), fh = Math.max(14, P * 0.6), vy = y - camY - P * 1.25;
      const cx = clamp(x, fw / 2 + 4, G.w - fw / 2 - 4);
      Object.assign(popEl.style, { width: fw + 'px', height: fh + 'px', left: (cx - fw / 2) + 'px', top: clamp(vy - fh / 2, 4, G.hh - fh - 4) + 'px' });
      popEl.hidden = false; popEl.style.opacity = '1';
      C.fit(popEl, fh * 0.9, 9);
      popEl.animate([{ transform: 'scale(.3) rotate(-14deg)', opacity: 0 }, { transform: 'scale(1.15) rotate(-6deg)', opacity: 1, offset: .25 }, { transform: 'scale(1) rotate(-6deg)', opacity: 1, offset: .7 }, { transform: 'translateY(-30%) scale(1) rotate(-6deg)', opacity: 0 }], { duration: 1500, easing: 'ease-out', fill: 'forwards' });
      clearTimeout(popT); popT = setTimeout(() => { popEl.hidden = true; }, 1550);
    }
    function bubbles(x, y, n) {
      if (S.rm) return;
      const P = G.P, r = C.rng(Math.round(y * 3 + x));
      for (let i = 0; i < n; i++) {
        const c = C.s('circle', { cx: n1(x + (r() - 0.5) * P * 0.4), cy: n1(y), r: n1(P * (0.03 + r() * 0.04)), fill: 'none', stroke: 'var(--wave)', 'stroke-width': n1(Math.max(1, P * 0.015)) });
        E.fx.appendChild(c);
        c.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: `translateY(${n1(-Math.max(8, y - G.seaTop))}px)`, opacity: 0.2 }], { duration: 600 + r() * 400, delay: i * 70, easing: 'ease-in', fill: 'backwards' }).onfinish = () => c.remove();
      }
    }

    // ---- The goal: down the chute, a trick, a splash, a fish, and the judges ----
    async function finale() {
      const g0 = now(), gone = () => g0 !== now(), P = G.P, ct = G.ct;
      stopAll();
      E.pStand.classList.remove('ready');
      if (S.rm) { drawStatic(); snd.splash(1); snd.cheer(); C.showAgain(0); return; }
      const L = E.ride.getTotalLength(), rideMs = clamp(L / (P * 5.2) * 1000, 850, 1700), nj = G.judges.length;
      C.busy(420 + 360 + rideMs + 780 + 760 + (nj ? nj * 260 + 500 + (nj === 3 ? 1500 : 0) : 300) + 300);
      setGog(true);
      // Up the last stair, onto the top.
      const top = stairPos(S.goal);
      if (!(await hopTo(top.x, top.y, 420))) return;
      snd.step(S.goal);
      // A wiggle, then a belly flop into the chute.
      if (!(await run(360, (e, k) => drawPen(top.x, top.y, { pose: 'stand', flap: 70 * Math.abs(Math.sin(k * Math.PI * 3)), rot: 6 * Math.sin(k * Math.PI * 4) }))) || gone()) return;
      snd.whoosh(rideMs / 1000);
      // Ride the chute, faster and faster. The window follows if it has to.
      const at = s => { const p = E.ride.getPointAtLength(s), q = E.ride.getPointAtLength(s + 1 > L ? s - 1 : s + 1), a = s + 1 > L ? Math.atan2(p.y - q.y, p.x - q.x) : Math.atan2(q.y - p.y, q.x - p.x); return { x: p.x, y: p.y, a }; };
      let lastTrail = 0;
      const done = await run(rideMs, (e, k) => {
        const s = L * (0.1 * k + 0.9 * k * k), p = at(s), off = ct * 0.2;
        drawPen(p.x + Math.sin(p.a) * off, p.y - Math.cos(p.a) * off, { pose: 'slide', rot: p.a * 180 / Math.PI });
        setCam(camFor(p.y));
        if (k - lastTrail > 0.06 && k > 0.15) { lastTrail = k; trail(p); }
      });
      if (!done || gone()) return;
      // Off the lip and into the trick.
      // The window settles where it rests at the goal, so a redraw later does not jump.
      const end = at(L), c1x = G.splashX, c1y = G.seaTop, camEnd = camY, camMid = (camEnd + G.camMax) / 2;
      const c0x = end.x + Math.sin(end.a) * ct * 0.2, c0y = end.y - Math.cos(end.a) * ct * 0.2 - P * 0.2;
      const hA = clamp(P * 1.05, P * 0.3, c0y - camMid - G.topPad - P * 0.55);
      const a0 = end.a * 180 / Math.PI;
      snd.boing();
      const flew = await run(780, (e, k) => {
        const x = c0x + (c1x - c0x) * k, y = c0y + (c1y - c0y) * k - 4 * hA * k * (1 - k);
        setCam(camEnd + (G.camMax - camEnd) * C.ease.inOut(k));
        if (trick === 'flop') drawPen(x, y, { pose: 'slide', pivot: -19, rot: a0 * (1 - k) + 10 * Math.sin(k * Math.PI * 2) * (1 - k) });
        else if (trick === 'flip') drawPen(x, y, { pose: 'stand', pivot: -48, rot: -360 * C.ease.inOut(k), flap: 60 });
        else if (trick === 'spin') drawPen(x, y, { pose: 'stand', pivot: -48, sx: Math.cos(k * Math.PI * 6), flap: 85 });
        else drawPen(x, y, { pose: 'ball', pivot: -34, rot: 540 * k });
      });
      if (!flew || gone()) return;
      // Splash, dive, and up again with a fish.
      splash(c1x, c1y, trick === 'ball' ? 1.4 : trick === 'flop' ? 1.2 : 1);
      const deep = clamp((G.worldH - G.seaTop) * 0.5, P * 0.35, P * 2.4);
      const dived = await run(760, (e, k) => {
        const down = k < 0.45, kk = down ? k / 0.45 : (k - 0.45) / 0.55;
        const y = down ? c1y + deep * C.ease.out(kk) : c1y + deep * (1 - C.ease.inOut(kk));
        const rot = 80 - 160 * clamp((k - 0.35) / 0.25, 0, 1);
        drawPen(c1x - P * 0.2 * Math.sin(k * Math.PI), y, { pose: 'slide', pivot: -19, rot });
        if (Math.abs(k - 0.2) < 0.02) bubbles(c1x, y, 4);
      });
      if (!dived || gone()) return;
      where = 'sea';
      setGog(false);
      drawPen(G.splashX, G.floatY, { pose: 'win' });
      E.pSq.animate([{ transform: 'translateY(30px) scale(.8, 1.2)' }, { transform: 'translateY(-8px) scale(1.06, .94)', offset: .6 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
      splash(G.splashX, G.seaTop, 0.45);
      popEl.hidden = true;
      snd.gulp();
      await judgesUp();
      if (gone()) return;
      snd.cheer();
      said = true; placeCount();
      countEl.classList.remove('up'); void countEl.offsetWidth; countEl.classList.add('up');
      C.showAgain(400);
    }
    function trail(p) {
      if (S.rm) return;
      const P = G.P, c = C.s('circle', { cx: n1(p.x - Math.cos(p.a) * P * 0.55), cy: n1(p.y - Math.sin(p.a) * P * 0.55 - G.ct * 0.2), r: n1(P * 0.06), fill: 'var(--snow)', opacity: '.9' });
      E.fx.appendChild(c);
      c.animate([{ transform: 'scale(1)', opacity: .9 }, { transform: `translate(${n1(-P * 0.1)}px, ${n1(-P * 0.12)}px) scale(.2)`, opacity: 0 }], { duration: 380, easing: 'ease-out' }).onfinish = () => c.remove();
    }
    // The judges pop up from the right. With three, the one on the left holds up 9.9 until the others stare.
    async function judgesUp() {
      const g0 = now(), js = [...E.judges.querySelectorAll('.judge')].reverse();
      if (!js.length) { await sleep(300); return; }
      const odd = js.length === 3 ? js[2] : null;
      js.forEach(j => { j.querySelector('.card').style.display = ''; j.querySelector('.hold').style.display = ''; j.querySelector('.card text').textContent = j === odd ? '9.9' : '10'; j.dataset.state = 'up'; });
      js.forEach((j, i) => {
        const inn = j.querySelector('.jIn');
        inn.style.transform = 'translateY(0px)';
        inn.animate([{ transform: 'translateY(150px)' }, { transform: 'translateY(-14px)', offset: .7 }, { transform: 'translateY(0px)' }], { duration: 480, delay: i * 260, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'backwards' });
        setTimeout(() => { if (g0 === now()) snd.ork(1 + i * 0.08); }, i * 260 + 200);
      });
      await sleep(js.length * 260 + 500);
      if (!odd || g0 !== now()) return;
      // The stare.
      js.slice(0, 2).forEach(j => { j.querySelector('.jEyes').style.transform = 'translateX(-3px)'; j.querySelector('.brow').setAttribute('opacity', '1'); });
      odd.querySelector('.sweat').setAttribute('opacity', '1');
      odd.querySelector('.sweat').animate([{ transform: 'translateY(0)' }, { transform: 'translateY(6px)' }], { duration: 600, fill: 'forwards' });
      snd.hmm();
      await sleep(700);
      if (g0 !== now()) return;
      const card = odd.querySelector('.card');
      card.style.transformBox = 'fill-box'; card.style.transformOrigin = 'center';
      await card.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: 150, easing: 'ease-in' }).finished.catch(() => {});
      if (g0 !== now()) return;
      card.querySelector('text').textContent = '10';
      card.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 170, easing: 'ease-out' });
      snd.ding();
      await sleep(380);
      if (g0 !== now()) return;
      js.forEach(j => { j.querySelector('.jEyes').style.transform = 'translateX(2.5px)'; j.querySelector('.brow').setAttribute('opacity', '0'); j.querySelector('.sweat').setAttribute('opacity', '0'); });
    }

    // Slide again: the judges sink, and the penguin swims back to the floe.
    async function swimBack() {
      const g0 = now(), P = G.P;
      stopAll();
      setJudges('down');
      where = 'floe';
      if (S.rm) { drawStatic(); return; }
      C.busy(1500);
      countEl.hidden = true;
      const x0 = G.splashX, y0 = G.floatY - P * 0.5, deep = clamp((G.worldH - G.seaTop) * 0.45, P * 0.25, P * 1.6), xe = G.xStart + P * 0.5, home = stairPos(0);
      bubbles(x0, G.seaTop + P * 0.2, 4);
      const ok = await run(900, (e, k) => {
        const kk = C.ease.inOut(k), x = x0 + (xe - x0) * kk, y = G.seaTop + deep * Math.sin(Math.min(1, k * 1.25) * Math.PI) * 0.9 + P * 0.15;
        drawPen(x, y, { pose: 'slide', pivot: -19, sx: -1, rot: -12 * Math.cos(k * Math.PI) });
      });
      if (!ok || g0 !== now()) return;
      setCam(camFor(home.y));
      const hopped = await run(420, (e, k) => drawPen(xe + (home.x - xe) * k, (G.seaTop + P * 0.15) + (home.y - G.seaTop - P * 0.15) * k - P * 0.8 * 4 * k * (1 - k), { pose: 'stand', flap: 60 * Math.sin(k * Math.PI) }));
      if (!hopped || g0 !== now()) return;
      splash(xe, G.seaTop, 0.35);
      popEl.hidden = true;
      drawStatic();
      E.pSq.animate([{ transform: 'scale(1.14, .84)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
    }

    // ---- Sounds: soft, and made here ----
    const PENTA = [0, 2, 4, 7, 9];
    const snd = {
      step(c) { const i = (c - 1) % 10, f = 523.25 * Math.pow(2, (PENTA[i % 5] + 12 * Math.floor(i / 5)) / 12); C.snd.tone({ f, type: 'triangle', dur: .16, vol: .07 }); C.snd.tone({ f: f * 2, dur: .08, vol: .025, at: .02 }); },
      down() { C.snd.tone({ f: 520, f2: 390, type: 'triangle', dur: .14, vol: .05 }); },
      whoosh(d) { C.snd.noise({ type: 'bandpass', freq: 500, freq2: 2400, q: 1.2, dur: d, vol: .05, attack: .2 }); C.snd.tone({ f: 300, f2: 900, dur: d, vol: .025, glide: d }); },
      boing() { C.snd.tone({ f: 260, f2: 620, type: 'triangle', dur: .22, vol: .07 }); },
      splash(k) { C.snd.noise({ type: 'lowpass', freq: 1800, freq2: 300, dur: .5 * k, vol: .11 * Math.min(1, k) }); C.snd.tone({ f: 180, f2: 70, dur: .25, vol: .08 * Math.min(1, k) }); },
      gulp() { C.snd.tone({ f: 600, f2: 900, dur: .1, vol: .05 }); C.snd.tone({ f: 750, f2: 1100, dur: .1, vol: .04, at: .12 }); },
      ork(k) { C.snd.tone({ f: 300 * k, f2: 240 * k, type: 'square', dur: .09, vol: .03, lp: 900 }); C.snd.tone({ f: 330 * k, f2: 250 * k, type: 'square', dur: .09, vol: .03, lp: 900, at: .13 }); },
      hmm() { C.snd.tone({ f: 200, f2: 170, type: 'triangle', dur: .4, vol: .04 }); },
      ding() { C.snd.bell(1568, { vol: .06, dur: 1 }); },
      cheer() { [1046.5, 1318.5, 1568, 2093].forEach((f, i) => C.snd.bell(f, { at: i * .1, vol: .045, dur: 1.4 })); }
    };

    // ---- Layout ----
    function layout(w, hh) {
      turn++;
      G = geometry(w, hh);
      build();
      drawStatic();
    }

    return {
      // Surprise does each trick once before any comes again.
      round() { const o = C.opt('trick'); trick = TRICKS.includes(o) ? o : C.pick('trick', TRICKS); judgesOn = C.opt('judges'); },
      layout,
      render(o) {
        if (o.reason === 'again') { swimBack(); return; }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { said = false; placeCount(); finale(); return; }
        if (o.dir < 0 && o.from === S.goal) { drawStatic(); snd.down(); return; }
        // One stair up or down.
        stopAll();
        placeCount();
        where = o.to === 0 ? 'floe' : 'stair';
        const oneLeft = o.to === S.goal - 1;
        setJudges(oneLeft ? 'peek' : 'down');
        if (oneLeft && !S.rm) E.judges.querySelectorAll('.jIn').forEach((j, i) => j.animate([{ transform: `translateY(${JY.down}px)` }, { transform: `translateY(${JY.peek}px)` }], { duration: 500, delay: 200 + i * 120, easing: 'ease-out', fill: 'backwards' }));
        setGog(oneLeft);
        E.pStand.classList.toggle('ready', oneLeft);
        const p = stairPos(o.to);
        hopTo(p.x, p.y, 380, p.dir);
        if (o.dir > 0) snd.step(o.to); else snd.down();
        C.busy(S.rm ? 50 : 520);
      },
      bump(dir) {
        if (dir > 0 && S.count === S.goal && !S.rm && !C.isBusy()) {
          E.pSq.animate([{ transform: 'none' }, { transform: 'translateY(-12px) scale(.96, 1.05)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
          splash(G.splashX, G.seaTop, 0.3); popEl.hidden = true;
        }
      },
      theme() { layout(G.w, G.hh); },
      motion() { drawStatic(); },
      state() {
        const g = G, want = S.count >= S.goal ? { x: g.splashX, y: g.floatY } : stairPos(S.count);
        const js = [...E.judges.querySelectorAll('.judge')];
        return {
          at: where, pen: [Math.round(pen.x), Math.round(pen.y - camY)], want: [Math.round(want.x), Math.round(want.y - camY)], pose: pen.pose,
          P: Math.round(g.P), rise: +g.rise.toFixed(1), tread: +g.tw.toFixed(1), flights: g.F, face: Math.sign(parseFloat((E.peng.getAttribute('transform').match(/scale\(([-\d.]+)/) || [0, 1])[1])) || 1, minRise: +g.minRise.toFixed(1), cam: g.cam, camY: Math.round(camY), camMax: Math.round(g.camMax),
          numFs: +(g.numFs || 0).toFixed(1), judges: js.length, up: js.filter(j => j.dataset.state === 'up').length, cards: js.map(j => j.querySelector('.card text').textContent),
          trick, seaTop: Math.round(g.seaTop - camY)
        };
      }
    };
  }
});
