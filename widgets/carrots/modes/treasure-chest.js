/*
 * Treasure chest: a chest with a row of big padlocks loses one lock each step. A big goal takes a few taps a lock,
 * shown as dots on its face. The last lock goes, the lid creaks open, and the reward rises out on a picture card.
 * The gift box look ties it with ribbons instead of locks.
 */
Carrots.mode({
  key: 'treasure-chest',
  css: `
    .tc-spin { animation: tcSpin 60s linear infinite; }
    @keyframes tcSpin { to { transform: rotate(360deg); } }
    .tc-beams { animation: tcBeams 2.4s ease-in-out infinite; }
    @keyframes tcBeams { 50% { opacity: 0.75; } }
  `,
  html: '',
  start(api) {
    'use strict';
    const K = api.kit();
    const { el, set, $, lerp, clamp, E } = K;
    let G = null, C = null;

    const PAL = {
      light: {
        bg1: '#fff4dc', bg2: '#f7c98b', ray: 'rgba(255,255,255,0.35)', floor: '#c98d55', floorDark: '#a8703f', floorLine: '#8f5c30',
        wood: '#a8662f', woodDark: '#7f4a1e', woodHi: '#c07c3e', inner: '#4a2a12', band: '#e0a526', bandDark: '#a87410', ink: '#3a2312',
        brass: '#f4bb33', brassHi: '#ffe08a', brassDark: '#b07d0c', steel: '#9aa4b0', steelDark: '#5f6875', dotOff: '#6b4a10', dotOn: '#fff7d6',
        paper: '#2dd4bf', paperDot: '#99f6e4', paperDark: '#0f9f8c', ribbon: '#ef4444', ribbonDark: '#b91c1c', card: '#ffffff', cardText: '#2a1d10', glow: '#ffe27a'
      },
      dark: {
        bg1: '#2e2552', bg2: '#141030', ray: 'rgba(255,230,150,0.10)', floor: '#5a3b24', floorDark: '#452c19', floorLine: '#36210f',
        wood: '#8f5527', woodDark: '#6a3d18', woodHi: '#a86a34', inner: '#2a170a', band: '#d69a1e', bandDark: '#9a6a0a', ink: '#1f130a',
        brass: '#f0b52c', brassHi: '#ffdc7a', brassDark: '#a8750a', steel: '#8e98a5', steelDark: '#535c69', dotOff: '#5a3e0c', dotOn: '#fff7d6',
        paper: '#14b8a6', paperDot: '#5eead4', paperDark: '#0d7f73', ribbon: '#f05252', ribbonDark: '#b42323', card: '#f8fafc', cardText: '#1b130b', glow: '#ffd75a'
      }
    };
    const gift = () => K.opt('look') === 'gift';
    // Every tap counts toward a lock. A goal of many steps takes more taps a lock, so there are never more than 12 locks. The
    // last lock takes what's left.
    const per = () => Math.max(+K.opt('per'), Math.ceil(K.goal / 12)), nLocks = () => Math.ceil(K.goal / per()), perOf = i => Math.min(per(), K.goal - i * per());
    // The card's picture goes with the reward, unless the teacher picked one.
    const cardKind = () => { const v = K.opt('card'), r = K.rewardKey(); return v !== 'auto' ? v : ['recess', 'movie', 'pajamas', 'games'].includes(r) ? r : 'star'; };

    function geo(w, h) {
      const m = Math.min(w, h), floorY = h * 0.9;
      const CW = Math.min(w * 0.74, h * 1.0), CH = CW * 0.66;
      const cx = w / 2, top = floorY - CH, lidH = CH * 0.36, seam = top + lidH, bot = floorY;
      const n = nLocks(), cols = n > 6 ? Math.ceil(n / 2) : n, rows = n > 6 ? 2 : 1;
      const x0 = cx - CW * 0.43, x1 = cx + CW * 0.43, slot = (x1 - x0) / cols;
      const bodyH = bot - seam;
      const LH = Math.min(slot * 1.3, bodyH * (rows === 2 ? 0.46 : 0.78)), LW = LH * 0.72;
      const locks = [];
      for (let i = 0; i < n; i++) {
        const r = Math.floor(i / cols), c = i % cols, inRow = r === rows - 1 ? n - cols * (rows - 1) : cols;
        const off = (cols - inRow) * slot / 2;
        const hy = r === 0 ? seam : seam + bodyH * 0.5;
        locks.push({ x: x0 + off + slot * (c + 0.5), hy, y: hy + LH * 0.08, s: LH / 100 });
      }
      return { w, h, m, floorY, CW, CH, cx, top, lidH, seam, bot, bodyH, n, cols, rows, LH, LW, locks };
    }

    // A padlock, 100 units tall, hanging from its top at 0,0. Dots on its face for a big goal.
    function lockSVG(i) {
      const p = perOf(i);
      let dots = '';
      if (p > 1) {
        const dr = Math.min(6.5, 26 / p), gap = dr * 2.55, x0 = -(p - 1) * gap / 2;
        for (let j = 0; j < p; j++) dots += `<circle id="tcDot${i}_${j}" cx="${x0 + j * gap}" cy="-14" r="${dr}" fill="${C.dotOff}" stroke="${C.brassDark}" stroke-width="1.5"/>`;
      }
      return `<g id="tcLock${i}"><g id="tcLockIn${i}">
        <g id="tcShackle${i}"><path d="M-22 44V22a22 22 0 0 1 44 0V44" fill="none" stroke="${C.steelDark}" stroke-width="15" stroke-linecap="round"/><path d="M-22 44V22a22 22 0 0 1 44 0V44" fill="none" stroke="${C.steel}" stroke-width="9" stroke-linecap="round"/></g>
        <rect x="-36" y="38" width="72" height="62" rx="12" fill="url(#tcBrass)" stroke="${C.ink}" stroke-width="3"/>
        <rect x="-30" y="43" width="60" height="6" rx="3" fill="${C.brassHi}" opacity="0.7"/>
        <g transform="translate(0 100)"><circle cx="0" cy="-${p > 1 ? 40 : 34}" r="7" fill="${C.ink}"/><path d="M-3.5 -${p > 1 ? 37 : 31}h7l2 ${p > 1 ? 12 : 15}h-11z" fill="${C.ink}"/>${dots}</g>
      </g></g>`;
    }
    // A ribbon for the gift box look: a band down the front with a bow at the top.
    function ribbonSVG(i, L) {
      const p = perOf(i), bw = G.slotW * 0.42, x = L.x, y0 = G.seam, y1 = G.bot;
      let dots = '';
      if (p > 1) { const dr = Math.min(bw * 0.22, (y1 - y0) / (p * 3)); for (let j = 0; j < p; j++) dots += `<circle id="tcDot${i}_${j}" cx="${x}" cy="${y0 + (y1 - y0) * (0.3 + 0.6 * j / Math.max(1, p - 1)) - (p === 1 ? 0 : 0)}" r="${dr}" fill="${C.ribbonDark}" stroke="#fff" stroke-width="${Math.max(1, dr * 0.25)}"/>`; }
      const b = bw * 1.1;
      return `<g id="tcLock${i}"><g id="tcLockIn${i}">
        <rect x="${x - bw / 2}" y="${y0}" width="${bw}" height="${y1 - y0}" fill="${C.ribbon}" stroke="${C.ribbonDark}" stroke-width="${Math.max(1, bw * 0.06)}"/>
        ${dots}
        <g id="tcShackle${i}"><path d="M${x} ${y0}c${-b} ${-b * 0.9} ${-b * 1.3} ${b * 0.5} 0 0zM${x} ${y0}c${b} ${-b * 0.9} ${b * 1.3} ${b * 0.5} 0 0z" fill="${C.ribbon}" stroke="${C.ribbonDark}" stroke-width="${Math.max(1, bw * 0.08)}" stroke-linejoin="round"/>
        <path d="M${x} ${y0}l${-b * 0.5} ${b * 0.9}M${x} ${y0}l${b * 0.45} ${b * 0.95}" stroke="${C.ribbon}" stroke-width="${Math.max(2, bw * 0.3)}" stroke-linecap="round"/>
        <circle cx="${x}" cy="${y0}" r="${b * 0.22}" fill="${C.ribbonDark}"/></g>
      </g></g>`;
    }

    // The picture cards, 100 units square, drawn here.
    function cardArt(kind) {
      switch (kind) {
        case 'star': return `<path d="M50 8L61 38L93 39L68 58L77 90L50 72L23 90L32 58L7 39L39 38Z" fill="#ffd23f" stroke="#3a2312" stroke-width="3" stroke-linejoin="round"/>
          <circle cx="42" cy="50" r="4" fill="#3a2312"/><circle cx="58" cy="50" r="4" fill="#3a2312"/><circle cx="43.4" cy="48.6" r="1.3" fill="#fff"/><circle cx="59.4" cy="48.6" r="1.3" fill="#fff"/>
          <path d="M42 60Q50 67 58 60" stroke="#3a2312" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="35" cy="58" r="3.6" fill="#ff8f8f" opacity="0.7"/><circle cx="65" cy="58" r="3.6" fill="#ff8f8f" opacity="0.7"/>`;
        case 'movie': return `<path d="M24 34h52l-7 58H31z" fill="#fff" stroke="#3a2312" stroke-width="3" stroke-linejoin="round"/>
          <path d="M33 34l3 58M45 34l1 58M55 34l-1 58M67 34l-3 58" stroke="#ef4444" stroke-width="6"/>
          ${[[30, 30, 9], [42, 24, 10], [55, 26, 10], [67, 30, 9], [36, 18, 8], [50, 14, 9], [62, 19, 8]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fffaf0" stroke="#c9a24a" stroke-width="2"/>`).join('')}
          <path d="M24 34h52" stroke="#3a2312" stroke-width="3"/>`;
        case 'pajamas': return `<circle cx="28" cy="40" r="11" fill="#b9773d" stroke="#3a2312" stroke-width="3"/><circle cx="72" cy="40" r="11" fill="#b9773d" stroke="#3a2312" stroke-width="3"/>
          <circle cx="50" cy="60" r="30" fill="#c98a4f" stroke="#3a2312" stroke-width="3"/><ellipse cx="50" cy="70" rx="13" ry="10" fill="#f0d0a6"/>
          <circle cx="40" cy="56" r="3.5" fill="#3a2312"/><circle cx="60" cy="56" r="3.5" fill="#3a2312"/><ellipse cx="50" cy="66" rx="4.5" ry="3.4" fill="#3a2312"/><path d="M45 73q5 4 10 0" stroke="#3a2312" stroke-width="2.4" fill="none" stroke-linecap="round"/>
          <path d="M22 36Q40 2 80 16Q66 30 76 40Q50 26 22 36Z" fill="#3b82f6" stroke="#3a2312" stroke-width="3" stroke-linejoin="round"/><circle cx="83" cy="14" r="7" fill="#fff" stroke="#3a2312" stroke-width="2.5"/>
          <path d="${K.star(40, 24, 4)}" fill="#fde047"/><path d="${K.star(58, 18, 3.4)}" fill="#fde047"/>`;
        case 'pizza': return `<path d="M50 92L14 22Q50 6 86 22Z" fill="#fcd34d" stroke="#3a2312" stroke-width="3" stroke-linejoin="round"/>
          <path d="M14 22Q50 6 86 22L82 30Q50 15 18 30Z" fill="#d9822b" stroke="#3a2312" stroke-width="3" stroke-linejoin="round"/>
          <circle cx="44" cy="40" r="7" fill="#dc2626"/><circle cx="60" cy="50" r="6.5" fill="#dc2626"/><circle cx="47" cy="64" r="6" fill="#dc2626"/><circle cx="34" cy="36" r="2" fill="#16a34a"/><circle cx="62" cy="36" r="2" fill="#16a34a"/><circle cx="52" cy="78" r="2" fill="#16a34a"/>`;
        case 'games': return `<g transform="rotate(-12 34 54)"><rect x="12" y="32" width="44" height="44" rx="9" fill="#fff" stroke="#3a2312" stroke-width="3"/>
          <circle cx="24" cy="44" r="4.5" fill="#ef4444"/><circle cx="34" cy="54" r="4.5" fill="#ef4444"/><circle cx="44" cy="64" r="4.5" fill="#ef4444"/></g>
          <g transform="rotate(14 66 50)"><rect x="46" y="28" width="42" height="42" rx="9" fill="#3b82f6" stroke="#3a2312" stroke-width="3"/>
          <circle cx="57" cy="39" r="4.3" fill="#fff"/><circle cx="77" cy="39" r="4.3" fill="#fff"/><circle cx="57" cy="59" r="4.3" fill="#fff"/><circle cx="77" cy="59" r="4.3" fill="#fff"/></g>`;
        default: return `<circle cx="80" cy="18" r="9" fill="#fde047" stroke="#d4a106" stroke-width="2"/>
          <path d="M20 90V30M36 90V30" stroke="#ef4444" stroke-width="5" stroke-linecap="round"/><path d="M20 42h16M20 56h16M20 70h16" stroke="#ef4444" stroke-width="4"/>
          <path d="M36 32Q60 34 66 62Q70 80 90 84" fill="none" stroke="#3a2312" stroke-width="13" stroke-linecap="round"/><path d="M36 32Q60 34 66 62Q70 80 90 84" fill="none" stroke="#3b82f6" stroke-width="8" stroke-linecap="round"/>
          <circle cx="74" cy="44" r="8" fill="#22c55e" stroke="#3a2312" stroke-width="2.5"/><path d="M12 90h80" stroke="#3a2312" stroke-width="3" stroke-linecap="round"/>`;
      }
    }
    function cardSVG() {
      const { w, h } = G;
      const ch = clamp(Math.min(h * 0.66, w * 0.62 / 0.82), 60, 560), cw = ch * 0.82, x = w / 2, y = h * 0.42;
      G.card = { x, y, w: cw, h: ch };
      const kind = cardKind();
      const accent = { movie: '#ef4444', pajamas: '#3b82f6', pizza: '#f59e0b', games: '#8b5cf6', star: '#facc15' }[kind] || '#22c55e';
      const art = ch * 0.56, ax = x - art / 2, ay = y - ch / 2 + ch * 0.07;
      return `<g id="tcCard" style="display:none"><g id="tcCardIn">
        <rect x="${x - cw / 2 + ch * 0.015}" y="${y - ch / 2 + ch * 0.025}" width="${cw}" height="${ch}" rx="${ch * 0.07}" fill="#000" opacity="0.22"/>
        <rect x="${x - cw / 2}" y="${y - ch / 2}" width="${cw}" height="${ch}" rx="${ch * 0.07}" fill="${C.card}" stroke="${accent}" stroke-width="${Math.max(2, ch * 0.025)}"/>
        <rect x="${x - cw / 2 + ch * 0.05}" y="${ay - ch * 0.02}" width="${cw - ch * 0.1}" height="${art + ch * 0.04}" rx="${ch * 0.05}" fill="${accent}" opacity="0.14"/>
        <g transform="translate(${ax} ${ay}) scale(${art / 100})">${cardArt(kind)}</g>
        <g id="tcCardText">${K.textSVG(K.reward(), x, y + ch * 0.33, cw * 0.86, ch * 0.24, { fill: C.cardText, maxSize: ch * 0.13, lines: 2 })}</g>
      </g></g>`;
    }

    function chestSVG() {
      const { cx, CW, top, lidH, seam, bot, bodyH } = G, x0 = cx - CW / 2, sw = Math.max(1.5, CW * 0.008), band = CW * 0.06;
      let planks = '';
      for (let i = 1; i < 4; i++) planks += `M${x0} ${seam + bodyH * i / 4}H${x0 + CW}`;
      return `<g id="tcBody">
        <rect x="${x0}" y="${seam}" width="${CW}" height="${bodyH}" rx="${CW * 0.02}" fill="url(#tcWood)" stroke="${C.ink}" stroke-width="${sw}"/>
        <path d="${planks}" stroke="${C.woodDark}" stroke-width="${sw * 0.8}" opacity="0.8"/>
        ${[x0 + band * 0.2, cx - band / 2, x0 + CW - band * 1.2].map(x => `<rect x="${x}" y="${seam}" width="${band}" height="${bodyH}" fill="${C.band}" stroke="${C.bandDark}" stroke-width="${sw * 0.8}"/>`).join('')}
        ${G.rows === 2 ? `<rect x="${x0}" y="${seam + bodyH * 0.5 - band * 0.3}" width="${CW}" height="${band * 0.6}" fill="${C.band}" stroke="${C.bandDark}" stroke-width="${sw * 0.8}"/>` : ''}
      </g>
      <g id="tcLidOpen" style="display:none">
        <path d="M${x0 + CW * 0.02} ${seam}L${x0 + CW * 0.08} ${seam - lidH * 1.5}H${x0 + CW * 0.92}L${x0 + CW * 0.98} ${seam}Z" fill="${C.inner}" stroke="${C.ink}" stroke-width="${sw}" stroke-linejoin="round"/>
        <path d="M${x0 + CW * 0.12} ${seam - lidH * 0.3}L${x0 + CW * 0.15} ${seam - lidH * 1.3}H${x0 + CW * 0.85}L${x0 + CW * 0.88} ${seam - lidH * 0.3}Z" fill="${C.woodDark}" opacity="0.6"/>
      </g>
      <g id="tcLid">
        <path d="M${x0} ${seam}V${top + lidH * 0.45}Q${x0} ${top} ${x0 + CW * 0.1} ${top}H${x0 + CW * 0.9}Q${x0 + CW} ${top} ${x0 + CW} ${top + lidH * 0.45}V${seam}Z" fill="url(#tcWood)" stroke="${C.ink}" stroke-width="${sw}" stroke-linejoin="round"/>
        <path d="M${x0} ${top + lidH * 0.55}H${x0 + CW}" stroke="${C.woodDark}" stroke-width="${sw * 0.8}" opacity="0.8"/>
        ${[x0 + band * 0.2, cx - band / 2, x0 + CW - band * 1.2].map(x => `<rect x="${x}" y="${top + lidH * 0.02}" width="${band}" height="${lidH * 0.98}" fill="${C.band}" stroke="${C.bandDark}" stroke-width="${sw * 0.8}"/>`).join('')}
        <rect x="${x0 - CW * 0.01}" y="${seam - lidH * 0.12}" width="${CW * 1.02}" height="${lidH * 0.14}" rx="${lidH * 0.05}" fill="${C.woodHi}" stroke="${C.ink}" stroke-width="${sw}"/>
      </g>`;
    }
    function giftSVG() {
      const { cx, CW, top, lidH, seam, bot, bodyH } = G, x0 = cx - CW / 2, sw = Math.max(1.5, CW * 0.008);
      const rnd = K.rng(41);
      let dots = '';
      for (let i = 0; i < 26; i++) dots += `<circle cx="${(x0 + rnd() * CW).toFixed(1)}" cy="${(seam + rnd() * bodyH).toFixed(1)}" r="${(CW * 0.018).toFixed(1)}" fill="${C.paperDot}" opacity="0.7"/>`;
      const b = CW * 0.16;
      return `<clipPath id="tcBoxClip"><rect x="${x0}" y="${seam}" width="${CW}" height="${bodyH}"/></clipPath>
      <g id="tcBody"><rect x="${x0}" y="${seam}" width="${CW}" height="${bodyH}" rx="${CW * 0.015}" fill="${C.paper}" stroke="${C.ink}" stroke-width="${sw}"/><g clip-path="url(#tcBoxClip)">${dots}</g></g>
      <g id="tcLidOpen" style="display:none"></g>
      <g id="tcLid">
        <rect x="${x0 - CW * 0.03}" y="${top + lidH * 0.45}" width="${CW * 1.06}" height="${lidH * 0.55}" rx="${CW * 0.015}" fill="${C.paperDark}" stroke="${C.ink}" stroke-width="${sw}"/>
        <path d="M${cx} ${top + lidH * 0.5}c${-b * 1.6} ${-b * 1.4} ${-b * 2} ${b * 0.5} 0 0zM${cx} ${top + lidH * 0.5}c${b * 1.6} ${-b * 1.4} ${b * 2} ${b * 0.5} 0 0z" fill="${C.ribbon}" stroke="${C.ribbonDark}" stroke-width="${sw * 1.2}" stroke-linejoin="round"/>
        <circle cx="${cx}" cy="${top + lidH * 0.5}" r="${b * 0.28}" fill="${C.ribbonDark}" stroke="${C.ink}" stroke-width="${sw * 0.8}"/>
      </g>`;
    }

    function build(w, h) {
      G = geo(w, h);
      C = K.dark ? PAL.dark : PAL.light;
      G.slotW = (G.CW * 0.86) / G.cols;
      const { floorY, cx, m, CW } = G;
      let rays = '';
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r = Math.max(w, h); rays += `M${cx} ${G.seam}L${cx + Math.cos(a - 0.12) * r} ${G.seam + Math.sin(a - 0.12) * r}L${cx + Math.cos(a + 0.12) * r} ${G.seam + Math.sin(a + 0.12) * r}Z`; }
      let o = `<defs>
        <radialGradient id="tcBg" cx="0.5" cy="0.55" r="0.75"><stop offset="0" stop-color="${C.bg1}"/><stop offset="1" stop-color="${C.bg2}"/></radialGradient>
        <linearGradient id="tcWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.woodHi}"/><stop offset="1" stop-color="${C.wood}"/></linearGradient>
        <linearGradient id="tcBrass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.brassDark}"/><stop offset="0.35" stop-color="${C.brassHi}"/><stop offset="0.65" stop-color="${C.brass}"/><stop offset="1" stop-color="${C.brassDark}"/></linearGradient>
        <radialGradient id="tcGlow"><stop offset="0" stop-color="${C.glow}" stop-opacity="0.95"/><stop offset="1" stop-color="${C.glow}" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="${w}" height="${h}" fill="url(#tcBg)"/>
      <g class="tc-spin" style="transform-origin:${cx}px ${G.seam}px"><path d="${rays}" fill="${C.ray}"/></g>
      <rect x="0" y="${floorY}" width="${w}" height="${h - floorY}" fill="${C.floor}"/><path d="M0 ${floorY}H${w}" stroke="${C.floorLine}" stroke-width="${Math.max(1, h * 0.006)}"/>
      ${[0.2, 0.45, 0.7, 0.9].map(f => `<path d="M${w * f} ${floorY}l${-w * 0.04} ${h - floorY}" stroke="${C.floorDark}" stroke-width="${Math.max(1, h * 0.004)}"/>`).join('')}
      <ellipse cx="${cx}" cy="${floorY}" rx="${CW * 0.56}" ry="${CW * 0.045}" fill="#000" opacity="0.22"/>
      <g id="tcBeams" style="display:none" class="tc-beams"><path d="M${cx - CW * 0.4} ${G.seam}L${cx - CW * 0.9} ${-h * 0.1}H${cx - CW * 0.45}Z M${cx - CW * 0.12} ${G.seam}L${cx - CW * 0.25} ${-h * 0.1}H${cx + CW * 0.05}Z M${cx + CW * 0.2} ${G.seam}L${cx + CW * 0.3} ${-h * 0.1}H${cx + CW * 0.65}Z" fill="${C.glow}" opacity="0.45"/>
        <ellipse cx="${cx}" cy="${G.seam}" rx="${CW * 0.6}" ry="${CW * 0.35}" fill="url(#tcGlow)"/></g>
      <g id="tcChest">${gift() ? giftSVG() : chestSVG()}`;
      G.locks.forEach((L, i) => { o += gift() ? ribbonSVG(i, L) : `<g transform="translate(${L.x} ${L.hy})"><path d="M${-G.LW * 0.2} 0a${G.LW * 0.2} ${G.LW * 0.16} 0 0 0 ${G.LW * 0.4} 0" fill="none" stroke="${C.steelDark}" stroke-width="${Math.max(2, G.LW * 0.07)}"/></g><g transform="translate(${L.x} ${L.y}) scale(${L.s})">${lockSVG(i)}</g>`; });
      o += `</g>${cardSVG()}`;
      K.stage.innerHTML = `<svg viewBox="0 0 ${w} ${h}" xmlns="${K.SVGNS}" aria-hidden="true">${o}</svg>`;
    }

    // State at step v: locks gone, and dots on the next one.
    function show(v) {
      const at = Math.round(v), n = per();
      for (let i = 0; i < G.n; i++) {
        const g = $('tcLock' + i); if (!g) continue;
        const p = perOf(i), done = clamp(at - i * n, 0, p);
        g.style.display = done >= p ? 'none' : '';
        set($('tcLockIn' + i), { transform: '', opacity: 1 });
        set($('tcShackle' + i), { transform: '' });
        for (let j = 0; j < p && p > 1; j++) set($('tcDot' + i + '_' + j), { fill: j < done ? (gift() ? '#fff' : C.dotOn) : (gift() ? C.ribbonDark : C.dotOff) });
      }
    }

    async function step(from, to, c, last, back) {
      if (back || K.reduce) { show(to); return; }
      for (let k = from; k < to; k++) {
        const i = Math.floor(k / per()), j = k % per(), p = perOf(i), L = G.locks[i];
        if (!L) break;
        const inner = $('tcLockIn' + i), sh = $('tcShackle' + i);
        if (p > 1) {
          const dot = $('tcDot' + i + '_' + j);
          set(dot, { fill: gift() ? '#fff' : C.dotOn });
          K.sfx.click();
          await c.tween(220, e => set(inner, { transform: `rotate(${Math.sin(e * Math.PI * 3) * 6 * (1 - e)} ${gift() ? L.x : 0} ${gift() ? G.seam : 0})` }), E.linear);
        }
        if (j === p - 1) {
          // The lock opens and drops away.
          K.sfx.click(); K.sfx.boing();
          if (gift()) {
            await c.tween(160, e => set(sh, { transform: `translate(0 ${-G.LH * 0.15 * e})` }), E.out);
            const fall = G.h - G.seam;
            await c.tween(520, e => { set(sh, { transform: `translate(${e * G.slotW * 0.6} ${-G.LH * 0.15 + e * e * fall}) rotate(${e * 200} ${L.x} ${G.seam})` }); set(inner, { opacity: 1 - e }); }, E.linear);
          } else {
            await c.tween(160, e => set(sh, { transform: `translate(${e * 8} ${-18 * e}) rotate(${-25 * e} 22 44)` }), E.back);
            const fall = (G.h - L.y) / L.s + 120;
            const dir = i % 2 ? 1 : -1;
            await c.tween(560, e => set(inner, { transform: `translate(${dir * 60 * e} ${fall * e * e}) rotate(${dir * 160 * e})`, opacity: 1 - e * 0.4 }), E.linear);
          }
          K.burst(L.x, L.hy, 12, { shape: 'star', colors: [C.brassHi, '#fff', C.glow], speed: G.LH * 3, spread: 6.3, g: 200, size: Math.max(5, G.LH * 0.1), life: 0.7, sway: 0 });
          $('tcLock' + i).style.display = 'none';
        }
      }
    }

    async function payoff(c) {
      const { cx, seam, CW, h, m } = G;
      // A rattle, then the lid.
      const chest = $('tcChest');
      await c.tween(500, (e, t) => set(chest, { transform: `rotate(${Math.sin(t * 40) * 2.2 * (1 - t)} ${cx} ${G.floorY})` }), E.linear);
      set(chest, { transform: '' });
      const lid = $('tcLid');
      if (gift()) {
        K.sfx.boing();
        await c.tween(700, e => set(lid, { transform: `translate(${e * G.w * 0.7} ${-e * h * 0.9}) rotate(${e * 70} ${cx} ${G.top})` }), E.in2);
        lid.style.display = 'none';
        K.burst(cx, seam, 70, { speed: h * 1.3, spread: 1.6, size: Math.max(6, m * 0.022), life: 3, g: h * 1.3 });
      } else {
        K.sfx.creak();
        const open = $('tcLidOpen');
        open.style.display = '';
        await c.tween(650, e => {
          set(lid, { transform: `translate(0 ${seam}) scale(1 ${Math.max(0.01, 1 - e)}) translate(0 ${-seam})` });
          set(open, { transform: `translate(0 ${seam}) scale(1 ${Math.max(0.01, e)}) translate(0 ${-seam})` });
        }, E.inOut);
        lid.style.display = 'none';
        K.burst(cx, seam, 40, { shape: 'coin', colors: ['#fcd34d', '#fbbf24', '#f59e0b'], speed: h * 1.1, spread: 1.4, size: Math.max(7, m * 0.03), life: 99, g: h * 1.6, floor: G.floorY - m * 0.01, bounce: 0.3, sway: 0, extra: () => ({ keep: true, floor: G.floorY - Math.random() * m * 0.02 }) });
        K.burst(cx, seam, 14, { shape: 'gem', colors: ['#ef4444', '#3b82f6', '#22c55e', '#a855f7'], speed: h * 1.0, spread: 1.4, size: Math.max(8, m * 0.035), life: 99, g: h * 1.6, sway: 0, extra: () => ({ keep: true, floor: G.floorY - Math.random() * m * 0.02 }) });
      }
      // Light pours out, and the reward rises on its card.
      $('tcBeams').style.display = '';
      K.sfx.chime();
      const card = $('tcCard'), inn = $('tcCardIn'), cd = G.card;
      card.style.display = '';
      await c.tween(900, e => set(inn, { transform: `translate(${cd.x} ${lerp(seam, cd.y, e)}) scale(${Math.max(0.05, e)}) translate(${-cd.x} ${-cd.y})` }), E.back);
      K.sfx.fanfare();
      K.burst(cd.x, cd.y - cd.h * 0.3, 40, { shape: 'star', colors: ['#ffd23f', '#fff4c4', '#ffffff'], speed: m * 1.4, spread: 6.3, g: m * 0.6, size: Math.max(6, m * 0.024), life: 1.6, sway: 0 });
    }

    function final() {
      show(K.goal);
      if (gift()) $('tcLid').style.display = 'none';
      else { $('tcLid').style.display = 'none'; $('tcLidOpen').style.display = ''; set($('tcLidOpen'), { transform: '' }); }
      $('tcBeams').style.display = '';
      $('tcCard').style.display = ''; set($('tcCardIn'), { transform: '' });
      if (K.reduce && !K.FX.parts.length) {
        // Reduce motion: the coins already lie on the floor.
        if (!gift()) K.burst(G.cx, G.seam, 24, { shape: 'coin', colors: ['#fcd34d', '#fbbf24', '#f59e0b'], speed: G.h * 0.9, spread: 2.2, size: Math.max(7, G.m * 0.03), g: G.h * 1.6, stillT: 3, sway: 0, extra: () => ({ floor: G.floorY - Math.random() * G.m * 0.02 }) });
        else K.burst(G.cx, G.seam, 50, { speed: G.h * 1.1, spread: 2.6, size: Math.max(6, G.m * 0.022), g: G.h * 1.3, stillT: 0.3 });
      }
    }

    return K.mode({
      build, show, step, payoff, final,
      rewardBox: (w, h) => ({ x: w * 0.05, y: G.card.y + G.card.h * 0.12, w: w * 0.9, h: G.card.h * 0.38 })   // (over the card's words)
    });
  }
});
