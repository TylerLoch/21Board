/*
 * Coloring page.
 * The page is asleep: closed eyes and a snooze bubble. Tap the window for one step, and a crayon scribbles in the next share.
 * One crayon line runs through every part in order, and each step draws an equal share of it, so any goal works with no grouping.
 * Each part's strokes run their own way, so neighbors read apart without color.
 * At the goal the bubble pops, everything wakes up, the lines wiggle like a cartoon, and the reward shows. New page flips to the next picture.
 */
Carrots.mode({
  key: 'coloring-page',
  again: 'coloringPage.newPage',
  css: `
    /* ---- Coloring page ---- */
    :root {
      --desk: #e6d6bb; --desk-2: #dcc9a9; --paper: #fffdf7; --ink: #25232b; --count: #6a5a44; --ring: #8d95a3; --ring-hi: #d5dae2;
      --bubble: rgba(168, 220, 255, .55); --spout: #d8f1ff; --paper-shadow: 0 6px 18px rgba(60, 40, 10, .22), 0 1px 3px rgba(60, 40, 10, .18);
    }
    :root[data-dark="1"] {
      --desk: #17191f; --desk-2: #1c1f27; --paper: #272c38; --ink: #f2eadb; --count: #cdbfa8; --ring: #8a93a3; --ring-hi: #c5ccd8;
      --bubble: rgba(150, 205, 255, .35); --spout: #c3e6ff; --paper-shadow: 0 6px 18px rgba(0, 0, 0, .55), 0 1px 3px rgba(0, 0, 0, .5);
    }
    #win {
      background: var(--desk);
      background-image: repeating-linear-gradient(92deg, transparent 0 46px, var(--desk-2) 46px 48px, transparent 48px 97px, var(--desk-2) 97px 98px);
    }
    #paper, #under { position: absolute; background: var(--paper); border-radius: 5px; box-shadow: var(--paper-shadow); }
    #under { visibility: hidden; }
    #paper { transform-origin: 50% 0; }
    .rings { position: absolute; left: 0; top: 0; width: 100%; overflow: visible; pointer-events: none; }
    #pic { position: absolute; overflow: hidden; display: block; }
    #row { position: absolute; left: 0; right: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
    #count {
      box-sizing: border-box; height: 100%; display: flex; align-items: center; justify-content: center; white-space: nowrap; overflow: hidden;
      font-weight: 800; color: var(--count); font-variant-numeric: tabular-nums; letter-spacing: -.01em;
    }
    #count.hello { color: var(--ink); }
    #count.wrap { white-space: normal; text-align: center; line-height: 1.04; text-wrap: balance; }
    #count[hidden] { display: none; }
    #crayon {
      position: absolute; left: 0; top: 0; z-index: 25; pointer-events: none; transform-origin: 100% 50%; will-change: transform;
      filter: drop-shadow(0 3px 3px rgba(0, 0, 0, .28));
    }
    #crayon svg { display: block; width: 100%; height: 100%; overflow: visible; }
    #crayon .cb { fill: var(--cc); }
    #crayon .cw { fill: var(--cd); }
    #crayon .cz { fill: none; stroke: rgba(0, 0, 0, .35); stroke-width: 1.2; }
    #crayon .cs { fill: none; stroke: rgba(0, 0, 0, .28); stroke-width: 1.3; }
    #crayon .ch { fill: none; stroke: rgba(255, 255, 255, .5); stroke-width: 1.8; stroke-linecap: round; }
    #crayon .co { fill: none; stroke: rgba(0, 0, 0, .6); stroke-width: 1.3; }

    #pic .base { fill: var(--paper); }
    #pic .sc, #pic .sc2 { fill: none; stroke-linecap: round; stroke-linejoin: round; }
    #pic .sc { opacity: .96; }
    #pic .sc2 { opacity: .3; }
    #pic .tooth { fill: url(#tooth); }
    #pic .speck { fill: var(--paper); }
    #pic .ln { fill: none; stroke: var(--ink); stroke-width: 4.2; stroke-linecap: round; stroke-linejoin: round; }
    #pic .ln.thin { stroke-width: 3; }
    #pic .ink { fill: var(--ink); }
    #pic .eyeball { fill: #1d1b26; }
    #pic .shine { fill: #fff; }
    #pic .frame { fill: none; stroke: var(--ink); stroke-width: 3; }
    #pic .bubf { fill: var(--bubble); }
    #pic .bubl { fill: none; stroke: var(--ink); stroke-width: 2.6; }
    #pic .bubh { fill: none; stroke: #fff; stroke-width: 2.4; stroke-linecap: round; opacity: .85; }
    #pic .bst { fill: none; stroke: var(--ink); stroke-width: 3; stroke-linecap: round; opacity: 0; }
    #pic .star { fill: #ffd84d; stroke: #d98f00; stroke-width: 3.2; stroke-linejoin: round; }
    #pic .rb { fill: none; stroke-width: 8.5; stroke-linecap: round; }
    #pic .spoutf { fill: var(--spout); stroke: var(--ink); stroke-width: 3.4; stroke-linejoin: round; }
    #pic .heart { fill: #ff6f9f; stroke: var(--ink); stroke-width: 2.6; stroke-linejoin: round; }
    #pic .mouthf { fill: #3a1b22; }
    #pic .tongue { fill: #ff7d92; }

    /* Asleep, peeking, and awake. */
    #pic .eo, #pic .m-roar, #pic .m-smile, #spout, #rainbow, #hearts, #roar, #stars { display: none; }
    #pic.awake .eo, #pic.peek .eo.pk { display: inline; }
    #pic.awake .ec, #pic.peek .ec.pk { display: none; }
    #pic.awake .m-sleep { display: none; }
    #pic.awake .m-smile { display: inline; }
    #pic.roaring .m-smile { display: none; }
    #pic.roaring .m-roar, #pic.roaring #roar { display: inline; }
    #pic.awake #spout, #pic.awake #rainbow, #pic.awake #hearts, #pic.awake #stars { display: inline; }
    #pic.awake:not(.waking) #bub { display: none; }
    #pic.waking .bb { opacity: 0; }

    #pic .bb { animation: bub 3.8s ease-in-out infinite; transform-box: fill-box; transform-origin: 20% 80%; }
    @keyframes bub { 0%, 100% { transform: scale(.72); } 50% { transform: scale(1.06); } }
    #pic.near .bb { animation: bubBig 2.6s ease-in-out infinite; }
    @keyframes bubBig { 0%, 100% { transform: scale(.85); } 50% { transform: scale(1.3); } }
    #pic:not(.awake) #char { animation: snooze 3.8s ease-in-out infinite; }
    @keyframes snooze { 0%, 100% { transform: none; } 50% { transform: translateY(1.6px) scale(1.008, .992); } }
    #pic.awake #char { animation: bob 2.8s ease-in-out infinite; }
    @keyframes bob { 0%, 100% { transform: none; } 50% { transform: translateY(-4px); } }
    #pic.awake.t-turtle #char { animation: waddle 1.5s ease-in-out infinite; }
    @keyframes waddle { 0%, 100% { transform: translateX(-3px) rotate(-1.2deg); } 50% { transform: translateX(3px) rotate(1.2deg); } }
    #pic.awake .rays { animation: spin 26s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    #pic.awake .eo { animation: blink 4.6s infinite; }
    #pic.awake .eo.e2 { animation-delay: .04s; }
    @keyframes blink { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(.1); } }
    #pic.awake #tail { animation: wag 1.5s ease-in-out infinite alternate; }
    @keyframes wag { from { transform: rotate(-5deg); } to { transform: rotate(6deg); } }
    #pic.awake #spout { animation: spray 1.1s ease-in-out infinite alternate; }
    @keyframes spray { from { transform: scale(.96, .9); } to { transform: scale(1.03, 1.05); } }
    #pic.awake #flower { animation: sway 2.2s ease-in-out infinite alternate; }
    @keyframes sway { from { transform: rotate(-6deg); } to { transform: rotate(6deg); } }
    #pic.awake #head { animation: nod 1.5s ease-in-out infinite; }
    @keyframes nod { 0%, 100% { transform: none; } 50% { transform: translate(-3px, -3px) rotate(-4deg); } }
    #pic.awake .heart { animation: float 3.3s ease-in infinite; }
    @keyframes float { 0% { transform: translateY(14px) scale(.6); opacity: 0; } 20% { opacity: 1; } 80% { opacity: 1; } 100% { transform: translateY(-26px) scale(1.05); opacity: 0; } }
    #pic.awake .star { animation: twinkle 2.4s ease-in-out infinite; }
    @keyframes twinkle { 0%, 100% { transform: scale(.86) rotate(-6deg); } 50% { transform: scale(1.08) rotate(6deg); } }
    #pic .eo, #pic .star, #pic .heart, #pic .rays, #pic .bst, #roar { transform-box: fill-box; transform-origin: center; }
    body.rm #pic, body.rm #pic * { animation: none !important; }
    body.rm #pic.awake .heart { opacity: 1; }
  `,
  html: `
    <div id="under"><svg class="rings" aria-hidden="true"></svg></div>
    <div id="paper"><svg class="rings" aria-hidden="true"></svg><svg id="pic" aria-hidden="true" preserveAspectRatio="xMidYMid meet"></svg></div>
    <div id="row"><div id="count"><span id="ctext"></span></div></div>
  `,
  start(C) {
    'use strict';
    const { S, t, h, clamp, sleep } = C;

    // ---- Shapes. Pictures are drawn on a 400 × 300 page; the sky, sea, and grass reach far past it for wide and tall windows. ----
    const K = 0.5523, r1 = n => Math.round(n * 10) / 10;
    const ell = (cx, cy, rx, ry) => `M${r1(cx - rx)},${cy} C${r1(cx - rx)},${r1(cy - ry * K)} ${r1(cx - rx * K)},${r1(cy - ry)} ${cx},${r1(cy - ry)} C${r1(cx + rx * K)},${r1(cy - ry)} ${r1(cx + rx)},${r1(cy - ry * K)} ${r1(cx + rx)},${cy} C${r1(cx + rx)},${r1(cy + ry * K)} ${r1(cx + rx * K)},${r1(cy + ry)} ${cx},${r1(cy + ry)} C${r1(cx - rx * K)},${r1(cy + ry)} ${r1(cx - rx)},${r1(cy + ry * K)} ${r1(cx - rx)},${cy} Z`;
    const circ = (cx, cy, r) => ell(cx, cy, r, r);
    const poly = pts => 'M' + pts.map(p => r1(p[0]) + ',' + r1(p[1])).join(' L') + ' Z';
    const hex = (cx, cy, r) => poly([0, 1, 2, 3, 4, 5].map(i => [cx + r * Math.cos(i * Math.PI / 3), cy + r * Math.sin(i * Math.PI / 3)]));
    const starPath = (x, y, R) => poly([...Array(10)].map((_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * .5 : R; return [x + r * Math.cos(a), y + r * Math.sin(a)]; }));
    const heartPath = (x, y, s) => `M${x},${r1(y + 9 * s)} C${r1(x - 14 * s)},${r1(y)} ${r1(x - 10 * s)},${r1(y - 11 * s)} ${x},${r1(y - 4 * s)} C${r1(x + 10 * s)},${r1(y - 11 * s)} ${r1(x + 14 * s)},${y} ${x},${r1(y + 9 * s)} Z`;
    // The region under a wavy or grassy line.
    function under(y, amp, len, grass) {
      let d = `M-440,680 L-440,${y}`, x = -440;
      for (; x < 840; x += len) d += grass ? ` L${x + len / 2},${y - amp} L${x + len},${y}` : ` Q${x + len / 4},${y - amp} ${x + len / 2},${y} Q${x + len * .75},${y + amp} ${x + len},${y}`;
      return d + ` L${x},680 Z`;
    }
    function scallop(cx, cy, R, n, out) {
      let d = '';
      for (let i = 0; i <= n; i++) {
        const a = -Math.PI / 2 + i * 2 * Math.PI / n, p = r1(cx + R * Math.cos(a)) + ',' + r1(cy + R * Math.sin(a));
        if (!i) d = 'M' + p;
        else { const am = a - Math.PI / n; d += ` Q${r1(cx + (R + out) * Math.cos(am))},${r1(cy + (R + out) * Math.sin(am))} ${p}`; }
      }
      return d + ' Z';
    }
    const SKY = 'M-440,-380 L840,-380 L840,680 L-440,680 Z';
    // Eyes: closed (ec) while asleep, open (eo) when awake. "pk" marks the eye that peeks one step before the goal.
    const eyeC = (x, y, w, cls = '') => `<path class="ln ec ${cls}" d="M${x - w},${y} Q${x},${r1(y + w * .8)} ${x + w},${y}"/>`;
    const eyeO = (x, y, k, cls = '') => `<g class="eo ${cls}"><ellipse cx="${x}" cy="${y}" rx="${r1(6.5 * k)}" ry="${r1(8.5 * k)}" class="eyeball"/><circle cx="${r1(x + 2.2 * k)}" cy="${r1(y - 3 * k)}" r="${r1(2.4 * k)}" class="shine"/></g>`;
    const eye = (x, y, k, cls = '') => eyeC(x, y + 1, 8.5 * k, cls) + eyeO(x, y, k, cls);
    function sunPart(cx, cy, r) {
      let rays = '';
      for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + .31, c = Math.cos(a), sn = Math.sin(a); rays += `M${r1(cx + c * (r + 8))},${r1(cy + sn * (r + 8))} L${r1(cx + c * (r + 18))},${r1(cy + sn * (r + 18))} `; }
      return { d: circ(cx, cy, r), c: '#ffd63a', dc: '#ffd84a', ang: 55, sw: 9,
        det: `<g class="rays"><path class="ln" d="${rays.trim()}"/></g>` + eye(cx - 10, cy - 4, .62, 'e1') + eye(cx + 10, cy - 4, .62, 'e2') +
          `<path class="ln thin" d="M${cx - 8},${cy + 8} Q${cx},${cy + 14} ${cx + 8},${cy + 8}"/>` };
    }
    // A water drop flying out from the spout, its point toward where it came from.
    const drop = (x, y, a, k) => `<path class="spoutf" transform="translate(${r1(x)} ${r1(y)}) rotate(${a + 90}) scale(${k})" d="M0,-10 C3,-4 6.5,0 6.5,4 C6.5,8.5 3.4,11 0,11 C-3.4,11 -6.5,8.5 -6.5,4 C-6.5,0 -3,-4 0,-10 Z"/>`;
    const rbArc = (cx, cy, r) => `M${cx - r},${cy} C${cx - r},${r1(cy - r * K)} ${r1(cx - r * K)},${cy - r} ${cx},${cy - r} C${r1(cx + r * K)},${cy - r} ${cx + r},${r1(cy - r * K)} ${cx + r},${cy}`;

    // ---- The pictures. Parts are listed back to front; "order" is the coloring order. "in" keeps a part inside another. ----
    const PICS = {
      whale: {
        parts: {
          sky: { d: SKY, c: '#9ed7f3', dc: '#4b8cbf', ang: -12, sw: 17, bg: true },
          sun: sunPart(338, 60, 26),
          cloud: { d: 'M26,86 C11,86 9,66 26,64 C26,47 50,41 60,54 C66,39 94,41 98,58 C115,56 121,76 108,86 Z', c: '#f6a3c8', dc: '#f19ac4', ang: 35, sw: 9 },
          tail: { d: 'M288,178 C304,168 314,152 316,132 C303,132 293,124 289,111 C306,107 322,110 332,118 C342,108 358,102 375,104 C369,120 355,130 338,132 C336,162 324,192 300,214 Z', c: '#7b70d9', dc: '#9a90f4', ang: 70, sw: 9 },
          body: { d: 'M80,214 C74,150 118,104 184,104 C248,104 292,140 300,214 Z', c: '#7b70d9', dc: '#9a90f4', ang: -35, sw: 11,
            det: '<path class="ln thin" d="M170,110 Q177,105 184,110"/>' },
          belly: { d: 'M40,168 C110,196 250,198 340,160 L340,240 L40,240 Z', in: 'body', c: '#ffd59b', dc: '#ffcf8f', ang: 0, sw: 8,
            det: '<path class="ln thin" d="M126,194 Q170,200 214,196 M150,186 Q190,191 236,186"/>' },
          fin: { d: 'M168,166 C188,166 208,176 216,192 C198,197 178,190 166,176 Z', c: '#5a4ec6', dc: '#8379ee', ang: 40, sw: 8 },
          cheek: { d: ell(110, 163, 10, 6.5), c: '#ff7aa5', dc: '#ff8db2', ang: -45, sw: 7,
            det: eye(130, 138, 1, 'pk') + '<path class="ln thin" d="M90,174 Q104,183 120,176"/>' },
          sea: { d: under(200, 6, 40), c: '#26a7a1', dc: '#30bdb4', ang: 22, sw: 17, bg: true,
            det: '<path class="ln thin" d="M30,240 Q40,234 50,240 Q60,246 70,240 M248,252 Q258,246 268,252 Q278,258 288,252 M140,276 Q150,270 160,276 Q170,282 180,276"/>' }
        },
        order: ['sky', 'sun', 'cloud', 'sea', 'body', 'tail', 'belly', 'fin', 'cheek'],
        bub: [70, 152, 13],
        stars: [[26, 122, 11], [264, 30, 10], [386, 150, 10], [46, 258, 11], [352, 266, 11]],
        draw: P => P('sky') + P('sun') + P('cloud') +
          `<g id="rainbow">${[['#ff6b6b', 64], ['#ffc93c', 55.5], ['#6fd36a', 47], ['#58a8f2', 38.5]].map(([c, r]) => `<path class="rb" pathLength="1" stroke="${c}" d="${rbArc(176, 92, r)}"/>`).join('')}</g>` +
          `<g id="char"><g id="tail" data-o="300,184">${P('tail')}</g>${P('body')}${P('belly')}${P('fin')}${P('cheek')}` +
          `<g id="spout" data-o="176,106"><path class="spoutf" d="M170,107 C169,94 166,80 168,66 C164,62 164,56 170,56 C172,52 180,52 182,56 C188,56 188,62 184,66 C186,80 183,94 182,107 Z"/>` +
          `${[[-155, 30, 1], [-122, 34, 1.15], [-90, 36, 1.25], [-58, 34, 1.15], [-25, 30, 1]].map(([a, r, k]) => drop(176 + r * Math.cos(a * Math.PI / 180), 60 + r * Math.sin(a * Math.PI / 180), a, k)).join('')}</g></g>` + P('sea'),
        live() {
          const sp = $('#spout');
          sp.animate([{ transform: 'scale(.3, 0)', opacity: 0 }, { transform: 'scale(1.05, 1.18)', opacity: 1, offset: .6 }, { transform: 'none' }], { duration: 760, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards', composite: 'add' });
          $$('#rainbow .rb').forEach((el, i) => el.animate([{ strokeDasharray: '1 1', strokeDashoffset: 1, opacity: 0 }, { strokeDasharray: '1 1', strokeDashoffset: .9, opacity: 1, offset: .1 }, { strokeDasharray: '1 1', strokeDashoffset: 0, opacity: 1 }], { duration: 650, delay: 260 + i * 110, easing: 'ease-out', fill: 'backwards' }));
          C.snd.noise({ type: 'highpass', freq: 2600, dur: .9, vol: .05, attack: .06 });
        }
      },
      lion: {
        parts: {
          sky: { d: SKY, c: '#a8dbf5', dc: '#4b8cbf', ang: 12, sw: 17, bg: true },
          sun: sunPart(60, 56, 25),
          grass: { d: under(238, 9, 16, true), c: '#7ccb54', dc: '#68bd4a', ang: 80, sw: 15, bg: true },
          tuft: { pre: '<path class="ln" d="M248,252 C286,254 304,234 298,208"/>', d: 'M288,208 C282,195 288,181 298,175 C298,185 306,187 310,179 C316,191 310,205 298,211 C294,211 290,210 288,208 Z', c: '#b3561f', dc: '#d77632', ang: 50, sw: 7 },
          body: { d: 'M146,270 C134,222 158,182 200,180 C242,182 266,222 254,270 Z', c: '#f3b13d', dc: '#f5b847', ang: -30, sw: 11 },
          paws: { d: ell(176, 268, 20, 11) + ' ' + ell(224, 268, 20, 11), c: '#ffdc85', dc: '#ffe08f', ang: 0, sw: 7,
            det: '<path class="ln thin" d="M170,262 L170,272 M182,262 L182,272 M218,262 L218,272 M230,262 L230,272"/>' },
          mane: { d: scallop(200, 124, 78, 13, 17), c: '#e8722a', dc: '#f2873a', ang: 40, sw: 12 },
          ears: { d: circ(160, 84, 15) + ' ' + circ(240, 84, 15), c: '#ffb53a', dc: '#ffbd4a', ang: -50, sw: 7,
            det: '<path class="ln thin" d="M152,88 Q160,76 168,88 M232,88 Q240,76 248,88"/>' },
          face: { d: circ(200, 130, 52), c: '#ffcd4d', dc: '#ffd25c', ang: -15, sw: 11 },
          muzzle: { d: 'M172,154 C172,140 190,138 200,146 C210,138 228,140 228,154 C228,170 210,174 200,166 C190,174 172,170 172,154 Z', c: '#fff1c4', dc: '#fff0c2', ang: 0, sw: 7 },
          nose: { d: 'M189,142 C193,136 207,136 211,142 C209,149 204,153 200,154 C196,153 191,149 189,142 Z', c: '#8c4a2b', dc: '#b9703f', ang: 45, sw: 6 },
          cheeks: { d: ell(160, 148, 9.5, 6.5) + ' ' + ell(240, 148, 9.5, 6.5), c: '#ff7aa5', dc: '#ff8db2', ang: -45, sw: 7,
            det: eye(180, 120, 1, 'e1 pk') + eye(220, 120, 1, 'e2') +
              '<path class="ln thin m-sleep" d="M200,154 L200,160 M191,163 Q195.5,167 200,161 Q204.5,167 209,163"/>' +
              '<path class="ln thin m-smile" d="M200,154 L200,159 M185,160 Q192.5,171 200,160 Q207.5,171 215,160"/>' +
              '<g class="m-roar"><ellipse class="mouthf" cx="200" cy="166" rx="12" ry="10"/><path class="tongue" d="M191,171 Q200,163 209,171 Q200,177 191,171 Z"/><ellipse class="ln thin" cx="200" cy="166" rx="12" ry="10"/></g>' +
              '<g class="ink"><circle cx="184" cy="158" r="1.8"/><circle cx="179" cy="152" r="1.8"/><circle cx="216" cy="158" r="1.8"/><circle cx="221" cy="152" r="1.8"/></g>' }
        },
        order: ['sky', 'sun', 'grass', 'body', 'paws', 'tuft', 'mane', 'ears', 'face', 'muzzle', 'nose', 'cheeks'],
        bub: [264, 160, 13],
        stars: [[330, 40, 11], [372, 118, 10], [34, 150, 10], [352, 204, 10], [98, 264, 10]],
        draw: P => P('sky') + P('sun') + P('grass') +
          `<g id="char"><g id="tail" data-o="250,252">${P('tuft')}</g>${P('body')}${P('paws')}<g id="mane" data-o="200,124">${P('mane')}</g>${P('ears')}${P('face')}${P('muzzle')}${P('nose')}${P('cheeks')}` +
          `<g id="roar"><path class="ln" d="M104,102 Q93,124 104,146 M90,92 Q75,124 90,156 M296,102 Q307,124 296,146 M310,92 Q325,124 310,156"/></g></g>`,
        live(tok) {
          pic.classList.add('roaring');
          $('#mane').animate([0, -5, 5, -4, 4, -2, 0].map(d => ({ transform: `rotate(${d}deg) scale(${d ? 1.04 : 1})` })), { duration: 900, easing: 'ease-in-out' });
          $('#roar').animate([{ opacity: 0, transform: 'scale(.8)' }, { opacity: 1, transform: 'scale(1.06)', offset: .3 }, { opacity: 1, transform: 'scale(1.12)', offset: .75 }, { opacity: 0, transform: 'scale(1.2)' }], { duration: 1150, fill: 'forwards' });
          setTimeout(() => { if (tok === loopTok) pic.classList.remove('roaring'); }, 1150);
          C.snd.noise({ type: 'lowpass', freq: 520, freq2: 160, q: .7, dur: 1, vol: .09, attack: .05 });
          C.snd.tone({ f: 120, f2: 82, type: 'sawtooth', lp: 380, dur: .9, vol: .06, attack: .05 });
        }
      },
      turtle: {
        parts: {
          sky: { d: SKY, c: '#a9def5', dc: '#4b8cbf', ang: -20, sw: 17, bg: true },
          sun: sunPart(332, 56, 25),
          grass: { d: under(226, 7, 22), c: '#4cb878', dc: '#44b070', ang: 70, sw: 15, bg: true },
          leaf: { pre: '<path class="ln" d="M356,244 C354,222 358,198 356,180"/>', d: 'M356,214 C366,202 382,202 388,208 C380,220 364,222 356,214 Z', c: '#2e9a4d', dc: '#3db45c', ang: -40, sw: 7 },
          petals: { d: [0, 1, 2, 3, 4].map(i => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return circ(r1(356 + 13 * Math.cos(a)), r1(166 + 13 * Math.sin(a)), 11); }).join(' '), c: '#ff8cc0', dc: '#ff97c6', ang: 30, sw: 8 },
          center: { d: circ(356, 166, 8.5), c: '#ffcc33', dc: '#ffd23f', ang: 0, sw: 6 },
          legs: { d: 'M136,222 C134,242 136,256 148,258 C160,260 168,254 168,242 L166,222 Z M252,222 C250,242 252,256 264,258 C276,260 284,254 284,242 L282,222 Z M296,224 L322,233 L296,240 Z', c: '#bfe27c', dc: '#c6e985', ang: 80, sw: 8 },
          head: { d: 'M156,200 C140,194 128,188 122,178 C122,158 108,150 94,152 C76,154 68,170 72,186 C76,200 96,206 112,202 C126,208 142,214 158,216 Z', c: '#bfe27c', dc: '#c6e985', ang: -25, sw: 9 },
          cheek: { d: ell(105, 187, 8, 5.5), c: '#ff7aa5', dc: '#ff8db2', ang: -45, sw: 6,
            det: eye(94, 168, .9, 'pk') + '<path class="ln thin" d="M76,191 Q84,197 94,192"/>' },
          dome: { d: 'M124,224 C124,154 168,118 212,118 C256,118 300,154 300,224 Z', c: '#3f9f58', dc: '#4cb565', ang: 35, sw: 12 },
          plates: { d: hex(212, 160, 25) + ' ' + hex(158, 198, 17) + ' ' + hex(266, 198, 17), in: 'dome', c: '#dbe96b', dc: '#e2ef74', ang: -60, sw: 7 },
          rim: { d: 'M112,224 C112,212 312,212 312,224 C312,236 112,236 112,224 Z', c: '#f2b544', dc: '#f5bd52', ang: 0, sw: 8 }
        },
        order: ['sky', 'sun', 'grass', 'leaf', 'petals', 'center', 'dome', 'plates', 'rim', 'legs', 'head', 'cheek'],
        bub: [54, 168, 12],
        stars: [[24, 34, 11], [150, 46, 10], [258, 40, 10], [390, 112, 9], [36, 262, 10]],
        draw: P => P('sky') + P('sun') + P('grass') + `<g id="flower" data-o="356,244">${P('leaf')}${P('petals')}${P('center')}</g>` +
          `<g id="char">${P('legs')}<g id="head" data-o="150,206">${P('head')}${P('cheek')}</g>${P('dome')}${P('plates')}${P('rim')}` +
          `<g id="hearts">${[[62, 126, 1.25, 0], [36, 100, 1, 1.1], [82, 92, .9, 2.2]].map(([x, y, k, dl]) => `<path class="heart" style="animation-delay:${dl}s" d="${heartPath(x, y, k)}"/>`).join('')}</g></g>`,
        live() {
          $('#head').animate([{ transform: 'translate(22px, 6px) rotate(8deg)' }, { transform: 'translate(-8px, -4px) rotate(-6deg)', offset: .55 }, { transform: 'none' }], { duration: 800, easing: 'cubic-bezier(.3,.7,.4,1)' });
          [0, .12, .24].forEach((at, i) => C.snd.tone({ f: 520 * [1, 1.26, 1.5][i], type: 'triangle', dur: .14, vol: .07, at }));
        }
      }
    };
    const KEYS = Object.keys(PICS);

    // ---- Page ----
    const win = document.getElementById('win'), paper = document.getElementById('paper'), underEl = document.getElementById('under');
    const pic = document.getElementById('pic'), row = document.getElementById('row'), count = document.getElementById('count'), ctext = document.getElementById('ctext');
    const crayon = h('div', { id: 'crayon', 'aria-hidden': 'true' });
    const CR = 'M3,2.5 L80,2.5 L97,9.5 Q100.5,12 97,14.5 L80,21.5 L3,21.5 Q1,21.5 1,19.5 L1,4.5 Q1,2.5 3,2.5 Z';
    crayon.innerHTML = `<svg viewBox="0 0 100 24" preserveAspectRatio="none"><path class="cb" d="${CR}"/><path class="cw" d="M16,2.5 L68,2.5 L68,21.5 L16,21.5 Z"/>` +
      '<path class="cz" d="M16,2.5 L19,7 L16,12 L19,17 L16,21.5 M68,2.5 L65,7 L68,12 L65,17 L68,21.5"/><path class="cs" d="M25,8 L59,8 M25,16 L59,16"/>' +
      `<path class="ch" d="M5,6 L78,6"/><path class="co" d="${CR}"/></svg>`;
    win.appendChild(crayon);
    const $ = sel => pic.querySelector(sel), $$ = sel => pic.querySelectorAll(sel);

    let picKey = 'whale', PIC = null, parts = {}, order = [], totalW = 1;
    let vb = { x: 0, y: 0, w: 400, h: 300 }, geo = { w: 0, h: 0, rowH: 30, btn: 40, gap: 8, scale: 1 };
    let shown = 0, awake = false, loopTok = 0, looping = false, turning = false, peekT = 0, wakeT = 0;
    const cr = { x: 0, y: 0, a: 0, L: 60, state: 'home', tw: null, color: 0 };

    const hashStr = str => { let x = 2166136261; for (let i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; };
    const progress = () => S.goal > 0 ? S.count / S.goal : 0;
    function shade(hexc, k) {
      const n = parseInt(hexc.slice(1), 16), f = c => Math.round(c * (1 - k));
      return '#' + [n >> 16 & 255, n >> 8 & 255, n & 255].map(c => f(c).toString(16).padStart(2, '0')).join('');
    }
    const colorOf = pt => C.dark() ? (pt.def.dc || pt.def.c) : pt.def.c;

    // A part: its paper fill, its crayon scribble (clipped to its shape), the paper's tooth, and its outline.
    function P(id) {
      const p = PIC.parts[id];
      const inner = `<path class="base" d="${p.d}"/><g clip-path="url(#cp-${id})"><path class="sc"/><path class="sc2"/><rect class="tooth" x="-440" y="-380" width="1280" height="1060"/></g><path class="ln" d="${p.d}"/>`;
      const body = p.in ? `<g clip-path="url(#cp-${p.in})">${inner}</g><path class="ln" d="${PIC.parts[p.in].d}"/>` : inner;
      return (p.pre || '') + `<g class="part" data-id="${id}">${body}${p.det || ''}</g>`;
    }
    function tooth() {
      const r = C.rng(5);
      let out = '<pattern id="tooth" width="17" height="17" patternUnits="userSpaceOnUse">';
      for (let i = 0; i < 13; i++) out += `<circle class="speck" cx="${r1(r() * 17)}" cy="${r1(r() * 17)}" r="${r1(.45 + r() * .8)}" opacity="${r1(.35 + r() * .4)}"/>`;
      for (let i = 0; i < 3; i++) { const x = r() * 17, y = r() * 17; out += `<path class="speck" d="M${r1(x)},${r1(y)} l${r1(2 + r() * 2)},${r1(.6)} l0,.8 Z" opacity=".5"/>`; }
      return out + '</pattern>';
    }
    function bubble([x, y, r]) {
      let burst = '';
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .2; burst += `M${r1(Math.cos(a) * r * 1.15)},${r1(Math.sin(a) * r * 1.15)} L${r1(Math.cos(a) * r * 1.75)},${r1(Math.sin(a) * r * 1.75)} `; }
      return `<g id="bub" data-x="${x}" data-y="${y}"><g class="bb"><circle r="${r}" class="bubf"/><circle r="${r}" class="bubl"/><path class="bubh" d="M${r1(-r * .58)},${r1(-r * .1)} Q${r1(-r * .52)},${r1(-r * .55)} ${r1(-r * .1)},${r1(-r * .62)}"/></g><path class="bst" d="${burst.trim()}"/></g>`;
    }

    function build() {
      PIC = PICS[picKey];
      stopBoil();
      let defs = tooth();
      for (const id in PIC.parts) defs += `<clipPath id="cp-${id}"><path d="${PIC.parts[id].d}"/></clipPath>`;
      pic.innerHTML = `<defs>${defs}</defs><g id="scene">${PIC.draw(P)}</g>${bubble(PIC.bub)}` +
        `<g id="stars">${PIC.stars.map(([x, y, r], i) => `<path class="star" pathLength="1" style="animation-delay:${(i * .37).toFixed(2)}s" d="${starPath(x, y, r)}"/>`).join('')}</g><rect class="frame"/>`;
      pic.setAttribute('class', 't-' + picKey);
      parts = {};
      const all = [...$$('.part')];
      all.forEach((g, i) => {
        const id = g.dataset.id, def = PIC.parts[id], base = g.querySelector('.base');
        parts[id] = { id, def, g, i, base, sc: g.querySelector('.sc'), sc2: g.querySelector('.sc2'), bb: base.getBBox(), len: 0, w: 0, f: -1 };
      });
      all.forEach((g, i) => {
        const pt = parts[g.dataset.id];
        if (pt.def.in) { pt.inEl = parts[pt.def.in].base; pt.inBB = parts[pt.def.in].bb; }
        pt.occ = all.slice(i + 1).map(o => parts[o.dataset.id]).map(o => ({ el: o.base, bb: o.bb, inEl: o.inEl || (o.def.in ? parts[o.def.in].base : null) }));
      });
      order = PIC.order.map(id => parts[id]);
      // Turning points for the parts that move when it wakes.
      $$('[data-o]').forEach(el => {
        const was = el.style.display;
        el.style.display = 'inline';
        const [ox, oy] = el.dataset.o.split(',').map(Number), b = el.getBBox();
        el.style.display = was;
        el.style.transformBox = 'fill-box';
        el.style.transformOrigin = `${((ox - b.x) / b.width * 100).toFixed(2)}% ${((oy - b.y) / b.height * 100).toFixed(2)}%`;
      });
      const ch = $('#char');
      if (ch) { ch.style.transformBox = 'fill-box'; ch.style.transformOrigin = '50% 100%'; }
      colors();
      scribbleAll(false);
    }
    function colors() {
      order.forEach(pt => {
        const c = colorOf(pt);
        pt.sc.setAttribute('stroke', c);
        pt.sc2.setAttribute('stroke', shade(c, .45));
      });
      crayonColor(cr.color);
    }

    // ---- The crayon line: rows back and forth across each part, only where the part shows. ----
    function scribble(pt) {
      const def = pt.def, sw = def.sw || 9, sp = sw * .66, ds = Math.max(2.5, sp * .55);
      const a = (def.ang || 0) * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a), vx = -uy, vy = ux;
      const B = pt.bb, b = { x: B.x, y: B.y, x2: B.x + B.width, y2: B.y + B.height };
      if (pt.inBB) { b.x = Math.max(b.x, pt.inBB.x); b.y = Math.max(b.y, pt.inBB.y); b.x2 = Math.min(b.x2, pt.inBB.x + pt.inBB.width); b.y2 = Math.min(b.y2, pt.inBB.y + pt.inBB.height); }
      if (def.bg) { b.x = Math.max(b.x, vb.x - sw); b.y = Math.max(b.y, vb.y - sw); b.x2 = Math.min(b.x2, vb.x + vb.w + sw); b.y2 = Math.min(b.y2, vb.y + vb.h + sw); }
      if (b.x2 <= b.x || b.y2 <= b.y) return '';
      let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
      [[b.x, b.y], [b.x2, b.y], [b.x, b.y2], [b.x2, b.y2]].forEach(([x, y]) => {
        const u = x * ux + y * uy, v = x * vx + y * vy;
        u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
      });
      const q = new DOMPoint(0, 0);
      const hit = (el, x, y) => { q.x = x; q.y = y; return el.isPointInFill(q); };
      const inBox = (x, y, o) => x >= o.x && x <= o.x + o.width && y >= o.y && y <= o.y + o.height;
      const inside = (x, y) => {
        if (x < b.x || x > b.x2 || y < b.y || y > b.y2) return false;
        if (!hit(pt.base, x, y) || (pt.inEl && !hit(pt.inEl, x, y))) return false;
        for (const o of pt.occ) if (inBox(x, y, o.bb) && hit(o.el, x, y) && (!o.inEl || hit(o.inEl, x, y))) return false;
        return true;
      };
      const R = C.rng(hashStr(picKey + pt.id)), ext = sw * .45 + ds, at = (u, v) => [u * ux + v * vx, u * uy + v * vy];
      let d = '', prev = null, ri = 0;
      for (let v = v0 + sp * .5; v < v1; v += sp) {
        let runs = [], st = null, la = null;
        for (let u = u0; u <= u1 + ds; u += ds) {
          const [x, y] = at(u, v);
          if (u <= u1 && inside(x, y)) { if (st === null) st = u; la = u; } else if (st !== null) { runs.push([st - ext, la + ext]); st = null; }
        }
        if (!runs.length) continue;
        const m = [runs[0]];
        for (let i = 1; i < runs.length; i++) { const L = m[m.length - 1]; if (runs[i][0] - L[1] < sw * 1.5) L[1] = runs[i][1]; else m.push(runs[i]); }
        const seq = ri++ % 2 ? m.reverse().map(r => [r[1], r[0]]) : m;
        for (const r of seq) {
          const A = at(r[0] + (R() - .5) * 3, v + (R() - .5) * sp * .35), Bp = at(r[1] + (R() - .5) * 3, v + (R() - .5) * sp * .35);
          d += (!prev || Math.hypot(A[0] - prev[0], A[1] - prev[1]) > sp * 3.5 ? 'M' : 'L') + r1(A[0]) + ',' + r1(A[1]) + ' L' + r1(Bp[0]) + ',' + r1(Bp[1]) + ' ';
          prev = Bp;
        }
      }
      return d.trim();
    }
    function scribbleAll(bgOnly) {
      Object.values(parts).forEach(pt => {
        if (bgOnly && !pt.def.bg) return;
        const d = scribble(pt);
        pt.sc.setAttribute('d', d || 'M0,0'); pt.sc2.setAttribute('d', d || 'M0,0');
        pt.sc.setAttribute('stroke-width', pt.def.sw || 9); pt.sc2.setAttribute('stroke-width', r1((pt.def.sw || 9) * .2));
        pt.len = d ? pt.sc.getTotalLength() : 0;
        // The sky, sea, and grass count for less, so the animal gets about half the steps.
        pt.w = pt.len ? Math.pow(pt.len, .55) * (pt.def.wk || (pt.def.bg ? .6 : 1)) : 0;
        pt.f = -1;
      });
      totalW = order.reduce((a, pt) => a + pt.w, 0) || 1;
    }
    // Show progress p (0 to 1): each part gets its share of the line, in coloring order.
    function paint(p) {
      const W = totalW * p;
      let acc = 0;
      for (const pt of order) {
        const f = p >= 1 ? 1 : pt.w ? clamp((W - acc) / pt.w, 0, 1) : 0;
        acc += pt.w;
        if (Math.abs(f - pt.f) < 1e-7) continue;
        pt.f = f;
        const vis = f > 0 ? '' : 'hidden', da = f >= 1 || !pt.len ? 'none' : `${(f * pt.len).toFixed(2)} ${(pt.len + 99).toFixed(0)}`;
        pt.sc.style.visibility = vis; pt.sc2.style.visibility = vis;
        pt.sc.style.strokeDasharray = da; pt.sc2.style.strokeDasharray = da;
      }
    }
    // Where the crayon is at p, and which part it is coloring.
    function tipAt(p) {
      const W = totalW * p;
      let acc = 0, last = null;
      for (const pt of order) {
        if (!pt.w) continue;
        last = pt;
        if (W < acc + pt.w - 1e-9) return { pt, pos: pt.sc.getPointAtLength(clamp((W - acc) / pt.w, 0, 1) * pt.len) };
        acc += pt.w;
      }
      return last ? { pt: last, pos: last.sc.getPointAtLength(last.len) } : null;
    }
    function toWin(el, pos) {
      const m = el.getScreenCTM(), r = win.getBoundingClientRect();
      return { x: m.a * pos.x + m.c * pos.y + m.e - r.left, y: m.b * pos.x + m.d * pos.y + m.f - r.top };
    }

    // ---- The crayon ----
    function crayonColor(pt) {
      cr.color = pt;
      if (!pt) return;
      const c = colorOf(pt);
      crayon.style.setProperty('--cc', c);
      crayon.style.setProperty('--cd', shade(c, .32));
    }
    function setCrayon(x, y, a, L, op = 1) {
      cr.x = x; cr.y = y; cr.a = a; cr.L = L;
      crayon.style.width = L.toFixed(1) + 'px';
      crayon.style.height = (L * .24).toFixed(1) + 'px';
      crayon.style.transform = `translate(${(x - L).toFixed(1)}px, ${(y - L * .12).toFixed(1)}px) rotate(${a.toFixed(1)}deg)`;
      crayon.style.opacity = op;
    }
    const drawL = () => clamp(geo.scale * 96, 40, 190);
    // At rest the crayon lies beside the count, showing the next color. It hides when the row has no room.
    function home() {
      if (count.hidden || awake) return null;
      const r = ctext.getBoundingClientRect(), wr = win.getBoundingClientRect();
      const L = clamp(geo.rowH * 1.6, 34, 130), tipX = r.left - wr.left - Math.max(8, L * .14);
      if (tipX - L < geo.gap + geo.btn + 8) return null;
      return { x: tipX, y: r.top - wr.top + r.height / 2, a: 0, L };
    }
    function offPos() { return { x: geo.w + 40, y: geo.h * .62, a: 150, L: drawL() }; }
    function restCrayon() {
      if (cr.state !== 'home') return;
      const t0 = tipAt(Math.min(shown, .9999999));
      crayonColor(t0 && t0.pt);
      const hp = home();
      if (hp) setCrayon(hp.x, hp.y, hp.a, hp.L, 1); else setCrayon(geo.w + 40, geo.h * .62, 150, drawL(), 0);
    }
    function tweenCrayon(tok, to, ms) {
      const fr = { x: cr.x, y: cr.y, a: cr.a, L: cr.L, op: +crayon.style.opacity || 0 };
      const lift = Math.min(60, Math.hypot(to.x - fr.x, to.y - fr.y) * .18);
      if (cr.tw) cr.tw.cancel();
      cr.tw = C.tween(ms, k => {
        if (tok !== loopTok) return;
        setCrayon(fr.x + (to.x - fr.x) * k, fr.y + (to.y - fr.y) * k - Math.sin(k * Math.PI) * lift, fr.a + (to.a - fr.a) * k, fr.L + (to.L - fr.L) * k, fr.op + ((to.op ?? 1) - fr.op) * k);
        C.busy(200);
      }, C.ease.inOut);
      return cr.tw;
    }
    async function flyIn(tok) {
      const tp = tipAt(shown);
      if (!tp) return;
      crayonColor(tp.pt);
      if (+crayon.style.opacity === 0) { const o = offPos(); setCrayon(o.x, o.y, o.a, o.L, 1); }
      cr.state = 'fly';
      const p = toWin(tp.pt.sc, tp.pos);
      await tweenCrayon(tok, { x: p.x, y: p.y, a: 135, L: drawL(), op: 1 }, 260);
      if (tok === loopTok) cr.state = 'paper';
    }
    async function flyHome(tok, ms) {
      cr.state = 'fly';
      const t0 = tipAt(Math.min(shown, .9999999));
      const hp = home();
      await tweenCrayon(tok, hp ? { ...hp, op: 1 } : { ...offPos(), op: 0 }, ms);
      if (tok !== loopTok) return;
      cr.state = 'home';
      crayonColor(t0 && t0.pt);
      restCrayon();
    }

    // ---- Steps: the crayon chases the goal, so quick taps just scribble faster. ----
    const DRAW_MS = 720, ERASE_MS = 300;
    function moveP(tok, dir) {
      return new Promise(res => {
        let last = performance.now(), tick = 0;
        const f = now => {
          if (tok !== loopTok) return res();
          const dt = Math.min(48, now - last); last = now;
          const tg = progress();
          if (dir > 0 ? tg <= shown + 1e-9 : tg >= shown - 1e-9) return res();
          const rate = Math.max(1 / S.goal, Math.abs(tg - shown)) / (dir > 0 ? DRAW_MS : ERASE_MS);
          shown = dir > 0 ? Math.min(tg, shown + rate * dt) : Math.max(tg, shown - rate * dt);
          paint(shown);
          if (dir > 0) {
            const tp = tipAt(Math.min(shown, .9999999));
            if (tp) {
              if (cr.color !== tp.pt) crayonColor(tp.pt);
              const p = toWin(tp.pt.sc, tp.pos);
              setCrayon(p.x, p.y, 135 + Math.sin(now / 55) * 5, drawL(), 1);
            }
            if (now - tick > 80) { tick = now; C.snd.noise({ freq: 2200 + Math.random() * 1200, q: 1.3, dur: .06, vol: .035 }); }
          } else if (cr.state === 'home') {
            // Erasing: the resting crayon changes to the color that comes next.
            const tp = tipAt(Math.min(shown, .9999999));
            if (tp && cr.color !== tp.pt) crayonColor(tp.pt);
          }
          C.busy(300);
          requestAnimationFrame(f);
        };
        requestAnimationFrame(f);
      });
    }
    async function drive() {
      if (looping || turning) return;
      looping = true;
      const tok = loopTok;
      while (tok === loopTok) {
        const tg = progress();
        if (Math.abs(tg - shown) < 1e-9) break;
        if (tg < shown) {
          if (cr.state !== 'home') await flyHome(tok, 200);
          if (tok !== loopTok) return;
          C.snd.noise({ freq: 900, freq2: 420, q: .8, dur: .2, vol: .035 });
          await moveP(tok, -1);
        } else {
          if (cr.state !== 'paper') await flyIn(tok);
          if (tok !== loopTok) return;
          await moveP(tok, 1);
        }
      }
      if (tok !== loopTok) return;
      if (S.count === S.goal && shown >= 1 - 1e-9 && !awake) wake(tok);
      await sleep(200);
      if (tok !== loopTok) return;
      if (Math.abs(progress() - shown) > 1e-9) { looping = false; drive(); return; }
      if (cr.state !== 'home') await flyHome(tok, 330);
      if (tok !== loopTok) return;
      looping = false;
      if (Math.abs(progress() - shown) > 1e-9) drive();
    }
    function cancelDrive() {
      loopTok++; looping = false;
      if (cr.tw) { cr.tw.cancel(); cr.tw = null; }
      cr.state = 'home';
    }

    // ---- Asleep and awake ----
    function bubbleSync() {
      const b = $('#bub');
      if (!b) return;
      const k = .55 + .45 * progress();
      b.setAttribute('transform', `translate(${b.dataset.x} ${b.dataset.y}) scale(${k.toFixed(3)})`);
      pic.classList.toggle('near', S.count === S.goal - 1 && S.count > 0);
    }
    function setAwake(on) {
      awake = on;
      clearTimeout(wakeT);
      pic.classList.toggle('awake', on);
      pic.classList.remove('waking', 'roaring');
      $$('.bst').forEach(el => el.getAnimations().forEach(a => a.cancel()));
      $$('.bb').forEach(el => el.getAnimations().filter(a => !(a instanceof CSSAnimation)).forEach(a => a.cancel()));
      if (!on) stopBoil();
      peek();
    }
    function peek() {
      clearInterval(peekT);
      pic.classList.remove('peek');
      if (S.rm || awake || S.count !== S.goal - 1 || S.count === 0) return;
      peekT = setInterval(() => {
        if (S.rm || awake || S.count !== S.goal - 1) { clearInterval(peekT); pic.classList.remove('peek'); return; }
        pic.classList.add('peek');
        setTimeout(() => pic.classList.remove('peek'), 950);
      }, 4200);
    }
    function chime() {
      [784, 988, 1175, 1568].forEach((f, i) => C.snd.bell(f, { at: i * .12, vol: .055, dur: 1.5 }));
    }
    function wake(tok) {
      awake = true;
      if (S.rm) { setAwake(true); syncRow(); chime(); C.showAgain(0); return; }
      C.busy(3000);
      const bb = $('.bb'), bst = $('.bst');
      if (bb) bb.animate([{ transform: 'scale(1.1)', opacity: 1 }, { transform: 'scale(1.6)', opacity: 0 }], { duration: 230, easing: 'ease-out', fill: 'forwards' });
      if (bst) bst.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1)', offset: .3 }, { opacity: 0, transform: 'scale(1.35)' }], { duration: 480, delay: 120, easing: 'ease-out' });
      C.snd.tone({ f: 620, f2: 1500, dur: .07, vol: .09 });
      C.snd.noise({ freq: 3200, q: .7, dur: .05, vol: .06 });
      wakeT = setTimeout(() => {
        if (tok !== loopTok) return;
        pic.classList.add('awake', 'waking');
        pic.classList.remove('peek', 'near');
        boil(2900);
        PIC.live && PIC.live(tok);
        $$('.star').forEach((el, i) => el.animate([{ strokeDasharray: '1 1', strokeDashoffset: 1, fillOpacity: 0, opacity: 0 }, { strokeDasharray: '1 1', strokeDashoffset: .9, fillOpacity: 0, opacity: 1, offset: .1 }, { strokeDasharray: '1 1', strokeDashoffset: 0, fillOpacity: 0, offset: .7 }, { strokeDasharray: '1 1', strokeDashoffset: 0, fillOpacity: 1 }], { duration: 520, delay: 500 + i * 140, easing: 'ease-out', fill: 'backwards' }));
        chime();
        syncRow();
        if (!count.hidden) count.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: .7 }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.2,.9,.3,1.2)' });
        C.showAgain(1100);
        wakeT = setTimeout(() => { if (tok === loopTok) { pic.classList.remove('waking'); $$('.bb').forEach(el => el.getAnimations().filter(a => !(a instanceof CSSAnimation)).forEach(a => a.cancel())); } }, 2700);
      }, 240);
    }

    // The lines wiggle like a hand-drawn cartoon: three drawings of every outline, swapped quickly.
    let boilT = 0, boilEnd = 0;
    const jitCache = new Map();
    function jit(d, f) {
      const key = f + '|' + d;
      if (jitCache.has(key)) return jitCache.get(key);
      const R = C.rng(hashStr(d) + f * 7919);
      const out = d.replace(/-?\d+(\.\d+)?/g, n => r1(+n + (R() - .5) * 3.4));
      if (jitCache.size > 600) jitCache.clear();
      jitCache.set(key, out);
      return out;
    }
    function boil(ms) {
      if (S.rm) return;
      boilEnd = Math.max(boilEnd, performance.now() + ms);
      if (boilT) return;
      let f = 0;
      const lines = [...$$('path.ln')];
      lines.forEach(el => { if (!el.dataset.d0) el.dataset.d0 = el.getAttribute('d'); });
      boilT = setInterval(() => {
        if (performance.now() > boilEnd || S.rm) { stopBoil(); return; }
        f = (f + 1) % 3;
        lines.forEach(el => el.setAttribute('d', jit(el.dataset.d0, f)));
      }, 110);
    }
    function stopBoil() {
      clearInterval(boilT); boilT = 0; boilEnd = 0;
      $$('path.ln').forEach(el => { if (el.dataset.d0) el.setAttribute('d', el.dataset.d0); });
    }

    // ---- The row: the count, or the reward when it wakes up. ----
    function syncRow() {
      const atGoal = awake;
      // The count sits in the middle. The reward takes the whole space between Back and New page.
      const left = geo.btn + geo.gap + 10, right = atGoal ? C.againWidth() + geo.gap + 10 : left;
      const room = geo.w - left - right;
      row.style.left = atGoal ? left + 'px' : '0px';
      row.style.right = atGoal ? right + 'px' : '0px';
      count.classList.toggle('hello', atGoal);
      ctext.textContent = atGoal ? C.reward() : t('of', { n: S.count, goal: S.goal });
      count.classList.remove('wrap');
      C.banner(false);
      count.hidden = room < (atGoal ? 64 : 40);
      if (!count.hidden) {
        count.style.maxWidth = Math.max(40, room) + 'px';
        const max = geo.rowH * .7;
        let f = C.fit(count, max, 9);
        if (atGoal) {
          // Two lines, when that makes the words clearly bigger.
          count.classList.add('wrap');
          const two = C.fit(count, max, 9);
          if (two > f * 1.15) f = two; else { count.classList.remove('wrap'); C.fit(count, max, 9); }
          if (f < 11) count.hidden = true;
        }
      }
      if (atGoal && count.hidden) C.banner(true);   // (too long for the row: the shell's banner has it)
      restCrayon();
    }

    // ---- Layout: the page fills the window, from 200 × 160 to full screen. Wide and tall windows show more sky and sea. ----
    const AMAX = 2.4, AMIN = .72;
    function rings(svgEl, W, rz, pad) {
      if (!rz) { svgEl.innerHTML = ''; return; }
      const n = Math.max(4, Math.round(W / clamp(W / 12, 24, 64))), sp = W / n, hy = rz * .62, hr = rz * .16, ov = Math.min(Math.max(0, pad - 2), rz * .35);
      svgEl.setAttribute('viewBox', `0 0 ${W.toFixed(1)} ${rz.toFixed(1)}`);
      svgEl.style.height = rz + 'px';
      let out = '';
      for (let i = 0; i < n; i++) {
        const x = r1(sp * (i + .5));
        out += `<circle cx="${x}" cy="${r1(hy)}" r="${r1(hr)}" fill="var(--desk)"/>` +
          `<path d="M${x},${r1(hy)} L${x},${r1(-ov)}" stroke="var(--ring)" stroke-width="${r1(rz * .2)}" stroke-linecap="round"/>` +
          `<path d="M${r1(x - rz * .03)},${r1(hy - hr * .4)} L${r1(x - rz * .03)},${r1(-ov + rz * .08)}" stroke="var(--ring-hi)" stroke-width="${r1(rz * .06)}" stroke-linecap="round"/>`;
      }
      svgEl.innerHTML = out;
    }
    function layout(w, hh) {
      geo.w = w; geo.h = hh;
      const btn = parseFloat(win.style.getPropertyValue('--btn')) || 40, gap = parseFloat(win.style.getPropertyValue('--btn-gap')) || 8;
      geo.btn = btn; geo.gap = gap;
      const rowH = Math.round(Math.max(clamp(hh * .12, 18, 86), btn + 4));
      geo.rowH = rowH;
      const pad = Math.round(clamp(Math.min(w, hh) * .03, 4, 22));
      const bx = pad, by = pad, bw = w - pad - pad, bh = hh - rowH - by - Math.round(pad * .5);
      const m = clamp(Math.min(bw, bh) * .035, 4, 26), rz = bw >= 240 && bh >= 170 ? clamp(bh * .05, 10, 30) : 0;
      let pw = bw - 2 * m, ph = bh - 2 * m - rz, A = pw / ph;
      if (A > AMAX) { pw = ph * AMAX; A = AMAX; } else if (A < AMIN) { ph = pw / AMIN; A = AMIN; }
      const W = pw + 2 * m, H = ph + 2 * m + rz, px = bx + (bw - W) / 2, py = by + (bh - H) / 2;
      [paper, underEl].forEach(el => Object.assign(el.style, { left: px.toFixed(1) + 'px', top: py.toFixed(1) + 'px', width: W.toFixed(1) + 'px', height: H.toFixed(1) + 'px' }));
      Object.assign(pic.style, { left: m.toFixed(1) + 'px', top: (m + rz).toFixed(1) + 'px', width: pw.toFixed(1) + 'px', height: ph.toFixed(1) + 'px' });
      document.querySelectorAll('.rings').forEach(el => rings(el, W, rz, py));
      const vw = A >= 4 / 3 ? 300 * A : 400, vh = A >= 4 / 3 ? 300 : 400 / A;
      const nv = { x: r1(200 - vw / 2), y: r1(150 - vh / 2), w: r1(vw), h: r1(vh) };
      const changed = nv.x !== vb.x || nv.y !== vb.y || nv.w !== vb.w || nv.h !== vb.h;
      vb = nv;
      geo.scale = pw / vb.w;
      pic.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
      // The picture, when it's another one. Else only what reaches the page's edge.
      if (PIC !== PICS[picKey]) build(); else if (changed) scribbleAll(true);
      layoutFrame();
      row.style.top = (hh - rowH) + 'px'; row.style.height = rowH + 'px';
      win.style.setProperty('--btn-bottom', Math.max(0, (rowH - btn) / 2) + 'px');
      drawStatic();
    }

    // Everything at once, for a new size, or a round that was replaced.
    function drawStatic() {
      cancelDrive();
      shown = progress();
      paint(shown);
      setAwake(S.count === S.goal);
      bubbleSync();
      syncRow();
      if (awake) C.showAgain(0);   // (a redraw can cut the ending short)
    }

    // New page: the colored page flips up over the rings, and the next picture waits underneath.
    async function turnPage() {
      cancelDrive();
      clearInterval(peekT);
      stopBoil();
      if (S.rm) { build(); layoutFrame(); drawStatic(); return; }
      turning = true;
      C.busy(1100);
      underEl.style.visibility = 'visible';
      C.snd.noise({ freq: 1600, freq2: 600, q: .7, dur: .32, vol: .05 });
      // The reward fades with the old page, and the count comes back with the new one.
      const fade = row.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' });
      await paper.animate([{ transform: 'perspective(3200px) rotateX(0deg)' }, { transform: 'perspective(3200px) rotateX(86deg)', opacity: .5 }], { duration: 460, easing: 'cubic-bezier(.55,0,.85,.5)' }).finished.catch(() => {});
      build(); layoutFrame();
      turning = false;
      drawStatic();
      underEl.style.visibility = 'hidden';
      fade.cancel();
      [pic, row].concat(+crayon.style.opacity ? [crayon] : []).forEach(el => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' }));
    }
    function layoutFrame() {
      const fr = $('.frame');
      if (fr) { fr.setAttribute('x', vb.x + 1.5); fr.setAttribute('y', vb.y + 1.5); fr.setAttribute('width', vb.w - 3); fr.setAttribute('height', vb.h - 3); }
    }

    return {
      round() { picKey = C.pick('pic', KEYS); },
      layout,
      render(o) {
        if (o.reason === 'again') { turnPage(); return; }
        if (turning) return;
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir < 0 && o.from === S.goal) setAwake(false);
        bubbleSync();
        syncRow();
        peek();
        if (S.rm) {
          cancelDrive();
          shown = progress();
          paint(shown);
          if (S.count === S.goal) wake(loopTok); else C.snd.tone({ f: o.dir > 0 ? 880 : 520, type: 'triangle', dur: .08, vol: .05 });
          restCrayon();
          C.busy(80);
          return;
        }
        C.busy(DRAW_MS + 700);
        drive();
      },
      bump(dir) {
        if (dir > 0 && awake && !S.rm) {
          boil(800);
          const ch = $('#char');
          if (ch) ch.animate([{ transform: 'none' }, { transform: 'translateY(-14px) scale(.98, 1.03)' }, { transform: 'none' }], { duration: 460, easing: 'ease-out', composite: 'add' });
          C.snd.tone({ f: 900, f2: 1500, dur: .12, vol: .06 });
        }
      },
      theme() { colors(); restCrayon(); },
      motion() { drawStatic(); },
      state() {
        return { pic: picKey, awake, shown: +shown.toFixed(4), done: order.filter(pt => pt.f >= 1).length, parts: order.length,
          started: order.filter(pt => pt.f > 0).length, vb: { ...vb }, crayon: cr.state,
          color: cr.color ? cr.color.id : null, next: (tipAt(Math.min(shown, .9999999)) || { pt: {} }).pt.id || null };
      }
    };
  }
});
