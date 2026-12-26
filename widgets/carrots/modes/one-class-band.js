/*
 * One-class band.
 * A little theater stage with empty chairs on risers and an empty podium. Each tap, one animal musician walks in
 * from the wings, sits, and plays one bar of its part: an octopus on drums, a fox on trumpet, an elephant on tuba,
 * a frog on banjo, a bear on xylophone, a bunny on flute, a cow on cowbell, and a duck on kazoo. Bigger goals bring
 * more players to the same parts, so the band is the size of the class.
 * Every player throws colored notes in time and bounces on its beat, so the music shows with the sound off.
 * One step before the goal, the conductor peeks out from behind the curtain. At the goal the tiny mouse conductor
 * runs to the podium, taps twice, and the whole band plays the song together. Ta-da. The curtains close, the
 * audience claps, and they open on the band taking a bow, with roses on the stage and the finish line on a banner.
 * The song is written once, as four chords and a tune. Every part is made from it, so any mix of players fits.
 * Between taps the stage is quiet.
 */
Carrots.mode({
  key: 'one-class-band',
  again: 'oneClassBand.again',
  css: `
    /* ---- One-class band ---- */
    :root {
      --wall-1: #fbefdf; --wall-2: #f1dcc3; --curt: #d23c49; --curt-2: #a32835; --curt-3: #ea6672; --gold: #f2b431; --gold-2: #c18612;
      --floor: #e0aa6f; --floor-line: rgba(110, 62, 25, .2); --edge: #8e5a2c; --riser: #c99059; --riser-top: #ebbd88; --riser-line: rgba(100, 55, 20, .28);
      --chair: #9c6b40; --chair-2: #7b4f2b; --pod: #8b5a32; --pod-2: #6c4223;
      --sign-bg: #fff8ea; --sign-line: #9c6b40; --sign-text: #5a3412; --rope: #9c7b55; --shadow-ink: rgba(80, 40, 10, .18);
      --aud: #6b5560; --aud-2: #574450; --spot: #fff3c2; --spot-o: .75; --note-line: rgba(255, 255, 255, .85);
      --ban-1: #e2424f; --ban-2: #b52b39; --ban-text: #fff8e7; --ban-line: #f2b431;
      --bub-bg: #ffffff; --bub-fg: #2b2233; --bub-line: #dcc8b5;
    }
    :root[data-dark="1"] {
      --wall-1: #262c42; --wall-2: #1b2032; --curt: #a8222f; --curt-2: #771622; --curt-3: #c6404d; --gold: #e3a62b; --gold-2: #a3720d;
      --floor: #7a522f; --floor-line: rgba(0, 0, 0, .28); --edge: #3b2414; --riser: #6e4929; --riser-top: #93683d; --riser-line: rgba(0, 0, 0, .32);
      --chair: #b0804f; --chair-2: #8a5c31; --pod: #a0703f; --pod-2: #7a4f28;
      --sign-bg: #3b2b1d; --sign-line: #c99a57; --sign-text: #ffe8c0; --rope: #b08a5a; --shadow-ink: rgba(0, 0, 0, .4);
      --aud: #0f111a; --aud-2: #07080d; --spot: #ffe39a; --spot-o: .3; --note-line: rgba(0, 0, 0, .55);
      --ban-1: #c4303e; --ban-2: #8f1f2c; --ban-text: #fff3d6; --ban-line: #e3a62b;
      --bub-bg: #2e2b3b; --bub-fg: #ffffff; --bub-line: #534d68;
    }
    #win { background: repeating-linear-gradient(90deg, var(--wall-1) 0, var(--wall-2) calc(var(--pleat, 40px) * .5), var(--wall-1) var(--pleat, 40px)); }
    #stage { position: absolute; inset: 0; width: 100%; height: 100%; display: block; overflow: hidden; }
    #sign {
      position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center; pointer-events: none;
      background: var(--sign-bg); border: 2px solid var(--sign-line); border-radius: 12px; box-shadow: 0 3px 0 var(--shadow-ink);
    }
    #count {
      box-sizing: border-box; width: 100%; height: 100%; padding: 0 .3em; display: flex; align-items: center; justify-content: center;
      white-space: nowrap; overflow: hidden; font-weight: 850; color: var(--sign-text); font-variant-numeric: tabular-nums; line-height: 1;
    }
    #sign.tick { animation: tick .45s cubic-bezier(.2, .9, .3, 1.3); }
    @keyframes tick { 0% { transform: rotate(0); } 30% { transform: rotate(-4deg); } 60% { transform: rotate(3deg); } 100% { transform: none; } }
    #banner {
      position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center; pointer-events: none;
      background: linear-gradient(180deg, var(--ban-1), var(--ban-2)); border: 3px solid var(--ban-line); border-radius: 10px;
      box-shadow: 0 4px 0 var(--shadow-ink); transform-origin: 50% 0;
    }
    #bname {
      box-sizing: border-box; width: 100%; height: 100%; padding: 0 .35em; display: flex; align-items: center; justify-content: center;
      white-space: nowrap; overflow: hidden; color: var(--ban-text); font-family: var(--font); font-weight: 700; font-style: italic; line-height: 1;
      text-shadow: 0 2px 0 rgba(0, 0, 0, .25);
    }
    #bname.wrap { white-space: normal; text-align: center; line-height: 1.04; overflow-wrap: break-word; }
    #banner.unfurl { animation: unfurl .6s cubic-bezier(.2, .9, .3, 1.15) both; }
    @keyframes unfurl { from { transform: scaleY(0); opacity: 0; } to { transform: none; opacity: 1; } }
    #sign[hidden], #banner[hidden], #bubble[hidden] { display: none; }
    #bubble {
      position: absolute; box-sizing: border-box; pointer-events: none; white-space: nowrap; overflow: hidden; line-height: 1.2;
      padding: .18em .55em; border-radius: .8em; background: var(--bub-bg); color: var(--bub-fg); border: 2px solid var(--bub-line);
      font-weight: 800; box-shadow: 0 3px 10px rgba(0, 0, 0, .14);
    }
    #bubble.show { animation: bub .4s cubic-bezier(.2, .9, .3, 1.4); }
    @keyframes bub { from { transform: scale(.5); opacity: 0; } to { transform: none; opacity: 1; } }
  
    .br { transform-box: fill-box; transform-origin: 50% 100%; animation: breathe 3.4s ease-in-out infinite alternate; }
    @keyframes breathe { from { transform: scale(1, 1); } to { transform: scale(1.012, .985); } }
    .eye { transform-box: fill-box; transform-origin: center; animation: blink 5.6s infinite; }
    @keyframes blink { 0%, 94%, 100% { transform: scaleY(1); } 97% { transform: scaleY(.12); } }
    .peekA { transform-box: fill-box; animation: peek 3.6s ease-in-out infinite; }
    @keyframes peek { 0%, 100% { transform: translateX(0); } 40%, 60% { transform: translateX(-28%); } }
    .lamp { transition: opacity .4s; }
    #win.lit .lamp { opacity: 1 !important; }
    .fan { transform-box: fill-box; transform-origin: 50% 100%; }
    .fan .arms { opacity: 0; }
    #aud.cheer .fan .arms { opacity: 1; }
    #aud.cheer .fan { animation: cheer .42s ease-in-out infinite alternate; }
    #aud.groove .fan { animation: bobfan var(--beat, .5s) ease-in-out infinite alternate; }
    @keyframes cheer { from { transform: translateY(0); } to { transform: translateY(-14%); } }
    @keyframes bobfan { from { transform: translateY(0); } to { transform: translateY(-7%); } }
    body.rm .br, body.rm .eye, body.rm .peekA, body.rm #aud .fan, body.rm #sign.tick, body.rm #banner.unfurl, body.rm #bubble.show { animation: none !important; }
    body.rm .lamp { transition: none; }
  `,
  html: `
    <svg id="stage" aria-hidden="true"></svg>
    <div id="sign"><div id="count"></div></div>
    <div id="banner" hidden><div id="bname"></div></div>
    <div id="bubble" hidden></div>
  `,
  start(C) {
    'use strict';
    const { S, t, h, s: sv, clamp, sleep } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('stage'), sign = $('sign'), countEl = $('count'), banner = $('banner'), bname = $('bname'), bubble = $('bubble');
    const n1 = v => Math.round(v * 10) / 10;
    const INK = '#1d1b2b';

    // ---- The band: who plays what, in the order they arrive ----
    const ORDER = ['drums', 'trumpet', 'tuba', 'banjo', 'xylo', 'flute', 'cowbell', 'kazoo'];
    const FIRST = { drums: 'octopus', trumpet: 'fox', tuba: 'elephant', banjo: 'frog', xylo: 'bear', flute: 'bunny', cowbell: 'cow', kazoo: 'duck' };
    const MORE = ['panda', 'lion', 'pig', 'sheep', 'cow', 'bear', 'frog', 'fox', 'bunny', 'duck', 'elephant', 'octopus'];
    const instOf = i => ORDER[i % ORDER.length];
    const speciesOf = i => i < ORDER.length ? FIRST[ORDER[i]] : MORE[(i - ORDER.length) % MORE.length];
    const NOTE_COL = { drums: '#e5484d', trumpet: '#f29f05', tuba: '#9b6cf0', banjo: '#1fa463', xylo: '#0ea5c6', flute: '#3b82f6', cowbell: '#ec4899', kazoo: '#65a30d' };

    // ---- The animals. Drawn around their feet at (0, 0), facing the class; a seat is 100 wide and 124 tall. ----
    const SP = {
      octopus: { col: '#a874e0', ln: '#6e3fb0', belly: '#d6b8f8', mouth: [0, -64] },
      elephant: { col: '#a8b5c5', ln: '#6c7c90', belly: '#cfd8e3', mouth: [13, -57] },
      bear: { col: '#bb8650', ln: '#7d5532', belly: '#efcd9d', mouth: [0, -70] },
      frog: { col: '#5fbe5c', ln: '#3a8c3a', belly: '#d2f1ae', mouth: [0, -75] },
      fox: { col: '#f28b3a', ln: '#b75a16', belly: '#fff3e3', mouth: [0, -71] },
      bunny: { col: '#f1e9f3', ln: '#9f8ea6', belly: '#ffffff', mouth: [0, -71] },
      duck: { col: '#ffd84a', ln: '#c99500', belly: '#fff4bd', mouth: [0, -76] },
      cow: { col: '#fbfaf6', ln: '#9d968e', belly: '#ffffff', mouth: [0, -68] },
      panda: { col: '#fafaf8', ln: '#9a9a9a', belly: '#ffffff', arm: '#2a2a2e', feet: '#2a2a2e', mouth: [0, -72] },
      pig: { col: '#ffb5c5', ln: '#d77790', belly: '#ffd6df', mouth: [0, -68] },
      lion: { col: '#f6c552', ln: '#c38a1c', belly: '#fde9b6', mouth: [0, -71] },
      sheep: { col: '#f7f4ef', ln: '#aea597', belly: '#ffffff', arm: '#4b4541', feet: '#4b4541', mouth: [0, -70] }
    };
    const eye = (x, y, r = 1) => `<g class="eye"><ellipse cx="${x}" cy="${y}" rx="${n1(4.5 * r)}" ry="${n1(5.9 * r)}" fill="${INK}"/><circle cx="${n1(x + 1.5 * r)}" cy="${n1(y - 2.2 * r)}" r="${n1(1.8 * r)}" fill="#fff"/></g>`;
    const lightEye = (x, y) => `<g class="eye"><circle cx="${x}" cy="${y}" r="4.4" fill="#fff"/><circle cx="${x + .6}" cy="${y + .6}" r="2.5" fill="${INK}"/></g>`;
    const joy = (x, y, c = INK) => `<path d="M${x - 5},${y + 1.5} Q${x},${y - 5.5} ${x + 5},${y + 1.5}" stroke="${c}" stroke-width="2.8" fill="none" stroke-linecap="round"/>`;
    const eyes = (dx, y, hp, light) => hp ? joy(-dx, y, light ? '#fff' : INK) + joy(dx, y, light ? '#fff' : INK) : light ? lightEye(-dx, y) + lightEye(dx, y) : eye(-dx, y) + eye(dx, y);
    const cheeks = (dx, y) => `<ellipse cx="${-dx}" cy="${y}" rx="5.5" ry="3.6" fill="#ff8fa8" opacity=".55"/><ellipse cx="${dx}" cy="${y}" rx="5.5" ry="3.6" fill="#ff8fa8" opacity=".55"/>`;
    const smile = (y, w = 4.5, c = INK) => `<path d="M${-w},${y} Q0,${n1(y + w * .8)} ${w},${y}" stroke="${c}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    const ball = (x, y, r, f, l, wd = 1.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${l ? ` stroke="${l}" stroke-width="${wd}"` : ''}/>`;
    const oval = (x, y, rx, ry, f, l, rot) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"${l ? ` stroke="${l}" stroke-width="1.6"` : ''}${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}/>`;
    const mirror = str => str + `<g transform="scale(-1 1)">${str}</g>`;
    const headC = (p, r = 26, cy = -86) => ball(0, cy, r, p.col, p.ln);

    const HEAD = {
      bear: (p, hp) => mirror(ball(-19, -105, 9.5, p.col, p.ln) + ball(-19, -105, 5, p.belly)) + headC(p) + oval(0, -76, 11.5, 8.5, p.belly) +
        oval(0, -80, 4.6, 3.2, '#3b2616') + `<path d="M-4,-74 Q0,-71 4,-74" stroke="#3b2616" stroke-width="2" fill="none" stroke-linecap="round"/>` + eyes(10, -90, hp) + cheeks(17, -80),
      frog: (p, hp) => mirror(ball(-14, -102, 11.5, p.col, p.ln)) + oval(0, -84, 31, 23, p.col, p.ln) +
        (hp ? joy(-14, -102) + joy(14, -102) : mirror(ball(-14, -103, 7.8, '#fff')) + `<g class="eye">${oval(-14, -102, 4, 5, INK)}${oval(14, -102, 4, 5, INK)}${ball(-12.6, -104, 1.6, '#fff')}${ball(15.4, -104, 1.6, '#fff')}</g>`) +
        `<path d="M-17,-81 Q0,-67 17,-81" stroke="${p.ln}" stroke-width="2.6" fill="none" stroke-linecap="round"/>` + ball(-3.5, -89, 1.2, p.ln) + ball(3.5, -89, 1.2, p.ln) + cheeks(22, -79),
      fox: (p, hp) => mirror(`<path d="M-25,-94 L-27,-124 L-8,-108 Z" fill="${p.col}" stroke="${p.ln}" stroke-width="1.6" stroke-linejoin="round"/><path d="M-22,-100 L-24,-117 L-13,-108 Z" fill="#4a3127"/>`) + headC(p) +
        `<path d="M-26,-86 Q-18,-65 0,-69 Q18,-65 26,-86 Q14,-79 0,-80 Q-14,-79 -26,-86 Z" fill="${p.belly}"/>` + oval(0, -78, 4.4, 3.2, INK) +
        `<path d="M-4,-73 Q0,-70 4,-73" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>` + eyes(10, -91, hp),
      bunny: (p, hp) => mirror(oval(-10, -113, 7.5, 18, p.col, p.ln, -8) + oval(-10, -113, 3.8, 12.5, '#ffb3c8', '', -8)) + headC(p) +
        `<path d="M-3,-81 L3,-81 L0,-77.5 Z" fill="#ff7f9f"/><rect x="-3.5" y="-75" width="7" height="5.5" rx="1" fill="#fff" stroke="${p.ln}" stroke-width="1"/>` +
        `<path d="M-6,-76 Q-3,-73 0,-76 Q3,-73 6,-76" stroke="${p.ln}" stroke-width="1.6" fill="none"/>` + eyes(10, -89, hp) + cheeks(17, -80),
      duck: (p, hp) => `<path d="M-2,-110 C-9,-123 4,-128 2,-114 C9,-123 13,-112 3,-109 Z" fill="${p.col}" stroke="${p.ln}" stroke-width="1.6"/>` + headC(p) +
        oval(0, -77, 14, 6.5, '#ff9a2e', '#d9741a') + `<path d="M-12,-77 L12,-77" stroke="#d9741a" stroke-width="1.4"/>` + eyes(10, -92, hp) + cheeks(18, -84),
      cow: (p, hp) => mirror(`<path d="M-14,-105 Q-21,-122 -9,-121 Q-14,-115 -8,-107 Z" fill="#efe2c4" stroke="#b5a47c" stroke-width="1.4"/>` + oval(-31, -93, 10, 5.5, p.col, p.ln, -18) + oval(-31, -93, 6, 3, '#ffc2bb', '', -18)) +
        headC(p) + `<path d="M7,-109 C17,-111 24,-102 21,-95 C16,-91 9,-95 8,-100 C6,-104 4,-107 7,-109 Z" fill="#2d2a29"/>` +
        oval(0, -71.5, 15.5, 10.5, '#ffbcb3', '#d98f86') + oval(-5.5, -72.5, 2.2, 2.8, '#b4605a') + oval(5.5, -72.5, 2.2, 2.8, '#b4605a') + eyes(10, -92, hp),
      elephant: (p, hp) => mirror(oval(-29, -86, 16, 20, p.col, p.ln) + oval(-29, -86, 10, 14, '#f5bccb')) + headC(p) +
        `<path d="M-4,-82 C-5,-66 2,-57 12,-57" stroke="${p.ln}" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M-4,-82 C-5,-66 2,-57 12,-57" stroke="${p.col}" stroke-width="10" fill="none" stroke-linecap="round"/>` +
        `<path d="M-7,-70 L0,-70 M-4,-63 L3,-63" stroke="${p.ln}" stroke-width="1.2" opacity=".6"/>` + eyes(10, -93, hp) + cheeks(17, -82),
      octopus: (p, hp) => `<path d="M-31,-56 C-36,-96 -22,-121 0,-121 C22,-121 36,-96 31,-56 C20,-48 -20,-48 -31,-56 Z" fill="${p.col}" stroke="${p.ln}" stroke-width="1.6"/>` +
        ball(-14, -104, 4.2, p.belly) + ball(12, -110, 3, p.belly) + ball(21, -96, 2.6, p.belly) + eyes(11, -82, hp) + cheeks(19, -71) + smile(-65, 4),
      panda: (p, hp) => mirror(ball(-19, -105, 9.5, '#2a2a2e')) + headC(p) + mirror(oval(-10, -88, 7.5, 9.5, '#2a2a2e', '', 25)) +
        (hp ? joy(-10, -89, '#fff') + joy(10, -89, '#fff') : `<g class="eye">${ball(-10, -89, 3.4, '#fff')}${ball(10, -89, 3.4, '#fff')}${ball(-9.5, -88.5, 1.8, INK)}${ball(10.5, -88.5, 1.8, INK)}</g>`) +
        oval(0, -78, 4.4, 3, '#2a2a2e') + smile(-73, 4) + cheeks(18, -79),
      pig: (p, hp) => mirror(`<path d="M-24,-100 L-21,-119 L-8,-106 Z" fill="${p.col}" stroke="${p.ln}" stroke-width="1.6" stroke-linejoin="round"/><path d="M-21,-103 L-19.5,-114 L-12,-106 Z" fill="#ff94ad"/>`) + headC(p) +
        oval(0, -78, 11.5, 8.5, '#ff98b1', p.ln) + oval(-4, -78, 2.2, 3.2, '#c4587a') + oval(4, -78, 2.2, 3.2, '#c4587a') + eyes(11, -92, hp) + smile(-67, 5) + cheeks(19, -83),
      lion: (p, hp) => { let m = ''; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; m += ball(n1(Math.cos(a) * 27), n1(-86 + Math.sin(a) * 27), 10.5, '#e08a2e', '#b8661b', 1.4); }
        return m + mirror(ball(-17, -106, 6.5, p.col, p.ln)) + ball(0, -86, 24, p.col, p.ln) + mirror(oval(-5, -76, 7, 5.5, p.belly)) +
          `<path d="M-4,-81 L4,-81 L0,-77 Z" fill="#7a3e1c"/>` + mirror(ball(-8, -75, .9, '#a0652a') + ball(-11, -77, .9, '#a0652a')) + eyes(9, -90, hp) + cheeks(16, -80); },
      sheep: (p, hp) => mirror(oval(-22, -88, 9, 5, '#4b4541', '', 20)) + ball(-12, -106, 9, p.col, p.ln) + ball(12, -106, 9, p.col, p.ln) + ball(0, -110, 10, p.col, p.ln) +
        oval(0, -84, 17, 21, '#4b4541') + eyes(7, -88, hp, true) + `<path d="M-4,-73 Q0,-70 4,-73" stroke="#d8cfc7" stroke-width="2" fill="none" stroke-linecap="round"/>`
    };
    function bodySvg(p, key) {
      if (key === 'octopus') {
        let o = '';
        [-24, -14, -5, 5, 14, 24].forEach(x => {
          const sg = Math.sign(x), d = `M${x},-54 C${x},-30 ${n1(x * 1.5)},-20 ${n1(x * 1.45)},-9 C${n1(x * 1.42)},-2 ${n1(x * 1.65 + sg * 6)},-1 ${n1(x * 1.7 + sg * 6)},-7`;
          o += `<path d="${d}" stroke="${p.ln}" stroke-width="12.5" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${p.col}" stroke-width="10" fill="none" stroke-linecap="round"/>`;
        });
        return o;
      }
      const feet = p.feet || p.ln;
      let o = oval(-13, -6, 10, 5.5, feet) + oval(13, -6, 10, 5.5, feet);
      if (key === 'sheep') {
        o += ball(0, -42, 26, p.col, p.ln);
        for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + .3; o += ball(n1(Math.cos(a) * 22), n1(-42 + Math.sin(a) * 24), 11, p.col, p.ln, 1.4); }
        return o + ball(0, -42, 22, p.col);
      }
      o += oval(0, -42, 30, 31, p.col, p.ln) + oval(0, -37, 19, 21, p.belly);
      if (key === 'cow') o += `<path d="M-25,-56 C-18,-63 -8,-58 -10,-50 C-12,-43 -22,-44 -27,-48 Z" fill="#2d2a29"/><path d="M14,-26 C20,-32 28,-28 27,-21 C24,-15 16,-17 14,-26 Z" fill="#2d2a29"/>`;
      return o;
    }
    // Arms reach from the shoulders to the hands.
    function arm(p, x1, y1, x2, y2, bend = 0) {
      const c = p.arm || p.col, mx = n1((x1 + x2) / 2 + bend), my = n1((y1 + y2) / 2 + Math.abs(bend) * .4), d = `M${x1},${y1} Q${mx},${my} ${n1(x2)},${n1(y2)}`;
      return `<path d="${d}" stroke="${p.ln}" stroke-width="11" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${c}" stroke-width="8" fill="none" stroke-linecap="round"/>` + ball(n1(x2), n1(y2), 5.4, c, p.ln, 1.4);
    }
    const stick = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#8a6a3c" stroke-width="5" stroke-linecap="round"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#f3dcae" stroke-width="3" stroke-linecap="round"/>`;
    const BR = '#f2b431', BR2 = '#b9800c', BR3 = '#ffe08a';
    const rot = (el, a, px, py) => { if (el) el.setAttribute('transform', `rotate(${n1(a)} ${px} ${py})`); };
    const RAINBOW = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7'];

    // Each instrument: its picture with the arms, where its notes fly from, and how it moves on a beat.
    const INSTR = {
      drums: {
        note: () => [0, -50],
        svg: (p, key) => {
          let x = `<g class="inst"><line x1="37" y1="-58" x2="37" y2="-3" stroke="#7d8290" stroke-width="2.6"/><path d="M30,-2 L37,-10 L44,-2" stroke="#7d8290" stroke-width="2.6" fill="none"/>
            <g class="ic">${oval(37, -60, 13, 3.6, '#f2c230', '#b9860f')}</g>
            ${oval(0, -20, 26, 6.5, '#a92d26')}<rect x="-26" y="-40" width="52" height="20" fill="#e0483f"/>
            <path d="M-19,-38 L-13,-21 M-7,-38 L-1,-21 M5,-38 L11,-21 M17,-38 L23,-21" stroke="#f6cf66" stroke-width="1.8"/>
            ${oval(0, -40, 26, 6.5, '#f8f5ee', '#b8b0a0')}</g>`;
          if (key === 'octopus') x += `<g class="id">${arm(p, -27, -46, -42, -66, -8)}${stick(-42, -66, -46, -86)}${arm(p, 27, -46, 42, -68, 8)}${stick(42, -68, 38, -62)}</g>`;
          return x + `<g class="ia">${arm(p, -22, -58, -17, -51)}${stick(-17, -51, -3, -42)}</g><g class="ib">${arm(p, 22, -58, 17, -51)}${stick(17, -51, 3, -42)}</g>`;
        },
        anim(m, e, n) {
          rot(m.pa, n % 2 ? -14 * (1 - e) : -14, -22, -58);
          rot(m.pb, n % 2 ? 14 : 14 * (1 - e), 22, -58);
          if (m.pd) rot(m.pd, Math.sin(n * 1.7) * 6 * e, 0, -50);
        }
      },
      trumpet: {
        note: p => [52 + p.mouth[0], -79 + p.mouth[1] + 74],
        svg: p => {
          const [mx, my] = p.mouth, ox = mx, oy = my + 74;
          return `<g class="inst"><g transform="translate(${ox} ${oy})">
            <rect x="-1" y="-76.5" width="5" height="5" rx="1.5" fill="${BR2}"/>
            <path d="M10,-74 L10,-67 L30,-67 L30,-74" stroke="${BR2}" stroke-width="4.4" fill="none"/><path d="M10,-74 L10,-67 L30,-67 L30,-74" stroke="${BR}" stroke-width="2.8" fill="none"/>
            <path d="M3,-74 L35,-74" stroke="${BR2}" stroke-width="5.2" stroke-linecap="round"/><path d="M3,-74 L35,-74" stroke="${BR}" stroke-width="3.4" stroke-linecap="round"/>
            <rect x="14" y="-83" width="3.2" height="9" fill="${BR2}"/><rect x="19.5" y="-83" width="3.2" height="9" fill="${BR2}"/><rect x="25" y="-83" width="3.2" height="9" fill="${BR2}"/>
            <path d="M33,-74 L49,-84 L49,-64 Z" fill="${BR}" stroke="${BR2}" stroke-width="1.4" stroke-linejoin="round"/>${oval(49, -74, 3.2, 10, BR3, BR2)}</g></g>` +
            arm(p, -22, -58, 14 + ox, -69 + oy, 4) + arm(p, 22, -58, 24 + ox, -70 + oy);
        },
        anim(m, e) { const [mx, my] = SP[m.key].mouth; rot(m.pi, -e * 7, mx, my); }
      },
      tuba: {
        note: () => [37, -110],
        svg: p => {
          const [mx, my] = p.mouth;
          return `<g class="inst">
            <path d="M${mx},${my} Q${mx + 5},${my + 9} 4,-60" stroke="${BR2}" stroke-width="4" fill="none" stroke-linecap="round"/>
            <circle cx="4" cy="-36" r="19" fill="none" stroke="${BR2}" stroke-width="12"/><circle cx="4" cy="-36" r="19" fill="none" stroke="${BR}" stroke-width="9"/>
            <circle cx="4" cy="-36" r="19" fill="none" stroke="${BR3}" stroke-width="2.4" stroke-dasharray="26 94" stroke-linecap="round"/>
            <path d="M18,-48 L33,-84" stroke="${BR2}" stroke-width="12" stroke-linecap="round"/><path d="M18,-48 L33,-84" stroke="${BR}" stroke-width="9" stroke-linecap="round"/>
            <rect x="-3" y="-63" width="13" height="11" rx="2.5" fill="${BR}" stroke="${BR2}" stroke-width="1.4"/>
            <g class="ia"><path d="M28,-84 C27,-92 24,-97 22,-101 L52,-101 C50,-97 47,-92 46,-84 Z" fill="${BR}" stroke="${BR2}" stroke-width="1.5" stroke-linejoin="round"/>${oval(37, -101, 15, 4, BR3, BR2)}${oval(37, -101, 10, 2.2, '#c98a12')}</g></g>` +
            arm(p, -22, -58, -14, -40, -4) + arm(p, 22, -58, 6, -56, 4);
        },
        anim(m, e) { if (m.pa) m.pa.setAttribute('transform', `translate(37 -88) scale(${(1 + e * .16).toFixed(3)}) translate(-37 88)`); if (m.pi) m.pi.setAttribute('transform', `translate(0 ${n1(e * 1.6)})`); }
      },
      banjo: {
        note: () => [-6, -52],
        svg: p => `<g class="inst">
            <path d="M-2,-40 L38,-76" stroke="#5a3a22" stroke-width="7.5" stroke-linecap="round"/><path d="M-2,-40 L38,-76" stroke="#8f5e35" stroke-width="5" stroke-linecap="round"/>
            <rect x="34" y="-86" width="11" height="15" rx="2.5" fill="#6b4424" transform="rotate(-42 39.5 -78.5)"/>
            <circle cx="-6" cy="-34" r="17" fill="#f8eed8" stroke="#9c6a35" stroke-width="4.5"/>
            <path d="M-11,-32 L36,-74 M-6,-31 L38,-71 M-1,-30 L40,-68" stroke="#8d939b" stroke-width="1"/>
            <rect x="-10" y="-27" width="9" height="3" rx="1" fill="#6b4424"/></g>` +
          arm(p, 22, -58, 29, -66) + `<g class="ia">${arm(p, -22, -58, -4, -37, -3)}</g>`,
        anim(m, e) { rot(m.pa, (e - .25) * 16, -22, -58); }
      },
      xylo: {
        note: () => [0, -44],
        svg: p => {
          let bars = '';
          for (let j = 0; j < 7; j++) { const bh = 25 - j * 2.2; bars += `<rect x="${n1(-43 + j * 12.3)}" y="${n1(-31 - bh / 2)}" width="10.5" height="${n1(bh)}" rx="2" fill="${RAINBOW[j]}" stroke="rgba(0,0,0,.25)" stroke-width="1"/>`; }
          return `<g class="inst"><path d="M-38,-24 L-44,-2 M38,-24 L44,-2" stroke="#5b3d24" stroke-width="3.5" stroke-linecap="round"/>
            <rect x="-47" y="-29" width="94" height="6" rx="3" fill="#6b4a2c"/>${bars}</g>` +
            `<g class="ia">${arm(p, -22, -58, -16, -48)}${stick(-16, -48, -7, -38)}${ball(-7, -38, 3.8, '#fff4d6', '#b8925a', 1.2)}</g>` +
            `<g class="ib">${arm(p, 22, -58, 16, -48)}${stick(16, -48, 7, -38)}${ball(7, -38, 3.8, '#fff4d6', '#b8925a', 1.2)}</g>`;
        },
        anim(m, e, n) { rot(m.pa, n % 2 ? -12 * (1 - e) : -12, -22, -58); rot(m.pb, n % 2 ? 12 : 12 * (1 - e), 22, -58); }
      },
      flute: {
        note: p => [50 + p.mouth[0], -90 + p.mouth[1] + 74],
        svg: p => {
          const [mx, my] = p.mouth, ox = mx, oy = my + 74;
          let keys = '';
          [.4, .52, .62, .72, .84].forEach(k => { keys += ball(n1(-8 + 56 * k), n1(-76 - 8 * k), 1.5, '#8d96a3'); });
          return `<g class="inst"><g transform="translate(${ox} ${oy})"><path d="M-8,-76 L48,-84" stroke="#7d8693" stroke-width="6" stroke-linecap="round"/><path d="M-8,-76 L48,-84" stroke="#e6eaef" stroke-width="4" stroke-linecap="round"/>${keys}${oval(0, -77.4, 3, 2, '#8d96a3')}</g></g>` +
            arm(p, -22, -58, 14 + ox, -79 + oy, 4) + arm(p, 22, -58, 32 + ox, -81.5 + oy);
        },
        anim(m, e) { const [mx, my] = SP[m.key].mouth; rot(m.pi, -e * 4, mx, my); }
      },
      cowbell: {
        note: () => [-34, -58],
        svg: p => `<g class="inst"><g transform="rotate(-12 -34 -44)">
            <rect x="-38" y="-64" width="8" height="8" rx="2" fill="#6b7280"/>
            <path d="M-43,-56 L-25,-56 L-20,-32 L-48,-32 Z" fill="#c3c8d0" stroke="#5f6672" stroke-width="2" stroke-linejoin="round"/>
            ${oval(-34, -32, 14, 3.5, '#4b5563')}<path d="M-39,-53 L-38,-37" stroke="#fff" stroke-width="2.2" opacity=".7" stroke-linecap="round"/></g></g>` +
          arm(p, -22, -58, -34, -62, -3) + `<g class="ia">${arm(p, 22, -58, 16, -46)}${stick(16, -46, -16, -42)}</g>`,
        anim(m, e) { rot(m.pa, 14 * (1 - e), 22, -58); }
      },
      kazoo: {
        note: p => [26 + p.mouth[0], -86 + p.mouth[1] + 74],
        svg: p => {
          const [mx, my] = p.mouth, ox = mx, oy = my + 74;
          return `<g class="inst"><g transform="translate(${ox} ${oy})"><path d="M-1,-77.5 L23,-81 L23,-67 L-1,-70.5 Z" fill="#ff5c8d" stroke="#c22f63" stroke-width="1.6" stroke-linejoin="round"/>${ball(11, -78.6, 4, '#ffd34d', '#c99a12', 1.2)}</g></g>` +
            arm(p, -22, -58, -18, -36, -4) + arm(p, 22, -58, 18 + ox, -70 + oy);
        },
        anim(m, e, n) { if (m.pi) m.pi.setAttribute('transform', `translate(${n1((n % 2 ? 1 : -1) * e * 2)} ${n1(-e)})`); }
      }
    };
    const musSvg = (key, inst, hp) => `<g class="br">${bodySvg(SP[key], key)}${HEAD[key](SP[key], hp)}${INSTR[inst].svg(SP[key], key)}</g>`;
    const chairSvg = () => `<g fill="var(--chair)" stroke="var(--chair-2)" stroke-width="2">
        <rect x="-21" y="-80" width="42" height="9" rx="3"/><rect x="-21" y="-71" width="5" height="44"/><rect x="16" y="-71" width="5" height="44"/>
        <rect x="-25" y="-31" width="50" height="7" rx="2.5"/><rect x="-22" y="-24" width="5" height="24"/><rect x="17" y="-24" width="5" height="24"/></g>`;

    // ---- The conductor: a tiny mouse in a tailcoat ----
    const MOU = '#bdbbca', MOU_LN = '#7f7c93', PINK = '#f7a8ba', COAT = '#26252e';
    function condSvg(view, hp) {
      const tail = view === 'back' ? `<path d="M0,-12 C-2,0 16,2 20,-10 C23,-20 14,-24 12,-18" stroke="${PINK}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`
        : `<path d="M12,-10 C34,-6 40,-26 28,-32 C22,-35 18,-30 22,-26" stroke="${PINK}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
      const feet = oval(-7, -3, 7, 4, PINK) + oval(7, -3, 7, 4, PINK);
      const coat = view === 'back' ? `<path d="M-17,-6 C-19,-26 -20,-38 -16,-46 Q0,-54 16,-46 C20,-38 19,-26 17,-6 L5,-2 L0,-14 L-5,-2 Z" fill="${COAT}"/><path d="M0,-48 L0,-15" stroke="#45434f" stroke-width="1.4"/>`
        : `<path d="M-17,-6 C-19,-26 -20,-38 -16,-46 Q0,-54 16,-46 C20,-38 19,-26 17,-6 Z" fill="${COAT}"/><path d="M-6,-48 L0,-27 L6,-48 Z" fill="#fff"/>` +
          `<path d="M-7,-50 L0,-47 L7,-50 L7,-43 L0,-46 L-7,-43 Z" fill="#e5484d"/>` + ball(0, -22, 1.4, '#c9c7d6') + ball(0, -15, 1.4, '#c9c7d6');
      const hand = (x, y) => ball(x, y, 3.8, MOU, MOU_LN, 1);
      const sleeve = d => `<path d="${d}" stroke="${COAT}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
      const baton = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#3a3540" stroke-width="3.8" stroke-linecap="round"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>`;
      let arms;
      if (view === 'back') arms = sleeve('M-15,-44 Q-26,-46 -30,-58') + hand(-30, -59) + `<g class="cbat">${sleeve('M15,-44 Q26,-46 30,-58')}${hand(30, -59)}${baton(30, -59, 44, -75)}</g>`;
      else if (view === 'bow') arms = sleeve('M-15,-44 Q-8,-33 1,-33') + hand(2, -33) + sleeve('M15,-44 Q25,-37 28,-28') + hand(28, -27) + baton(28, -27, 41, -16);
      else arms = sleeve('M-15,-44 Q-24,-34 -20,-24') + hand(-20, -23) + `<g class="cbat">${sleeve('M15,-44 Q24,-48 27,-58')}${hand(27, -59)}${baton(27, -59, 40, -75)}</g>`;
      const ears = view === 'back' ? mirror(ball(-15, -84, 12, MOU, MOU_LN, 1.4)) : mirror(ball(-15, -84, 12, MOU, MOU_LN, 1.4) + ball(-15, -84, 7, PINK));
      let face = '';
      if (view !== 'back') face = eyes(6, -68, hp || view === 'bow') + ball(0, -60, 2.8, '#ff7d9a') + cheeks(10, -61) +
        `<path d="M-4,-60 L-16,-62 M-4,-59 L-16,-56 M4,-60 L16,-62 M4,-59 L16,-56" stroke="#6d6a80" stroke-width="1" stroke-linecap="round"/>`;
      const head = `<g class="chead"${view === 'bow' ? ' transform="translate(0 7)"' : ''}>${ears}${ball(0, -66, 17, MOU, MOU_LN, 1.4)}${face}</g>`;
      return tail + feet + coat + arms + head;
    }
    const podiumSvg = empty => `<rect x="-26" y="-14" width="52" height="14" rx="2" fill="var(--pod)"/><rect x="-29" y="-18" width="58" height="5.5" rx="2.5" fill="var(--pod-2)"/>` +
      (empty ? `<line x1="-12" y1="-20" x2="15" y2="-22" stroke="#3a3540" stroke-width="3.6" stroke-linecap="round"/><line x1="-12" y1="-20" x2="15" y2="-22" stroke="#fff" stroke-width="2" stroke-linecap="round"/>` : '');
    const roseSvg = `<path d="M0,0 L22,3" stroke="#2f8a3f" stroke-width="2.6" stroke-linecap="round"/><path d="M10,1.5 q4,-6 9,-3 q-4,5 -9,3z" fill="#3a9e4a"/>` +
      `<circle cx="-2" cy="-1" r="6.5" fill="#e03131" stroke="#a51111" stroke-width="1.2"/><path d="M-6,-2 q3,-4 7,-1 q-2,4 -6,2" stroke="#a51111" stroke-width="1.4" fill="none"/>`;
    const NOTE_GLYPH = [
      `<ellipse cx="0" cy="0" rx="6" ry="4.5" transform="rotate(-22)"/><rect x="4.2" y="-21" width="2.8" height="21" rx="1"/><path d="M7,-21 C11.5,-18 15.5,-13.5 12.8,-6 C11.8,-10 9.8,-12.4 7,-12.8Z"/>`,
      `<ellipse cx="-7" cy="2" rx="5.6" ry="4.2" transform="rotate(-22 -7 2)"/><ellipse cx="7.5" cy="-1" rx="5.6" ry="4.2" transform="rotate(-22 7.5 -1)"/><rect x="-3.4" y="-18" width="2.6" height="20"/><rect x="11.2" y="-21" width="2.6" height="20"/><path d="M-3.4,-18 L13.8,-21.5 L13.8,-15.5 L-3.4,-12Z"/>`
    ];

    // ---- The songs. One per show, written once: four chords and a tune. Every part is made from them, so any mix of players fits. ----
    const SONGS = {
      parade: { bpm: 116, sw: .5, key: 60, ch: [0, 5, 3, 4],
        mel: [[7, '-', 4, '-', 2, 4, 7, '-'], [9, '-', 7, '-', 5, 7, 9, '-'], [8, 7, 5, 7, 8, '-', 5, '-'], [6, '-', 4, 5, 6, '-', 8, '-']], end: 7,
        kick: [0, 4], snare: [2, 6], hat: [0, 1, 2, 3, 4, 5, 6, 7], bass: [[0, 0, 2], [4, 4, 2]], strum: [2, 6], arp: [0, 1, 2, 3, 2, 1, 0, 1], bell: [0, 2, 4, 6] },
      calypso: { bpm: 112, sw: .5, key: 65, ch: [0, 3, 4, 0],
        mel: [[4, '-', 4, 5, '-', 4, 2, '-'], [3, '-', 3, 5, '-', 3, 1, '-'], [1, '-', 4, 6, '-', 4, 1, '-'], [2, 0, null, 0, 2, '-', 0, '-']], end: 7,
        kick: [0, 3, 4, 7], snare: [2, 6], hat: [0, 2, 4, 6], bass: [[0, 0, 2], [3, 0, 1], [4, 4, 2], [6, 2, 1]], strum: [1, 3, 4, 6], arp: [0, 2, 1, 3, 2, 1, 3, 2], bell: [0, 3, 6] },
      swing: { bpm: 138, sw: .64, key: 62, ch: [0, 5, 1, 4],
        mel: [[4, 2, 4, 7, '-', null, 6, 5], [4, '-', 2, 4, '-', null, 5, 4], [5, 3, 1, 3, 5, '-', 8, '-'], [6, '-', 4, 6, 8, '-', null, null]], end: 7,
        kick: [0, 4], snare: [2, 6], hat: [0, 2, 3, 4, 6, 7], bass: [[0, 0, 2], [2, 2, 2], [4, 4, 2], [6, 5, 2]], strum: [2, 6], arp: [0, 1, 2, 3, 0, 1, 2, 3], bell: [1, 3, 5, 7] }
    };
    const SONG_KEYS = Object.keys(SONGS);
    const SC = [0, 2, 4, 5, 7, 9, 11];
    const midi = (key, d) => key + SC[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
    const hz = m => 440 * Math.pow(2, (m - 69) / 12);
    const beatS = sg => 60 / sg.bpm;
    const slotT = (sg, j) => Math.floor(j / 2) * beatS(sg) + (j % 2 ? sg.sw * beatS(sg) : 0);
    const VOL = { kick: .11, snare: .07, hat: .025, tuba: .1, banjo: .06, xylo: .07, cowbell: .05, trumpet: .07, flute: .085, kazoo: .055, crash: .05 };
    // One bar of one part over the chord with root c. Times in seconds from the bar's start.
    function partBar(inst, sg, b) {
      const c = sg.ch[b % 4], e8 = beatS(sg) / 2, out = [];
      const tones = [c, c + 2, c + 4, c + 7];
      if (inst === 'drums') {
        sg.kick.forEach(j => out.push({ t: slotT(sg, j), kind: 'kick', f: [0], dur: .2, hit: true }));
        sg.snare.forEach(j => out.push({ t: slotT(sg, j), kind: 'snare', f: [0], dur: .15, hit: true }));
        sg.hat.forEach(j => out.push({ t: slotT(sg, j), kind: 'hat', f: [0], dur: .05 }));
      } else if (inst === 'tuba') sg.bass.forEach(([j, off, len]) => out.push({ t: slotT(sg, j), kind: 'tuba', f: [hz(midi(sg.key - 24, c + off))], dur: len * e8 * .85, hit: true }));
      else if (inst === 'banjo') sg.strum.forEach(j => out.push({ t: slotT(sg, j), kind: 'banjo', f: tones.slice(0, 3).map(d => hz(midi(sg.key, d))), dur: .3, hit: true }));
      else if (inst === 'xylo') sg.arp.forEach((ix, j) => out.push({ t: slotT(sg, j), kind: 'xylo', f: [hz(midi(sg.key + 12, tones[ix]))], dur: .4, hit: true }));
      else if (inst === 'cowbell') sg.bell.forEach(j => out.push({ t: slotT(sg, j), kind: 'cowbell', f: [0], dur: .2, hit: true }));
      else {
        const bar = sg.mel[b % 4];
        bar.forEach((d, j) => {
          if (typeof d !== 'number') return;
          let len = 1; while (j + len < 8 && bar[j + len] === '-') len++;
          const dd = inst === 'flute' ? d + 2 : d, key = inst === 'kazoo' ? sg.key - 12 : sg.key;
          out.push({ t: slotT(sg, j), kind: inst, f: [hz(midi(key, dd))], dur: len * e8 * .92, hit: true });
        });
      }
      return out;
    }
    // The last chord, all together.
    function endBar(inst, sg) {
      const k = sg.key, e = sg.end;
      switch (inst) {
        case 'drums': return [{ t: 0, kind: 'kick', f: [0], dur: .2, hit: true }, { t: 0, kind: 'crash', f: [0], dur: 1.6 }];
        case 'tuba': return [{ t: 0, kind: 'tuba', f: [hz(midi(k - 24, 0))], dur: 1.3, hit: true }];
        case 'banjo': return [{ t: 0, kind: 'banjo', f: [0, 2, 4, 7].map(d => hz(midi(k, d))), dur: .6, hit: true }];
        case 'xylo': return [0, 2, 4, 7].map((d, i) => ({ t: i * .06, kind: 'xylo', f: [hz(midi(k + 12, d))], dur: .6, hit: i === 3 }));
        case 'cowbell': return [{ t: 0, kind: 'cowbell', f: [0], dur: .2, hit: true }];
        case 'flute': return [{ t: 0, kind: 'flute', f: [hz(midi(k, e + 2))], dur: 1.4, hit: true }];
        case 'kazoo': return [{ t: 0, kind: 'kazoo', f: [hz(midi(k - 12, e))], dur: 1.4, hit: true }];
        default: return [{ t: 0, kind: 'trumpet', f: [hz(midi(k, e))], dur: 1.4, hit: true }];
      }
    }

    // ---- Sounds: every voice is made by the browser ----
    function kazooTone(f, at, dur, v, dest) {
      const c = C.snd.ac(); if (!c) return;
      const t0 = c.currentTime + at, o = c.createOscillator(), o2 = c.createOscillator(), bp = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
      o.type = 'sawtooth'; o.frequency.value = f; o2.type = 'square'; o2.frequency.value = f * 1.006;
      lfo.frequency.value = 6.5; lg.gain.value = f * .014; lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
      bp.type = 'bandpass'; bp.frequency.value = 950; bp.Q.value = 1.4;
      g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + .03); g.gain.setValueAtTime(v, t0 + Math.max(.04, dur - .06)); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
      o.connect(bp); o2.connect(bp); bp.connect(g); g.connect(dest || C.snd.out);
      [o, o2, lfo].forEach(x => { x.start(t0); x.stop(t0 + dur + .05); });
    }
    function voice(kind, f, at, dur, v, dest) {
      const snd = C.snd;
      switch (kind) {
        case 'kick': snd.tone({ f: 140, f2: 46, glide: .12, at, dur: .24, vol: v, attack: .002, dest }); break;
        case 'snare': snd.noise({ freq: 1900, q: .7, at, dur: .16, vol: v, dest }); snd.tone({ f: 190, f2: 140, type: 'triangle', at, dur: .09, vol: v * .5, attack: .002, dest }); break;
        case 'hat': snd.noise({ type: 'highpass', freq: 7000, q: .5, at, dur: .05, vol: v, dest }); break;
        case 'crash': snd.noise({ type: 'highpass', freq: 4500, q: .3, at, dur: 1.6, vol: v, dest }); break;
        case 'tuba': snd.tone({ f, type: 'triangle', at, dur: dur + .08, vol: v, attack: .03, lp: 650, dest }); snd.tone({ f, type: 'sawtooth', at, dur, vol: v * .3, attack: .04, lp: 420, dest }); break;
        case 'banjo': snd.tone({ f, type: 'sawtooth', at, dur: .34, vol: v * .6, attack: .002, lp: 2600, dest }); snd.tone({ f: f * 2, type: 'triangle', at, dur: .16, vol: v * .25, attack: .002, dest }); break;
        case 'xylo': snd.tone({ f, at, dur: .45, vol: v, attack: .002, dest }); snd.tone({ f: f * 4, at, dur: .07, vol: v * .3, attack: .001, dest }); break;
        case 'cowbell': snd.tone({ f: 545, type: 'square', at, dur: .24, vol: v * .5, attack: .001, lp: 3200, dest }); snd.tone({ f: 815, type: 'square', at, dur: .2, vol: v * .4, attack: .001, lp: 3200, dest }); break;
        case 'trumpet': snd.tone({ f, type: 'sawtooth', at, dur: dur + .05, vol: v * .6, attack: .025, lp: 1900, dest }); snd.tone({ f, type: 'square', at, dur, vol: v * .12, attack: .03, lp: 1200, dest }); break;
        case 'flute': snd.tone({ f, at, dur: dur + .06, vol: v, attack: .05, dest }); snd.tone({ f: f * 2, at, dur, vol: v * .12, attack: .06, dest }); snd.noise({ freq: Math.min(8000, f * 2), q: 4, at, dur: .09, vol: v * .12, dest }); break;
        case 'kazoo': kazooTone(f, at, dur, v, dest); break;
      }
    }
    let bus = null;
    function newBus() {
      const c = C.snd.ac(); if (!c) return null;
      const g = c.createGain(); g.gain.value = 1; g.connect(C.snd.out); return g;
    }
    function killBus() {
      if (!bus) return;
      const b = bus; bus = null;
      try { b.gain.setTargetAtTime(.0001, C.snd.ctx.currentTime, .03); setTimeout(() => { try { b.disconnect(); } catch (e) { /* gone */ } }, 400); } catch (e) { /* no sound */ }
    }
    function playEvents(list, lead, mult) {
      if (!bus) return;
      list.forEach(e => e.f.forEach((f, i) => voice(e.kind, f, lead + e.t + i * .012, e.dur, VOL[e.kind] * mult, bus)));
    }
    const tick = at => { C.snd.noise({ type: 'highpass', freq: 3000, q: 1, at, dur: .04, vol: .07 }); C.snd.tone({ f: 1900, type: 'triangle', at, dur: .05, vol: .05 }); };
    const steps = () => { C.snd.tone({ f: 220, type: 'triangle', dur: .05, vol: .04, lp: 900 }); C.snd.tone({ f: 200, type: 'triangle', dur: .05, vol: .035, at: .16, lp: 900 }); };
    function applause(len = 2.6) {
      const c = C.snd.ac(); if (!c) return;
      for (let i = 0; i < 70; i++) { const at = Math.random() * len, fade = 1 - at / len * .7; C.snd.noise({ freq: 1200 + Math.random() * 1800, q: 1.2, at, dur: .05, vol: .035 * fade }); }
    }

    // ---- State ----
    let G = {}, song = 'parade';
    let M = [];               // the players on stage, in arrival order
    let tableau = false, phase = 'rest', condView = null, peekOn = false;
    let L = {};               // layers
    let tweens = new Set(), timers = new Set(), notes = [], raf = 0, groove = null, condWave = null, bubbleT = 0, showSeq = 0;
    const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; };

    // ---- Layout: risers, a podium, and the biggest seats that fit ----
    function geometry(w, hh) {
      const cs = getComputedStyle(win), btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      const cw = clamp(w * .05, 6, 60), valH = clamp(hh * .055, 6, 42);
      const signH = clamp(hh * .1, 18, 76), signTop = valH * .72 + clamp(hh * .012, 2, 10);
      const audH = hh >= 220 ? clamp(hh * .075, 14, 58) : 0;
      const side = cw + clamp(w * .012, 3, 16), top = signTop + signH + clamp(hh * .03, 4, 20);
      const Mn = Math.max(1, S.goal - 1), bandW = w - side * 2, H = hh - top;
      const minBottom = btn + gap * 1.6 + 2;
      const SW = 108, SH = 132, AP = 96;
      const bottom = k => Math.max(AP * k + audH, minBottom);
      let best = null;
      for (let cols = 1; cols <= Mn; cols++) {
        const rows = Math.ceil(Mn / cols);
        if (cols > 1 && Math.ceil(Mn / (cols - 1)) === rows) continue;
        const kW = bandW / (cols * SW);
        let kH = (H - minBottom) / (rows * SH);
        if (AP * kH + audH > minBottom) kH = (H - audH) / (rows * SH + AP);
        const k = Math.min(kW, kH, 3.2);
        if (!best || k > best.k + 1e-6) best = { cols, rows, k };
      }
      const k = Math.max(.12, best.k), sw = SW * k, sh = SH * k;
      const left = Math.max(0, H - best.rows * sh - bottom(k));
      const front = hh - audH;
      const feet0 = hh - bottom(k) - left * .35;
      const signMax = w - 2 * (cw + 8);
      return { w, h: hh, k, sw, sh, cols: best.cols, rows: best.rows, Mn, cw, valH, signH, signTop, signMax, audH, front, feet0, side, top, btn, gap,
        rH0: Math.max(2, sh * .06), ck: k * .8, edgeH: Math.max(2, hh * .012) };
    }
    function seatList(g) {
      const out = [];
      for (let r = 0, left = g.Mn; r < g.rows; r++) {
        const n = Math.min(g.cols, left); left -= n;
        const y = g.feet0 - r * g.sh, xs = [];
        for (let j = 0; j < n; j++) xs.push(g.w / 2 + (j - (n - 1) / 2) * g.sw);
        xs.map((x, j) => j).sort((a, b) => Math.abs(a - (n - 1) / 2) - Math.abs(b - (n - 1) / 2) || a - b).forEach(j => out.push({ x: xs[j], y, r }));
      }
      return out;
    }

    function build() {
      const g = G, w = g.w, hh = g.h, k = g.k, front = g.front;
      svg.setAttribute('viewBox', `0 0 ${w} ${hh}`);
      win.style.setProperty('--pleat', Math.round(clamp(w * .045, 14, 70)) + 'px');
      const floorY = g.feet0 + g.rH0, pleat = Math.max(8, g.cw / 2.4);
      let o = `<defs>
        <linearGradient id="drapeG" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${n1(pleat)}" y2="0" spreadMethod="repeat"><stop offset="0" style="stop-color:var(--curt-2)"/><stop offset=".45" style="stop-color:var(--curt)"/><stop offset=".7" style="stop-color:var(--curt-3)"/><stop offset="1" style="stop-color:var(--curt-2)"/></linearGradient>
        <radialGradient id="spotG"><stop offset="0" style="stop-color:var(--spot)" stop-opacity="1"/><stop offset="1" style="stop-color:var(--spot)" stop-opacity="0"/></radialGradient>
        <radialGradient id="lampG"><stop offset="0" stop-color="#fff6cc" stop-opacity="1"/><stop offset="1" stop-color="#ffd25a" stop-opacity="0"/></radialGradient>
      </defs>`;
      const bandTop = g.feet0 - (g.rows - 1) * g.sh - 124 * k;
      o += `<ellipse id="glow" cx="${n1(w / 2)}" cy="${n1((bandTop + floorY) / 2)}" rx="${n1(Math.min(w * .5, g.cols * g.sw * .75 + 40))}" ry="${n1((floorY - bandTop) * .75 + 20)}" fill="url(#spotG)" style="opacity:var(--spot-o)"/>`;
      // The floor, with boards.
      o += `<rect x="0" y="${n1(floorY)}" width="${w}" height="${n1(front - floorY)}" fill="var(--floor)"/>`;
      const boards = Math.max(1, Math.round((front - floorY) / Math.max(8, 14 * k)));
      for (let i = 1; i < boards; i++) { const y = floorY + (front - floorY) * i / boards; o += `<line x1="0" y1="${n1(y)}" x2="${w}" y2="${n1(y)}" stroke="var(--floor-line)" stroke-width="${n1(Math.max(1, k * 1.2))}"/>`; }
      // Risers and each row of chairs and players, back row first.
      for (let r = g.rows - 1; r >= 0; r--) {
        const y = g.feet0 - r * g.sh, x0 = g.cw * .5, x1 = w - g.cw * .5, hgt = floorY - y;
        o += `<rect x="${n1(x0)}" y="${n1(y)}" width="${n1(x1 - x0)}" height="${n1(hgt)}" fill="var(--riser)"/><rect x="${n1(x0)}" y="${n1(y)}" width="${n1(x1 - x0)}" height="${n1(Math.max(1.5, g.sh * .035))}" fill="var(--riser-top)"/>` +
          `<line x1="${n1(x0)}" y1="${n1(floorY - .5)}" x2="${n1(x1)}" y2="${n1(floorY - .5)}" stroke="var(--riser-line)" stroke-width="${n1(Math.max(1, k * 1.5))}"/>`;
        o += `<g class="rowL" data-r="${r}"><g class="chairs"></g><g class="mus"></g></g>`;
      }
      // The front edge and its lamps.
      o += `<rect x="0" y="${n1(front - g.edgeH)}" width="${w}" height="${n1(g.edgeH + 1)}" fill="var(--edge)"/>`;
      const lamps = Math.max(3, Math.round(w / Math.max(40, 90 * k)));
      for (let i = 0; i < lamps; i++) {
        const x = w * (i + .5) / lamps, r = clamp(5 * k, 2, 9);
        o += `<circle class="lamp" cx="${n1(x)}" cy="${n1(front - g.edgeH)}" r="${n1(r * 3.2)}" fill="url(#lampG)" opacity=".25"/><path d="M${n1(x - r)},${n1(front - g.edgeH)} a${n1(r)},${n1(r)} 0 0 1 ${n1(r * 2)},0 Z" fill="var(--gold)"/>`;
      }
      // The podium, the conductor, and a peek from the wings.
      // The podium stays clear of the window's buttons.
      const podX = clamp(w / 2, g.gap + g.btn + 34 * g.ck, w - g.gap - C.againWidth() - 46 * g.ck), podY = front - g.edgeH - Math.max(1, k * 2);
      o += `<ellipse id="podSpot" cx="${n1(podX)}" cy="${n1(podY - 2)}" rx="${n1(60 * g.ck)}" ry="${n1(14 * g.ck)}" fill="url(#spotG)" style="opacity:var(--spot-o)"/>`;
      o += `<g id="podium" transform="translate(${n1(podX)} ${n1(podY)}) scale(${g.ck.toFixed(4)})"></g>`;
      o += `<g id="condP"><g id="cond"></g></g><g id="peekL"></g><g id="roses"></g><g id="notes"></g>`;
      // Ropes for the sign, then the drapes and the valance.
      const sx = w / 2, sw2 = Math.min(g.signMax, g.signH * 4.2) / 2;
      o += `<path d="M${n1(sx - sw2 * .62)},0 L${n1(sx - sw2 * .62)},${n1(g.signTop + 4)} M${n1(sx + sw2 * .62)},0 L${n1(sx + sw2 * .62)},${n1(g.signTop + 4)}" stroke="var(--rope)" stroke-width="${n1(clamp(k * 2, 1.2, 4))}"/>`;
      const drape = (s) => {
        const a = g.cw * 1.25, b = g.cw * .78;
        const d = s < 0 ? `M0,0 L${n1(a)},0 C${n1(a * .7)},${n1(front * .35)} ${n1(b * 1.1)},${n1(front * .7)} ${n1(b)},${n1(front)} L0,${n1(front)} Z`
          : `M${w},0 L${n1(w - a)},0 C${n1(w - a * .7)},${n1(front * .35)} ${n1(w - b * 1.1)},${n1(front * .7)} ${n1(w - b)},${n1(front)} L${w},${n1(front)} Z`;
        return `<path d="${d}" fill="url(#drapeG)"/>`;
      };
      o += drape(-1) + drape(1);
      // Curtains that close at the end of the song.
      const half = w / 2 + 2;
      const panel = s => `<g class="panel" data-s="${s}" transform="translate(${s < 0 ? -half - 4 : half + 4} 0)"><rect x="${s < 0 ? 0 : w - half}" y="0" width="${n1(half)}" height="${n1(front)}" fill="url(#drapeG)"/>` +
        `<rect x="${s < 0 ? 0 : w - half}" y="${n1(front - Math.max(3, g.valH * .3))}" width="${n1(half)}" height="${n1(Math.max(3, g.valH * .3))}" fill="var(--gold)"/></g>`;
      o += `<g id="panels">${panel(-1)}${panel(1)}</g>`;
      const sc = Math.max(14, g.valH * 1.7), n = Math.ceil(w / sc);
      let sd = `M0,0 L${w},0 L${w},${n1(g.valH * .62)}`;
      for (let i = n; i > 0; i--) sd += ` Q${n1(sc * (i - .5))},${n1(g.valH * 1.25)} ${n1(sc * (i - 1))},${n1(g.valH * .62)}`;
      o += `<path d="${sd} Z" fill="var(--curt)" stroke="var(--gold)" stroke-width="${n1(clamp(g.valH * .12, 1.5, 5))}"/><rect x="0" y="0" width="${w}" height="${n1(g.valH * .32)}" fill="var(--curt-2)"/>`;
      // The audience: animal heads in the front row.
      o += `<g id="aud">${g.audH ? audience() : ''}</g><g id="fly"></g>`;
      svg.innerHTML = o;
      L = {};
      ['podium', 'condP', 'cond', 'peekL', 'roses', 'notes', 'panels', 'aud', 'fly'].forEach(id => L[id] = svg.querySelector('#' + id));
      L.rows = [];
      svg.querySelectorAll('.rowL').forEach(el => L.rows[+el.dataset.r] = { chairs: el.querySelector('.chairs'), mus: el.querySelector('.mus') });
      L.panelEls = [...svg.querySelectorAll('.panel')];
      G.podX = podX; G.podY = podY; G.floorY = floorY; G.bandTop = g.feet0 - (g.rows - 1) * g.sh - 132 * k;
      G.seats = seatList(G);
      let ch = '';
      G.seats.forEach(st => { ch = `<g transform="translate(${n1(st.x)} ${n1(st.y)}) scale(${k.toFixed(4)})">${chairSvg()}</g>`; L.rows[st.r].chairs.insertAdjacentHTML('beforeend', ch); });
    }
    function audience() {
      const g = G, r = g.audH * .42, n = Math.max(4, Math.round(g.w / (g.audH * 1.25))), rnd = C.rng(5);
      let o = '';
      for (let i = 0; i < n; i++) {
        const x = g.w * (i + .5) / n + (rnd() - .5) * r * .5, y = g.front + g.audH * .62 + rnd() * r * .2, kind = i % 4, rr = r * (.9 + rnd() * .2);
        const col = i % 2 ? 'var(--aud)' : 'var(--aud-2)';
        let ears = '';
        if (kind === 0) ears = ball(n1(x - rr * .75), n1(y - rr * .8), n1(rr * .38), col) + ball(n1(x + rr * .75), n1(y - rr * .8), n1(rr * .38), col);
        else if (kind === 1) ears = `<path d="M${n1(x - rr * .9)},${n1(y - rr * .3)} L${n1(x - rr * .7)},${n1(y - rr * 1.35)} L${n1(x - rr * .1)},${n1(y - rr * .85)} Z M${n1(x + rr * .9)},${n1(y - rr * .3)} L${n1(x + rr * .7)},${n1(y - rr * 1.35)} L${n1(x + rr * .1)},${n1(y - rr * .85)} Z" fill="${col}"/>`;
        else if (kind === 2) ears = oval(n1(x - rr * .4), n1(y - rr * 1.5), n1(rr * .26), n1(rr * .75), col, '', -8) + oval(n1(x + rr * .4), n1(y - rr * 1.5), n1(rr * .26), n1(rr * .75), col, '', 8);
        else ears = ball(n1(x + rr * .3), n1(y - rr * 1.02), n1(rr * .4), col);
        const arms = `<g class="arms"><path d="M${n1(x - rr * 1.1)},${n1(y + rr * .9)} L${n1(x - rr * 1.25)},${n1(y - rr * .6)} M${n1(x + rr * 1.1)},${n1(y + rr * .9)} L${n1(x + rr * 1.25)},${n1(y - rr * .6)}" stroke="${col}" stroke-width="${n1(rr * .32)}" stroke-linecap="round"/></g>`;
        o += `<g class="fan" style="animation-delay:${(-(i % 5) * .11).toFixed(2)}s">${arms}${ears}${ball(n1(x), n1(y), n1(rr), col)}${oval(n1(x), n1(y + rr * 1.5), n1(rr * 1.45), n1(rr * .9), col)}</g>`;
      }
      return o;
    }

    // ---- Players on stage ----
    function makeMus(i, hp) {
      const inst = instOf(i), key = speciesOf(i);
      const el = sv('g', { class: 'm' });
      el.innerHTML = `<g class="bob">${musSvg(key, inst, hp)}</g>`;
      el.querySelectorAll('.eye').forEach(e => { e.style.animationDelay = (-((i * 1.37) % 5.6)).toFixed(2) + 's'; });
      const br = el.querySelector('.br'); br.style.animationDelay = (-((i * .71) % 3.4)).toFixed(2) + 's';
      const m = { i, inst, key, el, bob: el.firstChild, pa: el.querySelector('.ia'), pb: el.querySelector('.ib'), pd: el.querySelector('.id'), pi: el.querySelector('.inst'),
        x: 0, y: 0, hits: null, hp: 0, last: -1e9, hn: 0, big: false, walk: null, seat: G.seats[i] };
      L.rows[m.seat.r].mus.appendChild(el);
      INSTR[inst].anim(m, 0, 0);
      return m;
    }
    function place(m, x, y) {
      m.x = x; m.y = y;
      m.el.setAttribute('transform', `translate(${n1(x)} ${n1(y)}) scale(${G.k.toFixed(4)})`);
    }
    function drawCond(view) {
      condView = view;
      L.cond.innerHTML = view ? condSvg(view) : '';
      L.cond.removeAttribute('transform');
      L.podium.innerHTML = podiumSvg(!view);
      if (view) placeCond(G.podX, G.podY - 18 * G.ck);
    }
    function placeCond(x, y) { L.condP.setAttribute('transform', `translate(${n1(x)} ${n1(y)}) scale(${G.ck.toFixed(4)})`); G.cx = x; G.cy = y; }
    function setPeek(on) {
      peekOn = on;
      if (!on) { L.peekL.innerHTML = ''; return; }
      const g = G, x = g.w - g.cw * .82, y = g.front - g.edgeH - 2;
      L.peekL.innerHTML = `<g transform="translate(${n1(x)} ${n1(y)}) scale(${g.ck.toFixed(4)})"><g class="peekA">` +
        `<path d="M30,-4 C10,-2 -6,-4 -20,-10 C-28,-14 -26,-22 -18,-20" stroke="${PINK}" stroke-width="3.4" fill="none" stroke-linecap="round"/>` +
        mirror(ball(-15, -60, 12, MOU, MOU_LN, 1.4) + ball(-15, -60, 7, PINK)) + ball(0, -42, 17, MOU, MOU_LN, 1.4) + eyes(6, -44, false) + ball(0, -36, 2.8, '#ff7d9a') +
        `<path d="M-4,-36 L-16,-38 M-4,-35 L-16,-32" stroke="#6d6a80" stroke-width="1" stroke-linecap="round"/>` + ball(-12, -22, 4.2, MOU, MOU_LN, 1) + `</g></g>`;
    }
    function drawRoses(on) {
      if (!on) { L.roses.innerHTML = ''; return; }
      const g = G, n = clamp(Math.round(g.w / 110), 4, 11), rk = clamp(g.k * 1.25, .6, 3.2), rnd = C.rng(23);
      const y0 = g.floorY + (g.front - g.floorY) * .45, y1 = g.front - g.edgeH - 6 * rk;
      let o = '';
      for (let i = 0; i < n; i++) {
        const x = g.side + (g.w - g.side * 2) * (i + .5) / n + (rnd() - .5) * 20 * rk, y = y0 + (y1 - y0) * rnd();
        if (Math.abs(x - g.podX) < 34 * g.ck + 10 * rk) continue;
        o += `<g class="rose" data-x="${n1(x)}" data-y="${n1(y)}" transform="translate(${n1(x)} ${n1(y)}) rotate(${n1((rnd() - .5) * 50)}) scale(${rk.toFixed(3)})">${roseSvg}</g>`;
      }
      L.roses.innerHTML = o;
    }
    const atGoal = () => S.count >= S.goal;

    // ---- The sign and the banner ----
    function syncSign() {
      const g = G;
      sign.hidden = tableau; banner.hidden = !tableau;
      C.banner(false);
      if (!tableau) {
        const sw = Math.min(g.signMax, g.signH * 4.2);
        Object.assign(sign.style, { left: n1((g.w - sw) / 2) + 'px', top: n1(g.signTop) + 'px', width: n1(sw) + 'px', height: n1(g.signH) + 'px', borderRadius: n1(g.signH * .22) + 'px', borderWidth: n1(clamp(g.signH * .045, 1.5, 3.5)) + 'px' });
        countEl.textContent = t('of', { n: Math.min(S.count, S.goal), goal: S.goal });
        C.fit(countEl, g.signH * .66, 9);
      } else {
        // The banner may use the free space above the band.
        const room = Math.max(g.top - g.signTop - 2, g.bandTop - g.signTop - 4), bh = Math.min(g.signH * 1.2, room), bw = Math.min(g.signMax, bh * 8);
        Object.assign(banner.style, { left: n1((g.w - bw) / 2) + 'px', top: n1(g.signTop) + 'px', width: n1(bw) + 'px', height: n1(bh) + 'px', borderWidth: n1(clamp(bh * .05, 1.5, 4)) + 'px' });
        bname.textContent = C.reward();
        bname.classList.remove('wrap');
        let size = C.fit(bname, bh * .7, 11);
        // A long one goes on more lines, where they make it bigger.
        const small = clamp(Math.min(g.w, g.h) * .045, 11, 18);
        if (size < small || bname.scrollWidth > bname.clientWidth + 1) {
          const bh2 = Math.max(Math.min(g.signH * 1.9, room), 24);
          banner.style.height = n1(bh2) + 'px';
          bname.classList.add('wrap');
          size = C.fit(bname, Math.max(9, bh2 * .4), 9);
        }
        if (size < small * .8 || size < 11) { banner.hidden = true; C.banner(true); }   // (too long to read there: the shell's own banner has it)
      }
    }
    function showBubble(m) {
      clearTimeout(bubbleT);
      bubble.hidden = true;
      const g = G, fs = clamp(g.sw * .16, 11, 34);
      if (g.sw < 52 || !m) return;
      bubble.textContent = t('oneClassBand.part.' + m.inst);
      bubble.style.fontSize = fs + 'px';
      bubble.hidden = false;
      const bw = bubble.offsetWidth, bh = bubble.offsetHeight, k = g.k;
      const st = m.seat, outer = st.x >= g.w / 2 ? 1 : -1, hy = st.y - 96 * k, reach = 32 * k;
      // Beside the head on the outer side, then above the head, then the inner side: the first that hides no one's face.
      const xLo = clamp(g.cw * .35, 4, 20), xHi = g.w - xLo - bw, yLo = g.signTop + g.signH + 3, yHi = g.h - g.bottomTop - bh;
      const face = (q, a) => [q.x - 30 * k * a, q.y - 116 * k, q.x + 30 * k * a, q.y - 58 * k];
      const others = M.filter(x => x !== m && !x.walk).map(x => face(x.seat, 1)), own = face(st, .85);
      const over = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
      let best = null;
      [[outer > 0 ? st.x + reach : st.x - reach - bw, hy - bh / 2], [st.x - bw / 2, st.y - 134 * k - bh], [outer > 0 ? st.x - reach - bw : st.x + reach, hy - bh / 2]].forEach(([x0, y0], i) => {
        const x = clamp(x0, xLo, Math.max(xLo, xHi)), y = clamp(y0, yLo, Math.max(yLo, yHi)), r = [x, y, x + bw, y + bh];
        const cost = others.reduce((s, f) => s + over(r, f), 0) + over(r, own) * 2 + i;
        if (!best || cost < best.cost) best = { x, y, cost };
      });
      Object.assign(bubble.style, { left: n1(best.x) + 'px', top: n1(best.y) + 'px' });
      bubble.classList.remove('show'); void bubble.offsetWidth; bubble.classList.add('show');
      bubbleT = setTimeout(() => { bubble.hidden = true; }, 2300);
    }

    // ---- Motion: one loop moves walkers, players on the beat, notes, and the conductor's baton ----
    function kick() { if (!raf) raf = requestAnimationFrame(loop); }
    function loop(now) {
      raf = 0;
      let more = false;
      for (const m of M) {
        if (m.walk) { more = true; walkStep(m, now); continue; }
        if (m.hits) {
          more = true;
          while (m.hp < m.hits.length && m.hits[m.hp] <= now) { m.last = m.hits[m.hp]; m.hp++; m.hn++; onHit(m); }
          if (m.hp >= m.hits.length && now - m.last > 600) { m.hits = null; m.big = false; }
        }
        const e = now - m.last < 900 ? Math.exp(-(now - m.last) / (m.big ? 220 : 120)) : 0;
        if (m.hits || e > .002 || groove) poseM(m, e, now);
        else if (m.posed) { poseM(m, 0, now); m.posed = false; }
      }
      if (notes.length) { more = true; stepNotes(now); }
      if (condWave) { more = true; waveBaton(now); }
      if (groove && now < groove.until) more = true; else if (groove) { groove = null; M.forEach(m => poseM(m, 0, now)); }
      if (more) kick();
    }
    function poseM(m, e, now) {
      const big = m.big ? 2.2 : 1;
      let sway = 0;
      if (S.rm) e = 0;
      if (groove && !S.rm && now < groove.until && now > groove.t0) sway = Math.sin((now - groove.t0) / groove.beat * Math.PI) * 3.2 * (m.i % 2 ? 1 : -1);
      m.bob.setAttribute('transform', `rotate(${n1(sway)}) translate(0 ${n1(-e * 3 * big)}) scale(${(1 + e * .035 * big).toFixed(3)} ${(1 - e * .035 * big).toFixed(3)})`);
      INSTR[m.inst].anim(m, e, m.hn);
      m.posed = true;
    }
    function onHit(m) {
      if (S.rm) return;
      if (m.big || m.hn % (m.inst === 'xylo' || m.inst === 'drums' ? 2 : 1) === 0 || m.solo) spawnNote(m, m.big);
    }
    function spawnNote(m, big) {
      if (notes.length > (G.w > 900 ? 70 : 44)) return;
      const k = G.k, pt = INSTR[m.inst].note(SP[m.key]), x = m.x + pt[0] * k, y = m.y + pt[1] * k;
      const el = sv('g', { fill: NOTE_COL[m.inst], stroke: 'var(--note-line)', 'stroke-width': '1.4', 'paint-order': 'stroke' });
      el.innerHTML = NOTE_GLYPH[m.hn % 2];
      L.notes.appendChild(el);
      const r = Math.sin(m.hn * 12.9898 + m.i * 78.233) * 43758.5453, rr = r - Math.floor(r);
      notes.push({ el, x, y, t0: performance.now(), dur: 1250 + rr * 350, dx: (rr - .5) * 44 * k + (x > G.w / 2 ? 10 : -10) * k, rise: (62 + rr * 30) * k, s: Math.max(.5, k * (big ? 1.5 : 1.1)) });
    }
    function stepNotes(now) {
      notes = notes.filter(n => {
        const p = (now - n.t0) / n.dur;
        if (p >= 1) { n.el.remove(); return false; }
        const x = n.x + n.dx * p + Math.sin(p * 7) * 4 * G.k, y = n.y - n.rise * C.ease.out(p), s = n.s * (p < .12 ? .4 + p / .12 * .6 : 1);
        n.el.setAttribute('transform', `translate(${n1(x)} ${n1(y)}) scale(${s.toFixed(3)})`);
        n.el.setAttribute('opacity', (p < .6 ? 1 : 1 - (p - .6) / .4).toFixed(2));
        return true;
      });
    }
    function clearNotes() { notes.forEach(n => n.el.remove()); notes = []; }

    // Walking on and off, with a waddle.
    function walkIn(m) {
      const st = m.seat, g = G;
      const fromLeft = st.x < g.w / 2 - 1 || (Math.abs(st.x - g.w / 2) <= 1 && m.i % 2 === 0);
      const x0 = fromLeft ? -g.sw * .6 : g.w + g.sw * .6;
      const dist = Math.abs(st.x - x0), dur = clamp(dist / (g.sw * 4.4) * 1000, 650, 1400);
      m.walk = { x0, x1: st.x, y: st.y, t0: performance.now(), dur, out: false, n: Math.max(2, Math.round(dist / (g.sw * .38))) };
      place(m, x0, st.y);
      kick();
      return dur;
    }
    function walkOut(m) {
      const st = m.seat, g = G, x = m.walk ? m.x : st.x;
      const toLeft = x < g.w / 2 - 1 || (Math.abs(x - g.w / 2) <= 1 && m.i % 2 === 0);
      const x1 = toLeft ? -g.sw * .6 : g.w + g.sw * .6, dist = Math.abs(x1 - x), dur = clamp(dist / (g.sw * 6) * 1000, 420, 900);
      m.hits = null;
      m.walk = { x0: x, x1, y: st.y, t0: performance.now(), dur, out: true, n: Math.max(2, Math.round(dist / (g.sw * .38))) };
      kick();
      return dur;
    }
    function walkStep(m, now) {
      const w = m.walk, k = Math.min(1, (now - w.t0) / w.dur), e = k - Math.sin(2 * Math.PI * k) / (2 * Math.PI) * .5;
      const ph = k * w.n * Math.PI;
      place(m, w.x0 + (w.x1 - w.x0) * e, w.y);
      m.bob.setAttribute('transform', `translate(0 ${n1(-Math.abs(Math.sin(ph)) * 7)}) rotate(${n1(Math.sin(ph) * 6)})`);
      if (k < 1) return;
      m.walk = null;
      if (w.out) { m.el.remove(); M = M.filter(x => x !== m); return; }
      place(m, m.seat.x, m.seat.y);
      m.last = now; m.big = false;
      arrived(m);
    }
    function arrived(m) {
      if (phase !== 'rest') return;
      showBubble(m);
      riff(m);
    }
    // The newest player plays one bar of its part. The others wait quietly.
    function riff(m) {
      killBus();
      M.forEach(x => { if (x !== m && x.solo) { x.hits = null; x.solo = false; } });
      const sg = SONGS[song], ev = partBar(m.inst, sg, 0), lead = .06;
      const t0 = performance.now() + lead * 1000;
      m.hits = ev.filter(e => e.hit).map(e => t0 + e.t * 1000); m.hp = 0; m.solo = true;
      if (C.opt('riffs')) { bus = newBus(); playEvents(ev, lead, 1); }
      kick();
    }
    function waveBaton(now) {
      const w = condWave, el = L.cond.querySelector('.cbat');
      if (!el) return;
      if (now > w.until) { condWave = null; rot(el, 0, 15, -44); return; }
      const b = (now - w.t0) / w.beat;
      let a = 0;
      if (b < 0) { const tb = b + w.lead; a = tb < 0 ? 0 : -Math.max(0, 1 - Math.abs((tb % 1) - .15) * 4) * 26; }
      else a = -Math.abs(Math.sin(b * Math.PI)) * 34 + 10;
      rot(el, a, 15, -44);
      const cb = L.condP.querySelector('#cond');
      if (cb) cb.setAttribute('transform', `translate(0 ${n1(b >= 0 ? -Math.abs(Math.sin(b * Math.PI)) * 3 : 0)})`);
    }

    // ---- Static pictures ----
    function stopAll() {
      showSeq++;
      tweens.forEach(tw => tw.cancel()); tweens.clear();
      timers.forEach(id => clearTimeout(id)); timers.clear();
      clearTimeout(bubbleT); bubble.hidden = true;
      killBus(); clearNotes();
      groove = null; condWave = null;
      cancelAnimationFrame(raf); raf = 0;
      if (L.aud) L.aud.classList.remove('cheer', 'groove');
      win.classList.remove('lit');
      banner.classList.remove('unfurl');
    }
    function drawStatic() {
      stopAll();
      M.forEach(m => m.el.remove()); M = [];
      tableau = atGoal(); phase = tableau ? 'bow' : 'rest';
      const n = Math.min(S.count, G.Mn);
      for (let i = 0; i < n; i++) { const m = makeMus(i, tableau); place(m, m.seat.x, m.seat.y); M.push(m); }
      drawCond(tableau ? 'bow' : null);
      setPeek(!tableau && S.count === S.goal - 1 && S.count > 0);
      drawRoses(tableau);
      L.panelEls.forEach(p => p.setAttribute('transform', `translate(${(+p.dataset.s) * (G.w / 2 + 6)} 0)`));
      syncSign();
      if (tableau) C.showAgain(0);
    }
    function layout(w, hh) {
      G = geometry(w, hh);
      G.bottomTop = Math.max(G.audH + 96 * G.k, G.btn + G.gap * 1.6 + 2);
      build();
      drawStatic();
    }

    // ---- Curtains ----
    function curtains(close, dur) {
      const half = G.w / 2 + 6;
      const tw = C.tween(dur, e => {
        const p = close ? e : 1 - e;
        L.panelEls.forEach(el => el.setAttribute('transform', `translate(${n1((+el.dataset.s) * half * (1 - p))} 0)`));
      }, C.ease.inOut);
      tweens.add(tw);
      return tw.then(ok => { tweens.delete(tw); return ok; });
    }

    // ---- The show at the goal ----
    function jamTimes(sg) { const beat = beatS(sg) * 1000; return { beat, bar: beat * 4, count: beat * 2 }; }
    function scheduleJam(sg, t0, lead, bars) {
      // Players of the same part play together, so the song gets fuller as the band grows.
      const byInst = {};
      M.forEach(m => { (byInst[m.inst] = byInst[m.inst] || []).push(m); });
      const barS = beatS(sg) * 4;
      Object.keys(byInst).forEach(inst => {
        let ev = [];
        bars.forEach((b, bi) => partBar(inst, sg, b).forEach(e => ev.push({ ...e, t: e.t + bi * barS })));
        endBar(inst, sg).forEach(e => ev.push({ ...e, t: e.t + bars.length * barS, end: true }));
        const mult = Math.min(1.9, 1 + .28 * (byInst[inst].length - 1));
        playEvents(ev, lead, mult);
        const hits = ev.filter(e => e.hit);
        byInst[inst].forEach(m => {
          m.hits = hits.map(e => t0 + e.t * 1000); m.hp = 0; m.solo = false;
          m.endAt = t0 + bars.length * barS * 1000;
        });
      });
    }
    async function show() {
      // It stops when anything redraws the stage, such as a resize or a change to Reduce motion.
      const g = C.gen(), sid = ++showSeq, gone = () => g !== C.gen() || sid !== showSeq, sg = SONGS[song], tm = jamTimes(sg);
      phase = 'show';
      clearTimeout(bubbleT); bubble.hidden = true;
      killBus();
      M.forEach(m => { m.hits = null; m.solo = false; if (m.walk) { m.walk = null; place(m, m.seat.x, m.seat.y); m.bob.removeAttribute('transform'); } });
      setPeek(false);
      if (S.rm) {
        // Calm: the band in its bow, and the song plays.
        tableau = true; phase = 'bow';
        M.forEach(m => { m.el.remove(); });
        M = M.map(m => { const x = makeMus(m.i, true); place(x, m.seat.x, m.seat.y); return x; });
        drawCond('bow'); drawRoses(true); syncSign();
        bus = newBus(); scheduleJam(sg, performance.now() + 120, .12, [0, 1, 2, 3]);
        M.forEach(m => { m.hits = null; });
        C.busy(150);
        C.showAgain(0);
        return;
      }
      const run = 950;
      // (Busy while it plays, and not after it's cut short: it's 14 seconds long.)
      let over = false;
      const hold = setInterval(() => { if (over || gone()) clearInterval(hold); else C.busy(400); }, 200);
      C.busy(400);
      // The mouse runs from the wings to the podium.
      drawCond('front');
      const x0 = G.w - G.cw * .6, y0 = G.front - G.edgeH - 2, x1 = G.podX, y1 = G.podY - 18 * G.ck;
      steps();
      const ok = await (() => { const tw = C.tween(run + 260, (e, k) => {
        const kk = Math.min(1, k * (run + 260) / run), hop = k > run / (run + 260) ? Math.sin((k - run / (run + 260)) / (260 / (run + 260)) * Math.PI) * 14 * G.ck : 0;
        const x = x0 + (x1 - x0) * C.ease.out(kk), y = (k > run / (run + 260) ? y1 : y0) - hop - Math.abs(Math.sin(kk * 9 * Math.PI)) * 4 * G.ck;
        placeCond(x, k >= 1 ? y1 : y);
      }, C.ease.lin); tweens.add(tw); return tw; })();
      if (!ok || gone()) return;
      placeCond(x1, y1);
      // It turns to the band and taps twice.
      drawCond('back');
      const t0 = performance.now() + tm.count + 80, lead = (tm.count + 80) / 1000;
      condWave = { t0, beat: tm.beat, lead: 2, until: t0 + tm.bar * 4 };
      tick(.08); tick(.08 + tm.beat / 1000);
      bus = newBus();
      scheduleJam(sg, t0, lead, [0, 1, 2, 3]);
      groove = { t0, beat: tm.beat, until: t0 + tm.bar * 4 };
      win.classList.add('lit');
      win.style.setProperty('--beat', (tm.beat / 1000).toFixed(3) + 's');
      if (L.aud) L.aud.classList.add('groove');
      kick();
      await sleep(t0 - performance.now() + tm.bar * 4 - 40);
      if (gone()) return;
      // Ta-da: everyone jumps on the last chord.
      M.forEach(m => { m.big = true; });
      drawCond('back');
      const cbat = L.cond.querySelector('.cbat'); rot(cbat, -40, 15, -44);
      await sleep(1500);
      if (gone()) return;
      // The curtains close, the audience claps, and the curtains open on the bow.
      if (!(await curtains(true, 600)) || gone()) return;
      applause(2.8);
      if (L.aud) { L.aud.classList.remove('groove'); L.aud.classList.add('cheer'); }
      win.classList.remove('lit');
      tableau = true; phase = 'bow';
      M.forEach(m => m.el.remove());
      M = M.map(m => { const x = makeMus(m.i, true); place(x, m.seat.x, m.seat.y); return x; });
      drawCond('bow'); drawRoses(true); syncSign();
      banner.classList.remove('unfurl'); void banner.offsetWidth; banner.classList.add('unfurl');
      await sleep(500);
      if (gone()) return;
      if (!(await curtains(false, 800)) || gone()) return;
      flyRoses();
      C.snd.bell(1568, { vol: .04 }); C.snd.bell(2093, { vol: .035, at: .12 });
      over = true;
      C.showAgain(200);
      later(() => { if (L.aud) L.aud.classList.remove('cheer'); }, 2600);
    }
    // A few roses fly up from the audience and land on the stage.
    function flyRoses() {
      const list = [...L.roses.querySelectorAll('.rose')];
      list.forEach((el, i) => {
        if (i % 2) return;
        const x = +el.dataset.x, y = +el.dataset.y, sx = x + (G.w / 2 - x) * .2, sy = G.h + 20;
        const tf = el.getAttribute('transform');
        el.setAttribute('opacity', '0');
        later(() => {
          const tw = C.tween(700, (e, k) => {
            const px = sx + (x - sx) * k, py = sy + (y - sy) * k - Math.sin(k * Math.PI) * 60 * G.k;
            el.setAttribute('opacity', '1');
            el.setAttribute('transform', tf.replace(/translate\([^)]*\)/, `translate(${n1(px)} ${n1(py)}) rotate(${n1((1 - k) * 360)})`));
          }, C.ease.lin);
          tweens.add(tw);
          tw.then(() => { tweens.delete(tw); el.setAttribute('transform', tf); el.setAttribute('opacity', '1'); });
        }, i * 90);
      });
    }
    // Encore: tap at the goal and the band plays the last bar again.
    function encore() {
      if (phase !== 'bow') return;
      const sg = SONGS[song];
      killBus(); bus = newBus();
      const t0 = performance.now() + 60;
      scheduleJam(sg, t0, .06, [3]);
      if (S.rm) { M.forEach(m => { m.hits = null; }); return; }
      const tm = jamTimes(sg);
      groove = { t0, beat: tm.beat, until: t0 + tm.bar + 900 };
      later(() => M.forEach(m => { m.big = true; }), tm.bar);
      kick();
    }

    return {
      round() { song = C.pick('song', SONG_KEYS); },
      layout,
      rewardBox: w => ({ x: w * .04, y: G.signTop, w: w * .92, h: G.signH * 1.6 }),
      render(o) {
        if (o.reason === 'again') {
          if (S.rm) { drawStatic(); return; }
          const g = C.gen();
          stopAll();
          C.busy(1500);
          curtains(true, 500).then(ok => {
            if (!ok || g !== C.gen()) return;
            drawStatic();
            L.panelEls.forEach(el => el.setAttribute('transform', 'translate(0 0)'));
            later(() => { if (g === C.gen()) curtains(false, 700); }, 250);
          });
          return;
        }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { syncSign(); show(); return; }
        if (o.dir < 0 && o.from === S.goal) {
          drawStatic();
          C.snd.tone({ f: 520, f2: 380, dur: .14, vol: .05 });
          return;
        }
        if (o.dir > 0) {
          const i = o.to - 1;
          // Someone walking off (a quick Back, then a tap) comes right back.
          M.filter(m => m.walk && m.walk.out && m.i >= i).forEach(m => { m.el.remove(); });
          M = M.filter(m => !(m.walk && m.walk.out && m.i >= i));
          const m = makeMus(i, false);
          M.push(m);
          if (S.rm) { place(m, m.seat.x, m.seat.y); arrived(m); C.busy(80); }
          else { const dur = walkIn(m); steps(); C.busy(dur + 120); }
        } else {
          const i = o.from - 1, m = M.find(x => x.i === i && !(x.walk && x.walk.out));
          clearTimeout(bubbleT); bubble.hidden = true;
          if (m && m.solo) killBus();
          if (m && S.rm) { m.el.remove(); M = M.filter(x => x !== m); }
          else if (m) C.busy(walkOut(m) + 80);
          C.snd.tone({ f: 420, f2: 300, dur: .12, vol: .04 });
        }
        setPeek(S.count === S.goal - 1 && S.count > 0);
        syncSign();
        sign.classList.remove('tick'); void sign.offsetWidth; sign.classList.add('tick');
      },
      bump(dir) { if (dir > 0 && atGoal()) encore(); },
      theme() { if (phase !== 'show') drawStatic(); },
      motion() { drawStatic(); },
      state() {
        const wr = win.getBoundingClientRect(), k = G.k;
        return {
          song, phase, tableau, conductor: condView, peek: peekOn, k: +k.toFixed(3), cols: G.cols, rows: G.rows,
          players: M.filter(m => !m.walk).map(m => m.i), walking: M.filter(m => m.walk).length,
          kinds: M.map(m => m.key + ':' + m.inst),
          seats: (G.seats || []).map(st => [n1(wr.left + st.x - 50 * k), n1(wr.top + st.y - 132 * k), n1(wr.left + st.x + 50 * k), n1(wr.top + st.y)]),
          cond: (() => { const c = L.condP && condView ? L.condP.getBoundingClientRect() : null; return c ? [n1(c.left), n1(c.top), n1(c.right), n1(c.bottom)] : null; })(),
          notes: notes.length, bubble: bubble.hidden ? '' : bubble.textContent, banner: banner.hidden ? '' : bname.textContent
        };
      }
    };
  }
});
