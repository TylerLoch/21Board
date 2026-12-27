/*
 * Frog choir.
 * A still pond with an empty lily pad for every step, each marked with its note: Do, Re, Mi, and on up the scale.
 * Each tap, one frog in a bow tie hops out of the water onto the next pad and sings its one note, once. Then it hushes.
 * Between taps the pond makes no sound at all. Each frog keeps its note as the color of its bow tie instead.
 * Big frogs sing low and little frogs sing high, so the scale climbs as the choir fills up, and it aches for the last note.
 * One step before the goal, every frog turns to look at the last empty pad, and it glows.
 * At the goal the littlest frog flips onto the last pad and sings the top Do. The whole choir sings up the scale and holds
 * one big chord, every throat puffed in its note's color. Silence. Then one frog sings late. Everyone stares. It blushes
 * and says "Oops!" Then they all sing together, on time, the pads bloom with water lilies, and the sleepy moon (or sun) wakes up
 * to sing along. The goal picture is the whole choir singing, silent, until the teacher taps again.
 * The words on the water are the reward. New song sends the frogs back into the water and starts over in a new key, with new frogs and a new late frog.
 */
Carrots.mode({
  key: 'frog-choir',
  again: 'frogChoir.again',
  css: `
    /* ---- Frog choir ---- */
    :root {
      --sky-1: #9fd8f5; --sky-2: #e6f6ff; --cloud: #ffffff; --sun: #ffd23f; --sun-2: #ffb703; --face: #8a5200;
      --hill: #79c267; --hill-2: #b0dd98; --reed: #3c8638; --cattail: #8b5a2b;
      --water-1: #93dad6; --water-2: #217686; --wave: rgba(255, 255, 255, .5); --glint: #fff8cf; --shore: #effcf7;
      --pad: #2e8b4c; --pad-rim: #1b6233; --pad-vein: #52b06e; --label: #f5fff0;
      --line: #1c3a17; --glow: #fff36b; --count: #ffffff; --count-sh: rgba(6, 46, 56, .6); --bubble: #ffffff; --bubble-fg: #1c3a17;
    }
    :root[data-dark="1"] {
      --sky-1: #08122b; --sky-2: #1d3363; --cloud: #2a3d6a; --sun: #f6f1cf; --sun-2: #ddd6a6; --face: #6b6232;
      --hill: #17432f; --hill-2: #0e2d22; --reed: #1f5634; --cattail: #5e3d24;
      --water-1: #1f5868; --water-2: #07202a; --wave: rgba(170, 225, 255, .22); --glint: #f6f1cf; --shore: #6fb3c4;
      --pad: #27784a; --pad-rim: #134629; --pad-vein: #3f9c64; --label: #effbe8;
      --line: #0f220c; --glow: #ffe96b; --count: #f4fbff; --count-sh: rgba(0, 0, 0, .65); --bubble: #fffdf2; --bubble-fg: #1c3a17;
    }
    #win { background: var(--water-2); }
    #pond { position: absolute; inset: 0; width: 100%; height: 100%; display: block; overflow: hidden; }
    #count {
      position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center; white-space: nowrap;
      overflow: hidden; pointer-events: none; font-weight: 850; letter-spacing: -.01em; font-variant-numeric: tabular-nums;
      color: var(--count); text-shadow: 0 .06em 0 var(--count-sh), 0 0 .3em var(--count-sh);
    }
    #count[hidden] { display: none; }
    #count.wrap { white-space: normal; text-align: center; text-wrap: balance; line-height: 1.05; }
    #count.pop { animation: pop .6s cubic-bezier(.2, .9, .3, 1.3) both; }
    @keyframes pop { from { transform: scale(.5); opacity: 0; } to { transform: none; opacity: 1; } }

    .frog .sac { transform-box: fill-box; transform-origin: 50% 0%; transform: scale(.3, .2); opacity: 0; transition: transform .16s cubic-bezier(.3, 1.6, .5, 1), opacity .1s; }
    .frog.sing .sac { transform: none; opacity: 1; }
    .frog .mO { opacity: 0; }
    .frog.sing .mO { opacity: 1; }
    .frog.sing .smile { opacity: 0; }
    .frog .blush { opacity: 0; transition: opacity .3s; }
    .frog.shy .blush { opacity: .9; }
    .frog .pup { transition: transform .28s ease-out; }
    .lid { transform-box: fill-box; transform-origin: 50% 0%; transform: scaleY(0); animation: blink 5.3s infinite; }
    @keyframes blink { 0%, 94%, 100% { transform: scaleY(0); } 96.5% { transform: scaleY(1); } }
    .frog.sing .lid { animation: none; transform: scaleY(.45); }
    .slot .lbl { opacity: .8; }
    .slot.on .lbl { opacity: 1; }
    .glow { animation: glow 1.5s ease-in-out infinite alternate; }
    @keyframes glow { from { opacity: .3; } to { opacity: 1; } }
    .star { animation: tw 3.2s ease-in-out infinite; }
    @keyframes tw { 0%, 100% { opacity: .35; } 50% { opacity: 1; } }
    .fly { animation: fly 3.6s ease-in-out infinite; }
    @keyframes fly { 0%, 100% { opacity: .25; transform: translate(0, 0); } 50% { opacity: 1; transform: translate(4px, -6px); } }
    .bob { transform-box: fill-box; transform-origin: center; animation: bob 2.6s ease-in-out infinite; }
    @keyframes bob { 0%, 100% { transform: translateY(0) rotate(-6deg); } 50% { transform: translateY(-14%) rotate(6deg); } }
    #orb .awake { display: none; }
    #orb.on .awake { display: inline; }
    #orb.on .sleepy { display: none; }
    .fl, .nfx, .bub, .drop, .rip { transform-box: fill-box; transform-origin: center; }
    body.rm .lid, body.rm .glow, body.rm .star, body.rm .fly, body.rm .bob { animation: none; }
    body.rm .frog .sac, body.rm .frog .blush, body.rm .frog .pup { transition: none; }
    body.rm .glow { opacity: .9; }
  `,
  html: `
    <svg id="pond" aria-hidden="true"></svg>
    <div id="count"></div>
  `,
  start(C) {
    'use strict';
    const { S, t, clamp, sleep } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('pond'), countEl = $('count');
    const n1 = v => Math.round(v * 10) / 10;
    const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

    // ---- Notes. The last frog always sings the top Do, so the scale climbs to it. ----
    const SEMI = [0, 2, 4, 5, 7, 9, 11];
    // Colors of Do, Re, Mi, Fa, Sol, La, and Ti, like the bells and tubes in music class.
    const NAMES = ['do', 're', 'mi', 'fa', 'sol', 'la', 'ti'];
    const NOTE = ['#e5484d', '#f76b15', '#f5c400', '#5cbf3a', '#12a5a0', '#6e56cf', '#e93d82'];
    const PETAL = ['#ffc2c4', '#ffd0ab', '#fff1a6', '#d2f3b6', '#b4eee8', '#d8cfff', '#ffc4dd'];
    const KEYS = [880, 784, 1046.5, 698.46];   // the top Do of each song
    const SKINS = [
      { b: '#7ccf4a', d: '#4f9d2f', belly: '#e4f7c4' }, { b: '#5cc46e', d: '#3a9150', belly: '#dcf5df' },
      { b: '#a3d13f', d: '#739a24', belly: '#f1f8cf' }, { b: '#4dbf9a', d: '#2f8e70', belly: '#d6f3ea' },
      { b: '#8fd060', d: '#5e9c39', belly: '#eaf7d6' }, { b: '#6bc95a', d: '#46993a', belly: '#e0f5d8' }
    ];
    const RARE = [{ b: '#55a8e8', d: '#2f78b8', belly: '#dceefb' }, { b: '#f4c542', d: '#c9961c', belly: '#fff3c9' }];

    const notesOn = C.opt('notes'), namesOn = C.opt('names'), POND = 7;   // (the pond itself never changes, only its frogs)
    let G = {}, F = [], round = 0, seed = 1, skins = [], lateR = .4;
    let finaleOn = false, bravo = false, voices = 0, lookT = 0, rebuild = false, turn = 0;   // turn goes up at each redraw: an ending that still plays stops
    const live = new Set();
    const noteOf = i => { const d = i - (S.goal - 1); return { deg: ((d % 7) + 7) % 7, oct: Math.floor(d / 7) }; };
    const topDo = () => KEYS[round % KEYS.length];
    const freq = i => { const n = noteOf(i); return topDo() * Math.pow(2, (n.oct * 12 + SEMI[n.deg]) / 12); };
    const lateIdx = () => Math.min(S.goal - 2, Math.floor(lateR * (S.goal - 1)));

    function newRound() {
      round = C.round(); seed = C.seed();
      const r = C.rng(seed);
      skins = []; let rare = 0;
      for (let i = 0; i < 40; i++) {
        if (rare < 1 && i > 0 && r() < .09) { skins.push(RARE[Math.floor(r() * RARE.length)]); rare++; }
        else skins.push(SKINS[Math.floor(r() * SKINS.length)]);
      }
      lateR = .15 + r() * .7;
    }

    // ---- Sounds: one short note per tap, a chord at the goal, and nothing in between ----
    function voice(f, at = 0, dur = .4, vol = .07, wob = 0) {
      if (!S.sound) return;
      voices++;
      const c = C.snd.ac(); if (!c) return;
      C.snd.tone({ f: f * .5, f2: f * .56, type: 'square', lp: Math.min(2400, f * 2.2), dur: .055, vol: vol * .4, at });
      const t0 = c.currentTime + at + .05;
      const o = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(), lp = c.createBiquadFilter();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f * (wob ? .93 : .985), t0);
      o.frequency.exponentialRampToValueAtTime(f * (wob ? 1.06 : 1), t0 + (wob ? .2 : .07));
      lfo.frequency.value = 5.6; lg.gain.value = f * .012; lfo.connect(lg); lg.connect(o.frequency);
      lp.type = 'lowpass'; lp.frequency.value = Math.min(5200, f * 4);
      g.gain.setValueAtTime(.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + .04);
      g.gain.setValueAtTime(vol, t0 + Math.max(.06, dur - .14));
      g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
      o.connect(lp); lp.connect(g); g.connect(C.snd.out);
      o.start(t0); lfo.start(t0); o.stop(t0 + dur + .05); lfo.stop(t0 + dur + .05);
    }
    function chord(dur = 1.3, vol = .05) {
      if (!S.sound) return;
      const top = topDo(), lo = freq(0), tones = [];
      for (let oct = -4; oct <= 0; oct++) [0, 4, 7].forEach(s => { const f = top * Math.pow(2, (oct * 12 + s) / 12); if (f >= lo * .99 && f <= top * 1.01) tones.push(f); });
      if (tones.length < 3) [top / 2, top * Math.pow(2, -8 / 12), top * Math.pow(2, -5 / 12)].forEach(f => { if (!tones.includes(f)) tones.push(f); });
      const v = vol / Math.sqrt(Math.max(1, tones.length / 2));
      tones.forEach((f, i) => voice(f, i * .012, dur, v));
    }
    const splash = (at = 0) => C.snd.noise({ freq: 1500, q: .8, dur: .14, vol: .025, at });
    const plop = () => { C.snd.tone({ f: 420, f2: 160, dur: .14, vol: .05 }); C.snd.noise({ freq: 900, q: .8, dur: .12, vol: .03 }); };
    const sparkle = at => [2, 2.52, 3, 4].forEach((m, i) => C.snd.bell(topDo() * m / 2, { at: at + i * .09, vol: .03, dur: 1 }));

    // ---- Where everything sits ----
    // Units: a frog is about 116 wide and 92 tall, sitting on a pad 128 wide. Rows further back are smaller.
    const SLOT = 136, PAD_RX = 64, PAD_RY = 20, PAD_B = 25, FMAX = 1.04, FMIN = .84, TOP = 92, STEP_A = 93, STEP_B = 18, ARC = 8;
    function plan(w, hh) {
      const N = S.goal, cs = getComputedStyle(win);
      const btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      const g = { w, h: hh, btn, gap, N };
      g.u = clamp(Math.min(w, hh) / 400, .45, 2.4);
      g.rowH = Math.round(Math.max(btn + gap, clamp(hh * .12, 20, 110)));
      g.skyH = Math.round(clamp(hh * .2, 16, 180));
      const top = g.skyH * .42, bottom = hh - g.rowH - Math.max(2, hh * .012);
      const px = clamp(w * .03, 6, 40), aw = w - 2 * px, ah = Math.max(10, bottom - top);
      const kMax = Math.min(w, hh) / 250;
      const solve = () => {
        let best = null;
        for (let r = 1; r <= Math.min(5, N); r++) for (const front of [false, true]) {
          const base = Math.floor(N / r), extra = N % r, counts = [], ps = [];
          for (let j = 0; j < r; j++) { counts.push(base + ((front ? j < extra : j >= r - extra) ? 1 : 0)); ps.push(1 - .15 * j); }
          let kW = Infinity;
          counts.forEach((c, j) => { kW = Math.min(kW, aw / (c * SLOT * ps[j])); });
          let H = PAD_B + ARC;
          for (let j = 1; j < r; j++) H += STEP_A * ps[j - 1] + STEP_B * ps[j];
          H += TOP * ps[r - 1];
          const k = Math.min(kW, ah / H, kMax);
          if (!best || k > best.k * 1.04) best = { r, counts, ps, k, H };
        }
        const { counts, ps, k, H } = best, slots = [];
        let y = top + (ah - H * k) * .55 + H * k - (PAD_B + ARC) * k, i = 0;
        counts.forEach((c, j) => {
          if (j > 0) y -= k * (STEP_A * ps[j - 1] + STEP_B * ps[j]);
          const sc = k * ps[j], sw = SLOT * sc;
          const x0 = w / 2 - c * sw / 2;
          for (let m = 0; m < c; m++, i++) {
            const u = c > 1 ? m / (c - 1) : .5, f = N > 1 ? FMAX - (FMAX - FMIN) * i / (N - 1) : 1;
            slots.push({ i, row: j, x: x0 + sw * (m + .5), y: y + ARC * sc * (1 - Math.pow(2 * u - 1, 2)), sc, f });
          }
        });
        return { counts, ps, k, slots };
      };
      const L = solve();
      const { counts, ps, k } = L;
      g.k = k; g.counts = counts; g.slots = L.slots;
      // Note names grow on the smaller pads at the back, so every row reads at 12 px or more. They hide when the pads are too small.
      g.lblU = ps.map(p => clamp(12 / (k * p), 15, 21));
      g.labelPx = Math.min(...ps.map((p, j) => g.lblU[j] * k * p));
      g.labels = namesOn && g.labelPx >= 11;
      g.orbR = clamp(g.skyH * .3, 6, 42);
      g.orbX = clamp(w * .14, g.orbR * 1.6 + 4, Math.max(g.orbR * 1.6 + 4, w * .2));
      g.orbY = clamp(g.skyH * .44, g.orbR + 3, g.skyH);
      return g;
    }

    // ---- Drawing ----
    function frogSvg(sk, note, r) {
      const L = 'var(--line)', W = 2.6;
      const eye = x => `<g transform="translate(${x} -68)"><circle r="14" fill="${sk.b}" stroke="${L}" stroke-width="${W}"/><circle r="10.5" fill="#fff"/>` +
        `<g class="pup"><circle r="5.6" fill="#16210f"/><circle cx="1.8" cy="-2" r="1.8" fill="#fff"/></g><ellipse class="lid" rx="11" ry="11" fill="${sk.b}"/></g>`;
      let spots = '';
      for (let j = 0; j < 4; j++) { const sx = (r() - .5) * 52, sy = -52 + r() * 34, sr = 2.4 + r() * 3; spots += `<ellipse cx="${n1(sx)}" cy="${n1(sy)}" rx="${n1(sr)}" ry="${n1(sr * .8)}" fill="${sk.d}" opacity=".55"/>`; }
      return `<g class="hop"><g class="squash">
        <ellipse cx="-46" cy="-3" rx="12" ry="5" fill="${sk.d}" stroke="${L}" stroke-width="2.2"/><ellipse cx="46" cy="-3" rx="12" ry="5" fill="${sk.d}" stroke="${L}" stroke-width="2.2"/>
        <path d="M-34,-4 C-46,-18 -50,-38 -44,-52 C-38,-70 38,-70 44,-52 C50,-38 46,-18 34,-4 C20,2 -20,2 -34,-4Z" fill="${sk.b}" stroke="${L}" stroke-width="${W}"/>
        ${spots}
        <ellipse cx="0" cy="-17" rx="23" ry="13" fill="${sk.belly}"/>
        <ellipse cx="-36" cy="-15" rx="17" ry="13" fill="${sk.d}" stroke="${L}" stroke-width="${W}"/><ellipse cx="36" cy="-15" rx="17" ry="13" fill="${sk.d}" stroke="${L}" stroke-width="${W}"/>
        <path d="M-15,-25 Q-20,-13 -15,-4 M15,-25 Q20,-13 15,-4" stroke="${sk.d}" stroke-width="7" stroke-linecap="round" fill="none"/>
        <ellipse cx="-15" cy="-2" rx="8" ry="4" fill="${sk.b}" stroke="${L}" stroke-width="2"/><ellipse cx="15" cy="-2" rx="8" ry="4" fill="${sk.b}" stroke="${L}" stroke-width="2"/>
        <g class="tie"><path d="M0,-31 L-13,-37.5 L-13,-24.5 Z M0,-31 L13,-37.5 L13,-24.5 Z" fill="${note}" stroke="${L}" stroke-width="2" stroke-linejoin="round"/><circle cx="0" cy="-31" r="3.8" fill="${note}" stroke="${L}" stroke-width="2"/></g>
        <g class="sac"><ellipse cx="0" cy="-33" rx="21" ry="14" fill="${note}" stroke="${L}" stroke-width="2"/><ellipse cx="-7" cy="-38" rx="7" ry="3.6" fill="#fff" opacity=".55"/></g>
        <path class="smile" d="M-24,-50 Q0,-38 24,-50" stroke="${L}" stroke-width="2.8" fill="none" stroke-linecap="round"/>
        <ellipse class="mO" cx="0" cy="-47" rx="9" ry="6.5" fill="#5a1426" stroke="${L}" stroke-width="2"/>
        <circle cx="-5" cy="-57.5" r="1.6" fill="${L}"/><circle cx="5" cy="-57.5" r="1.6" fill="${L}"/>
        <ellipse class="blush" cx="-31" cy="-49" rx="7" ry="4.2" fill="#ff6f9c"/><ellipse class="blush" cx="31" cy="-49" rx="7" ry="4.2" fill="#ff6f9c"/>
        ${eye(-21)}${eye(21)}
      </g></g>`;
    }
    function flowerSvg(deg) {
      let o = '<g transform="scale(1 .74)">';
      for (let a = 0; a < 8; a++) o += `<ellipse cx="0" cy="-8" rx="5.5" ry="10" transform="rotate(${a * 45 + 22})" fill="${PETAL[deg]}" stroke="${NOTE[deg]}" stroke-width="1.6"/>`;
      for (let a = 0; a < 6; a++) o += `<ellipse cx="0" cy="-5" rx="3.6" ry="6.5" transform="rotate(${a * 60})" fill="${NOTE[deg]}"/>`;
      return o + '<circle r="3.6" fill="#ffd84a" stroke="#d9a400" stroke-width="1"/></g>';
    }
    const NOTE_PATH = '<ellipse cx="0" cy="0" rx="6.6" ry="5" transform="rotate(-22)"/><rect x="4.2" y="-27" width="2.8" height="27"/><path d="M6.4,-27 C8,-19 16,-17.5 13.6,-8 C12.8,-13 10.5,-16 6.4,-17 Z"/>';
    function slotSvg(i) {
      const sl = G.slots[i], { deg } = noteOf(i), sk = skins[i % skins.length], r = C.rng(seed + i * 13);
      const na = (-150 + r() * 120) * Math.PI / 180, wa = .21;
      const P = a => `${n1(PAD_RX * Math.cos(a))},${n1(PAD_RY * Math.sin(a))}`;
      const pad = `M0,-2 L${P(na + wa)} A${PAD_RX},${PAD_RY} 0 1 1 ${P(na - wa)} Z`;
      let veins = '';
      for (let m = 1; m <= 5; m++) { const a = na + wa + (Math.PI * 2 - 2 * wa) * m / 6; veins += `M0,-2 L${n1(PAD_RX * .82 * Math.cos(a))},${n1(PAD_RY * .82 * Math.sin(a))} `; }
      const lu = G.lblU[sl.row];
      const lbl = G.labels ? `<text class="lbl" x="0" y="${n1(11.5 + (lu - 15) * .1)}" font-size="${n1(lu)}" font-weight="800" text-anchor="middle" dominant-baseline="central" fill="var(--label)" stroke="var(--pad-rim)" stroke-width="${n1(3.4 * lu / 15)}" stroke-linejoin="round" style="paint-order:stroke;font-family:var(--font)">${esc(t('frogChoir.note.' + NAMES[deg]))}</text>` : '';
      return `<g class="slot" data-i="${i}" transform="translate(${n1(sl.x)} ${n1(sl.y)}) scale(${sl.sc.toFixed(4)})">
        <g class="padG"><ellipse cx="0" cy="4" rx="${PAD_RX}" ry="${PAD_RY}" fill="var(--pad-rim)"/>
          <path d="${pad}" fill="var(--pad)" stroke="var(--pad-rim)" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="${veins}" stroke="var(--pad-vein)" stroke-width="2" fill="none" stroke-linecap="round"/>
          <ellipse cx="-16" cy="-7" rx="26" ry="5.5" fill="#fff" opacity=".1"/>${lbl}</g>
        <ellipse class="ring glow" cx="0" cy="1" rx="74" ry="26" fill="none" stroke="var(--glow)" stroke-width="5" style="display:none"/>
        <g class="frog" transform="translate(0 -5) scale(${sl.f.toFixed(3)})" style="display:none">${frogSvg(sk, NOTE[deg], r)}</g>
        <g class="flower" transform="translate(50 4)" style="display:none"><g class="fl">${flowerSvg(deg)}</g></g>
      </g>`;
    }
    function skySvg() {
      const w = G.w, sh = G.skyH, dark = C.dark(), r = C.rng(POND + 3), u = G.u;
      let o = `<rect x="0" y="0" width="${w}" height="${sh + 1}" fill="url(#skyG)"/>`;
      if (dark) {
        const n = Math.round(clamp(w * sh / 2400, 6, 48));
        for (let i = 0; i < n; i++) o += `<circle class="star" cx="${n1(r() * w)}" cy="${n1(r() * sh * .78)}" r="${n1((.5 + r() * 1.1) * Math.max(.8, u))}" fill="#fff" style="animation-delay:-${(r() * 3.2).toFixed(2)}s"/>`;
      } else {
        [[.44, .3, .3], [.8, .5, .24]].forEach(([fx, fy, fs]) => {
          const cx = w * fx, cy = sh * fy, s = sh * fs;
          o += `<g fill="var(--cloud)" opacity=".92"><ellipse cx="${n1(cx)}" cy="${n1(cy + s * .3)}" rx="${n1(s * 1.6)}" ry="${n1(s * .42)}"/><circle cx="${n1(cx - s * .55)}" cy="${n1(cy + s * .05)}" r="${n1(s * .5)}"/><circle cx="${n1(cx + s * .25)}" cy="${n1(cy - s * .12)}" r="${n1(s * .7)}"/></g>`;
        });
      }
      // The moon (or the sun) dozes until the choir sings.
      const R = G.orbR, lw = Math.max(1.2, R * .09);
      o += `<g id="orb" transform="translate(${n1(G.orbX)} ${n1(G.orbY)})">`;
      if (dark) o += `<circle r="${n1(R * 1.7)}" fill="var(--sun)" opacity=".12"/><circle r="${n1(R)}" fill="var(--sun)"/><circle cx="${n1(R * .4)}" cy="${n1(-R * .45)}" r="${n1(R * .15)}" fill="var(--sun-2)"/><circle cx="${n1(-R * .52)}" cy="${n1(R * .5)}" r="${n1(R * .11)}" fill="var(--sun-2)"/>`;
      else {
        let rays = '';
        for (let a = 0; a < 12; a++) { const an = a * Math.PI / 6; rays += `M${n1(Math.cos(an) * R * 1.22)},${n1(Math.sin(an) * R * 1.22)} L${n1(Math.cos(an) * R * 1.55)},${n1(Math.sin(an) * R * 1.55)} `; }
        o += `<path d="${rays}" stroke="var(--sun-2)" stroke-width="${n1(Math.max(1.5, R * .14))}" stroke-linecap="round"/><circle r="${n1(R)}" fill="var(--sun)"/>`;
      }
      const e = R * .36, ey = -R * .06;
      o += `<g class="sleepy" stroke="var(--face)" stroke-width="${n1(lw)}" fill="none" stroke-linecap="round"><path d="M${n1(-e - R * .15)},${n1(ey)} q${n1(R * .15)},${n1(R * .13)} ${n1(R * .3)},0 M${n1(e - R * .15)},${n1(ey)} q${n1(R * .15)},${n1(R * .13)} ${n1(R * .3)},0"/><path d="M${n1(-R * .13)},${n1(R * .36)} q${n1(R * .13)},${n1(R * .09)} ${n1(R * .26)},0"/></g>`;
      o += `<g class="awake" fill="var(--face)"><ellipse cx="${n1(-e)}" cy="${n1(ey)}" rx="${n1(R * .09)}" ry="${n1(R * .13)}"/><ellipse cx="${n1(e)}" cy="${n1(ey)}" rx="${n1(R * .09)}" ry="${n1(R * .13)}"/><ellipse cx="0" cy="${n1(R * .4)}" rx="${n1(R * .12)}" ry="${n1(R * .15)}"/></g>`;
      o += `<circle cx="${n1(-R * .6)}" cy="${n1(R * .2)}" r="${n1(R * .13)}" fill="#ff8fab" opacity=".45"/><circle cx="${n1(R * .6)}" cy="${n1(R * .2)}" r="${n1(R * .13)}" fill="#ff8fab" opacity=".45"/></g>`;
      // The far shore: two hills and reeds at each end.
      const hill = (amp, ph) => { let d = `M0,${sh + 1} L0,${n1(sh - sh * amp * .6)}`; for (let x = 0; x <= w; x += w / 6) { const y = sh - sh * amp * (.55 + .45 * Math.sin(x / w * 7 + ph)); d += ` L${n1(x)},${n1(y)}`; } return d + ` L${w},${sh + 1} Z`; };
      o += `<path d="${hill(.24, 1.2)}" fill="var(--hill-2)" stroke-linejoin="round"/><path d="${hill(.13, 4)}" fill="var(--hill)" stroke-linejoin="round"/>`;
      const reeds = (x0, x1) => {
        let d = '', tails = '';
        for (let i = 0; i < 6; i++) {
          const x = x0 + (x1 - x0) * (i + r() * .6) / 6, hgt = sh * (.3 + r() * .32), lean = (r() - .5) * hgt * .3, wd = Math.max(1.6, hgt * .07);
          d += `M${n1(x)},${sh + 2} Q${n1(x + lean * .4)},${n1(sh - hgt * .5)} ${n1(x + lean)},${n1(sh - hgt)} Q${n1(x + wd + lean * .4)},${n1(sh - hgt * .5)} ${n1(x + wd)},${sh + 2} Z `;
          if (i % 2 === 0) tails += `<rect x="${n1(x + lean * .82 - wd * .7)}" y="${n1(sh - hgt * .86)}" width="${n1(wd * 1.9)}" height="${n1(hgt * .26)}" rx="${n1(wd)}" fill="var(--cattail)"/>`;
        }
        return `<path d="${d}" fill="var(--reed)"/>` + tails;
      };
      o += reeds(0, Math.min(w * .06, Math.max(0, G.orbX - G.orbR * 1.7))) + reeds(w * .89, w);
      return o;
    }
    function waterSvg() {
      const w = G.w, hh = G.h, sh = G.skyH, r = C.rng(POND + 9), u = G.u;
      let o = `<rect x="0" y="${sh}" width="${w}" height="${hh - sh}" fill="url(#waterG)"/>`;
      o += `<rect x="0" y="${sh}" width="${w}" height="${n1(Math.max(1.2, u * 1.4))}" fill="var(--shore)" opacity=".55"/>`;
      let d = '';
      for (let j = 0; j < 9; j++) {
        const k = Math.pow((j + 1) / 10, 1.3), y = sh + (hh - sh) * k;
        for (let m = 0; m < 3; m++) { const x = r() * w, len = w * (.03 + .05 * k) * (.6 + r()); d += `M${n1(x)},${n1(y)} h${n1(len)} `; }
      }
      o += `<path d="${d}" stroke="var(--wave)" stroke-width="${n1(Math.max(1, u * 1.6))}" stroke-linecap="round"/>`;
      let g = '';
      for (let j = 0; j < 6; j++) { const y = sh + 4 * u + j * (5 + j * 2) * u, len = G.orbR * (1.5 - j * .2); g += `M${n1(G.orbX - len / 2)},${n1(y)} h${n1(len)} `; }
      return o + `<path d="${g}" stroke="var(--glint)" stroke-width="${n1(Math.max(1, u * 1.8))}" stroke-linecap="round" opacity=".42"/>`;
    }
    function build() {
      svg.setAttribute('viewBox', `0 0 ${G.w} ${G.h}`);
      const order = G.slots.map(s => s.i).sort((a, b) => G.slots[b].row - G.slots[a].row || a - b);
      svg.innerHTML = `<defs>
          <linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--sky-1)"/><stop offset="1" style="stop-color:var(--sky-2)"/></linearGradient>
          <linearGradient id="waterG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--water-1)"/><stop offset="1" style="stop-color:var(--water-2)"/></linearGradient>
        </defs>${skySvg()}${waterSvg()}<g id="deco"></g><g id="slots">${order.map(slotSvg).join('')}</g><g id="fx"></g>`;
      F = G.slots.map((sl, i) => {
        const slot = svg.querySelector(`.slot[data-i="${i}"]`), frog = slot.querySelector('.frog');
        return { slot, frog, hop: frog.querySelector('.hop'), squash: frog.querySelector('.squash'), padG: slot.querySelector('.padG'), ring: slot.querySelector('.ring'),
          flower: slot.querySelector('.flower'), fl: slot.querySelector('.fl'), pups: [...frog.querySelectorAll('.pup')], tok: 0 };
      });
      svg.querySelectorAll('.lid').forEach((el, j) => { el.style.animationDelay = (-((j >> 1) * 1.37 % 5.3)).toFixed(2) + 's'; });
    }

    // ---- Motion helpers ----
    function anim(el, kf, o) {
      const a = el.animate(kf, o);
      live.add(a);
      const done = () => live.delete(a);
      a.onfinish = done; a.oncancel = done;
      return a;
    }
    const stopAll = () => { [...live].forEach(a => a.cancel()); live.clear(); if (fx()) fx().innerHTML = ''; };
    const fx = () => svg.querySelector('#fx');
    function ripple(i) {
      const sl = G.slots[i];
      if (S.rm) return;
      const ring = C.s('ellipse', { cx: n1(sl.x), cy: n1(sl.y + 2 * sl.sc), rx: n1(PAD_RX * sl.sc), ry: n1(PAD_RY * sl.sc), fill: 'none', stroke: 'var(--wave)', 'stroke-width': n1(Math.max(1.2, 3 * sl.sc)), class: 'rip' });
      fx().appendChild(ring);
      anim(ring, [{ transform: 'scale(1)', opacity: .9 }, { transform: 'scale(1.75)', opacity: 0 }], { duration: 900, easing: 'ease-out' }).onfinish = () => { ring.remove(); };
      for (let k = 0; k < 4; k++) {
        const dx = (k - 1.5) * 26 * sl.sc, dr = C.s('circle', { cx: n1(sl.x + dx), cy: n1(sl.y), r: n1(Math.max(1.2, 3.4 * sl.sc)), fill: 'var(--wave)', class: 'drop' });
        fx().appendChild(dr);
        anim(dr, [{ transform: 'translate(0px, 0px)', opacity: 1 }, { transform: `translate(${n1(dx * .7)}px, ${n1(-30 * sl.sc)}px)`, opacity: 1, offset: .45 }, { transform: `translate(${n1(dx * 1.1)}px, ${n1(4 * sl.sc)}px)`, opacity: 0 }],
          { duration: 520, easing: 'ease-out' }).onfinish = () => dr.remove();
      }
    }
    // A note floats up from a frog that sings.
    function noteFx(i, delay = 0) {
      const sl = G.slots[i], { deg } = noteOf(i), sz = clamp(sl.sc * sl.f * 28, 10, 58) / 28;
      const side = i % 2 ? 1 : -1;
      const x = clamp(sl.x + side * 30 * sl.sc * sl.f, 10, G.w - 18), y = clamp(sl.y + (-5 - 86 * sl.f) * sl.sc, 26 * sz, G.h);
      const g = C.s('g', { transform: `translate(${n1(x)} ${n1(y)}) scale(${sz.toFixed(3)})` });
      const n = C.s('g', { class: 'nfx', fill: NOTE[deg], stroke: 'var(--line)', 'stroke-width': '1.4' }, NOTE_PATH);
      g.appendChild(n); fx().appendChild(g);
      if (S.rm) { setTimeout(() => g.remove(), 800); return; }
      n.style.opacity = '0';
      anim(n, [{ transform: 'translate(0px, 6px) scale(.5)', opacity: 0 }, { transform: `translate(${side * 4}px, -8px) scale(1.1)`, opacity: 1, offset: .22 }, { transform: `translate(${side * 14}px, -46px) scale(.9)`, opacity: 0 }],
        { duration: 1150, delay, easing: 'ease-out' }).onfinish = () => g.remove();
    }
    // Every frog looks at one frog or pad, or at the class.
    function look(ti) {
      F.forEach((f, i) => {
        let dx = 0, dy = 1.4;
        if (ti != null && ti !== i && G.slots[ti]) {
          const a = G.slots[i], b = G.slots[ti], vx = b.x - a.x, vy = (b.y - b.sc * 50) - (a.y - a.sc * 50), l = Math.hypot(vx, vy) || 1;
          dx = vx / l * 3.8; dy = vy / l * 3.8;
        }
        f.pups.forEach(p => { p.style.transform = `translate(${n1(dx)}px, ${n1(dy)}px)`; });
      });
    }
    const oneLeft = () => S.count === S.goal - 1 && S.count > 0;
    const restLook = () => look(oneLeft() ? S.goal - 1 : null);
    function glance(i) {
      clearTimeout(lookT);
      look(i);
      lookT = setTimeout(restLook, 1300);
    }
    function setRing() { F.forEach((f, i) => { f.ring.style.display = oneLeft() && i === S.goal - 1 ? '' : 'none'; }); }
    function sing(i, ms) {
      const f = F[i]; if (!f) return;
      const tok = ++f.tok;
      f.frog.classList.add('sing');
      setTimeout(() => { if (f.tok === tok && !(S.count === S.goal && !finaleOn)) f.frog.classList.remove('sing'); }, ms);
    }
    function hopIn(i, flip) {
      const f = F[i], sl = G.slots[i], k = sl.sc * sl.f;
      f.tok++;
      [f.hop, f.squash, f.padG].forEach(el => el.getAnimations().forEach(a => a.cancel()));
      f.frog.style.display = '';
      f.slot.classList.add('on');
      if (S.rm) return 0;
      const side = sl.x < G.w / 2 ? -1 : 1, dy0 = (G.h + 20 - sl.y) / k + 100, dx0 = side * 46, rot = flip ? -360 * side : 0;
      const tf = (x, y, rr, sx, sy) => `translate(${n1(x)}px, ${n1(y)}px) translate(0px, -45px) rotate(${rr}deg) translate(0px, 45px) scale(${sx}, ${sy})`;
      const dur = flip ? 780 : 600;
      anim(f.hop, [
        { transform: tf(dx0, dy0, 0, .9, 1.12), easing: 'cubic-bezier(.15,.65,.35,1)' },
        { transform: tf(dx0 * .25, flip ? -110 : -62, rot * .75, .96, 1.05), offset: .66, easing: 'cubic-bezier(.55,0,.85,.45)' },
        { transform: tf(0, 0, rot, 1, 1) }
      ], { duration: dur });
      anim(f.squash, [{ transform: 'scale(1, 1)' }, { transform: 'scale(1.2, .8)' }, { transform: 'scale(.94, 1.07)' }, { transform: 'scale(1, 1)' }], { duration: 320, delay: dur - 20, easing: 'ease-out' });
      anim(f.padG, [{ transform: 'translateY(0px)' }, { transform: 'translateY(5px)' }, { transform: 'translateY(0px)' }], { duration: 420, delay: dur - 30, easing: 'ease-out' });
      const tok = f.tok;
      setTimeout(() => { if (f.tok === tok) ripple(i); }, dur - 30);
      return dur;
    }
    function hopOut(i) {
      const f = F[i], sl = G.slots[i], k = sl.sc * sl.f;
      const tok = ++f.tok;
      [f.hop, f.squash, f.padG].forEach(el => el.getAnimations().forEach(a => a.cancel()));
      f.frog.classList.remove('sing', 'shy');
      f.slot.classList.remove('on');
      const hide = () => { if (f.tok === tok && i >= S.count) f.frog.style.display = 'none'; };
      if (S.rm || f.frog.style.display === 'none') { hide(); return; }
      const side = sl.x < G.w / 2 ? -1 : 1, dy1 = (G.h + 20 - sl.y) / k + 100;
      anim(f.hop, [{ transform: 'translate(0px, 0px)' }, { transform: `translate(${side * 14}px, -46px)`, offset: .3 }, { transform: `translate(${side * 40}px, ${n1(dy1)}px)` }],
        { duration: 520, easing: 'cubic-bezier(.4,0,.9,.6)', fill: 'forwards' }).onfinish = hide;
      setTimeout(() => { if (f.tok === tok) ripple(i); }, 120);
    }

    // ---- The goal: decorations, the late frog's bubble, and the whole picture ----
    function decoSvg() {
      const w = G.w, sh = G.skyH, r = C.rng(seed + 2), dark = C.dark();
      const m = Math.round(clamp(w / 150, 3, 9)), sz = clamp(Math.min(sh * .38, G.k * 26), 9, 46) / 28;
      let o = '';
      for (let j = 0; j < m; j++) {
        const x = w * (j + .5) / m + (r() - .5) * w / m * .4, y = sh * (.32 + r() * .32);
        if (x < G.orbX + G.orbR * 1.8 && y < G.orbY + G.orbR * 1.4) continue;
        o += `<g transform="translate(${n1(x)} ${n1(y + 14 * sz)}) scale(${sz.toFixed(3)})"><g class="bob" style="animation-delay:-${(r() * 2.6).toFixed(2)}s" fill="${NOTE[j % 7]}" stroke="var(--line)" stroke-width="1.4">${NOTE_PATH}</g></g>`;
      }
      if (dark) {
        const n = Math.round(clamp(w / 90, 5, 16)), fr = Math.max(1.4, G.u * 2.2);
        for (let j = 0; j < n; j++) {
          const x = r() * w, y = sh * .2 + r() * (G.h - G.rowH - sh * .2);
          o += `<g class="fly" style="animation-delay:-${(r() * 3.6).toFixed(2)}s"><circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(fr * 3)}" fill="#fff6a0" opacity=".25"/><circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(fr)}" fill="#fff9c4"/></g>`;
        }
      }
      return o;
    }
    function setPose(on) {
      const deco = svg.querySelector('#deco');
      deco.innerHTML = on ? decoSvg() : '';
      svg.querySelector('#orb').classList.toggle('on', on);
      F.forEach((f, i) => {
        f.frog.classList.toggle('sing', on && i < S.count);
        f.frog.classList.toggle('shy', on && i === lateIdx());
        f.flower.style.display = on ? '' : 'none';
      });
      bravo = on;
    }
    function bubble(i, show) {
      fx().querySelectorAll('.bubG').forEach(b => b.remove());
      if (!show) return;
      const sl = G.slots[i], k = sl.sc * sl.f, fs = clamp(k * 21, 0, 40);
      if (fs < 11) return;
      const g = C.s('g', { class: 'bubG' });
      const tx = C.s('text', { x: 0, y: 0, 'font-size': n1(fs), 'font-weight': 800, 'text-anchor': 'middle', 'dominant-baseline': 'central', fill: 'var(--bubble-fg)', style: 'font-family:var(--font)' });
      tx.textContent = t('frogChoir.oops');
      const inner = C.s('g', { class: 'bub' });
      inner.appendChild(tx); g.appendChild(inner); fx().appendChild(g);
      const tw = tx.getComputedTextLength(), bw = tw + fs * 1.1, bh = fs * 1.6;
      const right = sl.x + 40 * k + bw < G.w - 6;
      const cx = clamp(right ? sl.x + 34 * k + bw / 2 : sl.x - 34 * k - bw / 2, bw / 2 + 4, G.w - bw / 2 - 4);
      const cy = clamp(sl.y + (-5 - 92 * sl.f) * sl.sc - bh * .2, bh / 2 + 4, G.h);
      const tail = right ? `M${n1(-bw / 2 + bh * .3)},${n1(bh / 2 - 1)} l${n1(-bh * .45)},${n1(bh * .45)} l${n1(bh * .5)},${n1(-bh * .3)}Z` : `M${n1(bw / 2 - bh * .3)},${n1(bh / 2 - 1)} l${n1(bh * .45)},${n1(bh * .45)} l${n1(-bh * .5)},${n1(-bh * .3)}Z`;
      inner.insertBefore(C.s('path', { d: tail, fill: 'var(--bubble)', stroke: 'var(--line)', 'stroke-width': n1(Math.max(1.2, fs * .08)) }), tx);
      inner.insertBefore(C.s('rect', { x: n1(-bw / 2), y: n1(-bh / 2), width: n1(bw), height: n1(bh), rx: n1(bh / 2), fill: 'var(--bubble)', stroke: 'var(--line)', 'stroke-width': n1(Math.max(1.2, fs * .08)) }), tx);
      g.setAttribute('transform', `translate(${n1(cx)} ${n1(cy)})`);
      if (!S.rm) anim(inner, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: .6 }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' });
    }

    // ---- The row: the count, or the reward at the goal ----
    function syncRow() {
      const atGoal = S.count === S.goal && bravo;
      const near = G.btn + G.gap + 6, side = atGoal ? Math.max(G.btn, C.againWidth()) + G.gap + 6 : near;
      // Centered. In a small window the reward takes all the room beside New song.
      const room = atGoal && G.w - side * 2 < 150 ? G.w - side - near : G.w - side * 2, left = room > G.w - side * 2 ? near : side;
      Object.assign(countEl.style, { left: left + 'px', width: Math.max(0, room) + 'px', top: (G.h - G.rowH) + 'px', height: G.rowH + 'px' });
      const max = Math.min(G.rowH * .76, 96);
      countEl.classList.remove('wrap');
      C.banner(false);
      if (!atGoal) {
        countEl.textContent = t('of', { n: S.count, goal: S.goal });
        countEl.hidden = room < 34;
        if (!countEl.hidden) C.fit(countEl, max, 9);
        return;
      }
      // The reward, on one line, or on two when that makes it clearly bigger. Too long for the row: the shell's banner has it.
      countEl.hidden = room < 64;
      let f = 0;
      if (!countEl.hidden) {
        countEl.textContent = C.reward();
        f = C.fit(countEl, max, 9);
        countEl.classList.add('wrap');
        if (C.fit(countEl, max, 9) <= f * 1.15) { countEl.classList.remove('wrap'); C.fit(countEl, max, 9); } else f = parseFloat(countEl.style.fontSize);
      }
      if (f < 11) { countEl.hidden = true; C.banner(true); }
    }
    function drawStatic() {
      turn++;
      stopAll();
      clearTimeout(lookT);
      finaleOn = false;
      const n = S.count, atGoal = n === S.goal;
      F.forEach((f, i) => {
        f.tok++;
        f.frog.style.display = i < n ? '' : 'none';
        f.slot.classList.toggle('on', i < n);
        f.frog.classList.remove('sing', 'shy');
      });
      setPose(atGoal);
      setRing();
      restLook();
      syncRow();
      if (atGoal) C.showAgain(0);   // (a redraw can cut the ending short)
    }
    function layout(w, hh) {
      G = plan(w, hh);
      win.style.setProperty('--btn-bottom', Math.max(0, (G.rowH - G.btn) / 2) + 'px');
      rebuild = false;
      build();
      drawStatic();
    }

    // ---- The finale ----
    async function finale() {
      const g0 = C.gen(), N = S.goal, L = lateIdx();
      if (S.rm) drawStatic();
      const my = turn, ok = () => g0 === C.gen() && my === turn;
      finaleOn = true;
      if (!S.rm) bravo = false;
      C.busy(S.rm ? 100 : 7600);
      setRing();
      if (S.rm) {
        // Reduce motion: the whole choir sings in one still picture. Then the others hush and stare while the late frog
        // sings alone and blushes. Each change is a cut, never a move.
        const lf = F[L];
        lf.frog.classList.remove('shy');
        chord(1.3);
        C.showAgain(0);
        await sleep(1700); if (!ok()) return;
        F.forEach((f, i) => f.frog.classList.toggle('sing', i === L));
        look(L);
        voice(freq(L), 0, .34, .085, 1);
        lf.frog.classList.add('shy');
        bubble(L, true);
        await sleep(1400); if (!ok()) return;
        bubble(L, false);
        look(null);
        F.forEach(f => f.frog.classList.add('sing'));
        chord(.9, .045); sparkle(.1);
        finaleOn = false;
        return;
      }
      syncRow();
      // The littlest frog flips onto the last pad and sings the top Do.
      const d = hopIn(N - 1, true);
      if (S.sound) splash(d / 1000);
      await sleep(d); if (!ok()) return;
      sing(N - 1, 600); noteFx(N - 1); voice(freq(N - 1), 0, .55, .08);
      await sleep(800); if (!ok()) return;
      // The whole choir runs up the scale, then holds one big chord.
      look(null);
      const dt = Math.min(110, 900 / N);
      for (let i = 0; i < N; i++) { setTimeout(() => { if (ok()) sing(i, 260); }, i * dt); voice(freq(i), i * dt / 1000, .26, .05); }
      await sleep(N * dt + 160); if (!ok()) return;
      F.forEach(f => { f.tok++; f.frog.classList.add('sing'); });
      chord(1.45, .05);
      F.forEach((f, i) => { if (N <= 12 || i % 2 === 0) noteFx(i, (i % 6) * 60); anim(f.squash, [{ transform: 'scale(1, 1)' }, { transform: 'scale(1.06, .95)' }, { transform: 'scale(1, 1)' }], { duration: 700, easing: 'ease-in-out' }); });
      await sleep(1500); if (!ok()) return;
      F.forEach(f => f.frog.classList.remove('sing'));
      await sleep(550); if (!ok()) return;
      // Silence. Then one frog sings late.
      const lf = F[L];
      lf.frog.classList.add('sing'); voice(freq(L), 0, .34, .085, 1); noteFx(L);
      anim(lf.squash, [{ transform: 'scale(1, 1)' }, { transform: 'scale(.92, 1.1)' }, { transform: 'scale(1, 1)' }], { duration: 360, easing: 'ease-out' });
      await sleep(420); if (!ok()) return;
      lf.frog.classList.remove('sing');
      look(L);
      await sleep(320); if (!ok()) return;
      lf.frog.classList.add('shy');
      bubble(L, true);
      await sleep(1350); if (!ok()) return;
      bubble(L, false);
      look(null);
      // All together, on time. The pads bloom and the moon wakes up to sing along.
      F.forEach(f => f.frog.classList.add('sing'));
      chord(1.1, .05); sparkle(.15);
      setPose(true);
      F.forEach((f, i) => anim(f.fl, [{ transform: 'scale(0)' }, { transform: 'scale(1.25)', offset: .6 }, { transform: 'scale(1)' }], { duration: 520, delay: i * Math.min(70, 700 / N), easing: 'ease-out', fill: 'backwards' }));
      anim(svg.querySelector('#deco'), [{ opacity: 0 }, { opacity: 1 }], { duration: 600 });
      anim(svg.querySelector('#orb'), [{ transform: `translate(${n1(G.orbX)}px, ${n1(G.orbY)}px) scale(1)` }, { transform: `translate(${n1(G.orbX)}px, ${n1(G.orbY)}px) scale(1.18)` }, { transform: `translate(${n1(G.orbX)}px, ${n1(G.orbY)}px) scale(1)` }], { duration: 600, easing: 'ease-out' });
      syncRow();
      if (!countEl.hidden) { countEl.classList.remove('pop'); void countEl.offsetWidth; countEl.classList.add('pop'); }
      finaleOn = false;
      C.showAgain(500);
    }

    return {
      round: newRound,
      layout,
      render(o) {
        countEl.classList.remove('pop');
        if (rebuild && o.reason !== 'again') { rebuild = false; build(); drawStatic(); }
        if (o.reason === 'again') {
          if (S.rm) { build(); drawStatic(); return; }
          // Every frog hops back into the water. Then the pond is ready for a new song.
          stopAll(); bubble(0, false);
          svg.querySelector('#deco').innerHTML = ''; svg.querySelector('#orb').classList.remove('on');
          bravo = false; syncRow();
          const gone = F.map((f, i) => f.frog.style.display === 'none' ? -1 : i).filter(i => i >= 0);
          gone.forEach((i, j) => setTimeout(() => { if (rebuild) { hopOut(i); F[i].flower.style.display = 'none'; } }, j * Math.min(60, 500 / gone.length)));
          if (S.sound) [0, .15, .3].forEach(at => splash(at));
          rebuild = true;
          C.busy(1200);
          setTimeout(() => { if (rebuild) { rebuild = false; build(); drawStatic(); } }, 1150);
          return;
        }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { finale(); return; }
        if (o.dir < 0) {
          const i = o.from - 1;
          if (o.from === S.goal) { stopAll(); finaleOn = false; bubble(0, false); setPose(false); F.forEach(f => f.frog.classList.remove('sing', 'shy')); }
          hopOut(i);
          setRing(); restLook(); syncRow();
          plop();
          C.busy(S.rm ? 50 : 520);
          return;
        }
        // One step: the next frog hops onto its pad and sings its note, once.
        const i = o.to - 1, f = F[i];
        const d = hopIn(i, false);
        setRing(); syncRow();
        const tok = f.tok;
        setTimeout(() => { if (f.tok !== tok) return; sing(i, 560); noteFx(i); glance(i); }, d);
        if (notesOn) voice(freq(i), d / 1000, .5, .075);
        if (S.sound && !S.rm) splash(d / 1000 - .02);
        C.busy(S.rm ? 50 : d + 200);
      },
      bump(dir) {
        if (dir <= 0 || finaleOn || S.count !== S.goal) return;
        // A tap at the goal: the choir sings its chord once more.
        chord(.9, .045);
        if (S.rm) return;
        F.forEach((f, i) => anim(f.hop, [{ transform: 'translate(0px, 0px)' }, { transform: 'translate(0px, -16px)', offset: .4 }, { transform: 'translate(0px, 0px)' }], { duration: 420, delay: i * 18, easing: 'ease-out' }));
      },
      theme() { build(); drawStatic(); },
      motion() { drawStatic(); },
      state() {
        return {
          frogs: F.filter(f => f.frog.style.display !== 'none').length, posed: bravo, finale: finaleOn, late: lateIdx(), round, key: topDo(),
          rows: G.counts, k: +G.k.toFixed(3), labels: G.labels, labelPx: +G.labelPx.toFixed(1), voices, notesOn, namesOn,
          flowers: F.filter(f => f.flower.style.display !== 'none').length, singing: F.filter(f => f.frog.classList.contains('sing')).length,
          notes: G.slots.map(s => t('frogChoir.note.' + NAMES[noteOf(s.i).deg]))
        };
      }
    };
  }
});
