/*
 * Carrot patch: a carrot grows down through the soil of a see-through planter toward a gold line. At the goal the
 * class bunny yanks it up, takes a bite, and a sign pops up with the finish line. Every carrot the class has pulled
 * stays on the windowsill, with what it earned.
 */
Carrots.mode({
  key: 'carrot-patch',
  again: 'carrotPatch.again',
  css: `
    .cp-spin { animation: cpSpin 40s linear infinite; transform-box: fill-box; transform-origin: center; }
    @keyframes cpSpin { to { transform: rotate(360deg); } }
    .cp-drift { animation: cpDrift 14s ease-in-out infinite alternate; }
    @keyframes cpDrift { from { transform: translateX(-12px); } to { transform: translateX(14px); } }
    .cp-twinkle { animation: cpTwinkle 3s ease-in-out infinite; }
    @keyframes cpTwinkle { 50% { opacity: 0.25; } }
    .cp-worm { animation: cpWorm 2.4s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
    @keyframes cpWorm { 50% { transform: translateX(4px) scaleX(0.86); } }
    .cp-sway { animation: cpSway 3.6s ease-in-out infinite; transform-box: fill-box; transform-origin: 50% 100%; }
    @keyframes cpSway { 50% { transform: rotate(2.5deg); } }
    .cp-blink { animation: cpBlink 4.6s infinite; transform-box: fill-box; transform-origin: center; }
    @keyframes cpBlink { 0%, 93%, 100% { transform: scaleY(1); } 95.5% { transform: scaleY(0.12); } }
    .cp-nose { animation: cpNose 1.8s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
    @keyframes cpNose { 0%, 70%, 100% { transform: none; } 78% { transform: translateY(-0.8px) scale(1.12); } 86% { transform: none; } }
    .cp-near .cp-hop { animation: cpHop 0.62s ease-in-out infinite; transform-box: fill-box; transform-origin: 50% 100%; }
    @keyframes cpHop { 0%, 100% { transform: none; } 15% { transform: scale(1.06, 0.92); } 50% { transform: translateY(-14%) scale(0.96, 1.05); } 85% { transform: scale(1.04, 0.95); } }
    .cp-near #cpExcite { animation: cpPulse 0.62s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
    @keyframes cpPulse { 50% { transform: scale(1.25); } }
    /* The bunny sits where ‹ usually is, so ‹ is at the top left, inside the window's frame. */
    #win #back { left: calc(var(--btn-gap) * .6 + var(--cp-frame, 0px)); bottom: auto; top: max(calc(var(--btn-gap) * .6 + var(--cp-frame, 0px)), var(--cr-t, 0px)); }
  `,
  html: '',
  start(api) {
    'use strict';
    const K = api.kit(), { t } = api;
    const { set, $, lerp, clamp, E } = K;
    let G = null, C = null;
    // The windowsill: a carrot for each goal the class reached, with its finish line. Kept: { sill: [{ key } or { words }] },
    // the last 12. A ready-made one is kept by its key, so it shows in this window's language.
    const SILL = 12, LINES = self.CARROTS_LIST.rewardBy;
    let sill = [];
    function readSill() {
      const l = api.kept().sill;
      sill = (Array.isArray(l) ? l : []).filter(x => x && (typeof x.key === 'string' && Object.hasOwn(LINES, x.key) || typeof x.words === 'string' && x.words.trim()))
        .slice(-SILL).map(x => (typeof x.words === 'string' ? { words: x.words.slice(0, 60).trim() } : { key: x.key }));
    }

    const PAL = {
      light: {
        sky1: '#a9dcf7', sky2: '#e6f6fd', hillA: '#a7d98a', hillB: '#86c96b', far: '#cfe9c1', sun: '#ffd23f', sunRay: 'rgba(255,210,63,0.35)',
        cloud: '#ffffff', frame: '#f5efe4', frameLine: '#d8cdbb', sill: '#e7b47c', sillTop: '#f1c592', sillFront: '#c98d52', sillText: '#5b391c',
        wood: '#c98c52', woodHi: '#dda46a', woodDark: '#9c6532', glass: 'rgba(255,255,255,0.28)', glassEdge: 'rgba(255,255,255,0.6)',
        soil1: '#8a5632', soil2: '#774827', soil3: '#643a1f', soilTop: '#5a321a', pebble: '#b49270', hole: '#3a2010', worm: '#f4a0a8',
        carrot: '#f47b20', carrotHi: '#ffad5e', carrotDark: '#d25c0c', leaf: '#35ad52', leafDark: '#1f7f3a', ink: '#3b2516',
        gold: '#f6b400', goldHi: '#ffe38a', tick: 'rgba(255,255,255,0.75)', bunny: '#fffaf4', bunnyLine: '#7d6a59', earIn: '#f7a5b8',
        sign: '#ecc792', signLine: '#b8854d', signText: '#3b2516'
      },
      dark: {
        sky1: '#101a33', sky2: '#22345a', hillA: '#27463a', hillB: '#1e3a2f', far: '#2b3f4a', sun: '#f3efd6', sunRay: 'rgba(243,239,214,0.10)',
        cloud: '#3a4a6b', frame: '#3b3b42', frameLine: '#2a2a30', sill: '#87593a', sillTop: '#9a6a46', sillFront: '#6c4429', sillText: '#f6e3cc',
        wood: '#8e5c34', woodHi: '#a36f43', woodDark: '#6a4224', glass: 'rgba(255,255,255,0.10)', glassEdge: 'rgba(255,255,255,0.28)',
        soil1: '#5a3820', soil2: '#4d2f1a', soil3: '#422815', soilTop: '#3a2210', pebble: '#7d6248', hole: '#1e1007', worm: '#d98892',
        carrot: '#f4781c', carrotHi: '#ffa552', carrotDark: '#c9560a', leaf: '#3cb35a', leafDark: '#1d7536', ink: '#1f140b',
        gold: '#ffc21a', goldHi: '#fff0a8', tick: 'rgba(255,255,255,0.55)', bunny: '#fbf5ec', bunnyLine: '#6b5a4b', earIn: '#ee98ad',
        sign: '#dfb57c', signLine: '#a77a43', signText: '#2b1a0d'
      }
    };

    // ---------- geometry for this window
    function geo(w, h) {
      const m = Math.min(w, h);
      const fw = clamp(m * 0.022, 3, 16);
      const sillH = clamp(h * 0.085, 10, 72);
      const sy = h - sillH;
      const tall = h > w * 1.25;
      const yb = h * (tall ? 0.42 : 0.36);
      const bh = sy - yb;
      const bw = clamp(Math.min(w * (tall ? 0.64 : 0.46), bh * 1.0), Math.min(60, w * 0.6), w * 0.7);
      const bx = w / 2 - bw / 2;
      const post = Math.max(3, bw * 0.065);
      const rim = Math.max(3, bh * 0.045);
      const ys = yb + bh * 0.13;
      const bottomRail = Math.max(3, bh * 0.06);
      const soilBot = sy - bottomRail;
      const goalY = soilBot - (soilBot - ys) * 0.1;
      const L = goalY - ys;
      const cx = w / 2;
      const cwMax = Math.min(bw * 0.24, L * 0.32);
      const lmax = Math.min(bh * 0.34, ys - fw - h * 0.05);
      const sideL = bx - fw, sideR = w - fw - (bx + bw);
      const BH = clamp(Math.max(Math.min(bh * 0.62, sideL * 1.35), Math.min(bh * 0.42, w * 0.32)), 18, 400);
      const bunX = clamp(bx - BH * 0.36, fw + BH * 0.33, bx + BH * 0.1);
      return { w, h, m, fw, sillH, sy, tall, yb, bh, bw, bx, post, rim, ys, soilBot, goalY, L, cx, cwMax, lmax, sideL, sideR, BH, bunX };
    }

    // ---------- shapes
    function carrotD(cw, len) {
      const r = cw / 2;
      return `M${-r} 0C${-r} ${-cw * 0.42} ${r} ${-cw * 0.42} ${r} 0C${r * 1.04} ${len * 0.34} ${r * 0.36} ${len * 0.8} 0 ${len}C${-r * 0.36} ${len * 0.8} ${-r * 1.04} ${len * 0.34} ${-r} 0Z`;
    }
    function hw(cw, len, y) { return cw / 2 * Math.pow(Math.max(0, 1 - y / len), 0.72); }
    function ridgesD(cw, len) {
      if (len < cw * 0.8) return '';
      let d = '';
      const n = clamp(Math.round(len / (cw * 0.5)), 2, 14);
      for (let i = 1; i <= n; i++) {
        const y = len * (i / (n + 1)) * 0.9, r = hw(cw, len, y), s = i % 2 ? 1 : -1;
        const x1 = s * r * 0.96, x2 = s * r * 0.28;
        d += `M${x1.toFixed(1)} ${y.toFixed(1)}Q${((x1 + x2) / 2).toFixed(1)} ${(y + cw * 0.07).toFixed(1)} ${x2.toFixed(1)} ${(y + cw * 0.03).toFixed(1)}`;
      }
      return d;
    }
    function hairsD(cw, len) {
      if (len < cw * 1.5) return '';
      let d = '';
      for (const [f, s] of [[0.32, 1], [0.5, -1], [0.66, 1], [0.8, -1]]) {
        const y = len * f, r = hw(cw, len, y);
        d += `M${(s * r).toFixed(1)} ${y.toFixed(1)}l${(s * cw * 0.22).toFixed(1)} ${(cw * 0.1).toFixed(1)}`;
      }
      return d;
    }
    function ell(cx, cy, rx, ry, a) {
      const c = Math.cos(a), s = Math.sin(a), deg = a * 180 / Math.PI;
      const x1 = cx + rx * c, y1 = cy + rx * s, x2 = cx - rx * c, y2 = cy - rx * s;
      return `M${x1.toFixed(1)} ${y1.toFixed(1)}A${rx.toFixed(1)} ${ry.toFixed(1)} ${deg.toFixed(1)} 1 0 ${x2.toFixed(1)} ${y2.toFixed(1)}A${rx.toFixed(1)} ${ry.toFixed(1)} ${deg.toFixed(1)} 1 0 ${x1.toFixed(1)} ${y1.toFixed(1)}Z`;
    }
    // Feathery carrot tops: nf fronds of length fl, fanned around straight up.
    function leavesD(nf, fl) {
      let stems = '', lobes = '';
      for (let i = 0; i < nf; i++) {
        const spread = nf === 1 ? 0 : lerp(-0.62, 0.62, i / (nf - 1));
        const len = fl * (0.82 + 0.18 * Math.cos(i * 2.1));
        const a = -Math.PI / 2 + spread;
        const tx = Math.cos(a) * len, ty = Math.sin(a) * len;
        const qx = tx * 0.35 - spread * len * 0.18, qy = ty * 0.55;
        stems += `M0 0Q${qx.toFixed(1)} ${qy.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}`;
        const k = 5;
        for (let j = 0; j <= k; j++) {
          const t = 0.38 + 0.62 * j / k;
          const px = 2 * (1 - t) * t * qx + t * t * tx, py = 2 * (1 - t) * t * qy + t * t * ty;
          const dx = 2 * (1 - t) * qx + 2 * t * (tx - qx), dy = 2 * (1 - t) * qy + 2 * t * (ty - qy);
          const ang = Math.atan2(dy, dx), size = fl * 0.13 * (1.15 - 0.55 * t);
          if (j === k) { lobes += ell(px, py, size * 1.1, size * 0.55, ang); continue; }
          for (const sgn of [-1, 1]) {
            const la = ang + sgn * 0.9;
            lobes += ell(px + Math.cos(la) * size * 0.8, py + Math.sin(la) * size * 0.8, size, size * 0.42, la);
          }
        }
      }
      return { stems, lobes };
    }
    // Carrot state at progress v (0..goal).
    function carrotAt(v) {
      const p = clamp(v / K.goal, 0, 1);
      const len = Math.max(G.L * 0.06, G.L * p);
      const cw = G.cwMax * (0.34 + 0.66 * Math.sqrt(p));
      const nf = 2 + Math.round(3 * Math.min(1, p * 1.4));
      const fl = lerp(G.lmax * 0.28, G.lmax, Math.sqrt(p));
      return { p, len, cw, nf, fl };
    }

    // A bunny bite: three round nibbles in the side, near the tip.
    function biteCircles(cw, len, k) {
      const y = len * 0.62, x = hw(cw, len, y) * 1.1, r = cw * 0.2 * k;
      return `<circle cx="${x}" cy="${y}" r="${r}" fill="#000"/><circle cx="${x * 0.98}" cy="${y + cw * 0.24}" r="${r * 0.9}" fill="#000"/><circle cx="${x * 1.02}" cy="${y - cw * 0.23}" r="${r * 0.85}" fill="#000"/>`;
    }
    // A complete carrot, for the sill and the bunny's paws.
    function carrotSVG(id, cw, len, fl, bitten) {
      const lv = leavesD(4, fl);
      const r = cw / 2;
      const bite = bitten ? `<mask id="${id}m" maskUnits="userSpaceOnUse" x="${-cw * 2}" y="${-fl * 2}" width="${cw * 4}" height="${len + fl * 3}">
        <rect x="${-cw * 2}" y="${-fl * 2}" width="${cw * 4}" height="${len + fl * 3}" fill="#fff"/>
        ${biteCircles(cw, len, 1)}</mask>` : '';
      return `${bite}<g class="cp-leaves"><path d="${lv.stems}" fill="none" stroke="${C.leafDark}" stroke-width="${Math.max(1, cw * 0.07)}" stroke-linecap="round"/>
        <path d="${lv.lobes}" fill="${C.leaf}" stroke="${C.leafDark}" stroke-width="${Math.max(0.6, cw * 0.035)}"/></g>
        <g ${bitten ? `mask="url(#${id}m)"` : ''}><path d="${carrotD(cw, len)}" fill="url(#cpGrad)" stroke="${C.ink}" stroke-width="${Math.max(1, cw * 0.06)}" stroke-linejoin="round"/>
        <path d="${ridgesD(cw, len)}" fill="none" stroke="${C.carrotDark}" stroke-width="${Math.max(0.8, cw * 0.05)}" stroke-linecap="round"/></g>`;
    }

    // The bunny, 100 units tall, sitting with its bottom centre at 0,0 and facing right.
    function bunnySVG() {
      const L = C.bunnyLine, F = C.bunny, sw = 2.4;
      return `<g class="cp-hop"><g id="cpBunBody">
        <circle cx="-31" cy="-19" r="9.5" fill="${F}" stroke="${L}" stroke-width="${sw}"/>
        <g id="cpEarB" class="cp-ear"><ellipse cx="5" cy="-89" rx="7" ry="21" fill="${F}" stroke="${L}" stroke-width="${sw}"/><ellipse cx="5" cy="-89" rx="3.6" ry="15" fill="${C.earIn}"/></g>
        <path d="M-35 -1C-42 -30 -22 -52 2 -50C24 -48 33 -27 27 -1Z" fill="${F}" stroke="${L}" stroke-width="${sw}" stroke-linejoin="round"/>
        <ellipse cx="11" cy="-4" rx="17" ry="6" fill="${F}" stroke="${L}" stroke-width="${sw}"/>
        <circle cx="16" cy="-61" r="20" fill="${F}" stroke="${L}" stroke-width="${sw}"/>
        <g id="cpEarF" class="cp-ear"><ellipse cx="17" cy="-92" rx="7.5" ry="22" fill="${F}" stroke="${L}" stroke-width="${sw}"/><ellipse cx="17" cy="-92" rx="3.9" ry="16" fill="${C.earIn}"/></g>
        <g class="cp-blink"><ellipse id="cpEye" cx="25" cy="-64" rx="3.5" ry="4.2" fill="#2a1d14"/><circle cx="26.3" cy="-65.6" r="1.35" fill="#fff"/></g>
        <ellipse id="cpCheek" cx="27" cy="-52.5" rx="5.6" ry="3.4" fill="${C.earIn}" opacity="0.6"/>
        <path class="cp-nose" d="M33.5 -59.5l3.4 1.8-3.4 2.2Z" fill="#ef7f97" stroke="#c45d74" stroke-width="0.8" stroke-linejoin="round"/>
        <path d="M34 -55q-1 3.5-4.5 2.4" fill="none" stroke="${L}" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M31 -56.5l9 -2.5M31.5 -55l9.5 0.6" fill="none" stroke="${L}" stroke-width="0.9" stroke-linecap="round" opacity="0.8"/>
        <ellipse id="cpPaw" cx="22" cy="-18" rx="7" ry="5.4" fill="${F}" stroke="${L}" stroke-width="${sw}"/>
      </g>
      <g id="cpExcite" opacity="0" stroke="${C.gold}" stroke-width="3.2" stroke-linecap="round"><path d="M36 -86l6 -7M42 -75l9 -3M29 -92l1 -9"/></g></g>`;
    }

    function build(w, h) {
      G = geo(w, h);
      C = K.dark ? PAL.dark : PAL.light;
      document.getElementById('win').style.setProperty('--cp-frame', G.fw + 'px');
      const { fw, sy, sillH, yb, bh, bw, bx, post, rim, ys, soilBot, goalY, L, cx } = G;
      const rnd = K.rng(7);
      const gx0 = bx + post, gx1 = bx + bw - post;
      // Outside: sky, far hills, the sun or moon, and clouds.
      let sky = `<defs>
        <linearGradient id="cpSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.sky1}"/><stop offset="1" stop-color="${C.sky2}"/></linearGradient>
        <linearGradient id="cpGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.carrotDark}"/><stop offset="0.3" stop-color="${C.carrotHi}"/><stop offset="0.62" stop-color="${C.carrot}"/><stop offset="1" stop-color="${C.carrotDark}"/></linearGradient>
        <linearGradient id="cpGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.goldHi}"/><stop offset="0.5" stop-color="${C.gold}"/><stop offset="1" stop-color="#d08a00"/></linearGradient>
        <filter id="cpGlow" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="${Math.max(1.5, L * 0.012)}"/></filter>
        <clipPath id="cpGlass"><rect x="${gx0}" y="${yb + rim}" width="${gx1 - gx0}" height="${soilBot - yb - rim}"/></clipPath>
        <mask id="cpBite" maskUnits="userSpaceOnUse" x="-2000" y="-2000" width="4000" height="4000"><rect x="-2000" y="-2000" width="4000" height="4000" fill="#fff"/><g id="cpBiteHoles" fill="#000"></g></mask>
      </defs>
      <rect width="${w}" height="${h}" fill="url(#cpSky)"/>`;
      const sunR = clamp(G.m * 0.075, 8, 70), sunX = w - fw - sunR * 1.8, sunY = fw + sunR * 1.6;
      if (K.dark) {
        for (let i = 0; i < 26; i++) {
          const x = fw + rnd() * (w - 2 * fw), y = fw + rnd() * (sy * 0.55);
          sky += `<circle class="cp-twinkle" style="animation-delay:${(rnd() * 3).toFixed(2)}s" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.6 + rnd() * 1.2) * Math.max(1, G.m / 400)}" fill="#fff7c2"/>`;
        }
        sky += `<circle cx="${sunX}" cy="${sunY}" r="${sunR * 1.5}" fill="${C.sunRay}"/><circle cx="${sunX}" cy="${sunY}" r="${sunR}" fill="${C.sun}"/>
          <circle cx="${sunX + sunR * 0.35}" cy="${sunY - sunR * 0.2}" r="${sunR * 0.82}" fill="${C.sky1}" opacity="0.92"/>`;
      } else {
        let rays = '';
        for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; rays += `M${(Math.cos(a) * sunR * 1.25).toFixed(1)} ${(Math.sin(a) * sunR * 1.25).toFixed(1)}L${(Math.cos(a) * sunR * 1.7).toFixed(1)} ${(Math.sin(a) * sunR * 1.7).toFixed(1)}`; }
        sky += `<g transform="translate(${sunX} ${sunY})"><g class="cp-spin"><path d="${rays}" stroke="${C.sun}" stroke-width="${sunR * 0.16}" stroke-linecap="round"/></g>
          <circle r="${sunR}" fill="${C.sun}" stroke="#f0a800" stroke-width="${sunR * 0.06}"/></g>`;
      }
      const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="cp-drift"><path d="M-40 10C-52 10 -52 -6 -40 -6C-40 -22 -18 -24 -12 -12C-6 -26 18 -26 22 -8C36 -12 44 4 32 10Z" fill="${C.cloud}" opacity="${K.dark ? 0.6 : 0.95}"/></g></g>`;
      sky += cloud(w * 0.2, h * 0.12, G.m / 260) + cloud(w * 0.62, h * 0.2, G.m / 380);
      // Far hills behind the sill.
      const hy = sy - bh * 0.32;
      sky += `<path d="M0 ${hy + bh * 0.06}C${w * 0.2} ${hy - bh * 0.1} ${w * 0.35} ${hy + bh * 0.04} ${w * 0.55} ${hy - bh * 0.04}S${w * 0.85} ${hy - bh * 0.12} ${w} ${hy}V${sy}H0Z" fill="${C.far}"/>
        <path d="M0 ${hy + bh * 0.2}C${w * 0.25} ${hy + bh * 0.05} ${w * 0.5} ${hy + bh * 0.24} ${w * 0.75} ${hy + bh * 0.1}S${w} ${hy + bh * 0.16} ${w} ${hy + bh * 0.16}V${sy}H0Z" fill="${C.hillA}"/>`;
      // The window frame around the view.
      const frame = `<path d="M0 0H${w}V${h}H0Z M${fw} ${fw}V${sy}H${w - fw}V${fw}Z" fill="${C.frame}" fill-rule="evenodd"/>
        <rect x="${fw}" y="${fw}" width="${w - 2 * fw}" height="${sy - fw}" fill="none" stroke="${C.frameLine}" stroke-width="${Math.max(1, fw * 0.25)}"/>`;
      // The sill: top surface and front, with the names of past carrots.
      const sillSVG = `<rect x="0" y="${sy}" width="${w}" height="${sillH}" fill="${C.sillFront}"/>
        <rect x="0" y="${sy}" width="${w}" height="${sillH * 0.34}" fill="${C.sillTop}"/>
        <rect x="0" y="${sy + sillH * 0.34}" width="${w}" height="${Math.max(1, sillH * 0.05)}" fill="rgba(0,0,0,0.12)"/>`;
      // Soil, through the glass.
      const sh = soilBot - ys;
      let soil = `<g clip-path="url(#cpGlass)"><rect x="${gx0}" y="${ys}" width="${gx1 - gx0}" height="${sh + 2}" fill="${C.soil1}"/>
        <path d="M${gx0} ${ys + sh * 0.36}C${gx0 + bw * 0.3} ${ys + sh * 0.3} ${gx0 + bw * 0.55} ${ys + sh * 0.42} ${gx1} ${ys + sh * 0.34}V${soilBot + 2}H${gx0}Z" fill="${C.soil2}"/>
        <path d="M${gx0} ${ys + sh * 0.72}C${gx0 + bw * 0.25} ${ys + sh * 0.66} ${gx0 + bw * 0.6} ${ys + sh * 0.78} ${gx1} ${ys + sh * 0.7}V${soilBot + 2}H${gx0}Z" fill="${C.soil3}"/>`;
      for (let i = 0; i < 22; i++) {
        const x = gx0 + rnd() * (gx1 - gx0), y = ys + sh * (0.08 + rnd() * 0.9), r = (0.6 + rnd()) * bw * 0.012;
        soil += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(r * 1.4).toFixed(1)}" ry="${r.toFixed(1)}" fill="${C.pebble}" opacity="0.8"/>`;
      }
      if (bw > 120) {
        const wx = gx0 + (gx1 - gx0) * 0.2, wy = ys + sh * 0.84, ws = bw * 0.0026;
        soil += `<g transform="translate(${wx} ${wy}) scale(${ws})"><g class="cp-worm"><path d="M-14 0C-10 -6 -4 6 0 0S10 -6 14 0" fill="none" stroke="${C.worm}" stroke-width="5" stroke-linecap="round"/><circle cx="14.5" cy="-0.5" r="1" fill="#3b2516"/></g></g>`;
      }
      soil += `<path d="M${gx0} ${ys}${Array.from({ length: 12 }, (_, i) => `L${(gx0 + (gx1 - gx0) * (i + 0.5) / 12).toFixed(1)} ${(ys + (i % 2 ? -1 : 1) * bh * 0.008).toFixed(1)}`).join('')}L${gx1} ${ys}" fill="none" stroke="${C.soilTop}" stroke-width="${Math.max(2, bh * 0.016)}" stroke-linejoin="round"/></g>`;
      // The hole the carrot leaves, the reward sign, and the carrot itself (all behind the glass).
      const hole = `<g clip-path="url(#cpGlass)"><path id="cpHole" transform="translate(${cx} ${ys})" fill="${C.hole}" opacity="0"/></g>`;
      const signW = Math.min(w - 2 * fw - 8, Math.max(bw * 1.3, w * 0.4)), signH = clamp(Math.min(yb * 0.62, signW * 0.38), 22, 260);
      const signY = Math.max(fw + 4, yb * 0.5 - signH * 0.55);
      // (Too small for the finish line's words, the sign stays away: the shell's own banner has them.)
      const said = K.textSVG(K.reward(), cx, signY + signH * 0.52, signW - signH * 0.5, signH * 0.72, { fill: C.signText, maxSize: signH * 0.5, lines: 2 });
      G.sign = { w: signW, h: signH, y: signY, said: !!said };
      const nail = Math.max(1.5, signH * 0.04);
      const sign = `<g id="cpSign" style="display:none"><g id="cpSignIn">
        <rect x="${cx - signH * 0.07}" y="${signY + signH * 0.6}" width="${signH * 0.14}" height="${ys - signY - signH * 0.6 + bh * 0.08}" fill="${C.wood}" stroke="${C.ink}" stroke-width="${Math.max(1, signH * 0.025)}"/>
        <rect x="${cx - signW / 2}" y="${signY}" width="${signW}" height="${signH}" rx="${signH * 0.14}" fill="${C.sign}" stroke="${C.ink}" stroke-width="${Math.max(1.5, signH * 0.035)}"/>
        <path d="M${cx - signW * 0.44} ${signY + signH * 0.22}h${signW * 0.18}M${cx + signW * 0.18} ${signY + signH * 0.8}h${signW * 0.22}M${cx - signW * 0.3} ${signY + signH * 0.86}h${signW * 0.1}" stroke="${C.signLine}" stroke-width="${Math.max(1, signH * 0.025)}" stroke-linecap="round"/>
        <circle cx="${cx - signW / 2 + signH * 0.16}" cy="${signY + signH * 0.18}" r="${nail}" fill="${C.signLine}"/><circle cx="${cx + signW / 2 - signH * 0.16}" cy="${signY + signH * 0.18}" r="${nail}" fill="${C.signLine}"/>
        ${said}
      </g></g>`;
      const carrot = `<g id="cpCarrot" transform="translate(${cx} ${ys})"><g class="cp-sway" id="cpLeaves"><path id="cpStems" fill="none" stroke="${C.leafDark}" stroke-linecap="round"/><path id="cpLobes" fill="${C.leaf}" stroke="${C.leafDark}"/></g>
        <g id="cpRoot" mask="url(#cpBite)"><path id="cpBody" fill="url(#cpGrad)" stroke="${C.ink}" stroke-linejoin="round"/><path id="cpRidge" fill="none" stroke="${C.carrotDark}" stroke-linecap="round"/><path id="cpHair" fill="none" stroke="${C.carrotDark}" stroke-linecap="round"/></g></g>`;
      // Glass, the notches, and the gold line.
      let ticks = '';
      const N = K.goal, gap = L / N, every = gap < 4 ? Math.ceil(4 / gap) : 1;
      for (let i = 1; i < N; i += every) {
        const y = ys + gap * i, len = bw * (i % 5 === 0 ? 0.075 : 0.045);
        ticks += `M${gx0} ${y.toFixed(1)}h${len.toFixed(1)}M${gx1} ${y.toFixed(1)}h${(-len).toFixed(1)}`;
      }
      const gh = Math.max(4, L * 0.042);
      const glass = `<rect x="${gx0}" y="${yb + rim}" width="${gx1 - gx0}" height="${soilBot - yb - rim}" fill="${C.glass}"/>
        <path d="M${gx0 + bw * 0.08} ${soilBot}L${gx0 + bw * 0.3} ${yb + rim}H${gx0 + bw * 0.38}L${gx0 + bw * 0.16} ${soilBot}Z" fill="${C.glassEdge}" opacity="0.35"/>
        <path d="${ticks}" stroke="${C.tick}" stroke-width="${Math.max(1, bh * 0.008)}" stroke-linecap="round"/>
        <g id="cpGoal"><rect id="cpGoalGlow" x="${gx0}" y="${goalY - gh}" width="${gx1 - gx0}" height="${gh * 2}" fill="${C.gold}" opacity="${K.dark ? 0.55 : 0.3}" filter="url(#cpGlow)"/>
        <rect x="${gx0}" y="${goalY - gh / 2}" width="${gx1 - gx0}" height="${gh}" fill="url(#cpGold)" stroke="#a86b00" stroke-width="${Math.max(0.8, gh * 0.12)}"/>
        <rect id="cpShine" x="${gx0}" y="${goalY - gh / 2}" width="${bw * 0.18}" height="${gh}" fill="#fff" opacity="0"/></g>`;
      // The planter's wooden frame, in front of the glass.
      const so = Math.max(1.2, bw * 0.012);
      const box = `<g stroke="${C.ink}" stroke-width="${so}" stroke-linejoin="round">
        <rect x="${bx}" y="${yb}" width="${post}" height="${sy - yb}" fill="${C.wood}"/><rect x="${bx + bw - post}" y="${yb}" width="${post}" height="${sy - yb}" fill="${C.wood}"/>
        <rect x="${bx}" y="${soilBot}" width="${bw}" height="${sy - soilBot}" fill="${C.woodDark}"/>
        <rect x="${bx - post * 0.25}" y="${yb}" width="${bw + post * 0.5}" height="${rim}" rx="${rim * 0.3}" fill="${C.woodHi}"/></g>
        <path d="${K.star(bx + bw - post / 2, goalY, Math.max(post * 0.85, 5))}" fill="url(#cpGold)" stroke="#a86b00" stroke-width="${Math.max(0.8, post * 0.08)}" stroke-linejoin="round"/>`;
      // The sill's past carrots, leaning tip-down, with their names on the sill's front.
      const past = `<g id="cpPast">${pastSVG()}</g>`;
      // The bunny.
      const bs = G.BH / 100;
      G.bunS = bs; G.bunHome = { x: G.bunX, y: sy };
      const bunny = `<g id="cpBun" transform="translate(${G.bunX} ${sy}) scale(${bs})">${bunnySVG()}</g>`;
      K.stage.innerHTML = `<svg viewBox="0 0 ${w} ${h}" xmlns="${K.SVGNS}" aria-hidden="true">${sky}${frame}${sillSVG}${soil}${hole}${sign}<g id="cpBehind">${carrot}</g>${glass}${box}${past}${bunny}<g id="cpFront"></g></svg>`;
    }

    function pastSVG() {
      const { sy, sillH, bx, bw, fw, L, w } = G;
      const len = Math.min(G.bh * 0.42, L * 0.5), cw = len * 0.26, fl = len * 0.42;
      const slot = clamp(G.sideR / 3.4, cw * 1.6, cw * 2.6);
      const x0 = bx + bw + G.post * 0.5 + slot * 0.5, x1 = w - fw - slot * 0.5;
      const fits = Math.max(0, Math.floor((x1 - x0) / slot) + 1);
      const show = fits > 0 ? sill.slice(-fits) : [];
      const labelSize = sillH * 0.42;
      let out = '';
      show.forEach((it, i) => {
        const x = x0 + i * slot, tilt = 7;
        out += `<g transform="translate(${x} ${sy - 1}) rotate(${tilt}) translate(0 ${-len})">${carrotSVG('cpPast' + i, cw, len, fl, true)}</g>`;
        const name = (it.key ? t(LINES[it.key].label) : it.words) + ' ';   // (a space more than the finish line, which the kit looks out for)
        if (K.fitText(name, slot * 0.86, sillH * 0.6, { maxSize: labelSize, min: 6, lines: 2, weight: 700, lh: 1.02 }).size >= 9) {
          out += K.textSVG(name, x, sy + sillH * 0.66, slot * 0.86, sillH * 0.6, { cls: 'cp-name', fill: C.sillText, maxSize: labelSize, min: 6, lines: 2, weight: 700, lh: 1.02 });
        }
      });
      return out;
    }
    // At the goal, Again covers the end of the sill. A name it would cover goes.
    function clearNames() {
      const x = G.w - api.againWidth() - clamp(G.m * 0.025, 5, 16) * 2;
      for (const e of K.stage.querySelectorAll('.cp-name')) { const b = e.getBBox(); if (b.x + b.width > x) e.style.display = 'none'; }
    }

    function show(v) {
      const c = carrotAt(v);
      set($('cpBody'), { d: carrotD(c.cw, c.len), 'stroke-width': Math.max(1, c.cw * 0.06) });
      set($('cpRidge'), { d: ridgesD(c.cw, c.len), 'stroke-width': Math.max(0.8, c.cw * 0.05) });
      set($('cpHair'), { d: hairsD(c.cw, c.len), 'stroke-width': Math.max(0.7, c.cw * 0.035) });
      const lv = leavesD(c.nf, c.fl);
      set($('cpStems'), { d: lv.stems, 'stroke-width': Math.max(1, c.fl * 0.035) });
      set($('cpLobes'), { d: lv.lobes, 'stroke-width': Math.max(0.6, c.fl * 0.012) });
      // The bunny watches more closely as the carrot nears the line.
      const p = v / K.goal, near = K.goal - v <= 1.001 && v < K.goal;
      set($('cpEarF'), { transform: p >= 0.5 ? 'rotate(6 17 -72)' : 'rotate(-58 17 -72)' });
      set($('cpEarB'), { transform: p >= 0.5 ? 'rotate(-12 5 -70)' : 'rotate(-30 5 -70)' });
      set($('cpEye'), { ry: near ? 5.2 : p >= 0.5 ? 4.4 : 3.2, rx: near ? 4.2 : 3.5 });
      set($('cpExcite'), { opacity: near ? 1 : 0 });
      K.stage.classList.toggle('cp-near', near);
      // The gold line warms up as the tip gets close.
      set($('cpGoalGlow'), { opacity: (K.dark ? 0.35 : 0.18) + 0.5 * Math.pow(clamp(p, 0, 1), 3) });
    }

    // Grow or shrink one notch. Soil crumbs fall at the tip when it grows.
    async function step(from, to, c, last, back) {
      if (!back && !K.reduce) {
        const tip = G.ys + Math.max(G.L * 0.06, G.L * to / K.goal);
        K.burst(G.cx, tip, 7, { shape: 'clod', colors: [C.soil3, C.soilTop, C.pebble], speed: 160, spread: 3, g: 500, size: Math.max(3, G.bw * 0.022), life: 0.6, sway: 0, scale: 1 });
      }
      await K.glide(c, to, show, back ? 360 : 520, back ? E.out : E.back);
    }

    // The held pose: the tip up at the bunny's mouth, the leaves down across its lap.
    function heldTransform(bun) {
      const c = carrotAt(K.goal), s = (G.BH * 0.6) / c.len, a = -42 * Math.PI / 180;
      const mouth = { x: bun.x + 31 * G.bunS, y: bun.y - 53 * G.bunS };
      return { x: mouth.x - Math.cos(a) * c.len * s, y: mouth.y - Math.sin(a) * c.len * s, r: -132, s };
    }
    function biteHoles(k) {
      const c = carrotAt(K.goal);
      $('cpBiteHoles').innerHTML = biteCircles(c.cw, c.len, k);
    }
    function bunAt(x, y, s, rot) { set($('cpBun'), { transform: `translate(${x} ${y}) rotate(${rot || 0}) scale(${s})` }); }
    function carrotTo(x, y, r, s) { set($('cpCarrot'), { transform: `translate(${x} ${y}) rotate(${r}) scale(${s})` }); }

    async function payoff(c) {
      const { cx, ys, yb, bunX, sy, bunS, L, cwMax } = G;
      K.stage.classList.remove('cp-near');
      set($('cpExcite'), { opacity: 0 });
      // The line shines.
      K.sfx.sparkle();
      const shine = $('cpShine'), gx0 = G.bx + G.post, gw = G.bw - 2 * G.post;
      set(shine, { opacity: 0.85 });
      await c.tween(420, e => set(shine, { x: gx0 + e * (gw - G.bw * 0.18) }), E.inOut);
      set(shine, { opacity: 0 });
      K.burst(cx, G.goalY, 14, { shape: 'star', colors: [C.gold, C.goldHi, '#fff'], speed: 260, spread: 6.2, g: 120, size: Math.max(5, G.bw * 0.035), life: 0.9, sway: 0 });
      // The bunny hops onto the rim, beside the leaves.
      const perch = { x: cx - carrotAt(K.goal).cw * 0.5 - G.BH * 0.3, y: yb };
      const ps = bunS * 0.85;
      set($('cpEarF'), { transform: 'rotate(6 17 -72)' });
      K.sfx.boing();
      await c.tween(520, e => {
        const x = lerp(bunX, perch.x, e), y = lerp(sy, perch.y, e) - Math.sin(Math.PI * e) * G.bh * 0.45;
        bunAt(x, y, lerp(bunS, ps, e));
      }, E.linear);
      // Two tugs.
      for (let i = 0; i < 2; i++) {
        await c.tween(170, e => { bunAt(perch.x - e * G.BH * 0.05, perch.y, ps, -14 * e); carrotTo(cx, ys - e * L * 0.03, 0, 1); }, E.out);
        await c.tween(150, e => { bunAt(perch.x - (1 - e) * G.BH * 0.05, perch.y, ps, -14 * (1 - e)); carrotTo(cx, ys - (1 - e) * L * 0.03, 0, 1); }, E.in2);
      }
      // The yank: out it comes, dirt flies.
      const carrotEl = $('cpCarrot');
      $('cpFront').appendChild(carrotEl);
      set($('cpHole'), { d: carrotD(carrotAt(K.goal).cw * 1.04, L), opacity: 1 });
      K.sfx.whoosh(0.35); K.sfx.pop();
      K.burst(cx, ys, 26, { shape: 'clod', colors: [C.soil1, C.soil3, C.soilTop, C.pebble], speed: 620, spread: 1.6, size: Math.max(4, G.bw * 0.03), life: 1.4, sway: 0, g: 1100 });
      const outY = ys - L - G.bh * 0.25;
      await c.tween(300, e => { carrotTo(cx, lerp(ys, outY, e), 0, 1); bunAt(perch.x - G.BH * 0.12 * e, perch.y, ps, -24 * e); }, E.out);
      // Back down to the sill, the carrot spinning into the bunny's paws.
      const held = heldTransform({ x: bunX, y: sy });
      K.sfx.boing();
      await c.tween(620, e => {
        const x = lerp(perch.x - G.BH * 0.12, bunX, e), y = lerp(perch.y, sy, e) - Math.sin(Math.PI * e) * G.bh * 0.3;
        bunAt(x, y, lerp(ps, bunS, e), lerp(-24, 0, e));
        const k = E.inOut(e);
        carrotTo(lerp(cx, held.x, k), lerp(outY, held.y, k) - Math.sin(Math.PI * e) * G.bh * 0.25, lerp(0, 360 + held.r, k), lerp(1, held.s, k));
      }, E.linear);
      await c.tween(160, e => bunAt(bunX, sy, bunS * (1 + 0.08 * Math.sin(Math.PI * e)), 0), E.out);
      // The bite.
      await c.wait(160);
      K.sfx.crunch();
      await c.tween(200, e => { biteHoles(e); set($('cpCheek'), { rx: 5.6 + 3 * e, ry: 3.4 + 2.4 * e }); }, E.out);
      K.burst(bunX + 31 * bunS, sy - 53 * bunS, 10, { shape: 'shard', colors: [C.carrot, C.carrotHi], speed: 240, spread: 2.4, size: Math.max(3, cwMax * 0.12), life: 0.8, sway: 0 });
      for (let i = 0; i < 3; i++) await c.tween(110, e => set($('cpCheek'), { ry: 5.8 - 1.2 * Math.sin(Math.PI * e) }), E.linear);
      // The sign pops up with the reward.
      const sg = $('cpSign'); if (G.sign.said) sg.style.display = '';
      const gin = $('cpSignIn'), oy = ys;
      K.sfx.chime();
      K.burst(cx, G.sign.y + G.sign.h / 2, 60, { speed: 900, spread: 2.2, size: Math.max(6, G.m * 0.018), life: 3 });
      await c.tween(700, e => set(gin, { transform: `translate(${cx} ${oy}) scale(${0.7 + 0.3 * Math.min(1, e)} ${Math.max(0.01, e)}) translate(${-cx} ${-oy})` }), E.elastic);
      set(gin, { transform: '' });
    }

    // The still picture at the goal: carrot out, bitten, in the bunny's paws; the sign up.
    function final() {
      const { bunX, sy, bunS, L } = G;
      K.stage.classList.remove('cp-near');
      set($('cpExcite'), { opacity: 0 });
      show(K.goal);
      $('cpFront').appendChild($('cpCarrot'));
      set($('cpHole'), { d: carrotD(carrotAt(K.goal).cw * 1.04, L), opacity: 1 });
      bunAt(bunX, sy, bunS, 0);
      set($('cpEarF'), { transform: 'rotate(6 17 -72)' });
      const held = heldTransform({ x: bunX, y: sy });
      carrotTo(held.x, held.y, held.r, held.s);
      biteHoles(1);
      set($('cpCheek'), { rx: 8.6, ry: 5.2 });
      $('cpSign').style.display = G.sign.said ? '' : 'none';
      clearNames();
      set($('cpSignIn'), { transform: '' });
      if (K.reduce && !K.FX.parts.length) K.burst(G.cx, G.sign.y + G.sign.h / 2, 50, { speed: 900, spread: 2.2, size: Math.max(6, G.m * 0.018), stillT: 0.5 });
    }

    function enter(c) {
      const g = $('cpCarrot');
      return c.tween(500, e => set(g, { transform: `translate(${G.cx} ${G.ys}) scale(${0.2 + 0.8 * e})` }), E.back);
    }

    return Object.assign(K.mode({
      round: readSill, build, show, step, payoff, final, enter,
      // Beside ‹, over where the sign would be.
      rewardBox(w) { const x = G.fw + clamp(G.m * 0.115, 30, 64) * 1.35; return { x, y: Math.max(G.fw + 4, G.sign.y), w: w - x - G.fw - 6, h: G.sign.h }; },
      state: () => ({ sill })
    }), {
      again() { api.keep({ sill: sill.concat(K.rewardKey() === 'own' ? { words: K.reward() } : { key: K.rewardKey() }).slice(-SILL) }); },
      kept() { readSill(); $('cpPast').innerHTML = pastSVG(); if (K.phase === 'done') clearNames(); }
    });
  }
});
