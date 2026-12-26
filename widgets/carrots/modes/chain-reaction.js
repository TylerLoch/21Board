/*
 * Chain reaction.
 * A marble with a face waits at the start of a long machine on blueprint paper, a "?" over its head.
 * Each tap runs one link: a slide with a jump, a funnel, a water wheel, a lever with a falling weight,
 * a spring, a pulley, a pendulum, a fan cart, or an Archimedes screw. The class guesses what the next link
 * will do before the tap. Each link shows its name once it has run, so the machine teaches its parts.
 * The camera rides along with the marble, and a row of dots shows how much machine is left.
 * At the end stands a mystery under a cloth: what does the machine make? The last tap pulls the cloth.
 * The machine flips a pancake onto a stack, grows a sunflower, or puts a party hat on a sleeping puppy.
 * No pops or bangs: every sound is soft. New machine builds a different one and tours it back to the start.
 * Any goal works: a machine is built from parts that each fit one step, so no machine size is drawn by hand.
 */
Carrots.mode({
  key: 'chain-reaction',
  again: 'chainReaction.again',
  css: `
    /* ---- Chain reaction ---- */
    :root {
      --paper: #f3f8fe; --grid: #dce8f6; --grid-2: #bdd3ec; --ink: #1f2a44; --track: #6b7a93; --track-hi: #aab7ca; --steel: #b8c4d6;
      --red: #ef4444; --orange: #fb923c; --yellow: #facc15; --green: #22c55e; --blue: #3b82f6; --purple: #a78bfa; --pink: #f472b6;
      --ball: #ec4899; --glass: rgba(125, 211, 252, .3); --glass-back: rgba(30, 64, 120, .13); --plate: #fffbeb; --bubble: #ffffff;
      --cloth: #7c3aed; --cloth-2: #5b21b6; --count: #24406f; --word: #1f2a44; --map-dim: #a3b8d4; --map-line: #c9d8ea;
      --cake: #f4bd6c; --cake-2: #d68b3c; --pup: #eab57f; --pup-2: #b97a42; --weight: #4b5563; --rope: #1f2a44;
    }
    :root[data-dark="1"] {
      --paper: #0f1b31; --grid: #16294a; --grid-2: #213e69; --ink: #050a16; --track: #5d7092; --track-hi: #8698b9; --steel: #8494ad;
      --ball: #f472b6; --glass: rgba(125, 211, 252, .24); --glass-back: rgba(0, 0, 0, .28); --plate: #fff6d5; --bubble: #fdfdfd;
      --cloth: #8b5cf6; --cloth-2: #6d28d9; --count: #cfe0ff; --word: #ffffff; --map-dim: #4a6187; --map-line: #2a4370;
      --weight: #6b7280; --rope: #a9bcd8;
    }
    #win { background: var(--paper); }
    #sc { position: absolute; left: 0; top: 0; width: 100%; height: 100%; overflow: hidden; }
    #map { position: absolute; overflow: visible; pointer-events: none; }
    #row { position: absolute; left: 0; right: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; z-index: 5; }
    #count {
      box-sizing: border-box; height: 100%; display: flex; align-items: center; justify-content: center; white-space: nowrap; overflow: hidden;
      font-weight: 800; color: var(--count); font-variant-numeric: tabular-nums; letter-spacing: -.01em;
    }
    #word {
      position: absolute; z-index: 6; box-sizing: border-box; display: flex; align-items: center; justify-content: center; white-space: nowrap;
      overflow: hidden; font-weight: 850; color: var(--word); letter-spacing: -.01em; pointer-events: none;
      text-shadow: 0 0 .12em var(--paper), 0 0 .12em var(--paper), 0 0 .2em var(--paper);
    }
    #count[hidden], #word[hidden] { display: none; }
    #word.pop { animation: pop .6s cubic-bezier(.2, .9, .3, 1.3) both; }
    @keyframes pop { from { transform: scale(.4); opacity: 0; } to { transform: none; opacity: 1; } }
    .plate { transition: opacity .25s; }
    .plate.off { opacity: 0; }
    body.rm .plate { transition: none; }
    .bob { animation: bob 2.6s ease-in-out infinite; }
    @keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
    .tw { transform-box: fill-box; transform-origin: center; animation: tw 2.2s ease-in-out infinite; }
    @keyframes tw { 0%, 100% { transform: scale(.55); opacity: .55; } 50% { transform: scale(1); opacity: 1; } }
    .steam path { animation: steam 2.4s ease-in-out infinite; }
    .steam path:nth-child(2) { animation-delay: .8s; } .steam path:nth-child(3) { animation-delay: 1.6s; }
    @keyframes steam { 0% { transform: translateY(6px); opacity: 0; } 40% { opacity: .8; } 100% { transform: translateY(-14px); opacity: 0; } }
    .sway { transform-box: fill-box; transform-origin: 50% 100%; animation: sway 3.2s ease-in-out infinite alternate; }
    @keyframes sway { from { transform: rotate(-3deg); } to { transform: rotate(3deg); } }
    .wag { transform-box: fill-box; transform-origin: 0% 100%; animation: wag .5s ease-in-out infinite alternate; }
    @keyframes wag { from { transform: rotate(-14deg); } to { transform: rotate(16deg); } }
    .zz path { animation: zz 3s ease-in-out infinite; }
    .zz path:nth-child(2) { animation-delay: 1s; } .zz path:nth-child(3) { animation-delay: 2s; }
    @keyframes zz { 0% { transform: translate(0, 4px); opacity: 0; } 30% { opacity: 1; } 100% { transform: translate(6px, -10px); opacity: 0; } }
    .blink { transform-box: fill-box; transform-origin: center; animation: blink 4.6s infinite; }
    @keyframes blink { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(.1); } }
    body.rm .bob, body.rm .tw, body.rm .steam path, body.rm .sway, body.rm .wag, body.rm .zz path, body.rm .blink { animation: none; }
    body.rm .steam path { opacity: .7; } body.rm .zz path { opacity: .9; }
  `,
  html: `
    <svg id="sc" aria-hidden="true"><g id="world"></g></svg>
    <svg id="map" aria-hidden="true"></svg>
    <div id="row"><div id="count"></div></div>
    <div id="word" hidden></div>
  `,
  start(C) {
    'use strict';
    const { S, t, h, clamp } = C;

    // ---- World units. Each link is one module MW wide. The marble rolls in on the floor (LO) or a high shelf (HI). ----
    const MW = 240, FY = 184, HY = 84, R = 13, LO = FY - R, HI = HY - R, EX = 18, VY0 = 4, VY1 = 208, VIS = 1.3;
    const K = 'stroke="var(--ink)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"';
    const lerp = (a, b, u) => a + (b - a) * u;
    const sg = (x, a, b) => clamp((x - a) / (b - a), 0, 1);
    const eIn = u => u * u, eOut = u => 1 - (1 - u) * (1 - u), eIO = u => u < .5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u);
    const n1 = v => Math.round(v * 10) / 10;
    const P2 = (x, y) => ({ x, y });
    const roll = (x0, x1, y0, y1 = y0, e = v => v) => u => P2(lerp(x0, x1, e(u)), lerp(y0, y1, e(u)));
    const arc = (x0, y0, x1, y1, hg, e = v => v) => u => { const v = e(u); return P2(lerp(x0, x1, v), lerp(y0, y1, v) - 4 * hg * v * (1 - v)); };
    const hold = (x, y) => () => P2(x, y);
    // A timeline: [[end, fn(u)], ...] runs each piece in turn.
    function tl(x, segs) { let a = 0; for (let i = 0; i < segs.length; i++) { const [b, fn] = segs[i]; if (x <= b || i === segs.length - 1) return fn(sg(x, a, b)); a = b; } }
    const tf = (el, v) => { if (el) el.setAttribute('transform', v); };
    const show = (el, on) => { if (el) el.style.display = on ? '' : 'none'; };
    const shelf = (x1, x2) => `<rect x="${x1}" y="${HY}" width="${x2 - x1}" height="9" rx="3" fill="var(--track)" ${K}/>`;
    const post = (x, y1 = HY + 9, y2 = FY) => `<rect x="${x - 4}" y="${y1}" width="8" height="${y2 - y1}" rx="2" fill="var(--steel)" ${K}/>`;
    const beam = (x1, y1, x2, y2, c = 'var(--steel)', w = 6) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--ink)" stroke-width="${w + 5}" stroke-linecap="round"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
    const dome = (x, w = 16) => `<path data-p="btn" d="M${x - w / 2},${FY} Q${x},${FY - 12} ${x + w / 2},${FY} Z" fill="var(--red)" ${K}/>`;
    const press = (P, on) => tf(P.btn, on ? `translate(0 ${FY}) scale(1 .45) translate(0 ${-FY})` : '');
    // Cubic curve and a point R off it, for the marble on a slide.
    const bz = (p, u) => { const v = 1 - u; return P2(v * v * v * p[0] + 3 * v * v * u * p[2] + 3 * v * u * u * p[4] + u * u * u * p[6], v * v * v * p[1] + 3 * v * v * u * p[3] + 3 * v * u * u * p[5] + u * u * u * p[7]); };
    const bzOff = (p, u, d) => { const a = bz(p, Math.max(0, u - .01)), b = bz(p, Math.min(1, u + .01)), c = bz(p, u), dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1; return P2(c.x + dy / l * d, c.y - dx / l * d); };
    // Area under a trapezoid speed curve, for things that spin up and down.
    const trap = (x, a, b, c, d) => { const r1 = clamp(x, a, b) - a, f = clamp(x, b, c) - b, r2 = clamp(x, c, d) - c; return (b > a ? r1 * r1 / (2 * (b - a)) : 0) + f + (d > c ? r2 - r2 * r2 / (2 * (d - c)) : 0); };

    // ---- Sounds: soft, never a bang ----
    const Z = C.snd;
    const sRoll = (d = .35) => Z.noise({ type: 'lowpass', freq: 380, q: .5, dur: d, vol: .035, attack: .05 });
    const sClack = (f = 900) => { Z.tone({ f, type: 'triangle', dur: .07, vol: .06 }); Z.noise({ freq: 2400, q: 2, dur: .03, vol: .03 }); };
    const sThunk = () => { Z.tone({ f: 150, f2: 80, dur: .22, vol: .09 }); Z.noise({ type: 'lowpass', freq: 320, dur: .1, vol: .04 }); };
    const sBoing = () => Z.tone({ f: 170, f2: 620, glide: .22, dur: .42, type: 'triangle', vol: .07 });
    const sWhoosh = (d = .35) => Z.noise({ freq: 700, freq2: 2400, q: .8, dur: d, vol: .035, attack: .08 });
    const sSqueak = () => Z.tone({ f: 1250, f2: 1650, type: 'triangle', dur: .12, vol: .03 });
    const sTick = (k = 1) => Z.tone({ f: 1700 * k, dur: .03, vol: .045 });
    const sWhirr = d => Z.tone({ f: 70, f2: 150, glide: d * .5, type: 'sawtooth', lp: 480, dur: d, vol: .035 });
    const sDrip = k => Z.tone({ f: 1500 + k * 180, f2: 900 + k * 120, dur: .09, vol: .035 });
    const sChime = () => [784, 988, 1175, 1568].forEach((f, i) => Z.bell(f, { at: i * .12, vol: .05, dur: 1.5 }));
    const sRewind = () => Z.tone({ f: 900, f2: 380, dur: .2, type: 'triangle', vol: .04 });

    // ---- The parts. art() draws one link; pose(P, x) puts its moving parts at x (0 = ready, 1 = done) and returns the marble. ----
    const RAMP_C = [30, 84, 72, 92, 92, 184, 150, 184];
    const GAD = {
      ramp: { inH: 'H', outH: 'L', dur: 1700,
        art() {
          const d = `M${RAMP_C[0]},${RAMP_C[1]} C${RAMP_C[2]},${RAMP_C[3]} ${RAMP_C[4]},${RAMP_C[5]} ${RAMP_C[6]},${RAMP_C[7]}`;
          return { back: post(22) + beam(84, 140, 84, FY) + shelf(0, 34) +
            `<path d="${d}" fill="none" stroke="var(--ink)" stroke-width="13" stroke-linecap="round" transform="translate(0 4.5)"/>` +
            `<path d="${d}" fill="none" stroke="var(--yellow)" stroke-width="7.5" stroke-linecap="round" transform="translate(0 4.5)"/>` +
            `<path d="M157,${FY} L197,${FY} L197,164 Z" fill="var(--red)" ${K}/><path d="M172,${FY} L180,176" stroke="#fff" stroke-width="3" opacity=".7"/>` };
        },
        pose(P, x) {
          return tl(x, [[.1, roll(EX, 32, HI)], [.45, u => bzOff(RAMP_C, eIn(u), R)], [.52, roll(150, 164, LO)], [.58, roll(164, 194, 168, 151)],
            [.8, arc(194, 151, 234, LO, 32)], [1, roll(234, MW + EX, LO, LO, eOut)]]);
        },
        cues: [[.02, () => sRoll(.6)], [.46, () => sClack(700)], [.58, () => sWhoosh(.3)], [.8, () => sClack(560)]] },

      funnel: { inH: 'H', outH: 'L', dur: 2100, keep: [.8, 60],
        art() {
          const cone = 'M68,96 L192,96 L146,146 L146,160 L114,160 L114,146 Z';
          return { back: post(44) + beam(74, 100, 66, FY) + beam(186, 100, 194, FY) + shelf(0, 52) +
            `<path d="${cone}" fill="var(--glass-back)"/><ellipse cx="130" cy="96" rx="62" ry="10" fill="var(--glass-back)"/>`,
            front: `<path d="${cone}" fill="var(--glass)" ${K}/><ellipse cx="130" cy="96" rx="62" ry="10" fill="none" ${K}/>` +
            `<path d="M86,104 L120,140" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".55"/>` };
        },
        pose(P, x) {
          return tl(x, [[.1, roll(EX, 50, HI)], [.18, arc(50, HI, 85, 100, 6)],
            [.8, u => { const th = Math.PI * 2 * 3 * Math.pow(u, 1.5), A = 45 * (1 - u) + 2; return P2(130 - A * Math.cos(th), 100 + 38 * u); }],
            [.86, roll(130, 130, 138, LO, eIn)], [1, roll(130, MW + EX, LO, LO, eOut)]]);
        },
        cues: [[.02, () => sRoll(.3)], [.18, () => sClack(1100)], [.2, () => sWhirr(1.2)], [.86, () => sClack(600)]] },

      wheel: { inH: 'H', outH: 'L', dur: 2000,
        art() {
          let sp = '', cups = '';
          for (let k = 0; k < 6; k++) {
            const a = -120 + k * 60;
            sp += `<line x1="150" y1="124" x2="${n1(150 + 40 * Math.cos(a * Math.PI / 180))}" y2="${n1(124 + 40 * Math.sin(a * Math.PI / 180))}" stroke="var(--ink)" stroke-width="9" stroke-linecap="round"/>`;
            sp += `<line x1="150" y1="124" x2="${n1(150 + 40 * Math.cos(a * Math.PI / 180))}" y2="${n1(124 + 40 * Math.sin(a * Math.PI / 180))}" stroke="var(--yellow)" stroke-width="4.5" stroke-linecap="round"/>`;
            cups += `<path transform="rotate(${a} 150 124)" d="M190,110 A14,14 0 0 0 190,138" fill="none" stroke="var(--ink)" stroke-width="8" stroke-linecap="round"/>`;
            cups += `<path transform="rotate(${a} 150 124)" d="M190,110 A14,14 0 0 0 190,138" fill="none" stroke="var(--red)" stroke-width="4" stroke-linecap="round"/>`;
          }
          return { back: post(88) + shelf(0, 96) + beam(150, 124, 122, FY) + beam(150, 124, 178, FY) +
            `<g data-p="wh"><circle cx="150" cy="124" r="40" fill="var(--yellow)" opacity=".18"/>${sp}${cups}<circle cx="150" cy="124" r="9" fill="var(--red)" ${K}/></g>` };
        },
        pose(P, x) {
          const rot = 180 * eIO(sg(x, .24, .78)) + 16 * eOut(sg(x, .78, 1));
          tf(P.wh, `rotate(${n1(rot)} 150 124)`);
          const at = a => { const r = a * Math.PI / 180; return P2(150 + 40 * Math.cos(r), 124 + 40 * Math.sin(r)); };
          return tl(x, [[.16, roll(EX, 96, HI)], [.24, arc(96, HI, 130, 89.4, 8)], [.78, () => at(-120 + rot)],
            [.84, roll(170, 178, 158.6, LO, eIn)], [1, roll(178, MW + EX, LO, LO, eOut)]]);
        },
        cues: [[.02, () => sRoll(.4)], [.24, () => sClack(1000)], [.3, () => sTick(.8)], [.45, () => sTick(.75)], [.6, () => sTick(.7)], [.84, () => sClack(620)]] },

      lever: { inH: 'L', outH: 'H', dur: 2000,
        art() {
          return { back: `<line x1="180" y1="-600" x2="180" y2="32" stroke="var(--rope)" stroke-width="2.6"/><path d="M180,30 q0,9 -6,9 q-5,0 -5,-5" fill="none" stroke="var(--rope)" stroke-width="2.6" stroke-linecap="round"/>` +
            `<g data-p="wt"><circle cx="180" cy="43" r="5" fill="none" stroke="var(--rope)" stroke-width="2.6"/><path d="M164,48 L196,48 L201,74 L159,74 Z" fill="var(--weight)" ${K}/><path d="M168,54 L172,68" stroke="#fff" stroke-width="3" opacity=".35" stroke-linecap="round"/></g>` +
            `<path d="M96,${FY} L124,${FY} L110,156 Z" fill="var(--orange)" ${K}/>` +
            `<g data-p="plank"><rect x="35" y="152" width="150" height="8" rx="3" fill="var(--blue)" ${K}/><path d="M28,140 L31,152 L53,152 L56,140" fill="none" stroke="var(--ink)" stroke-width="5" stroke-linejoin="round"/><path d="M28,140 L31,152 L53,152 L56,140" fill="none" stroke="var(--blue)" stroke-width="2.4" stroke-linejoin="round"/></g>` +
            shelf(196, MW) + post(228) };
        },
        pose(P, x) {
          const a = -13 + 26 * eOut(sg(x, .4, .46));
          tf(P.plank, `rotate(${n1(a)} 110 156)`);
          tf(P.wt, `translate(0 ${n1(62 * eIn(sg(x, .22, .4)) + 32 * eOut(sg(x, .4, .46)))})`);
          const cup = d => { const r = d * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); return P2(110 - 68 * c + 17 * s, 156 - 68 * s - 17 * c); };
          return tl(x, [[.12, roll(EX, 24, LO)], [.2, arc(24, LO, 40, 154.7, 10)], [.4, () => cup(-13)], [.46, () => cup(a)],
            [.84, arc(47.6, 124.1, 214, HI, 40)], [1, roll(214, MW + EX, HI)]]);
        },
        cues: [[.02, () => sRoll(.2)], [.2, () => sClack(900)], [.22, () => sWhoosh(.3)], [.4, sThunk], [.46, () => sWhoosh(.4)], [.84, () => sClack(800)]] },

      spring: { inH: 'L', outH: 'H', dur: 1700,
        art() {
          return { back: `<path d="M38,${FY} L70,${FY} L70,165 Z" fill="var(--yellow)" ${K}/><polyline data-p="coil" fill="none" stroke="var(--ink)" stroke-width="3.4" stroke-linejoin="round"/>` +
            `<rect x="70" y="166" width="62" height="18" rx="3" fill="var(--blue)" ${K}/><g data-p="plate"><rect x="66" y="164" width="70" height="7" rx="3" fill="var(--red)" ${K}/></g>` +
            shelf(186, MW) + post(228) };
        },
        pose(P, x) {
          const up = eOut(sg(x, .34, .4)), v = sg(x, .4, .85);
          const py = 164 + 3 * Math.sin(Math.PI * sg(x, .28, .34)) - 56 * up + (x > .4 ? 7 * Math.sin(Math.PI * 2 * 2.5 * v) * (1 - v) : 0);
          tf(P.plate, `translate(0 ${n1(py - 164)})`);
          const top = py + 7, n = 8, pts = [];
          if (top < 165) { for (let i = 0; i <= n; i++) pts.push(`${i === 0 || i === n ? 101 : (i % 2 ? 84 : 118)},${n1(lerp(167, top, i / n))}`); }
          P.coil.setAttribute('points', pts.join(' '));
          return tl(x, [[.14, roll(EX, 40, LO)], [.22, roll(40, 68, LO, 151)], [.28, roll(68, 101, 151, 151, eOut)],
            [.34, () => P2(101, py - 13)], [.4, () => P2(101, py - 13)], [.82, arc(101, 95, 214, HI, 60)], [1, roll(214, MW + EX, HI)]]);
        },
        cues: [[.02, () => sRoll(.3)], [.28, () => sClack(1200)], [.34, sBoing], [.82, () => sClack(800)]] },

      pulley: { inH: 'L', outH: 'H', dur: 2200,
        art() {
          const bucket = (front) => front
            ? `<path d="M120,156 L160,156 L156,184 L124,184 Z" fill="var(--blue)" ${K}/><path d="M124,164 L157,164" stroke="#fff" stroke-width="2.4" opacity=".4"/><path d="M120,156 Q140,128 160,156" fill="none" stroke="var(--ink)" stroke-width="2.6"/>`
            : `<path d="M120,156 L160,156 L156,184 L124,184 Z" fill="var(--glass-back)"/>`;
          return { back: `<rect x="72" y="6" width="76" height="7" rx="2" fill="var(--steel)" ${K}/><line x1="110" y1="13" x2="110" y2="48" stroke="var(--rope)" stroke-width="4"/>` +
            `<line data-p="ropeL" x1="80" y1="48" x2="80" y2="60" stroke="var(--rope)" stroke-width="2.4"/><line data-p="ropeR" x1="140" y1="48" x2="140" y2="142" stroke="var(--rope)" stroke-width="2.4"/>` +
            `<g data-p="pw"><circle cx="110" cy="48" r="30" fill="var(--yellow)" ${K}/><circle cx="110" cy="48" r="21" fill="none" stroke="var(--ink)" stroke-width="1.6" opacity=".5"/><path d="M110,24 V72 M86,48 H134" stroke="var(--ink)" stroke-width="3"/><circle cx="110" cy="48" r="5" fill="var(--red)" ${K}/></g>` +
            `<g data-p="sack"><path d="M68,64 Q80,54 92,64 L98,96 Q80,106 62,96 Z" fill="var(--orange)" ${K}/><path d="M72,66 Q80,72 88,66" fill="none" stroke="var(--ink)" stroke-width="2.4"/></g>` +
            `<path d="M86,${FY} L118,${FY} L118,158 Z" fill="var(--green)" ${K}/><g data-p="bkB">${bucket(false)}</g>` + shelf(166, MW) + post(228),
            front: `<g data-p="bkF">${bucket(true)}</g>` };
        },
        pose(P, x) {
          const d = 84 * eIO(sg(x, .36, .7));
          tf(P.sack, `translate(0 ${n1(d)})`);
          P.ropeL.setAttribute('y2', n1(60 + d));
          const tip = 50 * eOut(sg(x, .7, .78)), bt = `translate(0 ${n1(-d)}) rotate(${n1(tip)} 160 156)`;
          tf(P.bkB, bt); tf(P.bkF, bt);
          P.ropeR.setAttribute('y2', n1(142 - d + tip * .3));
          tf(P.pw, `rotate(${n1(-d / 30 * 57.3)} 110 48)`);
          return tl(x, [[.14, roll(EX, 88, LO)], [.22, roll(88, 118, LO, 145)], [.3, arc(118, 145, 140, 164, 8)], [.36, hold(140, 164)],
            [.7, () => P2(140, 164 - d)], [.74, hold(140, 80)], [.86, arc(140, 80, 184, HI, 24)], [1, roll(184, MW + EX, HI)]]);
        },
        cues: [[.02, () => sRoll(.4)], [.3, () => sClack(700)], [.38, sSqueak], [.52, sSqueak], [.66, sSqueak], [.7, sThunk], [.86, () => sClack(800)]] },

      // The bob waits up on the left, tied back. The marble presses the button, the tie lets go, and the bob swings
      // down from the left into the marble.
      pendulum: { inH: 'L', outH: 'L', dur: 2100, keep: [.46, -12],
        art() {
          return { back: `<rect x="20" y="8" width="212" height="8" rx="3" fill="var(--steel)" ${K}/><rect x="224" y="12" width="8" height="${FY - 12}" rx="2" fill="var(--steel)" ${K}/>` +
            `<line data-p="str" x1="8.8" y1="101" x2="24" y2="16" stroke="var(--rope)" stroke-width="2" stroke-dasharray="4 3"/>` + dome(92) +
            `<g data-p="pend"><line x1="130" y1="16" x2="130" y2="148" stroke="var(--ink)" stroke-width="7" stroke-linecap="round"/><line x1="130" y1="16" x2="130" y2="148" stroke="var(--steel)" stroke-width="3" stroke-linecap="round"/>` +
            `<circle cx="130" cy="164" r="17" fill="var(--purple)" ${K}/><circle cx="124" cy="158" r="5" fill="#fff" opacity=".5"/></g><circle cx="130" cy="16" r="5" fill="var(--red)" ${K}/>` };
        },
        pose(P, x) {
          // A positive angle holds the bob to the left. It swings through the bottom just as it meets the marble.
          const A0 = 55, hit = A0 * Math.cos(Math.PI * .508);
          let th;
          if (x < .28) th = A0;
          else if (x < .46) th = A0 * Math.cos(Math.PI * .508 * sg(x, .28, .46));
          else { const v = sg(x, .46, 1); th = hit * (1 - v) - 16 * Math.sin(Math.PI * 2 * 1.25 * v) * Math.pow(1 - v, 1.5); }
          tf(P.pend, `rotate(${n1(th)} 130 16)`);
          show(P.str, x < .27);
          press(P, x > .08);
          return tl(x, [[.24, roll(EX, 162, LO, LO, eOut)], [.46, hold(162, LO)], [.74, roll(162, MW + EX, LO, LO, eOut)], [1, hold(MW + EX, LO)]]);
        },
        cues: [[.02, () => sRoll(.5)], [.08, () => sClack(1400)], [.27, () => sTick(1.2)], [.3, () => sWhoosh(.4)], [.46, sThunk], [.74, () => sTick(.6)]] },

      fan: { inH: 'L', outH: 'L', dur: 2000, keep: [.6, 14],
        art() {
          let bl = '';
          for (let k = 0; k < 3; k++) bl += `<path transform="rotate(${k * 120} 44 96)" d="M44,96 C38,84 40,74 48,72 C54,76 52,88 44,96 Z" fill="var(--blue)" stroke="var(--ink)" stroke-width="2"/>`;
          const wind = [84, 98, 112].map((y, i) => `<path d="M${74 + i * 4},${y} q8,-5 16,0 t16,0" fill="none" stroke="var(--rope)" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>`).join('');
          return { back: post(44, 118) + `<rect x="30" y="${FY - 6}" width="28" height="6" rx="2" fill="var(--steel)" ${K}/>` + dome(67, 14) +
            `<circle cx="44" cy="96" r="26" fill="var(--bubble)" opacity=".55" ${K}/><g data-p="blades">${bl}</g><circle cx="44" cy="96" r="5" fill="var(--red)" ${K}/>` +
            `<g data-p="wind">${wind}</g>` +
            `<path d="M228,156 L240,156 L240,${FY} L228,${FY} Z" fill="var(--yellow)" ${K}/><path d="M228,166 L240,160 M228,176 L240,170" stroke="var(--ink)" stroke-width="3"/>` +
            `<g data-p="cart"><line x1="112" y1="148" x2="112" y2="78" stroke="var(--rope)" stroke-width="4"/><path d="M114,80 Q150,110 114,142 Z" fill="var(--plate)" ${K}/><path d="M117,98 Q132,110 117,124" fill="none" stroke="var(--red)" stroke-width="3"/>` +
            `<path d="M82,148 L144,148 L140,170 L86,170 Z" fill="var(--red)" ${K}/>` +
            `<g data-p="w1"><circle cx="96" cy="175" r="8.5" fill="var(--ink)"/><line x1="96" y1="169" x2="96" y2="181" stroke="var(--steel)" stroke-width="2.4"/></g>` +
            `<g data-p="w2"><circle cx="128" cy="175" r="8.5" fill="var(--ink)"/><line x1="128" y1="169" x2="128" y2="181" stroke="var(--steel)" stroke-width="2.4"/></g></g>` };
        },
        pose(P, x) {
          const dx = 82 * eIO(sg(x, .32, .72)) - 5 * Math.sin(Math.PI * sg(x, .72, .86));
          tf(P.cart, `translate(${n1(dx)} 0)`);
          const wr = n1(dx / 8.5 * 57.3);
          tf(P.w1, `rotate(${wr} 96 175)`); tf(P.w2, `rotate(${wr} 128 175)`);
          tf(P.blades, `rotate(${n1(5200 * trap(x, .2, .32, .8, 1) % 360)} 44 96)`);
          P.wind.style.opacity = clamp(Math.min((x - .24) / .08, (.86 - x) / .08), 0, 1);
          press(P, x > .17);
          return tl(x, [[.18, roll(EX, 64, LO)], [.26, arc(64, LO, 98, 140, 10)], [.32, hold(98, 140)], [.72, () => P2(98 + dx, 140)],
            [.88, arc(98 + 77, 140, MW + EX, LO, 34)], [1, hold(MW + EX, LO)]]);
        },
        cues: [[.02, () => sRoll(.3)], [.17, () => sClack(1300)], [.2, () => sWhoosh(1.2)], [.72, () => sClack(500)], [.88, () => sClack(700)]] },

      screw: { inH: 'L', outH: 'H', dur: 2200,
        art(i) {
          const frame = 'translate(128 121) rotate(-35)';
          return { back: post(126, 140) + `<defs><clipPath id="scr${i}"><rect x="-85.5" y="-17" width="171" height="34" rx="5"/></clipPath></defs>` +
            `<g transform="${frame}"><rect x="-85.5" y="-18" width="171" height="36" rx="6" fill="var(--glass-back)"/>` +
            `<g clip-path="url(#scr${i})"><line data-p="hx" x1="-120" y1="0" x2="120" y2="0" stroke="var(--orange)" stroke-width="34" stroke-dasharray="6 10" transform="skewX(-28)"/></g></g>` +
            shelf(200, MW) + post(228),
            front: `<g transform="${frame}"><rect x="-85.5" y="-18" width="171" height="36" rx="6" fill="var(--glass)" ${K}/><path d="M-78,-10 H78" stroke="#fff" stroke-width="3" opacity=".55" stroke-linecap="round"/>` +
            `<line x1="20" y1="-18" x2="20" y2="-30" stroke="var(--rope)" stroke-width="4"/><g transform="translate(20 -38)"><g data-p="key"><ellipse cx="-8" cy="0" rx="8" ry="6" fill="var(--yellow)" ${K}/><ellipse cx="8" cy="0" rx="8" ry="6" fill="var(--yellow)" ${K}/></g></g></g>` };
        },
        pose(P, x) {
          const u = sg(x, .14, .84), v = clamp(u + .022 * Math.sin(Math.PI * 2 * 7 * u), 0, 1);
          P.hx.setAttribute('stroke-dashoffset', n1(-v * 171));
          tf(P.key, `scale(${Math.cos(Math.PI * 2 * 6 * u).toFixed(3)} 1)`);
          return tl(x, [[.14, roll(EX, 58, LO, 170)], [.84, () => P2(lerp(58, 198, v), lerp(170, 72, v))], [.92, arc(198, 72, 214, HI, 8)], [1, roll(214, MW + EX, HI)]]);
        },
        cues: [[.02, () => sRoll(.3)], [.16, () => sTick(1)], [.3, () => sTick(1.1)], [.44, () => sTick(1.2)], [.58, () => sTick(1.3)], [.72, () => sTick(1.4)], [.86, () => sClack(800)]] }
    };
    const KINDS = Object.keys(GAD);

    // ---- What the machine makes. It waits under a cloth until the last tap. ----
    // The cloth stays clear of the marble waiting beside it, so its face and "?" show.
    const CLOTH = `<g data-p="cloth"><path d="M38,${FY} C34,130 40,70 66,44 Q130,6 194,44 C220,70 226,130 222,${FY} Z" fill="var(--cloth)" ${K}/>` +
      `<path d="M70,60 C64,100 66,150 72,${FY - 4} M188,60 C194,100 192,150 186,${FY - 4}" fill="none" stroke="var(--cloth-2)" stroke-width="4" stroke-linecap="round"/>` +
      `<circle cx="130" cy="20" r="7" fill="var(--yellow)" ${K}/>` +
      `<path d="M109,95 C108,78 119,71 131,71 C144,71 153,79 153,91 C153,105 132,105 131,121" fill="none" stroke="#fff" stroke-width="15"/><circle cx="131" cy="137" r="9" fill="#fff"/></g>`;
    function cloth(P, x) {
      const u = eIn(sg(x, 0, .16));
      tf(P.cloth, `translate(${n1(40 * u)} ${n1(-250 * u)}) rotate(${n1(-16 * u)} 130 100)`);
      P.cloth.style.opacity = 1 - sg(x, .08, .16);
      show(P.cloth, x < .16);
      show(P.inner, x > 0);
    }
    const CONF = (() => { const r = C.rng(5), a = []; const cols = ['var(--red)', 'var(--yellow)', 'var(--blue)', 'var(--green)', 'var(--pink)', 'var(--orange)']; for (let i = 0; i < 16; i++) a.push({ x: 36 + r() * 190, y: 112 + r() * 66, s: r() * .14, sp: 1 + r() * 2, c: cols[i % 6], rot: r() * 360 }); return a; })();
    const JOBS = {
      pancake: { dur: 3400, frame: [14, 48, 244, 204],
        art() {
          const cake = y => `<g transform="translate(196 ${y})"><rect x="-33" y="-7.5" width="66" height="15" rx="7.5" fill="var(--cake)" stroke="var(--ink)" stroke-width="2.4"/><path d="M-25,-3.5 Q0,-6.5 25,-3.5" stroke="#fff6cf" stroke-width="2.2" fill="none" opacity=".7"/></g>`;
          const steam = x => `<path d="M${x},100 q-6,-8 0,-16 t0,-16" fill="none" stroke="var(--track-hi)" stroke-width="3" stroke-linecap="round"/>`;
          return { back: `<g data-p="inner">` +
            `<rect x="66" y="150" width="84" height="34" rx="4" fill="var(--steel)" ${K}/><rect x="78" y="158" width="60" height="19" rx="3" fill="var(--glass-back)"/>` +
            `<circle cx="86" cy="167" r="4" fill="var(--ink)"/><circle cx="130" cy="167" r="4" fill="var(--ink)"/>` +
            `<ellipse cx="196" cy="180" rx="46" ry="5" fill="#fff" ${K}/>${cake(168.5)}${cake(153.5)}${cake(138.5)}` +
            `<g data-p="pan"><path d="M82,145 L52,160" stroke="var(--ink)" stroke-width="9" stroke-linecap="round"/><path d="M82,145 L52,160" stroke="#6b7280" stroke-width="4" stroke-linecap="round"/><path d="M78,140 L150,140 L144,150 L84,150 Z" fill="#374151" ${K}/></g>` +
            `<g data-p="pc"><g data-p="pcIn"><rect data-p="pcTop" x="-33" y="-7.5" width="66" height="15" rx="7.5" fill="var(--cake)" stroke="var(--ink)" stroke-width="2.4"/></g></g>` +
            `<g data-p="syr"><path d="M163,119 Q196,113 229,119 L229,121 Q227.5,134 225,121 L219,121 Q216.5,128 214,121 L178,121 Q175.5,129 173,121 L168,121 Q165.5,136 163,121 Z" fill="#a8550f" stroke="var(--ink)" stroke-width="1.4" stroke-linejoin="round"/></g>` +
            `<g data-p="but"><rect x="-11" y="-5.5" width="22" height="11" rx="2.5" fill="#fde68a" ${K}/></g>` +
            `<g data-p="face"><g class="blink"><circle cx="186" cy="124" r="3" fill="var(--ink)"/><circle cx="206" cy="124" r="3" fill="var(--ink)"/></g><path d="M190,127 Q196,131.5 202,127" stroke="var(--ink)" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>` +
            `<g data-p="steam" class="steam">${steam(180)}${steam(196)}${steam(212)}</g>` +
            `</g>`, front: CLOTH };
        },
        pose(P, x) {
          cloth(P, x);
          const j = Math.sin(Math.PI * sg(x, .24, .32));
          tf(P.pan, `translate(0 ${n1(-6 * j)}) rotate(${n1(-12 * j)} 148 150)`);
          const f = sg(x, .26, .62);
          let px = 114, py = 132.5, sy = 1, sx = 1;
          if (x >= .26 && x < .62) { const p = arc(114, 132.5, 196, 123.5, 94)(f); px = p.x; py = p.y; sy = Math.cos(Math.PI * 3 * f); }
          else if (x >= .62) { px = 196; py = 123.5; const q = Math.sin(Math.PI * sg(x, .62, .7)); sy = -(1 - .25 * q); sx = 1 + .12 * q; }
          tf(P.pc, `translate(${n1(px)} ${n1(py)})`);
          tf(P.pcIn, `scale(${sx.toFixed(3)} ${Math.max(.06, Math.abs(sy)).toFixed(3)})`);
          P.pcTop.setAttribute('fill', sy < 0 ? 'var(--cake-2)' : 'var(--cake)');
          const b = sg(x, .66, .76);
          show(P.but, x > .66); tf(P.but, `translate(198 ${n1(lerp(-30, 110.5, eIn(b)))})`);
          const s = sg(x, .76, .86);
          P.syr.style.opacity = s; tf(P.syr, `translate(0 116) scale(1 ${Math.max(.01, s).toFixed(3)}) translate(0 -116)`);
          P.face.style.opacity = sg(x, .86, .96);
          P.steam.style.opacity = sg(x, .9, 1);
          return tl(x, [[.08, hold(EX, LO)], [.24, roll(EX, 36, LO, LO, eOut)], [1, hold(36, LO)]]);
        },
        cues: [[.01, () => sWhoosh(.4)], [.1, () => Z.noise({ type: 'highpass', freq: 3200, dur: 1.4, vol: .012, attack: .2 })], [.24, () => sClack(500)], [.27, () => sWhoosh(.5)],
          [.62, () => Z.tone({ f: 320, f2: 170, dur: .14, vol: .07 })], [.76, () => Z.tone({ f: 260, f2: 200, dur: .1, vol: .05 })]] },

      flower: { dur: 3400, frame: [36, 6, 244, 204],
        art() {
          let pet = '';
          for (let k = 0; k < 12; k++) pet += `<ellipse cx="166" cy="29" rx="7.5" ry="13" transform="rotate(${k * 30} 166 52)" fill="var(--yellow)" stroke="var(--ink)" stroke-width="2"/>`;
          const drops = [0, 1, 2, 3, 4, 5].map(k => `<path data-p="d${k}" d="M0,-6 Q4.5,1 0,4.5 Q-4.5,1 0,-6 Z" fill="var(--blue)" stroke="var(--ink)" stroke-width="1.2"/>`).join('');
          return { back: `<g data-p="inner">` +
            `<rect x="82" y="112" width="8" height="72" rx="2" fill="var(--steel)" ${K}/>` +
            `<g data-p="plat"><rect x="62" y="108" width="54" height="7" rx="2" fill="var(--blue)" ${K}/>` +
            `<path d="M70,86 Q52,94 70,104" fill="none" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/>` +
            `<path d="M106,96 L134,79 L139,86 L108,104 Z" fill="var(--green)" ${K}/><circle cx="137" cy="81" r="5.5" fill="var(--green)" ${K}/>` +
            `<rect x="68" y="78" width="40" height="30" rx="6" fill="var(--green)" ${K}/><path d="M74,84 L74,100" stroke="#fff" stroke-width="3" opacity=".45" stroke-linecap="round"/></g>` +
            `<g data-p="drops">${drops}</g>` +
            `<g class="sway"><path data-p="stem" d="M166,148 C160,122 172,96 166,62" fill="none" stroke="var(--green)" stroke-width="6" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1"/>` +
            `<g data-p="lf1"><path d="M165,118 Q146,102 136,116 Q150,128 165,118 Z" fill="var(--green)" ${K}/></g>` +
            `<g data-p="lf2"><path d="M167,98 Q186,82 196,96 Q182,108 167,98 Z" fill="var(--green)" ${K}/></g>` +
            `<g data-p="head">${pet}<circle cx="166" cy="52" r="15" fill="#7c2d12" ${K}/><g class="blink"><circle cx="160.5" cy="49" r="3" fill="#fff"/><circle cx="171.5" cy="49" r="3" fill="#fff"/></g>` +
            `<path d="M160,55 Q166,61 172,55" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/></g></g>` +
            `<path d="M146,152 L186,152 L181,${FY} L151,${FY} Z" fill="#c2410c" ${K}/><rect x="142" y="146" width="48" height="9" rx="2" fill="#ea580c" ${K}/>` +
            `</g>`, front: CLOTH };
        },
        pose(P, x) {
          cloth(P, x);
          tf(P.plat, `rotate(${n1(40 * eOut(sg(x, .18, .3)))} 114 114)`);
          for (let k = 0; k < 6; k++) {
            const u = sg(x, .28 + k * .035, .38 + k * .035), d = P['d' + k];
            show(d, u > 0 && u < 1);
            tf(d, `translate(${n1(lerp(153, 163 + (k % 3) * 2, u))} ${n1(lerp(102, 146, eIn(u)))})`);
          }
          const grow = eOut(sg(x, .46, .68));
          show(P.stem, grow > .002); P.stem.setAttribute('stroke-dashoffset', (1 - grow).toFixed(3));
          const sc = (el, k, cx, cy) => tf(el, `translate(${cx} ${cy}) scale(${Math.max(.001, k).toFixed(3)}) translate(${-cx} ${-cy})`);
          sc(P.lf1, C.ease.back(sg(x, .56, .68)), 165, 118);
          sc(P.lf2, C.ease.back(sg(x, .6, .72)), 167, 98);
          sc(P.head, C.ease.back(sg(x, .68, .86)), 166, 52);
          return tl(x, [[.06, hold(EX, LO)], [.18, roll(EX, 69, LO, LO, eOut)], [1, hold(69, LO)]]);
        },
        cues: [[.01, () => sWhoosh(.4)], [.18, () => sClack(600)], [.3, () => sDrip(0)], [.36, () => sDrip(2)], [.42, () => sDrip(1)], [.48, () => sDrip(3)],
          [.5, () => [523, 659, 784, 988, 1175].forEach((f, i) => Z.tone({ f, dur: .3, vol: .03, at: i * .09, type: 'sine' }))]] },

      party: { dur: 3400, frame: [36, 18, 244, 204],
        art() {
          const zz = [[160, 118, .8], [172, 104, 1], [186, 88, 1.2]].map(([x, y, k]) => `<path d="M${x},${y} h${8 * k} l${-8 * k},${8 * k} h${8 * k}" fill="none" stroke="var(--word)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`).join('');
          const conf = CONF.map((c, i) => `<rect data-p="c${i}" x="-3" y="-5" width="6" height="10" rx="1.5" fill="${c.c}" stroke="var(--ink)" stroke-width="1"/>`).join('');
          return { back: `<g data-p="inner">` +
            `<rect x="90" y="28" width="8" height="${FY - 28}" rx="2" fill="var(--steel)" ${K}/><rect x="88" y="24" width="62" height="7" rx="2" fill="var(--steel)" ${K}/><circle cx="144" cy="34" r="4" fill="var(--ink)"/>` +
            `<line data-p="str" x1="144" y1="34" x2="144" y2="52" stroke="var(--rope)" stroke-width="2"/>` + dome(82) +
            `<ellipse cx="174" cy="178" rx="54" ry="8" fill="var(--purple)" ${K}/>` +
            `<g data-p="tail"><path d="M210,160 Q226,150 224,134" fill="none" stroke="var(--ink)" stroke-width="10" stroke-linecap="round"/><path d="M210,160 Q226,150 224,134" fill="none" stroke="var(--pup)" stroke-width="5" stroke-linecap="round"/></g>` +
            `<ellipse cx="182" cy="163" rx="36" ry="16" fill="var(--pup)" ${K}/><ellipse cx="195" cy="156" rx="10" ry="6" fill="var(--pup-2)"/>` +
            `<ellipse cx="150" cy="176" rx="9" ry="5" fill="var(--pup)" ${K}/><ellipse cx="166" cy="177" rx="9" ry="5" fill="var(--pup)" ${K}/>` +
            `<circle cx="140" cy="150" r="21" fill="var(--pup)" ${K}/>` +
            `<g data-p="ear"><path d="M150,133 Q170,134 164,160 Q153,157 150,133 Z" fill="var(--pup-2)" ${K}/></g>` +
            `<ellipse cx="123" cy="157" rx="11" ry="8" fill="#fde7c7" ${K}/><circle cx="115" cy="153" r="3.6" fill="var(--ink)"/>` +
            `<g data-p="eyesC"><path d="M128,146 q4,4 8,0 M142,146 q4,4 8,0" stroke="var(--ink)" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>` +
            `<g data-p="eyesO"><g class="blink"><circle cx="132" cy="145" r="3.8" fill="var(--ink)"/><circle cx="146" cy="145" r="3.8" fill="var(--ink)"/></g><circle cx="133.4" cy="143.6" r="1.3" fill="#fff"/><circle cx="147.4" cy="143.6" r="1.3" fill="#fff"/></g>` +
            `<g data-p="mouth"><path d="M117,162 Q123,168 129,162" stroke="var(--ink)" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M121,165 Q123.5,173 126,165 Z" fill="#fb7185" stroke="var(--ink)" stroke-width="1.2"/></g>` +
            `<g data-p="zz" class="zz">${zz}</g>` +
            `<g data-p="horn"><path data-p="hornL" d="M116,163 L92,142" stroke="var(--ink)" stroke-width="9" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1"/><path data-p="hornC" d="M116,163 L92,142" stroke="var(--pink)" stroke-width="5" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1"/></g>` +
            `<g data-p="hat"><path d="M144,52 L128,86 L160,86 Z" fill="var(--yellow)" ${K}/><path d="M137,68 L151,68 M133,77 L155,77" stroke="var(--red)" stroke-width="3"/><circle cx="144" cy="50" r="5" fill="var(--red)" ${K}/></g>` +
            `<g data-p="conf">${conf}</g>` +
            `</g>`, front: CLOTH };
        },
        pose(P, x) {
          cloth(P, x);
          const dy = 48 * eIO(sg(x, .2, .44)) - 5 * Math.sin(Math.PI * sg(x, .44, .52));
          tf(P.hat, `translate(0 ${n1(dy)}) rotate(${n1(-12 * sg(x, .44, .52))} 144 86)`);
          P.str.setAttribute('y2', n1(52 + dy));
          const awake = x >= .52;
          show(P.eyesC, !awake); show(P.eyesO, awake); show(P.mouth, awake); show(P.zz, !awake);
          tf(P.ear, `rotate(${n1(-24 * eOut(sg(x, .52, .6)))} 152 136)`);
          P.tail.classList.toggle('wag', x >= .6);
          const hl = (1 - eOut(sg(x, .6, .72))).toFixed(3);
          show(P.horn, x > .605); P.hornL.setAttribute('stroke-dashoffset', hl); P.hornC.setAttribute('stroke-dashoffset', hl);
          CONF.forEach((c, i) => {
            const u = sg(x, .66 + c.s, .98), el = P['c' + i];
            show(el, u > 0);
            tf(el, `translate(${n1(c.x + 7 * Math.sin(u * Math.PI * 2 * c.sp))} ${n1(lerp(-12, c.y, eOut(u)))}) rotate(${n1(c.rot + u * 300)})`);
          });
          press(P, x > .17);
          return tl(x, [[.06, hold(EX, LO)], [.18, roll(EX, 62, LO, LO, eOut)], [1, hold(62, LO)]]);
        },
        cues: [[.01, () => sWhoosh(.4)], [.17, () => sClack(1200)], [.2, sSqueak], [.44, () => Z.tone({ f: 420, f2: 300, dur: .12, vol: .05 })],
          [.6, () => Z.tone({ f: 466, f2: 494, dur: .45, type: 'sawtooth', lp: 900, vol: .03 })], [.66, () => sWhoosh(.8)]] }
    };
    const JOB_KEYS = Object.keys(JOBS);

    // ---- State ----
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('sc'), world = $('world'), mapSvg = $('map'), countEl = $('count'), wordEl = $('word'), row = $('row');
    let links = [], job = 'pancake', mods = [], geo = { w: 0, h: 0 }, cam = null;
    let run = null, ballEl, spinEl, bubEl, pushEl, sparkEl, ballPos = P2(EX, HI), built = false;
    let naming = false, turn = 0;   // naming: the ending says what it made first. turn goes up at each redraw: an ending that still plays stops
    const now = () => C.gen() + '.' + turn, madeWord = () => t('chainReaction.say.' + job);

    // The machine: one part per step before the goal. Each part starts where the last one ends, and the last one
    // ends on the floor, where the mystery waits. The same seed gives the same machine for any goal.
    function makeMachine() {
      const r = C.rng(C.seed()), N = S.goal, out = [], recent = [];
      let prev = 'H';
      for (let i = 0; i < N - 1; i++) {
        const last = i === N - 2;
        const all = KINDS.filter(k => GAD[k].inH === prev && (!last || GAD[k].outH === 'L'));
        let c = all;
        for (let wdw = 4; wdw > 0; wdw--) { const f = all.filter(k => !recent.slice(-wdw).includes(k)); if (f.length) { c = f; break; } }
        const k = c[Math.floor(r() * c.length)];
        out.push(k); recent.push(k);
        prev = GAD[k].outH;
      }
      links = out;
    }
    const defOf = i => i < S.goal - 1 ? GAD[links[i]] : JOBS[job];
    const inY = i => (i < S.goal - 1 && GAD[links[i]].inH === 'H') ? HI : LO;

    // ---- Drawing the whole machine ----
    const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    function build() {
      const N = S.goal, endX = N * MW + 70;
      let back = '', front = '', plates = '', rivets = '';
      for (let x = -100; x < endX - 6; x += 24) rivets += `<circle cx="${x}" cy="193" r="1.8" fill="var(--track-hi)"/>`;
      for (let i = 0; i < N; i++) {
        const a = defOf(i).art(i);
        back += `<g class="mod" data-i="${i}" transform="translate(${i * MW} 0)">${a.back}</g>`;
        front += `<g class="modf" data-i="${i}" transform="translate(${i * MW} 0)">${a.front || ''}</g>`;
        if (i < N - 1) plates += `<g class="plate" data-i="${i}" transform="translate(${(i + 1) * MW + 22} 193)"><g class="pIn"><path fill="var(--plate)" ${K} stroke-width="1.8"/><text y="0.5" text-anchor="middle" dominant-baseline="central" font-size="12" font-weight="800" fill="#1f2a44" style="font-family:var(--font)">${esc(t('chainReaction.part.' + links[i]))}</text></g></g>`;
      }
      const start = `<g>${shelf(-64, 0)}${post(-38)}<line x1="-56" y1="${HY}" x2="-56" y2="34" stroke="var(--rope)" stroke-width="3"/><path d="M-56,34 L-24,44 L-56,54 Z" fill="var(--green)" ${K}/>` +
        `<rect x="-62" y="60" width="12" height="22" rx="3" fill="var(--blue)" ${K}/>` +
        `<g id="push"><path d="M-50,${HI} L-45,${HI - 7} L-40,${HI + 7} L-35,${HI - 7} L-30,${HI + 7} L-25,${HI - 7} L-20,${HI + 7} L-15,${HI}" fill="none" stroke="var(--rope)" stroke-width="3" stroke-linejoin="round"/>` +
        `<circle cx="-6" cy="${HI}" r="9" fill="var(--red)" ${K}/><path d="M-9,${HI - 4} q4,-3 7,1" stroke="#fff" stroke-width="2" fill="none" opacity=".6" stroke-linecap="round"/></g></g>`;
      const ball = `<g id="ball"><g id="spin"><circle r="${R}" fill="var(--ball)" ${K}/><path d="M-9,-7 C-2,-1 2,1 9,7" stroke="#fff" stroke-width="3" fill="none" opacity=".55" stroke-linecap="round"/></g>` +
        `<circle cx="-4.5" cy="-6" r="3.2" fill="#fff" opacity=".75"/><g class="blink"><ellipse cx="2.5" cy="-2" rx="2.1" ry="2.9" fill="var(--ink)"/><ellipse cx="8.5" cy="-2" rx="2.1" ry="2.9" fill="var(--ink)"/></g></g>`;
      const bub = `<g id="bub"><g class="bob"><circle cx="12" cy="-18" r="2.8" fill="var(--bubble)" stroke="var(--ink)" stroke-width="1.8"/><circle cx="19" cy="-27" r="4.6" fill="var(--bubble)" stroke="var(--ink)" stroke-width="2"/>` +
        `<circle cx="33" cy="-44" r="16" fill="var(--bubble)" stroke="var(--ink)" stroke-width="2.4"/><text x="33" y="-43" text-anchor="middle" dominant-baseline="central" font-size="24" font-weight="900" fill="#1f2a44" style="font-family:var(--font)">?</text></g></g>`;
      let spark = '';
      const fr = JOBS[job].frame, fx = k => n1(lerp(fr[0], fr[2], k)), fy = k => n1(lerp(fr[1], fr[3], k));
      [[.06, .2, 9], [.94, .12, 8], [.04, .62, 7], [.96, .5, 8], [.34, .05, 6], [.7, .04, 6]].forEach(([a, b, r], i) => { const x = fx(a), y = fy(b);
        spark += `<path class="tw" style="animation-delay:${(i * .3).toFixed(1)}s" d="M${x},${y - r} Q${x + r * .2},${y - r * .2} ${x + r},${y} Q${x + r * .2},${y + r * .2} ${x},${y + r} Q${x - r * .2},${y + r * .2} ${x - r},${y} Q${x - r * .2},${y - r * .2} ${x},${y - r} Z" fill="var(--yellow)" stroke="var(--ink)" stroke-width="1.4"/>`;
      });
      world.innerHTML = `<defs><pattern id="g1" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20,0 H0 V20" fill="none" stroke="var(--grid)" stroke-width=".8"/></pattern>` +
        `<pattern id="g2" width="100" height="100" patternUnits="userSpaceOnUse"><rect width="100" height="100" fill="url(#g1)"/><path d="M100,0 H0 V100" fill="none" stroke="var(--grid-2)" stroke-width="1.2"/></pattern></defs>` +
        `<rect x="-6000" y="-6000" width="${endX + 12000}" height="12000" fill="url(#g2)"/>` +
        `<rect x="-104" y="${FY + 2}" width="${endX + 104}" height="18" rx="4" fill="#000" opacity=".08" transform="translate(4 4)"/>` +
        `<rect x="-104" y="${FY}" width="${endX + 104}" height="18" rx="4" fill="var(--track)" ${K}/><line x1="-100" y1="${FY + 3.5}" x2="${endX - 4}" y2="${FY + 3.5}" stroke="var(--track-hi)" stroke-width="2"/>${rivets}` +
        start + `<g id="mods">${back}</g><g id="plates">${plates}</g><g id="balls">${ball}</g><g id="fronts">${front}</g><g id="bubs">${bub}</g>` +
        `<g id="spark" transform="translate(${(N - 1) * MW} 0)">${spark}</g>`;
      ballEl = $('ball'); spinEl = $('spin'); bubEl = $('bub'); pushEl = $('push'); sparkEl = $('spark');
      mods = [];
      for (let i = 0; i < N; i++) {
        const P = {};
        world.querySelectorAll(`.mod[data-i="${i}"] [data-p], .modf[data-i="${i}"] [data-p]`).forEach(el => { P[el.dataset.p] = el; });
        mods.push({ def: defOf(i), P });
      }
      // Plates fit their words.
      world.querySelectorAll('.plate').forEach(g => {
        const tx = g.querySelector('text'), tag = g.querySelector('path');
        let w = tx.getComputedTextLength();
        if (w > 150) { tx.setAttribute('textLength', 150); tx.setAttribute('lengthAdjust', 'spacingAndGlyphs'); w = 150; }
        // A tag that points back at the part it names.
        const a = n1(-w / 2 - 6), b = n1(w / 2 + 6);
        const x = (+g.dataset.i + 1) * MW + 22; g.dataset.a = n1(x + a - 7); g.dataset.b = n1(x + b);
        tag.setAttribute('d', `M${n1(a - 7)},0 L${a},-8 H${n1(b - 3)} Q${b},-8 ${b},-5 V5 Q${b},8 ${n1(b - 3)},8 H${a} Z`);
      });
      built = true;
    }

    // ---- The camera rides along the machine ----
    function camFor(c) {
      const N = S.goal;
      if (c >= N) return goalCam();
      const H = geo.sceneB, s = Math.min(H / (VY1 - VY0), geo.w / (MW * VIS)), vw = geo.w / s;
      const L = -116, Rr = N * MW + 50;
      let x = c * MW + MW * .5;
      x = vw >= Rr - L ? (L + Rr) / 2 : clamp(x, L + vw / 2, Rr - vw / 2);
      // In a tall window the machine sits on the bottom, so the floor stays put and the paper goes above.
      return { x, y: (VY0 + VY1) / 2, s, cy: H - (VY1 - VY0) / 2 * s };
    }
    function goalCam() {
      // What it made fills the space between the word and the window's buttons.
      const N = S.goal, top = geo.small ? geo.h * .27 : geo.wordTop ? geo.wordB : 0, bot = Math.min(geo.sceneB, geo.btnTop - 2), H = bot - top, f = JOBS[job].frame;
      const s = Math.min(H / (f[3] - f[1]), geo.w / ((f[2] - f[0]) * 1.04));
      return { x: (N - 1) * MW + (f[0] + f[2]) / 2, y: (f[1] + f[3]) / 2, s, cy: bot - (f[3] - f[1]) / 2 * s };
    }
    const lerpCam = (a, b, u) => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), s: lerp(a.s, b.s, u), cy: lerp(a.cy, b.cy, u) });
    function setCam(c) {
      cam = c;
      world.setAttribute('transform', `translate(${n1(geo.w / 2 - c.x * c.s)} ${n1(c.cy - c.y * c.s)}) scale(${c.s.toFixed(4)})`);
    }

    // ---- The marble ----
    function placeBall(p) {
      ballPos = p;
      tf(ballEl, `translate(${n1(p.x)} ${n1(p.y)})`);
      tf(spinEl, `rotate(${n1(p.x / R * 57.2958 % 360)})`);
    }
    function placeBubble(on) {
      show(bubEl, on);
      if (on) tf(bubEl, `translate(${n1(ballPos.x)} ${n1(ballPos.y)})`);
    }
    const startPose = x => tf(pushEl, `translate(${n1(7 * Math.sin(Math.PI * sg(x, 0, .1)))} 0)`);
    function restPos(c) {
      const N = S.goal;
      if (c < N) return P2(c * MW + EX, inY(c));
      const p = mods[N - 1].def.pose(mods[N - 1].P, 1);
      return P2(p.x + (N - 1) * MW, p.y);
    }

    // The goal's words sit in the row when they fit there at full size: what it made, and then the finish line. If the
    // window's buttons would squeeze them smaller, they go across the top, so the payoff is never smaller than the count
    // it replaces. A finish line too long for that is on the shell's own banner, and the row keeps what it made.
    const topWidth = () => geo.w - 2 * Math.max(6, geo.w * .05);
    function placeWord() {
      const css = wordEl.style.cssText, was = wordEl.hidden, max = Math.min(geo.rowH * .8, geo.w * .12);
      wordEl.hidden = false; wordEl.style.visibility = 'hidden'; wordEl.style.height = geo.rowH + 'px';
      const size = (words, width, top) => { wordEl.textContent = words; wordEl.style.width = width + 'px'; return C.fit(wordEl, top, 6); };
      const ok = words => geo.room >= 110 && size(words, geo.room, max) >= size(words, 4000, max) * .85;
      const rowMade = ok(madeWord()), rowSaid = ok(C.reward());
      geo.small = !rowSaid && size(C.reward(), topWidth(), Math.min(geo.wordH * .8, geo.w * .12)) < clamp(Math.min(geo.w, geo.h) * .036, 11, 16);
      geo.wordTop = !rowMade || (!rowSaid && !geo.small);
      wordEl.style.cssText = css; wordEl.hidden = was;
    }

    // ---- Everything at a count, with no motion ----
    function poseAll(c) {
      const N = S.goal;
      turn++; naming = false; wordEl.classList.remove('pop');
      placeWord();
      mods.forEach((m, i) => m.def.pose(m.P, i < c ? 1 : 0));
      startPose(c > 0 ? 1 : 0);
      placeBall(restPos(c));
      placeBubble(c < N);
      platesTo(c);
      show(sparkEl, c >= N);
      setCam(camFor(c));
      syncRow(c);
      drawMap(c);
      if (c >= N && S.count >= N) C.showAgain(0);
    }
    function platesTo(c, pop) {
      // (Only where the whole name is in the window, once the camera is there.)
      const cm = camFor(c), inside = g => [g.dataset.a, g.dataset.b].every(x => { const at = geo.w / 2 + (+x - cm.x) * cm.s; return at >= 2 && at <= geo.w - 2; });
      world.querySelectorAll('.plate').forEach(g => {
        const i = +g.dataset.i, on = C.opt('names') && i < c && plateOK() && inside(g);
        g.classList.toggle('off', !on);
        if (on && pop === i && !S.rm) g.firstChild.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.25)', offset: .6 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
      });
    }
    // A part's name shows only when it is big enough to read.
    const plateOK = () => 12 * camFor(0).s >= 10;

    // ---- The words under the machine ----
    function syncRow(c, pending) {
      const N = S.goal, atGoal = c >= N && !pending;
      countEl.hidden = atGoal;
      countEl.style.maxWidth = Math.max(40, geo.w - (geo.btn + geo.gap + 8) * 2) + 'px';
      countEl.textContent = t('of', { n: Math.min(c, N), goal: N });
      if (!atGoal) C.fit(countEl, geo.rowH * .78, 9);
      wordEl.hidden = !atGoal || (geo.small && geo.wordTop && !naming);   // (the shell's banner is up there then)
      C.banner(geo.small && !naming);
      if (!wordEl.hidden) {
        // Across the top, the word sits just above what the machine made.
        const wd = geo.wordTop ? topWidth() : geo.room, hh = geo.wordTop ? geo.wordH : geo.rowH;
        const gc = goalCam(), f = JOBS[job].frame, ftop = gc.cy - (f[3] - f[1]) / 2 * gc.s;
        const top = geo.wordTop ? Math.max(geo.pad, ftop - hh - geo.pad) : geo.h - geo.rowH;
        Object.assign(wordEl.style, { left: ((geo.w - wd) / 2) + 'px', top: top + 'px', width: wd + 'px', height: hh + 'px' });
        wordEl.textContent = naming || geo.small ? madeWord() : C.reward();
        C.fit(wordEl, Math.min(hh * .8, geo.w * .12), 9);
      }
    }
    function popWord() {
      if (S.rm || wordEl.hidden) return;
      wordEl.classList.remove('pop'); void wordEl.offsetWidth; wordEl.classList.add('pop');
    }

    // ---- The dots: one per link, so the class sees how much machine is left ----
    function drawMap(c, sweep) {
      const N = S.goal, H = geo.mapH;
      // When the window's buttons stand taller than the row, the dots keep clear of them.
      const protrude = geo.btn > geo.rowH, side = c >= N ? Math.max(geo.btn, C.againWidth()) : geo.btn;
      const avail = geo.w - 2 * (protrude ? side + geo.gap + 8 : geo.gap + 6);
      const step = Math.min(H * 1.3, avail / N);
      if (!H || step < 7) { mapSvg.style.display = 'none'; return; }
      mapSvg.style.display = '';
      const W = step * N, r = Math.min(H * .3, step * .34);
      Object.assign(mapSvg.style, { left: ((geo.w - W) / 2) + 'px', top: (geo.h - geo.rowH - H) + 'px', width: W + 'px', height: H + 'px' });
      mapSvg.setAttribute('viewBox', `0 0 ${n1(W)} ${n1(H)}`);
      const cy = H / 2;
      let o = `<line x1="${n1(step / 2)}" y1="${n1(cy)}" x2="${n1(W - step / 2)}" y2="${n1(cy)}" stroke="var(--map-line)" stroke-width="${n1(Math.max(2, r * .45))}" stroke-linecap="round"/>`;
      if (c > 0) o += `<line x1="${n1(step / 2)}" y1="${n1(cy)}" x2="${n1(step * (Math.min(c, N - 1) + .5))}" y2="${n1(cy)}" stroke="var(--ball)" stroke-width="${n1(Math.max(2, r * .45))}" stroke-linecap="round"/>`;
      for (let i = 0; i < N; i++) {
        const x = n1(step * (i + .5)), last = i === N - 1, done = i < c, next = i === c;
        if (last) {
          const k = r * 1.35, gold = c >= N;
          o += `<path class="dot" d="M${x},${n1(cy - k)} L${n1(+x + k * .3)},${n1(cy - k * .3)} L${n1(+x + k)},${n1(cy)} L${n1(+x + k * .3)},${n1(cy + k * .3)} L${x},${n1(cy + k)} L${n1(+x - k * .3)},${n1(cy + k * .3)} L${n1(+x - k)},${n1(cy)} L${n1(+x - k * .3)},${n1(cy - k * .3)} Z" fill="${gold ? 'var(--yellow)' : 'var(--cloth)'}" stroke="var(--ink)" stroke-width="${n1(Math.max(1, r * .22))}" stroke-linejoin="round"/>`;
        } else {
          o += `<circle class="dot" cx="${x}" cy="${n1(cy)}" r="${n1(next ? r * 1.05 : r * .82)}" fill="${done ? 'var(--ball)' : 'var(--paper)'}" stroke="${done ? 'var(--ink)' : next ? 'var(--ball)' : 'var(--map-dim)'}" stroke-width="${n1(Math.max(1.2, r * (next ? .36 : .26)))}"/>`;
        }
      }
      mapSvg.innerHTML = o;
      if (sweep && !S.rm) mapSvg.querySelectorAll('.dot').forEach((d, i) => {
        d.style.transformBox = 'fill-box'; d.style.transformOrigin = 'center';
        d.animate([{ transform: 'none' }, { transform: 'scale(1.6)', offset: .4 }, { transform: 'none' }], { duration: 380, delay: i * Math.min(70, 900 / N), easing: 'ease-out' });
      });
    }

    // ---- Moving ----
    function stopRun() {
      if (run) { run.tw.cancel(); run = null; }
    }
    // One tap runs link k: the marble goes through it and stops at the next one.
    function runLink(k) {
      const N = S.goal, m = mods[k], isJob = k === N - 1, c0 = camFor(k), c1 = camFor(k + 1);
      placeBubble(false);
      if (S.rm) {
        m.def.pose(m.P, 1); if (k === 0) startPose(1);
        placeBall(restPos(k + 1)); setCam(c1);
        const cues = m.def.cues || []; if (cues.length) cues[cues.length - 1][1]();
        done(k);
        return;
      }
      const cues = (m.def.cues || []).slice(), dur = m.def.dur;
      C.busy(dur + (isJob ? 900 : 150));
      // The count moves on the tap. The camera follows the marble, smoothly, and ends on the next link.
      syncRow(k + 1, true);
      if (!isJob) drawMap(k + 1);
      const lo = Math.min(c0.x, c1.x), hi = Math.max(c0.x, c1.x), half = geo.w / c0.s / 2, keep = m.def.keep;
      let fx = c0.x, far = -1e9, last = performance.now();
      const tw = C.tween(dur, (e, x) => {
        const p = m.def.pose(m.P, x), bx = p.x + k * MW;
        if (k === 0) startPose(x);
        placeBall(P2(bx, p.y));
        if (isJob) setCam(lerpCam(c0, c1, eIO(x)));
        else {
          const now = performance.now(), dt = Math.min(60, now - last);
          last = now; far = Math.max(far, bx);
          // The camera runs ahead, but never so far that the marble, or the part still at work, leaves the window.
          let left = bx - R - 8;
          if (keep && x < keep[0]) left = Math.min(left, k * MW + keep[1]);
          fx += (clamp(Math.min(far + MW / 2 - EX, left + half), lo, hi) - fx) * (1 - Math.exp(-dt / 170));
          setCam({ ...c0, x: clamp(Math.min(lerp(fx, c1.x, eIO(sg(x, .8, 1))), left + half), lo, hi) });
        }
        while (cues.length && x >= cues[0][0]) cues.shift()[1]();
      }, C.ease.lin);
      run = { tw, k };
      tw.then(ok => { if (!ok || !run || run.tw !== tw) return; run = null; done(k); });
    }
    async function done(k) {
      const N = S.goal, c = k + 1;
      platesTo(c, k);
      placeBubble(c < N);
      drawMap(c, c >= N);
      if (c >= N) {
        // What it made, for a moment, and then the finish line in its place.
        show(sparkEl, true);
        naming = !S.rm; syncRow(c); popWord();
        sChime();
        if (naming) {
          const g = now();
          C.busy(1900);
          await C.sleep(1500); if (g !== now()) return;
          naming = false; syncRow(c); if (!geo.small) popWord();
        }
        C.showAgain(S.rm ? 0 : 300);
      } else {
        syncRow(c);
        Z.tone({ f: 880 + c * 20, dur: .08, vol: .03, at: .02 });
      }
    }
    // Back one step plays the link backward, fast.
    function rewind(c) {
      const m = mods[c];
      poseAll(c + 1);
      wordEl.hidden = true; show(sparkEl, false);
      sRewind();
      if (S.rm) { poseAll(c); return; }
      const c0 = camFor(c + 1), c1 = camFor(c), dur = Math.min(650, m.def.dur * .38);
      placeBubble(false); platesTo(c);
      C.busy(dur + 60);
      const tw = C.tween(dur, (e, x) => {
        const p = m.def.pose(m.P, 1 - e);
        if (c === 0) startPose(1 - e);
        placeBall(P2(p.x + c * MW, p.y));
        setCam(lerpCam(c0, c1, e));
      }, C.ease.inOut);
      run = { tw, k: c };
      tw.then(ok => { if (!ok || !run || run.tw !== tw) return; run = null; poseAll(c); });
    }
    // New machine: build another one, then fly the camera from its mystery back to the start.
    function newMachine() {
      stopRun();
      build(); poseAll(0);
      if (S.rm) return;
      const N = S.goal, c1 = camFor(0), c0 = { ...camFor(N - 1) };
      placeBubble(false);
      const dur = clamp(500 + N * 90, 900, 2200);
      C.busy(dur + 80);
      sWhoosh(dur / 1000);
      const tw = C.tween(dur, e => setCam(lerpCam(c0, c1, e)), C.ease.inOut);
      run = { tw, k: -1 };
      tw.then(ok => { if (!ok || !run || run.tw !== tw) return; run = null; placeBubble(S.count < S.goal); });
    }

    // ---- Layout ----
    function layout(w, hh) {
      const btn = parseFloat(getComputedStyle(win).getPropertyValue('--btn')) || 40, gap = parseFloat(getComputedStyle(win).getPropertyValue('--btn-gap')) || 8;
      geo = { w, h: hh, btn, gap };
      geo.rowH = Math.round(clamp(hh * .11, 20, 84));
      geo.mapH = hh >= 280 ? Math.round(clamp(hh * .045, 14, 34)) : 0;
      geo.pad = Math.round(clamp(hh * .015, 2, 10));
      geo.sceneB = hh - geo.rowH - geo.mapH - geo.pad;
      // The goal's word sits in the row when there is room beside the buttons, or else across the top (placeWord).
      geo.room = Math.floor(w - 2 * (Math.max(btn, C.againWidth()) + gap + 8));
      geo.wordH = Math.round(clamp(hh * .14, 22, 90));
      geo.wordB = geo.pad + geo.wordH;
      row.style.top = (hh - geo.rowH) + 'px'; row.style.height = geo.rowH + 'px';
      win.style.setProperty('--btn-bottom', Math.max(0, (geo.rowH - btn) / 2) + 'px');
      geo.btnTop = hh - Math.max(0, (geo.rowH - btn) / 2) - btn;
      stopRun();
      if (!built) build();
      poseAll(S.count);
    }

    return {
      round() { job = C.pick('job', JOB_KEYS); makeMachine(); built = false; },
      layout,
      rewardBox: (w, h) => ({ x: w * .04, y: geo.pad, w: w * .92, h: h * .26 }),
      render(o) {
        if (o.reason === 'again') { newMachine(); return; }
        if (o.instant || o.dir === 0) { stopRun(); poseAll(S.count); return; }
        if (o.dir > 0) { stopRun(); poseAll(o.from); runLink(o.from); return; }
        stopRun(); rewind(o.to);
      },
      bump(dir) {
        if (dir <= 0 || S.count !== S.goal || run) return;
        sChime();
        if (S.rm) return;
        const inner = mods[S.goal - 1].P.inner;
        inner.style.transformBox = 'fill-box'; inner.style.transformOrigin = '50% 100%';
        inner.animate([{ transform: 'none' }, { transform: 'scale(1.05, .95)', offset: .35 }, { transform: 'scale(.98, 1.03)', offset: .7 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
        C.busy(520);
      },
      motion() { stopRun(); poseAll(S.count); },
      state() {
        const vis = el => el && el.style.display !== 'none';
        return { links: links.slice(), job, running: !!run, revealed: S.count === S.goal && !run,
          ball: [Math.round(ballPos.x), Math.round(ballPos.y)], cam: cam && { x: Math.round(cam.x), s: +cam.s.toFixed(3) },
          plates: world.querySelectorAll('.plate:not(.off)').length, bubble: vis(bubEl), wordTop: geo.wordTop,
          map: mapSvg.style.display !== 'none' };
      }
    };
  }
});
