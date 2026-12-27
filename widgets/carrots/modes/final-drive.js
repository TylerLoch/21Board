/*
 * Final drive.
 * The class's view from right behind the ball, like the camera on TV. Far down the field waits a goal, and in it
 * an octopus goalie with a glove on each of its eight arms. Each tap, a sneaker kicks the ball one stripe down the
 * field and the camera follows, so the goal grows a little bigger every step. Each step is a mowed stripe and a chalk
 * line, and the lines still ahead are the steps still to go. The goalie shows how close the class is: it waves and
 * dozes at first, gets ready, gets nervous, and one step before the goal it spreads all eight arms across the net.
 * Back one step: a yellow penalty flag flies in, the whistle tweets, and the ball rolls back a stripe.
 * At the goal: a big kick curls the ball past the diving octopus into the top corner. The net bulges, the crowd jumps,
 * and "Goooal!" fills the score box with the goal's words. The octopus laughs, squirts rainbow confetti instead of
 * ink, and does the wave with all eight arms. Play again: it tosses the ball back to the middle of the field.
 * The judges worried that two sports double the art and that yard lines mean little to K. So there is one field and
 * one goal. A football is only a different ball, picked in the menu. There are no yard numbers: the goal getting
 * bigger, the lines left to cross, and the goalie's face show how close the class is.
 */
