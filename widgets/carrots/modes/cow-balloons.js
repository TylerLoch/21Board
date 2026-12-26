/*
 * Cow balloons.
 * A cow stands in her meadow, tied to a stake. Faint dashed balloons above her show how many steps are left.
 * Each tap, a real balloon floats up and ties onto her harness. She gets lighter: first a smile, then her hooves
 * leave the grass and she bobs on her rope. One step left, a gold star balloon waits and she says "Moo?".
 * The goal: the star ties on, the stake pops out of the ground, and "Mooo!" The window rides up with her, past the
 * barn, the clouds, and a very surprised bird, into the night. Then the moon rolls in under her, she plants her
 * stake, and she lands with a puff of moon dust. The Earth hangs in the sky behind her. Over the moon!
 * The camera follows her up, so a short window still has room for the trip, and the trip ends somewhere.
 * Again: she floats home on a parachute. A tap at the goal sends a shooting star.
 */
Carrots.mode({
  key: 'cow-balloons',
  css: `
    /* ---- Cow balloons ---- */
    :root {
      --hill-1: #b9e695; --hill-2: #9ad57a; --grass-1: #a6e07c; --grass-2: #86cf63; --tuft: #5aae45;
      --fence: #d2a46c; --fence-2: #a97b47; --barn: #e0574d; --barn-2: #b9443b; --roof: #7b4a3c; --trim: #fff8ee;
      --leaf: #5cbf5a; --leaf-2: #49a64a; --trunk: #9a6a42; --cloud: #ffffff; --row-text: #1c4a1b;
      --moon-1: #f4ecd2; --moon-2: #e2d6ad; --crater: #d3c493; --moon-text: #463a60; --dust: #efe6c7;
      --cow: #ffffff; --cow-shade: #e9e7f0; --cow-line: #3a3346; --spot: #2a2733; --pink: #ffb5c4; --pink-2: #e98aa0;
      --string: #707488; --ghost: #59718f; --dirt: #9a6b3f;
      --say-bg: #ffffff; --say-line: #c7d3e0; --say-text: #2f2a3a;
    }
    :root[data-dark="1"] {
      --hill-1: #2e5b47; --hill-2: #274e3d; --grass-1: #35703f; --grass-2: #2b5d34; --tuft: #234f2b;
      --fence: #8c6b49; --fence-2: #6c5136; --barn: #a8463e; --barn-2: #873831; --roof: #4b2f27; --trim: #e9dfcf;
      --leaf: #2f7a43; --leaf-2: #276737; --trunk: #6b4a2f; --cloud: #c7cfe6; --row-text: #ecf9e0;
      --moon-1: #ebe2c2; --moon-2: #d3c79c; --crater: #c3b583; --moon-text: #3a3050; --dust: #e2d8b5;
      --cow: #fbfbfd; --cow-shade: #dcdae6; --cow-line: #2a2433; --spot: #26232e; --pink: #f7a9b9; --pink-2: #d97b92;
      --string: #b3b8cc; --ghost: #a9bde0; --dirt: #7a5634;
      --say-bg: #2d3452; --say-line: #56638f; --say-text: #f4f6ff;
    }
    #win { background: #7cc8ff; }
    [data-dark="1"] #win { background: #1d3260; }
    #art, #fx { position: absolute; left: 0; top: 0; width: 100%; height: 100%; pointer-events: none; overflow: hidden; }
    #fx { z-index: 20; }
    #row { position: absolute; left: 0; right: 0; z-index: 21; display: flex; align-items: center; justify-content: center; pointer-events: none; }
    #count, #words {
      box-sizing: border-box; height: 100%; display: flex; align-items: center; justify-content: center; text-align: center;
      overflow: hidden; font-weight: 850; color: var(--row-text); letter-spacing: -.01em;
    }
    #count { white-space: nowrap; font-variant-numeric: tabular-nums; }
    #words { line-height: 1.04; overflow-wrap: normal; word-break: normal; text-wrap: balance; }
    #win.onmoon #count, #win.onmoon #words { color: var(--moon-text); }
    #words.pop { animation: wordsIn .6s cubic-bezier(.2, .9, .3, 1.3) both; }
    @keyframes wordsIn { from { opacity: 0; transform: scale(.55); } to { opacity: 1; transform: none; } }
    #say {
      position: absolute; z-index: 22; box-sizing: border-box; white-space: nowrap; pointer-events: none;
      background: var(--say-bg); color: var(--say-text); border: 2px solid var(--say-line); border-radius: 999px;
      font-weight: 850; font-style: italic; padding: .12em .55em .16em; line-height: 1.2; box-shadow: 0 2px 6px rgba(0, 0, 0, .12);
    }
    #say::after {
      content: ""; position: absolute; top: 50%; width: .5em; height: .5em; background: var(--say-bg);
      border: 2px solid var(--say-line); border-top: 0; border-right: 0; transform: translateY(-50%) rotate(45deg); left: -.3em;
    }
    #say.left::after { left: auto; right: -.3em; transform: translateY(-50%) rotate(225deg); }
    #big {
      position: absolute; z-index: 23; left: 0; right: 0; display: flex; align-items: center; justify-content: center;
      white-space: nowrap; font-weight: 900; color: #fff; pointer-events: none; letter-spacing: -.01em;
      text-shadow: 0 .04em 0 #3a2f5c, 0 -.03em 0 #3a2f5c, .04em 0 0 #3a2f5c, -.04em 0 0 #3a2f5c, 0 .1em .12em rgba(0, 0, 0, .3);
    }
    #big.pop { animation: bigIn .45s cubic-bezier(.2, .9, .3, 1.4) both; }
    @keyframes bigIn { from { opacity: 0; transform: scale(.4) rotate(-6deg); } to { opacity: 1; transform: none; } }
    #say[hidden], #big[hidden], #count[hidden], #words[hidden] { display: none; }
  
    /* Idle life. Reduce motion stops all of it. */
    #bunch { transform-box: view-box; transform-origin: 0 0; animation: sway 4.6s ease-in-out infinite; }
    @keyframes sway { 0%, 100% { transform: rotate(-1.6deg); } 50% { transform: rotate(1.6deg); } }
    .blink { transform-box: fill-box; transform-origin: center; animation: blink 5s infinite; }
    @keyframes blink { 0%, 93%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.1); } }
    #tail { transform-box: fill-box; transform-origin: 100% 0%; animation: swish 3.2s ease-in-out infinite; }
    @keyframes swish { 0%, 100% { transform: rotate(-6deg); } 50% { transform: rotate(10deg); } }
    #cowBody.strain { transform-box: fill-box; transform-origin: 50% 100%; animation: strain 2.2s infinite; }
    @keyframes strain { 0%, 70%, 100% { transform: none; } 74% { transform: rotate(-1.4deg); } 78% { transform: rotate(1.4deg); } 82% { transform: rotate(-1deg); } 86% { transform: rotate(.6deg); } 90% { transform: none; } }
    #stakeWig.wiggle { transform-box: fill-box; transform-origin: 50% 100%; animation: wig 1.1s ease-in-out infinite; }
    @keyframes wig { 0%, 100% { transform: rotate(-4deg); } 50% { transform: rotate(4deg); } }
    #cowBob.bob { animation: bob 3.6s ease-in-out infinite; }
    @keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
    .tw { transform-box: fill-box; transform-origin: center; animation: tw 2.6s ease-in-out infinite; }
    @keyframes tw { 0%, 100% { opacity: .35; transform: scale(.6); } 50% { opacity: 1; transform: scale(1); } }
    .wing { transform-box: fill-box; transform-origin: 20% 90%; animation: flap .22s ease-in-out infinite alternate; }
    @keyframes flap { from { transform: rotate(-30deg); } to { transform: rotate(28deg); } }
    body.rm #bunch, body.rm .blink, body.rm #tail, body.rm #cowBody.strain, body.rm #stakeWig.wiggle, body.rm #cowBob.bob, body.rm .tw, body.rm .wing { animation: none; }
  `,
  html: `
    <svg id="art" aria-hidden="true"></svg>
    <svg id="fx" aria-hidden="true"></svg>
    <div id="say" hidden></div>
    <div id="big" hidden></div>
    <div id="row"><div id="count"></div><div id="words" hidden></div></div>
  `,
  start(C) {
    'use strict';
    const { S, t, s: svgEl, clamp, sleep } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), art = $('art'), fx = $('fx'), row = $('row'), countEl = $('count'), wordsEl = $('words'), say = $('say'), big = $('big');
    const n1 = v => Math.round(v * 10) / 10;
    const lerp = (a, b, k) => a + (b - a) * k;
    const sm = (u, a, b) => { const x = clamp((u - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
    const lin = (u, a, b) => clamp((u - a) / (b - a), 0, 1);
    const easeOut = k => 1 - Math.pow(1 - k, 3);

    // ---- The cow, in her own units: hooves on the ground at y = 0, facing right. ----
    const KNOT = [-8, -90];          // where the balloon strings tie onto her harness
    const BELL = [54, -44];          // where her rope ties onto her bell
    const STAKE_X = 104, TIE_Y = -13, MAX_LIFT = 40, STRING = 40;
    const ROPE = Math.hypot(STAKE_X - BELL[0], TIE_Y - (BELL[1] - MAX_LIFT));
    const COW_X0 = -82, COW_X1 = 112;
    const COLORS = ['#ff5a5f', '#ffb020', '#36c26a', '#3b8eea', '#a463f2', '#ff7eb6', '#1fbfbf', '#ff8a3d'];
    // The trip, in ms: the star ties on, the stake pops, up past the clouds, the moon rolls in, she lands.
    const T_STAR = 650, T_POP = 900, T_OFF = 2700, T_BAND0 = 2650, T_BAND1 = 3300, T_DESC = 3150, T_LAND = 4050, T_END = 4500;
    const SKY = {
      light: [['#7cc8ff', '#d6f0ff'], ['#7466cc', '#ffb48c'], ['#232a6e', '#4c4196']],
      dark: [['#1d3260', '#3b5689'], ['#2a245e', '#6a4678'], ['#070b24', '#181c47']]
    };

    // naming: Over the moon! comes first, and then the reward. now() changes with each step and each redraw.
    let G = { w: 0, h: 0 }, SL = null, E = {}, naming = false, turn = 0, mode = 'ground', cur = null, face = '';
    const now = () => C.gen() + '.' + turn;
    const active = new Set();

    // ---- Balloon slots: a bunch that grows from the middle out. The last step's balloon is a gold star on top. ----
    function makeSlots(goal) {
      const n = goal - 1, r = clamp(Math.sqrt(6032 / n), 13, 27), d = r * 1.72, a = 80, b = 60;
      const pts = [];
      for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) {
        const x = (i + (j & 1 ? .5 : 0)) * d, y = j * d * .87;
        pts.push({ x, y, m: (x / a) ** 2 + (y / b) ** 2 + y * 1e-4 + x * 1e-7 });
      }
      pts.sort((p, q) => p.m - q.m);
      const pick = pts.slice(0, n);
      const yMax = Math.max(...pick.map(p => p.y)), yMin = Math.min(...pick.map(p => p.y));
      const dy = -STRING - (yMax + 1.22 * r);
      pick.forEach(p => { p.y += dy; });
      const R = Math.max(r * 1.3, 21);
      const star = { x: 0, y: yMin + dy - r * .85 - R * .45, R };
      const xs = pick.map(p => Math.abs(p.x));
      const half = Math.max(R, (xs.length ? Math.max(...xs) : 0) + r);
      return { n, r, pts: pick, star, top: star.y - R, left: -half, right: half };
    }

    // ---- Pictures ----
    function balloonPath(r) {
      return `M0,${n1(-1.15 * r)} C${n1(.62 * r)},${n1(-1.15 * r)} ${n1(r)},${n1(-.62 * r)} ${n1(r)},${n1(-.1 * r)} C${n1(r)},${n1(.55 * r)} ${n1(.45 * r)},${n1(r)} 0,${n1(1.12 * r)} C${n1(-.45 * r)},${n1(r)} ${n1(-r)},${n1(.55 * r)} ${n1(-r)},${n1(-.1 * r)} C${n1(-r)},${n1(-.62 * r)} ${n1(-.62 * r)},${n1(-1.15 * r)} 0,${n1(-1.15 * r)}Z`;
    }
    function starPath(R) {
      let d = '';
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? R * .5 : R; d += (i ? 'L' : 'M') + n1(Math.cos(a) * rr) + ',' + n1(Math.sin(a) * rr); }
      return d + 'Z';
    }
    // A string from a balloon's knot down to her harness, drawn in the balloon's own place.
    const stringPath = (x, y, from) => `M0,${n1(from)} Q${n1(-x * .35 + (x > 0 ? 4 : -4))},${n1(from + (-y - from) * .55)} ${n1(-x)},${n1(-y)}`;
    function balloonSvg(i, p, r) {
      const col = COLORS[i % COLORS.length], bp = balloonPath(r);
      return `<g class="bl" data-i="${i}" transform="translate(${n1(p.x)} ${n1(p.y)})" style="display:none"><g class="blIn">
        <path d="${stringPath(p.x, p.y, 1.24 * r)}" stroke="var(--string)" stroke-width="1.3" fill="none"/>
        <path d="M${n1(-.13 * r)},${n1(1.26 * r)} L${n1(.13 * r)},${n1(1.26 * r)} L0,${n1(1.08 * r)}Z" fill="${col}"/>
        <path d="${bp}" fill="${col}" stroke="rgba(0,0,0,.2)" stroke-width="1.4"/>
        <path d="M${n1(-.78 * r)},${n1(.2 * r)} C${n1(-.6 * r)},${n1(.8 * r)} ${n1(.4 * r)},${n1(.95 * r)} ${n1(.8 * r)},${n1(.3 * r)} C${n1(.5 * r)},${n1(.75 * r)} ${n1(-.4 * r)},${n1(.8 * r)} ${n1(-.78 * r)},${n1(.2 * r)}Z" fill="#000" opacity=".1"/>
        <ellipse cx="${n1(-.38 * r)}" cy="${n1(-.5 * r)}" rx="${n1(.17 * r)}" ry="${n1(.32 * r)}" fill="#fff" opacity=".6" transform="rotate(28 ${n1(-.38 * r)} ${n1(-.5 * r)})"/>
      </g></g>`;
    }
    // A dashed outline for each balloon still to come. Tiny ones get a thin solid line, so the bunch never reads as a mesh.
    const ghostLine = () => SL.r * G.k >= 13 ? 'stroke-width="1.6" stroke-dasharray="5 4"' : `stroke-width="${n1(1 / G.k)}"`;
    function ghostSvg(i, p, r) {
      return `<path class="gh" data-i="${i}" d="${balloonPath(r)}" transform="translate(${n1(p.x)} ${n1(p.y)})" fill="var(--ghost)" fill-opacity=".1" stroke="var(--ghost)" ${ghostLine()} opacity=".55"/>`;
    }
    function starSvg(st) {
      const R = st.R;
      return `<g id="star" transform="translate(${n1(st.x)} ${n1(st.y)})" style="display:none"><g class="blIn">
          <path d="${stringPath(st.x, st.y, R * .62)}" stroke="var(--string)" stroke-width="1.3" fill="none"/>
          <path d="${starPath(R)}" fill="url(#gold)" stroke="#e39b00" stroke-width="${n1(R * .16)}" stroke-linejoin="round"/>
          <path d="${starPath(R * .62)}" fill="none" stroke="#fff3b8" stroke-width="${n1(R * .07)}" stroke-linejoin="round" opacity=".7"/>
          <ellipse cx="${n1(-R * .22)}" cy="${n1(-R * .3)}" rx="${n1(R * .12)}" ry="${n1(R * .24)}" fill="#fff" opacity=".75" transform="rotate(30 ${n1(-R * .22)} ${n1(-R * .3)})"/>
        </g></g>
        <path id="starGhost" d="${starPath(R)}" transform="translate(${n1(st.x)} ${n1(st.y)})" fill="#ffd34d" fill-opacity=".14" stroke="#d99a00" ${SL.r * G.k >= 13 ? 'stroke-width="1.8" stroke-dasharray="5 4"' : `stroke-width="${n1(1.2 / G.k)}"`} stroke-linejoin="round" opacity=".75"/>`;
    }
    function faceSvg(ex) {
      const ink = '#24212e';
      const eyeN = (x, up) => `<g class="blink"><ellipse cx="${x}" cy="-85" rx="4.4" ry="5.6" fill="${ink}"/><circle cx="${x + 1.5}" cy="${up ? -88.4 : -87}" r="1.8" fill="#fff"/></g>`;
      const eyeBig = x => `<g class="blink"><ellipse cx="${x}" cy="-86" rx="6" ry="7.2" fill="#fff" stroke="var(--cow-line)" stroke-width="1.5"/><circle cx="${x + .5}" cy="-87" r="3.4" fill="${ink}"/><circle cx="${x + 1.6}" cy="-88.4" r="1.1" fill="#fff"/></g>`;
      const eyeJoy = x => `<path d="M${x - 5.5},-83.5 Q${x},-91 ${x + 5.5},-83.5" stroke="${ink}" stroke-width="2.8" fill="none" stroke-linecap="round"/>`;
      const brows = lift => `<path d="M40,${-95 - lift} q6,-3 11,0 M61,${-95 - lift} q5,-3 11,0" stroke="${ink}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
      const blush = op => `<ellipse cx="35" cy="-73" rx="6" ry="3.6" fill="#ff7f9c" opacity="${op}"/><ellipse cx="77" cy="-73" rx="6" ry="3.6" fill="#ff7f9c" opacity="${op}"/>`;
      const smile = w => `<path d="M${56 - w},-56.5 Q56,${-56.5 + w * .7} ${56 + w},-56.5" stroke="#8a3a52" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
      const open = (w, hgt) => `<path d="M${56 - w},-57.5 Q56,${-57.5 + hgt} ${56 + w},-57.5 Z" fill="#8a3a52"/><path d="M${56 - w * .45},${-57.5 + hgt * .32} Q56,${-57.5 + hgt * .5} ${56 + w * .45},${-57.5 + hgt * .32}" stroke="#ff8fa6" stroke-width="${n1(hgt * .3)}" stroke-linecap="round" fill="none"/>`;
      switch (ex) {
        case 'calm': return eyeN(46) + eyeN(66) + blush(.35) + smile(5);
        case 'happy': return eyeN(46, 1) + eyeN(66, 1) + blush(.45) + smile(7);
        case 'excited': return brows(1) + eyeN(46, 1) + eyeN(66, 1) + blush(.6) + open(7, 9);
        case 'whoa': return brows(4) + eyeBig(46) + eyeBig(66) + blush(.5) + `<ellipse cx="56" cy="-55" rx="3.6" ry="4.4" fill="#8a3a52"/>`;
        case 'wow': return brows(3) + eyeBig(46) + eyeBig(66) + blush(.6) + open(8, 11);
        default: return eyeJoy(46) + eyeJoy(66) + blush(.75) + open(9, 12);
      }
    }
    function cowSvg() {
      const L = 'var(--cow-line)';
      const leg = (x, far) => `<g class="leg" data-x="${x}" data-far="${far ? 1 : 0}"><rect x="${x - 6.5}" y="-42" width="13" height="42" rx="6.5" fill="${far ? 'var(--cow-shade)' : 'var(--cow)'}" stroke="${L}" stroke-width="2"/><path d="M${x - 6.5},-9 h13 v3 a6.5,6.5 0 0 1 -6.5,6.5 h0 a6.5,6.5 0 0 1 -6.5,-6.5Z" fill="#4a3b3b"/></g>`;
      return `<defs>
          <clipPath id="bodyClip"><ellipse cx="-6" cy="-56" rx="56" ry="31"/></clipPath>
          <clipPath id="headClip"><ellipse cx="56" cy="-80" rx="27" ry="25"/></clipPath>
        </defs>
        <g id="legs">${leg(-28, 1)}${leg(30, 1)}${leg(-44, 0)}${leg(14, 0)}</g>
        <g id="tail"><path d="M-60,-70 C-74,-66 -79,-50 -74,-34" stroke="${L}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M-60,-70 C-74,-66 -79,-50 -74,-34" stroke="var(--cow)" stroke-width="3.6" fill="none" stroke-linecap="round"/><ellipse cx="-74" cy="-30" rx="5.5" ry="7.5" fill="var(--spot)"/></g>
        <g><ellipse cx="-16" cy="-26" rx="12" ry="7" fill="var(--pink)" stroke="${L}" stroke-width="1.6"/><path d="M-22,-21 v5 M-16,-20 v5.5 M-10,-21 v5" stroke="var(--pink-2)" stroke-width="3.2" stroke-linecap="round"/></g>
        <ellipse cx="-6" cy="-56" rx="56" ry="31" fill="var(--cow)" stroke="${L}" stroke-width="2.2"/>
        <g clip-path="url(#bodyClip)" fill="var(--spot)">
          <path d="M-52,-78 C-40,-92 -24,-84 -26,-70 C-28,-58 -44,-56 -50,-62 C-58,-68 -58,-72 -52,-78Z"/>
          <path d="M6,-52 C16,-60 30,-54 28,-42 C26,-32 12,-30 6,-36 C0,-42 0,-48 6,-52Z"/>
          <path d="M22,-86 C30,-90 40,-86 38,-78 C36,-72 26,-72 22,-76 C18,-80 18,-84 22,-86Z"/>
          <ellipse cx="-36" cy="-34" rx="9" ry="6"/>
        </g>
        <g clip-path="url(#bodyClip)"><rect x="-13" y="-90" width="10" height="70" fill="#ef4f5a"/><rect x="-13" y="-90" width="10" height="70" fill="none" stroke="#b8323c" stroke-width="1.2"/></g>
        <rect x="-14.5" y="-50" width="13" height="9" rx="2" fill="#ffd34d" stroke="#c98d00" stroke-width="1.3"/>
        <circle cx="${KNOT[0]}" cy="${KNOT[1]}" r="3.8" fill="none" stroke="#e3a400" stroke-width="2.4"/>
        <path d="M36,-55 Q54,-43 74,-55" stroke="#3b7bd6" stroke-width="5.5" fill="none" stroke-linecap="round"/>
        <ellipse cx="30" cy="-91" rx="12" ry="6.4" fill="var(--cow)" stroke="${L}" stroke-width="2" transform="rotate(-22 30 -91)"/>
        <ellipse cx="30.5" cy="-91" rx="7" ry="3.2" fill="var(--pink)" transform="rotate(-22 30 -91)"/>
        <ellipse cx="82" cy="-91" rx="12" ry="6.4" fill="var(--cow)" stroke="${L}" stroke-width="2" transform="rotate(22 82 -91)"/>
        <ellipse cx="81.5" cy="-91" rx="7" ry="3.2" fill="var(--pink)" transform="rotate(22 82 -91)"/>
        <path d="M42,-99 Q35,-109 39,-116 Q44,-108 49,-102Z" fill="#f6ead0" stroke="${L}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M70,-99 Q77,-109 73,-116 Q68,-108 63,-102Z" fill="#f6ead0" stroke="${L}" stroke-width="1.8" stroke-linejoin="round"/>
        <ellipse cx="56" cy="-80" rx="27" ry="25" fill="var(--cow)" stroke="${L}" stroke-width="2.2"/>
        <g clip-path="url(#headClip)"><path d="M60,-106 C76,-104 86,-92 80,-80 C74,-74 62,-78 60,-86 C58,-94 54,-104 60,-106Z" fill="var(--spot)"/></g>
        <path d="M50,-104 q4,-9 10,-3 q3,3 -1,6" stroke="var(--spot)" stroke-width="3.4" fill="none" stroke-linecap="round"/>
        <ellipse cx="56" cy="-63" rx="22" ry="13.5" fill="var(--pink)" stroke="${L}" stroke-width="2"/>
        <ellipse cx="48.5" cy="-64.5" rx="2.6" ry="3.6" fill="var(--pink-2)"/><ellipse cx="63.5" cy="-64.5" rx="2.6" ry="3.6" fill="var(--pink-2)"/>
        <g id="face"></g>
        <circle cx="${BELL[0]}" cy="${BELL[1] - 5}" r="6.5" fill="#ffc83d" stroke="#b67d00" stroke-width="1.6"/>
        <path d="M${BELL[0] - 4},${BELL[1] - 4} h8" stroke="#b67d00" stroke-width="1.6" stroke-linecap="round"/>
        <circle cx="${BELL[0]}" cy="${BELL[1] - 1}" r="1.6" fill="#7a5200"/>`;
    }
    function chuteSvg() {
      const cx = KNOT[0], cy = KNOT[1] - 78, w = 74;
      let o = '';
      const cols = ['#ff5a5f', '#fff7ee', '#ff5a5f', '#fff7ee'];
      for (let i = 0; i < 4; i++) {
        const x0 = cx - w + i * w / 2, x1 = x0 + w / 2;
        o += `<path d="M${n1(x0)},${cy} Q${n1((x0 + x1) / 2)},${cy - 9} ${n1(x1)},${cy} L${n1(cx + (x1 - cx) * .55)},${cy - 52 + Math.abs(x1 - cx) * .2} L${n1(cx + (x0 - cx) * .55)},${cy - 52 + Math.abs(x0 - cx) * .2}Z" fill="${cols[i]}"/>`;
      }
      o = `<path d="M${cx - w},${cy} Q${cx - w},${cy - 58} ${cx},${cy - 60} Q${cx + w},${cy - 58} ${cx + w},${cy}" fill="#fff7ee"/>` + o;
      o += `<path d="M${cx - w},${cy} Q${cx - w},${cy - 58} ${cx},${cy - 60} Q${cx + w},${cy - 58} ${cx + w},${cy} Q${cx + w * .75},${cy - 9} ${cx + w / 2},${cy} Q${cx + w / 4},${cy - 9} ${cx},${cy} Q${cx - w / 4},${cy - 9} ${cx - w / 2},${cy} Q${cx - w * .75},${cy - 9} ${cx - w},${cy}Z" fill="none" stroke="var(--cow-line)" stroke-width="2"/>`;
      o += `<path d="M${cx - w},${cy} L${KNOT[0]},${KNOT[1]} M${cx - w / 2},${cy} L${KNOT[0]},${KNOT[1]} M${cx + w / 2},${cy} L${KNOT[0]},${KNOT[1]} M${cx + w},${cy} L${KNOT[0]},${KNOT[1]}" stroke="var(--string)" stroke-width="1.3"/>`;
      return o;
    }
    function stakeSvg() {
      return `<g id="stakeWig">
        <path d="M-4,0 L0,9 L4,0Z" fill="#8a5a2e" stroke="#5c3a1c" stroke-width="1.2"/>
        <rect x="-4" y="-16" width="8" height="17" rx="1.5" fill="#b07a44" stroke="#5c3a1c" stroke-width="1.4"/>
        <rect x="-5.5" y="-18" width="11" height="4" rx="1.5" fill="#8a5a2e" stroke="#5c3a1c" stroke-width="1.2"/>
        <ellipse id="mound" cx="0" cy="1.5" rx="10" ry="3.6" fill="var(--dirt)"/>
        <g id="flag" style="display:none"><path d="M0,-17 V-46" stroke="#5c3a1c" stroke-width="2.4" stroke-linecap="round"/><path d="M1,-46 L24,-39.5 L1,-33Z" fill="#ff5a5f" stroke="#c23a40" stroke-width="1.2" stroke-linejoin="round"/><path d="${starPath(4.2)}" transform="translate(8.5 -39.5)" fill="#ffd34d"/></g>
      </g>`;
    }
    function cloudSvg(x, y, s, op = 1) {
      return `<g opacity="${op}"><ellipse cx="${n1(x)}" cy="${n1(y + s * .18)}" rx="${n1(s * 1.15)}" ry="${n1(s * .32)}" fill="var(--cloud)"/><circle cx="${n1(x - s * .55)}" cy="${n1(y)}" r="${n1(s * .42)}" fill="var(--cloud)"/><circle cx="${n1(x + s * .05)}" cy="${n1(y - s * .22)}" r="${n1(s * .58)}" fill="var(--cloud)"/><circle cx="${n1(x + s * .62)}" cy="${n1(y + s * .02)}" r="${n1(s * .4)}" fill="var(--cloud)"/></g>`;
    }
    function worldSvg() {
      const W = G.w, H = G.h, k = G.k, gt = G.grassTop, r = C.rng(96);
      let o = '';
      const bump = Math.max(6, H * .035), hy = gt - Math.max(10, H * .07);
      o += `<path d="M0,${n1(hy + bump * .4)} C${n1(W * .18)},${n1(hy - bump)} ${n1(W * .36)},${n1(hy + bump * .3)} ${n1(W * .52)},${n1(hy - bump * .5)} S${n1(W * .84)},${n1(hy - bump * 1.2)} ${n1(W)},${n1(hy + bump * .2)} L${W},${n1(gt + 2)} L0,${n1(gt + 2)}Z" fill="var(--hill-1)"/>`;
      o += `<path d="M0,${n1(hy + bump * 1.6)} C${n1(W * .25)},${n1(hy + bump * .4)} ${n1(W * .5)},${n1(hy + bump * 1.8)} ${n1(W * .7)},${n1(hy + bump * .9)} S${n1(W * .95)},${n1(hy + bump * 1.4)} ${n1(W)},${n1(hy + bump)} L${W},${n1(gt + 2)} L0,${n1(gt + 2)}Z" fill="var(--hill-2)"/>`;
      // A barn to the left and a tree to the right, when there is room beside her.
      const cowL = G.ox + (COW_X0 - 6) * k, cowR = G.ox + (COW_X1 + 6) * k;
      const bw = clamp(100 * k, 26, 230), bh = bw * .78, bx = Math.max(6, W * .04);
      if (bx + bw < cowL - 4) {
        const by = gt + 2;
        o += `<g><rect x="${n1(bx)}" y="${n1(by - bh)}" width="${n1(bw)}" height="${n1(bh)}" fill="var(--barn)"/>
          <path d="M${n1(bx - bw * .06)},${n1(by - bh)} L${n1(bx + bw / 2)},${n1(by - bh - bw * .42)} L${n1(bx + bw * 1.06)},${n1(by - bh)}Z" fill="var(--roof)"/>
          <rect x="${n1(bx + bw * .3)}" y="${n1(by - bh * .62)}" width="${n1(bw * .4)}" height="${n1(bh * .62)}" fill="var(--barn-2)" stroke="var(--trim)" stroke-width="${n1(Math.max(1, bw * .025))}"/>
          <path d="M${n1(bx + bw * .3)},${n1(by - bh * .62)} L${n1(bx + bw * .7)},${n1(by)} M${n1(bx + bw * .7)},${n1(by - bh * .62)} L${n1(bx + bw * .3)},${n1(by)}" stroke="var(--trim)" stroke-width="${n1(Math.max(1, bw * .025))}"/>
          <circle cx="${n1(bx + bw / 2)}" cy="${n1(by - bh - bw * .16)}" r="${n1(bw * .08)}" fill="var(--trim)"/></g>`;
      }
      const tr = clamp(46 * k, 14, 110), tx = W - Math.max(6, W * .05) - tr;
      if (tx - tr > cowR + 4) {
        o += `<g><rect x="${n1(tx - tr * .14)}" y="${n1(gt - tr * 1.1)}" width="${n1(tr * .28)}" height="${n1(tr * 1.12)}" fill="var(--trunk)"/>
          <circle cx="${n1(tx)}" cy="${n1(gt - tr * 1.55)}" r="${n1(tr)}" fill="var(--leaf)"/><circle cx="${n1(tx - tr * .55)}" cy="${n1(gt - tr * 1.2)}" r="${n1(tr * .62)}" fill="var(--leaf-2)"/><circle cx="${n1(tx + tr * .6)}" cy="${n1(gt - tr * 1.25)}" r="${n1(tr * .58)}" fill="var(--leaf-2)"/>
          <circle cx="${n1(tx - tr * .3)}" cy="${n1(gt - tr * 1.75)}" r="${n1(tr * .12)}" fill="#ff5a5f"/><circle cx="${n1(tx + tr * .35)}" cy="${n1(gt - tr * 1.45)}" r="${n1(tr * .12)}" fill="#ff5a5f"/></g>`;
      }
      // The fence along the back of her meadow.
      const fh = Math.max(8, 30 * k), step = Math.max(16, 62 * k), pw = Math.max(2, 5 * k);
      let posts = '';
      for (let x = step * .4; x < W; x += step) posts += `<rect x="${n1(x - pw / 2)}" y="${n1(gt - fh)}" width="${n1(pw)}" height="${n1(fh + 2)}" rx="${n1(pw * .3)}" fill="var(--fence)" stroke="var(--fence-2)" stroke-width="1"/>`;
      o += `<rect x="0" y="${n1(gt - fh * .78)}" width="${W}" height="${n1(Math.max(1.5, fh * .12))}" fill="var(--fence)"/><rect x="0" y="${n1(gt - fh * .4)}" width="${W}" height="${n1(Math.max(1.5, fh * .12))}" fill="var(--fence)"/>` + posts;
      // The grass, where the count sits.
      o += `<path d="M0,${n1(gt + 2)} Q${n1(W * .5)},${n1(gt - Math.max(2, 6 * k))} ${W},${n1(gt + 2)} L${W},${H} L0,${H}Z" fill="url(#grassG)"/>`;
      let tufts = '', fl = '';
      const ts = Math.max(3, 7 * k);
      for (let x = r() * ts * 3; x < W; x += ts * (2.4 + r() * 2.5)) tufts += `M${n1(x)},${n1(gt + ts * .9)} l${n1(ts * .3)},${n1(-ts)} l${n1(ts * .3)},${n1(ts * .7)} l${n1(ts * .35)},${n1(-ts * .9)} l${n1(ts * .25)},${n1(ts * 1.1)}`;
      o += `<path d="${tufts}" fill="none" stroke="var(--tuft)" stroke-width="${n1(Math.max(1, ts * .2))}" stroke-linejoin="round" stroke-linecap="round"/>`;
      const fr = Math.max(1.6, 3.2 * k);
      for (let i = 0; i < Math.round(W / Math.max(40, 90 * k)); i++) {
        const x = r() * W, y = gt + fr * 2 + r() * Math.max(2, G.groundY - gt);
        if (Math.abs(x - (G.ox + 20 * k)) < 120 * k) continue;
        const c = ['#fff', '#ffe066', '#ff9ec2'][i % 3];
        fl += `<g><circle cx="${n1(x - fr)}" cy="${n1(y)}" r="${n1(fr)}" fill="${c}"/><circle cx="${n1(x + fr)}" cy="${n1(y)}" r="${n1(fr)}" fill="${c}"/><circle cx="${n1(x)}" cy="${n1(y - fr)}" r="${n1(fr)}" fill="${c}"/><circle cx="${n1(x)}" cy="${n1(y + fr)}" r="${n1(fr)}" fill="${c}"/><circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(fr * .8)}" fill="#ffb020"/></g>`;
      }
      return o + fl;
    }
    function bandSvg() {
      const W = G.w, H = G.h, gt = G.grassTop, b = G.bulge, r = C.rng(52);
      let o = `<path d="M0,${n1(gt + b)} Q${n1(W / 2)},${n1(gt - b)} ${W},${n1(gt + b)} L${W},${H} L0,${H}Z" fill="url(#moonG)"/>`;
      const cr = Math.max(4, 16 * G.k);
      for (let i = 0; i < 9; i++) {
        const x = (i + .5) / 9 * W + (r() - .5) * W * .06, edge = gt + b - 4 * b * (x / W) * (1 - x / W);
        if (Math.abs(x - G.w / 2) < W * .12 && i % 2) continue;
        const y = edge + cr * .8 + r() * Math.max(2, (H - edge) * .25), s = cr * (.5 + r() * .9);
        o += `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(s)}" ry="${n1(s * .38)}" fill="var(--crater)"/><ellipse cx="${n1(x)}" cy="${n1(y - s * .08)}" rx="${n1(s * .8)}" ry="${n1(s * .24)}" fill="var(--moon-2)"/>`;
      }
      return o;
    }

    // ---- Build the whole picture for this window ----
    function build() {
      const W = G.w, H = G.h, k = G.k, r = C.rng(218);
      art.setAttribute('viewBox', `0 0 ${W} ${H}`);
      fx.setAttribute('viewBox', `0 0 ${W} ${H}`);
      let stars = '';
      const sr = Math.max(.7, Math.min(2.2, k * .9));
      for (let i = 0; i < 80; i++) {
        const x = r() * W, y = r() * H * .92, rr = sr * (.5 + r() * .9);
        stars += i % 9 === 0
          ? `<path class="tw" style="animation-delay:${(r() * 2.6).toFixed(2)}s" d="M${n1(x)},${n1(y - rr * 3)} Q${n1(x + rr * .5)},${n1(y - rr * .5)} ${n1(x + rr * 3)},${n1(y)} Q${n1(x + rr * .5)},${n1(y + rr * .5)} ${n1(x)},${n1(y + rr * 3)} Q${n1(x - rr * .5)},${n1(y + rr * .5)} ${n1(x - rr * 3)},${n1(y)} Q${n1(x - rr * .5)},${n1(y - rr * .5)} ${n1(x)},${n1(y - rr * 3)}Z" fill="#fff6c8"/>`
          : `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(rr)}" fill="#fff" opacity="${(.5 + r() * .5).toFixed(2)}"/>`;
      }
      // Up in the corner: the moon in the day sky, and the Earth once she gets there.
      const mr = clamp(Math.min(W, H) * .06, 7, 46), mx = Math.max(mr * 1.6, W * .05) + mr * .4, my = Math.max(mr * 1.5, H * .05) + mr * .3;
      G.corner = [mx, my, mr];
      let clouds = '';
      const cs = clamp(Math.min(W, H) * .085, 9, 80);
      [[.2, .2, 1], [.8, .12, .8], [.64, .34, .6]].forEach(([x, y, s]) => { clouds += cloudSvg(W * x, H * y, cs * s, .95); });
      for (let i = 0; i < 9; i++) clouds += cloudSvg(W * (.08 + r() * .84), -H * (.15 + i * .26) - r() * H * .1, cs * (.9 + r() * .8), .95);
      art.innerHTML = `<defs>
          <linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop id="sky0" offset="0"/><stop id="sky1" offset="1"/></linearGradient>
          <linearGradient id="grassG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--grass-1)"/><stop offset="1" style="stop-color:var(--grass-2)"/></linearGradient>
          <linearGradient id="moonG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--moon-1)"/><stop offset="1" style="stop-color:var(--moon-2)"/></linearGradient>
          <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0a0"/><stop offset=".45" stop-color="#ffd23f"/><stop offset="1" stop-color="#f2a400"/></linearGradient>
          <mask id="cres"><circle cx="${n1(mx)}" cy="${n1(my)}" r="${n1(mr)}" fill="#fff"/><circle cx="${n1(mx + mr * .45)}" cy="${n1(my - mr * .2)}" r="${n1(mr * .85)}" fill="#000"/></mask>
          <clipPath id="earthClip"><circle cx="${n1(mx)}" cy="${n1(my)}" r="${n1(mr)}"/></clipPath>
        </defs>
        <rect x="0" y="0" width="${W}" height="${H}" fill="url(#skyG)"/>
        <g id="stars">${stars}</g>
        <g id="dayMoon"><circle cx="${n1(mx)}" cy="${n1(my)}" r="${n1(mr)}" fill="#fff6d6" mask="url(#cres)"/></g>
        <g id="earth">
          <circle cx="${n1(mx)}" cy="${n1(my)}" r="${n1(mr * 1.22)}" fill="#7fc4ff" opacity=".25"/>
          <circle cx="${n1(mx)}" cy="${n1(my)}" r="${n1(mr)}" fill="#3d8bfd"/>
          <g clip-path="url(#earthClip)" fill="#4cc36a">
            <path d="M${n1(mx - mr * .7)},${n1(my - mr * .5)} q${n1(mr * .5)},${n1(-mr * .4)} ${n1(mr * .8)},${n1(-mr * .05)} q${n1(-mr * .1)},${n1(mr * .5)} ${n1(-mr * .4)},${n1(mr * .7)} q${n1(-mr * .4)},${n1(mr * .1)} ${n1(-mr * .4)},${n1(-mr * .65)}Z"/>
            <path d="M${n1(mx + mr * .2)},${n1(my + mr * .1)} q${n1(mr * .5)},${n1(-mr * .2)} ${n1(mr * .7)},${n1(mr * .2)} q${n1(-mr * .1)},${n1(mr * .5)} ${n1(-mr * .5)},${n1(mr * .6)} q${n1(-mr * .3)},${n1(-mr * .3)} ${n1(-mr * .2)},${n1(-mr * .8)}Z"/>
          </g>
          <path d="M${n1(mx - mr * .8)},${n1(my + mr * .35)} q${n1(mr * .6)},${n1(-mr * .2)} ${n1(mr * 1.2)},${n1(mr * .05)}" stroke="#fff" stroke-width="${n1(mr * .12)}" fill="none" stroke-linecap="round" opacity=".8"/>
        </g>
        <g id="clouds">${clouds}</g>
        <g id="world">${worldSvg()}</g>
        <g id="band">${bandSvg()}</g>
        <g id="unit" transform="translate(${n1(G.ox)} ${n1(G.oy)}) scale(${k.toFixed(4)})">
          <ellipse id="shadow" cx="-6" cy="1.5" rx="58" ry="6" fill="#000" opacity=".18"/>
          <g id="cowMove"><g id="cowBob">
            <g id="chute" style="display:none"><g id="chuteIn">${chuteSvg()}</g></g>
            <g id="bunchPivot" transform="translate(${KNOT[0]} ${KNOT[1]})"><g id="bunch">
              <g id="ghosts">${SL.pts.map((p, i) => ghostSvg(i, p, SL.r)).join('')}</g>
              <g id="balloons">${SL.pts.map((p, i) => ({ p, i })).reverse().map(o => balloonSvg(o.i, o.p, SL.r)).join('')}</g>
              ${starSvg(SL.star)}
            </g></g>
            <g id="cowBody">${cowSvg()}</g>
          </g></g>
          <path id="rope" fill="none" stroke="#b98b4f" stroke-width="2.6" stroke-linecap="round"/>
          <g id="stakePos">${stakeSvg()}</g>
        </g>`;
      E = {};
      ['sky0', 'sky1', 'stars', 'dayMoon', 'earth', 'clouds', 'world', 'band', 'unit', 'shadow', 'cowMove', 'cowBob', 'chute', 'chuteIn', 'bunch', 'ghosts', 'balloons', 'star', 'starGhost', 'cowBody', 'rope', 'stakePos', 'stakeWig', 'mound', 'flag', 'face', 'legs']
        .forEach(id => { E[id] = art.querySelector('#' + id); });
      E.bl = []; E.gh = [];
      art.querySelectorAll('.bl').forEach(el => { E.bl[+el.dataset.i] = el; });
      art.querySelectorAll('.gh').forEach(el => { E.gh[+el.dataset.i] = el; });
      E.legList = [...art.querySelectorAll('.leg')];
      face = '';
    }

    // ---- Where things are at each step ----
    const liftFor = c => { if (c >= S.goal) return 0; const p = c / (S.goal - 1); return MAX_LIFT * Math.pow(clamp((p - .2) / .8, 0, 1), 1.25); };
    const exprFor = c => c >= S.goal ? 'joy' : c === S.goal - 1 && c > 0 ? 'whoa' : c === 0 ? 'calm' : c / (S.goal - 1) < .5 ? 'happy' : 'excited';
    const groundFrame = c => ({ c, lift: liftFor(c), camY: 0, cowDY: 0, sky: 0, stars: C.dark() ? .4 : 0, dayMoon: 1, earth: 0, band: 0, world: true, clouds: 1, stake: 'ground', stakeT: 0, expr: exprFor(c), ghosts: true, rope: true, chute: 0 });
    const goalFrame = () => ({ c: S.goal, lift: 0, camY: 0, cowDY: 0, sky: 2, stars: 1, dayMoon: 0, earth: 1, band: 1, world: false, clouds: 0, stake: 'moon', stakeT: 0, expr: 'joy', ghosts: false, rope: true, chute: 0 });
    // The window rides up with her the whole way, so she never leaves it. She leaps ahead as the stake pops, the window
    // catches up, the clouds thin out into night, the moon rolls in under her, she plants her stake, and she settles down.
    function flightAt(ms) {
      const H = G.h, f = { c: S.goal, ghosts: false, rope: true, chute: 0 };
      f.stakeT = sm(ms, T_STAR, T_STAR + 320);
      f.stake = ms < T_STAR ? 'ground' : ms < T_LAND ? 'dangle' : 'moon';
      f.swing = ms < T_STAR ? 0 : Math.sin((ms - T_STAR) / 260) * .22 * (1 - lin(ms, T_DESC, T_LAND) * .6);
      const rise = sm(ms, T_POP, T_OFF), caught = sm(ms, 1900, T_OFF);
      f.camY = H * 2.9 * rise;
      f.lift = MAX_LIFT + 16 * easeOut(lin(ms, T_STAR, T_POP)) * (1 - caught);
      f.cowDY = -H * .06 * sm(ms, T_POP, 1700) * (1 - caught);
      f.sky = 2 * sm(ms, 1100, 2700);
      f.stars = sm(ms, 1800, 2700);
      f.dayMoon = 1 - sm(ms, 1900, 2500);
      f.earth = sm(ms, 2750, 3400);
      f.band = easeOut(lin(ms, T_BAND0, T_BAND1));
      f.world = ms < T_BAND0;
      f.clouds = 1 - sm(ms, 2400, 2900);
      if (ms >= T_DESC) {
        f.lift = MAX_LIFT * (1 - sm(ms, T_DESC, T_LAND));
        f.cowDY = ms > T_LAND ? -G.h * .05 * Math.sin(Math.PI * lin(ms, T_LAND, T_END)) : 0;
      }
      f.plant = sm(ms, 2850, 3250);
      f.expr = ms < T_POP ? 'whoa' : ms < T_LAND ? 'wow' : 'joy';
      return f;
    }

    // ---- Draw one moment ----
    const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    const mix = (a, b, u) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], u)).toString(16).padStart(2, '0')).join(''); };
    function frame(f) {
      cur = f;
      const k = G.k, P = SKY[C.dark() ? 'dark' : 'light'], sk = clamp(f.sky, 0, 2), i0 = Math.min(1, Math.floor(sk)), u = sk - i0;
      E.sky0.setAttribute('stop-color', mix(P[i0][0], P[i0 + 1][0], u));
      E.sky1.setAttribute('stop-color', mix(P[i0][1], P[i0 + 1][1], u));
      E.stars.setAttribute('opacity', f.stars.toFixed(3));
      E.stars.style.display = f.stars > .01 ? '' : 'none';
      E.dayMoon.setAttribute('opacity', f.dayMoon.toFixed(3));
      E.earth.setAttribute('opacity', f.earth.toFixed(3));
      E.earth.style.display = f.earth > .01 ? '' : 'none';
      E.clouds.style.display = f.clouds > .01 ? '' : 'none';
      E.clouds.setAttribute('opacity', clamp(f.clouds, 0, 1).toFixed(3));
      E.clouds.setAttribute('transform', `translate(0 ${n1(f.camY * .85)})`);
      E.world.style.display = f.world ? '' : 'none';
      E.world.setAttribute('transform', `translate(0 ${n1(f.camY)})`);
      E.band.style.display = f.band > 0 ? '' : 'none';
      const bandOff = (1 - f.band) * (G.h - G.grassTop + G.bulge + 12);
      E.band.setAttribute('transform', `translate(0 ${n1(bandOff)})`);
      // The cow and her bunch.
      const dy = -f.lift + (f.cowDY || 0) / k;
      E.cowMove.setAttribute('transform', `translate(0 ${n1(dy)})`);
      const dangle = clamp(f.lift / 14, 0, 1) * (f.stake === 'moon' ? 0 : 1);
      if (Math.abs((E.legs._d ?? -1) - dangle) > .01) {
        E.legs._d = dangle;
        E.legList.forEach(el => { const x = +el.dataset.x, a = dangle * (el.dataset.far === '1' ? -7 : 9) * (x > 0 ? -1 : 1); el.setAttribute('transform', `rotate(${n1(a)} ${x} -40)`); });
      }
      const real = Math.min(f.c, SL.n);
      for (let i = 0; i < SL.n; i++) {
        const on = i < real || i === f.keep;
        E.bl[i].style.display = on ? '' : 'none';
        E.gh[i].style.display = !on && f.ghosts ? '' : 'none';
      }
      const starOn = f.c >= S.goal;
      E.star.style.display = starOn ? '' : 'none';
      E.starGhost.style.display = !starOn && f.ghosts ? '' : 'none';
      E.ghosts.style.display = f.ghosts ? '' : 'none';
      // The chute, for the trip home.
      E.chute.style.display = f.chute > 0 ? '' : 'none';
      if (f.chute > 0) E.chuteIn.setAttribute('transform', `translate(0 ${KNOT[1]}) scale(1 ${f.chute.toFixed(3)}) translate(0 ${-KNOT[1]})`);
      // The stake: in the grass, hanging from her rope, or planted in the moon.
      const bell = [BELL[0], BELL[1] + dy];
      const groundStake = [STAKE_X, f.camY / k], moonStake = [STAKE_X, bandOff / k];
      const sw = .3 + (f.swing || 0), hang = [bell[0] + Math.sin(sw) * ROPE * .9, bell[1] + Math.cos(sw) * ROPE * .9 - TIE_Y];
      let sp, rot = 0;
      if (f.stake === 'ground') sp = groundStake;
      else if (f.stake === 'moon') sp = moonStake;
      else {
        const e = f.stakeT, pl = f.plant || 0;
        sp = [lerp(groundStake[0], hang[0], e), lerp(groundStake[1], hang[1], e)]; rot = -sw * 57.3 * e;
        if (pl) { sp = [lerp(sp[0], moonStake[0], pl), lerp(sp[1], moonStake[1], pl)]; rot = lerp(rot, 0, pl); }
      }
      E.stakePos.setAttribute('transform', `translate(${n1(sp[0])} ${n1(sp[1])}) rotate(${n1(rot)})`);
      const planted = f.stake !== 'dangle' || f.plant > .97, onMoonNow = f.stake === 'moon' || f.plant > .97;
      E.mound.style.display = planted ? '' : 'none';
      E.mound.setAttribute('fill', onMoonNow ? 'var(--crater)' : 'var(--dirt)');
      E.flag.style.display = f.stake === 'moon' ? '' : 'none';
      const tie = [sp[0] - Math.sin(rot / 57.3) * TIE_Y, sp[1] + Math.cos(rot / 57.3) * TIE_Y];
      E.rope.style.display = f.rope ? '' : 'none';
      if (f.rope) {
        const dd = Math.hypot(tie[0] - bell[0], tie[1] - bell[1]), sag = Math.sqrt(Math.max(0, ROPE * ROPE - dd * dd)) * .55;
        E.rope.setAttribute('d', `M${n1(bell[0])},${n1(bell[1])} Q${n1((bell[0] + tie[0]) / 2)},${n1((bell[1] + tie[1]) / 2 + sag)} ${n1(tie[0])},${n1(tie[1])}`);
      }
      // Her shadow, on the grass or the moon.
      const surf = f.stake === 'moon' || (f.band > .99 && !f.world) ? bandOff / k : f.world ? f.camY / k : null;
      const above = surf == null ? 999 : surf - dy;
      E.shadow.style.display = above < 160 ? '' : 'none';
      if (above < 160) {
        const sc = clamp(1 - above / 170, .2, 1);
        E.shadow.setAttribute('transform', `translate(-6 ${n1(surf)}) scale(${sc.toFixed(3)}) translate(6 0)`);
        E.shadow.setAttribute('opacity', (.2 * sc).toFixed(3));
      }
      if (f.expr !== face) { face = f.expr; E.face.innerHTML = faceSvg(face); }
    }

    // ---- Words ----
    function syncText() {
      const atGoal = S.count >= S.goal && mode !== 'flight';
      const btn = G.btn, gap = parseFloat(getComputedStyle(win).getPropertyValue('--btn-gap')) || 8;
      const padL = gap + btn + (atGoal ? 10 : 8), padR = atGoal ? gap + C.againWidth() + 10 : padL;
      const room = Math.max(40, G.w - padL - padR);
      row.style.top = (G.groundY + G.gpad) + 'px'; row.style.height = G.rowH + 'px';
      row.style.paddingLeft = padL + 'px'; row.style.paddingRight = padR + 'px';
      win.classList.toggle('onmoon', mode === 'moon');
      countEl.hidden = atGoal || mode === 'flight';
      wordsEl.hidden = !atGoal;
      countEl.textContent = t('of', { n: S.count, goal: S.goal });
      if (!countEl.hidden) { countEl.style.width = room + 'px'; C.fit(countEl, G.rowH * .8, 9); }
      C.banner(false);
      if (atGoal) {
        wordsEl.textContent = naming ? t('cowBalloons.cheer') : C.reward();
        wordsEl.style.width = room + 'px';
        if (C.fit(wordsEl, Math.min(G.rowH * .78, 120), 9) < 11) { wordsEl.hidden = true; C.banner(!naming); }
      }
      syncSay();
    }
    // One step left, she asks a little question, beside her face.
    function syncSay() {
      const on = mode === 'ground' && S.count === S.goal - 1 && S.count > 0 && G.w >= 260 && G.h >= 200;
      say.hidden = !on;
      say.classList.remove('left');
      if (!on) return;
      const k = G.k, lift = liftFor(S.count);
      say.textContent = t('cowBalloons.moo');
      const fs = clamp(15 * k, 12, 46);
      say.style.fontSize = fs + 'px';
      const bw = say.offsetWidth, bh = say.offsetHeight;
      const midY = G.oy + (-84 - lift) * k;
      let x = G.ox + (COW_X1 - 10) * k;
      const top = Math.max(4, midY - bh / 2);
      if (x + bw > G.w - 6) {
        x = G.ox + (COW_X0 - 4) * k - bw;
        say.classList.add('left');
        if (x < 6) { say.hidden = true; return; }
      }
      say.style.left = n1(x) + 'px'; say.style.top = n1(top) + 'px';
    }
    // "Mooo!" sits low, under her hooves as she leaps, and clear of Back.
    function showBig() {
      big.classList.remove('pop');
      big.textContent = t('cowBalloons.mooBig');
      const gap = parseFloat(getComputedStyle(win).getPropertyValue('--btn-gap')) || 8, pad = gap + G.btn + 6;
      const fs = Math.max(14, Math.min(G.w * .17, G.h * .2, 190));
      big.style.left = pad + 'px'; big.style.right = pad + 'px';
      big.style.top = n1(Math.min(G.groundY - fs * .8, G.h - fs * 1.35)) + 'px'; big.style.height = n1(fs * 1.3) + 'px';
      big.hidden = false;
      C.fit(big, fs, 14, false);
      void big.offsetWidth; big.classList.add('pop');
    }
    function syncIdle() {
      const oneLeft = mode === 'ground' && S.count === S.goal - 1 && S.count > 0;
      E.cowBody.classList.toggle('strain', oneLeft);
      E.stakeWig.classList.toggle('wiggle', oneLeft);
      E.cowBob.classList.toggle('bob', mode === 'moon');
    }
    function drawStatic() {
      stopAll();
      if (S.count >= S.goal) { mode = 'moon'; frame(goalFrame()); C.showAgain(0); }
      else { mode = 'ground'; frame(groundFrame(S.count)); }
      syncText(); syncIdle();
    }
    function stopAll() {
      turn++; naming = false;
      active.forEach(tw => tw.cancel()); active.clear();
      document.getAnimations().forEach(a => { if (!(a instanceof CSSAnimation) && !(a instanceof CSSTransition)) a.cancel(); });
      fx.innerHTML = '';
      big.hidden = true;
      wordsEl.classList.remove('pop');
    }
    function run(dur, fn, e = C.ease.lin) { const tw = C.tween(dur, fn, e); active.add(tw); tw.then(() => active.delete(tw)); return tw; }

    // ---- Sounds: squeaky balloons, a soft moo, a thunk, a whoosh, and bells ----
    function moo(pitch = 1, dur = .75, vol = .1) {
      const c = C.snd.ac(); if (!c) return;
      const t0 = c.currentTime + .02, o = c.createOscillator(), f = c.createBiquadFilter(), lp = c.createBiquadFilter(), g = c.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(140 * pitch, t0); o.frequency.linearRampToValueAtTime(168 * pitch, t0 + dur * .25); o.frequency.exponentialRampToValueAtTime(104 * pitch, t0 + dur);
      f.type = 'bandpass'; f.Q.value = 2.4; f.frequency.setValueAtTime(480, t0); f.frequency.linearRampToValueAtTime(900, t0 + dur * .3); f.frequency.linearRampToValueAtTime(420, t0 + dur);
      lp.type = 'lowpass'; lp.frequency.value = 1500;
      g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + .08); g.gain.setValueAtTime(vol, t0 + dur * .7); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
      o.connect(f); f.connect(lp); lp.connect(g); g.connect(C.snd.out);
      o.start(t0); o.stop(t0 + dur + .05);
    }
    const squeak = k => { C.snd.tone({ f: 520 * k, f2: 980 * k, type: 'triangle', dur: .24, vol: .05, glide: .22 }); C.snd.tone({ f: 1300 * k, type: 'sine', dur: .07, vol: .035, at: .26 }); };
    const pfft = () => { C.snd.tone({ f: 760, f2: 300, type: 'triangle', dur: .4, vol: .04 }); C.snd.noise({ freq: 1400, freq2: 500, q: 1.2, dur: .35, vol: .02 }); };
    const thunk = () => { C.snd.tone({ f: 190, f2: 70, dur: .22, vol: .13 }); C.snd.noise({ type: 'lowpass', freq: 700, dur: .15, vol: .06 }); C.snd.tone({ f: 600, f2: 1400, type: 'triangle', dur: .12, vol: .04, at: .05 }); };
    const whoosh = () => C.snd.noise({ freq: 280, freq2: 2600, q: .8, dur: 1.7, vol: .035, attack: .5 });
    const chime = () => { [784, 988, 1175, 1568].forEach((f, i) => C.snd.bell(f, { at: i * .12, vol: .05, dur: 1.6 })); C.snd.bell(2093, { at: .62, vol: .03, dur: 2 }); };
    const twinkle = () => [1568, 2093, 2637].forEach((f, i) => C.snd.bell(f, { at: i * .07, vol: .03, dur: .8 }));
    const plop = () => { C.snd.tone({ f: 160, f2: 90, dur: .2, vol: .1 }); C.snd.noise({ type: 'lowpass', freq: 500, dur: .2, vol: .05 }); };

    // ---- Steps ----
    const slotScreenY = i => { const p = i < SL.n ? SL.pts[i] : SL.star; return G.oy + (KNOT[1] + p.y - liftFor(S.count)) * G.k; };
    function stepUp(from, to) {
      stopAll(); mode = 'ground';
      const g0 = groundFrame(from), g1 = groundFrame(to);
      frame({ ...g1, lift: g0.lift });
      syncText(); syncIdle();
      squeak(1 + to * .015);
      if (S.rm) { frame(g1); moo(1.15, .45, .06); return; }
      C.busy(900);
      const i = to - 1, el = E.bl[i].firstElementChild, D = (G.h + SL.r * 3 * G.k - slotScreenY(i)) / G.k, wob = (i % 2 ? 1 : -1) * SL.r * .8;
      el.animate([{ transform: `translate(${n1(wob)}px, ${n1(D)}px)` }, { transform: `translate(${n1(-wob * .3)}px, ${n1(D * .3)}px)`, offset: .55 }, { transform: 'translate(0px, -5px)', offset: .85 }, { transform: 'none' }],
        { duration: 720, easing: 'cubic-bezier(.3,.6,.4,1)' });
      const g = now();
      sleep(520).then(() => {
        if (g !== now()) return;
        moo(1.15, .45, .06);
        run(560, e => frame({ ...g1, lift: lerp(g0.lift, g1.lift, e) + Math.sin(Math.PI * e) * 7 }), C.ease.out);
      });
    }
    function stepDown(from, to) {
      stopAll(); mode = 'ground';
      const g0 = groundFrame(from), g1 = groundFrame(to);
      syncText(); syncIdle();
      pfft();
      if (S.rm) { frame(g1); return; }
      C.busy(900);
      // The balloon slips its knot and drifts off the top.
      const i = from - 1;
      frame({ ...g1, lift: g0.lift, keep: i });
      const inner = E.bl[i].firstElementChild, D = (slotScreenY(i) + SL.r * 4 * G.k) / G.k;
      const a = inner.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${n1(SL.r * 1.5)}px, ${n1(-D)}px) rotate(14deg)`, opacity: .9 }], { duration: 900, easing: 'cubic-bezier(.45,0,.7,1)' });
      const g = now();
      a.finished.then(() => { if (g === now()) frame({ ...cur, keep: -1 }); }).catch(() => {});
      run(600, e => frame({ ...g1, lift: lerp(g0.lift, g1.lift, e), keep: i }), C.ease.out);
    }

    // ---- The trip to the moon ----
    async function liftOff() {
      stopAll(); mode = 'flight';
      const g = now();
      if (S.rm) { drawStatic(); squeak(1.3); chime(); return; }
      C.busy(T_END + 2200);
      syncText(); syncIdle();
      frame(flightAt(0));
      squeak(1.4);
      // The gold star floats up and ties on.
      const st = E.star.firstElementChild, D = (G.h + SL.star.R * 2 * G.k - slotScreenY(SL.n)) / G.k;
      st.animate([{ transform: `translate(0px, ${n1(D)}px) rotate(-20deg)` }, { transform: 'translate(0px, -6px) rotate(6deg)', offset: .85 }, { transform: 'none' }], { duration: T_STAR, easing: 'cubic-bezier(.3,.6,.4,1)' });
      const fired = {};
      const at = (key, when, ms, fn) => { if (ms >= when && !fired[key]) { fired[key] = 1; fn(); } };
      const ok = await run(T_END, (e, kk) => {
        const ms = kk * T_END;
        frame(flightAt(ms));
        at('pop', T_STAR, ms, () => { pop(); syncText(); });
        at('moo', T_STAR + 60, ms, () => { showBig(); moo(1, .9, .12); whoosh(); });
        at('bird', 1150, ms, bird);
        at('unbig', 2350, ms, () => { big.hidden = true; });
        at('land', T_LAND, ms, land);
      });
      if (!ok || g !== now()) return;
      stopAll(); mode = 'moon';
      const g1 = now();
      frame(goalFrame()); syncIdle();
      naming = true; sayWords();
      chime();
      await sleep(1500);
      if (g1 !== now()) return;
      naming = false; sayWords();
      C.showAgain(450);
    }
    function sayWords() {
      syncText();
      wordsEl.classList.remove('pop'); void wordsEl.offsetWidth; wordsEl.classList.add('pop');
    }
    // Dirt flies as the stake pops out of the grass.
    function pop() {
      thunk();
      const k = G.k, x = G.ox + STAKE_X * k, y = G.oy, r = C.rng(S.goal * 17 + 3);
      for (let i = 0; i < 9; i++) {
        const c = svgEl('circle', { cx: n1(x), cy: n1(y), r: n1(Math.max(1.5, (2 + r() * 2.5) * k)), fill: 'var(--dirt)' });
        fx.appendChild(c);
        const dx = (r() - .5) * 70 * k, dy = -(20 + r() * 40) * k;
        c.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${n1(dx * .6)}px, ${n1(dy)}px)`, opacity: 1, offset: .45 }, { transform: `translate(${n1(dx)}px, ${n1(dy * .2 + 30 * k)}px)`, opacity: 0 }],
          { duration: 700, easing: 'ease-out', fill: 'forwards' });
      }
    }
    // A bird flaps past and does a double take.
    function bird() {
      const s = clamp(G.k * 22, 12, 64), y = G.h * .42, W = G.w;
      const g = svgEl('g', {});
      g.innerHTML = `<g transform="scale(${(s / 20).toFixed(3)})">
        <path d="M8,2 l9,-3 l-4,6Z" fill="#ffb020"/>
        <ellipse cx="0" cy="0" rx="11" ry="9" fill="#5aa9ff" stroke="#2a5d9c" stroke-width="1.3"/>
        <ellipse cx="2" cy="3" rx="6" ry="4.5" fill="#d8ecff"/>
        <circle cx="5" cy="-3" r="3.4" fill="#fff"/><circle cx="5.8" cy="-3" r="1.8" fill="#1d1b2b"/>
        <path class="wing" d="M-4,-2 q-10,-12 -14,-4 q6,4 14,4Z" fill="#3f8de6"/>
        <path d="M-11,1 l-7,-2 l2,5Z" fill="#3f8de6"/>
        <text x="7" y="-14" font-size="13" font-weight="900" fill="#fff" stroke="#2a2a55" stroke-width="2.4" paint-order="stroke" style="font-family:var(--font)">!</text></g>`;
      fx.appendChild(g);
      g.animate([{ transform: `translate(${n1(-s * 2)}px, ${n1(y)}px)` }, { transform: `translate(${n1(W * .42)}px, ${n1(y - s * .6)}px)`, offset: .45 }, { transform: `translate(${n1(W * .5)}px, ${n1(y - s * .7)}px)`, offset: .6 }, { transform: `translate(${n1(W + s * 2)}px, ${n1(y - s * 2.4)}px)` }],
        { duration: 1250, easing: 'linear', fill: 'forwards' });
    }
    // A puff of moon dust when she lands.
    function land() {
      plop();
      E.flag.style.transformBox = 'fill-box'; E.flag.style.transformOrigin = '50% 100%';
      E.flag.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1.15)', offset: .7 }, { transform: 'none' }], { duration: 500, delay: 120, easing: 'ease-out', fill: 'backwards' });
      const k = G.k, y = G.oy + 2, r = C.rng(31);
      for (let i = 0; i < 10; i++) {
        const x = G.ox + (-40 + i * 9) * k, c = svgEl('circle', { cx: n1(x), cy: n1(y), r: n1(Math.max(2, 7 * k)), fill: 'var(--dust)' });
        fx.appendChild(c);
        const dx = (i - 4.5) * 9 * k;
        c.animate([{ transform: 'translate(0,0) scale(.4)', opacity: .95 }, { transform: `translate(${n1(dx)}px, ${n1(-(8 + r() * 10) * k)}px) scale(1.5)`, opacity: 0 }], { duration: 650, easing: 'ease-out', fill: 'forwards' });
      }
    }
    // Again: she floats home on a parachute.
    async function landAgain() {
      stopAll(); mode = 'ground';
      const g = now();
      syncText(); syncIdle();
      if (S.rm) { drawStatic(); return; }
      C.busy(2000);
      const g0 = groundFrame(0), top = -(G.groundY + G.h * .12);
      moo(1.2, .5, .06);
      let ok = await run(1450, e => frame({ ...g0, cowDY: top * (1 - e), ghosts: false, rope: false, chute: 1 }), C.ease.out);
      if (!ok || g !== now()) return;
      plop();
      ok = await run(380, e => frame({ ...g0, ghosts: e > .6, rope: e > .6, chute: 1 - e }), C.ease.inOut);
      if (!ok || g !== now()) return;
      drawStatic();
    }
    // A tap at the goal sends a shooting star across the sky.
    function shootingStar() {
      twinkle();
      if (S.rm) return;
      const W = G.w, H = G.h, len = clamp(Math.min(W, H) * .32, 36, 320), th = Math.max(2.5, G.k * 3.6);
      const g = svgEl('g', {});
      g.innerHTML = `<defs><linearGradient id="tailG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff6c8"/></linearGradient></defs>
        <rect x="${n1(-len)}" y="${n1(-th / 2)}" width="${n1(len)}" height="${n1(th)}" rx="${n1(th / 2)}" fill="url(#tailG)"/><circle cx="0" cy="0" r="${n1(th * 2.4)}" fill="#fff6c8" opacity=".35"/><circle cx="0" cy="0" r="${n1(th * 1.3)}" fill="#fffbe0"/>`;
      fx.appendChild(g);
      const y0 = H * .08, y1 = H * .3;
      g.animate([{ transform: `translate(${n1(W * .15)}px, ${n1(y0)}px) rotate(14deg)`, opacity: 0 }, { opacity: 1, offset: .2 }, { transform: `translate(${n1(W * .9)}px, ${n1(y1)}px) rotate(14deg)`, opacity: 0 }],
        { duration: 900, easing: 'ease-in', fill: 'forwards' });
      E.cowBob.animate([{ transform: 'none' }, { transform: 'translateY(-14px)' }, { transform: 'none' }], { duration: 900, easing: 'ease-in-out', composite: 'add' });
      C.busy(950);
    }

    // ---- Layout ----
    function layout(w, hh) {
      const btn = parseFloat(getComputedStyle(win).getPropertyValue('--btn')) || 40;
      G = { w, h: hh, btn };
      G.rowH = Math.round(clamp(hh * .15, 26, 128));
      G.gpad = Math.round(clamp(hh * .014, 2, 12));
      G.groundY = hh - G.rowH - G.gpad * 2;
      SL = makeSlots(S.goal);
      const top = KNOT[1] + SL.top - MAX_LIFT, left = Math.min(COW_X0, KNOT[0] + SL.left), right = Math.max(COW_X1, KNOT[0] + SL.right);
      const topPad = Math.max(4, hh * .025), side = Math.max(6, w * .035);
      G.k = Math.min((G.groundY - topPad) / (-top + 4), (w - side * 2) / (right - left));
      G.ox = w / 2 - (left + right) / 2 * G.k;
      G.oy = G.groundY;
      G.grassTop = G.groundY - Math.max(3, 7 * G.k);
      G.bulge = Math.max(3, Math.min(hh * .03, 22));
      win.style.setProperty('--btn-bottom', Math.max(G.gpad, G.gpad + (G.rowH - btn) / 2) + 'px');
      build();
      drawStatic();
    }

    return {
      layout,
      render(o) {
        if (o.reason === 'again') { landAgain(); return; }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { liftOff(); return; }
        if (o.dir < 0 && o.from === S.goal) { drawStatic(); moo(.9, .5, .07); return; }
        if (o.dir > 0) stepUp(o.from, o.to); else stepDown(o.from, o.to);
      },
      bump(dir) { if (dir > 0 && mode === 'moon') shootingStar(); },
      theme() { if (mode === 'flight') frame(cur); else drawStatic(); },   // (the flight ends in a fresh drawing)
      motion() { drawStatic(); },
      state() {
        const vis = el => el && el.style.display !== 'none';
        return { mode, expr: face, balloons: E.bl ? E.bl.filter(vis).length : 0, star: vis(E.star), bits: fx.childElementCount };
      }
    };
  }
});
