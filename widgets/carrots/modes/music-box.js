/*
 * Music box.
 * A mystery tune on a giant music box paper roll. Each tap turns the crank, the roll unrolls a little, and the next
 * notes punch into the paper as big colored pegs: high notes sit high, long notes are long, so the class can see the
 * tune and hum it with the sound off. The colors are the classroom bell colors: Do red, Re orange, Mi yellow, and on.
 * Each step plays the line so far, once. Between taps the box is quiet. Tall windows fold the paper into rows.
 * One step before the goal, the lid lifts a crack and two eyes peek out. At the goal the crank winds up, the box plays
 * the whole tune while a light runs along the pegs, and then the lid pops open: it was a jack-in-the-box all along.
 * The answer springs out on a coil, a star for "Twinkle, Twinkle, Little Star", a cake for "Happy Birthday", and the
 * song's name shows on a ribbon. A tap at the goal plays the tune again. New song rolls up a new tune.
 * Songs from many homes: Twinkle, Happy Birthday, Are You Sleeping? (Martinillo), Itsy Bitsy Spider, Ode to Joy, and
 * Shchedryk (Carol of the Bells).
 */
Carrots.mode({
  key: 'music-box',
  again: 'musicBox.again',
  css: `
    /* ---- Music box ---- */
    :root {
      --bg-1: #e3f4ef; --bg-2: #c6e6de; --dot: rgba(255, 255, 255, .62); --floor: #b3d9cf; --floor-line: rgba(255, 255, 255, .75);
      --paper: #fffaf0; --paper-3: #e8d9ba; --paper-edge: #d3bd92; --paper-shadow: rgba(40, 80, 70, .18);
      --lane: rgba(130, 96, 50, .16); --lane-do: rgba(130, 96, 50, .34); --sprocket: rgba(130, 96, 50, .2);
      --ghost: rgba(255, 255, 255, .32); --dash: rgba(30, 96, 82, .45); --ink: #1b3d37; --count-ink: #573705;
      --lac-1: #e2463e; --lac-2: #a3222a; --lac-top: #f07062; --gold-1: #fff3bd; --gold-2: #f0bf45; --gold-3: #b07c18;
      --lining: #2b4092; --lining-2: #1f2f70; --star: #f6d26b; --inside: #3d1320; --gap: #1c0b10;
      --spring: #dfe5ec; --spring-2: #8995a5; --shadow: rgba(25, 75, 64, .24); --spool: #9a6432;
      --ribbon: #fffaf0; --ribbon-ink: #1b3d37; --ribbon-edge: #f0bf45; --dim: .22;
    }
    :root[data-dark="1"] {
      --bg-1: #18343d; --bg-2: #0b1a1f; --dot: rgba(255, 255, 255, .055); --floor: #0f252b; --floor-line: rgba(255, 255, 255, .09);
      --paper: #efe3c6; --paper-3: #cbb88f; --paper-edge: #a08a5d; --paper-shadow: rgba(0, 0, 0, .45);
      --lane: rgba(90, 64, 30, .2); --lane-do: rgba(90, 64, 30, .42); --sprocket: rgba(90, 64, 30, .3);
      --ghost: rgba(255, 255, 255, .035); --dash: rgba(190, 236, 224, .4); --ink: #e9f7f3; --count-ink: #4a2e04;
      --lac-1: #d8403a; --lac-2: #8f1d25; --lac-top: #e66359; --gold-1: #ffeaa6; --gold-2: #e5b13b; --gold-3: #a06e14;
      --lining: #23377f; --lining-2: #182762; --inside: #2a0b14; --gap: #0d0507;
      --spring: #cfd6df; --spring-2: #77839a; --shadow: rgba(0, 0, 0, .55); --spool: #8a5a2c;
      --ribbon: #20414a; --ribbon-ink: #fdf8ea; --ribbon-edge: #e5b13b; --dim: .3;
    }
    #win {
      background: radial-gradient(circle, var(--dot) 1.5px, transparent 2px) 0 0 / 26px 26px,
        linear-gradient(180deg, var(--bg-1), var(--bg-2));
    }
    #stage { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
    .banner { position: absolute; display: flex; align-items: center; justify-content: center; text-align: center; pointer-events: none; overflow: hidden; }
    #prompt { color: var(--ink); font-weight: 850; white-space: nowrap; letter-spacing: .005em; }
    #title { font-weight: 850; line-height: 1.08; align-items: safe center; padding: 1px 0; box-sizing: border-box; text-wrap: balance; }
    #title > span {
      display: inline-block; max-width: 100%; box-sizing: border-box; padding: .1em .55em .14em; border-radius: .55em;
      background: var(--ribbon); color: var(--ribbon-ink); border: .07em solid var(--ribbon-edge);
      box-shadow: 0 .12em .4em rgba(0, 0, 0, .18); overflow-wrap: normal; word-break: normal;
    }
    #title.show > span { animation: ribbonIn .55s cubic-bezier(.2, .9, .3, 1.25) both; }
    @keyframes ribbonIn { from { opacity: 0; transform: translateY(-40%) scale(.7); } to { opacity: 1; transform: none; } }
    #count {
      position: absolute; display: flex; align-items: center; justify-content: center; white-space: nowrap; overflow: hidden;
      color: var(--count-ink); font-weight: 850; font-variant-numeric: tabular-nums; letter-spacing: -.01em; pointer-events: none;
    }
    #prompt[hidden], #title[hidden], #count[hidden] { display: none; }
    #strip { transition: opacity .5s; }
    #strip.dim { opacity: var(--dim); }
    .bi { transform-box: fill-box; transform-origin: center; }
    .fl { opacity: 0; }
    .bob { transform-box: fill-box; transform-origin: 50% 100%; animation: bob 1.5s ease-in-out infinite alternate; }
    @keyframes bob { from { transform: rotate(-5deg); } to { transform: rotate(5deg) translateY(-3%); } }
    .blink { transform-box: fill-box; transform-origin: center; animation: blink 3.6s infinite; }
    @keyframes blink { 0%, 88%, 100% { transform: scaleY(1); } 93% { transform: scaleY(.1); } }
    .flame { transform-box: fill-box; transform-origin: 50% 100%; animation: flame .5s ease-in-out infinite alternate; }
    @keyframes flame { from { transform: scale(1, 1) rotate(-4deg); } to { transform: scale(.9, 1.1) rotate(4deg); } }
    .twk { transform-box: fill-box; transform-origin: center; animation: twk 2.2s ease-in-out infinite; }
    @keyframes twk { 0%, 100% { opacity: .45; transform: scale(.7); } 50% { opacity: 1; transform: scale(1); } }
    body.rm .bob, body.rm .blink, body.rm .flame, body.rm .twk, body.rm #title.show > span { animation: none; }
    body.rm #strip { transition: none; }
  `,
  html: `
    <svg id="stage" aria-hidden="true"></svg>
    <div id="prompt" class="banner"></div>
    <div id="title" class="banner" hidden><span></span></div>
    <div id="count"></div>
  `,
  start(C) {
    'use strict';
    const { S, t, h, clamp, sleep } = C;

    // ---- The songs: [scale step from the home note, beats]. Old tunes, free for everyone. ----
    const TW1 = [[0, 1], [0, 1], [4, 1], [4, 1], [5, 1], [5, 1], [4, 2]], TW2 = [[3, 1], [3, 1], [2, 1], [2, 1], [1, 1], [1, 1], [0, 2]], TW3 = [[4, 1], [4, 1], [3, 1], [3, 1], [2, 1], [2, 1], [1, 2]];
    const HB1 = [[-3, .75], [-3, .25], [-2, 1], [-3, 1], [0, 1], [-1, 2]], HB2 = [[-3, .75], [-3, .25], [-2, 1], [-3, 1], [1, 1], [0, 2]];
    const HB3 = [[-3, .75], [-3, .25], [4, 1], [2, 1], [0, 1], [-1, 1], [-2, 2]], HB4 = [[3, .75], [3, .25], [2, 1], [0, 1], [1, 1], [0, 2]];
    const FJ1 = [[0, 1], [1, 1], [2, 1], [0, 1]], FJ2 = [[2, 1], [3, 1], [4, 2]], FJ3 = [[4, .5], [5, .5], [4, .5], [3, .5], [2, 1], [0, 1]], FJ4 = [[0, 1], [-3, 1], [0, 2]];
    const SP1 = [[-3, .5], [0, 1], [0, .5], [0, 1], [1, .5], [2, 1.5], [2, 1.5]], SP2 = [[2, 1], [1, .5], [0, 1], [1, .5], [2, 1.5], [0, 1.5]];
    const SP3 = [[2, 1.5], [2, 1], [3, .5], [4, 3]], SP4 = [[4, 1], [3, .5], [2, 1], [3, .5], [4, 1.5], [2, 1.5]], SP5 = [[0, 1.5], [0, 1], [1, .5], [2, 3]];
    const SP7 = [[-3, .5], [-3, .5], [0, 1], [0, .5], [0, 1], [1, .5], [2, 1.5], [2, 1.5]];
    const OD1 = [[2, 1], [2, 1], [3, 1], [4, 1], [4, 1], [3, 1], [2, 1], [1, 1]], OD2 = [[0, 1], [0, 1], [1, 1], [2, 1], [2, 1.5], [1, .5], [1, 2]];
    const OD4 = [[0, 1], [0, 1], [1, 1], [2, 1], [1, 1.5], [0, .5], [0, 2]], OD5 = [[1, 1], [1, 1], [2, 1], [0, 1], [1, 1], [2, .5], [3, .5], [2, 1], [0, 1]];
    const OD6 = [[1, 1], [2, .5], [3, .5], [2, 1], [1, 1], [0, 1], [1, 1], [-3, 2]];
    const SH1 = [[2, 1], [1, .5], [2, .5], [0, 1], [2, 1], [1, .5], [2, .5], [0, 1]], SH2 = [[4, 1], [3, .5], [4, .5], [2, 1], [4, 1], [3, .5], [4, .5], [2, 1]];
    const SONGS = {
      twinkle: { tonic: 523.25, beat: .36, art: 'star', phrases: [TW1, TW2, TW3, TW3, TW1, TW2] },
      birthday: { tonic: 698.46, beat: .34, art: 'cake', phrases: [HB1, HB2, HB3, HB4] },
      jacques: { tonic: 523.25, beat: .33, art: 'bell', phrases: [FJ1, FJ1, FJ2, FJ2, FJ3, FJ3, FJ4, FJ4] },
      spider: { tonic: 523.25, beat: .3, art: 'spider', phrases: [SP1, SP2, SP3, SP4, SP5, SP2, SP7, SP2] },
      ode: { tonic: 523.25, beat: .33, art: 'sun', phrases: [OD1, OD2, OD1, OD4, OD5, OD6, OD1, OD4] },
      shchedryk: { tonic: 783.99, beat: .27, minor: true, art: 'swallow', phrases: [SH1, SH1, SH2, SH2] }
    };
    const ORDER = Object.keys(SONGS);
    const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10];
    // Classroom bell colors by scale step: Do red, Re orange, Mi yellow, Fa green, Sol teal, La purple, Ti pink.
    const COL = [['#ef4444', '#a51c1c'], ['#f97316', '#b4400b'], ['#facc15', '#a87d06'], ['#84cc16', '#4d7c0f'], ['#14b8a6', '#0d6f66'], ['#a855f7', '#7322bd'], ['#ec4899', '#b0175a']];

    // ---- The answers that spring out. Each is drawn around (0, 0), about 124 units tall, sitting on y = 60. ----
    const eye = (x, y, k = 1) => `<g class="blink"><ellipse cx="${x}" cy="${y}" rx="${6.5 * k}" ry="${8.5 * k}" fill="#22193a"/><circle cx="${x + 2.2 * k}" cy="${y - 3.2 * k}" r="${2.5 * k}" fill="#fff"/></g>`;
    const cheeks = (dx, y) => `<ellipse cx="${-dx}" cy="${y}" rx="8" ry="5" fill="#ff7aa2" opacity=".55"/><ellipse cx="${dx}" cy="${y}" rx="8" ry="5" fill="#ff7aa2" opacity=".55"/>`;
    const smile = (y, w = 10) => `<path d="M${-w},${y} Q0,${y + w * 1.1} ${w},${y}" stroke="#4a2410" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    const zz = (x, y, k) => `<path d="M${x},${y} h${7 * k} l${-7 * k},${7 * k} h${7 * k}" stroke="#6b7fd6" stroke-width="${2.6 * k}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    const ART = {
      star() {
        let d = '';
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 27 : 60; d += (i ? 'L' : 'M') + (Math.cos(a) * r).toFixed(1) + ',' + (Math.sin(a) * r + 6).toFixed(1); }
        return `<path d="${d}Z" fill="#ffd23f" stroke="#eea300" stroke-width="7" stroke-linejoin="round"/>
          <path d="${d}Z" fill="#fff6c4" opacity=".5" transform="translate(-8 -9) scale(.55)"/>` + eye(-13, 6) + eye(13, 6) + cheeks(24, 18) + smile(18, 8);
      },
      cake() {
        let spr = '';
        const cs = ['#ef4444', '#3b82f6', '#22c55e', '#a855f7', '#f59e0b'];
        [[-34, 30], [-22, 48], [28, 30], [36, 46], [-6, 50], [16, 52], [-40, 44]].forEach(([x, y], i) => { spr += `<rect x="${x}" y="${y}" width="8" height="3.4" rx="1.7" fill="${cs[i % 5]}" transform="rotate(${(i * 47) % 90 - 45} ${x + 4} ${y + 1.7})"/>`; });
        return `<rect x="-5" y="-40" width="10" height="40" rx="3" fill="#7dd3fc"/><path d="M-5,-34 L5,-28 M-5,-22 L5,-16 M-5,-10 L5,-4" stroke="#fff" stroke-width="3"/>
          <line x1="0" y1="-40" x2="0" y2="-46" stroke="#4a2410" stroke-width="2"/>
          <g class="flame"><path d="M0,-66 C8,-56 9,-48 0,-44 C-9,-48 -8,-56 0,-66Z" fill="#ffb020"/><path d="M0,-58 C4,-53 4,-49 0,-47 C-4,-49 -4,-53 0,-58Z" fill="#fff3b0"/></g>
          <rect x="-50" y="0" width="100" height="60" rx="13" fill="#f9a8c9"/><rect x="-50" y="40" width="100" height="20" rx="10" fill="#f48fb8"/>
          <path d="M-50,13 C-50,2 -42,-4 -32,-4 L32,-4 C42,-4 50,2 50,13 C47,22 42,12 38,20 C34,29 28,14 22,22 C16,31 9,14 2,22 C-5,31 -12,14 -18,22 C-24,30 -30,14 -35,21 C-40,28 -46,22 -50,13Z" fill="#fffaf2"/>
          ${spr}` + eye(-16, 30, .9) + eye(16, 30, .9) + cheeks(30, 40) + smile(40, 8);
      },
      bell() {
        return `<path d="M-40,40 C-40,8 -34,-26 0,-28 C34,-26 40,8 40,40 C46,43 50,47 50,52 L-50,52 C-50,47 -46,43 -40,40Z" fill="#fbbf24" stroke="#d48806" stroke-width="4" stroke-linejoin="round"/>
          <path d="M-28,30 C-28,6 -24,-12 -10,-18" stroke="#fff3b0" stroke-width="6" fill="none" stroke-linecap="round" opacity=".7"/>
          <circle cx="0" cy="58" r="8" fill="#b45309"/>
          <path d="M-24,12 q8,7 16,0 M8,12 q8,7 16,0" stroke="#3b2414" stroke-width="4" fill="none" stroke-linecap="round"/>
          <ellipse cx="0" cy="29" rx="4.5" ry="5.5" fill="#3b2414"/>` + cheeks(28, 22) +
          `<path d="M-32,-24 C-28,-52 8,-68 44,-50 C34,-44 22,-36 32,-24Z" fill="#4f7cf0"/><circle cx="-12" cy="-38" r="3" fill="#c9d8ff"/><circle cx="10" cy="-48" r="3" fill="#c9d8ff"/><circle cx="16" cy="-32" r="3" fill="#c9d8ff"/>
          <ellipse cx="0" cy="-24" rx="35" ry="8.5" fill="#fff"/><circle cx="47" cy="-49" r="9" fill="#fff"/>` + zz(46, -14, 1) + zz(58, -32, .8);
      },
      spider() {
        const leg = (d) => `<path d="${d}" stroke="#5b21b6" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
        return leg('M-30,4 C-46,-12 -54,-18 -62,-6') + leg('M-36,16 C-52,8 -60,10 -66,22') + leg('M-36,28 C-50,32 -58,40 -60,54') + leg('M-26,40 C-34,50 -40,56 -40,62') +
          leg('M36,16 C52,8 60,10 66,22') + leg('M36,28 C50,32 58,40 60,54') + leg('M26,40 C34,50 40,56 40,62') + leg('M28,0 C38,-10 40,-20 34,-32') +
          `<path d="M8,-38 Q32,-72 58,-38 Q51,-43 45,-38 Q39,-43 33,-38 Q27,-43 21,-38 Q15,-43 8,-38Z" fill="#facc15" stroke="#c89405" stroke-width="3" stroke-linejoin="round"/>
          <path d="M33,-40 L34,-32" stroke="#7c5a10" stroke-width="3" stroke-linecap="round"/>
          <path d="M-50,-40 C-46,-34 -46,-30 -50,-28 C-54,-30 -54,-34 -50,-40Z M-34,-58 C-30,-52 -30,-48 -34,-46 C-38,-48 -38,-52 -34,-58Z" fill="#60a5fa"/>
          <circle cx="0" cy="18" r="40" fill="#8b5cf6"/><ellipse cx="-14" cy="0" rx="14" ry="9" fill="#b9a2fb" opacity=".6"/>
          <circle cx="-15" cy="10" r="12" fill="#fff"/><circle cx="15" cy="10" r="12" fill="#fff"/>` + eye(-13, 11, .8) + eye(17, 11, .8) + cheeks(26, 28) + smile(30, 9);
      },
      sun() {
        let rays = '';
        for (let i = 0; i < 12; i++) {
          const a = i * Math.PI / 6, b = .2, p = (r, ang) => (Math.cos(ang) * r).toFixed(1) + ',' + (Math.sin(ang) * r).toFixed(1);
          rays += `<path d="M${p(40, a - b)} L${p(60, a)} L${p(40, a + b)}Z" fill="#fb923c" stroke="#fb923c" stroke-width="5" stroke-linejoin="round"/>`;
        }
        return rays + `<circle r="41" fill="#fcd34d" stroke="#f59e0b" stroke-width="4"/><circle cx="-14" cy="-16" r="10" fill="#fff6c4" opacity=".55"/>
          <path d="M-21,-4 q7,-9 14,0 M7,-4 q7,-9 14,0" stroke="#7c2d12" stroke-width="4.5" fill="none" stroke-linecap="round"/>
          <path d="M-17,9 Q0,32 17,9Z" fill="#9a3412"/><path d="M-8,18 Q0,26 8,18 Q0,15 -8,18Z" fill="#fb7185"/>` + cheeks(26, 8);
      },
      swallow() {
        return `<path d="M-30,0 L-66,-24 L-44,6 L-68,30 L-26,18Z" fill="#1e3a8a"/>
          <ellipse cx="-2" cy="12" rx="40" ry="28" fill="#1e3a8a"/><path d="M-26,24 C-8,44 28,38 38,16 C24,26 -6,30 -26,24Z" fill="#fff"/>
          <path d="M-6,40 L-8,54 M6,40 L6,54" stroke="#f59e0b" stroke-width="4" stroke-linecap="round"/>
          <circle cx="26" cy="-12" r="23" fill="#1e3a8a"/>
          <path d="M30,0 C40,-4 48,4 44,12 C38,16 28,10 28,4Z" fill="#ef4444"/>
          <path d="M-26,2 C-12,-28 26,-24 30,-6 C14,-10 -4,4 -26,2Z" fill="#162a66"/><path d="M-14,-6 C-2,-14 12,-14 20,-10" stroke="#3b5bb5" stroke-width="2.5" fill="none" stroke-linecap="round"/>
          <polygon points="46,-20 62,-14 46,-8" fill="#f59e0b"/>` + eye(32, -18, .75) + `<ellipse cx="39" cy="-6" rx="5" ry="3.5" fill="#ff7aa2" opacity=".55"/>
          <path d="M58,-13 L58,8" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/>
          <path d="M50,26 C50,16 52,10 58,10 C64,10 66,16 66,26 L68,28 L48,28Z" fill="#fbbf24" stroke="#d48806" stroke-width="2.4" stroke-linejoin="round"/><circle cx="58" cy="30" r="3" fill="#b45309"/>`;
      }
    };

    const $ = id => document.getElementById(id);
    const svg = $('stage'), countEl = $('count'), promptEl = $('prompt'), titleEl = $('title'), titleSpan = titleEl.firstElementChild;
    const n1 = v => Math.round(v * 10) / 10;
    let cur = 'twinkle', naming = false;       // naming: the ending says the song's name first, and then the reward
    let P = null, G = null, L = null;          // the tune, the window's geometry, and where every note sits
    let rollPos = { r: 0, x: 0 }, isOpen = false, playing = false;
    let rollTw = null, springTw = null, crankTw = null, crankDeg = 0, shiverT = 0, ptok = 0, finTok = 0, timers = [], voices = [];
    const SONG = () => SONGS[cur];

    // ---- The tune for this goal: whole lines, at least as many notes as steps. Short songs play twice. ----
    function plan() {
      const song = SONG(), need = Math.max(S.goal, 12);
      let phrases = song.phrases.slice();
      while (phrases.reduce((a, p) => a + p.length, 0) < need) phrases = phrases.concat(song.phrases);
      const notes = [];
      for (let pi = 0; pi < phrases.length && notes.length < need; pi++) phrases[pi].forEach(([deg, b]) => notes.push({ deg, b, ph: pi }));
      let tt = 0;
      notes.forEach((n, i) => { n.i = i; n.t = tt; tt += n.b; });
      const degs = notes.map(n => n.deg);
      return { song: cur, goal: S.goal, notes, beats: tt, lo: Math.min(...degs), hi: Math.max(...degs) };
    }
    const shownAt = k => k <= 0 ? 0 : Math.round(k * P.notes.length / S.goal);
    const oneLeft = () => S.count === S.goal - 1 && S.count > 0;
    const freq = d => { const sc = SONG().minor ? MIN : MAJ, o = Math.floor(d / 7), i = ((d % 7) + 7) % 7; return SONG().tonic * Math.pow(2, (sc[i] + 12 * o) / 12); };

    // ---- Geometry: the paper on top, the box at the bottom. ----
    function geometry(w, hh) {
      const m = Math.min(w, hh), pad = Math.round(clamp(m * .035, 4, 24));
      const bannerH = hh >= 300 ? Math.round(clamp(Math.min(hh * .1, w * .12), 26, 80)) : 0;
      const KH = 1 + .24 + .2 + .09, KW = 2.1, KC = .52;
      let Hf = hh * .38 / KH;
      const maxW = (w - 2 * pad) * .8;
      if (Hf * (KW + KC) > maxW) Hf = maxW / (KW + KC);
      Hf = Math.max(Hf, 16);
      const Bw = Hf * KW, Lb = Hf * .24, Dt = Hf * .2, feet = Hf * .09, reach = Hf * KC;
      const x0 = Math.round((w - Bw - reach) / 2), x1 = x0 + Bw, cx = (x0 + x1) / 2;
      const yBot = hh - Math.max(2, pad * .5), yFB = yBot - feet, yTop = yFB - Hf, hingeY = yTop - Lb - Dt;
      const sTop = pad + (bannerH ? bannerH + pad * .35 : 0), sBot = hingeY - pad * .9;
      const sL = pad, sR = w - pad;
      // At the goal: the ribbon on top, the answer on its spring between the ribbon and the box.
      const titleTop = Math.max(3, pad * .6), titleH = Math.round(Math.max(bannerH, clamp(hh * (hh < 300 ? .2 : .14), 24, 112)));
      const topLimit = titleTop + titleH + pad * .4, jBase = yTop + Hf * .2, avail = jBase - topLimit;
      const charH = clamp(Math.min(avail * .7, Math.max(Bw * .74, (w - 2 * pad) * .54)), 14, 460);
      const Lup = clamp(avail - charH - pad * .2, Hf * .3, Math.max(Hf * .5, charH * .85)), Ldown = Hf * .1;
      const Hl = Math.max(0, Math.min(Bw * .5, (yTop - Dt) - topLimit - pad * .3));
      const plaque = { w: Bw * .62, h: Math.min(Hf * .44, Bw * .62 * .4) };
      plaque.x = cx - plaque.w / 2; plaque.y = yTop + Hf * .52 - plaque.h / 2;
      return { w, h: hh, pad, bannerH, Hf, Bw, Lb, Dt, feet, reach, x0, x1, cx, yBot, yFB, yTop, hingeY, sTop, sBot, sL, sR,
        titleTop, titleH, topLimit, jBase, charH, Lup, Ldown, Hl, plaque, lift: Lb * .8, ax: x1 + Hf * .06, ay: yTop + Hf * .42 };
    }

    // ---- Where each note sits: rows of paper, one lane per scale step, long notes long. ----
    function lay() {
      // At least six lanes, so a tune of three notes still sits on a staff and its pegs stay a sensible size.
      const K = 1.5, range = P.hi - P.lo + 1, lanes = Math.max(range, 6), zh = G.sBot - G.sTop;
      const top = P.hi + Math.floor((lanes - range) / 2), bottom = top - lanes + 1;
      let best = null;
      for (let r = 1; r <= 4; r++) {
        const rw = clamp(zh / r * .15, 5, 40), ovr = rw * .56;
        const rowGap = r > 1 ? clamp(zh * .05, 4, 26) + ovr : 0, rowH = (zh - 2 * ovr - rowGap * (r - 1)) / r;
        const medR = clamp(rowH * .13, 5, 34), rowR = G.sR - medR * 2.3, rowX0 = G.sL + rw * .64, rowW = rowR - rowX0;
        const split = splitRows(r), maxB = Math.max(...split.map(s => s.beats)), beatW = rowW / maxB;
        const edge = clamp(rowH * .07, 2, 20), laneH = (rowH - 2 * edge) / (lanes - 1 + K);
        const beadH = Math.min(laneH * K, beatW * 1.25), score = beadH * (r === 1 ? 1.04 : 1);
        if (!best || score > best.score) best = { r, rw, ovr, rowGap, rowH, medR, rowR, rowX0, rowW, split, beatW, edge, laneH, beadH, score, K };
      }
      const b = best;
      b.rows = b.split.map((sp, j) => ({ ...sp, x0: b.rowX0, x1: b.rowR, y: G.sTop + b.ovr + j * (b.rowH + b.rowGap), h: b.rowH }));
      b.gp = Math.min(b.beatW * .07, 5);
      b.lane = d => b.edge + (K / 2) * b.laneH + (top - d) * b.laneH;
      b.top = top; b.bottom = bottom;
      P.notes.forEach(n => {
        const j = b.rows.findIndex(r => n.i >= r.i0 && n.i < r.i1), row = b.rows[j];
        n.row = j; n.x0 = row.x0 + (n.t - row.t0) * b.beatW; n.x1 = n.x0 + n.b * b.beatW; n.yc = row.y + b.lane(n.deg);
      });
      const lastRow = b.rows[b.rows.length - 1];
      b.medal = { x: b.rowR + b.medR * 1.2, y: lastRow.y + lastRow.h / 2 };
      return b;
    }
    function splitRows(r) {
      const ns = P.notes, target = P.beats / r, out = [];
      const seg = (a, z) => ({ i0: a, i1: z, t0: ns[a].t, beats: ns[z - 1].t + ns[z - 1].b - ns[a].t });
      let i0 = 0;
      for (let j = 0; j < r; j++) {
        if (j === r - 1) { out.push(seg(i0, ns.length)); break; }
        let bestB = -1, bestCost = 1e9;
        for (let k = i0 + 1; k < ns.length - (r - 1 - j); k++) {
          const cost = Math.abs(ns[k].t - (j + 1) * target) - (ns[k].ph !== ns[k - 1].ph ? target * .2 : 0);
          if (cost < bestCost) { bestCost = cost; bestB = k; }
        }
        if (bestB < 0) { out.push(seg(i0, ns.length)); break; }
        out.push(seg(i0, bestB)); i0 = bestB;
      }
      return out;
    }
    const posOf = n => n <= 0 ? { r: 0, x: L.rows[0].x0 } : { r: P.notes[n - 1].row, x: P.notes[n - 1].x1 };

    // ---- Drawing ----
    const springD = len => {
      const { cx, jBase, Bw } = G, n = 7, sw = Bw * .13;
      let d = `M${n1(cx)},${n1(jBase)}`;
      for (let i = 1; i <= n * 2; i++) d += ` L${n1(cx + (i % 2 ? -sw / 2 : sw / 2))},${n1(jBase - len * i / (n * 2 + 1))}`;
      return d + ` L${n1(cx)},${n1(jBase - len)}`;
    };
    function noteGlyph(x, y, r, col) {
      return `<g transform="translate(${n1(x)} ${n1(y)})"><ellipse cx="0" cy="0" rx="${n1(r)}" ry="${n1(r * .76)}" fill="${col}" transform="rotate(-22)"/><rect x="${n1(r * .72)}" y="${n1(-r * 3)}" width="${n1(Math.max(1.5, r * .3))}" height="${n1(r * 3)}" fill="${col}"/><path d="M${n1(r * .9)},${n1(-r * 3)} q${n1(r * 1.1)},${n1(r * .5)} ${n1(r * .9)},${n1(r * 1.7)}" stroke="${col}" stroke-width="${n1(Math.max(1.5, r * .3))}" fill="none" stroke-linecap="round"/></g>`;
    }
    // Two notes joined by a beam, s tall, centered on (x, y).
    function beamed(x, y, s, fill, op = 1) {
      const r = s * .17, w = s * .62, sw = Math.max(1, s * .075), yb = y + s * .5 - r * .7;
      const xa = x - w / 2 + r * .2, xb = x + w / 2 - r * .2;
      return `<g opacity="${op}"><ellipse cx="${n1(xa - r * .5)}" cy="${n1(yb)}" rx="${n1(r * 1.15)}" ry="${n1(r * .85)}" transform="rotate(-20 ${n1(xa - r * .5)} ${n1(yb)})" fill="${fill}"/>
        <ellipse cx="${n1(xb - r * .5)}" cy="${n1(yb - s * .08)}" rx="${n1(r * 1.15)}" ry="${n1(r * .85)}" transform="rotate(-20 ${n1(xb - r * .5)} ${n1(yb - s * .08)})" fill="${fill}"/>
        <rect x="${n1(xa + r * .4)}" y="${n1(y - s * .5)}" width="${n1(sw)}" height="${n1(yb - (y - s * .5))}" fill="${fill}"/>
        <rect x="${n1(xb + r * .4)}" y="${n1(y - s * .5 - s * .08)}" width="${n1(sw)}" height="${n1(yb - s * .08 - (y - s * .5 - s * .08))}" fill="${fill}"/>
        <path d="M${n1(xa + r * .4)},${n1(y - s * .5)} L${n1(xb + r * .4 + sw)},${n1(y - s * .58)} L${n1(xb + r * .4 + sw)},${n1(y - s * .58 + s * .16)} L${n1(xa + r * .4)},${n1(y - s * .5 + s * .16)}Z" fill="${fill}"/></g>`;
    }
    function starPath(x, y, R, k = .45) {
      let d = '';
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * k : R; d += (i ? 'L' : 'M') + n1(x + Math.cos(a) * r) + ',' + n1(y + Math.sin(a) * r); }
      return d + 'Z';
    }
    function build() {
      const g = G, b = L;
      const { x0, x1, cx, Bw, Hf, Lb, Dt, feet, yTop, yFB, yBot, hingeY } = g;
      const tr = Math.max(1.2, Hf * .022);
      let o = `<defs>
        <linearGradient id="lacG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--lac-1)"/><stop offset="1" style="stop-color:var(--lac-2)"/></linearGradient>
        <linearGradient id="goldG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--gold-1)"/><stop offset=".55" style="stop-color:var(--gold-2)"/><stop offset="1" style="stop-color:var(--gold-3)"/></linearGradient>
        <linearGradient id="rollG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color:var(--paper-3)"/><stop offset=".42" style="stop-color:var(--paper)"/><stop offset="1" style="stop-color:var(--paper-3)"/></linearGradient>
        <linearGradient id="liningG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--lining)"/><stop offset="1" style="stop-color:var(--lining-2)"/></linearGradient>
        <radialGradient id="knobG" cx=".35" cy=".32" r=".75"><stop offset="0" stop-color="#c48d58"/><stop offset="1" stop-color="#6b3d1a"/></radialGradient>
        <clipPath id="rev">${b.rows.map((r, j) => `<rect id="rv${j}" x="${n1(r.x0 - 2)}" y="${n1(r.y - 2)}" width="0" height="${n1(r.h + 4)}"/>`).join('')}</clipPath>
      </defs>`;
      // The floor the box stands on.
      const fy = yBot - feet * .35;
      o += `<rect x="0" y="${n1(fy)}" width="${g.w}" height="${n1(g.h - fy + 2)}" fill="var(--floor)"/><rect x="0" y="${n1(fy)}" width="${g.w}" height="${n1(Math.max(1, Hf * .012))}" fill="var(--floor-line)"/>`;
      // The paper: where it will go, the paper so far, and its pegs.
      const rx = Math.min(b.rowH * .07, 10);
      o += `<g id="strip">`;
      b.rows.forEach(r => { o += `<rect x="${n1(r.x0)}" y="${n1(r.y)}" width="${n1(r.x1 - r.x0)}" height="${n1(r.h)}" rx="${n1(rx)}" fill="var(--ghost)" stroke="var(--dash)" stroke-width="${n1(Math.max(1.3, b.rowH * .012))}" stroke-dasharray="${n1(Math.max(4, b.rowH * .05))} ${n1(Math.max(3, b.rowH * .035))}"/>`; });
      o += `<g clip-path="url(#rev)">`;
      b.rows.forEach(r => {
        o += `<rect x="${n1(r.x0)}" y="${n1(r.y + Math.max(1.5, b.edge * .3))}" width="${n1(r.x1 - r.x0)}" height="${n1(r.h)}" rx="${n1(rx)}" fill="var(--paper-shadow)"/>`;
        o += `<rect x="${n1(r.x0)}" y="${n1(r.y)}" width="${n1(r.x1 - r.x0)}" height="${n1(r.h)}" rx="${n1(rx)}" fill="var(--paper)" stroke="var(--paper-edge)" stroke-width="${n1(Math.max(1, b.rowH * .006))}"/>`;
        for (let d = b.bottom; d <= b.top; d++) {
          const y = r.y + b.lane(d), doLine = ((d % 7) + 7) % 7 === 0;
          o += `<line x1="${n1(r.x0 + b.edge)}" x2="${n1(r.x1 - b.edge)}" y1="${n1(y)}" y2="${n1(y)}" stroke="var(${doLine ? '--lane-do' : '--lane'})" stroke-width="${n1(Math.max(1, b.laneH * (doLine ? .08 : .05)))}"/>`;
        }
        if (b.edge >= 6) {
          const sq = b.edge * .42, step = b.edge * 1.5;
          for (let x = r.x0 + step * .7; x < r.x1 - step * .5; x += step) {
            o += `<rect x="${n1(x - sq / 2)}" y="${n1(r.y + b.edge / 2 - sq / 2)}" width="${n1(sq)}" height="${n1(sq)}" rx="${n1(sq * .3)}" fill="var(--sprocket)"/>`;
            o += `<rect x="${n1(x - sq / 2)}" y="${n1(r.y + r.h - b.edge / 2 - sq / 2)}" width="${n1(sq)}" height="${n1(sq)}" rx="${n1(sq * .3)}" fill="var(--sprocket)"/>`;
          }
        }
      });
      o += `</g><g id="beads">`;
      P.notes.forEach(n => {
        const [fill, edge] = COL[((n.deg % 7) + 7) % 7];
        const bx = n.x0 + b.gp, bw = Math.max(2, n.x1 - n.x0 - 2 * b.gp), bh = b.beadH, by = n.yc - bh / 2, br = Math.min(bh, bw) / 2;
        o += `<g class="bead" data-i="${n.i}" style="display:none"><g class="bi">
          <rect x="${n1(bx)}" y="${n1(by)}" width="${n1(bw)}" height="${n1(bh)}" rx="${n1(br)}" fill="${fill}" stroke="${edge}" stroke-width="${n1(Math.max(1, bh * .07))}"/>
          <rect x="${n1(bx + Math.min(bw * .18, bh * .3))}" y="${n1(by + bh * .16)}" width="${n1(Math.max(1, Math.min(bw * .4, bw - bh * .6)))}" height="${n1(bh * .2)}" rx="${n1(bh * .1)}" fill="#fff" opacity=".5"/>
          <rect class="fl" x="${n1(bx)}" y="${n1(by)}" width="${n1(bw)}" height="${n1(bh)}" rx="${n1(br)}" fill="#fff"/></g></g>`;
      });
      o += `</g>`;
      const br = b.ballR = clamp(b.beadH * .26, 3, 15);
      o += `<g id="ball" style="display:none"><circle r="${n1(br)}" fill="url(#goldG)" stroke="var(--gold-3)" stroke-width="${n1(Math.max(.8, br * .14))}"/><circle cx="${n1(-br * .3)}" cy="${n1(-br * .32)}" r="${n1(br * .3)}" fill="#fff" opacity=".75"/></g>`;
      // The roll that still holds the rest of the tune.
      const rw = b.rw, ov = rw * .32, rh = b.rowH;
      o += `<g id="roll"><g id="rollIn">
        <rect x="${n1(-rw / 2)}" y="${n1(-ov)}" width="${n1(rw)}" height="${n1(rh + ov * 2)}" fill="url(#rollG)" stroke="var(--paper-edge)" stroke-width="${n1(Math.max(1, rw * .04))}"/>
        <rect x="${n1(-rw / 2)}" y="${n1(rh * .42)}" width="${n1(rw)}" height="${n1(rh * .16)}" fill="#e2463e"/>
        <ellipse cx="0" cy="${n1(-ov)}" rx="${n1(rw * .62)}" ry="${n1(rw * .2)}" fill="var(--spool)"/>
        <ellipse cx="0" cy="${n1(rh + ov)}" rx="${n1(rw * .62)}" ry="${n1(rw * .2)}" fill="var(--spool)"/>
      </g></g>`;
      // The end of the tune: a gold seal with a question mark, a star once the song is known.
      const mr = b.medR;
      o += `<g id="medal" transform="translate(${n1(b.medal.x)} ${n1(b.medal.y)})">
        <circle r="${n1(mr)}" fill="url(#goldG)" stroke="var(--gold-3)" stroke-width="${n1(Math.max(1, mr * .1))}"/>
        <circle r="${n1(mr * .74)}" fill="none" stroke="var(--gold-3)" stroke-width="${n1(Math.max(.8, mr * .05))}" opacity=".7"/>
        <text id="medQ" y="${n1(mr * .38)}" text-anchor="middle" font-size="${n1(mr * 1.1)}" font-weight="900" fill="var(--count-ink)" style="font-family:var(--font)">?</text>
        <path id="medS" d="${starPath(0, mr * .04, mr * .62)}" fill="#fff8d6" stroke="var(--gold-3)" stroke-width="${n1(Math.max(.8, mr * .06))}" stroke-linejoin="round" style="display:none"/>
      </g>`;
      o += `</g>`;

      // ---- The box ----
      const Hl = g.Hl, inY = yTop - Dt, side = g.plaque.x - (x0 + Hf * .07) - Hf * .04;
      let liningStars = '';
      const rr = C.rng(5);
      for (let i = 0; i < 9; i++) liningStars += `<path class="twk" style="animation-delay:${(i * .3).toFixed(1)}s" d="${starPath(x0 + Bw * (.12 + .76 * rr()), inY - Hl + Hl * (.12 + .7 * rr()), Math.max(2, Hf * (.035 + .03 * rr())))}" fill="var(--star)"/>`;
      o += `<g id="boxAll" style="transform-origin:${n1(cx)}px ${n1(yBot)}px">
        <ellipse cx="${n1(cx + g.reach * .2)}" cy="${n1(yBot - feet * .3)}" rx="${n1((Bw + g.reach) * .55)}" ry="${n1(Math.max(3, feet * 1.2))}" fill="var(--shadow)"/>
        <g id="lidIn" style="transform-origin:${n1(cx)}px ${n1(inY)}px;transform:scaleY(0)">
          <rect x="${n1(x0 + Bw * .03)}" y="${n1(inY - Hl)}" width="${n1(Bw * .94)}" height="${n1(Hl)}" rx="${n1(Hf * .06)}" fill="url(#lacG)"/>
          <rect x="${n1(x0 + Bw * .065)}" y="${n1(inY - Hl + Bw * .035)}" width="${n1(Bw * .87)}" height="${n1(Math.max(0, Hl - Bw * .05))}" rx="${n1(Hf * .04)}" fill="url(#liningG)" stroke="url(#goldG)" stroke-width="${n1(tr)}"/>
          ${liningStars}
        </g>
        <path id="interior" d="M${n1(x0 + Bw * .035)},${n1(inY)} L${n1(x1 - Bw * .035)},${n1(inY)} L${n1(x1)},${n1(yTop)} L${n1(x0)},${n1(yTop)}Z" fill="var(--inside)" style="display:none"/>
        <g id="jack" style="display:none">
          <path id="spring2" d="" stroke="var(--spring-2)" stroke-width="${n1(Math.max(2.5, Hf * .06))}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
          <path id="spring" d="" stroke="var(--spring)" stroke-width="${n1(Math.max(1.5, Hf * .035))}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
          <g id="charPos"><g class="bob"><g id="charArt">${ART[SONG().art]()}</g></g></g>
        </g>
        <g id="body">
          <rect x="${n1(x0)}" y="${n1(yTop)}" width="${n1(Bw)}" height="${n1(Hf)}" rx="${n1(Hf * .05)}" fill="url(#lacG)"/>
          <rect x="${n1(x0 + Hf * .07)}" y="${n1(yTop + Hf * .08)}" width="${n1(Bw - Hf * .14)}" height="${n1(Hf * .84)}" rx="${n1(Hf * .05)}" fill="none" stroke="url(#goldG)" stroke-width="${n1(tr)}"/>
          ${[[x0, yTop], [x1, yTop], [x0, yFB], [x1, yFB]].map(([x, y]) => `<rect x="${n1(x - Hf * .07)}" y="${n1(y - Hf * .07)}" width="${n1(Hf * .14)}" height="${n1(Hf * .14)}" rx="${n1(Hf * .03)}" fill="url(#goldG)"/>`).join('')}
          <circle cx="${n1(x0 + Bw * .1)}" cy="${n1(yFB + feet * .5)}" r="${n1(feet * .7)}" fill="url(#goldG)"/><circle cx="${n1(x1 - Bw * .1)}" cy="${n1(yFB + feet * .5)}" r="${n1(feet * .7)}" fill="url(#goldG)"/>
          <rect x="${n1(g.plaque.x)}" y="${n1(g.plaque.y)}" width="${n1(g.plaque.w)}" height="${n1(g.plaque.h)}" rx="${n1(g.plaque.h * .22)}" fill="url(#goldG)" stroke="var(--gold-3)" stroke-width="${n1(tr)}"/>
          <rect x="${n1(g.plaque.x + g.plaque.h * .1)}" y="${n1(g.plaque.y + g.plaque.h * .1)}" width="${n1(g.plaque.w - g.plaque.h * .2)}" height="${n1(g.plaque.h * .8)}" rx="${n1(g.plaque.h * .16)}" fill="none" stroke="var(--gold-3)" stroke-width="${n1(Math.max(.8, tr * .5))}" opacity=".6"/>
          <g id="emblem" style="display:none">${beamed(cx, g.plaque.y + g.plaque.h / 2, g.plaque.h * .62, 'var(--count-ink)')}</g>
          ${side > Hf * .22 ? [-1, 1].map(k => beamed(cx + k * (g.plaque.w / 2 + side / 2), g.plaque.y + g.plaque.h / 2, Math.min(side * .62, Hf * .34), 'url(#goldG)', .9)).join('') : ''}
        </g>
        <circle cx="${n1(g.ax)}" cy="${n1(g.ay)}" r="${n1(Hf * .13)}" fill="url(#goldG)" stroke="var(--gold-3)" stroke-width="${n1(tr * .8)}"/>
        <g id="crank" style="transform-origin:${n1(g.ax)}px ${n1(g.ay)}px">
          <rect x="${n1(g.ax - Hf * .04)}" y="${n1(g.ay - Hf * .32)}" width="${n1(Hf * .08)}" height="${n1(Hf * .32)}" rx="${n1(Hf * .04)}" fill="url(#goldG)" stroke="var(--gold-3)" stroke-width="${n1(tr * .6)}"/>
          <circle cx="${n1(g.ax)}" cy="${n1(g.ay - Hf * .32)}" r="${n1(Hf * .1)}" fill="url(#knobG)"/>
          <circle cx="${n1(g.ax - Hf * .03)}" cy="${n1(g.ay - Hf * .35)}" r="${n1(Hf * .03)}" fill="#fff" opacity=".35"/>
        </g>
        <circle cx="${n1(g.ax)}" cy="${n1(g.ay)}" r="${n1(Hf * .045)}" fill="var(--gold-3)"/>
        <g id="gap" style="display:none">
          <rect x="${n1(x0 + Bw * .03)}" y="${n1(yTop - g.lift)}" width="${n1(Bw * .94)}" height="${n1(g.lift + 1)}" fill="var(--gap)"/>
          ${[-1, 1].map(s => `<g class="blink"><ellipse cx="${n1(cx + s * g.lift * .95)}" cy="${n1(yTop - g.lift * .48)}" rx="${n1(g.lift * .36)}" ry="${n1(g.lift * .3)}" fill="#fff"/><circle cx="${n1(cx + s * g.lift * .95 + g.lift * .08)}" cy="${n1(yTop - g.lift * .45)}" r="${n1(g.lift * .17)}" fill="#22193a"/></g>`).join('')}
        </g>
        <g id="slab" style="transform-origin:${n1(cx)}px ${n1(hingeY)}px">
          <path d="M${n1(x0 + Bw * .035)},${n1(hingeY)} L${n1(x1 - Bw * .035)},${n1(hingeY)} L${n1(x1 + Bw * .01)},${n1(hingeY + Dt)} L${n1(x0 - Bw * .01)},${n1(hingeY + Dt)}Z" fill="var(--lac-top)"/>
          <path d="M${n1(x0 + Bw * .08)},${n1(hingeY + Dt * .5)} L${n1(x1 - Bw * .08)},${n1(hingeY + Dt * .5)}" stroke="url(#goldG)" stroke-width="${n1(tr)}" opacity=".8"/>
          <rect x="${n1(x0 - Bw * .01)}" y="${n1(hingeY + Dt)}" width="${n1(Bw * 1.02)}" height="${n1(Lb)}" rx="${n1(Hf * .04)}" fill="url(#lacG)"/>
          <rect x="${n1(x0 - Bw * .01)}" y="${n1(yTop - tr)}" width="${n1(Bw * 1.02)}" height="${n1(tr)}" fill="url(#goldG)"/>
          <rect x="${n1(cx - Bw * .045)}" y="${n1(yTop - Lb * .5)}" width="${n1(Bw * .09)}" height="${n1(Lb * .8)}" rx="${n1(Lb * .18)}" fill="url(#goldG)" stroke="var(--gold-3)" stroke-width="${n1(tr * .6)}"/>
        </g>
      </g>
      <g id="fx"></g>`;
      svg.setAttribute('viewBox', `0 0 ${g.w} ${g.h}`);
      svg.innerHTML = o;
      const sc = g.charH / 128;
      $('charArt').setAttribute('transform', `scale(${sc.toFixed(4)})`);
      crank(crankDeg);
    }

    // ---- Small setters ----
    const beadEl = i => svg.querySelector(`.bead[data-i="${i}"]`);
    const waapi = a => !(window.CSSAnimation && a instanceof CSSAnimation) && !(window.CSSTransition && a instanceof CSSTransition);
    function showBead(i, on, popIn) {
      const e = beadEl(i); if (!e) return;
      const was = e.style.display !== 'none';
      if (on === was) return;
      e.style.display = on ? '' : 'none';
      const bi = e.firstElementChild;
      bi.getAnimations().forEach(a => a.cancel());
      if (on && popIn && !S.rm) bi.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.28)', offset: .6 }, { transform: 'scale(1)' }], { duration: 340, easing: 'ease-out' });
    }
    function setShown(n) { P.notes.forEach(note => showBead(note.i, note.i < n, false)); }
    function crank(deg) { crankDeg = deg; const c = $('crank'); if (c) c.style.transform = `rotate(${deg.toFixed(1)}deg)`; }
    function setJack(len) {
      const sd = springD(len);
      $('spring').setAttribute('d', sd); $('spring2').setAttribute('d', sd);
      const sc = G.charH / 128;
      $('charPos').setAttribute('transform', `translate(${n1(G.cx)} ${n1(G.jBase - len - 60 * sc)})`);
    }
    function placeRoll() {
      const r = L.rows[rollPos.r];
      const done = (r.t0 + (rollPos.x - r.x0) / L.beatW) / P.beats;
      const kx = .4 + .6 * (1 - clamp(done, 0, 1));
      $('roll').setAttribute('transform', `translate(${n1(rollPos.x)} ${n1(r.y)})`);
      $('rollIn').setAttribute('transform', `scale(${kx.toFixed(3)} 1)`);
      L.rows.forEach((row, j) => {
        const wdt = j < rollPos.r ? row.x1 - row.x0 + 4 : j === rollPos.r ? Math.max(0, rollPos.x - row.x0 + 2) : 0;
        $('rv' + j).setAttribute('width', n1(wdt));
      });
    }
    function revealUpTo(n) {
      for (let i = 0; i < n; i++) {
        const note = P.notes[i];
        if (note.row < rollPos.r || (note.row === rollPos.r && note.x0 + L.gp <= rollPos.x)) showBead(i, true, true);
      }
    }
    function setPeek(on) {
      on = on && !isOpen;
      $('gap').style.display = on ? '' : 'none';
      const slab = $('slab');
      slab.getAnimations().filter(waapi).forEach(a => a.cancel());
      slab.style.transform = on ? `translateY(${n1(-G.lift)}px)` : '';
    }
    function setOpen(on) {
      isOpen = on;
      if (springTw) { springTw.cancel(); springTw = null; }
      ['slab', 'lidIn', 'jack', 'boxAll', 'charPos'].forEach(id => $(id).getAnimations().filter(waapi).forEach(a => a.cancel()));
      const slab = $('slab');
      slab.style.display = on ? 'none' : '';
      slab.style.transform = '';
      $('lidIn').style.transform = on ? 'scaleY(1)' : 'scaleY(0)';
      $('interior').style.display = on ? '' : 'none';
      $('jack').style.display = on ? '' : 'none';
      setJack(on ? G.Lup : G.Ldown);
      $('strip').classList.toggle('dim', on);
      $('medQ').style.display = on ? 'none' : '';
      $('medS').style.display = on ? '' : 'none';
      $('fx').innerHTML = '';
      if (on) $('gap').style.display = 'none';
    }

    // ---- Words on the window ----
    function syncText() {
      const atGoal = S.count === S.goal && S.goal > 0, g = G;
      countEl.hidden = atGoal;
      $('emblem').style.display = atGoal ? '' : 'none';
      Object.assign(countEl.style, { left: n1(g.plaque.x + g.plaque.h * .14) + 'px', top: n1(g.plaque.y) + 'px', width: n1(g.plaque.w - g.plaque.h * .28) + 'px', height: n1(g.plaque.h) + 'px' });
      countEl.textContent = t('of', { n: S.count, goal: S.goal });
      if (!atGoal) C.fit(countEl, g.plaque.h * .7, 9);
      const left = g.pad, right = g.pad;
      promptEl.hidden = isOpen || !g.bannerH;
      Object.assign(promptEl.style, { left: left + 'px', width: (g.w - left - right) + 'px', top: g.pad + 'px', height: g.bannerH + 'px' });
      promptEl.textContent = t('musicBox.guess');
      if (!promptEl.hidden) C.fit(promptEl, g.bannerH * .74, 9);
      titleEl.hidden = !isOpen;
      Object.assign(titleEl.style, { left: left + 'px', width: (g.w - left - right) + 'px', top: g.titleTop + 'px', height: g.titleH + 'px' });
      const name = t('musicBox.song.' + cur);
      titleSpan.textContent = naming ? name : C.reward();
      if (titleEl.hidden) { C.banner(false); return; }
      const small = C.fit(titleEl, g.titleH * .62, 9) < 11 && !naming;
      if (small) { titleSpan.textContent = name; C.fit(titleEl, g.titleH * .62, 9); }
      C.banner(small);
    }
    function showTitle() { syncText(); titleEl.classList.remove('show'); void titleEl.offsetWidth; titleEl.classList.add('show'); }

    // ---- Sound: a music box comb, made by the browser. Quiet between taps. ----
    function tine(f, at, vol) {
      [[1, 1, 1.4], [2.01, .26, .5], [5.4, .09, .09]].forEach(([mm, k, d]) => { const v = C.snd.tone({ f: f * mm, dur: d, vol: vol * k, attack: .002, at }); if (v) voices.push(v); });
    }
    const click = at => C.snd.noise({ freq: 3400, q: 3, dur: .022, vol: .045, at });
    const punch = () => { C.snd.noise({ freq: 1500, q: 1.1, dur: .05, vol: .05 }); C.snd.tone({ f: 260, f2: 150, dur: .06, vol: .04 }); };
    function chime(at = 0) { [1, 1.26, 1.5, 2].forEach((m, i) => C.snd.bell(SONG().tonic * m, { at: at + i * .1, vol: .045, dur: 1.4 })); }
    function boing() { C.snd.tone({ f: 170, f2: 520, glide: .09, dur: .5, type: 'triangle', vol: .08 }); C.snd.tone({ f: 520, f2: 300, dur: .35, type: 'sine', vol: .04, at: .12 }); C.snd.noise({ freq: 900, q: .9, dur: .1, vol: .04 }); }
    function stopPlay() {
      ptok++; playing = false;
      timers.forEach(clearTimeout); timers = [];
      const c = C.snd.ctx;
      if (c) voices.forEach(v => { try { const now = c.currentTime; v.g.gain.cancelScheduledValues(now); v.g.gain.setValueAtTime(Math.max(.0001, v.g.gain.value), now); v.g.gain.exponentialRampToValueAtTime(.0001, now + .04); v.osc.stop(now + .06); } catch (e) { /* already stopped */ } });
      voices = [];
      if (crankTw) { crankTw.cancel(); crankTw = null; }
      hideBall();
    }
    // Plays notes i0..i1-1. The pegs light in time, so the tune shows with the sound off too. Returns its length in ms.
    function playSeq(i0, i1, o = {}) {
      const my = ptok, beat = SONG().beat / (o.speed || 1), delay = o.delay || 0;
      let tt = 0;
      for (let i = i0; i < i1; i++) {
        const n = P.notes[i], at = delay / 1000 + tt;
        tine(freq(n.deg), at, i >= (o.fresh ?? 0) ? .1 : .07);
        if (o.flash && !S.rm) timers.push(setTimeout(() => { if (my === ptok) flash(i, o.floaty); }, at * 1000));
        tt += n.b * beat;
      }
      if (o.flash && !S.rm) timers.push(setTimeout(() => { if (my === ptok) hideBall(); }, delay + tt * 1000 + 200));
      return delay + tt * 1000;
    }
    // A gold ball hops from peg to peg as the tune plays, so the class can follow it and sing along.
    let ballAt = null;
    function ballTo(i) {
      const n = P.notes[i], b = $('ball'); if (!b) return;
      const r = L.ballR, x = n1((n.x0 + n.x1) / 2), y = n1(n.yc - L.beadH / 2 - r * 1.3);
      const from = ballAt || { x: n1(x - L.beatW * .6), y: n1(y - r * 2) };
      const top = n1(Math.max(r + 2, Math.min(from.y, y) - Math.max(L.laneH * 1.2, r * 2.6)));
      b.style.display = '';
      b.getAnimations().forEach(a => a.cancel());
      b.animate([{ transform: `translate(${from.x}px, ${from.y}px)` }, { transform: `translate(${n1((from.x + x) / 2)}px, ${top}px)`, offset: .5 }, { transform: `translate(${x}px, ${y}px)` }],
        { duration: 160, easing: 'ease-in-out', fill: 'forwards' });
      ballAt = { x, y };
    }
    function hideBall() { const b = $('ball'); if (!b) return; b.getAnimations().forEach(a => a.cancel()); b.style.display = 'none'; ballAt = null; }
    function flash(i, floaty) {
      const e = beadEl(i); if (!e || e.style.display === 'none') return;
      ballTo(i);
      const bi = e.firstElementChild, fl = bi.querySelector('.fl');
      bi.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)', offset: .35 }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' });
      fl.animate([{ opacity: 0 }, { opacity: .7, offset: .3 }, { opacity: 0 }], { duration: 300 });
      if (floaty) {
        const n = P.notes[i], col = COL[((n.deg % 7) + 7) % 7][0], r = clamp(G.Hf * .06, 3, 14);
        const fx = $('fx'), x = G.cx + (C.rng(i * 31 + 7)() - .5) * G.Bw * .7;
        fx.insertAdjacentHTML('beforeend', noteGlyph(0, 0, r, col));
        const gl = fx.lastElementChild;
        const a = gl.animate([{ transform: `translate(${n1(x)}px, ${n1(G.hingeY)}px) scale(.4)`, opacity: 0 }, { transform: `translate(${n1(x)}px, ${n1(G.hingeY - G.Hf * .3)}px) scale(1)`, opacity: 1, offset: .25 }, { transform: `translate(${n1(x + (i % 2 ? 1 : -1) * G.Hf * .2)}px, ${n1(G.hingeY - G.Hf * .9)}px) scale(1)`, opacity: 0 }], { duration: 1100, easing: 'ease-out' });
        a.onfinish = a.oncancel = () => gl.remove();
        $('boxAll').animate([{ transform: 'scale(1, 1)' }, { transform: 'scale(1.015, .975)', offset: .3 }, { transform: 'scale(1, 1)' }], { duration: 220 });
      }
    }
    // The goal plays the tune from the top, up to about six seconds.
    function goalPlan() {
      const beat = SONG().beat, ns = P.notes, limit = 6.2;
      const total = P.beats * beat, speed = clamp(total / limit, 1, 1.3);
      let n = ns.length;
      if (total / speed > limit) {
        let tt = 0, lastEnd = 0;
        for (let i = 0; i < ns.length; i++) { tt += ns[i].b * beat / speed; if (tt > limit) break; if (i === ns.length - 1 || ns[i + 1].ph !== ns[i].ph) lastEnd = i + 1; }
        const first = ns.findIndex(x => x.ph !== ns[0].ph);
        n = Math.max(lastEnd, first > 0 ? first : ns.length);
      }
      let ms = 0;
      for (let i = 0; i < n; i++) ms += ns[i].b * beat / speed * 1000;
      return { n, speed, ms };
    }

    // ---- Motion ----
    function moveRoll(n, fwd) {
      if (rollTw) { rollTw.cancel(); rollTw = null; }
      const to = posOf(n);
      for (let i = n; i < P.notes.length; i++) showBead(i, false);
      if (S.rm) { rollPos = to; placeRoll(); setShown(n); return 0; }
      if (to.r !== rollPos.r) {
        rollPos = { r: to.r, x: fwd ? L.rows[to.r].x0 : L.rows[to.r].x1 };
        placeRoll();
        for (let i = 0; i < n; i++) if (P.notes[i].row < to.r) showBead(i, true, true);
      }
      const xa = rollPos.x, dist = Math.abs(to.x - xa);
      const dur = clamp(260 + dist / L.rowW * 700, 300, 680);
      rollTw = C.tween(dur, e => { rollPos.x = xa + (to.x - xa) * e; placeRoll(); revealUpTo(n); });
      rollTw.then(done => { if (done) { rollPos = to; placeRoll(); P.notes.forEach(note => { if (note.i < n) showBead(note.i, true, false); }); } });
      return dur;
    }
    // The crank turns whole turns, so it always comes to rest upright.
    function turnCrank(turns, dur, e = C.ease.out) {
      if (crankTw) crankTw.cancel();
      const a = crankDeg, to = Math.round(a / 360 + turns) * 360;
      crankTw = C.tween(dur, k => crank(a + (to - a) * k), e);
      return crankTw;
    }
    function hop(k = .05) { $('boxAll').animate([{ transform: 'translateY(0)' }, { transform: `translateY(${n1(-G.Hf * k)}px)`, offset: .35 }, { transform: 'translateY(0)' }], { duration: 300, easing: 'ease-out' }); }
    function wobble() {
      if (S.rm) return;
      $('boxAll').animate([0, -1.6, 1.4, -.8, 0].map(d => ({ transform: `rotate(${d}deg)` })), { duration: 520, easing: 'ease-in-out' });
      $('slab').animate([{ transform: `translateY(${n1(-G.lift)}px)` }, { transform: `translateY(${n1(-G.lift * 1.7)}px)`, offset: .3 }, { transform: `translateY(${n1(-G.lift)}px)` }], { duration: 420, easing: 'ease-out' });
    }
    function shiver() {
      clearInterval(shiverT);
      if (!oneLeft() || S.rm || isOpen) return;
      shiverT = setInterval(() => { if (S.rm || !oneLeft() || isOpen) return clearInterval(shiverT); wobble(); }, 3400);
    }
    function burst() {
      if (S.rm) return;
      const fx = $('fx'), r = C.rng(P.notes.length * 13 + ORDER.indexOf(cur)), size = clamp(G.Hf * .09, 4, 18);
      for (let i = 0; i < 16; i++) {
        const col = COL[i % 7][0];
        fx.insertAdjacentHTML('beforeend', noteGlyph(0, 0, size * (.7 + r() * .6), col));
        const gl = fx.lastElementChild, ang = -Math.PI * (.08 + .84 * (i / 15)) + (r() - .5) * .2, dist = G.Bw * (.45 + r() * .5);
        const x0 = G.cx, y0 = G.hingeY, x1 = x0 + Math.cos(ang) * dist, y1 = y0 + Math.sin(ang) * dist * .8;
        const a = gl.animate([{ transform: `translate(${n1(x0)}px, ${n1(y0)}px) rotate(0deg) scale(.3)`, opacity: 1 }, { transform: `translate(${n1(x1)}px, ${n1(y1)}px) rotate(${(r() - .5) * 120}deg) scale(1)`, opacity: 1, offset: .55 }, { transform: `translate(${n1(x1)}px, ${n1(y1 + G.Hf * .5)}px) rotate(${(r() - .5) * 200}deg) scale(.9)`, opacity: 0 }], { duration: 1300 + r() * 300, easing: 'cubic-bezier(.2,.7,.4,1)' });
        a.onfinish = a.oncancel = () => gl.remove();
      }
    }
    const elastic = k => k >= 1 ? 1 : 1 - Math.pow(2, -8 * k) * Math.cos(k * Math.PI * 3.6);
    // Pop: the lid flies open and the answer springs out.
    function popOut() {
      isOpen = true;
      const g0 = C.gen(), slab = $('slab'), lidIn = $('lidIn');
      $('gap').style.display = 'none';
      slab.getAnimations().filter(waapi).forEach(a => a.cancel());
      slab.style.transform = '';
      slab.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], { duration: 130, easing: 'ease-in', fill: 'forwards' }).finished.then(() => { if (g0 === C.gen() && isOpen) slab.style.display = 'none'; }).catch(() => {});
      lidIn.style.transform = 'scaleY(1)';
      lidIn.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1.07)', offset: .7 }, { transform: 'scaleY(1)' }], { duration: 400, delay: 90, easing: 'ease-out', fill: 'backwards' });
      $('interior').style.display = '';
      $('jack').style.display = '';
      setJack(G.Ldown);
      springTw = C.tween(1000, e => setJack(G.Ldown + (G.Lup - G.Ldown) * e), elastic);
      $('strip').classList.add('dim');
      $('medQ').style.display = 'none'; $('medS').style.display = '';
      burst();
      boing(); chime(.25);
      naming = true; showTitle();
    }

    // ---- Steps ----
    function stepTo(from, to) {
      const nTo = shownAt(to), nFrom = shownAt(from);
      syncText(); setPeek(oneLeft()); shiver();
      if (to > from) {
        const d = moveRoll(nTo, true);
        punch();
        let rd = 0;
        if (C.opt('play')) {
          const last = P.notes[nTo - 1];
          let i0 = nTo - 1;
          while (i0 > 0 && P.notes[i0 - 1].ph === last.ph) i0--;
          i0 = Math.max(i0, nTo - 9);
          rd = playSeq(i0, nTo, { delay: S.rm ? 0 : d, speed: 1.1, fresh: nFrom, flash: true });
        }
        if (!S.rm) { turnCrank(1, 460); hop(); }
        C.busy(Math.max(d, rd) + 80);
      } else {
        const d = moveRoll(nTo, false);
        C.snd.tone({ f: 620, f2: 380, dur: .12, vol: .04 });
        if (!S.rm) turnCrank(-1, 420);
        C.busy(d + 80);
      }
    }
    async function finale() {
      const gen0 = C.gen(), my = ++finTok, nTo = P.notes.length, gp = goalPlan();
      const off = () => gen0 !== C.gen() || my !== finTok;
      clearInterval(shiverT);
      syncText();
      if (S.rm) {
        setPeek(false); moveRoll(nTo, true); setOpen(true);
        naming = true; syncText();
        chime(playSeq(0, gp.n, { speed: gp.speed }) / 1000 + .1);
        await sleep(2000); if (off()) return;
        naming = false; syncText();
        C.showAgain(0);
        return;
      }
      C.busy(700 + 1000 + gp.ms + 2400);
      setPeek(false);
      const d = moveRoll(nTo, true); punch(); turnCrank(1, 460);
      await sleep(d + 60); if (off()) return;
      // Wind it up: two turns of the crank, click, click, click.
      turnCrank(2, 900, C.ease.inOut);
      for (let i = 0; i < 12; i++) click(i * .075);
      await sleep(960); if (off()) return;
      playing = true;
      playSeq(0, gp.n, { speed: gp.speed, flash: true, floaty: true });
      turnCrank(Math.max(1, Math.round(gp.ms / 1300)), gp.ms, C.ease.lin);
      await sleep(gp.ms + 150); if (off()) return;
      playing = false;
      popOut();
      await sleep(1900); if (off()) return;
      naming = false; showTitle();
      C.showAgain(300);
    }
    function replay() {
      if (playing) return;
      const gp = goalPlan(), my = ++ptok;
      playing = true;
      $('strip').classList.remove('dim');
      const ms = playSeq(0, gp.n, { speed: gp.speed, flash: true, floaty: false });
      timers.push(setTimeout(() => { if (my === ptok && isOpen) $('strip').classList.add('dim'); }, ms + 150));
      if (!S.rm) {
        turnCrank(Math.max(1, Math.round(ms / 1300)), ms, C.ease.lin);
        const jack = $('jack');
        jack.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${n1(-G.Hf * .12)}px)`, offset: .3 }, { transform: 'translateY(0)' }], { duration: 420, easing: 'ease-out' });
      }
      C.busy(ms + 100);
      timers.push(setTimeout(() => { if (my === ptok) playing = false; }, ms + 100));
    }

    function rebuild() { P = plan(); L = lay(); build(); }
    function drawStatic() {
      if (!P || P.goal !== S.goal || P.song !== cur || !L) rebuild();
      finTok++; naming = false;
      stopPlay();
      if (rollTw) { rollTw.cancel(); rollTw = null; }
      crank(0);
      const n = shownAt(S.count);
      setOpen(S.count === S.goal && S.goal > 0);
      setShown(n);
      rollPos = posOf(n); placeRoll();
      setPeek(oneLeft());
      syncText();
      shiver();
      if (S.count === S.goal) C.showAgain(0);
    }

    // ---- Layout ----
    function layout(w, hh) {
      G = geometry(w, hh);
      rebuild();
      drawStatic();
    }

    return {
      round() { cur = C.pick('song', ORDER); },
      layout,
      // (The answer springs up in the middle, so a long reward goes over the box.)
      rewardBox: (w, h) => ({ x: w * .05, y: h, w: w * .9, h: 0 }),
      render(o) {
        if (o.reason === 'again') {
          stopPlay(); clearInterval(shiverT);
          isOpen = false; crankDeg = 0;
          rebuild(); drawStatic();
          if (!S.rm) {
            $('strip').animate([{ opacity: 0, transform: `translateX(${n1(-G.w * .04)}px)` }, { opacity: 1, transform: 'none' }], { duration: 480, easing: 'ease-out' });
            hop(.08);
            C.snd.tone({ f: 200, f2: 120, dur: .12, vol: .06 }); C.snd.noise({ freq: 700, q: .8, dur: .1, vol: .04 });
            C.busy(520);
          }
          return;
        }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        stopPlay(); naming = false;
        if (o.dir > 0 && o.to === S.goal) { finale(); return; }
        if (o.dir < 0 && o.from === S.goal) setOpen(false);
        stepTo(o.from, o.to);
      },
      bump(dir) { if (dir > 0 && isOpen) replay(); },
      motion() { drawStatic(); },
      state() {
        return { song: cur, notes: P ? P.notes.length : 0, shown: [...svg.querySelectorAll('.bead')].filter(e => e.style.display !== 'none').length, open: isOpen, playing };
      }
    };
  }
});
