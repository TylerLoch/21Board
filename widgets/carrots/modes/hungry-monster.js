/*
 * Hungry monster.
 * Carrots hang on a clothesline across the top of the window, one for each step. A one-eyed monster stands on the
 * lawn below. It starts out bored, eyelid half shut, eyeing the next carrot. Each tap, its long tongue whips out
 * around its head, snatches the next carrot off the line, and it crunches. The line empties from left to right,
 * and its eye opens a little wider with every carrot. One carrot before the goal it is holding in a burp:
 * puffed cheeks, a sweat drop, and little rainbow bubbles leaking out.
 * At the goal it burps a rainbow: a beam shoots up, then the rainbow arcs across the whole window from lawn to lawn
 * with the reward written along it. Two veggie judges pop out of the lawn and hold up their scores.
 * More carrots drops a new row onto the line.
 */
Carrots.mode({
  key: 'hungry-monster',
  again: 'hungryMonster.again',
  css: `
    /* ---- Hungry monster ---- */
    :root {
      --sky-1: #e4dcff; --sky-2: #fff4e2; --line: #6f6380; --pin: #eac68d; --pin-2: #a7793d; --star: #ffffff;
      --lawn-1: #3b8944; --lawn-2: #337a3c; --tuft: #4b9d51; --count: #ffffff; --count-shadow: rgba(8, 40, 14, .5);
      --m-body: #27b3a3; --m-dark: #168577; --m-belly: #a9ecdf; --m-line: #123e3a; --m-iris: #ffb31f; --m-mouth: #5b1631;
      --tongue: #ff6b8e; --horn: #fff0d0; --horn-2: #ddb97c;
      --carrot: #ff8a1f; --carrot-2: #cf5f08; --carrot-3: #ffc183; --leaf: #43a34f; --leaf-2: #2b7a37;
      --words-fill: #ffffff; --words-line: #2a1f45;
    }
    :root[data-dark="1"] {
      --sky-1: #151935; --sky-2: #2c2452; --line: #a99fc6; --pin: #d9b57c; --pin-2: #8d6532;
      --lawn-1: #22502c; --lawn-2: #1c4526; --tuft: #2c6337; --count: #effbea; --count-shadow: rgba(0, 0, 0, .55);
      --m-line: #0b2a27;
    }
    #win { background: linear-gradient(180deg, var(--sky-1), var(--sky-2)); }
    #scene { position: absolute; inset: 0; width: 100%; height: 100%; overflow: hidden; }
    #row { position: absolute; left: 0; right: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
    #count {
      box-sizing: border-box; height: 100%; display: flex; align-items: center; justify-content: center; white-space: nowrap; overflow: hidden;
      font-weight: 850; color: var(--count); font-variant-numeric: tabular-nums; letter-spacing: -.01em; text-shadow: 0 .06em 0 var(--count-shadow);
    }
    #count[hidden] { display: none; }
    .stars { display: none; }
    [data-dark="1"] .stars { display: inline; }
    .sw { transform-box: view-box; transform-origin: 0 0; animation: sway 3.6s ease-in-out infinite alternate; }
    @keyframes sway { from { transform: rotate(-3deg); } to { transform: rotate(3deg); } }
    .blinker { transform-box: fill-box; transform-origin: 50% 0; transform: scaleY(0); animation: blink 5.4s infinite; }
    @keyframes blink { 0%, 91%, 100% { transform: scaleY(0); } 94.5% { transform: scaleY(1); } }
    .bub { transform-box: fill-box; transform-origin: center; animation: bub 2.4s ease-out infinite; }
    @keyframes bub { 0% { transform: translate(0, 0) scale(.4); opacity: 0; } 15%, 70% { opacity: 1; } 100% { transform: translate(72px, -34px) scale(1.1); opacity: 0; } }
    .twk { transform-box: fill-box; transform-origin: center; animation: twk 2.2s ease-in-out infinite; }
    @keyframes twk { 0%, 100% { transform: scale(.5); opacity: .55; } 50% { transform: scale(1); opacity: 1; } }
    .breathe { transform-box: view-box; transform-origin: 0 0; animation: breathe 3.4s ease-in-out infinite alternate; }
    @keyframes breathe { from { transform: scale(1, 1); } to { transform: scale(1.012, .988); } }
    body.rm .sw, body.rm .blinker, body.rm .bub, body.rm .twk, body.rm .breathe { animation: none; }
    #monBody, .pr, .jin, #world { transform-box: view-box; transform-origin: 0 0; }
    .card, #rwords { transform-box: fill-box; transform-origin: center; }
    #beam { transform-box: fill-box; transform-origin: 50% 100%; }
  `,
  html: `
    <svg id="scene" aria-hidden="true"></svg>
    <div id="row"><div id="count"></div></div>
  `,
  start(C) {
    'use strict';
    const { S, t, s: el, clamp, sleep, tween, ease } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('scene'), row = $('row'), countEl = $('count');
    const n1 = v => Math.round(v * 10) / 10;
    const BANDS = ['#ff4b4b', '#ff9a2b', '#ffd83a', '#4cc764', '#38b0f0', '#5767ee', '#a259e6'];
    const CARDS = ['10', '11'];
    const MW = 256, MH = 262;              // the monster's box, in its own units: feet at (0, 0), horns at the top
    let G = { w: 0, h: 0 }, E = {}, face = {}, tws = [], wobT = 0, goalOn = false;

    // ---- Where everything goes ----
    function geometry(w, hh) {
      const cs = getComputedStyle(win);
      const btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gapB = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      // The lawn holds the count and the window's buttons.
      const rowH = Math.round(Math.max(clamp(hh * .12, 18, 86), btn + 4));
      const gy = hh - rowH, cx = w / 2;
      const pad = Math.round(clamp(Math.min(w, hh) * .03, 4, 18));
      // The clothesline: one carrot for each step, from edge to edge.
      const N = S.goal, x0 = pad + 2, x1 = w - pad - 2, sp = (x1 - x0) / N;
      const u = Math.max(2.4, Math.min(sp * .74, gy * .05, 40));
      const lineY = Math.round(Math.max(pad + u * .7, hh * .05));
      const sag = Math.min(w * .02, gy * .035);
      const lineAt = x => lineY + sag * (1 - Math.pow((x - cx) / cx, 2));
      const cars = [];
      let low = 0;
      for (let i = 0; i < N; i++) { const x = x0 + sp * (i + .5), y = lineAt(x); cars.push({ x, y }); low = Math.max(low, y + 4.3 * u); }
      const top = low + Math.max(4, hh * .02);
      // The rainbow lands on the lawn at both sides and arcs over the monster.
      const rx = cx - pad, ry = Math.min(gy - pad, rx * 2.2), thick = Math.min(rx, ry) * .22, bw = thick / 7;
      const rxIn = rx - thick, ryIn = ry - thick;
      let k = Math.min((gy - top) / MH, w * .5 / MW, Math.sqrt(.95) / Math.hypot(MW / 2 / rxIn, MH / ryIn));
      k = Math.max(k, .1);
      // The judges stand beside the monster.
      const monL = cx - MW / 2 * k, sideW = monL - pad - 4;
      const js = Math.min(sideW / 100, MH * k * .58 / 162, 2.4);
      const am = rx - thick / 2, bm = ry - thick / 2;
      const Lmid = Math.PI / 2 * (3 * (am + bm) - Math.sqrt((3 * am + bm) * (am + 3 * bm)));
      return { w, h: hh, btn, gapB, rowH, gy, cx, pad, N, sp, u, lineY, sag, cars, top, rx, ry, thick, bw, rxIn, ryIn, am, bm, Lmid,
        k, js, judges: js >= .3, jx: monL - 4 - 50 * js, mx: cx, my: gy - 94 * k };
    }

    // ---- Pictures ----
    const L = 'var(--m-line)';
    const mirror = str => str + `<g transform="scale(-1 1)">${str}</g>`;
    const teeth = y => `<path d="M-12.5,${y} h11.5 v12 q0,3 -3,3 h-5.5 q-3,0 -3,-3Z M1,${y} h11.5 v12 q0,3 -3,3 h-5.5 q-3,0 -3,-3Z" fill="#fff" stroke="${L}" stroke-width="2.6" stroke-linejoin="round"/>`;
    const line = (d, wd = 5) => `<path d="${d}" stroke="${L}" stroke-width="${wd}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    const MOUTHS = {
      meh: line('M-32,-100 Q0,-96 32,-102') + teeth(-99),
      smile: line('M-36,-108 Q0,-86 36,-108') + teeth(-98),
      open: `<ellipse cx="0" cy="-94" rx="28" ry="18" fill="var(--m-mouth)" stroke="${L}" stroke-width="4"/><ellipse cx="0" cy="-83" rx="15" ry="6" fill="var(--tongue)"/>` + teeth(-111),
      chew: line('M-30,-99 q7.5,-7 15,0 t15,0 t15,0 t15,0') + teeth(-98),
      hold: line('M-20,-99 q5,-5 10,0 t10,0 t10,0 t10,0') + teeth(-98),
      burp: `<ellipse cx="0" cy="-92" rx="31" ry="27" fill="var(--m-mouth)" stroke="${L}" stroke-width="4.5"/><ellipse cx="0" cy="-87" rx="18" ry="14" fill="#ffe27a" opacity=".9"/>` + teeth(-118),
      happy: `<path d="M-42,-110 Q0,-104 42,-110 Q34,-64 0,-62 Q-34,-64 -42,-110Z" fill="var(--m-mouth)" stroke="${L}" stroke-width="4.5" stroke-linejoin="round"/><path d="M-20,-70 Q0,-84 20,-70 Q10,-63 0,-63 Q-10,-63 -20,-70Z" fill="var(--tongue)"/>` + teeth(-109)
    };
    function monsterArt() {
      const arm = `<g class="arm"><path d="M-84,-118 Q-114,-104 -116,-74" stroke="${L}" stroke-width="25" stroke-linecap="round" fill="none"/><path d="M-84,-118 Q-114,-104 -116,-74" stroke="var(--m-body)" stroke-width="16" stroke-linecap="round" fill="none"/></g>`;
      const horn = `<path d="M-58,-198 C-70,-216 -92,-224 -97,-250 C-80,-243 -56,-234 -38,-212Z" fill="var(--horn)" stroke="${L}" stroke-width="4" stroke-linejoin="round"/><path d="M-66,-214 l9,-6 M-80,-228 l8,-7" stroke="var(--horn-2)" stroke-width="3" stroke-linecap="round"/>`;
      const foot = `<ellipse cx="-48" cy="-11" rx="31" ry="11" fill="var(--m-dark)" stroke="${L}" stroke-width="4"/><g fill="var(--horn)" stroke="${L}" stroke-width="2.2"><ellipse cx="-68" cy="-8" rx="5" ry="4"/><ellipse cx="-56" cy="-5" rx="5" ry="4"/><ellipse cx="-43" cy="-5" rx="5" ry="4"/></g>`;
      const bub = (x, y, r, c, d) => `<circle class="bub" cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#fff" stroke-width="2" style="animation-delay:${d}s"/>`;
      return `<ellipse cx="0" cy="-3" rx="98" ry="7" fill="#000" opacity=".16"/>
      <g id="monBody"><g class="breathe">
        ${mirror(arm)}${mirror(horn)}
        <path d="M-96,-36 C-104,-120 -88,-214 0,-220 C88,-214 104,-120 96,-36 C93,-10 58,-8 0,-8 C-58,-8 -93,-10 -96,-36Z" fill="var(--m-body)" stroke="${L}" stroke-width="4.5"/>
        <g fill="var(--m-dark)" opacity=".5"><circle cx="-72" cy="-160" r="8"/><circle cx="-84" cy="-130" r="5"/><circle cx="-62" cy="-188" r="5"/><circle cx="74" cy="-150" r="9"/><circle cx="84" cy="-118" r="5"/><circle cx="60" cy="-186" r="6"/><circle cx="-86" cy="-78" r="6"/><circle cx="86" cy="-74" r="7"/></g>
        <ellipse cx="0" cy="-44" rx="60" ry="33" fill="var(--m-belly)"/>
        <path d="M-30,-46 q6,4 12,0 M-6,-34 q6,4 12,0 M18,-48 q6,4 12,0" stroke="var(--m-body)" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>
        ${mirror(foot)}
        <g id="rumble" style="display:none" stroke="${L}" stroke-width="4" fill="none" stroke-linecap="round">${mirror('<path d="M-104,-60 q-7,8 0,16"/><path d="M-115,-66 q-10,13 0,28"/>')}</g>
        <path id="brow" stroke="${L}" stroke-width="8" fill="none" stroke-linecap="round"/>
        <ellipse cx="0" cy="-158" rx="44" ry="38" fill="#fff"/>
        <g id="look"><circle cx="0" cy="-156" r="21" fill="var(--m-iris)" stroke="${L}" stroke-width="2"/><circle cx="0" cy="-156" r="11" fill="#1b1b2f"/><circle cx="7" cy="-164" r="5" fill="#fff"/><path id="spark" d="M-9,-149 l2,-5 2,5 5,2 -5,2 -2,5 -2,-5 -5,-2Z" fill="#fff" style="display:none"/></g>
        <g clip-path="url(#eyeClip)"><rect id="lid" x="-50" y="-200" width="100" height="0" fill="var(--m-body)"/><path id="lash" d="M-48,-196 H48" stroke="${L}" stroke-width="5"/><rect class="blinker" x="-50" y="-200" width="100" height="84" fill="var(--m-body)"/></g>
        <ellipse cx="0" cy="-158" rx="44" ry="38" fill="none" stroke="${L}" stroke-width="4.5"/>
        <g id="eyeHappy" style="display:none"><ellipse cx="0" cy="-158" rx="47" ry="41" fill="var(--m-body)"/>${line('M-30,-150 Q0,-184 30,-150', 7)}</g>
        <g fill="#ff9dbb"><ellipse id="chL" cx="-58" cy="-112" rx="13" ry="8"/><ellipse id="chR" cx="58" cy="-112" rx="13" ry="8"/></g>
        ${Object.keys(MOUTHS).map(m => `<g class="mth" data-m="${m}" style="display:none">${MOUTHS[m]}</g>`).join('')}
        <path id="sweat" d="M82,-206 q-9,14 0,18 q9,-4 0,-18Z" fill="#8fd8ff" stroke="${L}" stroke-width="2.5" style="display:none"/>
        <g id="bubbles" style="display:none">${bub(38, -100, 10, BANDS[0], 0)}${bub(48, -110, 8, BANDS[2], -.8)}${bub(42, -120, 6.5, BANDS[4], -1.6)}</g>
      </g></g>`;
    }
    const carrotArt = () => `<path d="M0,1.05 C-.62,.86 -.78,.3 -.5,.05 C-.34,.48 -.14,.78 0,1.05Z M0,1.05 C.62,.86 .78,.3 .5,.05 C.34,.48 .14,.78 0,1.05Z" fill="var(--leaf)" stroke="var(--leaf-2)" stroke-width=".07" stroke-linejoin="round"/>
      <path d="M0,1.05 C-.2,.7 -.14,.36 0,.18 C.14,.36 .2,.7 0,1.05Z" fill="var(--leaf)" stroke="var(--leaf-2)" stroke-width=".07"/>
      <path d="M-.52,1.02 C-.56,1.7 -.24,3.4 0,4.25 C.24,3.4 .56,1.7 .52,1.02 C.3,.88 -.3,.88 -.52,1.02Z" fill="var(--carrot)" stroke="var(--carrot-2)" stroke-width=".08" stroke-linejoin="round"/>
      <path d="M-.34,1.25 C-.36,1.8 -.22,2.6 -.12,3.1" stroke="var(--carrot-3)" stroke-width=".12" fill="none" stroke-linecap="round" opacity=".85"/>
      <path d="M-.44,1.7 l.24,.06 M.46,2.2 l-.26,.04 M-.34,2.75 l.2,.05 M.28,3.25 l-.16,.04" stroke="var(--carrot-2)" stroke-width=".08" stroke-linecap="round"/>`;
    const pinArt = () => `<rect x="-.3" y="-.62" width=".6" height="1.3" rx=".12" fill="var(--pin)" stroke="var(--pin-2)" stroke-width=".07"/><path d="M-.3,-.02 H.3" stroke="var(--pin-2)" stroke-width=".07"/><circle cx="0" cy="-.02" r=".1" fill="#9aa3ad"/>`;
    const cardSvg = n => `<g class="card"><rect x="-40" y="-162" width="80" height="52" rx="7" fill="#fff" stroke="#2b3342" stroke-width="3.5"/><text x="0" y="-136" text-anchor="middle" dominant-baseline="central" font-size="38" font-weight="900" fill="#1f2937" style="font-family:var(--font)">${n}</text></g>`;
    const broccoli = n => `<path d="M-14,-62 L-30,-112 M14,-62 L30,-112" stroke="#2f6e27" stroke-width="7" stroke-linecap="round"/>
      <path d="M-19,0 L-15,-64 Q0,-70 15,-64 L19,0 Q0,3 -19,0Z" fill="#a9db72" stroke="#2f6e27" stroke-width="3.5" stroke-linejoin="round"/>
      <g fill="#3f9b3c" stroke="#2a6b28" stroke-width="3"><circle cx="-24" cy="-76" r="16"/><circle cx="24" cy="-76" r="16"/><circle cx="-11" cy="-90" r="16"/><circle cx="12" cy="-91" r="16"/><circle cx="0" cy="-74" r="15"/></g>
      <g fill="#5cba55"><circle cx="-14" cy="-94" r="4"/><circle cx="8" cy="-96" r="3.5"/><circle cx="26" cy="-80" r="3"/></g>
      <circle cx="-7" cy="-38" r="3.4" fill="#1b1b2f"/><circle cx="7" cy="-38" r="3.4" fill="#1b1b2f"/>
      <path d="M-7,-27 Q0,-21 7,-27" stroke="#1b1b2f" stroke-width="2.8" fill="none" stroke-linecap="round"/>${cardSvg(n)}`;
    const radish = n => `<path d="M-24,-60 L-32,-112 M24,-60 L32,-112" stroke="#8b1d3e" stroke-width="7" stroke-linecap="round"/>
      <g fill="#4fae4f" stroke="#2b7a37" stroke-width="3" stroke-linejoin="round"><path d="M0,-74 C-16,-84 -22,-100 -14,-108 C-4,-100 -2,-88 0,-74Z"/><path d="M0,-74 C16,-84 22,-100 14,-108 C4,-100 2,-88 0,-74Z"/><path d="M0,-74 C-5,-88 -3,-100 0,-106 C3,-100 5,-88 0,-74Z"/></g>
      <path d="M-5,-20 Q-1,-6 1,0 Q3,-8 6,-20Z" fill="#fde7ee" stroke="#8b1d3e" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="0" cy="-46" r="31" fill="#e8436f" stroke="#8b1d3e" stroke-width="3.5"/>
      <ellipse cx="-12" cy="-60" rx="8" ry="5" fill="#fff" opacity=".35" transform="rotate(-30 -12 -60)"/>
      <circle cx="-9" cy="-48" r="3.6" fill="#1b1b2f"/><circle cx="9" cy="-48" r="3.6" fill="#1b1b2f"/>
      <path d="M-8,-36 Q0,-29 8,-36" stroke="#1b1b2f" stroke-width="2.8" fill="none" stroke-linecap="round"/>${cardSvg(n)}`;
    const star = (x, y, r, cls = '') => `<path class="${cls}" d="M${n1(x)},${n1(y - r)} Q${n1(x + r * .18)},${n1(y - r * .18)} ${n1(x + r)},${n1(y)} Q${n1(x + r * .18)},${n1(y + r * .18)} ${n1(x)},${n1(y + r)} Q${n1(x - r * .18)},${n1(y + r * .18)} ${n1(x - r)},${n1(y)} Q${n1(x - r * .18)},${n1(y - r * .18)} ${n1(x)},${n1(y - r)}Z" fill="#ffe066"/>`;

    function build() {
      const g = G, w = g.w, hh = g.h;
      svg.setAttribute('viewBox', `0 0 ${w} ${hh}`);
      const stripe = Math.max(8, g.rowH * .6);
      let o = `<defs>
        <clipPath id="eyeClip"><ellipse cx="0" cy="-158" rx="44" ry="38"/></clipPath>
        <clipPath id="above"><rect x="-10" y="-10" width="${w + 20}" height="${n1(g.gy + 10)}"/></clipPath>
        <pattern id="mow" patternUnits="userSpaceOnUse" width="${n1(stripe * 2)}" height="40" patternTransform="skewX(-24)"><rect width="${n1(stripe)}" height="40" fill="var(--lawn-1)"/><rect x="${n1(stripe)}" width="${n1(stripe)}" height="40" fill="var(--lawn-2)"/></pattern>
      </defs>`;
      // The lawn, with tufts along its edge.
      let tufts = '';
      const tw = Math.max(5, g.rowH * .22);
      for (let x = tw * .3, i = 0; x < w; x += tw * 1.9, i++) { const hgt = tw * (.55 + (i % 3) * .14); tufts += `M${n1(x)},${n1(g.gy + 1)} l${n1(tw * .3)},${n1(-hgt)} l${n1(tw * .3)},${n1(hgt)} `; }
      o += `<rect x="0" y="${n1(g.gy)}" width="${w}" height="${n1(g.rowH + 2)}" fill="url(#mow)"/><path d="${tufts}" fill="var(--tuft)"/>`;
      o += `<g id="world">`;
      // Night stars, for dark.
      const r = C.rng(5);
      let st = '';
      for (let i = 0; i < 30; i++) st += `<circle cx="${n1(r() * w)}" cy="${n1(r() * g.gy * .85)}" r="${n1((.6 + r() * 1.3) * clamp(w / 700, .7, 1.8))}" fill="var(--star)" opacity="${(.3 + r() * .5).toFixed(2)}"/>`;
      o += `<g class="stars">${st}</g>`;
      // The clothesline, its pins, and the carrots.
      o += `<path id="line" d="M-4,${n1(g.lineY)} Q${n1(g.cx)},${n1(g.lineY + 2 * g.sag)} ${n1(w + 4)},${n1(g.lineY)}" stroke="var(--line)" stroke-width="${n1(clamp(g.u * .12, 1.2, 4))}" fill="none"/>`;
      let cs = '', ps = '';
      g.cars.forEach((c, i) => {
        cs += `<g class="car" data-i="${i}"><g class="sw" style="animation-delay:${(-((i * .53) % 3.6)).toFixed(2)}s"><g class="cin">${carrotArt()}</g></g></g>`;
        ps += `<g class="pin" data-i="${i}"><g class="pr">${pinArt()}</g></g>`;
      });
      o += `<g id="cars">${cs}</g><g id="pins">${ps}</g>`;
      // The rainbow: each band in two halves, so it can unroll from the top down to the lawn on both sides.
      let rb = '';
      BANDS.forEach((c, i) => {
        const a = g.rx - g.bw * (i + .5), b = g.ry - g.bw * (i + .5), top = `M${n1(g.cx)},${n1(g.gy - b)} A${n1(a)},${n1(b)} 0 0 `;
        [top + `1 ${n1(g.cx + a)},${n1(g.gy)}`, top + `0 ${n1(g.cx - a)},${n1(g.gy)}`].forEach(d => {
          rb += `<path class="band" d="${d}" stroke="${c}" stroke-width="${n1(g.bw + .8)}" fill="none" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="0"/>`;
        });
      });
      rb += `<path id="wordPath" d="M${n1(g.cx - g.am)},${n1(g.gy)} A${n1(g.am)},${n1(g.bm)} 0 0 1 ${n1(g.cx + g.am)},${n1(g.gy)}" fill="none"/>`;
      rb += `<text id="rwords" dominant-baseline="central" font-weight="900" fill="var(--words-fill)" stroke="var(--words-line)" paint-order="stroke" stroke-linejoin="round" style="font-family:var(--font)"><textPath id="rwordsTp" href="#wordPath" startOffset="50%" text-anchor="middle"></textPath></text>`;
      o += `<g id="rainbow" style="display:none">${rb}</g>`;
      // The burp's beam, from the mouth up to the top of the rainbow.
      const bwid = g.thick * .62, bx = g.cx - bwid / 2, bTop = g.gy - g.ry, bBot = g.my;
      o += `<g id="beam" style="display:none">${BANDS.map((c, i) => `<rect x="${n1(bx + i * bwid / 7)}" y="${n1(bTop)}" width="${n1(bwid / 7 + .6)}" height="${n1(Math.max(1, bBot - bTop))}" fill="${c}"/>`).join('')}</g>`;
      // Sparkles under the rainbow.
      const sr = Math.max(4, g.bw * 1.3);
      o += `<g id="sparks" style="display:none">${[[-52, .86], [52, .86], [-26, .9], [26, .9]].map(([a, f], i) => { const rad = a * Math.PI / 180; return star(g.cx + g.rxIn * f * Math.sin(rad), g.gy - g.ryIn * f * Math.cos(rad), sr * (i < 2 ? 1 : .8), 'twk'); }).join('')}</g>`;
      o += `<g id="mon" transform="translate(${n1(g.cx)} ${n1(g.gy)}) scale(${g.k.toFixed(4)})">${monsterArt()}</g>`;
      o += `<g id="judges" clip-path="url(#above)" style="display:none">
        <g id="judgeL" transform="translate(${n1(g.jx)} ${n1(g.gy)}) scale(${g.js.toFixed(3)})"><g class="jin">${broccoli(CARDS[0])}</g></g>
        <g id="judgeR" transform="translate(${n1(w - g.jx)} ${n1(g.gy)}) scale(${g.js.toFixed(3)})"><g class="jin">${radish(CARDS[1])}</g></g></g>`;
      const tk = g.k;
      o += `<g id="tongue" style="display:none"><path id="tgO" fill="none" stroke="var(--m-line)" stroke-width="${n1(22 * tk)}" stroke-linecap="round" pathLength="1"/><path id="tgI" fill="none" stroke="var(--tongue)" stroke-width="${n1(15 * tk)}" stroke-linecap="round" pathLength="1"/><circle id="tgT" r="${n1(11 * tk)}" fill="var(--tongue)" stroke="var(--m-line)" stroke-width="${n1(3.5 * tk)}"/></g>`;
      o += `<g id="fx"></g></g>`;
      svg.innerHTML = o;
      E = {};
      ['world', 'rainbow', 'beam', 'sparks', 'rwords', 'rwordsTp', 'mon', 'monBody', 'judges', 'judgeL', 'judgeR', 'tongue', 'tgO', 'tgI', 'tgT', 'fx',
        'lid', 'lash', 'brow', 'look', 'spark', 'eyeHappy', 'chL', 'chR', 'sweat', 'rumble', 'bubbles'].forEach(id => E[id] = $(id));
      E.cars = [...svg.querySelectorAll('.car')];
      E.pins = [...svg.querySelectorAll('.pin')];
      E.bands = [...svg.querySelectorAll('.band')];
      E.arms = [...svg.querySelectorAll('.arm')];
      E.mouths = [...svg.querySelectorAll('.mth')];
    }

    // ---- The monster's face ----
    const toLocal = (x, y) => [(x - G.cx) / G.k, (y - G.gy) / G.k];
    function lookAt(x, y) {
      const [lx, ly] = toLocal(x, y), dx = lx, dy = ly + 156, d = Math.hypot(dx, dy) || 1;
      return [dx / d * 15, dy / d * 12];
    }
    function faceFor(c) {
      if (c >= S.goal) return { lid: 0, brow: 1, mouth: 'happy', happy: true, arms: true, puff: .35, look: [0, 0] };
      const p = c / S.goal, hold = c === S.goal - 1 && c > 0, q = clamp(p / .75, 0, 1), nx = G.cars[c];
      return { lid: .56 * (1 - q), brow: hold ? 1 : q, mouth: hold ? 'hold' : p < .3 ? 'meh' : 'smile', puff: hold ? 1 : 0, sweat: hold, bubbles: p >= .6,
        look: nx ? lookAt(nx.x, nx.y + 2.4 * G.u) : [0, 0] };
    }
    function setFace(f) {
      face = f;
      const lidH = f.lid * 76;
      E.lid.setAttribute('height', n1(lidH));
      E.lash.setAttribute('d', `M-48,${n1(-196 + lidH)} H48`);
      E.lash.style.display = lidH > 1 ? '' : 'none';
      const by = -200 - 8 * f.brow, arch = 2 + 7 * f.brow;
      E.brow.setAttribute('d', `M-34,${n1(by + 2)} Q0,${n1(by - arch)} 34,${n1(by + 2)}`);
      E.mouths.forEach(m => { m.style.display = m.dataset.m === f.mouth ? '' : 'none'; });
      const pf = f.puff || 0;
      [E.chL, E.chR].forEach(c => { c.setAttribute('rx', n1(13 + 9 * pf)); c.setAttribute('ry', n1(8 + 8 * pf)); c.setAttribute('opacity', (.8 + .2 * pf).toFixed(2)); });
      E.eyeHappy.style.display = f.happy ? '' : 'none';
      E.spark.style.display = f.brow >= 1 && !f.happy ? '' : 'none';
      E.sweat.style.display = f.sweat ? '' : 'none';
      E.rumble.style.display = f.sweat ? '' : 'none';
      E.bubbles.style.display = f.bubbles ? '' : 'none';
      E.arms.forEach(a => a.setAttribute('transform', f.arms ? 'rotate(112 -84 -118)' : ''));
      const lk = f.look || [0, 0], ly = Math.max(lk[1], lidH - 36);
      E.look.setAttribute('transform', `translate(${n1(lk[0])} ${n1(ly)})`);
    }

    // ---- Drawing a count ----
    const carT = i => `translate(${n1(G.cars[i].x)} ${n1(G.cars[i].y)}) scale(${G.u.toFixed(3)})`;
    const pinT = (i, empty) => `translate(${n1(G.cars[i].x)} ${n1(G.cars[i].y)}) rotate(${empty ? (i % 2 ? 14 : -14) : 0}) scale(${G.u.toFixed(3)})`;
    function stopFx() {
      tws.forEach(x => x.cancel()); tws = [];
      svg.getAnimations({ subtree: true }).forEach(a => { if (!(a instanceof CSSAnimation) && !(a instanceof CSSTransition)) a.cancel(); });
      E.fx.innerHTML = '';
      E.tongue.style.display = 'none';
    }
    // lineFrom: carrots before it are eaten. faceCount: the count the face and the goal show.
    function drawStatic(lineFrom = S.count, faceCount = S.count) {
      stopFx();
      E.cars.forEach((c, i) => {
        c.style.display = i < lineFrom ? 'none' : '';
        c.setAttribute('transform', carT(i));
        E.pins[i].setAttribute('transform', pinT(i, i < lineFrom));
      });
      setFace(faceFor(faceCount));
      setGoalScene(faceCount >= S.goal);
      syncCount(faceCount);
      holdWobble();
      if (faceCount >= S.goal && S.count === S.goal) C.showAgain(0);
    }
    function setGoalScene(on) {
      goalOn = on;
      E.rainbow.style.display = on ? '' : 'none';
      E.sparks.style.display = on ? '' : 'none';
      E.judges.style.display = on && G.judges ? '' : 'none';
      E.beam.style.display = 'none';
      E.rwords.style.opacity = '';
      E.bands.forEach(b => b.setAttribute('stroke-dashoffset', '0'));
      if (on) fitWords();
    }
    // The reward rides along the middle of the rainbow, near its top.
    function fitWords() {
      const tx = E.rwords, tp = E.rwordsTp;
      tp.textContent = C.reward();
      tp.removeAttribute('textLength'); tp.removeAttribute('lengthAdjust');
      tx.style.display = '';
      const size = f => { tx.setAttribute('font-size', n1(f)); tx.setAttribute('stroke-width', n1(Math.max(2, f * .17))); };
      let fs = clamp(G.thick * .6, 9, 160);
      size(fs);
      const allow = G.Lmid * (G.judges ? .5 : .66), len = tx.getComputedTextLength();
      if (len > allow) {
        fs = Math.max(9, fs * allow / len);
        size(fs);
        if (tx.getComputedTextLength() > allow) { tp.setAttribute('textLength', n1(allow)); tp.setAttribute('lengthAdjust', 'spacingAndGlyphs'); }
      }
      G.fs = fs;
      // Too long for the rainbow: the shell's banner has it.
      const small = fs < 11;
      C.banner(small);
      if (small) tx.style.display = 'none';
    }
    function syncCount(c) {
      const atGoal = c >= S.goal;
      countEl.hidden = atGoal;
      if (atGoal) return;
      countEl.style.maxWidth = Math.max(40, G.w - (G.btn + G.gapB * 2) * 2) + 'px';
      countEl.textContent = t('of', { n: c, goal: S.goal });
      C.fit(countEl, G.rowH * .66, 9);
    }
    // One carrot from the goal, it wobbles now and then, holding in a burp.
    function holdWobble() {
      clearInterval(wobT);
      if (S.rm || S.count !== S.goal - 1 || S.count === 0) return;
      wobT = setInterval(() => {
        if (S.rm || S.count !== S.goal - 1) { clearInterval(wobT); return; }
        if (C.isBusy()) return;
        E.monBody.animate([{ transform: 'none' }, { transform: 'rotate(-2deg) scale(1.02, .98)' }, { transform: 'rotate(2deg) scale(.99, 1.02)' }, { transform: 'rotate(-1deg)' }, { transform: 'none' }], { duration: 560, easing: 'ease-in-out' });
      }, 3400);
    }

    function layout(w, hh) {
      G = geometry(w, hh);
      row.style.top = G.gy + 'px'; row.style.height = G.rowH + 'px';
      win.style.setProperty('--btn-bottom', Math.max(0, (G.rowH - G.btn) / 2) + 'px');
      build();
      drawStatic();
    }

    // ---- Sounds: a thwip, a crunch, a rumble, and a burp ----
    const thwip = () => C.snd.tone({ f: 260, f2: 1400, type: 'triangle', dur: .1, vol: .06 });
    const pop = () => C.snd.tone({ f: 1150, dur: .05, vol: .05 });
    function crunch() {
      [0, .12, .24].forEach((at, i) => { C.snd.noise({ freq: 2300 - i * 200, q: 1.2, dur: .05, vol: .08, at }); C.snd.tone({ f: 170, dur: .04, vol: .05, at }); });
    }
    const ptoo = () => { C.snd.tone({ f: 520, f2: 180, dur: .13, vol: .07 }); C.snd.noise({ freq: 1500, dur: .06, vol: .04 }); };
    const rumbleSnd = () => C.snd.tone({ f: 72, f2: 52, type: 'sawtooth', dur: .6, vol: .07, lp: 320 });
    function burpSnd(short) {
      const c = C.snd.ac(); if (!c) return;
      const t0 = c.currentTime + .02, d = short ? .5 : .95;
      const o = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(150, t0); o.frequency.exponentialRampToValueAtTime(68, t0 + d);
      lfo.frequency.value = 26; lg.gain.value = 22; lfo.connect(lg); lg.connect(o.frequency);
      lp.type = 'lowpass'; lp.frequency.value = 650; lp.Q.value = 6;
      g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.15, t0 + .04); g.gain.setValueAtTime(.15, t0 + d * .6); g.gain.exponentialRampToValueAtTime(.0001, t0 + d);
      o.connect(lp); lp.connect(g); g.connect(C.snd.out);
      o.start(t0); lfo.start(t0); o.stop(t0 + d + .05); lfo.stop(t0 + d + .05);
      C.snd.noise({ type: 'lowpass', freq: 420, dur: d * .7, vol: .05 });
    }
    const sparkleSnd = () => [523.25, 587.33, 659.25, 698.46, 783.99, 880, 1046.5].forEach((f, i) => C.snd.bell(f, { at: i * .085, vol: .04, dur: 1 }));
    const ding = k => C.snd.bell(k ? 1568 : 1318.5, { vol: .06, dur: 1.2 });

    // ---- Moving ----
    const run = (dur, fn, e = ease.out) => { const x = tween(dur, fn, e); tws.push(x); return x; };
    const anim = (node, kf, o) => { const a = node.animate(kf, o); return a.finished.then(() => true, () => false); };
    // The tongue whips out around the monster's head, so it never covers the eye.
    function tonguePath(tip, i) {
      const k = G.k, m = { x: G.mx, y: G.my }, dx = tip.x - m.x;
      const s = dx < -40 * k ? -1 : dx > 40 * k ? 1 : (i % 2 ? 1 : -1), f = clamp(1 - Math.abs(dx) / (220 * k), 0, 1);
      const p1 = [m.x + s * 120 * k, m.y + 4 * k], p2 = [tip.x + s * 130 * k * f, tip.y + (m.y - tip.y) * .55];
      const d = `M${n1(m.x)},${n1(m.y)} C${n1(p1[0])},${n1(p1[1])} ${n1(p2[0])},${n1(p2[1])} ${n1(tip.x)},${n1(tip.y)}`;
      E.tgO.setAttribute('d', d); E.tgI.setAttribute('d', d);
      return E.tgI.getTotalLength();
    }
    function tongueAt(e, len) {
      const dash = `${Math.max(.001, e).toFixed(4)} 2`;
      E.tgO.setAttribute('stroke-dasharray', dash); E.tgI.setAttribute('stroke-dasharray', dash);
      const p = E.tgI.getPointAtLength(Math.max(0, e) * len);
      E.tgT.setAttribute('cx', n1(p.x)); E.tgT.setAttribute('cy', n1(p.y));
      return p;
    }
    function crumbs(n) {
      const r = C.rng(S.count * 31 + 7), k = G.k;
      for (let j = 0; j < n; j++) {
        const c = el('ellipse', { rx: n1(6 * k + 1), ry: n1(4 * k + .8), fill: 'var(--carrot)', stroke: 'var(--carrot-2)', 'stroke-width': n1(Math.max(.6, 1.4 * k)), transform: `translate(${n1(G.mx + (j % 2 ? 1 : -1) * (24 + r() * 10) * k)} ${n1(G.my + 4 * k)}) rotate(${Math.round(r() * 180)})` });
        const g = el('g'); g.appendChild(c); E.fx.appendChild(g);
        const dx = (j % 2 ? 1 : -1) * (50 + r() * 70) * k, dy = (-8 - r() * 16) * k;
        g.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${n1(dx * .6)}px, ${n1(dy)}px)`, opacity: 1, offset: .35 }, { transform: `translate(${n1(dx)}px, ${n1(70 * k)}px)`, opacity: 0 }],
          { duration: 650 + r() * 250, easing: 'ease-out' }).onfinish = () => g.remove();
      }
    }
    // One carrot: tongue out, snatch, tongue in, crunch. Resolves false if cut short.
    async function eat(i, g) {
      const c = G.cars[i], tip = { x: c.x, y: c.y + 2.4 * G.u };
      setFace({ ...face, mouth: 'open', look: lookAt(tip.x, tip.y), lid: Math.min(face.lid, .2) });
      const len = tonguePath(tip, i);
      tongueAt(0, len);
      E.tongue.style.display = '';
      thwip();
      if (!(await run(170, e => tongueAt(e, len), ease.out)) || g !== C.gen()) return false;
      E.cars[i].style.display = 'none';
      E.pins[i].setAttribute('transform', pinT(i, true));
      E.pins[i].querySelector('.pr').animate([{ transform: 'rotate(0)' }, { transform: `rotate(${i % 2 ? -22 : 22}deg)` }, { transform: `rotate(${i % 2 ? 8 : -8}deg)` }, { transform: 'none' }], { duration: 500, easing: 'ease-out' });
      pop();
      const fly = el('g'); fly.innerHTML = carrotArt(); E.fx.appendChild(fly);
      const side = c.x < G.mx ? 1 : -1;
      if (!(await run(240, e => {
        const p = tongueAt(1 - e, len);
        fly.setAttribute('transform', `translate(${n1(p.x)} ${n1(p.y)}) rotate(${n1(side * e * 70)}) scale(${(G.u * (1 - .3 * e)).toFixed(3)}) translate(0 -2.4)`);
      }, ease.inOut)) || g !== C.gen()) return false;
      fly.remove();
      E.tongue.style.display = 'none';
      setFace({ ...face, mouth: 'chew', puff: .85, look: [0, 4] });
      crunch(); crumbs(5);
      const ok = await anim(E.monBody, [{ transform: 'none' }, { transform: 'scale(1.05, .94)' }, { transform: 'scale(.98, 1.03)' }, { transform: 'scale(1.04, .95)' }, { transform: 'none' }], { duration: 440, easing: 'ease-in-out' });
      return ok && g === C.gen();
    }
    async function stepUp(to) {
      const g = C.gen();
      drawStatic(to - 1, to - 1);
      syncCount(to);
      if (S.rm) { drawStatic(); crunch(); return; }
      C.busy(950);
      if (await eat(to - 1, g)) drawStatic();
    }
    // Back one step: it spits the carrot back onto the line.
    async function stepBack(from, to) {
      const g = C.gen();
      if (S.rm) { drawStatic(); ptoo(); return; }
      drawStatic(from, to);
      C.busy(480);
      const c = G.cars[to], fly = el('g');
      fly.innerHTML = carrotArt(); E.fx.appendChild(fly);
      setFace({ ...face, mouth: 'open' });
      ptoo();
      const m = { x: G.mx, y: G.my }, ctl = { x: (m.x + c.x) / 2, y: Math.min(m.y, c.y) - 70 * G.k };
      const ok = await run(340, e => {
        const a = 1 - e, x = a * a * m.x + 2 * a * e * ctl.x + e * e * c.x, y = a * a * m.y + 2 * a * e * ctl.y + e * e * c.y;
        fly.setAttribute('transform', `translate(${n1(x)} ${n1(y)}) rotate(${n1(a * (c.x < m.x ? -300 : 300))}) scale(${(G.u * (.6 + .4 * e)).toFixed(3)})`);
      }, ease.out);
      if (!ok || g !== C.gen()) return;
      drawStatic();
      E.pins[to].querySelector('.pr').animate([{ transform: 'rotate(-12deg)' }, { transform: 'rotate(6deg)' }, { transform: 'none' }], { duration: 360, easing: 'ease-out' });
    }

    // ---- The goal: it holds it in, then burps a rainbow ----
    async function finale() {
      const g = C.gen(), N = S.goal;
      drawStatic(N - 1, N - 1);
      syncCount(N);
      if (S.rm) { drawStatic(); burpSnd(true); sparkleSnd(); return; }
      C.busy(5200);
      if (!(await eat(N - 1, g))) return;
      // Hold it in...
      setFace({ ...faceFor(N - 1), mouth: 'hold', puff: 1, sweat: true, lid: 0, brow: 1, bubbles: true, look: [0, -5] });
      rumbleSnd();
      if (!(await anim(E.monBody, [{ transform: 'none' }, { transform: 'translateX(-4px) rotate(-2deg)' }, { transform: 'translateX(4px) rotate(2deg)' }, { transform: 'translateX(-4px) rotate(-2deg)' }, { transform: 'translateX(3px) rotate(1deg)' }, { transform: 'none' }], { duration: 700, easing: 'ease-in-out' })) || g !== C.gen()) return;
      // ...a big breath in...
      if (!(await anim(E.monBody, [{ transform: 'none' }, { transform: 'scale(1.07, .9)' }], { duration: 260, easing: 'ease-in', fill: 'forwards' })) || g !== C.gen()) return;
      // ...BURP. A rainbow beam shoots up.
      E.monBody.getAnimations().forEach(a => a.cancel());
      setFace({ ...face, mouth: 'burp', puff: 0, sweat: false, bubbles: false, look: [0, -10] });
      E.monBody.animate([{ transform: 'scale(.93, 1.12)' }, { transform: 'scale(1.03, .97)', offset: .6 }, { transform: 'none' }], { duration: 700, easing: 'ease-out' });
      burpSnd();
      burst();
      E.rainbow.style.display = '';
      E.bands.forEach(b => b.setAttribute('stroke-dashoffset', '1'));
      fitWords();
      E.rwords.style.opacity = '0';
      E.beam.style.display = '';
      E.beam.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 300, easing: 'cubic-bezier(.2,.8,.3,1)' });
      const sh = Math.max(2, Math.min(G.w, G.h) * .008);
      E.world.animate([{ transform: 'none' }, { transform: `translate(${-sh}px, ${sh * .6}px)` }, { transform: `translate(${sh}px, ${-sh * .6}px)` }, { transform: `translate(${-sh * .6}px, ${sh * .4}px)` }, { transform: 'none' }], { duration: 480 });
      await sleep(300);
      if (g !== C.gen()) return;
      // The rainbow unrolls from the top down to the lawn on both sides.
      sparkleSnd();
      if (!(await run(720, e => { const v = (1 - e).toFixed(4); E.bands.forEach(b => b.setAttribute('stroke-dashoffset', v)); }, ease.out)) || g !== C.gen()) return;
      E.beam.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, fill: 'forwards' });
      E.rwords.style.opacity = '';
      E.rwords.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.06)', offset: .7 }, { opacity: 1, transform: 'none' }], { duration: 520, easing: 'ease-out' });
      setFace(faceFor(N));
      E.sparks.style.display = '';
      E.monBody.animate([{ transform: 'none' }, { transform: 'translateY(-16px) scale(.97, 1.04)', offset: .4 }, { transform: 'scale(1.04, .96)', offset: .8 }, { transform: 'none' }], { duration: 560, easing: 'ease-out' });
      await sleep(520);
      if (g !== C.gen()) return;
      // Two judges pop out of the lawn and hold up their scores.
      if (G.judges) {
        E.judges.style.display = '';
        [E.judgeL, E.judgeR].forEach((j, i) => {
          j.querySelector('.jin').animate([{ transform: 'translateY(180px)' }, { transform: 'translateY(-14px)', offset: .7 }, { transform: 'none' }], { duration: 480, delay: i * 260, easing: 'ease-out', fill: 'backwards' });
          j.querySelector('.card').animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(0)', offset: .55 }, { transform: 'scaleX(1.1)', offset: .85 }, { transform: 'none' }], { duration: 760, delay: i * 260, easing: 'ease-out', fill: 'backwards' });
          setTimeout(() => { if (g === C.gen()) ding(i); }, 600 + i * 260);
        });
        await sleep(1050);
        if (g !== C.gen()) return;
      }
      E.beam.getAnimations().forEach(a => a.cancel());
      E.beam.style.display = 'none';
      goalOn = true;
      C.showAgain(150);
    }
    // The burp's blast: rainbow rings burst out of the mouth.
    function burst() {
      const k = G.k;
      [0, 2, 4, 6].forEach((b, i) => {
        const c = el('circle', { cx: n1(G.mx), cy: n1(G.my), r: n1(120 * k), fill: 'none', stroke: BANDS[b], 'stroke-width': n1(Math.max(2, 7 * k)), 'vector-effect': 'non-scaling-stroke' });
        c.style.transformBox = 'fill-box'; c.style.transformOrigin = 'center';
        E.fx.appendChild(c);
        c.animate([{ transform: 'scale(.12)', opacity: 1 }, { transform: 'scale(1)', opacity: 0 }], { duration: 620, delay: i * 70, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'backwards' }).onfinish = () => c.remove();
      });
    }
    // More carrots: a new row drops onto the line.
    function dropIn() {
      C.busy(1100);
      const stag = Math.min(55, 600 / S.goal);
      E.cars.forEach((c, i) => {
        const up = (G.cars[i].y + 5 * G.u) / G.u;
        c.querySelector('.cin').animate([{ transform: `translateY(${n1(-up)}px)` }, { transform: 'translateY(.3px)', offset: .72 }, { transform: 'translateY(-.25px)', offset: .86 }, { transform: 'none' }],
          { duration: 560, delay: i * stag, easing: 'ease-in', fill: 'backwards' });
      });
      [0, 1, 2, 3].forEach(j => C.snd.tone({ f: 700 + j * 120, dur: .06, vol: .04, at: .3 + j * .12 }));
    }

    return {
      layout,
      render(o) {
        if (o.reason === 'again') { drawStatic(); if (!S.rm) dropIn(); return; }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        if (o.dir > 0 && o.to === S.goal) { finale(); return; }
        if (o.dir > 0) { stepUp(o.to); return; }
        stepBack(o.from, o.to);
      },
      // A tap at the goal: a little rainbow hiccup.
      bump(dir) {
        if (dir <= 0 || !goalOn || S.rm) return;
        const k = G.k, ring = el('g');
        BANDS.forEach((c, i) => { if (i % 2 === 0) ring.appendChild(el('circle', { cx: n1(G.mx + 30 * k), cy: n1(G.my), r: n1((14 - i * 2.4) * k + 1), fill: 'none', stroke: c, 'stroke-width': n1(Math.max(1.2, 2.6 * k)) })); });
        E.fx.appendChild(ring);
        ring.animate([{ transform: 'translate(0, 0)', opacity: 1 }, { transform: `translate(${n1(120 * k)}px, ${n1(-50 * k)}px)`, opacity: 0 }], { duration: 900, easing: 'ease-out' }).onfinish = () => ring.remove();
        E.monBody.animate([{ transform: 'none' }, { transform: 'translateY(-10px) scale(.98, 1.03)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
        C.snd.tone({ f: 330, f2: 520, dur: .08, vol: .06 });
      },
      motion() { C.redraw(); },
      state() {
        return {
          eaten: E.cars.filter(c => c.style.display === 'none').length, mouth: face.mouth, lid: +(face.lid || 0).toFixed(2), happy: !!face.happy,
          rainbow: E.rainbow.style.display !== 'none', judges: E.judges.style.display !== 'none', fs: G.fs || 0,
          k: G.k, u: G.u, js: G.judges ? G.js : 0, cards: CARDS.slice(),
          arc: { cx: G.cx, gy: G.gy, rx: G.rx, ry: G.ry, rxIn: G.rxIn, ryIn: G.ryIn, thick: G.thick, allow: G.Lmid * (G.judges ? .5 : .66) }
        };
      }
    };
  }
});
