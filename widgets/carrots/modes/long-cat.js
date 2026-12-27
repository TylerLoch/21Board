/*
 * Long cat.
 * An orange cat runs around the edge of the window. Each tap stretches it one stripe longer.
 * On the goal step its head reaches the fish waiting by its tail: gulp, the stripes ripple,
 * and it settles into a loaf in the middle. The middle stays free for what the class is working toward.
 */
Carrots.mode({
  key: 'long-cat',
  css: `
    /* ---- Long cat ---- */
    :root { --bg-1: #fff8ee; --bg-2: #f6ead8; --words: #3b2a1a; --count: #9a6a3a; --outline: #b55a12; --fur: #f59a3c; --fur-2: #d46f1c; --belly: #ffe2bf; --paw: #fff4e6; --fish: #3fa7d6; --fish-2: #1f7fae; --fish-belly: #bfe9fb; }
    :root[data-dark="1"] { --bg-1: #232633; --bg-2: #161821; --words: #fbefdc; --count: #e0a76a; --outline: #2a160a; --fur: #f39236; --fur-2: #c9661a; --belly: #ffd9ad; --paw: #fff1de; --fish: #49b6e6; --fish-2: #2a8cbf; --fish-belly: #c6ecfc; }
    #win { background: radial-gradient(110% 100% at 50% 45%, var(--bg-1), var(--bg-2)); }
    #cat { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
    #mid { position: absolute; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; pointer-events: none; }
    #words { width: 100%; color: var(--words); font-weight: 850; line-height: 1.04; overflow: hidden; overflow-wrap: normal; word-break: normal; display: flex; align-items: center; justify-content: center; }
    #mid.loaf { justify-content: flex-start; }
    #count { width: 100%; color: var(--count); font-weight: 800; font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; }
    #words.pop { animation: pop .6s cubic-bezier(.2, .9, .3, 1.3) both; }
    @keyframes pop { from { transform: scale(.5); opacity: 0; } to { transform: none; opacity: 1; } }
    .stripe, .head, .fishG, .loafG, .heart { transform-box: fill-box; transform-origin: center; }
    .fishBob { animation: bob 2.2s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
    @keyframes bob { 0%, 100% { transform: translateY(0) rotate(-4deg); } 50% { transform: translateY(-8%) rotate(4deg); } }
    .tailWag { animation: wag 3s ease-in-out infinite; transform-box: view-box; }
    .heart { animation: float 2.8s ease-out infinite; }
    @keyframes float { 0% { transform: translateY(0) scale(.6); opacity: 0; } 25% { opacity: 1; } 100% { transform: translateY(-60%) scale(1); opacity: 0; } }
    .loafG .breath { transform-box: fill-box; transform-origin: 50% 100%; animation: breathe 2.6s ease-in-out infinite alternate; }
    @keyframes breathe { from { transform: scale(1, 1); } to { transform: scale(1.02, .975); } }
    .blink { transform-box: fill-box; transform-origin: center; animation: blink 5s infinite; }
    @keyframes blink { 0%, 93%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.1); } }
    body.rm .fishBob, body.rm .heart, body.rm .loafG .breath, body.rm .blink { animation: none; }
    body.rm .heart { opacity: .9; }
  `,
  html: `
    <svg id="cat" aria-hidden="true"></svg>
    <div id="mid"><div id="words"></div><div id="count"></div></div>
  `,
  start(C) {
    'use strict';
    const { S, t, h, s: svgEl, clamp, sleep } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('cat'), mid = $('mid'), wordsEl = $('words'), countEl = $('count');
    let G = {}, track = null, E = {}, headS = 0, loafOn = false, glide = null;
    const n1 = v => Math.round(v * 10) / 10;
    // The reward, over the loaf. Before the goal, only one the class can look forward to.
    const wordsStr = () => loafOn ? C.reward() : C.prize();

    // ---- The path around the window, and where things sit on it ----
    function geometry(w, hh) {
      const T = clamp(Math.min(w, hh) * .11, 15, 66), pad = Math.max(4, T * .22), m = T / 2 + pad;
      const r = Math.min(T * 1.7, (Math.min(w, hh) - 2 * m) / 2.3);
      // Room on the top edge, left of where the body starts, for the tail and the fish.
      const topEdge = w - 2 * m - 2 * r, F = Math.max(T * 2.4, Math.min(T * 5, topEdge - T * .8));
      const tailLen = Math.max(T * .5, Math.min(T * 1.9, F - T * 3.1));
      const x0 = m + r + F;
      const d = `M${n1(x0)},${n1(m)} H${n1(w - m - r)} A${n1(r)},${n1(r)} 0 0 1 ${n1(w - m)},${n1(m + r)} V${n1(hh - m - r)} A${n1(r)},${n1(r)} 0 0 1 ${n1(w - m - r)},${n1(hh - m)} H${n1(m + r)} A${n1(r)},${n1(r)} 0 0 1 ${n1(m)},${n1(hh - m - r)} V${n1(m + r)} A${n1(r)},${n1(r)} 0 0 1 ${n1(m + r)},${n1(m)} H${n1(x0)}`;
      return { w, h: hh, T, pad, m, r, F, x0, d, R: T * .98, tailLen };
    }
    const at = s => { const L = G.L; s = ((s % L) + L) % L; const p = track.getPointAtLength(s), q = track.getPointAtLength(Math.min(L, s + 1)), p2 = s + 1 > L ? track.getPointAtLength(s - 1) : null; let dx = q.x - p.x, dy = q.y - p.y; if (p2) { dx = p.x - p2.x; dy = p.y - p2.y; } const l = Math.hypot(dx, dy) || 1; return { x: p.x, y: p.y, tx: dx / l, ty: dy / l }; };
    const sAt = k => G.s0 + (G.sEnd - G.s0) * k / S.goal;

    // ---- Drawing ----
    function headSvg(R, happy) {
      const eye = x => happy ? `<path d="M${n1(x - .17 * R)},${n1(-.08 * R)} q${n1(.17 * R)},${n1(-.2 * R)} ${n1(.34 * R)},0" stroke="#2a1a0e" stroke-width="${n1(.08 * R)}" fill="none" stroke-linecap="round"/>`
        : `<g class="blink"><ellipse cx="${n1(x)}" cy="${n1(-.1 * R)}" rx="${n1(.15 * R)}" ry="${n1(.21 * R)}" fill="#2a1a0e"/><circle cx="${n1(x + .05 * R)}" cy="${n1(-.17 * R)}" r="${n1(.055 * R)}" fill="#fff"/></g>`;
      const ear = sx => `<path d="M${n1(sx * .98 * R)},${n1(-.28 * R)} L${n1(sx * .78 * R)},${n1(-1.42 * R)} L${n1(sx * .14 * R)},${n1(-.86 * R)}Z" fill="var(--fur)" stroke="var(--outline)" stroke-width="${n1(.07 * R)}" stroke-linejoin="round"/><path d="M${n1(sx * .8 * R)},${n1(-.45 * R)} L${n1(sx * .72 * R)},${n1(-1.12 * R)} L${n1(sx * .34 * R)},${n1(-.82 * R)}Z" fill="#ffb3c1"/>`;
      return ear(-1) + ear(1) +
        `<ellipse cx="0" cy="0" rx="${n1(1.06 * R)}" ry="${n1(.92 * R)}" fill="var(--fur)" stroke="var(--outline)" stroke-width="${n1(.07 * R)}"/>` +
        `<path d="M0,${n1(-.9 * R)} L0,${n1(-.58 * R)} M${n1(-.24 * R)},${n1(-.86 * R)} L${n1(-.18 * R)},${n1(-.6 * R)} M${n1(.24 * R)},${n1(-.86 * R)} L${n1(.18 * R)},${n1(-.6 * R)}" stroke="var(--fur-2)" stroke-width="${n1(.1 * R)}" stroke-linecap="round"/>` +
        `<path d="M${n1(-1.04 * R)},${n1(-.1 * R)} l${n1(.24 * R)},${n1(.04 * R)} M${n1(-1.0 * R)},${n1(.16 * R)} l${n1(.22 * R)},${n1(-.02 * R)} M${n1(1.04 * R)},${n1(-.1 * R)} l${n1(-.24 * R)},${n1(.04 * R)} M${n1(1.0 * R)},${n1(.16 * R)} l${n1(-.22 * R)},${n1(-.02 * R)}" stroke="var(--fur-2)" stroke-width="${n1(.09 * R)}" stroke-linecap="round"/>` +
        `<ellipse cx="${n1(-.22 * R)}" cy="${n1(.34 * R)}" rx="${n1(.3 * R)}" ry="${n1(.24 * R)}" fill="var(--belly)"/><ellipse cx="${n1(.22 * R)}" cy="${n1(.34 * R)}" rx="${n1(.3 * R)}" ry="${n1(.24 * R)}" fill="var(--belly)"/>` +
        `<ellipse cx="${n1(-.62 * R)}" cy="${n1(.2 * R)}" rx="${n1(.14 * R)}" ry="${n1(.09 * R)}" fill="#ff8fa3" opacity=".5"/><ellipse cx="${n1(.62 * R)}" cy="${n1(.2 * R)}" rx="${n1(.14 * R)}" ry="${n1(.09 * R)}" fill="#ff8fa3" opacity=".5"/>` +
        eye(-.42 * R) + eye(.42 * R) +
        `<ellipse class="mouth" cx="0" cy="${n1(.44 * R)}" rx="${n1(.2 * R)}" ry="${n1(.2 * R)}" fill="#5a1a1e" opacity="0"/>` +
        `<path d="M${n1(-.1 * R)},${n1(.16 * R)} L${n1(.1 * R)},${n1(.16 * R)} L0,${n1(.29 * R)}Z" fill="#ff7f99"/>` +
        `<path d="M0,${n1(.29 * R)} q${n1(-.1 * R)},${n1(.14 * R)} ${n1(-.2 * R)},${n1(.04 * R)} M0,${n1(.29 * R)} q${n1(.1 * R)},${n1(.14 * R)} ${n1(.2 * R)},${n1(.04 * R)}" stroke="#7a3a2a" stroke-width="${n1(.06 * R)}" fill="none" stroke-linecap="round"/>` +
        `<g stroke="#7a5a44" stroke-width="${n1(Math.max(.8, .035 * R))}" stroke-linecap="round" opacity=".7"><path d="M${n1(-.5 * R)},${n1(.3 * R)} l${n1(-.62 * R)},${n1(-.1 * R)} M${n1(-.5 * R)},${n1(.38 * R)} l${n1(-.6 * R)},${n1(.1 * R)} M${n1(.5 * R)},${n1(.3 * R)} l${n1(.62 * R)},${n1(-.1 * R)} M${n1(.5 * R)},${n1(.38 * R)} l${n1(.6 * R)},${n1(.1 * R)}"/></g>`;
    }
    function fishSvg(T) {
      const a = T * .95, b = T * .52;
      return `<g class="fishBob"><path d="M${n1(a * .7)},0 L${n1(a * 1.25)},${n1(-b * .8)} Q${n1(a * 1.1)},0 ${n1(a * 1.25)},${n1(b * .8)}Z" fill="var(--fish-2)"/>
        <ellipse cx="0" cy="0" rx="${n1(a)}" ry="${n1(b)}" fill="var(--fish)" stroke="var(--fish-2)" stroke-width="${n1(Math.max(1, T * .05))}"/>
        <path d="M${n1(-a * .8)},${n1(b * .2)} Q0,${n1(b * 1.05)} ${n1(a * .8)},${n1(b * .2)}" fill="var(--fish-belly)" opacity=".8"/>
        <path d="M${n1(-a * .05)},${n1(-b * .55)} q${n1(a * .2)},${n1(b * .5)} 0,${n1(b * 1.1)} M${n1(a * .25)},${n1(-b * .5)} q${n1(a * .2)},${n1(b * .5)} 0,${n1(b)}" stroke="var(--fish-2)" stroke-width="${n1(Math.max(1, T * .05))}" fill="none" opacity=".6"/>
        <path d="M${n1(-a * .1)},${n1(-b * .95)} q${n1(a * .3)},${n1(-b * .6)} ${n1(a * .5)},${n1(-b * .1)}" fill="var(--fish-2)"/>
        <circle cx="${n1(-a * .58)}" cy="${n1(-b * .15)}" r="${n1(b * .24)}" fill="#fff"/><circle cx="${n1(-a * .62)}" cy="${n1(-b * .15)}" r="${n1(b * .13)}" fill="#13202a"/>
        <path d="M${n1(-a * .95)},${n1(b * .15)} q${n1(a * .12)},${n1(b * .1)} ${n1(a * .2)},0" stroke="#13202a" stroke-width="${n1(Math.max(1, T * .04))}" fill="none"/></g>`;
    }
    function loafSvg(Wl) {
      // A cat loaf: a round loaf of a body, paws tucked, tail wrapped, eyes shut.
      const R = Wl * .26, bw = Wl * .5, bh = Wl * .3;
      let stripes = '';
      for (let i = -2; i <= 2; i++) stripes += `<path d="M${n1(i * bw * .3 + bw * .08)},${n1(-bh * 1.02)} q${n1(-bw * .06)},${n1(bh * .5)} 0,${n1(bh * .9)}" stroke="var(--fur-2)" stroke-width="${n1(Wl * .045)}" fill="none" stroke-linecap="round"/>`;
      return `<g class="breath">
        <ellipse cx="0" cy="${n1(bh * .08)}" rx="${n1(bw * 1.12)}" ry="${n1(Wl * .05)}" fill="#000" opacity=".12"/>
        <path d="M${n1(bw * .9)},${n1(-bh * .1)} q${n1(bw * .5)},${n1(bh * .1)} ${n1(bw * .2)},${n1(bh * .1)} q${n1(-bw * .5)},${n1(-bh * .05)} ${n1(-bw * 1.4)},${n1(-bh * .1)}" stroke="var(--fur)" stroke-width="${n1(Wl * .07)}" fill="none" stroke-linecap="round"/>
        <rect x="${n1(-bw)}" y="${n1(-bh * 1.15)}" width="${n1(bw * 2)}" height="${n1(bh * 1.15)}" rx="${n1(bh * .55)}" fill="var(--fur)" stroke="var(--outline)" stroke-width="${n1(Wl * .012)}"/>
        ${stripes}
        <ellipse cx="${n1(-bw * .32)}" cy="${n1(-bh * .04)}" rx="${n1(bw * .14)}" ry="${n1(bh * .1)}" fill="var(--paw)"/><ellipse cx="${n1(-bw * .02)}" cy="${n1(-bh * .04)}" rx="${n1(bw * .14)}" ry="${n1(bh * .1)}" fill="var(--paw)"/>
        <g transform="translate(${n1(-bw * .62)} ${n1(-bh * 1.05)})">${headSvg(R, true)}</g></g>`;
    }
    function build() {
      const g = G;
      svg.setAttribute('viewBox', `0 0 ${g.w} ${g.h}`);
      const T = g.T, ow = Math.max(1.5, T * .07);
      svg.innerHTML = `<path id="track" d="${g.d}" fill="none" stroke="none"/>
        <g id="long">
          <path id="tail" fill="none" stroke="var(--outline)" stroke-linecap="round"/>
          <path id="tailIn" fill="none" stroke="var(--fur)" stroke-linecap="round"/>
          <path id="tailRings" fill="none" stroke="var(--fur-2)" stroke-linecap="butt"/>
          <g id="pawsB"></g>
          <path id="bodyO" d="${g.d}" fill="none" stroke="var(--outline)" stroke-width="${n1(T + ow * 2)}" stroke-linecap="round" stroke-linejoin="round"/>
          <path id="body" d="${g.d}" fill="none" stroke="var(--fur)" stroke-width="${n1(T)}" stroke-linecap="round" stroke-linejoin="round"/>
          <g id="stripes"></g>
          <g id="pawsF"></g>
          <g id="head" class="head"><g id="headIn">${headSvg(g.R, false)}</g></g>
        </g>
        <g id="fish" class="fishG">${fishSvg(T)}</g>
        <g id="loaf" class="loafG" style="display:none"></g>
        <g id="hearts"></g>`;
      track = svg.querySelector('#track');
      g.L = track.getTotalLength();
      g.s0 = T * 2.3;
      g.fishS = g.L - g.tailLen - T * 1.45;
      g.sEnd = g.fishS - T * 1.95;
      E = {}; ['long', 'tail', 'tailIn', 'tailRings', 'pawsB', 'pawsF', 'bodyO', 'body', 'stripes', 'head', 'headIn', 'fish', 'loaf', 'hearts'].forEach(id => E[id] = svg.querySelector('#' + id));
      // The tail lies back along the edge toward the fish, its tip curling in.
      const p = at(0), tx = p.tx, ty = p.ty, nx = -ty, ny = tx, tl = g.tailLen / T;
      const P = (a, b) => `${n1(p.x + tx * a * T + nx * b * T)},${n1(p.y + ty * a * T + ny * b * T)}`;
      const td = `M${P(.3, 0)} L${P(-tl + .3, 0)} C${P(-tl - .25, 0)} ${P(-tl - .45, .55)} ${P(-tl - .1, .85)}`;
      [['tail', T * .5 + ow * 2], ['tailIn', T * .5], ['tailRings', T * .5]].forEach(([id, wd]) => { E[id].setAttribute('d', td); E[id].setAttribute('stroke-width', n1(wd)); });
      E.tailRings.setAttribute('stroke-dasharray', `${n1(T * .22)} ${n1(T * .38)}`);
      E.tailRings.setAttribute('stroke-dashoffset', n1(-T * .5));
      E.pawsB.innerHTML = '';
      // The fish waits just behind the tail, facing the way the cat will come.
      const f = at(g.fishS);
      E.fish.setAttribute('transform', `translate(${n1(f.x)} ${n1(clamp(f.y, T * .7, g.h))})`);
      // One stripe for each step, where that step's stretch ends.
      let st = '';
      for (let i = 1; i <= S.goal; i++) {
        const s = (sAt(i - 1) + sAt(i)) / 2 + T * .2, q = at(s), a = Math.atan2(q.ty, q.tx) * 180 / Math.PI;
        st += `<path class="stripe" data-i="${i}" data-s="${n1(s)}" transform="translate(${n1(q.x)} ${n1(q.y)}) rotate(${n1(a)})" d="M${n1(-T * .12)},${n1(-T * .44)} Q${n1(T * .16)},0 ${n1(-T * .12)},${n1(T * .44)}" stroke="var(--fur-2)" stroke-width="${n1(T * .2)}" fill="none" stroke-linecap="round"/>`;
      }
      E.stripes.innerHTML = st;
    }
    function paws(q, T) {
      const nx = -q.ty, ny = q.tx, a = Math.atan2(q.ty, q.tx) * 180 / Math.PI;
      return [1, -1].map(sd => `<ellipse cx="${n1(q.x + nx * sd * T * .5)}" cy="${n1(q.y + ny * sd * T * .5)}" rx="${n1(T * .3)}" ry="${n1(T * .2)}" transform="rotate(${n1(a)} ${n1(q.x + nx * sd * T * .5)} ${n1(q.y + ny * sd * T * .5)})" fill="var(--paw)" stroke="var(--outline)" stroke-width="${n1(Math.max(1, T * .05))}"/>`).join('');
    }
    // Put the head (and the body behind it) at a place along the path.
    function pose(s) {
      headS = s;
      const L = G.L, T = G.T, R = G.R;
      const dash = `${n1(s)} ${n1(L + 10)}`;
      E.body.setAttribute('stroke-dasharray', dash); E.bodyO.setAttribute('stroke-dasharray', dash);
      const q = at(s);
      // The head stays upright and inside the window, so the face always reads.
      const hx = clamp(q.x, R * 1.1 + 2, G.w - R * 1.1 - 2), hy = clamp(q.y, R * 1.45 + 2, G.h - R * .95 - 2);
      E.head.setAttribute('transform', `translate(${n1(hx)} ${n1(hy)})`);
      E.pawsF.innerHTML = s > T * 3 ? paws(at(s - T * 1.7), T) : '';
      E.stripes.querySelectorAll('.stripe').forEach(el => { el.style.display = +el.dataset.s < s - T * .7 ? '' : 'none'; });
      G.hx = hx; G.hy = hy;
    }
    // With nothing to look forward to, the count takes the whole middle.
    function fitCount(ih) {
      const alone = !C.prize();
      countEl.style.height = Math.max(10, ih * (alone ? .96 : .34)) + 'px';
      countEl.style.lineHeight = countEl.style.height;
      countEl.textContent = t('of', { n: S.count, goal: S.goal });
      C.fit(countEl, alone ? Math.min(ih * .42, 150) : Math.min(ih * .24, 72), 9);
    }
    function drawMid() {
      const g = G, T = g.T, btn = g.btn, gap = g.gap;
      const ix = g.m + T * .9, iy = g.m + T * .9 + g.R * .5, iw = g.w - ix * 2, ih = g.h - iy - g.m - T * .9 - btn - gap;
      Object.assign(mid.style, { left: ix + 'px', top: iy + 'px', width: Math.max(10, iw) + 'px', height: Math.max(10, ih) + 'px' });
      const str = wordsStr();
      wordsEl.textContent = str || '';
      mid.classList.toggle('loaf', loafOn);
      if (loafOn) {
        // At the goal: the goal's words over the loaf.
        countEl.style.display = 'none';
        wordsEl.style.height = Math.max(10, ih * .38) + 'px';
        C.banner(C.fit(wordsEl, Math.min(ih * .3, 120), 9) < 11);
        // The loaf fits under the words: ears to shadow it is about 0.75 of its width tall.
        const lw = Math.min(iw * .66, ih * .58 / .76);
        const cx = ix + iw / 2, cy = iy + ih * .42 + .69 * lw + Math.max(0, ih * .58 - .75 * lw) / 2;
        E.loaf.innerHTML = loafSvg(lw);
        E.loaf.setAttribute('transform', `translate(${n1(cx + lw * .1)} ${n1(cy)})`);
        hearts(cx, cy - lw * .45, lw);
      } else {
        countEl.style.display = '';
        wordsEl.style.height = str ? Math.max(10, ih * .62) + 'px' : '0';
        C.fit(wordsEl, Math.min(ih * .36, 130), 9);
        fitCount(ih);
        E.hearts.innerHTML = '';
      }
    }
    function hearts(x, y, lw) {
      let o = '';
      const R = Math.max(5, lw * .045);
      [[-1.4, 0], [.2, -.3], [1.5, .1]].forEach(([dx, dy], i) => {
        const hx = x + dx * lw * .25, hy = y + dy * lw * .2;
        o += `<path class="heart" style="animation-delay:${(i * .8).toFixed(1)}s" d="M${n1(hx)},${n1(hy + R)} C${n1(hx - R * 1.6)},${n1(hy - R * .2)} ${n1(hx - R * .6)},${n1(hy - R * 1.4)} ${n1(hx)},${n1(hy - R * .4)} C${n1(hx + R * .6)},${n1(hy - R * 1.4)} ${n1(hx + R * 1.6)},${n1(hy - R * .2)} ${n1(hx)},${n1(hy + R)}Z" fill="#ff7f99"/>`;
      });
      E.hearts.innerHTML = o;
    }
    function setLoaf(on) {
      loafOn = on;
      E.long.style.display = on ? 'none' : '';
      E.fish.style.display = on ? 'none' : '';
      E.loaf.style.display = on ? '' : 'none';
      E.long.style.opacity = ''; E.fish.style.opacity = '';
    }
    function drawStatic() {
      if (glide) { glide.cancel(); glide = null; }
      setLoaf(S.count === S.goal);
      pose(sAt(Math.min(S.count, S.goal)));
      E.headIn.innerHTML = headSvg(G.R, false);
      drawMid();
    }
    function layout(w, hh) {
      const btn = parseFloat(getComputedStyle(win).getPropertyValue('--btn')) || 40, gap = parseFloat(getComputedStyle(win).getPropertyValue('--btn-gap')) || 8;
      G = geometry(w, hh); G.btn = btn; G.gap = gap;
      // The window's buttons sit inside the cat, and clear of its head as it comes around the corner.
      const inset = Math.min(G.m + G.T * 1.4 + 2, Math.max(G.m + G.T * .7 + 2, w * .5 - btn * 2.6, hh * .5 - btn * 1.6));
      win.style.setProperty('--btn-gap', inset + 'px');
      build();
      drawStatic();
    }

    // ---- Sounds ----
    const mrrp = up => { if (up) { C.snd.tone({ f: 540, f2: 820, type: 'triangle', dur: .14, vol: .06 }); C.snd.tone({ f: 760, f2: 700, type: 'sine', dur: .1, vol: .04, at: .12 }); } else C.snd.tone({ f: 640, f2: 430, type: 'triangle', dur: .16, vol: .05 }); };
    const gulp = () => { C.snd.tone({ f: 340, f2: 110, dur: .28, vol: .13 }); C.snd.noise({ type: 'lowpass', freq: 500, dur: .12, vol: .05 }); };
    const rippleSnd = () => [523.25, 587.33, 659.25, 783.99, 880, 1046.5].forEach((f, i) => C.snd.bell(f, { at: i * .09, vol: .035, dur: .8 }));
    function purr(dur = 1.8) {
      const c = C.snd.ac(); if (!c) return;
      const t0 = c.currentTime + .05, src = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
      src.type = 'sawtooth'; src.frequency.value = 52; lp.type = 'lowpass'; lp.frequency.value = 260;
      lfo.frequency.value = 24; lg.gain.value = .035;
      g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.05, t0 + .3); g.gain.setValueAtTime(.05, t0 + dur - .4); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
      lfo.connect(lg); lg.connect(g.gain);
      src.connect(lp); lp.connect(g); g.connect(C.snd.out);
      src.start(t0); lfo.start(t0); src.stop(t0 + dur + .05); lfo.stop(t0 + dur + .05);
    }

    // ---- Moving ----
    function glideTo(s, dur = 560) {
      if (glide) glide.cancel();
      const from = headS;
      if (S.rm) { pose(s); return Promise.resolve(); }
      glide = C.tween(dur, e => pose(from + (s - from) * e), C.ease.out);
      return glide;
    }
    function newStripe(i) {
      const el = E.stripes.querySelector(`.stripe[data-i="${i}"]`);
      if (!el || S.rm) return;
      el.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.4)', offset: .6 }, { transform: 'none' }], { duration: 420, delay: 380, easing: 'ease-out', fill: 'backwards', composite: 'add' });
    }
    async function finale() {
      const g = C.gen();
      C.busy(4200);
      if (S.rm) { setLoaf(true); drawMid(); gulp(); purr(1.6); C.showAgain(0); return; }
      // The head goes the last stretch, right up to the fish.
      await glideTo(sAt(S.goal), 700);
      if (g !== C.gen()) return;
      // Gulp.
      const mouth = E.headIn.querySelector('.mouth');
      mouth.animate([{ opacity: 0, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1.3)', offset: .4 }, { opacity: 1, transform: 'scale(1.3)', offset: .7 }, { opacity: 0, transform: 'scale(.2)' }], { duration: 650, easing: 'ease-in-out' });
      mouth.style.transformBox = 'fill-box'; mouth.style.transformOrigin = 'center';
      const f = at(G.fishS), dx = G.hx - f.x, dy = G.hy + G.R * .44 - f.y;
      E.fish.animate([{ transform: `translate(${n1(f.x)}px, ${n1(f.y)}px)` }, { transform: `translate(${n1(f.x + dx)}px, ${n1(f.y + dy)}px) scale(.15)`, opacity: 0 }], { duration: 420, delay: 160, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' });
      E.fish.style.transformBox = 'view-box'; E.fish.style.transformOrigin = '0 0';
      await sleep(560);
      if (g !== C.gen()) return;
      gulp();
      E.head.animate([{ transform: `translate(${n1(G.hx)}px, ${n1(G.hy)}px)` }, { transform: `translate(${n1(G.hx)}px, ${n1(G.hy)}px) scale(1.16, .92)`, offset: .4 }, { transform: `translate(${n1(G.hx)}px, ${n1(G.hy)}px)` }], { duration: 420, easing: 'ease-out' });
      E.head.style.transformBox = 'view-box'; E.head.style.transformOrigin = '0 0';
      await sleep(380);
      if (g !== C.gen()) return;
      // The stripes ripple from nose to tail.
      E.headIn.innerHTML = headSvg(G.R, true);
      const list = [...E.stripes.querySelectorAll('.stripe')].filter(el => el.style.display !== 'none').reverse();
      const stepMs = Math.min(80, 1100 / Math.max(1, list.length));
      list.forEach((el, i) => {
        el.animate([{ transform: 'none' }, { transform: 'scale(1.5, 1.25)', offset: .45 }, { transform: 'none' }], { duration: 520, delay: i * stepMs, easing: 'ease-in-out', composite: 'add' });
        el.animate([{ stroke: 'var(--fur-2)' }, { stroke: '#ffd27a', offset: .45 }, { stroke: 'var(--fur-2)' }], { duration: 520, delay: i * stepMs, easing: 'ease-in-out' });
      });
      E.body.animate([{ stroke: 'var(--fur)' }, { stroke: '#ffb24f', offset: .5 }, { stroke: 'var(--fur)' }], { duration: Math.max(600, list.length * stepMs + 400), easing: 'ease-in-out' });
      rippleSnd();
      await sleep(list.length * stepMs + 520);
      if (g !== C.gen()) return;
      // Then it settles into a loaf in the middle.
      E.long.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, fill: 'forwards' });
      await sleep(300);
      if (g !== C.gen()) return;
      setLoaf(true);
      drawMid();
      E.loaf.firstElementChild.animate([{ transform: 'scale(.2, .1)', opacity: 0 }, { transform: 'scale(1.1, .92)', opacity: 1, offset: .6 }, { transform: 'scale(.96, 1.04)', offset: .8 }, { transform: 'none' }], { duration: 750, easing: 'ease-out', composite: 'add' });
      wordsEl.classList.remove('pop'); void wordsEl.offsetWidth; wordsEl.classList.add('pop');
      purr(2);
      C.showAgain(500);
    }

    return {
      layout,
      render(o) {
        wordsEl.classList.remove('pop');
        if (o.reason === 'again') {
          drawStatic();
          if (!S.rm) {
            C.busy(800);
            E.fish.style.transformBox = 'fill-box'; E.fish.style.transformOrigin = 'center';
            E.fish.animate([{ transform: 'translateY(-160px)', opacity: 0 }, { transform: 'translateY(6px)', opacity: 1, offset: .75 }, { transform: 'none' }], { duration: 700, easing: 'cubic-bezier(.5,0,.5,1)', composite: 'add' });
            E.long.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400 });
            mrrp(true);
          }
          return;
        }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { countEl.textContent = t('of', { n: S.count, goal: S.goal }); finale(); return; }
        if (o.dir < 0 && o.from === S.goal) { drawStatic(); mrrp(false); return; }
        if (loafOn) setLoaf(false);
        fitCount(parseFloat(mid.style.height) || 100);
        glideTo(sAt(S.count));
        if (o.dir > 0) newStripe(S.count);
        mrrp(o.dir > 0);
        C.busy(S.rm ? 50 : 600);
      },
      bump(dir) { if (dir > 0 && loafOn && !S.rm) { E.loaf.firstElementChild.animate([{ transform: 'none' }, { transform: 'scale(1.06, .94)' }, { transform: 'none' }], { duration: 500, composite: 'add' }); purr(1.2); } },
      theme() { drawStatic(); },
      motion() { drawStatic(); },
      state() { return { headS: Math.round(headS), sEnd: Math.round(G.sEnd), L: Math.round(G.L), loaf: loafOn, words: wordsStr(), head: [Math.round(G.hx), Math.round(G.hy)], fish: (() => { const f = at(G.fishS); return [Math.round(f.x), Math.round(f.y)]; })(), T: G.T }; }
    };
  }
});
