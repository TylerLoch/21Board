/*
 * Quilt.
 * A cold friend shivers in bed. Each tap flies in one patch and stitches it on, from the toes up to the chin,
 * and the friend warms up a little. Any goal fits: some patches come out double size, like a real quilt.
 * On the goal step the last patch tucks them in. The binding zips around, they yawn, the lights go down,
 * and glow-in-the-dark stitches light up a hidden picture across the whole quilt: the thing they dream of.
 * New quilt brings the next friend, who dreams a different picture.
 */
Carrots.mode({
  key: 'quilt',
  again: 'quilt.again',
  css: `
    /* ---- Quilt ---- */
    :root {
      --room: #e4edf6; --room-dot: rgba(60, 90, 130, .08); --wood: #c98f5a; --wood-2: #a86f3e; --wood-hi: #e2b07c;
      --sheet: #fbf7ef; --sheet-line: rgba(150, 125, 90, .1); --pillow: #ffffff; --pillow-line: #e0d6c3;
      --slot: rgba(125, 100, 65, .5); --slot-fill: rgba(255, 255, 255, .5); --next: #2563eb;
      --count: #5b4634; --cozy: #c2410c; --night: #0a1240; --glow: #fff3a6; --flake: #5d9fd8; --zz: #ece8ff; --bind: #c23b3b;
    }
    :root[data-dark="1"] {
      --room: #1b2030; --room-dot: rgba(255, 255, 255, .045); --wood: #80593a; --wood-2: #634229; --wood-hi: #9c7150;
      --sheet: #3c4050; --sheet-line: rgba(255, 255, 255, .05); --pillow: #575d72; --pillow-line: #484d60;
      --slot: rgba(255, 255, 255, .4); --slot-fill: rgba(255, 255, 255, .05); --next: #7cb6ff;
      --count: #eadfcd; --cozy: #ffb47a; --night: #02040c; --flake: #cfe6ff;
    }
    #win { background: var(--room); }
    #win.night { --count: #fdf2d6; --cozy: #ffe08a; }
    #room { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
    #row { position: absolute; left: 0; right: 0; box-sizing: border-box; display: flex; align-items: center; justify-content: center; pointer-events: none; z-index: 5; }
    #count {
      box-sizing: border-box; height: 100%; display: flex; align-items: center; justify-content: center; white-space: nowrap;
      font-weight: 800; color: var(--count); font-variant-numeric: tabular-nums; letter-spacing: -.01em; overflow: hidden; transition: color .6s;
    }
    #count.cozy { color: var(--cozy); }
    #count[hidden] { display: none; }
    #count.pop { animation: pop .55s cubic-bezier(.2, .9, .3, 1.3) both; }
    @keyframes pop { from { transform: scale(.5); opacity: 0; } to { transform: none; opacity: 1; } }
  
    .shiv { animation: shiver .15s linear infinite; }
    @keyframes shiver {
      0%, 100% { transform: translate(0, 0); }
      25% { transform: translate(calc(var(--amp, 0) * 1px), calc(var(--amp, 0) * -.3px)); }
      75% { transform: translate(calc(var(--amp, 0) * -1px), calc(var(--amp, 0) * .3px)); }
    }
    .shiv.still { animation: none; }
    .chat { transform-box: fill-box; transform-origin: center; animation: chat .14s steps(2, jump-none) infinite; }
    @keyframes chat { 50% { transform: scaleY(.6); } }
    .blink { transform-box: fill-box; transform-origin: center; animation: blink 4.8s infinite; }
    @keyframes blink { 0%, 93%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.1); } }
    .snooze { transform-box: fill-box; transform-origin: 50% 100%; animation: snooze 3.4s ease-in-out infinite; }
    @keyframes snooze { 50% { transform: scale(1.03, .97); } }
    .slot.next { stroke: var(--next); fill: color-mix(in srgb, var(--next) 15%, transparent); animation: nextPulse 1.5s ease-in-out infinite; }
    @keyframes nextPulse { 50% { opacity: .4; } }
    .flake { transform-box: fill-box; transform-origin: center; animation: fall 3.6s linear infinite; }
    @keyframes fall {
      0% { transform: translate(0, calc(var(--fall) * -.5px)) rotate(0deg); opacity: 0; }
      15%, 80% { opacity: 1; }
      100% { transform: translate(calc(var(--dx) * 1px), calc(var(--fall) * .5px)) rotate(120deg); opacity: 0; }
    }
    .z { transform-box: fill-box; transform-origin: center; animation: zfloat 3.3s ease-out infinite both; }
    @keyframes zfloat { 0% { transform: translate(0, 0) scale(.4); opacity: 0; } 20% { opacity: 1; } 100% { transform: translate(calc(var(--zx) * 1px), calc(var(--zy) * 1px)) scale(1.1); opacity: 0; } }
    .tw { transform-box: fill-box; transform-origin: center; animation: tw 2.4s ease-in-out infinite; }
    @keyframes tw { 50% { transform: scale(.5); opacity: .45; } }
    body.rm .shiv, body.rm .chat, body.rm .blink, body.rm .snooze, body.rm .slot.next, body.rm .flake, body.rm .z, body.rm .tw { animation: none; }
    body.rm #count { transition: none; }
  `,
  html: `
    <svg id="room" aria-hidden="true"></svg>
    <div id="row"><div id="count"></div></div>
  `,
  start(C) {
    'use strict';
    const { S, t, clamp, sleep } = C;
    // Who is cold, and the picture each one dreams of. The dream is stitched in glow thread, hidden until the lights go down.
    const CAST = ['bear', 'cat', 'penguin', 'dragon'];
    const DREAM = { bear: 'heart', cat: 'fish', penguin: 'snow', dragon: 'star' };
    // Fabrics: [color, print]. They stay the same in light and dark, like real cloth.
    const FAB = [['#e25b5b', '#ffd8d0'], ['#f0b429', '#fff2c4'], ['#22a99a', '#c6f1e9'], ['#3f86dc', '#d6e8ff'],
      ['#ee82b0', '#ffe3ee'], ['#8a63d2', '#e6dcff'], ['#5fb548', '#e0f5d0'], ['#f3843a', '#ffe1c8']];
    const PATS = ['dots', 'stripes', 'gingham', 'stars', 'flowers', 'zigzag', 'hearts', 'checks'];

    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('room'), row = $('row'), count = $('count');
    const n1 = v => Math.round(v * 10) / 10;
    let G = {}, Q = null, E = {}, friend = 'bear', seed = 1;
    let live = [], run = 0, stale = false, asleep = false, curMood = null, nightK = 0, glowK = 0, bindK = 0, naming = false;

    function shuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
    const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    const mix = (a, b, k) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
    const rectD = (x, y, w, hh) => `M${n1(x)},${n1(y)} H${n1(x + w)} V${n1(y + hh)} H${n1(x)} Z`;
    // A dashed line that has only been sewn part of the way: dashes up to k of its length, then nothing.
    function partialDash(P, d, g, k) {
      const L = P * k, a = [];
      let s = 0;
      while (s + d <= L) { a.push(d, g); s += d + g; }
      a.push(Math.max(0, L - s), P + d + g);
      return a.map(n1).join(' ');
    }
    function rectPt(r, s) {
      const P = 2 * (r.w + r.h);
      s = ((s % P) + P) % P;
      if (s < r.w) return [r.x + s, r.y, 0];
      s -= r.w; if (s < r.h) return [r.x + r.w, r.y + s, 90];
      s -= r.h; if (s < r.w) return [r.x + r.w - s, r.y + r.h, 180];
      s -= r.w; return [r.x, r.y + r.h - s, 270];
    }

    // ---- Shapes: the dreams, the prints, and the appliqués ----
    const EXT = { heart: [2.16, 1.76, -.1], star: [1.9, 1.81, -.015], fish: [2, 1.32, 0], snow: [1.73, 2, 0] };
    function shapeD(kind, cx, cy, s) {
      const P = (x, y) => `${n1(cx + x * s)},${n1(cy + y * s)}`;
      if (kind === 'heart') return `M${P(0, .78)} C${P(-.62, .36)} ${P(-1.08, 0)} ${P(-1.04, -.42)} C${P(-1, -.86)} ${P(-.4, -.98)} ${P(0, -.52)} C${P(.4, -.98)} ${P(1, -.86)} ${P(1.04, -.42)} C${P(1.08, 0)} ${P(.62, .36)} ${P(0, .78)} Z`;
      if (kind === 'star') { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? .42 : 1; d += (i ? 'L' : 'M') + P(Math.cos(a) * rr, Math.sin(a) * rr + .08); } return d + 'Z'; }
      if (kind === 'fish') {
        const er = .09 * s, [ex, ey] = [cx - .62 * s, cy - .14 * s];
        return `M${P(-1, 0)} C${P(-.66, -.62)} ${P(.12, -.66)} ${P(.46, 0)} C${P(.12, .66)} ${P(-.66, .62)} ${P(-1, 0)} Z M${P(.42, 0)} L${P(1, -.5)} L${P(.84, 0)} L${P(1, .5)} Z ` +
          `M${n1(ex - er)},${n1(ey)} a${n1(er)},${n1(er)} 0 1 0 ${n1(er * 2)},0 a${n1(er)},${n1(er)} 0 1 0 ${n1(-er * 2)},0 M${P(-.86, .18)} Q${P(-.76, .28)} ${P(-.64, .2)}`;
      }
      let d = '';
      for (let a = 0; a < 6; a++) {
        const an = -Math.PI / 2 + a * Math.PI / 3, ux = Math.cos(an), uy = Math.sin(an);
        d += `M${P(0, 0)} L${P(ux, uy)} `;
        for (const [tt, len] of [[.5, .32], [.78, .2]]) for (const sg of [-1, 1]) {
          const ba = an + sg * Math.PI / 4, bx = ux * tt, by = uy * tt;
          d += `M${P(bx, by)} L${P(bx + Math.cos(ba) * len, by + Math.sin(ba) * len)} `;
        }
      }
      return d;
    }
    const starD = (cx, cy, R, r) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; d += (i ? 'L' : 'M') + n1(cx + Math.cos(a) * q) + ',' + n1(cy + Math.sin(a) * q); } return d + 'Z'; };
    const sparkD = (x, y, r) => `M${n1(x)},${n1(y - r)} Q${n1(x)},${n1(y)} ${n1(x + r)},${n1(y)} Q${n1(x)},${n1(y)} ${n1(x)},${n1(y + r)} Q${n1(x)},${n1(y)} ${n1(x - r)},${n1(y)} Q${n1(x)},${n1(y)} ${n1(x)},${n1(y - r)}Z`;
    function patDef(id, kind, bg, mo, tt) {
      const T = n1(tt), hT = n1(tt / 2);
      let inner = `<rect width="${T}" height="${T}" fill="${bg}"/>`, tf = '';
      if (kind === 'dots') inner += [[hT, hT], [0, 0], [T, 0], [0, T], [T, T]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${n1(tt * .15)}" fill="${mo}"/>`).join('');
      else if (kind === 'stripes') { inner += `<rect width="${n1(tt * .34)}" height="${T}" fill="${mo}"/>`; tf = ' patternTransform="rotate(45)"'; }
      else if (kind === 'gingham') inner += `<rect width="${hT}" height="${T}" fill="${mo}" opacity=".55"/><rect width="${T}" height="${hT}" fill="${mo}" opacity=".55"/>`;
      else if (kind === 'stars') inner += `<path d="${starD(tt / 2, tt / 2, tt * .3, tt * .13)}" fill="${mo}"/>`;
      else if (kind === 'flowers') {
        const r = tt * .1, R = tt * .14;
        for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5 - Math.PI / 2; inner += `<circle cx="${n1(tt / 2 + Math.cos(a) * R)}" cy="${n1(tt / 2 + Math.sin(a) * R)}" r="${n1(r)}" fill="${mo}"/>`; }
        inner += `<circle cx="${hT}" cy="${hT}" r="${n1(r * .8)}" fill="#ffd54a"/>`;
      } else if (kind === 'zigzag') inner += `<polyline points="0,${n1(tt * .62)} ${n1(tt * .25)},${n1(tt * .3)} ${hT},${n1(tt * .62)} ${n1(tt * .75)},${n1(tt * .3)} ${T},${n1(tt * .62)}" fill="none" stroke="${mo}" stroke-width="${n1(tt * .13)}"/>`;
      else if (kind === 'hearts') inner += `<path d="${shapeD('heart', tt / 2, tt / 2 + tt * .02, tt * .2)}" fill="${mo}"/>`;
      else inner += `<rect width="${hT}" height="${hT}" fill="${mo}" opacity=".85"/><rect x="${hT}" y="${hT}" width="${hT}" height="${hT}" fill="${mo}" opacity=".85"/>`;
      return `<pattern id="${id}" width="${T}" height="${T}" patternUnits="userSpaceOnUse"${tf}>${inner}</pattern>`;
    }

    // ---- The friends. Each head is drawn around (0, 0) with a radius of about 50. ----
    const mir = x => x + `<g transform="scale(-1 1)">${x}</g>`;
    const INK = '#241a2e', LIP = '#4a1f22';
    function eyes(e, x, y, lid) {
      const one = cx => {
        if (e === 'closed') return `<path d="M${cx - 8},${y} Q${cx},${y + 7} ${cx + 8},${y}" stroke="${INK}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
        if (e === 'squint') return `<path d="M${cx - 8},${y + 2} Q${cx},${y - 4} ${cx + 8},${y + 2}" stroke="${INK}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
        const ball = `<ellipse cx="${cx}" cy="${y}" rx="7.5" ry="9.5" fill="${INK}"/><circle cx="${cx + 2.6}" cy="${y - 3.4}" r="2.8" fill="#fff"/>`;
        if (e === 'sleepy') return `${ball}<path d="M${cx - 9.5},${y + 1} Q${cx},${y + 5} ${cx + 9.5},${y + 1} L${cx + 9.5},${y - 11} L${cx - 9.5},${y - 11} Z" fill="${lid}"/><path d="M${cx - 8.5},${y + 1} Q${cx},${y + 5} ${cx + 8.5},${y + 1}" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
        return `<g class="blink">${ball}</g>`;
      };
      return one(-x) + one(x);
    }
    function mouth(m, y) {
      if (m === 'chatter') return `<g class="chat"><rect x="-12" y="${y - 5.5}" width="24" height="11" rx="4" fill="#fff" stroke="${LIP}" stroke-width="2.4"/><path d="M-12,${y} l4,-2.6 l4,2.6 l4,-2.6 l4,2.6 l4,-2.6 l4,2.6" stroke="${LIP}" stroke-width="1.8" fill="none" stroke-linejoin="round"/></g>`;
      if (m === 'wavy') return `<path d="M-11,${y} q2.75,-3.5 5.5,0 t5.5,0 t5.5,0 t5.5,0" stroke="${LIP}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
      if (m === 'smile') return `<path d="M-12,${y - 3} Q0,${y + 8} 12,${y - 3}" stroke="${LIP}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
      if (m === 'yawn') return `<ellipse cx="0" cy="${y + 1}" rx="8" ry="10" fill="${LIP}"/><ellipse cx="0" cy="${y + 6.5}" rx="5" ry="3.2" fill="#ff8fa3"/>`;
      return `<path d="M-7,${y - 1} Q0,${y + 5} 7,${y - 1}" stroke="${LIP}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    }
    const cheeks = (x, y, md) => { const c = mix('#8ec3ff', '#ff8aa6', md.w); return `<ellipse cx="${-x}" cy="${y}" rx="9.5" ry="6" fill="${c}" opacity=".62"/><ellipse cx="${x}" cy="${y}" rx="9.5" ry="6" fill="${c}" opacity=".62"/>`; };
    // Short enough to hang above the chattering teeth.
    const icicle = ([x, y]) => `<path d="M${x - 3},${y} L${x + 3},${y} L${x},${y + 9} Z" fill="#d9f0ff" stroke="#86bfe8" stroke-width="1.3" stroke-linejoin="round"/>`;
    // The penguin's beak is its mouth.
    function beak(m) {
      const up = `<path d="M-11,4 Q0,-1 11,4 L0,14 Z" fill="#ffa53a" stroke="#e08a1e" stroke-width="1.5" stroke-linejoin="round"/>`;
      if (m === 'chatter') return `<path d="M-11,2 Q0,-3 11,2 L0,11 Z" fill="#ffa53a" stroke="#e08a1e" stroke-width="1.5" stroke-linejoin="round"/><g class="chat"><path d="M-8,13 Q0,11 8,13 L0,20 Z" fill="#ffb95e" stroke="#e08a1e" stroke-width="1.5" stroke-linejoin="round"/></g>`;
      if (m === 'yawn') return `<ellipse cx="0" cy="12" rx="7" ry="7" fill="${LIP}"/><path d="M-11,0 Q0,-5 11,0 L0,8 Z" fill="#ffa53a"/><path d="M-8,17 Q0,15 8,17 L0,24 Z" fill="#ffb95e"/>`;
      return up;
    }
    const FR = {
      bear: { fur: '#b47a4c', dark: '#7d4f2c', ice: [4, 13],
        shape: mir('<circle cx="-35" cy="-35" r="17"/>') + '<circle r="50"/>',
        face: md => mir('<circle cx="-35" cy="-35" r="9" fill="#f0b19c"/>') + '<ellipse cx="0" cy="17" rx="25" ry="19" fill="#f3dcc0"/>' +
          cheeks(33, 8, md) + eyes(md.eyes, 19, -10, '#b47a4c') + '<ellipse cx="0" cy="8" rx="9" ry="6.5" fill="#3b2417"/><ellipse cx="-2.5" cy="6" rx="3" ry="1.8" fill="#fff" opacity=".45"/>' + mouth(md.mouth, 26) },
      cat: { fur: '#f39a3d', dark: '#b85f17', ice: [0, 15],
        shape: mir('<path d="M-47,-12 L-42,-62 L-9,-42 Z"/>') + '<ellipse rx="52" ry="46"/>',
        face: md => mir('<path d="M-40,-22 L-38,-51 L-19,-40 Z" fill="#ffb3c1"/>') + '<path d="M0,-45 V-31 M-13,-43 L-10,-31 M13,-43 L10,-31" stroke="#d46f1c" stroke-width="4.5" stroke-linecap="round"/>' +
          '<ellipse cx="-8" cy="17" rx="11" ry="8.5" fill="#fff4e4"/><ellipse cx="8" cy="17" rx="11" ry="8.5" fill="#fff4e4"/>' + cheeks(32, 9, md) + eyes(md.eyes, 19, -8, '#f39a3d') +
          '<path d="M-6,9 L6,9 L0,15.5 Z" fill="#ff7f99" stroke="#ff7f99" stroke-width="1.5" stroke-linejoin="round"/>' +
          '<path d="M-20,15 L-47,10 M-20,20 L-46,24 M20,15 L47,10 M20,20 L46,24" stroke="#7a4a2a" stroke-width="1.8" opacity=".55" stroke-linecap="round"/>' + mouth(md.mouth, 29) },
      penguin: { fur: '#2d3b57', dark: '#1a2338', ice: [0, 14],
        shape: '<circle r="50"/>',
        face: md => '<path d="M0,-20 C-12,-42 -46,-36 -41,-6 C-38,22 -18,40 0,40 C18,40 38,22 41,-6 C46,-36 12,-42 0,-20Z" fill="#fff"/><ellipse cx="-16" cy="-34" rx="14" ry="7" fill="#fff" opacity=".12"/>' +
          cheeks(29, 13, md) + eyes(md.eyes, 17, -6, '#fff') + beak(md.mouth) },
      dragon: { fur: '#5cc46b', dark: '#2f7f3c', ice: [-8, 14],
        back: mir('<path d="M-28,-36 Q-40,-62 -22,-74 Q-22,-56 -12,-44 Z" fill="#fff1c9" stroke="#e2cd98" stroke-width="2" stroke-linejoin="round"/>') + '<path d="M-11,-44 L-5,-60 L0,-46 L5,-60 L11,-44 Z" fill="#3fa552"/>',
        shape: mir('<path d="M-46,-6 L-63,-20 L-56,6 Z"/>') + '<ellipse rx="52" ry="48"/>',
        face: md => '<ellipse cx="0" cy="18" rx="30" ry="19" fill="#b5ec9e"/><ellipse cx="-8" cy="12" rx="3" ry="2.2" fill="#2f7f3c"/><ellipse cx="8" cy="12" rx="3" ry="2.2" fill="#2f7f3c"/>' +
          '<g fill="#47ad57"><circle cx="-30" cy="-26" r="3"/><circle cx="-38" cy="-16" r="2.4"/><circle cx="30" cy="-26" r="3"/><circle cx="38" cy="-16" r="2.4"/></g>' +
          cheeks(37, 5, md) + eyes(md.eyes, 21, -12, '#5cc46b') + mouth(md.mouth, 28) }
    };
    function headArt(f, md) {
      const F = FR[f], tint = clamp(.3 - md.w * .55, 0, .3);
      return (F.back || '') + `<g fill="${F.fur}">${F.shape}</g>` + (tint > .01 ? `<g fill="#8cc4ff" opacity="${tint.toFixed(2)}">${F.shape}</g>` : '') +
        F.face(md) + (md.w < .2 ? icicle(F.ice) : '');
    }
    function pawArt(f) {
      const F = FR[f];
      if (f === 'penguin') return `<ellipse cx="0" cy="2" rx="8.5" ry="15" fill="${F.fur}" stroke="${F.dark}" stroke-width="2"/>`;
      let s = `<ellipse cx="0" cy="0" rx="12.5" ry="10.5" fill="${F.fur}" stroke="${F.dark}" stroke-width="2.2"/>`;
      if (f === 'dragon') s = `<path d="M-8,-7 l2,-7 l2,7 Z M-2,-9 l2,-7 l2,7 Z M4,-7 l2,-7 l2,7 Z" fill="#fff1c9" stroke="#e2cd98" stroke-width="1"/>` + s;
      else s += `<path d="M-5,-10 v4.5 M0,-11 v4.5 M5,-10 v4.5" stroke="${F.dark}" stroke-width="2" stroke-linecap="round"/>`;
      return s;
    }
    // How the friend looks at a count: cold and chattering at the start, cozy and sleepy near the goal.
    function moodAt(n) {
      const w = S.goal ? n / S.goal : 0;
      const sleepy = w >= .66, cold = w < .33;
      return { w, eyes: sleepy ? 'sleepy' : 'wide', mouth: cold ? 'chatter' : sleepy ? 'smile' : 'wavy', amp: sleepy ? 0 : +(3 * (1 - w / .66) + .4).toFixed(2) };
    }
    const PHASE = {
      happy: { w: 1, eyes: 'wide', mouth: 'smile', amp: 0 },
      yawn: { w: 1, eyes: 'squint', mouth: 'yawn', amp: 0 },
      asleep: { w: 1, eyes: 'closed', mouth: 'sleep', amp: 0, sleep: true }
    };

    // ---- Where everything sits ----
    // The bed lies along the window's long side. u runs from the head of the bed to the foot, v across it.
    function geometry(sx, sy, sw, sh) {
      const side = sw / sh > 1.12;
      const L = side ? sw : sh, Wd = side ? sh : sw;
      const fr = clamp(Wd * .035, 2, 14), hb = clamp(Wd * .075, 4, 36), fb = fr * 1.5;
      const u0 = hb, u1 = L - fb, v0 = fr, v1 = Wd - fr, mW = v1 - v0, mL = u1 - u0;
      const P = Math.min(mW * .52, mL * .3), Rh = Math.min(P * .5, mW * .29);
      // Lying along the window, the quilt starts beside the face. Standing up, it tucks under the chin.
      const uh = u0 + P * .54, vh = (v0 + v1) / 2, uq = uh + Rh * (side ? .9 : .62), ov = fr * .55;
      const map = (u, v) => side ? [sx + u, sy + v] : [sx + v, sy + u];
      const rect = (ua, va, ub, vb) => { const [x0, y0] = map(ua, va), [x1, y1] = map(ub, vb); return { x: Math.min(x0, x1), y: Math.min(y0, y1), w: Math.abs(x1 - x0), h: Math.abs(y1 - y0) }; };
      const [hx, hy] = map(uh, vh);
      Object.assign(G, { side, sx, sy, sw, sh, fr, hb, Rh, k: Rh / 50, hx, hy,
        bed: rect(0, 0, L, Wd), headboard: rect(0, 0, hb, Wd), footboard: rect(L - fb, 0, L, Wd), mattress: rect(u0, v0, u1, v1),
        pillow: rect(u0 + P * .06, vh - mW * .36, u0 + P * 1.02, vh + mW * .36), quilt: rect(uq, v0 - ov, u1 + fb * .35, v1 + ov),
        knobs: [map(hb / 2, hb * .55), map(hb / 2, Wd - hb * .55)] });
      const q = G.quilt;
      G.bw = clamp(Math.min(q.w, q.h) * .035, 3, 18);
      G.grid = { x: q.x + G.bw, y: q.y + G.bw, w: q.w - 2 * G.bw, h: q.h - 2 * G.bw };
    }

    // ---- The quilt: a grid that holds exactly one patch per step ----
    function merge(cd, rnd) {
      const { r, c, ex, asp } = cd;
      for (let tries = 0; tries < 16; tries++) {
        const used = new Uint8Array(r * c), out = [], ord = shuffle([...Array(r * c).keys()], rnd);
        const prefH = asp < .95 ? true : asp > 1.05 ? false : rnd() < .5;
        let left = ex;
        for (const k of ord) {
          if (!left) break;
          if (used[k]) continue;
          const cc = k % c, rr = (k / c) | 0;
          for (const [dc, dr] of prefH ? [[1, 0], [0, 1]] : [[0, 1], [1, 0]]) {
            const c2 = cc + dc, r2 = rr + dr;
            if (c2 < c && r2 < r && !used[r2 * c + c2]) { used[k] = used[r2 * c + c2] = 1; out.push({ c0: cc, r0: rr, cs: 1 + dc, rs: 1 + dr }); left--; break; }
          }
        }
        if (left) continue;
        for (let k = 0; k < r * c; k++) if (!used[k]) out.push({ c0: k % c, r0: (k / c) | 0, cs: 1, rs: 1 });
        return out;
      }
      return null;
    }
    function newQuilt() {
      const N = S.goal, g = G.grid, rnd = C.rng(seed * 101 + N * 13);
      const cands = [];
      for (let r = 1; r <= N; r++) {
        const c = Math.ceil(N / r), ex = c * r - N;
        if (ex > Math.floor(c * r / 3)) continue;
        const asp = (g.w / c) / (g.h / r);
        cands.push({ r, c, ex, asp, sc: Math.abs(Math.log(asp)) + .07 * ex });
      }
      cands.sort((a, b) => a.sc - b.sc);
      let cells = null, pick = null;
      for (const cd of cands) { cells = merge(cd, rnd); if (cells) { pick = cd; break; } }
      const cw = g.w / pick.c, ch = g.h / pick.r, cmin = Math.min(cw, ch);
      const perm = shuffle([...FAB.keys()], rnd), pperm = shuffle([...PATS.keys()], rnd), sh = (rnd() * 8) | 0;
      cells.forEach(p => {
        Object.assign(p, { x: g.x + p.c0 * cw, y: g.y + p.r0 * ch, w: p.cs * cw, h: p.rs * ch, dbl: p.cs * p.rs > 1 });
        p.col = perm[(p.c0 * 3 + p.r0 * 2) % 8];
        p.pat = pperm[(p.c0 * 5 + p.r0 * 3 + sh) % 8];
        // Sew from the toes up to the chin, back and forth like a real seam.
        p.line = G.side ? pick.c - (p.c0 + p.cs / 2) : pick.r - (p.r0 + p.rs / 2);
        p.cross = G.side ? p.r0 + p.rs / 2 : p.c0 + p.cs / 2;
      });
      cells.sort((a, b) => (a.line - b.line) || ((Math.floor(a.line) % 2 ? -1 : 1) * (a.cross - b.cross)));
      const gap = Math.max(1, cmin * .025), si = cmin * .1;
      Q = { c: pick.c, r: pick.r, cells, cw, ch, cmin, gap, si, doubles: pick.ex,
        d0: Math.max(2, cmin * .075), g0: Math.max(1.6, cmin * .055), sw: clamp(cmin * .03, 1.2, 6), tile: clamp(cmin * .27, 5, 56) };
      Q.dash = `${n1(Q.d0)} ${n1(Q.g0)}`;
      cells.forEach(p => { const o = gap + si; p.st = { x: p.x + o, y: p.y + o, w: p.w - 2 * o, h: p.h - 2 * o }; });
    }
    function glowD() {
      const g = G.grid, kind = DREAM[friend], [ew, eh, oy] = EXT[kind];
      const long = Math.max(g.w, g.h), short = Math.min(g.w, g.h), n = clamp(Math.floor(long / short / 1.2), 1, 3), alongX = g.w >= g.h;
      const subW = alongX ? g.w / n : g.w, subH = alongX ? g.h : g.h / n;
      const s = Math.min(subW / ew, subH / eh) * .8;
      G.glowW = clamp(s * .075, 2, 12);
      let d = '';
      for (let i = 0; i < n; i++) {
        const cx = g.x + (alongX ? subW * (i + .5) : g.w / 2), cy = g.y + (alongX ? g.h / 2 : subH * (i + .5));
        d += shapeD(kind, cx, cy - oy * s, s) + ' ';
      }
      return d;
    }

    // ---- Drawing ----
    function build() {
      const g = G, q = Q, W = g.w, H = g.h;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const st = clamp(g.Rh * .22, 4, 24), gd = glowD(), gw = g.glowW;
      let defs = `<radialGradient id="puff" cx=".42" cy=".36" r=".78"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></radialGradient>` +
        `<radialGradient id="lampG"><stop offset="0" stop-color="#ffd27a" stop-opacity=".3"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>` +
        `<radialGradient id="holeG"><stop offset="0" stop-color="#000" stop-opacity=".82"/><stop offset=".55" stop-color="#000" stop-opacity=".6"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>` +
        `<mask id="nightM" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/><circle cx="${n1(g.hx)}" cy="${n1(g.hy)}" r="${n1(g.Rh * 1.75)}" fill="url(#holeG)"/></mask>` +
        `<pattern id="sheetP" width="${n1(st)}" height="${n1(st)}" patternUnits="userSpaceOnUse"${g.side ? '' : ' patternTransform="rotate(90)"'}><rect width="${n1(st)}" height="${n1(st * .45)}" fill="var(--sheet-line)"/></pattern>` +
        `<pattern id="roomP" width="${n1(st * 2.4)}" height="${n1(st * 2.4)}" patternUnits="userSpaceOnUse"><circle cx="${n1(st * .6)}" cy="${n1(st * .6)}" r="${n1(st * .16)}" fill="var(--room-dot)"/><circle cx="${n1(st * 1.8)}" cy="${n1(st * 1.8)}" r="${n1(st * .16)}" fill="var(--room-dot)"/></pattern>` +
        `<filter id="glowF" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><feGaussianBlur stdDeviation="${n1(gw * 1.1)}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>` +
        `<mask id="glowM" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><path id="glowMP" d="${gd}" fill="none" stroke="#fff" stroke-width="${n1(gw * 9)}" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/></mask>`;
      const usedPats = new Set();
      q.cells.forEach(p => { const id = `f${p.pat}_${p.col}`; if (!usedPats.has(id)) { usedPats.add(id); defs += patDef(id, PATS[p.pat], FAB[p.col][0], FAB[p.col][1], q.tile); } });

      const b = g.bed, m = g.mattress, hbR = g.headboard, fbR = g.footboard, pl = g.pillow, rr = Math.max(3, g.fr * 1.3);
      let body = `<rect width="${W}" height="${H}" fill="var(--room)"/><rect width="${W}" height="${H}" fill="url(#roomP)"/>`;
      body += `<rect x="${n1(b.x + 3)}" y="${n1(b.y + 4)}" width="${n1(b.w - 3)}" height="${n1(b.h - 2)}" rx="${n1(rr * 1.4)}" fill="#000" opacity=".1"/>`;
      body += `<rect x="${n1(b.x)}" y="${n1(b.y)}" width="${n1(b.w)}" height="${n1(b.h)}" rx="${n1(rr * 1.4)}" fill="var(--wood)"/>`;
      body += `<rect x="${n1(hbR.x)}" y="${n1(hbR.y)}" width="${n1(hbR.w)}" height="${n1(hbR.h)}" rx="${n1(rr * 1.4)}" fill="var(--wood-2)"/>`;
      body += `<rect x="${n1(fbR.x)}" y="${n1(fbR.y)}" width="${n1(fbR.w)}" height="${n1(fbR.h)}" rx="${n1(rr)}" fill="var(--wood-2)"/>`;
      g.knobs.forEach(([x, y]) => { body += `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(g.hb * .42)}" fill="var(--wood-hi)"/>`; });
      body += `<rect x="${n1(m.x)}" y="${n1(m.y)}" width="${n1(m.w)}" height="${n1(m.h)}" rx="${n1(rr)}" fill="var(--sheet)"/><rect x="${n1(m.x)}" y="${n1(m.y)}" width="${n1(m.w)}" height="${n1(m.h)}" rx="${n1(rr)}" fill="url(#sheetP)"/>`;
      const pr = Math.min(pl.w, pl.h) * .32;
      body += `<rect x="${n1(pl.x + 2)}" y="${n1(pl.y + 3)}" width="${n1(pl.w)}" height="${n1(pl.h)}" rx="${n1(pr)}" fill="#000" opacity=".07"/>`;
      body += `<rect x="${n1(pl.x)}" y="${n1(pl.y)}" width="${n1(pl.w)}" height="${n1(pl.h)}" rx="${n1(pr)}" fill="var(--pillow)" stroke="var(--pillow-line)" stroke-width="${n1(Math.max(1.5, g.Rh * .05))}"/>`;
      // The friend, then the quilt over their chin, then their paws on top holding the edge.
      const k = n1(g.k * 1000) / 1000;
      body += `<g id="friend" transform="translate(${n1(g.hx)} ${n1(g.hy)}) rotate(${g.side ? -10 : 0}) scale(${k})"><g id="fWrap"><rect id="fBox" x="-50" y="-50" width="100" height="100" fill="none"/><g id="fIn" class="shiv"></g></g></g>`;
      body += `<g id="quilt"><rect id="qbox" x="${n1(g.quilt.x)}" y="${n1(g.quilt.y)}" width="${n1(g.quilt.w)}" height="${n1(g.quilt.h)}" fill="none"/>`;
      const bw = g.bw, bq = g.quilt, bP = 2 * (bq.w - bw + bq.h - bw);
      G.bindP = bP;
      body += `<path id="bind" d="${rectD(bq.x + bw / 2, bq.y + bw / 2, bq.w - bw, bq.h - bw)}" fill="none" stroke="var(--bind)" stroke-width="${n1(bw)}" stroke-linejoin="round" style="display:none"/>`;
      body += `<path id="bindSt" d="${rectD(bq.x + bw / 2, bq.y + bw / 2, bq.w - bw, bq.h - bw)}" fill="none" stroke="#fff3df" stroke-width="${n1(Math.max(1, bw * .16))}" stroke-linecap="round" style="display:none"/>`;
      let slots = '', pats = '';
      const dbl = DREAM[friend];
      q.cells.forEach((p, i) => {
        const gp = q.gap, x = p.x + gp, y = p.y + gp, w = p.w - 2 * gp, hh = p.h - 2 * gp, mn = Math.min(w, hh), rx = n1(mn * .06);
        slots += `<rect class="slot" data-i="${i}" x="${n1(x + gp)}" y="${n1(y + gp)}" width="${n1(w - 2 * gp)}" height="${n1(hh - 2 * gp)}" rx="${rx}" fill="var(--slot-fill)" stroke="var(--slot)" stroke-width="${n1(clamp(mn * .025, 1.2, 4))}" stroke-dasharray="${n1(clamp(mn * .06, 3, 16))} ${n1(clamp(mn * .045, 2.5, 12))}"/>`;
        let app = '';
        if (p.dbl) {
          // Double patches carry an appliqué of what this friend dreams of. A small hint.
          const s = mn * .27, cx = x + w / 2, cy = y + hh / 2, [, , oy] = EXT[dbl];
          app = dbl === 'snow' ? `<path d="${shapeD('snow', cx, cy, s)}" stroke="#fffaf0" stroke-width="${n1(s * .16)}" stroke-linecap="round" fill="none"/>`
            : `<path d="${shapeD(dbl, cx, cy - oy * s, s)}" fill="#fffaf0" stroke="rgba(0,0,0,.16)" stroke-width="${n1(Math.max(1, s * .05))}" fill-rule="evenodd"/>`;
        }
        pats += `<g class="patch" data-i="${i}" style="display:none"><g class="pin">` +
          `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(hh)}" rx="${rx}" fill="url(#f${p.pat}_${p.col})"/>` +
          `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(hh)}" rx="${rx}" fill="url(#puff)"/>` + app +
          `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(hh)}" rx="${rx}" fill="none" stroke="rgba(0,0,0,.22)" stroke-width="${n1(Math.max(1, q.sw * .7))}"/>` +
          `<path class="stitch" d="${rectD(p.st.x, p.st.y, p.st.w, p.st.h)}" fill="none" stroke="#fffaf0" stroke-opacity=".92" stroke-width="${n1(q.sw)}" stroke-linecap="round" stroke-dasharray="${q.dash}"/></g></g>`;
      });
      body += `<g id="slots">${slots}</g><g id="patches">${pats}</g></g>`;
      const pawPos = g.side ? [[55, -30, -90], [55, 30, -90]] : [[-30, 46, 0], [30, 46, 0]];
      const flip = friend === 'penguin' && g.side;
      body += `<g id="paws" transform="translate(${n1(g.hx)} ${n1(g.hy)}) scale(${k})"><g id="pWrap"><g id="pIn" class="shiv">${pawPos.map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${flip ? (y < 0 ? -35 : 35) : a})">${pawArt(friend)}</g>`).join('')}</g></g></g>`;
      body += `<g id="flakes"></g>`;
      const NL = clamp(q.cmin * .45, 12, 80);
      body += `<g id="needle" style="display:none"><path d="M${n1(-NL * .9)},0 q${n1(-NL * .35)},${n1(NL * .3)} ${n1(-NL * .75)},${n1(NL * .08)}" stroke="#e85d5d" stroke-width="${n1(Math.max(1.2, NL * .05))}" fill="none" stroke-linecap="round"/>` +
        `<path d="M0,0 L${n1(-NL)},${n1(-NL * .065)} Q${n1(-NL * 1.05)},0 ${n1(-NL)},${n1(NL * .065)} Z" fill="#dfe5ec" stroke="#6b7684" stroke-width="${n1(Math.max(.8, NL * .025))}" stroke-linejoin="round"/>` +
        `<ellipse cx="${n1(-NL * .9)}" cy="0" rx="${n1(NL * .055)}" ry="${n1(NL * .022)}" fill="#6b7684"/></g>`;
      // Night: the lights go down, a lamp glows on the friend, stars come out, and the dream lights up.
      // No group around these two: a group would cut the multiply off from what it darkens.
      body += `<rect id="nightA" width="${W}" height="${H}" fill="#4a5ab8" opacity="0" mask="url(#nightM)" style="mix-blend-mode:multiply"/><rect id="nightB" width="${W}" height="${H}" fill="var(--night)" opacity="0" mask="url(#nightM)"/>`;
      body += `<circle id="lamp" cx="${n1(g.hx)}" cy="${n1(g.hy)}" r="${n1(g.Rh * 2)}" fill="url(#lampG)" opacity="0"/>`;
      body += `<g id="stars" opacity="0">${stars()}</g>`;
      body += `<g id="glow" mask="url(#glowM)" style="display:none"><path id="glowP" d="${gd}" fill="none" stroke="var(--glow)" stroke-width="${n1(gw)}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${n1(gw * 2.1)} ${n1(gw * 1.7)}" filter="url(#glowF)"/></g>`;
      body += `<g id="zzz" style="display:none">${zees()}</g>`;
      svg.innerHTML = `<defs>${defs}</defs>${body}`;
      E = { quilt: $('quilt'), patches: [...svg.querySelectorAll('.patch')], slots: [...svg.querySelectorAll('.slot')], stitches: [...svg.querySelectorAll('.patch .stitch')] };
      ['bind', 'bindSt', 'nightA', 'nightB', 'lamp', 'stars', 'glow', 'glowMP', 'zzz', 'flakes', 'needle', 'friend', 'fWrap', 'fIn', 'paws', 'pWrap', 'pIn'].forEach(id => { E[id] = $(id); });
      E.patches.forEach((pg, i) => { const p = q.cells[i], pin = pg.firstElementChild; pin.style.transformBox = 'view-box'; pin.style.transformOrigin = `${n1(p.x + p.w / 2)}px ${n1(p.y + p.h / 2)}px`; });
      E.fWrap.style.transformBox = 'view-box'; E.fWrap.style.transformOrigin = '0px 0px';
      E.pWrap.style.transformBox = 'view-box'; E.pWrap.style.transformOrigin = '0px 0px';
      E.quilt.style.transformBox = 'view-box'; E.quilt.style.transformOrigin = `${n1(bq.x + bq.w / 2)}px ${n1(bq.y + bq.h / 2)}px`;
      curMood = null;
    }
    // Stars only where nothing else is: off the quilt, off the friend, away from the Zzz, and above the bottom row.
    function stars() {
      const g = G, r = C.rng(seed * 3 + 5), q = g.quilt, out = [], size = clamp(Math.min(g.w, g.h) * .024, 3.5, 15), zs = zSpots();
      for (let tries = 0; tries < 160 && out.length < 7; tries++) {
        const x = size + r() * (g.w - size * 2), y = size + r() * (g.h - g.rowH - size * 2);
        if (x > q.x - size * 1.5 && x < q.x + q.w + size * 1.5 && y > q.y - size * 1.5 && y < q.y + q.h + size * 1.5) continue;
        if (Math.hypot(x - g.hx, y - g.hy) < g.Rh * 1.75 + size) continue;
        if (zs.some(z => Math.hypot(x - z.x, y - z.y) < z.s + size * 1.5 || Math.hypot(x - z.x - z.zS * .6, y - z.y + z.zS * .9) < z.s + size * 1.5)) continue;
        if (out.some(([a, b]) => Math.hypot(a - x, b - y) < size * 4)) continue;
        out.push([x, y]);
      }
      return out.map(([x, y], i) => `<path class="tw" style="animation-delay:${(i * .37).toFixed(2)}s" d="${sparkD(x, y, size * (i % 3 ? .8 : 1.15))}" fill="var(--glow)"/>`).join('');
    }
    // Where the Zzz rest: up and away from the head, clear of every friend's ears, horns, and paws.
    function zSpots() {
      const g = G, R = g.Rh, zS = clamp(R * .3, 7, 44);
      const [ax, ay, dx, dy] = g.side ? [1.02, -1.08, 1.15, .95] : [1.16, -.6, .85, 1.1];
      return [0, 1, 2].map(i => {
        // z, Z, Z: each one bigger and higher, with room between them even when they hold still.
        const s = zS * (.62 + i * .19);
        return { s, zS, x: clamp(g.hx + ax * R + i * zS * dx, s, g.w - s), y: clamp(g.hy + ay * R - i * zS * dy, s, g.h - s) };
      });
    }
    function zees() {
      return zSpots().map(({ s, zS, x, y }, i) =>
        `<g transform="translate(${n1(x)} ${n1(y)})"><path class="z" style="--zx:${n1(zS * .6)};--zy:${n1(-zS * .9)};animation-delay:${(i * 1.1).toFixed(1)}s" d="M${n1(-s / 2)},${n1(-s / 2)} H${n1(s / 2)} L${n1(-s / 2)},${n1(s / 2)} H${n1(s / 2)}" fill="none" stroke="var(--zz)" stroke-width="${n1(s * .17)}" stroke-linecap="round" stroke-linejoin="round"/></g>`).join('');
    }
    function setFlakes(n) {
      const want = n >= S.goal ? 0 : Math.round((1 - n / S.goal) * 7);
      if (E.flakes.childElementCount === want) return;
      const g = G, r = C.rng(seed * 11 + 3), b = g.bed, fs = clamp(g.Rh * .2, 5, 26);
      let o = '';
      for (let i = 0, tries = 0; i < want && tries < 200; tries++) {
        const x = b.x + fs + r() * (b.w - fs * 2), y = b.y + fs * 1.5 + r() * (b.h - fs * 3);
        if (Math.hypot(x - g.hx, y - g.hy) < g.Rh * 1.3) continue;
        const d = shapeD('snow', 0, 0, fs);
        o += `<g transform="translate(${n1(x)} ${n1(y)})"><path class="flake" style="--dx:${n1((r() - .5) * fs * 2)};--fall:${n1(fs * 3)};animation-delay:-${(r() * 3.6).toFixed(2)}s" d="${d}" stroke="var(--flake)" stroke-width="${n1(Math.max(1.3, fs * .16))}" stroke-linecap="round" fill="none"/></g>`;
        i++;
      }
      E.flakes.innerHTML = o;
    }
    function setFriend(md) {
      E.fIn.innerHTML = `<g class="${md.sleep ? 'snooze' : ''}">${headArt(friend, md)}</g>`;
      [E.fIn, E.pIn].forEach(el => { el.style.setProperty('--amp', String(md.amp || 0)); el.classList.toggle('still', !md.amp); });
      curMood = md;
    }
    function setStitch(i, k) {
      const el = E.stitches[i], p = Q.cells[i];
      el.style.display = k <= 0 ? 'none' : '';
      el.setAttribute('stroke-dasharray', k >= 1 ? Q.dash : partialDash(2 * (p.st.w + p.st.h), Q.d0, Q.g0, k));
    }
    function needleAt(i, k) {
      const p = Q.cells[i], [x, y, a] = rectPt(p.st, 2 * (p.st.w + p.st.h) * Math.min(k, .999));
      E.needle.style.display = '';
      E.needle.setAttribute('transform', `translate(${n1(x)} ${n1(y)}) rotate(${a})`);
    }
    function setBinding(k) {
      bindK = k;
      E.bind.style.display = E.bindSt.style.display = k > 0 ? '' : 'none';
      E.bind.setAttribute('stroke-dasharray', k >= 1 ? 'none' : `${n1(G.bindP * k)} ${n1(G.bindP + 10)}`);
      const d = Math.max(3, G.bw * .55), gp = Math.max(2, G.bw * .4);
      E.bindSt.setAttribute('stroke-dasharray', k >= 1 ? `${n1(d)} ${n1(gp)}` : partialDash(G.bindP, d, gp, k));
    }
    function setNightK(k) {
      nightK = k;
      E.nightA.setAttribute('opacity', k.toFixed(3));
      E.nightB.setAttribute('opacity', (k * .38).toFixed(3));
      E.lamp.setAttribute('opacity', k.toFixed(3));
      E.stars.setAttribute('opacity', k.toFixed(3));
      win.classList.toggle('night', k > .5);
    }
    function setGlowK(k) {
      glowK = k;
      E.glow.style.display = k > 0 ? '' : 'none';
      E.glowMP.setAttribute('stroke-dashoffset', (1 - k).toFixed(4));
    }
    function setZ(on) { E.zzz.style.display = on ? '' : 'none'; }
    function cancelAll() {
      run++;
      live.forEach(a => { try { a.cancel(); } catch (e) { /* done already */ } });
      live = [];
    }
    // Everything as it rests at n patches. payoff: the finished quilt at night.
    function drawStatic(n = S.count, payoff = n === S.goal && S.count === S.goal) {
      cancelAll();
      naming = false;
      if (stale) { stale = false; build(); }
      E.patches.forEach((pg, i) => { pg.style.display = i < n ? '' : 'none'; setStitch(i, 1); });
      E.slots.forEach((sl, i) => { sl.style.display = i < n ? 'none' : ''; sl.classList.toggle('next', i === n && n < S.goal); });
      setBinding(payoff ? 1 : 0);
      setNightK(payoff ? 1 : 0);
      setGlowK(payoff ? 1 : 0);
      setZ(payoff);
      asleep = payoff;
      setFriend(payoff ? PHASE.asleep : moodAt(n));
      setFlakes(payoff ? S.goal : n);
      G.payoff = payoff;
      E.needle.style.display = 'none';
      syncRow();
      if (payoff) C.showAgain(0);   // (an ending that a new size cut short still gets its button)
    }
    function syncRow() {
      // The count sits in the middle. The reward sits in the room between the two buttons. naming: the friend says So cozy! first.
      const pay = !!G.payoff, btn = G.btn;
      const left = pay ? btn + G.gap + 8 : btn + 14, right = pay ? Math.max(btn, C.againWidth()) + G.gap + 8 : btn + 14, max = G.rowH * (pay ? .6 : .68);
      count.textContent = pay ? (naming ? t('quilt.cozy') : C.reward()) : t('of', { n: S.count, goal: S.goal });
      count.classList.toggle('cozy', pay);
      count.hidden = false;
      const place = (l, r) => { row.style.paddingLeft = l + 'px'; row.style.paddingRight = r + 'px'; count.style.maxWidth = Math.max(30, G.w - l - r) + 'px'; return C.fit(count, max, 9); };
      const side = Math.max(left, right);
      let fs = place(side, side);
      if (fs < max - .5) fs = place(left, right);
      const small = pay && (G.w - left - right < 60 || fs < clamp(Math.min(G.w, G.h) * .045, 11, 16));
      if (small) count.hidden = true;
      C.banner(small && !naming);
    }

    // ---- Sounds: a soft landing, needle ticks, a zip, a yawn, and a lullaby ----
    const snd = C.snd;
    const fwump = (k = 1) => { snd.noise({ type: 'lowpass', freq: 700, dur: .18, vol: .09 }); snd.tone({ f: 190 * k, f2: 120 * k, dur: .16, vol: .08 }); };
    const ticks = (n, span, base) => { for (let i = 0; i < n; i++) snd.tone({ f: base + i * 25, type: 'triangle', dur: .035, vol: .035, at: i * span / n }); };
    const unzip = () => snd.noise({ freq: 3200, freq2: 700, q: 1.5, dur: .3, vol: .05 });
    const zipUp = () => snd.noise({ freq: 600, freq2: 4200, q: 1.4, dur: .6, vol: .06 });
    const mmm = () => { snd.tone({ f: 330, f2: 440, type: 'triangle', dur: .3, vol: .07, lp: 1500 }); snd.tone({ f: 440, f2: 392, type: 'triangle', dur: .35, vol: .06, at: .28, lp: 1500 }); };
    const yawnSnd = () => snd.tone({ f: 560, f2: 240, type: 'triangle', dur: .7, glide: .7, vol: .06, lp: 1200 });
    const lullaby = () => [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 783.99].forEach((f, i) => snd.bell(f, { at: i * .19, vol: .045, dur: 1.4 }));
    const snore = () => { snd.noise({ type: 'lowpass', freq: 380, dur: .9, vol: .05, attack: .4 }); snd.tone({ f: 90, f2: 70, type: 'sawtooth', dur: .8, vol: .025, lp: 300, attack: .35 }); };
    const morning = () => [784, 988, 1175].forEach((f, i) => snd.bell(f, { at: i * .1, vol: .04, dur: .9 }));

    // ---- Moving ----
    // One patch flies in, lands, and the needle sews around it.
    function placePatch(i) {
      const tok = run, p = Q.cells[i], pin = E.patches[i].firstElementChild;
      E.patches[i].style.display = '';
      setStitch(i, 0);
      E.slots[i].classList.remove('next');
      const cy = p.y + p.h / 2, r = C.rng(i * 37 + seed);
      const dx = (r() - .5) * p.w * 1.4, dy = -(cy + p.h * .8), rot = (r() < .5 ? -1 : 1) * (20 + r() * 30);
      const a = pin.animate([
        { transform: `translate(${n1(dx)}px, ${n1(dy)}px) rotate(${n1(rot)}deg) scale(1.25)`, opacity: .9 },
        { transform: 'translate(0px, 0px) rotate(0deg) scale(1)', opacity: 1 }
      ], { duration: 520, easing: 'cubic-bezier(.5,0,.8,.6)' });
      live.push(a);
      return a.finished.then(() => {
        if (tok !== run) return false;
        fwump(1 + i * .01);
        E.slots[i].style.display = 'none';
        if (E.slots[i + 1]) E.slots[i + 1].classList.add('next');
        setFriend(moodAt(i + 1));
        setFlakes(i + 1);
        live.push(pin.animate([{ transform: 'scale(1.07, .9)' }, { transform: 'none' }], { duration: 240, easing: 'ease-out' }));
        ticks(7, .42, 1500 + i * 18);
        const tw = C.tween(440, kk => { setStitch(i, kk); needleAt(i, kk); }, C.ease.inOut);
        live.push(tw);
        return tw;
      }).then(ok => { if (tok === run) E.needle.style.display = 'none'; return ok !== false && tok === run; }).catch(() => false);
    }
    async function stepUp(i) {
      drawStatic(i, false);
      if (S.rm) { C.busy(60); drawStatic(); fwump(); return; }
      C.busy(1100);
      const tok = run;
      if (await placePatch(i) && tok === run) drawStatic();
    }
    // Back: the stitches come out and the patch floats away.
    async function stepDown(i) {
      drawStatic(i + 1, false);
      unzip();
      if (S.rm) { C.busy(60); drawStatic(); return; }
      C.busy(750);
      const tok = run, p = Q.cells[i], pin = E.patches[i].firstElementChild;
      const tw = C.tween(260, kk => { setStitch(i, 1 - kk); needleAt(i, 1 - kk); }, C.ease.inOut);
      live.push(tw);
      await tw;
      if (tok !== run) return;
      E.needle.style.display = 'none';
      setFriend(moodAt(i));
      const a = pin.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${n1(p.w * .15)}px, ${n1(-p.h * .7)}px) rotate(14deg) scale(.8)`, opacity: 0 }], { duration: 320, easing: 'ease-in', fill: 'forwards' });
      live.push(a);
      await a.finished.catch(() => {});
      if (tok === run) drawStatic();
    }
    // The goal: the last patch tucks them in, the binding zips around, a yawn, lights down, and the dream lights up.
    const pop = () => { count.classList.remove('pop'); void count.offsetWidth; count.classList.add('pop'); };
    async function finale() {
      const g0 = C.gen(), i = S.goal - 1;
      drawStatic(i, false);
      if (S.rm) { C.busy(100); drawStatic(); fwump(); mmm(); lullaby(); C.showAgain(0); return; }
      C.busy(6000);
      const tok = run, alive = () => tok === run && g0 === C.gen();
      if (!(await placePatch(i)) || !alive()) return;
      zipUp();
      const b = C.tween(620, kk => setBinding(kk), C.ease.inOut);
      live.push(b); await b;
      if (!alive()) return;
      live.push(E.quilt.animate([{ transform: 'none' }, { transform: 'scale(1.035)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' }));
      setFriend(PHASE.happy); setFlakes(S.goal); mmm();
      G.payoff = naming = true; syncRow(); pop();
      await sleep(850);
      if (!alive()) return;
      setFriend(PHASE.yawn); yawnSnd();
      await sleep(750);
      if (!alive()) return;
      setFriend(PHASE.asleep); asleep = true;
      const nt = C.tween(800, kk => setNightK(kk), C.ease.inOut);
      live.push(nt); await nt;
      if (!alive()) return;
      lullaby();
      const gl = C.tween(1500, kk => setGlowK(kk), C.ease.inOut);
      live.push(gl); await gl;
      if (!alive()) return;
      setZ(true); snore();
      naming = false; syncRow(); pop();
      C.showAgain(400);
    }
    // New quilt: morning comes, the finished quilt flies off to wherever quilts go, and the next friend hops in.
    async function doAgain() {
      const oldE = E, oldQ = Q;
      cancelAll();
      const tok = run;
      newQuilt(); stale = true;
      if (S.rm) { drawStatic(); return; }
      C.busy(1400);
      G.payoff = false; syncRow();
      morning();
      setZ(false);
      const fade = C.tween(420, kk => { setNightK(1 - kk); oldE.glow.style.opacity = String(1 - kk); }, C.ease.out);
      live.push(fade);
      const N = oldQ.cells.length, stag = Math.min(40, 420 / N);
      oldE.patches.forEach((pg, j) => {
        if (pg.style.display === 'none') return;
        const p = oldQ.cells[j], r = C.rng(j * 13 + 1), cy = p.y + p.h / 2;
        live.push(pg.firstElementChild.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${n1((r() - .5) * p.w)}px, ${n1(-(cy + p.h))}px) rotate(${n1((r() - .5) * 90)}deg)`, opacity: .6 }],
          { duration: 520, delay: 160 + (N - 1 - j) * stag, easing: 'cubic-bezier(.5,0,.9,.5)', fill: 'both' }));
      });
      live.push(oldE.bind.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 120, fill: 'forwards' }), oldE.bindSt.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 120, fill: 'forwards' }));
      [oldE.fWrap, oldE.pWrap].forEach(el => live.push(el.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(0px, -24px) scale(1.08)', opacity: 1, offset: .35 }, { transform: 'translate(0px, 60px) scale(.6)', opacity: 0 }], { duration: 560, delay: 200, easing: 'ease-in', fill: 'both' })));
      await sleep(160 + N * stag + 560);
      if (tok !== run) return;
      drawStatic();
      [E.fWrap, E.pWrap].forEach(el => live.push(el.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.15)', offset: .6 }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.3,.7,.4,1)' })));
      fwump(1.3);
    }

    function layout(w, hh) {
      const cs = getComputedStyle(win);
      const btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      G = { w, h: hh, btn, gap, payoff: G.payoff };
      // The bottom row holds the count and the window's buttons, so nothing covers the quilt.
      G.rowH = Math.round(Math.max(clamp(hh * .12, 18, 86), btn + gap * 1.2));
      win.style.setProperty('--btn-bottom', n1(Math.max(2, (G.rowH - btn) / 2)) + 'px');
      row.style.top = (hh - G.rowH) + 'px'; row.style.height = G.rowH + 'px';
      const pad = Math.round(clamp(Math.min(w, hh) * .025, 3, 16));
      geometry(pad, pad, w - pad * 2, hh - G.rowH - pad * 1.4);
      newQuilt();
      stale = false;
      build();
      drawStatic();
    }

    return {
      round() { seed = C.seed(); friend = C.pick('friend', CAST); },
      // In a tall window the friend's face is at the top, so the shell's banner goes over the foot of the bed.
      rewardBox: (w, h) => (G.side ? null : { x: w * .05, y: h, w: w * .9, h: 0 }),
      layout,
      render(o) {
        count.classList.remove('pop');
        if (o.reason === 'again') { doAgain(); return; }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { finale(); return; }
        if (o.dir > 0) { stepUp(o.to - 1); return; }
        stepDown(o.to);
      },
      // A tap after the goal: the friend snuggles deeper.
      bump(dir) {
        if (dir < 0 || !asleep || S.rm) return;
        live.push(E.fWrap.animate([{ transform: 'none' }, { transform: 'rotate(-8deg) scale(1.05)' }, { transform: 'rotate(5deg)' }, { transform: 'none' }], { duration: 600, easing: 'ease-in-out' }));
        snore();
      },
      theme() { C.redraw(); },
      motion() { C.redraw(); },
      state() {
        return { friend, dream: DREAM[friend], patches: Q.cells.length, grid: [Q.c, Q.r], doubles: Q.doubles, orient: G.side ? 'side' : 'up',
          placed: E.patches.filter(p => p.style.display !== 'none').length, next: E.slots.findIndex(s => s.classList.contains('next')),
          night: nightK, glow: glowK, bind: bindK, asleep, payoff: !!G.payoff, mood: curMood ? curMood.eyes + '/' + curMood.mouth : '', warmth: curMood ? curMood.w : 0,
          area: Q.cells.reduce((a, p) => a + p.w * p.h, 0) / (G.grid.w * G.grid.h), cmin: Q.cmin, Rh: G.Rh,
          quiltBox: [G.quilt.x, G.quilt.y, G.quilt.w, G.quilt.h].map(Math.round), head: [Math.round(G.hx), Math.round(G.hy)] };
      }
    };
  }
});
