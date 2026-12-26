/*
 * Rocket: each step adds the next piece to a rocket on its pad, then fuel for longer goals. Go for launch is the other
 * look: the rocket stands ready and each step turns a station green. At the goal the room counts down 5, 4, 3, 2, 1,
 * the rocket lifts off, and it lands on the moon beside a flag with the finish line.
 */
Carrots.mode({
  key: 'rocket',
  css: `
    .rk-twinkle { animation: rkTwinkle 3s ease-in-out infinite; }
    @keyframes rkTwinkle { 50% { opacity: 0.25; } }
    .rk-drift { animation: rkDrift 15s ease-in-out infinite alternate; }
    @keyframes rkDrift { from { transform: translateX(-12px); } to { transform: translateX(14px); } }
    .rk-blink { animation: rkBlink 1.6s steps(1) infinite; }
    @keyframes rkBlink { 50% { opacity: 0.2; } }
    .rk-flame { animation: rkFlame 0.12s ease-in-out infinite alternate; transform-box: fill-box; transform-origin: 50% 0; }
    @keyframes rkFlame { from { transform: scaleY(0.9) scaleX(1.04); } to { transform: scaleY(1.08) scaleX(0.95); } }
    .rk-vapor { animation: rkVapor 1.8s ease-out infinite; transform-box: fill-box; transform-origin: center; }
    @keyframes rkVapor { 0% { transform: translate(0, 0) scale(0.4); opacity: 0; } 25% { opacity: 0.85; } 100% { transform: translate(var(--vx, 6px), 10px) scale(2.2); opacity: 0; } }
    :root[data-motion="reduce"] .rk-vapor { opacity: 0.7; transform: scale(1.4); }
  `,
  html: '',
  start(api) {
    'use strict';
    const K = api.kit(), { t } = api;
    const { set, $, lerp, clamp, E } = K;
    let G = null, C = null;

    const PAL = {
      light: {
        sky1: '#6ec1f0', sky2: '#d7f0fc', cloud: '#ffffff', hill: '#9fcf8a', hill2: '#86c070', ground: '#7db463', groundDark: '#5f9649',
        pad: '#b8bcc4', padDark: '#8b9099', tower: '#e2483d', towerDark: '#a8291f', white: '#fbfbfd', shade: '#d5d9e2', red: '#e63946', redDark: '#a61d2a',
        blue: '#2b6cd8', metal: '#8f97a3', metalDark: '#5e6672', glass: '#21406e', ink: '#1f2430', ghost: 'rgba(255,255,255,0.75)', ghostFill: 'rgba(255,255,255,0.18)',
        fuel: '#22c55e', fuelOff: 'rgba(255,255,255,0.55)', gauge: '#1f2937', vapor: '#ffffff', panel: '#1f2937', panelLine: '#374151', panelText: '#f9fafb',
        lampOff: '#5b1a1a', lampHalf: '#f59e0b', lampGo: '#22c55e', count: '#ffffff', countStroke: '#1f2430'
      },
      dark: {
        sky1: '#0c1631', sky2: '#25365e', cloud: '#3b4a6a', hill: '#25403a', hill2: '#1d362f', ground: '#24402f', groundDark: '#1a3023',
        pad: '#6b707a', padDark: '#4e535c', tower: '#c23a30', towerDark: '#82231b', white: '#eef0f5', shade: '#c3c8d3', red: '#e0414e', redDark: '#9c1f2b',
        blue: '#3f7be0', metal: '#7f8793', metalDark: '#4f5763', glass: '#1a3358', ink: '#10141c', ghost: 'rgba(200,220,255,0.55)', ghostFill: 'rgba(200,220,255,0.08)',
        fuel: '#4ade80', fuelOff: 'rgba(255,255,255,0.25)', gauge: '#0f172a', vapor: '#dfe6f0', panel: '#111827', panelLine: '#2b3647', panelText: '#f9fafb',
        lampOff: '#4a1717', lampHalf: '#fbbf24', lampGo: '#4ade80', count: '#ffffff', countStroke: '#0c1631'
      }
    };

    const go = () => K.opt('look') === 'go';
    const ALL = ['engines', 'tank1', 'fins', 'boosters', 'tank2', 'capsule', 'crew'];
    function pieces(N) {
      if (N >= 15) return ALL.slice();
      if (N >= 6) return ALL.filter(p => p !== 'boosters');
      const keep = ['tank1', 'capsule', 'crew', 'engines', 'fins'].slice(0, Math.max(1, N));
      return ALL.filter(p => keep.includes(p));
    }
    function plan() {
      const N = K.goal;
      if (go()) {
        // (No more than 10 stations, and fewer in a small window, so each can be read. Then each takes a few steps.)
        const per = Math.ceil(N / clamp(Math.floor((G.panel.h - G.panel.pad * 2) / 16), 3, 10));
        return { pieces: ALL.filter(p => p !== 'boosters'), fuel: 0, per, stations: Math.ceil(N / per) };
      }
      const ps = pieces(N);
      return { pieces: ps, fuel: N - ps.length };
    }

    // ---------- the rocket, 100 units tall, bottom centre at 0,0, y up is negative
    function partSVG(name, ghost) {
      const o = ghost ? `fill="${C.ghostFill}" stroke="${C.ghost}" stroke-width="0.8" stroke-dasharray="2 1.6"` : `stroke="${C.ink}" stroke-width="1.1" stroke-linejoin="round"`;
      const f = (c) => ghost ? '' : `fill="${c}"`;
      switch (name) {
        case 'engines': return `<path ${o} ${f(C.metalDark)} d="M-11 -13h22v3h-22z"/>` + [-7, 0, 7].map(x => `<path ${o} ${f('url(#rkMetal)')} d="M${x - 2.4} -10L${x - 4.2} 0H${x + 4.2}L${x + 2.4} -10Z"/>`).join('');
        case 'tank1': return `<rect ${o} ${f('url(#rkBody)')} x="-13" y="-42" width="26" height="29" rx="1.5"/>` + (ghost ? '' : `<rect x="-13" y="-22" width="26" height="3.2" fill="${C.red}"/><rect x="-13" y="-18.8" width="26" height="1.4" fill="${C.blue}"/>
          <path d="${K.star(-5.5, -32, 3.2)}" fill="${C.blue}"/><path d="${K.star(5.5, -32, 3.2)}" fill="${C.red}"/>`);
        case 'fins': return `<path ${o} ${f(C.red)} d="M-13 -31L-25 -9V-1L-13 -13Z"/><path ${o} ${f(C.red)} d="M13 -31L25 -9V-1L13 -13Z"/><path ${o} ${f(C.redDark)} d="M-1.4 -12h2.8l0.6 11h-4z"/>`;
        case 'boosters': return [-1, 1].map(sx => `<path ${o} ${f('url(#rkBody)')} d="M${sx * 15} -38Q${sx * 19.5} -46 ${sx * 24} -38V-8H${sx * 15}Z"/><path ${o} ${f(C.metal)} d="M${sx * 16.5} -8L${sx * 15.8} -3H${sx * 23.2}L${sx * 22.5} -8Z"/>` + (ghost ? '' : `<rect x="${Math.min(sx * 15, sx * 24)}" y="-30" width="9" height="2.4" fill="${C.red}"/>`)).join('');
        case 'tank2': return `<rect ${o} ${f('url(#rkBody)')} x="-13" y="-66" width="26" height="24" rx="1.5"/>` + (ghost ? '' : `<rect x="-13" y="-60" width="26" height="2.6" fill="${C.red}"/><circle cx="0" cy="-51" r="3" fill="${C.glass}" stroke="${C.metalDark}" stroke-width="1"/>`);
        case 'capsule': return `<path ${o} ${f(C.red)} d="M-13 -66C-13 -80 -6 -94 0 -100C6 -94 13 -80 13 -66Z"/>` + (ghost ? '' : `<path d="M-13 -66C-13 -69 -12.6 -71 -12.2 -72H12.2C12.6 -71 13 -69 13 -66Z" fill="${C.white}" stroke="${C.ink}" stroke-width="0.8"/>
          <circle cx="0" cy="-80" r="7.6" fill="${C.metal}" stroke="${C.ink}" stroke-width="1.1"/><circle cx="0" cy="-80" r="6" fill="${C.glass}"/><path d="M-3.6 -83.5a5 5 0 0 1 5 -2" stroke="rgba(255,255,255,0.7)" stroke-width="1.1" fill="none" stroke-linecap="round"/>`);
        case 'crew': {
          if (ghost) return '';
          const skins = ['#f1c27d', '#8d5524', '#e0ac69'];
          return [-3.6, 0, 3.6].map((x, i) => `<g transform="translate(${x} ${i === 1 ? -80.6 : -79.4})"><circle r="2.5" fill="#fff" stroke="${C.ink}" stroke-width="0.5"/><circle r="1.75" fill="${skins[i]}"/><circle cx="-0.6" cy="-0.3" r="0.28" fill="#222"/><circle cx="0.6" cy="-0.3" r="0.28" fill="#222"/><path d="M-0.7 0.45q0.7 0.6 1.4 0" stroke="#222" stroke-width="0.3" fill="none" stroke-linecap="round"/></g>`).join('');
        }
      }
      return '';
    }
    const ORDER_DRAW = ['boosters', 'engines', 'tank1', 'tank2', 'capsule', 'crew', 'fins'];

    function geo(w, h) {
      const m = Math.min(w, h);
      const tall = h > w * 1.15;
      const groundY = h * (tall ? 0.92 : 0.9);
      const padH = Math.max(4, h * 0.025);
      const padY = groundY - padH;
      const btn = clamp(m * 0.115, 30, 64);   // (‹, in the corner under the stations)
      let RH, rx, panel = null;
      if (go()) {
        if (tall) {
          const ph = Math.min(h * 0.42, 40 + 34 * 10);
          panel = { x: w * 0.06, y: h * 0.04, w: w * 0.88, h: ph };
          RH = Math.min(padY - (panel.y + ph) - h * 0.05, w * 0.8);
          rx = w * 0.42;
        } else {
          panel = { x: Math.max(8, w * 0.04), y: h * 0.07, w: w * 0.44, h: Math.min(h * 0.78, h * 0.93 - btn - clamp(m * 0.025, 5, 16) * 1.5) };
          RH = Math.min(padY - h * 0.08, w * 0.42);
          rx = w * 0.7;
        }
      } else {
        RH = Math.min(padY - h * 0.1, w * (tall ? 1.1 : 0.82));
        rx = w * (tall ? 0.42 : 0.45);
      }
      if (panel) panel.pad = Math.max(6, Math.min(panel.w, panel.h) * 0.05);
      const s = RH / 100;
      const tower = { x: rx + 27 * s, w: Math.max(10, 16 * s), top: padY - RH * 1.02 };
      return { w, h, m, tall, groundY, padH, padY, RH, rx, s, panel, tower };
    }

    function build(w, h) {
      G = geo(w, h);
      C = K.dark ? PAL.dark : PAL.light;
      const pl = G.plan = plan();
      G.capOff = pl.pieces.includes('tank2') ? 0 : 24;
      const { groundY, padH, padY, RH, rx, s, tower, m } = G;
      const rnd = K.rng(5);
      let o = `<defs>
        <linearGradient id="rkSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.sky1}"/><stop offset="1" stop-color="${C.sky2}"/></linearGradient>
        <linearGradient id="rkSpaceG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050816"/><stop offset="1" stop-color="#18204a"/></linearGradient>
        <linearGradient id="rkBody" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.shade}"/><stop offset="0.35" stop-color="${C.white}"/><stop offset="0.7" stop-color="${C.white}"/><stop offset="1" stop-color="${C.shade}"/></linearGradient>
        <linearGradient id="rkMetal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.metalDark}"/><stop offset="0.45" stop-color="#c9ced6"/><stop offset="1" stop-color="${C.metalDark}"/></linearGradient>
        <linearGradient id="rkFlame" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff7c2"/><stop offset="0.35" stop-color="#ffc93c"/><stop offset="0.75" stop-color="#ff6a1a"/><stop offset="1" stop-color="#ff3b1a" stop-opacity="0"/></linearGradient>
        <radialGradient id="rkGlowG"><stop offset="0" stop-color="#4ade80" stop-opacity="0.8"/><stop offset="1" stop-color="#4ade80" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="${w}" height="${h}" fill="url(#rkSky)"/>
      <g id="rkSpace" opacity="0"><rect width="${w}" height="${h}" fill="url(#rkSpaceG)"/>`;
      for (let i = 0; i < 60; i++) o += `<circle cx="${(rnd() * w).toFixed(1)}" cy="${(rnd() * h).toFixed(1)}" r="${((0.5 + rnd() * 1.2) * Math.max(1, m / 450)).toFixed(2)}" fill="#fff" opacity="${(0.5 + rnd() * 0.5).toFixed(2)}"/>`;
      o += `</g>`;
      // The launch site: everything that scrolls away as the rocket climbs.
      o += `<g id="rkWorld">`;
      if (K.dark) for (let i = 0; i < 26; i++) o += `<circle class="rk-twinkle" style="animation-delay:${(rnd() * 3).toFixed(2)}s" cx="${(rnd() * w).toFixed(1)}" cy="${(rnd() * groundY * 0.7).toFixed(1)}" r="${((0.6 + rnd()) * Math.max(1, m / 450)).toFixed(2)}" fill="#fff7c2"/>`;
      const cloud = (x, y, sc) => `<g transform="translate(${x} ${y}) scale(${sc})"><g class="rk-drift"><path d="M-40 10C-52 10 -52 -6 -40 -6C-40 -22 -18 -24 -12 -12C-6 -26 18 -26 22 -8C36 -12 44 4 32 10Z" fill="${C.cloud}" opacity="${K.dark ? 0.55 : 0.95}"/></g></g>`;
      o += cloud(w * 0.16, h * 0.16, m / 300) + cloud(w * 0.84, h * 0.3, m / 420) + cloud(w * 0.55, -h * 0.3, m / 300) + cloud(w * 0.2, -h * 0.7, m / 260);
      const hy = groundY - h * 0.08;
      o += `<path d="M0 ${hy}C${w * 0.2} ${hy - h * 0.06} ${w * 0.4} ${hy + h * 0.02} ${w * 0.6} ${hy - h * 0.03}S${w * 0.9} ${hy - h * 0.05} ${w} ${hy}V${groundY}H0Z" fill="${C.hill}"/>
        <rect x="0" y="${groundY}" width="${w}" height="${h - groundY + 2}" fill="${C.ground}"/><rect x="0" y="${groundY}" width="${w}" height="${Math.max(1, h * 0.006)}" fill="${C.groundDark}"/>`;
      // The tower, with its arm and the fuel gauge.
      if (!G.tall || !go()) {
        const tx = tower.x, tw = tower.w, tt = tower.top;
        let lat = '';
        const seg = tw * 1.1;
        for (let y = padY; y > tt + seg * 0.5; y -= seg) lat += `M${tx} ${y}L${tx + tw} ${y - seg}M${tx + tw} ${y}L${tx} ${y - seg}M${tx} ${y - seg}H${tx + tw}`;
        o += `<g stroke="${C.towerDark}" stroke-width="${Math.max(1, tw * 0.07)}" fill="none" stroke-linecap="round"><path d="${lat}"/></g>
          <rect x="${tx - tw * 0.06}" y="${tt}" width="${tw * 0.14}" height="${padY - tt}" fill="${C.tower}" stroke="${C.ink}" stroke-width="${Math.max(0.8, tw * 0.03)}"/>
          <rect x="${tx + tw * 0.92}" y="${tt}" width="${tw * 0.14}" height="${padY - tt}" fill="${C.tower}" stroke="${C.ink}" stroke-width="${Math.max(0.8, tw * 0.03)}"/>
          <rect x="${tx - tw * 0.1}" y="${tt - tw * 0.12}" width="${tw * 1.2}" height="${tw * 0.18}" fill="${C.tower}" stroke="${C.ink}" stroke-width="${Math.max(0.8, tw * 0.03)}"/>
          <rect id="rkArm" x="${rx + 11 * s}" y="${padY - (74 - G.capOff) * s}" width="${tx - rx - 11 * s}" height="${Math.max(3, 3 * s)}" fill="${C.tower}" stroke="${C.ink}" stroke-width="${Math.max(0.8, tw * 0.03)}"/>
          <circle class="rk-blink" cx="${tx + tw / 2}" cy="${tt - tw * 0.22}" r="${Math.max(2, tw * 0.12)}" fill="#ff4d4d"/>`;
        if (pl.fuel > 0) {
          const gw = Math.max(9, tw * 0.62);
          let gx = tx + tw * 1.25;
          if (gx + gw > G.w - 6) gx = rx - 30 * s - gw * 1.4;
          if (gx < 6) gx = tx + tw / 2 - gw / 2;
          const gt = padY - RH * 0.86, gb = padY - RH * 0.06, gh = gb - gt;
          G.gauge = { x: gx, w: gw, t: gt, b: gb };
          let segs = '';
          const n = pl.fuel, sh = gh / n, gap = Math.min(sh * 0.22, Math.max(1, gw * 0.12));
          for (let i = 0; i < n; i++) segs += `<rect id="rkFuel${i}" x="${gx + gw * 0.16}" y="${gb - (i + 1) * sh + gap / 2}" width="${gw * 0.68}" height="${sh - gap}" rx="${Math.min(3, sh * 0.2)}" fill="${C.fuelOff}"/>`;
          o += `<rect x="${gx}" y="${gt - gw * 0.16}" width="${gw}" height="${gh + gw * 0.32}" rx="${gw * 0.3}" fill="${C.gauge}" stroke="${C.ink}" stroke-width="${Math.max(1, gw * 0.06)}"/>${segs}
            <path d="M${gx + gw / 2} ${gt - gw * 1.2}c${gw * 0.32} ${gw * 0.42} ${gw * 0.42} ${gw * 0.6} ${gw * 0.42} ${gw * 0.78}a${gw * 0.42} ${gw * 0.42} 0 0 1 ${-gw * 0.84} 0c0 ${-gw * 0.18} ${gw * 0.1} ${-gw * 0.36} ${gw * 0.42} ${-gw * 0.78}z" fill="${C.fuel}" stroke="${C.ink}" stroke-width="${Math.max(0.8, gw * 0.05)}"/>`;
        }
      }
      // The pad.
      o += `<rect x="${rx - 30 * s}" y="${padY}" width="${60 * s}" height="${padH}" fill="${C.pad}" stroke="${C.ink}" stroke-width="${Math.max(1, padH * 0.12)}"/>
        <rect x="${rx - 20 * s}" y="${padY + padH}" width="${40 * s}" height="${groundY - padY - padH + h * 0.03}" fill="${C.padDark}"/>`;
      o += `<g id="rkSmoke"></g></g>`;
      // The moon, waiting below.
      o += moonSVG();
      // The rocket: ghost first, then each piece.
      let ghost = '', parts = '';
      const built = pl.pieces;
      for (const p of ORDER_DRAW) {
        if (!built.includes(p)) continue;
        const down = (p === 'capsule' || p === 'crew') && G.capOff ? ` transform="translate(0 ${G.capOff})"` : '';
        ghost += `<g${down}>${partSVG(p, true)}</g>`;
        parts += `<g id="rkP-${p}" class="rk-part" style="opacity:0"><g${down}>${partSVG(p, false)}</g></g>`;
      }
      o += `<g id="rkRocket" transform="translate(${rx} ${padY}) scale(${s})">
        <g id="rkFlameG" style="display:none"><g class="rk-flame"><path d="M-9 0C-9 14 -4 30 0 44C4 30 9 14 9 0Z" fill="url(#rkFlame)"/><path d="M-4 0C-4 8 -2 16 0 24C2 16 4 8 4 0Z" fill="#fffbe0"/></g></g>
        <g id="rkGhost">${ghost}</g>${parts}
        <g id="rkVapor" opacity="0">${[0, 1, 2].map(i => `<circle class="rk-vapor" style="animation-delay:${i * 0.6}s" cx="${i % 2 ? 14 : -14}" cy="${-30 - i * 8}" r="4" fill="${C.vapor}"/>`).join('')}</g>
      </g>`;
      // Go for launch: the stations.
      if (go()) o += panelSVG();
      // The countdown and liftoff words, on top.
      o += `<g id="rkCount" style="display:none"></g>`;
      K.stage.innerHTML = `<svg viewBox="0 0 ${w} ${h}" xmlns="${K.SVGNS}" aria-hidden="true">${o}</svg>`;
    }

    function moonSVG() {
      const { w, h, m, rx, s } = G;
      const my = h * 0.86;
      G.moonY = my;
      const rnd = K.rng(9);
      let cr = '';
      for (let i = 0; i < 9; i++) {
        const x = rnd() * w, y = my + h * 0.02 + rnd() * (h - my), r = m * (0.02 + rnd() * 0.05);
        cr += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${r.toFixed(1)}" ry="${(r * 0.38).toFixed(1)}" fill="#9aa0aa" stroke="#7d838e" stroke-width="${Math.max(1, r * 0.08)}"/>`;
      }
      const er = clamp(m * 0.09, 8, 80), ex = w * 0.18, ey = h * 0.2;
      // On the moon the flag stands at the left and the rocket lands beside it, smaller if the window is narrow.
      const fh0 = clamp(Math.min(G.RH * 0.3, h * 0.24), 22, 220), fwWant = Math.min(fh0 * 2.1, w * 0.44);
      const ms = clamp((w * 0.9 - fwWant) / (58 * s), 0.45, 1);
      const fw = Math.max(w * 0.26, Math.min(fwWant, w * 0.9 - 58 * s * ms)), fh = Math.min(fh0, fw * 0.62);
      const poleX = w * 0.05, poleTop = my - Math.max(G.RH * 0.62 * ms, fh * 1.6);
      G.flag = { x: poleX, top: poleTop, w: fw, h: fh };
      const said = flagText();
      G.flag.said = !!said;   // (too long to read on it, the flag stays away: the shell's own banner has the words)
      G.land = { x: Math.min(w - 27 * s * ms - w * 0.03, poleX + fw + 30 * s * ms), s: s * ms };
      const waveD = `M${poleX} ${poleTop}C${poleX + fw * 0.3} ${poleTop - fh * 0.08} ${poleX + fw * 0.6} ${poleTop + fh * 0.08} ${poleX + fw} ${poleTop}V${poleTop + fh}C${poleX + fw * 0.6} ${poleTop + fh * 1.08} ${poleX + fw * 0.3} ${poleTop + fh * 0.92} ${poleX} ${poleTop + fh}Z`;
      return `<g id="rkMoon" style="display:none">
        <circle cx="${ex}" cy="${ey}" r="${er}" fill="#2f7fe0" stroke="#bfe3ff" stroke-width="${Math.max(1, er * 0.06)}"/>
        <path d="M${ex - er * 0.5} ${ey - er * 0.4}c${er * 0.3} ${-er * 0.2} ${er * 0.6} 0 ${er * 0.5} ${er * 0.3}s${-er * 0.5} ${er * 0.4} ${-er * 0.6} ${er * 0.1}z M${ex + er * 0.1} ${ey + er * 0.2}c${er * 0.3} 0 ${er * 0.5} ${er * 0.2} ${er * 0.3} ${er * 0.5}s${-er * 0.5} 0 ${-er * 0.5} ${-er * 0.2}z" fill="#3fb36b"/>
        <path d="M0 ${my}C${w * 0.25} ${my - h * 0.04} ${w * 0.6} ${my + h * 0.03} ${w} ${my - h * 0.02}V${h}H0Z" fill="#c4c8cf" stroke="#8d939d" stroke-width="${Math.max(1, m * 0.005)}"/>${cr}
        <g id="rkFlag" style="display:none"><g id="rkFlagIn">
          <rect x="${poleX - Math.max(1.5, fh * 0.04)}" y="${poleTop - fh * 0.06}" width="${Math.max(3, fh * 0.08)}" height="${my - poleTop + fh * 0.06}" fill="#d9dde3" stroke="#1f2430" stroke-width="${Math.max(0.8, fh * 0.02)}"/>
          <path d="${waveD}" fill="#ffffff" stroke="#1f2430" stroke-width="${Math.max(1, fh * 0.03)}" stroke-linejoin="round"/>
          <path d="${K.star(poleX + fh * 0.32, poleTop + fh * 0.3, fh * 0.16)}" fill="#f6b400"/>
          ${said}
        </g></g>
      </g>`;
    }
    function flagText() {
      const { x, top, w, h } = G.flag;
      const o = { fill: '#1f2430', maxSize: h * 0.36, lines: 2 };
      if (K.fitText(K.reward(), w * 0.7, h * 0.66, { maxSize: o.maxSize, lines: 3 }).size < clamp(G.m * 0.036, 11, 16)) { api.banner(true); return ''; }
      return K.textSVG(K.reward(), x + w * 0.56, top + h * 0.56, w * 0.7, h * 0.66, o);
    }

    // The teacher can name the first station. It starts as Homework in.
    const stationName = i => { const row = 's' + (i + 1); return (i ? '' : K.word('st1')) || t('rocket.station.' + row); };
    function panelSVG() {
      const { panel } = G, pl = G.plan, n = pl.stations;
      const pad = panel.pad;
      const rowH = Math.min((panel.h - pad * 2) / n, panel.w * 0.2);
      const ph = rowH * n + pad * 2;
      G.rows = [];
      let o = `<rect x="${panel.x}" y="${panel.y}" width="${panel.w}" height="${ph}" rx="${pad * 1.4}" fill="${C.panel}" stroke="${C.panelLine}" stroke-width="${Math.max(1, pad * 0.25)}"/>`;
      for (let i = 0; i < n; i++) {
        const cy = panel.y + pad + rowH * (i + 0.5), lr = rowH * 0.3, lx = panel.x + pad + lr * 1.2;
        G.rows.push({ cx: lx, cy, r: lr });
        if (i) o += `<path d="M${panel.x + pad} ${cy - rowH / 2}H${panel.x + panel.w - pad}" stroke="${C.panelLine}" stroke-width="1"/>`;
        o += `<circle id="rkLampGlow${i}" cx="${lx}" cy="${cy}" r="${lr * 2}" fill="url(#rkGlowG)" opacity="0"/>
          <g id="rkLamp${i}"><circle cx="${lx}" cy="${cy}" r="${lr}" fill="${C.lampOff}" stroke="#000" stroke-opacity="0.5" stroke-width="${Math.max(1, lr * 0.12)}"/>
          <path d="M${lx - lr * 0.45} ${cy}l${lr * 0.32} ${lr * 0.34}l${lr * 0.6} ${-lr * 0.66}" fill="none" stroke="#08351a" stroke-width="${Math.max(1.5, lr * 0.26)}" stroke-linecap="round" stroke-linejoin="round" opacity="0"/></g>`;
        const tx = lx + lr * 1.6, tw = panel.x + panel.w - pad - tx;
        o += K.textSVG(stationName(i), tx + tw / 2, cy, tw, rowH * 0.62, { fill: C.panelText, maxSize: rowH * 0.46, lines: 1, weight: 700 }).replace('text-anchor="middle"', 'text-anchor="start"').replace(/x="[\d.]+"/g, `x="${tx}"`);
      }
      return `<g id="rkPanel">${o}</g>`;
    }

    // Show the state at step v (whole steps only: pieces are there or not).
    function show(v) {
      const pl = G.plan, at = Math.round(v);
      if (go()) {
        for (const p of pl.pieces) { const e = $('rkP-' + p); if (e) e.style.opacity = 1; }
        set($('rkGhost'), { opacity: 0 });
        for (let i = 0; i < pl.stations; i++) lamp(i, clamp(at - i * pl.per, 0, pl.per) / pl.per);
        set($('rkVapor'), { opacity: at / K.goal > 0.4 ? 1 : 0 });
        return;
      }
      pl.pieces.forEach((p, i) => { const e = $('rkP-' + p); if (e) { e.style.opacity = i < at ? 1 : 0; e.removeAttribute('transform'); } });
      for (let i = 0; i < pl.fuel; i++) set($('rkFuel' + i), { fill: at - pl.pieces.length > i ? C.fuel : C.fuelOff, opacity: 1 });
      set($('rkVapor'), { opacity: at > pl.pieces.length ? 1 : 0 });
      set($('rkGhost'), { opacity: 1 });
    }
    function lamp(i, k) {
      const g = $('rkLamp' + i); if (!g) return;
      const [c, chk] = g.children;
      g.removeAttribute('transform');
      set(c, { fill: k >= 1 ? C.lampGo : k > 0 ? C.lampHalf : C.lampOff });
      set(chk, { opacity: k >= 1 ? 1 : 0 });
      set($('rkLampGlow' + i), { opacity: k >= 1 ? 1 : 0 });
    }

    async function step(from, to, c, last, back) {
      show(to);
      if (back || K.reduce) return;
      const pl = G.plan;
      if (go()) {
        const i = Math.floor((to - 1) / pl.per), g = $('rkLamp' + i), r = G.rows[i];
        if (!g) return;
        await c.tween(380, e => set(g, { transform: `translate(${r.cx} ${r.cy}) scale(${0.6 + 0.4 * e}) translate(${-r.cx} ${-r.cy})` }), E.back);
        g.removeAttribute('transform');
        return;
      }
      if (to <= pl.pieces.length) {
        const p = pl.pieces[to - 1], e = $('rkP-' + p);
        const dy = -G.h * 0.5 / G.s;
        await c.tween(520, k => set(e, { transform: `translate(0 ${dy * (1 - k)})` }), E.bounce);
        e.removeAttribute('transform');
        K.sfx.click();
        const yb = { engines: 0, tank1: -12, fins: -2, boosters: -6, tank2: -42, capsule: -66 + G.capOff, crew: -80 + G.capOff }[p];
        K.burst(G.rx, G.padY + yb * G.s, 10, { shape: 'star', colors: ['#fff', '#ffe98a', '#bfe3ff'], speed: 200, spread: 6.2, g: 60, size: Math.max(4, G.m * 0.016), life: 0.6, sway: 0 });
      } else {
        const i = to - pl.pieces.length - 1, seg = $('rkFuel' + i);
        if (seg) await c.tween(300, k => set(seg, { opacity: 0.3 + 0.7 * k }), E.out);
      }
    }

    function smoke(k) {
      const g = $('rkSmoke'); if (!g) return;
      const { rx, padY, s, w } = G;
      let o = '';
      for (let i = 0; i < 9; i++) {
        const side = i % 2 ? 1 : -1, d = (i >> 1) / 4;
        const x = rx + side * (8 + d * w * 0.4) * k * (s > 0 ? 1 : 1) * (1 + d), r = (10 + 14 * d) * s * (0.4 + 0.8 * k);
        o += `<circle cx="${x}" cy="${padY - r * 0.3}" r="${r}" fill="${K.dark ? '#c9d1dc' : '#ffffff'}" stroke="#aab2bf" stroke-width="${Math.max(1, r * 0.05)}" opacity="${0.95 - d * 0.3}"/>`;
      }
      g.innerHTML = o;
    }

    async function payoff(c) {
      const { w, h, rx, padY, s, m } = G;
      const cnt = $('rkCount');
      cnt.style.display = '';
      const size = clamp(Math.min(h * 0.46, w * 0.42), 40, 420);
      const cx = w / 2, cy = h * 0.44;
      // 5, 4, 3, 2, 1: big enough for the whole room to shout.
      set($('rkVapor'), { opacity: 1 });
      for (let n = 5; n >= 1; n--) {
        K.sfx.beep(false);
        cnt.innerHTML = `<circle id="rkRing" cx="${cx}" cy="${cy}" r="${size * 0.5}" fill="none" stroke="#fff" stroke-width="${size * 0.04}" opacity="0.8"/>
          <text id="rkNum" x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central" font-family='${K.FONT}' font-weight="900" font-size="${size}" fill="${C.count}" stroke="${C.countStroke}" stroke-width="${size * 0.07}" paint-order="stroke" stroke-linejoin="round">${n}</text>`;
        const ring = $('rkRing'), num = $('rkNum');
        if (n <= 2) { $('rkFlameG').style.display = ''; set($('rkFlameG'), { transform: `scale(${n === 2 ? 0.25 : 0.45})` }); }
        await c.tween(820, e => {
          set(num, { transform: `translate(${cx} ${cy}) scale(${1.25 - 0.25 * Math.min(1, e * 3)}) translate(${-cx} ${-cy})`, opacity: e < 0.75 ? 1 : 1 - (e - 0.75) * 4 });
          set(ring, { r: size * (0.5 + 0.35 * e), opacity: 0.8 * (1 - e) });
        }, E.linear);
      }
      // Liftoff!
      K.sfx.beep(true); K.sfx.boom(); K.sfx.whoosh(2.4);
      cnt.innerHTML = `<g id="rkLift">${K.textSVG(t('rocket.liftoff'), cx, h * 0.2, w * 0.86, h * 0.26, { fill: '#ffd23f', stroke: C.countStroke, sw: 0.12, maxSize: size * 0.55, weight: 900, lines: 1 })}</g>`;
      const lift = $('rkLift');
      c.tween(500, e => set(lift, { transform: `translate(${cx} ${h * 0.2}) scale(${Math.max(0.01, e)}) translate(${-cx} ${-h * 0.2})` }), E.back).catch(() => {});
      set($('rkFlameG'), { transform: 'scale(1)' });
      set($('rkVapor'), { opacity: 0 });
      const arm = $('rkArm');
      const rocket = $('rkRocket'), world = $('rkWorld');
      await c.tween(700, e => { smoke(e); set(rocket, { transform: `translate(${rx + Math.sin(e * 60) * s * 0.6} ${padY}) scale(${s})` }); if (arm) set(arm, { transform: `rotate(${-30 * e} ${G.tower.x} ${padY - (74 - G.capOff) * s})` }); }, E.out);
      // Up, and the world falls away; the sky turns to space. It flies a little smaller, so all of it stays in view.
      const fs = Math.min(s, h * 0.5 / 100), flyY = h * 0.5 + fs * 50;
      const climb = padY - flyY;
      await c.tween(1100, e => set(rocket, { transform: `translate(${rx} ${padY - climb * e}) scale(${lerp(s, fs, e)})` }), E.in2);
      const space = $('rkSpace');
      await c.tween(1700, e => {
        set(world, { transform: `translate(0 ${h * 1.6 * e})` });
        set(space, { opacity: Math.min(1, e * 1.4) });
        set(lift, { opacity: 1 - e });
      }, E.inOut);
      // The moon rises to meet it, and it settles down.
      world.style.display = 'none';
      const moon = $('rkMoon'); moon.style.display = '';
      const landY = G.moonY;
      set(rocket, { transform: `translate(${rx} ${flyY}) scale(${fs})` });
      await c.tween(1500, e => {
        set(moon, { transform: `translate(0 ${h * 0.7 * (1 - e)})` });
        set(rocket, { transform: `translate(${lerp(rx, G.land.x, e)} ${lerp(flyY, landY, e)}) scale(${lerp(fs, G.land.s, e)})` });
        set($('rkFlameG'), { transform: `scale(${1 - 0.7 * e})` });
      }, E.out);
      $('rkFlameG').style.display = 'none';
      K.burst(G.land.x, landY, 18, { shape: 'circle', colors: ['#d7dbe1', '#b9bec7'], speed: 260, angle: -Math.PI / 2, spread: 3, g: 300, size: Math.max(5, m * 0.025), life: 1, sway: 0 });
      // The flag, with the goal's name.
      await c.wait(250);
      const flag = $('rkFlag'), fin = $('rkFlagIn'), f = G.flag;
      if (f.said) flag.style.display = '';
      K.sfx.fanfare();
      await c.tween(500, e => set(fin, { transform: `translate(${f.x} ${landY}) scale(1 ${Math.max(0.01, e)}) translate(${-f.x} ${-landY})` }), E.back);
      K.burst(f.x + f.w / 2, f.top, 40, { shape: 'star', colors: ['#ffd23f', '#fff4c4', '#ffffff'], speed: 500, spread: 2.8, g: 260, size: Math.max(6, m * 0.024), life: 2.2, sway: 0 });
    }

    function final() {
      const { rx, s } = G;
      show(K.goal);
      $('rkCount').style.display = 'none';
      $('rkFlameG').style.display = 'none';
      set($('rkSpace'), { opacity: 1 });
      $('rkWorld').style.display = 'none';
      const moon = $('rkMoon'); moon.style.display = ''; set(moon, { transform: '' });
      set($('rkRocket'), { transform: `translate(${G.land.x} ${G.moonY}) scale(${G.land.s})` });
      set($('rkGhost'), { opacity: 0 });
      set($('rkVapor'), { opacity: 0 });
      if ($('rkPanel')) $('rkPanel').style.display = 'none';
      $('rkFlag').style.display = G.flag.said ? '' : 'none'; set($('rkFlagIn'), { transform: '' });
      if (K.reduce && !K.FX.parts.length) { const f = G.flag; K.burst(f.x + f.w / 2, f.top, 30, { shape: 'star', colors: ['#ffd23f', '#fff4c4', '#ffffff'], speed: 500, spread: 2.8, g: 260, size: Math.max(6, G.m * 0.024), stillT: 0.3 }); }
    }

    return K.mode({
      build, show, step, payoff, final,
      // Beside the rocket, where the flag would be, so the crew still shows.
      rewardBox: w => ({ x: w * 0.03, y: G.h * 0.03, w: G.land.x - 27 * G.land.s - w * 0.05, h: 0 })
    });
  }
});
