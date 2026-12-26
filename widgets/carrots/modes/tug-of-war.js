/*
 * Tug of war: the class pulls a rope against the Grumpus, a fuzzy grumpy monster. Each step is a class heave and the
 * flag slides toward the gold line. The ‹ on his side is his tug, so a step back is never the class's fault. At the
 * goal he lands in the mud puddle with a splat, mud flies across the window, and he gives a thumbs-up.
 */
Carrots.mode({
  key: 'tug-of-war',
  css: `
    .tw-twinkle { animation: twTwinkle 3s ease-in-out infinite; }
    @keyframes twTwinkle { 50% { opacity: 0.25; } }
    .tw-drift { animation: twDrift 15s ease-in-out infinite alternate; }
    @keyframes twDrift { from { transform: translateX(-12px); } to { transform: translateX(14px); } }
    .tw-bub { animation: twBub 2.4s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
    @keyframes twBub { 0%, 60%, 100% { transform: scale(1); opacity: 0.9; } 80% { transform: scale(1.6); opacity: 0; } }
    .tw-near .tw-skid-wrap { animation: twSkid 0.16s linear infinite; }
    @keyframes twSkid { 0%, 100% { transform: translateX(0); } 50% { transform: translateX(1.4px); } }
    .tw-won .tw-kid { animation: twCheer 0.7s ease-in-out infinite; animation-delay: var(--d); transform-box: fill-box; transform-origin: 50% 100%; }
    @keyframes twCheer { 0%, 100% { transform: none; } 50% { transform: translateY(-10%); } }
    #twMud { pointer-events: none; }
  `,
  html: '',
  start(api) {
    'use strict';
    const K = api.kit();
    const { el, set, $, lerp, clamp, E } = K;
    let G = null, C = null;

    const PAL = {
      light: {
        sky1: '#86cdf3', sky2: '#e3f5fd', hill: '#a8d98c', hill2: '#90cc74', grass: '#7cc35f', grass2: '#6fb653', grassLine: '#5fa046', cloud: '#fff',
        mud: '#7b5230', mudDark: '#5c3b20', mudHi: '#a2734a', rope: '#d9b37a', ropeDark: '#a8834c', flag: '#ef4444', flagDark: '#b91c1c',
        gold: '#f6b400', goldHi: '#ffe38a', chalk: '#ffffff', fur: '#7d5fc9', furDark: '#5a3fa0', furHi: '#9c82e0', belly: '#b9a5ee', horn: '#fff1cf',
        ink: '#2a1f3d', banner: '#ffffff', bannerText: '#2a1f3d', sun: '#ffd23f'
      },
      dark: {
        sky1: '#0f1a33', sky2: '#25375f', hill: '#284638', hill2: '#203c30', grass: '#2f5a37', grass2: '#295031', grassLine: '#1f4027', cloud: '#3a4a6b',
        mud: '#5e3e24', mudDark: '#43291a', mudHi: '#7f5534', rope: '#c9a46b', ropeDark: '#94723f', flag: '#f05252', flagDark: '#b42323',
        gold: '#ffc21a', goldHi: '#fff0a8', chalk: '#e5e7eb', fur: '#7a5cc4', furDark: '#563c99', furHi: '#9278d6', belly: '#ad99e3', horn: '#f6e7c4',
        ink: '#140f22', banner: '#f3f4f6', bannerText: '#1f1730', sun: '#f3efd6'
      }
    };
    const KIDS = [
      { skin: '#f1c27d', hair: '#3b2219', shirt: '#2563eb', style: 0 },
      { skin: '#8d5524', hair: '#1b1b1b', shirt: '#f59e0b', style: 1 },
      { skin: '#e0ac69', hair: '#d9a441', shirt: '#22c55e', style: 2 }
    ];

    const vertical = () => G && G.vert;

    function geo(w, h) {
      const vert = h > w * 1.2, m = Math.min(w, h), his = K.opt('start') === 'his';
      if (!vert) {
        const groundY = h * 0.8;
        const KH = clamp(Math.min(h * 0.3, w * 0.15), 20, 260), GH = KH * 1.5;
        const sp = KH * 0.42, mg = Math.max(6, w * 0.02);
        const hK = mg + KH * 0.46 + sp * 2 + KH * 0.3;
        const hand = GH * 0.42;
        const gap = Math.max(KH * 0.35, w * 0.04);
        const room = w - mg - GH * 0.46 - hK - gap - hand * 2;
        const D = room / (2 + (his ? 0.6 : 0));
        const goalX = hK + gap;
        const pX = goalX + D + hand;
        const ropeY = groundY - KH * 0.56;
        return { w, h, m, vert, his, groundY, KH, GH, sp, mg, hK, hand, D, goalX, pX, ropeY, startHand: pX + D + (his ? 0.6 * D : 0), goalHand: pX - hand };
      }
      // Tall: the rope runs top to bottom. The class is at the bottom, seen from behind; the Grumpus faces them.
      const KH = clamp(Math.min(h * 0.17, w * 0.34), 20, 220), GH = KH * 1.45;
      const ropeX = w / 2, mg = Math.max(6, h * 0.02);
      const hK = h - mg - KH * 0.62 - KH * 0.88;   // the front kid's hands
      const hand = GH * 0.3;           // hands sit this far above his feet
      const gap = KH * 0.5;
      const top = mg + GH * 0.95;      // his feet can't go above this
      const room = hK - gap - top - hand;
      const D = room / (2 + (his ? 0.6 : 0));
      const goalY = hK - gap;
      const pY = goalY - D + hand;     // the puddle: his feet land here
      return { w, h, m, vert, his, KH, GH, mg, hK, hand, D, goalY, pY, ropeX, startHand: pY - hand - D - (his ? 0.6 * D : 0), goalHand: pY - hand };
    }

    // A fuzzy outline around an ellipse.
    function fuzzD(cx, cy, rx, ry, n, bump, seed) {
      const rnd = K.rng(seed || 3);
      let d = '';
      for (let i = 0; i <= n; i++) {
        const a = i / n * Math.PI * 2, b = (i + 0.5) / n * Math.PI * 2, k = 1 + bump * (0.6 + rnd() * 0.8);
        const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
        const qx = cx + Math.cos(b - Math.PI / n) * rx * k, qy = cy + Math.sin(b - Math.PI / n) * ry * k;
        d += i ? `Q${qx.toFixed(1)} ${qy.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}` : `M${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      return d + 'Z';
    }

    // The Grumpus, 100 units tall, feet at 0,0, facing the viewer. Faces: grumpy, smug, strain, happy.
    function grumpusSVG() {
      const v = vertical();
      const arms = v
        ? `<path d="M-30 -52Q-26 -30 -7 -27M30 -52Q26 -30 7 -27" fill="none" stroke="${C.furDark}" stroke-width="11" stroke-linecap="round"/><circle cx="-6" cy="-27" r="6.5" fill="${C.fur}" stroke="${C.ink}" stroke-width="2"/><circle cx="6" cy="-27" r="6.5" fill="${C.fur}" stroke="${C.ink}" stroke-width="2"/>`
        : `<path d="M-28 -50Q-38 -50 -42 -55M-20 -40Q-34 -44 -42 -52" fill="none" stroke="${C.furDark}" stroke-width="11" stroke-linecap="round"/><circle cx="-43" cy="-54" r="7" fill="${C.fur}" stroke="${C.ink}" stroke-width="2"/>`;
      return `<g id="twGrumBody">
        <ellipse cx="-15" cy="-3" rx="13" ry="6" fill="${C.furDark}" stroke="${C.ink}" stroke-width="2"/><ellipse cx="15" cy="-3" rx="13" ry="6" fill="${C.furDark}" stroke="${C.ink}" stroke-width="2"/>
        <path d="M-21 -86l-4 -14l12 9Z M21 -86l4 -14l-12 9Z" fill="${C.horn}" stroke="${C.ink}" stroke-width="2" stroke-linejoin="round"/>
        <path d="${fuzzD(0, -48, 35, 42, 26, 0.13, 5)}" fill="${C.fur}" stroke="${C.ink}" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="${fuzzD(0, -34, 21, 20, 16, 0.1, 8)}" fill="${C.belly}" opacity="0.85"/>
        <path d="M-26 -70q6 -8 14 -10M8 -84q8 0 14 6" stroke="${C.furHi}" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.8"/>
        <g id="twMudOn" style="display:none" fill="${C.mud}" stroke="${C.mudDark}" stroke-width="1.5">
          <path d="${fuzzD(-14, -30, 12, 9, 10, 0.2, 2)}"/><path d="${fuzzD(16, -46, 9, 8, 9, 0.2, 4)}"/><path d="${fuzzD(0, -88, 15, 7, 10, 0.25, 6)}"/>
          <path d="M-6 -84q1 8 -1 12M8 -85q1 6 0 9" stroke-width="3" stroke-linecap="round" fill="none" stroke="${C.mud}"/>
        </g>
        <g id="twFace"></g>
        <g id="twArms">${arms}</g>
        <g id="twThumb" style="display:none"><path d="M28 -50Q40 -60 42 -76" fill="none" stroke="${C.furDark}" stroke-width="11" stroke-linecap="round"/>
          <circle cx="43" cy="-79" r="8" fill="${C.fur}" stroke="${C.ink}" stroke-width="2"/><rect x="40" y="-96" width="7" height="13" rx="3.5" fill="${C.fur}" stroke="${C.ink}" stroke-width="2"/></g>
        <g id="twSweat" style="display:none" fill="#8fd3fb" stroke="#2f7fb0" stroke-width="1.2"><path d="M33 -80c3 5 5 8 2 11c-3 2 -7 0 -6 -4c0 -2 2 -4 4 -7z"/><path d="M-36 -72c3 5 5 8 2 11c-3 2 -7 0 -6 -4c0 -2 2 -4 4 -7z"/></g>
      </g>`;
    }
    function face(kind) {
      const v = vertical(), lx = v ? 0 : -2.2, ly = v ? 2 : 0.5;
      let f = '';
      if (kind === 'strain') {
        f = `<path d="M-19 -64l7 3l-7 3M19 -64l-7 3l7 3" fill="none" stroke="${C.ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
          <rect x="-11" y="-46" width="22" height="9" rx="2" fill="#fff" stroke="${C.ink}" stroke-width="2"/><path d="M-5.5 -46v9M0 -46v9M5.5 -46v9" stroke="${C.ink}" stroke-width="1.2"/>
          <ellipse cx="-20" cy="-50" rx="5" ry="3" fill="#ff7a90" opacity="0.6"/><ellipse cx="20" cy="-50" rx="5" ry="3" fill="#ff7a90" opacity="0.6"/>`;
      } else {
        const happy = kind === 'happy', smug = kind === 'smug';
        f = `<ellipse cx="-11" cy="-62" rx="8.5" ry="${happy ? 7 : 9}" fill="#fff" stroke="${C.ink}" stroke-width="2"/><ellipse cx="11" cy="-62" rx="8.5" ry="${happy ? 7 : 9}" fill="#fff" stroke="${C.ink}" stroke-width="2"/>
          <circle cx="${-11 + lx * 2}" cy="${-61 + ly * 2}" r="4" fill="${C.ink}"/><circle cx="${11 + lx * 2}" cy="${-61 + ly * 2}" r="4" fill="${C.ink}"/>
          <circle cx="${-12 + lx * 2}" cy="${-62.5 + ly * 2}" r="1.3" fill="#fff"/><circle cx="${10 + lx * 2}" cy="${-62.5 + ly * 2}" r="1.3" fill="#fff"/>`;
        if (happy) f += `<path d="M-22 -74q11 -6 22 0q11 -6 22 0" fill="none" stroke="${C.ink}" stroke-width="4.5" stroke-linecap="round"/><path d="M-10 -44q10 9 20 0" fill="${C.ink}" stroke="${C.ink}" stroke-width="2.5" stroke-linejoin="round"/><path d="M-4 -42.5h8v3h-8z" fill="#fff"/>`;
        else if (smug) f += `<path d="M-22 -73l20 3M4 -74q9 -6 18 -2" fill="none" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/><path d="M-10 -42q12 6 20 -4" fill="none" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>`;
        else f += `<path d="M-22 -76L-1 -68L22 -76" fill="none" stroke="${C.ink}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M-11 -38q11 -9 22 0" fill="none" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/><path d="M4 -42.5l2.5 -5l2.5 5z" fill="#fff" stroke="${C.ink}" stroke-width="1.2" stroke-linejoin="round"/>`;
      }
      $('twFace').innerHTML = f;
      $('twSweat').style.display = kind === 'strain' ? '' : 'none';
    }

    // A kid, 100 units tall, feet at 0,0. Side view facing right, or from behind for the tall window.
    function kidSVG(k, back, i) {
      const hair = [
        (x, y) => `<path d="M${x - 12} ${y + 1}a12 12 0 0 1 24 -2c-6 -6 -16 -6 -24 2z" fill="${k.hair}"/>`,
        (x, y) => `<circle cx="${x - 3}" cy="${y - 8}" r="9" fill="${k.hair}"/><circle cx="${x - 11}" cy="${y - 2}" r="7" fill="${k.hair}"/>`,
        (x, y) => `<path d="M${x - 13} ${y + 4}a13 13 0 0 1 25 -6l-4 -1c-4 -3 -12 -3 -16 1z" fill="${k.hair}"/><path d="M${x - 13} ${y}q-6 8 -2 16q3 -6 3 -12z" fill="${k.hair}"/>`
      ][k.style];
      if (back) {
        return `<g class="tw-kid" style="--d:${i * 0.08}s">
          <path d="M-8 0L-6 -40M8 0L6 -40" stroke="#334155" stroke-width="9" stroke-linecap="round"/>
          <path d="M-14 -66Q-14 -40 -12 -38H12Q14 -40 14 -66Q0 -74 -14 -66Z" fill="${k.shirt}" stroke="${C.ink}" stroke-width="2"/>
          <path d="M-12 -64Q-8 -80 -2 -92M12 -64Q8 -80 2 -92" fill="none" stroke="${k.skin}" stroke-width="7" stroke-linecap="round"/>
          <circle cx="0" cy="-80" r="12" fill="${k.skin}" stroke="${C.ink}" stroke-width="2"/>
          <path d="M-12 -79a12 12 0 0 1 24 0q0 6 -3 9q-9 3 -18 0q-3 -3 -3 -9z" fill="${k.hair}"/>
        </g>`;
      }
      return `<g class="tw-kid" style="--d:${i * 0.08}s">
        <path d="M-4 -40L-22 0M2 -40L14 0" stroke="#334155" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M-22 0h-6M14 0h8" stroke="${C.ink}" stroke-width="6" stroke-linecap="round"/>
        <path d="M-6 -42L-14 -70" stroke="${k.shirt}" stroke-width="20" stroke-linecap="round"/>
        <g class="tw-arm"><path d="M-12 -66L14 -56" stroke="${k.skin}" stroke-width="7" stroke-linecap="round"/></g>
        <circle cx="-16" cy="-82" r="12" fill="${k.skin}" stroke="${C.ink}" stroke-width="2"/>${hair(-16, -82)}
        <circle cx="-10" cy="-83" r="1.8" fill="${C.ink}"/><path d="M-11 -77q3 2 6 -1" fill="none" stroke="${C.ink}" stroke-width="1.6" stroke-linecap="round"/>
        <g class="tw-cheer" style="display:none"><path d="M-12 -66L-4 -98M-14 -66L-26 -96" stroke="${k.skin}" stroke-width="7" stroke-linecap="round"/></g>
      </g>`;
    }

    function build(w, h) {
      G = geo(w, h);
      C = K.dark ? PAL.dark : PAL.light;
      const rnd = K.rng(17);
      let o = `<defs><linearGradient id="twSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.sky1}"/><stop offset="1" stop-color="${C.sky2}"/></linearGradient>
        <pattern id="twTwist" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="${C.rope}"/><rect width="3" height="8" fill="${C.ropeDark}" opacity="0.55"/></pattern></defs>`;
      if (!G.vert) {
        const { groundY, pX, D, goalX, ropeY, KH, m } = G;
        o += `<rect width="${w}" height="${h}" fill="url(#twSky)"/>`;
        if (K.dark) for (let i = 0; i < 24; i++) o += `<circle class="tw-twinkle" style="animation-delay:${(rnd() * 3).toFixed(2)}s" cx="${(rnd() * w).toFixed(1)}" cy="${(rnd() * groundY * 0.6).toFixed(1)}" r="${((0.6 + rnd()) * Math.max(1, m / 450)).toFixed(2)}" fill="#fff7c2"/>`;
        const sr = clamp(m * 0.06, 6, 50);
        o += K.dark ? `<circle cx="${w * 0.86}" cy="${h * 0.14}" r="${sr}" fill="${C.sun}"/><circle cx="${w * 0.86 + sr * 0.4}" cy="${h * 0.14 - sr * 0.2}" r="${sr * 0.85}" fill="${C.sky1}"/>` : `<circle cx="${w * 0.86}" cy="${h * 0.15}" r="${sr}" fill="${C.sun}"/>`;
        const cl = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="tw-drift"><path d="M-40 10C-52 10 -52 -6 -40 -6C-40 -22 -18 -24 -12 -12C-6 -26 18 -26 22 -8C36 -12 44 4 32 10Z" fill="${C.cloud}" opacity="${K.dark ? 0.55 : 0.95}"/></g></g>`;
        o += cl(w * 0.18, h * 0.14, m / 300) + cl(w * 0.6, h * 0.24, m / 420);
        const hy = groundY - h * 0.16;
        o += `<path d="M0 ${hy}C${w * 0.25} ${hy - h * 0.08} ${w * 0.45} ${hy + h * 0.03} ${w * 0.7} ${hy - h * 0.04}S${w} ${hy} ${w} ${hy}V${groundY}H0Z" fill="${C.hill}"/>
          <rect x="0" y="${groundY - h * 0.02}" width="${w}" height="${h - groundY + h * 0.02}" fill="${C.grass}"/>
          <path d="M0 ${groundY - h * 0.02}H${w}" stroke="${C.grassLine}" stroke-width="${Math.max(1, h * 0.005)}"/>`;
        for (let i = 0; i < 30; i++) { const x = rnd() * w, y = groundY + rnd() * (h - groundY), s = m * 0.012; o += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}l${-s * 0.4} ${-s}M${x.toFixed(1)} ${y.toFixed(1)}l${s * 0.3} ${-s * 1.1}" stroke="${C.grassLine}" stroke-width="${Math.max(1, s * 0.25)}" stroke-linecap="round"/>`; }
        // Gold goal line on the class side, and the mud puddle in the middle.
        const gl = Math.max(3, m * 0.012);
        o += `<path d="M${goalX - gl * 2} ${h}L${goalX - gl / 2} ${groundY - h * 0.02}H${goalX + gl / 2}L${goalX + gl * 2} ${h}Z" fill="${C.gold}" stroke="#a86b00" stroke-width="1"/>
          <rect x="${goalX - gl * 0.4}" y="${ropeY - KH * 0.5}" width="${gl * 0.8}" height="${groundY - ropeY + KH * 0.5}" fill="${C.gold}" stroke="#a86b00" stroke-width="1"/>
          <path d="${K.star(goalX, ropeY - KH * 0.5, Math.max(6, KH * 0.14))}" fill="${C.gold}" stroke="#a86b00" stroke-width="${Math.max(1, KH * 0.012)}" stroke-linejoin="round"/>`;
        const prx = Math.max(D * 0.55, KH * 0.5), pry = prx * 0.24;
        G.puddle = { x: pX, y: groundY + pry * 0.2, rx: prx, ry: pry };
        o += puddleSVG(pX, groundY + pry * 0.2, prx, pry);
      } else {
        const { pY, goalY, D, ropeX, KH, m } = G;
        o += `<rect width="${w}" height="${h}" fill="${C.grass}"/>`;
        const band = h / 9;
        for (let i = 0; i < 9; i += 2) o += `<rect x="0" y="${i * band}" width="${w}" height="${band}" fill="${C.grass2}"/>`;
        for (let i = 0; i < 26; i++) { const x = rnd() * w, y = rnd() * h, s = m * 0.025; o += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}l${-s * 0.4} ${-s}M${x.toFixed(1)} ${y.toFixed(1)}l${s * 0.3} ${-s * 1.1}" stroke="${C.grassLine}" stroke-width="${Math.max(1, s * 0.25)}" stroke-linecap="round"/>`; }
        const gl = Math.max(3, m * 0.025);
        o += `<rect x="0" y="${goalY - gl / 2}" width="${w}" height="${gl}" fill="${C.gold}" stroke="#a86b00" stroke-width="1"/>
          <path d="${K.star(w * 0.1, goalY, Math.max(6, KH * 0.16))}" fill="${C.gold}" stroke="#a86b00" stroke-width="1.2" stroke-linejoin="round"/><path d="${K.star(w * 0.9, goalY, Math.max(6, KH * 0.16))}" fill="${C.gold}" stroke="#a86b00" stroke-width="1.2" stroke-linejoin="round"/>`;
        const prx = Math.min(w * 0.36, D * 0.9), pry = prx * 0.42;
        G.puddle = { x: ropeX, y: pY, rx: prx, ry: pry };
        o += puddleSVG(ropeX, pY, prx, pry);
      }
      // The rope and its flag, the Grumpus, the class.
      o += `<path id="twRopeTail" fill="none" stroke="${C.ropeDark}" stroke-linecap="round"/><path id="twRope" fill="none" stroke="url(#twTwist)" stroke-linecap="round"/>
        <g id="twFlag"></g>
        <g id="twGrum"><g class="tw-skid-wrap"><g id="twGrumLean">${grumpusSVG()}</g></g></g>
        <g id="twKids">${KIDS.map((k, i) => `<g id="twKid${i}">${kidSVG(k, G.vert, i)}</g>`).join('')}</g>
        <g id="twReward" style="display:none"></g>
        <g id="twMud" style="display:none"></g>`;
      K.stage.innerHTML = `<svg viewBox="0 0 ${w} ${h}" xmlns="${K.SVGNS}" aria-hidden="true">${o}</svg>`;
      placeKids(0);
      face('grumpy');
    }
    function puddleSVG(x, y, rx, ry) {
      return `<g id="twPuddle"><path d="${fuzzD(x, y, rx * 1.06, ry * 1.12, 16, 0.08, 9)}" fill="${C.mudDark}"/><path d="${fuzzD(x, y, rx, ry, 16, 0.06, 11)}" fill="${C.mud}"/>
        <ellipse cx="${x - rx * 0.3}" cy="${y - ry * 0.3}" rx="${rx * 0.28}" ry="${ry * 0.18}" fill="${C.mudHi}" opacity="0.7"/>
        <circle class="tw-bub" cx="${x + rx * 0.35}" cy="${y}" r="${Math.max(1.5, rx * 0.04)}" fill="${C.mudHi}"/><circle class="tw-bub" style="animation-delay:1.1s" cx="${x - rx * 0.1}" cy="${y + ry * 0.35}" r="${Math.max(1.2, rx * 0.03)}" fill="${C.mudHi}"/></g>`;
    }

    // The Grumpus's hands at step v, along the rope.
    function handAt(v) { return lerp(G.startHand, G.goalHand, clamp(v / K.goal, 0, 1)); }
    function placeKids(pull) {
      for (let i = 0; i < 3; i++) {
        const g = $('twKid' + i);
        if (!G.vert) {
          const s = G.KH / 100, x = G.hK - G.KH * 0.3 - (2 - i) * G.sp;
          set(g, { transform: `translate(${x} ${G.groundY}) rotate(${-14 - pull * 10}) scale(${s})` });
        } else {
          const s = G.KH / 100 * (1 - (2 - i) * 0.07), y = G.h - G.mg - i * G.KH * 0.31, x = G.ropeX + (i % 2 ? -1 : 1) * G.KH * 0.16;
          set(g, { transform: `translate(${x} ${y + pull * G.KH * 0.06}) scale(${s})` });
        }
      }
      // Front kid last, so the nearest one is on top in the tall window.
      if (G.vert) for (let i = 2; i >= 0; i--) $('twKids').appendChild($('twKid' + i));
    }
    function draw(v, lean) {
      const hand = handAt(v), s = G.GH / 100;
      lean = lean || 0;
      if (!G.vert) {
        const feet = hand + G.hand, ry = G.ropeY;
        set($('twGrum'), { transform: `translate(${feet} ${G.groundY}) scale(${s})` });
        set($('twGrumLean'), { transform: `rotate(${8 + lean})` });
        set($('twRope'), { d: `M${G.hK - G.KH * 0.12} ${ry}L${hand} ${ry}`, 'stroke-width': Math.max(3, G.KH * 0.07) });
        set($('twRopeTail'), { d: `M${G.hK - G.KH * 0.12} ${ry}L${G.mg} ${G.groundY - G.KH * 0.05}`, 'stroke-width': Math.max(3, G.KH * 0.07) });
        const fx = hand - G.D, fs = Math.max(7, G.KH * 0.3);
        $('twFlag').innerHTML = `<path d="M${fx - fs * 0.08} ${ry}L${fx} ${ry + fs * 1.5}L${fx + fs * 0.08} ${ry}Z" fill="${C.ink}"/><path d="M${fx} ${ry + fs * 0.1}L${fx + fs * 0.9} ${ry + fs * 0.5}L${fx} ${ry + fs * 0.95}Z" fill="${C.flag}" stroke="${C.flagDark}" stroke-width="${Math.max(1, fs * 0.06)}" stroke-linejoin="round"/>`;
      } else {
        const feet = hand + G.hand, rx = G.ropeX;
        set($('twGrum'), { transform: `translate(${rx} ${feet}) scale(${s * (1 - lean * 0.004)} ${s * (1 + lean * 0.002)})` });
        set($('twGrumLean'), { transform: '' });
        set($('twRope'), { d: `M${rx} ${G.hK}L${rx} ${hand}`, 'stroke-width': Math.max(3, G.KH * 0.08) });
        set($('twRopeTail'), { d: `M${rx} ${G.hK}L${rx} ${G.h}`, 'stroke-width': Math.max(3, G.KH * 0.08) });
        const fy = hand + G.D, fs = Math.max(7, G.KH * 0.3);
        $('twFlag').innerHTML = `<path d="M${rx} ${fy - fs * 0.45}L${rx + fs * 1.1} ${fy}L${rx} ${fy + fs * 0.45}Z" fill="${C.flag}" stroke="${C.flagDark}" stroke-width="${Math.max(1, fs * 0.06)}" stroke-linejoin="round"/><circle cx="${rx}" cy="${fy}" r="${fs * 0.16}" fill="${C.ink}"/>`;
      }
    }
    function show(v) {
      draw(v);
      const left = K.goal - v, near = left <= Math.max(1.001, K.goal * 0.15) && v < K.goal;
      face(near ? 'strain' : 'grumpy');
      K.stage.classList.toggle('tw-near', near);
    }

    async function step(from, to, c, last, back) {
      if (back) {
        // His tug: a smug little pull, his way.
        face('smug');
        await c.tween(420, e => { draw(lerp(from, to, e), -10 * Math.sin(Math.PI * e)); }, E.out);
        K.shown = to; draw(to);
        await c.wait(380);
        show(to);
        return;
      }
      // A class heave.
      const near = K.goal - to <= Math.max(1, K.goal * 0.15);
      if (!K.reduce) {
        if (near) {
          const sp = G.vert ? { x: G.ropeX, y: handAt(to) + G.hand } : { x: handAt(to) + G.hand, y: G.groundY };
          K.burst(sp.x, sp.y, 8, { shape: 'leaf', colors: [C.grassLine, C.grass2, '#8b6b46'], speed: 220, angle: G.vert ? -Math.PI / 2 : -Math.PI * 0.25, spread: 1.2, size: Math.max(4, G.KH * 0.06), life: 0.7, g: 600, sway: 0 });
        }
      }
      await c.tween(420, (e, t) => { placeKids(Math.sin(Math.PI * t)); K.shown = lerp(from, to, e); draw(K.shown, near ? -6 : 0); }, E.out);
      show(to);
    }

    function mudSplats() {
      const { w, h, m } = G, rnd = K.rng(23);
      let o = '';
      for (let i = 0; i < 9; i++) {
        const x = w * (0.08 + rnd() * 0.84), y = h * (0.06 + rnd() * 0.6), r = m * (0.05 + rnd() * 0.07);
        let drips = '';
        for (let j = 0; j < 2 + Math.floor(rnd() * 2); j++) { const dx = (rnd() - 0.5) * r * 1.2, dw = r * (0.16 + rnd() * 0.12); drips += `<rect class="tw-drip" x="${(x + dx - dw / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${dw.toFixed(1)}" height="${(r * 0.9).toFixed(1)}" rx="${(dw / 2).toFixed(1)}" data-len="${(r * (0.8 + rnd() * 1.6)).toFixed(1)}"/>`; }
        o += `<g class="tw-splat" data-x="${x}" data-y="${y}">${drips}<path d="${fuzzD(x, y, r, r * 0.9, 14, 0.35, 30 + i)}"/>
          <circle cx="${x + r * 1.3}" cy="${y - r * 0.6}" r="${r * 0.18}"/><circle cx="${x - r * 1.2}" cy="${y + r * 0.5}" r="${r * 0.13}"/><circle cx="${x - r * 0.4}" cy="${y - r * 1.25}" r="${r * 0.1}"/></g>`;
      }
      return o;
    }
    function rewardSVG() {
      const { w, h, m } = G;
      const bw = Math.min(w * 0.82, Math.max(w * 0.5, 160)), bh = clamp(Math.min(bw * 0.24, h * 0.16), 24, 150);
      const x = w / 2, y = Math.max(bh * 0.6 + 4, h * (G.vert ? 0.08 : 0.12));
      G.banner = { x, y, w: bw, h: bh };
      const t = bh * 0.5;
      return `<g id="twRewardIn"><path d="M${x - bw / 2 - t} ${y - bh * 0.3}h${t * 1.2}v${bh * 0.9}h${-t * 1.2}l${t * 0.45} ${-bh * 0.45}z" fill="${C.flagDark}"/>
        <path d="M${x + bw / 2 + t} ${y - bh * 0.3}h${-t * 1.2}v${bh * 0.9}h${t * 1.2}l${-t * 0.45} ${-bh * 0.45}z" fill="${C.flagDark}"/>
        <rect x="${x - bw / 2}" y="${y - bh / 2}" width="${bw}" height="${bh}" rx="${bh * 0.12}" fill="${C.banner}" stroke="${C.ink}" stroke-width="${Math.max(1.5, bh * 0.04)}"/>
        <g id="twRewardText">${K.textSVG(K.reward(), x, y, bw * 0.88, bh * 0.76, { fill: C.bannerText, maxSize: bh * 0.56, lines: 2 })}</g></g>`;
    }

    // His pose in the mud: sitting, splattered, thumb up.
    function mudPose() {
      const p = G.puddle, s = G.GH / 100;
      set($('twGrum'), { transform: `translate(${p.x} ${p.y + p.ry * 0.5}) scale(${s})` });
      set($('twGrumLean'), { transform: 'translate(0 8) scale(1.04 0.92)' });
      $('twMudOn').style.display = '';
      $('twArms').style.display = 'none';
      $('twThumb').style.display = '';
      face('happy');
      // The rope goes slack on the ground; the class cheers.
      $('twFlag').innerHTML = '';
      if (!G.vert) {
        set($('twRope'), { d: `M${G.hK - G.KH * 0.2} ${G.groundY - G.KH * 0.04}Q${(G.hK + p.x) / 2} ${G.groundY + G.KH * 0.12} ${p.x - p.rx * 0.6} ${G.groundY}` });
        for (let i = 0; i < 3; i++) { const g = $('twKid' + i); const x = G.hK - G.KH * 0.3 - (2 - i) * G.sp; set(g, { transform: `translate(${x} ${G.groundY}) scale(${G.KH / 100})` }); }
      } else {
        set($('twRope'), { d: `M${G.ropeX} ${G.hK}Q${G.ropeX + G.KH * 0.3} ${(G.hK + p.y) / 2} ${G.ropeX} ${p.y + p.ry * 0.6}` });
      }
      for (const e of document.querySelectorAll('.tw-cheer')) e.style.display = '';
      for (const e of document.querySelectorAll('.tw-arm')) e.style.display = 'none';
      K.stage.classList.add('tw-won');
      K.stage.classList.remove('tw-near');
    }

    async function payoff(c) {
      const p = G.puddle, s = G.GH / 100;
      K.stage.classList.remove('tw-near');
      // The big heave: he teeters at the edge, then topples face-first into the mud.
      face('strain');
      const from = handAt(K.goal) + G.hand;
      await c.tween(300, (e, t) => placeKids(Math.sin(Math.PI * t) * 1.4), E.out);
      face('grumpy');
      K.sfx.whoosh(0.5);
      await c.tween(520, e => {
        if (!G.vert) set($('twGrum'), { transform: `translate(${lerp(from, p.x, e)} ${G.groundY - Math.sin(Math.PI * e) * G.GH * 0.5}) rotate(${-110 * e}) scale(${s})` });
        else set($('twGrum'), { transform: `translate(${p.x} ${lerp(from, p.y, e) - Math.sin(Math.PI * e) * G.GH * 0.3}) scale(${s * (1 + 0.2 * e)} ${s * (1 - 0.5 * e)})` });
      }, E.in2);
      // Splat.
      K.sfx.splat();
      K.burst(p.x, p.y, 34, { shape: 'blob', colors: [C.mud, C.mudDark, C.mudHi], speed: G.m * 1.6, spread: 2.4, size: Math.max(5, G.m * 0.03), life: 1.6, g: G.m * 2.2, sway: 0, extra: () => ({ hi: 'rgba(255,255,255,0.25)' }) });
      const mud = $('twMud');
      mud.innerHTML = mudSplats(); mud.style.display = ''; set(mud, { fill: C.mud, opacity: 0.94 });
      const splats = [...mud.querySelectorAll('.tw-splat')];
      await c.tween(260, e => splats.forEach((g, i) => { const x = +g.dataset.x, y = +g.dataset.y, k = clamp(e * 1.6 - i * 0.07, 0, 1); set(g, { transform: `translate(${x} ${y}) scale(${Math.max(0.01, E.back(k))}) translate(${-x} ${-y})` }); }), E.linear);
      // He sits up in the mud while it drips down the window.
      mudPose();
      $('twReward').innerHTML = rewardSVG(); $('twReward').style.display = '';
      const rin = $('twRewardIn'), b = G.banner;
      set(rin, { transform: `translate(${b.x} ${b.y}) scale(0.01 1) translate(${-b.x} ${-b.y})` });
      const drips = [...mud.querySelectorAll('.tw-drip')];
      K.sfx.fanfare();
      await c.tween(1800, (e, t) => {
        drips.forEach(d => set(d, { height: (+d.dataset.len) * (0.4 + 1.6 * e) }));
        set(mud, { opacity: 0.94 * (1 - Math.max(0, (t - 0.55) / 0.45)) });
        set(rin, { transform: `translate(${b.x} ${b.y}) scale(${Math.min(1, E.back(Math.min(1, t * 2.5)))} 1) translate(${-b.x} ${-b.y})` });
      }, E.linear);
      mud.style.display = 'none';
    }

    function final() {
      draw(K.goal);
      mudPose();
      $('twReward').innerHTML = rewardSVG(); $('twReward').style.display = '';
      $('twMud').style.display = 'none';
    }

    return K.mode({
      build(w, h) { build(w, h); K.swap(G.vert ? 'top' : 'right'); },   // (the ‹ is his tug, on his side)
      show, step, payoff, final
    });
  }
});
