/*
 * Snail.
 * A big lilac snail slides along the top of a garden wall toward a giant strawberry. Each tap, its head stretches
 * ahead, its shell slides after, and its tail catches up, with a few speed lines it has not earned. Each step leaves
 * a shiny drip on the wall's edge, and faint dots show the steps still to go, so the count reads from far away.
 * The closer it gets, the further its eyes stretch toward the strawberry. One step before the goal it drools.
 * At the goal: three big chomps and a gulp. Sugar rush: racing stripes zip onto its shell, it zooms off the wall,
 * comes back around, its trail turns into a rainbow, and the wall says the reward. Again: it hides in its shell and rolls back to the start,
 * rolling up its trail, while a new strawberry grows.
 * The judges worried a small snail on a long wall reads only by its trail. So the snail is big (about a third of
 * the window), the wall is only as long as the window, and every step is a drip you can count.
 */
Carrots.mode({
  key: 'snail',
  css: `
    /* ---- Snail ---- */
    :root {
      --sky-1: #b8e2fb; --sky-2: #effaff; --sun: #ffe07a; --cloud: #ffffff;
      --hedge: #bfe3a6; --hedge-2: #a6d58c; --flower: #ffffff; --flower-2: #ffc9dc;
      --mortar: #b3a690; --stone-1: #d9cfbd; --stone-2: #d2c7b3; --stone-3: #dfd7c8;
      --cap: #ebe3d4; --cap-hi: #f8f3ea; --cap-lo: #c4b8a2; --shade: rgba(70, 50, 25, .18);
      --count: #3a2d21; --count-sh: rgba(255, 255, 255, .55); --tick: rgba(80, 60, 40, .34);
      --trail: rgba(132, 100, 232, .62); --trail-hi: rgba(255, 255, 255, .9); --trail-glow: rgba(150, 120, 255, 0); --drip: rgba(132, 100, 232, .8);
      --s-body: #b9a7f4; --s-body-2: #ddd3fc; --s-out: #5a44ad; --pupil: #241a3c; --cheek: #ff8db0;
      --sh-1: #ffcc78; --sh-2: #f39433; --sh-3: #d86f1a; --sh-line: #a14f10; --sh-out: #7f3e0d; --sh-hi: #ffe8bd;
      --berry-1: #ff5a5f; --berry-2: #e2283a; --berry-3: #b8162a; --berry-out: #861220; --seed: #ffe58f;
      --leaf: #4caf50; --leaf-2: #3b9442; --leaf-out: #2b6e30; --petal: #ffffff; --wisp: #ff6f98;
      --sf-petal: #ffcd3c; --sf-mid: #7a4a1f; --sf-stem: #5aa44a;
    }
    :root[data-dark="1"] {
      --sky-1: #0f1530; --sky-2: #273163; --sun: #f6efd2; --cloud: #ffffff;
      --hedge: #1f3d37; --hedge-2: #17302b; --flower: #d8e2ff; --flower-2: #b9a8f5;
      --mortar: #232838; --stone-1: #444b63; --stone-2: #3e445b; --stone-3: #4b526c;
      --cap: #5d6583; --cap-hi: #77809f; --cap-lo: #3b4260; --shade: rgba(0, 0, 0, .32);
      --count: #f7efe0; --count-sh: rgba(0, 0, 0, .45); --tick: rgba(255, 255, 255, .32);
      --trail: rgba(205, 190, 255, .92); --trail-hi: #ffffff; --trail-glow: rgba(175, 155, 255, .35); --drip: rgba(205, 190, 255, .96);
      --s-out: #3b2a86; --sh-out: #5e2c06; --berry-out: #6a0d18; --leaf-out: #1d4f22;
      --sf-petal: #7d7140; --sf-mid: #33261a; --sf-stem: #2a4a33;
    }
    #win { background: linear-gradient(var(--sky-1), var(--sky-2)); }
    #scene { position: absolute; inset: 0; width: 100%; height: 100%; overflow: hidden; }
    #count {
      position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center; white-space: nowrap;
      overflow: hidden; color: var(--count); font-weight: 850; font-variant-numeric: tabular-nums; letter-spacing: -.01em;
      line-height: 1.12; pointer-events: none; text-shadow: 0 .04em 0 var(--count-sh);
    }
    #count.wrap { white-space: normal; text-align: center; line-height: 1.04; text-wrap: balance; }
    #count.pop { animation: pop .6s cubic-bezier(.2, .9, .3, 1.3) both; }
    @keyframes pop { from { transform: scale(.5); opacity: 0; } to { transform: none; opacity: 1; } }
    :root[data-dark="1"] .day, :root:not([data-dark="1"]) .night { display: none; }
    /* The eyes sway on their stalks and blink. The stalk groups turn around the stalk's base. */
    .sw1 { animation: sway 3.4s ease-in-out infinite alternate; }
    .sw2 { animation: sway 2.9s ease-in-out -1.3s infinite alternate; }
    @keyframes sway { from { transform: rotate(-4deg); } to { transform: rotate(4deg); } }
    .blink { animation: blink 5.3s infinite; }
    .blink.b2 { animation-delay: .04s; }
    @keyframes blink { 0%, 93%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.1); } }
    .twk { transform-box: fill-box; transform-origin: center; animation: twk 2.3s ease-in-out infinite; }
    @keyframes twk { 0%, 100% { transform: scale(.35); opacity: .3; } 50% { transform: scale(1); opacity: 1; } }
    .wisp { transform-box: fill-box; transform-origin: right center; animation: wisp 2.8s ease-in-out infinite; }
    @keyframes wisp { 0%, 100% { transform: translateX(0) scaleY(1); } 50% { transform: translateX(-7%) scaleY(.7); } }
    .ff { transform-box: fill-box; transform-origin: center; animation: ff 3.6s ease-in-out infinite alternate; }
    @keyframes ff { 0% { transform: translate(0, 0); opacity: .35; } 50% { opacity: 1; } 100% { transform: translate(14px, -10px); opacity: .5; } }
    .heart { transform-box: fill-box; transform-origin: center; animation: float 2.6s ease-out infinite; }
    @keyframes float { 0% { transform: translateY(0) scale(.6); opacity: 0; } 25% { opacity: 1; } 100% { transform: translateY(-70%) scale(1); opacity: 0; } }
    .drool { transform-box: fill-box; transform-origin: top center; animation: drool 1.7s ease-in infinite; }
    @keyframes drool { 0% { transform: scaleY(.4); } 70% { transform: scaleY(1.25); } 100% { transform: scaleY(.4); } }
    body.rm #scene * { animation: none !important; }
    body.rm .heart { opacity: .95; }
  `,
  html: `
    <svg id="scene" aria-hidden="true"></svg>
    <div id="count"></div>
  `,
  start(C) {
    'use strict';
    const { S, t, clamp, sleep } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('scene'), countEl = $('count');
    const n1 = v => Math.round(v * 10) / 10, n2 = v => Math.round(v * 100) / 100;
    const SEED = 7;
    let G = {}, E = {}, epoch = 0;
    // Where the snail is drawn, in steps: head, shell, and tail move one after another.
    let disp = { hk: 0, sk: 0, tk: 0 };
    let mover = null, fx = { dx: 0, sx: 1, sy: 1, lunge: 0, lift: 0, tilt: 0, rot: 0, rolling: false, moving: false };
    let eaten = false, face = 'rest', anims = [], tweens = [], dripOn = [], homing = false;

    // ---- Size and place: the snail stays big, so the step reads from the back of the room ----
    function cssNum(name, def) { return parseFloat(getComputedStyle(win).getPropertyValue(name)) || def; }
    function geometry(W, H) {
      const btn = cssNum('--btn', 40), gap = cssNum('--btn-gap', 8);
      const tall = H > W * 1.15, trackF = tall ? 3.4 : 4.5;
      let faceH = clamp(H * .27, btn + gap * 2, Math.max(btn + gap * 2, H * .4));
      let R = 20, mx, capH, topPad;
      for (let i = 0; i < 4; i++) {
        mx = Math.max(6, R * .2); capH = clamp(R * .4, 7, 56); topPad = Math.max(6, R * .12);
        const Rw = (W - 2 * mx) / (5.73 + trackF), Rh = (H - faceH - capH - topPad) / 3.12;
        R = Math.max(8, Math.min(Rw, Rh));
      }
      mx = Math.max(6, R * .2); capH = clamp(R * .4, 7, 56); topPad = Math.max(6, R * .12);
      // Spare height goes partly to the wall, so the count grows, and the rest to the sky.
      const spare = H - faceH - capH - topPad - 3.12 * R;
      if (spare > 0) faceH = Math.min(Math.max(faceH, H * .42), faceH + spare * .45);
      const Yc = H - faceH - capH, capB = Yc + capH;
      const x0 = mx + 3.35 * R, berryCX = W - mx - 1.15 * R, noseEnd = berryCX - 1.23 * R;
      const track = noseEnd - x0;
      return { W, H, R, mx, capH, topPad, faceH, Yc, capB, x0, berryCX, noseEnd, track, stepW: track / S.goal, btn, gap,
        th: clamp(R * .16, 2.5, 20), trailStart: mx + R * .3, hedgeH: clamp(Yc * .45, R * .7, Math.max(R * 1.9, Yc * .32)) };
    }
    const noseX = k => G.x0 + k * G.stepW;
    const dripX = i => noseX(i) - G.R * .3;

    // ---- Drawing helpers ----
    const star4 = (x, y, r) => `M${n1(x)},${n1(y - r)} Q${n1(x + r * .2)},${n1(y - r * .2)} ${n1(x + r)},${n1(y)} Q${n1(x + r * .2)},${n1(y + r * .2)} ${n1(x)},${n1(y + r)} Q${n1(x - r * .2)},${n1(y + r * .2)} ${n1(x - r)},${n1(y)} Q${n1(x - r * .2)},${n1(y - r * .2)} ${n1(x)},${n1(y - r)}Z`;
    const heartD = (x, y, r) => `M${n1(x)},${n1(y + r)} C${n1(x - r * 1.6)},${n1(y - r * .2)} ${n1(x - r * .6)},${n1(y - r * 1.4)} ${n1(x)},${n1(y - r * .4)} C${n1(x + r * .6)},${n1(y - r * 1.4)} ${n1(x + r * 1.6)},${n1(y - r * .2)} ${n1(x)},${n1(y + r)}Z`;
    function footD(tx, nx) {
      const R = G.R, y = G.Yc, P = (x, yy) => `${n1(x)},${n1(y + yy * R)}`;
      return `M${P(tx, -.04)} C${P(tx + .3 * R, -.12)} ${P(tx + .8 * R, -.44)} ${P(tx + 1.4 * R, -.52)} L${P(nx - .4 * R, -.56)} C${P(nx - .05 * R, -.56)} ${P(nx + .14 * R, -.3)} ${P(nx + .1 * R, 0)} L${P(tx + .25 * R, 0)} C${P(tx + .1 * R, 0)} ${P(tx, -.01)} ${P(tx, -.04)}Z`;
    }
    function skirtD(tx, nx) {
      const R = G.R, y = G.Yc, P = (x, yy) => `${n1(x)},${n1(y + yy * R)}`;
      return `M${P(tx + .45 * R, -.15)} L${P(nx - .05 * R, -.15)} Q${P(nx + .1 * R, -.08)} ${P(nx + .04 * R, -.02)} L${P(tx + .4 * R, -.02)} Q${P(tx + .3 * R, -.08)} ${P(tx + .45 * R, -.15)}Z`;
    }
    const HEAD = 'M-1.12,-.5 C-1.02,-1.0 -.92,-1.42 -.68,-1.64 C-.4,-1.9 .1,-1.86 .21,-1.44 C.3,-1.08 .25,-.66 .12,-.42 C.05,-.3 -.25,-.3 -.55,-.38 Z';
    const FEELERS = 'M.14,-.62 L.36,-.55 M.12,-.48 L.32,-.38';
    function spiralD() {
      const turns = 2.15, tmax = turns * Math.PI * 2, end = 48 * Math.PI / 180, phi = end - tmax, n = 110, rmax = .82;
      let d = '';
      for (let i = 0; i <= n; i++) {
        const k = i / n, a = tmax * k + phi, r = rmax * Math.pow(k, 1.05);
        d += (i ? 'L' : 'M') + n2(.04 + r * Math.cos(a)) + ',' + n2(.03 + r * Math.sin(a));
      }
      return d;
    }
    // The strawberry, drawn around its bottom tip (0, 0), about 2 wide and 2.3 tall.
    const BERRY = 'M0,0 C-.5,-.06 -1.0,-.8 -1.0,-1.45 C-1.0,-2.05 -.55,-2.3 0,-2.18 C.55,-2.3 1.0,-2.05 1.0,-1.45 C1.0,-.8 .5,-.06 0,0Z';
    function seeds() {
      const hw = y => y >= -1.45 ? Math.pow(-y / 1.45, .6) : 1 - Math.pow((-y - 1.45) / .8, 2) * .35;
      let out = '';
      for (let r = 0, y = -1.95; y < -.25; r++, y += .3) {
        for (let x = -.9 + (r % 2) * .16; x <= .9; x += .32) {
          if (Math.abs(x) > hw(y) - .16) continue;
          out += `<ellipse cx="${n2(x)}" cy="${n2(y)}" rx=".045" ry=".075" fill="var(--seed)" transform="rotate(${n1(x * 18)} ${n2(x)} ${n2(y)})"/>`;
        }
      }
      return out;
    }
    function calyx() {
      let o = '';
      [158, 124, 92, 58, 22].forEach((a, i) => {
        const l = i === 2 ? .5 : .62, w = .22;
        o += `<path d="M0,0 Q${n2(l * .5)},${-w} ${l},0 Q${n2(l * .5)},${w} 0,0Z" transform="translate(0 -2.16) rotate(${a})" fill="var(--leaf)" stroke="var(--leaf-out)" stroke-width=".06" stroke-linejoin="round"/>`;
      });
      o += '<path d="M0,-2.2 C.04,-2.45 .18,-2.6 .36,-2.56" fill="none" stroke="var(--leaf-out)" stroke-width=".12" stroke-linecap="round"/>';
      return o;
    }
    function leaf3(x, y, a, k) {
      const lf = (dx, dy, r) => `<g transform="translate(${dx} ${dy}) rotate(${r})"><ellipse cx="0" cy="-.26" rx=".2" ry=".3" fill="var(--leaf-2)" stroke="var(--leaf-out)" stroke-width=".05"/><path d="M0,-.02 L0,-.48" stroke="var(--leaf-out)" stroke-width=".035" opacity=".6"/></g>`;
      return `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})"><path d="M0,0 L0,-.4" stroke="var(--leaf-out)" stroke-width=".07"/>` +
        lf(0, -.38, -38) + lf(0, -.38, 38) + lf(0, -.4, 0) + '</g>';
    }

    // ---- Build the scene for this window ----
    function build() {
      epoch++;
      const g = G, R = g.R, W = g.W, H = g.H, Yc = g.Yc, capB = g.capB, capH = g.capH, th = g.th;
      const rnd = C.rng(SEED);
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      let o = '';
      // Defs: the shell, the strawberry, the rainbow, and the bites.
      o += `<defs>
        <radialGradient id="shG" cx="36%" cy="30%" r="80%"><stop offset="0" style="stop-color:var(--sh-1)"/><stop offset=".55" style="stop-color:var(--sh-2)"/><stop offset="1" style="stop-color:var(--sh-3)"/></radialGradient>
        <radialGradient id="beG" cx="38%" cy="32%" r="80%"><stop offset="0" style="stop-color:var(--berry-1)"/><stop offset=".6" style="stop-color:var(--berry-2)"/><stop offset="1" style="stop-color:var(--berry-3)"/></radialGradient>
        <linearGradient id="rbG" gradientUnits="userSpaceOnUse" x1="${n1(g.trailStart)}" y1="0" x2="${n1(g.noseEnd + R * .3)}" y2="0">
          <stop offset="0" stop-color="#ff5d73"/><stop offset=".2" stop-color="#ffa64d"/><stop offset=".4" stop-color="#ffdd3c"/><stop offset=".6" stop-color="#5fd17a"/><stop offset=".8" stop-color="#43b8ff"/><stop offset="1" stop-color="#a07bff"/></linearGradient>
        <clipPath id="rbClip"><rect id="rbR" x="${n1(g.trailStart - th * 2)}" y="0" width="0" height="${H}"/></clipPath>
        <clipPath id="shClip"><circle r=".95"/></clipPath>
        <clipPath id="beClip"><path d="${BERRY}"/></clipPath>
        <mask id="bm" maskUnits="userSpaceOnUse" x="-3" y="-4" width="6" height="6"><rect x="-3" y="-4" width="6" height="6" fill="#fff"/><g id="bites" fill="#000"></g></mask>
        <mask id="moonM" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/><circle id="moonCut" fill="#000"/></mask>
      </defs>`;
      // Sky: a sun and clouds by day, a moon, stars, and fireflies by night.
      const sr = clamp(R * .42, 9, 64), sunX = W * .7, skyTop = Math.max(sr + 4, Yc - g.hedgeH - sr * 1.2), sunY = Math.min(clamp(Yc * .26, sr + 4, H), skyTop);
      o += `<g class="day"><circle cx="${n1(sunX)}" cy="${n1(sunY)}" r="${n1(sr * 1.7)}" fill="var(--sun)" opacity=".28"/><circle cx="${n1(sunX)}" cy="${n1(sunY)}" r="${n1(sr)}" fill="var(--sun)"/>`;
      const cloud = (x, y, k) => `<g transform="translate(${n1(x)} ${n1(y)}) scale(${n2(k)})" fill="var(--cloud)" opacity=".92"><circle cx="-1" cy="0" r=".8"/><circle cx="0" cy="-.45" r="1.05"/><circle cx="1.05" cy="0" r=".75"/><rect x="-1.8" y="0" width="3.6" height=".78" rx=".39"/></g>`;
      const ck = clamp(R * .32, 7, 48);
      o += cloud(W * .2, Math.max(ck * 1.6, Yc * .2), ck) + cloud(W * .47, Math.max(ck * 1.4, Yc * .1), ck * .8) + '</g>';
      o += `<g class="night"><circle cx="${n1(sunX)}" cy="${n1(sunY)}" r="${n1(sr * 1.8)}" fill="var(--sun)" opacity=".1"/><circle cx="${n1(sunX)}" cy="${n1(sunY)}" r="${n1(sr)}" fill="var(--sun)" mask="url(#moonM)"/>`;
      for (let i = 0; i < 18; i++) { const x = rnd() * W, y = rnd() * Math.max(10, Yc - g.hedgeH * .8); o += `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(clamp(R * .028, .8, 3) * (.6 + rnd() * .7))}" fill="#fff" opacity="${n2(.4 + rnd() * .5)}"/>`; }
      for (let i = 0; i < 6; i++) { const x = W * (.08 + rnd() * .84), y = Yc - g.hedgeH * (.6 + rnd() * .9), r = clamp(R * .05, 1.4, 6); o += `<g class="ff" style="animation-delay:${n1(-rnd() * 3.6)}s"><circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r * 2.6)}" fill="#f4ff9c" opacity=".22"/><circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="#f4ff9c"/></g>`; }
      o += '</g>';
      // The hedge behind the wall, with sunflowers when a tall window leaves sky to fill.
      const hh = g.hedgeH, hTop = Yc - hh, spareSky = hTop - g.topPad;
      if (spareSky > R * 3) {
        const rf = clamp(R * .5, 10, 56);
        [[.13, .62], [.45, .82], [.86, .5]].slice(0, W > R * 9 ? 3 : 2).forEach(([fxp, hk]) => {
          const x = W * fxp, y = Math.max(g.topPad + rf * 1.6, hTop - spareSky * hk * .8), sw = Math.max(2, rf * .16);
          let f = `<path d="M${n1(x)},${n1(Yc)} C${n1(x - rf * .3)},${n1((Yc + y) / 2)} ${n1(x + rf * .3)},${n1((Yc + y) / 2)} ${n1(x)},${n1(y)}" fill="none" stroke="var(--sf-stem)" stroke-width="${n1(sw)}"/>`;
          [[-1, .62], [1, .45]].forEach(([sd, kk]) => { const ly = y + (Yc - y) * kk; f += `<path d="M${n1(x)},${n1(ly)} q${n1(sd * rf * .5)},${n1(-rf * .55)} ${n1(sd * rf * 1.1)},${n1(-rf * .2)} q${n1(-sd * rf * .5)},${n1(rf * .45)} ${n1(-sd * rf * 1.1)},${n1(rf * .2)}Z" fill="var(--sf-stem)"/>`; });
          for (let a = 0; a < 12; a++) { const r = a * 30; f += `<ellipse cx="${n1(x)}" cy="${n1(y - rf * .7)}" rx="${n1(rf * .2)}" ry="${n1(rf * .42)}" fill="var(--sf-petal)" transform="rotate(${r} ${n1(x)} ${n1(y)})"/>`; }
          f += `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(rf * .5)}" fill="var(--sf-mid)"/>`;
          o += `<g>${f}</g>`;
        });
      }
      const bumps = (y0, rb, col, off) => { let s = `<rect x="0" y="${n1(y0 + rb * .5)}" width="${W}" height="${n1(Yc - y0)}" fill="${col}"/>`; for (let x = -rb * off; x < W + rb; x += rb * (1.15 + rnd() * .5)) s += `<circle cx="${n1(x)}" cy="${n1(y0 + rb * (.55 + rnd() * .4))}" r="${n1(rb * (.85 + rnd() * .3))}" fill="${col}"/>`; return s; };
      o += bumps(hTop - hh * .12, hh * .34, 'var(--hedge-2)', .4) + bumps(hTop + hh * .12, hh * .3, 'var(--hedge)', .9);
      for (let i = 0; i < Math.round(W / Math.max(18, R * .9)); i++) { const x = rnd() * W, y = hTop + hh * (.3 + rnd() * .62), r = clamp(R * .045, 1.3, 6); o += `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${i % 3 ? 'var(--flower)' : 'var(--flower-2)'}" opacity=".9"/>`; }
      // The wall: stones under a row of cap stones.
      o += `<rect x="0" y="${n1(capB)}" width="${W}" height="${n1(H - capB)}" fill="var(--mortar)"/>`;
      const rows = Math.max(1, Math.round((H - capB) / clamp(R * .8, 14, 100))), rowH = (H - capB) / rows, gs = Math.max(1.5, rowH * .07);
      for (let r = 0; r < rows; r++) {
        for (let x = -rnd() * rowH; x < W; ) {
          const w = rowH * (1.3 + rnd() * 1.1), c = 1 + Math.floor(rnd() * 3);
          o += `<rect x="${n1(x + gs / 2)}" y="${n1(capB + r * rowH + gs / 2)}" width="${n1(w - gs)}" height="${n1(rowH - gs)}" rx="${n1(rowH * .22)}" fill="var(--stone-${c})"/>`;
          x += w;
        }
      }
      o += `<rect x="0" y="${n1(capB)}" width="${W}" height="${n1(Math.max(2, capH * .25))}" fill="var(--shade)"/>`;
      o += `<rect x="-4" y="${n1(Yc)}" width="${W + 8}" height="${n1(capH)}" rx="${n1(capH * .18)}" fill="var(--cap)"/>`;
      o += `<rect x="-4" y="${n1(Yc)}" width="${W + 8}" height="${n1(Math.max(1.5, capH * .16))}" fill="var(--cap-hi)"/>`;
      o += `<rect x="-4" y="${n1(capB - Math.max(1.5, capH * .12))}" width="${W + 8}" height="${n1(Math.max(1.5, capH * .12))}" fill="var(--cap-lo)" opacity=".7"/>`;
      for (let x = R * (.6 + rnd()); x < W; x += clamp(R * 2.3, 40, 340) * (.8 + rnd() * .4)) o += `<rect x="${n1(x)}" y="${n1(Yc + capH * .16)}" width="${n1(Math.max(1, capH * .07))}" height="${n1(capH * .72)}" fill="var(--cap-lo)"/>`;
      // A dot on the wall for every step: faint for the steps to go, a shiny drop for the steps taken.
      // Every fifth one is bigger, so the class can count by fives.
      const show = g.stepW >= 6, gy = Yc + capH * .56;
      const r1 = clamp(g.stepW * .24, 2.2, Math.min(R * .11, capH * .34));
      let ticks = '', drips = '', rdrips = '';
      if (show) for (let i = 1; i <= S.goal; i++) {
        const x = dripX(i), r = r1 * (i % 5 === 0 ? 1.32 : 1);
        ticks += `<circle class="tick" data-i="${i}" cx="${n1(x)}" cy="${n1(gy)}" r="${n1(Math.max(1.3, r * .5))}" fill="var(--tick)"/>`;
        drips += `<g class="drip" data-i="${i}" style="display:none"><circle cx="${n1(x)}" cy="${n1(gy)}" r="${n1(r)}" fill="var(--drip)" stroke="var(--s-out)" stroke-width="${n1(Math.max(.6, r * .14))}"/><circle cx="${n1(x - r * .32)}" cy="${n1(gy - r * .34)}" r="${n1(Math.max(.7, r * .28))}" fill="#fff" opacity=".9"/></g>`;
        rdrips += `<g class="rdrip" data-i="${i}" style="display:none"><circle cx="${n1(x)}" cy="${n1(gy)}" r="${n1(r * 1.08)}" fill="url(#rbG)" stroke="#fff" stroke-width="${n1(Math.max(.6, r * .14))}"/><circle cx="${n1(x - r * .32)}" cy="${n1(gy - r * .34)}" r="${n1(Math.max(.7, r * .28))}" fill="#fff" opacity=".9"/></g>`;
      }
      o += `<g id="ticks">${ticks}</g>`;
      // The trail: a shiny band on the wall's edge, and the rainbow it becomes at the goal.
      o += `<g id="trail"><rect id="trGlow" x="${n1(g.trailStart)}" y="${n1(Yc - th * 1.1)}" height="${n1(th * 2.2)}" rx="${n1(th * 1.1)}" width="0" fill="var(--trail-glow)"/>
        <rect id="trBand" x="${n1(g.trailStart)}" y="${n1(Yc - th * .45)}" height="${n1(th)}" rx="${n1(th * .5)}" width="0" fill="var(--trail)"/>
        <g id="drips">${drips}</g>
        <rect id="trHi" x="${n1(g.trailStart + th)}" y="${n1(Yc - th * .28)}" height="${n1(Math.max(1, th * .22))}" rx="${n1(th * .11)}" width="0" fill="var(--trail-hi)" opacity=".8"/></g>`;
      o += `<g id="rainbow" clip-path="url(#rbClip)"><rect x="${n1(g.trailStart)}" y="${n1(Yc - th * .7)}" height="${n1(th * 1.5)}" rx="${n1(th * .75)}" width="${n1(Math.max(0, g.noseEnd + R * .1 - g.trailStart))}" fill="url(#rbG)"/>${rdrips}
        <rect x="${n1(g.trailStart + th)}" y="${n1(Yc - th * .3)}" height="${n1(Math.max(1, th * .22))}" width="${n1(Math.max(0, g.noseEnd - g.trailStart - th))}" fill="#fff" opacity=".7"/></g>`;
      let sp = '';
      for (let x = g.trailStart + R * .5; x < g.noseEnd; x += R * (.7 + rnd() * .5)) sp += `<path class="twk sp" data-x="${n1(x)}" style="animation-delay:${n2(-rnd() * 2.3)}s" d="${star4(x, Yc - th * (.2 + rnd() * .6), clamp(th * .85, 2.5, 15))}" fill="#fff"/>`;
      o += `<g id="sparkles">${sp}</g>`;
      // The strawberry plant at the end of the wall, and the strawberry.
      const bt = `translate(${n1(g.berryCX)} ${n1(Yc)}) scale(${n2(R)})`;
      o += `<g id="plantB" transform="${bt}">${leaf3(-.75, -.05, -42, 1)}${leaf3(.7, -.05, 38, .95)}</g>`;
      o += `<g id="berry" transform="${bt}"><ellipse cx="0" cy="-.02" rx=".75" ry=".08" fill="#000" opacity=".12"/>
        <g id="berryIn"><g mask="url(#bm)"><path d="${BERRY}" fill="url(#beG)" stroke="var(--berry-out)" stroke-width=".08" stroke-linejoin="round"/>
          <g clip-path="url(#beClip)">${seeds()}</g><ellipse cx="-.46" cy="-1.62" rx=".17" ry=".34" fill="#fff" opacity=".45" transform="rotate(22 -.46 -1.62)"/></g></g>
        <g id="calyx">${calyx()}</g></g>`;
      o += `<g id="plantF" transform="${bt}"><g transform="translate(.86 -.3)">${[0, 72, 144, 216, 288].map(a => `<circle cx="${n2(Math.cos(a * Math.PI / 180) * .14)}" cy="${n2(Math.sin(a * Math.PI / 180) * .14)}" r=".12" fill="var(--petal)" stroke="#d9d2c4" stroke-width=".02"/>`).join('')}<circle r=".08" fill="#ffcf3a"/></g></g>`;
      // Scent from the strawberry, stronger as the snail gets closer.
      const wy = [1.75, 2.15], wl = R * 1.25, ww = clamp(R * .055, 1.2, 8);
      o += `<g id="wisps">${wy.map((k, i) => { const x1 = g.berryCX - R * 1.0, y = Yc - k * R, a = R * .12; return `<path class="wisp" style="animation-delay:${-i * 1.1}s" d="M${n1(x1)},${n1(y)} c${n1(-wl * .17)},${n1(-a)} ${n1(-wl * .33)},${n1(-a)} ${n1(-wl * .5)},0 s${n1(-wl * .33)},${n1(a)} ${n1(-wl * .5)},0" fill="none" stroke="var(--wisp)" stroke-width="${n1(ww)}" stroke-linecap="round"/>`; }).join('')}</g>`;
      // The snail: outlines first, then fills, so the body reads as one piece. Then the shell, then the face.
      const so = .07, stalkW = .17;
      const stalk = (L, i) => `<g id="sb${L}${i}"><g class="sw${i}"><path id="sp${L}${i}" fill="none" stroke="var(${L === 'O' ? '--s-out' : '--s-body'})" stroke-width="${L === 'O' ? stalkW + so * 2 : stalkW}" stroke-linecap="round"/></g></g>`;
      const eye = i => `<g id="sbE${i}"><g class="sw${i}"><g id="et${i}"><g class="blink b${i}"><circle id="eb${i}" r=".25" fill="#fff" stroke="var(--s-out)" stroke-width="${so}"/>
        <g id="pu${i}"><circle r=".12" fill="var(--pupil)"/><circle cx=".04" cy="-.05" r=".04" fill="#fff"/></g>
        <path id="hap${i}" d="M-.13,.05 Q0,-.12 .13,.05" fill="none" stroke="var(--pupil)" stroke-width=".065" stroke-linecap="round"/></g></g></g></g>`;
      const shell = `<circle r="1" fill="url(#shG)"/><path d="${spiralD()}" fill="none" stroke="var(--sh-line)" stroke-width=".13" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M${n2(Math.cos(3.5) * .78)},${n2(Math.sin(3.5) * .78)} A.78,.78 0 0 1 ${n2(Math.cos(4.45) * .78)},${n2(Math.sin(4.45) * .78)}" fill="none" stroke="var(--sh-hi)" stroke-width=".11" stroke-linecap="round" opacity=".9"/>
        <g id="stripes" clip-path="url(#shClip)" opacity="0"><g transform="rotate(-32)"><rect x="-1.3" y="-.52" width="2.6" height=".2" fill="#fff"/><rect x="-1.3" y="-.2" width="2.6" height=".2" fill="#fff"/><rect x="-1.3" y=".12" width="2.6" height=".07" fill="#fff" opacity=".9"/></g></g>
        <circle r="1" fill="none" stroke="var(--sh-out)" stroke-width=".08"/>`;
      o += `<g id="snail"><g id="snailIn"><g id="speed"></g>
        <g id="bodyB"><path id="footO" fill="var(--s-out)" stroke="var(--s-out)" stroke-width="${n2(R * so * 2)}" stroke-linejoin="round"/>
          <g id="headO">${stalk('O', 1)}${stalk('O', 2)}<path d="${HEAD}" fill="var(--s-out)" stroke="var(--s-out)" stroke-width="${so * 2}" stroke-linejoin="round"/><path d="${FEELERS}" stroke="var(--s-out)" stroke-width="${.12 + so * 2}" stroke-linecap="round"/></g>
          <path id="footF" fill="var(--s-body)"/><path id="skirt" fill="var(--s-body-2)"/>
          <g id="headF">${stalk('F', 1)}${stalk('F', 2)}<path d="${FEELERS}" stroke="var(--s-body)" stroke-width=".12" stroke-linecap="round"/><path d="${HEAD}" fill="var(--s-body)"/>
            <path d="M-.8,-1.15 C-.7,-1.5 -.45,-1.7 -.2,-1.72" fill="none" stroke="var(--s-body-2)" stroke-width=".09" stroke-linecap="round" opacity=".8"/></g></g>
        <g id="shellG">${shell}</g>
        <g id="faceG">${eye(1)}${eye(2)}<ellipse id="cheek" cx="-.2" cy="-.98" rx=".15" ry=".1" fill="var(--cheek)" opacity=".7"/>
          <path id="mouth" fill="none" stroke="var(--s-out)" stroke-width=".065" stroke-linecap="round"/><ellipse id="mouthO" fill="#4a1d3d"/>
          <path id="drool" class="drool" d="M.13,-.76 q.035,.12 0,.19 q-.035,-.07 0,-.19Z" fill="#bfe8ff" stroke="#7fb8d8" stroke-width=".02"/></g>
      </g></g>`;
      o += '<g id="fx"></g><g id="hearts"></g>';
      svg.innerHTML = o;
      E = {};
      svg.querySelectorAll('[id]').forEach(el => { E[el.id] = el; });
      E.dripEls = [...svg.querySelectorAll('.drip')]; E.rdripEls = [...svg.querySelectorAll('.rdrip')]; E.tickEls = [...svg.querySelectorAll('.tick')]; E.spEls = [...svg.querySelectorAll('.sp')];
      E.moonCut.setAttribute('cx', n1(sunX + sr * .45)); E.moonCut.setAttribute('cy', n1(sunY - sr * .25)); E.moonCut.setAttribute('r', n1(sr * .85));
      E.stripes.style.transformBox = 'fill-box'; E.stripes.style.transformOrigin = '0% 50%';
      dripOn = [];
    }

    // ---- Put the snail where disp says ----
    function placeSnail() {
      const g = G, R = g.R;
      const nx = noseX(disp.hk) + fx.lunge, tx = noseX(disp.tk) - 3.35 * R, sx = noseX(disp.sk) - 1.75 * R;
      const fd = footD(tx, nx);
      E.footO.setAttribute('d', fd); E.footF.setAttribute('d', fd); E.skirt.setAttribute('d', skirtD(tx, nx));
      const ht = `translate(${n1(nx)} ${n1(g.Yc)}) scale(${n2(R)})`;
      E.headO.setAttribute('transform', ht); E.headF.setAttribute('transform', ht); E.faceG.setAttribute('transform', ht);
      E.shellG.setAttribute('transform', `translate(${n1(sx)} ${n1(g.Yc - (1.25 + fx.lift) * R)}) rotate(${n1(fx.tilt + fx.rot)}) scale(${n2(R)})`);
      const cx = sx;
      E.snail.setAttribute('transform', fx.dx || fx.sx !== 1 || fx.sy !== 1 ? `translate(${n1(fx.dx)} 0) translate(${n1(cx)} ${n1(g.Yc)}) scale(${n2(fx.sx)} ${n2(fx.sy)}) translate(${n1(-cx)} ${n1(-g.Yc)})` : '');
      // The trail reaches the head, or the shell while it rolls home.
      const end = fx.rolling ? sx : noseX(disp.hk);
      const w = Math.max(0, end - g.trailStart);
      E.trGlow.setAttribute('width', n1(w)); E.trBand.setAttribute('width', n1(w)); E.trHi.setAttribute('width', n1(Math.max(0, w - g.th * 2)));
      const kTrail = fx.rolling ? (end + R * .3 - g.x0) / g.stepW : disp.hk;
      E.dripEls.forEach((el, j) => {
        const i = j + 1, on = kTrail >= i - .15;
        if (on !== !!dripOn[i]) {
          el.style.display = on ? '' : 'none';
          E.tickEls[j].style.display = on ? 'none' : '';
          E.rdripEls[j].style.display = on ? '' : 'none';
          if (on && fx.moving && !S.rm) {
            el.style.transformBox = 'fill-box'; el.style.transformOrigin = '50% 50%';
            an(el, [{ transform: 'scale(0)' }, { transform: 'scale(1.5)', offset: .6 }, { transform: 'none' }], { duration: 460, easing: 'ease-out' });
          }
          dripOn[i] = on;
        }
      });
      E.spEls.forEach(el => { el.style.display = +el.dataset.x < end - R * .45 ? '' : 'none'; });
    }

    // ---- The face: the eyes reach further toward the strawberry as the snail gets closer ----
    function faceMode() {
      if (S.count === S.goal) return 'happy';
      if (S.count === S.goal - 1 && S.count > 0) return 'strain';
      return 'rest';
    }
    function setFace(mode) {
      face = mode;
      const p = S.goal ? Math.min(1, S.count / S.goal) : 0;
      let th = 10 + 30 * p, L = 1.0 + .35 * p;
      if (mode === 'strain') { th = 48; L = 1.6; }
      else if (mode === 'happy') { th = 6; L = 1.12; }
      else if (mode === 'chomp' || mode === 'gulp') { th = 32; L = 1.22; }
      else if (mode === 'rush') { th = -4; L = 1.55; }
      [[-.52, -1.56, th - 7, L * .9, .22], [-.2, -1.7, th, L, .25]].forEach(([bx, by, a, l, r], j) => {
        const i = j + 1, rad = a * Math.PI / 180, tx = l * Math.sin(rad), ty = -l * Math.cos(rad);
        const d = `M0,0 Q0,${n2(-l * .55)} ${n2(tx)},${n2(ty)}`;
        ['O', 'F', 'E'].forEach(k => E['sb' + k + i].setAttribute('transform', `translate(${bx} ${by})`));
        E['spO' + i].setAttribute('d', d); E['spF' + i].setAttribute('d', d);
        E['et' + i].setAttribute('transform', `translate(${n2(tx)} ${n2(ty)})`);
        E['eb' + i].setAttribute('r', mode === 'rush' ? r * 1.15 : r);
        const look = mode === 'strain' ? [.08, .08] : mode === 'rush' ? [0, 0] : mode === 'chomp' || mode === 'gulp' ? [.05, .07] : [.06 + .03 * p, .02];
        E['pu' + i].setAttribute('transform', `translate(${look[0]} ${look[1]}) scale(${mode === 'rush' ? .62 : mode === 'strain' ? 1.12 : 1})`);
        E['pu' + i].style.display = mode === 'happy' ? 'none' : '';
        E['hap' + i].style.display = mode === 'happy' ? '' : 'none';
      });
      const M = {
        rest: ['M-.02,-.86 Q.07,-.78 .17,-.88', null],
        happy: ['M-.06,-.9 Q.07,-.72 .2,-.92', null],
        strain: [null, [.09, -.84, .07, .09]],
        chomp: [null, [.1, -.84, .1, .13]],
        gulp: ['M0,-.85 L.16,-.86', null],
        rush: ['M-.06,-.92 Q.08,-.7 .21,-.94', null]
      }[mode] || ['M-.02,-.86 Q.07,-.78 .17,-.88', null];
      E.mouth.setAttribute('d', M[0] || 'M0,0');
      E.mouth.style.display = M[0] ? '' : 'none';
      if (M[1]) { E.mouthO.setAttribute('cx', M[1][0]); E.mouthO.setAttribute('cy', M[1][1]); E.mouthO.setAttribute('rx', M[1][2]); E.mouthO.setAttribute('ry', M[1][3]); }
      E.mouthO.style.display = M[1] ? '' : 'none';
      E.drool.style.display = mode === 'strain' ? '' : 'none';
      const big = mode === 'gulp' || mode === 'rush' || mode === 'happy';
      E.cheek.setAttribute('rx', big ? .22 : .15); E.cheek.setAttribute('ry', big ? .15 : .1);
      E.cheek.setAttribute('cx', mode === 'gulp' ? -.14 : -.2);
    }

    // ---- The words on the wall ----
    // Centered between the window's buttons. At the goal, if the words don't fit there, they sit between Back and
    // Again, or above both buttons in a tiny window.
    function setCount(pop, yum) {
      const g = G, atGoal = eaten, aw = atGoal ? C.againWidth() : 0;
      countEl.textContent = yum ? t('snail.yum') : atGoal ? C.reward() : t('of', { n: S.count, goal: S.goal });
      const top = g.capB + Math.max(2, g.capH * .3), hAll = Math.max(12, g.H - top - 2), mid = Math.max(g.gap, (g.faceH - g.btn) / 2);
      const side = Math.max(g.btn, aw) + g.gap * 3;
      const boxes = [{ l: side, r: g.W - side, h: hAll, bb: mid }];
      if (atGoal) {
        boxes.push({ l: g.btn + g.gap * 3, r: g.W - aw - g.gap * 3, h: hAll, bb: mid });
        const hs = g.faceH - g.btn - g.gap * 2 - 3;
        if (hs >= 14) boxes.push({ l: g.gap * 2, r: g.W - g.gap * 2, h: hs, bb: g.gap, top: g.capB + 1, k: .84 });
      }
      const put = b => {
        Object.assign(countEl.style, { left: b.l + 'px', width: Math.max(20, b.r - b.l) + 'px', top: (b.top || top) + 'px', height: b.h + 'px' });
        const max = Math.min(b.h * (b.k || .62), 132), size = () => { const f = C.fit(countEl, max, 9); return countEl.scrollWidth <= countEl.clientWidth + 1 && countEl.scrollHeight <= countEl.clientHeight + 1 ? f : 0; };
        countEl.classList.remove('wrap');
        let fs = size();
        // The reward can take two lines, when that makes it clearly bigger.
        if (atGoal) { countEl.classList.add('wrap'); const two = size(); if (two > fs * 1.15) fs = two; else { countEl.classList.remove('wrap'); size(); } }
        return { fs, max };
      };
      // The first place where the words are big enough wins, so the buttons only move when they must.
      let best = null, pick = null;
      for (const b of boxes) {
        const r = put(b);
        if (r.fs >= Math.min(36, r.max * .75)) { pick = b; break; }
        if (!best || r.fs > best.fs) best = { b, fs: r.fs };
      }
      best = { b: pick || best.b };
      const small = put(best.b).fs < 11 && atGoal && !yum;
      C.banner(small);
      if (small) countEl.textContent = '';   // (too long for the wall: the shell's banner has it)
      win.style.setProperty('--btn-bottom', best.b.bb + 'px');
      countEl.classList.remove('pop');
      if (pop && !S.rm) { void countEl.offsetWidth; countEl.classList.add('pop'); }
    }
    function wisps() {
      const p = S.goal ? S.count / S.goal : 0;
      E.wisps.style.display = eaten ? 'none' : '';
      E.wisps.setAttribute('opacity', n2(.18 + .62 * p));
    }
    function hearts(on) {
      if (!on) { E.hearts.innerHTML = ''; return; }
      const R = G.R, x = G.noseEnd + R * .55, y = G.Yc - R * 1.9, r = clamp(R * .13, 3.5, 20);
      E.hearts.innerHTML = [[-.5, .3], [.35, -.2], [1.0, .45]].map(([dx, dy], i) =>
        `<path class="heart" style="animation-delay:${n1(i * .8)}s" d="${heartD(x + dx * R * .5, y + dy * R * .5, r * (i === 1 ? 1.2 : 1))}" fill="#ff6f98"/>`).join('');
    }

    // ---- Static drawing ----
    function stopAll() {
      if (mover) { mover.cancel(); mover = null; }
      tweens.forEach(tw => tw.cancel()); tweens = [];
      anims.forEach(a => { try { a.cancel(); } catch (e) { /* gone */ } }); anims = [];
      if (E.fx) E.fx.innerHTML = '';
      if (E.speed) E.speed.innerHTML = '';
      fx = { dx: 0, sx: 1, sy: 1, lunge: 0, lift: 0, tilt: 0, rot: 0, rolling: false, moving: false };
      homing = false;
    }
    const an = (el, kf, opt) => { const a = el.animate(kf, opt); anims.push(a); return a; };
    // The strawberry and its leaves grow together from the strawberry's tip, so the leaves never float in the air.
    function growBerry(kf, opt) {
      [E.berryIn, E.calyx].forEach(el => { el.style.transformBox = 'view-box'; el.style.transformOrigin = '0px 0px'; an(el, kf, opt); });
    }
    const tw = (dur, fn, e) => { const x = C.tween(dur, fn, e); tweens.push(x); return x; };
    function drawStatic() {
      stopAll(); epoch++;
      const k = S.count;
      disp = { hk: k, sk: k, tk: k };
      eaten = k === S.goal;
      E.berry.style.display = eaten ? 'none' : '';
      E.bites.innerHTML = '';
      E.stripes.setAttribute('opacity', eaten ? '1' : '0');
      E.rbR.setAttribute('width', eaten ? n1(G.W) : '0');
      E.bodyB.style.opacity = ''; E.faceG.style.opacity = '';
      setFace(faceMode());
      placeSnail();
      setCount(false);
      wisps();
      hearts(eaten);
      // A redraw that lands on the goal (a resize in the middle of the payoff) still offers Again.
      if (eaten) C.showAgain(0);
    }
    function layout(w, hh) {
      stopAll();
      G = geometry(w, hh);
      build();
      drawStatic();
    }

    // ---- Sounds: squishy, quiet, and drawn by the browser ----
    const squish = up => { C.snd.tone({ f: up ? 200 : 320, f2: up ? 330 : 190, dur: .17, vol: .08 }); C.snd.noise({ type: 'lowpass', freq: 650, dur: .1, vol: .035 }); if (up) C.snd.tone({ f: 880 + S.count * 14, type: 'triangle', dur: .08, vol: .035, at: .13 }); };
    const chompSnd = i => { C.snd.noise({ freq: 1400 + i * 220, q: 1.2, dur: .07, vol: .1 }); C.snd.tone({ f: 190, f2: 120, type: 'square', lp: 700, dur: .07, vol: .05 }); };
    const gulpSnd = () => C.snd.tone({ f: 330, f2: 110, dur: .26, vol: .1 });
    const rushSnd = () => C.snd.tone({ f: 260, f2: 1500, glide: .5, type: 'triangle', dur: .55, vol: .045 });
    const whoosh = (at = 0) => C.snd.noise({ freq: 700, freq2: 3200, q: .8, dur: .34, vol: .07, at });
    const screech = () => { C.snd.tone({ f: 1500, f2: 900, type: 'sawtooth', lp: 2400, dur: .26, vol: .025 }); C.snd.noise({ freq: 2500, q: 3, dur: .22, vol: .03 }); };
    const sparkleSnd = () => [784, 988, 1175, 1568].forEach((f, i) => C.snd.bell(f, { at: i * .09, vol: .045, dur: 1.1 }));
    const rollSnd = () => { C.snd.noise({ type: 'lowpass', freq: 380, dur: .85, vol: .035 }); [0, .2, .4, .6].forEach(a => C.snd.tone({ f: 300, f2: 260, dur: .06, vol: .03, at: a })); };
    const popSnd = () => C.snd.tone({ f: 500, f2: 900, dur: .1, vol: .06 });

    // ---- One step: head first, then the shell, then the tail ----
    function moveTo(k) {
      if (mover) mover.cancel();
      const from = { ...disp }, R = G.R;
      if (S.rm) { disp = { hk: k, sk: k, tk: k }; placeSnail(); return Promise.resolve(true); }
      const fwd = k >= from.hk, maxLead = Math.min(1, (R * .7) / Math.max(1, G.stepW));
      const span = Math.max(Math.abs(k - from.hk), Math.abs(k - from.tk));
      const dur = clamp(760 + span * 140, 820, 1300);
      const seg = (e, a, b) => C.ease.inOut(clamp((e - a) / (b - a), 0, 1));
      const lead = fwd ? [0, .55] : [.38, 1], mid = [.16, .84], lag = fwd ? [.38, 1] : [0, .6];
      fx.moving = true;
      C.busy(dur + 60);
      mover = C.tween(dur, (e, raw) => {
        let hk = from.hk + (k - from.hk) * seg(raw, ...lead);
        let tk = from.tk + (k - from.tk) * seg(raw, ...lag);
        let sk = from.sk + (k - from.sk) * seg(raw, ...mid);
        if (fwd) tk = Math.max(tk, hk - maxLead); else hk = Math.min(hk, tk + maxLead);
        sk = clamp(sk, Math.min(tk, hk), Math.max(tk, hk));
        disp = { hk, sk, tk };
        const ms = seg(raw, ...mid), bump = Math.sin(Math.PI * ms);
        fx.lift = bump * .07; fx.tilt = bump * (fwd ? -6 : 5);
        placeSnail();
      }, C.ease.lin);
      const me = mover;
      me.then(done => { if (mover === me) { fx.moving = false; fx.lift = 0; fx.tilt = 0; if (done) placeSnail(); } });
      return me;
    }
    // Speed lines it has not earned.
    function speedLines() {
      if (S.rm) return;
      const R = G.R, sx = noseX(disp.sk) - 1.75 * R, y = G.Yc - 1.25 * R, w = clamp(R * .05, 1.2, 6);
      [[-.45, 1.0], [0, 1.25], [.42, .9]].forEach(([dy, len], i) => {
        const x1 = sx - R * 1.15, l = R * len * .7;
        const ln = C.s('path', { d: `M${n1(x1)},${n1(y + dy * R)} h${n1(-l)}`, stroke: 'var(--s-out)', 'stroke-width': n1(w), 'stroke-linecap': 'round', opacity: '0' });
        E.fx.appendChild(ln);
        const a = ln.animate([{ opacity: 0, transform: `translateX(${n1(R * .35)}px)` }, { opacity: .75, offset: .3 }, { opacity: 0, transform: `translateX(${n1(-R * .25)}px)` }], { duration: 560, delay: i * 50, easing: 'ease-out' });
        a.onfinish = () => ln.remove();
      });
      const tx = noseX(disp.tk) - 3.35 * R;
      for (let i = 0; i < 3; i++) {
        const c = C.s('circle', { cx: n1(tx + R * .1), cy: n1(G.Yc - R * .12), r: n1(R * (.09 + i * .03)), fill: 'var(--cap-hi)', stroke: 'var(--cap-lo)', 'stroke-width': n1(Math.max(.8, R * .015)) });
        E.fx.appendChild(c);
        c.animate([{ transform: 'translate(0,0) scale(.4)', opacity: .9 }, { transform: `translate(${n1(-R * (.25 + i * .15))}px, ${n1(-R * (.15 + i * .08))}px) scale(1.2)`, opacity: 0 }], { duration: 520, easing: 'ease-out' }).onfinish = () => c.remove();
      }
    }
    function stepAnim(dir) {
      const g = C.gen();
      // On a tap while it rolls home, it comes out of its shell where it is, and the new strawberry is already grown.
      if (homing) {
        stopAll();
        E.berry.style.display = ''; E.bites.innerHTML = '';
        E.stripes.setAttribute('opacity', '0'); E.rbR.setAttribute('width', '0');
        hearts(false);
        if (!S.rm) { an(E.bodyB, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 }); an(E.faceG, [{ opacity: 0 }, { opacity: 1 }], { duration: 240 }); }
      }
      eaten = false;
      setFace(faceMode());
      setCount(false);
      wisps();
      squish(dir > 0);
      if (S.rm) { disp = { hk: S.count, sk: S.count, tk: S.count }; placeSnail(); C.busy(60); return; }
      moveTo(S.count);
      if (dir > 0) sleep(430).then(() => { if (g === C.gen()) speedLines(); });
    }

    // ---- The goal: chomp, chomp, chomp, gulp, sugar rush, zoom ----
    function crumbs(n) {
      const R = G.R, x = G.noseEnd + R * .35, y = G.Yc - R * 1.1;
      for (let i = 0; i < n; i++) {
        const c = C.s('path', { d: `M${n1(x)},${n1(y)} l${n1(R * .09)},${n1(-R * .05)} l${n1(-R * .03)},${n1(R * .11)}Z`, fill: i % 3 ? 'var(--berry-2)' : 'var(--seed)' });
        E.fx.appendChild(c);
        const dx = (Math.random() - .3) * R * 1.2, dy = R * (.6 + Math.random() * .7);
        c.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${n1(dx)}px, ${n1(-R * .4)}px) rotate(200deg)`, opacity: 1, offset: .35 }, { transform: `translate(${n1(dx * 1.4)}px, ${n1(dy)}px) rotate(420deg)`, opacity: 0 }],
          { duration: 650 + Math.random() * 250, easing: 'ease-in' }).onfinish = () => c.remove();
      }
    }
    const BITES = [[[-1.0, -1.32, .28], [-.94, -1.0, .32], [-.98, -.66, .26]], [[-.56, -1.66, .34], [-.5, -1.22, .4], [-.56, -.78, .36], [-.62, -.38, .26]]];
    function bite(i) { (BITES[i] || []).forEach(([x, y, r]) => E.bites.appendChild(C.s('circle', { cx: x, cy: y, r }))); }
    function lungeTo(v, dur) {
      const R = G.R, from = fx.lunge / R;
      return tw(dur, e => { fx.lunge = (from + (v - from) * e) * R; placeSnail(); }, C.ease.out).then(ok => { if (ok) fx.lunge = v * R; return ok; });
    }
    async function finale() {
      const g = C.gen(), ep = epoch, live = () => g === C.gen() && ep === epoch;
      eaten = false;
      if (S.rm) { drawStatic(); gulpSnd(); sparkleSnd(); C.showAgain(0); C.busy(80); return; }
      C.busy(5400);
      setFace('strain'); setCount(false); wisps(); squish(true);
      await moveTo(S.goal);
      if (!live()) return;
      // Three big chomps.
      E.wisps.style.display = 'none';
      for (let i = 0; i < 3; i++) {
        setFace('chomp');
        if (!await lungeTo(.22, 130) || !live()) return;
        chompSnd(i); crumbs(5);
        if (i < 2) bite(i);
        else {
          const bi = E.berryIn; bi.style.transformBox = 'fill-box'; bi.style.transformOrigin = '0% 60%';
          an(bi, [{ transform: 'none' }, { transform: 'translate(-.35px, -.2px) scale(.04)', opacity: .3 }], { duration: 300, easing: 'ease-in', fill: 'forwards' });
          const cx = E.calyx; cx.style.transformBox = 'fill-box'; cx.style.transformOrigin = '50% 50%';
          an(cx, [{ transform: 'none' }, { transform: 'translate(.5px, -1.6px) rotate(220deg)', offset: .45 }, { transform: 'translate(1.3px, 1.6px) rotate(420deg)', opacity: 0 }], { duration: 900, easing: 'cubic-bezier(.3,.5,.6,1)', fill: 'forwards' });
          an(E.plantF, [{ transform: 'none' }, { transform: 'rotate(8deg)' }, { transform: 'none' }], { duration: 400 });
        }
        setFace('gulp');
        if (!await lungeTo(0, 170) || !live()) return;
        await sleep(70);
        if (!live()) return;
      }
      // Gulp.
      eaten = true;
      E.berry.style.display = 'none';
      setCount(true, true);
      gulpSnd();
      const sn = E.snailIn; sn.style.transformBox = 'fill-box'; sn.style.transformOrigin = '50% 100%';
      an(sn, [{ transform: 'none' }, { transform: 'scale(1.06, .92)', offset: .4 }, { transform: 'scale(.98, 1.04)', offset: .75 }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
      await sleep(330);
      if (!live()) return;
      // Sugar rush: racing stripes zip on, and it shivers.
      setFace('rush'); rushSnd();
      E.stripes.setAttribute('opacity', '1');
      an(E.stripes, [{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 320, easing: 'ease-out' });
      const R = G.R;
      if (!await tw(560, () => { fx.dx = (Math.random() - .5) * R * .07; fx.lift = Math.random() * .04; placeSnail(); }, C.ease.lin) || !live()) return;
      fx.dx = 0; fx.lift = 0;
      // Zoom: off the right end, back around from the left, and the trail turns to rainbow behind it.
      const outDx = G.W - (G.noseEnd - 3.35 * R) + R * .4, inDx = -(G.noseEnd + R * 1.7), full = G.noseEnd + R * .4 - G.trailStart + G.th * 2;
      const lines = [[-1.6, 1.4], [-1.1, 1.9], [-.6, 1.5], [-.25, 1.1]];
      const tailX = G.noseEnd - 3.35 * R;
      E.speed.innerHTML = lines.map(([dy, len]) => `<path d="M${n1(tailX - R * .25)},${n1(G.Yc + dy * R * .9)} h${n1(-R * len)}" stroke="var(--s-out)" stroke-width="${n1(clamp(R * .06, 1.3, 7))}" stroke-linecap="round" opacity=".6"/>`).join('');
      whoosh(0); whoosh(.42);
      const ok = await tw(1250, (e, raw) => {
        const cut = .3;
        if (raw < cut) { const u = raw / cut, q = u * u * u; fx.dx = outDx * q; fx.sx = 1 + .3 * q; fx.sy = 1 - .08 * q; E.rbR.setAttribute('width', '0'); }
        else { const u = (raw - cut) / (1 - cut), q = 1 - Math.pow(1 - u, 3); fx.dx = inDx * (1 - q); fx.sx = 1 + .3 * Math.pow(1 - u, 2); fx.sy = 1 - .08 * Math.pow(1 - u, 2); E.rbR.setAttribute('width', n1(clamp(G.noseEnd + fx.dx - G.trailStart + G.th * 2, 0, full))); }
        placeSnail();
      }, C.ease.lin);
      if (!ok || !live()) return;
      E.speed.innerHTML = '';
      fx.dx = 0; fx.sx = 1; fx.sy = 1; E.rbR.setAttribute('width', n1(G.W)); placeSnail();
      screech();
      an(sn, [{ transform: 'none' }, { transform: 'scale(.94, 1.06) skewX(-6deg)', offset: .35 }, { transform: 'scale(1.03, .97)', offset: .7 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
      const tx = G.noseEnd - 3.35 * R;
      for (let i = 0; i < 4; i++) {
        const c = C.s('circle', { cx: n1(tx + R * (.2 + i * .25)), cy: n1(G.Yc - R * .1), r: n1(R * .14), fill: 'var(--cap-hi)', stroke: 'var(--cap-lo)', 'stroke-width': n1(Math.max(.8, R * .015)) });
        E.fx.appendChild(c);
        c.animate([{ transform: 'scale(.3)', opacity: .95 }, { transform: `translate(${n1(-R * (.3 + i * .12))}px, ${n1(-R * .3)}px) scale(1.4)`, opacity: 0 }], { duration: 600, easing: 'ease-out' }).onfinish = () => c.remove();
      }
      setFace('happy');
      setCount(true);
      hearts(true);
      sparkleSnd();
      C.showAgain(350);
    }

    // ---- Back from the goal: the strawberry comes back ----
    function backFromGoal() {
      stopAll();
      eaten = false;
      disp = { hk: S.goal, sk: S.goal, tk: S.goal };
      E.berry.style.display = ''; E.bites.innerHTML = '';
      E.stripes.setAttribute('opacity', '0');
      E.rbR.setAttribute('width', '0');
      hearts(false);
      setFace(faceMode()); setCount(false); wisps();
      squish(false);
      if (S.rm) { disp = { hk: S.count, sk: S.count, tk: S.count }; placeSnail(); return; }
      growBerry([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: .7 }, { transform: 'none' }], { duration: 460, easing: 'ease-out' });
      C.busy(1000);
      moveTo(S.count);
    }

    // ---- Again: hide in the shell, roll home, and a new strawberry grows ----
    async function againAnim() {
      const g = C.gen(), ep = epoch, live = () => g === C.gen() && ep === epoch;
      const from = disp.sk;
      eaten = false;
      if (S.rm || from === 0) { drawStatic(); popSnd(); return; }
      stopAll();
      homing = true;
      disp = { hk: from, sk: from, tk: from };
      C.busy(1800);
      hearts(false); setCount(false); E.wisps.style.display = 'none';
      an(E.bodyB, [{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' });
      an(E.faceG, [{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: 'forwards' });
      E.berry.style.display = ''; E.bites.innerHTML = '';
      growBerry([{ transform: 'scale(0)' }, { transform: 'scale(1.12)', offset: .75 }, { transform: 'none' }], { duration: 760, delay: 420, easing: 'ease-out', fill: 'backwards' });
      await sleep(170);
      if (!live()) return;
      rollSnd();
      fx.rolling = true;
      const R = G.R, x1 = noseX(from), rbW = +E.rbR.getAttribute('width') || 0;
      const ok = await tw(950, e => {
        const k = from * (1 - e);
        disp = { hk: k, sk: k, tk: k };
        fx.rot = -(x1 - noseX(k)) / R * 180 / Math.PI;
        fx.lift = Math.abs(Math.sin(e * Math.PI * 3)) * .05;
        E.stripes.setAttribute('opacity', n2(1 - e));
        E.rbR.setAttribute('width', n1(Math.max(0, Math.min(rbW, noseX(k) - 1.75 * R - G.trailStart + G.th))));
        placeSnail();
      }, C.ease.inOut);
      if (!ok || !live()) return;
      drawStatic();
      popSnd();
      an(E.bodyB, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
      an(E.faceG, [{ opacity: 0 }, { opacity: 1 }], { duration: 240 });
      const sn = E.snailIn; sn.style.transformBox = 'fill-box'; sn.style.transformOrigin = '50% 100%';
      an(sn, [{ transform: 'scale(.94, 1.06)' }, { transform: 'scale(1.03, .97)', offset: .6 }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
    }

    return {
      layout,
      render(o) {
        if (o.reason === 'again') { againAnim(); return; }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { finale(); return; }
        if (o.dir < 0 && o.from === S.goal) { backFromGoal(); return; }
        stepAnim(o.dir);
      },
      bump(dir) {
        if (dir > 0 && eaten && !S.rm && E.snailIn) {
          const sn = E.snailIn; sn.style.transformBox = 'fill-box'; sn.style.transformOrigin = '50% 100%';
          an(sn, [{ transform: 'none' }, { transform: 'scale(1.05, .94)' }, { transform: 'scale(.98, 1.03)' }, { transform: 'none' }], { duration: 480, easing: 'ease-out' });
          C.snd.tone({ f: 300, f2: 420, dur: .3, vol: .05, type: 'triangle' });
        }
      },
      theme() { /* colors follow the theme by themselves */ },
      motion() { drawStatic(); },
      state() {
        const R = G.R;
        return {
          hk: n2(disp.hk), sk: n2(disp.sk), tk: n2(disp.tk), eaten, face, R: n1(R), stepW: n1(G.stepW), track: n1(G.track), faceH: n1(G.faceH),
          nose: n1(noseX(disp.hk) + fx.dx), noseEnd: n1(G.noseEnd), berryLeft: n1(G.berryCX - .95 * R),
          berry: E.berry ? E.berry.style.display !== 'none' : false, stripes: E.stripes ? +E.stripes.getAttribute('opacity') : 0,
          rainbow: E.rbR ? +E.rbR.getAttribute('width') : 0,
          drips: (E.dripEls || []).filter(el => el.style.display !== 'none').length,
          ticks: (E.tickEls || []).filter(el => el.style.display !== 'none').length,
          countFs: parseFloat(countEl.style.fontSize) || 0
        };
      }
    };
  }
});