Carrots.mode({
  key: 'final-drive',
  again: 'finalDrive.again',
  css: `
    /* ---- Final drive ---- */
    :root {
      --sky-1: #5fb6ee; --sky-2: #cdeeff; --cloud: #ffffff; --grass-a: #5dbb5a; --grass-b: #4eaa4c; --runoff: #3f9446; --chalk: #ffffff;
      --seat: #34446a; --seat-2: #2a3758; --roof: #1d2742; --board: #18213b; --led: #ffcf3f; --post-edge: #b9c3cf; --net: rgba(255, 255, 255, .78);
      --net-fill: rgba(255, 255, 255, .14); --shadow: rgba(10, 40, 10, .32); --glow: rgba(255, 244, 200, 0);
      --pill: #14213d; --pill-fg: #ffffff; --pill-goal-1: #ffe066; --pill-goal-2: #ffbf1a; --pill-goal-fg: #14213d;
    }
    :root[data-dark="1"] {
      --sky-1: #050b1f; --sky-2: #1a2a58; --cloud: #ffffff; --grass-a: #45a24a; --grass-b: #3a9040; --runoff: #2c7034; --chalk: #f2f8ff;
      --seat: #232c47; --seat-2: #1b2239; --roof: #10172b; --board: #0d1428; --led: #ffcf3f; --post-edge: #8d99a8; --net: rgba(235, 242, 255, .7);
      --net-fill: rgba(235, 242, 255, .1); --shadow: rgba(0, 0, 0, .42); --glow: rgba(255, 244, 200, .2);
      --pill: #0b1328; --pill-fg: #ffffff;
    }
    #win { background: var(--sky-2); }
    #scene { position: absolute; inset: 0; width: 100%; height: 100%; display: block; overflow: hidden; }
    #bug {
      position: absolute; left: 50%; top: 8px; z-index: 6; box-sizing: border-box; pointer-events: none;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      background: var(--pill); color: var(--pill-fg); box-shadow: 0 .08em .3em rgba(0, 0, 0, .28);
      transform: translateX(-50%); border: 2px solid rgba(255, 255, 255, .16);
    }
    #bug.goal { background: linear-gradient(var(--pill-goal-1), var(--pill-goal-2)); color: var(--pill-goal-fg); border-color: rgba(255, 255, 255, .7); }
    #count, #prize { box-sizing: border-box; white-space: nowrap; overflow: hidden; text-align: center; letter-spacing: -.01em; }
    #count { font-weight: 850; font-variant-numeric: tabular-nums; }
    #prize { font-weight: 750; opacity: .9; }
    #prize[hidden] { display: none; }
    #bug.slam { animation: slam .65s cubic-bezier(.2, .9, .3, 1.35) both; }
    @keyframes slam { 0% { transform: translateX(-50%) scale(.2) rotate(-8deg); opacity: 0; } 60% { opacity: 1; } 100% { transform: translateX(-50%) scale(1); opacity: 1; } }
    body.rm #bug.slam { animation: none; }
    .sweat { transform-box: fill-box; transform-origin: 50% 0; animation: sweat 1.1s ease-in infinite; }
    .sweat.s2 { animation-delay: .55s; }
    @keyframes sweat { 0% { transform: translate(0, 0) scale(.6); opacity: 0; } 20% { opacity: 1; } 100% { transform: translate(0, .5px) scale(1); opacity: 0; } }
    body.rm .sweat { animation: none; opacity: .9; }
    .cloudG { transform-box: fill-box; }
  `,
  html: `
    <svg id="scene" aria-hidden="true"></svg>
    <div id="bug"><div id="count"></div><div id="prize" hidden></div></div>
  `,
  start(C) {
    'use strict';
    const { S, t, s: el, clamp } = C;
    const $ = id => document.getElementById(id);
    const svg = $('scene'), bug = $('bug'), countEl = $('count'), prizeEl = $('prize');
    const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, f1 = v => v.toFixed(1), f3 = v => v.toFixed(3);
    const lerp = (a, b, k) => a + (b - a) * k;
    const rad = d => d * Math.PI / 180;

    // ---- The world. One unit is about the camera's height. The camera looks straight down the field. ----
    const ZB = 1.6;            // how far ahead of the camera the ball rests
    const RB = .2;             // the ball's radius
    const Z_NEAR = .25, WF = 7, GW = 2.4, GH = 1.6, SHOT = 2, Z_END = 2.6, GOALZ = 8.4, STANDZ = GOALZ + 1.8;
    const C1 = GOALZ - ZB - SHOT;   // the camera, one step before the goal
    const C2 = GOALZ - Z_END;       // the camera at the goal
    const NET_REST = [2.14, RB, GOALZ + .98];
    const lineZ = k => ZB + C1 * k / Math.max(1, S.goal - 1);           // the chalk line the ball rests on after k steps
    const camFor = k => k >= S.goal ? C2 : C1 * k / Math.max(1, S.goal - 1);
    const gap = () => C1 / Math.max(1, S.goal - 1);

    // What the window shows right now. Tweens move these; draw() turns them into pictures.
    const D = { cam: 0, bx: 0, by: RB, bz: ZB, spin: 0, bulge: 0, flag: null, led: 0 };
    let G = { W: 0, H: 0 }, ballKind = 'soccer', scored = false, naming = false;

    // ---- Tweens and cleanup ----
    const tweens = new Set(), live = new Set(), timers = new Set();
    let raf = 0, lastDraw = 0;
    function tw(dur, fn, o = {}) {
      const x = { t0: performance.now() + (o.delay || 0), tick(now) {
        if (now < x.t0) return;
        const k = clamp((now - x.t0) / dur, 0, 1);
        fn((o.ease || C.ease.out)(k), k);
        if (k >= 1) { tweens.delete(x); if (o.done) o.done(); }
      } };
      tweens.add(x); wake(); return x;
    }
    function an(node, kf, opt) { const a = node.animate(kf, opt); live.add(a); const off = () => live.delete(a); a.finished.then(off, off); return a; }
    function later(ms, fn) { const g = C.gen(); const id = setTimeout(() => { timers.delete(id); if (g === C.gen()) fn(); }, ms); timers.add(id); return id; }
    function stopAll() {
      tweens.clear();
      live.forEach(a => a.cancel()); live.clear();
      timers.forEach(clearTimeout); timers.clear();
      E.fx.innerHTML = '';
      E.shoe.style.display = 'none';
      D.flag = null; D.bulge = 0; D.led = 0;
      bug.classList.remove('slam');
    }
    function wake() { if (!raf) raf = requestAnimationFrame(loop); }
    function loop(now) {
      raf = 0;
      const moving = tweens.size > 0;
      if (!moving && S.rm) { stepPose(now, true); draw(now); return; }
      raf = requestAnimationFrame(loop);
      if (!moving && now - lastDraw < 32) return;   // the goalie's idle wiggle runs at about 30 frames a second
      lastDraw = now;
      for (const x of [...tweens]) x.tick(now);
      stepPose(now, false);
      if (moving) draw(now); else if (G.F) drawOcto(now);   // at rest only the goalie moves
    }

    // ---- Sounds ----
    const snd = C.snd;
    function thump(big) {
      snd.noise({ type: 'lowpass', freq: big ? 420 : 300, q: .7, dur: big ? .2 : .12, vol: big ? .2 : .13 });
      snd.tone({ f: big ? 150 : 130, f2: 55, dur: big ? .22 : .14, vol: big ? .16 : .11 });
    }
    function whistle(long) {
      const n = long ? 1 : 2;
      for (let i = 0; i < n; i++) { snd.tone({ f: 2950, f2: 2750, glide: .1, type: 'square', dur: long ? .55 : .13, vol: .028, lp: 4200, at: i * .2 }); snd.tone({ f: 3010, type: 'sine', dur: long ? .55 : .13, vol: .03, at: i * .2 }); }
    }
    function ooh(k) { snd.noise({ freq: 650 + k * 300, q: .9, dur: .6, attack: .2, vol: .012 + k * .02 }); }
    function roar() {
      snd.noise({ type: 'bandpass', freq: 900, q: .45, dur: 2.6, attack: .25, vol: .09 });
      snd.noise({ type: 'highpass', freq: 3000, q: .5, dur: .25, vol: .05 });
      [233, 294, 349].forEach(f => snd.tone({ f, type: 'sawtooth', dur: .9, vol: .022, lp: 1300, attack: .03, at: .15 }));
      [784, 988, 1175, 1568].forEach((f, i) => snd.bell(f, { at: .5 + i * .12, vol: .045, dur: 1.4 }));
    }

    // ---- Building the picture ----
    const E = {};
    const SEATS = ['#ff5a5f', '#ffd23f', '#3ec1d3', '#ffffff', '#7bd389', '#ff9f1c', '#b388eb', '#ff7eb6'];
    const SKIN = ['#f6d3b3', '#e3aa80', '#c1855b', '#8d5a3b', '#f2c27f', '#5e3b23'];
    const ARM_X = [-.34, -.25, -.15, -.05, .05, .15, .25, .34], ARM_Y = -.62;

    function soccerArt() {
      // A classic black-and-white ball: one patch in the middle, five around the edge, seams between.
      const pent = (cx, cy, r, rot) => { let d = ''; for (let i = 0; i < 5; i++) { const a = rad(rot + i * 72 - 90); d += (i ? 'L' : 'M') + f3(cx + r * Math.cos(a)) + ',' + f3(cy + r * Math.sin(a)); } return d + 'Z'; };
      let p = pent(0, 0, .34, 0), seams = '';
      for (let i = 0; i < 5; i++) {
        const a = rad(i * 72 - 90), b = rad(i * 72 - 90 + 36);
        p += pent(Math.cos(b) * .98, Math.sin(b) * .98, .36, i * 72 + 36 + 180);
        seams += `M${f3(Math.cos(a) * .34)},${f3(Math.sin(a) * .34)} L${f3(Math.cos(a) * .72)},${f3(Math.sin(a) * .72)} `;
      }
      return `<g clip-path="url(#ballClip)"><circle r="1" fill="#fbfdff"/><g id="spinS"><path d="${p}" fill="#1f2635"/><path d="${seams}" stroke="#8a93a3" stroke-width=".05" fill="none"/></g></g>
        <circle r="1" fill="url(#ballShade)"/><circle r=".97" fill="none" stroke="#1f2635" stroke-width=".06"/>`;
    }
    function footballArt() {
      return `<g id="spinF"><ellipse rx="1.05" ry=".64" fill="#9a5226" stroke="#4e2610" stroke-width=".07"/>
        <ellipse cx="-.28" cy="-.2" rx=".5" ry=".16" fill="#c27846" opacity=".55"/>
        <path d="M-.66,-.47 Q-.74,0 -.66,.47 M.66,-.47 Q.74,0 .66,.47" stroke="#fff" stroke-width=".09" fill="none"/>
        <path d="M-.32,-.2 L.32,-.2" stroke="#fff" stroke-width=".07" stroke-linecap="round"/>
        <path d="M-.24,-.29 V-.11 M-.12,-.29 V-.11 M0,-.29 V-.11 M.12,-.29 V-.11 M.24,-.29 V-.11" stroke="#fff" stroke-width=".05" stroke-linecap="round"/></g>`;
    }
    function shoeArt() {
      // A bright cleat, side view, toe at (0, 0) pointing right. One unit is the ball's radius.
      return `<path d="M-2.05,-1.15 L-1.4,-1.15 L-1.28,-3.6 L-2.02,-3.6 Z" fill="#ffffff" stroke="#c7ced8" stroke-width=".06"/>
        <path d="M-2.02,-2.4 L-1.33,-2.4 M-2.02,-2.15 L-1.34,-2.15" stroke="#ff5a5f" stroke-width=".14"/>
        <path d="M-2.25,-.06 L-2.12,-1.15 Q-1.75,-1.42 -1.3,-1.2 L-.95,-.86 Q-.22,-.78 .06,-.36 Q.22,-.14 .1,-.04 Z" fill="#ff6b2c" stroke="#b73f0c" stroke-width=".07" stroke-linejoin="round"/>
        <path d="M-1.98,-.42 Q-1.2,-.36 -.5,-.66" stroke="#2ad1c2" stroke-width=".16" fill="none" stroke-linecap="round"/>
        <path d="M-1.18,-1.02 L-1.0,-.78 M-.95,-1.0 L-.78,-.76 M-.72,-.95 L-.56,-.72" stroke="#fff" stroke-width=".07" stroke-linecap="round"/>
        <path d="M-2.3,-.08 L.14,-.08 Q.32,-.06 .24,.14 L-2.22,.18 Q-2.38,.06 -2.3,-.08 Z" fill="#ffffff" stroke="#c7ced8" stroke-width=".05"/>
        <path d="M-1.95,.18 v.13 M-1.45,.18 v.13 M-.65,.17 v.13 M-.15,.16 v.13" stroke="#3a4152" stroke-width=".12" stroke-linecap="round"/>`;
    }
    function gloveArt() {
      return `<path d="M-.12,-.07 L-.02,-.075 Q.13,-.1 .15,0 Q.13,.1 -.02,.075 L-.12,.07 Z" fill="#b8f23f" stroke="#5c8d10" stroke-width=".022" stroke-linejoin="round"/>
        <ellipse cx=".02" cy="-.095" rx=".05" ry=".03" fill="#b8f23f" stroke="#5c8d10" stroke-width=".02" transform="rotate(-30 .02 -.095)"/>
        <rect x="-.16" y="-.075" width=".06" height=".15" rx=".02" fill="#2b3a55"/>`;
    }
    function octoArt() {
      let arms = '';
      for (let i = 0; i < 8; i++) arms += `<path class="armO" stroke="#c94a2f" stroke-width=".21" fill="none" stroke-linecap="round"/><path class="armF" stroke="#ff7a59" stroke-width=".15" fill="none" stroke-linecap="round"/>`;
      let gloves = '';
      for (let i = 0; i < 8; i++) gloves += `<g class="glove">${gloveArt()}</g>`;
      const eye = (x, id) => `<g class="eyeG"><ellipse cx="${x}" cy="-.93" rx=".13" ry=".15" fill="#fff" stroke="#c94a2f" stroke-width=".02"/>
        <g clip-path="url(#${id})"><g class="pupil"><circle cx="${x}" cy="-.92" r=".072" fill="#1d1b2b"/><circle cx="${x + .025}" cy="-.945" r=".024" fill="#fff"/></g>
        <rect class="lid" x="${x - .15}" y="-1.09" width=".3" height="0" fill="#ff8a6a"/></g></g>`;
      return `<g id="octoBody">
        <ellipse id="octoShadow" cx="0" cy="0" rx=".75" ry=".09" fill="var(--shadow)"/>
        <g id="arms">${arms}${gloves}</g>
        <g id="head">
          <path d="M-.45,-.86 C-.47,-1.33 -.21,-1.53 0,-1.53 C.21,-1.53 .47,-1.33 .45,-.86 C.43,-.62 .25,-.52 0,-.52 C-.25,-.52 -.43,-.62 -.45,-.86 Z" fill="#ff7a59" stroke="#c94a2f" stroke-width=".035"/>
          <ellipse cx="-.18" cy="-1.36" rx=".11" ry=".06" fill="#ffb199" opacity=".7" transform="rotate(-20 -.18 -1.36)"/>
          <circle cx=".3" cy="-1.1" r=".045" fill="#ffa184"/><circle cx="-.33" cy="-1.02" r=".035" fill="#ffa184"/><circle cx=".2" cy="-1.4" r=".03" fill="#ffa184"/>
          <path d="M-.41,-1.16 Q0,-1.27 .41,-1.16 L.395,-1.07 Q0,-1.18 -.395,-1.07 Z" fill="#ffffff"/>
          <path d="M-.4,-1.12 Q0,-1.225 .4,-1.12" stroke="#ff4d6d" stroke-width=".03" fill="none"/>
          ${eye(-.17, 'eyeClipL')}${eye(.17, 'eyeClipR')}
          <ellipse cx="-.3" cy="-.74" rx=".07" ry=".04" fill="#ff4d6d" opacity=".45"/><ellipse cx=".3" cy="-.74" rx=".07" ry=".04" fill="#ff4d6d" opacity=".45"/>
          <path id="mouth" stroke="#5b1a10" stroke-width=".035" stroke-linecap="round" stroke-linejoin="round"/>
          <g id="sweat" style="display:none"><path class="sweat" d="M.47,-1.2 q.05,.08 0,.11 q-.05,-.03 0,-.11z" fill="#7fd3ff"/><path class="sweat s2" d="M-.5,-1.05 q.05,.08 0,.11 q-.05,-.03 0,-.11z" fill="#7fd3ff"/></g>
        </g>
      </g>`;
    }
    function flagArt() {
      return `<path d="M0,0 L.34,-.05 Q.42,.08 .36,.2 Q.3,.3 .38,.36 L.04,.4 Q-.04,.2 0,0 Z" fill="#ffd21f" stroke="#c99a00" stroke-width=".03" stroke-linejoin="round"/>
        <circle cx=".04" cy=".02" r=".06" fill="#2b2b2b"/>`;
    }

    function build() {
      const r = C.rng(7);
      svg.innerHTML = `<defs>
          <linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--sky-1)"/><stop offset="1" style="stop-color:var(--sky-2)"/></linearGradient>
          <radialGradient id="glowG"><stop offset="0" style="stop-color:var(--glow)"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
          <radialGradient id="ballShade" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#0b1a33" stop-opacity=".38"/></radialGradient>
          <clipPath id="ballClip"><circle r="1"/></clipPath>
          <clipPath id="eyeClipL"><ellipse cx="-.17" cy="-.93" rx=".13" ry=".15"/></clipPath>
          <clipPath id="eyeClipR"><ellipse cx=".17" cy="-.93" rx=".13" ry=".15"/></clipPath>
        </defs>
        <rect id="sky" x="0" y="0" width="100%" height="100%" fill="url(#skyG)"/>
        <g id="stars"></g><g id="clouds"></g>
        <ellipse id="glow" fill="url(#glowG)"/>
        <rect id="ground" x="0" width="100%" fill="var(--runoff)"/>
        <g id="stands"></g>
        <g id="field"><g id="bands"></g><g id="lines" fill="var(--chalk)"></g><path id="circle" fill="none" stroke="var(--chalk)"/><g id="corners"></g></g>
        <g id="netBack"><path id="netFill" fill="var(--net-fill)"/><path id="netMesh" fill="none" stroke="var(--net)"/></g>
        <g id="layerIn"></g>
        <g id="posts"><path id="postEdge" fill="none" stroke="var(--post-edge)" stroke-linecap="round" stroke-linejoin="round"/><path id="postFace" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round"/></g>
        <g id="octo">${octoArt()}</g>
        <g id="flag" style="display:none">${flagArt()}</g>
        <g id="layerOut"><g id="ballAll"><ellipse id="ballShadow" fill="var(--shadow)"/><g id="ballG"><g id="ballSoccer">${soccerArt()}</g><g id="ballFoot" style="display:none">${footballArt()}</g></g></g></g>
        <g id="shoeO" style="display:none"><g id="shoe">${shoeArt()}</g></g>
        <g id="fx"></g>`;
      ['stars', 'clouds', 'glow', 'ground', 'stands', 'bands', 'lines', 'circle', 'corners', 'netFill', 'netMesh', 'layerIn', 'octo', 'octoBody', 'octoShadow', 'postEdge', 'postFace', 'flag', 'layerOut', 'ballAll', 'ballShadow', 'ballG', 'ballSoccer', 'ballFoot', 'spinS', 'spinF', 'fx', 'mouth', 'sweat', 'head']
        .forEach(id => { E[id] = $(id); });
      E.shoe = $('shoeO'); E.shoeIn = $('shoe');
      E.shoeIn.style.transformBox = 'view-box'; E.shoeIn.style.transformOrigin = '0 0';
      E.armO = [...svg.querySelectorAll('.armO')]; E.armF = [...svg.querySelectorAll('.armF')]; E.gloves = [...svg.querySelectorAll('.glove')];
      E.pupils = [...svg.querySelectorAll('.pupil')]; E.lids = [...svg.querySelectorAll('.lid')];
      E.bandPool = []; E.linePool = [];
      // Stars for the night game.
      let st = '';
      for (let i = 0; i < 40; i++) st += `<circle cx="${(r() * 100).toFixed(1)}%" cy="${(r() * 46).toFixed(1)}%" r="${(.6 + r() * 1.1).toFixed(1)}" fill="#fff" opacity="${(.35 + r() * .5).toFixed(2)}"/>`;
      E.stars.innerHTML = st;
      E.corners.innerHTML = [0, 1].map(() => `<g class="corner"><path d="M0,0 V-.9" stroke="#f4f4f4" stroke-width=".05"/><path d="M0,-.9 L.34,-.78 L0,-.66 Z" fill="#ff4d6d"/></g>`).join('');
      E.cornerEls = [...E.corners.querySelectorAll('.corner')];
      buildStands();
      setBall(ballKind);
    }

    // The stands behind the goal: an LED board, rows of fans, and a roof. Drawn flat, one unit at a time.
    function buildStands() {
      if (!G.Hs) return;
      const r = C.rng(222), Hs = G.Hs, roofH = .22, top = -Hs;
      let out = `<rect x="-34" y="${f3(top)}" width="68" height="${f3(Hs - .34)}" fill="var(--seat)"/>`;
      const rows = [];
      for (let y = -.6; y > top + roofH + .2; y -= .3) rows.push(y);
      rows.forEach((y, i) => { out += `<rect x="-34" y="${f3(y + .1)}" width="68" height=".06" fill="var(--seat-2)"/>`; });
      let cols = '';
      E.cols = [];
      for (let x = -18; x <= 18.01; x += .36) {
        let c = '';
        rows.forEach(y => {
          if (r() < .1) return;
          const xx = x + (r() - .5) * .08, shirt = SEATS[Math.floor(r() * SEATS.length)], skin = SKIN[Math.floor(r() * SKIN.length)];
          c += `<path d="M${f3(xx - .13)},${f3(y + .13)} Q${f3(xx - .13)},${f3(y - .03)} ${f3(xx)},${f3(y - .03)} Q${f3(xx + .13)},${f3(y - .03)} ${f3(xx + .13)},${f3(y + .13)} Z" fill="${shirt}"/><circle cx="${f3(xx)}" cy="${f3(y - .1)}" r=".075" fill="${skin}"/>`;
        });
        cols += `<g class="col">${c}</g>`;
      }
      out += cols;
      out += `<rect x="-34" y="${f3(top)}" width="68" height="${roofH}" fill="var(--roof)"/>`;
      let lamps = '';
      for (let x = -16; x <= 16; x += 2) lamps += `<rect x="${x - .3}" y="${f3(top + .05)}" width=".6" height=".1" rx=".03" fill="#fff6d6" class="lamp"/>`;
      out += `<g id="lamps">${lamps}</g>`;
      out += `<rect x="-34" y="-.34" width="68" height=".34" fill="var(--board)"/><rect id="led" x="-34" y="-.27" width="68" height=".16" fill="var(--led)" opacity=".28"/>`;
      out += `<g id="flashes"></g>`;
      E.stands.innerHTML = out;
      E.cols = [...E.stands.querySelectorAll('.col')];
      E.led = $('led'); E.flashes = $('flashes'); E.lamps = $('lamps');
      E.rows = rows;
    }
    function setBall(kind) {
      ballKind = kind === 'football' ? 'football' : 'soccer';
      if (!E.ballSoccer) return;
      E.ballSoccer.style.display = ballKind === 'soccer' ? '' : 'none';
      E.ballFoot.style.display = ballKind === 'football' ? '' : 'none';
    }

    // ---- The camera ----
    function proj(x, y, z) {
      const d = Math.max(Z_NEAR, z - D.cam), k = G.F / d;
      return [G.cx + x * k, G.hy + (G.h - y) * k, k, d];
    }
    // A flat patch of grass from z0 to z1 and x0 to x1, as polygon points.
    function quad(z0, z1, x0, x1) {
      const n = D.cam + Z_NEAR;
      if (z1 <= n) return null;
      z0 = Math.max(z0, n);
      const a = proj(x0, 0, z0), b = proj(x1, 0, z0), c = proj(x1, 0, z1), d = proj(x0, 0, z1);
      if (a[1] < -50 && c[1] < -50) return null;
      return `${f1(a[0])},${f1(a[1])} ${f1(b[0])},${f1(b[1])} ${f1(c[0])},${f1(c[1])} ${f1(d[0])},${f1(d[1])}`;
    }
    function pool(arr, parent, tag, attrs) {
      return i => { while (arr.length <= i) { const e = el(tag, attrs); parent.appendChild(e); arr.push(e); } return arr[i]; };
    }

    // ---- Drawing one frame ----
    function draw(now) {
      if (!G.F) return;
      const dark = C.dark();
      E.stars.style.display = dark ? '' : 'none';
      E.clouds.style.display = dark ? 'none' : '';
      drawField();
      drawStands();
      drawGoal();
      drawOcto(now);
      drawBall();
      drawFlag();
    }
    function drawField() {
      const goal = S.goal, s = gap(), b0 = ZB, nearZ = D.cam + Z_NEAR;
      const groundTop = G.hy;
      E.ground.setAttribute('y', f1(groundTop)); E.ground.setAttribute('height', f1(Math.max(0, G.H - groundTop + 2)));
      const band = pool(E.bandPool, E.bands, 'polygon', {});
      let n = 0;
      const jStart = Math.min(0, Math.floor((nearZ - b0) / s) - 1);
      for (let j = jStart; j < goal - 1; j++) {
        const z0 = b0 + j * s, z1 = b0 + (j + 1) * s;
        const q = quad(z0, z1, -WF, WF);
        if (!q) continue;
        const p = band(n++); p.setAttribute('points', q); p.setAttribute('fill', ((j % 2) + 2) % 2 ? 'var(--grass-b)' : 'var(--grass-a)');
      }
      { const q = quad(lineZ(goal - 1), GOALZ, -WF, WF); if (q) { const p = band(n++); p.setAttribute('points', q); p.setAttribute('fill', (goal - 1) % 2 ? 'var(--grass-b)' : 'var(--grass-a)'); } }
      for (let i = n; i < E.bandPool.length; i++) E.bandPool[i].setAttribute('points', '');
      // Chalk: the halfway line, one line for each step, the goal line, and the sidelines.
      const line = pool(E.linePool, E.lines, 'polygon', {});
      let m = 0, ahead = 0;
      const lw = .055;
      const put = (q, op) => { if (!q) return; const p = line(m++); p.setAttribute('points', q); p.setAttribute('opacity', op); };
      for (let k = 0; k < goal; k++) {
        const z = lineZ(k);
        put(quad(z - lw / 2, z + lw / 2, -WF, WF), k === 0 ? 1 : .72);
        if (z > D.bz + .01) ahead++;
      }
      put(quad(GOALZ - lw / 2, GOALZ + lw / 2, -WF, WF), 1);
      if (GOALZ > D.bz + .01) ahead++;
      put(quad(nearZ, GOALZ, -WF, -WF + lw), 1);
      put(quad(nearZ, GOALZ, WF - lw, WF), 1);
      for (let i = m; i < E.linePool.length; i++) E.linePool[i].setAttribute('points', '');
      G.ahead = ahead;
      // The center circle around the kickoff spot.
      let d = '';
      for (let i = 0; i <= 48; i++) {
        const a = i / 48 * Math.PI * 2, z = b0 + Math.sin(a) * 1.25, x = Math.cos(a) * 1.25;
        if (z < nearZ + .02) { d += ' '; continue; }
        const p = proj(x, 0, z);
        d += (d.endsWith(' ') || !d ? 'M' : 'L') + f1(p[0]) + ',' + f1(p[1]);
      }
      E.circle.setAttribute('d', d.trim() || 'M0,0');
      const cw = proj(0, 0, b0)[2] * lw * .9;
      E.circle.setAttribute('stroke-width', f1(Math.max(1, cw)));
      E.cornerEls.forEach((c, i) => { const p = proj(i ? WF : -WF, 0, GOALZ); c.setAttribute('transform', `translate(${f1(p[0])} ${f1(p[1])}) scale(${f3(p[2])})${i ? ' scale(-1 1)' : ''}`); });
    }
    function drawStands() {
      const p = proj(0, 0, STANDZ);
      E.stands.setAttribute('transform', `translate(${f1(p[0])} ${f1(p[1])}) scale(${f3(p[2])})`);
      E.glow.setAttribute('cx', f1(G.cx)); E.glow.setAttribute('cy', f1(p[1] - p[2] * G.Hs));
      E.glow.setAttribute('rx', f1(G.W * .75)); E.glow.setAttribute('ry', f1(Math.max(20, p[2] * G.Hs * 1.6)));
      E.lamps.style.display = C.dark() ? '' : 'none';
      E.led.setAttribute('opacity', f3(.28 + D.led * .72));
    }
    // The net: a back panel, two sides, and a sloped roof, with a mesh. It bulges where the ball hits.
    const bul = (x, y) => D.bulge ? D.bulge * Math.exp(-((x - 1.5) ** 2) / 1.1 - ((y - 1.0) ** 2) / .5) : 0;
    function netPt(u, v) {
      // u: -1..1 across, v: 0 at the top back edge, 1 at the bottom back edge.
      const x = u * GW, y = lerp(1.22, 0, v), z = lerp(GOALZ + .72, GOALZ + 1.12, v) + bul(x, y);
      return proj(x, y, z);
    }
    function drawGoal() {
      const P = (x, y, z) => { const p = proj(x, y, z); return f1(p[0]) + ',' + f1(p[1]); };
      const NU = 16, NV = 7;
      let mesh = '', fill = '';
      for (let i = 0; i <= NU; i++) { let d = ''; for (let j = 0; j <= NV; j++) { const p = netPt(-1 + 2 * i / NU, j / NV); d += (j ? 'L' : 'M') + f1(p[0]) + ',' + f1(p[1]); } mesh += d; }
      for (let j = 0; j <= NV; j++) { let d = ''; for (let i = 0; i <= NU; i++) { const p = netPt(-1 + 2 * i / NU, j / NV); d += (i ? 'L' : 'M') + f1(p[0]) + ',' + f1(p[1]); } mesh += d; }
      // Roof: from the crossbar back to the top of the back panel.
      for (let i = 0; i <= NU; i += 2) { const u = -1 + 2 * i / NU, p = netPt(u, 0); mesh += `M${P(u * GW, GH, GOALZ)}L${f1(p[0])},${f1(p[1])}`; }
      for (const k of [.33, .66]) { let d = ''; for (let i = 0; i <= NU; i++) { const u = -1 + 2 * i / NU, p = netPt(u, 0), q = proj(u * GW, GH, GOALZ); d += (i ? 'L' : 'M') + f1(lerp(q[0], p[0], k)) + ',' + f1(lerp(q[1], p[1], k)); } mesh += d; }
      // Sides.
      for (const sx of [-1, 1]) {
        for (let j = 0; j <= NV; j += 1) { const p = netPt(sx, j / NV), y = lerp(GH, 0, j / NV); mesh += `M${P(sx * GW, y, GOALZ)}L${f1(p[0])},${f1(p[1])}`; }
        const top = netPt(sx, 0), bot = netPt(sx, 1);
        fill += `M${P(sx * GW, GH, GOALZ)}L${f1(top[0])},${f1(top[1])}L${f1(bot[0])},${f1(bot[1])}L${P(sx * GW, 0, GOALZ)}Z`;
      }
      { const a = netPt(-1, 0), b = netPt(1, 0), c = netPt(1, 1), d = netPt(-1, 1); fill += `M${f1(a[0])},${f1(a[1])}L${f1(b[0])},${f1(b[1])}L${f1(c[0])},${f1(c[1])}L${f1(d[0])},${f1(d[1])}Z`; fill += `M${P(-GW, GH, GOALZ)}L${P(GW, GH, GOALZ)}L${f1(b[0])},${f1(b[1])}L${f1(a[0])},${f1(a[1])}Z`; }
      E.netMesh.setAttribute('d', mesh); E.netFill.setAttribute('d', fill);
      const k = proj(0, 0, GOALZ)[2];
      E.netMesh.setAttribute('stroke-width', f3(Math.max(.6, k * .018)));
      const posts = `M${P(-GW, 0, GOALZ)}L${P(-GW, GH, GOALZ)}L${P(GW, GH, GOALZ)}L${P(GW, 0, GOALZ)}`;
      E.postEdge.setAttribute('d', posts); E.postFace.setAttribute('d', posts);
      E.postEdge.setAttribute('stroke-width', f1(Math.max(2.4, k * .16))); E.postFace.setAttribute('stroke-width', f1(Math.max(1.6, k * .11)));
      G.goalBox = [proj(-GW, GH, GOALZ), proj(GW, 0, GOALZ)].map(p => [p[0], p[1]]);
    }

    // ---- The octopus goalie ----
    const POSES = {
      relaxed: { ang: [146, 126, 104, 97, 83, 76, 54, -40], len: [.78, .72, .64, .63, .63, .64, .72, .86], curl: [34, 28, 38, 28, -28, -38, -28, -26], dx: 0, lift: 0, tilt: 0, lid: .5, mouth: 'smile' },
      ready: { ang: [174, 152, 112, 98, 82, 68, 28, 6], len: [.95, .9, .66, .64, .64, .66, .9, .95], curl: [-34, -26, 36, 26, -26, -36, 26, 34], dx: 0, lift: 0, tilt: 0, lid: 0, mouth: 'flat' },
      nervous: { ang: [198, 168, 116, 99, 81, 64, 12, -18], len: [1.05, 1, .66, .64, .64, .66, 1, 1.05], curl: [-42, -32, 36, 26, -26, -36, 32, 42], dx: 0, lift: 0, tilt: 0, lid: 0, mouth: 'worry' },
      wall: { ang: [206, 181, 160, 100, 80, 20, -1, -26], len: [1.9, 1.95, 1.62, .66, .66, 1.62, 1.95, 1.9], curl: [-6, -4, -4, 26, -26, 4, 4, 6], dx: 0, lift: 0, tilt: 0, lid: 0, mouth: 'eek' },
      dive: { ang: [214, 204, 196, 188, 180, 172, 164, 156], len: [1.75, 1.7, 1.6, 1.5, 1.4, 1.3, 1.2, 1.1], curl: [8, 6, 4, 2, 0, -2, -4, -6], dx: -1.3, lift: .38, tilt: -34, lid: 0, mouth: 'o' },
      sprawl: { ang: [200, 190, 180, 172, 160, 140, 120, 100], len: [1.3, 1.25, 1.2, 1.1, 1, .9, .8, .75], curl: [20, 15, 10, 10, 10, 15, 20, 25], dx: -1.35, lift: .02, tilt: -78, lid: .2, mouth: 'o' },
      happy: { ang: [-140, -122, -102, 99, 81, -78, -58, -40], len: [1.0, 1.04, 1.0, .64, .64, 1.0, 1.04, 1.0], curl: [-10, -12, -8, 26, -26, 8, 12, 10], dx: 0, lift: 0, tilt: 0, lid: 0, mouth: 'grin' },
      throw: { ang: [150, 130, 110, 98, 82, 70, -70, -30], len: [.8, .75, .66, .64, .64, .66, 1.3, .9], curl: [30, 25, 35, 26, -26, -35, -20, -25], dx: 0, lift: 0, tilt: 0, lid: 0, mouth: 'grin' }
    };
    const poseCur = JSON.parse(JSON.stringify(POSES.relaxed));
    let poseName = 'relaxed', poseRate = 7, poseTarget = POSES.relaxed, lastPoseT = 0;
    function moodFor(k) {
      if (k >= S.goal) return 'happy';
      if (k === S.goal - 1 && k > 0) return 'wall';
      const p = k / Math.max(1, S.goal - 1);
      return p < .34 ? 'relaxed' : p < .67 ? 'ready' : 'nervous';
    }
    function setPose(name, rate = 7, snap = false) {
      poseName = name; poseTarget = POSES[name]; poseRate = rate;
      poseCur.mouth = poseTarget.mouth;
      if (snap || S.rm) copyPose();
      wake();
    }
    function copyPose() { const p = poseTarget; ['ang', 'len', 'curl'].forEach(k => { for (let i = 0; i < 8; i++) poseCur[k][i] = p[k][i]; }); ['dx', 'lift', 'tilt', 'lid'].forEach(k => { poseCur[k] = p[k]; }); }
    function stepPose(now, snap) {
      const dt = lastPoseT ? Math.min(.1, (now - lastPoseT) / 1000) : .016;
      lastPoseT = now;
      if (snap) { copyPose(); return; }
      const k = 1 - Math.exp(-poseRate * dt), p = poseTarget;
      ['ang', 'len', 'curl'].forEach(key => { for (let i = 0; i < 8; i++) poseCur[key][i] += (p[key][i] - poseCur[key][i]) * k; });
      ['dx', 'lift', 'tilt', 'lid'].forEach(key => { poseCur[key] += (p[key] - poseCur[key]) * k; });
    }
    const WIG = { relaxed: [5, 1.4, 0], ready: [7, 2.6, .03], nervous: [9, 7, .02], wall: [4, 11, .012], dive: [0, 0, 0], sprawl: [3, 2, 0], happy: [13, 4.2, .05], throw: [3, 2, 0] };
    function drawOcto(now) {
      const ts = now / 1000, still = S.rm, w = WIG[poseName] || [0, 0, 0];
      const amp = still ? 0 : w[0], sp = w[1], P = poseCur;
      const bob = still ? 0 : Math.sin(ts * sp * .9) * w[2];
      for (let i = 0; i < 8; i++) {
        let a = P.ang[i], c = P.curl[i], L = P.len[i];
        if (poseName === 'happy' && (i < 3 || i > 4)) { a += amp * Math.sin(ts * sp - i * .8); L += still ? 0 : .08 * Math.sin(ts * sp - i * .8); }
        else if (poseName === 'happy') a += still ? 0 : 3 * Math.sin(ts * sp * 2 + i);
        else { a += amp * Math.sin(ts * sp + i * 1.7); c += amp * .8 * Math.cos(ts * sp * 1.3 + i); }
        if (poseName === 'relaxed' && i === 7 && !still) a += 26 * Math.sin(ts * 5);
        const bx = ARM_X[i], by = ARM_Y, t0 = rad(a), t1 = rad(a + c * .6), t2 = rad(a + c);
        const p1 = [bx + L * .42 * Math.cos(t0), by + L * .42 * Math.sin(t0)];
        const p2 = [bx + L * .78 * Math.cos(t1), by + L * .78 * Math.sin(t1)];
        const p3 = [bx + L * Math.cos(t2), by + L * Math.sin(t2)];
        const d = `M${f3(bx)},${f3(by)} C${f3(p1[0])},${f3(p1[1])} ${f3(p2[0])},${f3(p2[1])} ${f3(p3[0])},${f3(p3[1])}`;
        E.armO[i].setAttribute('d', d); E.armF[i].setAttribute('d', d);
        const ang = Math.atan2(p3[1] - p2[1], p3[0] - p2[0]) * 180 / Math.PI;
        E.gloves[i].setAttribute('transform', `translate(${f3(p3[0])} ${f3(p3[1])}) rotate(${f1(ang)})`);
      }
      E.octoBody.setAttribute('transform', `translate(${f3(P.dx)} ${f3(-P.lift - bob)}) rotate(${f1(P.tilt)} 0 -.6)`);
      E.octoShadow.setAttribute('transform', `rotate(${f1(-P.tilt)} 0 -.6) translate(0 ${f3(P.lift + bob)})`);
      E.lids.forEach(l => l.setAttribute('height', f3(.32 * P.lid)));
      // The pupils watch the ball.
      const o = proj(P.dx, 1.0, GOALZ), b = proj(D.bx, D.by, D.bz);
      let dx = b[0] - o[0], dy = b[1] - o[1]; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
      E.pupils.forEach(pu => pu.setAttribute('transform', `translate(${f3(dx * .045)} ${f3(dy * .05)})`));
      const MOUTH = {
        smile: ['M-.1,-.71 Q0,-.62 .1,-.71', 'none'], flat: ['M-.08,-.69 Q0,-.66 .08,-.69', 'none'],
        worry: ['M-.11,-.67 Q-.055,-.72 0,-.67 Q.055,-.62 .11,-.67', 'none'], eek: ['M-.1,-.72 L.1,-.72 L.08,-.64 L-.08,-.64 Z', '#fff'],
        o: ['M0,-.74 a.05,.065 0 1,0 .001,0 Z', '#5b1a10'], grin: ['M-.14,-.73 Q0,-.5 .14,-.73 Z', '#5b1a10']
      };
      const mo = MOUTH[P.mouth] || MOUTH.smile;
      if (E.mouth.dataset.m !== P.mouth) { E.mouth.setAttribute('d', mo[0]); E.mouth.setAttribute('fill', mo[1]); E.mouth.dataset.m = P.mouth; }
      E.sweat.style.display = poseName === 'nervous' || poseName === 'wall' ? '' : 'none';
      const g = proj(0, 0, GOALZ);
      E.octo.setAttribute('transform', `translate(${f1(g[0])} ${f1(g[1])}) scale(${f3(g[2])})`);
    }

    // ---- The ball and the flag ----
    function drawBall() {
      const inNet = D.bz > GOALZ + .02;
      const host = inNet ? E.layerIn : E.layerOut;
      if (E.ballAll.parentNode !== host) host.appendChild(E.ballAll);
      const p = proj(D.bx, D.by, D.bz), g = proj(D.bx, 0, D.bz), r = p[2] * RB;
      E.ballG.setAttribute('transform', `translate(${f1(p[0])} ${f1(p[1])}) scale(${f3(r)})`);
      const lift = clamp((D.by - RB) / 1.5, 0, 1);
      E.ballShadow.setAttribute('cx', f1(g[0])); E.ballShadow.setAttribute('cy', f1(g[1]));
      E.ballShadow.setAttribute('rx', f1(r * (1.05 - lift * .4))); E.ballShadow.setAttribute('ry', f1(Math.max(1, r * G.h / g[3] * .42 * (1 - lift * .4))));
      E.ballShadow.setAttribute('opacity', f3(1 - lift * .7));
      const sp = (ballKind === 'soccer' ? E.spinS : E.spinF);
      if (sp) sp.setAttribute('transform', `rotate(${f1(D.spin % 360)})`);
      G.ballPx = { x: p[0], y: p[1], r };
    }
    function drawFlag() {
      const f = D.flag;
      if (!f) { E.flag.style.display = 'none'; return; }
      const p = proj(f.x, f.y, f.z);
      E.flag.style.display = '';
      E.flag.setAttribute('transform', `translate(${f1(p[0])} ${f1(p[1])}) scale(${f3(p[2] * .8)}) rotate(${f1(f.rot)})`);
      E.flag.setAttribute('opacity', f3(f.op));
    }

    // ---- The score box at the top ----
    const mctx = document.createElement('canvas').getContext('2d');
    // At the goal, Goooal! with the reward under it. A small window has one line: Goooal! first (naming), then the reward.
    function syncBug(small) {
      const main = !scored ? t('of', { n: S.count, goal: S.goal }) : G.prizeOn || naming || small ? t('finalDrive.goalWord') : C.reward();
      const prize = scored && G.prizeOn && !small ? C.reward() : '';
      const fs = scored ? G.fsGoal : G.fs, fam = getComputedStyle(document.body).fontFamily;
      const padX = fs * .42;
      mctx.font = `800 ${fs}px ${fam}`;
      const wMain = mctx.measureText(main).width;
      let wPrize = 0;
      if (prize) { mctx.font = `700 ${G.fsPrize}px ${fam}`; wPrize = mctx.measureText(prize).width; }
      const bw = Math.min(G.maxPillW, Math.max(wMain, wPrize) * 1.04 + 2 * padX + 4);
      const lineH = Math.round(fs * 1.18), prizeH = Math.round(G.fsPrize * 1.3);
      bug.style.top = f1(G.pad) + 'px';
      bug.style.width = f1(bw) + 'px';
      bug.style.padding = `${f1(fs * .06)}px 0 ${f1(prize ? fs * .14 : fs * .06)}px`;
      bug.style.borderRadius = f1(Math.min(lineH * .38, 26)) + 'px';
      bug.classList.toggle('goal', scored);
      if (!scored) bug.classList.remove('slam');   // Back or Play again stops the slam at once
      countEl.textContent = main;
      countEl.style.width = f1(bw - 2 * padX) + 'px'; countEl.style.height = lineH + 'px'; countEl.style.lineHeight = lineH + 'px';
      G.countFs = C.fit(countEl, fs, 9);
      let f = scored && !G.prizeOn && !naming && !small ? G.countFs : 99;
      prizeEl.hidden = !prize;
      if (prize) {
        prizeEl.textContent = prize;
        prizeEl.style.width = f1(bw - 2 * padX) + 'px'; prizeEl.style.height = prizeH + 'px'; prizeEl.style.lineHeight = prizeH + 'px';
        f = C.fit(prizeEl, G.fsPrize, 9);
      }
      // Too long for the box: the shell's banner has it.
      if (f < 11) { syncBug(true); return; }
      bug.style.visibility = small && !naming ? 'hidden' : '';
      C.banner(!!small);
    }

    // ---- Layout ----
    function layout(w, hh) {
      G.W = w; G.H = hh; G.cx = w / 2;
      const m = Math.min(w, hh);
      G.pad = clamp(m * .03, 4, 18);
      G.fs = clamp(Math.min(hh * .105, w * .15), 11, 96);
      G.fsGoal = Math.min(G.fs * 1.22, 112);
      G.fsPrize = clamp(G.fs * .52, 12, 54);
      G.prizeOn = hh >= 200 && w >= 280;
      const pillGoalH = G.fsGoal * 1.18 + G.fsGoal * .12 + (G.prizeOn ? G.fsPrize * 1.3 + G.fsGoal * .08 : 0) + 4;
      G.top = G.pad + pillGoalH + G.pad * .5;
      G.maxPillW = w - 2 * G.pad;
      const gY = hh - Math.max(G.pad * 1.4, hh * .055);
      let hy = clamp(hh * .4, G.top + hh * .06, hh * .56);
      const Fw = .78 * w * Z_END / (2 * GW);
      const Fc = (hy + (gY - hy) * ZB / Z_END - G.top - hh * .03) * Z_END / GH;
      let F = Math.max(20, Math.min(Fw, Fc)), h = (gY - hy) * ZB / F;
      if (h < .7) { h = .7; F = (gY - hy) * ZB / h; }
      if (h > 3) { h = 3; hy = gY - F * h / ZB; }
      G.F = F; G.h = h; G.hy = hy; G.gY = gY;
      // The stands: as tall as they can be without reaching the score box at the goal.
      const zsEnd = STANDZ - C2, Hs = clamp(h + (hy - G.top - 2) * zsEnd / F, 1.1, 4.2);
      const rebuild = !E.stands || Math.abs((G.Hs || 0) - Hs) > .05;
      G.Hs = Hs;
      if (!svg.firstChild) build(); else if (rebuild) buildStands();
      // Clouds in the sky, on either side of the score box.
      const skyMid = (G.top + hy) / 2, cs = clamp(m * .0018, .3, 1.6);
      const cloud = (x, y, k) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${f3(k)})"><path d="M-60,10 Q-62,-12 -38,-14 Q-30,-38 -4,-32 Q12,-50 34,-30 Q62,-30 60,-4 Q74,10 56,14 Z" fill="var(--cloud)" opacity=".92"/></g>`;
      E.clouds.innerHTML = skyMid > G.top - 10 ? cloud(w * .14, Math.max(G.top * .5, skyMid - 10 * cs), cs) + cloud(w * .86, Math.max(G.top * .45, skyMid - 24 * cs), cs * .8) : '';
      snap();
    }

    // ---- Putting everything where the count says ----
    function restFor(k) {
      if (k >= S.goal) return { cam: C2, bx: NET_REST[0], by: NET_REST[1], bz: NET_REST[2] };
      const c = camFor(k);
      return { cam: c, bx: 0, by: RB, bz: c + ZB };
    }
    function snap() {
      stopAll();
      const r = restFor(S.count);
      Object.assign(D, r, { spin: 0 });
      scored = S.count >= S.goal; naming = false;
      setPose(moodFor(S.count), 7, true);
      syncBug();
      D.led = scored ? 1 : 0;
      showHeld();
      draw(performance.now());
      if (scored) C.showAgain(0);
      if (!S.rm) wake();
    }
    // The goal's still picture: in Reduce motion, a few bits of confetti sit still in the sky.
    function showHeld() {
      E.fx.innerHTML = '';
      if (!(scored && S.rm)) return;
      const r = C.rng(3), m = Math.min(G.W, G.H), cols = ['#ff5a5f', '#ffd23f', '#3ec1d3', '#7bd389', '#b388eb', '#ff9f1c'];
      let out = '';
      for (let i = 0; i < 22; i++) {
        const x = G.W * (.06 + r() * .88), y = G.top + (G.hy - G.top) * r() * .9, sz = clamp(m * .016, 3, 14);
        if (Math.abs(x - G.cx) < G.maxPillW * .1 && y < G.top) continue;
        out += `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(sz)}" height="${f1(sz * 1.6)}" rx="${f1(sz * .2)}" fill="${cols[i % cols.length]}" transform="rotate(${Math.round(r() * 180)} ${f1(x)} ${f1(y)})"/>`;
      }
      E.fx.innerHTML = out;
    }

    // ---- One step forward: the sneaker kicks, the ball hops to the next line, and the camera follows ----
    function kickShoe(big) {
      if (S.rm) return 0;
      const bp = proj(0, RB, D.cam + ZB), r = bp[2] * RB;
      E.shoe.style.display = '';
      E.shoe.setAttribute('transform', `translate(${f1(bp[0])} ${f1(bp[1])}) scale(${f3(r)})`);
      const dur = big ? 620 : 360;
      const kf = big
        ? [{ transform: 'translate(-2.2px, 3.4px) rotate(46deg)', opacity: 0 }, { transform: 'translate(-2.8px, 2.2px) rotate(52deg)', opacity: 1, offset: .45 },
          { transform: 'translate(-.78px, .72px) rotate(-14deg)', opacity: 1, offset: .72 }, { transform: 'translate(.2px, -.3px) rotate(-38deg)', opacity: 0 }]
        : [{ transform: 'translate(-1.8px, 2.8px) rotate(36deg)', opacity: 0 }, { transform: 'translate(-2px, 1.6px) rotate(30deg)', opacity: 1, offset: .32 },
          { transform: 'translate(-.78px, .72px) rotate(-12deg)', opacity: 1, offset: .58 }, { transform: 'translate(-.1px, .05px) rotate(-30deg)', opacity: 0 }];
      E.shoeIn.getAnimations().forEach(a => a.cancel());
      const a = an(E.shoeIn, kf, { duration: dur, easing: 'cubic-bezier(.4,0,.6,1)' });
      a.finished.then(() => { E.shoe.style.display = 'none'; }, () => {});
      return big ? dur * .72 : dur * .56;
    }
    function stepAnim() {
      const k = S.count, r = restFor(k);
      scored = false; syncBug();
      setPose(moodFor(k), 6);
      if (S.rm) { tweens.clear(); D.flag = null; Object.assign(D, r); thump(false); draw(performance.now()); C.busy(100); return; }
      tweens.clear(); D.flag = null; D.bulge = 0;
      const hit = kickShoe(false);
      const from = { cam: D.cam, bx: D.bx, by: D.by, bz: D.bz, spin: D.spin };
      const hop = clamp(gap() * .32, .14, .7);
      // A football tumbles end over end and lands lying flat. A soccer ball just rolls.
      const spinTo = ballKind === 'football' ? Math.ceil((from.spin + 200) / 360) * 360 : from.spin + 300;
      later(hit, () => { thump(false); ooh(k / S.goal); cheer(k / S.goal); });
      tw(520, (e, l) => { D.bz = lerp(from.bz, r.bz, e); D.bx = lerp(from.bx, 0, e); D.by = lerp(from.by, RB, l) + hop * Math.sin(Math.PI * l); D.spin = lerp(from.spin, spinTo, e); }, { delay: hit, ease: C.ease.out });
      tw(640, e => { D.cam = lerp(from.cam, r.cam, e); }, { delay: hit + 60, ease: C.ease.inOut });
      C.busy(hit + 760);
    }
    // A few fans pop up for each step. More of them near the goal.
    function cheer(p) {
      if (S.rm || !E.cols) return;
      const r = C.rng(S.count * 13 + 1), n = Math.round(4 + p * 14);
      for (let i = 0; i < n; i++) {
        const c = E.cols[Math.floor(r() * E.cols.length)];
        an(c, [{ transform: 'translateY(0)' }, { transform: 'translateY(-.16px)' }, { transform: 'translateY(0)' }], { duration: 420, delay: r() * 200, easing: 'ease-out' });
      }
    }

    // ---- Back one step: the penalty flag ----
    function backAnim(fromGoal) {
      const k = S.count, r = restFor(k);
      const z0 = fromGoal ? lineZ(S.goal - 1) + .5 : D.bz;
      scored = false; syncBug();
      E.fx.innerHTML = '';
      setPose(moodFor(k), 6);
      D.led = 0;
      whistle(false);
      if (S.rm) {
        tweens.clear(); Object.assign(D, r);
        D.flag = { x: .62, y: .02, z: z0 + .12, rot: 8, op: 1 };
        draw(performance.now());
        later(1000, () => { D.flag = null; draw(performance.now()); });
        C.busy(100);
        return;
      }
      tweens.clear();
      const from = { cam: D.cam, bx: D.bx, by: D.by, bz: D.bz, spin: D.spin, bulge: D.bulge };
      // The flag flies in from the side and lands by the ball.
      D.flag = { x: 2.8, y: 1.9, z: z0 + .7, rot: 0, op: 1 };
      tw(560, (e, l) => { if (!D.flag) return; D.flag.x = lerp(2.8, .62, e); D.flag.z = lerp(z0 + .7, z0 + .12, e); D.flag.y = lerp(1.9, .02, l * l) + .6 * Math.sin(Math.PI * l) * (1 - l); D.flag.rot = 8 + 352 * e; }, { ease: C.ease.out });
      if (fromGoal) {
        // No goal after all: the ball pops back out of the net to the spot.
        tw(700, (e, l) => { D.bz = lerp(from.bz, r.bz, e); D.bx = lerp(from.bx, 0, e); D.by = lerp(from.by, RB, l) + .9 * Math.sin(Math.PI * l); D.spin = from.spin - 400 * e; D.bulge = from.bulge * (1 - e); }, { delay: 200, ease: C.ease.inOut });
        tw(800, e => { D.cam = lerp(from.cam, r.cam, e); }, { delay: 200, ease: C.ease.inOut });
      } else {
        const spinTo = ballKind === 'football' ? Math.floor((from.spin - 200) / 360) * 360 : from.spin - 300;
        tw(620, e => { D.cam = lerp(from.cam, r.cam, e); D.bz = lerp(from.bz, r.bz, e); D.bx = lerp(from.bx, 0, e); D.by = lerp(from.by, RB, e); D.spin = lerp(from.spin, spinTo, e); }, { delay: 300, ease: C.ease.inOut });
      }
      later(1500, () => { if (!D.flag) return; tw(300, e => { if (D.flag) D.flag.op = 1 - e; }, { done: () => { D.flag = null; } }); });
      C.busy(fromGoal ? 1050 : 960);
    }

    // ---- The goal ----
    const slam = () => { bug.classList.remove('slam'); void bug.offsetWidth; bug.classList.add('slam'); };
    const bez = (a, b, c, d, k) => { const u = 1 - k; return u * u * u * a + 3 * u * u * k * b + 3 * u * k * k * c + k * k * k * d; };
    function finale() {
      scored = naming = false; syncBug();
      if (S.rm) {
        D.flag = null; Object.assign(D, restFor(S.goal));
        scored = true; setPose('happy', 7, true); syncBug(); D.led = 1; showHeld();
        draw(performance.now()); roar(); C.showAgain(0); C.busy(100);
        return;
      }
      tweens.clear(); D.flag = null;
      C.busy(5400);
      setPose('wall', 8);
      const hit = kickShoe(true);
      const z0 = D.bz, cam0 = D.cam, sp0 = D.spin;
      const A = [0, RB, z0], B1 = [-1.7, 1.3, z0 + .9], B2 = [1.0, 1.95, GOALZ - .4], B3 = [1.72, 1.1, GOALZ + .5];
      const FLY = 820;
      later(hit, () => { thump(true); snd.noise({ type: 'highpass', freq: 2400, dur: .5, attack: .05, vol: .025 }); });
      // The ball curls: out to the left, where the goalie dives, then back into the top right corner.
      tw(FLY, (e, l) => {
        D.bx = bez(A[0], B1[0], B2[0], B3[0], l); D.by = bez(A[1], B1[1], B2[1], B3[1], l); D.bz = bez(A[2], B1[2], B2[2], B3[2], l); D.spin = sp0 + 900 * l;
      }, { delay: hit, ease: k => 1 - Math.pow(1 - k, 1.6) });
      tw(1150, e => { D.cam = lerp(cam0, C2, e); }, { delay: hit + 80, ease: C.ease.inOut });
      later(Math.max(0, hit - 40), () => setPose('dive', 11));
      later(hit + FLY, () => {
        // In! The net bulges, and the ball drops to the floor of the goal.
        snd.noise({ type: 'bandpass', freq: 1500, q: .6, dur: .35, vol: .08 });
        tw(1300, (e, l) => { D.bulge = .75 * Math.exp(-l * 4) * Math.cos(l * 11); }, { ease: C.ease.lin, done: () => { D.bulge = 0; } });
        const bx = D.bx, by = D.by, bz = D.bz;
        tw(520, (e, l) => { D.bx = lerp(bx, NET_REST[0], l); D.bz = lerp(bz, NET_REST[2], e); D.by = Math.max(RB, lerp(by, RB, l * l) + .25 * Math.sin(Math.PI * Math.min(1, l * 1.3)) * (1 - l)); D.spin += 4; }, { ease: C.ease.lin });
        scored = naming = true; syncBug(); slam();
        roar();
        tw(1800, (e, l) => { D.led = (Math.floor(l * 9) % 2) ? .35 : 1; }, { ease: C.ease.lin, done: () => { D.led = 1; } });
        wave(); flashes();
        setPose('sprawl', 5);
      });
      later(hit + FLY + 700, () => setPose('happy', 4));
      later(hit + FLY + 1150, () => squirt());
      later(hit + FLY + 1500, () => { naming = false; syncBug(); if (!G.prizeOn) slam(); C.showAgain(G.prizeOn ? 0 : 400); });
    }
    // The crowd does the wave, left to right, twice.
    function wave() {
      if (!E.cols || S.rm) return;
      const n = E.cols.length;
      E.cols.forEach((c, i) => an(c, [{ transform: 'translateY(0)' }, { transform: 'translateY(-.22px)', offset: .35 }, { transform: 'translateY(0)' }],
        { duration: 520, delay: i / n * 900, iterations: 2, easing: 'ease-in-out' }));
    }
    // Cameras flash in the stands.
    function flashes() {
      if (!E.flashes || S.rm || !E.rows.length) return;
      const r = C.rng(91);
      let out = '';
      for (let i = 0; i < 26; i++) {
        const x = (r() - .5) * 18, y = E.rows[Math.floor(r() * E.rows.length)] - .1;
        out += `<path d="M${f3(x)},${f3(y - .14)} L${f3(x + .035)},${f3(y - .035)} L${f3(x + .14)},${f3(y)} L${f3(x + .035)},${f3(y + .035)} L${f3(x)},${f3(y + .14)} L${f3(x - .035)},${f3(y + .035)} L${f3(x - .14)},${f3(y)} L${f3(x - .035)},${f3(y - .035)} Z" fill="#fff" opacity="0"/>`;
      }
      E.flashes.innerHTML = out;
      [...E.flashes.children].forEach((f, i) => an(f, [{ opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 0 }], { duration: 380, delay: r() * 1600, iterations: 2 }));
      later(2600, () => { E.flashes.innerHTML = ''; });
    }
    // So happy it squirts rainbow confetti instead of ink.
    function squirt() {
      if (S.rm) return;
      const o = proj(poseCur.dx, 1.45, GOALZ), m = Math.min(G.W, G.H), r = C.rng(17);
      const cols = ['#ff5a5f', '#ffd23f', '#3ec1d3', '#7bd389', '#b388eb', '#ff9f1c', '#ff7eb6', '#ffffff'];
      snd.noise({ type: 'bandpass', freq: 700, q: 1.2, dur: .3, vol: .06 });
      snd.tone({ f: 330, f2: 990, dur: .3, vol: .06, type: 'triangle' });
      [0, 1, 2, 3, 4].forEach(i => snd.tone({ f: 1046.5 * Math.pow(1.122, i), dur: .22, vol: .03, at: .25 + i * .07, type: 'triangle' }));
      const puff = el('circle', { cx: f1(o[0]), cy: f1(o[1]), r: f1(m * .05), fill: '#fff', opacity: '.8' });
      E.fx.appendChild(puff);
      an(puff, [{ transform: 'scale(.2)', opacity: .9 }, { transform: 'scale(1.6)', opacity: 0 }], { duration: 600, easing: 'ease-out' }).finished.then(() => puff.remove(), () => {});
      puff.style.transformBox = 'fill-box'; puff.style.transformOrigin = 'center';
      for (let i = 0; i < 70; i++) {
        const sz = clamp(m * (.012 + r() * .012), 3, 18), c = cols[i % cols.length];
        const piece = el('rect', { x: f1(o[0] - sz / 2), y: f1(o[1] - sz), width: f1(sz), height: f1(sz * 1.6), rx: f1(sz * .2), fill: c });
        E.fx.appendChild(piece);
        piece.style.transformBox = 'fill-box'; piece.style.transformOrigin = 'center';
        const ang = rad(-90 + (r() - .5) * 150), v = m * (.35 + r() * .45);
        const px = Math.cos(ang) * v, py = Math.sin(ang) * v;
        const fall = (G.H - o[1]) * (.55 + r() * .4);
        const rot = (r() - .5) * 1440;
        an(piece, [
          { transform: 'translate(0px, 0px) rotate(0deg)', opacity: 1 },
          { transform: `translate(${f1(px)}px, ${f1(py)}px) rotate(${f1(rot * .3)}deg)`, opacity: 1, offset: .3, easing: 'cubic-bezier(.3,0,.7,1)' },
          { transform: `translate(${f1(px * 1.4 + (r() - .5) * m * .2)}px, ${f1(fall * .8)}px) rotate(${f1(rot * .8)}deg)`, opacity: 1, offset: .78 },
          { transform: `translate(${f1(px * 1.5 + (r() - .5) * m * .2)}px, ${f1(fall)}px) rotate(${f1(rot)}deg)`, opacity: 0 }
        ], { duration: 1600 + r() * 700, easing: 'cubic-bezier(.15,.6,.4,1)' }).finished.then(() => piece.remove(), () => {});
      }
    }

    // ---- Play again: the goalie tosses the ball back to the middle of the field ----
    function againAnim() {
      scored = false; syncBug();
      E.fx.innerHTML = '';
      D.led = 0;
      const r = restFor(0);
      if (S.rm) { tweens.clear(); D.flag = null; Object.assign(D, r); D.bulge = 0; setPose('relaxed', 7, true); draw(performance.now()); whistle(true); C.busy(100); return; }
      tweens.clear(); D.flag = null;
      setPose('throw', 9);
      const from = { cam: D.cam, bx: D.bx, by: D.by, bz: D.bz, spin: D.spin };
      const A = [from.bx, from.by, from.bz], B1 = [1.2, 2.7, GOALZ - 2], B2 = [.3, 1.9, ZB + 2.5], B3 = [0, RB, ZB];
      snd.noise({ type: 'bandpass', freq: 500, q: .7, dur: .9, attack: .2, vol: .03 });
      const spinTo = Math.floor((from.spin - 400) / 360) * 360;
      tw(1150, (e, l) => { D.bx = bez(A[0], B1[0], B2[0], B3[0], e); D.by = bez(A[1], B1[1], B2[1], B3[1], e); D.bz = bez(A[2], B1[2], B2[2], B3[2], e); D.spin = lerp(from.spin, spinTo, e); }, { delay: 250, ease: C.ease.inOut });
      tw(1250, e => { D.cam = lerp(from.cam, 0, e); }, { delay: 200, ease: C.ease.inOut });
      later(700, () => setPose('relaxed', 4));
      later(1450, () => whistle(true));
      C.busy(1550);
    }

    return {
      round() { ballKind = C.opt('ball'); },
      layout,
      render(o) {
        if (o.reason === 'again') { againAnim(); return; }
        if (o.instant || o.dir === 0) { snap(); return; }
        if (o.dir > 0 && o.to === S.goal) { finale(); return; }
        if (o.dir < 0) { backAnim(o.from === S.goal); return; }
        stepAnim();
      },
      bump(dir) {
        if (dir > 0 && scored && !S.rm) {
          wave(); setPose('happy', 4); slam();
          snd.noise({ type: 'bandpass', freq: 900, q: .5, dur: 1.2, attack: .15, vol: .05 });
          C.busy(600);
        }
      },
      theme() { draw(performance.now()); },
      motion() { snap(); },
      state() {
        if (!G.F) return null;
        const r = restFor(S.count);
        return {
          cam: r2(D.cam), camRest: r2(r.cam), bx: r2(D.bx), by: r2(D.by), bz: r2(D.bz), bzRest: r2(r.bz), goalZ: GOALZ, scored, pose: poseName,
          ball: ballKind, ahead: G.ahead, rb: r1(G.ballPx ? G.ballPx.r : 0), countFs: r1(G.countFs || 0), F: r1(G.F), h: r2(G.h),
          hy: r1(G.hy), top: r1(G.top), goalBox: G.goalBox ? G.goalBox.flat().map(r1) : null, flag: !!D.flag, prize: !prizeEl.hidden, Hs: r2(G.Hs)
        };
      }
    };
  }
});
