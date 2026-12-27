/*
 * Magic beanstalk.
 * A magic bean waits in the ground. Each tap grows the vine one pair of leaves closer to a castle in the clouds.
 * Every fifth pair opens a big red flower, so the class can count by fives from the back of the room.
 * The vine swings wider in wide windows, so the leaves keep their size even at 30 steps.
 * One step before the goal, a window in the castle lights up and a goose peeks out.
 * At the goal the vine pokes into the cloud, the gate opens, the flags go up, and the goose waddles out and honks.
 * It lays a golden egg that bounces down the vine leaf by leaf, turning every leaf gold, and bursts into coins
 * at the bottom. Tap the window again to make the goose honk. New bean plants the next one.
 */
Carrots.mode({
  key: 'magic-beanstalk',
  again: 'magicBeanstalk.again',
  canvas: true,
  css: `
    /* ---- Magic beanstalk ---- */
    :root {
      --sky-1: #79c5f4; --sky-2: #b9e3fa; --sky-3: #e8f7ff;
      --cloud: #ffffff; --cloud-2: #e2f0fb; --cloud-edge: #b8d6ec;
      --stone-1: #fbf6ec; --stone-2: #efe4cf; --stone-line: #c9b893; --roof: #6c5ce7; --roof-2: #8b5cf6; --gate: #4a3726;
      --wood: #b67b43; --wood-2: #8a5629; --win-off: #5c5480; --win-on: #ffd54a; --pole: #8d7a5a;
      --stalk: #3f9f45; --stalk-edge: #2a7a31; --stalk-hi: #8fd66e;
      --leaf-1: #5cc45a; --leaf-2: #48ad4c; --vein: #24702b;
      --gold-1: #ffd23f; --gold-2: #f3b52c; --gold-vein: #a8730a; --gold-stalk: #e5a91a; --gold-edge: #a8730a;
      --flower: #ff4b45; --flower-2: #c92c2a; --flower-c: #ffd84a;
      --grass-1: #84d65c; --grass-2: #5db640; --soil-1: #8d5a2c; --soil-2: #6c431f; --pebble: #ad7c4c; --mound: #7a4d26;
      --count: #17462a; --cheer: #9a5600; --soil-text: #fff3d6; --soil-cheer: #ffd54a;
      --goose-line: #9aa3ad; --glow: #fff2a8; --star: #ffffff; --ghost: rgba(255, 255, 255, .9); --ghost-edge: rgba(30, 100, 160, .55);
      --bubble: #ffffff; --bubble-text: #1f2937; --bubble-line: rgba(0, 0, 0, .14);
    }
    :root[data-dark="1"] {
      --sky-1: #0b1431; --sky-2: #182957; --sky-3: #2a3d6e;
      --cloud: #cdd5ef; --cloud-2: #a8b3d8; --cloud-edge: #7f8cbb;
      --stone-1: #ddd5e8; --stone-2: #c3b9d4; --stone-line: #8f84a6; --roof: #5a4ad0; --roof-2: #7652e0; --gate: #231a2a;
      --wood: #8d5e33; --wood-2: #694020; --win-off: #3b3560; --win-on: #ffd23f; --pole: #a497b8;
      --stalk: #3b9442; --stalk-edge: #1f5e25; --stalk-hi: #79c463;
      --leaf-1: #4fb350; --leaf-2: #3f9b45; --vein: #1c5a22;
      --gold-1: #ffcc33; --gold-2: #e9a826; --gold-vein: #8a5d06; --gold-stalk: #dca11a; --gold-edge: #8a5d06;
      --flower: #ff5a52; --flower-2: #b8282a; --flower-c: #ffd84a;
      --grass-1: #3f8e3c; --grass-2: #2c6c2e; --soil-1: #5b3a1e; --soil-2: #432a12; --pebble: #73502f; --mound: #4a2f17;
      --count: #eaf8e4; --cheer: #ffd45c; --soil-text: #ffeccc; --soil-cheer: #ffd45c;
      --goose-line: #8a93a6; --glow: #ffe27a; --star: #fffbe8; --ghost: rgba(190, 215, 255, .42); --ghost-edge: rgba(0, 0, 0, 0);
      --bubble: #fffdf6; --bubble-text: #1f2937; --bubble-line: rgba(0, 0, 0, .3);
    }
    #win { background: linear-gradient(180deg, var(--sky-1), var(--sky-2) 62%, var(--sky-3)); }
    #scene { position: absolute; inset: 0; width: 100%; height: 100%; overflow: hidden; }
    #fx { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 5; }
    #count, #words { position: absolute; box-sizing: border-box; overflow: hidden; pointer-events: none; text-align: center; z-index: 6; }
    #count { white-space: nowrap; font-weight: 850; color: var(--count); font-variant-numeric: tabular-nums; letter-spacing: -.01em; }
    #words { display: flex; align-items: center; justify-content: center; font-weight: 900; color: var(--cheer); line-height: 1.06; overflow-wrap: normal; word-break: normal; text-wrap: balance; }
    #count.onsoil { color: var(--soil-text); }
    #words.onsoil { color: var(--soil-cheer); }
    #count[hidden], #words[hidden] { display: none; }
    #words.pop { animation: pop .6s cubic-bezier(.2, .9, .3, 1.3) both; }
    @keyframes pop { from { transform: scale(.4); opacity: 0; } to { transform: none; opacity: 1; } }
    #honk {
      position: absolute; z-index: 7; pointer-events: none; white-space: nowrap; font-weight: 900; letter-spacing: .01em;
      background: var(--bubble); color: var(--bubble-text); border: 2px solid var(--bubble-line); border-radius: .7em;
      padding: .12em .45em .16em; box-shadow: 0 4px 12px rgba(0, 0, 0, .18); line-height: 1.1;
    }
    #honk::after {
      content: ""; position: absolute; right: .35em; bottom: -.42em; width: .7em; height: .7em; background: var(--bubble);
      border-right: 2px solid var(--bubble-line); border-bottom: 2px solid var(--bubble-line); transform: skewX(-24deg) rotate(45deg);
    }
    #honk[hidden] { display: none; }
    #honk.pop { animation: honkIn .35s cubic-bezier(.2, .9, .3, 1.4) both; transform-origin: 90% 100%; }
    @keyframes honkIn { from { transform: scale(.3); opacity: 0; } to { transform: none; opacity: 1; } }
  
    .lf .bl { fill: var(--leaf-1); stroke: var(--vein); stroke-opacity: .55; transition: fill .35s, stroke .35s; }
    .lf.l .bl { fill: var(--leaf-2); }
    .lf .sh { fill: #000; opacity: .08; }
    .lf .vn { fill: none; stroke: var(--vein); stroke-linecap: round; opacity: .75; transition: stroke .35s; }
    .lp.gold .bl { fill: var(--gold-1); stroke: var(--gold-vein); }
    .lp.gold .lf.l .bl { fill: var(--gold-2); }
    .lp.gold .vn { stroke: var(--gold-vein); }
    #stalk { fill: var(--stalk); stroke: var(--stalk-edge); stroke-linejoin: round; transition: fill .6s, stroke .6s; }
    #stalkHi { stroke: var(--stalk-hi); stroke-linecap: round; stroke-linejoin: round; opacity: .8; transition: stroke .6s; }
    #vine.golden #stalk { fill: var(--gold-stalk); stroke: var(--gold-edge); }
    #vine.golden #stalkHi { stroke: #fff1a8; }
    /* A thin blue edge keeps the trail's white dots easy to see low in the pale sky. */
    #ghosts { filter: drop-shadow(0 0 var(--gh-edge, 1px) var(--ghost-edge)); }
    .gh { fill: var(--ghost); stroke: none; }
    .gh[stroke-width] { fill: none; stroke: var(--ghost); }
    .curl { fill: none; stroke: var(--stalk); stroke-linecap: round; }
    .cwin { fill: var(--win-off); transition: fill .3s; }
    .cwin.lit { fill: var(--win-on); }
    #stars { display: none; }
    [data-dark="1"] #stars { display: inline; }
    .twinkle { transform-box: fill-box; transform-origin: center; animation: twinkle 2.4s ease-in-out infinite; }
    @keyframes twinkle { 0%, 100% { transform: scale(.55); opacity: .55; } 50% { transform: scale(1); opacity: 1; } }
    .tw2 { animation-duration: 3.1s; animation-delay: -1.2s; }
    .tw3 { animation-duration: 2.7s; animation-delay: -.5s; }
    .glowPulse { animation: glowPulse 2s ease-in-out infinite; }
    @keyframes glowPulse { 0%, 100% { opacity: .45; } 50% { opacity: .95; } }
    .wave { transform-box: fill-box; transform-origin: 0 50%; animation: wave 1.3s ease-in-out infinite alternate; }
    @keyframes wave { from { transform: skewY(-7deg) scaleX(1); } to { transform: skewY(6deg) scaleX(.86); } }
    .peekBob { animation: peekBob 2.6s ease-in-out infinite; }
    @keyframes peekBob { 0%, 55%, 100% { transform: translateY(0); } 70%, 85% { transform: translateY(-1.6px); } }
    .blink { transform-box: fill-box; transform-origin: center; animation: blink 4.6s infinite; }
    @keyframes blink { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(.1); } }
    body.rm .twinkle, body.rm .glowPulse, body.rm .wave, body.rm .peekBob, body.rm .blink, body.rm #words.pop, body.rm #honk.pop { animation: none; }
    body.rm .lf .bl, body.rm .lf .vn, body.rm #stalk, body.rm #stalkHi, body.rm .cwin { transition: none; }
  `,
  html: `
    <svg id="scene" aria-hidden="true"></svg>
    <canvas id="fx" aria-hidden="true"></canvas>
    <div id="count"></div>
    <div id="words" hidden></div>
    <div id="honk" hidden></div>
  `,
  start(C) {
    'use strict';
    const { S, t, clamp, sleep } = C;
    const $ = id => document.getElementById(id);
    const win = $('win'), svg = $('scene'), fx = $('fx'), countEl = $('count'), wordsEl = $('words'), honkEl = $('honk');
    const ctx = fx.getContext('2d');
    const n1 = v => Math.round(v * 10) / 10;
    const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
    let G = {}, E = {}, tipS = 0, golden = false, castleSt = 'shut', mode = 'idle', wordsShown = false, tws = [];
    const later = (fn, ms) => { const g = C.gen(); const id = setTimeout(() => { if (g === C.gen()) fn(); }, ms); tws.push({ cancel() { clearTimeout(id); } }); };

    // A tween that the next tap can stop. Resolves true when it ran to the end.
    function anim(dur, fn, e = C.ease.out, delay = 0) {
      const g0 = C.gen();
      let tw = null, timer = 0, dead = false;
      const p = new Promise(res => {
        const go = () => { if (dead || g0 !== C.gen()) return res(false); tw = C.tween(dur, fn, e); tw.then(ok => res(ok && g0 === C.gen())); };
        if (delay > 0) timer = setTimeout(go, delay); else go();
      });
      tws.push({ cancel() { dead = true; clearTimeout(timer); if (tw) tw.cancel(); } });
      return p;
    }
    function stopAll() { tws.forEach(x => x.cancel()); tws = []; fxClear(); hideHonk(); }
    // After a resize or Reduce motion stops the goal part way, the goal still ends with New bean.
    function settle() {
      mode = 'idle';
      if (S.count === S.goal) C.showAgain(0);
    }

    // ---- Art ----
    const LEAF = 'M0,0 C.1,-.2 .27,-.35 .5,-.34 C.75,-.33 .92,-.17 1,0 C.92,.17 .75,.33 .5,.34 C.27,.35 .1,.2 0,0Z';
    const LEAF_SH = 'M0,0 Q.5,-.02 1,0 C.92,.17 .75,.33 .5,.34 C.27,.35 .1,.2 0,0Z';
    const VEIN = 'M.06,0 Q.5,-.03 .93,0 M.3,-.01 L.43,-.19 M.56,-.02 L.68,-.18 M.3,.01 L.43,.19 M.56,.02 L.68,.18';
    const GATE = 'M-10,0 V-15 A10,10 0 0 1 10,-15 V0Z';
    const KEEPWIN = 'M-4.6,-47 V-55 A4.6,4.6 0 0 1 4.6,-55 V-47Z';
    const towerWin = x => `M${x - 3.6},-35 V-43 A3.6,3.6 0 0 1 ${x + 3.6},-43 V-35Z`;
    const star4 = (x, y, r) => `M${n1(x)},${n1(y - r)} Q${n1(x + r * .2)},${n1(y - r * .2)} ${n1(x + r)},${n1(y)} Q${n1(x + r * .2)},${n1(y + r * .2)} ${n1(x)},${n1(y + r)} Q${n1(x - r * .2)},${n1(y + r * .2)} ${n1(x - r)},${n1(y)} Q${n1(x - r * .2)},${n1(y - r * .2)} ${n1(x)},${n1(y - r)}Z`;

    function castleSvg() {
      let wall = 'M-32,0 V-38';
      for (let j = 0; j < 8; j++) { const x0 = -32 + j * 8; wall += ` H${x0 + 1.5} V-44 H${x0 + 6.5} V-38 H${x0 + 8}`; }
      wall += ' V0Z';
      const stone = 'fill="var(--stone-2)" stroke="var(--stone-line)" stroke-width="1.2" stroke-linejoin="round"';
      const bricks = '<path d="M-26,-30 h7 M-12,-30 h8 M6,-30 h8 M20,-30 h6 M-30,-20 h6 M-18,-20 h6 M13,-20 h6 M24,-20 h5 M-25,-10 h8 M17,-10 h8 M-46,-50 h6 M33,-50 h7 M-44,-24 h6 M36,-24 h6 M-10,-64 h6 M4,-64 h6" stroke="var(--stone-line)" stroke-width="1.1" stroke-linecap="round" opacity=".8"/>';
      const flag = (x, y, c, cls) => `<line x1="${x}" y1="${y}" x2="${x}" y2="${y - 13}" stroke="var(--pole)" stroke-width="1.5" stroke-linecap="round"/>
        <g class="flagT" data-y="${y}"><path class="wave ${cls}" d="M${x + .6},${y - 13} L${x + 13},${y - 9.5} L${x + .6},${y - 6}Z" fill="${c}"/></g>`;
      return `<g>
        ${flag(-39, -84, '#ff5a5f', 'tw2')}${flag(39, -84, '#ffd23f', 'tw3')}${flag(0, -96, '#ff5a5f', '')}
        <rect x="-50" y="-60" width="22" height="62" ${stone}/><rect x="28" y="-60" width="22" height="62" ${stone}/>
        <path d="M-54,-58 L-39,-84 L-24,-58Z" fill="var(--roof)"/><path d="M24,-58 L39,-84 L54,-58Z" fill="var(--roof)"/>
        <path d="M-54,-58 L-39,-84 L-39,-58Z" fill="#fff" opacity=".14"/><path d="M24,-58 L39,-84 L39,-58Z" fill="#fff" opacity=".14"/>
        <rect x="-15" y="-70" width="30" height="34" fill="var(--stone-1)" stroke="var(--stone-line)" stroke-width="1.2"/>
        <path d="M-19,-68 L0,-96 L19,-68Z" fill="var(--roof-2)"/><path d="M-19,-68 L0,-96 L0,-68Z" fill="#fff" opacity=".14"/>
        <g id="peek" style="display:none"><g transform="translate(-21 -48) scale(1.3) translate(21 48)"><g class="peekBob">
          <path d="M-18.5,-36 C-18.5,-42 -20,-46 -21,-50" stroke="var(--goose-line)" stroke-width="6.8" fill="none" stroke-linecap="round"/>
          <path d="M-18.5,-36 C-18.5,-42 -20,-46 -21,-50" stroke="#fff" stroke-width="4.8" fill="none" stroke-linecap="round"/>
          <circle cx="-21" cy="-51" r="4.7" fill="#fff" stroke="var(--goose-line)" stroke-width="1.1"/>
          <path d="M-25.2,-52.6 L-32,-51 L-25.2,-49.2Z" fill="#ff9a1f" stroke="#d9780a" stroke-width=".8" stroke-linejoin="round"/>
          <circle class="blink" cx="-22.4" cy="-52.3" r="1.2" fill="#1d1b2b"/></g></g></g>
        <path d="${wall}" fill="var(--stone-1)" stroke="var(--stone-line)" stroke-width="1.2" stroke-linejoin="round"/>
        ${bricks}
        <path class="cwin" d="${towerWin(-39)}"/><path class="cwin" d="${towerWin(39)}"/>
        <path class="cwin" d="${KEEPWIN}"/>
        <path d="${GATE}" fill="var(--gate)"/>
        <g clip-path="url(#gateClip)"><g id="door">
          <rect x="-10.5" y="-26" width="21" height="27" fill="var(--wood)"/>
          <path d="M-5,-26 V1 M0,-26 V1 M5,-26 V1" stroke="var(--wood-2)" stroke-width="1"/>
          <path d="M-11,-18 H11 M-11,-6 H11" stroke="#5a4636" stroke-width="2"/>
          <circle cx="4" cy="-11" r="1.2" fill="#e8c35a"/></g></g>
        <path d="${GATE}" fill="none" stroke="var(--stone-line)" stroke-width="1.6"/>
      </g>`;
    }
    // The cloud under the castle, in castle units. Its lowest edge is near y = 27.
    const PUFFS = [[-88, 15, 11], [88, 15, 11], [-70, 9, 16], [70, 9, 16], [-46, 4, 17], [46, 4, 17], [-22, 12, 14], [22, 12, 14], [0, 13, 12.5], [-58, 16, 13], [58, 16, 13], [-30, 18, 12], [30, 18, 12], [0, 19, 11]];
    function cloudSvg() {
      const c = (dx, dy, extra, fill, op = 1) => PUFFS.map(([x, y, r]) => `<circle cx="${x + dx}" cy="${y + dy}" r="${r + extra}" fill="${fill}" opacity="${op}"/>`).join('');
      return c(0, 0, 1.4, 'var(--cloud-edge)') + `<ellipse cx="0" cy="18" rx="92" ry="9.5" fill="var(--cloud-edge)"/>` +
        c(0, 0, 0, 'var(--cloud-2)') + `<ellipse cx="0" cy="18" rx="91" ry="8.4" fill="var(--cloud-2)"/>` +
        c(-1.5, -2.2, -1.6, 'var(--cloud)');
    }
    function smallCloud(x, y, s) {
      return `<g opacity=".9"><ellipse cx="${n1(x)}" cy="${n1(y + s * .25)}" rx="${n1(s * 1.15)}" ry="${n1(s * .34)}" fill="var(--cloud-2)"/>
        <circle cx="${n1(x - s * .45)}" cy="${n1(y + s * .05)}" r="${n1(s * .38)}" fill="var(--cloud)"/><circle cx="${n1(x + s * .1)}" cy="${n1(y - s * .12)}" r="${n1(s * .52)}" fill="var(--cloud)"/>
        <circle cx="${n1(x + s * .62)}" cy="${n1(y + s * .1)}" r="${n1(s * .34)}" fill="var(--cloud)"/><ellipse cx="${n1(x)}" cy="${n1(y + s * .2)}" rx="${n1(s * 1.05)}" ry="${n1(s * .26)}" fill="var(--cloud)"/></g>`;
    }
    function gooseSvg() {
      const L = 'var(--goose-line)';
      return `<ellipse cx="2" cy="0" rx="12" ry="2.4" fill="#000" opacity=".13"/>
        <path d="M-1,-7 L-2,0 M6,-7 L6.5,0" stroke="#f08a12" stroke-width="2.3" stroke-linecap="round"/>
        <path d="M-5.5,0 H.5 M3.5,0 H9.5" stroke="#f08a12" stroke-width="2.3" stroke-linecap="round"/>
        <path d="M11,-15 L19.5,-20 L15.5,-9.5Z" fill="#fff" stroke="${L}" stroke-width="1.2" stroke-linejoin="round"/>
        <path d="M-7,-15 C-9,-22 -10.5,-27 -8.5,-32" stroke="${L}" stroke-width="7.6" stroke-linecap="round" fill="none"/>
        <path d="M-10.5,-13 C-11,-21 1,-23 10,-18.5 C16.5,-15 17.5,-8 11.5,-5 C5,-2 -6,-2.5 -9.5,-7 Z" fill="#fff" stroke="${L}" stroke-width="1.2"/>
        <path d="M-7,-15 C-9,-22 -10.5,-27 -8.5,-32" stroke="#fff" stroke-width="5.2" stroke-linecap="round" fill="none"/>
        <path d="M-1,-15.5 C4,-18.5 11,-16.5 12.5,-10 C7,-9 2,-10.5 -1,-15.5Z" fill="#eef1f5" stroke="${L}" stroke-width="1"/>
        <circle cx="-8" cy="-33" r="4.7" fill="#fff" stroke="${L}" stroke-width="1.2"/>
        <path d="M-8.3,-37.6 C-6,-37.4 -4,-36 -3.6,-33.6" stroke="#fff" stroke-width="2.4" fill="none"/>
        <path d="M-12.2,-34.6 L-19.4,-33 L-12.2,-31.2Z" fill="#ff9a1f" stroke="#d9780a" stroke-width=".8" stroke-linejoin="round"/>
        <circle class="blink" cx="-9.4" cy="-34.3" r="1.2" fill="#1d1b2b"/>`;
    }
    const eggPath = (rx, ry) => `M0,${n1(-ry)} C${n1(rx * .78)},${n1(-ry)} ${n1(rx)},${n1(ry * .1)} ${n1(rx)},${n1(ry * .36)} C${n1(rx)},${n1(ry * .82)} ${n1(rx * .52)},${n1(ry)} 0,${n1(ry)} C${n1(-rx * .52)},${n1(ry)} ${n1(-rx)},${n1(ry * .82)} ${n1(-rx)},${n1(ry * .36)} C${n1(-rx)},${n1(ry * .1)} ${n1(-rx * .78)},${n1(-ry)} 0,${n1(-ry)}Z`;
    function eggSvg(rx, ry) {
      return `<path d="${eggPath(rx, ry)}" fill="url(#goldG)" stroke="#a8730a" stroke-width="${n1(Math.max(1, rx * .08))}"/>
        <ellipse cx="${n1(-rx * .34)}" cy="${n1(-ry * .38)}" rx="${n1(rx * .22)}" ry="${n1(ry * .3)}" fill="#fff" opacity=".75" transform="rotate(-18 ${n1(-rx * .34)} ${n1(-ry * .38)})"/>
        <path d="${star4(rx * .5, -ry * .55, rx * .32)}" fill="#fff" opacity=".9"/>`;
    }
    // A heap of gold coins with the golden shell on each side. Centered on (0, 0) at the grass line.
    function pileSvg(pw) {
      const r = pw / 9.5, ry = r * .42, rows = [[-3.4, -1.7, 0, 1.7, 3.4], [-2.55, -.85, .85, 2.55], [-1.7, 0, 1.7], [-.85, .85], [0]];
      let o = `<ellipse cx="0" cy="${n1(ry * .6)}" rx="${n1(pw * .62)}" ry="${n1(ry * 1.3)}" fill="#000" opacity=".16"/>`;
      const sw = n1(Math.max(.8, r * .1));
      rows.forEach((row, k) => row.forEach((u, i) => {
        const x = u * r + (k % 2 ? 0 : (i % 2 ? .12 : -.12) * r), y = -k * ry * 1.55;
        o += `<ellipse cx="${n1(x)}" cy="${n1(y + ry * .35)}" rx="${n1(r)}" ry="${n1(ry)}" fill="#c98c0c"/>`;
        o += `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(r)}" ry="${n1(ry)}" fill="#f6bd23" stroke="#a8730a" stroke-width="${sw}"/>`;
        o += `<ellipse cx="${n1(x - r * .12)}" cy="${n1(y - ry * .12)}" rx="${n1(r * .55)}" ry="${n1(ry * .5)}" fill="#ffe07a"/>`;
      }));
      const shell = (dx, flip) => {
        const rx = r * 1.35, ry2 = r * 1.6;
        return `<g transform="translate(${n1(dx)} ${n1(-ry2 * .15)}) rotate(${flip * 16})"><path d="M${n1(-rx)},0 C${n1(-rx)},${n1(ry2 * .7)} ${n1(-rx * .5)},${n1(ry2)} 0,${n1(ry2)} C${n1(rx * .5)},${n1(ry2)} ${n1(rx)},${n1(ry2 * .7)} ${n1(rx)},0 L${n1(rx * .6)},${n1(-ry2 * .28)} L${n1(rx * .2)},${n1(ry2 * .02)} L${n1(-rx * .2)},${n1(-ry2 * .3)} L${n1(-rx * .6)},${n1(ry2 * .02)}Z" fill="url(#goldG)" stroke="#a8730a" stroke-width="${sw}" stroke-linejoin="round"/></g>`;
      };
      o += shell(-pw * .62, -1) + shell(pw * .62, 1);
      return o;
    }

    // ---- Layout ----
    function layout(w, hh) {
      stopAll();
      const cs = getComputedStyle(win);
      const btn = parseFloat(cs.getPropertyValue('--btn')) || 40, gap = parseFloat(cs.getPropertyValue('--btn-gap')) || 8;
      const side = w / hh >= .8, pad = clamp(Math.min(w, hh) * .03, 4, 18);
      const g = G = { w, h: hh, btn, gap, side, pad };
      const dpr = Math.min(2, C.dpr() || 1);
      fx.width = Math.round(w * dpr); fx.height = Math.round(hh * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (side) {
        g.colW = Math.min(w * .55, Math.max(hh * .8, w * .45));
        g.grassH = clamp(hh * .04, 5, 24);
        g.gy = hh - clamp(hh * .1, 12, 64);
        win.style.setProperty('--btn-bottom', gap + 'px');
      } else {
        g.colW = w;
        g.rowH = clamp(hh * .11, 36, 96);
        g.grassH = clamp(hh * .025, 6, 22);
        g.gy = hh - g.rowH - g.grassH;
        win.style.setProperty('--btn-bottom', Math.max(gap * .5, (g.rowH - btn) / 2) + 'px');
      }
      // The castle on its cloud, at the top of the vine's column.
      g.cx = g.colW / 2;
      g.cW = clamp(Math.min(g.colW * .46, hh * .25), 30, 330);
      g.cS = g.cW / 100;
      g.cBase = pad + 110 * g.cS;
      g.cloudBot = g.cBase + 27 * g.cS;
      // The vine: from the bean to inside the cloud. It swings side to side, wider when the window is wide.
      g.bw = clamp(g.colW * .035, 3, 26);
      g.tw = g.bw * .38;
      g.bx = g.cx; g.by = g.gy + g.grassH * .7;
      g.ex = g.cx; g.ey = g.cBase + 9 * g.cS;
      g.V = g.by - g.ey;
      g.leafMax = g.colW * .17;
      g.A = Math.max(0, Math.min(g.colW / 2 - g.leafMax * .95 - pad, Math.max(g.V * .5, g.colW * .2)));
      g.k = clamp(Math.round(g.V / Math.max(1, g.A * 1.5)), 2, 4);
      buildPath();
      g.sp = g.Lv / S.goal;
      g.leafL = clamp(g.sp * 1.25, Math.max(8, g.colW * .085), Math.max(9, g.leafMax));
      g.flR = clamp(g.leafL * .36, 4.5, 34);
      g.eggRx = clamp(g.leafL * .3, 5, 26); g.eggRy = g.eggRx * 1.28;
      g.pw = clamp(g.leafL * 1.5, 22, 190);
      // Where the count and the reward go. On a full board the last button stands above the board's own (--cr-r).
      if (side) {
        const x0 = g.colW + pad * .5, x1 = w - pad;
        const yTop = Math.max(pad, hh * .16), yBot = hh - Math.max(gap, parseFloat(cs.getPropertyValue('--cr-r')) || 0) - btn - pad * .5;
        g.cBox = { x: x0, y: yTop, w: x1 - x0, h: yBot - yTop, max: Math.min((yBot - yTop) * .6, 170) };
        g.wBox = { x: x0, y: yTop, w: x1 - x0, h: yBot - yTop, max: Math.min((yBot - yTop) * .42, 150) };
      } else {
        const l = gap + btn + 8, r = w - gap - btn - 8;
        g.cBox = { x: l, y: hh - g.rowH, w: Math.max(30, r - l), h: g.rowH, max: g.rowH * .66 };
      }
      build();
      drawState(S.count);
      placeText(S.count === S.goal);
      settle();
    }

    function buildPath() {
      const g = G, N = 280, P = [], Ls = [0];
      for (let j = 0; j <= N; j++) {
        const tt = j / N;
        P.push([g.bx + (g.ex - g.bx) * tt + g.A * Math.sin(Math.PI * g.k * tt) * smooth(tt / .4), g.by - g.V * tt]);
        if (j) Ls.push(Ls[j - 1] + Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]));
      }
      g.P = P; g.Ls = Ls; g.Lfull = Ls[N];
      let jv = N;
      while (jv > 0 && P[jv][1] < g.cloudBot) jv--;
      g.Lv = Ls[jv];
    }
    // A point on the vine and the way it grows there.
    function at(s) {
      const g = G, Ls = g.Ls, P = g.P;
      s = clamp(s, 0, g.Lfull);
      let lo = 0, hi = Ls.length - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (Ls[m] <= s) lo = m; else hi = m; }
      const seg = Ls[hi] - Ls[lo] || 1, k = (s - Ls[lo]) / seg;
      return { x: P[lo][0] + (P[hi][0] - P[lo][0]) * k, y: P[lo][1] + (P[hi][1] - P[lo][1]) * k, tx: (P[hi][0] - P[lo][0]) / seg, ty: (P[hi][1] - P[lo][1]) / seg, j: lo };
    }
    const tipAt = n => n <= 0 ? 0 : n >= S.goal ? G.Lfull : G.Lv * n / S.goal;
    const nodeS = i => G.Lv * (i - .42) / S.goal;
    // Leaves point up and out from the vine, and never down into the grass.
    const leafDir = (p, side) => {
      const c = Math.cos(1.0), sn = Math.sin(1.0), rx = -p.ty, ry = p.tx;
      let dx = p.tx * c + side * rx * sn, dy = p.ty * c + side * ry * sn;
      if (dy > -.2) { dy = -.2; dx = Math.sign(dx || side) * Math.sqrt(1 - dy * dy); }
      return [dx, dy];
    };

    function stalkD(s) {
      const g = G;
      if (s <= .5) return ['', ''];
      const end = at(s), Lp = [], Rp = [], Hp = [];
      const half = sj => (g.bw - (g.bw - g.tw) * sj / g.Lfull) * (.34 + .66 * smooth((s - sj) / (g.bw * 3.4))) / 2;
      const push = (x, y, tx, ty, sj) => {
        const hw = half(sj), rx = -ty, ry = tx;
        Lp.push(n1(x + rx * hw) + ',' + n1(y + ry * hw)); Rp.push(n1(x - rx * hw) + ',' + n1(y - ry * hw));
        if (s - sj > g.bw * 1.5) Hp.push(n1(x + rx * hw * .42) + ',' + n1(y + ry * hw * .42));
      };
      for (let j = 0; j <= end.j; j++) {
        const p = g.P[j], q = g.P[Math.min(j + 1, g.P.length - 1)], pp = g.P[Math.max(0, j - 1)];
        const tx = q[0] - pp[0], ty = q[1] - pp[1], l = Math.hypot(tx, ty) || 1;
        push(p[0], p[1], tx / l, ty / l, g.Ls[j]);
      }
      push(end.x, end.y, end.tx, end.ty, s);
      return ['M' + Lp.join(' L') + ' L' + Rp.reverse().join(' L') + 'Z', Hp.length > 1 ? 'M' + Hp.join(' L') : ''];
    }
    function drawStalk(s) {
      const [d, hi] = stalkD(s);
      E.stalk.setAttribute('d', d); E.stalkHi.setAttribute('d', hi);
    }
    function placeTip(s) {
      if (s <= 0) { E.tip.style.display = 'none'; return; }
      const p = at(s);
      E.tip.style.display = '';
      E.tip.setAttribute('transform', `translate(${n1(p.x)} ${n1(p.y)}) rotate(${n1(Math.atan2(p.ty, p.tx) * 180 / Math.PI)})`);
    }

    function build() {
      const g = G, w = g.w, hh = g.h, r = C.rng(5);
      const L = g.leafL, sw = n1(Math.max(1, L * .03) / L * 1000) / 1000, vw = n1(Math.max(1, L * .035) / L * 1000) / 1000;
      let o = `<defs>
        <linearGradient id="grassG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--grass-1)"/><stop offset="1" style="stop-color:var(--grass-2)"/></linearGradient>
        <linearGradient id="soilG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--soil-1)"/><stop offset="1" style="stop-color:var(--soil-2)"/></linearGradient>
        <radialGradient id="glowG"><stop offset="0" style="stop-color:var(--glow)" stop-opacity=".9"/><stop offset="1" style="stop-color:var(--glow)" stop-opacity="0"/></radialGradient>
        <radialGradient id="goldG" cx="36%" cy="30%" r="78%"><stop offset="0" stop-color="#fff5c2"/><stop offset=".45" stop-color="#ffd23f"/><stop offset="1" stop-color="#d4960c"/></radialGradient>
        <radialGradient id="beanG" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#c7a4ff"/><stop offset=".5" stop-color="#8a5cf0"/><stop offset="1" stop-color="#5a33b8"/></radialGradient>
        <clipPath id="gateClip"><path d="${GATE}"/></clipPath>
      </defs>`;
      // Stars, for the dark sky.
      let st = '';
      const sr = clamp(Math.min(w, hh) * .004, .9, 2.6);
      for (let i = 0; i < 46; i++) {
        const x = r() * w, y = r() * (g.gy * .8), big = i % 7 === 0;
        st += big ? `<path class="twinkle ${i % 2 ? 'tw2' : 'tw3'}" d="${star4(x, y, sr * 2.6)}" fill="var(--star)"/>` : `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(sr * (.5 + r() * .6))}" fill="var(--star)" opacity="${(.4 + r() * .5).toFixed(2)}"/>`;
      }
      o += `<g id="stars">${st}</g>`;
      // A few small clouds where nothing else goes.
      let dc = '';
      if (g.side) {
        const rw = w - g.colW, top = g.cBox.y, s = Math.min(rw * .11, top * .32, 60);
        if (s >= 8) dc += smallCloud(g.colW + rw * .28, top * .42, s) + smallCloud(g.colW + rw * .76, top * .66, s * .78);
      } else {
        const s = Math.min(w * .09, 44), y = g.cloudBot + (g.gy - g.cloudBot) * .22;
        if (s >= 10) dc += smallCloud(w * .14, y, s) + smallCloud(w * .86, y + s * 1.6, s * .8);
      }
      o += `<g id="decor">${dc}</g>`;
      // The vine: leaves behind the stalk, flowers in front.
      let lv = '', fl = '';
      for (let i = 1; i <= S.goal; i++) {
        const p = at(nodeS(i));
        let pair = '';
        [1, -1].forEach(side => {
          const [dx, dy] = leafDir(p, side), a = n1(Math.atan2(dy, dx) * 180 / Math.PI);
          const ox = -p.ty * side * g.bw * .25, oy = p.tx * side * g.bw * .25;
          pair += `<g class="lf ${side > 0 ? 'r' : 'l'}" transform="translate(${n1(p.x + ox)} ${n1(p.y + oy)}) rotate(${a})"><g class="pop"><g transform="scale(${n1(L)})">
            <path class="bl" d="${LEAF}" stroke-width="${sw}"/><path class="sh" d="${LEAF_SH}"/><path class="vn" d="${VEIN}" stroke-width="${vw}"/></g></g></g>`;
        });
        lv += `<g class="lp" data-i="${i}">${pair}</g>`;
        if (i % 5 === 0 && i < S.goal) {
          const side = (i / 5) % 2 ? 1 : -1, R = g.flR;
          const x = p.x - p.ty * side * (g.bw * .5 + R * .55) + p.tx * R * .2, y = p.y + p.tx * side * (g.bw * .5 + R * .55) + p.ty * R * .2;
          let pet = '';
          for (let k = 0; k < 5; k++) { const an = -Math.PI / 2 + k * Math.PI * 2 / 5, px = Math.cos(an) * R * .52, py = Math.sin(an) * R * .52; pet += `<circle cx="${n1(px)}" cy="${n1(py)}" r="${n1(R * .5)}" fill="var(--flower)" stroke="var(--flower-2)" stroke-width="${n1(Math.max(.8, R * .07))}"/>`; }
          fl += `<g class="fl" data-i="${i}" transform="translate(${n1(x)} ${n1(y)})"><g class="pop">${pet}
            <circle r="${n1(R * .52)}" fill="var(--flower)"/><circle r="${n1(R * .3)}" fill="var(--flower-c)" stroke="#e0a400" stroke-width="${n1(Math.max(.6, R * .05))}"/>
            <circle cx="${n1(-R * .09)}" cy="${n1(-R * .1)}" r="${n1(R * .1)}" fill="#fff" opacity=".7"/></g></g>`;
        }
      }
      const cu = g.bw * 1.15;
      const tip = `<path class="curl" d="M0,0 C${n1(cu * 1.3)},${n1(-cu * .1)} ${n1(cu * 2.3)},${n1(-cu * .9)} ${n1(cu * 2.05)},${n1(-cu * 1.95)} C${n1(cu * 1.85)},${n1(-cu * 2.8)} ${n1(cu * .95)},${n1(-cu * 2.75)} ${n1(cu * .95)},${n1(-cu * 2.1)} C${n1(cu * .95)},${n1(-cu * 1.65)} ${n1(cu * 1.45)},${n1(-cu * 1.55)} ${n1(cu * 1.55)},${n1(-cu * 1.9)}" stroke-width="${n1(Math.max(1.2, g.bw * .32))}"/>
        <path class="twinkle" d="${star4(g.bw * 1.6, g.bw * .9, Math.max(4, g.bw * 1.05))}" fill="#fff6b0" stroke="#ffcf3a" stroke-width="${n1(Math.max(.6, g.bw * .08))}"/>`;
      let gh = '';
      const gr0 = clamp(g.bw * .38, 2, 8);
      for (let i = 1; i < S.goal; i++) { const p = at(tipAt(i)), big = i % 5 === 0; gh += `<circle class="gh" data-i="${i}" cx="${n1(p.x)}" cy="${n1(p.y)}" r="${n1(big ? gr0 * 1.7 : gr0)}"${big ? ` stroke-width="${n1(gr0 * .6)}"` : ''}/>`; }
      o += `<g id="ghosts" style="--gh-edge:${n1(Math.max(1, gr0 * .2))}px">${gh}</g>`;
      o += `<g id="vine"><g id="leaves">${lv}</g><path id="stalk" stroke-width="${n1(Math.max(.8, g.bw * .07))}"/><path id="stalkHi" fill="none" stroke-width="${n1(Math.max(1, g.bw * .16))}"/><g id="flowers">${fl}</g><g id="tip">${tip}</g></g>`;
      // The castle on its cloud, and the goose.
      const ct = `translate(${n1(g.cx)} ${n1(g.cBase)}) scale(${g.cS.toFixed(4)})`;
      o += `<ellipse id="cloudGlow" class="glowPulse" cx="${n1(g.cx)}" cy="${n1(g.cloudBot - 4 * g.cS)}" rx="${n1(g.cW * .62)}" ry="${n1(g.cW * .3)}" fill="url(#glowG)" style="display:none"/>`;
      o += `<g id="sparks" style="display:none">${[[-70, -60, 7], [66, -76, 6], [-84, -16, 5], [86, -30, 6], [-26, -104, 5], [30, -100, 4.5]].map(([x, y, rr], i) => `<path class="twinkle ${['', 'tw2', 'tw3'][i % 3]}" d="${star4(g.cx + x * g.cS, g.cBase + y * g.cS, rr * g.cS)}" fill="#ffd84a"/>`).join('')}</g>`;
      o += `<g id="castle" transform="${ct}">${castleSvg()}</g>`;
      o += `<g transform="${ct}"><g id="cloudIn">${cloudSvg()}</g></g>`;
      o += `<g transform="${ct}"><g id="goose" style="display:none">${gooseSvg()}</g></g>`;
      // The ground. Tall windows keep the count in the soil.
      let gr = '';
      if (g.side) {
        gr += `<path d="M0,${n1(g.gy + 2)} Q${n1(w * .25)},${n1(g.gy - 3)} ${n1(w * .5)},${n1(g.gy)} T${w},${n1(g.gy + 1)} V${hh} H0Z" fill="url(#grassG)"/>`;
      } else {
        const sy = g.gy + g.grassH;
        gr += `<rect x="0" y="${n1(sy)}" width="${w}" height="${n1(hh - sy)}" fill="url(#soilG)"/>`;
        for (let i = 0; i < 26; i++) gr += `<ellipse cx="${n1(r() * w)}" cy="${n1(sy + 6 + r() * (hh - sy - 10))}" rx="${n1(1.5 + r() * 3)}" ry="${n1(1 + r() * 1.8)}" fill="var(--pebble)" opacity=".7"/>`;
        let tufts = `M0,${n1(sy + 2)}`;
        for (let x = 0; x <= w; x += 9) tufts += ` L${x + 4.5},${n1(sy + 5 + (x % 27 === 0 ? 2 : 0))} L${x + 9},${n1(sy + 1.5)}`;
        gr += `<path d="M0,${n1(g.gy + 2)} Q${n1(w * .25)},${n1(g.gy - 2)} ${n1(w * .5)},${n1(g.gy)} T${w},${n1(g.gy + 1)} V${n1(sy + 2)} ${tufts.slice(tufts.indexOf('L'))} L${w},${n1(sy + 2)} L0,${n1(sy + 2)}Z" fill="url(#grassG)"/>`;
      }
      gr += `<ellipse cx="${n1(g.bx)}" cy="${n1(g.gy + g.grassH * .45)}" rx="${n1(g.bw * 2.6)}" ry="${n1(Math.max(2.5, g.bw * .8))}" fill="var(--mound)"/>`;
      o += `<g id="ground">${gr}</g>`;
      // The magic bean, before the first step.
      const bs = clamp(g.bw * 1.9, 6, 44);
      o += `<g id="bean" transform="translate(${n1(g.bx)} ${n1(g.gy + g.grassH * .1)})"><g id="beanIn">
        <circle cy="${n1(-bs * .2)}" r="${n1(bs * 2.4)}" fill="url(#glowG)" class="glowPulse"/>
        <g transform="rotate(-14)"><path d="M${n1(-bs)},${n1(-bs * .5)} C${n1(-bs)},${n1(-bs * 1.15)} ${n1(-bs * .2)},${n1(-bs * 1.2)} ${n1(bs * .05)},${n1(-bs * .9)} C${n1(bs * .3)},${n1(-bs * 1.2)} ${n1(bs)},${n1(-bs * 1.1)} ${n1(bs)},${n1(-bs * .45)} C${n1(bs)},${n1(bs * .05)} ${n1(bs * .35)},${n1(bs * .12)} 0,${n1(bs * .02)} C${n1(-bs * .35)},${n1(bs * .12)} ${n1(-bs)},${n1(bs * .05)} ${n1(-bs)},${n1(-bs * .5)}Z" fill="url(#beanG)" stroke="#3f2390" stroke-width="${n1(Math.max(.8, bs * .07))}"/>
        <ellipse cx="${n1(-bs * .4)}" cy="${n1(-bs * .72)}" rx="${n1(bs * .22)}" ry="${n1(bs * .12)}" fill="#fff" opacity=".7"/>
        <circle cx="${n1(bs * .35)}" cy="${n1(-bs * .4)}" r="${n1(bs * .09)}" fill="#ffe07a"/><circle cx="${n1(-bs * .1)}" cy="${n1(-bs * .3)}" r="${n1(bs * .07)}" fill="#ffe07a"/></g>
        <path class="twinkle" d="${star4(bs * 1.15, -bs * 1.45, bs * .55)}" fill="#fff6b0" stroke="#ffcf3a" stroke-width="${n1(Math.max(.5, bs * .05))}"/></g></g>`;
      o += `<g id="pile" style="display:none" transform="translate(${n1(g.bx + g.pw * .06)} ${n1(g.gy + g.grassH * .35)})"><g id="pileIn">${pileSvg(g.pw)}</g></g>`;
      o += `<g id="gegg" style="display:none"><g id="geggIn">${eggSvg(g.eggRx, g.eggRy)}</g></g>`;
      svg.setAttribute('viewBox', `0 0 ${w} ${hh}`);
      svg.innerHTML = o;
      E = {
        stalk: $('stalk'), stalkHi: $('stalkHi'), tip: $('tip'), vine: $('vine'), bean: $('bean'), beanIn: $('beanIn'), pile: $('pile'), pileIn: $('pileIn'),
        egg: $('gegg'), eggIn: $('geggIn'), goose: $('goose'), peek: $('peek'), door: $('door'), cloudIn: $('cloudIn'), glow: $('cloudGlow'), sparks: $('sparks'),
        pairs: [...svg.querySelectorAll('.lp')], ghosts: [...svg.querySelectorAll('.gh')], flowers: [...svg.querySelectorAll('.fl')], wins: [...svg.querySelectorAll('.cwin')], flags: [...svg.querySelectorAll('.flagT')]
      };
    }

    // ---- Drawing a count, with nothing moving ----
    const GK = 1.05, GOOSE_AT = `translate(-2 3) scale(${GK})`;
    const setPop = (el, v) => el.querySelectorAll('.pop').forEach(p => p.setAttribute('transform', `scale(${Math.max(0, v).toFixed(3)})`));
    const flowerAt = i => E.flowers.find(f => +f.dataset.i === i);
    function setCastle(st) {
      castleSt = st;
      const open = st === 'open';
      E.door.setAttribute('transform', open ? 'translate(0 -27)' : '');
      E.wins.forEach(w => w.classList.toggle('lit', st !== 'shut'));
      E.flags.forEach(f => { f.style.display = open ? '' : 'none'; f.removeAttribute('transform'); });
      E.goose.style.display = open ? '' : 'none';
      E.goose.setAttribute('transform', GOOSE_AT);
      E.peek.style.display = st === 'peek' ? '' : 'none';
      E.glow.style.display = st === 'peek' ? '' : 'none';
      E.sparks.style.display = open ? '' : 'none';
    }
    function setGold(on) {
      golden = on;
      E.pairs.forEach(p => p.classList.toggle('gold', on));
      E.vine.classList.toggle('golden', on);
    }
    function drawState(n) {
      const N = S.goal, atGoal = n >= N;
      tipS = tipAt(n);
      drawStalk(tipS);
      placeTip(n > 0 && n < N ? tipS : 0);
      E.pairs.forEach((p, idx) => { p.style.display = idx < n ? '' : 'none'; setPop(p, 1); });
      E.flowers.forEach(f => { f.style.display = +f.dataset.i <= n ? '' : 'none'; setPop(f, 1); });
      E.ghosts.forEach(c => { c.style.display = +c.dataset.i > n ? '' : 'none'; });
      E.bean.style.display = n === 0 ? '' : 'none';
      E.beanIn.removeAttribute('transform');
      setCastle(atGoal ? 'open' : n === N - 1 && n > 0 ? 'peek' : 'shut');
      setGold(atGoal);
      E.pile.style.display = atGoal ? '' : 'none';
      E.pileIn.removeAttribute('transform');
      E.egg.style.display = 'none';
      E.cloudIn.removeAttribute('transform');
    }
    function placeText(showWords, pop) {
      const g = G;
      wordsShown = showWords;
      countEl.hidden = showWords; wordsEl.hidden = !showWords;
      countEl.classList.toggle('onsoil', !g.side); wordsEl.classList.toggle('onsoil', !g.side);
      wordsEl.classList.remove('pop');
      const put = (el, b) => Object.assign(el.style, { left: n1(b.x) + 'px', top: n1(b.y) + 'px', width: n1(b.w) + 'px', height: n1(b.h) + 'px' });
      C.banner(false);
      if (!showWords) {
        put(countEl, g.cBox);
        countEl.style.lineHeight = n1(g.cBox.h) + 'px';
        countEl.textContent = t('of', { n: S.count, goal: S.goal });
        C.fit(countEl, g.cBox.max, 9);
        return;
      }
      let b;
      if (g.side) b = g.wBox;
      else { const l = g.gap + g.btn + 8, r = g.w - C.againWidth() - g.gap - 8; b = { x: l, y: g.h - g.rowH, w: Math.max(30, r - l), h: g.rowH, max: g.rowH * .6 }; }
      put(wordsEl, b);
      wordsEl.textContent = '';
      const str = C.reward();
      wordsEl.appendChild(document.createElement('span')).textContent = str;
      let f;
      if (g.side) {
        // Beside the vine, the biggest the words can be. A longer reward may take more lines. Fewer lines win a near tie.
        const maxL = clamp(Math.ceil(str.split(/\s+/).length / 2), 2, 4);
        let best = 0, bestL = 1;
        for (let L = 1; L <= maxL; L++) { const f = fitLines(wordsEl, b.max, L); if (f > best * 1.08) { best = f; bestL = L; } }
        f = fitLines(wordsEl, b.max, bestL);
      } else if ((f = fitLines(wordsEl, b.max, 1)) < Math.min(16, b.max * .5)) f = fitLines(wordsEl, b.max, 2);  // In the soil, one line, or two for long words.
      // Too long for its place: the shell's banner has the reward.
      if (f < 11) { wordsEl.hidden = true; C.banner(true); }
      if (pop && !S.rm) { void wordsEl.offsetWidth; wordsEl.classList.add('pop'); }
    }

    // Shrink the reward until it fits its box in this many lines or fewer.
    function fitLines(el, max, lines) {
      const sp = el.firstElementChild;
      const ok = fs => { el.style.fontSize = fs + 'px'; return Math.max(el.scrollWidth, sp.offsetWidth) <= el.clientWidth + 1 && sp.offsetHeight <= Math.min(el.clientHeight, fs * 1.06 * lines + 3) + 1; };
      el.style.whiteSpace = lines === 1 ? 'nowrap' : 'normal';
      if (ok(max)) return max;
      let lo = 9, hi = max;
      for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; if (ok(mid)) lo = mid; else hi = mid; }
      el.style.fontSize = lo + 'px';
      return lo;
    }

    // ---- Sparkles, puffs, and coins, drawn on the canvas ----
    let parts = [], fxRaf = 0, fxLast = 0;
    function fxClear() { parts = []; cancelAnimationFrame(fxRaf); fxRaf = 0; fxLast = 0; ctx.clearRect(0, 0, G.w || 0, G.h || 0); }
    function fxGo() { if (!fxRaf) fxRaf = requestAnimationFrame(fxTick); }
    function fxTick(now) {
      const dt = Math.min(.05, fxLast ? (now - fxLast) / 1000 : .016);
      fxLast = now;
      ctx.clearRect(0, 0, G.w, G.h);
      parts = parts.filter(p => (p.age += dt) < p.life);
      for (const p of parts) {
        p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.floor != null && p.y > p.floor) { p.y = p.floor; p.vy *= -.38; p.vx *= .6; p.spin *= .5; }
        p.rot += (p.spin || 0) * dt;
        const fade = Math.min(1, (p.life - p.age) / .35);
        ctx.save(); ctx.globalAlpha = fade * (p.a ?? 1); ctx.translate(p.x, p.y);
        if (p.kind === 'coin') {
          const rx = Math.max(.6, p.r * Math.abs(Math.cos(p.rot)));
          ctx.fillStyle = '#c98c0c'; ctx.beginPath(); ctx.ellipse(0, p.r * .12, rx, p.r, 0, 0, 7); ctx.fill();
          ctx.fillStyle = '#f6bd23'; ctx.beginPath(); ctx.ellipse(0, 0, rx, p.r, 0, 0, 7); ctx.fill();
          ctx.fillStyle = '#ffe07a'; ctx.beginPath(); ctx.ellipse(-rx * .15, -p.r * .15, rx * .55, p.r * .55, 0, 0, 7); ctx.fill();
        } else if (p.kind === 'puff') {
          const k = p.age / p.life;
          ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(0, 0, p.r * (.6 + k * .8), 0, 7); ctx.fill();
        } else {
          const r = p.r * (1 - p.age / p.life * .5);
          ctx.rotate(p.rot); ctx.fillStyle = p.c; ctx.beginPath();
          ctx.moveTo(0, -r); ctx.quadraticCurveTo(r * .2, -r * .2, r, 0); ctx.quadraticCurveTo(r * .2, r * .2, 0, r);
          ctx.quadraticCurveTo(-r * .2, r * .2, -r, 0); ctx.quadraticCurveTo(-r * .2, -r * .2, 0, -r); ctx.fill();
        }
        ctx.restore();
      }
      if (parts.length) fxRaf = requestAnimationFrame(fxTick); else { fxRaf = 0; fxLast = 0; }
    }
    function sparkle(x, y, n, size, cols = ['#fff6b0', '#ffd23f', '#ffffff']) {
      if (S.rm) return;
      const r = C.rng((x * 7 + y * 13 + n) | 0);
      for (let i = 0; i < n; i++) {
        const a = r() * Math.PI * 2, v = size * (3 + r() * 5);
        parts.push({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - size * 2, g: size * 6, r: size * (.5 + r() * .6), rot: r() * 3, spin: (r() - .5) * 8, age: 0, life: .5 + r() * .35, c: cols[i % cols.length] });
      }
      fxGo();
    }
    function puff(x, y, s) {
      if (S.rm) return;
      const r = C.rng(31), c = getComputedStyle(document.documentElement).getPropertyValue('--cloud').trim() || '#fff';
      for (let i = 0; i < 12; i++) {
        const a = Math.PI * (.05 + r() * .9), v = s * (1.2 + r() * 1.6);
        parts.push({ kind: 'puff', x: x + (r() - .5) * s * .8, y, vx: Math.cos(a) * v * (r() < .5 ? -1 : 1), vy: Math.sin(a) * v * .5, r: s * (.14 + r() * .12), rot: 0, age: 0, life: .55 + r() * .3, c, a: .95 });
      }
      fxGo();
    }
    function coins(x, y) {
      if (S.rm) return;
      const r = C.rng(77), sp = clamp(Math.min(G.w, G.h) * 1.5, 260, 1150), cr = clamp(G.leafL * .14, 3, 12);
      for (let i = 0; i < 36; i++) {
        const a = -Math.PI / 2 + (r() - .5) * 1.7, v = sp * (.45 + r() * .6);
        parts.push({ kind: 'coin', x, y: y - cr, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: sp * 2.4, r: cr * (.8 + r() * .4), rot: r() * 3, spin: 8 + r() * 10, age: 0, life: 1.5 + r() * .5, floor: G.gy + G.grassH * .3 + r() * G.grassH * .4 });
      }
      sparkle(x, y - cr * 2, 14, cr * 1.3);
    }

    // ---- Sounds: soft pops, bells, and one goose ----
    const snd = C.snd;
    function growSnd(n) { const f = 330 * Math.pow(2, n / Math.max(1, S.goal) * 1.25); snd.tone({ f, f2: f * 1.5, dur: .16, vol: .08 }); snd.noise({ freq: 3000, q: 1.5, dur: .05, vol: .025 }); }
    function bloomSnd() { [784, 988, 1175].forEach((f, i) => snd.bell(f, { at: i * .06, vol: .05, dur: 1 })); }
    function backSnd() { snd.tone({ f: 440, f2: 300, dur: .14, vol: .06 }); }
    function honkSnd() { [0, .21].forEach(at => { snd.tone({ f: 370, f2: 330, type: 'sawtooth', dur: .17, vol: .07, lp: 1500, at }); snd.tone({ f: 555, f2: 500, type: 'square', dur: .15, vol: .022, lp: 1200, at }); }); }
    function whooshSnd() { snd.noise({ type: 'bandpass', freq: 500, freq2: 2400, q: .8, dur: .5, vol: .05 }); }
    function doorSnd() { snd.tone({ f: 140, f2: 220, type: 'triangle', dur: .35, vol: .06 }); snd.bell(1568, { at: .3, vol: .045 }); }
    const PLINK = [2093, 1760, 1568, 1319, 1175, 1047, 880, 784];
    function plink(i) { snd.bell(PLINK[Math.min(i, PLINK.length - 1)], { vol: .06, dur: .8 }); }
    function landSnd() {
      snd.noise({ freq: 800, q: .7, dur: .18, vol: .06 });
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => snd.bell(f, { at: .05 + i * .1, vol: .06, dur: 1.8 }));
      for (let i = 0; i < 10; i++) snd.bell(2400 + ((i * 397) % 1600), { at: .15 + i * .07, vol: .02, dur: .4 });
    }
    function chime() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => snd.bell(f, { at: i * .12, vol: .055, dur: 1.6 })); }

    // ---- One step up, one step back ----
    async function grow(from, to) {
      drawState(from);
      if (S.rm) { drawState(to); growSnd(to); if (to % 5 === 0) bloomSnd(); return; }
      C.busy(680);
      growSnd(to);
      const s0 = tipAt(from), s1 = tipAt(to), pair = E.pairs[to - 1], fl = flowerAt(to);
      if (from === 0) { E.bean.style.display = 'none'; const b = at(0); puff(b.x, b.y, G.bw * 6); }
      setCastle(to === S.goal - 1 ? 'peek' : 'shut');
      pair.style.display = ''; setPop(pair, 0);
      if (fl) { fl.style.display = ''; setPop(fl, 0); }
      later(() => { const c = E.ghosts[to - 1]; if (c) c.style.display = 'none'; }, 330);
      anim(460, k => setPop(pair, k), C.ease.back, 150);
      if (fl) { anim(520, k => setPop(fl, k), C.ease.back, 300); later(bloomSnd, 300); later(() => { const m = fl.transform.baseVal.consolidate().matrix; sparkle(m.e, m.f, 10, G.flR * .5, ['#ffd84a', '#ff8a80', '#fff']); }, 420); }
      later(() => { const p = at(s1); sparkle(p.x, p.y, 7, Math.max(3, G.bw * .55)); }, 330);
      await anim(430, k => { tipS = s0 + (s1 - s0) * k; drawStalk(tipS); placeTip(tipS); }, C.ease.out);
    }
    async function shrink(from, to) {
      drawState(from);
      if (from === S.goal) { setCastle('shut'); setGold(false); E.pile.style.display = 'none'; }
      if (S.rm) { drawState(to); backSnd(); return; }
      C.busy(420);
      backSnd();
      const s0 = from === S.goal ? G.Lfull : tipAt(from), s1 = tipAt(to), pair = E.pairs[from - 1], fl = flowerAt(from);
      setCastle(to === S.goal - 1 && to > 0 ? 'peek' : 'shut');
      anim(220, k => { setPop(pair, 1 - k); if (fl) setPop(fl, 1 - k); }, C.ease.inOut);
      const ok = await anim(330, k => { tipS = s0 + (s1 - s0) * k; drawStalk(tipS); placeTip(to > 0 ? tipS : 0); }, C.ease.inOut, 60);
      if (ok) drawState(to);
    }

    // ---- The goal: into the cloud, the goose, the golden egg, and the coins ----
    function gooseHead() {
      const g = G;
      return [g.cx + (-2 - 8 * GK) * g.cS, g.cBase + (3 - 33 * GK) * g.cS];
    }
    function showHonk(pop) {
      const g = G, [hx, hy] = gooseHead();
      honkEl.textContent = t('magicBeanstalk.honk');
      honkEl.style.fontSize = n1(clamp(g.cW * .2, 11, 72)) + 'px';
      honkEl.hidden = false; honkEl.classList.remove('pop');
      const bw = honkEl.offsetWidth, bh = honkEl.offsetHeight;
      honkEl.style.left = n1(clamp(hx - bw - 3 * g.cS, 3, g.w - bw - 3)) + 'px';
      honkEl.style.top = n1(clamp(hy - bh - 5 * g.cS, 3, g.h - bh - 3)) + 'px';
      if (pop && !S.rm) { void honkEl.offsetWidth; honkEl.classList.add('pop'); }
    }
    // Each honk keeps its bubble up for its own full time, even when the class taps again and again.
    let honkT = 0;
    function hideHonk() { clearTimeout(honkT); honkEl.hidden = true; honkEl.classList.remove('pop'); }
    const hideHonkIn = ms => { clearTimeout(honkT); honkT = setTimeout(hideHonk, ms); };
    function honk() {
      honkSnd();
      showHonk(true);
      if (!S.rm) anim(420, k => E.goose.setAttribute('transform', `translate(-2 ${n1(3 - Math.sin(Math.PI * k) * 8)}) scale(${GK})`), C.ease.lin);
      hideHonkIn(1100);
    }
    const eggAt = (x, y, rot = 0, sx = 1, sy = 1) => E.egg.setAttribute('transform', `translate(${n1(x)} ${n1(y)}) rotate(${n1(rot)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`);

    async function finale() {
      const g = G, N = S.goal;
      mode = 'finale';
      if (S.rm) { drawState(N); chime(); placeText(true); C.busy(100); C.showAgain(0); mode = 'idle'; return; }
      C.busy(6200);
      drawState(N - 1);
      E.tip.style.display = 'none';
      E.glow.style.display = 'none';
      // 1. The vine pushes into the cloud.
      growSnd(N);
      const s0 = tipAt(N - 1), last = E.pairs[N - 1];
      last.style.display = ''; setPop(last, 0);
      anim(460, k => setPop(last, k), C.ease.back, 160);
      if (!await anim(560, k => { tipS = s0 + (g.Lfull - s0) * k; drawStalk(tipS); }, C.ease.inOut)) return;
      // 2. The cloud puffs.
      whooshSnd();
      puff(g.cx, g.cloudBot, g.cW * .8);
      anim(520, k => { const s = 1 + Math.sin(Math.PI * k) * .07; E.cloudIn.setAttribute('transform', `translate(0 14) scale(${s.toFixed(3)} ${(2 - s).toFixed(3)}) translate(0 -14)`); }, C.ease.lin);
      if (!await anim(1, () => {}, C.ease.lin, 260)) return;
      // 3. The gate opens, the windows light, the flags go up.
      doorSnd();
      E.wins.forEach(w => w.classList.add('lit'));
      E.sparks.style.display = '';
      E.flags.forEach(f => { f.style.display = ''; });
      anim(520, k => E.flags.forEach(f => f.setAttribute('transform', `translate(0 ${n1((1 - k) * 12)})`)), C.ease.back);
      if (!await anim(380, k => E.door.setAttribute('transform', `translate(0 ${n1(-27 * k)})`), C.ease.inOut)) return;
      castleSt = 'open';
      E.peek.style.display = 'none';
      // 4. Out comes the goose.
      E.goose.style.display = '';
      if (!await anim(720, (k, raw) => {
        const y = -1 + 4 * k, s = .6 + (GK - .6) * k, rot = Math.sin(raw * Math.PI * 4) * 7 * (1 - raw * .6);
        E.goose.setAttribute('transform', `translate(${n1(-2 * k)} ${n1(y)}) rotate(${n1(rot)}) scale(${s.toFixed(3)})`);
      }, C.ease.out)) return;
      E.goose.setAttribute('transform', GOOSE_AT);
      // 5. Honk.
      honkSnd();
      showHonk(true);
      hideHonkIn(1000);
      if (!await anim(1, () => {}, C.ease.lin, 560)) return;
      // 6. A golden egg.
      const gx = g.cx + 13 * g.cS, gy0 = g.cBase + 3 * g.cS - g.eggRy * .9;
      E.egg.style.display = '';
      snd.tone({ f: 600, f2: 1200, dur: .12, vol: .07 });
      anim(260, k => E.goose.setAttribute('transform', `translate(-2 3) scale(${(GK * (1 + Math.sin(Math.PI * k) * .07)).toFixed(3)} ${(GK * (1 - Math.sin(Math.PI * k) * .13)).toFixed(3)})`), C.ease.lin);
      if (!await anim(300, k => eggAt(gx, gy0, 0, k, k), C.ease.back)) return;
      // 7. It bounces down the vine, and every leaf it passes turns gold.
      C.busy(3600);
      const B = clamp(Math.round(N * .5), 2, 6), pts = [];
      for (let j = 0; j < B; j++) {
        const i = Math.round(N - 1 - j * (N - 2) / Math.max(1, B - 1)), side = j % 2 ? -1 : 1, p = at(nodeS(i)), [dx, dy] = leafDir(p, side);
        pts.push([p.x + dx * g.leafL * .55, p.y + dy * g.leafL * .55 - g.eggRy * .85]);
      }
      const land = [g.bx + g.pw * .06, g.gy + g.grassH * .35 - g.eggRy * .9];
      pts.push(land);
      const goldUpTo = y => E.pairs.forEach(pr => {
        if (pr.classList.contains('gold')) return;
        const p = at(nodeS(+pr.dataset.i));
        if (p.y < y) { pr.classList.add('gold'); sparkle(p.x, p.y, 3, Math.max(2.5, g.leafL * .09)); }
      });
      let from = [gx, gy0], rot = 0;
      for (let j = 0; j < pts.length; j++) {
        const to = pts[j], dist = Math.hypot(to[0] - from[0], to[1] - from[1]);
        const dur = clamp(150 + dist * .55, 200, j === pts.length - 1 ? 480 : 380), hArc = clamp(Math.abs(to[0] - from[0]) * .35 + g.eggRy, g.eggRy, g.h * .12);
        const r0 = rot, r1 = rot + (to[0] > from[0] ? 1 : -1) * (120 + dist * .4), f0 = from;
        if (!await anim(dur, (k, raw) => {
          const x = f0[0] + (to[0] - f0[0]) * raw, y = f0[1] + (to[1] - f0[1]) * raw - hArc * 4 * raw * (1 - raw);
          rot = r0 + (r1 - r0) * raw;
          eggAt(x, y, rot);
          goldUpTo(y + g.eggRy);
        }, C.ease.lin)) return;
        from = to;
        if (j < pts.length - 1) {
          plink(j);
          const pr = E.pairs[Math.round(N - 1 - j * (N - 2) / Math.max(1, B - 1)) - 1];
          if (pr) anim(260, k => setPop(pr, 1 + Math.sin(Math.PI * k) * .14), C.ease.lin);
        }
      }
      // 8. It lands and bursts into coins.
      setGold(true);
      C.busy(1500);
      landSnd();
      if (!await anim(130, k => eggAt(land[0], land[1] + g.eggRy * .2 * k, rot, 1 + .25 * k, 1 - .3 * k), C.ease.out)) return;
      E.egg.style.display = 'none';
      coins(land[0], land[1] + g.eggRy * .6);
      E.pile.style.display = '';
      anim(520, k => E.pileIn.setAttribute('transform', `scale(${Math.max(0, k).toFixed(3)})`), C.ease.back, 120);
      if (!await anim(1, () => {}, C.ease.lin, 650)) return;
      // 9. The reward.
      placeText(true, true);
      C.showAgain(350);
      mode = 'idle';
    }

    // ---- New bean: the vine sinks back into the ground and a new bean drops in ----
    async function replant(from) {
      if (S.rm) { drawState(0); placeText(false); return; }
      C.busy(1500);
      drawState(from);
      placeText(false);
      hideHonk();
      const s0 = tipAt(from);
      E.goose.style.display = 'none';
      E.sparks.style.display = 'none';
      E.wins.forEach(w => w.classList.remove('lit'));
      anim(380, k => { E.door.setAttribute('transform', `translate(0 ${n1(-27 * (1 - k))})`); E.pileIn.setAttribute('transform', `scale(${(1 - k).toFixed(3)})`); }, C.ease.inOut);
      snd.noise({ freq: 300, freq2: 120, q: .8, dur: .7, vol: .05 });
      E.flags.forEach(f => { f.style.display = 'none'; });
      if (!await anim(760, k => {
        tipS = s0 * (1 - k);
        drawStalk(tipS); placeTip(0);
        E.pairs.forEach(pr => { const v = clamp((tipS - nodeS(+pr.dataset.i)) / (G.sp * .9 + 1), 0, 1); setPop(pr, v); });
        E.flowers.forEach(f => { const v = clamp((tipS - nodeS(+f.dataset.i)) / (G.sp * .9 + 1), 0, 1); setPop(f, v); });
      }, C.ease.inOut)) return;
      drawState(0);
      C.busy(700);
      const hgt = Math.min(G.h * .35, G.gy - G.cloudBot);
      snd.tone({ f: 900, f2: 300, dur: .3, vol: .05 });
      if (!await anim(520, k => {
        const y = k < .7 ? -hgt * (1 - (k / .7) ** 2) : -hgt * .12 * Math.sin(Math.PI * (k - .7) / .3);
        E.beanIn.setAttribute('transform', `translate(0 ${n1(y)})`);
      }, C.ease.lin)) return;
      E.beanIn.removeAttribute('transform');
      snd.tone({ f: 520, f2: 780, dur: .14, vol: .06 });
    }

    return {
      layout,
      render(o) {
        stopAll();
        mode = 'idle';
        if (o.reason === 'again') { replant(o.from); return; }
        if (o.instant || o.dir === 0) { drawState(S.count); placeText(S.count === S.goal); settle(); return; }
        if (o.dir > 0 && o.to === S.goal) { placeText(false); finale(); return; }
        placeText(false);
        if (o.dir > 0) grow(o.from, o.to); else shrink(o.from, o.to);
      },
      bump(dir) { if (dir > 0 && S.count === S.goal && mode === 'idle') honk(); },
      motion() { stopAll(); drawState(S.count); placeText(S.count === S.goal); settle(); },
      state() {
        const vis = E.pairs ? E.pairs.filter(p => p.style.display !== 'none').length : 0;
        const fls = E.flowers ? E.flowers.filter(f => f.style.display !== 'none').length : 0;
        const gold = E.pairs ? E.pairs.filter(p => p.style.display !== 'none' && p.classList.contains('gold')).length : 0;
        return {
          leaves: vis, flowers: fls, gold, golden, castle: castleSt, mode, side: G.side,
          tipS: n1(tipS), tipWant: n1(tipAt(S.count)), Lv: n1(G.Lv), Lfull: n1(G.Lfull), sp: n1(G.sp), leafL: n1(G.leafL), bw: n1(G.bw),
          goose: E.goose ? E.goose.style.display !== 'none' : false, peek: E.peek ? E.peek.style.display !== 'none' : false,
          pile: E.pile ? E.pile.style.display !== 'none' : false, bean: E.bean ? E.bean.style.display !== 'none' : false,
          egg: E.egg ? E.egg.style.display !== 'none' : false, honk: !honkEl.hidden,
          wordsShown, countText: countEl.hidden ? '' : countEl.textContent, wordsText: wordsEl.hidden ? '' : wordsEl.textContent
        };
      }
    };
  }
});
