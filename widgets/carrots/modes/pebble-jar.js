/*
 * Pebble jar.
 * A thirsty crow sits on a glass jar by a river, like the old fable. The water is too low to reach.
 * Each tap, the crow drops a river stone in. It splashes, sinks with bubbles, and the water climbs one even step,
 * tick by tick, toward a line on the glass. The crow leans in a little more each time.
 * One step before the goal, it holds a heart-shaped stone and its beak hangs just over the water.
 * The goal: the water touches the line and the line turns gold. The crow drinks, glug, glug, glug, then hops in
 * for a bath. Splash! The spray makes a rainbow over the jar, the crow sings, and the reward shows.
 * The stones are worked out from the goal alone, in jar units, so every window size shows the same pile.
 */
Carrots.mode({
  key: 'pebble-jar',
  css: `
    /* ---- Pebble jar ---- */
    :root {
      --sky-1: #8fd0f5; --sky-2: #e6f6ff; --sun: #ffd84a; --sun-glow: rgba(255, 216, 74, .3); --cloud: rgba(255, 255, 255, .9);
      --hill-1: #b3dca1; --hill-2: #8cc77f; --river: #62b6df; --ripple: rgba(255, 255, 255, .6);
      --grass: #357e40; --grass-top: #5aab5c; --blade: #6fbd68; --reed: #5d8a33; --cattail: #7a4a28;
      --ink: #123850; --ink-grass: #ffffff;
      --glass-back: rgba(228, 245, 253, .4); --glass-edge: #6a9bb1; --glass-hi: rgba(255, 255, 255, .92); --glass-lip: rgba(236, 248, 253, .72);
      --water-1: #79cdef; --water-2: #2a7fc0; --water-surf: #b8e8fb; --water-tint: rgba(36, 128, 196, .22); --caustic: rgba(255, 255, 255, .3);
      --line: #f2552c; --gold: #ffb800; --gold-dk: #b87800; --tick: rgba(255, 255, 255, .95); --tick-edge: rgba(16, 58, 88, .5);
      --crow-body: #a8aeb7; --crow-dark: #23262d; --crow-edge: rgba(0, 0, 0, 0); --beak: #4b505a; --beak-2: #3a3e47; --leg: #4b505a;
      --shadow: rgba(20, 50, 30, .26); --drop: #8fd8f7;
    }
    :root[data-dark="1"] {
      --sky-1: #0b1530; --sky-2: #2b416d; --sun: #f4f0d6; --sun-glow: rgba(244, 240, 214, .13); --cloud: rgba(200, 215, 245, .13);
      --hill-1: #253f5e; --hill-2: #1c3550; --river: #2a5986; --ripple: rgba(200, 225, 255, .32);
      --grass: #1c4727; --grass-top: #2c6539; --blade: #3a7a45; --reed: #3d6029; --cattail: #5e3c23;
      --ink: #f2f6ff; --ink-grass: #f2fff4;
      --glass-back: rgba(170, 210, 236, .12); --glass-edge: #8ab8d0; --glass-hi: rgba(255, 255, 255, .5); --glass-lip: rgba(170, 210, 236, .3);
      --water-1: #3fa4dd; --water-2: #134c86; --water-surf: #86cdf0; --water-tint: rgba(18, 76, 146, .28); --caustic: rgba(255, 255, 255, .17);
      --line: #ff7b4d; --gold: #ffd04a; --gold-dk: #c98d00; --tick: rgba(255, 255, 255, .82); --tick-edge: rgba(0, 0, 0, .45);
      --crow-body: #c4cad3; --crow-dark: #15171c; --crow-edge: rgba(190, 210, 255, .6); --beak: #6b717d; --beak-2: #575c67; --leg: #7d838f;
      --shadow: rgba(0, 0, 0, .42); --drop: #8fd8f7;
    }
    #win { background: linear-gradient(180deg, var(--sky-1), var(--sky-2) 72%); }
    #bg { position: absolute; inset: 0; width: 100%; height: 100%; }
    #jar { position: absolute; overflow: visible; }
    #count {
      position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center; text-align: center;
      white-space: nowrap; overflow: hidden; font-weight: 800; line-height: 1.04; color: var(--ink); letter-spacing: -.01em;
      font-variant-numeric: tabular-nums; pointer-events: none; overflow-wrap: normal; word-break: normal;
    }
    #count.grass { color: var(--ink-grass); text-shadow: 0 2px 0 rgba(0, 0, 0, .28); }
    #count.cheer { white-space: normal; }
    #count.pop { animation: pop .55s cubic-bezier(.2, .9, .3, 1.3) both; }
    @keyframes pop { from { transform: scale(.5); opacity: 0; } to { transform: none; opacity: 1; } }

    .gl { stroke: var(--line); stroke-width: 5; stroke-dasharray: 12 8; stroke-linecap: round; fill: none; }
    .gb { fill: var(--line); }
    .won .gl { stroke: var(--gold); stroke-dasharray: none; stroke-width: 6; }
    .won .gb { fill: var(--gold); }
    .blink { transform-box: fill-box; transform-origin: center; animation: blink 4.6s infinite; }
    @keyframes blink { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(.1); } }
    .eager { animation: eager 1.5s ease-in-out infinite; transform-origin: 0 0; }
    @keyframes eager { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(6deg); } }
    .bob { animation: bob 2.4s ease-in-out infinite; transform-origin: 0 0; }
    @keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(2.5px); } }
    .flap { animation: flap 3.6s ease-in-out infinite; transform-origin: 0 0; }
    .flap.far { animation-delay: .08s; }
    @keyframes flap { 0%, 62%, 100% { transform: rotate(0deg); } 70%, 86% { transform: rotate(-24deg); } 78%, 94% { transform: rotate(8deg); } }
    .tw { transform-box: fill-box; transform-origin: center; animation: tw 2.2s ease-in-out infinite; }
    @keyframes tw { 0%, 100% { transform: scale(.55); opacity: .55; } 50% { transform: scale(1); opacity: 1; } }
    .note { animation: note 2.8s ease-out infinite; }
    @keyframes note { 0% { transform: translate(0, 6px); opacity: 0; } 20% { opacity: 1; } 100% { transform: translate(10px, -26px); opacity: 0; } }
    .shim { animation: shim 3.2s ease-in-out infinite alternate; }
    @keyframes shim { from { transform: translateX(-5px); } to { transform: translateX(5px); } }
    body.rm .blink, body.rm .eager, body.rm .bob, body.rm .flap, body.rm .tw, body.rm .note, body.rm .shim, body.rm #count.pop { animation: none; }
  `,
  html: `
    <svg id="bg" aria-hidden="true"></svg>
    <svg id="jar" aria-hidden="true" preserveAspectRatio="none"></svg>
    <div id="count"></div>
  `,
  start(C) {
    'use strict';
    const { S, t, clamp, sleep } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), bg = $('bg'), svg = $('jar'), countEl = $('count');
    const f = v => Math.round(v * 10) / 10;
    const lerp = (a, b, k) => a + (b - a) * k;
    const rad = d => d * Math.PI / 180;
    const NS = 'http://www.w3.org/2000/svg';
    const mk = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };

    // ---- The jar, in jar units. Its mouth is at y = 0, its base at y = 306. ----
    const X0 = -200, Y0 = -126, VBW = 334, Y1 = 306, VBH = Y1 - Y0, BASE = 306;
    const OUTER = 'M-92,6 L-92,270 C-92,296 -62,306 0,306 C62,306 92,296 92,270 L92,6 Z';
    const INNER = 'M-86,8 L-86,268 C-86,290 -58,299 0,299 C58,299 86,290 86,268 L86,8 Z';
    const floorAt = x => 268 + 31 * Math.sqrt(Math.max(0, 1 - (x / 86) ** 2));

    // ---- The crow on the rim: its hip is the pivot, its neck turns the head. Drawn at 1.5 × jar units. ----
    const K = 1.5, HX = -80, HY = -17, NK = [14, -36], TIP = [62, -44];
    const P0 = { B: -8, Hd: 25 }, P1 = { B: 60, Hd: 40 };
    const poseAt = k => ({ B: lerp(P0.B, P1.B, k), Hd: lerp(P0.Hd, P1.Hd, k) });
    function crowPt(lx, ly, p) {
      const ha = rad(p.Hd), ba = rad(p.B);
      const x = lx - NK[0], y = ly - NK[1];
      const x1 = x * Math.cos(ha) - y * Math.sin(ha) + NK[0], y1 = x * Math.sin(ha) + y * Math.cos(ha) + NK[1];
      return [HX + K * (x1 * Math.cos(ba) - y1 * Math.sin(ba)), HY + K * (x1 * Math.sin(ba) + y1 * Math.cos(ba))];
    }
    // The line is where the crow's beak reaches when it leans all the way in.
    const LINE = Math.round(crowPt(TIP[0], TIP[1], P1)[1] + 2);
    const W0 = 169;
    const waterY = c => W0 - (W0 - LINE) * Math.min(c, S.goal) / S.goal;
    const tOf = c => c >= S.goal ? 1 : .85 * Math.pow(c / Math.max(1, S.goal - 1), .9);
    const BX = -6, BY = LINE, KB = 1.6;

    // ---- River stones ----
    const PAL = ['#8e959d', '#b4a189', '#6f8799', '#a96e53', '#5e646c', '#d3c6ac', '#7f9078', '#9c8b9f', '#c58b5b', '#76716b'];
    function planStones(goal, seed) {
      const r = C.rng(seed);
      let k = 3;
      while (k < 8) { const w = Math.min(54, 166 / k), R = Math.ceil(goal / k); if (R * w * .56 + w * .3 <= 150) break; k++; }
      const sw = Math.min(54, 166 / k), R = Math.ceil(goal / k), rowH = sw * .56, span = 166 - sw;
      const out = [];
      let last = -1;
      for (let row = 0; row < R; row++) {
        const n = row < R - 1 ? k : goal - k * (R - 1);
        const cols = [...Array(k).keys()];
        for (let i = cols.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cols[i], cols[j]] = [cols[j], cols[i]]; }
        cols.slice(0, n).forEach(c => {
          const heart = out.length === goal - 1;
          const w = heart ? sw * .92 : sw * (.86 + r() * .22), hh = heart ? w * .8 : w * (.64 + r() * .16), rot = heart ? (r() - .5) * 16 : (r() - .5) * 24;
          const ca = Math.abs(Math.cos(rad(rot))), sa = Math.abs(Math.sin(rad(rot)));
          const ex = w / 2 * ca + hh / 2 * sa, ey = hh / 2 * ca + w / 2 * sa;
          let x = (k === 1 ? 0 : -span / 2 + c * span / (k - 1)) + (r() - .5) * sw * .22 + (row % 2 ? (r() < .5 ? -1 : 1) * sw * .07 : 0);
          x = clamp(x, -84 + ex, 84 - ex);
          const xo = x + Math.sign(x) * ex * .8, f0 = floorAt(clamp(xo, -86, 86));
          const yb = 298 - row * rowH - (298 - f0) * Math.max(0, 1 - row * .5);
          let ci; do { ci = Math.floor(r() * PAL.length); } while (ci === last); last = ci;
          out.push({ x, y: yb - ey, w, h: hh, rot, ex, ey, col: PAL[ci], band: r() < .34, spk: r() < .3, seed: Math.floor(r() * 1e6) + 1, heart });
        });
      }
      return { slots: out, sw, k, R };
    }
    function blob(r, w, hh) {
      const n = 9, ph = r() * Math.PI * 2, P = [];
      for (let i = 0; i < n; i++) { const a = ph + i / n * Math.PI * 2, j = 1 + (r() - .5) * .16; P.push([Math.cos(a) * w / 2 * j, Math.sin(a) * hh / 2 * j]); }
      const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      const s0 = m(P[n - 1], P[0]);
      let d = `M${f(s0[0])},${f(s0[1])}`;
      for (let i = 0; i < n; i++) { const e = m(P[i], P[(i + 1) % n]); d += ` Q${f(P[i][0])},${f(P[i][1])} ${f(e[0])},${f(e[1])}`; }
      return d + 'Z';
    }
    const heartD = s => `M0,${f(.8 * s)} C${f(-.32 * s)},${f(.62 * s)} ${f(-1 * s)},${f(.2 * s)} ${f(-.98 * s)},${f(-.3 * s)} C${f(-.96 * s)},${f(-.8 * s)} ${f(-.42 * s)},${f(-1 * s)} 0,${f(-.56 * s)} C${f(.42 * s)},${f(-1 * s)} ${f(.96 * s)},${f(-.8 * s)} ${f(.98 * s)},${f(-.3 * s)} C${f(1 * s)},${f(.2 * s)} ${f(.32 * s)},${f(.62 * s)} 0,${f(.8 * s)}Z`;
    const star4 = (x, y, r) => `M${f(x)},${f(y - r)} Q${f(x + r * .16)},${f(y - r * .16)} ${f(x + r)},${f(y)} Q${f(x + r * .16)},${f(y + r * .16)} ${f(x)},${f(y + r)} Q${f(x - r * .16)},${f(y + r * .16)} ${f(x - r)},${f(y)} Q${f(x - r * .16)},${f(y - r * .16)} ${f(x)},${f(y - r)}Z`;
    function stoneArt(sl) {
      const r = C.rng(sl.seed), w = sl.w, hh = sl.h;
      if (sl.heart) {
        const s = w / 2, d = heartD(s);
        return `<path d="${d}" fill="#f19bb0"/><path d="${d}" fill="url(#stShade)"/>` +
          `<ellipse cx="${f(-s * .45)}" cy="${f(-s * .5)}" rx="${f(s * .24)}" ry="${f(s * .14)}" fill="#fff" opacity=".6" transform="rotate(-30 ${f(-s * .45)} ${f(-s * .5)})"/>` +
          `<path d="${d}" fill="none" stroke="#b5566d" stroke-width="1.6"/>`;
      }
      const d = blob(r, w, hh);
      let o = `<path d="${d}" fill="${sl.col}"/><path d="${d}" fill="url(#stShade)"/>`;
      if (sl.band) { const y0 = (r() - .5) * hh * .3; o += `<path d="M${f(-w * .34)},${f(y0 + hh * .06)} Q0,${f(y0 - hh * .16)} ${f(w * .34)},${f(y0 + hh * .02)}" stroke="#f5f0e6" stroke-opacity=".8" stroke-width="${f(Math.max(1.4, hh * .09))}" fill="none" stroke-linecap="round"/>`; }
      if (sl.spk) for (let i = 0; i < 6; i++) { const a = r() * Math.PI * 2, q = Math.sqrt(r()) * .55; o += `<circle cx="${f(Math.cos(a) * w / 2 * q)}" cy="${f(Math.sin(a) * hh / 2 * q)}" r="${f(Math.max(.7, w * .025))}" fill="${i % 2 ? '#fff' : '#2a2a2a'}" opacity=".35"/>`; }
      o += `<ellipse cx="${f(-w * .17)}" cy="${f(-hh * .2)}" rx="${f(w * .19)}" ry="${f(hh * .11)}" fill="#fff" opacity=".4" transform="rotate(-10 ${f(-w * .17)} ${f(-hh * .2)})"/>`;
      o += `<path d="${d}" fill="none" stroke="rgba(25, 25, 35, .38)" stroke-width="1.3"/>`;
      return o;
    }

    // ---- The crow ----
    const DK = 'fill="var(--crow-dark)" stroke="var(--crow-edge)" stroke-width="1.6" stroke-linejoin="round"';
    const FEATHER = 'stroke="rgba(255, 255, 255, .16)" stroke-width="1.6" stroke-linecap="round" fill="none"';
    function crowArt() {
      // Local units: the hip at (0, 0), facing right. A hooded crow: grey body, black hood, wings, and tail.
      return `<g id="cBody">
        <path d="M-24,-10 L-64,-6 C-72,-5 -75,0 -71,3 L-67,6 C-65,9 -61,9 -57,8 L-22,0 Z" ${DK}/>
        <path d="M-60,-1 L-30,-4 M-58,4 L-28,-1" ${FEATHER}/>
        <ellipse cx="-4" cy="-17" rx="30" ry="19" transform="rotate(-12 -4 -17)" fill="var(--crow-body)"/>
        <ellipse cx="2" cy="-9" rx="19" ry="8" fill="#fff" opacity=".14"/>
        <path d="M-33,-24 C-21,-37 6,-36 16,-26 C8,-16 -10,-8 -43,-6 C-47,-10 -41,-18 -33,-24Z" ${DK}/>
        <path d="M-36,-12 L-8,-16 M-30,-8 L-4,-12" ${FEATHER}/>
        <path d="M0,-26 C2,-40 14,-50 26,-46 C34,-40 32,-24 22,-14 C16,-16 8,-20 0,-26Z" ${DK}/>
        <g id="cHead" transform="rotate(${P0.Hd} 14 -36)"><g transform="translate(14 -36)"><g id="cBob"><g transform="translate(-14 36)">
          <circle cx="22" cy="-46" r="16" ${DK}/>
          <g class="blink"><circle cx="27" cy="-49" r="6.6" fill="#fff"/><circle cx="28.6" cy="-48.6" r="3.9" fill="#111"/><circle cx="30" cy="-50.5" r="1.4" fill="#fff"/></g>
          <path d="M34,-53 Q48,-52 62,-44 Q48,-44 35,-44Z" fill="var(--beak)"/>
          <path d="M36,-51 Q46,-50.5 54,-47" stroke="rgba(255, 255, 255, .25)" stroke-width="1.4" fill="none" stroke-linecap="round"/>
          <g id="cJaw"><path d="M35,-45 Q48,-44 58,-43 Q46,-39 35,-40Z" fill="var(--beak-2)"/></g>
          <g id="beakStone"></g>
        </g></g></g></g>
      </g>`;
    }
    function legsArt() {
      const leg = (dx) => {
        const x0 = HX + dx * K, y0 = HY - 1, x1 = HX + (dx - 1.5) * K, y1 = 4;
        return `<path d="M${f(x0)},${f(y0)} L${f(x1)},${f(y1)} M${f(x1)},${f(y1)} l${f(-5)},${f(3.2)} M${f(x1)},${f(y1)} l${f(5.5)},${f(3)} M${f(x1)},${f(y1)} l${f(.5)},${f(5)}"/>`;
      };
      return `<g stroke="var(--leg)" stroke-width="3.2" stroke-linecap="round" fill="none">${leg(-5)}${leg(5)}</g>`;
    }
    function bathArt() {
      // Local units: the waterline at y = 0. Wings up, beak open, eyes shut tight with joy.
      const wing = (cls, px, py, d) => `<g transform="translate(${px} ${py})"><g class="flap ${cls}"><g transform="translate(${-px} ${-py})"><path d="${d}" ${DK}/></g></g></g>`;
      return `<g id="bathIn"><g class="bob">
        ${wing('far', -8, -6, 'M-8,-6 C-22,-20 -40,-36 -54,-56 C-46,-53 -40,-51 -35,-49 C-40,-57 -40,-63 -38,-70 C-28,-55 -16,-36 0,-10 Z')}
        <path d="M-22,-1 L-50,-16 L-45,-6 L-54,-2 L-20,6Z" ${DK}/>
        <ellipse cx="0" cy="4" rx="27" ry="15" fill="var(--crow-body)"/>
        <ellipse cx="4" cy="-3" rx="15" ry="5.5" fill="#fff" opacity=".14"/>
        ${wing('near', -2, -8, 'M-2,-8 C-14,-24 -26,-46 -32,-68 C-26,-64 -22,-62 -18,-60 C-20,-68 -18,-75 -13,-82 C-7,-64 -1,-42 8,-14 Z')}
        <path d="M-14,-40 L-24,-62 M-6,-30 L-16,-50" ${FEATHER}/>
        <path d="M4,-2 C6,-20 14,-38 26,-44 C36,-40 38,-26 32,-10 C26,0 12,2 4,-2Z" ${DK}/>
        <circle cx="24" cy="-44" r="15" ${DK}/>
        <path d="M20.5,-47 q4.8,-6 9.6,0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>
        <ellipse cx="24" cy="-36" rx="4.6" ry="2.7" fill="#ff8fa3" opacity=".7"/>
        <path d="M36,-50 Q49,-51 58,-45 Q47,-43 37,-41Z" fill="var(--beak)"/>
        <path d="M37,-39 Q47,-36 54,-31 Q45,-32 36,-34Z" fill="var(--beak-2)"/>
        <path d="M38,-40 L36,-35" stroke="#7a2234" stroke-width="2"/>
      </g></g>`;
    }
    const NOTE = 'M-5.4,.6 a5.4,4 -20 1 0 10.8,-1.2 a5.4,4 -20 1 0 -10.8,1.2 Z M3.2,-1.4 L3.2,-21 L6,-21 L6,-1.4 Z M6,-21 Q12.8,-18 13.8,-10.4 Q10.6,-14.6 6,-15.6 Z';

    // ---- State ----
    let PL = null, stoneEls = [], G = {};
    let waterNow = W0, poseNow = { ...P0 }, tok = 0;
    const E = {};
    const running = new Set();
    function track(a) { running.add(a); const done = () => running.delete(a); (a.finished || a).then(done, done); return a; }
    const A = (el, kf, opt) => track(el.animate(kf, opt));
    const tw = (dur, fn, e) => track(C.tween(dur, fn, e));
    const alive = my => my === tok;
    function settle() {
      tok++;
      running.forEach(a => { try { a.cancel(); } catch (e) { /* gone */ } });
      running.clear();
      if (E.fx) { E.fx.innerHTML = ''; E.bub.innerHTML = ''; }
      // The bath's wings go back to their idle flap, even if a step cut the splash short.
      svg.querySelectorAll('#bath .flap').forEach(w => { w.style.animation = ''; });
    }

    function build() {
      PL = planStones(S.goal, C.seed());
      const rise = (W0 - LINE) / S.goal;
      let ticks = '';
      if (rise * (G.k || 1) >= 4.5) for (let c = 1; c < S.goal; c++) { const y = f(waterY(c)); ticks += `<path d="M73,${y} H84"/>`; }
      let caus = '';
      for (let i = 0; i < 5; i++) { const y = 70 + i * 48; caus += `<path d="M-90,${y} q15,-6 30,0 t30,0 t30,0 t30,0 t30,0 t30,0" />`; }
      const sparks = [[-66, LINE - 13, 8], [-20, LINE - 17, 6], [34, LINE - 12, 7], [76, LINE - 19, 9], [118, LINE - 22, 7]].map(([x, y, r], i) => `<path class="tw" style="animation-delay:${(i * .37).toFixed(2)}s" d="${star4(x, y, r)}" fill="var(--gold)"/>`).join('');
      svg.setAttribute('viewBox', `${X0} ${Y0} ${VBW} ${VBH}`);
      svg.innerHTML = `<defs>
          <clipPath id="inClip"><path d="${INNER}"/></clipPath>
          <clipPath id="wClip"><rect id="wcRect" x="-100" y="${W0}" width="200" height="330"/></clipPath>
          <linearGradient id="waterG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--water-1)"/><stop offset="1" style="stop-color:var(--water-2)"/></linearGradient>
          <linearGradient id="stShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>
        </defs>
        <path d="${OUTER}" fill="var(--glass-back)"/>
        <path d="M-98,6 A98,11 0 0 1 98,6" fill="none" stroke="var(--glass-edge)" stroke-width="2.5" opacity=".75"/>
        <g clip-path="url(#inClip)">
          <g clip-path="url(#wClip)"><rect x="-100" y="0" width="200" height="330" fill="url(#waterG)"/>
            <g class="shim" fill="none" stroke="var(--caustic)" stroke-width="2.4" stroke-linecap="round">${caus}</g></g>
          <path id="surfBack" fill="var(--water-surf)" opacity=".75"/>
          <g id="stones"></g>
        </g>
        <g id="faller"></g>
        <g id="crowB" transform="translate(${HX} ${HY}) scale(${K})"><g id="crowHop">${crowArt()}</g></g>
        <g id="bath" style="display:none" transform="translate(${BX} ${BY}) scale(${KB})"><g id="bathHop">${bathArt()}</g></g>
        <g clip-path="url(#inClip)">
          <g clip-path="url(#wClip)"><rect x="-100" y="0" width="200" height="330" fill="var(--water-tint)"/><g id="bub"></g></g>
          <path id="surfFront" fill="var(--water-surf)" opacity=".55"/>
          <path id="surfEdge" fill="none" stroke="#fff" stroke-width="1.8" opacity=".7"/>
        </g>
        <ellipse id="ring" cx="${BX + 4}" cy="${BY + 2}" rx="50" ry="6.5" fill="none" stroke="#fff" stroke-width="2.6" opacity=".75" style="display:none"/>
        <path d="${OUTER}" fill="none" stroke="var(--glass-edge)" stroke-width="3"/>
        <rect x="-81" y="36" width="9" height="212" rx="4.5" fill="var(--glass-hi)" opacity=".55"/>
        <rect x="-67" y="50" width="3.5" height="120" rx="1.75" fill="var(--glass-hi)" opacity=".5"/>
        <rect x="66" y="64" width="5" height="150" rx="2.5" fill="var(--glass-hi)" opacity=".35"/>
        <path d="M-68,299 Q0,314 68,299" stroke="var(--glass-hi)" stroke-width="3" fill="none" opacity=".5"/>
        <path d="M-98,6 A98,11 0 0 0 98,6 L98,15 A98,11 0 0 1 -98,15 Z" fill="var(--glass-lip)" stroke="var(--glass-edge)" stroke-width="2.5"/>
        <path d="M-70,19 A98,11 0 0 0 -10,25" stroke="var(--glass-hi)" stroke-width="2.4" fill="none" opacity=".7" stroke-linecap="round"/>
        <g id="ticks" fill="none" stroke-linecap="round"><g stroke="var(--tick-edge)" stroke-width="4.6">${ticks}</g><g stroke="var(--tick)" stroke-width="2.6">${ticks}</g></g>
        <g id="goalG">
          <path d="M-84,${LINE} H84" stroke="var(--tick-edge)" stroke-width="8" stroke-linecap="round" opacity=".35"/>
          <path class="gl" d="M-84,${LINE} H84"/>
          <g transform="translate(108 ${LINE})"><circle class="gb" r="13" stroke="#fff" stroke-width="2.5"/><path d="M0,-7.5 C3,-3.4 5.6,-.4 5.6,2.4 A5.6,5.6 0 0 1 -5.6,2.4 C-5.6,-.4 -3,-3.4 0,-7.5Z" fill="#fff"/></g>
          <g id="sparks" style="display:none">${sparks}</g>
        </g>
        <g id="legs">${legsArt()}</g>
        <g id="notes" style="display:none" fill="var(--crow-dark)" stroke="var(--crow-edge)" stroke-width="1">
          <g transform="translate(92 ${BY - 100}) scale(1.5)"><g class="note"><path d="${NOTE}"/></g></g>
          <g transform="translate(104 ${BY - 136}) scale(1.25)"><g class="note" style="animation-delay:1.4s"><path d="${NOTE}"/></g></g>
        </g>
        <g id="drops" style="display:none" fill="var(--drop)" stroke="#fff" stroke-width="1.2">${[[-74, 18, 5], [-88, -14, 4], [-58, -46, 4.5], [74, 22, 4.5], [104, -2, 4], [-112, 34, 3.5]].map(([x, y, r]) => `<path d="M${x},${y - r * 1.8} C${x + r * .6},${y - r * .8} ${x + r},${y - r * .2} ${x + r},${y + r * .3} A${r},${r} 0 0 1 ${x - r},${y + r * .3} C${x - r},${y - r * .2} ${x - r * .6},${y - r * .8} ${x},${y - r * 1.8}Z"/>`).join('')}</g>
        <g id="fx"></g>`;
      ['stones', 'faller', 'crowB', 'crowHop', 'cBody', 'cHead', 'cBob', 'cJaw', 'beakStone', 'bath', 'bathHop', 'bub', 'surfBack', 'surfFront', 'surfEdge', 'wcRect', 'ring', 'goalG', 'sparks', 'legs', 'notes', 'drops', 'fx', 'ticks'].forEach(id => E[id] = svg.querySelector('#' + id));
      stoneEls = PL.slots.map((sl, i) => {
        const g = mk('g', { class: 'st', 'data-i': i });
        g.innerHTML = stoneArt(sl);
        g.style.display = 'none';
        E.stones.appendChild(g);
        return g;
      });
    }

    // ---- Drawing at a count ----
    function placeEl(el, x, y, r) { el.setAttribute('transform', `translate(${f(x)} ${f(y)}) rotate(${f(r)})`); }
    function toSlot(i) {
      const el = stoneEls[i], sl = PL.slots[i];
      placeEl(el, sl.x, sl.y, sl.rot);
      if (el.parentNode !== E.stones) {
        let next = null;
        for (let j = i + 1; j < stoneEls.length; j++) if (stoneEls[j].parentNode === E.stones) { next = stoneEls[j]; break; }
        E.stones.insertBefore(el, next);
      }
      el.style.display = '';
    }
    function setWater(y) {
      waterNow = y;
      E.wcRect.setAttribute('y', f(y));
      const yy = f(y);
      E.surfBack.setAttribute('d', `M-86,${yy} A86,7.5 0 0 1 86,${yy} Z`);
      E.surfFront.setAttribute('d', `M-86,${yy} A86,7.5 0 0 0 86,${yy} Z`);
      E.surfEdge.setAttribute('d', `M-86,${yy} A86,7.5 0 0 0 86,${yy}`);
    }
    function setPose(p) {
      poseNow = { B: p.B, Hd: p.Hd };
      E.cBody.setAttribute('transform', `rotate(${f(p.B)})`);
      E.cHead.setAttribute('transform', `rotate(${f(p.Hd)} 14 -36)`);
    }
    const mixPose = (a, b, k) => ({ B: lerp(a.B, b.B, k), Hd: lerp(a.Hd, b.Hd, k) });
    const beakAt = (i, p) => crowPt(56, -44 + PL.slots[i].h / K * .42, p || poseNow);
    function setBeak(i) {
      E.beakStone.dataset.i = i;
      if (i < 0 || i >= PL.slots.length) { E.beakStone.innerHTML = ''; return; }
      const sl = PL.slots[i];
      E.beakStone.innerHTML = `<g transform="translate(56 ${f(-44 + sl.h / K * .42)}) scale(${f(1 / K * 1000) / 1000})"><g class="bs">${stoneArt(sl)}</g></g>`;
    }
    const setJaw = d => E.cJaw.setAttribute('transform', `rotate(${f(d)} 35 -45)`);
    function setGoalLook(on) {
      E.goalG.classList.toggle('won', on);
      E.sparks.style.display = on ? '' : 'none';
      E.bath.style.display = on ? '' : 'none';
      E.ring.style.display = on ? '' : 'none';
      E.notes.style.display = on ? '' : 'none';
      E.drops.style.display = on ? '' : 'none';
      E.crowB.style.display = on ? 'none' : '';
      E.legs.style.display = on ? 'none' : '';
      showRainbow(on);
    }
    function drawAt(c) {
      stoneEls.forEach((el, i) => { if (i < c) toSlot(i); else { el.style.display = 'none'; if (el.parentNode !== E.stones) E.stones.appendChild(el); } });
      setWater(waterY(c));
      setPose(poseAt(tOf(c)));
      setBeak(c < S.goal ? c : -1);
      setJaw(0);
      setGoalLook(c >= S.goal);
      E.cBob.classList.toggle('eager', c === S.goal - 1 && c > 0);
      syncCount(c);
      // A resize or a new theme can cut the goal short. Again still shows.
      if (c >= S.goal && S.count >= S.goal) C.showAgain(0);
    }

    // ---- Layout: the scene sits on the grass. Wide windows put the count beside the jar, others under it. ----
    function layout(w, hh) {
      const cs = getComputedStyle(win);
      const btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      const pad = Math.round(clamp(Math.min(w, hh) * .035, 4, 30));
      const side = w >= hh * 1.12;
      G = { w, h: hh, btn, gap, pad, lay: side ? 'side' : 'below' };
      let k, sx, sy, gy;
      if (side) {
        gy = hh - Math.round(clamp(hh * .1, 8, 96));
        k = Math.min((gy - pad) / (BASE - Y0), (w - pad * 2 - Math.max(70, w * .3)) / VBW);
        const jl = (-98 - X0) * k;
        sx = pad;
        if (gy > hh - gap - btn - 4) sx = Math.max(sx, gap + btn + 6 - jl);
        sy = gy - (BASE - Y0) * k;
        win.style.setProperty('--btn-bottom', gap + 'px');
      } else {
        const rowH = Math.round(clamp(hh * .12, 28, 110));
        gy = hh - rowH;
        k = Math.min((gy - pad) / (BASE - Y0), (w - pad * 2) / VBW);
        sx = (w - VBW * k) / 2;
        sy = gy - (BASE - Y0) * k;
        win.style.setProperty('--btn-bottom', Math.max(gap, (rowH - btn) / 2) + 'px');
      }
      Object.assign(G, { k, sx, sy, gy, sw: VBW * k, sh: VBH * k, jcx: sx + (0 - X0) * k });
      Object.assign(svg.style, { left: f(sx) + 'px', top: f(sy) + 'px', width: f(G.sw) + 'px', height: f(G.sh) + 'px' });
      // Where the words go: at rest, and at the goal when the Again button shows.
      const aw = Math.max(btn, C.againWidth());
      if (side) {
        const l = Math.round(sx + G.sw + gap), r = w - pad, top = pad, bot = hh - Math.max(gap, parseFloat(cs.getPropertyValue('--cr-r')) || 0) - btn - 6;   // (above Again, which a full board lifts)
        const mid = sy + (150 - Y0) * k;
        const mk2 = frac => { const ch = Math.max(16, Math.min(G.sh * frac, bot - top)); const tp = clamp(mid - ch / 2, top, bot - ch); return { l, t: Math.round(tp), w: Math.max(30, r - l), h: Math.round(ch), max: ch * .8 }; };
        G.cb = mk2(.34); G.cbGoal = mk2(.62);
      } else {
        const rowT = gy, rowH = hh - gy;
        const ch = Math.round(rowH * .82), tp = Math.round(rowT + (rowH - ch) / 2);
        const l = gap + btn + 8;
        G.cb = { l, t: tp, w: Math.max(30, w - l * 2), h: ch, max: ch * .86 };
        const r2 = w - (aw + gap + 8);
        G.cbGoal = { l, t: tp, w: Math.max(30, r2 - l), h: ch, max: ch * .86 };
      }
      // The rainbow: an arch over the jar that stays clear of the words.
      {
        const bw = Math.max(2.2, 4.6 * k), band = bw * 6;
        let ryIn = (BASE + 64) * k;
        const room = side ? (G.cb.l - gap) - G.jcx - band : Math.min(G.jcx + 30 * k, w - G.jcx) - band - 2;
        const rxIn = clamp(ryIn * .6, 100 * k, Math.max(100 * k, room));
        ryIn = Math.min(ryIn, gy - band - 2);
        G.rb = { cx: G.jcx, gy, rxIn, ryIn, bw };
      }
      settle();
      build();
      drawBg();
      drawAt(S.count);
    }
    function syncCount(n = S.count, cheer = n >= S.goal) {
      if (!G.cb) return;
      countEl.classList.toggle('grass', G.lay === 'below');
      countEl.classList.toggle('cheer', cheer);
      const b = cheer ? G.cbGoal : G.cb;
      Object.assign(countEl.style, { left: b.l + 'px', top: b.t + 'px', width: b.w + 'px', height: b.h + 'px' });
      countEl.textContent = cheer ? C.reward() : t('of', { n, goal: S.goal });
      const small = C.fit(countEl, Math.min(b.max, 260), 9) < 11 && cheer;
      C.banner(small);
      if (small) countEl.textContent = '';   // (too long for its place: the shell's banner has it)
    }

    // ---- The riverbank ----
    function drawBg() {
      const W = G.w, H = G.h, k = G.k, gy = G.gy, dark = C.dark();
      const grassTop = gy - Math.max(3, 12 * k), riverH = Math.max(3, Math.min(H * .05, 26 * k + 3)), horizon = grassTop - riverH;
      const hillH = clamp(H * .15, 8, 150), r = C.rng(5);
      let o = `<defs><radialGradient id="sunG"><stop offset="0" style="stop-color:var(--sun-glow)"/><stop offset="1" style="stop-color:var(--sun-glow)" stop-opacity="0"/></radialGradient></defs>`;
      const sr = clamp(Math.min(W, H) * .055, 7, 50), sx = W - sr * 2.4, sy = sr * 2.1;
      o += `<circle cx="${f(sx)}" cy="${f(sy)}" r="${f(sr * 2.6)}" fill="url(#sunG)"/>`;
      if (dark) {
        o += `<path d="M${f(sx)},${f(sy - sr)} A${f(sr)},${f(sr)} 0 1 0 ${f(sx)},${f(sy + sr)} A${f(sr * .62)},${f(sr)} 0 1 1 ${f(sx)},${f(sy - sr)}Z" fill="var(--sun)"/>`;
        for (let i = 0; i < 14; i++) {
          const x = r() * W, y = r() * horizon * .6, rr = 1 + r() * 2;
          const cb = G.cb; if (x > cb.l - 6 && x < cb.l + cb.w + 6 && y > cb.t - 6 && y < cb.t + cb.h + 6) continue;
          o += `<path class="tw" style="animation-delay:${(r() * 2).toFixed(2)}s" d="${star4(x, y, rr * 1.6)}" fill="#fff" opacity=".8"/>`;
        }
      } else {
        o += `<circle cx="${f(sx)}" cy="${f(sy)}" r="${f(sr)}" fill="var(--sun)"/>`;
      }
      const cloud = (cx, cy, s) => `<g fill="var(--cloud)"><circle cx="${f(cx - s * .9)}" cy="${f(cy)}" r="${f(s * .55)}"/><circle cx="${f(cx)}" cy="${f(cy - s * .3)}" r="${f(s * .8)}"/><circle cx="${f(cx + s)}" cy="${f(cy)}" r="${f(s * .6)}"/><rect x="${f(cx - s * .9)}" y="${f(cy)}" width="${f(s * 1.9)}" height="${f(s * .55)}" rx="${f(s * .27)}"/></g>`;
      const cs = clamp(Math.min(W, H) * .05, 6, 46);
      o += cloud(W * .14, H * .13, cs) + cloud(W * .58, H * .08 + cs, cs * .8);
      // Hills, the river, and the rainbow behind the grass.
      o += `<ellipse cx="${f(W * .2)}" cy="${f(horizon)}" rx="${f(W * .42)}" ry="${f(hillH)}" fill="var(--hill-1)"/><ellipse cx="${f(W * .82)}" cy="${f(horizon)}" rx="${f(W * .45)}" ry="${f(hillH * .82)}" fill="var(--hill-1)"/>`;
      o += `<ellipse cx="${f(W * .55)}" cy="${f(horizon + 2)}" rx="${f(W * .5)}" ry="${f(hillH * .5)}" fill="var(--hill-2)"/>`;
      o += `<rect x="0" y="${f(horizon)}" width="${f(W)}" height="${f(riverH + 4)}" fill="var(--river)"/>`;
      for (let i = 0; i < Math.min(40, W / 30); i++) { const x = r() * W, y = horizon + riverH * (.25 + r() * .55), l = 6 + r() * 16 * Math.max(.5, k); o += `<path d="M${f(x)},${f(y)} h${f(l)}" stroke="var(--ripple)" stroke-width="${f(Math.max(1, 1.6 * k))}" stroke-linecap="round"/>`; }
      o += rainbowSvg();
      o += `<path d="M0,${f(grassTop + 2)} C${f(W * .25)},${f(grassTop - 3)} ${f(W * .5)},${f(grassTop + 4)} ${f(W * .75)},${f(grassTop)} S${f(W)},${f(grassTop + 2)} ${f(W)},${f(grassTop)} L${f(W)},${f(H)} L0,${f(H)}Z" fill="var(--grass)"/>`;
      o += `<path d="M0,${f(grassTop + 2)} C${f(W * .25)},${f(grassTop - 3)} ${f(W * .5)},${f(grassTop + 4)} ${f(W * .75)},${f(grassTop)} S${f(W)},${f(grassTop + 2)} ${f(W)},${f(grassTop)}" fill="none" stroke="var(--grass-top)" stroke-width="${f(Math.max(2, 4 * k))}"/>`;
      // Tufts of grass, reeds on the left, the jar's shadow, and a few stones by the water.
      const bs = Math.max(12, 22 * k), bl = Math.max(4, 9 * k);
      let tufts = '';
      for (let x = bs * .4; x < W; x += bs * (.8 + r() * .5)) { const y = grassTop + 2 + r() * 3; tufts += `M${f(x)},${f(y)} l${f(-bl * .35)},${f(-bl)} M${f(x)},${f(y)} l${f(bl * .1)},${f(-bl * 1.2)} M${f(x)},${f(y)} l${f(bl * .5)},${f(-bl * .8)} `; }
      o += `<path d="${tufts}" stroke="var(--blade)" stroke-width="${f(Math.max(1.2, 2 * k))}" stroke-linecap="round" fill="none"/>`;
      if (H >= 200) {
        const rh = clamp(130 * k, 24, 220);
        [[.3, 1], [.9, .82], [1.5, .94]].forEach(([dx, s], i) => {
          const x = Math.max(3, G.pad * .4) + dx * rh * .12, top = grassTop - rh * s, bend = (i - 1) * rh * .06;
          o += `<path d="M${f(x)},${f(grassTop + 4)} Q${f(x + bend)},${f(grassTop - rh * s * .5)} ${f(x + bend * 1.6)},${f(top)}" stroke="var(--reed)" stroke-width="${f(Math.max(1.5, rh * .022))}" fill="none" stroke-linecap="round"/>`;
          o += `<rect x="${f(x + bend * 1.5 - rh * .035)}" y="${f(top + rh * .05)}" width="${f(rh * .07)}" height="${f(rh * .22)}" rx="${f(rh * .035)}" fill="var(--cattail)"/>`;
          o += `<path d="M${f(x + bend * .8)},${f(grassTop - rh * s * .35)} q${f(rh * .16)},${f(-rh * .1)} ${f(rh * .22)},${f(-rh * .32)}" stroke="var(--reed)" stroke-width="${f(Math.max(1.2, rh * .016))}" fill="none" stroke-linecap="round"/>`;
        });
      }
      o += `<ellipse cx="${f(G.jcx)}" cy="${f(gy)}" rx="${f(108 * k)}" ry="${f(Math.max(2, 10 * k))}" fill="var(--shadow)"/>`;
      const peb = (x, y, w, c) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(w)}" ry="${f(w * .6)}" fill="${c}"/><ellipse cx="${f(x - w * .25)}" cy="${f(y - w * .2)}" rx="${f(w * .3)}" ry="${f(w * .14)}" fill="#fff" opacity=".35"/>`;
      o += peb(G.jcx - 122 * k, gy - 1 * k, 9 * k, '#8e959d') + peb(G.jcx - 108 * k, gy + 2 * k, 6 * k, '#b4a189') + peb(G.jcx + 114 * k, gy + 1 * k, 7 * k, '#6f8799');
      bg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      bg.innerHTML = o;
      E.rainbow = bg.querySelector('#rainbow');
    }
    const RB = ['#ff4b4b', '#ff9a2e', '#ffd935', '#4ccf5a', '#2fa8ff', '#7d62ff'];
    function rainbowSvg() {
      const R = G.rb;
      let o = `<g id="rainbow" style="display:none" fill="none" opacity="${C.dark() ? .78 : .9}">`;
      RB.forEach((c, i) => {
        const rx = R.rxIn + (5.5 - i) * R.bw, ry = R.ryIn + (5.5 - i) * R.bw;
        o += `<path class="rbb" d="M${f(R.cx - rx)},${f(R.gy)} A${f(rx)},${f(ry)} 0 0 1 ${f(R.cx + rx)},${f(R.gy)}" stroke="${c}" stroke-width="${f(R.bw + .6)}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="0"/>`;
      });
      return o + '</g>';
    }
    function showRainbow(on) { if (E.rainbow) { E.rainbow.style.display = on ? '' : 'none'; E.rainbow.style.opacity = ''; } }

    // ---- Sounds ----
    function plop(k = 1) {
      C.snd.tone({ f: 760 * k, f2: 190, dur: .17, vol: .09 });
      C.snd.noise({ type: 'lowpass', freq: 900, dur: .09, vol: .045, at: .015 });
      [.16, .26, .34].forEach((at, i) => C.snd.tone({ f: 900 + i * 180, f2: 1500 + i * 200, dur: .05, vol: .022, at }));
    }
    const clack = () => { C.snd.noise({ freq: 1900, q: 3, dur: .035, vol: .035 }); C.snd.tone({ f: 430, type: 'triangle', dur: .05, vol: .03 }); };
    const lift = () => C.snd.tone({ f: 330, f2: 620, dur: .16, vol: .05, type: 'triangle' });
    const gulp = i => { C.snd.tone({ f: 270 - i * 15, f2: 120, dur: .2, vol: .1 }); C.snd.noise({ type: 'lowpass', freq: 420, dur: .09, vol: .04 }); };
    const splashSnd = () => { C.snd.noise({ freq: 1500, freq2: 500, q: .7, dur: .65, vol: .11 }); C.snd.noise({ type: 'highpass', freq: 4200, dur: .3, vol: .04 }); };
    const caw = (n = 2) => { for (let i = 0; i < n; i++) C.snd.tone({ f: 640, f2: 470, type: 'sawtooth', dur: .17, vol: .04, lp: 1700, at: i * .24 }); };
    const ding = () => C.snd.bell(1318.5, { vol: .06, dur: 1.2 });
    const rainbowSnd = () => [784, 987.8, 1174.7, 1568, 1975.5].forEach((fq, i) => C.snd.bell(fq, { at: i * .11, vol: .05, dur: 1.5 }));

    // ---- Little effects ----
    function rings(x, y, n = 1, big = 1) {
      for (let i = 0; i < n; i++) {
        const e = mk('ellipse', { cx: f(x), cy: f(y), rx: 4, ry: 1.5, fill: 'none', stroke: '#fff', 'stroke-width': 2.2, opacity: .9 });
        E.fx.appendChild(e);
        A(e, [{ rx: '4px', ry: '1.5px', opacity: .9 }, { rx: (34 * big) + 'px', ry: (5 * big) + 'px', opacity: 0 }], { duration: 700 + i * 160, delay: i * 140, easing: 'ease-out', fill: 'both' }).finished.then(() => e.remove(), () => {});
      }
    }
    function droplets(x, y, n, spread, up, rr, dur) {
      const r = C.rng((S.count + 1) * 131 + n), list = [];
      for (let i = 0; i < n; i++) {
        const e = mk('circle', { r: f(rr * (.6 + r() * .6)), fill: 'var(--drop)', stroke: '#fff', 'stroke-width': .8 });
        E.fx.appendChild(e);
        list.push({ e, x: x + (r() - .5) * spread * .3, vx: (r() - .5) * spread, vy: -up * (.55 + r() * .5) });
      }
      const g = .0012;
      return tw(dur, (e, k) => {
        const tt = k * dur;
        list.forEach(d => { d.e.setAttribute('cx', f(d.x + d.vx * tt)); d.e.setAttribute('cy', f(y + d.vy * tt + g * tt * tt / 2)); d.e.setAttribute('opacity', f(1 - Math.pow(k, 3))); });
      }, C.ease.lin).then(() => list.forEach(d => d.e.remove()));
    }
    function bubbles(x, y0, n) {
      const r = C.rng(Math.round(x * 13 + y0)), list = [];
      for (let i = 0; i < n; i++) {
        const e = mk('circle', { cx: f(x), cy: f(y0), r: f(1.6 + r() * 2.4), fill: 'none', stroke: '#fff', 'stroke-width': 1.2, opacity: .85 });
        E.bub.appendChild(e);
        list.push({ e, dx: (r() - .5) * 14, d: r() * .25, sp: .7 + r() * .5 });
      }
      const top = waterNow;
      return tw(1100, (e, k) => list.forEach(b => { const q = clamp((k - b.d) / (1 - b.d), 0, 1); b.e.setAttribute('cy', f(lerp(y0, top - 4, Math.min(1, q * b.sp * 1.3)))); b.e.setAttribute('cx', f(x + b.dx * q + Math.sin(q * 9) * 2)); }), C.ease.lin).then(() => list.forEach(b => b.e.remove()));
    }
    function silt(x, y) {
      for (let i = 0; i < 3; i++) {
        const e = mk('circle', { cx: f(x + (i - 1) * 8), cy: f(y), r: 3, fill: '#d8c8a8', opacity: .55 });
        E.bub.appendChild(e);
        A(e, [{ r: '2px', opacity: .55, transform: 'translate(0px, 0px)' }, { r: '7px', opacity: 0, transform: `translate(${(i - 1) * 6}px, -6px)` }], { duration: 600, easing: 'ease-out', fill: 'both' }).finished.then(() => e.remove(), () => {});
      }
    }
    const poseTo = (p, dur, e = C.ease.inOut) => { const a = { ...poseNow }; return tw(dur, k => setPose(mixPose(a, p, k)), e); };

    // ---- One step: the crow drops a stone. It splashes, sinks, and the water climbs. ----
    async function drop(i, my) {
      const sl = PL.slots[i], el = stoneEls[i];
      const p0 = { ...poseNow };
      poseTo(mixPose(p0, poseAt(Math.min(1, tOf(i) + .07)), 1), 130);
      setJaw(20);
      await sleep(120); if (!alive(my)) return false;
      const [x0, y0] = beakAt(i), r0 = poseNow.B + poseNow.Hd;
      setBeak(-1);
      E.faller.appendChild(el); el.style.display = '';
      placeEl(el, x0, y0, r0);
      const ys = waterNow - 2;
      const dA = clamp(Math.sqrt(2 * Math.max(4, ys - y0) / .0018), 110, 480);
      if (!await tw(dA, k => placeEl(el, x0, lerp(y0, ys, k * k), r0 + k * 30), C.ease.lin)) return false;
      if (!alive(my)) return false;
      plop(1 + (S.goal - i) * .004);
      rings(x0, ys, 2, Math.min(1.4, sl.w / 36));
      droplets(x0, ys, 5, .12, .3, 2.2, 560);
      const wa = waterNow, wb = waterY(i + 1);
      tw(520, k => setWater(lerp(wa, wb, k)), C.ease.out);
      bubbles(x0, ys + 20, 4);
      setJaw(0);
      // The next stone pops into the beak, and the crow leans to where the water is now.
      setTimeout(() => {
        if (!alive(my)) return;
        if (i + 1 < S.goal) { setBeak(i + 1); const bs = E.beakStone.querySelector('.bs'); if (bs) { bs.style.transformBox = 'fill-box'; bs.style.transformOrigin = 'center'; A(bs, [{ transform: 'scale(0)' }, { transform: 'scale(1.2)', offset: .7 }, { transform: 'none' }], { duration: 300, easing: 'ease-out' }); } }
        if (i + 1 < S.goal) poseTo(poseAt(tOf(i + 1)), 460);
      }, 260);
      const sd = 680, r1 = r0 + 30;
      if (!await tw(sd, (e, k) => placeEl(el, lerp(x0, sl.x, e) + Math.sin(k * Math.PI * 2.2) * sl.w * .14 * (1 - k), lerp(ys, sl.y, e), lerp(r1, sl.rot, e)), C.ease.out)) return false;
      if (!alive(my)) return false;
      toSlot(i);
      clack();
      silt(sl.x, sl.y + sl.ey);
      bubbles(sl.x, sl.y - sl.ey, 2);
      return true;
    }
    // Back one step: the last stone floats up into the crow's beak, and the water goes down.
    async function liftStone(i, my) {
      const sl = PL.slots[i], el = stoneEls[i];
      setBeak(-1);
      E.faller.appendChild(el); el.style.display = '';
      const pa = { ...poseNow }, pb = poseAt(tOf(i)), wa = waterNow, wb = waterY(i);
      lift();
      const ok = await tw(620, (e) => {
        setPose(mixPose(pa, pb, e)); setWater(lerp(wa, wb, e));
        const [bx, by] = beakAt(i);
        placeEl(el, lerp(sl.x, bx, e), lerp(sl.y, by, e), lerp(sl.rot, poseNow.B + poseNow.Hd, e));
      }, C.ease.inOut);
      if (ok && alive(my)) drawAt(i);
    }

    // ---- The goal: the water reaches the line. The crow drinks, then takes a bath. Splash, and a rainbow. ----
    async function finale(my) {
      C.busy(5600);
      if (S.rm) { drawAt(S.goal); ding(); rainbowSnd(); C.showAgain(0); return; }
      if (!await drop(S.goal - 1, my)) return;
      E.goalG.classList.add('won');
      E.sparks.style.display = '';
      ding();
      await poseTo(P1, 360); if (!alive(my)) return;
      for (let i = 0; i < 3; i++) {
        await poseTo({ B: P1.B + 3, Hd: P1.Hd + 13 }, 150, C.ease.out); if (!alive(my)) return;
        gulp(i);
        const [tx] = crowPt(TIP[0], TIP[1], poseNow);
        rings(tx, waterNow, 1, .7);
        await poseTo(P1, 190); if (!alive(my)) return;
      }
      // Up, a little crouch, and a hop into the jar.
      await poseTo({ B: -14, Hd: 10 }, 260, C.ease.out); if (!alive(my)) return;
      caw(2);
      const hop = [{ transform: 'translate(0px, 0px)', opacity: 1 }, { transform: 'translate(10px, 3px) scale(1.04, .94)', opacity: 1, offset: .25 }, { transform: 'translate(30px, -46px)', opacity: 0 }];
      const ha = A(E.crowHop, hop, { duration: 380, easing: 'ease-in', fill: 'forwards' });
      const la = A(E.legs, [{ opacity: 1 }, { opacity: 1, offset: .25 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
      await sleep(330); if (!alive(my)) return;
      E.bath.style.display = '';
      await A(E.bathHop, [{ transform: 'translate(-8px, -88px)' }, { transform: 'translate(0px, 0px)' }], { duration: 300, easing: 'cubic-bezier(.5,0,1,.6)' }).finished.catch(() => {});
      if (!alive(my)) return;
      E.crowB.style.display = 'none'; E.legs.style.display = 'none'; ha.cancel(); la.cancel();
      splashSnd();
      E.ring.style.display = '';
      rings(BX, BY + 2, 3, 1.9);
      droplets(BX + 6, BY - 6, 22, .62, .56, 5.2, 1250);
      A(E.bathHop, [{ transform: 'scale(1.12, .84)' }, { transform: 'scale(.95, 1.08)', offset: .5 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
      const wings = E.bath.querySelectorAll('.flap');
      wings.forEach(w => { w.style.animation = 'none'; A(w, [0, -28, 10, -28, 10, -24, 0].map(d => ({ transform: `rotate(${d}deg)` })), { duration: 1100, easing: 'ease-in-out' }); });
      await sleep(260); if (!alive(my)) return;
      // The rainbow sweeps across the spray.
      showRainbow(true);
      E.rainbow.querySelectorAll('.rbb').forEach((p, i) => A(p, [{ strokeDashoffset: '1px' }, { strokeDashoffset: '0px' }], { duration: 1100, delay: i * 70, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'backwards' }));
      rainbowSnd();
      await sleep(900); if (!alive(my)) return;
      wings.forEach(w => { w.style.animation = ''; });
      E.notes.style.display = '';
      caw(1);
      drawAt(S.goal);
      countEl.classList.remove('pop'); void countEl.offsetWidth; countEl.classList.add('pop');
      C.showAgain(350);
    }

    // ---- Again: the stones go back to the river, the water drains, and a thirsty crow flies in. ----
    function againFx(my, old) {
      C.busy(900);
      const wa = LINE;
      setWater(wa);
      tw(720, k => setWater(lerp(wa, W0, k)), C.ease.inOut).then(ok => { if (ok && alive(my)) setWater(W0); });
      // The last round's stones fade away as the water drains.
      if (old) {
        const g = mk('g', { class: 'oldst' });
        g.innerHTML = old;
        E.stones.parentNode.insertBefore(g, E.stones);
        A(g, [{ opacity: 1 }, { opacity: 0 }], { duration: 560, easing: 'ease-in', fill: 'forwards' }).finished.then(() => g.remove(), () => g.remove());
      }
      A(E.crowHop, [{ transform: 'translate(-90px, -70px) rotate(-20deg)', opacity: 0 }, { transform: 'translate(4px, 2px) rotate(3deg)', opacity: 1, offset: .75 }, { transform: 'none', opacity: 1 }], { duration: 720, easing: 'ease-out' });
      // Its feet land on the rim with it.
      A(E.legs, [{ opacity: 0 }, { opacity: 0, offset: .7 }, { opacity: 1 }], { duration: 720, easing: 'ease-out' });
      caw(1);
      C.snd.noise({ freq: 600, freq2: 260, q: .8, dur: .6, vol: .05 });
    }

    return {
      layout,
      render(o) {
        countEl.classList.remove('pop');
        settle();
        const my = tok;
        if (o.reason === 'again') {
          const old = !S.rm && E.stones ? E.stones.innerHTML : '';
          build(); drawAt(0); if (!S.rm) againFx(my, old); return;
        }
        if (o.instant || o.dir === 0) { drawAt(S.count); return; }
        if (o.dir > 0 && o.to === S.goal) { drawAt(o.from); syncCount(o.to, false); finale(my); return; }
        if (o.dir < 0 && o.from === S.goal) { drawAt(o.to); lift(); C.busy(200); return; }
        if (S.rm) { drawAt(o.to); if (o.dir > 0) plop(); else lift(); C.busy(80); return; }
        drawAt(o.from);
        syncCount(o.to, false);
        E.cBob.classList.toggle('eager', o.to === S.goal - 1);
        if (o.dir > 0) { C.busy(1250); drop(o.to - 1, my); }
        else { C.busy(700); liftStone(o.to, my); }
      },
      bump(dir) {
        if (dir <= 0 || S.count < S.goal) return;
        if (S.rm) { caw(1); return; }
        // While the crow is still drinking, a tap does nothing.
        if (E.bath.style.display === 'none') return;
        E.bath.querySelectorAll('.flap').forEach(w => A(w, [0, -26, 8, 0].map(d => ({ transform: `rotate(${d}deg)` })), { duration: 600, easing: 'ease-in-out' }));
        droplets(BX + 6, BY - 6, 10, .4, .42, 4.4, 900);
        rings(BX, BY + 2, 2, 1.4);
        C.snd.noise({ freq: 1400, freq2: 600, q: .7, dur: .35, vol: .07 });
        caw(1);
      },
      theme() { settle(); drawBg(); drawAt(S.count); },
      motion() { settle(); drawAt(S.count); },
      state() {
        const vis = stoneEls.filter(el => el.parentNode === E.stones && el.style.display !== 'none').length;
        const tip = crowPt(TIP[0], TIP[1], poseNow);
        return {
          inJar: vis, holding: E.beakStone && E.beakStone.innerHTML !== '' ? +E.beakStone.dataset.i : -1,
          heart: PL ? PL.slots.findIndex(s => s.heart) : -1,
          water: f(waterNow), line: LINE, start: W0, beak: [f(tip[0]), f(tip[1])],
          bath: E.bath ? E.bath.style.display !== 'none' : false, rainbow: E.rainbow ? E.rainbow.style.display !== 'none' : false,
          won: E.goalG ? E.goalG.classList.contains('won') : false, lay: G.lay, k: G.k,
          slots: PL ? PL.slots.map(s => [f(s.x), f(s.y), f(s.ex), f(s.ey)]) : [], words: countEl.textContent
        };
      }
    };
  }
});
