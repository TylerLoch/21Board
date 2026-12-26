/*
 * Bunny hop.
 * A pond seen from above. Each tap, a brown bunny hops to the next stepping stone. The stones count 1, 2, 3,
 * or by 2s, 5s, or 10s, or down to the goal. The sign in the carrot patch shows the last number, or the prize.
 * At the goal it makes a big leap into the patch, every carrot pops up, and the bunny does a binky, the twisting
 * jump a happy rabbit does. Then the stepping stones put out their heads: they were turtles all along.
 * Hop again sends the turtles swimming to new spots, so the path is new each time.
 * Sharp eyes may catch a stone peeking in the second half.
 */
Carrots.mode({
  key: 'bunny-hop',
  again: 'bunnyHop.again',
  css: `
    /* ---- Bunny hop ---- */
    :root {
      --grass-1: #c2e59c; --grass-2: #acd884; --tuft: #86bd5b; --flower: #fffbe6; --flower-mid: #ffcf3f;
      --sand: #efe1b6; --water-1: #a6e4f2; --water-2: #5fc0e1; --water-edge: #3e9fc6; --wave: rgba(255, 255, 255, .78); --wet: rgba(24, 92, 126, .2);
      --glint: #ffffff;
      --stone-1: #e3e6e0; --stone-2: #b1b9b2; --stone-side: #858f88; --moss: #96c46c; --shell: #7fbf5e;
      --num: #ffffff; --num-line: #3e4a44; --num-done: #ffd23f; --scute: #46653d;
      --turtle: #7cc463; --turtle-d: #3c8a38;
      --lily: #63b552; --lily-d: #3e8c38; --lotus: #ff9fc0;
      --soil-1: #9c663a; --soil-2: #7c4c28; --furrow: rgba(60, 30, 10, .22); --hole: #4a2c14;
      --leaf: #43b04f; --leaf-2: #2d8b3a; --carrot: #ff8c1f; --carrot-2: #e0670b;
      --fur: #c9935f; --fur-2: #b27d4b; --fur-line: #5b3a1f; --belly: #f8ead7; --tail: #fffaf2; --ear-in: #f5a6b8;
      --ink: #22401a; --cheer: #b4470a;
      --sign-1: #ecc48a; --sign-2: #c18d50; --sign-ink: #4a2a10; --post: #8d5d31; --mound: #b0814f; --burrow: #3e2410;
      --heart: #ff6f91; --shadow: rgba(20, 50, 30, .28);
    }
    :root[data-dark="1"] {
      --grass-1: #2c4a2a; --grass-2: #25412a; --tuft: #406c36; --flower: #dcd6b0; --flower-mid: #d9a92c;
      --sand: #6d6446; --water-1: #24557d; --water-2: #133352; --water-edge: #0c2740; --wave: rgba(190, 226, 255, .5); --wet: rgba(0, 0, 0, .28);
      --glint: #d9ecff;
      --stone-1: #b3bab5; --stone-2: #7f8883; --stone-side: #565f5a; --moss: #6f9852; --shell: #5f9e48;
      --num: #ffffff; --num-line: #18201c; --num-done: #ffd23f; --scute: #2b4626;
      --turtle: #67b151; --turtle-d: #2c6d2a;
      --lily: #3f8f3a; --lily-d: #2a6a28; --lotus: #e889ad;
      --soil-1: #6d4527; --soil-2: #523218; --furrow: rgba(0, 0, 0, .25); --hole: #1f1208;
      --leaf: #3da04b; --leaf-2: #2a7d36; --carrot: #ff8a1f; --carrot-2: #d6620a;
      --fur: #bf8a55; --fur-2: #a27243; --fur-line: #2c1a0b; --belly: #efdfca; --tail: #f6f0e6; --ear-in: #e996aa;
      --ink: #e7f5da; --cheer: #ffd27a;
      --sign-1: #c0935c; --sign-2: #8f6436; --sign-ink: #2a1607; --post: #6b4523; --mound: #6f4e2d; --burrow: #120a04;
      --heart: #ff7f9c; --shadow: rgba(0, 0, 0, .4);
    }
    #win { background: var(--grass-1); }
    #scene { position: absolute; left: 0; top: 0; width: 100%; overflow: hidden; display: block; }
    #row { position: absolute; left: 0; right: 0; bottom: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
    #count {
      box-sizing: border-box; height: 100%; display: flex; align-items: center; justify-content: center; white-space: nowrap; overflow: hidden;
      font-weight: 850; color: var(--ink); font-variant-numeric: tabular-nums; letter-spacing: -.01em;
    }
    #count.cheer { color: var(--cheer); }
    #count[hidden] { display: none; }
    #count.pop { animation: pop .6s cubic-bezier(.2, .9, .3, 1.3) both; }
    @keyframes pop { from { transform: scale(.5); opacity: 0; } to { transform: none; opacity: 1; } }
    #sign {
      position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center; text-align: center;
      overflow: hidden; pointer-events: none; color: var(--sign-ink); font-weight: 850; line-height: 1.04; white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }
    #sign.words { white-space: normal; overflow-wrap: normal; word-break: normal; }
    #sign[hidden] { display: none; }
  
    .num { font-family: var(--font); font-weight: 850; fill: var(--num); stroke: var(--num-line); paint-order: stroke; stroke-linejoin: round; }
    .stone.done .num { fill: var(--num-done); }
    .b-eye { transform-box: fill-box; transform-origin: center; animation: blink 5.2s infinite; }
    @keyframes blink { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(.1); } }
    .b-nose { transform-box: fill-box; transform-origin: center; animation: sniff 2.8s infinite; }
    @keyframes sniff { 0%, 70%, 80%, 90%, 100% { transform: none; } 75%, 85% { transform: scale(1.3, .75); } }
    .b-ear1 { transform-box: fill-box; transform-origin: 50% 100%; animation: twitch 6.4s infinite; }
    @keyframes twitch { 0%, 88%, 100% { transform: none; } 91% { transform: rotate(-14deg); } 94% { transform: rotate(5deg); } }
    #bunny.munch .b-head { transform-box: fill-box; transform-origin: 20% 85%; animation: munch .42s ease-in-out infinite alternate; }
    @keyframes munch { from { transform: rotate(0); } to { transform: rotate(6deg); } }
    .wave { transform-box: fill-box; transform-origin: center; animation: drift 3.6s ease-in-out infinite alternate; }
    @keyframes drift { from { transform: translateX(-10%); opacity: .35; } to { transform: translateX(10%); opacity: .95; } }
    .glint { transform-box: fill-box; transform-origin: center; animation: twinkle 2.6s ease-in-out infinite; }
    @keyframes twinkle { 0%, 100% { transform: scale(.4); opacity: .3; } 50% { transform: scale(1); opacity: 1; } }
    .eager .lv { transform-box: fill-box; transform-origin: 50% 100%; animation: wiggle .45s ease-in-out infinite alternate; }
    @keyframes wiggle { from { transform: rotate(-9deg); } to { transform: rotate(9deg); } }
    .heart { transform-box: fill-box; transform-origin: center; animation: float 2.6s ease-out infinite; }
    @keyframes float { 0% { transform: translateY(0) scale(.6); opacity: 0; } 25% { opacity: 1; } 100% { transform: translateY(-90%) scale(1); opacity: 0; } }
    .rev .th-in { transform-box: fill-box; transform-origin: 50% 80%; animation: nod 1.8s ease-in-out infinite alternate; }
    @keyframes nod { from { transform: rotate(-8deg); } to { transform: rotate(8deg); } }
    body.rm .b-eye, body.rm .b-nose, body.rm .b-ear1, body.rm #bunny.munch .b-head, body.rm .wave, body.rm .glint, body.rm .eager .lv, body.rm .heart, body.rm .rev .th-in, body.rm #count.pop { animation: none; }
    body.rm .heart { opacity: .95; }
  `,
  html: `
    <svg id="scene" aria-hidden="true"></svg>
    <div id="sign" hidden></div>
    <div id="row"><div id="count"></div></div>
  `,
  start(C) {
    'use strict';
    const { S, t, h, s: el, clamp, sleep } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('scene'), row = $('row'), countEl = $('count'), signEl = $('sign');
    const n1 = v => Math.round(v * 10) / 10;
    let G = null, E = {}, mode = '1';
    let bun = { x: 0, y: 0, lift: 0, face: 1 }, revealed = false, carrotsUp = false, peekT = 0, swimming = false;
    const tweens = new Set();
    // A motion stops when the count changes or the scene is redrawn (a resize, the theme, Reduce motion, or the language).
    let epoch = 0;
    const tok = () => C.gen() + ':' + epoch;

    // ---- Words and numbers ----
    const by = () => (mode === '2' ? 2 : mode === '5' ? 5 : mode === '10' ? 10 : 1);
    function label(i) {
      if (mode === 'blank') return '';
      if (mode === 'down') return String(S.goal - i);
      return String(i * by());
    }
    function rowText() {
      if (S.count === S.goal) return C.reward();
      if (mode === 'down') { const n = S.goal - S.count; return t('bunnyHop.toGo', { n }); }
      return t('of', { n: S.count * by(), goal: S.goal * by() });
    }
    // The number on the last stone, when there's no prize to show.
    function signText() {
      if (mode === 'down' || mode === 'blank') return '';
      return label(S.goal);
    }

    // ---- Geometry. a runs from the bunny's bank to the carrot patch, b runs across. ----
    const cssNum = (name, d) => parseFloat(getComputedStyle(win).getPropertyValue(name)) || d;
    function arcSamples(g, k, sgn, amp, warp = 0) {
      const n = 180, out = [], Ak = Math.min(g.A, g.slope * (g.aF - g.aS) / (k * Math.PI)) * amp;
      let s = 0, pa = 0, pb = 0;
      for (let i = 0; i <= n; i++) {
        const u = i / n, a = g.aS + (g.aF - g.aS) * u, b = g.bAx + Ak * sgn * Math.sin(k * Math.PI * u + warp * Math.sin(Math.PI * u));
        if (i) s += Math.hypot(a - pa, b - pb);
        out.push({ a, b, s }); pa = a; pb = b;
      }
      return out;
    }
    function atArc(sm, s) {
      if (s <= 0) return sm[0];
      for (let i = 1; i < sm.length; i++) if (sm[i].s >= s) { const p = sm[i - 1], q = sm[i], f = (s - p.s) / ((q.s - p.s) || 1); return { a: p.a + (q.a - p.a) * f, b: p.b + (q.b - p.b) * f, s }; }
      return sm[sm.length - 1];
    }
    function arcAtA(sm, a) {
      for (let i = 1; i < sm.length; i++) if (sm[i].a >= a) { const p = sm[i - 1], q = sm[i], f = (a - p.a) / ((q.a - p.a) || 1); return p.s + (q.s - p.s) * f; }
      return sm[sm.length - 1].s;
    }

    function geometry(W, H) {
      const btn = cssNum('--btn', 40), gap = cssNum('--btn-gap', 8);
      const rowH = Math.round(Math.max(clamp(H * .11, 20, 84), btn + gap));
      const Hs = Math.max(40, H - rowH);
      const wide = W >= Hs * 1.05;
      const main = wide ? W : Hs, cross = wide ? Hs : W;
      const m = Math.max(3, Math.min(W, Hs) * .035);
      const N = S.goal, n = N - 1;
      const g = { W, H, Hs, rowH, btn, gap, wide, main, cross, m, N };
      // How steep the path may wind. Gentle for a few stones, so the next stone sits beside the bunny; more for many.
      g.slope = wide ? Math.min(2.4, 1.15 + Math.max(0, n - 10) * .07) : Math.min(2.6, 1.9 + Math.max(0, n - 10) * .05);
      g.P = (a, b) => wide ? [a, b] : [b, Hs - a];
      const lo = Math.min(cross * .2, 26), hi = clamp(cross * .23, lo, 200);
      let bh = hi, rx = bh * .4, k = 2;
      for (let it = 0; it < 4; it++) {
        const bw = bh * .98;
        g.aS = wide ? m + bw * .62 : m * .6 + bh * .08;
        const pm = wide ? clamp(main * .17, bw * 1.45, main * .28) : clamp(Math.max(main * .16, (bh * 1.1 - m) / .74), 20, main * .34);
        g.pm = pm;
        g.aP0 = main - m * .5 - pm; g.aP1 = main - m * .5;
        g.aF = g.aP0 - m * .4;
        g.aPond0 = g.aS + bh * (wide ? .42 : .9);
        // Room across for the stones, the bunny's ears above them, and the bunny's width.
        if (wide) {
          const avail = Hs - m * .8 - bh * 1.06 - rx * .4 - rx * 1.05;
          g.A = Math.max(0, avail / 2); g.bAx = m * .4 + bh * 1.06 + rx * .4 + g.A;
        } else {
          g.A = Math.max(0, (W - m * .8 - bw * 1.08) / 2); g.bAx = W / 2;
        }
        const Lu = g.aF - g.aPond0;
        const spFor = kk => { const sm = arcSamples(g, kk, 1, .9), s0 = arcAtA(sm, g.aPond0 + rx * 1.3), s1 = arcAtA(sm, g.aF - rx * 1.3); return n > 1 ? (s1 - s0) / (n - 1) : (s1 - s0); };
        // A gentle S, made longer only while the stones are still close for the bunny.
        k = n <= 2 ? 1 : 2;
        let sp = spFor(k);
        while (k < 4 && sp < hi * .95) {
          const sp2 = spFor(k + 1);
          if (Lu / (k + 1) < Math.min(sp2 * .38, hi * .4) * 3.6 || sp2 < sp * 1.08) break;
          k++; sp = sp2;
        }
        bh = clamp(Math.min(hi, sp * (wide ? 1.05 : .9)), lo, 200);
        rx = clamp(Math.min(sp * .39, bh * .42), 2.5, 80);
        g.sp = sp;
      }
      g.bh = bh; g.bw = bh * .98; g.rx = rx; g.ry = rx * .7; g.k = k;
      // The start, on the bank.
      [g.Sx, g.Sy] = g.P(g.aS, wide ? g.bAx : g.bAx);
      // The carrot patch and its sign.
      const pm = g.pm;
      g.sign = null;
      if (wide) {
        // The patch sits low, near the class. The sign stands just behind it when there is room.
        g.pb1 = cross - m * .4;
        let signH = pm >= 56 ? clamp(cross * .2, 40, 150) : 0;
        const ph = Math.min(g.pb1 - m * .5 - (signH ? signH + m * .3 : 0), Math.max(pm * 2.3, bh * 2.5));
        if (signH && ph < bh * 1.6) signH = 0;
        g.pb0 = signH ? g.pb1 - ph : Math.max(m * .5, g.pb1 - Math.max(pm * 2.3, bh * 2.5));
        g.Ea = (g.aP0 + g.aP1) / 2; g.Eb = Math.max(g.pb0 + (g.pb1 - g.pb0) * .64, bh * 1.1);
        if (signH) { const y1 = g.pb0 - signH * .26; g.sign = { x0: g.aP0 + pm * .07, x1: g.aP1 - pm * .07, y0: y1 - signH * .7, y1, post: g.pb0 + m * .2 }; }
      } else {
        const signW = W >= 300 ? clamp(W * .3, 80, 220) : 0;
        g.pb0 = m * .5; g.pb1 = W - m * .5 - (signW ? signW + m * .4 : 0);
        g.Ea = g.aP0 + pm * .24; g.Eb = (g.pb0 + g.pb1) / 2;
        if (signW) {
          const y0 = Hs - g.aP1 + m * .2, y1 = Math.min(Hs - g.aP0 - pm * .3, y0 + clamp(pm * .5, 40, 120));
          g.sign = { x0: W - m * .5 - signW, x1: W - m * .5, y0, y1, post: Hs - g.aP0 - pm * .1 };
        }
      }
      [g.Ex, g.Ey] = g.P(g.Ea, g.Eb);
      // The pond.
      g.pondA0 = g.aPond0; g.pondA1 = g.aF;
      g.pondB0 = Math.max(m * .3, g.bAx - g.A - rx * 1.6); g.pondB1 = Math.min(cross - m * .3, g.bAx + g.A + rx * 1.9);
      return g;
    }

    // ---- The stones: where they sit this time round ----
    function placeStones() {
      const g = G, round = C.round(), r = C.rng(C.seed()), n = g.N - 1;
      // Each round the path flips and bends a new way, so the turtles have somewhere new to swim.
      const sgn = round % 2 ? -1 : 1, amp = round === 0 ? .92 : .78 + r() * .22, warp = round === 0 ? 0 : (r() - .5) * 1.6;
      const sm = arcSamples(g, g.k, sgn, amp, warp);
      const sA = arcAtA(sm, g.aPond0 + g.rx * 1.3), sB = arcAtA(sm, g.aF - g.rx * 1.3);
      const sp = n > 1 ? (sB - sA) / (n - 1) : 0;
      const old = g.stones || [];
      g.stones = [];
      for (let i = 1; i <= n; i++) {
        let s = n > 1 ? sA + (i - 1) * sp : (sA + sB) / 2;
        if (i > 1 && i < n) s += (r() - .5) * .14 * sp;
        const p = atArc(sm, s);
        const b = clamp(p.b + (r() - .5) * .2 * Math.min(g.A, sp), g.bAx - g.A, g.bAx + g.A);
        const [x, y] = g.P(p.a, b);
        g.stones.push({ i, x, y, el: old[i - 1] && old[i - 1].el });
      }
      // Each turtle faces the way the bunny travels.
      g.stones.forEach((st, j) => {
        const nx = j + 1 < g.stones.length ? g.stones[j + 1].x : g.Ex;
        st.hs = nx >= st.x - 1 ? 1 : -1;
      });
    }

    // ---- Drawing ----
    function bunnyArt() {
      const L = 'var(--fur-line)', sw = 2.6;
      return `<ellipse cx="-14" cy="-3" rx="20" ry="5.5" fill="var(--fur-2)" stroke="${L}" stroke-width="${sw}"/>
        <circle cx="-41" cy="-28" r="9.5" fill="var(--tail)" stroke="${L}" stroke-width="${sw}"/>
        <path d="M-38,-9 C-50,-32 -34,-58 -4,-57 C18,-56 26,-38 22,-17 C20,-6 12,-2 2,-2 L-30,-2 C-34,-2 -36,-5 -38,-9Z" fill="var(--fur)" stroke="${L}" stroke-width="${sw}" stroke-linejoin="round"/>
        <path d="M-34,-8 C-44,-27 -31,-45 -15,-41 C-2,-37 -2,-15 -10,-5" fill="var(--fur-2)" opacity=".55"/>
        <path d="M12,-46 C20,-38 21,-22 15,-8" fill="none" stroke="var(--belly)" stroke-width="7" stroke-linecap="round" opacity=".9"/>
        <ellipse cx="15" cy="-3.5" rx="8.5" ry="4.6" fill="var(--belly)" stroke="${L}" stroke-width="${sw}"/>
        <g class="b-head">
          <path class="b-ear2" d="M6,-68 C-6,-88 -6,-100 0,-101 C7,-102 13,-90 14,-70Z" fill="var(--fur-2)" stroke="${L}" stroke-width="${sw}" stroke-linejoin="round"/>
          <g class="b-ear1"><path d="M15,-70 C9,-92 11,-106 18,-106 C25,-106 28,-92 24,-69Z" fill="var(--fur)" stroke="${L}" stroke-width="${sw}" stroke-linejoin="round"/>
            <path d="M17.5,-73 C14,-90 15,-100 18.5,-100 C22,-100 23,-90 21.5,-73Z" fill="var(--ear-in)"/></g>
          <ellipse cx="24" cy="-56" rx="20.5" ry="18" fill="var(--fur)" stroke="${L}" stroke-width="${sw}"/>
          <ellipse cx="33" cy="-48.5" rx="10.5" ry="7.8" fill="var(--belly)"/>
          <ellipse cx="21" cy="-47" rx="5.2" ry="3.2" fill="#ff8fab" opacity=".5"/>
          <g class="b-eye"><ellipse cx="30" cy="-60" rx="3.9" ry="4.6" fill="#1d1b2b"/><circle cx="31.5" cy="-61.9" r="1.5" fill="#fff"/></g>
          <path class="b-nose" d="M40.5,-54.5 q3.4,-1.6 3.8,1.4 q-2,2.2 -3.8,-1.4Z" fill="#ff7f9c"/>
          <path d="M40,-50.5 q-2.2,3 -5.2,1.6" fill="none" stroke="${L}" stroke-width="1.5" stroke-linecap="round"/>
          <g stroke="${L}" stroke-width="1" stroke-linecap="round" opacity=".55"><path d="M37,-50 l13,-3 M37,-48.5 l13,2"/></g>
          <g class="b-carrot" style="display:none"><path d="M36,-47 C44,-52 56,-50 64,-44 C56,-41 44,-40 36,-43Z" fill="var(--carrot)" stroke="var(--carrot-2)" stroke-width="1.6"/>
            <path d="M44,-49 l2,3 M52,-48.5 l1.6,3" stroke="var(--carrot-2)" stroke-width="1.4" stroke-linecap="round"/>
            <path d="M63,-44 l9,-8 M63,-44 l11,-2 M63,-44 l8,5" stroke="var(--leaf)" stroke-width="3" stroke-linecap="round"/></g>
        </g>`;
    }
    function stoneSvg(st) {
      const g = G, rx = g.rx, ry = g.ry, side = ry * .3, hr = rx * .3, hs = st.hs, sw = n1(Math.max(.8, rx * .045));
      const parts = [
        ['tl', rx * .76, -ry * .8], ['tl', -rx * .76, -ry * .8], ['tl', rx * .9, ry * .9], ['tl', -rx * .9, ry * .9],
        ['tt', -hs * rx * 1.05, ry * .12], ['th', hs * (rx + hr * .5), ry * .1]
      ];
      const hid = `translate(0 ${n1(ry * .1)})`;
      let tp = '';
      parts.forEach(([c, x, y]) => {
        let art;
        if (c === 'th') {
          const ex = hs * hr * .12;
          art = `<g class="th-in"><ellipse rx="${n1(hr)}" ry="${n1(hr * .88)}" fill="var(--turtle)" stroke="var(--turtle-d)" stroke-width="${sw}"/>
            <circle cx="${n1(ex - hr * .36)}" cy="${n1(-hr * .14)}" r="${n1(hr * .2)}" fill="#1d1b2b"/><circle cx="${n1(ex + hr * .36)}" cy="${n1(-hr * .14)}" r="${n1(hr * .2)}" fill="#1d1b2b"/>
            <circle cx="${n1(ex - hr * .3)}" cy="${n1(-hr * .22)}" r="${n1(hr * .075)}" fill="#fff"/><circle cx="${n1(ex + hr * .42)}" cy="${n1(-hr * .22)}" r="${n1(hr * .075)}" fill="#fff"/>
            <path d="M${n1(ex - hr * .26)},${n1(hr * .26)} q${n1(hr * .26)},${n1(hr * .22)} ${n1(hr * .52)},0" fill="none" stroke="#1d1b2b" stroke-width="${n1(Math.max(.7, hr * .09))}" stroke-linecap="round"/></g>`;
        } else if (c === 'tl') art = `<ellipse rx="${n1(rx * .21)}" ry="${n1(rx * .14)}" transform="rotate(${x * y > 0 ? 28 : -28})" fill="var(--turtle)" stroke="var(--turtle-d)" stroke-width="${sw}"/>`;
        else art = `<path d="M0,${n1(-rx * .08)} L${n1(-hs * rx * .22)},0 L0,${n1(rx * .08)}Z" fill="var(--turtle)" stroke="var(--turtle-d)" stroke-width="${sw}" stroke-linejoin="round"/>`;
        tp += `<g class="tp ${c}" data-x="${n1(x)}" data-y="${n1(y)}" transform="${revealed ? `translate(${n1(x)} ${n1(y)})` : hid}">${art}</g>`;
      });
      const hx = rx * .36, hy = ry * .42, oy = -ry * .05;
      const hex = [0, 1, 2, 3, 4, 5].map(j => [hx * Math.cos(Math.PI / 3 * j), oy + hy * Math.sin(Math.PI / 3 * j)]);
      let sc = `<polygon points="${hex.map(p => p.map(n1).join(',')).join(' ')}"/>`;
      hex.forEach(([px, py], j) => { const a = Math.PI / 3 * j; sc += `<line x1="${n1(px)}" y1="${n1(py)}" x2="${n1(rx * .86 * Math.cos(a))}" y2="${n1(oy + ry * .86 * Math.sin(a))}"/>`; });
      sc += `<ellipse cx="0" cy="${n1(oy)}" rx="${n1(rx * .86)}" ry="${n1(ry * .86)}"/>`;
      const lab = label(st.i), showNum = lab && g.fs >= 9;
      const r = C.rng(st.i * 977 + 5);
      const mx = -rx * (.15 + r() * .3), my = -ry * (.35 + r() * .2);
      return `<ellipse class="wet" cx="0" cy="${n1(side * .9)}" rx="${n1(rx * 1.16)}" ry="${n1(ry * 1.12)}" fill="var(--wet)"/>
        ${tp}
        <g class="s-in">
          <ellipse cx="0" cy="${n1(side)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="var(--stone-side)"/>
          <ellipse cx="0" cy="0" rx="${n1(rx)}" ry="${n1(ry)}" fill="url(#stoneG)"/>
          <ellipse class="moss" cx="${n1(mx)}" cy="${n1(my)}" rx="${n1(rx * .34)}" ry="${n1(ry * .2)}" fill="var(--moss)" opacity=".75"/>
          <ellipse class="tint" cx="0" cy="0" rx="${n1(rx)}" ry="${n1(ry)}" fill="var(--shell)" opacity="${revealed ? .5 : 0}"/>
          <g class="scutes" fill="none" stroke="var(--scute)" stroke-width="${n1(Math.max(.8, rx * .05))}" stroke-linejoin="round" opacity="${revealed ? .75 : 0}">${sc}</g>
          ${showNum ? `<text class="num" x="0" y="${n1(ry * .2)}" font-size="${n1(g.fs)}" stroke-width="${n1(g.fs * .17)}" text-anchor="middle" dominant-baseline="central">${lab}</text>` : ''}
        </g>`;
    }
    function carrotSvg(cs) {
      const cw = cs * .3, ch = cs * .62, lh = cs * .55;
      const leaves = [-28, -10, 8, 26].map((a, i) => `<path d="M0,0 q${n1(Math.sin(a * Math.PI / 180) * lh * .3)},${n1(-lh * .5)} ${n1(Math.sin(a * Math.PI / 180) * lh)},${n1(-lh * (i % 3 ? 1 : .82))}" fill="none" stroke="${i % 2 ? 'var(--leaf-2)' : 'var(--leaf)'}" stroke-width="${n1(Math.max(1.2, cs * .075))}" stroke-linecap="round"/>`).join('');
      return `<g class="lv">${leaves}</g>
        <path d="M${n1(-cw / 2)},${n1(-ch * .14)} C${n1(-cw / 2)},${n1(-ch * .24)} ${n1(cw / 2)},${n1(-ch * .24)} ${n1(cw / 2)},${n1(-ch * .14)} L${n1(cw * .1)},${n1(ch * .8)} Q0,${n1(ch * .86)} ${n1(-cw * .1)},${n1(ch * .8)}Z" fill="var(--carrot)" stroke="var(--carrot-2)" stroke-width="${n1(Math.max(.8, cs * .035))}" stroke-linejoin="round"/>
        <path d="M${n1(-cw * .3)},${n1(ch * .14)} l${n1(cw * .25)},${n1(ch * .03)} M${n1(cw * .2)},${n1(ch * .34)} l${n1(-cw * .22)},${n1(ch * .03)} M${n1(-cw * .16)},${n1(ch * .52)} l${n1(cw * .18)},${n1(ch * .02)}" stroke="var(--carrot-2)" stroke-width="${n1(Math.max(.7, cs * .03))}" stroke-linecap="round"/>`;
    }
    function blobPath(cx, cy, hx, hy, seedK) {
      const r = C.rng(seedK), ph = r() * 6, ph2 = r() * 6, pts = [], nP = 36;
      for (let i = 0; i < nP; i++) {
        const th = i / nP * Math.PI * 2, c = Math.cos(th), s = Math.sin(th), p = 4.2;
        const w = 1 + .022 * Math.sin(5 * th + ph) + .014 * Math.sin(9 * th + ph2);
        pts.push([cx + hx * w * Math.sign(c) * Math.pow(Math.abs(c), 2 / p), cy + hy * w * Math.sign(s) * Math.pow(Math.abs(s), 2 / p)]);
      }
      let d = `M${n1(pts[0][0])},${n1(pts[0][1])}`;
      for (let i = 0; i < nP; i++) {
        const p0 = pts[(i - 1 + nP) % nP], p1 = pts[i], p2 = pts[(i + 1) % nP], p3 = pts[(i + 2) % nP];
        d += ` C${n1(p1[0] + (p2[0] - p0[0]) / 6)},${n1(p1[1] + (p2[1] - p0[1]) / 6)} ${n1(p2[0] - (p3[0] - p1[0]) / 6)},${n1(p2[1] - (p3[1] - p1[1]) / 6)} ${n1(p2[0])},${n1(p2[1])}`;
      }
      return d + 'Z';
    }
    const rectOf = (a0, a1, b0, b1) => { const [x0, y0] = G.P(a0, b0), [x1, y1] = G.P(a1, b1); return { x0: Math.min(x0, x1), y0: Math.min(y0, y1), x1: Math.max(x0, x1), y1: Math.max(y0, y1) }; };

    function build() {
      const g = G, W = g.W, Hs = g.Hs;
      svg.setAttribute('viewBox', `0 0 ${W} ${Hs}`);
      svg.style.height = Hs + 'px';
      const pond = rectOf(g.pondA0, g.pondA1, g.pondB0, g.pondB1);
      g.pond = pond;
      const pd = blobPath((pond.x0 + pond.x1) / 2, (pond.y0 + pond.y1) / 2, (pond.x1 - pond.x0) / 2, (pond.y1 - pond.y0) / 2, 10);
      const patch = rectOf(g.aP0, g.aP1, g.pb0, g.pb1);
      g.patch = patch;
      // Grass tufts and little flowers, away from the pond and the patch.
      const r = C.rng(106), u = Math.max(3, g.bh * .08);
      let land = '';
      const inBox = (x, y, b, pad) => x > b.x0 - pad && x < b.x1 + pad && y > b.y0 - pad && y < b.y1 + pad;
      const nT = Math.round(clamp(W * Hs / 9000, 6, 70));
      for (let i = 0; i < nT; i++) {
        const x = r() * W, y = r() * Hs;
        if (inBox(x, y, pond, u * 2) || inBox(x, y, patch, u * 2) || (g.sign && inBox(x, y, g.sign, u * 2)) || Math.hypot(x - g.Sx, y - g.Sy + g.bh * .4) < g.bh * .7) continue;
        if (i % 4 === 0) land += `<g transform="translate(${n1(x)} ${n1(y)})"><circle r="${n1(u * .55)}" fill="var(--flower)"/><circle r="${n1(u * .22)}" fill="var(--flower-mid)"/></g>`;
        else land += `<path d="M${n1(x - u)},${n1(y)} l${n1(u * .4)},${n1(-u * 1.3)} M${n1(x)},${n1(y)} l0,${n1(-u * 1.7)} M${n1(x + u)},${n1(y)} l${n1(-u * .4)},${n1(-u * 1.3)}" stroke="var(--tuft)" stroke-width="${n1(Math.max(1, u * .3))}" stroke-linecap="round" fill="none"/>`;
      }
      // The burrow the bunny came from.
      const bR = g.bh * .3, [bx, by_] = g.wide ? [clamp(g.Sx - g.bw * .52, bR * 1.3 + 2, W), clamp(g.Sy - g.bh * .66, bR * .7 + 2, Hs)] : [clamp(g.Sx - g.bw * .95, bR * 1.3 + 2, W), g.Sy - g.bh * .12];
      g.burrow = [bx, by_];
      const burrow = `<ellipse cx="${n1(bx)}" cy="${n1(by_ - bR * .1)}" rx="${n1(bR * 1.3)}" ry="${n1(bR * .62)}" fill="var(--mound)"/><ellipse cx="${n1(bx)}" cy="${n1(by_)}" rx="${n1(bR * .9)}" ry="${n1(bR * .42)}" fill="var(--burrow)"/>`;
      // The patch: soil, furrows, and carrots in rows.
      const cs = clamp(Math.min(Math.max(g.bh * .6, Math.min((patch.x1 - patch.x0) / 2.4, (patch.y1 - patch.y0) / 3.2)), (patch.x1 - patch.x0) / 2.05), 9, 120);
      const cols = Math.max(1, Math.floor((patch.x1 - patch.x0) / (cs * 1.02))), rows = Math.max(1, Math.floor((patch.y1 - patch.y0 - cs * .2) / (cs * .9)));
      const cx0 = patch.x0 + ((patch.x1 - patch.x0) - cols * cs * 1.02) / 2 + cs * .51, cy0 = patch.y0 + cs * .62;
      const ry_ = rows > 1 ? (patch.y1 - patch.y0 - cs * .85) / (rows - 1) : 0;
      let soil = `<rect x="${n1(patch.x0)}" y="${n1(patch.y0)}" width="${n1(patch.x1 - patch.x0)}" height="${n1(patch.y1 - patch.y0)}" rx="${n1(Math.min(cs * .5, 22))}" fill="var(--soil-1)"/>`;
      g.carrots = [];
      for (let j = 0; j < rows; j++) {
        const y = cy0 + j * ry_;
        soil += `<path d="M${n1(patch.x0 + cs * .2)},${n1(y + cs * .1)} H${n1(patch.x1 - cs * .2)}" stroke="var(--furrow)" stroke-width="${n1(cs * .22)}" stroke-linecap="round"/>`;
        for (let i = 0; i < cols; i++) {
          const x = cx0 + i * cs * 1.02 + (j % 2 ? cs * .12 : -cs * .12);
          if (Math.abs(x - g.Ex) < g.bw * .42 + cs * .1 && y > g.Ey - g.bh * .6 && y < g.Ey + cs * .5) continue;
          g.carrots.push({ x, y });
        }
      }
      let carrots = `<defs><clipPath id="soilClip" clipPathUnits="userSpaceOnUse"><rect x="${n1(-cs * 2)}" y="${n1(-cs * 4)}" width="${n1(cs * 4)}" height="${n1(cs * 4)}"/></clipPath></defs>`;
      g.carrots.forEach((c, i) => {
        carrots += `<g transform="translate(${n1(c.x)} ${n1(c.y)})"><ellipse cx="0" cy="${n1(cs * .02)}" rx="${n1(cs * .2)}" ry="${n1(cs * .07)}" fill="var(--hole)" opacity=".7"/><g clip-path="url(#soilClip)"><g class="cr" data-i="${i}">${carrotSvg(cs)}</g></g></g>`;
      });
      g.cs = cs;
      // The sign.
      let sign = '';
      if (g.sign) {
        const s_ = g.sign, pw = Math.max(3, (s_.x1 - s_.x0) * .05);
        sign = `<rect x="${n1(s_.x0 + (s_.x1 - s_.x0) * .2 - pw / 2)}" y="${n1(s_.y0)}" width="${n1(pw)}" height="${n1(s_.post - s_.y0)}" fill="var(--post)"/>
          <rect x="${n1(s_.x0 + (s_.x1 - s_.x0) * .8 - pw / 2)}" y="${n1(s_.y0)}" width="${n1(pw)}" height="${n1(s_.post - s_.y0)}" fill="var(--post)"/>
          <rect x="${n1(s_.x0)}" y="${n1(s_.y0)}" width="${n1(s_.x1 - s_.x0)}" height="${n1(s_.y1 - s_.y0)}" rx="${n1(Math.min(12, (s_.y1 - s_.y0) * .18))}" fill="url(#woodG)" stroke="var(--post)" stroke-width="${n1(Math.max(1.5, pw * .45))}"/>
          <g id="signIcon" transform="translate(${n1((s_.x0 + s_.x1) / 2)} ${n1((s_.y0 + s_.y1) / 2)}) rotate(-35) scale(${((s_.y1 - s_.y0) / 70).toFixed(3)})"><path d="M-6,-22 C-6,-26 6,-26 6,-22 L1.5,22 Q0,25 -1.5,22Z" fill="var(--carrot)" stroke="var(--carrot-2)" stroke-width="2"/><path d="M0,-24 l-6,-10 M0,-24 l0,-12 M0,-24 l6,-10" stroke="var(--leaf)" stroke-width="3.4" stroke-linecap="round"/></g>`;
      }
      // Lily pads, where the stones are not.
      const lr = clamp(g.rx * .95, 5, 64), lilies = [];
      const lc = [[pond.x0 + lr * 1.7, pond.y0 + lr * 1.5], [pond.x1 - lr * 1.7, pond.y1 - lr * 1.6], [pond.x1 - lr * 1.8, pond.y0 + lr * 1.5], [pond.x0 + lr * 1.8, pond.y1 - lr * 1.6], [(pond.x0 + pond.x1) / 2, pond.y0 + lr * 1.3], [(pond.x0 + pond.x1) / 2, pond.y1 - lr * 1.4]];
      let lil = '';
      lc.forEach(([x, y], i) => {
        if (x - lr < pond.x0 || x + lr > pond.x1 || y - lr < pond.y0 || y + lr > pond.y1) return;
        const a = (i * 67) % 360;
        lil += `<g class="lily" data-x="${n1(x)}" data-y="${n1(y)}" transform="translate(${n1(x)} ${n1(y)})"><path d="M0,0 L${n1(lr * Math.cos(a * Math.PI / 180 - .3))},${n1(lr * .7 * Math.sin(a * Math.PI / 180 - .3))} A${n1(lr)},${n1(lr * .7)} 0 1 0 ${n1(lr * Math.cos(a * Math.PI / 180 + .3))},${n1(lr * .7 * Math.sin(a * Math.PI / 180 + .3))}Z" fill="var(--lily)" stroke="var(--lily-d)" stroke-width="${n1(Math.max(1, lr * .06))}" stroke-linejoin="round"/>${i % 2 === 0 ? `<g transform="translate(${n1(-lr * .2)} ${n1(-lr * .1)})">${[0, 72, 144, 216, 288].map(d => `<ellipse rx="${n1(lr * .16)}" ry="${n1(lr * .3)}" transform="rotate(${d}) translate(0 ${n1(-lr * .18)})" fill="var(--lotus)"/>`).join('')}<circle r="${n1(lr * .1)}" fill="#ffe27a"/></g>` : ''}</g>`;
        lilies.push([x, y]);
      });
      g.lilyR = lr;
      // Little waves and glints on the water.
      let waves = '';
      const wr = C.rng(12), wl = clamp(g.rx * .9, 6, 60);
      for (let i = 0; i < Math.round(clamp((pond.x1 - pond.x0) * (pond.y1 - pond.y0) / 14000, 3, 22)); i++) {
        const x = pond.x0 + wl + wr() * (pond.x1 - pond.x0 - wl * 2), y = pond.y0 + wl + wr() * (pond.y1 - pond.y0 - wl * 2);
        if (i % 3 === 2) waves += `<path class="glint" data-x="${n1(x)}" data-y="${n1(y)}" style="animation-delay:${(wr() * 2.4).toFixed(2)}s" d="M${n1(x)},${n1(y - wl * .3)} Q${n1(x + wl * .05)},${n1(y - wl * .05)} ${n1(x + wl * .3)},${n1(y)} Q${n1(x + wl * .05)},${n1(y + wl * .05)} ${n1(x)},${n1(y + wl * .3)} Q${n1(x - wl * .05)},${n1(y + wl * .05)} ${n1(x - wl * .3)},${n1(y)} Q${n1(x - wl * .05)},${n1(y - wl * .05)} ${n1(x)},${n1(y - wl * .3)}Z" fill="var(--glint)"/>`;
        else waves += `<path class="wave" data-x="${n1(x)}" data-y="${n1(y)}" style="animation-delay:${(wr() * 3).toFixed(2)}s" d="M${n1(x - wl)},${n1(y)} q${n1(wl * .5)},${n1(-wl * .32)} ${n1(wl)},0 t${n1(wl)},0" fill="none" stroke="var(--wave)" stroke-width="${n1(Math.max(1.2, wl * .1))}" stroke-linecap="round"/>`;
      }
      const sh = g.bh;
      svg.innerHTML = `<defs>
          <radialGradient id="waterG" cx="45%" cy="40%" r="75%"><stop offset="0" style="stop-color:var(--water-1)"/><stop offset="1" style="stop-color:var(--water-2)"/></radialGradient>
          <radialGradient id="stoneG" cx="38%" cy="32%" r="80%"><stop offset="0" style="stop-color:var(--stone-1)"/><stop offset="1" style="stop-color:var(--stone-2)"/></radialGradient>
          <linearGradient id="woodG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--sign-1)"/><stop offset="1" style="stop-color:var(--sign-2)"/></linearGradient>
          <clipPath id="pondClip"><path d="${pd}"/></clipPath>
        </defs>
        <g id="land">${land}</g>
        <path d="${pd}" fill="none" stroke="var(--sand)" stroke-width="${n1(Math.max(3, g.rx * .55))}" stroke-linejoin="round"/>
        <path d="${pd}" fill="url(#waterG)" stroke="var(--water-edge)" stroke-width="${n1(Math.max(1.5, g.rx * .12))}"/>
        <g id="waves" clip-path="url(#pondClip)">${waves}</g>
        <g id="lilies">${lil}</g>
        <g id="burrow">${burrow}</g>
        <g id="signArt">${sign}</g>
        <g id="patch">${soil}${carrots}</g>
        <g id="ripples"></g>
        <g id="stones"></g>
        <ellipse id="shadow" cx="${n1(-sh * .04)}" cy="0" rx="${n1(sh * .36)}" ry="${n1(sh * .09)}" fill="var(--shadow)"/>
        <g id="hearts"></g>
        <g id="bunny">${bunnyArt()}</g>
        <g id="fx"></g>`;
      E = {};
      ['land', 'waves', 'lilies', 'patch', 'ripples', 'stones', 'shadow', 'hearts', 'bunny', 'fx', 'signIcon'].forEach(id => E[id] = svg.querySelector('#' + id));
      E.carrot = svg.querySelector('.b-carrot');
      G.stones.forEach(st => { st.el = null; });
    }
    function drawStones() {
      const chars = Math.max(1, ...G.stones.map(st => label(st.i).length));
      G.fs = Math.min(G.ry * 1.12, G.rx * 1.55 / (chars * .6));
      E.stones.innerHTML = '';
      G.stones.forEach(st => {
        const gEl = el('g', { class: 'stone', transform: `translate(${n1(st.x)} ${n1(st.y)})` });
        gEl.innerHTML = stoneSvg(st);
        E.stones.appendChild(gEl);
        st.el = gEl;
      });
      E.stones.classList.toggle('rev', revealed);
      markDone(S.count >= S.goal ? S.goal - 1 : S.count);
    }
    function markDone(upto) { G.stones.forEach(st => st.el && st.el.classList.toggle('done', st.i <= upto)); }
    // Lily pads, waves, and glints step aside where the stones are this round.
    function clearWater() {
      const near = (x, y, rr) => G.stones.some(st => Math.hypot((st.x - x) / 1, (st.y - y) / .8) < G.rx * 1.25 + rr) || Math.hypot(x - G.Sx, y - G.Sy) < G.bh * .7;
      svg.querySelectorAll('.lily').forEach(l => { l.style.display = near(+l.dataset.x, +l.dataset.y, G.lilyR) ? 'none' : ''; });
      svg.querySelectorAll('.wave, .glint').forEach(w => { w.style.display = near(+w.dataset.x, +w.dataset.y, G.rx * .5) ? 'none' : ''; });
    }

    // ---- The bunny ----
    function bunnyTf(x, y, o = {}) {
      const k = G.bh / 100, f = bun.face;
      const sx = (o.sx ?? 1) * (o.flip ?? 1), sy = o.sy ?? 1, r = o.r || 0, lift = o.lift || 0;
      E.bunny.setAttribute('transform', `translate(${n1(x)} ${n1(y - lift)}) rotate(${n1(r * f)}) scale(${(f * k * sx).toFixed(4)} ${(k * sy).toFixed(4)})`);
      const sh = 1 - Math.min(.55, lift / (G.bh * 1.8));
      E.shadow.setAttribute('transform', `translate(${n1(x)} ${n1(y)}) scale(${sh.toFixed(3)})`);
      E.shadow.setAttribute('opacity', (sh * 1).toFixed(2));
      bun.x = x; bun.y = y; bun.lift = lift;
    }
    function spot(c) {
      if (c <= 0) return { x: G.Sx, y: G.Sy };
      if (c >= S.goal) return { x: G.Ex, y: G.Ey };
      const st = G.stones[c - 1];
      return { x: st.x, y: st.y - G.ry * .55 };
    }
    // In the patch, the bunny turns back to look at the pond.
    const endFace = () => G.wide ? -1 : (G.Ex > G.W / 2 ? -1 : 1);
    // Face the next place to hop, or keep facing the way it was.
    function faceFor(c) {
      const here = spot(c), next = spot(Math.min(S.goal, c + 1));
      const dx = c >= S.goal ? 0 : next.x - here.x;
      return Math.abs(dx) < 2 ? (G.wide ? 1 : bun.face || 1) : Math.sign(dx);
    }

    // ---- Motion helpers ----
    function tw(dur, fn, e) {
      const p = C.tween(dur, fn, e || C.ease.out);
      tweens.add(p);
      p.then(() => tweens.delete(p));
      return p;
    }
    function stopAll() {
      tweens.forEach(p => p.cancel()); tweens.clear();
      [E.stones, E.patch, E.bunny].forEach(x => x && x.getAnimations({ subtree: true }).forEach(a => { if (!(a instanceof CSSAnimation)) a.cancel(); }));
    }
    function hop(from, to, o = {}) {
      const g = tok();
      const d = Math.hypot(to.x - from.x, to.y - from.y);
      const H = (o.high || 1) * Math.max(d * .42, G.bh * .42);
      const dur = o.dur || clamp(300 + d * .5, 360, 620);
      const lift0 = o.lift0 || 0;
      return (async () => {
        if (!lift0) {
          await tw(80, e => bunnyTf(from.x, from.y, { sx: 1 + .1 * e, sy: 1 - .16 * e }));
          if (g !== tok()) return false;
        }
        hopSnd(o.back);
        await tw(dur, (e, k) => {
          const x = from.x + (to.x - from.x) * k, y = from.y + (to.y - from.y) * k, lift = lift0 * (1 - k) + H * 4 * k * (1 - k);
          const st = Math.sin(Math.PI * k), r = (o.back ? 8 : -15) * Math.cos(Math.PI * k);
          bunnyTf(x, y, { lift, sx: 1 - .1 * st, sy: 1 + .14 * st, r });
        }, C.ease.lin);
        if (g !== tok()) return false;
        if (o.onLand) o.onLand();
        await tw(150, (e, k) => { const q = Math.sin(Math.PI * k); bunnyTf(to.x, to.y, { sx: 1 + .14 * q, sy: 1 - .2 * q }); }, C.ease.lin);
        return g === tok();
      })();
    }
    function ripple(st) {
      if (S.rm || !st) return;
      const rx = G.rx, ry = G.ry;
      for (let i = 0; i < 2; i++) {
        const e = el('ellipse', { cx: n1(st.x), cy: n1(st.y + ry * .3), rx: n1(rx * 1.1), ry: n1(ry * 1.1), fill: 'none', stroke: 'var(--wave)', 'stroke-width': n1(Math.max(1.2, rx * .08)) });
        E.ripples.appendChild(e);
        e.style.transformBox = 'fill-box'; e.style.transformOrigin = 'center';
        const a = e.animate([{ transform: 'scale(1)', opacity: .95 }, { transform: 'scale(1.9)', opacity: 0 }], { duration: 820, delay: i * 170, easing: 'cubic-bezier(.2,.6,.4,1)', fill: 'backwards' });
        a.onfinish = a.oncancel = () => e.remove();
      }
      const r = C.rng(st.i * 31 + S.count);
      for (let i = 0; i < 6; i++) {
        const ang = Math.PI * (1.05 + r() * .9), dist = rx * (.6 + r() * .7);
        const d = el('circle', { cx: n1(st.x + Math.cos(ang) * rx * .7), cy: n1(st.y + Math.sin(ang) * ry * .5), r: n1(Math.max(1.2, rx * .07)), fill: 'var(--wave)' });
        E.fx.appendChild(d);
        const dx = Math.cos(ang) * dist, up = rx * (.5 + r() * .5);
        const a = d.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${n1(dx * .6)}px, ${n1(-up)}px)`, opacity: 1, offset: .45 }, { transform: `translate(${n1(dx)}px, ${n1(ry * .2)}px)`, opacity: 0 }], { duration: 520, easing: 'ease-out' });
        a.onfinish = a.oncancel = () => d.remove();
      }
      const sIn = st.el && st.el.querySelector('.s-in');
      if (sIn) sIn.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${n1(ry * .16)}px)`, offset: .35 }, { transform: 'translateY(0)' }], { duration: 380, easing: 'ease-out' });
    }
    function dust(x, y, n, col) {
      if (S.rm) return;
      const r = C.rng(Math.round(x + y));
      for (let i = 0; i < n; i++) {
        const ang = Math.PI * (1 + r()), rr = G.bh * (.05 + r() * .05);
        const d = el('circle', { cx: n1(x + (r() - .5) * G.bh * .4), cy: n1(y), r: n1(rr), fill: col || 'var(--soil-2)', opacity: '.8' });
        E.fx.appendChild(d);
        d.style.transformBox = 'fill-box'; d.style.transformOrigin = 'center';
        const dx = Math.cos(ang) * G.bh * (.3 + r() * .4), dy = Math.sin(ang) * G.bh * (.15 + r() * .25);
        const a = d.animate([{ transform: 'translate(0,0) scale(1)', opacity: .85 }, { transform: `translate(${n1(dx)}px, ${n1(dy)}px) scale(.4)`, opacity: 0 }], { duration: 600 + r() * 200, easing: 'ease-out' });
        a.onfinish = a.oncancel = () => d.remove();
      }
    }

    // ---- The turtles and the carrots ----
    function setTurtles(on) {
      revealed = on;
      E.stones.classList.toggle('rev', on);
      G.stones.forEach(st => {
        if (!st.el) return;
        st.el.querySelectorAll('.tp').forEach(p => p.setAttribute('transform', on ? `translate(${p.dataset.x} ${p.dataset.y})` : `translate(0 ${n1(G.ry * .1)})`));
        st.el.querySelector('.scutes').setAttribute('opacity', on ? .75 : 0);
        st.el.querySelector('.tint').setAttribute('opacity', on ? .5 : 0);
      });
    }
    function revealTurtles(dir = 1) {
      // dir 1: heads come out, from the last stone back to the first. dir -1: they tuck back in.
      const list = G.stones.slice().reverse(), stepMs = Math.min(90, 900 / Math.max(1, list.length)), one = 420;
      const total = one + stepMs * (list.length - 1);
      const hidY = G.ry * .1;
      if (dir > 0) { E.stones.classList.add('rev'); list.forEach((st, i) => C.snd.tone({ f: 660 * Math.pow(1.06, i % 12), type: 'triangle', dur: .09, vol: .04, at: i * stepMs / 1000 })); }
      else E.stones.classList.remove('rev');
      const parts = list.map(st => st.el ? [...st.el.querySelectorAll('.tp')] : []);
      const fx = list.map(st => st.el ? [st.el.querySelector('.scutes'), st.el.querySelector('.tint')] : []);
      return tw(total, (e, k) => {
        const ms = k * total;
        list.forEach((st, i) => {
          let q = clamp((ms - i * stepMs) / one, 0, 1);
          q = dir > 0 ? C.ease.back(q) : 1 - C.ease.out(q);
          parts[i].forEach(p => p.setAttribute('transform', `translate(${n1(+p.dataset.x * q)} ${n1(hidY + (+p.dataset.y - hidY) * q)})`));
          const f = clamp(q, 0, 1);
          if (fx[i][0]) { fx[i][0].setAttribute('opacity', (.75 * f).toFixed(2)); fx[i][1].setAttribute('opacity', (.5 * f).toFixed(2)); }
        });
      }, C.ease.lin).then(ok => { if (ok) revealed = dir > 0; return ok; });
    }
    function setCarrots(up) {
      carrotsUp = up;
      svg.querySelectorAll('.cr').forEach(c => c.setAttribute('transform', up ? `translate(0 ${n1(-G.cs * .44)})` : 'translate(0 0)'));
    }
    function popCarrots() {
      const list = [...svg.querySelectorAll('.cr')].map(c => ({ c, d: Math.hypot(G.carrots[+c.dataset.i].x - G.Ex, G.carrots[+c.dataset.i].y - G.Ey) })).sort((a, b) => a.d - b.d);
      const stepMs = Math.min(70, 700 / Math.max(1, list.length)), one = 380, total = one + stepMs * list.length, up = G.cs * .44;
      list.forEach((x, i) => { C.snd.tone({ f: 420 + i * 28, f2: 900 + i * 40, dur: .07, vol: .045, at: i * stepMs / 1000 }); C.snd.noise({ freq: 1600, q: 1.2, dur: .03, vol: .02, at: i * stepMs / 1000 }); });
      carrotsUp = true;
      return tw(total, (e, k) => {
        const ms = k * total;
        list.forEach((x, i) => {
          const q = clamp((ms - i * stepMs) / one, 0, 1), y = -up * C.ease.back(q), rot = Math.sin(q * Math.PI * 2) * 10 * (1 - q);
          x.c.setAttribute('transform', `translate(0 ${n1(y)}) rotate(${n1(rot)})`);
        });
      }, C.ease.lin);
    }
    function showHearts(on) {
      E.hearts.innerHTML = '';
      if (!on) return;
      const R = Math.max(4, G.bh * .07);
      [[-.55, -1.12, 0], [.2, -1.32, .9], [.75, -1.02, 1.7]].forEach(([dx, dy, dl]) => {
        const x = G.Ex + dx * G.bh * bun.face, y = Math.max(R * 1.5, G.Ey + dy * G.bh);
        E.hearts.insertAdjacentHTML('beforeend', `<path class="heart" style="animation-delay:${dl}s" d="M${n1(x)},${n1(y + R)} C${n1(x - R * 1.6)},${n1(y - R * .2)} ${n1(x - R * .6)},${n1(y - R * 1.4)} ${n1(x)},${n1(y - R * .4)} C${n1(x + R * .6)},${n1(y - R * 1.4)} ${n1(x + R * 1.6)},${n1(y - R * .2)} ${n1(x)},${n1(y + R)}Z" fill="var(--heart)"/>`);
      });
    }
    function setPayoff(on) {
      E.carrot.style.display = on ? '' : 'none';
      E.bunny.classList.toggle('munch', on);
      showHearts(on);
      E.patch.classList.remove('eager');
    }

    // ---- The words under the scene, and on the sign ----
    function syncRow(hideCheer) {
      const atGoal = S.count === S.goal, g = G;
      const side = atGoal ? Math.max(g.btn, C.againWidth()) + g.gap * 2.4 : g.btn + g.gap * 1.6;
      const room = Math.max(20, g.W - side * 2);
      countEl.hidden = false;
      countEl.style.width = room + 'px';
      countEl.textContent = rowText();
      countEl.classList.toggle('cheer', atGoal);
      const f = C.fit(countEl, g.rowH * .68, 9), small = atGoal && f < clamp(Math.min(g.W, g.H) * .045, 11, 16);
      C.banner(small);   // (too long for the row: the shell's banner has the reward)
      if (small || (atGoal && hideCheer)) countEl.hidden = true;
    }
    function syncSign() {
      const s_ = G.sign;
      if (!s_) { signEl.hidden = true; return; }
      const words = C.prize(), padX = (s_.x1 - s_.x0) * .07, padY = (s_.y1 - s_.y0) * .1;
      Object.assign(signEl.style, { left: (s_.x0 + padX) + 'px', top: (s_.y0 + padY) + 'px', width: (s_.x1 - s_.x0 - padX * 2) + 'px', height: (s_.y1 - s_.y0 - padY * 2) + 'px' });
      // The prize, or the last number when the prize is too long for the sign, or a picture of a carrot.
      signEl.hidden = false;
      const fits = (str, isWords) => { signEl.classList.toggle('words', isWords); signEl.textContent = str; return !!str && C.fit(signEl, (s_.y1 - s_.y0) * (isWords ? .5 : .66), 9) >= (isWords ? clamp(Math.min(G.W, G.H) * .02, 10, 18) : 9.5); };
      signEl.hidden = !fits(words, true) && !fits(signText(), false);
      if (E.signIcon) E.signIcon.style.display = signEl.hidden ? '' : 'none';
    }
    function popRow() { countEl.classList.remove('pop'); void countEl.offsetWidth; countEl.classList.add('pop'); }

    // ---- A still picture of where things are ----
    function drawStatic() {
      stopAll();
      epoch++; swimming = false;
      E.fx.innerHTML = ''; E.ripples.innerHTML = '';
      countEl.classList.remove('pop');
      const atGoal = S.count === S.goal;
      revealed = atGoal;
      drawStones();
      clearWater();
      setCarrots(atGoal);
      setPayoff(atGoal);
      E.patch.classList.toggle('eager', S.count === S.goal - 1 && S.count > 0);
      bun.face = atGoal ? endFace() : faceFor(S.count);
      E.bunny.style.opacity = '';
      const p = spot(S.count);
      bunnyTf(p.x, p.y);
      syncRow(); syncSign();
      // A redraw that cut the leap short still leaves Hop again for the teacher.
      if (atGoal) C.showAgain(0);
      peekLoop();
    }
    function layout(w, hh) {
      G = geometry(w, hh);
      win.style.setProperty('--btn-bottom', Math.max(2, (G.rowH - G.btn) / 2) + 'px');
      row.style.height = G.rowH + 'px';
      placeStones();
      build();
      drawStatic();
    }

    // ---- Sounds: soft hops, water plips, pops, and a chime ----
    function hopSnd(back) { C.snd.tone({ f: back ? 520 : 300, f2: back ? 340 : 620, dur: .13, vol: .06 }); }
    function plip(k = 1) { C.snd.tone({ f: 1500 * k, f2: 520 * k, dur: .09, vol: .06 }); C.snd.noise({ freq: 3200, q: 1.4, dur: .05, vol: .025, at: .01 }); }
    function thump() { C.snd.noise({ type: 'lowpass', freq: 320, dur: .14, vol: .07 }); C.snd.tone({ f: 170, f2: 90, dur: .16, vol: .08 }); }
    function binkySnd() { C.snd.tone({ f: 380, f2: 1250, glide: .3, dur: .34, vol: .06 }); C.snd.tone({ f: 900, f2: 1600, dur: .12, vol: .04, at: .32 }); }
    function cheer() { [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => C.snd.bell(f, { at: i * .12, vol: .05, dur: 1.5 })); }

    // ---- The steps ----
    function stepTo(o) {
      const g = tok();
      stopAll();
      setTurtles(false); setCarrots(false); setPayoff(false);
      if (swimming) {
        // A tap during Hop again: the turtles take their new spots now, and the bunny sets off from the bank.
        swimming = false;
        E.bunny.style.opacity = '';
        drawStones(); clearWater();
        const s0 = spot(0); bun.x = s0.x; bun.y = s0.y; bun.lift = 0;
      }
      E.patch.classList.toggle('eager', S.count === S.goal - 1 && S.count > 0);
      const from = { x: bun.x, y: bun.y }, lift0 = bun.lift || 0, to = spot(S.count);
      markDone(o.dir > 0 ? S.count - 1 : S.count);
      const dx = to.x - from.x;
      if (Math.abs(dx) > 2) bun.face = o.dir > 0 ? Math.sign(dx) : -Math.sign(dx);
      syncRow();
      if (S.rm) { markDone(S.count); bun.face = faceFor(S.count); bunnyTf(to.x, to.y); C.busy(60); if (S.count > 0) plip(o.dir > 0 ? 1 : .8); peekLoop(); return; }
      C.busy(820);
      const st = S.count > 0 ? G.stones[S.count - 1] : null;
      hop(from, to, { back: o.dir < 0, lift0, onLand: () => { if (g !== tok()) return; markDone(S.count); if (st) { ripple(st); plip(o.dir > 0 ? 1 + S.count * .01 : .8); } else dust(to.x, to.y, 4, 'var(--tuft)'); } })
        .then(ok => { if (ok) { bun.face = faceFor(S.count); bunnyTf(to.x, to.y); peekLoop(); } });
    }
    async function finale() {
      const g = tok();
      stopAll();
      C.busy(5200);
      markDone(S.goal - 1);
      E.patch.classList.remove('eager');
      if (S.rm) { drawStatic(); cheer(); C.showAgain(0); return; }
      const from = { x: bun.x, y: bun.y }, to = spot(S.goal);
      if (Math.abs(to.x - from.x) > 2) bun.face = Math.sign(to.x - from.x);
      countEl.hidden = true;
      C.snd.noise({ freq: 700, freq2: 2400, q: .6, dur: .5, vol: .03 });
      const ok = await hop(from, to, { high: 1.45, dur: 760, lift0: bun.lift });
      if (!ok || g !== tok()) return;
      thump(); dust(to.x, to.y, 9);
      popCarrots();
      await sleep(480); if (g !== tok()) return;
      // The binky: up, a twist in the air, and down.
      const x = to.x, y = to.y, Hb = Math.max(G.bh * .3, Math.min(G.bh * .85, y - G.bh * 1.08));
      binkySnd();
      const turn = endFace() !== bun.face;
      await tw(800, (e, k) => {
        const lift = Hb * 4 * k * (1 - k), fl = Math.cos((turn ? 1 : 2) * Math.PI * k);
        bunnyTf(x, y, { lift, flip: Math.abs(fl) < .1 ? (fl < 0 ? -.1 : .1) : fl, r: -Math.sin(2 * Math.PI * k) * 20, sy: 1 + .08 * Math.sin(Math.PI * k) });
      }, C.ease.lin);
      if (g !== tok()) return;
      bun.face = endFace();
      bunnyTf(x, y);
      dust(x, y, 5);
      showHearts(true);
      // The stepping stones were turtles all along.
      await revealTurtles(1);
      if (g !== tok()) return;
      setPayoff(true);
      syncRow(); popRow(); cheer();
      C.showAgain(250);
    }
    async function unFinale() {
      const g = tok();
      stopAll();
      setTurtles(false); setCarrots(false); setPayoff(false);
      markDone(S.count);
      syncRow();
      const to = spot(S.count);
      if (S.rm) { drawStatic(); return; }
      C.busy(800);
      bun.face = faceFor(S.count) ;
      const ok = await hop({ x: bun.x, y: bun.y }, to, { back: true, onLand: () => { if (g === tok()) ripple(G.stones[S.count - 1]); } });
      if (ok) drawStatic();
    }
    // Hop again: the turtles swim to new spots, tuck in their heads, and the bunny pops out of its burrow.
    async function againAnim() {
      const g = tok();
      stopAll();
      const old = G.stones.map(st => ({ x: st.x, y: st.y, el: st.el }));
      placeStones();
      if (S.rm) { drawStatic(); return; }
      C.busy(2300);
      swimming = true;
      G.stones.forEach((st, i) => { st.el = old[i] && old[i].el; });
      countEl.hidden = true;
      E.hearts.innerHTML = '';
      E.carrot.style.display = 'none'; E.bunny.classList.remove('munch');
      markDone(0);
      // The bunny ducks away while the carrots settle back in.
      tw(320, e => { E.bunny.style.opacity = String(1 - e); E.shadow.setAttribute('opacity', String(1 - e)); });
      const crs = [...svg.querySelectorAll('.cr')], cUp = G.cs * .44;
      tw(420, e => crs.forEach(c => c.setAttribute('transform', `translate(0 ${n1(-cUp * (1 - e))})`)));
      C.snd.noise({ freq: 500, q: .6, dur: .9, vol: .025 });
      // Each turtle sets off a moment after the one before, so they don't bunch up.
      const nS = G.stones.length, lag = Math.min(60, 500 / Math.max(1, nS)), swim = 900, total = swim + lag * (nS - 1);
      await tw(total, (e, k) => {
        G.stones.forEach((st, i) => {
          const o = old[i]; if (!o || !st.el) return;
          const q = C.ease.inOut(clamp((k * total - i * lag) / swim, 0, 1));
          const x = o.x + (st.x - o.x) * q, y = o.y + (st.y - o.y) * q + Math.sin(q * Math.PI) * G.ry * .35 * (i % 2 ? 1 : -1);
          st.el.setAttribute('transform', `translate(${n1(x)} ${n1(y)})`);
        });
      }, C.ease.lin);
      if (g !== tok()) return;
      G.stones.forEach(st => ripple(st));
      carrotsUp = false;
      // The bunny pops out of the burrow.
      const [hx, hy] = G.burrow, to = spot(0);
      bun.face = faceFor(0);
      E.bunny.style.opacity = '';
      revealTurtles(-1);
      C.snd.tone({ f: 500, f2: 900, dur: .12, vol: .05 });
      await tw(460, (e, k) => {
        const x = hx + (to.x - hx) * k, y = hy + (to.y - hy) * k, lift = G.bh * .5 * 4 * k * (1 - k);
        bunnyTf(x, y, { lift, sx: .4 + .6 * e, sy: .4 + .6 * e });
      }, C.ease.lin);
      if (g !== tok()) return;
      await sleep(120);
      if (g !== tok()) return;
      drawStatic();
    }

    // Now and then in the second half, a stone peeks. Sharp eyes may catch it.
    function peekLoop() {
      clearInterval(peekT);
      if (S.rm) return;
      peekT = setInterval(() => {
        if (S.rm || revealed || S.count >= S.goal || S.count < Math.ceil(S.goal / 2) || tweens.size) return;
        const ahead = G.stones.filter(st => st.i > S.count && st.el);
        if (!ahead.length) return;
        const st = ahead[Math.floor(Math.random() * ahead.length)], head = st.el.querySelector('.tp.th');
        if (!head) return;
        const dx = +head.dataset.x, dy = +head.dataset.y - G.ry * .1;
        head.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${n1(dx)}px, ${n1(dy)}px)`, offset: .3 }, { transform: `translate(${n1(dx)}px, ${n1(dy)}px)`, offset: .7 }, { transform: 'translate(0,0)' }], { duration: 1400, easing: 'ease-in-out', composite: 'add' });
      }, 4300);
    }

    return {
      round() { mode = C.opt('stones'); },
      // In a tall window the patch is at the top, so the shell's banner goes over the first stones.
      rewardBox: (w, h) => (G.wide ? null : { x: w * .05, y: h, w: w * .9, h: 0 }),
      layout,
      render(o) {
        countEl.classList.remove('pop');
        if (o.reason === 'again') { againAnim(); return; }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { finale(); return; }
        if (o.dir < 0 && o.from === S.goal) { unFinale(); return; }
        stepTo(o);
      },
      bump(dir) {
        if (dir > 0 && S.count === S.goal && !S.rm && !tweens.size) {
          const x = bun.x, y = bun.y, Hb = Math.max(G.bh * .3, Math.min(G.bh * .7, y - G.bh * 1.08));
          binkySnd(); C.busy(800);
          tw(760, (e, k) => { const fl = Math.cos(2 * Math.PI * k); bunnyTf(x, y, { lift: Hb * 4 * k * (1 - k), flip: Math.abs(fl) < .1 ? (fl < 0 ? -.1 : .1) : fl, r: -Math.sin(2 * Math.PI * k) * 20 }); }, C.ease.lin).then(ok => { if (ok) bunnyTf(x, y); });
        }
      },
      theme() { drawStatic(); },
      motion() { drawStatic(); },
      state() {
        const at = S.count === 0 ? 'bank' : S.count === S.goal ? 'patch' : 'stone';
        const nums = [...svg.querySelectorAll('.num')];
        return {
          mode, at, revealed, carrotsUp, wide: G.wide, k: G.k,
          bunny: [Math.round(bun.x), Math.round(bun.y)], target: (() => { const p = spot(S.count); return [Math.round(p.x), Math.round(p.y)]; })(),
          face: bun.face, bh: Math.round(G.bh), rx: +G.rx.toFixed(1), numPx: nums.length ? +G.fs.toFixed(1) : 0, nums: nums.length,
          labels: G.stones.map(st => label(st.i)), stones: G.stones.map(st => [Math.round(st.x), Math.round(st.y)]),
          sign: signEl.hidden ? null : signEl.textContent, carrots: G.carrots.length, row: countEl.hidden ? null : countEl.textContent
        };
      }
    };
  }
});
