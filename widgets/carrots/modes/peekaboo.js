/*
 * Peekaboo.
 * Someone shy is hiding in a big bush. Each tap it gets a little braver and shows a bit more: eyes in the dark,
 * toes under the bush, a snack with bites out of it, a tail, ears, and last its nose. The class guesses all the way.
 * One animal runs the whole goal. Its clues are spread over every step, so a goal of 3 or 30 ends on the reveal.
 * A clue with room to spare comes out a little more each step, and the bush drops a leaf each time.
 * At the goal the bush bursts into leaves and the animal jumps out: "Peekaboo!" Its name and the finish line show.
 * Easy clues start with eyes and toes, for PreK-2. Tricky clues start with tracks and a patch of fur, for older grades.
 */
Carrots.mode({
  key: 'peekaboo',
  again: 'peekaboo.again',
  css: `
    /* ---- Peekaboo ---- */
    :root {
      --sky-1: #79c6f1; --sky-2: #dcf2ff; --hill: #a6db84; --hill-2: #c4e8a6; --grass-1: #93d36a; --grass-2: #6fb84b; --dirt: #e9d39f; --dirt-2: #dcc188;
      --bush-o: #2c6526; --bush-1: #489838; --bush-2: #5ab246; --bush-3: #84d060; --hollow: #142a16; --stem: #6b4a2b;
      --leaf-1: #5ab246; --leaf-2: #9ad152; --leaf-3: #3d8c31; --track: rgba(110, 72, 30, .62); --tuft: #5fae3e;
      --ask: #123e60; --count: #1d4a18; --pill: rgba(255, 255, 255, .8); --pill-line: rgba(29, 74, 24, .16);
      --sun: #ffd447; --sun-2: #ffeaa0; --cloud: #ffffff; --shade: rgba(30, 70, 20, .22); --fly: #fff7a8;
    }
    :root[data-dark="1"] {
      --sky-1: #060b20; --sky-2: #1c2c55; --hill: #1f3a26; --hill-2: #172d20; --grass-1: #24432a; --grass-2: #18301d; --dirt: #5f513b; --dirt-2: #4a3f2e;
      --bush-o: #0a200d; --bush-1: #1e4a25; --bush-2: #295d2f; --bush-3: #3d7b3c; --hollow: #030804; --stem: #3e2c1a;
      --leaf-1: #2e6a32; --leaf-2: #4f8c3a; --leaf-3: #22502a; --track: rgba(0, 0, 0, .62); --tuft: #2f5e32;
      --ask: #eef4ff; --count: #e8f6e0; --pill: rgba(6, 16, 8, .64); --pill-line: rgba(255, 255, 255, .15);
      --sun: #f3efcc; --sun-2: #fffbe6; --cloud: #ffffff; --shade: rgba(0, 0, 0, .38); --fly: #fff59a;
    }
    #win { background: linear-gradient(180deg, var(--sky-1), var(--sky-2) 72%); }
    #scene { position: absolute; inset: 0; width: 100%; height: 100%; overflow: hidden; }
    #ask, #count, #prize, #bubble {
      position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center;
      white-space: nowrap; overflow: hidden; pointer-events: none; text-align: center; line-height: 1;
    }
    #ask { font-weight: 850; color: var(--ask); letter-spacing: -.01em; }
    #count, #prize { left: 50%; transform: translateX(-50%); padding: 0 .6em; border-radius: 999px; }
    #count { font-weight: 800; color: var(--count); font-variant-numeric: tabular-nums; background: var(--pill); box-shadow: inset 0 0 0 1px var(--pill-line); }
    #prize { font-weight: 850; color: #4a2a00; background: linear-gradient(#ffe384, #ffc83a); box-shadow: 0 2px 8px rgba(0, 0, 0, .2), inset 0 0 0 2px rgba(150, 90, 0, .28); }
    #prize.two { white-space: normal; line-height: 1.08; padding: 0 .9em; }
    #bubble {
      overflow: visible; font-weight: 900; color: #23202a; background: #fff; border-radius: 999px; padding: 0 .55em;
      box-shadow: 0 3px 12px rgba(0, 0, 0, .22), inset 0 0 0 .13em #23202a; letter-spacing: -.01em;
    }
    #bubble::after {
      content: ""; position: absolute; bottom: -.42em; width: .9em; height: .9em; background: #fff; border-radius: 0 0 .2em 0;
      box-shadow: inset -.13em -.13em 0 0 #23202a; transform: rotate(45deg) skew(10deg, 10deg); z-index: -1;
    }
    #bubbleT { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; overflow: hidden; white-space: nowrap; }
    #bubble.r::after { left: .9em; }
    #bubble.l::after { right: .9em; }
    #ask[hidden], #count[hidden], #prize[hidden], #bubble[hidden] { display: none; }
    .pop { animation: pop .5s cubic-bezier(.2, .9, .3, 1.3) both; }
    #count.pop, #prize.pop { animation-name: popX; }
    @keyframes pop { from { opacity: 0; transform: scale(.5); } to { opacity: 1; transform: none; } }
    @keyframes popX { from { opacity: 0; transform: translateX(-50%) scale(.5); } to { opacity: 1; transform: translateX(-50%); } }
  
    .blinker, .blink { transform-box: fill-box; transform-origin: center; animation: blink 4.8s infinite; }
    .blink { animation-duration: 5.4s; }
    @keyframes blink { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(.08); } }
    .wag { transform-box: fill-box; transform-origin: 0% 50%; animation: wag 1.5s ease-in-out infinite alternate; }
    @keyframes wag { from { transform: rotate(-8deg); } to { transform: rotate(8deg); } }
    .twitch { transform-box: fill-box; transform-origin: 50% 100%; animation: twitch 3.6s ease-in-out infinite; }
    @keyframes twitch { 0%, 78%, 100% { transform: rotate(0); } 84% { transform: rotate(-7deg); } 90% { transform: rotate(5deg); } }
    .sniff { transform-box: fill-box; transform-origin: 100% 50%; animation: sniff 2.2s ease-in-out infinite; }
    @keyframes sniff { 0%, 60%, 100% { transform: none; } 70% { transform: translateX(-3px); } 80% { transform: none; } 88% { transform: translateX(-3px); } }
    .tap { transform-box: fill-box; transform-origin: 50% 100%; animation: tapToe 2.6s ease-in-out infinite; }
    @keyframes tapToe { 0%, 70%, 100% { transform: none; } 78% { transform: rotate(-6deg); } 86% { transform: none; } }
    .breathe { transform-box: fill-box; transform-origin: 50% 100%; animation: breathe 2.6s ease-in-out infinite alternate; }
    @keyframes breathe { from { transform: scale(1, 1); } to { transform: scale(1.018, .982); } }
    .wave { transform-box: fill-box; transform-origin: 50% 100%; animation: wave .8s ease-in-out infinite alternate; }
    .wave.w2 { animation-delay: -.4s; }
    @keyframes wave { from { transform: rotate(-12deg); } to { transform: rotate(12deg); } }
    .cloud { animation: drift 38s ease-in-out infinite alternate; }
    @keyframes drift { from { transform: translateX(-14px); } to { transform: translateX(14px); } }
    .fly { animation: glow 3.2s ease-in-out infinite; }
    @keyframes glow { 0%, 100% { opacity: .25; } 50% { opacity: 1; } }
    .star { animation: twinkle 3s ease-in-out infinite; }
    @keyframes twinkle { 0%, 100% { opacity: .45; } 50% { opacity: 1; } }
    [data-dark="1"] #eyesG .eyeW { filter: drop-shadow(0 0 2.5px rgba(255, 248, 170, .95)); }
    body.rm .blinker, body.rm .blink, body.rm .wag, body.rm .twitch, body.rm .sniff, body.rm .tap, body.rm .breathe, body.rm .wave,
    body.rm .cloud, body.rm .fly, body.rm .star, body.rm .pop { animation: none; }
    body.rm .fly { opacity: .8; }
    #scene.measure * { animation: none !important; }
    #bushIn, #outIn, #bushWrap { transform-box: fill-box; transform-origin: 50% 100%; }
  `,
  html: `
    <svg id="scene" aria-hidden="true" preserveAspectRatio="none"></svg>
    <div id="ask"></div>
    <div id="count"></div>
    <div id="prize" hidden></div>
    <div id="bubble" hidden><span id="bubbleT"></span></div>
  `,
  start(C) {
    'use strict';
    const { S, t, h, s: svgEl, clamp, sleep } = C;

    // ---- Drawing helpers. Every animal is drawn around x = 0 with its feet on y = 0. ----
    const n1 = v => Math.round(v * 10) / 10;
    const st = (fill, o, w = 2.5) => `fill="${fill}" stroke="${o}" stroke-width="${w}" stroke-linejoin="round"`;
    const mir = svg => svg + `<g transform="scale(-1 1)">${svg}</g>`;
    const eyeB = (x, y, k = 1) => `<g class="blink"><ellipse cx="${x}" cy="${y}" rx="${n1(5.6 * k)}" ry="${n1(7 * k)}" fill="#1d1b2b"/><circle cx="${n1(x + 2 * k)}" cy="${n1(y - 2.6 * k)}" r="${n1(2.2 * k)}" fill="#fff"/><circle cx="${n1(x - 1.6 * k)}" cy="${n1(y + 2.6 * k)}" r="${n1(1 * k)}" fill="#fff"/></g>`;
    const cheek = (x, y, c = '#ff8fa8') => `<ellipse cx="${x}" cy="${y}" rx="6" ry="4" fill="${c}" opacity=".55"/>`;
    const smile = (x, y, w, c) => `<path d="M${x - w},${y} Q${x},${y + w * .9} ${x + w},${y}" stroke="${c}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
    const stroke2 = (d, o, f, w1, w2) => `<path d="${d}" fill="none" stroke="${o}" stroke-width="${w1}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${f}" stroke-width="${w2}" stroke-linecap="round" stroke-linejoin="round"/>`;

    // Each animal: the whole body for the reveal, and the clues that peek out of the bush.
    // top pokes up over the bush (base at 0, up), nose out the left side, tail out the right side,
    // feet show under the bush, food sits by the bush with bites taken, pattern shows through a gap, track is one footprint.
    const ANIMALS = {
      bunny: (() => {
        const F = '#f7f3ef', O = '#9a8b7e', P = '#ffb3c4', N = '#ff7f9c', W = '#b9ab9e';
        return {
          body: `
            <g transform="rotate(-10 -17 -128)"><ellipse cx="-17" cy="-150" rx="12" ry="36" ${st(F, O)}/><ellipse cx="-17" cy="-148" rx="6" ry="26" fill="${P}"/></g>
            <g transform="rotate(13 17 -128)"><ellipse cx="17" cy="-150" rx="12" ry="36" ${st(F, O)}/><ellipse cx="17" cy="-148" rx="6" ry="26" fill="${P}"/></g>
            <ellipse cx="-22" cy="-7" rx="19" ry="8" ${st(F, O)}/><ellipse cx="22" cy="-7" rx="19" ry="8" ${st(F, O)}/>
            <ellipse cx="0" cy="-44" rx="38" ry="40" ${st(F, O)}/><ellipse cx="0" cy="-38" rx="24" ry="27" fill="#fffdfb"/>
            <g class="wave"><ellipse cx="-40" cy="-72" rx="9" ry="13" transform="rotate(-25 -40 -72)" ${st(F, O)}/></g>
            <g class="wave w2"><ellipse cx="40" cy="-72" rx="9" ry="13" transform="rotate(25 40 -72)" ${st(F, O)}/></g>
            <circle cx="0" cy="-100" r="35" ${st(F, O)}/>
            ${eyeB(-12, -104)}${eyeB(12, -104)}${cheek(-22, -92)}${cheek(22, -92)}
            <path d="M-4.5,-92 L4.5,-92 L0,-86.5Z" fill="${N}"/>
            <path d="M0,-86.5 q-4,6 -8,3 M0,-86.5 q4,6 8,3" stroke="${O}" stroke-width="2" fill="none" stroke-linecap="round"/>
            <rect x="-3.5" y="-84" width="7" height="6" rx="1.5" fill="#fff" stroke="#c9bdb1" stroke-width="1"/>
            <path d="M-15,-90 l-17,-4 M-15,-87 l-17,2 M15,-90 l17,-4 M15,-87 l17,2" stroke="${W}" stroke-width="1.4" stroke-linecap="round"/>`,
          head: [0, -104], bub: [42, -128, 1],
          eyes: { c: '#5a3a26', ring: F },
          top: { h: 74, svg: `<g class="twitch"><g transform="rotate(-8 -13 0)"><ellipse cx="-13" cy="-36" rx="11" ry="37" ${st(F, O)}/><ellipse cx="-13" cy="-33" rx="5.5" ry="27" fill="${P}"/></g></g><g transform="rotate(9 13 0)"><ellipse cx="13" cy="-36" rx="11" ry="37" ${st(F, O)}/><ellipse cx="13" cy="-33" rx="5.5" ry="27" fill="${P}"/></g>` },
          nose: { w: 60, svg: `<g transform="translate(-18 0)"><ellipse cx="-12" cy="0" rx="24" ry="17" ${st(F, O)}/><circle cx="-33" cy="-4" r="4.6" fill="${N}"/><path d="M-33,0.5 q1,6 7,6.5" stroke="${O}" stroke-width="2" fill="none" stroke-linecap="round"/><rect x="-32" y="7" width="5" height="6" rx="1.2" fill="#fff" stroke="#c9bdb1" stroke-width="1"/><path d="M-27,-1 l-21,-7 M-27,2 l-22,1 M-27,5 l-19,9" stroke="${W}" stroke-width="1.6" stroke-linecap="round"/></g>` },
          tail: { w: 36, svg: `<g transform="translate(17 0)"><circle cx="13" cy="0" r="15" ${st(F, O)}/><circle cx="18" cy="-5" r="7" fill="#fff"/></g>` },
          feet: `<ellipse cx="-22" cy="-7" rx="18" ry="7.5" ${st(F, O)}/><ellipse cx="20" cy="-7" rx="18" ry="7.5" ${st(F, O)}/><path d="M-36,-9 l0,4 M-31,-10 l0,5 M6,-9 l0,4 M11,-10 l0,5" stroke="${W}" stroke-width="1.4" stroke-linecap="round"/>`, fh: 18,
          food: { svg: `<path d="M-26,-9 q-10,-14 -5,-21 M-26,-9 q-15,-5 -20,-13 M-26,-9 q-4,-15 5,-18" stroke="#43a047" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M-26,-8 Q-27,-16 -17,-17 L24,-10 Q29,-8 24,-5 L-17,-1 Q-27,0 -26,-8Z" fill="#ff8a2a" stroke="#c75e12" stroke-width="2"/><path d="M-8,-14.5 l2,5 M4,-12.5 l2,4 M14,-11 l1,3" stroke="#c75e12" stroke-width="1.6" stroke-linecap="round"/>`, bites: [[26, -8, 7], [16, -14, 6.5]] },
          pattern: `<rect x="-30" y="-30" width="60" height="60" fill="${F}"/><path d="M-16,-10 q5,-4 10,0 M2,-2 q5,-4 10,0 M-12,10 q5,-4 10,0 M8,16 q5,-4 10,0 M-24,2 q5,-4 10,0 M6,-18 q5,-4 10,0" stroke="#d6c9bd" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
          track: { k: .9, svg: `<ellipse cx="0" cy="3" rx="5" ry="9"/><circle cx="-4.5" cy="-8" r="2.3"/><circle cx="-1.5" cy="-10.5" r="2.3"/><circle cx="1.8" cy="-10.5" r="2.3"/><circle cx="4.6" cy="-8" r="2.3"/>` }
        };
      })(),
      fox: (() => {
        const F = '#f2862a', O = '#a14d10', Wh = '#fff6ec', B = '#2a211d';
        const ear = `<path d="M-34,-110 L-40,-154 L-10,-124Z" ${st(F, O)}/><path d="M-38.5,-143 L-40,-154 L-32.5,-146.5Z" fill="${B}"/><path d="M-31,-116 L-36,-140 L-18,-124Z" fill="${Wh}" opacity=".9"/>`;
        return {
          body: `
            <path d="M14,-10 C58,-8 76,-46 62,-80 C55,-96 36,-94 40,-80 C48,-58 38,-34 12,-30Z" ${st(F, O)}/>
            <path d="M62,-80 C55,-96 36,-94 40,-80 C43,-73 45,-68 46,-62 C56,-66 64,-72 62,-80Z" fill="${Wh}"/>
            <ellipse cx="0" cy="-42" rx="32" ry="38" ${st(F, O)}/><ellipse cx="0" cy="-50" rx="17" ry="25" fill="${Wh}"/>
            <rect x="-21" y="-36" width="12" height="36" rx="6" ${st(F, O)}/><rect x="-21" y="-17" width="12" height="17" rx="6" fill="${B}"/>
            <rect x="9" y="-36" width="12" height="36" rx="6" ${st(F, O)}/><rect x="9" y="-17" width="12" height="17" rx="6" fill="${B}"/>
            ${mir(ear)}
            <path d="M-40,-110 C-40,-134 40,-134 40,-110 C40,-92 22,-78 0,-72 C-22,-78 -40,-92 -40,-110Z" ${st(F, O)}/>
            <path d="M-38,-103 C-30,-90 -14,-82 0,-78 C14,-82 30,-90 38,-103 C28,-95 14,-95 0,-97 C-14,-95 -28,-95 -38,-103Z" fill="${Wh}"/>
            ${eyeB(-14, -110, .95)}${eyeB(14, -110, .95)}
            <ellipse cx="0" cy="-83" rx="5.2" ry="3.8" fill="${B}"/>${smile(0, -78, 4.5, B)}`,
          head: [0, -110], bub: [-46, -142, -1],
          eyes: { c: '#e2a21a', slit: true, ring: F },
          top: { h: 60, svg: mir(`<path d="M-30,-8 L-25,-58 L-5,-22Z" ${st(F, O)}/><path d="M-26.4,-44 L-25,-58 L-19.4,-47.9Z" fill="${B}"/><path d="M-25,-14 L-23,-42 L-12,-22Z" fill="${Wh}"/>`) + `<path d="M-38,10 C-38,-30 38,-30 38,10Z" ${st(F, O)}/>` },
          nose: { w: 60, svg: `<path d="M6,-14 C-18,-14 -40,-8 -55,-2 C-40,6 -18,12 6,12Z" ${st(F, O)}/><path d="M6,3 C-18,6 -38,4 -52,0 C-40,8 -18,12 6,12Z" fill="${Wh}"/><ellipse cx="-54" cy="-2.5" rx="5.2" ry="4.2" fill="${B}"/><path d="M-38,1 l-12,-9 M-38,4 l-15,3" stroke="#6b3a14" stroke-width="1.3" stroke-linecap="round"/>` },
          tail: { w: 80, svg: `<path d="M0,-12 C24,-24 56,-26 76,-8 C82,-2 80,6 72,8 C52,12 24,14 0,10Z" ${st(F, O)}/><path d="M62,-16.5 C70,-14 80,-6 78.5,2 C77,6 73,8 66,8.5 C69,0 68,-9 62,-16.5Z" fill="${Wh}"/>` },
          feet: `<rect x="-34" y="-24" width="13" height="24" rx="6.5" fill="${B}" stroke="#6a584c" stroke-width="1.5"/><ellipse cx="-29" cy="-3.5" rx="10" ry="5" fill="${B}" stroke="#6a584c" stroke-width="1.5"/><rect x="12" y="-24" width="13" height="24" rx="6.5" fill="${B}" stroke="#6a584c" stroke-width="1.5"/><ellipse cx="17" cy="-3.5" rx="10" ry="5" fill="${B}" stroke="#6a584c" stroke-width="1.5"/>`, fh: 26,
          food: { svg: `<path d="M-22,-3 Q-4,-15 20,-7" stroke="#6d4c2f" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M-6,-12 q-6,-10 -14,-8 q4,8 14,8Z M8,-11 q6,-10 14,-6 q-6,8 -14,6Z" fill="#4caf50"/>` + [[-15, -5], [-5, -3], [6, -4], [16, -4], [-1, -12]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.6" fill="#e2384d" stroke="#9e1c2e" stroke-width="1.6"/><circle cx="${x - 1.8}" cy="${y - 1.8}" r="1.5" fill="#fff" opacity=".7"/>`).join(''), bites: [[16, -4, 7], [6, -4, 7], [-1, -12, 7]] },
          pattern: `<rect x="-30" y="-30" width="60" height="60" fill="${F}"/><path d="M-30,14 C-10,8 10,8 30,16 L30,30 L-30,30Z" fill="${Wh}"/><path d="M-18,-12 q6,-4 12,0 M4,-4 q6,-4 12,0 M-10,4 q6,-4 12,0 M10,-18 q6,-4 12,0" stroke="#cf6812" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
          track: { k: .85, svg: `<path d="M-6,4 C-6,-2 6,-2 6,4 C6,9 -6,9 -6,4Z"/><ellipse cx="-6.5" cy="-5" rx="2.4" ry="3"/><ellipse cx="-2.2" cy="-9" rx="2.4" ry="3"/><ellipse cx="2.2" cy="-9" rx="2.4" ry="3"/><ellipse cx="6.5" cy="-5" rx="2.4" ry="3"/>` }
        };
      })(),
      panda: (() => {
        const Wt = '#fbfbf7', B = '#24242a', O = '#3c3c46', P = '#ff9fb2';
        return {
          body: `
            <ellipse cx="-25" cy="-12" rx="18" ry="13" fill="${B}"/><ellipse cx="25" cy="-12" rx="18" ry="13" fill="${B}"/>
            <ellipse cx="-25" cy="-10" rx="8" ry="6" fill="#55555f"/><ellipse cx="25" cy="-10" rx="8" ry="6" fill="#55555f"/>
            <ellipse cx="0" cy="-48" rx="40" ry="42" ${st(Wt, O)}/>
            <path d="M-38,-64 C-30,-86 30,-86 38,-64 C28,-72 -28,-72 -38,-64Z" fill="${B}"/>
            <g class="wave"><ellipse cx="-42" cy="-76" rx="11" ry="18" transform="rotate(-30 -42 -76)" fill="${B}"/></g>
            <g class="wave w2"><ellipse cx="42" cy="-76" rx="11" ry="18" transform="rotate(30 42 -76)" fill="${B}"/></g>
            <circle cx="-28" cy="-140" r="13" fill="${B}"/><circle cx="28" cy="-140" r="13" fill="${B}"/>
            <circle cx="0" cy="-112" r="36" ${st(Wt, O)}/>
            <ellipse cx="-14" cy="-114" rx="10" ry="13" transform="rotate(30 -14 -114)" fill="${B}"/><ellipse cx="14" cy="-114" rx="10" ry="13" transform="rotate(-30 14 -114)" fill="${B}"/>
            <g class="blink"><circle cx="-13" cy="-115" r="4.2" fill="#fff"/><circle cx="-12.4" cy="-114.6" r="2.6" fill="#111"/></g>
            <g class="blink"><circle cx="13" cy="-115" r="4.2" fill="#fff"/><circle cx="12.4" cy="-114.6" r="2.6" fill="#111"/></g>
            <ellipse cx="0" cy="-100" rx="5.5" ry="4" fill="${B}"/>${smile(0, -94, 5, B)}${cheek(-24, -100, P)}${cheek(24, -100, P)}`,
          head: [0, -112], bub: [46, -134, 1],
          eyes: { c: '#2a2a2a', ring: B, rot: 28 },
          top: { h: 52, svg: `<circle cx="-25" cy="-36" r="13" fill="${B}"/><circle cx="25" cy="-36" r="13" fill="${B}"/><path d="M-38,10 C-38,-46 38,-46 38,10Z" ${st(Wt, O)}/>` },
          nose: { w: 40, svg: `<ellipse cx="-12" cy="0" rx="25" ry="17" ${st(Wt, O)}/><ellipse cx="-31" cy="-4" rx="6.2" ry="4.6" fill="${B}"/><path d="M-31,0 q0,7 7,8" stroke="${B}" stroke-width="2" fill="none" stroke-linecap="round"/>` },
          tail: { w: 36, svg: `<ellipse cx="28" cy="0" rx="14" ry="11" ${st(Wt, O)}/>` },
          feet: `<ellipse cx="-24" cy="-9" rx="16" ry="10" fill="${B}" stroke="#55555f" stroke-width="1.5"/><ellipse cx="22" cy="-9" rx="16" ry="10" fill="${B}" stroke="#55555f" stroke-width="1.5"/><g fill="#7a7a86"><circle cx="-33" cy="-12" r="2.4"/><circle cx="-27" cy="-15" r="2.4"/><circle cx="-20" cy="-15" r="2.4"/><circle cx="13" cy="-12" r="2.4"/><circle cx="19" cy="-15" r="2.4"/><circle cx="26" cy="-15" r="2.4"/></g>`, fh: 22,
          food: { svg: `<path d="M-28,-6 L26,-10" stroke="#4e8a22" stroke-width="10" stroke-linecap="round"/><path d="M-28,-6 L26,-10" stroke="#8bc34a" stroke-width="7" stroke-linecap="round"/><path d="M-9,-11 l0,8 M10,-12.5 l0,8" stroke="#4e8a22" stroke-width="2"/><path d="M-20,-8 q-4,-16 8,-20 q2,12 -8,20Z M2,-10 q4,-16 16,-16 q-4,12 -16,16Z" fill="#66bb3a" stroke="#3f7d1f" stroke-width="1.4"/>`, bites: [[28, -10, 7], [18, -9, 7]] },
          pattern: `<rect x="-30" y="-30" width="60" height="60" fill="${Wt}"/><path d="M-30,-4 C-10,-10 10,0 30,-6 L30,30 L-30,30Z" fill="${B}"/>`,
          track: { k: 1, svg: `<path d="M-8,3 C-8,-3 8,-3 8,3 C8,9 -8,9 -8,3Z"/><circle cx="-8.5" cy="-5" r="2.4"/><circle cx="-4.5" cy="-8.5" r="2.4"/><circle cx="0" cy="-9.8" r="2.4"/><circle cx="4.5" cy="-8.5" r="2.4"/><circle cx="8.5" cy="-5" r="2.4"/>` }
        };
      })(),
      elephant: (() => {
        const G = '#a5b1bf', O = '#5f6b78', P = '#f3b8c8', Nl = '#f5f0e6', D = '#8692a1';
        const ear = `<path d="M-28,-130 C-80,-152 -96,-92 -68,-70 C-54,-60 -40,-70 -30,-86Z" ${st(G, O)}/><path d="M-33,-122 C-72,-138 -82,-96 -63,-80 C-54,-73 -44,-79 -36,-90Z" fill="${P}"/>`;
        const leg = x => `<rect x="${x}" y="-40" width="24" height="40" rx="9" ${st(G, O)}/><g fill="${Nl}"><ellipse cx="${x + 5}" cy="-4" rx="3" ry="2.6"/><ellipse cx="${x + 12}" cy="-4" rx="3" ry="2.6"/><ellipse cx="${x + 19}" cy="-4" rx="3" ry="2.6"/></g>`;
        const trunkUp = 'M-2,-96 C-3,-66 -10,-54 -28,-54 C-42,-54 -48,-66 -42,-76';
        const trunk = 'M12,0 C-12,0 -34,4 -48,-4 C-58,-10 -62,-22 -57,-30';
        return {
          body: `${mir(ear)}${leg(-34)}${leg(10)}
            <ellipse cx="0" cy="-48" rx="44" ry="34" ${st(G, O)}/>
            <circle cx="0" cy="-108" r="38" ${st(G, O)}/>
            <path d="M-16,-130 q8,-5 16,0 M-4,-136 q8,-5 16,0" stroke="${D}" stroke-width="2" fill="none" stroke-linecap="round"/>
            ${eyeB(-15, -114)}${eyeB(15, -114)}${cheek(-26, -98, '#ff9fb2')}${cheek(26, -98, '#ff9fb2')}
            ${stroke2(trunkUp, O, G, 19, 14)}
            <path d="M-9,-74 l6,2 M-14,-64 l6,4 M-24,-60 l2,6" stroke="${D}" stroke-width="2" stroke-linecap="round"/>
            <path d="M8,-84 q6,6 12,0" stroke="${O}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
          head: [0, -112], bub: [64, -152, 1],
          eyes: { c: '#4a3a32', ring: G, lash: true },
          top: { h: 46, svg: mir(`<path d="M-22,-4 C-48,-40 -70,-14 -56,10Z" ${st(G, O)}/><path d="M-25,-4 C-46,-31 -62,-13 -53,5Z" fill="${P}"/>`) + `<path d="M-36,10 C-36,-46 36,-46 36,10Z" ${st(G, O)}/><path d="M-12,-22 q6,-4 12,0 M0,-27 q6,-4 12,0" stroke="${D}" stroke-width="2" fill="none" stroke-linecap="round"/>` },
          nose: { w: 68, svg: `${stroke2(trunk, O, G, 20, 15)}<path d="M-14,-5 l1,11 M-26,-3 l1,11 M-38,-3 l3,10 M-49,-9 l7,7" stroke="${D}" stroke-width="2" stroke-linecap="round"/><ellipse cx="-57" cy="-31" rx="6" ry="3.4" transform="rotate(-20 -57 -31)" fill="#6e7a87"/>` },
          tail: { w: 42, svg: `${stroke2('M0,0 C14,2 24,8 32,16', O, G, 7, 4)}<path d="M31,14 l8,10 M33,15 l3,12 M29,16 l-3,11" stroke="#3b3f46" stroke-width="3" stroke-linecap="round"/>` },
          feet: mir(`<path d="M-44,0 L-44,-17 Q-44,-24 -36,-24 L-16,-24 Q-8,-24 -8,-17 L-8,0Z" ${st(G, O)}/><g fill="${Nl}"><ellipse cx="-38" cy="-3.5" rx="3.4" ry="2.8"/><ellipse cx="-26" cy="-3.5" rx="3.4" ry="2.8"/><ellipse cx="-14" cy="-3.5" rx="3.4" ry="2.8"/></g>`), fh: 26,
          food: { svg: `<path d="M-26,0 A26,26 0 0 1 26,0Z" fill="#3e9b3a" stroke="#256b22" stroke-width="2"/><path d="M-22,0 A22,22 0 0 1 22,0Z" fill="#f4fbe6"/><path d="M-19,0 A19,19 0 0 1 19,0Z" fill="#ff5a6e"/><g fill="#2b1d1d"><ellipse cx="-9" cy="-7" rx="1.5" ry="2.4"/><ellipse cx="0" cy="-12" rx="1.5" ry="2.4"/><ellipse cx="9" cy="-7" rx="1.5" ry="2.4"/><ellipse cx="-4" cy="-3" rx="1.5" ry="2.4"/><ellipse cx="5" cy="-3" rx="1.5" ry="2.4"/></g>`, bites: [[-6, -25, 8], [10, -23, 8]] },
          pattern: `<rect x="-30" y="-30" width="60" height="60" fill="${G}"/><path d="M-22,-14 q8,4 16,0 M2,-18 q8,4 16,0 M-16,0 q8,4 16,0 M6,6 q8,4 16,0 M-24,14 q8,4 16,0 M4,20 q8,4 16,0" stroke="${D}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
          track: { k: 1.35, svg: `<ellipse cx="0" cy="0" rx="9" ry="10"/><ellipse cx="-6" cy="-13" rx="2.6" ry="2"/><ellipse cx="-2" cy="-14.5" rx="2.6" ry="2"/><ellipse cx="2" cy="-14.5" rx="2.6" ry="2"/><ellipse cx="6" cy="-13" rx="2.6" ry="2"/>` }
        };
      })(),
      giraffe: (() => {
        const Y = '#f4c552', Pt = '#c47c2e', O = '#9a6420', D = '#5a3a1e', T = '#7552b3', Sn = '#fadf9e';
        const spots = arr => arr.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${Pt}"/>`).join('');
        const leg = x => `<rect x="${x}" y="-82" width="9" height="82" rx="3" ${st(Y, O, 2)}/><circle cx="${x + 4.5}" cy="-40" r="5.5" ${st(Y, O, 2)}/><rect x="${x - 1}" y="-8" width="11" height="8" rx="2" fill="${D}"/>`;
        return {
          body: `${leg(-32)}${leg(-19)}${leg(26)}${leg(39)}
            <path d="M50,-98 C56,-86 58,-74 60,-58" stroke="${O}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M58,-64 C64,-58 64,-50 60,-46 C56,-50 54,-56 56,-62Z" fill="${D}"/>
            <ellipse cx="6" cy="-94" rx="48" ry="25" ${st(Y, O)}/>
            ${spots([[-22, -98, 7], [-4, -104, 8], [16, -98, 8], [36, -100, 6.5], [6, -84, 6.5], [-14, -84, 6], [28, -84, 6], [44, -90, 4.5]])}
            <path d="M-36,-104 C-42,-140 -46,-170 -50,-196 L-31,-200 C-27,-170 -20,-138 -10,-108Z" ${st(Y, O)}/>
            ${spots([[-36, -128, 5], [-28, -122, 4], [-40, -152, 5], [-32, -146, 4], [-42, -176, 4.5], [-35, -170, 3.5]])}
            <path d="M-31,-198 C-28,-172 -21,-142 -12,-112" stroke="${D}" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="5 4"/>
            ${stroke2('M-50,-216 L-49,-234 M-40,-216 L-37,-232', O, Y, 6, 3.4)}<circle cx="-49" cy="-235" r="4.4" fill="${D}"/><circle cx="-37" cy="-233" r="4.4" fill="${D}"/>
            <ellipse cx="-30" cy="-214" rx="9" ry="4.5" transform="rotate(-25 -30 -214)" ${st(Y, O, 2)}/>
            <ellipse cx="-54" cy="-207" rx="23" ry="14" transform="rotate(-10 -54 -207)" ${st(Y, O)}/>
            <ellipse cx="-71" cy="-202" rx="11" ry="9.5" ${st(Sn, O, 2)}/><ellipse cx="-75" cy="-205" rx="2" ry="1.4" fill="${D}"/>
            ${eyeB(-52, -212, .78)}<path d="M-57,-219 l-2,-3 M-53,-220 l0,-3.5 M-49,-219 l2,-3" stroke="${D}" stroke-width="1.4" stroke-linecap="round"/>
            <path d="M-74,-197 q5,4 10,1" stroke="${O}" stroke-width="2" fill="none" stroke-linecap="round"/>${cheek(-44, -202)}`,
          head: [-56, -210], bub: [-14, -214, 1],
          eyes: { c: '#3e2a18', ring: Y, lash: true },
          top: { h: 92, svg: `<g transform="scale(.75)"><path d="M-10,14 C-12,-28 -14,-58 -17,-84 L-1,-88 C2,-58 6,-28 10,14Z" ${st(Y, O)}/>${spots([[-4, -10, 4.5], [-8, -34, 4.5], [0, -28, 3.5], [-10, -58, 4], [-3, -52, 3.5], [-10, -78, 3]])}<path d="M4,12 C2,-30 1,-58 -1,-84" stroke="${D}" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-dasharray="5 4"/>${stroke2('M-14,-104 L-13,-120 M-5,-104 L-2,-118', O, Y, 5.5, 3)}<circle cx="-13" cy="-121" r="4" fill="${D}"/><circle cx="-2" cy="-119" r="4" fill="${D}"/><ellipse cx="3" cy="-101" rx="8" ry="4" transform="rotate(-25 3 -101)" ${st(Y, O, 2)}/><ellipse cx="-17" cy="-94" rx="21" ry="12.5" transform="rotate(-10 -17 -94)" ${st(Y, O)}/><ellipse cx="-33" cy="-89" rx="10" ry="8.5" ${st(Sn, O, 2)}/>${eyeB(-16, -98, .7)}</g>` },
          nose: { w: 62, svg: `<ellipse cx="-6" cy="-2" rx="18" ry="13" ${st(Sn, O)}/><ellipse cx="-17" cy="-8" rx="2.6" ry="1.7" fill="${D}"/><path d="M-20,4 C-38,6 -52,0 -59,-12 C-62,-19 -55,-23 -51,-17 C-47,-9 -39,-4 -22,-2Z" fill="${T}" stroke="#4a3280" stroke-width="2"/>` },
          tail: { w: 50, svg: `${stroke2('M0,0 C16,4 28,10 38,18', O, Y, 6.5, 3.6)}<circle cx="14" cy="4" r="2" fill="${Pt}"/><circle cx="26" cy="9" r="1.8" fill="${Pt}"/><path d="M36,15 C44,20 48,27 46,34 C40,30 35,25 34,18Z" fill="${D}"/>` },
          feet: [-30, 12].map(x => `<rect x="${x}" y="-34" width="9" height="34" rx="2" ${st(Y, O, 2)}/><circle cx="${x + 4.5}" cy="-20" r="2.4" fill="${Pt}"/><rect x="${x - 1.5}" y="-8" width="12" height="8" rx="2" fill="${D}"/>`).join(''), fh: 34,
          food: { svg: `<path d="M-28,-3 Q0,-12 26,-6" stroke="#7a5230" stroke-width="3" fill="none" stroke-linecap="round"/>` + [[-20, -11, -30], [-12, -15, 20], [-4, -12, -40], [4, -17, 25], [12, -13, -30], [19, -16, 30], [-10, -4, 60], [8, -4, -60]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="6.5" ry="3.6" transform="rotate(${r} ${x} ${y})" fill="#5fae3e" stroke="#3c7d24" stroke-width="1.2"/>`).join(''), bites: [[18, -13, 9], [4, -15, 9]] },
          pattern: `<rect x="-30" y="-30" width="60" height="60" fill="#f7e2b0"/><g fill="${Pt}"><path d="M-30,-30 L-6,-30 L-4,-12 L-22,-6 L-30,-10Z"/><path d="M0,-30 L30,-30 L30,-8 L12,-4 L2,-14Z"/><path d="M-28,-2 L-8,-6 L-2,12 L-14,26 L-30,22Z"/><path d="M4,-8 L28,-2 L30,20 L14,26 L4,12Z"/><path d="M-10,22 L4,18 L10,30 L-12,30Z"/></g>`,
          track: { k: .95, svg: `<path d="M-1,-11 C-7,-11 -8,-2 -7,6 C-6,10 -2,10 -1,6Z"/><path d="M1,-11 C7,-11 8,-2 7,6 C6,10 2,10 1,6Z"/>` }
        };
      })(),
      flamingo: (() => {
        const Pk = '#ff8fb3', Sh = '#f06a99', L = '#ffc6d9', O = '#c64777', Bk = '#f7ede4', K = '#26222a', Lg = '#f07aa2';
        const neck = 'M-18,-98 C-40,-112 -36,-138 -14,-150 C6,-162 2,-184 -15,-188';
        const loop = 'M-22,14 C-26,-36 -6,-66 12,-54 C24,-45 22,-18 16,14';
        return {
          body: `
            ${stroke2('M4,-72 L4,-4', O, Lg, 6.5, 4)}<circle cx="4" cy="-36" r="3.6" fill="${Lg}" stroke="${O}" stroke-width="1.6"/>
            <path d="M8,0 L-15,0 Q-11,-6 4,-5Z" fill="${Lg}" stroke="${O}" stroke-width="1.6" stroke-linejoin="round"/>
            ${stroke2('M12,-72 L26,-48 L8,-44', O, Lg, 6, 3.6)}
            <path d="M36,-98 L64,-108 L58,-95 L70,-88 L40,-80Z" ${st(Sh, O)}/><path d="M58,-95 L70,-88 L60,-86Z" fill="${K}"/>
            <ellipse cx="10" cy="-90" rx="38" ry="23" ${st(Pk, O)}/>
            <path d="M-6,-97 C10,-108 36,-104 45,-93 C30,-84 8,-83 -6,-97Z" fill="${L}"/>
            ${stroke2(neck, O, Pk, 13, 9)}
            <circle cx="-19" cy="-190" r="12.5" ${st(Pk, O)}/>
            <path d="M-29,-194 C-42,-196 -48,-190 -50,-179 C-46,-183 -40,-185 -31,-183Z" fill="${Bk}" stroke="${O}" stroke-width="1.6" stroke-linejoin="round"/>
            <path d="M-46.5,-189 C-49,-186 -50,-183 -50,-179 C-47,-182 -45.5,-184 -43,-185Z" fill="${K}"/>
            ${eyeB(-17, -193, .7)}${cheek(-11, -185)}`,
          head: [-20, -190], bub: [12, -194, 1],
          eyes: { c: '#f2b705', ring: Pk, r: 6 },
          top: { h: 64, svg: stroke2(loop, O, Pk, 13, 9) },
          nose: { w: 56, svg: `<g transform="translate(-14 0)"><circle cx="-5" cy="0" r="12.5" ${st(Pk, O)}/><path d="M-15,-4 C-27,-6 -35,0 -38,12 C-34,8 -28,6 -17,6Z" fill="${Bk}" stroke="${O}" stroke-width="1.6" stroke-linejoin="round"/><path d="M-34.5,4.5 C-37,7 -38,10 -38,12 C-35,9 -33.5,8 -31,7Z" fill="${K}"/>${eyeB(-4, -3, .62)}</g>` },
          tail: { w: 46, svg: `<g transform="translate(10 0)"><path d="M0,-8 L30,-16 L24,-4 L37,2 L0,9Z" ${st(Sh, O)}/><path d="M24,-4 L37,2 L26,4Z" fill="${K}"/><path d="M4,-2 L22,-8 M4,3 L24,2" stroke="${L}" stroke-width="2" stroke-linecap="round"/></g>` },
          feet: `${stroke2('M2,-40 L2,-3', O, Lg, 6.5, 4)}<circle cx="2" cy="-22" r="3.4" fill="${Lg}" stroke="${O}" stroke-width="1.6"/><path d="M6,0 L-17,0 Q-13,-6 2,-5Z" fill="${Lg}" stroke="${O}" stroke-width="1.6" stroke-linejoin="round"/>`, fh: 40,
          food: { svg: [[-19, 0], [1, -2], [20, 0]].map(([x, y]) => `<g transform="translate(${x} ${y}) scale(1.35)"><path d="M-7,-3 C-7,-12 6,-13 8,-6 C9,-1 5,2 1,0 C4,-2 4,-6 0,-7 C-3,-7 -4,-4 -3,-1Z" fill="#ff7a59" stroke="#c4472c" stroke-width="1.2"/><path d="M-3,-1 L-7,1 L-6,-3Z" fill="#ff9a7a" stroke="#c4472c" stroke-width="1"/><path d="M7,-8 q4,-6 9,-6 M7,-7 q5,-3 9,-1" stroke="#c4472c" stroke-width="1" fill="none"/></g>`).join(''), bites: [[22, -8, 14], [3, -9, 14]] },
          pattern: `<rect x="-30" y="-30" width="60" height="60" fill="${Pk}"/>` + [[-24, -20], [-8, -20], [8, -20], [24, -20], [-16, -6], [0, -6], [16, -6], [-24, 8], [-8, 8], [8, 8], [24, 8], [-16, 22], [0, 22], [16, 22]].map(([x, y]) => `<path d="M${x - 8},${y} Q${x},${y + 10} ${x + 8},${y}" stroke="${Sh}" stroke-width="2.2" fill="none"/>`).join(''),
          track: { k: 1, svg: `<path d="M0,6 L-7,-8 M0,6 L0,-10 M0,6 L7,-8" stroke="var(--track)" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M-6,-6 Q0,-2 6,-6 L0,5Z" opacity=".6"/>` }
        };
      })(),
      skunk: (() => {
        const B = '#2c2d37', Wt = '#f4f4f0', O = '#62647a', P = '#ff9fb2';
        return {
          body: `
            <path d="M30,-44 C58,-52 74,-96 62,-130 C54,-152 26,-158 16,-142 C10,-130 22,-122 30,-130 C42,-114 40,-84 18,-60Z" ${st(B, O)}/>
            <path d="M36,-60 C54,-78 60,-108 52,-130 C47,-142 34,-146 28,-140 C40,-132 46,-108 34,-82Z" fill="${Wt}"/>
            ${[-32, -16, 12, 26].map(x => `<rect x="${x}" y="-26" width="12" height="26" rx="5" ${st(B, O, 2)}/>`).join('')}
            <ellipse cx="2" cy="-40" rx="40" ry="26" ${st(B, O)}/>
            <path d="M-30,-60 C-10,-68 20,-66 36,-52 C20,-56 -10,-57 -30,-53Z" fill="${Wt}"/>
            <circle cx="-38" cy="-58" r="22" ${st(B, O)}/>
            <circle cx="-30" cy="-79" r="6.5" ${st(B, O, 2)}/>
            <path d="M-52,-62 C-66,-60 -74,-54 -77,-48 C-71,-43 -59,-43 -50,-47Z" ${st(B, O)}/>
            <path d="M-70,-53 C-60,-63 -48,-75 -36,-79 L-32,-73 C-44,-69 -56,-59 -64,-49Z" fill="${Wt}"/>
            <ellipse cx="-77" cy="-48" rx="4.2" ry="3.6" fill="#0d0d10"/><circle cx="-78.5" cy="-49.5" r="1.2" fill="#fff" opacity=".7"/>
            <g class="blink"><circle cx="-45" cy="-61" r="6.4" fill="#fff"/><circle cx="-46" cy="-60.4" r="4.4" fill="#1d1b2b"/><circle cx="-44.6" cy="-62.4" r="1.6" fill="#fff"/></g>
            ${cheek(-50, -50, P)}<path d="M-62,-45 q4,4 9,2" stroke="${O}" stroke-width="2" fill="none" stroke-linecap="round"/>`,
          head: [-42, -60], bub: [-66, -126, 0],
          eyes: { c: '#3a2a20', ring: B, stripe: Wt },
          top: { h: 54, svg: `<circle cx="-20" cy="-36" r="8" ${st(B, O, 2)}/><circle cx="20" cy="-36" r="8" ${st(B, O, 2)}/><path d="M-30,10 C-30,-52 30,-52 30,10Z" ${st(B, O)}/><path d="M-6,10 L-5,-30 C-2,-36 2,-36 5,-30 L6,10Z" fill="${Wt}"/>` },
          nose: { w: 52, svg: `<g transform="translate(-14 0)"><path d="M8,-12 C-14,-12 -26,-6 -33,0 C-26,6 -14,8 8,8Z" ${st(B, O)}/><path d="M8,-10 C-10,-10 -20,-6 -27,-2 C-18,-4 -8,-6 8,-4Z" fill="${Wt}"/><ellipse cx="-33" cy="0" rx="4.6" ry="3.9" fill="#0d0d10"/><circle cx="-34.5" cy="-1.4" r="1.2" fill="#fff" opacity=".7"/></g>` },
          tail: { w: 62, svg: `<path d="M0,-12 C28,-14 52,-30 60,-52 C64,-66 52,-74 44,-66 C40,-48 24,-32 0,8Z" ${st(B, O)}/><path d="M6,-8 C26,-12 44,-26 50,-48 C52,-58 48,-62 45,-60 C42,-44 28,-28 6,-2Z" fill="${Wt}"/>` },
          feet: [-26, 12].map(x => `<rect x="${x}" y="-24" width="13" height="24" rx="5" ${st(B, O, 2)}/><path d="M${x + 1},-1 l-3,1 M${x + 1},-4 l-3,1" stroke="${Wt}" stroke-width="1.4" stroke-linecap="round"/>`).join(''), fh: 26,
          food: { svg: [[-18, -6], [1, -8], [19, -6]].map(([x, y]) => `<g transform="translate(${x} ${y}) scale(1.45)"><ellipse cx="0" cy="0" rx="6" ry="4.6" fill="#7b3fb3" stroke="#4a2275" stroke-width="1.2"/><path d="M0,-4.6 L0,4.6" stroke="#4a2275" stroke-width="1"/><circle cx="-6.5" cy="0" r="2.6" fill="#2b2233"/><path d="M-8,-2 l-3,-3 M-8,2 l-3,3" stroke="#2b2233" stroke-width="1"/><circle cx="2" cy="-2" r="1.2" fill="#fff" opacity=".6"/></g>`).join(''), bites: [[19, -6, 13], [1, -8, 13]] },
          pattern: `<rect x="-30" y="-30" width="60" height="60" fill="${B}"/><path d="M-30,-2 C-10,-14 10,-14 30,-4 L30,10 C10,0 -10,0 -30,12Z" fill="${Wt}"/>`,
          track: { k: .75, svg: `<path d="M-6,4 C-6,-1 6,-1 6,4 C6,8 -6,8 -6,4Z"/><circle cx="-7" cy="-4" r="2"/><circle cx="-3.6" cy="-7.2" r="2"/><circle cx="0" cy="-8.2" r="2"/><circle cx="3.6" cy="-7.2" r="2"/><circle cx="7" cy="-4" r="2"/>` }
        };
      })(),
      trex: (() => {
        const G = '#6fc24a', Sh = '#519e33', Be = '#d4eea8', O = '#2f6e1c';
        const teeth = (x0, x1, y) => { let o = ''; for (let x = x0; x <= x1; x += 7) o += `<path d="M${x},${y} l3,6 l3,-6Z" fill="#fff" stroke="#b9c6b0" stroke-width=".8"/>`; return o; };
        const arm = 'M-14,16 L-18,-34 L-29,-47 M-18,-34 L-9,-51';
        return {
          body: `
            <path d="M18,-92 C60,-94 98,-72 114,-48 C96,-56 60,-58 24,-52Z" ${st(G, O)}/>
            <g fill="${Sh}"><circle cx="54" cy="-74" r="4"/><circle cx="74" cy="-66" r="3.4"/><circle cx="92" cy="-58" r="2.6"/></g>
            <ellipse cx="18" cy="-46" rx="24" ry="30" ${st(G, O)}/>
            <path d="M8,-24 L10,-8 L-10,-6 Q-16,-3 -13,2 L30,2 Q34,-1 30,-6 L27,-24Z" ${st(G, O)}/>
            <path d="M-13,2 l-4,0 l4,-4Z M-2,2 l-4,0 l4,-4Z" fill="#fff"/>
            <ellipse cx="-2" cy="-88" rx="38" ry="36" transform="rotate(-20 -2 -88)" ${st(G, O)}/>
            <ellipse cx="-16" cy="-80" rx="19" ry="26" transform="rotate(-20 -16 -80)" fill="${Be}"/>
            <g fill="${Sh}"><circle cx="8" cy="-112" r="4"/><circle cx="22" cy="-100" r="3.4"/><circle cx="14" cy="-92" r="2.6"/></g>
            <g class="wave">${stroke2('M-30,-92 L-44,-86 L-47,-79 M-44,-86 L-50,-90', O, G, 6.5, 3.6)}</g>
            <path d="M-80,-138 C-72,-122 -42,-116 -18,-124 C-12,-128 -12,-134 -18,-137Z" ${st(G, O)}/>
            <path d="M-8,-150 C-8,-178 -40,-184 -64,-176 C-82,-170 -88,-152 -82,-140 L-20,-136 C-12,-138 -8,-142 -8,-150Z" ${st(G, O)}/>
            ${teeth(-78, -32, -140)}
            ${eyeB(-38, -160, .9)}<path d="M-48,-171 Q-38,-178 -27,-171" stroke="${O}" stroke-width="3" fill="none" stroke-linecap="round"/>
            <ellipse cx="-76" cy="-161" rx="3" ry="2" fill="${O}"/>${cheek(-26, -146)}`,
          head: [-46, -158], bub: [2, -182, 1],
          eyes: { c: '#f5b51b', slit: true, ring: G, brow: O },
          top: { h: 56, svg: `<g class="twitch">${mir(stroke2(arm, O, G, 9, 5.6) + '<circle cx="-29.5" cy="-47.5" r="2.6" fill="#fff"/><circle cx="-8.6" cy="-51.6" r="2.6" fill="#fff"/>')}</g>` },
          nose: { w: 68, svg: `<path d="M-56,2 C-48,13 -20,15 10,13 L10,2Z" ${st(G, O)}/><path d="M10,-20 C-20,-24 -50,-20 -62,-10 C-66,-4 -62,0 -56,0 L10,1Z" ${st(G, O)}/>${teeth(-54, -6, 0)}<ellipse cx="-55" cy="-12" rx="3" ry="2" fill="${O}"/>` },
          tail: { w: 78, svg: `<path d="M0,-18 C26,-18 58,-8 78,7 C58,5 26,10 0,14Z" ${st(G, O)}/><g fill="${Sh}"><circle cx="19" cy="-6" r="4"/><circle cx="38" cy="-2" r="3.4"/><circle cx="55" cy="2" r="2.6"/></g>` },
          feet: mir(`<path d="M-44,0 Q-46,-6 -40,-8 L-38,-24 L-12,-24 L-12,-8 Q-6,-6 -8,0Z" ${st(G, O)}/><path d="M-46,0 l-3,0 l3,-4Z M-33,0 l-3,0 l3,-4Z M-20,0 l-3,0 l3,-4Z" fill="#fff" stroke="${O}" stroke-width="1"/>`), fh: 26,
          food: { svg: `<path d="M-24,-9 C-24,-24 6,-26 10,-13 C12,-4 4,4 -10,4 C-20,4 -24,0 -24,-9Z" fill="#c8652e" stroke="#7c3a14" stroke-width="2"/><path d="M-16,-14 q6,-4 12,-2" stroke="#e8975e" stroke-width="2.4" fill="none" stroke-linecap="round"/><rect x="7" y="-12" width="17" height="6.5" rx="3" fill="#f4ecd8" stroke="#b9a988" stroke-width="1.4"/><circle cx="25" cy="-13" r="4" fill="#f4ecd8" stroke="#b9a988" stroke-width="1.4"/><circle cx="25" cy="-5" r="4" fill="#f4ecd8" stroke="#b9a988" stroke-width="1.4"/>`, bites: [[-20, -21, 8], [-6, -25, 8]] },
          pattern: `<rect x="-30" y="-30" width="60" height="60" fill="${G}"/>` + (() => { let o = ''; for (let r = 0, y = -26; y <= 28; y += 9, r++) for (let x = -26 + (r % 2) * 4.5; x <= 28; x += 9) o += `<circle cx="${n1(x)}" cy="${y}" r="3.6" fill="none" stroke="${Sh}" stroke-width="1.6"/>`; return o; })() + `<circle cx="-8" cy="-6" r="7" fill="${Sh}" opacity=".7"/><circle cx="12" cy="10" r="5" fill="${Sh}" opacity=".7"/>`,
          track: { k: 1.5, svg: `<path d="M0,6 C-4,6 -5,2 -4,-1 L-9,-10 C-10,-12 -7,-13 -6,-11 L-1,-4 L0,-12 C0,-14 2,-14 2,-12 L2,-4 L7,-11 C8,-13 11,-12 10,-10 L5,-1 C6,2 4,6 0,6Z"/>` }
        };
      })()
    };
    const KINDS = Object.keys(ANIMALS);

    // The eyes that peek out of the dark gap in the bush. They glow a little at night.
    function eyesSvg(E) {
      const r = E.r || 7, gap = 15;
      let o = E.stripe ? `<path d="M-3.5,${-r * 3} L3.5,${-r * 3} L2.5,${n1(r * 1.3)} L-2.5,${n1(r * 1.3)}Z" fill="${E.stripe}"/>` : '';
      [-1, 1].forEach(sg => {
        const x = sg * gap;
        if (E.ring) o += `<ellipse cx="${x}" cy="0" rx="${n1(r * 1.75)}" ry="${n1(r * 1.95)}" transform="rotate(${(E.rot || 0) * -sg} ${x} 0)" fill="${E.ring}"/>`;
        o += `<g class="eyeW"><ellipse cx="${x}" cy="0" rx="${r}" ry="${n1(r * 1.12)}" fill="#fff"/><circle cx="${x}" cy="${n1(r * .12)}" r="${n1(r * .7)}" fill="${E.c}"/>` +
          (E.slit ? `<ellipse cx="${x}" cy="${n1(r * .12)}" rx="${n1(r * .17)}" ry="${n1(r * .56)}" fill="#111"/>` : `<circle cx="${x}" cy="${n1(r * .12)}" r="${n1(r * .36)}" fill="#111"/>`) +
          `<circle cx="${n1(x + r * .28)}" cy="${n1(-r * .32)}" r="${n1(r * .22)}" fill="#fff"/></g>`;
        if (E.lash) o += `<path d="M${n1(x - r * .7)},${n1(-r * 1.0)} l${n1(-r * .32)},${n1(-r * .42)} M${x},${n1(-r * 1.15)} l0,${n1(-r * .48)} M${n1(x + r * .7)},${n1(-r * 1.0)} l${n1(r * .32)},${n1(-r * .42)}" stroke="#1d1b2b" stroke-width="1.6" stroke-linecap="round"/>`;
        if (E.brow) o += `<path d="M${n1(x - sg * r * 1.2)},${n1(-r * 1.15)} L${n1(x + sg * r * 1.4)},${n1(-r * 1.75)}" stroke="${E.brow}" stroke-width="3.2" stroke-linecap="round"/>`;
      });
      return o;
    }

    // ---- The bush, in design units. The window fits the box x -175..175, y -242..28 (the ground is y = 0). ----
    const D = { x0: -175, x1: 175, y0: -242, y1: 28 }, DW = D.x1 - D.x0, DH = D.y1 - D.y0, DC = (D.y0 + D.y1) / 2;
    const BUSH = { cx: 0, cy: -94, rx: 105, ry: 72 };
    const AT = { top: [-22, -150], nose: [-90, -78], tail: [84, -64], feet: [-6, 0], eyes: [-35, -102], peep: [42, -98], food: [-106, 4] };
    // The side clues are drawn a little larger than life, so they read from the back of the room.
    const PK = { nose: 1.15, tail: 1.15, feet: 1.2, food: 1.25, eyes: 1.15 };
    const ALL = ['eyes', 'feet', 'food', 'tail', 'top', 'nose', 'tracks', 'pattern'];
    // The order the clues come out: vague first, plain last.
    const ORDER = { easy: ['eyes', 'feet', 'food', 'tail', 'top', 'nose'], tricky: ['tracks', 'pattern', 'food', 'feet', 'tail', 'eyes', 'top', 'nose'] };
    const leafD = 'M0,-7 C5,-5 6,3 0,8 C-6,3 -5,-5 0,-7Z';
    const LEAFC = ['var(--leaf-1)', 'var(--leaf-2)', 'var(--leaf-3)'];
    const BURST = 30;
    // Where fallen leaves land, in front of the bush.
    const PILE = (() => { const r = C.rng(41), a = []; for (let i = 0; i < 80; i++) { const side = i % 2 ? 1 : -1, x = side * (12 + r() * 120); a.push({ x: n1(x), y: n1(-1 + r() * 17 - Math.max(0, Math.abs(x) - 100) * .1), rot: Math.round(r() * 360), c: LEAFC[i % 3], s: +(1 + r() * .5).toFixed(2) }); } return a; })();

    function bushSvg() {
      const r = C.rng(5), { cx, cy, rx, ry } = BUSH, N = 26, bumps = [];
      for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; bumps.push([n1(cx + Math.cos(a) * rx * .9), n1(cy + Math.sin(a) * ry * .86), 15 + (i % 3) * 3]); }
      const blob = (grow, fill) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx + grow}" ry="${ry + grow}" fill="${fill}"/>` + bumps.map(([x, y, rr]) => `<circle cx="${x}" cy="${y}" r="${rr + grow}" fill="${fill}"/>`).join('');
      const clumps = [[-58, -124, 28], [-6, -138, 32], [48, -128, 28], [-80, -88, 24], [80, -84, 22], [-30, -100, 30], [28, -96, 32], [-54, -60, 24], [4, -58, 28], [58, -58, 22]];
      let o = `<path d="M-20,2 L-15,-24 M22,2 L17,-24 M-20,-8 l-8,-6 M22,-10 l7,-6" stroke="var(--stem)" stroke-width="5" stroke-linecap="round"/>`;
      o += blob(3.5, 'var(--bush-o)') + blob(0, 'var(--bush-1)');
      clumps.forEach(([x, y, rr]) => { o += `<circle cx="${x}" cy="${y}" r="${rr}" fill="var(--bush-2)"/><circle cx="${n1(x - rr * .25)}" cy="${n1(y - rr * .3)}" r="${n1(rr * .55)}" fill="var(--bush-3)" opacity=".55"/>`; });
      for (let i = 0; i < 46; i++) {
        const a = r() * Math.PI * 2, d = Math.sqrt(r()) * .9, x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d;
        o += `<path d="${leafD}" transform="translate(${n1(x)} ${n1(y)}) rotate(${Math.round(r() * 360)}) scale(${(.9 + r() * .7).toFixed(2)})" fill="${i % 3 ? 'var(--bush-3)' : 'var(--bush-o)'}" opacity="${i % 3 ? .75 : .4}"/>`;
      }
      [[-70, -130, '#ffffff'], [62, -140, '#ffd1e0'], [-88, -70, '#ffd1e0'], [86, -100, '#ffffff'], [10, -52, '#ffffff'], [-8, -158, '#ffe58a']].forEach(([x, y, c]) => {
        let f = ''; for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; f += `<circle cx="${n1(x + Math.cos(a) * 3.6)}" cy="${n1(y + Math.sin(a) * 3.6)}" r="2.9" fill="${c}"/>`; }
        o += f + `<circle cx="${x}" cy="${y}" r="2.2" fill="#ffb300"/>`;
      });
      return o;
    }
    // The bush's outline, so a clue can sit just inside it.
    function bushTop(x) { const { cx, cy, rx, ry } = BUSH, k = 1 - Math.pow((x - cx) / rx, 2); return cy - ry * Math.sqrt(Math.max(0, k)); }

    // ---- The page ----
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('scene'), askEl = $('ask'), countEl = $('count'), prizeEl = $('prize'), bubble = $('bubble'), bubbleT = $('bubbleT');
    let kind = 'bunny', built = '';   // built: the animal that's in the bush now
    let turn = 0;   // goes up at each redraw: an ending that still plays stops
    const now = () => C.gen() + '.' + turn;
    let curAm = {}, out = false, tw = null, geo = { w: 0, h: 0, k: 1 }, E = {}, outFit = { sc: 1, tx: 0, bb: null };

    // The fixed parts of the picture. The sky and ground are redrawn on resize; the animal on each new round.
    svg.innerHTML = `<defs>
        <linearGradient id="grassG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--grass-1)"/><stop offset="1" style="stop-color:var(--grass-2)"/></linearGradient>
        <radialGradient id="sunG"><stop offset="0" style="stop-color:var(--sun-2)" stop-opacity=".9"/><stop offset="1" style="stop-color:var(--sun-2)" stop-opacity="0"/></radialGradient>
        <clipPath id="behindClip"><rect x="-600" y="-600" width="1200" height="580"/></clipPath>
        <clipPath id="peepClip"><circle id="peepCut" cx="0" cy="0" r="24"/></clipPath>
        <mask id="biteM" maskUnits="userSpaceOnUse" x="-80" y="-80" width="160" height="120"><rect x="-80" y="-80" width="160" height="120" fill="#fff"/><g id="biteHoles"></g></mask>
      </defs>
      <g id="sky"></g><g id="land"></g>
      <g id="tracks" fill="var(--track)"></g>
      <g id="pile"></g>
      <g id="behind" clip-path="url(#behindClip)">
        <g transform="translate(${AT.top})"><g id="p-top"></g></g>
        <g transform="translate(${AT.nose})"><g id="p-nose"></g></g>
        <g transform="translate(${AT.tail})"><g id="p-tail"></g></g>
      </g>
      <g transform="translate(${AT.feet})"><g id="p-feet"></g></g>
      <g id="outG"><ellipse id="outShade" cx="0" cy="0" rx="60" ry="7" fill="var(--shade)"/><g id="outIn"></g></g>
      <g id="bushWrap"><ellipse cx="0" cy="0" rx="104" ry="9" fill="var(--shade)"/><g id="bushIn">${bushSvg()}
        <g id="hollow" transform="translate(${AT.eyes}) scale(${PK.eyes})"><ellipse cx="0" cy="0" rx="34" ry="20" fill="var(--bush-o)"/><ellipse cx="0" cy="1" rx="30" ry="17" fill="var(--hollow)"/></g>
        <g transform="translate(${AT.eyes})"><g id="eyesG"></g></g>
        <g id="peep" transform="translate(${AT.peep})"><g clip-path="url(#peepClip)"><g id="peepArt"></g></g><circle id="peepRing" r="24" fill="none" stroke="var(--bush-o)" stroke-width="4.5"/><circle id="peepLeaves" r="26.5" fill="none" stroke="var(--bush-3)" stroke-width="5" stroke-dasharray="4 5" stroke-linecap="round"/></g>
      </g></g>
      <g transform="translate(${AT.food}) scale(${PK.food})"><g id="p-food" mask="url(#biteM)"></g></g>
      <g id="fx"></g>`;
    ['sky', 'land', 'tracks', 'pile', 'p-top', 'p-nose', 'p-tail', 'p-feet', 'outG', 'outShade', 'outIn', 'bushWrap', 'bushIn', 'hollow', 'eyesG', 'peep', 'peepCut', 'peepArt', 'peepRing', 'peepLeaves', 'p-food', 'biteHoles', 'fx'].forEach(id => E[id] = svg.querySelector('#' + id));

    function buildAnimal() {
      if (built === kind) return;
      built = kind;
      const A = ANIMALS[kind];
      E['p-top'].innerHTML = `<g class="mv">${A.top.svg}</g>`;
      E['p-nose'].innerHTML = `<g class="mv"><g class="sniff">${A.nose.svg}</g></g>`;
      E['p-tail'].innerHTML = `<g class="mv"><g class="wag">${A.tail.svg}</g></g>`;
      E['p-feet'].innerHTML = `<g class="mv"><g class="tap">${A.feet}</g></g>`;
      E.eyesG.innerHTML = `<g class="mv"><g class="blinker">${eyesSvg(A.eyes)}</g></g>`;
      E.peepArt.innerHTML = A.pattern;
      E['p-food'].innerHTML = A.food.svg;
      E.biteHoles.innerHTML = A.food.bites.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#000" style="display:none"/>`).join('');
      // Footprints along the path, from the front of the window to the bush.
      const P = tt => { const u = 1 - tt; return [u * u * 150 + 2 * u * tt * 104 + tt * tt * 48, u * u * 25 + 2 * u * tt * 14 + tt * tt * 1]; };
      let tr = '';
      for (let i = 0; i < 6; i++) {
        const tt = i / 5 * .96, [x, y] = P(tt), [x2, y2] = P(Math.min(1, tt + .02)), side = i % 2 ? 1 : -1;
        const ang = Math.atan2(y2 - y, x2 - x), nx = -Math.sin(ang), ny = Math.cos(ang), sc = 1.35 * A.track.k * (1 - tt * .3);
        tr += `<g class="pr" transform="translate(${n1(x + nx * side * 8)} ${n1(y + ny * side * 4)}) scale(${sc.toFixed(2)} ${(sc * .6).toFixed(2)}) rotate(${n1(ang * 180 / Math.PI + 90)})">${A.track.svg}</g>`;
      }
      E.tracks.innerHTML = tr;
      // The whole animal, sized to stand where the bush was.
      E.outIn.innerHTML = `<g class="breathe">${A.body}</g>`;
      const was = E.outG.style.display;
      E.outG.style.display = ''; E.outG.style.visibility = 'hidden';
      svg.classList.add('measure');   // (its arms wave: every device measures them still)
      const bb = E.outIn.getBBox();
      svg.classList.remove('measure');
      E.outG.style.visibility = ''; E.outG.style.display = was;
      const sc = Math.min(1.15, 232 / bb.height, 320 / bb.width), tx = -(bb.x + bb.width / 2) * sc;
      E.outIn.setAttribute('transform', `translate(${n1(tx)} 0) scale(${sc.toFixed(3)})`);
      E.outShade.setAttribute('rx', n1(Math.min(120, bb.width * sc * .45)));
      outFit = { sc, tx, bb };
    }
    // outIn carries its fit as an attribute; the pop animates a wrapper so the two don't fight.
    (() => { const wrap = svgEl('g', { id: 'outPop' }); E.outG.insertBefore(wrap, E.outIn); wrap.appendChild(E.outIn); E.outPop = wrap; wrap.style.transformBox = 'fill-box'; wrap.style.transformOrigin = '50% 100%'; })();

    // ---- Which clue shows at each step ----
    function plan(goal = S.goal) {
      const L = ORDER[C.opt('level')], m = goal - 1;
      if (m <= 0) return [];
      let list = L;
      if (m < L.length) { list = []; for (let i = 0; i < m; i++) list.push(L[m === 1 ? L.length - 1 : Math.round(i * (L.length - 1) / (m - 1))]); }
      const n = list.length, starts = list.map((id, i) => 1 + Math.floor(i * m / n));
      return list.map((id, i) => ({ id, s: starts[i], e: i + 1 < n ? starts[i + 1] - 1 : m }));
    }
    // How far each clue is out at a count: 0 hidden, 0.4 just peeking, 1 all the way.
    function amounts(c) {
      const am = {};
      ALL.forEach(id => { am[id] = 0; });
      const p = plan();
      if (S.goal > 0 && c >= S.goal) { p.forEach(x => { if (x.id === 'food' || x.id === 'tracks') am[x.id] = 1; }); return am; }
      p.forEach(x => { am[x.id] = c < x.s ? 0 : Math.min(1, .4 + .6 * (c - x.s + 1) / (x.e - x.s + 1)); });
      return am;
    }
    function applyAm(am) {
      const A = ANIMALS[kind];
      const mv = (id, a, tf) => { const g = E[id].firstElementChild; E[id].style.display = a > 0.001 ? '' : 'none'; if (g) g.setAttribute('transform', tf(a)); };
      mv('p-top', am.top, a => `translate(0 ${n1((1 - a) * (A.top.h - 12))})`);
      mv('p-nose', am.nose, a => `translate(${n1((1 - a) * (A.nose.w - 12) * PK.nose)} 0) scale(${PK.nose})`);
      mv('p-tail', am.tail, a => `translate(${n1(-(1 - a) * (A.tail.w - 10) * PK.tail)} ${n1((1 - a) * 8)}) scale(${PK.tail})`);
      mv('p-feet', am.feet, a => `translate(0 ${n1(-(1 - a) * ((A.fh || 26) * PK.feet + 2))}) scale(${PK.feet})`);
      mv('eyesG', am.eyes, a => `scale(${PK.eyes} ${(PK.eyes * (.12 + .88 * Math.min(1, a))).toFixed(3)})`);
      E.hollow.style.display = am.eyes > 0.001 ? '' : 'none';
      E.hollow.setAttribute('opacity', Math.min(1, .35 + am.eyes).toFixed(2));
      E.peep.style.display = am.pattern > 0.001 ? '' : 'none';
      const pr = n1(24 * (.45 + .55 * Math.min(1, am.pattern)));
      E.peepCut.setAttribute('r', pr); E.peepRing.setAttribute('r', pr); E.peepLeaves.setAttribute('r', n1(pr + 2.5));
      E['p-food'].style.display = am.food > 0.001 ? '' : 'none';
      const nb = A.food.bites.length, bites = am.food >= .999 ? nb : Math.max(0, Math.floor((am.food - .4) / .6 * (nb + 1)));
      [...E.biteHoles.children].forEach((c, i) => { c.style.display = i < bites ? '' : 'none'; });
      const prints = am.tracks >= .999 ? 6 : am.tracks > 0 ? Math.max(2, Math.round(am.tracks * 6)) : 0;
      [...E.tracks.children].forEach((c, i) => { c.style.display = i < prints ? '' : 'none'; });
    }
    let pileN = 0;
    function setPile(n) {
      n = Math.min(PILE.length, n);
      if (E.pile.children.length !== PILE.length) E.pile.innerHTML = PILE.map(p => `<path d="${leafD}" transform="translate(${p.x} ${p.y}) rotate(${p.rot}) scale(${p.s} ${(p.s * .7).toFixed(2)})" fill="${p.c}" stroke="var(--bush-o)" stroke-width=".6" style="display:none"/>`).join('');
      [...E.pile.children].forEach((c, i) => { c.style.display = i < n ? '' : 'none'; });
      pileN = n;
    }

    // ---- Sky and ground, sized to the window ----
    function buildScenery() {
      const { vx0, vy0, vw, vh } = geo, x1 = vx0 + vw, y1 = vy0 + vh, dark = C.dark(), r = C.rng(23);
      const hor = -36;
      let sky = '';
      // The sky's pictures stay under the top line, and under the menu button when it shows.
      const clear = false ? Math.max(geo.topY + geo.topH, 36) : geo.topY + geo.topH;
      const skyTop = vy0 + clear / geo.k;
      if (dark) {
        // No stars behind the words on the top line, or on the moon.
        const mx = Math.min(x1 - 40, D.x1 + 10), my = Math.max(skyTop + 30, -228);
        for (let i = 0; i < Math.round(vw * (hor - skyTop) / 1400); i++) {
          const x = vx0 + r() * vw, y = skyTop + r() * (hor - 30 - skyTop), sr = (.8 + r() * 1.3).toFixed(1), dl = (r() * 3).toFixed(1);
          if (Math.hypot(x - mx, y - my) < 30) continue;
          sky += `<circle class="star" cx="${n1(x)}" cy="${n1(y)}" r="${sr}" fill="#fff" style="animation-delay:${dl}s"/>`;
        }
        sky += `<circle cx="${n1(mx)}" cy="${n1(my)}" r="34" fill="url(#sunG)" opacity=".5"/><path d="M${n1(mx - 4)},${n1(my - 17)} A17,17 0 1 0 ${n1(mx + 12)},${n1(my + 10)} A13,13 0 1 1 ${n1(mx - 4)},${n1(my - 17)}Z" fill="var(--sun)"/>`;
      } else {
        const sx = Math.max(vx0 + 34, D.x0 + 18), sy = Math.max(skyTop + 30, -226);
        sky += `<circle cx="${n1(sx)}" cy="${n1(sy)}" r="40" fill="url(#sunG)"/><circle cx="${n1(sx)}" cy="${n1(sy)}" r="17" fill="var(--sun)"/>`;
        const cloud = (x, y, k) => `<g class="cloud" style="animation-delay:${(-r() * 30).toFixed(1)}s"><g transform="translate(${n1(x)} ${n1(y)}) scale(${k})" fill="var(--cloud)" opacity=".95"><ellipse cx="0" cy="0" rx="26" ry="10"/><circle cx="-10" cy="-6" r="10"/><circle cx="6" cy="-10" r="13"/><circle cx="18" cy="-3" r="8"/></g></g>`;
        sky += cloud(Math.min(x1 - 50, 120), Math.max(skyTop + 26, -216), 1) + cloud(Math.max(vx0 + 70, -96), Math.max(skyTop + 70, -186), .7);
        if (vw > 520) sky += cloud(vx0 + vw * .12, skyTop + 46, .8);
      }
      E.sky.innerHTML = sky;
      let land = '';
      let hp = `M${n1(vx0 - 10)},${hor - 8}`;
      for (let x = vx0 - 10; x <= x1 + 40; x += 40) hp += ` Q${n1(x + 20)},${n1(hor - 22 - 8 * Math.sin(x * .013))} ${n1(x + 40)},${hor - 8}`;
      land += `<path d="${hp} L${n1(x1 + 40)},${n1(y1)} L${n1(vx0 - 10)},${n1(y1)}Z" fill="var(--hill-2)" opacity=".9"/>`;
      land += `<path d="M${n1(vx0 - 10)},${hor} Q${n1(vx0 + vw * .3)},${hor - 10} ${n1(vx0 + vw * .55)},${hor - 2} T${n1(x1 + 10)},${hor - 4} L${n1(x1 + 10)},${n1(y1 + 2)} L${n1(vx0 - 10)},${n1(y1 + 2)}Z" fill="url(#grassG)"/>`;
      const R = Math.max(x1 + 20, 210);
      land += `<path d="M${n1(R)},${n1(Math.max(14, 0))} C130,8 72,-8 30,-9 L28,5 C80,9 124,32 ${n1(R)},${n1(Math.max(60, y1 * .5 + 40))}Z" fill="var(--dirt)"/>`;
      land += `<path d="M${n1(R)},${n1(Math.max(60, y1 * .5 + 40))} C124,32 80,9 28,5" fill="none" stroke="var(--dirt-2)" stroke-width="2.5" opacity=".7"/>`;
      // Grass tufts and a few flowers, away from the bush.
      for (let i = 0; i < Math.round(vw / 22); i++) {
        const x = vx0 + r() * vw, y = hor + 6 + r() * (Math.min(y1, 40) - hor - 6);
        if (Math.abs(x) < 140 && y < 22 && y > -30) continue;
        land += `<path d="M${n1(x - 5)},${n1(y)} q2,-8 3,-9 M${n1(x)},${n1(y)} q0,-10 1,-12 M${n1(x + 5)},${n1(y)} q-1,-8 -3,-9" stroke="var(--tuft)" stroke-width="2" fill="none" stroke-linecap="round"/>`;
        if (i % 5 === 0) land += `<circle cx="${n1(x + 1)}" cy="${n1(y - 12)}" r="2.4" fill="${i % 2 ? '#ffffff' : '#ffd84d'}" opacity="${dark ? .5 : .95}"/>`;
      }
      if (dark) for (let i = 0; i < 7; i++) land += `<circle class="fly" cx="${n1(vx0 + r() * vw)}" cy="${n1(-150 + r() * 160)}" r="2.2" fill="var(--fly)" style="animation-delay:${(r() * 3).toFixed(1)}s;filter:drop-shadow(0 0 3px var(--fly))"/>`;
      E.land.innerHTML = land;
    }

    // ---- Words on the window ----
    const mctx = document.createElement('canvas').getContext('2d');
    function textW(str, fs, wt = 900) { mctx.font = `${wt} ${fs}px ${getComputedStyle(document.body).fontFamily}`; return mctx.measureText(str).width; }
    const px = (x, y) => [geo.w / 2 + x * geo.k, geo.yc + (y - DC) * geo.k];
    function placeRows() {
      // The name, the finish line, and the bubble wait for the reveal, so the shake before it gives nothing away.
      const { w, rowH, btn, gap, tiny } = geo;
      const side = Math.max(8, Math.round(w * .03));
      Object.assign(askEl.style, { left: side + 'px', width: Math.max(20, w - side * 2) + 'px', top: geo.topY + 'px', height: rowH + 'px' });
      askEl.textContent = out ? t('peekaboo.shout', { name: t('peekaboo.who.' + kind) }) : (tiny ? t('of', { n: S.count, goal: S.goal }) : t('peekaboo.ask'));
      C.fit(askEl, Math.min(rowH * .74, 64), 9);
      countEl.hidden = tiny || out;
      const rowY = tiny ? geo.h - gap - btn : geo.botY, rowH2 = tiny ? btn : geo.botH, rowTop = rowY + rowH2 * .1, rowHt = rowH2 * .8;
      if (!countEl.hidden) {
        countEl.textContent = t('of', { n: S.count, goal: S.goal });
        Object.assign(countEl.style, { top: rowTop + 'px', height: rowHt + 'px', maxWidth: Math.max(40, w - 2 * (btn + gap * 2)) + 'px' });
        C.fit(countEl, Math.min(rowHt * .66, 50), 9);
      }
      const pz = C.reward(), againW = C.againWidth(), lft = gap * 2 + btn, rgt = gap * 2 + againW, avail = w - lft - rgt - 8;
      const showPrize = out && avail >= 80;
      prizeEl.hidden = !showPrize;
      prizeEl.style.visibility = ''; C.banner(out && !showPrize);
      if (showPrize) {
        prizeEl.textContent = pz;
        prizeEl.classList.remove('two');
        Object.assign(prizeEl.style, { left: (lft + 4 + avail / 2) + 'px', top: rowTop + 'px', height: rowHt + 'px', maxWidth: avail + 'px', width: '' });
        let one = C.fit(prizeEl, Math.min(rowHt * .6, 46), 9);
        // A long one in a narrow window takes two lines rather than shrinking out of reach.
        if (one < rowHt * .45 && /\s/.test(pz)) {
          prizeEl.classList.add('two'); prizeEl.style.width = avail + 'px';
          const two = C.fit(prizeEl, Math.min(rowHt * .44, 34), 9);
          if (two <= one) { prizeEl.classList.remove('two'); prizeEl.style.width = ''; C.fit(prizeEl, Math.min(rowHt * .6, 46), 9); } else one = two;
        }
        if (prizeEl.scrollWidth > prizeEl.clientWidth + 1 || prizeEl.scrollHeight > prizeEl.clientHeight + 2 || one < 11) { prizeEl.hidden = true; C.banner(true); }   // (too long to read there)
      }
      // (In a small window, a finish line of a few lines would half cover the bubble.)
      placeBubble(out && !(tiny && prizeEl.hidden && textW(pz, 17, 850) > w * .8));
    }
    // The speech bubble sits by the animal's head, inside the window and under the top line.
    // bub is the bubble's edge nearest the head, so a longer word grows away from the face.
    function placeBubble(show) {
      if (!show) { bubble.hidden = true; return; }
      const A = ANIMALS[kind], str = t('peekaboo.peek'), side = A.bub[2] || 0;
      const [bx, by] = px(outFit.tx + A.bub[0] * outFit.sc, A.bub[1] * outFit.sc), [hx] = px(outFit.tx + A.head[0] * outFit.sc, 0);
      let fs = clamp(geo.k * 22, 10, 60);
      const roomW = Math.min(geo.w - 12, Math.max(geo.k * 150, 90));
      let bw = textW(str, fs) + fs * 1.3;
      if (bw > roomW) { fs *= roomW / bw; bw = roomW; }
      if (fs < 9.5) { bubble.hidden = true; return; }
      const bh = fs * 1.75, top = geo.topY + geo.topH + 4, bottom = geo.tiny ? geo.h - geo.btn - geo.gap - 4 : geo.botY - 4;
      const x0 = side > 0 ? bx : side < 0 ? bx - bw : bx - bw / 2;
      const left = clamp(x0, 6, geo.w - bw - 6), y = clamp(by - bh / 2, top, Math.max(top, bottom - bh));
      bubble.hidden = false;
      bubbleT.textContent = str;
      bubble.className = left + bw / 2 >= hx ? 'r' : 'l';
      Object.assign(bubble.style, { left: n1(left) + 'px', top: n1(y) + 'px', width: n1(bw) + 'px', height: n1(bh) + 'px', fontSize: n1(fs) + 'px' });
      C.fit(bubbleT, fs, 9);
    }

    // ---- Drawing a count at rest ----
    function cancelFx() {
      if (tw) { tw.cancel(); tw = null; }
      [E.bushIn, E.bushWrap, E.outPop, E.outG, bubble, askEl, prizeEl, countEl].forEach(el => el.getAnimations().forEach(a => a.cancel()));
      E.fx.innerHTML = '';
    }
    function drawStatic() {
      turn++;
      cancelFx();
      out = S.goal > 0 && S.count >= S.goal;
      curAm = amounts(S.count);
      applyAm(curAm);
      E.bushWrap.style.display = out ? 'none' : '';
      E.outG.style.display = out ? '' : 'none';
      setPile(S.count + (out ? BURST : 0));
      placeRows();
      if (out) C.showAgain(0);
    }

    // ---- Sounds: rustles, a pip for each new clue, a poof, and a happy peekaboo ----
    const rustle = (v = .5) => C.snd.noise({ freq: 2400, freq2: 1300, q: .7, dur: .26 + v * .5, vol: .03 + v * .05, attack: .03 });
    const pip = k => C.snd.tone({ f: 660 * k, f2: 990 * k, dur: .14, vol: .06 });
    const backSnd = () => C.snd.tone({ f: 520, f2: 380, type: 'triangle', dur: .13, vol: .05 });
    const poofSnd = () => { C.snd.noise({ type: 'lowpass', freq: 1800, freq2: 280, dur: .5, vol: .11 }); C.snd.tone({ f: 200, f2: 620, type: 'triangle', dur: .24, vol: .1 }); };
    const peekSnd = (at = 0) => { [[880, 0], [740, .12], [1175, .26]].forEach(([f, d]) => C.snd.tone({ f, f2: f * 1.04, type: 'triangle', dur: .13, vol: .07, at: at + d })); };
    const cheer = () => { peekSnd(0); [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => C.snd.bell(f, { at: .5 + i * .11, vol: .05, dur: 1.3 })); };

    // ---- A step: the bush rustles, a leaf falls, and a clue comes out a little more ----
    function stepTo(dir) {
      const from = curAm, to = amounts(S.count);
      const fresh = ALL.filter(id => from[id] <= 0.001 && to[id] > 0.001);
      curAm = to;
      setPile(S.count);
      placeRows();
      if (S.rm) { applyAm(to); dir > 0 ? (rustle(.2), fresh.length && pip(1 + S.count * .02)) : backSnd(); C.busy(80); return; }
      if (tw) tw.cancel();
      tw = C.tween(dir > 0 ? 520 : 320, (e, k) => {
        const eb = C.ease.back(k), am = {};
        ALL.forEach(id => { const ee = fresh.includes(id) ? eb : e; am[id] = from[id] + (to[id] - from[id]) * ee; if (k >= 1) am[id] = to[id]; });
        applyAm(am);
      }, C.ease.out);
      if (dir > 0) {
        E.bushIn.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-2.4deg)' }, { transform: 'rotate(2deg)' }, { transform: 'rotate(-1deg)' }, { transform: 'rotate(0)' }], { duration: 480, easing: 'ease-in-out' });
        dropLeaf(S.count - 1);
        rustle(.4);
        if (fresh.length) pip(1 + S.count * .02);
        C.busy(620);
      } else { backSnd(); C.busy(360); }
    }
    function dropLeaf(i) {
      const p = PILE[i]; if (!p) return;
      const pileLeaf = E.pile.children[i];
      if (pileLeaf) pileLeaf.style.display = 'none';
      const r = C.rng(i * 31 + 7), sx = -70 + r() * 140, sy = -150 + r() * 70;
      const leaf = svgEl('path', { d: leafD, fill: p.c, stroke: 'var(--bush-o)', 'stroke-width': '.6' });
      E.fx.appendChild(leaf);
      const sw = 18 + r() * 14;
      const a = leaf.animate([
        { transform: `translate(${sx}px, ${sy}px) rotate(0deg) scale(${p.s})` },
        { transform: `translate(${sx + sw}px, ${sy + (p.y - sy) * .35}px) rotate(${p.rot * .4}deg) scale(${p.s})`, offset: .35 },
        { transform: `translate(${sx - sw * .6 + (p.x - sx) * .5}px, ${sy + (p.y - sy) * .7}px) rotate(${p.rot * .75}deg) scale(${p.s})`, offset: .7 },
        { transform: `translate(${p.x}px, ${p.y}px) rotate(${p.rot}deg) scale(${p.s}, ${p.s * .7})` }
      ], { duration: 950, easing: 'ease-in' });
      // (Cut short by the next tap, it has landed.)
      a.onfinish = a.oncancel = () => { leaf.remove(); if (pileLeaf && i < pileN) pileLeaf.style.display = ''; };
    }

    // ---- The goal: the bush shakes, bursts into leaves, and the animal jumps out ----
    async function finale() {
      const g = now();
      C.busy(3000);
      curAm = amounts(S.count);
      if (S.rm) { drawStatic(); cheer(); C.showAgain(0); return; }
      rustle(1);
      const shake = [0, -2, 2.5, -3, 3.5, -4, 4.5, -5, 5, -3, 0].map(d => ({ transform: `rotate(${d}deg) scale(${1 + Math.abs(d) * .004})` }));
      await E.bushIn.animate(shake, { duration: 760, easing: 'ease-in' }).finished.catch(() => {});
      if (g !== now()) return;
      poofSnd();
      out = true;
      applyAm(curAm);
      E.outG.style.display = '';
      E.bushWrap.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.1)', opacity: 1, offset: .35 }, { transform: 'scale(.2)', opacity: 0 }], { duration: 240, easing: 'ease-in', fill: 'forwards' }).finished.then(() => { if (g === now()) E.bushWrap.style.display = 'none'; }).catch(() => {});
      burst();
      E.outPop.animate([
        { transform: 'translateY(40px) scale(.7, .5)', opacity: 0 },
        { transform: 'translateY(-26px) scale(.92, 1.12)', opacity: 1, offset: .45 },
        { transform: 'translateY(0) scale(1.1, .9)', offset: .72 },
        { transform: 'translateY(0) scale(.97, 1.03)', offset: .86 },
        { transform: 'none' }
      ], { duration: 820, easing: 'cubic-bezier(.3,.7,.4,1)' });
      await sleep(420);
      if (g !== now()) return;
      placeRows();
      [bubble, askEl].forEach(el => { if (!el.hidden) el.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: .6 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' }); });
      prizeEl.classList.remove('pop');
      if (!prizeEl.hidden) prizeEl.style.visibility = 'hidden';
      cheer();
      await sleep(700);
      if (g !== now()) return;
      prizeEl.style.visibility = '';
      if (!prizeEl.hidden) { void prizeEl.offsetWidth; prizeEl.classList.add('pop'); }
      setPile(S.count + BURST);
      E.fx.innerHTML = '';
      C.showAgain(250);
    }
    function burst() {
      const r = C.rng(S.count * 13 + 5);
      for (let i = 0; i < BURST; i++) {
        const p = PILE[(S.count + i) % PILE.length];
        const a = r() * Math.PI * 2, d = Math.sqrt(r());
        const sx = Math.cos(a) * 80 * d, sy = -94 + Math.sin(a) * 56 * d;
        const mx = sx + Math.cos(a) * (60 + r() * 70), my = sy - 50 - r() * 70;
        const leaf = svgEl('path', { d: leafD, fill: p.c, stroke: 'var(--bush-o)', 'stroke-width': '.6' });
        E.fx.appendChild(leaf);
        const k = p.s * 1.2, dur = 900 + r() * 400;
        leaf.animate([
          { transform: `translate(${n1(sx)}px, ${n1(sy)}px) rotate(0deg) scale(${k})` },
          { transform: `translate(${n1(mx)}px, ${n1(my)}px) rotate(${Math.round(p.rot * .5)}deg) scale(${k})`, offset: .4, easing: 'ease-in' },
          { transform: `translate(${p.x}px, ${p.y}px) rotate(${p.rot}deg) scale(${p.s}, ${p.s * .7})` }
        ], { duration: dur, easing: 'ease-out', fill: 'forwards' });
      }
    }

    // ---- Layout ----
    function layout(w, hh) {
      geo.w = w; geo.h = hh;
      const cs = getComputedStyle(win), btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      geo.btn = btn; geo.gap = gap;
      geo.tiny = hh < 250 || w < 300;
      geo.rowH = Math.round(clamp(hh * .1, 20, 78));
      geo.topY = Math.round(clamp(hh * .015, 2, 12)); geo.topH = geo.rowH;
      geo.botH = geo.tiny ? 0 : Math.max(Math.round(geo.rowH * .95), btn);
      geo.botY = hh - geo.botH - gap;
      const sTop = geo.topY + geo.topH;
      if (geo.tiny) {
        // Small windows: the ground meets the top of the window's buttons, so they never cover the animal.
        const ground = hh - btn - gap - 2;
        geo.k = Math.min(w * .97 / DW, (ground - sTop) / -D.y0);
        geo.yc = ground + DC * geo.k;
      } else {
        const sceneH = geo.botY - 2 - sTop;
        geo.k = Math.min(w * .97 / DW, sceneH / DH);
        geo.yc = sTop + sceneH / 2;
      }
      const k = geo.k;
      geo.vw = w / k; geo.vh = hh / k; geo.vx0 = -geo.vw / 2; geo.vy0 = DC - geo.yc / k;
      svg.setAttribute('viewBox', `${n1(geo.vx0)} ${n1(geo.vy0)} ${n1(geo.vw)} ${n1(geo.vh)}`);
      win.style.setProperty('--btn-bottom', (geo.tiny ? gap : gap + (geo.botH - btn) / 2) + 'px');
      buildAnimal();
      buildScenery();
      drawStatic();
    }

    return {
      round() { kind = C.pick('who', KINDS); },
      layout,
      rewardBox: (w, h) => ({ x: w * .04, y: h, w: w * .92, h: 0 }),   // (its ears are at the top)
      render(o) {
        if (o.reason === 'again') {
          buildAnimal();
          drawStatic();
          if (!S.rm) {
            C.busy(700);
            E.bushIn.animate([{ transform: 'scale(.15)', opacity: 0 }, { transform: 'scale(1.08, .94)', opacity: 1, offset: .65 }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.3,.7,.4,1)' });
            rustle(.6);
          }
          return;
        }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { placeRows(); finale(); return; }
        if (o.dir < 0 && o.from === S.goal) {
          drawStatic(); backSnd();
          if (!S.rm) { C.busy(450); E.bushIn.animate([{ transform: 'scale(.5)', opacity: 0 }, { transform: 'scale(1.05)', opacity: 1, offset: .7 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); }
          return;
        }
        stepTo(o.dir);
      },
      bump(dir) {
        if (dir <= 0 || !out) return;
        // A tap at the goal: it says peekaboo again. With Reduce motion it only makes the sound.
        peekSnd();
        if (S.rm) return;
        E.outPop.animate([{ transform: 'none' }, { transform: 'translateY(-22px) scale(.96, 1.06)', offset: .4 }, { transform: 'scale(1.06, .94)', offset: .75 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
        if (!bubble.hidden) bubble.animate([{ transform: 'none' }, { transform: 'scale(1.15)' }, { transform: 'none' }], { duration: 420 });
      },
      theme() { buildScenery(); drawStatic(); },
      motion() { drawStatic(); },
      state() {
        return { kind, out, ask: askEl.textContent, bubble: bubble.hidden ? '' : bubbleT.textContent,
          plan: plan().map(p => p.id), am: { ...curAm }, shown: ALL.filter(id => curAm[id] > 0.001), leaves: pileN, k: +geo.k.toFixed(3), tiny: geo.tiny };
      }
    };
  }
});
