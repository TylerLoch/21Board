/*
 * Class vs. me.
 * A stadium scoreboard over a two-lane field. The class is a yellow school bus full of kids. The teacher is a coffee mug
 * with legs. A tap on the window gives the class a point: the bus drives one stripe closer to the finish and the kids
 * do the wave. The mug button in the corner gives the teacher a point: the mug slurps and hops one stripe.
 * Points for the teacher never take a point from the class. ‹ takes back whichever point came last. Like the hare in the old story, the mug naps when it gets
 * too far ahead (3 by default), and it always naps one step before the finish line, so only the class can win.
 * The class's last point: the bus zooms through the ribbon, the kids throw their arms up, the board's bulbs chase,
 * fireworks pop, the mug wakes with a start, and its steam puffs into a heart: "Good game!". The sign has the reward.
 * Back one step backs the bus up, with a backup beeper. Race again rolls both back to the start.
 */
Carrots.mode({
  key: 'class-vs-me',
  again: 'classVsMe.again',
  canvas: true,
  css: `
    /* ---- Class vs. me ---- */
    :root {
      --sky-1: #86cdf6; --sky-2: #def2ff; --ground: #86c96a; --grass: #58ab4a; --grass-2: #66b957; --chalk: #ffffff;
      --frame: #2f3c57; --frame-hi: #4f5f80; --panel: #0e1626; --panel-2: #172238; --bulb-on: #ffd76a; --bulb-off: #5a4a22;
      --name: #e9eefb; --c-digit: #ffd23f; --m-digit: #84c8ff;
      --sign: #df3b3b; --sign-edge: #ffe0a0; --sign-text: #ffffff; --sign-almost: #e9790f; --sign-won: #ffc531; --sign-won-text: #3a2700;
      --bus: #ffc21a; --bus-edge: #9a6400; --bus-stripe: #2a2a2a; --glass: #d4f0ff; --glass-edge: #8a5c00;
      --mug: #3b82f6; --mug-edge: #1e3a8a; --mug-rim: #a5cdfc; --coffee: #6b3e1f; --mug-face: #0f172a; --shoe: #ef4444; --steam: #ffffff;
      --post: #5b6577; --cloud: #ffffff; --z: #1e3a8a; --bubble: #ffffff; --bubble-text: #1f2937; --bubble-edge: #1f2937;
    }
    :root[data-dark="1"] {
      --sky-1: #070c20; --sky-2: #1a2752; --ground: #1d4527; --grass: #2a6534; --grass-2: #31733c; --chalk: #e6efe6;
      --frame: #36435f; --frame-hi: #56658a; --panel: #090e1a; --panel-2: #111a2c; --bulb-on: #ffd76a; --bulb-off: #3d3318;
      --sign: #d23434; --sign-edge: #ffd98a; --sign-almost: #dc6f0c; --sign-won: #ffc531;
      --bus-edge: #5c3c00; --glass: #a9d8f2; --glass-edge: #5c3c00;
      --mug: #4f8ff7; --mug-edge: #0a1840; --mug-rim: #b3d4fd; --steam: #dbe7ff;
      --post: #3f4859; --z: #d5e4ff; --bubble: #f9fafb;
    }
    #win { background: linear-gradient(180deg, var(--sky-1), var(--sky-2)); }
    #deco, #fx, #fxb { position: absolute; left: 0; top: 0; width: 100%; height: 100%; pointer-events: none; }
    #fxb { z-index: 0; }
    #fx { z-index: 20; }
    #sign {
      position: absolute; z-index: 3; box-sizing: border-box; display: flex; align-items: center; justify-content: center;
      background: var(--sign); border-style: solid; border-color: var(--sign-edge); box-shadow: 0 3px 10px rgba(0, 0, 0, .22);
    }
    #sign.almost { background: var(--sign-almost); }
    #sign.won { background: var(--sign-won); }
    #signtxt { display: block; white-space: nowrap; overflow: hidden; text-align: center; color: var(--sign-text); font-weight: 850; letter-spacing: .01em; }
    #sign.won #signtxt { color: var(--sign-won-text); }
    #board { position: absolute; z-index: 2; box-shadow: 0 6px 16px rgba(0, 0, 0, .28); }
    #mugIn { transform-box: fill-box; transform-origin: 50% 100%; }
    #bulbs { position: absolute; left: 0; top: 0; width: 100%; height: 100%; overflow: visible; }
    .team { position: absolute; }
    .tname { position: absolute; display: flex; align-items: center; justify-content: center; gap: 0; }
    .tname .ico { flex: none; display: block; overflow: visible; }
    /* The mug's legs on the dark board, and on the dark button. */
    .tname .ico, [data-dark="1"] #mebtn svg { --leg: #8fb8f5; }
    .nm { display: block; white-space: nowrap; overflow: hidden; color: var(--name); font-weight: 750; text-align: center; }
    .tnum { position: absolute; display: flex; align-items: center; justify-content: center; overflow: hidden; font-weight: 900; font-variant-numeric: tabular-nums; letter-spacing: -.02em; }
    #tc .tnum { color: var(--c-digit); text-shadow: 0 0 .18em rgba(255, 196, 40, .45); }
    #tm .tnum { color: var(--m-digit); text-shadow: 0 0 .18em rgba(100, 180, 255, .45); }
    .plus { position: absolute; z-index: 4; font-weight: 900; pointer-events: none; white-space: nowrap; }
    #track { position: absolute; z-index: 1; overflow: visible; }
    #bubble {
      position: absolute; z-index: 5; box-sizing: border-box; display: flex; align-items: center; justify-content: center;
      background: var(--bubble); border: 2px solid var(--bubble-edge); border-radius: 999px; pointer-events: none;
    }
    #bubble[hidden] { display: none; }
    #bubble::after {
      content: ""; position: absolute; top: 100%; left: var(--tail, 50%); width: 0; height: 0; transform: translateX(-50%);
      border-left: var(--tw, 8px) solid transparent; border-right: var(--tw, 8px) solid transparent; border-top: var(--th, 10px) solid var(--bubble-edge);
    }
    #bubtxt { display: block; white-space: nowrap; overflow: hidden; text-align: center; color: var(--bubble-text); font-weight: 800; }
    #mebtn {
      right: var(--btn-gap, 10px); bottom: var(--btn-bottom, var(--btn-gap, 10px)); display: flex; align-items: center; justify-content: center;
      gap: calc(var(--btn, 44px) * .08); padding: 0 calc(var(--btn, 44px) * .3) 0 calc(var(--btn, 44px) * .22);
      font-size: calc(var(--btn, 44px) * .42); font-weight: 850; white-space: nowrap; transition: opacity .2s;
    }
    #mebtn svg { height: 64%; width: auto; overflow: visible; }
    #mebtn[hidden] { display: none; }
    #mebtn.capped { opacity: .55; }
    .steam { transform-box: fill-box; transform-origin: 50% 100%; animation: steam 2.4s ease-in-out infinite; }
    .steam.s2 { animation-delay: -1.2s; }
    @keyframes steam { 0%, 100% { transform: translateY(0) scaleY(1); opacity: .9; } 50% { transform: translateY(-10%) scaleY(1.1); opacity: .5; } }
    .zz { transform-box: fill-box; transform-origin: center; animation: zz 2.4s ease-in-out infinite; }
    @keyframes zz { 0%, 100% { transform: translate(0, 0); opacity: 1; } 50% { transform: translate(8%, -14%); opacity: .55; } }
    .beat { transform-box: fill-box; transform-origin: center; animation: beat 1.6s ease-in-out infinite; }
    @keyframes beat { 0%, 100% { transform: scale(1); } 15% { transform: scale(1.18); } 30% { transform: scale(1); } 45% { transform: scale(1.12); } }
    #board.pulse .bulb { animation: bpulse .7s ease-out both; animation-delay: calc(var(--k) * .55s); }
    @keyframes bpulse { 0%, 100% { fill: var(--bulb-on); } 25% { fill: #ffffff; } }
    #board.party .bulb { animation: chase .56s steps(1) infinite; animation-delay: calc(var(--o) * -.28s); }
    @keyframes chase { 0% { fill: #fff6c4; } 50% { fill: var(--bulb-off); } }
    body.rm .steam, body.rm .zz, body.rm .beat, body.rm #board .bulb { animation: none !important; }
    .kid { transform-box: fill-box; }
  `,
  html: `
    <svg id="deco" aria-hidden="true"></svg>
    <canvas id="fxb" aria-hidden="true"></canvas>
    <div id="board">
      <svg id="bulbs" aria-hidden="true"></svg>
      <div class="team" id="tc"><div class="tname"><svg class="ico" aria-hidden="true"></svg><span class="nm"></span></div><div class="tnum"></div></div>
      <div class="team" id="tm"><div class="tname"><svg class="ico" aria-hidden="true"></svg><span class="nm"></span></div><div class="tnum"></div></div>
    </div>
    <div id="sign"><span id="signtxt"></span></div>
    <svg id="track" aria-hidden="true"></svg>
    <div id="bubble" hidden><span id="bubtxt"></span></div>
    <canvas id="fx" aria-hidden="true"></canvas>
    <button id="mebtn" class="wbtn nostep" type="button"></button>
  `,
  start(C) {
    'use strict';
    const { S, t, clamp, sleep } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), deco = $('deco'), sign = $('sign'), signTxt = $('signtxt'), board = $('board'), bulbs = $('bulbs');
    const track = $('track'), bubble = $('bubble'), bubTxt = $('bubtxt'), fx = $('fx'), fxb = $('fxb'), meBtn = $('mebtn');
    const TEAM = [$('tc'), $('tm')].map(el => ({ el, name: el.querySelector('.tname'), ico: el.querySelector('.ico'), nm: el.querySelector('.nm'), num: el.querySelector('.tnum') }));
    const n1 = v => Math.round(v * 10) / 10;
    const COLORS = ['#ffd23f', '#ff5c8a', '#7cc4ff', '#5be37d', '#ffffff', '#ff9f1c', '#b98cff'];
    const SKIN = ['#f3c9a4', '#8d5524', '#e0ac69', '#c68642', '#ffdcb5', '#a0522d', '#d9a066'];
    const HAIR = ['#2b1a12', '#111111', '#d9a441', '#6b3b1f', '#b5562b', '#3a2a1a'];
    const SHIRT = ['#ef4444', '#22c55e', '#a855f7', '#f97316', '#06b6d4', '#ec4899'];

    let L = {}, E = {}, me = 0, lead = 3, seed = 7, won = false, naming = false;
    let busX = 0, mugX = 0, busTw = null, mugTw = null, ribTw = null, mood = 'run', ribbon = 'tied', signKey = 'race', fxRaf = 0, kids = [];

    // An ending stops at a new count, and at a redraw, such as a new size.
    let turn = 0; const now = () => C.gen() + '.' + turn;
    // The teacher's points, kept with the round they were scored in: for each, how many the class had. So ‹ knows whose
    // point came last.
    let mine = [];
    function readMine() {
      const k = C.kept(), list = k.run === C.seed(9) && Array.isArray(k.mine) ? k.mine : [];
      mine = list.filter(n => Number.isInteger(n) && n >= 0 && n < S.goal).slice(0, S.goal - 1);
      me = mine.length;
    }
    function keepMine() { me = mine.length; C.keep({ run: C.seed(9), mine }); }
    const teamName = () => C.word('team') || t('classVsMe.klass');
    const meName = () => C.word('name') || t('classVsMe.me');
    const capMax = () => Math.max(0, Math.min(S.goal - 1, lead > 0 ? S.count + lead : S.goal - 1));
    const napping = () => !won && me >= capMax();
    const xAt = k => L.xs + (L.xF - L.xs) * k / S.goal;
    const busPos = k => k >= S.goal ? L.xGoal : xAt(k);
    const mugPos = k => xAt(Math.min(k, S.goal - 1));
    const box = (x, y, w, h) => ({ x, y, w, h });
    const place = (el, b) => Object.assign(el.style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' });

    // ---- Pictures ----
    function kidSvg(u, hx, hy, r, i, arms) {
      const P = v => n1(v * u), sk = SKIN[i % SKIN.length], hr = HAIR[(i * 5 + 1) % HAIR.length], sh = SHIRT[(i * 3 + 2) % SHIRT.length];
      let o = `<g class="kid">`;
      o += `<rect x="${P(hx - r * 1.15)}" y="${P(hy + r * .72)}" width="${P(r * 2.3)}" height="${P(r * .9)}" rx="${P(r * .4)}" fill="${sh}"/>`;
      if (arms) {
        const aw = n1(Math.max(1, r * .38 * u));
        [-1, 1].forEach(sd => {
          o += `<path d="M${P(hx + sd * r * .85)},${P(hy + r * .8)} L${P(hx + sd * r * 1.45)},${P(hy - r * 1.9)}" stroke="${sk}" stroke-width="${aw}" stroke-linecap="round"/>`;
          o += `<circle cx="${P(hx + sd * r * 1.5)}" cy="${P(hy - r * 2.05)}" r="${P(r * .32)}" fill="${sk}"/>`;
        });
      }
      o += `<circle cx="${P(hx)}" cy="${P(hy)}" r="${P(r)}" fill="${sk}"/>`;
      const style = i % 4;
      o += `<path d="M${P(hx - r * 1.02)},${P(hy - r * .05)} A${P(r * 1.02)},${P(r * 1.02)} 0 0 1 ${P(hx + r * 1.02)},${P(hy - r * .05)} Q${P(hx)},${P(hy - r * .55)} ${P(hx - r * 1.02)},${P(hy - r * .05)}Z" fill="${hr}"/>`;
      if (style === 1) o += `<circle cx="${P(hx - r * .98)}" cy="${P(hy - r * .05)}" r="${P(r * .42)}" fill="${hr}"/><circle cx="${P(hx + r * .98)}" cy="${P(hy - r * .05)}" r="${P(r * .42)}" fill="${hr}"/>`;
      if (style === 2) o += `<circle cx="${P(hx)}" cy="${P(hy - r * 1.08)}" r="${P(r * .42)}" fill="${hr}"/>`;
      if (style === 3) o += [-.6, 0, .6].map(dx => `<circle cx="${P(hx + dx * r)}" cy="${P(hy - r * .72)}" r="${P(r * .45)}" fill="${hr}"/>`).join('');
      if (r * u >= 3.5) {
        o += `<circle cx="${P(hx - r * .36)}" cy="${P(hy + r * .12)}" r="${P(r * .14)}" fill="#24180f"/><circle cx="${P(hx + r * .36)}" cy="${P(hy + r * .12)}" r="${P(r * .14)}" fill="#24180f"/>`;
        o += arms ? `<ellipse cx="${P(hx)}" cy="${P(hy + r * .52)}" rx="${P(r * .24)}" ry="${P(r * .2)}" fill="#7a1f2b"/>`
          : `<path d="M${P(hx - r * .3)},${P(hy + r * .42)} Q${P(hx)},${P(hy + r * .7)} ${P(hx + r * .3)},${P(hy + r * .42)}" stroke="#4a2a1a" stroke-width="${n1(Math.max(.7, r * .12 * u))}" fill="none" stroke-linecap="round"/>`;
      }
      return o + '</g>';
    }
    // The bus, drawn around (0, 0) with its front at x = 0. u is its height.
    function busSvg(u, arms, o2 = {}) {
      const P = v => n1(v * u), sw = n1(Math.max(1, .035 * u));
      const nWin = o2.nWin || (u >= 34 ? 4 : u >= 16 ? 3 : 2);
      let o = o2.icon ? '' : `<ellipse cx="${P(-.86)}" cy="${P(.47)}" rx="${P(.9)}" ry="${P(.05)}" fill="#000" opacity=".18"/>`;
      o += `<path d="M${P(-1.64)},${P(-.44)} L${P(-.47)},${P(-.44)} Q${P(-.39)},${P(-.44)} ${P(-.37)},${P(-.36)} L${P(-.32)},${P(-.12)} L${P(-.08)},${P(-.09)} Q${P(0)},${P(-.08)} ${P(0)},${P(0)} L${P(0)},${P(.27)} L${P(-1.72)},${P(.27)} L${P(-1.72)},${P(-.36)} Q${P(-1.72)},${P(-.44)} ${P(-1.64)},${P(-.44)}Z" fill="var(--bus)" stroke="var(--bus-edge)" stroke-width="${sw}" stroke-linejoin="round"/>`;
      o += `<rect x="${P(-1.7)}" y="${P(.03)}" width="${P(1.69)}" height="${P(.055)}" fill="var(--bus-stripe)"/><rect x="${P(-1.7)}" y="${P(.14)}" width="${P(1.69)}" height="${P(.03)}" fill="var(--bus-stripe)" opacity=".75"/>`;
      o += `<path d="M${P(-.46)},${P(-.38)} L${P(-.41)},${P(-.38)} L${P(-.355)},${P(-.15)} L${P(-.46)},${P(-.15)}Z" fill="var(--glass)" stroke="var(--glass-edge)" stroke-width="${n1(sw * .6)}" stroke-linejoin="round"/>`;
      const x0 = -1.6, x1 = -.53, gp = .05, ww = (x1 - x0 - gp * (nWin - 1)) / nWin, wins = [];
      for (let i = 0; i < nWin; i++) {
        const wx = x0 + i * (ww + gp);
        wins.push(wx + ww / 2);
        o += `<rect x="${P(wx)}" y="${P(-.38)}" width="${P(ww)}" height="${P(.28)}" rx="${P(.03)}" fill="var(--glass)" stroke="var(--glass-edge)" stroke-width="${n1(sw * .6)}"/>`;
      }
      const r = Math.min(ww * .3, .092);
      wins.forEach((hx, i) => { o += kidSvg(u, hx, -.215, r, i + (o2.k || 0), arms); });
      o += `<circle cx="${P(-.045)}" cy="${P(.0)}" r="${P(.045)}" fill="#fff7c7" stroke="var(--bus-edge)" stroke-width="${n1(sw * .6)}"/>`;
      o += `<rect x="${P(-.07)}" y="${P(.17)}" width="${P(.1)}" height="${P(.08)}" rx="${P(.02)}" fill="#4b5563"/>`;
      o += `<rect x="${P(-1.76)}" y="${P(-.02)}" width="${P(.05)}" height="${P(.1)}" rx="${P(.015)}" fill="#ef4444"/>`;
      o += `<rect class="rev" x="${P(-1.76)}" y="${P(.1)}" width="${P(.05)}" height="${P(.07)}" rx="${P(.015)}" fill="#ffffff" opacity="0"/>`;
      [-1.36, -.31].forEach(wx => {
        const R = .17;
        o += `<g class="wh" data-x="${P(wx)}" data-y="${P(.28)}" transform="translate(${P(wx)} ${P(.28)})"><circle r="${P(R)}" fill="#262626"/><circle r="${P(R * .5)}" fill="#c9ccd1"/><rect x="${P(-R * .09)}" y="${P(-R * .5)}" width="${P(R * .18)}" height="${P(R * .5)}" fill="#3b3b3b"/><circle r="${P(R * .14)}" fill="#3b3b3b"/></g>`;
      });
      return o;
    }
    const heartPath = (x, y, s) => `M${n1(x)},${n1(y + s * .9)} C${n1(x - s * 1.5)},${n1(y - s * .1)} ${n1(x - s * .7)},${n1(y - s * 1.2)} ${n1(x)},${n1(y - s * .35)} C${n1(x + s * .7)},${n1(y - s * 1.2)} ${n1(x + s * 1.5)},${n1(y - s * .1)} ${n1(x)},${n1(y + s * .9)}Z`;
    // The mug, drawn around (0, 0) with its front at x = 0. u is its height. mood: run, nap, wow, happy.
    function mugSvg(u, md, o2 = {}) {
      const P = v => n1(v * u), sw = n1(Math.max(1, .035 * u)), anim = !o2.icon;
      let o = o2.icon ? '' : `<ellipse cx="${P(-.36)}" cy="${P(.47)}" rx="${P(.42)}" ry="${P(.05)}" fill="#000" opacity=".18"/>`;
      // Legs: two poses, swapped while it runs.
      const leg = (a, b) => [[-.44, a], [-.2, b]].map(([hx, [fx2, fy]]) => `<path d="M${P(hx)},${P(.26)} L${P(fx2)},${P(fy)}" stroke="var(--leg, var(--mug-edge))" stroke-width="${n1(Math.max(1.2, .05 * u))}" stroke-linecap="round"/><ellipse cx="${P(fx2 + .03)}" cy="${P(fy + .01)}" rx="${P(.07)}" ry="${P(.038)}" fill="var(--shoe)"/>`).join('');
      o += `<g class="legA">${md === 'nap' ? leg([-.36, .44], [-.12, .44]) : leg([-.56, .43], [-.06, .44])}</g>`;
      o += `<g class="legB" style="display:none">${leg([-.4, .45], [-.24, .45])}</g>`;
      o += `<path d="M${P(-.64)},${P(-.24)} C${P(-.93)},${P(-.27)} ${P(-.93)},${P(.13)} ${P(-.62)},${P(.1)}" stroke="var(--mug-edge)" stroke-width="${P(.16)}" fill="none" stroke-linecap="round"/>`;
      o += `<path d="M${P(-.64)},${P(-.24)} C${P(-.93)},${P(-.27)} ${P(-.93)},${P(.13)} ${P(-.62)},${P(.1)}" stroke="var(--mug)" stroke-width="${P(.08)}" fill="none" stroke-linecap="round"/>`;
      o += `<path d="M${P(-.66)},${P(-.36)} L${P(0)},${P(-.36)} L${P(-.04)},${P(.19)} Q${P(-.05)},${P(.27)} ${P(-.13)},${P(.27)} L${P(-.53)},${P(.27)} Q${P(-.61)},${P(.27)} ${P(-.62)},${P(.19)}Z" fill="var(--mug)" stroke="var(--mug-edge)" stroke-width="${sw}" stroke-linejoin="round"/>`;
      o += `<path d="M${P(-.623)},${P(.1)} L${P(-.031)},${P(.1)} L${P(-.035)},${P(.15)} L${P(-.62)},${P(.15)}Z" fill="#ffffff" opacity=".28"/>`;
      o += `<ellipse cx="${P(-.33)}" cy="${P(-.36)}" rx="${P(.33)}" ry="${P(.075)}" fill="var(--mug-rim)" stroke="var(--mug-edge)" stroke-width="${sw}"/>`;
      o += `<ellipse cx="${P(-.33)}" cy="${P(-.352)}" rx="${P(.26)}" ry="${P(.045)}" fill="var(--coffee)"/>`;
      o += `<ellipse cx="${P(-.33)}" cy="${P(-.06)}" rx="${P(.06)}" ry="${P(.035)}" fill="#ff8fb0" opacity=".6"/><ellipse cx="${P(-.06)}" cy="${P(-.06)}" rx="${P(.045)}" ry="${P(.03)}" fill="#ff8fb0" opacity=".6"/>`;
      const fw = n1(Math.max(1, .028 * u)), F = 'var(--mug-face)';
      if (md === 'nap') {
        o += `<path d="M${P(-.27)},${P(-.15)} q${P(.04)},${P(.035)} ${P(.08)},0 M${P(-.14)},${P(-.15)} q${P(.04)},${P(.035)} ${P(.08)},0" stroke="${F}" stroke-width="${fw}" fill="none" stroke-linecap="round"/>`;
        o += `<ellipse cx="${P(-.17)}" cy="${P(-.03)}" rx="${P(.025)}" ry="${P(.02)}" fill="${F}"/>`;
      } else if (md === 'happy') {
        o += `<path d="M${P(-.27)},${P(-.13)} q${P(.04)},${P(-.06)} ${P(.08)},0 M${P(-.14)},${P(-.13)} q${P(.04)},${P(-.06)} ${P(.08)},0" stroke="${F}" stroke-width="${fw}" fill="none" stroke-linecap="round"/>`;
        o += `<path d="M${P(-.26)},${P(-.05)} Q${P(-.17)},${P(.07)} ${P(-.08)},${P(-.05)}Z" fill="#7a1f2b" stroke="${F}" stroke-width="${n1(fw * .7)}" stroke-linejoin="round"/>`;
      } else {
        const big = md === 'wow' ? 1.35 : 1;
        [-.23, -.1].forEach(x => { o += `<ellipse cx="${P(x)}" cy="${P(-.15)}" rx="${P(.038 * big)}" ry="${P(.052 * big)}" fill="${F}"/><circle cx="${P(x + .012)}" cy="${P(-.168)}" r="${P(.014 * big)}" fill="#fff"/>`; });
        o += md === 'wow' ? `<ellipse cx="${P(-.165)}" cy="${P(-.03)}" rx="${P(.035)}" ry="${P(.045)}" fill="${F}"/>`
          : `<path d="M${P(-.24)},${P(-.06)} Q${P(-.165)},${P(.0)} ${P(-.09)},${P(-.06)}" stroke="${F}" stroke-width="${fw}" fill="none" stroke-linecap="round"/>`;
      }
      if (md === 'happy') o += `<path class="${anim ? 'beat' : ''}" d="${heartPath(-.33 * u, -.6 * u, .13 * u)}" fill="#ff5c8a"/>`;
      else {
        const op = md === 'nap' ? .5 : .9;
        o += `<path class="${anim ? 'steam' : ''}" d="M${P(-.42)},${P(-.46)} c${P(-.06)},${P(-.07)} ${P(.06)},${P(-.12)} 0,${P(-.2)}" stroke="var(--steam)" stroke-width="${n1(Math.max(1, .04 * u))}" fill="none" stroke-linecap="round" opacity="${op}"/>`;
        o += `<path class="${anim ? 'steam s2' : ''}" d="M${P(-.24)},${P(-.47)} c${P(-.06)},${P(-.07)} ${P(.06)},${P(-.12)} 0,${P(-.22)}" stroke="var(--steam)" stroke-width="${n1(Math.max(1, .04 * u))}" fill="none" stroke-linecap="round" opacity="${op}"/>`;
      }
      if (md === 'nap' && !o2.icon) {
        const z = (x, y, s) => `M${P(x)},${P(y)} h${P(s)} l${P(-s)},${P(s)} h${P(s)}`;
        o += `<path class="zz" d="${z(-.02, -.66, .11)} ${z(.12, -.86, .15)}" stroke="var(--z)" stroke-width="${n1(Math.max(1.2, .035 * u))}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
      if (md === 'wow') o += `<path d="M${P(.08)},${P(-.92)} L${P(.06)},${P(-.66)}" stroke="var(--z)" stroke-width="${n1(Math.max(1.5, .06 * u))}" stroke-linecap="round"/><circle cx="${P(.055)}" cy="${P(-.56)}" r="${P(.035)}" fill="var(--z)"/>`;
      return o;
    }

    // ---- Layout ----
    const cssPx = (name, def) => parseFloat(getComputedStyle(win).getPropertyValue(name)) || def;
    function geometry(w, hh) {
      const btn = cssPx('--btn', 40), gap = cssPx('--btn-gap', 8);
      const pad = clamp(Math.min(w, hh) * .03, 4, 26), rowH = btn + gap * 2;
      const top = pad, bot = hh - rowH, CW = w - pad * 2, CH = bot - top;
      const g = { w, h: hh, btn, gap, pad, top, bot, CW, CH, wide: CW / CH > 2.3 };
      if (g.wide) {
        const colW = Math.min(CW * .45, CH * 2);
        const sH = clamp(Math.min(CH * .15, colW * .11), 17, 60);
        g.board = box(pad, top + sH * .8, colW, CH - sH * .8);
        g.sign = box(pad + colW * .1, top, colW * .8, sH);
        const tx = pad + colW + clamp(CW * .025, 6, 32), tw = w - pad - tx;
        const laneH = Math.min(CH * .44, tw * .21), th = laneH * 2 / .86;
        g.track = box(tx, bot - th, tw, th);
      } else {
        const sH = clamp(Math.min(CH * .1, CW * .075), 17, 64);
        const over = .8, gapY = clamp(CH * .025, 3, 18), rest = CH - sH * over - gapY;
        let th = Math.min(CW * .3, rest * .42);
        let bh = rest - th, bw = Math.min(CW, bh * (bh < 90 ? 4.2 : 2.8));
        if (bh > bw * 1.15) { th += bh - bw * 1.15; bh = bw * 1.15; }
        const bx = pad + (CW - bw) / 2, by = top + sH * over;
        g.board = box(bx, by, bw, bh);
        g.track = box(pad, bot - th, CW, th);
        const sw = Math.min(bw * .8, CW), sx = bx + (bw - sw) / 2;
        g.sign = box(sx, top, sw, sH);
      }
      return g;
    }
    function layout(w, hh) {
      stopAll();
      L = geometry(w, hh);
      // The sign sits on the board's top edge, like a plate.
      place(sign, L.sign);
      const sb = Math.max(1.5, L.sign.h * .08);
      Object.assign(sign.style, { borderWidth: sb + 'px', borderRadius: L.sign.h * .32 + 'px' });
      Object.assign(signTxt.style, { width: Math.max(10, L.sign.w - L.sign.h * .5) + 'px', height: Math.max(10, L.sign.h - sb * 2) + 'px', lineHeight: Math.max(10, L.sign.h - sb * 2) + 'px' });
      buildBoard();
      buildTrack();
      buildDeco();
      const dpr = C.dpr() || 1;
      [fx, fxb].forEach(cv => { cv.width = Math.round(w * dpr); cv.height = Math.round(hh * dpr); cv.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0); });
      drawStatic();
    }
    function buildBoard() {
      const b = L.board, W = b.w, H = b.h;
      place(board, b);
      const fr = clamp(Math.min(W, H) * .075, 3, 22);
      L.fr = fr;
      board.style.borderRadius = n1(fr * 1.3) + 'px';
      const ix = fr, iy = fr, iw = W - 2 * fr, ih = H - 2 * fr, gi = clamp(Math.min(iw, ih) * .04, 2, 14);
      const row = iw / ih >= 1.25;
      const cellH = row ? ih - gi * 2 : (ih - gi * 3) / 2;
      const compact = cellH < 64;
      let cells, bolt;
      if (row) {
        const bw = clamp(Math.min(ih * .28, iw * .08), 8, 80), cw = (iw - bw - gi * 2) / 2;
        cells = [box(ix + gi, iy + gi, cw - gi * .5, cellH), box(ix + iw - gi - cw + gi * .5, iy + gi, cw - gi * .5, cellH)];
        bolt = { x: ix + iw / 2, y: iy + ih / 2, s: Math.min(bw * .9, ih * .4), rot: 0 };
      } else {
        cells = [box(ix + gi, iy + gi, iw - gi * 2, cellH), box(ix + gi, iy + gi * 2 + cellH, iw - gi * 2, cellH)];
        bolt = null;
      }
      L.cells = cells; L.compact = compact; L.row = row;
      // Frame, panel, bulbs, and the lightning bolt between the scores.
      let o = `<rect x="0" y="0" width="${n1(W)}" height="${n1(H)}" rx="${n1(fr * 1.3)}" fill="var(--frame)"/>`;
      o += `<rect x="${n1(fr * .18)}" y="${n1(fr * .18)}" width="${n1(W - fr * .36)}" height="${n1(H - fr * .36)}" rx="${n1(fr * 1.15)}" fill="none" stroke="var(--frame-hi)" stroke-width="${n1(Math.max(1, fr * .12))}"/>`;
      o += `<rect x="${n1(ix)}" y="${n1(iy)}" width="${n1(iw)}" height="${n1(ih)}" rx="${n1(fr * .55)}" fill="var(--panel)"/>`;
      cells.forEach(c => { o += `<rect x="${n1(c.x)}" y="${n1(c.y)}" width="${n1(c.w)}" height="${n1(c.h)}" rx="${n1(Math.min(c.w, c.h) * .08)}" fill="var(--panel-2)"/>`; });
      if (fr >= 6) {
        const x0 = fr / 2, y0 = fr / 2, x1 = W - fr / 2, y1 = H - fr / 2, sp = fr * 1.6, pts = [];
        const edge = (ax, ay, bx, by) => { const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / sp)); for (let i = 0; i < n; i++) pts.push([ax + (bx - ax) * i / n, ay + (by - ay) * i / n]); };
        edge(x0, y0, x1, y0); edge(x1, y0, x1, y1); edge(x1, y1, x0, y1); edge(x0, y1, x0, y0);
        pts.forEach(([x, y], i) => { o += `<circle class="bulb" style="--k:${(i / pts.length).toFixed(3)};--o:${i % 2}" cx="${n1(x)}" cy="${n1(y)}" r="${n1(fr * .27)}" fill="var(--bulb-on)"/>`; });
      }
      if (bolt) {
        const s = bolt.s;
        o += `<path d="M${n1(bolt.x + s * .18)},${n1(bolt.y - s)} L${n1(bolt.x - s * .42)},${n1(bolt.y + s * .12)} L${n1(bolt.x - s * .02)},${n1(bolt.y + s * .12)} L${n1(bolt.x - s * .2)},${n1(bolt.y + s)} L${n1(bolt.x + s * .42)},${n1(bolt.y - s * .16)} L${n1(bolt.x + s * .02)},${n1(bolt.y - s * .16)}Z" fill="#fff3b0" stroke="#e7a400" stroke-width="${n1(Math.max(1, s * .06))}" stroke-linejoin="round"/>`;
      } else {
        const c0 = cells[0], y = c0.y + c0.h + gi / 2;
        o += `<line x1="${n1(c0.x + c0.w * .3)}" y1="${n1(y)}" x2="${n1(c0.x + c0.w * .7)}" y2="${n1(y)}" stroke="var(--frame-hi)" stroke-width="${n1(Math.max(1, gi * .3))}" stroke-linecap="round"/>`;
      }
      bulbs.setAttribute('viewBox', `0 0 ${n1(W)} ${n1(H)}`);
      bulbs.innerHTML = o;
      // The two teams: a picture and a name over a big number. Small boards drop the name.
      cells.forEach((c, i) => {
        const T = TEAM[i];
        place(T.el, c);
        const p = Math.max(2, Math.min(c.w, c.h) * .05);
        const ab = i === 0 ? 1.84 : .8; // the picture's width for each unit of height
        if (compact) {
          const ih2 = Math.min(c.h * .62, (c.w * .36) / ab);
          T.nm.style.display = 'none';
          place(T.name, box(p, 0, ih2 * ab, c.h));
          sizeIco(T.ico, i, ih2);
          place(T.num, box(p * 2 + ih2 * ab, 0, c.w - ih2 * ab - p * 3, c.h));
        } else {
          const nh = clamp(c.h * .25, 12, 76), ih2 = nh * .86, iw2 = ih2 * ab, g2 = nh * .22;
          T.nm.style.display = '';
          place(T.name, box(p, p * .6, c.w - p * 2, nh));
          sizeIco(T.ico, i, ih2);
          T.ico.style.marginRight = g2 + 'px';
          Object.assign(T.nm.style, { width: 'auto', maxWidth: Math.max(10, c.w - p * 2 - iw2 - g2) + 'px', height: nh + 'px', lineHeight: nh + 'px' });
          place(T.num, box(p, nh + p, c.w - p * 2, c.h - nh - p * 1.6));
        }
        T.num.style.lineHeight = T.num.style.height;
      });
      // Both numbers share one size, sized for two digits.
      let fs = 1e9;
      TEAM.forEach(T => { T.num.textContent = '88'; fs = Math.min(fs, C.fit(T.num, parseFloat(T.num.style.height) * .95, 9)); });
      TEAM.forEach(T => { T.num.style.fontSize = fs + 'px'; });
      L.numFs = fs;
    }
    function sizeIco(svg, i, hgt) {
      const vb = i === 0 ? [-180, -60, 186, 106] : [-98, -82, 106, 132];
      const u = 100, ww = hgt * vb[2] / vb[3];
      svg.setAttribute('viewBox', vb.join(' '));
      svg.setAttribute('width', n1(ww)); svg.setAttribute('height', n1(hgt));
      svg.style.width = n1(ww) + 'px'; svg.style.height = n1(hgt) + 'px';
      svg.innerHTML = i === 0 ? busSvg(u, false, { icon: true, nWin: 3 }) : mugSvg(u, 'run', { icon: true });
    }
    function buildTrack() {
      const T = L.track, tw = T.w, th = T.h;
      place(track, T);
      track.setAttribute('viewBox', `0 0 ${n1(tw)} ${n1(th)}`);
      const my = th * .07, laneH = (th - my * 2) / 2, mx = Math.max(3, Math.min(tw * .015, th * .08));
      const rH = laneH * .8, busW = rH * 1.78;
      const xs = mx + busW + mx * .6, xGoal = tw - mx * 1.2, xF = xGoal - busW * .58;
      Object.assign(L, { my, laneH, mx, rH, busW, xs, xF, xGoal, yC: my + laneH * .5, yM: my + laneH * 1.5 });
      const chalk = n1(Math.max(1.2, laneH * .035));
      let o = `<rect x="0" y="0" width="${n1(tw)}" height="${n1(th)}" rx="${n1(Math.min(th * .1, 18))}" fill="var(--grass)"/>`;
      // One mowed stripe for each step.
      for (let k = 0; k < S.goal; k++) if (k % 2) o += `<rect x="${n1(xAt(k))}" y="0" width="${n1(xAt(k + 1) - xAt(k))}" height="${n1(th)}" fill="var(--grass-2)"/>`;
      [my, my + laneH, my + laneH * 2].forEach(y => { o += `<line x1="${n1(mx * .6)}" y1="${n1(y)}" x2="${n1(tw - mx * .6)}" y2="${n1(y)}" stroke="var(--chalk)" stroke-width="${chalk}" stroke-linecap="round" opacity=".85"/>`; });
      o += `<line x1="${n1(xs)}" y1="${n1(my)}" x2="${n1(xs)}" y2="${n1(my + laneH * 2)}" stroke="var(--chalk)" stroke-width="${n1(chalk * 1.6)}" opacity=".9"/>`;
      const tk = laneH * .12;
      if ((xF - xs) / S.goal >= 6) for (let k = 1; k < S.goal; k++) { const x = n1(xAt(k)); [my, my + laneH, my + laneH * 2].forEach(y => { o += `<line x1="${x}" y1="${n1(y - tk)}" x2="${x}" y2="${n1(y + tk)}" stroke="var(--chalk)" stroke-width="${chalk}" opacity=".7"/>`; }); }
      // The finish: a checkered strip and a red ribbon.
      const cw = clamp(laneH * .24, 4, 30), rows = Math.max(4, Math.round(laneH * 2 / (cw / 2))), sq = laneH * 2 / rows;
      o += `<rect x="${n1(xF - cw / 2)}" y="${n1(my)}" width="${n1(cw)}" height="${n1(laneH * 2)}" fill="#ffffff"/>`;
      for (let r = 0; r < rows; r++) for (let c = 0; c < 2; c++) if ((r + c) % 2) o += `<rect x="${n1(xF - cw / 2 + c * cw / 2)}" y="${n1(my + r * sq)}" width="${n1(cw / 2)}" height="${n1(sq)}" fill="#1f2937"/>`;
      const xR = xF + cw / 2 + Math.max(1.5, cw * .25), rw = n1(Math.max(2, laneH * .06));
      L.xR = xR;
      o += `<g id="rib"><line class="rib" id="ribT" x1="${n1(xR)}" y1="${n1(my)}" x2="${n1(xR)}" y2="${n1(my + laneH)}" stroke="#ff2e55" stroke-width="${rw}" stroke-linecap="round"/>`;
      o += `<line class="rib" id="ribB" x1="${n1(xR)}" y1="${n1(my + laneH * 2)}" x2="${n1(xR)}" y2="${n1(my + laneH)}" stroke="#ff2e55" stroke-width="${rw}" stroke-linecap="round"/>`;
      o += `<circle cx="${n1(xR)}" cy="${n1(my)}" r="${n1(rw * 1.3)}" fill="#ffffff" stroke="#6b7280" stroke-width="1"/><circle cx="${n1(xR)}" cy="${n1(my + laneH * 2)}" r="${n1(rw * 1.3)}" fill="#ffffff" stroke="#6b7280" stroke-width="1"/></g>`;
      o += `<g id="mug"><g id="mugIn"></g></g><g id="bus"><g id="busIn"></g></g>`;
      track.innerHTML = o;
      E = {}; ['rib', 'ribT', 'ribB', 'mug', 'mugIn', 'bus', 'busIn'].forEach(id => E[id] = track.querySelector('#' + id));
    }
    function buildDeco() {
      const { w, h } = L, r = C.rng(seed * 13 + 5), dark = C.dark();
      const gy = L.track.y + L.track.h * .2;
      let o = `<rect x="0" y="${n1(gy)}" width="${n1(w)}" height="${n1(h - gy)}" fill="var(--ground)"/>`;
      const skyB = Math.min(gy, L.board.y + L.board.h);
      if (dark) {
        const n = Math.round(clamp(w * skyB / 2600, 8, 110));
        for (let i = 0; i < n; i++) o += `<circle cx="${n1(r() * w)}" cy="${n1(r() * skyB)}" r="${n1(.6 + r() * 1.4 * clamp(w / 800, .6, 1.6))}" fill="#ffffff" opacity="${(.35 + r() * .6).toFixed(2)}"/>`;
      } else {
        const cs = clamp(Math.min(w, h) * .07, 10, 60);
        [[.1, .22], [.88, .14], [.55, .08]].forEach(([fx2, fy]) => {
          const cx = fx2 * w, cy = fy * skyB + cs;
          o += `<g fill="var(--cloud)" opacity=".9"><ellipse cx="${n1(cx)}" cy="${n1(cy)}" rx="${n1(cs * 1.5)}" ry="${n1(cs * .55)}"/><circle cx="${n1(cx - cs * .45)}" cy="${n1(cy - cs * .3)}" r="${n1(cs * .5)}"/><circle cx="${n1(cx + cs * .35)}" cy="${n1(cy - cs * .42)}" r="${n1(cs * .62)}"/></g>`;
        });
      }
      // Posts hold the board up over the field.
      if (!L.wide) {
        const b = L.board, pw = clamp(L.fr * 1.3, 3, 26);
        [.22, .78].forEach(k => { o += `<rect x="${n1(b.x + b.w * k - pw / 2)}" y="${n1(b.y + b.h - 4)}" width="${n1(pw)}" height="${n1(Math.max(0, L.track.y - b.y - b.h + 8))}" fill="var(--post)"/>`; });
      }
      deco.setAttribute('viewBox', `0 0 ${n1(w)} ${n1(h)}`);
      deco.innerHTML = o;
    }

    // ---- Drawing the state ----
    function renderBus(arms) {
      E.busIn.innerHTML = busSvg(L.rH, arms, { k: seed % 3 });
      kids = [...E.busIn.querySelectorAll('.kid')];
      E.wheels = [...E.busIn.querySelectorAll('.wh')];
      E.rev = E.busIn.querySelector('.rev');
      E.arms = arms;
    }
    function setBus(x, lift = 0) {
      const dx = x - busX;
      busX = x;
      E.bus.setAttribute('transform', `translate(${n1(x)} ${n1(L.yC - lift)})`);
      if (E.wheels && dx) {
        E.rot = (E.rot || 0) + dx / (L.rH * .17) * 57.3;
        E.wheels.forEach(wh => wh.setAttribute('transform', `translate(${wh.dataset.x} ${wh.dataset.y}) rotate(${n1(E.rot)})`));
      }
    }
    function setMug(x, lift = 0) { mugX = x; E.mug.setAttribute('transform', `translate(${n1(x)} ${n1(L.yM - lift)})`); }
    function setMood(md) { mood = md; E.mugIn.innerHTML = mugSvg(L.rH, md); }
    function legs(b) { const a = E.mugIn.querySelector('.legA'), bb = E.mugIn.querySelector('.legB'); if (a && bb) { a.style.display = b ? 'none' : ''; bb.style.display = b ? '' : 'none'; } }
    // Snapped, each half swings out from its post and shrinks a little, so it stays on the field.
    function setRibbon(state, k = 1) {
      ribbon = state;
      const kk = state === 'broken' ? k : 0, a = 62 * kk * Math.PI / 180, len = L.laneH * (1 - .38 * Math.min(1, kk));
      const room = Math.max(4, L.track.w - L.xR - L.mx * .6), dx = Math.min(Math.sin(a) * len, room), dy = Math.cos(a) * len;
      E.ribT.setAttribute('x2', n1(L.xR + dx)); E.ribT.setAttribute('y2', n1(L.my + dy));
      E.ribB.setAttribute('x2', n1(L.xR + dx)); E.ribB.setAttribute('y2', n1(L.my + L.laneH * 2 - dy));
    }
    function stateKey() { return won ? 'won' : S.count === S.goal - 1 ? 'almost' : 'race'; }
    function setSign(pop) {
      const k = stateKey(), changed = k !== signKey;
      signKey = k;
      sign.classList.toggle('almost', k === 'almost');
      sign.classList.toggle('won', k === 'won');
      const say = v => { signTxt.textContent = v; return C.fit(signTxt, parseFloat(signTxt.style.height) * .78, 9); };
      // At the finish the sign has the reward. naming: it says who won first, and still does when the shell's banner has it.
      const small = k === 'won' && !naming && say(C.reward()) < Math.min(11, parseFloat(signTxt.style.height) * .77);
      C.banner(small);
      if (k !== 'won' || naming || small) say(k === 'won' ? t('classVsMe.weWin') : k === 'almost' ? t('classVsMe.almost') : t('classVsMe.race', { goal: C.num(S.goal) }));
      if (pop && changed && !S.rm) sign.animate([{ transform: 'scale(.6)' }, { transform: 'scale(1.12)', offset: .6 }, { transform: 'none' }], { duration: 480, easing: 'ease-out' });
    }
    function setScores() {
      TEAM[0].num.textContent = String(S.count);
      TEAM[1].num.textContent = String(me);
      TEAM[0].nm.textContent = teamName();
      TEAM[1].nm.textContent = meName();
      // Both names share one size.
      if (!L.compact) {
        let fs = 1e9;
        TEAM.forEach(T => { fs = Math.min(fs, C.fit(T.nm, parseFloat(T.nm.style.height) * .78, 9)); });
        TEAM.forEach(T => { T.nm.style.fontSize = fs + 'px'; });
      }
    }
    function plus(i) {
      if (S.rm) return;
      const T = TEAM[i], c = L.cells[i], num = T.num;
      const rg = document.createRange(); rg.selectNodeContents(num);
      const digits = rg.getBoundingClientRect(), bb = board.getBoundingClientRect();
      num.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.16)', offset: .35 }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
      const el = document.createElement('span');
      el.className = 'plus'; el.textContent = '+1';
      let fs = Math.max(10, L.numFs * .32);
      Object.assign(el.style, { fontSize: fs + 'px', lineHeight: '1.2', color: i ? 'var(--m-digit)' : 'var(--c-digit)' });
      board.appendChild(el);
      // Beside the digits, rising inside the number's box, so it never covers the name or the number.
      // It shrinks a little to fit. With no room at all, the number's pop is enough.
      const nb = num.getBoundingClientRect(), grow = (digits.right - nb.left - nb.width / 2) * .17; // the number's pop
      const x = digits.right - bb.left + grow + L.numFs * .04, room = c.x + c.w - L.numFs * .04 - x;
      fs = Math.min(fs, room / (el.offsetWidth / fs));
      if (fs < Math.max(10, L.numFs * .2)) { el.remove(); return; }
      el.style.fontSize = fs + 'px';
      const nTop = c.y + parseFloat(num.style.top), nH = parseFloat(num.style.height);
      Object.assign(el.style, { left: x + 'px', top: (nTop + nH * .5 - fs * .6) + 'px' });
      el.animate([{ transform: 'translateY(20%)', opacity: 0 }, { transform: 'none', opacity: 1, offset: .25 }, { transform: 'translateY(-80%)', opacity: 0 }], { duration: 800, easing: 'ease-out' }).onfinish = () => el.remove();
    }
    function setBubble(show, pop) {
      const fits = show && L.laneH >= 22;
      bubble.hidden = !fits;
      if (!fits) return;
      const T = L.track, bh = L.laneH * .62, x0 = T.x + L.mx * 2, x1 = T.x + busX - L.busW - L.mx * 1.5;
      const bw = Math.min(x1 - x0, Math.max(L.laneH * 3.4, bh * 5));
      if (bw < bh * 2.4) { bubble.hidden = true; return; }
      const mugC = T.x + mugX - L.rH * .33;
      const bx = clamp(mugC - bw * .4, x0, x1 - bw), by = T.y + L.yC - bh * .62;
      place(bubble, box(bx, by, bw, bh));
      const tw2 = Math.max(5, bh * .2);
      bubble.style.setProperty('--tw', tw2 + 'px');
      bubble.style.setProperty('--th', Math.max(6, bh * .32) + 'px');
      bubble.style.setProperty('--tail', clamp(mugC - bx, bh * .5, bw - bh * .5) + 'px');
      bubble.style.borderWidth = Math.max(1.5, bh * .05) + 'px';
      bubTxt.textContent = t('classVsMe.gg');
      Object.assign(bubTxt.style, { width: (bw - bh * .6) + 'px', height: (bh * .8) + 'px', lineHeight: (bh * .8) + 'px' });
      C.fit(bubTxt, bh * .56, 9);
      if (pop && !S.rm) bubble.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: .6 }, { transform: 'none' }], { duration: 460, easing: 'ease-out' });
    }
    function syncMeBtn() {
      meBtn.hidden = won;
      meBtn.classList.toggle('capped', napping());
      meBtn.setAttribute('aria-label', t('classVsMe.mePoint'));
    }
    function drawStatic() {
      stopAll();
      turn++; naming = false;
      won = S.count === S.goal;
      renderBus(won);
      setBus(busPos(S.count));
      setMood(won ? 'happy' : napping() ? 'nap' : 'run');
      setMug(mugPos(me));
      setRibbon(won ? 'broken' : 'tied');
      board.classList.remove('pulse');
      board.classList.toggle('party', won);
      setScores();
      setSign(false);
      setBubble(won, false);
      syncMeBtn();
      fxStatic();
      if (won) C.showAgain(0);
    }

    // ---- Moving ----
    function stopAll() {
      [busTw, mugTw, ribTw].forEach(tw => tw && tw.cancel());
      busTw = mugTw = ribTw = null;
      if (fxRaf) { cancelAnimationFrame(fxRaf); fxRaf = 0; }
      if (L.w) fxb.getContext('2d').clearRect(0, 0, L.w, L.h);
      board.querySelectorAll('.plus').forEach(el => el.remove());
    }
    function moveBus(x, dur, e = C.ease.out) {
      if (busTw) busTw.cancel();
      const from = busX;
      if (S.rm || dur <= 0) { setBus(x); return Promise.resolve(true); }
      busTw = C.tween(dur, (k, raw) => setBus(from + (x - from) * k, Math.abs(Math.sin(raw * Math.PI * 3)) * L.rH * .03), e);
      return busTw;
    }
    function moveMug(x, dur) {
      if (mugTw) mugTw.cancel();
      const from = mugX, stepW = (L.xF - L.xs) / S.goal, hops = Math.max(1, Math.round(Math.abs(x - from) / Math.max(1, stepW)));
      if (S.rm || dur <= 0) { setMug(x); return Promise.resolve(true); }
      mugTw = C.tween(dur, (k, raw) => { setMug(from + (x - from) * k, Math.abs(Math.sin(raw * Math.PI * hops)) * L.rH * .2); legs(Math.floor(raw * hops * 4) % 2 === 1); }, C.ease.inOut);
      mugTw.then(ok => { if (ok) legs(false); });
      return mugTw;
    }
    function wave() {
      if (S.rm) return;
      kids.forEach((k, i) => k.animate([{ transform: 'none' }, { transform: `translateY(${n1(-L.rH * .09)}px)` }, { transform: 'none' }], { duration: 340, delay: 90 + i * 80, easing: 'ease-in-out' }));
    }
    function bulbPulse() {
      if (S.rm || won) return;
      board.classList.remove('pulse'); void board.offsetWidth; board.classList.add('pulse');
    }
    function revFlash() {
      if (S.rm || !E.rev) return;
      E.rev.animate([{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }, { opacity: 1 }, { opacity: 0 }], { duration: 520 });
    }

    // ---- Sounds ----
    const vroom = () => { C.snd.tone({ f: 85, f2: 170, type: 'sawtooth', dur: .32, vol: .07, lp: 520 }); C.snd.tone({ f: 220, f2: 330, type: 'triangle', dur: .2, vol: .035 }); };
    const beep = () => { C.snd.tone({ f: 1050, dur: .11, vol: .05 }); C.snd.tone({ f: 1050, dur: .11, vol: .05, at: .22 }); };
    const slurp = () => { C.snd.noise({ freq: 1900, freq2: 450, q: 3, dur: .34, vol: .06 }); C.snd.tone({ f: 620, f2: 280, dur: .28, vol: .025, at: .05 }); };
    const yawn = () => C.snd.tone({ f: 430, f2: 200, type: 'triangle', dur: .7, vol: .05, lp: 900, glide: .65 });
    const boing = () => C.snd.tone({ f: 420, f2: 980, dur: .16, vol: .06, type: 'triangle' });
    const honk = (at = 0) => [0, .24].forEach(d => [[392, .055], [494, .04]].forEach(([f, v]) => C.snd.tone({ f, type: 'square', dur: .19, vol: v, lp: 1700, at: at + d })));
    const cheer = () => { C.snd.noise({ freq: 1400, q: .6, dur: 1.4, vol: .05, attack: .15 }); [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => C.snd.bell(f, { at: .25 + i * .1, vol: .035, dur: 1 })); };
    const pop = at => C.snd.noise({ freq: 2400, q: .8, dur: .14, vol: .03, at });

    // ---- Fireworks and confetti ----
    const fxCtx = () => fx.getContext('2d');
    function inRects(x, y, m) {
      return [L.sign, L.board, L.track].some(b => x > b.x - m && x < b.x + b.w + m && y > b.y - m && y < b.y + b.h + m);
    }
    function piece(ctx, p, sz) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
    }
    // Settled confetti on the open sky and grass, never over the scores or the racers.
    function fxStatic() {
      const ctx = fxCtx();
      ctx.clearRect(0, 0, L.w, L.h);
      if (!won) return;
      const r = C.rng(seed * 7 + 3), sz = clamp(Math.min(L.w, L.h) * .012, 2, 9), n = Math.round(clamp(L.w * L.h / 9000, 14, 90));
      let placed = 0;
      for (let i = 0; i < n * 8 && placed < n; i++) {
        const x = r() * L.w, y = r() * L.h, p = { x, y, rot: r() * 6.28, c: COLORS[Math.floor(r() * COLORS.length)], w: sz * (1 + r()), h: sz * (.5 + r() * .5) };
        if (inRects(x, y, sz * 2)) continue;
        piece(ctx, p, sz); placed++;
      }
    }
    function fireworks(g) {
      if (fxRaf) cancelAnimationFrame(fxRaf);
      // Bursts go behind the board and the field, so the scores stay readable. Confetti falls in front.
      const ctx = fxCtx(), bctx = fxb.getContext('2d'), W = L.w, H = L.h, r = C.rng(seed * 31 + S.goal), sz = clamp(Math.min(W, H) * .011, 1.6, 9);
      const skyB = Math.max(H * .3, L.wide ? H * .6 : L.track.y);
      const bursts = [], parts = [], conf = [], N = W > 700 ? 6 : 4;
      for (let i = 0; i < N; i++) {
        // Aim for open sky when there is some.
        let x = 0, y = 0;
        for (let k = 0; k < 30; k++) { x = W * (.04 + .92 * ((i * .618 + r() * .25) % 1)); y = skyB * (.06 + .7 * r()); if (!inRects(x, y, sz * 3)) break; }
        bursts.push({ t: i * 320 + r() * 120, x, y, c: C.dark() ? COLORS[i % COLORS.length] : ['#ff3d7f', '#7c3aed', '#f97316', '#0ea5e9', '#16a34a', '#e11d48'][i % 6], done: false });
      }
      const nConf = Math.round(clamp(W * H / 6500, 30, 160));
      for (let i = 0; i < nConf; i++) conf.push({ x: r() * W, y: -r() * H * .6 - 10, vx: (r() - .5) * 60, vy: (90 + r() * 140) * clamp(H / 600, .5, 1.6), rot: r() * 6.28, vr: (r() - .5) * 9, c: COLORS[Math.floor(r() * COLORS.length)], w: sz * (1 + r()), h: sz * (.5 + r() * .5) });
      const t0 = performance.now(); let last = t0;
      const tick = at => {
        if (g !== now()) { fxRaf = 0; bctx.clearRect(0, 0, W, H); return; }
        const tm = at - t0, dt = Math.min(.05, (at - last) / 1000); last = at;
        ctx.clearRect(0, 0, W, H); bctx.clearRect(0, 0, W, H);
        bursts.forEach(b => {
          if (b.done || tm < b.t) return;
          b.done = true; pop(0);
          const n = 36, sp = Math.min(W, H) * (.28 + r() * .14);
          for (let k = 0; k < n; k++) { const a = k / n * 6.283 + r() * .15, v = sp * (.75 + r() * .35); parts.push({ x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c: k % 5 || !C.dark() ? b.c : '#ffffff' }); }
        });
        parts.forEach(p => { p.vy += 140 * dt * clamp(H / 600, .5, 1.6); p.vx *= .97; p.vy *= .97; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt / 1.15; });
        parts.forEach(p => { if (p.life <= 0) return; bctx.globalAlpha = Math.min(1, p.life * 1.4); bctx.fillStyle = p.c; bctx.beginPath(); bctx.arc(p.x, p.y, sz * .8, 0, 6.283); bctx.fill(); });
        bctx.globalAlpha = 1;
        if (tm > 250) conf.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; if (p.y < H + 20) piece(ctx, p, sz); });
        if (tm < 3400) fxRaf = requestAnimationFrame(tick); else { fxRaf = 0; bctx.clearRect(0, 0, W, H); fxStatic(); }
      };
      fxRaf = requestAnimationFrame(tick);
    }

    // ---- Steps ----
    function step(dir) {
      won = false;
      setScores();
      if (dir > 0) plus(0);
      setSign(true);
      setBubble(false);
      syncMeBtn();
      if (E.arms) renderBus(false), setBus(busX);
      if (ribbon !== 'tied') setRibbon('tied');
      board.classList.remove('party');
      fxStatic();
      moveBus(busPos(S.count), dir > 0 ? 560 : 520, dir > 0 ? C.ease.out : C.ease.inOut);
      if (dir > 0) { vroom(); wave(); bulbPulse(); } else { beep(); revFlash(); }
      const nap = napping();
      if (nap && mood !== 'nap') setMood('nap');
      else if (!nap && mood !== 'run') { setMood('wow'); boing(); if (!S.rm) setTimeout(() => { if (mood === 'wow' && !napping() && !won) setMood('run'); }, 650); else setMood('run'); }
      C.busy(S.rm ? 60 : 640);
    }
    async function finale() {
      const g = now();
      won = naming = true;
      C.busy(S.rm ? 100 : 3900);
      setScores(); plus(0);
      syncMeBtn();
      if (S.rm) { drawStatic(); honk(); cheer(); C.showAgain(0); return; }
      // The bus revs, then zooms through the ribbon.
      vroom();
      await moveBus(L.xGoal, 680, C.ease.inOut);
      if (g !== now()) return;
      ribTw = C.tween(520, k => setRibbon('broken', k), C.ease.back);
      honk();
      renderBus(true); setBus(busX);
      kids.forEach((k, i) => k.animate([{ transform: 'none' }, { transform: `translateY(${n1(-L.rH * .12)}px)` }, { transform: 'none' }], { duration: 420, delay: i * 60, iterations: 2, easing: 'ease-in-out' }));
      setSign(true);
      board.classList.remove('pulse'); board.classList.add('party');
      fireworks(g);
      cheer();
      await sleep(650);
      if (g !== now()) return;
      // The mug wakes with a start. Then its steam puffs into a heart.
      setMood('wow'); boing();
      E.mugIn.animate([{ transform: 'none' }, { transform: `translateY(${n1(-L.rH * .3)}px)` }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
      await sleep(700);
      if (g !== now()) return;
      setMood('happy');
      setBubble(true, true);
      naming = false; setSign(false);
      sign.animate([{ transform: 'scale(.6)' }, { transform: 'scale(1.12)', offset: .6 }, { transform: 'none' }], { duration: 480, easing: 'ease-out' });
      C.showAgain(450);
    }
    function mePoint() {
      if (won) return;
      if (me >= capMax()) {
        // Too far ahead, or one step from the line: the mug naps, like the hare.
        yawn();
        if (!S.rm) {
          meBtn.animate([{ transform: 'none' }, { transform: 'translateX(-6%)' }, { transform: 'translateX(6%)' }, { transform: 'translateX(-4%)' }, { transform: 'none' }], { duration: 380 });
          E.mugIn.animate([{ transform: 'none' }, { transform: 'scale(1.06, .94)' }, { transform: 'none' }], { duration: 500, easing: 'ease-in-out' });
        }
        if (mood !== 'nap') setMood('nap');
        return;
      }
      mine.push(S.count); keepMine();
      setScores(); plus(1);
      slurp();
      if (mood !== 'run') setMood('run');
      const tw = moveMug(mugPos(me), 480);
      const g = now();
      Promise.resolve(tw).then(() => { if (g === now() && napping() && mood !== 'nap') setMood('nap'); });
      if (S.rm && napping()) setMood('nap');
      syncMeBtn();
      C.busy(S.rm ? 60 : 540);
    }
    // ‹ after the teacher's point: the mug hops back.
    function takeBack(look) {
      const own = me > 0 && S.count < S.goal && mine[me - 1] >= S.count;
      if (!own || look) return own;
      mine.pop(); keepMine();
      moveMine(); beep();
      return true;
    }
    // The teacher's points are what they are now: the mug goes there.
    function moveMine() {
      const nap = napping();
      setScores(); setMood(nap ? 'nap' : 'run'); syncMeBtn();
      moveMug(mugPos(me), 420);
      C.busy(S.rm ? 60 : 460);
    }
    meBtn.innerHTML = `<svg viewBox="-98 -82 106 132" aria-hidden="true">${mugSvg(100, 'run', { icon: true })}</svg><span>+1</span>`;
    // After a tap or click, the keys go back to the window, so Space steps the class and never gives me another point.
    meBtn.addEventListener('click', e => { e.stopPropagation(); mePoint(); if (e.detail) win.focus({ preventScroll: true }); });
    win.addEventListener('keydown', e => { if (e.target === win && (e.key === 'm' || e.key === 'M')) { e.preventDefault(); mePoint(); } });

    return {
      round() { seed = C.seed(); lead = Number(C.opt('lead')) || 0; readMine(); },
      kept() { const was = me; readMine(); if (won || Math.abs(me - was) !== 1) drawStatic(); else { moveMine(); if (me > was) plus(1); } },
      takeBack,
      over() { mine = []; keepMine(); },
      layout,
      render(o) {
        if (o.reason === 'again') {
          const from = { bus: busX, mug: mugX };
          drawStatic();
          if (!S.rm) {
            // Both roll back to the start.
            setBus(from.bus); setMug(from.mug);
            moveBus(xAt(0), 760, C.ease.inOut); moveMug(xAt(0), 760); beep();
            C.busy(820);
          }
          return;
        }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { finale(); return; }
        if (o.dir < 0 && o.from === S.goal) {
          // The bus backs up off the finish, beeping, like any other step back.
          const from = busX;
          drawStatic(); beep();
          if (!S.rm) { setBus(from); moveBus(busPos(S.count), 560, C.ease.inOut); revFlash(); }
          C.busy(S.rm ? 60 : 600);
          return;
        }
        step(o.dir);
      },
      bump(dir) {
        if (dir > 0 && won) {
          honk();
          if (!S.rm) {
            kids.forEach((k, i) => k.animate([{ transform: 'none' }, { transform: `translateY(${n1(-L.rH * .12)}px)` }, { transform: 'none' }], { duration: 380, delay: i * 60, easing: 'ease-in-out' }));
            E.mugIn.animate([{ transform: 'none' }, { transform: `translateY(${n1(-L.rH * .2)}px)` }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
          }
        }
      },
      theme() { buildDeco(); drawStatic(); },
      motion() { drawStatic(); },
      state() {
        return {
          me, lead, won, nap: napping(), mood, ribbon, sign: signTxt.textContent, signKey, bubble: !bubble.hidden, bubbleText: bubTxt.textContent,
          team: teamName(), name: meName(), busX: Math.round(busX), mugX: Math.round(mugX), xs: Math.round(L.xs), xF: Math.round(L.xF), xGoal: Math.round(L.xGoal),
          rH: Math.round(L.rH), numFs: Math.round(L.numFs), compact: L.compact, wide: L.wide, meBtn: !meBtn.hidden
        };
      }
    };
  }
});
