/*
 * Bubble wrap: a sheet of bubble wrap hides a picture. Each step pops one bubble, in order or where the teacher taps,
 * and that piece of the picture shows through. The last bubble is gold. Then the wrap balls up and flies away, and the
 * whole picture shows with the finish line. Where the teacher taps, it keeps the order they popped in, so another device
 * shows the same holes.
 */
Carrots.mode({
  key: 'bubble-wrap',
  css: `
    .bw-sheen { animation: bwSheen 7s ease-in-out infinite; }
    @keyframes bwSheen { 0%, 20% { transform: translateX(0); } 70%, 100% { transform: translateX(var(--sw)); } }
    .bw-float { animation: bwFloat 5s ease-in-out infinite; }
    @keyframes bwFloat { 50% { transform: translateY(-1.2%); } }
    .bw-gold { animation: bwGold 1.6s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
    @keyframes bwGold { 50% { transform: scale(1.07); filter: brightness(1.12); } }
    .bw-burner { animation: bwBurner 0.5s ease-in-out infinite alternate; transform-box: fill-box; transform-origin: 50% 100%; }
    @keyframes bwBurner { from { transform: scaleY(0.8); opacity: 0.8; } to { transform: scaleY(1.15); opacity: 1; } }
  `,
  html: '',
  start(api) {
    'use strict';
    const K = api.kit();
    const { el, set, $, lerp, clamp, E } = K;
    let G = null, C = null;
    let seq = [];        // the cells popped, in the order they popped
    let tapped = [];     // the ones the teacher picked so far this round, in order, as kept

    const PAL = {
      light: {
        sky1: '#79c3ee', sky2: '#ffe3c4', sun: '#ffd23f', hillFar: '#a6d991', hillMid: '#7dc366', hillNear: '#5aa848', lake: '#7fd0f2', lakeHi: '#c9efff',
        tree: '#2f8f46', trunk: '#8a5a33', cloud: '#ffffff', ink: '#28324a', basket: '#a86b32',
        film: 'rgba(236,244,251,0.975)', filmEdge: '#c9d8e6', dome1: '#ffffff', dome2: '#dbe8f4', dome3: '#a9bfd4', crinkle: 'rgba(255,255,255,0.55)',
        banner: '#ffffff', bannerText: '#28324a', ribbon: '#ef4444'
      },
      dark: {
        sky1: '#141b3c', sky2: '#6a3d6f', sun: '#f3efd6', hillFar: '#2d4b47', hillMid: '#24403a', hillNear: '#1c3530', lake: '#2c5f86', lakeHi: '#5d93bb',
        tree: '#1f5f37', trunk: '#5e3d22', cloud: '#4a4f7a', ink: '#0e1324', basket: '#7d4f26',
        film: 'rgba(48,58,78,0.975)', filmEdge: '#2a3446', dome1: '#9fb3cf', dome2: '#5a6d8c', dome3: '#36445e', crinkle: 'rgba(200,220,255,0.4)',
        banner: '#f3f4f6', bannerText: '#1b2236', ribbon: '#f05252'
      }
    };
    const tapMode = () => K.opt('order') === 'tap';

    // The rows for n bubbles whose cells are closest to squares. Even rows win, unless they're far off. For a number such
    // as 23, some rows have one bubble more, and each row still fills the width.
    function rows(n, w, h) {
      let best = 1, bd = Infinity;
      for (let r = 1; r <= n; r++) {
        const d = Math.abs(Math.log((n / r / r) / (w / h))) + (n % r ? 0.25 : 0);
        if (d < bd) { bd = d; best = r; }
      }
      return best;
    }
    // Ring by ring from the edges in, sweeping around. The last cell is the middle one, and the gold bubble.
    function spiral(cells, w, h) {
      const key = cells.map(c => { const dx = c.cx / w - 0.5, dy = c.cy / h - 0.5; return { ring: Math.round(Math.max(Math.abs(dx), Math.abs(dy)) * 1000), ang: (Math.atan2(dy, dx) + Math.PI * 2.5) % (Math.PI * 2), d: Math.round(Math.hypot(dx, dy) * 1000) }; });
      return cells.map((_, i) => i).sort((a, b) => { const A = key[a], B = key[b]; return B.ring - A.ring || B.d - A.d || A.ang - B.ang; });
    }
    function geo(w, h) {
      const n = K.goal, r = rows(n, w, h), ch = h / r, cells = [];
      for (let y = 0; y < r; y++) {
        const c = Math.floor((y + 1) * n / r) - Math.floor(y * n / r), cw = w / c;
        for (let x = 0; x < c; x++) cells.push({ x: x * cw, y: y * ch, w: cw, cx: (x + 0.5) * cw, cy: (y + 0.5) * ch });
      }
      const br = Math.min(ch, ...cells.map(c => c.w)) * 0.37;
      return { w, h, m: Math.min(w, h), n, ch, br, cells, order: spiral(cells, w, h) };
    }

    function balloon(cx, cy, r, cols, id) {
      const top = cy - r, bot = cy + r * 1.22;
      const env = `M${cx} ${bot}C${cx - r * 0.35} ${cy + r * 0.95} ${cx - r * 1.02} ${cy + r * 0.45} ${cx - r} ${cy}A${r} ${r} 0 0 1 ${cx + r} ${cy}C${cx + r * 1.02} ${cy + r * 0.45} ${cx + r * 0.35} ${cy + r * 0.95} ${cx} ${bot}Z`;
      let stripes = '';
      const n = cols.length * 2;
      for (let i = 0; i < n; i++) {
        const x0 = cx - r + (2 * r) * i / n, x1 = cx - r + (2 * r) * (i + 1) / n;
        stripes += `<path d="M${(cx + (x0 - cx) * 0.18).toFixed(1)} ${bot}Q${x0.toFixed(1)} ${cy} ${(cx + (x0 - cx) * 0.6).toFixed(1)} ${top - r * 0.1}L${(cx + (x1 - cx) * 0.6).toFixed(1)} ${top - r * 0.1}Q${x1.toFixed(1)} ${cy} ${(cx + (x1 - cx) * 0.18).toFixed(1)} ${bot}Z" fill="${cols[i % cols.length]}"/>`;
      }
      const bw = r * 0.34, bh = r * 0.26, by = bot + r * 0.24;
      const sw = Math.max(1, r * 0.03);
      return `<g><clipPath id="${id}"><path d="${env}"/></clipPath>
        <g clip-path="url(#${id})">${stripes}<ellipse cx="${cx - r * 0.35}" cy="${cy - r * 0.35}" rx="${r * 0.22}" ry="${r * 0.4}" fill="#fff" opacity="0.28" transform="rotate(20 ${cx - r * 0.35} ${cy - r * 0.35})"/></g>
        <path d="${env}" fill="none" stroke="${C.ink}" stroke-width="${sw * 1.4}"/>
        <path d="M${cx - r * 0.16} ${bot - r * 0.02}L${cx - bw / 2} ${by}M${cx + r * 0.16} ${bot - r * 0.02}L${cx + bw / 2} ${by}" stroke="${C.ink}" stroke-width="${sw}"/>
        ${K.dark ? `<ellipse class="bw-burner" cx="${cx}" cy="${bot + r * 0.06}" rx="${r * 0.1}" ry="${r * 0.16}" fill="#ffb347"/>` : ''}
        <rect x="${cx - bw / 2}" y="${by}" width="${bw}" height="${bh}" rx="${bh * 0.18}" fill="${C.basket}" stroke="${C.ink}" stroke-width="${sw * 1.2}"/>
        <path d="M${cx - bw / 2} ${by + bh * 0.4}h${bw}" stroke="${C.ink}" stroke-width="${sw * 0.7}" opacity="0.5"/></g>`;
    }

    function pictureSVG() {
      const { w, h, m } = G, rnd = K.rng(31);
      let o = `<linearGradient id="bwSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.sky1}"/><stop offset="1" stop-color="${C.sky2}"/></linearGradient>
        <rect width="${w}" height="${h}" fill="url(#bwSky)"/>`;
      if (K.dark) for (let i = 0; i < 40; i++) o += `<circle cx="${(rnd() * w).toFixed(1)}" cy="${(rnd() * h * 0.55).toFixed(1)}" r="${((0.5 + rnd()) * Math.max(1, m / 450)).toFixed(2)}" fill="#fff7c2" opacity="${(0.5 + rnd() * 0.5).toFixed(2)}"/>`;
      const sr = m * 0.08;
      o += K.dark ? `<circle cx="${w * 0.8}" cy="${h * 0.2}" r="${sr}" fill="${C.sun}"/><circle cx="${w * 0.8 + sr * 0.4}" cy="${h * 0.2 - sr * 0.2}" r="${sr * 0.85}" fill="${C.sky1}"/>`
        : `<circle cx="${w * 0.8}" cy="${h * 0.24}" r="${sr * 1.7}" fill="#fff4c2" opacity="0.6"/><circle cx="${w * 0.8}" cy="${h * 0.24}" r="${sr}" fill="${C.sun}"/>`;
      const cloud = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-40 10C-52 10 -52 -6 -40 -6C-40 -22 -18 -24 -12 -12C-6 -26 18 -26 22 -8C36 -12 44 4 32 10Z" fill="${C.cloud}" opacity="${K.dark ? 0.6 : 0.95}"/>`;
      o += cloud(w * 0.12, h * 0.14, m / 280) + cloud(w * 0.62, h * 0.1, m / 360) + cloud(w * 0.9, h * 0.42, m / 420);
      // Hills, a lake, and trees.
      o += `<path d="M0 ${h * 0.62}C${w * 0.2} ${h * 0.54} ${w * 0.4} ${h * 0.64} ${w * 0.62} ${h * 0.57}S${w * 0.9} ${h * 0.55} ${w} ${h * 0.6}V${h}H0Z" fill="${C.hillFar}"/>
        <path d="M0 ${h * 0.74}C${w * 0.25} ${h * 0.66} ${w * 0.5} ${h * 0.78} ${w * 0.72} ${h * 0.7}S${w} ${h * 0.72} ${w} ${h * 0.72}V${h}H0Z" fill="${C.hillMid}"/>
        <ellipse cx="${w * 0.26}" cy="${h * 0.84}" rx="${w * 0.16}" ry="${h * 0.045}" fill="${C.lake}"/><path d="M${w * 0.16} ${h * 0.835}h${w * 0.06}M${w * 0.27} ${h * 0.85}h${w * 0.08}" stroke="${C.lakeHi}" stroke-width="${Math.max(1, m * 0.006)}" stroke-linecap="round"/>
        <path d="M0 ${h * 0.9}C${w * 0.3} ${h * 0.84} ${w * 0.6} ${h * 0.94} ${w} ${h * 0.86}V${h}H0Z" fill="${C.hillNear}"/>`;
      for (const [fx, fy, s] of [[0.06, 0.62, 1], [0.1, 0.64, 0.8], [0.58, 0.6, 0.9], [0.68, 0.72, 1.1], [0.74, 0.73, 0.8], [0.92, 0.88, 1.2], [0.48, 0.92, 1], [0.04, 0.9, 0.9]]) {
        const x = w * fx, y = h * fy, t = m * 0.05 * s;
        o += `<rect x="${x - t * 0.08}" y="${y - t * 0.5}" width="${t * 0.16}" height="${t * 0.55}" fill="${C.trunk}"/><circle cx="${x}" cy="${y - t * 0.75}" r="${t * 0.42}" fill="${C.tree}" stroke="${C.ink}" stroke-width="${Math.max(0.6, t * 0.03)}"/>`;
      }
      for (let i = 0; i < 4; i++) { const x = w * (0.25 + i * 0.05), y = h * (0.2 + (i % 2) * 0.03), s = m * 0.015; o += `<path d="M${x - s} ${y}q${s / 2} ${-s * 0.6} ${s} 0q${s / 2} ${-s * 0.6} ${s} 0" fill="none" stroke="${C.ink}" stroke-width="${Math.max(1, s * 0.18)}" stroke-linecap="round"/>`; }
      // Three balloons; the big one carries the reward.
      const R = Math.min(w * 0.2, h * 0.22), bx = w * 0.5, by = h * 0.34;
      o += balloon(w * 0.17, h * 0.3, R * 0.42, ['#3b82f6', '#ffffff'], 'bwClip1') + balloon(w * 0.84, h * 0.55, R * 0.5, ['#ec4899', '#fde047'], 'bwClip2');
      o += `<g class="bw-float">${balloon(bx, by, R, ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7'], 'bwClip0')}`;
      const basketBot = by + R * 1.22 + R * 0.24 + R * 0.26;
      const bw = Math.min(w * 0.84, Math.max(R * 3, w * 0.5)), bh = clamp(Math.min(R * 0.6, h - basketBot - h * 0.05), 18, 150), byy = basketBot + Math.max(6, R * 0.18);
      // (Too small for the finish line's words, it stays away: the shell's own banner has them.)
      const said = K.textSVG(K.reward(), bx, byy + bh * 0.56, bw * 0.88, bh * 0.7, { fill: C.bannerText, maxSize: bh * 0.52, lines: 2 });
      G.banner = { x: bx, y: byy + bh / 2, w: bw, h: bh, said: !!said };
      o += `<g id="bwBanner" style="display:none"><g id="bwBannerIn">
        <path d="M${bx - R * 0.12} ${basketBot}L${bx - bw * 0.36} ${byy}M${bx + R * 0.12} ${basketBot}L${bx + bw * 0.36} ${byy}" stroke="${C.ink}" stroke-width="${Math.max(1, R * 0.025)}"/>
        <rect x="${bx - bw / 2}" y="${byy}" width="${bw}" height="${bh}" rx="${bh * 0.14}" fill="${C.banner}" stroke="${C.ink}" stroke-width="${Math.max(1.5, bh * 0.04)}"/>
        <rect x="${bx - bw / 2}" y="${byy}" width="${bw}" height="${Math.max(3, bh * 0.12)}" rx="${bh * 0.06}" fill="${C.ribbon}"/>
        ${said}</g></g></g>`;
      return o;
    }

    function crinkleD(cx, cy, r, seed) {
      const rnd = K.rng(seed);
      let d = '';
      for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI * 2, rr = r * (0.88 + rnd() * 0.22); d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rr).toFixed(1) + ' ' + (cy + Math.sin(a) * rr).toFixed(1); }
      d += `M${(cx - r * 0.45).toFixed(1)} ${(cy + r * 0.2).toFixed(1)}q${(r * 0.4).toFixed(1)} ${(-r * 0.15).toFixed(1)} ${(r * 0.8).toFixed(1)} ${(r * 0.05).toFixed(1)}`;
      return d;
    }
    function bubbleSVG(i, gold) {
      const c = G.cells[i], r = G.br, x = c.cx, y = c.cy;
      return `<g id="bwB${i}" class="${gold ? 'bw-gold' : ''}">
        <circle cx="${x + r * 0.1}" cy="${y + r * 0.14}" r="${r * 1.02}" fill="#000" opacity="${K.dark ? 0.35 : 0.12}"/>
        <circle cx="${x}" cy="${y}" r="${r}" fill="url(#${gold ? 'bwGoldG' : 'bwDome'})" stroke="${gold ? '#a86b00' : C.dome3}" stroke-width="${Math.max(1, r * 0.06)}"/>
        <ellipse cx="${x - r * 0.34}" cy="${y - r * 0.38}" rx="${r * 0.3}" ry="${r * 0.18}" transform="rotate(-35 ${x - r * 0.34} ${y - r * 0.38})" fill="#fff" opacity="0.95"/>
        <circle cx="${x + r * 0.38}" cy="${y + r * 0.34}" r="${r * 0.08}" fill="#fff" opacity="0.8"/>
        ${gold ? `<path d="${K.star(x, y + r * 0.05, r * 0.42)}" fill="#fff6c8" stroke="#a86b00" stroke-width="${Math.max(0.8, r * 0.04)}" stroke-linejoin="round"/>` : ''}
      </g>`;
    }

    function build(w, h) {
      G = geo(w, h);
      C = K.dark ? PAL.dark : PAL.light;
      const { cells, ch, br } = G;
      let holes = '', crinkles = '', bubbles = '';
      for (let i = 0; i < G.n; i++) {
        const c = cells[i];
        holes += `<rect id="bwH${i}" x="${c.x - 0.5}" y="${c.y - 0.5}" width="${c.w + 1}" height="${ch + 1}" fill="#000" opacity="0"/>`;
        crinkles += `<path id="bwK${i}" d="${crinkleD(c.cx, c.cy, br, 50 + i)}" fill="none" stroke="${C.crinkle}" stroke-width="${Math.max(1, br * 0.05)}" stroke-linejoin="round" opacity="0"/>`;
      }
      const o = `<defs>
        <radialGradient id="bwDome" cx="0.38" cy="0.35" r="0.75"><stop offset="0" stop-color="${C.dome1}"/><stop offset="0.6" stop-color="${C.dome2}"/><stop offset="1" stop-color="${C.dome3}"/></radialGradient>
        <radialGradient id="bwGoldG" cx="0.38" cy="0.35" r="0.75"><stop offset="0" stop-color="#fff3b0"/><stop offset="0.55" stop-color="#ffc727"/><stop offset="1" stop-color="#d48a00"/></radialGradient>
        <linearGradient id="bwSheenG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.5" stop-color="#fff" stop-opacity="${K.dark ? 0.12 : 0.35}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
        <mask id="bwMask" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#fff"/>${holes}</mask>
      </defs>
      <g id="bwPic">${pictureSVG()}</g>
      <g id="bwFilm"><g id="bwFilmIn">
        <rect width="${w}" height="${h}" fill="${C.film}" mask="url(#bwMask)"/>
        <g mask="url(#bwMask)"><g class="bw-sheen" style="--sw:${(w * 1.9).toFixed(0)}px"><rect x="${-w * 0.5}" y="0" width="${w * 0.4}" height="${h}" fill="url(#bwSheenG)" transform="skewX(-20)"/></g></g>
        <g>${crinkles}</g><g id="bwBubbles"></g>
      </g></g>
      <g id="bwBall" style="display:none"></g>`;
      K.stage.innerHTML = `<svg viewBox="0 0 ${w} ${h}" xmlns="${K.SVGNS}" aria-hidden="true">${o}</svg>`;
      drawBubbles();
    }
    function goldCell() {
      if (!tapMode()) return G.order[G.n - 1];
      const left = unpopped();
      return left.length === 1 ? left[0] : -1;
    }
    function unpopped() { const s = new Set(seq); return G.cells.map((_, i) => i).filter(i => !s.has(i)); }
    function drawBubbles() {
      const s = new Set(seq), gold = goldCell();
      let b = '';
      for (let i = 0; i < G.n; i++) if (!s.has(i)) b += bubbleSVG(i, i === gold);
      $('bwBubbles').innerHTML = b;
    }
    // The first `at` bubbles to pop: the ones picked, then the rest in order.
    function first(at) {
      const all = tapMode() ? tapped.filter(i => i < G.n) : [], s = new Set(all);
      return all.concat(G.order.filter(i => !s.has(i))).slice(0, at);
    }
    const syncSeq = at => { seq = first(at); };
    function readTapped() {
      const k = api.kept(), l = k.run === K.seed(9) && Array.isArray(k.seq) ? k.seq : [];
      tapped = [...new Set(l.filter(i => Number.isInteger(i) && i >= 0 && i < K.goal))];
    }
    function show(v) {
      syncSeq(Math.round(v));
      const s = new Set(seq);
      for (let i = 0; i < G.n; i++) { set($('bwH' + i), { opacity: s.has(i) ? 1 : 0 }); set($('bwK' + i), { opacity: s.has(i) ? 1 : 0 }); }
      drawBubbles();
    }

    async function pop(c, i, big) {
      const b = $('bwB' + i), cell = G.cells[i], r = G.br;
      if (b && !K.reduce) {
        await c.tween(90, e => set(b, { transform: `translate(${cell.cx} ${cell.cy}) scale(${1 + 0.18 * e} ${1 - 0.16 * e}) translate(${-cell.cx} ${-cell.cy})` }), E.out);
      }
      K.sfx.pop();
      if (b) b.remove();
      seq.push(i);
      if (!K.reduce) {
        K.burst(cell.cx, cell.cy, big ? 30 : 8, { shape: big ? 'star' : 'shard', colors: big ? ['#ffd23f', '#fff4c4', '#ffb703'] : ['#ffffff', '#dbeafe', '#bfdbfe'], speed: r * (big ? 14 : 8), spread: 6.3, g: r * 8, size: Math.max(3, r * (big ? 0.4 : 0.22)), life: big ? 1.2 : 0.55, sway: 0, extra: () => ({ edge: '#a86b00' }) });
        const ring = el('circle', { cx: cell.cx, cy: cell.cy, r: r, fill: 'none', stroke: big ? '#ffd23f' : '#fff', 'stroke-width': Math.max(1.5, r * 0.12) }, K.stage.querySelector('svg'));
        c.tween(320, e => set(ring, { r: r * (1 + 0.8 * e), opacity: 1 - e }), E.out).then(() => ring.remove(), () => ring.remove());
      }
      await c.tween(260, e => { set($('bwH' + i), { opacity: e }); set($('bwK' + i), { opacity: e }); }, E.out);
    }
    async function step(from, to, c, last, back) {
      if (back) { show(to); return; }
      await pop(c, first(to)[to - 1], to === K.goal);
      if (!last) drawBubbles();   // the last one left turns gold
    }

    async function payoff(c) {
      const { w, h, m } = G;
      // The wrap balls up and flies off.
      K.sfx.sparkle();
      const film = $('bwFilmIn');
      const cx = w / 2, cy = h / 2;
      await c.wait(250);
      K.sfx.whoosh(0.6);
      await c.tween(650, e => set(film, { transform: `translate(${cx} ${cy}) rotate(${-90 * e}) scale(${Math.max(0.04, 1 - e * 0.95)}) translate(${-cx} ${-cy})`, opacity: 1 - e * 0.3 }), E.in2);
      $('bwFilm').style.display = 'none';
      const ball = $('bwBall'), br = m * 0.07;
      ball.style.display = '';
      ball.innerHTML = `<g id="bwBallIn"><path d="${crinkleD(0, 0, br, 3)}" fill="${C.dome2}" stroke="${C.dome3}" stroke-width="${Math.max(1, br * 0.06)}" stroke-linejoin="round"/>
        <path d="${crinkleD(br * 0.1, br * 0.05, br * 0.6, 4)}" fill="none" stroke="#fff" stroke-width="${Math.max(1, br * 0.05)}" opacity="0.8"/><circle cx="${-br * 0.35}" cy="${-br * 0.35}" r="${br * 0.15}" fill="#fff" opacity="0.9"/></g>`;
      const bin = $('bwBallIn');
      await c.tween(800, e => {
        const x = lerp(cx, w + br * 2, e), y = cy - Math.sin(Math.PI * e * 0.9) * h * 0.3 + e * e * h * 0.4;
        set(bin, { transform: `translate(${x} ${y}) rotate(${e * 540})` });
      }, E.linear);
      ball.style.display = 'none';
      // The whole picture, and the reward on the big balloon.
      K.sfx.fanfare();
      const bn = $('bwBanner'), bi = $('bwBannerIn'), b = G.banner;
      if (b.said) bn.style.display = '';
      await c.tween(600, e => set(bi, { transform: `translate(${b.x} ${b.y - b.h}) scale(${Math.max(0.01, e)}) translate(${-b.x} ${-(b.y - b.h)})` }), E.back);
      K.burst(w / 2, h * 0.3, 70, { speed: h * 1.2, spread: 2.4, size: Math.max(6, m * 0.02), life: 3, g: h * 1.2 });
    }

    function final() {
      $('bwFilm').style.display = 'none';
      $('bwBall').style.display = 'none';
      $('bwBanner').style.display = G.banner.said ? '' : 'none'; set($('bwBannerIn'), { transform: '' });
      if (K.reduce && !K.FX.parts.length) K.burst(G.w / 2, G.h * 0.3, 50, { speed: G.h * 1.2, spread: 2.4, size: Math.max(6, G.m * 0.02), g: G.h * 1.2, stillT: 0.35 });
    }

    // Where the teacher taps: that bubble, or the nearest one left. The gold bubble waits for last.
    function tapAt(e) {
      if (!tapMode() || K.at >= K.goal) return false;
      const r = K.stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      const was = first(K.at), s = new Set(was);
      let best = -1, bd = Infinity;
      for (let i = 0; i < G.n; i++) { if (s.has(i)) continue; const c = G.cells[i], d = Math.hypot(c.cx - x, c.cy - y); if (d < bd) { bd = d; best = i; } }
      if (best >= 0) { tapped = was.concat(best); api.keep({ run: K.seed(9), seq: tapped }, true); }   // (saved with the step it makes)
      return false;
    }

    return Object.assign(K.mode({
      round: readTapped, build, show, step, payoff, final, tapAt,
      rewardBox: () => ({ x: G.w * 0.05, y: G.banner.y - G.banner.h / 2, w: G.w * 0.9, h: G.banner.h }),
      state: () => ({ popped: seq })
    }), { kept: readTapped });
  }
});
