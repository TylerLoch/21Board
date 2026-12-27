/*
 * Volcano: magma climbs a thermometer inside a cartoon volcano. Past halfway the island rumbles, smoke rises, and the
 * crab gets nervous. At the goal it erupts confetti, popcorn, stars, or lava, cools down, and a new tree grows.
 */
Carrots.mode({
  key: 'volcano',
  css: `
    .vo-twinkle { animation: voTwinkle 3s ease-in-out infinite; }
    @keyframes voTwinkle { 50% { opacity: 0.25; } }
    .vo-wave0 { animation: voWave 6s ease-in-out infinite alternate; }
    .vo-wave1 { animation: voWave 7.5s ease-in-out infinite alternate-reverse; }
    @keyframes voWave { from { transform: translateX(-8px); } to { transform: translateX(8px); } }
    .vo-frond { animation: voFrond 4s ease-in-out infinite; transform-box: fill-box; transform-origin: 50% 60%; }
    @keyframes voFrond { 50% { transform: rotate(3deg); } }
    .vo-crabwalk { animation: voWalk 9s ease-in-out infinite; }
    @keyframes voWalk { 0%, 30%, 100% { transform: translateX(0); } 45%, 70% { transform: translateX(-26px); } }
    .vo-blink { animation: voBlink 4.2s infinite; transform-box: fill-box; transform-origin: center; }
    @keyframes voBlink { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(0.15); } }
    .vo-nervous .vo-crabwalk { animation: none; }
    .vo-nervous .vo-crab { animation: voTremble 0.18s linear infinite; }
    .vo-near .vo-crab { animation: voTremble 0.1s linear infinite; }
    @keyframes voTremble { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-1.6px); } 75% { transform: translateX(1.6px); } }
    .vo-nervous .vo-rumbly { animation: voRumble 3.2s linear infinite; }
    .vo-near .vo-rumbly { animation: voRumble 1.6s linear infinite; }
    @keyframes voRumble { 0%, 12%, 100% { transform: none; } 2% { transform: translate(-2px, 1px); } 4% { transform: translate(2px, -1px); } 6% { transform: translate(-2px, 0); } 8% { transform: translate(1px, 1px); } 10% { transform: translate(-1px, 0); } }
    .vo-bub { animation: voBub 2.6s ease-in infinite; }
    @keyframes voBub { from { transform: translateY(0); opacity: 0.9; } to { transform: translateY(var(--rise)); opacity: 0; } }
    .vo-puff { animation: voPuff 3.6s ease-out infinite; transform-box: fill-box; transform-origin: center; }
    @keyframes voPuff { 0% { transform: translateY(0) scale(0.4); opacity: 0; } 15% { opacity: 0.9; } 100% { transform: translateY(var(--up)) scale(1.8); opacity: 0; } }
    :root[data-motion="reduce"] .vo-puff { opacity: 0.8; }
    :root[data-motion="reduce"] .vo-puff:nth-child(2) { transform: translateY(calc(var(--up) * 0.35)) scale(1.2); }
    :root[data-motion="reduce"] .vo-puff:nth-child(3) { transform: translateY(calc(var(--up) * 0.65)) scale(1.5); opacity: 0.5; }
    :root[data-motion="reduce"] .vo-puff:nth-child(4) { display: none; }
    :root[data-motion="reduce"] .vo-bub { opacity: 0.8; }
    .vo-ctl { position: absolute; z-index: 5; right: var(--btn-gap); bottom: max(var(--btn-gap), var(--cr-r, 0px)); display: flex; gap: var(--btn-gap); }
    .vo-ctl[hidden] { display: none; }
    .vo-ctl .wbtn { position: static; padding: 0 .7em; font-weight: 800; font-size: calc(var(--btn) * .4); }
    .vo-ctl .vo-total { width: calc(var(--btn) * 2.2); padding: 0 .3em; text-align: center; font-variant-numeric: tabular-nums; cursor: text; user-select: text; -webkit-user-select: text; }
  `,
  html: '',
  start(api) {
    'use strict';
    const K = api.kit(), { t, h } = api;
    const { el, set, $, lerp, clamp, E } = K;
    let G = null, C = null;
    let treesDone = 2;   // the island's trees: two, and one for each goal reached

    const PAL = {
      light: {
        sky1: '#7cc8f2', sky2: '#d8f1fd', sea1: '#38b6e8', sea2: '#0b7fc1', wave: 'rgba(255,255,255,0.7)', sand: '#f5d78e', sandDark: '#e3bd68',
        cone: '#9a7565', coneDark: '#7d5a4b', coneHi: '#b48d7c', rim: '#6b4a3d', cut: '#4a3029', tube: '#2e1c17', ink: '#3a2219',
        magma1: '#ffe25c', magma2: '#ff8a1e', magma3: '#e53d12', cool: '#5a4038', smoke: '#e9e5e1', smokeLine: '#c5bcb5',
        crab: '#f0523e', crabDark: '#b8321f', crabBelly: '#ff8c76', leaf: '#3aa655', leafDark: '#22783a', trunk: '#a8743f', trunkDark: '#7e5328',
        cloud: '#ffffff', cloudLine: '#c7d7e2', text: '#3a2219', num: '#3a2219', numStroke: '#ffffff', flower: '#ff6fa8', sun: '#ffd23f'
      },
      dark: {
        sky1: '#0e1830', sky2: '#22355d', sea1: '#174a73', sea2: '#0a2843', wave: 'rgba(200,230,255,0.35)', sand: '#b39b62', sandDark: '#94804c',
        cone: '#6a5148', coneDark: '#53403a', coneHi: '#7e6358', rim: '#43322c', cut: '#2c1d19', tube: '#1a100d', ink: '#1c110c',
        magma1: '#ffe866', magma2: '#ff8a1e', magma3: '#e2380e', cool: '#3f2e29', smoke: '#9aa0aa', smokeLine: '#6f7681',
        crab: '#ea4f3b', crabDark: '#a42c1a', crabBelly: '#f48471', leaf: '#3a9f55', leafDark: '#1f6e36', trunk: '#8d6136', trunkDark: '#6a4524',
        cloud: '#e8edf5', cloudLine: '#9fb0c6', text: '#1c2433', num: '#f9fafb', numStroke: '#0e1830', flower: '#f472b6', sun: '#f3efd6'
      }
    };

    const number = () => K.opt('count') === 'number';

    function geo(w, h) {
      const m = Math.min(w, h);
      const tall = h > w * 1.3;
      const hy = h * (tall ? 0.66 : 0.62);
      const sandY = h * (tall ? 0.86 : 0.84);
      let VW = Math.min(w * (tall ? 0.86 : 0.56), h * 0.82);
      let VH = Math.min(VW * (tall ? 1.25 : 0.7), sandY - h * (tall ? 0.24 : 0.16));
      VW = Math.min(VW, VH * 1.6);
      const cx = w / 2, topY = sandY - VH, cw = VW * 0.28;
      const tw = Math.max(8, VW * 0.11);
      const bulbR = tw * 1.08;
      const bulbY = sandY - VH * 0.24;
      const tubeTop = topY + VH * 0.02;
      const iw = Math.min(w * 1.04, VW * 2.5);
      return { w, h, m, tall, hy, sandY, VW, VH, cx, topY, cw, tw, bulbR, bulbY, tubeTop, iw };
    }

    function coneD() {
      const { cx, VW, VH, sandY, topY, cw } = G, x0 = cx - VW / 2, x1 = cx + VW / 2;
      return `M${x0} ${sandY}C${x0 + VW * 0.2} ${sandY - VH * 0.14} ${cx - cw * 0.8} ${topY + VH * 0.36} ${cx - cw / 2} ${topY}L${cx + cw / 2} ${topY}C${cx + cw * 0.8} ${topY + VH * 0.36} ${x1 - VW * 0.2} ${sandY - VH * 0.14} ${x1} ${sandY}Z`;
    }
    // The thermometer cut into the rock: a tube up to the crater and a round chamber at the bottom.
    function thermoD(pad) {
      const { cx, tw, bulbR, bulbY, tubeTop } = G;
      const r = tw / 2 + pad, br = bulbR + pad, a = Math.asin(Math.min(0.99, r / br)), yb = bulbY - Math.cos(a) * br;
      return `M${cx - r} ${tubeTop - pad * 0.5}L${cx - r} ${yb}A${br} ${br} 0 1 0 ${cx + r} ${yb}L${cx + r} ${tubeTop - pad * 0.5}Z`;
    }
    function jaggedD(pad) {
      const { cx, tw, bulbR, bulbY, tubeTop } = G;
      const r = tw / 2 + pad, br = bulbR + pad;
      const pts = [];
      const n = 9;
      for (let i = 0; i <= n; i++) { const y = lerp(tubeTop + pad * 0.6, bulbY - br * 0.6, i / n); pts.push([cx + r + (i % 2 ? pad * 0.35 : 0), y]); }
      for (let i = 0; i <= 10; i++) { const a = lerp(-0.9, Math.PI + 0.9, i / 10); const rr = br + (i % 2 ? pad * 0.3 : 0); pts.push([cx + Math.cos(a) * rr, bulbY + Math.sin(a) * rr]); }
      for (let i = n; i >= 0; i--) { const y = lerp(tubeTop + pad * 0.6, bulbY - br * 0.6, i / n); pts.push([cx - r - (i % 2 ? 0 : pad * 0.35), y]); }
      return 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z';
    }

    function palmSVG(s, kind) {
      if (kind === 'bush') {
        return `<g transform="scale(${s})"><circle cx="-14" cy="-18" r="16" fill="${C.leafDark}" stroke="${C.ink}" stroke-width="2"/><circle cx="12" cy="-20" r="17" fill="${C.leafDark}" stroke="${C.ink}" stroke-width="2"/>
          <circle cx="0" cy="-32" r="18" fill="${C.leaf}" stroke="${C.ink}" stroke-width="2"/><circle cx="-6" cy="-36" r="4" fill="${C.flower}"/><circle cx="9" cy="-24" r="3.6" fill="${C.flower}"/><circle cx="-16" cy="-22" r="3.4" fill="#ffd23f"/><circle cx="16" cy="-34" r="3" fill="#ffd23f"/></g>`;
      }
      let fronds = '';
      for (const [a, l] of [[-160, 46], [-120, 52], [-80, 44], [-30, 50], [10, 44]]) {
        const r = a * Math.PI / 180, ex = Math.cos(r) * l, ey = Math.sin(r) * l * 0.62 + 6;
        const mx = Math.cos(r) * l * 0.5, my = Math.sin(r) * l * 0.5 - 12;
        fronds += `<path d="M0 0Q${mx - 6} ${my - 6} ${ex} ${ey}Q${mx + 4} ${my + 8} 0 0Z" fill="${C.leaf}" stroke="${C.leafDark}" stroke-width="2" stroke-linejoin="round"/>`;
      }
      return `<g transform="scale(${s})"><path d="M-4 0C-2 -30 4 -60 14 -88L22 -86C12 -58 8 -30 6 0Z" fill="${C.trunk}" stroke="${C.ink}" stroke-width="2"/>
        <path d="M-3 -20h9M-1 -40h10M3 -60h10M8 -76h9" stroke="${C.trunkDark}" stroke-width="2"/>
        <g transform="translate(18 -88)"><g class="vo-frond">${fronds}<circle cx="-3" cy="5" r="5" fill="#7a4b22" stroke="${C.ink}" stroke-width="1.5"/><circle cx="5" cy="6" r="5" fill="#8b5a2b" stroke="${C.ink}" stroke-width="1.5"/></g></g></g>`;
    }
    // Tree spots in the free space beside the volcano, nearest first, alternating sides. The crab keeps its own spot.
    function treeSlots() {
      const { cx, VW, w } = G;
      const lA = cx - VW * 0.42, rA = cx + VW * 0.42, lW = lA, rW = w - rA;
      const L = f => lA - lW * f, R = f => rA + rW * f;
      return [[L(0.5), 1.0, 'palm'], [R(0.72), 0.85, 'bush'], [L(0.18), 0.8, 'palm'], [R(0.95), 0.9, 'palm'], [L(0.82), 0.7, 'bush'], [R(0.5), 0.6, 'bush'], [L(0.05), 0.85, 'palm']]
        .map(([x, s, k]) => ({ x: clamp(x, w * 0.04, w * 0.96), s, k }));
    }
    function crabSVG() {
      const L = C.ink;
      return `<g class="vo-crabwalk"><g class="vo-crab">
        <path d="M-22 -14l-14 10M-24 -20l-17 2M-22 -24l-15 -6M22 -14l14 10M24 -20l17 2M22 -24l15 -6" stroke="${C.crabDark}" stroke-width="4" stroke-linecap="round"/>
        <g id="voClawL"><path d="M-24 -28L-36 -44" stroke="${C.crabDark}" stroke-width="5" stroke-linecap="round"/><path d="M-36 -44c-10 -2 -14 -12 -8 -18c2 6 7 8 12 6c-1 -5 2 -10 6 -10c4 8 1 18 -10 22z" fill="${C.crab}" stroke="${L}" stroke-width="2" stroke-linejoin="round"/></g>
        <g id="voClawR"><path d="M24 -28L36 -44" stroke="${C.crabDark}" stroke-width="5" stroke-linecap="round"/><path d="M36 -44c10 -2 14 -12 8 -18c-2 6 -7 8 -12 6c1 -5 -2 -10 -6 -10c-4 8 -1 18 10 22z" fill="${C.crab}" stroke="${L}" stroke-width="2" stroke-linejoin="round"/></g>
        <path d="M-8 -34L-11 -52M8 -34L11 -52" stroke="${C.crabDark}" stroke-width="3.5" stroke-linecap="round"/>
        <ellipse cx="0" cy="-22" rx="30" ry="17" fill="${C.crab}" stroke="${L}" stroke-width="2.2"/>
        <ellipse cx="0" cy="-15" rx="18" ry="7" fill="${C.crabBelly}" opacity="0.7"/>
        <g class="vo-blink"><circle cx="-11" cy="-55" r="6.5" fill="#fff" stroke="${L}" stroke-width="2"/><circle cx="11" cy="-55" r="6.5" fill="#fff" stroke="${L}" stroke-width="2"/>
        <circle id="voPupL" cx="-10" cy="-55" r="3.2" fill="#1b1b1b"/><circle id="voPupR" cx="12" cy="-55" r="3.2" fill="#1b1b1b"/></g>
        <path id="voMouth" d="M-6 -24q6 5 12 0" fill="none" stroke="${L}" stroke-width="2" stroke-linecap="round"/>
        <path id="voSweat" d="M24 -62c3 5 5 8 2 11c-3 2 -7 0 -6 -4c0 -2 2 -4 4 -7z" fill="#7cc8f2" stroke="#2f7fb0" stroke-width="1.2" opacity="0"/>
        <path id="voSweat2" d="M-26 -60c3 5 5 8 2 11c-3 2 -7 0 -6 -4c0 -2 2 -4 4 -7z" fill="#7cc8f2" stroke="#2f7fb0" stroke-width="1.2" opacity="0"/>
      </g></g>`;
    }

    function build(w, h) {
      G = geo(w, h);
      C = K.dark ? PAL.dark : PAL.light;
      const { hy, sandY, VW, VH, cx, topY, cw, tw, bulbR, bulbY, tubeTop, iw, m } = G;
      const rnd = K.rng(11);
      let s = `<defs>
        <linearGradient id="voSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.sky1}"/><stop offset="1" stop-color="${C.sky2}"/></linearGradient>
        <linearGradient id="voSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.sea1}"/><stop offset="1" stop-color="${C.sea2}"/></linearGradient>
        <linearGradient id="voMagma" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.magma3}"/><stop offset="0.45" stop-color="${C.magma1}"/><stop offset="0.6" stop-color="${C.magma2}"/><stop offset="1" stop-color="${C.magma3}"/></linearGradient>
        <radialGradient id="voGlow"><stop offset="0" stop-color="${C.magma2}" stop-opacity="0.7"/><stop offset="1" stop-color="${C.magma2}" stop-opacity="0"/></radialGradient>
        <clipPath id="voCone"><path d="${coneD()}"/></clipPath>
        <clipPath id="voThermo"><path d="${thermoD(0)}"/></clipPath>
        <clipPath id="voLevel"><rect id="voLevelRect" x="0" y="0" width="${w}" height="${h}"/></clipPath>
      </defs>
      <rect width="${w}" height="${h}" fill="url(#voSky)"/>`;
      // Sun or moon and stars.
      const sr = clamp(m * 0.07, 7, 60);
      if (K.dark) {
        for (let i = 0; i < 30; i++) s += `<circle class="vo-twinkle" style="animation-delay:${(rnd() * 3).toFixed(2)}s" cx="${(rnd() * w).toFixed(1)}" cy="${(rnd() * hy * 0.9).toFixed(1)}" r="${((0.6 + rnd()) * Math.max(1, m / 450)).toFixed(2)}" fill="#fff7c2"/>`;
        s += `<circle cx="${w * 0.86}" cy="${h * 0.14}" r="${sr}" fill="${C.sun}"/><circle cx="${w * 0.86 + sr * 0.4}" cy="${h * 0.14 - sr * 0.2}" r="${sr * 0.85}" fill="${C.sky1}"/>`;
      } else {
        s += `<circle cx="${w * 0.87}" cy="${h * 0.15}" r="${sr * 1.5}" fill="#fff6c4" opacity="0.55"/><circle cx="${w * 0.87}" cy="${h * 0.15}" r="${sr}" fill="${C.sun}"/>`;
      }
      // Sea with waves.
      s += `<rect x="0" y="${hy}" width="${w}" height="${h - hy}" fill="url(#voSea)"/>`;
      let waves = '';
      for (let r = 0; r < 4; r++) {
        const y = lerp(hy + (h - hy) * 0.15, h * 0.97, r / 3), amp = Math.max(1.5, m * 0.008), len = Math.max(18, w / 12);
        let d = `M${-len} ${y}`;
        for (let x = -len; x < w + len * 2; x += len) d += `q${len / 4} ${-amp} ${len / 2} 0t${len / 2} 0`;
        waves += `<path class="vo-wave${r % 2}" d="${d}" fill="none" stroke="${C.wave}" stroke-width="${Math.max(1, m * 0.005)}" stroke-linecap="round" opacity="${0.8 - r * 0.12}"/>`;
      }
      s += `<g>${waves}</g>`;
      // The world that rumbles: island, volcano, trees, crab.
      s += `<g id="voWorld"><g class="vo-rumbly">`;
      s += `<path d="M${cx - iw / 2} ${h + 4}C${cx - iw * 0.48} ${sandY - VH * 0.05} ${cx - iw * 0.3} ${sandY - VH * 0.03} ${cx} ${sandY - VH * 0.03}S${cx + iw * 0.48} ${sandY - VH * 0.05} ${cx + iw / 2} ${h + 4}Z" fill="${C.sand}" stroke="${C.sandDark}" stroke-width="${Math.max(1, m * 0.006)}"/>`;
      // Trees behind the volcano's flanks.
      const slots = treeSlots();
      s += `<g id="voTrees">`;
      const nT = treesDone;
      for (let i = 0; i < Math.min(nT + 1, slots.length); i++) {
        const sl = slots[i], ts = (VH / 100) * 0.62 * sl.s;
        s += `<g id="voTree${i}" transform="translate(${sl.x} ${sandY - VH * 0.02})" style="${i >= nT ? 'display:none' : ''}">${palmSVG(ts, sl.k)}</g>`;
      }
      s += `</g>`;
      // The cone, its strata, the thermometer, and the crater.
      s += `<path d="${coneD()}" fill="${C.cone}" stroke="${C.ink}" stroke-width="${Math.max(1.5, VW * 0.012)}" stroke-linejoin="round"/>
        <g clip-path="url(#voCone)">
          <path d="M${cx - VW} ${topY + VH * 0.42}Q${cx} ${topY + VH * 0.36} ${cx + VW} ${topY + VH * 0.46}V${topY + VH * 0.52}Q${cx} ${topY + VH * 0.44} ${cx - VW} ${topY + VH * 0.5}Z" fill="${C.coneDark}" opacity="0.6"/>
          <path d="M${cx - VW} ${topY + VH * 0.72}Q${cx} ${topY + VH * 0.66} ${cx + VW} ${topY + VH * 0.76}V${topY + VH * 0.84}Q${cx} ${topY + VH * 0.75} ${cx - VW} ${topY + VH * 0.8}Z" fill="${C.coneDark}" opacity="0.6"/>
          <path d="M${cx - VW * 0.5} ${G.sandY}C${cx - VW * 0.32} ${topY + VH * 0.6} ${cx - cw * 0.6} ${topY + VH * 0.2} ${cx - cw * 0.35} ${topY}L${cx - cw * 0.15} ${topY}C${cx - cw * 0.4} ${topY + VH * 0.3} ${cx - VW * 0.25} ${topY + VH * 0.6} ${cx - VW * 0.36} ${G.sandY}Z" fill="${C.coneHi}" opacity="0.55"/>
          <g id="voFlows"></g>
        </g>`;
      s += `<path d="${jaggedD(tw * 0.42)}" fill="${C.cut}" stroke="${C.ink}" stroke-width="${Math.max(1, VW * 0.008)}" stroke-linejoin="round"/>
        <path d="${thermoD(0)}" fill="${C.tube}"/>
        <g clip-path="url(#voThermo)"><g clip-path="url(#voLevel)">
          <rect id="voMagma" x="${cx - bulbR * 1.2}" y="${tubeTop - 4}" width="${bulbR * 2.4}" height="${bulbY + bulbR * 1.2 - tubeTop + 4}" fill="url(#voMagma)"/>
          <g class="vo-bubbles" fill="${C.magma1}" opacity="0.85">${Array.from({ length: 7 }, (_, i) => `<circle class="vo-bub" style="animation-delay:${(i * 0.37).toFixed(2)}s;--rise:${-(VH * 0.5).toFixed(0)}px" cx="${(cx + (rnd() - 0.5) * tw * 0.6).toFixed(1)}" cy="${(bulbY + bulbR * 0.5).toFixed(1)}" r="${(tw * (0.08 + rnd() * 0.08)).toFixed(1)}"/>`).join('')}</g>
          <rect id="voSurface" x="${cx - bulbR}" y="0" width="${bulbR * 2}" height="${Math.max(2, tw * 0.12)}" fill="${C.magma1}" opacity="0.9"/>
        </g></g>
        <path id="voTicks" fill="none" stroke="${C.coneHi}" stroke-width="${Math.max(1, tw * 0.09)}" stroke-linecap="round"/>`;
      s += `<ellipse cx="${cx}" cy="${topY}" rx="${cw / 2}" ry="${cw * 0.13}" fill="${C.cut}" stroke="${C.ink}" stroke-width="${Math.max(1.5, VW * 0.01)}"/>
        <ellipse id="voCraterGlow" cx="${cx}" cy="${topY - cw * 0.1}" rx="${cw * 1.1}" ry="${cw * 0.7}" fill="url(#voGlow)" opacity="0"/>
        <ellipse id="voPool" cx="${cx}" cy="${topY}" rx="${cw * 0.42}" ry="${cw * 0.09}" fill="${C.magma2}" opacity="0"/>`;
      // The crab, on the beach.
      const cs = clamp(VH / 100 * 0.32, 0.18, 3);
      G.crab = { x: Math.min(cx + VW * 0.42 + (w - cx - VW * 0.42) * 0.3, w - 40 * cs), y: sandY + VH * 0.06, s: cs };
      s += `<g id="voCrab" transform="translate(${G.crab.x} ${G.crab.y}) scale(${cs})">${crabSVG()}</g>`;
      s += `</g></g>`;
      // Smoke from the crater: three puffs that loop.
      const pr = cw * 0.32;
      s += `<g id="voSmoke" opacity="0">${[0, 1, 2, 3].map(i => `<circle class="vo-puff" style="animation-delay:${(i * 0.9).toFixed(1)}s;--up:${-(VH * 0.55).toFixed(0)}px" cx="${cx + (i % 2 ? pr * 0.4 : -pr * 0.3)}" cy="${topY - pr * 0.6}" r="${pr}" fill="${C.smoke}" stroke="${C.smokeLine}" stroke-width="${Math.max(1, pr * 0.06)}"/>`).join('')}</g>`;
      // The reward cloud, shown after the eruption.
      const rw = Math.min(G.w * 0.86, Math.max(VW * 1.15, G.w * 0.5)), rh = clamp(Math.min(rw * 0.32, topY * 0.95), 26, 280);
      const ry = Math.max(4, Math.min(topY - rh * 0.65, h * 0.03)) + rh / 2;
      G.cloud = { x: cx, y: ry, w: rw, h: rh };
      const bumps = [[-0.36, -0.18, 0.3], [-0.08, -0.32, 0.36], [0.26, -0.22, 0.3], [-0.46, 0.08, 0.26], [0.44, 0.06, 0.28]];
      s += `<g id="voReward" style="display:none"><g id="voRewardIn">
        ${bumps.map(([x, y, r]) => `<circle cx="${cx + x * rw}" cy="${ry + y * rh}" r="${r * rh * 1.15}" fill="${C.cloud}" stroke="${C.cloudLine}" stroke-width="${Math.max(1.5, rh * 0.03)}"/>`).join('')}
        <rect x="${cx - rw * 0.48}" y="${ry - rh * 0.34}" width="${rw * 0.96}" height="${rh * 0.78}" rx="${rh * 0.39}" fill="${C.cloud}"/>
        ${bumps.map(([x, y, r]) => `<circle cx="${cx + x * rw}" cy="${ry + y * rh}" r="${r * rh * 1.15 - Math.max(1.5, rh * 0.03)}" fill="${C.cloud}"/>`).join('')}
        <g id="voRewardText">${K.textSVG(K.reward(), cx, ry + rh * 0.03, rw * 0.84, rh * 0.62, { fill: C.text, maxSize: rh * 0.44, lines: 2 })}</g>
      </g></g>`;
      // The number, for a number goal.
      if (number()) s += `<g id="voNum"></g>`;
      K.stage.innerHTML = `<svg viewBox="0 0 ${w} ${h}" xmlns="${K.SVGNS}" aria-hidden="true">${s}</svg>`;
      // Ticks: one notch a step, or ten for a number.
      const n = number() ? 10 : K.goal, top = tubeTop + tw * 0.4, bot = bulbY - bulbR * 0.8;
      let d = '';
      if ((bot - top) / n >= 3) for (let i = 1; i < n; i++) { const y = lerp(bot, top, i / n), l = tw * (number() && i === 5 ? 0.75 : 0.45); d += `M${cx + tw / 2 + tw * 0.48} ${y.toFixed(1)}h${l.toFixed(1)}`; }
      set($('voTicks'), { d });
      controls();
    }

    // + 1, + 5, and a typed total, for a number goal. They go once the goal is reached.
    let ctl = null;
    function controls() {
      if (ctl) { ctl.remove(); ctl = null; }
      if (!number()) return;
      const btn = n => h('button', { type: 'button', class: 'wbtn', 'aria-label': t('volcano.add', { n }), text: '+\u200a' + n, on: { click: () => K.step(n) } });
      const total = h('input', { type: 'text', class: 'wbtn vo-total', inputmode: 'numeric', autocomplete: 'off', maxlength: '5', 'aria-label': t('volcano.total'), title: t('volcano.total') });
      total.addEventListener('focus', () => total.select());
      total.addEventListener('keydown', e => { if (e.key === 'Enter') total.blur(); });
      total.addEventListener('change', () => { const n = parseInt(total.value.replace(/\D/g, ''), 10); if (n > K.at) K.step(n - K.at); else if (n < K.at) K.setCount(n); syncTotal(); });
      ctl = h('div', { class: 'vo-ctl' }, btn(1), btn(5), total);
      document.getElementById('win').appendChild(ctl);
      syncTotal();
    }
    function syncTotal() {
      if (!ctl) return;
      const inp = ctl.lastChild;
      ctl.hidden = K.at >= K.goal;
      if (document.activeElement !== inp) inp.value = K.num(K.at);
    }

    function numSVG(v) {
      const g = $('voNum'); if (!g) return;
      const size = clamp(Math.min(G.h * 0.13, G.w * 0.12), 16, 110);
      const x = Math.max(G.m * 0.04, 10), y = size * 0.95 + Math.max(G.m * 0.03, 6);
      const shown = Math.round(v);
      g.innerHTML = `<text x="${x}" y="${y}" font-family='${K.FONT}' font-weight="900" fill="${C.num}" stroke="${C.numStroke}" stroke-width="${size * 0.14}" paint-order="stroke" stroke-linejoin="round"><tspan font-size="${size}">${K.num(shown)}</tspan><tspan font-size="${size * 0.5}" dx="${size * 0.12}">/ ${K.num(K.goal)}</tspan></text>`;
    }

    function level(p) {
      const { bulbY, bulbR, tubeTop } = G;
      const yb = bulbY - bulbR * 0.35;
      return lerp(yb, tubeTop - 2, clamp(p, 0, 1));
    }
    function show(v) {
      const p = clamp(v / K.goal, 0, 1), y = level(p);
      set($('voLevelRect'), { y, height: G.h - y });
      set($('voSurface'), { y: y - 1 });
      set($('voCraterGlow'), { opacity: p >= 0.5 ? (p - 0.5) * 1.6 : 0 });
      set($('voSmoke'), { opacity: p >= 0.5 ? 0.55 + (p - 0.5) * 0.9 : 0 });
      const nerv = p >= 0.5 && p < 1, near = K.goal - v <= Math.max(1, K.goal * 0.1) && v < K.goal;
      K.stage.classList.toggle('vo-nervous', nerv);
      K.stage.classList.toggle('vo-near', near);
      set($('voSweat'), { opacity: nerv ? 1 : 0 });
      set($('voSweat2'), { opacity: near ? 1 : 0 });
      set($('voPupL'), { r: nerv ? 2 : 3.2 }); set($('voPupR'), { r: nerv ? 2 : 3.2 });
      set($('voMouth'), { d: nerv ? 'M-7 -23q2 -3 4 0t4 0t4 0' : 'M-6 -24q6 5 12 0' });
      set($('voClawL'), { transform: nerv ? 'rotate(18 -24 -28)' : '' }); set($('voClawR'), { transform: nerv ? 'rotate(-18 24 -28)' : '' });
      numSVG(v);
      syncTotal();
    }

    function shake(c, amt, dur) {
      const g = $('voWorld');
      return c.tween(dur, (e, t) => set(g, { transform: `translate(${(Math.sin(t * 60) * amt * (1 - t)).toFixed(2)} ${(Math.cos(t * 47) * amt * 0.4 * (1 - t)).toFixed(2)})` }), E.linear).then(() => set(g, { transform: '' }));
    }

    async function step(from, to, c, last, back) {
      const p = to / K.goal;
      const glide = K.glide(c, to, show, back ? 380 : 600, back ? E.out : E.out);
      if (!back && p >= 0.5 && !K.reduce) { K.sfx.rumble(0.5); await Promise.all([glide, shake(c, G.m * (0.004 + 0.01 * p), 450)]); }
      else await glide;
    }

    function ground() { return G.sandY - G.VH * 0.02; }
    function emit(kind, n, power) {
      const { cx, topY, VH, h, m } = G;
      const sc = h / 600;
      const base = { speed: h * 1.25 * (power || 1), spread: 0.9, g: h * 1.35, scale: 1, sway: 30 * sc };
      if (kind === 'popcorn') K.burst(cx, topY, n, Object.assign(base, { shape: 'popcorn', size: Math.max(7, m * 0.035), life: 99, drag: 0.4, floor: ground(), bounce: 0.35, extra: () => ({ keep: true, floor: ground() + Math.random() * G.VH * 0.08 }) }));
      else if (kind === 'stars') K.burst(cx, topY, n, Object.assign(base, { shape: 'star', colors: ['#ffd23f', '#ffe98a', '#fff4c4', '#ffb703'], size: Math.max(8, m * 0.04), g: h * 0.5, drag: 1.4, life: 3.6, sway: 0, extra: () => ({ edge: '#c58a00' }) }));
      else if (kind === 'lava') K.burst(cx, topY, n, Object.assign(base, { shape: 'blob', colors: [C.magma2, C.magma3, C.magma1], size: Math.max(6, m * 0.03), life: 2.2, drag: 0.5, sway: 0, floor: ground(), extra: () => ({ hi: 'rgba(255,240,170,0.8)' }) }));
      else K.burst(cx, topY, n, Object.assign(base, { shape: 'rect', size: Math.max(6, m * 0.022), life: 3.4, drag: 1.1 }));
    }
    // Reduce motion: one still burst, fanned around the crater, under the reward cloud.
    function stillBurst(kind) {
      const { cx, topY, h, m } = G;
      const shape = { popcorn: 'popcorn', stars: 'star', lava: 'blob' }[kind] || 'rect';
      const colors = kind === 'stars' ? ['#ffd23f', '#ffe98a', '#ffb703'] : kind === 'lava' ? [C.magma2, C.magma3, C.magma1] : undefined;
      for (const a of [-Math.PI * 0.86, -Math.PI * 0.14]) K.burst(cx, topY, kind === 'confetti' ? 30 : 18, { shape, colors, angle: a, speed: h * 0.7, spread: 0.9, g: h * 0.6, drag: 0.5, size: Math.max(7, m * (shape === 'rect' ? 0.022 : 0.034)), stillT: 0.25, sway: 0, extra: () => ({ edge: '#c58a00', hi: 'rgba(255,240,170,0.8)' }) });
    }
    function flowsSVG(k) {
      const { cx, topY, VW, VH, cw, sandY } = G, sw = Math.max(4, VW * 0.05);
      const paths = [
        `M${cx - cw * 0.3} ${topY}C${cx - cw * 0.5} ${topY + VH * 0.2} ${cx - VW * 0.18} ${topY + VH * 0.45} ${cx - VW * 0.24} ${topY + VH * 0.7}`,
        `M${cx + cw * 0.25} ${topY}C${cx + cw * 0.55} ${topY + VH * 0.25} ${cx + VW * 0.2} ${topY + VH * 0.5} ${cx + VW * 0.3} ${topY + VH * 0.82}`,
        `M${cx + cw * 0.05} ${topY}C${cx + cw * 0.2} ${topY + VH * 0.15} ${cx + cw * 0.02} ${topY + VH * 0.3} ${cx + cw * 0.12} ${topY + VH * 0.42}`
      ];
      return paths.map((d, i) => `<path class="vo-flow" d="${d}" fill="none" stroke="${C.magma2}" stroke-width="${sw * (i === 2 ? 0.7 : 1)}" stroke-linecap="round" pathLength="100" stroke-dasharray="100 100" stroke-dashoffset="${100 - k * 100}"/>`).join('');
    }

    async function payoff(c) {
      const { cx, topY, cw } = G;
      const kind = K.opt('erupt');
      K.stage.classList.remove('vo-near');
      if ($('voNum')) $('voNum').style.display = 'none';
      // The last big rumble, and the magma bulges in the crater.
      K.sfx.rumble(0.9);
      set($('voPool'), { opacity: 1 });
      await Promise.all([shake(c, G.m * 0.02, 800), c.tween(800, e => set($('voPool'), { ry: cw * (0.09 + 0.12 * e), cy: topY - cw * 0.08 * e }), E.in2)]);
      // Boom.
      K.sfx.boom();
      if (kind === 'popcorn') for (let i = 0; i < 10; i++) c.later(120 + i * 110 + Math.random() * 60, () => K.sfx.pop());
      const flash = el('circle', { cx, cy: topY, r: cw * 0.3, fill: '#fff6c8', opacity: 0.95 }, K.stage.querySelector('svg'));
      c.tween(500, e => set(flash, { r: cw * (0.3 + 1.6 * e), opacity: 0.95 * (1 - e) }), E.out).then(() => flash.remove(), () => flash.remove());
      if (kind === 'lava') { $('voFlows').innerHTML = flowsSVG(0); }
      const shakeP = shake(c, G.m * 0.016, 1400);
      shakeP.catch(() => {});   // cut short mid-eruption: the await below handles it, so no unhandled rejection
      for (let i = 0; i < 5; i++) {
        emit(kind, kind === 'popcorn' ? 26 : kind === 'stars' ? 18 : 30, 0.9 + i * 0.06);
        if (kind === 'lava') { const k = (i + 1) / 5; $('voFlows').innerHTML = flowsSVG(k); }
        await c.wait(260);
      }
      await shakeP;
      // The reward cloud.
      K.sfx.fanfare();
      const rg = $('voReward'), rin = $('voRewardIn');
      rg.style.display = '';
      const { x, y } = G.cloud;
      await c.tween(650, e => set(rin, { transform: `translate(${x} ${y}) scale(${Math.max(0.01, e)}) translate(${-x} ${-y})` }), E.back);
      // The cool-down: the magma sinks and darkens, the smoke clears, lava turns to rock.
      await c.wait(900);
      const magma = $('voMagma');
      await c.tween(1300, e => {
        show(K.goal * (1 - e * 0.85));
        set($('voPool'), { opacity: 1 - e });
        set($('voSmoke'), { opacity: 0.9 * (1 - e) });
        set(magma, { opacity: 1 - e * 0.25 });
        for (const f of document.querySelectorAll('.vo-flow')) f.setAttribute('stroke', mix(C.magma2, C.cool, e));
      }, E.inOut);
      // A new tree grows where the island cooled.
      const i = treesDone, tr = $('voTree' + i);
      if (tr) {
        tr.style.display = '';
        const sl = treeSlots()[i], ty = G.sandY - G.VH * 0.02;
        K.sfx.sparkle();
        await c.tween(700, e => set(tr, { transform: `translate(${sl.x} ${ty}) scale(${Math.max(0.01, e)})` }), E.elastic);
        K.burst(sl.x, ty - G.VH * 0.3, 12, { shape: 'star', colors: ['#ffd23f', '#fff4c4'], speed: 220, spread: 6.2, g: 100, size: Math.max(5, G.m * 0.02), life: 0.9, sway: 0 });
      }
    }
    function mix(a, b, t) {
      const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
      const r = Math.round(lerp(pa >> 16, pb >> 16, t)), g = Math.round(lerp((pa >> 8) & 255, (pb >> 8) & 255, t)), bl = Math.round(lerp(pa & 255, pb & 255, t));
      return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
    }

    function final() {
      const kind = K.opt('erupt');
      K.stage.classList.remove('vo-near', 'vo-nervous');
      show(K.goal * 0.15);
      set($('voSmoke'), { opacity: 0 });
      set($('voPool'), { opacity: 0 });
      set($('voMagma'), { opacity: 0.75 });
      K.stage.classList.add('vo-calm');
      set($('voSweat'), { opacity: 0 }); set($('voSweat2'), { opacity: 0 });
      set($('voMouth'), { d: 'M-8 -25q8 8 16 0' });
      set($('voClawL'), { transform: 'rotate(40 -24 -28)' }); set($('voClawR'), { transform: 'rotate(-40 24 -28)' });
      if (kind === 'lava') { $('voFlows').innerHTML = flowsSVG(1); for (const f of document.querySelectorAll('.vo-flow')) f.setAttribute('stroke', C.cool); }
      $('voReward').style.display = ''; set($('voRewardIn'), { transform: '' });
      const tr = $('voTree' + treesDone);
      if (tr) { tr.style.display = ''; const sl = treeSlots()[treesDone]; set(tr, { transform: `translate(${sl.x} ${G.sandY - G.VH * 0.02})` }); }
      if ($('voNum')) $('voNum').style.display = 'none';
      if (K.reduce && !K.FX.parts.length) stillBurst(kind);
    }

    return K.mode({
      round() { treesDone = clamp(2 + K.round(), 2, 6); },
      build, show, step, payoff, final
    });
  }
});
