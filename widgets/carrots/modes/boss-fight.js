/*
 * Boss fight.
 * The class takes on a big, grumpy jelly king named for whatever they are beating: Monday, or the spelling test.
 * Its name sits over a big health bar, like a video game. Each tap, the class throws a star with a face. Bonk!
 * A comic word pops, the bar drops a chunk, and the boss gets a little smaller and a lot more worried.
 * At the start it says "Grr!". One hit left, it trembles and says "Uh-oh!".
 * The last hit: a gold super star, a flash, a big shake. The crown flies off, and the boss zooms around the window
 * like a balloon letting out its air. It lands tiny, the crown drops over one eye, confetti flies, and it asks
 * "Friends?". Nobody gets hurt. A tap at the goal makes it hop with a heart. Again puffs it back up for a rematch.
 * Back one step heals it a little, with green pluses.
 * Two looks. Silly is the default: a soft pink jelly with rosy cheeks, gentle enough for kindergarten.
 * Fierce is for big kids: a purple boss with horns, fangs, angry brows, slit eyes, and a bigger shake.
 */
Carrots.mode({
  key: 'boss-fight',
  css: `
    /* ---- Boss fight ---- */
    :root {
      --sky-1: #8fd0ff; --sky-2: #e6f5ff; --cloud: #ffffff; --hill-1: #b4e3a8; --hill-2: #8ed18a; --castle: #bcd9d6; --castle-2: #93b9b6; --flag: #ff6fa3;
      --ground-1: #9fdc7c; --ground-2: #79c25a; --stage: #f3e8d2; --stage-2: #dfcda9; --stage-edge: #b99f74;
      --ink: #2b2140; --count: #213b19; --halo: rgba(255, 255, 255, .85);
      --slime-1: #ffd9ea; --slime-2: #ff86ba; --slime-3: #e2528f; --slime-line: #9b2a5d; --cheek: #ff3d7f;
      --star: #ffffff; --moon: #fff3c4; --track: #3a2c48; --hp-edge: #2b2140;
    }
    :root[data-dark="1"] {
      --sky-1: #0e1634; --sky-2: #33295e; --cloud: #b9b2ff; --hill-1: #283a5c; --hill-2: #1e2c47; --castle: #34466b; --castle-2: #ffd36b; --flag: #ff7aa8;
      --ground-1: #2a4a3b; --ground-2: #1b3227; --stage: #4b4766; --stage-2: #645f86; --stage-edge: #2c2843;
      --ink: #ffffff; --count: #e6f7dc; --halo: rgba(0, 0, 0, .65);
      --slime-1: #ffc7df; --slime-2: #f9709f; --slime-3: #cf3f7c; --slime-line: #6e1840; --cheek: #ff2f72;
      --star: #ffffff; --moon: #fff1b8; --track: #120d1c; --hp-edge: #07050c;
    }
    :root[data-look="fierce"] {
      --sky-1: #ffad86; --sky-2: #ffe2c6; --cloud: #ffd6df; --hill-1: #cf93a8; --hill-2: #ab6d88; --castle: #a77890; --castle-2: #ffde6b; --flag: #ff4d5e;
      --ground-1: #c9a08f; --ground-2: #a77c6c; --stage: #ecd6c8; --stage-2: #d1b09e; --stage-edge: #8e695a;
      --ink: #2b1030; --count: #3b1717; --halo: rgba(255, 255, 255, .85);
      --slime-1: #dfc2ff; --slime-2: #a167f3; --slime-3: #6c31c6; --slime-line: #34106e; --cheek: #ff5c9a;
      --star: #ffffff; --moon: #ffd0d0; --track: #3a1730; --hp-edge: #2b1030;
    }
    :root[data-look="fierce"][data-dark="1"] {
      --sky-1: #14040f; --sky-2: #4a1030; --cloud: #7a3050; --hill-1: #3c1732; --hill-2: #2a0f23; --castle: #4f1f40; --castle-2: #ff6a3d; --flag: #ff3b4e;
      --ground-1: #3b1e2b; --ground-2: #23101a; --stage: #503445; --stage-2: #6c475b; --stage-edge: #2a1520;
      --ink: #ffffff; --count: #ffe3e8; --halo: rgba(0, 0, 0, .65);
      --slime-1: #d7b4ff; --slime-2: #904fe9; --slime-3: #5c24b0; --slime-line: #22074d; --cheek: #ff5c9a;
      --star: #ffb6c4; --moon: #ff8f8f; --track: #10040c; --hp-edge: #050104;
    }
    #win { background: var(--sky-2); --o: #2b2140; }
    #art { position: absolute; inset: 0; width: 100%; height: 100%; display: block; overflow: hidden; }
    #hud { position: absolute; z-index: 5; display: flex; flex-direction: column; align-items: center; pointer-events: none; }
    #bname {
      box-sizing: border-box; display: flex; align-items: center; justify-content: center; white-space: nowrap; overflow: hidden;
      font-weight: 900; text-transform: uppercase; letter-spacing: .05em; color: var(--ink); line-height: 1.05;
      text-shadow: 0 0 .14em var(--halo), 0 0 .3em var(--halo);
    }
    #bname.plain { text-transform: none; letter-spacing: 0; }
    #bname.two { white-space: normal; text-align: center; line-height: 1; overflow-wrap: anywhere; }
    #hp { position: relative; box-sizing: border-box; flex: none; border-radius: 999px; background: var(--track); border: 3px solid var(--hp-edge); overflow: hidden; box-shadow: 0 .15em .4em rgba(0, 0, 0, .25); }
    #hpGhost, #hpFill { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 999px; }
    #hpGhost { background: #fff3b8; transition: width .5s ease-in .35s; }
    #hpFill { background: linear-gradient(#8dffad, #34d662 55%, #1ea648); transition: width .22s ease-out; }
    #hp.slow #hpFill { transition-duration: .75s; }
    #hp.mid #hpFill { background: linear-gradient(#ffeb94, #ffc531 55%, #e49a00); }
    #hp.low #hpFill { background: linear-gradient(#ffa294, #ff4f4f 55%, #d12a2a); animation: hpBlink .9s steps(2) infinite; }
    @keyframes hpBlink { 50% { filter: brightness(1.45); } }
    #hpTicks, #hpShine { position: absolute; inset: 0; }
    #hpShine { left: 2.5%; right: 2.5%; top: 14%; bottom: auto; height: 24%; border-radius: 999px; background: rgba(255, 255, 255, .38); }
    #hp.snap #hpFill, #hp.snap #hpGhost, #hp.snapG #hpGhost, body.rm #hpFill, body.rm #hpGhost { transition: none; }
    body.rm #hp.low #hpFill, #hp.empty #hpFill { animation: none; }
  
    #row { position: absolute; z-index: 6; left: 0; right: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
    #count {
      box-sizing: border-box; height: 100%; display: flex; align-items: center; justify-content: center; white-space: nowrap; overflow: hidden;
      font-weight: 850; color: var(--count); font-variant-numeric: tabular-nums; text-shadow: 0 0 .15em var(--halo), 0 0 .35em var(--halo);
    }
    #count[hidden] { display: none; }
  
    .outline { text-shadow: .05em .05em 0 var(--o), -.05em .05em 0 var(--o), .05em -.05em 0 var(--o), -.05em -.05em 0 var(--o), 0 .07em 0 var(--o), 0 -.07em 0 var(--o), .07em 0 0 var(--o), -.07em 0 0 var(--o), 0 .14em 0 rgba(0, 0, 0, .28); }
    /* The speech bubble. Its tail sits inside the box, below the rounded body, so nothing spills out. */
    #say {
      position: absolute; z-index: 8; box-sizing: border-box; padding: .2em .6em calc(.26em + .5em); color: #2b2140;
      font-weight: 900; line-height: 1.12; white-space: nowrap; pointer-events: none;
    }
    #say[hidden] { display: none; }
    #say::before {
      content: ""; position: absolute; z-index: -1; left: 0; right: 0; top: 0; bottom: .5em; border-radius: .9em; background: #fff;
      border: .1em solid #2b2140; box-shadow: 0 .12em 0 rgba(0, 0, 0, .2);
    }
    #say::after {
      content: ""; position: absolute; width: .6em; height: .6em; bottom: .1em; background: #fff; transform: rotate(45deg);
      border-right: .1em solid #2b2140; border-bottom: .1em solid #2b2140; box-sizing: border-box;
    }
    #say.tl::after { left: .8em; } #say.tr::after { right: .8em; } #say.tc::after { left: 50%; margin-left: -.3em; }
    #say.tl { transform-origin: 1.1em 100%; } #say.tr { transform-origin: calc(100% - 1.1em) 100%; } #say.tc { transform-origin: 50% 100%; }
    #say.pop { animation: sayIn .45s cubic-bezier(.2, .9, .3, 1.35) both; }
    @keyframes sayIn { from { opacity: 0; transform: scale(.4); } to { opacity: 1; transform: none; } }
  
    #pow { position: absolute; z-index: 9; pointer-events: none; display: grid; place-items: center; transform: translate(-50%, -50%); }
    #pow[hidden] { display: none; }
    #pow svg { position: absolute; left: -32%; top: -48%; width: 164%; height: 196%; overflow: visible; }
    #powBurst { fill: #fff3a0; stroke: #ff8a1f; stroke-width: 4; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
    #powTxt { position: relative; font-weight: 900; white-space: nowrap; color: #ff3d6e; line-height: 1; }
  
    #youWin {
      position: absolute; z-index: 7; display: flex; align-items: center; justify-content: center; text-align: center; text-wrap: balance; overflow: hidden;
      font-weight: 900; color: #ffd23f; line-height: 1.1; pointer-events: none;
    }
    #youWin[hidden] { display: none; }
    #youWin.pop { animation: winIn .7s cubic-bezier(.2, .9, .3, 1.4) both; }
    @keyframes winIn { 0% { opacity: 0; transform: scale(.3) rotate(-6deg); } 100% { opacity: 1; transform: none; } }
    #flash { position: absolute; inset: 0; z-index: 25; background: #fff; opacity: 0; pointer-events: none; }
  
    #monSq { transform-box: fill-box; transform-origin: 50% 100%; }
    #monBr { transform-box: fill-box; transform-origin: 50% 100%; animation: breathe 2.6s ease-in-out infinite alternate; }
    @keyframes breathe { from { transform: none; } to { transform: scale(1.025, .972); } }
    #monTr.trem { animation: trem .18s linear infinite; }
    @keyframes trem { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-2px); } 75% { transform: translateX(2px); } }
    .eye { transform-box: fill-box; transform-origin: center; animation: blink 4.6s infinite; }
    @keyframes blink { 0%, 93%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.1); } }
    body.rm #monBr, body.rm #monTr.trem, body.rm .eye, body.rm #say.pop, body.rm #youWin.pop { animation: none; }
  `,
  html: `
    <svg id="art" aria-hidden="true">
      <defs>
        <linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--sky-1)"/><stop offset="1" style="stop-color:var(--sky-2)"/></linearGradient>
        <linearGradient id="groundG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--ground-1)"/><stop offset="1" style="stop-color:var(--ground-2)"/></linearGradient>
        <radialGradient id="slimeG" cx="36%" cy="26%" r="82%"><stop offset="0" style="stop-color:var(--slime-1)"/><stop offset=".5" style="stop-color:var(--slime-2)"/><stop offset="1" style="stop-color:var(--slime-3)"/></radialGradient>
        <linearGradient id="goldG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a8"/><stop offset=".5" stop-color="#ffd23f"/><stop offset="1" stop-color="#eba300"/></linearGradient>
      </defs>
      <g id="world">
        <g id="bg"></g>
        <g id="confetti"></g>
        <g id="mon"><g id="monK"><g id="monSq"><g id="monTr"><g id="monBr"></g></g></g></g></g>
        <g id="crownFly" style="display:none"></g>
        <g id="fx"></g>
      </g>
    </svg>
    <div id="hud"><div id="bname"></div><div id="hp"><div id="hpGhost"></div><div id="hpFill"></div><div id="hpTicks"></div><div id="hpShine"></div></div></div>
    <div id="say" hidden></div>
    <div id="pow" hidden><svg viewBox="-100 -60 200 120" preserveAspectRatio="none" aria-hidden="true"><polygon id="powBurst"/></svg><span id="powTxt" class="outline"></span></div>
    <div id="youWin" class="outline" hidden></div>
    <div id="row"><div id="count"></div></div>
    <div id="flash"></div>
  `,
  start(C) {
    'use strict';
    const { S, t, h, s: el, clamp, sleep } = C;
    const HITS = ['bonk', 'boing', 'splat', 'pow'];
    const $ = id => document.getElementById(id);
    const root = document.documentElement, win = $('win'), art = $('art'), world = $('world'), bgG = $('bg'), confG = $('confetti'), fx = $('fx');
    const mon = $('mon'), monK = $('monK'), monSq = $('monSq'), monTr = $('monTr'), monBr = $('monBr'), crownFly = $('crownFly');
    const hud = $('hud'), bname = $('bname'), hp = $('hp'), hpFill = $('hpFill'), hpGhost = $('hpGhost'), hpTicks = $('hpTicks');
    const row = $('row'), countEl = $('count'), say = $('say'), pow = $('pow'), powTxt = $('powTxt'), youWin = $('youWin'), flash = $('flash');
    const n1 = v => Math.round(v * 10) / 10;
    const cssNum = (name, d) => parseFloat(getComputedStyle(win).getPropertyValue(name)) || d;
    const look = C.opt('look'), rnd = C.rng(7);
    let G = {}, curK = 1, expr = '', friend = false, kTw = null;
    // naming: You win! comes first, and then the reward. now() changes with each step and each redraw, so an ending knows to stop.
    let naming = false, turn = 0;
    const now = () => C.gen() + '.' + turn;
    const live = new Set(), timers = new Set();

    // ---- Drawing helpers ----
    const mirror = svg => svg + `<g transform="scale(-1 1)">${svg}</g>`;
    const LINE = 'var(--slime-line)';
    function starPath(r, ri = .46, pts = 5) {
      let d = '';
      for (let i = 0; i < pts * 2; i++) {
        const a = -Math.PI / 2 + i * Math.PI / pts, rr = i % 2 ? r * ri : r;
        d += (i ? 'L' : 'M') + n1(Math.cos(a) * rr) + ',' + n1(Math.sin(a) * rr);
      }
      return d + 'Z';
    }
    function spiral(cx, cy, r, dir) {
      let d = '';
      for (let i = 0; i <= 40; i++) {
        const a = i / 40 * Math.PI * 4.2 * dir, rr = r * i / 40;
        d += (i ? 'L' : 'M') + n1(cx + Math.cos(a) * rr) + ',' + n1(cy + Math.sin(a) * rr);
      }
      return d;
    }

    // ---- The boss. Drawn around its feet at (0, 0): the body's top is y = -190, the crown's tip about -240. ----
    const BODY = 'M-118,0 C-122,-28 -112,-56 -104,-84 C-90,-132 -58,-188 0,-190 C58,-188 90,-132 104,-84 C112,-56 122,-28 118,0 C98,7 80,-1 60,5 C40,10 20,1 0,6 C-20,11 -40,1 -60,5 C-80,9 -98,7 -118,0 Z';
    const CROWN = '<path d="M-36,0 L-41,-36 L-20,-18 L0,-44 L20,-18 L41,-36 L36,0 Z" fill="url(#goldG)" stroke="#9a6400" stroke-width="5" stroke-linejoin="round"/>' +
      '<circle cx="-41" cy="-38" r="5.5" fill="#ffe27a" stroke="#9a6400" stroke-width="3"/><circle cx="0" cy="-47" r="6" fill="#ffe27a" stroke="#9a6400" stroke-width="3"/><circle cx="41" cy="-38" r="5.5" fill="#ffe27a" stroke="#9a6400" stroke-width="3"/>' +
      '<rect x="-39" y="-11" width="78" height="13" rx="4" fill="#ffcf33" stroke="#9a6400" stroke-width="4"/>' +
      '<circle cx="0" cy="-4.5" r="5" fill="#ff4f7b"/><circle cx="-23" cy="-4.5" r="4" fill="#3fbfff"/><circle cx="23" cy="-4.5" r="4" fill="#3fbfff"/>';
    const HORN = `<path d="M-66,-158 C-96,-166 -116,-194 -108,-232 C-96,-210 -74,-198 -38,-184 Z" fill="#f1e2c2" stroke="${LINE}" stroke-width="5" stroke-linejoin="round"/><path d="M-80,-170 C-86,-180 -86,-186 -84,-192 M-96,-186 C-100,-196 -101,-202 -100,-208" fill="none" stroke="#c6ad80" stroke-width="3.5" stroke-linecap="round"/>`;
    // The crown slips as the boss gets worried. At the goal it is far too big and drops over one eye.
    const CROWN_AT = { smug: { x: 4, y: -186, r: 8 }, worried: { x: 10, y: -184, r: 16 }, scared: { x: 16, y: -181, r: 24 }, uhoh: { x: 21, y: -177, r: 31 }, friend: { x: 18, y: -126, r: 26, s: 1.55 } };

    function eyePair(F, ex) {
      const wide = ex === 'scared' || ex === 'uhoh', fr = ex === 'friend';
      const rx = wide ? 27 : 25, ry = wide ? 32 : 28;
      const white = F && !fr ? '#ffe45c' : '#fff';
      const pr = { smug: 12, worried: 11, scared: 8, uhoh: 6.5, friend: 15 }[ex] || 11;
      const py = { smug: 5, worried: -3, scared: 0, uhoh: 1, friend: 3 }[ex] || 0;
      let o = '';
      for (const side of [-1, 1]) {
        const cx = 40 * side, cy = -112;
        if (ex === 'dizzy') {
          o += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" stroke="${LINE}" stroke-width="4"/><path d="${spiral(cx, cy, 17, side)}" fill="none" stroke="#2b2140" stroke-width="3.6" stroke-linecap="round"/>`;
          continue;
        }
        o += `<g class="eye"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${white}" stroke="${LINE}" stroke-width="4"/>`;
        const px = cx - (ex === 'worried' ? side * 3 : 0), y = cy + py;
        if (F && !fr) o += `<ellipse cx="${px}" cy="${y}" rx="${n1(pr * .45)}" ry="${n1(pr * 1.35)}" fill="#2b1030"/>`;
        else o += `<circle cx="${px}" cy="${y}" r="${pr}" fill="#1d1830"/>`;
        o += `<circle cx="${n1(px + pr * .4)}" cy="${n1(y - pr * .45)}" r="${n1(Math.max(2.6, pr * .36))}" fill="#fff"/>`;
        if (fr) o += `<circle cx="${n1(px - pr * .42)}" cy="${n1(y + pr * .45)}" r="${n1(pr * .18)}" fill="#fff"/>`;
        if (ex === 'smug') { const k = .18, yy = cy - ry * k, hw = rx * Math.sqrt(1 - k * k); o += `<path d="M${n1(cx - hw)},${n1(yy)} A${rx},${ry} 0 0 1 ${n1(cx + hw)},${n1(yy)} Z" fill="var(--slime-2)" stroke="${LINE}" stroke-width="4" stroke-linejoin="round"/>`; }
        o += '</g>';
      }
      return o;
    }
    function brows(F, ex) {
      const B = { smug: F ? [-160, -134] : [-154, -144], worried: [-148, -162], scared: [-154, -170], uhoh: [-158, -174], friend: [-154, -158] }[ex];
      if (!B) return '';
      let o = '';
      for (const side of [-1, 1]) {
        const xo = 68 * side, xi = 15 * side, my = Math.min(B[0], B[1]) - (ex === 'friend' ? 9 : 3);
        o += `<path d="M${xo},${B[0]} Q${(xo + xi) / 2},${my} ${xi},${B[1]}" fill="none" stroke="${LINE}" stroke-width="${F ? 12 : 8}" stroke-linecap="round"/>`;
      }
      return o;
    }
    function mouth(F, ex) {
      const D = F ? '#3a0f2a' : '#4a1730';
      const tooth = '<path d="M13,-60 L19,-75 L25,-62 Z" fill="#fff" stroke="' + LINE + '" stroke-width="3" stroke-linejoin="round"/>';
      switch (ex) {
        case 'smug': {
          if (!F) return `<path d="M-30,-56 Q0,-74 30,-56" fill="none" stroke="${LINE}" stroke-width="7" stroke-linecap="round"/>` + tooth;
          const edge = x => -61.5 - Math.pow(x / 46, 2) * 10.5;
          let o = `<path d="M-46,-72 C-28,-58 28,-58 46,-72 C30,-40 -30,-40 -46,-72 Z" fill="${D}" stroke="${LINE}" stroke-width="4" stroke-linejoin="round"/>`;
          [-32, -16, 0, 16, 32].forEach(x => { const y = edge(x); o += `<path d="M${x - 6},${n1(y)} L${x},${n1(y + 9)} L${x + 6},${n1(y)} Z" fill="#fff"/>`; });
          [-24, 24].forEach(x => { const y = edge(x); o += `<path d="M${x - 5},${n1(y)} L${x},${n1(y + 17)} L${x + 5},${n1(y)} Z" fill="#fff" stroke="${LINE}" stroke-width="2"/>`; });
          return o;
        }
        case 'worried':
          return `<path d="M-32,-60 q8,-9 16,0 t16,0 t16,0 t16,0" fill="none" stroke="${LINE}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>` +
            (F ? `<path d="M-22,-58 L-18,-48 L-14,-58 Z M14,-58 L18,-48 L22,-58 Z" fill="#fff" stroke="${LINE}" stroke-width="2"/>` : '');
        case 'scared':
          return `<ellipse cx="0" cy="-58" rx="20" ry="17" fill="${D}" stroke="${LINE}" stroke-width="4"/>` +
            `<path d="M-11,-73 L-7,-63 L-3,-73 Z M3,-73 L7,-63 L11,-73 Z" fill="#fff"/><ellipse cx="0" cy="-48" rx="10" ry="5" fill="#ff7aa2"/>`;
        case 'uhoh':
          return `<ellipse cx="0" cy="-58" rx="10" ry="12" fill="${D}" stroke="${LINE}" stroke-width="4"/>`;
        case 'dizzy':
          return `<path d="M-26,-64 Q-13,-52 0,-62 Q13,-72 26,-60" fill="none" stroke="${LINE}" stroke-width="6" stroke-linecap="round"/><path d="M4,-63 q8,18 17,2 Z" fill="#ff7aa2" stroke="${LINE}" stroke-width="3" stroke-linejoin="round"/>`;
        case 'friend':
          return `<path d="M-34,-72 Q0,-28 34,-72 Q0,-58 -34,-72 Z" fill="${D}" stroke="${LINE}" stroke-width="4" stroke-linejoin="round"/>` +
            `<path d="M-15,-56 Q0,-63 15,-56 Q10,-50 0,-51 Q-10,-50 -15,-56 Z" fill="#ff7aa2"/>` +
            (F ? `<path d="M-20,-67 L-14,-56 L-8,-66 Z M8,-66 L14,-56 L20,-67 Z" fill="#fff"/>` : `<path d="M7,-66 L13,-57 L19,-67 Z" fill="#fff"/>`);
      }
      return '';
    }
    const drop = (x, y, s = 1) => `<path d="M${x},${y - 15 * s} C${x + 9 * s},${y - 2 * s} ${x + 10 * s},${y + 7 * s} ${x},${y + 9 * s} C${x - 10 * s},${y + 7 * s} ${x - 9 * s},${y - 2 * s} ${x},${y - 15 * s} Z" fill="#a8e6ff" stroke="#3a8fc4" stroke-width="3"/>`;
    function monsterSvg(F, ex, crown) {
      let o = '<ellipse cx="0" cy="3" rx="130" ry="12" fill="var(--slime-3)" opacity=".5"/>';
      if (F) o += mirror(HORN);
      o += `<path id="monBody" d="${BODY}" fill="url(#slimeG)" stroke="${LINE}" stroke-width="6" stroke-linejoin="round"/>`;
      o += '<circle cx="72" cy="-58" r="9" fill="var(--slime-1)" opacity=".55"/><circle cx="86" cy="-86" r="5" fill="var(--slime-1)" opacity=".55"/><circle cx="-82" cy="-40" r="6" fill="var(--slime-1)" opacity=".5"/>';
      o += '<ellipse cx="-56" cy="-142" rx="24" ry="13" transform="rotate(-38 -56 -142)" fill="#fff" opacity=".6"/><circle cx="-26" cy="-166" r="6" fill="#fff" opacity=".6"/>';
      if ((!F || ex === 'friend') && ex !== 'dizzy') o += '<ellipse cx="-74" cy="-80" rx="14" ry="8.5" fill="var(--cheek)" opacity=".42"/><ellipse cx="74" cy="-80" rx="14" ry="8.5" fill="var(--cheek)" opacity=".42"/>';
      o += eyePair(F, ex) + brows(F, ex) + mouth(F, ex);
      if (ex === 'worried') o += drop(98, -150);
      if (ex === 'scared' || ex === 'uhoh') o += drop(98, -150) + drop(-102, -128, .85);
      if (crown) o += `<g transform="translate(${crown.x} ${crown.y}) rotate(${crown.r}) scale(${crown.s || 1})">${CROWN}</g>`;
      o += `<path class="flash" d="${BODY}" fill="#fff" opacity="0"/>`;
      return o;
    }

    // ---- Where things are ----
    const kAt = n => G.kF * (1 - .3 * Math.min(1, n / Math.max(1, S.goal - 1)));
    function exprAt(n) {
      if (n >= S.goal) return 'friend';
      if (n === S.goal - 1 && n > 0) return 'uhoh';
      const f = n / Math.max(1, S.goal - 1);
      return f < .34 ? 'smug' : f < .67 ? 'worried' : 'scared';
    }
    const sayKey = () => S.count >= S.goal ? 'friends' : S.count === 0 ? 'grr' : S.count === S.goal - 1 ? 'uhoh' : null;
    const nameStr = () => C.word('boss') || t('bossFight.boss');

    function setMon(x, y, k, rot = 0) {
      G.mx = x; G.my = y; curK = k;
      mon.setAttribute('transform', `translate(${n1(x)} ${n1(y)})${rot ? ` rotate(${n1(rot)})` : ''}`);
      monK.setAttribute('transform', `scale(${k.toFixed(4)})`);
    }
    function setExpr(ex, crownMode) {
      expr = ex;
      const crown = crownMode === 'none' || ex === 'dizzy' ? null : CROWN_AT[ex];
      monBr.innerHTML = monsterSvg(look === 'fierce', ex, crown);
      monTr.classList.toggle('trem', ex === 'scared' || ex === 'uhoh');
    }
    function setBar(f, anim, slow) {
      const pct = (f * 100).toFixed(2) + '%';
      const was = parseFloat(hpFill.style.width);
      hp.classList.toggle('slow', !!slow);
      if (!anim || S.rm || !Number.isFinite(was)) {
        hp.classList.add('snap'); hpFill.style.width = pct; hpGhost.style.width = pct; void hp.offsetWidth; hp.classList.remove('snap');
      } else {
        hpFill.style.width = pct;
        if (f * 100 > was) { hp.classList.add('snapG'); hpGhost.style.width = pct; void hp.offsetWidth; hp.classList.remove('snapG'); }
        else hpGhost.style.width = pct;
      }
      hp.classList.toggle('mid', f <= .5 && f > .25);
      hp.classList.toggle('low', f <= .25);
      hp.classList.toggle('empty', f <= 0);
    }
    function drawTicks() {
      const seg = hp.clientWidth / S.goal;
      hpTicks.style.backgroundImage = seg >= 7 && S.goal > 1 ? `repeating-linear-gradient(90deg, transparent 0 ${n1(seg - 2)}px, rgba(0, 0, 0, .3) ${n1(seg - 2)}px ${n1(seg)}px)` : 'none';
    }
    function drawName() {
      bname.textContent = nameStr();
      bname.classList.remove('plain', 'two');
      const max = G.nameH * .86, cut = () => bname.scrollWidth > bname.clientWidth + 1 || bname.scrollHeight > bname.clientHeight + 1;
      const caps = C.fit(bname, max, 9);
      if (caps >= max * .7 && !cut()) return;
      bname.classList.add('plain');
      const plain = C.fit(bname, max, 9);
      if (!cut()) { if (plain <= caps) { bname.classList.remove('plain'); C.fit(bname, max, 9); } return; }
      bname.classList.add('two');
      C.fit(bname, max * .55, 8);
    }
    function drawCount() {
      const atGoal = S.count >= S.goal;
      countEl.hidden = atGoal;
      if (atGoal) return;
      countEl.textContent = t('of', { n: S.count, goal: S.goal });
      countEl.style.maxWidth = Math.max(40, G.w - (G.btn + G.gap + 8) * 2) + 'px';
      C.fit(countEl, G.rowH * .8, 9);
    }
    // The speech bubble sits by the boss's head: to the right, else to the left, else above. It hides when nothing fits.
    function placeSay(key, popIt, k = curK) {
      say.className = '';
      if (!key) { say.hidden = true; return; }
      say.textContent = t('bossFight.say.' + key);
      say.hidden = false;
      const fs0 = clamp(G.aH * (S.count >= S.goal ? .085 : .1), 10, 64);
      const ax = G.cx + 62 * k, axl = G.cx - 62 * k, ay = G.gy - 172 * k;
      const L = G.pad, R = G.w - G.pad, T = G.aTop;
      let x = null, y, cls;
      for (let f = fs0; f >= 9; f *= .9) {
        say.style.fontSize = n1(f) + 'px';
        const bw = say.offsetWidth, bh = say.offsetHeight;
        y = ay - bh;
        if (y >= T && ax + bw <= R) { x = ax; cls = 'tl'; break; }
        if (y >= T && axl - bw >= L) { x = axl - bw; cls = 'tr'; break; }
        const yc = G.gy - 246 * k - bh;
        if (yc >= T && bw <= R - L) { x = clamp(G.cx - bw / 2, L, R - bw); y = yc; cls = 'tc'; break; }
      }
      if (x == null) { say.hidden = true; return; }
      say.style.left = n1(x) + 'px'; say.style.top = n1(y) + 'px';
      say.className = cls + (popIt && !S.rm ? ' pop' : '');
    }
    function drawWin(popIt) {
      const on = S.count >= S.goal;
      youWin.hidden = !on;
      youWin.classList.remove('pop');
      C.banner(false);
      if (!on) { moonCheck(); return; }
      youWin.textContent = naming ? t('bossFight.youWin') : C.reward();
      let bottom = G.gy - 232 * G.kT;
      if (!say.hidden) bottom = Math.min(bottom, say.offsetTop - say.offsetHeight * .1);
      const top = G.aTop, hgt = Math.max(14, bottom - G.pad * .4 - top);
      youWin.style.left = G.pad + 'px'; youWin.style.width = (G.w - 2 * G.pad) + 'px';
      youWin.style.top = n1(top) + 'px'; youWin.style.height = n1(hgt) + 'px';
      if (C.fit(youWin, Math.min(hgt * .84, G.w * .16, 190), 9) < 13) { youWin.hidden = true; C.banner(!naming); }
      moonCheck();
      if (popIt && !S.rm) { void youWin.offsetWidth; youWin.classList.add('pop'); }
    }
    // The moon steps aside when the cheer would cover it.
    function moonCheck() {
      const m = $('moon');
      if (!m) return;
      m.style.display = '';
      if (youWin.hidden) return;
      const r = document.createRange(); r.selectNodeContents(youWin);
      const a = r.getBoundingClientRect(), b = m.getBoundingClientRect(), pad = G.pad;
      if (a.left - pad < b.right && b.left < a.right + pad && a.top - pad < b.bottom && b.top < a.bottom + pad) m.style.display = 'none';
    }

    // ---- The scene behind the boss ----
    function cloud(x, y, s) { return `<g fill="var(--cloud)" opacity=".9"><ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(30 * s)}" ry="${n1(14 * s)}"/><ellipse cx="${n1(x - 16 * s)}" cy="${n1(y - 6 * s)}" rx="${n1(16 * s)}" ry="${n1(13 * s)}"/><ellipse cx="${n1(x + 10 * s)}" cy="${n1(y - 11 * s)}" rx="${n1(18 * s)}" ry="${n1(16 * s)}"/></g>`; }
    function castle(x, y, s) {
      const kw = s * 1.1, tw = s * .5;
      let o = '<g fill="var(--castle)">';
      o += `<rect x="${n1(x - kw / 2)}" y="${n1(y - s)}" width="${n1(kw)}" height="${n1(s + 4)}"/>`;
      for (let i = 0; i < 4; i++) o += `<rect x="${n1(x - kw / 2 + i * kw / 3.5)}" y="${n1(y - s * 1.16)}" width="${n1(kw / 7)}" height="${n1(s * .18)}"/>`;
      for (const side of [-1, 1]) {
        const tx = x + side * (kw / 2 + tw * .25);
        o += `<rect x="${n1(tx - tw / 2)}" y="${n1(y - s * 1.45)}" width="${n1(tw)}" height="${n1(s * 1.45 + 4)}"/><path d="M${n1(tx - tw * .66)},${n1(y - s * 1.44)} L${n1(tx)},${n1(y - s * 2.1)} L${n1(tx + tw * .66)},${n1(y - s * 1.44)} Z"/>`;
      }
      o += '</g>';
      const fx0 = x + kw / 2 + tw * .25;
      o += `<path d="M${n1(fx0)},${n1(y - s * 2.08)} v${n1(-s * .42)}" stroke="var(--castle)" stroke-width="${n1(Math.max(1, s * .05))}"/><path d="M${n1(fx0)},${n1(y - s * 2.5)} l${n1(s * .34)},${n1(s * .1)} l${n1(-s * .34)},${n1(s * .1)} Z" fill="var(--flag)"/>`;
      o += `<path d="M${n1(x - kw * .15)},${n1(y + 2)} v${n1(-s * .3)} a${n1(kw * .15)},${n1(kw * .15)} 0 0 1 ${n1(kw * .3)},0 v${n1(s * .3)} Z" fill="var(--castle-2)"/>`;
      for (const side of [-1, 1]) o += `<rect x="${n1(x + side * (kw / 2 + tw * .25) - tw * .14)}" y="${n1(y - s * 1.1)}" width="${n1(tw * .28)}" height="${n1(s * .22)}" rx="${n1(tw * .14)}" fill="var(--castle-2)"/>`;
      return o;
    }
    function hills(y0, H, r, extra) {
      const pts = [];
      for (let i = 0; i <= 4; i++) pts.push([-30 + (G.w + 60) * i / 4, y0 - H * (.3 + .7 * r())]);
      let d = `M${n1(pts[0][0])},${n1(pts[0][1])}`;
      for (let i = 1; i < pts.length; i++) { const [x0, a] = pts[i - 1], [x1, b] = pts[i], mx = (x0 + x1) / 2; d += ` C${n1(mx)},${n1(a)} ${n1(mx)},${n1(b)} ${n1(x1)},${n1(b)}`; }
      if (extra) extra(pts);
      return d + ` L${G.w + 30},${G.h + 30} L-30,${G.h + 30} Z`;
    }
    function drawBg() {
      const { w, h: hh, hz, kF } = G, dark = C.dark(), r = C.rng(11);
      const sc = clamp(Math.min(w, hh) / 420, .5, 2.4), skyH = Math.max(10, hz - G.aTop);
      let o = `<rect x="-30" y="-30" width="${w + 60}" height="${hh + 60}" fill="url(#skyG)"/>`;
      if (dark) {
        const n = Math.round(clamp(w * hz / 7000, 10, 110));
        for (let i = 0; i < n; i++) o += `<circle cx="${n1(r() * w)}" cy="${n1(r() * (hz - 6))}" r="${n1((.7 + r() * 1.5) * sc)}" fill="var(--star)" opacity="${(.35 + r() * .55).toFixed(2)}"/>`;
        if (w >= 300 && skyH > 50 * sc) {
          const mx = w * .12, my = G.aTop + skyH * .32, mr = 20 * sc;
          o += `<g id="moon"><circle cx="${n1(mx)}" cy="${n1(my)}" r="${n1(mr)}" fill="var(--moon)"/><circle cx="${n1(mx - mr * .3)}" cy="${n1(my - mr * .2)}" r="${n1(mr * .2)}" fill="#000" opacity=".08"/><circle cx="${n1(mx + mr * .35)}" cy="${n1(my + mr * .3)}" r="${n1(mr * .14)}" fill="#000" opacity=".08"/></g>`;
        }
      } else if (skyH > 40 * sc) {
        [[.14, .3, 1], [.72, .14, .8], [.6, .56, .62]].forEach(([fxp, fyp, s]) => { o += cloud(w * fxp, G.aTop + skyH * fyp, s * sc); });
      }
      const H1 = Math.min(skyH * .5, 80 * kF + 12);
      let farPts = null;
      const far = hills(hz + 4, H1, r, p => { farPts = p; });
      o += `<path d="${far}" fill="var(--hill-1)"/>`;
      // A little castle on the far hill, when it fits beside the boss.
      const cxp = w * .86, seg = (w + 60) / 4, i = clamp(Math.floor((cxp + 30) / seg), 0, 3), q = ((cxp + 30) - i * seg) / seg;
      const by = farPts[i][1] + (farPts[i + 1][1] - farPts[i][1]) * q * q * (3 - 2 * q);
      const cs = Math.min(H1 * .75, (by - G.aTop - 6) / 2.6, 96 * sc);
      if (cs > 12 && cxp - cs * 1.1 > G.cx + 128 * kF && cxp + cs * 1.1 < w) o += castle(cxp, by + cs * .12, cs);
      o += `<path d="${hills(hz + 6, H1 * .45, r)}" fill="var(--hill-2)"/>`;
      o += `<rect x="-30" y="${n1(hz)}" width="${w + 60}" height="${n1(hh - hz + 30)}" fill="url(#groundG)"/>`;
      const rx = 150 * kF, ry = Math.max(4, 19 * kF), sy = G.gy - 2 * kF;
      o += `<ellipse cx="${n1(G.cx)}" cy="${n1(sy + ry * .32)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="var(--stage-edge)"/>`;
      o += `<ellipse cx="${n1(G.cx)}" cy="${n1(sy)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="var(--stage)"/>`;
      o += `<ellipse cx="${n1(G.cx)}" cy="${n1(sy)}" rx="${n1(rx * .76)}" ry="${n1(ry * .66)}" fill="none" stroke="var(--stage-2)" stroke-width="${n1(Math.max(1, 3 * kF))}"/>`;
      bgG.innerHTML = o;
    }

    // ---- Confetti that ends up on the ground at the goal ----
    const CONF = ['#ff5d8f', '#ffd23f', '#3fd0ff', '#6ff09a', '#b48cff', '#ff9f43'];
    function confettiSpots() {
      const r = C.rng(C.seed(1)), out = [];
      const n = Math.round(clamp(G.w * G.h / 9000, 16, 80)), s = clamp(Math.min(G.w, G.h) / 380, .6, 2.4);
      const yTop = G.hz + 6 * G.kF, yBot = G.h - 4;
      for (let i = 0; i < n; i++) out.push({ x: G.pad + r() * (G.w - 2 * G.pad), y: yTop + r() * (yBot - yTop), r: r() * 180, c: CONF[i % CONF.length], w: (7 + r() * 6) * s, h: (4 + r() * 2.5) * s, star: i % 7 === 0 });
      return out;
    }
    const confPiece = p => p.star
      ? `<path d="${starPath(p.w * .75)}" fill="${p.c}" transform="translate(${n1(p.x)} ${n1(p.y)}) rotate(${n1(p.r)})"/>`
      : `<rect x="${n1(-p.w / 2)}" y="${n1(-p.h / 2)}" width="${n1(p.w)}" height="${n1(p.h)}" rx="${n1(p.h * .3)}" fill="${p.c}" transform="translate(${n1(p.x)} ${n1(p.y)}) rotate(${n1(p.r)})"/>`;
    function drawConfetti() { confG.innerHTML = confettiSpots().map(confPiece).join(''); }

    // ---- Sounds: drawn by the browser ----
    const SND = {
      toss() { C.snd.noise({ freq: 1600, freq2: 4200, q: 1.3, dur: .2, vol: .025 }); },
      hit(n) {
        const up = 1 + n * .015;
        if (look === 'fierce') { C.snd.tone({ f: 170, f2: 55, dur: .24, vol: .16 }); C.snd.noise({ type: 'lowpass', freq: 900, dur: .1, vol: .08 }); C.snd.tone({ f: 95, f2: 70, type: 'sawtooth', lp: 380, dur: .3, vol: .05, at: .06 }); }
        else { C.snd.tone({ f: 260 * up, f2: 640 * up, dur: .16, vol: .1 }); C.snd.noise({ type: 'lowpass', freq: 600, dur: .05, vol: .06 }); C.snd.tone({ f: 900 * up, f2: 1300 * up, type: 'triangle', dur: .07, vol: .04, at: .1 }); }
      },
      uhoh() { C.snd.tone({ f: 560, type: 'triangle', dur: .16, vol: .06, at: .3 }); C.snd.tone({ f: 420, type: 'triangle', dur: .26, vol: .06, at: .5 }); },
      heal() { C.snd.tone({ f: 520, f2: 880, dur: .18, vol: .06 }); C.snd.bell(1320, { at: .12, vol: .03, dur: .6 }); },
      whoosh() { C.snd.noise({ freq: 900, freq2: 5000, q: 1.2, dur: .6, vol: .04, attack: .2 }); C.snd.tone({ f: 400, f2: 1600, type: 'triangle', dur: .6, vol: .03 }); },
      boom() { C.snd.tone({ f: 220, f2: 38, dur: .7, vol: .2 }); C.snd.noise({ type: 'lowpass', freq: 1400, freq2: 200, dur: .6, vol: .14 }); },
      deflate(d) { C.snd.noise({ freq: 2600, freq2: 500, q: 2.5, dur: d, vol: .05, attack: .05 }); C.snd.tone({ f: 640, f2: 160, type: 'sawtooth', lp: 1200, dur: d, glide: d, vol: .035 }); },
      plop() { C.snd.tone({ f: 700, f2: 260, dur: .12, vol: .08 }); },
      clonk() { C.snd.tone({ f: 1400, type: 'triangle', dur: .1, vol: .06 }); C.snd.tone({ f: 1050, type: 'triangle', dur: .16, vol: .05, at: .08 }); },
      fanfare() {
        [392, 523.25, 659.25, 783.99].forEach((f, i) => C.snd.tone({ f, type: 'square', lp: 2600, dur: .13, vol: .045, at: i * .11 }));
        [1046.5, 783.99, 659.25].forEach(f => C.snd.tone({ f, type: 'square', lp: 2600, dur: .9, vol: .03, at: .46 }));
        [1568, 2093].forEach((f, i) => C.snd.bell(f, { at: .5 + i * .12, vol: .03, dur: 1.2 }));
      },
      friends() { C.snd.tone({ f: 880, f2: 1250, dur: .1, vol: .05 }); C.snd.tone({ f: 1100, f2: 1500, dur: .12, vol: .05, at: .13 }); },
      grr() { const F = look === 'fierce'; C.snd.tone({ f: F ? 82 : 150, f2: F ? 64 : 118, type: 'sawtooth', lp: F ? 520 : 900, dur: .45, vol: .05 }); },
      inflate() { C.snd.tone({ f: 160, f2: 520, dur: .6, vol: .07 }); }
    };

    // ---- Motion helpers. Every one stops at once when the picture redraws. ----
    function tw(dur, fn, e) { const p = C.tween(dur, fn, e); live.add(p); p.then(() => live.delete(p)); return p; }
    function later(fn, ms) { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); }
    function stopAll() {
      turn++; naming = false;
      live.forEach(p => p.cancel()); live.clear(); kTw = null;
      timers.forEach(id => clearTimeout(id)); timers.clear();
      [monSq, world, flash, pow, confG].forEach(e => e.getAnimations().forEach(a => a.cancel()));
      fx.innerHTML = '';
      pow.hidden = true;
    }
    const unit = () => clamp(G.kF, .3, 2.6);
    function starNode(big) {
      const r = (big ? 34 : 21) * unit(), g = el('g', {});
      g.innerHTML = `<circle r="${n1(r * 1.3)}" fill="#fff6b0" opacity="${big ? .55 : .4}"/>` +
        `<path d="${starPath(r)}" fill="url(#goldG)" stroke="#c77800" stroke-width="${n1(Math.max(1.5, r * .12))}" stroke-linejoin="round"/>` +
        `<circle cx="${n1(-r * .2)}" cy="${n1(-r * .06)}" r="${n1(r * .09)}" fill="#3b1d2e"/><circle cx="${n1(r * .2)}" cy="${n1(-r * .06)}" r="${n1(r * .09)}" fill="#3b1d2e"/>` +
        `<path d="M${n1(-r * .16)},${n1(r * .12)} Q0,${n1(r * .3)} ${n1(r * .16)},${n1(r * .12)}" fill="none" stroke="#3b1d2e" stroke-width="${n1(Math.max(1, r * .07))}" stroke-linecap="round"/>`;
      return g;
    }
    function fly(node, p0, p1, p2, dur, spin, onFrame) {
      fx.appendChild(node);
      return tw(dur, (e, k) => {
        const u = 1 - e, x = u * u * p0.x + 2 * u * e * p1.x + e * e * p2.x, y = u * u * p0.y + 2 * u * e * p1.y + e * e * p2.y;
        node.setAttribute('transform', `translate(${n1(x)} ${n1(y)}) rotate(${n1(spin * e)}) scale(${(.75 + .25 * e).toFixed(3)})`);
        if (onFrame) onFrame(x, y, k);
      }, C.ease.lin);
    }
    function burst(x, y, r, big) {
      if (S.rm) return;
      const g = el('g', { transform: `translate(${n1(x)} ${n1(y)})` });
      g.innerHTML = `<path d="${starPath(r, .52, big ? 12 : 8)}" fill="#fffbd0" stroke="#ffb31a" stroke-width="${n1(Math.max(1.5, r * .05))}" stroke-linejoin="round"/>`;
      fx.appendChild(g);
      g.firstChild.animate([{ transform: 'scale(.2) rotate(0deg)', opacity: 1 }, { transform: 'scale(1.1) rotate(16deg)', opacity: 1, offset: .5 }, { transform: 'scale(1.3) rotate(26deg)', opacity: 0 }],
        { duration: big ? 560 : 340, easing: 'ease-out' }).onfinish = () => g.remove();
    }
    function droplets(x, y, n, k, spread = 1) {
      if (S.rm) return;
      for (let i = 0; i < n; i++) {
        const r = (6 + rnd() * 8) * k, c = el('circle', { cx: n1(x), cy: n1(y), r: n1(r), fill: 'var(--slime-2)', stroke: 'var(--slime-line)', 'stroke-width': n1(Math.max(1, 2.4 * k)) });
        c.style.transformBox = 'fill-box'; c.style.transformOrigin = 'center';
        fx.appendChild(c);
        const ang = -Math.PI / 2 + (rnd() - .5) * Math.PI * 1.5, sp = (90 + rnd() * 120) * k * spread, dx = Math.cos(ang) * sp, dy = Math.sin(ang) * sp;
        c.animate([
          { transform: 'translate(0px, 0px)', opacity: 1 },
          { transform: `translate(${n1(dx * .6)}px, ${n1(dy * .6)}px)`, opacity: 1, offset: .35 },
          { transform: `translate(${n1(dx)}px, ${n1(dy + 170 * k)}px) scale(.6)`, opacity: 0 }
        ], { duration: 650 + rnd() * 220, easing: 'cubic-bezier(.2,.6,.5,1)' }).onfinish = () => c.remove();
      }
    }
    function puff(x, y, k) {
      const c = el('circle', { cx: n1(x), cy: n1(y), r: n1(Math.max(3, 16 * k)), fill: '#fff', opacity: '.85' });
      c.style.transformBox = 'fill-box'; c.style.transformOrigin = 'center';
      fx.appendChild(c);
      c.animate([{ transform: 'scale(.5)', opacity: .85 }, { transform: 'scale(1.9)', opacity: 0 }], { duration: 620, easing: 'ease-out' }).onfinish = () => c.remove();
    }
    function sparkle(x, y) {
      const r = 9 * unit(), g = el('g', { transform: `translate(${n1(x)} ${n1(y)})` });
      g.innerHTML = `<path d="${starPath(r, .3, 4)}" fill="#fff8c4"/>`;
      fx.appendChild(g);
      g.firstChild.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.2) rotate(60deg)', opacity: 0 }], { duration: 520, easing: 'ease-out' }).onfinish = () => g.remove();
    }
    function plus(x, y, delay, heart) {
      const s = 13 * unit(), g = el('g', { transform: `translate(${n1(x)} ${n1(y)})` });
      g.innerHTML = heart
        ? `<path d="M0,${n1(s * .9)} C${n1(-s * 1.4)},${n1(-s * .1)} ${n1(-s * .8)},${n1(-s * 1.2)} 0,${n1(-s * .45)} C${n1(s * .8)},${n1(-s * 1.2)} ${n1(s * 1.4)},${n1(-s * .1)} 0,${n1(s * .9)} Z" fill="#ff4f86" stroke="#9c1f4f" stroke-width="${n1(Math.max(1.2, s * .12))}" stroke-linejoin="round"/>`
        : `<path d="M${-s},${n1(-s * .35)} H${n1(-s * .35)} V${-s} H${n1(s * .35)} V${n1(-s * .35)} H${s} V${n1(s * .35)} H${n1(s * .35)} V${s} H${n1(-s * .35)} V${n1(s * .35)} H${-s} Z" fill="#5be37d" stroke="#1d7a3a" stroke-width="${n1(Math.max(1.2, s * .14))}" stroke-linejoin="round"/>`;
      fx.appendChild(g);
      g.firstChild.animate([{ transform: 'translateY(0px) scale(.4)', opacity: 0 }, { transform: `translateY(${n1(-s)}px) scale(1)`, opacity: 1, offset: .3 }, { transform: `translateY(${n1(-s * 4)}px) scale(.9)`, opacity: 0 }],
        { duration: 850, delay, easing: 'ease-out', fill: 'backwards' }).onfinish = () => g.remove();
    }
    function squish(kind) {
      if (S.rm) return;
      monSq.getAnimations().forEach(a => a.cancel());
      const kf = kind === 'heal' ? [{ transform: 'none' }, { transform: 'scale(.92, 1.1)' }, { transform: 'scale(1.03, .97)' }, { transform: 'none' }]
        : kind === 'hop' ? [{ transform: 'none' }, { transform: 'translateY(-38%) scale(.95, 1.06)', offset: .45 }, { transform: 'scale(1.12, .88)', offset: .8 }, { transform: 'none' }]
        : [{ transform: 'none' }, { transform: 'scale(1.14, .84)' }, { transform: 'scale(.94, 1.07)' }, { transform: 'scale(1.02, .98)' }, { transform: 'none' }];
      monSq.animate(kf, { duration: kind === 'hop' ? 560 : 420, easing: 'ease-out' });
    }
    function shake(px, dur) {
      if (S.rm) return;
      const a = px * (look === 'fierce' ? 1.8 : 1) * clamp(G.kF, .5, 2), kf = [];
      for (let i = 0; i <= 8; i++) { const d = i ? 1 - i / 8 : 0; kf.push({ transform: `translate(${n1((i % 2 ? -1 : 1) * a * d)}px, ${n1((i % 3 ? 1 : -1) * a * .5 * d)}px)` }); }
      world.animate(kf, { duration: dur, easing: 'linear' });
    }
    function showPow(x, y, word, big) {
      pow.getAnimations().forEach(a => a.cancel());
      powTxt.textContent = word;
      pow.hidden = false;
      pow.style.fontSize = n1(clamp(G.aH * (big ? .2 : .14), 12, big ? 150 : 108)) + 'px';
      const pw = pow.offsetWidth * 1.6, ph = pow.offsetHeight * 1.9;
      pow.style.left = n1(clamp(x, G.pad + pw / 2, G.w - G.pad - pw / 2)) + 'px';
      pow.style.top = n1(clamp(y, G.aTop + ph / 2, G.aBot - ph / 2)) + 'px';
      const rot = (rnd() - .5) * 22;
      pow.animate([
        { transform: `translate(-50%, -50%) scale(.2) rotate(${n1(rot - 20)}deg)`, opacity: 0 },
        { transform: `translate(-50%, -50%) scale(1.15) rotate(${n1(rot)}deg)`, opacity: 1, offset: .22 },
        { transform: `translate(-50%, -50%) scale(1) rotate(${n1(rot)}deg)`, opacity: 1, offset: .72 },
        { transform: `translate(-50%, -50%) scale(1.04) rotate(${n1(rot)}deg)`, opacity: 0 }
      ], { duration: 780, easing: 'ease-out' }).onfinish = () => { pow.hidden = true; };
    }
    function sizeTo(k, dur, e) {
      if (kTw) kTw.cancel();
      kTw = null;
      if (S.rm || !dur || Math.abs(k - curK) < .0005) { setMon(G.cx, G.gy, k); return; }
      const k0 = curK;
      kTw = tw(dur, q => setMon(G.cx, G.gy, k0 + (k - k0) * q), e || C.ease.out);
    }

    // ---- The picture at rest, for the count ----
    function drawStatic() {
      stopAll();
      const atGoal = S.count >= S.goal;
      friend = atGoal;
      setExpr(exprAt(S.count));
      setMon(G.cx, G.gy, atGoal ? G.kT : kAt(S.count));
      crownFly.style.display = 'none';
      setBar(1 - S.count / S.goal, false);
      drawTicks();
      if (atGoal) drawConfetti(); else confG.innerHTML = '';
      drawName();
      drawCount();
      placeSay(sayKey(), false);
      drawWin(false);
      if (atGoal) C.showAgain(0);
    }
    // The boss after a hit or a heal, moving to where the count says.
    function applyState(anim) {
      if (S.count >= S.goal) return;
      const ex = exprAt(S.count);
      if (ex !== expr || friend) { friend = false; setExpr(ex); }
      const k = kAt(S.count);
      sizeTo(k, anim ? 320 : 0);
      setBar(1 - S.count / S.goal, anim);
      const key = sayKey();
      placeSay(key, anim, k);
      if (key === 'uhoh' && anim) SND.uhoh();
    }

    // ---- One hit ----
    async function hit() {
      C.busy(1300);
      const n = S.count, k = curK;
      const tg = { x: G.mx + (rnd() - .5) * 110 * k, y: G.my - (105 + rnd() * 60) * k };
      SND.toss();
      if (S.rm) { land(tg, n); return; }
      const p0 = { x: G.w * (.3 + rnd() * .4), y: G.h + 26 * unit() };
      const p1 = { x: (p0.x + tg.x) / 2 + (rnd() - .5) * G.w * .2, y: Math.min(p0.y, tg.y) - G.aH * .22 };
      const node = starNode(false);
      const ok = await fly(node, p0, p1, tg, 330, 280 + rnd() * 200);
      node.remove();
      if (ok) land(tg, n);
    }
    function land(tg, n) {
      if (!S.rm) {
        const k = curK;
        burst(tg.x, tg.y, 46 * k);
        droplets(tg.x, tg.y, 6, k);
        squish();
        const f = monBr.querySelector('.flash');
        if (f) f.animate([{ opacity: .8 }, { opacity: 0 }], { duration: 240, easing: 'ease-out' });
        shake(3.5, 260);
        const side = tg.x >= G.mx ? 1 : -1;
        showPow(tg.x + side * 95 * k, tg.y - 55 * k, t('bossFight.hit.' + HITS[(n - 1 + 400) % 4]));
      }
      SND.hit(n);
      applyState(true);
    }
    function heal() {
      C.busy(950);
      SND.heal();
      if (!S.rm) {
        squish('heal');
        for (let i = 0; i < 3; i++) plus(G.mx + (i - 1) * 64 * curK, G.my - 205 * curK, i * 90);
      }
      applyState(true);
    }
    // Back from the goal: the boss puffs back up, worried again.
    function unfriend() {
      C.busy(900);
      youWin.hidden = true; confG.innerHTML = ''; crownFly.style.display = 'none';
      moonCheck();
      friend = false;
      setExpr(exprAt(S.count));
      SND.inflate();
      sizeTo(kAt(S.count), 420, C.ease.back);
      setBar(1 - S.count / S.goal, true);
      placeSay(sayKey(), true, kAt(S.count));
      drawCount();
    }

    // ---- The goal ----
    async function finale() {
      const g = now();
      C.busy(6000);
      say.hidden = true;
      drawCount();
      if (S.rm) { drawStatic(); SND.boom(); SND.fanfare(); return; }
      const k0 = curK, kT = G.kT;
      // 1. A gold super star, with sparkles behind it.
      const tg = { x: G.mx, y: G.my - 125 * k0 };
      const p0 = { x: G.w / 2, y: G.h + 40 * unit() }, p1 = { x: G.w * .68, y: Math.min(tg.y - G.aH * .25, G.aTop + G.aH * .12) };
      SND.whoosh();
      const star = starNode(true);
      let lastSp = 0;
      const ok = await fly(star, p0, p1, tg, 620, 540, (x, y, k) => { if (k - lastSp > .06) { lastSp = k; sparkle(x, y); } });
      star.remove();
      if (!ok || g !== now()) return;
      // 2. Bonk! A flash, a big shake, and the bar runs out. The crown pops off and the boss sees stars.
      flash.animate([{ opacity: .9 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' });
      burst(tg.x, tg.y, 112 * k0, true);
      droplets(tg.x, tg.y, 14, k0, 1.4);
      shake(9, 520);
      SND.boom();
      setBar(0, true);
      const cp = CROWN_AT[expr] || CROWN_AT.uhoh, cf = CROWN_AT.friend;
      setExpr('dizzy');
      const c0 = { x: G.mx + cp.x * k0, y: G.my + cp.y * k0, r: cp.r, s: k0 };
      const c1 = { x: G.cx + cf.x * kT, y: G.gy + cf.y * kT, r: cf.r + 720, s: kT * cf.s };
      const peakA = { x: G.cx + G.w * .14, y: G.aTop + 50 * k0 }, peakB = { x: G.cx - G.w * .06, y: G.aTop + 62 * k0 };
      crownFly.innerHTML = CROWN; crownFly.style.display = '';
      const crownT = tw(2560, (e, lin) => {
        let x, y;
        if (lin < .26) { const q = C.ease.out(lin / .26); x = c0.x + (peakA.x - c0.x) * q; y = c0.y + (peakA.y - c0.y) * q; }
        else if (lin < .74) { const q = C.ease.inOut((lin - .26) / .48); x = peakA.x + (peakB.x - peakA.x) * q; y = peakA.y + (peakB.y - peakA.y) * q - Math.sin(q * Math.PI) * 14 * k0; }
        else { const q = (lin - .74) / .26; x = peakB.x + (c1.x - peakB.x) * q; y = peakB.y + (c1.y - peakB.y) * q * q; }
        const r = c0.r + (c1.r - c0.r) * C.ease.inOut(lin), s = c0.s + (c1.s - c0.s) * lin;
        crownFly.setAttribute('transform', `translate(${n1(x)} ${n1(y)}) rotate(${n1(r)}) scale(${s.toFixed(4)})`);
      }, C.ease.lin);
      monSq.animate([0, -12, 10, -8, 6, -3, 0].map(d => ({ transform: `rotate(${d}deg)` })), { duration: 800, easing: 'ease-in-out' });
      await sleep(820);
      if (g !== now()) return;
      // 3. Pfffft! It zooms around the window like a balloon letting out its air.
      SND.deflate(1.4);
      let lastPuff = 0;
      const zoom = await tw(1400, (e, lin) => {
        const u = 1 - lin, k = kT + (k0 - kT) * Math.pow(u, 1.3);
        const amp = Math.max(0, G.w / 2 - 128 * k - G.pad) * .92 * Math.pow(u, .6);
        const x = G.cx + amp * Math.sin(lin * Math.PI * 2.5);
        const room = Math.max(0, G.gy - G.aTop - 245 * k);
        const y = G.gy - room * .85 * Math.pow(Math.sin(lin * Math.PI), .8) * (.78 + .22 * Math.cos(lin * Math.PI * 5));
        const rot = 28 * Math.sin(lin * Math.PI * 6) * u;
        setMon(x, y, k, rot);
        if (lin - lastPuff > .045 && lin < .94) { lastPuff = lin; puff(x - Math.sin(rot * Math.PI / 180) * 10 * k, y + 6 * k, k); }
      }, C.ease.lin);
      if (!zoom || g !== now()) return;
      // 4. It lands tiny and happy. The crown drops over one eye.
      setMon(G.cx, G.gy, kT);
      setExpr('friend', 'none');
      friend = true;
      monSq.animate([{ transform: 'scale(1.35, .65)' }, { transform: 'scale(.9, 1.12)', offset: .5 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
      SND.plop();
      await crownT;
      if (g !== now()) return;
      crownFly.style.display = 'none';
      setExpr('friend');
      SND.clonk();
      monSq.animate([{ transform: 'none' }, { transform: 'scale(1.08, .9)' }, { transform: 'none' }], { duration: 260 });
      // 5. Confetti, You win!, a question, and the reward.
      confettiPop();
      placeSay('friends', false, kT);
      naming = true; drawWin(true);
      say.hidden = true;
      SND.fanfare();
      await sleep(800);
      if (g !== now()) return;
      placeSay('friends', true, kT);
      SND.friends();
      await sleep(900);
      if (g !== now()) return;
      naming = false; drawWin(true);
      C.showAgain(300);
    }
    function confettiPop() {
      const spots = confettiSpots(), g = el('g', {});
      fx.appendChild(g);
      spots.forEach((p, i) => {
        const left = i % 2 === 0, sx = left ? -10 : G.w + 10, sy = G.h - G.rowH * .5;
        const holder = el('g', {});
        holder.innerHTML = confPiece(p);
        g.appendChild(holder);
        const ax = (sx + p.x) / 2 + (left ? 1 : -1) * G.w * .06, ay = G.aTop + rnd() * G.aH * .4;
        holder.animate([
          { transform: `translate(${n1(sx - p.x)}px, ${n1(sy - p.y)}px)` },
          { transform: `translate(${n1(ax - p.x)}px, ${n1(ay - p.y)}px)`, offset: .4, easing: 'ease-in' },
          { transform: 'translate(0px, 0px)' }
        ], { duration: 1150 + rnd() * 450, delay: rnd() * 120, easing: 'cubic-bezier(.15,.7,.35,1)', fill: 'backwards' });
      });
      later(() => { g.remove(); drawConfetti(); }, 1800);
    }

    // ---- Again: a rematch. The boss puffs back up. ----
    function rematch() {
      stopAll();
      friend = false;
      youWin.hidden = true; say.hidden = true;
      moonCheck();
      drawCount();
      if (S.rm) { drawStatic(); SND.grr(); return; }
      C.busy(1300);
      const g0 = now(), kT = curK, cf = CROWN_AT.friend, cs = CROWN_AT.smug;
      confG.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, fill: 'forwards' }).onfinish = () => { if (g0 === now()) { confG.innerHTML = ''; confG.getAnimations().forEach(a => a.cancel()); } };
      setExpr('smug', 'none');
      const c0 = { x: G.cx + cf.x * kT, y: G.gy + cf.y * kT, r: cf.r, s: kT * cf.s }, c1 = { x: G.cx + cs.x * G.kF, y: G.gy + cs.y * G.kF, r: cs.r + 360, s: G.kF };
      crownFly.innerHTML = CROWN; crownFly.style.display = '';
      tw(760, (e, lin) => {
        const x = c0.x + (c1.x - c0.x) * e, y = c0.y + (c1.y - c0.y) * e - Math.sin(lin * Math.PI) * 70 * G.kF;
        crownFly.setAttribute('transform', `translate(${n1(x)} ${n1(y)}) rotate(${n1(c0.r + (c1.r - c0.r) * e)}) scale(${(c0.s + (c1.s - c0.s) * e).toFixed(4)})`);
      }, C.ease.inOut).then(done => { if (!done || g0 !== now()) return; crownFly.style.display = 'none'; setExpr('smug'); placeSay('grr', true); SND.grr(); });
      SND.inflate();
      sizeTo(G.kF, 720, C.ease.back);
      setBar(1, true, true);
    }

    // ---- Layout ----
    function layout(w, hh) {
      const btn = cssNum('--btn', 40), gap = cssNum('--btn-gap', 8);
      G.w = w; G.h = hh; G.btn = btn; G.gap = gap;
      G.pad = Math.round(clamp(Math.min(w, hh) * .03, 4, 22));
      const hudTop = Math.round(G.pad * .7);
      G.hudH = Math.round(clamp(hh * .16, 30, 140));
      G.hudW = Math.round(Math.min(w - G.pad * 2, Math.max(150, w * .82), 1180));
      const hudL = (w - G.hudW) / 2;
      G.nameH = Math.round(G.hudH * .56);
      G.barH = Math.max(8, Math.round(G.hudH * .3));
      Object.assign(hud.style, { left: n1(hudL) + 'px', top: hudTop + 'px', width: G.hudW + 'px', height: G.hudH + 'px' });
      Object.assign(bname.style, { width: G.hudW + 'px', height: G.nameH + 'px' });
      Object.assign(hp.style, { width: G.hudW + 'px', height: G.barH + 'px', borderWidth: n1(clamp(G.barH * .12, 1.5, 5)) + 'px', marginTop: Math.max(0, Math.round((G.hudH - G.nameH - G.barH) * .4)) + 'px' });
      G.rowH = Math.round(clamp(hh * .11, Math.min(btn, 26), 90));
      const bm = Math.round(clamp(gap * .6, 3, 10));
      G.rowTop = hh - G.rowH - bm;
      row.style.top = G.rowTop + 'px'; row.style.height = G.rowH + 'px';
      win.style.setProperty('--btn-bottom', n1(Math.max(gap * .5, bm + (G.rowH - btn) / 2)) + 'px');
      G.aTop = hudTop + G.hudH + G.pad * .5; G.aBot = G.rowTop - G.pad * .3; G.aH = G.aBot - G.aTop;
      G.kF = Math.max(.1, Math.min(G.aH * .92 / 256, w * (hh > w * 1.3 ? .68 : .56) / 262));
      G.kT = G.kF * .36;
      G.cx = w / 2; G.gy = G.aBot - 14 * G.kF; G.hz = G.gy - 62 * G.kF;
      art.setAttribute('viewBox', `0 0 ${w} ${hh}`);
      drawBg();
      drawStatic();
    }
    root.dataset.look = look;
    let pts = '';
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, rr = i % 2 ? .62 : 1; pts += n1(Math.cos(a) * 98 * rr) + ',' + n1(Math.sin(a) * 58 * rr) + ' '; }
    $('powBurst').setAttribute('points', pts.trim());

    return {
      layout,
      rewardBox: (w, h) => ({ x: w * .05, y: G.aTop, w: w * .9, h: 0 }),
      render(o) {
        if (o.reason === 'again') { rematch(); return; }
        if (o.instant || o.dir === 0) { drawStatic(); return; }
        drawCount();
        if (o.dir > 0 && o.to === S.goal) { finale(); return; }
        if (o.dir < 0 && o.from === S.goal) { stopAll(); unfriend(); return; }
        if (o.dir > 0) hit(); else heal();
      },
      bump(dir) {
        if (S.rm) return;
        if (dir > 0 && friend && !C.isBusy()) { squish('hop'); plus(G.mx + 30 * curK, G.my - 230 * curK, 0, true); SND.friends(); placeSay('friends', true); }
        else if (dir < 0 && S.count === 0) { squish('heal'); SND.grr(); placeSay('grr', true); }
      },
      theme() { drawBg(); moonCheck(); },
      motion() { drawStatic(); },
      state() {
        return { look, name: nameStr(), expr, friend, barW: +(parseFloat(hpFill.style.width) / 100).toFixed(4), confetti: confG.childElementCount };
      }
    };
  }
});
